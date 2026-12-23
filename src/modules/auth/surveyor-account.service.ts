import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { SurveyorStatus } from '../../generated/prisma/enums.js';
import { TransactionService } from '../../prisma/transaction.service.js';
import { toResponseDto } from '../../common/utils/transform.util.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { PASSWORD_SALT_ROUNDS } from './auth.constants.js';
import { UserSurveyorRepository } from './repositories/user-surveyor.repository.js';
import { ApprovalUserRepository } from './repositories/approval-user.repository.js';
import { RegisterSurveyorDto } from './dto/register-surveyor.dto.js';
import { ApproveSurveyorDto } from './dto/approve-surveyor.dto.js';
import { ListSurveyorDto } from './dto/list-surveyor.dto.js';
import { UpdateSurveyorProfileDto } from './dto/update-surveyor-profile.dto.js';
import { UpdateSurveyorStatusDto } from './dto/update-surveyor-status.dto.js';
import {
  ApprovalUserResponseDto,
  UserSurveyorResponseDto,
} from './dto/response-auth.dto.js';

/** Registrasi, persetujuan, profil, status, dan daftar akun surveyor. */
@Injectable()
export class SurveyorAccountService {
  constructor(
    private readonly userSurveyorRepository: UserSurveyorRepository,
    private readonly approvalUserRepository: ApprovalUserRepository,
    private readonly transactionService: TransactionService,
    private readonly activityHistoryService: ActivityHistoryService,
  ) {}

  async registerSurveyor(dto: RegisterSurveyorDto) {
    const surveyor = await this.userSurveyorRepository.create({
      nip: dto.nip,
      nama: dto.nama,
      phoneNumber: dto.nomorHp,
      email: dto.email,
      password: await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS),
      status: SurveyorStatus.Pending,
      provinceId: dto.idProvince,
      regencyId: dto.idCity,
    });

    return toResponseDto(UserSurveyorResponseDto, surveyor);
  }

  async updateSurveyorProfile(user: JwtPayload, dto: UpdateSurveyorProfileDto) {
    if (user.userType !== 'surveyor') {
      throw new ForbiddenException('Tipe user tidak cocok');
    }

    const surveyor = await this.userSurveyorRepository.findById(user.sub);
    if (!surveyor) {
      throw new NotFoundException('Data Surveyor tidak ditemukan');
    }

    if (dto.email && dto.email !== surveyor.email) {
      if (await this.userSurveyorRepository.emailExists(dto.email)) {
        throw new ConflictException('Email sudah digunakan');
      }
    }

    if (dto.password) {
      const isCurrentPasswordValid = await bcrypt.compare(
        dto.currentPassword ?? '',
        surveyor.password,
      );
      if (!isCurrentPasswordValid) {
        throw new UnauthorizedException('Current password is incorrect');
      }
    }

    const passwordHash = dto.password
      ? await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS)
      : undefined;

    const updated = await this.transactionService.run(async (tx) => {
      const result = await this.userSurveyorRepository.update(
        user.sub,
        {
          ...(dto.nomorHp !== undefined ? { phoneNumber: dto.nomorHp } : {}),
          ...(dto.email !== undefined ? { email: dto.email } : {}),
          ...(passwordHash !== undefined ? { password: passwordHash } : {}),
          ...(dto.idProvince !== undefined
            ? { provinceId: String(dto.idProvince) }
            : {}),
          ...(dto.idCity !== undefined
            ? { regencyId: String(dto.idCity) }
            : {}),
        },
        tx,
      );

      if (passwordHash !== undefined) {
        await this.activityHistoryService.record(
          {
            idUser: user.sub,
            idAdmin: null,
            relationId: user.sub,
            module: 'Auth - Surveyor Profile Update',
            activity: 'Changed own password',
          },
          tx,
        );
      }

      return result;
    });

    return toResponseDto(UserSurveyorResponseDto, updated);
  }

  async updateSurveyorStatus(
    id: number,
    dto: UpdateSurveyorStatusDto,
    user: JwtPayload,
  ) {
    const surveyor = await this.userSurveyorRepository.findById(id);
    if (!surveyor) {
      throw new NotFoundException('Data Surveyor tidak ditemukan');
    }

    const updated = await this.transactionService.run(async (tx) => {
      const result = await this.userSurveyorRepository.update(
        id,
        { status: dto.status },
        tx,
      );

      await this.activityHistoryService.record(
        {
          idUser: null,
          idAdmin: user.sub,
          relationId: id,
          module: 'Auth - Surveyor Status Update',
          activity: `Changed surveyor status to ${dto.status}`,
        },
        tx,
      );

      return result;
    });

    return toResponseDto(UserSurveyorResponseDto, updated);
  }

  async approveSurveyor(
    idSurveyor: number,
    dto: ApproveSurveyorDto,
    admin: JwtPayload,
  ) {
    const surveyor = await this.userSurveyorRepository.findById(idSurveyor);
    if (!surveyor) {
      throw new NotFoundException('Data Surveyor tidak ditemukan');
    }
    if (surveyor.status !== SurveyorStatus.Pending) {
      throw new ConflictException(
        `Status surveyor saat ini ${surveyor.status}`,
      );
    }

    const approval = await this.transactionService.run(async (tx) => {
      const created = await this.approvalUserRepository.decide(
        {
          idSurveyor,
          idAdmin: admin.sub,
          status: dto.status,
          description: dto.description,
        },
        tx,
      );

      await this.activityHistoryService.record(
        {
          idUser: null,
          idAdmin: admin.sub,
          relationId: created.approvalId,
          module: 'Auth - Surveyor Approval Admin',
          activity:
            dto.status === 'Approved'
              ? 'Approved surveyor registration'
              : 'Rejected surveyor registration',
        },
        tx,
      );

      return created;
    });

    return toResponseDto(ApprovalUserResponseDto, approval);
  }

  async listSurveyors(query: ListSurveyorDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [items, total] = await this.userSurveyorRepository.findPage({
      status: query.status,
      nip: query.nip,
      nama: query.nama,
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items: items.map((item) => toResponseDto(UserSurveyorResponseDto, item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
