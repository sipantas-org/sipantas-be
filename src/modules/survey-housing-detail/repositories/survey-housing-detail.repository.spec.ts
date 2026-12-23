import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SurveyHousingDetailRepository } from './survey-housing-detail.repository.js';

describe('SurveyHousingDetailRepository', () => {
  const prisma = {
    surveyHousingDetail: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  let repository: SurveyHousingDetailRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        SurveyHousingDetailRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(SurveyHousingDetailRepository);
  });

  it('findAll memfilter surveyId dan housingDamageAssessmentId', async () => {
    prisma.surveyHousingDetail.findMany.mockResolvedValue([
      { surveyHousingDetailId: 1 },
    ]);
    prisma.surveyHousingDetail.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 1,
      limit: 5,
      surveyId: 3,
      housingDamageAssessmentId: 4,
    });

    expect(prisma.surveyHousingDetail.findMany).toHaveBeenCalledWith({
      where: {
        surveyId: 3,
        housingDamageAssessmentId: 4,
      },
      skip: 0,
      take: 5,
      orderBy: { surveyHousingDetailId: 'desc' },
    });
    expect(result.pagination.total).toBe(1);
  });

  it('create, findById, update, dan delete memanggil prisma.surveyHousingDetail', async () => {
    prisma.surveyHousingDetail.create.mockResolvedValue({
      surveyHousingDetailId: 1,
    });
    prisma.surveyHousingDetail.findUnique.mockResolvedValue({
      surveyHousingDetailId: 1,
    });
    prisma.surveyHousingDetail.update.mockResolvedValue({
      surveyHousingDetailId: 1,
    });
    prisma.surveyHousingDetail.delete.mockResolvedValue({
      surveyHousingDetailId: 1,
    });

    await repository.create({} as never);
    await repository.findById(1);
    await repository.update(1, {});
    await repository.delete(1);

    expect(prisma.surveyHousingDetail.findUnique).toHaveBeenCalledWith({
      where: { surveyHousingDetailId: 1 },
    });
    expect(prisma.surveyHousingDetail.delete).toHaveBeenCalledWith({
      where: { surveyHousingDetailId: 1 },
    });
  });
});
