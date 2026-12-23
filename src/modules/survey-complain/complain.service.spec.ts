import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  ComplainAction,
  ComplainStatus,
  SurveyStatus,
} from '../../generated/prisma/enums.js';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface.js';
import { ComplainService } from './complain.service.js';
import { ComplainRepository } from './repositories/complain.repository.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';

describe('ComplainService', () => {
  const baseSurvey = {
    surveyId: 12,
    surveyStatus: 'Pending',
    nik: '3201123456780001',
    assetName: 'Rumah Pak Budi',
    addressDetail: 'Jl. Merdeka No. 10',
    authority: 'KabupatenKota',
    latitude: '-6.2088',
    longitude: '106.8456',
    damageLevel: 'Sedang',
    volume: '150',
    volumeUnit: 'm2',
    disasterId: 3,
    provinceId: '32',
    regencyId: '32.03',
    districtId: '32.03.01',
    villageId: '32.03.01.1001',
    createdAt: new Date('2026-10-22T03:00:00.000Z'),
    province: { id: '32', name: 'Jawa Barat' },
    regency: { id: '32.03', name: 'Kabupaten Cianjur' },
    district: { id: '32.03.01', name: 'Cianjur' },
    village: { id: '32.03.01.1001', name: 'Sukamanah' },
    housingDetails: [
      { housingDamageAssessmentId: 1, totalUnit: 3, score: 15 },
      { housingDamageAssessmentId: 4, totalUnit: 2, score: 11 },
    ],
    fileDetails: [
      {
        category: 'Pondasi/Sloof',
        filePath: 'complains/survey-12/pondasi-sloof',
        fileName: 'foto-1.jpg',
      },
    ],
  };

  const complainRepository = {
    findSurveyForComplain: vi.fn(),
    findActiveBySurveyId: vi.fn(),
    create: vi.fn(),
    findLatestPendingSurveyByNik: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    updateStatusWithTransaction: vi.fn(),
    delete: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: ComplainService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ComplainService,
        { provide: ComplainRepository, useValue: complainRepository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(ComplainService);
  });

  describe('searchPendingSurveyByNik', () => {
    it('(a) mengembalikan housingDetails & fileDetails, tanpa surveyor/harga/furnitureDetails/lostDetails', async () => {
      complainRepository.findLatestPendingSurveyByNik.mockResolvedValue(
        baseSurvey,
      );

      const result = (await service.searchPendingSurveyByNik(
        '3201123456780001',
      )) as unknown as Record<string, unknown>;

      expect(result.housingDetails).toEqual(baseSurvey.housingDetails);
      expect(result.fileDetails).toEqual(baseSurvey.fileDetails);

      expect(result).not.toHaveProperty('surveyor');
      expect(result).not.toHaveProperty('surveyorId');
      expect(result).not.toHaveProperty('totalPriceUnit');
      expect(result).not.toHaveProperty('totalPriceFurniture');
      expect(result).not.toHaveProperty('totalScore');
      expect(result).not.toHaveProperty('sourceOfBudgetting');
      expect(result).not.toHaveProperty('furnitureDetails');
      expect(result).not.toHaveProperty('lostDetails');
      expect(result).not.toHaveProperty('updatedAt');
    });

    it('(b) melempar 404 dengan pesan tetap saat tidak ada survei untuk NIK tersebut', async () => {
      complainRepository.findLatestPendingSurveyByNik.mockResolvedValue(null);

      await expect(
        service.searchPendingSurveyByNik('9999999999999999'),
      ).rejects.toThrow(NotFoundException);

      await expect(
        service.searchPendingSurveyByNik('9999999999999999'),
      ).rejects.toThrow('Tidak ditemukan survei untuk NIK tersebut.');
    });

    it('(c) mengembalikan survei terbaru saat repository memilihkan beberapa survei Pending (diurutkan createdAt desc)', async () => {
      const newestSurvey = {
        ...baseSurvey,
        surveyId: 99,
        createdAt: new Date('2026-10-30T10:00:00.000Z'),
      };

      complainRepository.findLatestPendingSurveyByNik.mockResolvedValue(
        newestSurvey,
      );

      const result = (await service.searchPendingSurveyByNik(
        '3201123456780001',
      )) as unknown as Record<string, unknown>;

      expect(result.surveyId).toBe(99);
    });

    it('melempar NotFoundException jika survei berstatus OnComplain atau OnVerification', async () => {
      complainRepository.findLatestPendingSurveyByNik.mockResolvedValueOnce({
        ...baseSurvey,
        surveyStatus: SurveyStatus.OnComplain,
      });

      await expect(
        service.searchPendingSurveyByNik('3201123456780001'),
      ).rejects.toThrow('Komplain untuk survei sedang dalam proses.');

      complainRepository.findLatestPendingSurveyByNik.mockResolvedValueOnce({
        ...baseSurvey,
        surveyStatus: SurveyStatus.OnVerification,
      });

      await expect(
        service.searchPendingSurveyByNik('3201123456780001'),
      ).rejects.toThrow('Komplain untuk survei sedang dalam proses.');
    });

    it('melempar NotFoundException jika status survei bukan Pending (mis. Completed)', async () => {
      complainRepository.findLatestPendingSurveyByNik.mockResolvedValue({
        ...baseSurvey,
        surveyStatus: SurveyStatus.Completed,
      });

      await expect(
        service.searchPendingSurveyByNik('3201123456780001'),
      ).rejects.toThrow(
        'Tidak bisa melakukan pengajuan komplain untuk survei ini.',
      );
    });
  });

  describe('create', () => {
    const createDto = {
      surveyId: 12,
      complainantName: 'Budi',
      complainantPhone: '081234567890',
      description: 'Kerusakan seharusnya Berat',
    };

    it('melempar NotFoundException jika survei tidak ditemukan', async () => {
      complainRepository.findSurveyForComplain.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('melempar BadRequestException jika status survei bukan Pending', async () => {
      complainRepository.findSurveyForComplain.mockResolvedValue({
        surveyStatus: SurveyStatus.OnBudgeting,
        nik: '3201123456780001',
      });

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('melempar BadRequestException jika masih ada komplain aktif pada survei', async () => {
      complainRepository.findSurveyForComplain.mockResolvedValue({
        surveyStatus: SurveyStatus.Pending,
        nik: '3201123456780001',
      });
      complainRepository.findActiveBySurveyId.mockResolvedValue({
        complainId: 5,
      });

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('membuat komplain memakai NIK survei dan mencatat aktivitas tanpa user (Basic Auth)', async () => {
      complainRepository.findSurveyForComplain.mockResolvedValue({
        surveyStatus: SurveyStatus.Pending,
        nik: '3201123456780001',
      });
      complainRepository.findActiveBySurveyId.mockResolvedValue(null);
      complainRepository.create.mockResolvedValue({
        complainId: 33,
        surveyId: 12,
        complainantName: 'Budi',
        complainantNik: '3201123456780001',
        complainantPhone: '081234567890',
        description: 'Kerusakan seharusnya Berat',
        status: ComplainStatus.Pending,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.create(createDto);

      expect(complainRepository.create).toHaveBeenCalledWith({
        surveyId: 12,
        complainantName: 'Budi',
        complainantNik: '3201123456780001',
        complainantPhone: '081234567890',
        description: 'Kerusakan seharusnya Berat',
        files: undefined,
      });
      expect(activityHistoryService.record).toHaveBeenCalledWith({
        idUser: null,
        idAdmin: null,
        relationId: 33,
        module: 'Survey Complain - Create',
        activity: 'Submitted complaint for survey #12',
      });
      expect(result.complainId).toBe(33);
    });
  });

  describe('findAll, findOne, updateStatus, remove', () => {
    const adminUser: JwtPayload = {
      sub: 1,
      email: 'admin@sipantas.id',
      userType: 'admin',
    };

    it('meneruskan findAll ke repository', async () => {
      complainRepository.findAll.mockResolvedValue({ data: [], pagination: {} });
      await service.findAll({ page: 1, limit: 10 });
      expect(complainRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
      });
    });

    it('melempar NotFoundException jika findOne tidak menemukan komplain', async () => {
      complainRepository.findById.mockResolvedValue(null);
      await expect(service.findOne(77)).rejects.toThrow(NotFoundException);
    });

    it('mengubah komplain ke OnProgress dan survei ke OnVerification saat action Resolved', async () => {
      complainRepository.findById.mockResolvedValue({
        complainId: 10,
        surveyId: 12,
        status: ComplainStatus.Pending,
        description: 'Keluhan',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      complainRepository.updateStatusWithTransaction.mockResolvedValue({
        complainId: 10,
        surveyId: 12,
        status: ComplainStatus.OnProgress,
        action: ComplainAction.Resolved,
        responseNotes: 'Dicek ulang',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.updateStatus(
        10,
        { action: ComplainAction.Resolved, description: 'Dicek ulang' },
        adminUser,
      );

      expect(
        complainRepository.updateStatusWithTransaction,
      ).toHaveBeenCalledWith({
        complainId: 10,
        status: ComplainStatus.OnProgress,
        action: ComplainAction.Resolved,
        responseNotes: 'Dicek ulang',
        surveyUpdate: {
          surveyId: 12,
          surveyStatus: SurveyStatus.OnVerification,
        },
      });
      expect(activityHistoryService.record).toHaveBeenCalledWith({
        idUser: null,
        idAdmin: 1,
        relationId: 10,
        module: 'Survey Complain - Status Update',
        activity: `Updated complaint status (action: ${ComplainAction.Resolved})`,
      });
      expect(result.status).toBe(ComplainStatus.OnProgress);
    });

    it('mengubah komplain ke Completed tanpa mengubah survei saat action Rejected', async () => {
      complainRepository.findById.mockResolvedValue({
        complainId: 10,
        surveyId: 12,
        status: ComplainStatus.Pending,
        description: 'Keluhan',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      complainRepository.updateStatusWithTransaction.mockResolvedValue({
        complainId: 10,
        surveyId: 12,
        status: ComplainStatus.Completed,
        action: ComplainAction.Rejected,
        responseNotes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await service.updateStatus(
        10,
        { action: ComplainAction.Rejected },
        { sub: 5, email: 's@b.c', userType: 'surveyor' },
      );

      expect(
        complainRepository.updateStatusWithTransaction,
      ).toHaveBeenCalledWith({
        complainId: 10,
        status: ComplainStatus.Completed,
        action: ComplainAction.Rejected,
        responseNotes: null,
        surveyUpdate: undefined,
      });
      expect(activityHistoryService.record).toHaveBeenCalledWith(
        expect.objectContaining({ idUser: 5, idAdmin: null }),
      );
    });

    it('menghapus komplain setelah memastikan datanya ada', async () => {
      complainRepository.findById.mockResolvedValue({
        complainId: 10,
        surveyId: 12,
        status: ComplainStatus.Pending,
        description: 'Keluhan',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      complainRepository.delete.mockResolvedValue({ complainId: 10 });

      await expect(service.remove(10)).resolves.toEqual({ complainId: 10 });
      expect(complainRepository.delete).toHaveBeenCalledWith(10);
    });
  });
});
