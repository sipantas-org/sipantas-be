import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  SurveyRepository,
  CreateSurveyFileDetailItem,
} from './repositories/survey.repository.js';
import { SurveyReferenceRepository } from './repositories/survey-reference.repository.js';
import { CreateSurveyDto, SurveyFileItemDto } from './dto/create-survey.dto.js';
import { UpdateSurveyDto } from './dto/update-survey.dto.js';
import { UpdateSurveyStatusDto } from './dto/update-survey-status.dto.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { SurveyStatus } from '../../generated/prisma/enums.js';
import { QuerySurveyDto } from './dto/query-survey.dto.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { calculateDamageLevelAndScore } from './utils/damage-level.util.js';

/** Relasi wilayah opsional: id terisi = connect, string kosong/null = disconnect. */
function connectOrDisconnect(id: string | null) {
  return id ? { connect: { id } } : { disconnect: true };
}

@Injectable()
export class SurveyService {
  constructor(
    private readonly surveyRepository: SurveyRepository,
    private readonly referenceRepository: SurveyReferenceRepository,
    private readonly activityHistoryService: ActivityHistoryService,
  ) {}

  private formatFiles(
    files?: SurveyFileItemDto[],
  ): CreateSurveyFileDetailItem[] | undefined {
    if (!files) return undefined;

    return files.map((item) => ({
      category: item.category,
      filePath: item.filePath,
      fileName: item.fileName,
    }));
  }

  async create(dto: CreateSurveyDto, userId: number) {
    const {
      disasterId,
      surveyorId,
      provinceId,
      regencyId,
      districtId,
      villageId,
      volumeUnitOther,
      files,
      furnitureDetails,
      housingDetails,
      lostDetails,
      ...rest
    } = dto;

    await this.validateForeignEntities({
      disasterId,
      surveyorId,
      provinceId,
      regencyId,
      districtId,
      villageId,
    });

    await this.validateUniqueHousingAssessmentParts(housingDetails);

    const { damageLevel, totalScore } =
      calculateDamageLevelAndScore(housingDetails);

    const data: Prisma.SurveyCreateInput = {
      ...rest,
      damageLevel,
      totalScore,
      volumeUnitOther: volumeUnitOther ?? '',
      ...(disasterId ? { disaster: { connect: { disasterId } } } : {}),
      ...(surveyorId ? { surveyor: { connect: { surveyorId } } } : {}),
      ...(provinceId ? { province: { connect: { id: provinceId } } } : {}),
      ...(regencyId ? { regency: { connect: { id: regencyId } } } : {}),
      ...(districtId ? { district: { connect: { id: districtId } } } : {}),
      ...(villageId ? { village: { connect: { id: villageId } } } : {}),
    };

    const created = await this.surveyRepository.createWithDetails({
      data,
      furnitureDetails,
      housingDetails,
      lostDetails,
      fileDetails: this.formatFiles(files),
    });

    if (created) {
      await this.activityHistoryService.record({
        idUser: userId,
        idAdmin: null,
        relationId: created.surveyId,
        module: 'Survey - Create',
        activity: 'Create survey',
      });
    }

    return created;
  }

  async findAll(query: QuerySurveyDto) {
    return this.surveyRepository.findAll(query);
  }

  async findOne(id: number) {
    const survey = await this.surveyRepository.findById(id);
    if (!survey) {
      throw new NotFoundException(`Survey tidak ditemukan`);
    }
    return survey;
  }

  async update(id: number, dto: UpdateSurveyDto, userId: number) {
    const survey = await this.findOne(id);

    const allowedStatuses: SurveyStatus[] = [
      SurveyStatus.Pending,
      SurveyStatus.OnVerification,
    ];

    if (!allowedStatuses.includes(survey.surveyStatus)) {
      throw new BadRequestException(
        `Hanya survei dengan status ${allowedStatuses.join(' atau ')} yang dapat diupdate`,
      );
    }

    // Survei yang sedang diverifikasi (karena komplain) kembali ke Pending setelah diperbaiki
    const isOnVerification =
      survey.surveyStatus === SurveyStatus.OnVerification;

    const {
      provinceId,
      regencyId,
      districtId,
      villageId,
      volumeUnitOther,
      files,
      furnitureDetails,
      housingDetails,
      lostDetails,
      ...rest
    } = dto;

    await this.validateForeignEntities({
      provinceId,
      regencyId,
      districtId,
      villageId,
    });

    if (housingDetails !== undefined) {
      await this.validateUniqueHousingAssessmentParts(housingDetails);
    }

    const damageAssessment =
      housingDetails !== undefined
        ? calculateDamageLevelAndScore(housingDetails)
        : undefined;

    const data: Prisma.SurveyUpdateInput = {
      ...rest,
      ...(isOnVerification ? { surveyStatus: SurveyStatus.Pending } : {}),
      ...(damageAssessment !== undefined
        ? {
            damageLevel: damageAssessment.damageLevel,
            totalScore: damageAssessment.totalScore,
          }
        : {}),
      ...(volumeUnitOther !== undefined
        ? { volumeUnitOther: volumeUnitOther ?? '' }
        : {}),
      ...(provinceId !== undefined
        ? { province: connectOrDisconnect(provinceId) }
        : {}),
      ...(regencyId !== undefined
        ? { regency: connectOrDisconnect(regencyId) }
        : {}),
      ...(districtId !== undefined
        ? { district: connectOrDisconnect(districtId) }
        : {}),
      ...(villageId !== undefined
        ? { village: connectOrDisconnect(villageId) }
        : {}),
    };

    const updatedSurvey = await this.surveyRepository.updateWithDetails(id, {
      data,
      furnitureDetails,
      housingDetails,
      lostDetails,
      fileDetails: files !== undefined ? this.formatFiles(files) : undefined,
    });

    if (isOnVerification) {
      await this.referenceRepository.completeOnProgressComplain(id);
    }

    await this.activityHistoryService.record({
      idUser: userId,
      idAdmin: null,
      relationId: id,
      module: 'Survey - Update',
      activity: 'Update survey',
    });

    return updatedSurvey;
  }

