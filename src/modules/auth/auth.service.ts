import * as crypto from 'crypto';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  AdminStatus,
  LoginStatus,
  SurveyorStatus,
} from '../../generated/prisma/enums.js';
import { toResponseDto } from '../../common/utils/transform.util.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { UserAdminRepository } from './repositories/user-admin.repository.js';
import { UserSurveyorRepository } from './repositories/user-surveyor.repository.js';
import {
  LoginHistoryRepository,
  type LoginOwner,
} from './repositories/login-history.repository.js';
import { LoginDto } from './dto/login.dto.js';
import {
  UserAdminResponseDto,
  UserSurveyorResponseDto,
} from './dto/response-auth.dto.js';

export interface LoginMeta {
  ipAddress: string;
  deviceInfo?: string;
}

/** Login, profil user yang sedang login, dan validasi sesi token. */
@Injectable()
export class AuthService {
  constructor(
    private readonly userAdminRepository: UserAdminRepository,
    private readonly userSurveyorRepository: UserSurveyorRepository,
    private readonly loginHistoryRepository: LoginHistoryRepository,
    private readonly jwtService: JwtService,
  ) {}

  async loginAdmin(dto: LoginDto, meta: LoginMeta) {
    const admin = await this.userAdminRepository.findByEmail(dto.email);
    const isPasswordValid =
      admin !== null && (await bcrypt.compare(dto.password, admin.password));

    if (!admin || !isPasswordValid) {
      await this.recordLogin(meta, LoginStatus.Failed, {
        adminId: admin?.adminId ?? null,
      });
      throw new UnauthorizedException('Username atau password tidak sesuai');
    }

    if (admin.status !== AdminStatus.Active) {
      await this.recordLogin(meta, LoginStatus.Failed, {
        adminId: admin.adminId,
      });
      throw new ForbiddenException('Profil sudah tidak aktif');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: admin.adminId,
      email: admin.email,
      userType: 'admin',
      role: admin.role,
    });

    await this.recordLogin(
      meta,
      LoginStatus.Success,
      { adminId: admin.adminId },
      this.hashToken(accessToken),
    );
    await this.userAdminRepository.updateLastLogin(admin.adminId, new Date());

    return {
      accessToken,
      user: toResponseDto(UserAdminResponseDto, admin),
    };
  }

  async loginSurveyor(dto: LoginDto, meta: LoginMeta) {
    const surveyor = await this.userSurveyorRepository.findByEmail(dto.email);
    const isPasswordValid =
      surveyor !== null &&
      (await bcrypt.compare(dto.password, surveyor.password));

    if (!surveyor || !isPasswordValid) {
      await this.recordLogin(meta, LoginStatus.Failed, {
        userId: surveyor?.surveyorId ?? null,
      });
      throw new UnauthorizedException('Username atau password');
    }

    if (surveyor.status !== SurveyorStatus.Active) {
      await this.recordLogin(meta, LoginStatus.Failed, {
        userId: surveyor.surveyorId,
      });
      throw new ForbiddenException('Profil sudah tidak aktif');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: surveyor.surveyorId,
      email: surveyor.email,
      userType: 'surveyor',
    });

    await this.recordLogin(
      meta,
      LoginStatus.Success,
      { userId: surveyor.surveyorId },
      this.hashToken(accessToken),
    );
    await this.userSurveyorRepository.updateLastLogin(
      surveyor.surveyorId,
      new Date(),
    );

    return {
      accessToken,
      user: toResponseDto(UserSurveyorResponseDto, surveyor),
    };
  }

  async getProfile(user: JwtPayload) {
    if (user.userType === 'admin') {
      const admin = await this.userAdminRepository.findById(user.sub);
      if (!admin) {
        throw new NotFoundException('Data Admin tidak ditemukan');
      }
      return toResponseDto(UserAdminResponseDto, admin);
    }

    if (user.userType === 'surveyor') {
      const surveyor = await this.userSurveyorRepository.findById(user.sub);
      if (!surveyor) {
        throw new NotFoundException('Data Surveyor tidak ditemukan');
      }
      return toResponseDto(UserSurveyorResponseDto, surveyor);
    }

    throw new UnauthorizedException('Tipe user tidak valid');
  }

  /** Token dianggap aktif kalau tercatat di riwayat login sukses milik user tersebut. */
  async isTokenActiveInHistory(
    token: string,
    payload: JwtPayload,
  ): Promise<boolean> {
    const owner: LoginOwner =
      payload.userType === 'admin'
        ? { adminId: payload.sub }
        : { userId: payload.sub };

    const history = await this.loginHistoryRepository.findSuccessByToken(
      this.hashToken(token),
      owner,
    );
    if (history) {
      return true;
    }

    // Backward compatibility fallback for logins saved with bcrypt
    const recentLogins = await this.loginHistoryRepository.findRecentSuccess(
      owner,
      5,
    );
    for (const record of recentLogins) {
      if (
        record.token.startsWith('$2') &&
        (await bcrypt.compare(token, record.token))
      ) {
        return true;
      }
    }

    return false;
  }

  private recordLogin(
    meta: LoginMeta,
    status: LoginStatus,
    actor: Pick<Prisma.LoginHistoryUncheckedCreateInput, 'adminId' | 'userId'>,
    token?: string | null,
  ) {
    return this.loginHistoryRepository.create({
      ...actor,
      ipAddress: meta.ipAddress,
      deviceInfo: meta.deviceInfo ?? null,
      statusLogin: status,
      token: token ?? '',
    });
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
