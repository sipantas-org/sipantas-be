import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AdminRole, AdminStatus } from '../../generated/prisma/enums.js';
import { TransactionService } from '../../prisma/transaction.service.js';
import { toResponseDto } from '../../common/utils/transform.util.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { PASSWORD_SALT_ROUNDS } from './auth.constants.js';
import { UserAdminRepository } from './repositories/user-admin.repository.js';
import { RegisterAdminDto } from './dto/register-admin.dto.js';
import { ListAdminDto } from './dto/list-admin.dto.js';
import { UpdateAdminProfileDto } from './dto/update-admin-profile.dto.js';
import { UpdateAdminStatusDto } from './dto/update-admin-status.dto.js';
import { UserAdminResponseDto } from './dto/response-auth.dto.js';

/** Registrasi, profil, status, dan daftar akun admin. */
@Injectable()
export class AdminAccountService {
  constructor(
    private readonly userAdminRepository: UserAdminRepository,
    private readonly transactionService: TransactionService,
    private readonly activityHistoryService: ActivityHistoryService,
  ) {}

  async registerAdmin(dto: RegisterAdminDto) {
    const admin = await this.userAdminRepository.create({
      nip: dto.nip,
      nama: dto.nama,
      phoneNumber: dto.nomorHp,
      email: dto.email,
      password: await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS),
      status: AdminStatus.Active,
      role: AdminRole.Monitoring,
    });

    return toResponseDto(UserAdminResponseDto, admin);
  }

  async updateAdminProfile(user: JwtPayload, dto: UpdateAdminProfileDto) {
    if (user.userType !== 'admin') {
      throw new ForbiddenException('Only admins can update admin profile');
    }

    const admin = await this.userAdminRepository.findById(user.sub);
    if (!admin) {
      throw new NotFoundException('Data Admin tidak ditemukan');
    }

    if (dto.email && dto.email !== admin.email) {
      const existing = await this.userAdminRepository.findByEmail(dto.email);
      if (existing) {
        throw new ConflictException('Email already in use');
      }
    }

    if (dto.password) {
      const isCurrentPasswordValid = await bcrypt.compare(
        dto.currentPassword ?? '',
        admin.password,
      );
      if (!isCurrentPasswordValid) {
        throw new UnauthorizedException('Current password is incorrect');
      }
    }

    const passwordHash = dto.password
      ? await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS)
      : undefined;

    const updated = await this.transactionService.run(async (tx) => {
      const result = await this.userAdminRepository.update(
        user.sub,
        {
          ...(dto.nomorHp !== undefined ? { phoneNumber: dto.nomorHp } : {}),
          ...(dto.email !== undefined ? { email: dto.email } : {}),
          ...(passwordHash !== undefined ? { password: passwordHash } : {}),
        },
        tx,
      );

      if (passwordHash !== undefined) {
        await this.activityHistoryService.record(
          {
            idUser: null,
            idAdmin: user.sub,
            relationId: user.sub,
            module: 'Auth - Admin Profile Update',
            activity: 'Changed own password',
          },
          tx,
        );
      }

      return result;
    });

    return toResponseDto(UserAdminResponseDto, updated);
  }

  async updateAdminStatus(
    id: number,
    dto: UpdateAdminStatusDto,
    user: JwtPayload,
  ) {
    const admin = await this.userAdminRepository.findById(id);
    if (!admin) {
      throw new NotFoundException('Data Admin tidak ditemukan');
    }
    if (admin.role !== AdminRole.Monitoring) {
      throw new ForbiddenException(
        'Only admins with role Monitoring can have their status changed',
      );
    }

    const updated = await this.transactionService.run(async (tx) => {
      const result = await this.userAdminRepository.update(
        id,
        { status: dto.status },
        tx,
      );

      await this.activityHistoryService.record(
        {
          idUser: null,
          idAdmin: user.sub,
          relationId: id,
          module: 'Auth - Admin Status Update',
          activity: `Changed admin status to ${dto.status}`,
        },
        tx,
      );

      return result;
    });

    return toResponseDto(UserAdminResponseDto, updated);
  }

  async listAdmins(query: ListAdminDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [items, total] = await this.userAdminRepository.findPage({
      role: AdminRole.Monitoring,
      status: query.status,
      nip: query.nip,
      nama: query.nama,
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items: items.map((item) => toResponseDto(UserAdminResponseDto, item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