  async updateStatus(id: number, dto: UpdateSurveyStatusDto, userId: number) {
    const survey = await this.findOne(id);
    const currentStatus = survey.surveyStatus;
    const targetStatus = dto.surveyStatus;

    if (
      targetStatus === SurveyStatus.OnBudgeting &&
      (!dto.sourceOfBudgetting || !dto.sourceOfBudgetting.trim())
    ) {
      throw new BadRequestException(
        `Source of Budgetting wajib diisi ketika status diubah ke ${SurveyStatus.OnBudgeting}`,
      );
    }

    // Transisi yang diizinkan: Pending -> OnBudgeting -> Completed
    switch (targetStatus) {
      case SurveyStatus.OnBudgeting:
        if (currentStatus !== SurveyStatus.Pending) {
          throw new BadRequestException(
            `Status hanya dapat diubah ke ${targetStatus} jika status saat ini adalah ${SurveyStatus.Pending}`,
          );
        }
        break;
      case SurveyStatus.Completed:
        if (currentStatus !== SurveyStatus.OnBudgeting) {
          throw new BadRequestException(
            `Status hanya dapat diubah ke ${targetStatus} jika status saat ini adalah ${SurveyStatus.OnBudgeting}`,
          );
        }
        break;
      default:
        throw new BadRequestException(
          `Perubahan ke status ${targetStatus} tidak dapat dilakukan`,
        );
    }

    const updated = await this.surveyRepository.update(id, {
      surveyStatus: dto.surveyStatus,
      ...(dto.sourceOfBudgetting !== undefined
        ? { sourceOfBudgetting: dto.sourceOfBudgetting }
        : {}),
    });

    await this.activityHistoryService.record({
      idUser: userId,
      idAdmin: null,
      relationId: id,
      module: 'Survey - Update Status',
      activity: `Update survey status to ${dto.surveyStatus}`,
    });

    return updated;
  }

  async remove(id: number, userId: number) {
    const survey = await this.findOne(id);
    if (survey.surveyStatus !== SurveyStatus.Pending) {
      throw new BadRequestException(
        `Hanya survei dengan status ${SurveyStatus.Pending} yang dapat dihapus`,
      );
    }
    const deleted = await this.surveyRepository.delete(id);
    await this.activityHistoryService.record({
      idUser: userId,
      idAdmin: null,
      relationId: id,
      module: 'Survey - Delete',
      activity: 'Delete survey',
    });
    return deleted;
  }

  /** Semua pengecekan berjalan paralel; error pertama yang dilempar. */
  private async validateForeignEntities(params: {
    disasterId?: number;
    surveyorId?: number;
    provinceId?: string;
    regencyId?: string;
    districtId?: string;
    villageId?: string;
  }) {
    const repo = this.referenceRepository;
    const validations: Promise<void>[] = [];

    const assertExists = (check: Promise<boolean>, message: string) =>
      validations.push(
        check.then((exists) => {
          if (!exists) throw new NotFoundException(message);
        }),
      );

    if (params.disasterId !== undefined) {
      assertExists(
        repo.disasterExists(params.disasterId),
        'Bencana tidak ditemukan',
      );
    }

    if (params.surveyorId !== undefined) {
      validations.push(
        repo.findSurveyorArea(params.surveyorId).then((surveyor) => {
          if (!surveyor) {
            throw new NotFoundException(`Surveyor tidak ditemukan`);
          }
          if (
            surveyor.provinceId !== params.provinceId ||
            surveyor.regencyId !== params.regencyId
          ) {
            throw new BadRequestException(
              'Provinsi dan kabupaten/kota survei harus sesuai dengan wilayah tugas surveyor',
            );
          }
        }),
      );
    }

    if (params.provinceId) {
      assertExists(
        repo.provinceExists(params.provinceId),
        'Provinsi tidak ditemukan',
      );
    }
    if (params.regencyId) {
      assertExists(
        repo.regencyExists(params.regencyId),
        'Kabupaten/Kota tidak ditemukan',
      );
    }
    if (params.districtId) {
      assertExists(
        repo.districtExists(params.districtId),
        'Kecamatan tidak ditemukan',
      );
    }
    if (params.villageId) {
      assertExists(
        repo.villageExists(params.villageId),
        'Kelurahan/Desa tidak ditemukan',
      );
    }

    await Promise.all(validations);
  }

  private async validateUniqueHousingAssessmentParts(
    housingDetails?: Array<{
      housingDamageAssessmentId?: number;
      housingAssessmentPartId?: number;
    }>,
  ) {
    if (!housingDetails || housingDetails.length === 0) return;

    const partIds: number[] = [];

    for (const item of housingDetails) {
      if (item.housingAssessmentPartId) {
        partIds.push(item.housingAssessmentPartId);
      } else if (item.housingDamageAssessmentId) {
        const partId =
          await this.referenceRepository.findHousingAssessmentPartId(
            item.housingDamageAssessmentId,
          );
        if (partId) {
          partIds.push(partId);
        }
      }
    }

    if (new Set(partIds).size !== partIds.length) {
      throw new BadRequestException(
        'Setiap bagian rumah hanya boleh dinilai maksimal 1 kali dalam tiap survei.',
      );
    }
  }
}
