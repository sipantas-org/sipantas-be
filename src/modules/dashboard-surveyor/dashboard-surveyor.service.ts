import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DashboardRepository } from '../dashboard/repositories/dashboard.repository.js';
import {
  type DamageDistributionItem,
  type SurveyStatusSummaryItem,
  toDamageDistribution,
  toSurveyStatusSummary,
} from '../dashboard/dashboard.mapper.js';

@Injectable()
export class DashboardSurveyorService {
  private readonly logger = new Logger(DashboardSurveyorService.name);

  constructor(private readonly dashboardRepository: DashboardRepository) {}

  /**
   * Mengambil distribusi tingkat kerusakan bangunan berdasarkan surveyor yang sedang login
   */
  async getDamageDistribution(
    surveyorId: number,
  ): Promise<DamageDistributionItem[]> {
    try {
      const grouped =
        await this.dashboardRepository.countSurveysByDamageLevel(surveyorId);
      return toDamageDistribution(grouped);
    } catch (error) {
      const message = 'Gagal mengambil distribusi kerusakan survei surveyor';
      this.logger.error(message, (error as Error)?.stack);
      throw new InternalServerErrorException(message);
    }
  }

  /**
   * Mengambil statistik status survei berdasarkan surveyor yang sedang login
   */
  async getSurveyStatusSummary(
    surveyorId: number,
  ): Promise<SurveyStatusSummaryItem[]> {
    try {
      const grouped =
        await this.dashboardRepository.countSurveysByStatus(surveyorId);
      return toSurveyStatusSummary(grouped);
    } catch (error) {
      const message = 'Gagal mengambil ringkasan status survei surveyor';
      this.logger.error(message, (error as Error)?.stack);
      throw new InternalServerErrorException(message);
    }
  }
}
