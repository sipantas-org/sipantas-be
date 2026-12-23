import { DamageLevel } from '../../../generated/prisma/enums.js';

export const DAMAGE_SCORE_THRESHOLDS = {
  HEAVY: 70,
  MEDIUM: 30,
  LIGHT: 20,
} as const;

/**
 * Menjumlahkan skor penilaian rumah lalu menentukan tingkat kerusakan:
 * > 70 Berat, > 30 Sedang, >= 20 Ringan, selain itu (atau tanpa data) TMK.
 */
export function calculateDamageLevelAndScore(
  housingDetails?: Array<{ score?: number | string }>,
): { damageLevel: DamageLevel; totalScore: string } {
  const totalHousingScore =
    housingDetails && housingDetails.length > 0
      ? housingDetails.reduce((sum, item) => sum + (Number(item.score) || 0), 0)
      : null;

  let damageLevel: DamageLevel = DamageLevel.TMK;
  if (totalHousingScore !== null) {
    if (totalHousingScore > DAMAGE_SCORE_THRESHOLDS.HEAVY) {
      damageLevel = DamageLevel.Berat;
    } else if (totalHousingScore > DAMAGE_SCORE_THRESHOLDS.MEDIUM) {
      damageLevel = DamageLevel.Sedang;
    } else if (totalHousingScore >= DAMAGE_SCORE_THRESHOLDS.LIGHT) {
      damageLevel = DamageLevel.Ringan;
    }
  }

  return {
    damageLevel,
    totalScore: totalHousingScore?.toString() ?? '',
  };
}
