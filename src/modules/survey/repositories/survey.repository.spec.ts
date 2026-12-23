import { Test } from '@nestjs/testing';
import {
  Authority,
  DamageLevel,
  SurveyStatus,
} from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SurveyRepository } from './survey.repository.js';

describe('SurveyRepository', () => {
  const createTxMock = () => ({
    survey: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    surveyFurnitureDetail: {
      createMany: vi.fn(),
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    surveyHousingDetail: {
      createMany: vi.fn(),
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    surveyLostDetail: {
      createMany: vi.fn(),
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    surveyFileDetail: {
      createMany: vi.fn(),
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
  });

  let txMock = createTxMock();
  const prisma = {
    survey: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    surveyFurnitureDetail: { findMany: vi.fn() },
    surveyHousingDetail: { findMany: vi.fn() },
    surveyLostDetail: { findMany: vi.fn() },
    surveyFileDetail: {
      findMany: vi.fn(),
      createMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    housingDamageAssessment: { findMany: vi.fn() },
    $transaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn(txMock)),
  };

  let repository: SurveyRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    txMock = createTxMock();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(SurveyRepository);
  });

  it('create dan update memanggil prisma.survey', async () => {
    prisma.survey.create.mockResolvedValue({ surveyId: 1 });
    prisma.survey.update.mockResolvedValue({ surveyId: 1 });

    await repository.create({} as never);
    await repository.update(1, { assetName: 'Rumah Baru' });

    expect(prisma.survey.create).toHaveBeenCalledWith(
      expect.objectContaining({
        include: {
          province: true,
          regency: true,
          district: true,
          village: true,
        },
      }),
    );
    expect(prisma.survey.update).toHaveBeenCalledWith({
      where: { surveyId: 1 },
      data: { assetName: 'Rumah Baru' },
    });
  });

  it('createWithDetails menyimpan survey beserta detail dan mengembalikan findById', async () => {
    txMock.survey.create.mockResolvedValue({ surveyId: 10 });
    txMock.survey.findUnique.mockResolvedValue({ surveyId: 10, assetName: 'A' });
    txMock.surveyFurnitureDetail.findMany.mockResolvedValue([]);
    txMock.surveyHousingDetail.findMany.mockResolvedValue([]);
    txMock.surveyLostDetail.findMany.mockResolvedValue([
      {
        surveyLostDetailId: 1,
        LossAssessment: { typeOfLoss: 'income_lost' },
      },
    ]);
    txMock.surveyFileDetail.findMany.mockResolvedValue([]);

    const result = await repository.createWithDetails({
      data: {} as never,
      furnitureDetails: [{ furnitureName: 'Meja' } as never],
      housingDetails: [{ housingDamageAssessmentId: 1 } as never],
      lostDetails: [{ lossAssessmentId: 1 } as never],
      fileDetails: [
        { category: 'Pondasi', filePath: 'p', fileName: 'f.jpg' },
      ],
    });

    expect(txMock.surveyFurnitureDetail.createMany).toHaveBeenCalledOnce();
    expect(txMock.surveyHousingDetail.createMany).toHaveBeenCalledOnce();
    expect(txMock.surveyLostDetail.createMany).toHaveBeenCalledOnce();
    expect(txMock.surveyFileDetail.createMany).toHaveBeenCalledOnce();
    expect(result?.lostDetails[0]).toEqual({
      surveyLostDetailId: 1,
      typeOfLoss: 'income_lost',
    });
  });

  it('createFileDetails, syncFileDetails, dan findHousingAssessmentParts bekerja dengan tepat', async () => {
    await repository.createFileDetails(1, []);
    expect(prisma.surveyFileDetail.createMany).not.toHaveBeenCalled();

    await repository.createFileDetails(1, [
      { category: 'Atap', filePath: 'a', fileName: 'b.jpg' },
    ]);
    expect(prisma.surveyFileDetail.createMany).toHaveBeenCalledWith({
      data: [{ category: 'Atap', filePath: 'a', fileName: 'b.jpg', surveyId: 1 }],
    });

    await repository.syncFileDetails(1, []);
    expect(prisma.surveyFileDetail.deleteMany).toHaveBeenCalledWith({
      where: { surveyId: 1 },
    });

    prisma.housingDamageAssessment.findMany.mockResolvedValue([
      { housingDamageAssessmentId: 1, housingAssessmentPartId: 2 },
    ]);
    await expect(repository.findHousingAssessmentParts([1])).resolves.toEqual([
      { housingDamageAssessmentId: 1, housingAssessmentPartId: 2 },
    ]);
  });

  it('findAll memfilter tanggal dan containsFields lalu memetakan SurveyResponseDto', async () => {
    prisma.survey.findMany.mockResolvedValue([
      {
        surveyId: 1,
        surveyStatus: SurveyStatus.Pending,
        nik: '3201123456780001',
        assetName: 'Rumah Pak Budi',
        addressDetail: 'Jl. Merdeka',
        authority: Authority.Pusat,
        latitude: '-6.2',
        longitude: '106.8',
        damageLevel: DamageLevel.Ringan,
        volume: '100',
        volumeUnit: 'm2',
        totalScore: 25,
        totalPriceUnit: 5000000,
        totalPriceFurniture: 1000000,
        createdAt: new Date('2026-10-10T00:00:00Z'),
        updatedAt: new Date('2026-10-10T00:00:00Z'),
      },
    ]);
    prisma.survey.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 1,
      limit: 10,
      assetName: 'Budi',
      startDate: '2026-10-01',
      endDate: '2026-10-31',
    });

    expect(prisma.survey.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          assetName: { contains: 'Budi', mode: 'insensitive' },
          createdAt: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
        }),
      }),
    );
    expect(result.data[0]).toMatchObject({
      surveyId: 1,
      totalScore: '25',
      totalPriceUnit: '5000000',
    });
  });

  it('findById mengembalikan null jika survei tidak ditemukan', async () => {
    prisma.survey.findUnique.mockResolvedValue(null);
    await expect(repository.findById(999)).resolves.toBeNull();
  });

  it('updateWithDetails mengganti detail saat diberikan dan delete menghapus relasi dalam transaksi', async () => {
    txMock.survey.findUnique.mockResolvedValue({ surveyId: 1 });
    txMock.surveyFurnitureDetail.findMany.mockResolvedValue([]);
    txMock.surveyHousingDetail.findMany.mockResolvedValue([]);
    txMock.surveyLostDetail.findMany.mockResolvedValue([]);
    txMock.surveyFileDetail.findMany.mockResolvedValue([]);

    await repository.updateWithDetails(1, {
      data: { assetName: 'Updated' },
      furnitureDetails: [{ furnitureName: 'Kursi' } as never],
      housingDetails: [],
      lostDetails: [{ lossAssessmentId: 2 } as never],
      fileDetails: [{ category: 'Atap', filePath: 'a', fileName: 'x.jpg' }],
    });

    expect(txMock.survey.update).toHaveBeenCalledWith({
      where: { surveyId: 1 },
      data: { assetName: 'Updated' },
    });
    expect(txMock.surveyFurnitureDetail.deleteMany).toHaveBeenCalledWith({
      where: { surveyId: 1 },
    });
    expect(txMock.surveyFurnitureDetail.createMany).toHaveBeenCalledOnce();
    expect(txMock.surveyHousingDetail.deleteMany).toHaveBeenCalledOnce();
    expect(txMock.surveyHousingDetail.createMany).not.toHaveBeenCalled();
    expect(txMock.surveyLostDetail.createMany).toHaveBeenCalledOnce();
    expect(txMock.surveyFileDetail.deleteMany).toHaveBeenCalledOnce();
    expect(txMock.surveyFileDetail.createMany).toHaveBeenCalledOnce();

    txMock.survey.delete.mockResolvedValue({ surveyId: 1 });
    await expect(repository.delete(1)).resolves.toEqual({ surveyId: 1 });
    expect(txMock.survey.delete).toHaveBeenCalledWith({
      where: { surveyId: 1 },
    });
  });
});
