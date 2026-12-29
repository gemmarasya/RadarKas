/**
 * Utilitas tanggal murni untuk zona waktu Asia/Jakarta (WIB, UTC+7).
 * Semua batas hari/bulan dihitung dalam WIB.
 */

export const TZ = "Asia/Jakarta";

/** Kembalikan string tanggal lokal WIB (YYYY-MM-DD) dari timestamp. */
export function toJakartaDate(date: Date | string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(
    new Date(date)
  );
}

/** Batas awal hari (00:00:00 WIB) sebagai ISO string UTC. */
export function startOfDayJakarta(dateStr: string): string {
  // dateStr: YYYY-MM-DD
  return new Date(`${dateStr}T00:00:00+07:00`).toISOString();
}

/** Batas akhir hari (23:59:59.999 WIB) sebagai ISO string UTC. */
export function endOfDayJakarta(dateStr: string): string {
  return new Date(`${dateStr}T23:59:59.999+07:00`).toISOString();
}

/** Tanggal pertama bulan (YYYY-MM-DD) dari bulan yang diberikan. */
export function startOfMonthStr(year: number, month: number): string {
  const m = String(month).padStart(2, "0");
  return `${year}-${m}-01`;
}

/** Tanggal terakhir bulan (YYYY-MM-DD). */
export function endOfMonthStr(year: number, month: number): string {
  // Hari ke-0 bulan berikutnya = hari terakhir bulan ini
  const last = new Date(year, month, 0);
  const d = String(last.getDate()).padStart(2, "0");
  const m = String(month).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

/** Tahun dan bulan lokal WIB saat ini. */
export function currentYearMonth(): { year: number; month: number } {
  const now = toJakartaDate(new Date());
  const [yearStr, monthStr] = now.split("-");
  return { year: Number(yearStr), month: Number(monthStr) };
}
