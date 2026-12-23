import { parseMonthRange } from './date.util.js';

describe('parseMonthRange', () => {
  it('mengubah string YYYY-MM menjadi rentang bulan UTC penuh', () => {
    const result = parseMonthRange('2026-10');

    expect(result.year).toBe(2026);
    expect(result.month).toBe(10);
    expect(result.startDate).toEqual(new Date('2026-10-01T00:00:00.000Z'));
    expect(result.nextMonthStartDate).toEqual(
      new Date('2026-11-01T00:00:00.000Z'),
    );
  });

  it('menangani string YYYY-MM-DD dengan tetap mengambil awal bulan tersebut', () => {
    const result = parseMonthRange('2026-03-15');

    expect(result.year).toBe(2026);
    expect(result.month).toBe(3);
    expect(result.startDate).toEqual(new Date('2026-03-01T00:00:00.000Z'));
    expect(result.nextMonthStartDate).toEqual(
      new Date('2026-04-01T00:00:00.000Z'),
    );
  });

  it('menangani pergantian tahun pada bulan Desember (bulan 12)', () => {
    const result = parseMonthRange('2026-12');

    expect(result.year).toBe(2026);
    expect(result.month).toBe(12);
    expect(result.startDate).toEqual(new Date('2026-12-01T00:00:00.000Z'));
    expect(result.nextMonthStartDate).toEqual(
      new Date('2027-01-01T00:00:00.000Z'),
    );
  });
});
