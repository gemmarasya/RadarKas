import {
  endOfDayJakarta,
  endOfMonthStr,
  startOfDayJakarta,
  startOfMonthStr,
  toJakartaDate,
} from "@/lib/finance/date";

export interface StatTxInput {
  id: string;
  type: string;
  amount: number;
  occurred_at: string;
}

export interface MonthlySummaryItem {
  month: number; // 1-12
  label: string; // "Jan".."Des"
  income: number;
  expense: number;
  net: number;
}

export interface YearComparisonItem {
  label: string;
  primaryExpense: number;
  compareExpense: number;
  primaryIncome: number;
  compareIncome: number;
}

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** Rentang UTC penuh untuk 1 tahun kalender Asia/Jakarta (1 Jan 00:00 WIB - 31 Des 23:59:59.999 WIB). */
export function getYearRangeUtc(year: number): {
  startIso: string;
  endIso: string;
} {
  return {
    startIso: startOfDayJakarta(`${year}-01-01`),
    endIso: endOfDayJakarta(`${year}-12-31`),
  };
}

/** Hitung pemasukan/pengeluaran per bulan (1..12) dalam zona Asia/Jakarta. Transfer dikecualikan. */
export function aggregateYearlyMonthly(
  transactions: StatTxInput[],
  year: number
): MonthlySummaryItem[] {
  const result: MonthlySummaryItem[] = MONTH_SHORT.map((label, idx) => ({
    month: idx + 1,
    label,
    income: 0,
    expense: 0,
    net: 0,
  }));

  const prefix = `${year}-`;
  for (const tx of transactions) {
    if (tx.type !== "income" && tx.type !== "expense") continue;
    const localDate = toJakartaDate(tx.occurred_at);
    if (!localDate.startsWith(prefix)) continue;
    const m = Number(localDate.split("-")[1] ?? "0");
    const bucket = result[m - 1];
    if (!bucket) continue;
    if (tx.type === "income") bucket.income += tx.amount;
    if (tx.type === "expense") bucket.expense += tx.amount;
    bucket.net = bucket.income - bucket.expense;
  }

  return result;
}

/** Bandingkan dua tahun per bulan (transfer dikecualikan). */
export function buildYearComparison(
  primaryMonthly: MonthlySummaryItem[],
  compareMonthly: MonthlySummaryItem[]
): YearComparisonItem[] {
  return MONTH_SHORT.map((label, idx) => {
    const p = primaryMonthly[idx];
    const c = compareMonthly[idx];
    return {
      label,
      primaryExpense: p?.expense ?? 0,
      compareExpense: c?.expense ?? 0,
      primaryIncome: p?.income ?? 0,
      compareIncome: c?.income ?? 0,
    };
  });
}

/** Tren harian untuk tipe tertentu ("expense" atau "income") di bulan & tahun WIB. */
export function aggregateDailyByType(
  transactions: StatTxInput[],
  year: number,
  month: number,
  targetType: "expense" | "income"
): Array<{ day: number; amount: number }> {
  const endStr = endOfMonthStr(year, month);
  const lastDay = Number(endStr.split("-")[2] ?? "31");
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;

  const byDay = new Map<number, number>();
  for (const tx of transactions) {
    if (tx.type !== targetType) continue;
    const localDate = toJakartaDate(tx.occurred_at);
    if (!localDate.startsWith(prefix)) continue;
    const day = Number(localDate.split("-")[2] ?? "0");
    if (day >= 1 && day <= lastDay) {
      byDay.set(day, (byDay.get(day) ?? 0) + tx.amount);
    }
  }

  const out: Array<{ day: number; amount: number }> = [];
  for (let d = 1; d <= lastDay; d++) {
    out.push({ day: d, amount: byDay.get(d) ?? 0 });
  }
  return out;
}

export function getMonthUtcBounds(year: number, month: number) {
  return {
    startIso: startOfDayJakarta(startOfMonthStr(year, month)),
    endIso: endOfDayJakarta(endOfMonthStr(year, month)),
  };
}
