import { DamageLevel } from '../../../generated/prisma/enums.js';
import { calculateDamageLevelAndScore } from './damage-level.util.js';

describe('calculateDamageLevelAndScore', () => {
  it('mengembalikan TMK dan totalScore kosong jika housingDetails tidak ada atau kosong', () => {
    expect(calculateDamageLevelAndScore(undefined)).toEqual({
      damageLevel: DamageLevel.TMK,
      totalScore: '',
    });
    expect(calculateDamageLevelAndScore([])).toEqual({
      damageLevel: DamageLevel.TMK,
      totalScore: '',
    });
  });

  it('mengembalikan TMK jika total skor < 20', () => {
    expect(
      calculateDamageLevelAndScore([{ score: 10 }, { score: '9' }]),
    ).toEqual({
      damageLevel: DamageLevel.TMK,
      totalScore: '19',
    });
  });

  it('mengembalikan Ringan untuk skor >= 20 hingga <= 30', () => {
    expect(calculateDamageLevelAndScore([{ score: 20 }])).toEqual({
      damageLevel: DamageLevel.Ringan,
      totalScore: '20',
    });
    expect(calculateDamageLevelAndScore([{ score: 30 }])).toEqual({
      damageLevel: DamageLevel.Ringan,
      totalScore: '30',
    });
  });

  it('mengembalikan Sedang untuk skor > 30 hingga <= 70', () => {
    expect(calculateDamageLevelAndScore([{ score: 31 }])).toEqual({
      damageLevel: DamageLevel.Sedang,
      totalScore: '31',
    });
    expect(calculateDamageLevelAndScore([{ score: 70 }])).toEqual({
      damageLevel: DamageLevel.Sedang,
      totalScore: '70',
    });
  });

  it('mengembalikan Berat untuk skor > 70 dan mengabaikan nilai non-numerik', () => {
    expect(
      calculateDamageLevelAndScore([
        { score: 40 },
        { score: '31' },
        { score: undefined },
      ]),
    ).toEqual({
      damageLevel: DamageLevel.Berat,
      totalScore: '71',
    });
  });
});
