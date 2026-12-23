import { InternalServerErrorException, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DamageLevel, SurveyStatus } from '../../generated/prisma/enums.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardRepository } from './repositories/dashboard.repository.js';

describe('DashboardService', () => {
  const dashboardRepository = {
    countSurveysByStatus: vi.fn(),
    countSurveyorsByStatus: vi.fn(),
    countDisastersByStatus: vi.fn(),
    countSurveysByDamageLevel: vi.fn(),
    findMonthlySurveyTrends: vi.fn(),
    findSurveyCountPerDisaster: vi.fn(),
  };

  let service: DashboardService;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: DashboardRepository, useValue: dashboardRepository },
      ],
    }).compile();

    service = moduleRef.get(DashboardService);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('getSurveyStatusSummary memetakan hasil countSurveysByStatus', async () => {
    dashboardRepository.countSurveysByStatus.mockResolvedValue([
      { surveyStatus: SurveyStatus.Pending, _count: { surveyId: 4 } },
      { surveyStatus: SurveyStatus.OnComplain, _count: { surveyId: 2 } },
    ]);

    const result = await service.getSurveyStatusSummary();

    expect(result).toEqual([
      { key: SurveyStatus.Pending, label: 'Pending', count: 4 },
      { key: SurveyStatus.OnVerification, label: 'Verifikasi', count: 2 },
      { key: SurveyStatus.OnBudgeting, label: 'Penganggaran', count: 0 },
      { key: SurveyStatus.Completed, label: 'Selesai', count: 0 },
    ]);
  });

  it('getSurveyorApprovalSummary menggabungkan Active dan Approved serta menghitung Pending dan Rejected', async () => {
    dashboardRepository.countSurveyorsByStatus.mockResolvedValue([
      { status: 'Pending', _count: { surveyorId: 3 } },
      { status: 'Active', _count: { surveyorId: 7 } },
      { status: 'Approved', _count: { surveyorId: 2 } },
      { status: 'Rejected', _count: { surveyorId: 1 } },
    ]);

    await expect(service.getSurveyorApprovalSummary()).resolves.toEqual({
      pending: 3,
      approved: 9,
      rejected: 1,
    });
  });

  it('getDisasterSummary meneruskan ringkasan bencana dari repository', async () => {
    dashboardRepository.countDisastersByStatus.mockResolvedValue({
      total: 10,
      active: 6,
      inactive: 4,
    });

    await expect(service.getDisasterSummary()).resolves.toEqual({
      total: 10,
      active: 6,
      inactive: 4,
    });
  });

  it('getDamageDistribution menghitung distribusi kerusakan', async () => {
    dashboardRepository.countSurveysByDamageLevel.mockResolvedValue([
      { damageLevel: DamageLevel.Berat, _count: { surveyId: 3 } },
      { damageLevel: DamageLevel.Ringan, _count: { surveyId: 1 } },
    ]);

    const result = await service.getDamageDistribution();
    expect(result[0]).toEqual({
      level: 'Rusak Berat',
      count: 3,
      percentage: 75,
    });
    expect(result[2]).toEqual({
      level: 'Rusak Ringan',
      count: 1,
      percentage: 25,
    });
  });

  it('getMonthlyTrends mengisi bulan yang kosong dengan 0 selama N bulan terakhir', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T12:00:00Z'));

    dashboardRepository.findMonthlySurveyTrends.mockResolvedValue([
      { year_month: '2026-08', survey_count: 2n, total_loss: 1500000 },
      { year_month: '2026-10', survey_count: 5n, total_loss: null },
    ]);

    const result = await service.getMonthlyTrends(3);

    expect(dashboardRepository.findMonthlySurveyTrends).toHaveBeenCalledWith(
      new Date(2026, 7, 1, 0, 0, 0, 0),
    );
    expect(result).toEqual([
      { month: 'Agu', survey_count: 2, total_loss: 1500000 },
      { month: 'Sep', survey_count: 0, total_loss: 0 },
      { month: 'Okt', survey_count: 5, total_loss: 0 },
    ]);
  });

  it('getDisasterSurveyDistribution mengonversi count ke number', async () => {
    dashboardRepository.findSurveyCountPerDisaster.mockResolvedValue([
      { disaster_code: 'BNC202610-001', name: 'Gempa Cianjur', count: 12n },
    ]);

    const result = await service.getDisasterSurveyDistribution(5);

    expect(dashboardRepository.findSurveyCountPerDisaster).toHaveBeenCalledWith(
      5,
    );
    expect(result).toEqual([
      { disaster_code: 'BNC202610-001', name: 'Gempa Cianjur', count: 12 },
    ]);
  });

  it('membungkus error repository menjadi InternalServerErrorException dengan pesan aman', async () => {
    dashboardRepository.countDisastersByStatus.mockRejectedValue(
      new Error('raw SQL failure'),
    );

    await expect(service.getDisasterSummary()).rejects.toThrow(
      new InternalServerErrorException('Gagal mengambil ringkasan bencana'),
    );
  });
});
