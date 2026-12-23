import { InternalServerErrorException, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DamageLevel, SurveyStatus } from '../../generated/prisma/enums.js';
import { DashboardRepository } from '../dashboard/repositories/dashboard.repository.js';
import { DashboardSurveyorService } from './dashboard-surveyor.service.js';

describe('DashboardSurveyorService', () => {
  const dashboardRepository = {
    countSurveysByDamageLevel: vi.fn(),
    countSurveysByStatus: vi.fn(),
  };

  let service: DashboardSurveyorService;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        DashboardSurveyorService,
        { provide: DashboardRepository, useValue: dashboardRepository },
      ],
    }).compile();

    service = moduleRef.get(DashboardSurveyorService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mengembalikan distribusi kerusakan untuk surveyor tertentu', async () => {
    dashboardRepository.countSurveysByDamageLevel.mockResolvedValue([
      { damageLevel: DamageLevel.Sedang, _count: { surveyId: 4 } },
    ]);

    const result = await service.getDamageDistribution(7);

    expect(dashboardRepository.countSurveysByDamageLevel).toHaveBeenCalledWith(
      7,
    );
    expect(result[1]).toEqual({
      level: 'Rusak Sedang',
      count: 4,
      percentage: 100,
    });
  });

  it('mengembalikan ringkasan status survei untuk surveyor tertentu', async () => {
    dashboardRepository.countSurveysByStatus.mockResolvedValue([
      { surveyStatus: SurveyStatus.Pending, _count: { surveyId: 3 } },
    ]);

    const result = await service.getSurveyStatusSummary(7);

    expect(dashboardRepository.countSurveysByStatus).toHaveBeenCalledWith(7);
    expect(result[0]).toEqual({
      key: SurveyStatus.Pending,
      label: 'Pending',
      count: 3,
    });
  });

  it('melempar InternalServerErrorException saat repository gagal', async () => {
    dashboardRepository.countSurveysByDamageLevel.mockRejectedValue(
      new Error('DB error'),
    );
    dashboardRepository.countSurveysByStatus.mockRejectedValue(
      new Error('DB error'),
    );

    await expect(service.getDamageDistribution(7)).rejects.toThrow(
      new InternalServerErrorException(
        'Gagal mengambil distribusi kerusakan survei surveyor',
      ),
    );
    await expect(service.getSurveyStatusSummary(7)).rejects.toThrow(
      new InternalServerErrorException(
        'Gagal mengambil ringkasan status survei surveyor',
      ),
    );
  });
});
