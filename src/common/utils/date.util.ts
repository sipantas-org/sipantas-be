export interface MonthRange {
  year: number;
  month: number;
  /** Tanggal 1 bulan tersebut, 00:00 UTC. */
  startDate: Date;
  /** Tanggal 1 bulan berikutnya, 00:00 UTC (batas eksklusif). */
  nextMonthStartDate: Date;
}

/** Mengubah string `YYYY-MM` (atau `YYYY-MM-DD`) menjadi rentang satu bulan penuh. */
export function parseMonthRange(value: string): MonthRange {
  const [yearStr, monthStr] = value.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  return {
    year,
    month,
    startDate: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0)),
    nextMonthStartDate: new Date(Date.UTC(year, month, 1, 0, 0, 0, 0)),
  };
}
