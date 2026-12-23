import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { DashboardRepository } from './dashboard.repository.js';

describe('DashboardRepository', () => {
  const prisma = {
    survey: {
      groupBy: vi.fn(),
    },
    userSurveyor: {
      groupBy: vi.fn(),
    },
    disaster: {
      count: vi.fn(),
    },
    $queryRaw: vi.fn(),
  };

  let repository: DashboardRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        DashboardRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = moduleRef.get(DashboardRepository);
  });

  it('countSurveysByStatus mengelompokkan tanpa filter atau per surveyorId', async () => {
    prisma.survey.groupBy.mockResolvedValue([]);

    await repository.countSurveysByStatus();
    expect(prisma.survey.groupBy).toHaveBeenCalledWith({
      by: ['surveyStatus'],
      where: undefined,
      _count: { surveyId: true },
    });

    await repository.countSurveysByStatus(7);
    expect(prisma.survey.groupBy).toHaveBeenLastCalledWith({
      by: ['surveyStatus'],
      where: { surveyorId: 7 },
      _count: { surveyId: true },
    });
  });

  it('countSurveyorsByStatus dan countSurveysByDamageLevel memanggil groupBy Prisma', async () => {
    prisma.userSurveyor.groupBy.mockResolvedValue([]);
    prisma.survey.groupBy.mockResolvedValue([]);

    await repository.countSurveyorsByStatus();
    expect(prisma.userSurveyor.groupBy).toHaveBeenCalledWith({
      by: ['status'],
      _count: { surveyorId: true },
    });

    await repository.countSurveysByDamageLevel();
    expect(prisma.survey.groupBy).toHaveBeenNthCalledWith(1, {
      by: ['damageLevel'],
      where: undefined,
      _count: { surveyId: true },
    });

    await repository.countSurveysByDamageLevel(9);
    expect(prisma.survey.groupBy).toHaveBeenNthCalledWith(2, {
      by: ['damageLevel'],
      where: { surveyorId: 9 },
      _count: { surveyId: true },
    });
  });

  it('countDisastersByStatus menghitung total, active, dan inactive', async () => {
    prisma.disaster.count
      .mockResolvedValueOnce(15)
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(5);

    const result = await repository.countDisastersByStatus();

    expect(result).toEqual({ total: 15, active: 10, inactive: 5 });
    expect(prisma.disaster.count).toHaveBeenCalledTimes(3);
  });

  it('findMonthlySurveyTrends dan findSurveyCountPerDisaster menjalankan $queryRaw', async () => {
    prisma.$queryRaw
      .mockResolvedValueOnce([{ year_month: '2026-10', survey_count: 3, total_loss: 1000 }])
      .mockResolvedValueOnce([{ disaster_code: 'BNC202610-001', name: 'Banjir', count: 5 }]);

    const trends = await repository.findMonthlySurveyTrends(
      new Date('2026-01-01T00:00:00Z'),
    );
    const perDisaster = await repository.findSurveyCountPerDisaster(5);

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(trends).toHaveLength(1);
    expect(perDisaster).toHaveLength(1);
  });
});
