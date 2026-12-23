import { Test } from '@nestjs/testing';
import {
  ComplainAction,
  ComplainStatus,
  SurveyStatus,
} from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ComplainRepository } from './complain.repository.js';

describe('ComplainRepository', () => {
  const createTxMock = () => ({
    survey: { update: vi.fn() },
    surveyComplain: { create: vi.fn(), update: vi.fn() },
  });

  let txMock = createTxMock();
  const prisma = {
    survey: { findFirst: vi.fn(), findUnique: vi.fn() },
    surveyHousingDetail: { findMany: vi.fn() },
    surveyComplain: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn(txMock)),
  };

  let repository: ComplainRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    txMock = createTxMock();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ComplainRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(ComplainRepository);
  });

  it('create mengubah status survei menjadi OnComplain dan membuat komplain beserta dokumen dalam transaksi', async () => {
    txMock.surveyComplain.create.mockResolvedValue({ complainId: 1 });

    const result = await repository.create({
      surveyId: 12,
      complainantName: 'Budi',
      complainantNik: '3201123456780001',
      description: 'Perlu cek ulang',
      files: [
        { category: 'Bukti', filePath: 'complains/12', fileName: 'foto.jpg' },
      ],
    });

    expect(txMock.survey.update).toHaveBeenCalledWith({
      where: { surveyId: 12 },
      data: { surveyStatus: SurveyStatus.OnComplain },
    });
    expect(txMock.surveyComplain.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        surveyId: 12,
        status: ComplainStatus.Pending,
        SurveyComplainDocument: {
          create: [
            {
              category: 'Bukti',
              filePath: 'complains/12',
              fileName: 'foto.jpg',
            },
          ],
        },
      }),
    });
    expect(result).toEqual({ complainId: 1 });
  });

  it('findAll memfilter status, nik, search dan memetakan ComplainResponseDto', async () => {
    prisma.surveyComplain.findMany.mockResolvedValue([
      {
        complainId: 1,
        surveyId: 12,
        description: 'Komplain',
        status: ComplainStatus.Pending,
        createdAt: new Date('2026-10-20T00:00:00Z'),
        updatedAt: new Date('2026-10-20T00:00:00Z'),
      },
    ]);
    prisma.surveyComplain.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 1,
      limit: 5,
      status: ComplainStatus.Pending,
      nik: '3201',
    });

    expect(prisma.surveyComplain.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: ComplainStatus.Pending,
          OR: [
            { complainantNik: { contains: '3201', mode: 'insensitive' } },
            { Survey: { nik: { contains: '3201', mode: 'insensitive' } } },
          ],
        }),
      }),
    );
    expect(result.data[0].complainId).toBe(1);

    await repository.findAll({ search: 'Budi' });
    expect(prisma.surveyComplain.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [
            { complainantName: { contains: 'Budi', mode: 'insensitive' } },
            { complainantNik: { contains: 'Budi', mode: 'insensitive' } },
            { complainantPhone: { contains: 'Budi', mode: 'insensitive' } },
          ],
        }),
      }),
    );
  });

  it('findById mengembalikan detail dengan fileComplain atau null jika tidak ditemukan', async () => {
    prisma.surveyComplain.findUnique
      .mockResolvedValueOnce({
        complainId: 1,
        SurveyComplainDocument: [{ documentId: 9 }],
      })
      .mockResolvedValueOnce(null);

    await expect(repository.findById(1)).resolves.toEqual({
      complainId: 1,
      fileComplain: [{ documentId: 9 }],
    });
    await expect(repository.findById(99)).resolves.toBeNull();
  });

  it('findLatestPendingSurveyByNik mengembalikan survei dengan fileDetails & housingDetails atau null', async () => {
    prisma.survey.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        surveyId: 12,
        nik: '3201',
        files: [{ category: 'Atap', filePath: 'p', fileName: 'f.jpg' }],
      });
    prisma.surveyHousingDetail.findMany.mockResolvedValue([
      { housingDamageAssessmentId: 1, totalUnit: 2, score: 10 },
    ]);

    await expect(repository.findLatestPendingSurveyByNik('999')).resolves.toBeNull();

    const found = await repository.findLatestPendingSurveyByNik('3201');
    expect(found).toEqual({
      surveyId: 12,
      nik: '3201',
      fileDetails: [{ category: 'Atap', filePath: 'p', fileName: 'f.jpg' }],
      housingDetails: [
        { housingDamageAssessmentId: 1, totalUnit: 2, score: 10 },
      ],
    });
  });

  it('findSurveyForComplain, findActiveBySurveyId, updateStatusWithTransaction, dan delete berjalan sesuai alur', async () => {
    prisma.survey.findUnique.mockResolvedValue({ surveyId: 12 });
    prisma.surveyComplain.findFirst.mockResolvedValue({ complainId: 5 });
    prisma.surveyComplain.delete.mockResolvedValue({ complainId: 5 });
    txMock.surveyComplain.update.mockResolvedValue({
      complainId: 5,
      status: ComplainStatus.OnProgress,
    });

    await repository.findSurveyForComplain(12);
    await repository.findActiveBySurveyId(12);
    await repository.updateStatusWithTransaction({
      complainId: 5,
      status: ComplainStatus.OnProgress,
      action: ComplainAction.Resolved,
      responseNotes: 'OK',
      surveyUpdate: {
        surveyId: 12,
        surveyStatus: SurveyStatus.OnVerification,
      },
    });
    await repository.delete(5);

    expect(txMock.survey.update).toHaveBeenCalledWith({
      where: { surveyId: 12 },
      data: { surveyStatus: SurveyStatus.OnVerification },
    });
    expect(txMock.surveyComplain.update).toHaveBeenCalledWith({
      where: { complainId: 5 },
      data: {
        status: ComplainStatus.OnProgress,
        action: ComplainAction.Resolved,
        responseNotes: 'OK',
      },
    });
    expect(prisma.surveyComplain.delete).toHaveBeenCalledWith({
      where: { complainId: 5 },
    });
  });
});
