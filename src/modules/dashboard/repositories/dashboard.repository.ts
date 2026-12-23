import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Tanpa `surveyorId` = semua survei; dengan `surveyorId` = survei milik surveyor itu. */
  countSurveysByStatus(surveyorId?: number) {
    return this.prisma.survey.groupBy({
      by: ['surveyStatus'],
      where: surveyorId === undefined ? undefined : { surveyorId },
      _count: { surveyId: true },
    });
  }

  countSurveyorsByStatus() {
    return this.prisma.userSurveyor.groupBy({
      by: ['status'],
      _count: { surveyorId: true },
    });
  }

  /** Tanpa `surveyorId` = semua survei; dengan `surveyorId` = survei milik surveyor itu. */
  countSurveysByDamageLevel(surveyorId?: number) {
    return this.prisma.survey.groupBy({
      by: ['damageLevel'],
      where: surveyorId === undefined ? undefined : { surveyorId },
      _count: { surveyId: true },
    });
  }

  async countDisastersByStatus(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    const [total, active, inactive] = await Promise.all([
      this.prisma.disaster.count(),
      this.prisma.disaster.count({
        where: { disasterStatus: { equals: 'Active' } },
      }),
      this.prisma.disaster.count({
        where: { disasterStatus: { in: ['Inactive'] } },
      }),
    ]);
    return { total, active, inactive };
  }

  /** Jumlah survei dan total kerugian per bulan (`YYYY-MM`) sejak `startDate`. */
  findMonthlySurveyTrends(startDate: Date) {
    return this.prisma.$queryRaw<
      Array<{
        year_month: string;
        survey_count: bigint | number;
        total_loss: bigint | number | null;
      }>
    >`
      SELECT 
        TO_CHAR("createdAt", 'YYYY-MM') AS year_month,
        COUNT("surveyId")::INTEGER AS survey_count,
        COALESCE(SUM("totalPriceUnit" + "totalPriceFurniture"), 0)::BIGINT AS total_loss
      FROM "Survey"
      WHERE "createdAt" >= ${startDate}
      GROUP BY year_month
      ORDER BY year_month ASC;
    `;
  }

  /** Bencana dengan jumlah survei terbanyak. */
  findSurveyCountPerDisaster(limit: number) {
    return this.prisma.$queryRaw<
      Array<{ disaster_code: string; name: string; count: bigint | number }>
    >`
      SELECT 
        d."disasterCode" AS disaster_code,
        d."disasterName" AS name,
        COUNT(s."surveyId")::INTEGER AS count
      FROM "Disaster" d
      LEFT JOIN "Survey" s ON d."disasterId" = s."disasterId"
      GROUP BY d."disasterId", d."disasterCode", d."disasterName"
      ORDER BY count DESC
      LIMIT ${limit};
    `;
  }
}
