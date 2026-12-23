import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  Authority,
  DamageLevel,
  SurveyStatus,
} from '../../generated/prisma/enums.js';
import { ActivityHistoryService } from '../activity-history/activity-history.service.js';
import { SurveyReferenceRepository } from './repositories/survey-reference.repository.js';
import { SurveyRepository } from './repositories/survey.repository.js';
import { SurveyService } from './survey.service.js';
import type { CreateSurveyDto } from './dto/create-survey.dto.js';

describe('SurveyService', () => {
  const surveyRepository = {
    createWithDetails: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    updateWithDetails: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const referenceRepository = {
    disasterExists: vi.fn(),
    findSurveyorArea: vi.fn(),
    provinceExists: vi.fn(),
    regencyExists: vi.fn(),
    districtExists: vi.fn(),
    villageExists: vi.fn(),
    findHousingAssessmentPartId: vi.fn(),
    completeOnProgressComplain: vi.fn(),
  };

  const activityHistoryService = {
    record: vi.fn(),
  };

  let service: SurveyService;

  const baseDto = {
    disasterId: 1,
    sectorId: 2,
    surveyorId: 3,
    surveyStatus: SurveyStatus.Pending,
    provinceId: '32',
    regencyId: '32.03',
    districtId: '32.03.01',
    villageId: '32.03.01.1001',
    addressDetail: 'Jl. Merdeka No. 1',
    authority: Authority.KabupatenKota,
    nik: '3201123456780001',
    assetName: 'Rumah Warga',
    latitude: '-6.8',
    longitude: '107.1',
    volume: '100',
    volumeUnit: 'm2',
    totalPriceUnit: 50000000,
    totalPriceFurniture: 5000000,
    surveyFolderPath: '1700000',
    housingDetails: [
      { housingDamageAssessmentId: 1, totalUnit: 2, score: 40 },
      { housingDamageAssessmentId: 2, totalUnit: 1, score: 35 },
    ],
    files: [
      {
        category: 'Pondasi',
        filePath: '1700000/pondasi',
        fileName: 'foto.jpg',
      },
    ],
  } satisfies CreateSurveyDto;

  beforeEach(async () => {
    vi.clearAllMocks();
    referenceRepository.disasterExists.mockResolvedValue(true);
    referenceRepository.findSurveyorArea.mockResolvedValue({
      provinceId: '32',
      regencyId: '32.03',
    });
    referenceRepository.provinceExists.mockResolvedValue(true);
    referenceRepository.regencyExists.mockResolvedValue(true);
    referenceRepository.districtExists.mockResolvedValue(true);
    referenceRepository.villageExists.mockResolvedValue(true);
    referenceRepository.findHousingAssessmentPartId
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(11);

    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyService,
        { provide: SurveyRepository, useValue: surveyRepository },
        { provide: SurveyReferenceRepository, useValue: referenceRepository },
        { provide: ActivityHistoryService, useValue: activityHistoryService },
      ],
    }).compile();

    service = moduleRef.get(SurveyService);
  });

  describe('create', () => {
    it('membuat survei, menghitung skor/tingkat kerusakan, dan mencatat activity history', async () => {
      surveyRepository.createWithDetails.mockResolvedValue({
        surveyId: 100,
        damageLevel: DamageLevel.Berat,
        totalScore: '75',
      });

      const result = await service.create(baseDto, 3);

      expect(surveyRepository.createWithDetails).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            damageLevel: DamageLevel.Berat,
            totalScore: '75',
            volumeUnitOther: '',
            disaster: { connect: { disasterId: 1 } },
            surveyor: { connect: { surveyorId: 3 } },
            province: { connect: { id: '32' } },
          }),
          fileDetails: [
            {
              category: 'Pondasi',
              filePath: '1700000/pondasi',
              fileName: 'foto.jpg',
            },
          ],
        }),
      );
      expect(activityHistoryService.record).toHaveBeenCalledWith({
        idUser: 3,
        idAdmin: null,
        relationId: 100,
        module: 'Survey - Create',
        activity: 'Create survey',
      });
      expect(result).toMatchObject({ surveyId: 100 });
    });

    it('melempar NotFoundException bila bencana atau surveyor tidak ditemukan', async () => {
      referenceRepository.disasterExists.mockResolvedValue(false);

      await expect(service.create(baseDto, 3)).rejects.toThrow(
        new NotFoundException('Bencana tidak ditemukan'),
      );

      referenceRepository.disasterExists.mockResolvedValue(true);
      referenceRepository.findSurveyorArea.mockResolvedValue(null);

      await expect(service.create(baseDto, 3)).rejects.toThrow(
        new NotFoundException('Surveyor tidak ditemukan'),
      );
    });

    it('melempar BadRequestException bila wilayah survei tidak cocok dengan wilayah tugas surveyor', async () => {
      referenceRepository.findSurveyorArea.mockResolvedValue({
        provinceId: '33',
        regencyId: '33.01',
      });

      await expect(service.create(baseDto, 3)).rejects.toThrow(
        new BadRequestException(
          'Provinsi dan kabupaten/kota survei harus sesuai dengan wilayah tugas surveyor',
        ),
      );
    });

    it('melempar BadRequestException bila terdapat penilaian bagian rumah yang duplikat', async () => {
      referenceRepository.findHousingAssessmentPartId.mockReset();
      referenceRepository.findHousingAssessmentPartId
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(10);

      await expect(service.create(baseDto, 3)).rejects.toThrow(
        new BadRequestException(
          'Setiap bagian rumah hanya boleh dinilai maksimal 1 kali dalam tiap survei.',
        ),
      );
    });

    it('juga mendeteksi duplikat dari housingAssessmentPartId langsung', async () => {
      await expect(
        service.create(
          {
            ...baseDto,
            housingDetails: [
              { housingAssessmentPartId: 5, totalUnit: 1, score: 10 },
              { housingAssessmentPartId: 5, totalUnit: 2, score: 20 },
            ],
          } as unknown as CreateSurveyDto,
          3,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll & findOne', () => {
    it('meneruskan query ke repository pada findAll', async () => {
      surveyRepository.findAll.mockResolvedValue({ data: [], pagination: {} });
      await service.findAll({ page: 1, limit: 10 });
      expect(surveyRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
      });
    });

    it('melempar NotFoundException pada findOne jika survei tidak ditemukan', async () => {
      surveyRepository.findById.mockResolvedValue(null);
      await expect(service.findOne(999)).rejects.toThrow(
        new NotFoundException('Survey tidak ditemukan'),
      );
    });
  });

  describe('update', () => {
    it('menolak update jika status survei bukan Pending atau OnVerification', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.Completed,
      });

      await expect(
        service.update(1, { assetName: 'Baru' }, 3),
      ).rejects.toThrow(BadRequestException);
    });

    it('mengubah status OnVerification kembali ke Pending, menyelesaikan komplain OnProgress, dan disconnect wilayah kosong', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.OnVerification,
      });
      surveyRepository.updateWithDetails.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.Pending,
      });

      await service.update(
        1,
        {
          assetName: 'Rumah Diperbaiki',
          provinceId: '',
          regencyId: '32.03',
          housingDetails: [
            { housingDamageAssessmentId: 1, totalUnit: 1, score: 25 },
          ],
        },
        3,
      );

      expect(surveyRepository.updateWithDetails).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          data: expect.objectContaining({
            assetName: 'Rumah Diperbaiki',
            surveyStatus: SurveyStatus.Pending,
            damageLevel: DamageLevel.Ringan,
            totalScore: '25',
            province: { disconnect: true },
            regency: { connect: { id: '32.03' } },
          }),
        }),
      );
      expect(
        referenceRepository.completeOnProgressComplain,
      ).toHaveBeenCalledWith(1);
      expect(activityHistoryService.record).toHaveBeenCalledWith({
        idUser: 3,
        idAdmin: null,
        relationId: 1,
        module: 'Survey - Update',
        activity: 'Update survey',
      });
    });

    it('tidak memanggil completeOnProgressComplain saat status awal adalah Pending', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 2,
        surveyStatus: SurveyStatus.Pending,
      });
      surveyRepository.updateWithDetails.mockResolvedValue({ surveyId: 2 });

      await service.update(2, { assetName: 'Update Biasa' }, 3);

      expect(
        referenceRepository.completeOnProgressComplain,
      ).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('mewajibkan sourceOfBudgetting saat transisi ke OnBudgeting', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.Pending,
      });

      await expect(
        service.updateStatus(
          1,
          { surveyStatus: SurveyStatus.OnBudgeting, sourceOfBudgetting: '   ' },
          3,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('mengizinkan Pending -> OnBudgeting dengan sourceOfBudgetting', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.Pending,
      });
      surveyRepository.update.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.OnBudgeting,
      });

      await service.updateStatus(
        1,
        {
          surveyStatus: SurveyStatus.OnBudgeting,
          sourceOfBudgetting: 'APBD',
        },
        3,
      );

      expect(surveyRepository.update).toHaveBeenCalledWith(1, {
        surveyStatus: SurveyStatus.OnBudgeting,
        sourceOfBudgetting: 'APBD',
      });
      expect(activityHistoryService.record).toHaveBeenCalledWith({
        idUser: 3,
        idAdmin: null,
        relationId: 1,
        module: 'Survey - Update Status',
        activity: `Update survey status to ${SurveyStatus.OnBudgeting}`,
      });
    });

    it('mengizinkan OnBudgeting -> Completed', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.OnBudgeting,
      });
      surveyRepository.update.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.Completed,
      });

      await service.updateStatus(
        1,
        { surveyStatus: SurveyStatus.Completed },
        3,
      );

      expect(surveyRepository.update).toHaveBeenCalledWith(1, {
        surveyStatus: SurveyStatus.Completed,
      });
    });

    it('menolak transisi status yang tidak valid', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.Pending,
      });

      await expect(
        service.updateStatus(
          1,
          { surveyStatus: SurveyStatus.Completed },
          3,
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.updateStatus(1, { surveyStatus: SurveyStatus.Pending }, 3),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('menolak penghapusan jika status survei bukan Pending', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.OnBudgeting,
      });

      await expect(service.remove(1, 3)).rejects.toThrow(BadRequestException);
    });

    it('menghapus survei berstatus Pending dan mencatat activity history', async () => {
      surveyRepository.findById.mockResolvedValue({
        surveyId: 1,
        surveyStatus: SurveyStatus.Pending,
      });
      surveyRepository.delete.mockResolvedValue({ surveyId: 1 });

      const result = await service.remove(1, 3);

      expect(surveyRepository.delete).toHaveBeenCalledWith(1);
      expect(activityHistoryService.record).toHaveBeenCalledWith({
        idUser: 3,
        idAdmin: null,
        relationId: 1,
        module: 'Survey - Delete',
        activity: 'Delete survey',
      });
      expect(result).toEqual({ surveyId: 1 });
    });
  });
});
