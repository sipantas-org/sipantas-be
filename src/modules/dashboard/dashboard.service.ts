import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DashboardRepository } from './repositories/dashboard.repository.js';
import {
  type DamageDistributionItem,
  type SurveyStatusSummaryItem,
  toDamageDistribution,
  toSurveyStatusSummary,
} from './dashboard.mapper.js';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly dashboardRepository: DashboardRepository) {}

  /** Menjalankan query; error dicatat lalu diganti pesan yang aman untuk klien. */
  private async run<T>(errorMessage: string, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      this.logger.error(errorMessage, (error as Error)?.stack);
      throw new InternalServerErrorException(errorMessage);
    }
  }

  /**
   * 1. GET /dashboard/surveys/status-summary
   */
  getSurveyStatusSummary(): Promise<SurveyStatusSummaryItem[]> {
    return this.run('Gagal mengambil ringkasan status survei', async () =>
      toSurveyStatusSummary(
        await this.dashboardRepository.countSurveysByStatus(),
      ),
    );
  }

  /**
   * 2. GET /dashboard/surveyors/approval-summary
   */
  getSurveyorApprovalSummary(): Promise<{
    pending: number;
    approved: number;
    rejected: number;
  }> {
    return this.run(
      'Gagal mengambil ringkasan persetujuan surveyor',
      async () => {
        const grouped = await this.dashboardRepository.countSurveyorsByStatus();

        let pending = 0;
        let approved = 0;
        let rejected = 0;

        grouped.forEach((item) => {
          const statusStr = String(item.status).toLowerCase();
          if (statusStr === 'pending') {
            pending += item._count.surveyorId;
          } else if (statusStr === 'active' || statusStr === 'approved') {
            approved += item._count.surveyorId;
          } else if (statusStr === 'rejected') {
            rejected += item._count.surveyorId;
          }
        });

        return { pending, approved, rejected };
      },
    );
  }

  /**
   * 3. GET /dashboard/disasters/summary
   */
  getDisasterSummary(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    return this.run('Gagal mengambil ringkasan bencana', () =>
      this.dashboardRepository.countDisastersByStatus(),
    );
  }

  /**
   * 4. GET /dashboard/surveys/damage-distribution
   */
  getDamageDistribution(): Promise<DamageDistributionItem[]> {
    return this.run('Gagal mengambil distribusi kerusakan survei', async () =>
      toDamageDistribution(
        await this.dashboardRepository.countSurveysByDamageLevel(),
      ),
    );
  }

  /**
   * 5. GET /dashboard/trends/monthly
   * Mengambil tren survei dan kerugian finansial selama N bulan terakhir (default: 12 bulan)
   */
  getMonthlyTrends(
    months = 12,
  ): Promise<
    Array<{ month: string; survey_count: number; total_loss: number }>
  > {
    return this.run(
      'Gagal mengambil tren bulanan survei dan kerugian',
      async () => {
        const now = new Date();
        // Awal bulan untuk (months - 1) bulan yang lalu pada pukul 00:00:00
        const startDate = new Date(
          now.getFullYear(),
          now.getMonth() - (months - 1),
          1,
          0,
          0,
          0,
          0,
        );

        const rows =
          await this.dashboardRepository.findMonthlySurveyTrends(startDate);

        const dataMap = new Map<string, { count: number; loss: number }>();
        rows.forEach((row) => {
          dataMap.set(row.year_month, {
            count: Number(row.survey_count),
            loss: Number(row.total_loss ?? 0),
          });
        });

        const result: Array<{
          month: string;
          survey_count: number;
          total_loss: number;
        }> = [];

        for (let i = months - 1; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const found = dataMap.get(key);
          result.push({
            month: MONTH_NAMES[d.getMonth()],
            survey_count: found?.count ?? 0,
            total_loss: found?.loss ?? 0,
          });
        }

        return result;
      },
    );
  }

  /**
   * 6. GET /dashboard/disasters/survey-distribution
   */
  getDisasterSurveyDistribution(
    limit: number,
  ): Promise<Array<{ disaster_code: string; name: string; count: number }>> {
    return this.run(
      'Gagal mengambil distribusi survei per bencana',
      async () => {
        const result =
          await this.dashboardRepository.findSurveyCountPerDisaster(limit);

        return result.map((item) => ({
          disaster_code: item.disaster_code,
          name: item.name,
          count: Number(item.count),
        }));
      },
    );
  }
}
