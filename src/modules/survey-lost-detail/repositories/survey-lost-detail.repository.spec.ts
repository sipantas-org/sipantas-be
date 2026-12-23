import { Test } from '@nestjs/testing';
import { DurationUnit } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SurveyLostDetailRepository } from './survey-lost-detail.repository.js';

describe('SurveyLostDetailRepository', () => {
  const prisma = {
    surveyLostDetail: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: SurveyLostDetailRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyLostDetailRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(SurveyLostDetailRepository);
  });

  it('findAll memfilter search, surveyId, lossAssessmentId, dan durationUnit', async () => {
    prisma.surveyLostDetail.findMany.mockResolvedValue([
      { surveyLostDetailId: 1 },
    ]);
    prisma.surveyLostDetail.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 1,
      limit: 10,
      search: 'Sewa',
      surveyId: 2,
      lossAssessmentId: 3,
      durationUnit: DurationUnit.Bulan,
    });

    expect(prisma.surveyLostDetail.findMany).toHaveBeenCalledWith({
      where: {
        description: { contains: 'Sewa', mode: 'insensitive' },
        surveyId: 2,
        lossAssessmentId: 3,
        durationUnit: DurationUnit.Bulan,
      },
      skip: 0,
      take: 10,
      orderBy: { surveyLostDetailId: 'desc' },
    });
    expect(result.pagination.total).toBe(1);
  });

  it('create, findById, update, dan delete memanggil prisma.surveyLostDetail', async () => {
    prisma.surveyLostDetail.create.mockResolvedValue({
      surveyLostDetailId: 1,
    });
    prisma.surveyLostDetail.findUnique.mockResolvedValue({
      surveyLostDetailId: 1,
    });
    prisma.surveyLostDetail.update.mockResolvedValue({
      surveyLostDetailId: 1,
    });
    prisma.surveyLostDetail.delete.mockResolvedValue({
      surveyLostDetailId: 1,
    });

    await repository.create({} as never);
    await repository.findById(1);
    await repository.update(1, {});
    await repository.delete(1);

    expect(prisma.surveyLostDetail.findUnique).toHaveBeenCalledWith({
      where: { surveyLostDetailId: 1 },
    });
    expect(prisma.surveyLostDetail.delete).toHaveBeenCalledWith({
      where: { surveyLostDetailId: 1 },
    });
  });
});
