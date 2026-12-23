import { DamageLevel, SurveyStatus } from '../../generated/prisma/enums.js';

export interface SurveyStatusSummaryItem {
  key: string;
  label: string;
  count: number;
}

export interface DamageDistributionItem {
  level: string;
  count: number;
  percentage: number;
}

const SURVEY_STATUSES = [
  { key: SurveyStatus.Pending, label: 'Pending' },
  { key: SurveyStatus.OnVerification, label: 'Verifikasi' },
  { key: SurveyStatus.OnBudgeting, label: 'Penganggaran' },
  { key: SurveyStatus.Completed, label: 'Selesai' },
];

const DAMAGE_LEVELS = [
  { level: 'Rusak Berat', enumKey: DamageLevel.Berat },
  { level: 'Rusak Sedang', enumKey: DamageLevel.Sedang },
  { level: 'Rusak Ringan', enumKey: DamageLevel.Ringan },
  { level: 'TMK (Tidak Memenuhi Kriteria)', enumKey: DamageLevel.TMK },
];

/** Hasil groupBy status survei → ringkasan 4 status (OnComplain digabung ke Verifikasi). */
export function toSurveyStatusSummary(
  grouped: Array<{ surveyStatus: SurveyStatus; _count: { surveyId: number } }>,
): SurveyStatusSummaryItem[] {
  const countMap = new Map<SurveyStatus, number>();
  grouped.forEach((item) => {
    countMap.set(item.surveyStatus, item._count.surveyId);
  });

  return SURVEY_STATUSES.map((status) => {
    let count = countMap.get(status.key) ?? 0;
    if (status.key === SurveyStatus.OnVerification) {
      count += countMap.get(SurveyStatus.OnComplain) ?? 0;
    }
    return { key: status.key, label: status.label, count };
  });
}

/** Hasil groupBy tingkat kerusakan → jumlah dan persentase per tingkat. */
export function toDamageDistribution(
  grouped: Array<{ damageLevel: DamageLevel; _count: { surveyId: number } }>,
): DamageDistributionItem[] {
  const countMap = new Map<DamageLevel, number>();
  let totalSurveys = 0;

  grouped.forEach((item) => {
    countMap.set(item.damageLevel, item._count.surveyId);
    totalSurveys += item._count.surveyId;
  });

  return DAMAGE_LEVELS.map((dm) => {
    const count = countMap.get(dm.enumKey) ?? 0;
    const percentage =
      totalSurveys > 0 ? Number(((count / totalSurveys) * 100).toFixed(1)) : 0;
    return { level: dm.level, count, percentage };
  });
}
