import { DamageLevel, SurveyStatus } from '../../generated/prisma/enums.js';
import {
  toDamageDistribution,
  toSurveyStatusSummary,
} from './dashboard.mapper.js';

describe('dashboard.mapper', () => {
  describe('toSurveyStatusSummary', () => {
    it('mengembalikan 4 status urut dan menggabungkan OnComplain ke OnVerification', () => {
      const result = toSurveyStatusSummary([
        { surveyStatus: SurveyStatus.Pending, _count: { surveyId: 5 } },
        { surveyStatus: SurveyStatus.OnVerification, _count: { surveyId: 2 } },
        { surveyStatus: SurveyStatus.OnComplain, _count: { surveyId: 3 } },
        { surveyStatus: SurveyStatus.Completed, _count: { surveyId: 10 } },
      ]);

      expect(result).toEqual([
        { key: SurveyStatus.Pending, label: 'Pending', count: 5 },
        { key: SurveyStatus.OnVerification, label: 'Verifikasi', count: 5 },
        { key: SurveyStatus.OnBudgeting, label: 'Penganggaran', count: 0 },
        { key: SurveyStatus.Completed, label: 'Selesai', count: 10 },
      ]);
    });
  });

  describe('toDamageDistribution', () => {
    it('menghitung jumlah dan persentase (1 desimal) per tingkat kerusakan', () => {
      const result = toDamageDistribution([
        { damageLevel: DamageLevel.Berat, _count: { surveyId: 1 } },
        { damageLevel: DamageLevel.Sedang, _count: { surveyId: 2 } },
        { damageLevel: DamageLevel.TMK, _count: { surveyId: 1 } },
      ]);

      expect(result).toEqual([
        { level: 'Rusak Berat', count: 1, percentage: 25 },
        { level: 'Rusak Sedang', count: 2, percentage: 50 },
        { level: 'Rusak Ringan', count: 0, percentage: 0 },
        { level: 'TMK (Tidak Memenuhi Kriteria)', count: 1, percentage: 25 },
      ]);
    });

    it('mengembalikan persentase 0 semua jika total survei kosong', () => {
      const result = toDamageDistribution([]);

      expect(result.every((item) => item.count === 0 && item.percentage === 0)).toBe(
        true,
      );
    });
  });
});
