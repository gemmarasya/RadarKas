import {
  endOfDayJakarta,
  endOfMonthStr,
  startOfDayJakarta,
  startOfMonthStr,
  toJakartaDate,
} from "@/lib/finance/date";

export interface DashboardTxInput {
  type: string;
  amount: number;
  occurred_at: string;
}

export interface CategoryBreakdownItem {
  name: string;
  amount: number;
}

export interface DailyTrendItem {
  day: number;
  amount: number;
}

export interface IncomeExpenseGroupItem {
  label: string; // "Mg 1", "Mg 2", ...
  income: number;
  expense: number;
}

/** Hitung rentang UTC (ISO string) untuk satu bulan penuh zona Asia/Jakarta. */
export function getMonthRangeUtc(year: number, month: number): {
  startIso: string;
  endIso: string;
  startDate: string;
  endDate: string;
} {
  const startDate = startOfMonthStr(year, month);
  const endDate = endOfMonthStr(year, month);
  return {
    startDate,
    endDate,
    startIso: startOfDayJakarta(startDate),
    endIso: endOfDayJakarta(endDate),
  };
}

/** Tahun dan bulan sebelumnya. */
export function previousYearMonth(
  year: number,
  month: number
): { year: number; month: number } {
  if (month <= 1) return { year: year - 1, month: 12 };
  return { year, month: month - 1 };
}

/**
 * Hitung total pemasukan & pengeluaran.
 * Transfer TIDAK pernah masuk ke income maupun expense (T-04).
 */
export function summarizeTransactions(
  transactions: DashboardTxInput[]
): { income: number; expense: number } {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") {
      income += tx.amount;
    } else if (tx.type === "expense") {
      expense += tx.amount;
    }
  }
  return { income, expense };
}

/** Kelompokkan total pengeluaran per kategori (urut menurun). */
export function aggregateCategoryBreakdown(
  items: Array<{ categoryName: string | null; lineTotal: number }>
): CategoryBreakdownItem[] {
  const totals = new Map<string, number>();
  for (const item of items) {
    const key = item.categoryName ?? "Tanpa kategori";
    totals.set(key, (totals.get(key) ?? 0) + item.lineTotal);
  }

  return Array.from(totals.entries())
    .map(([name, amount]) => ({ name, amount }))
    .filter((entry) => entry.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Kelompokkan pengeluaran harian untuk satu bulan dalam zona Asia/Jakarta (T-07).
 * Mengembalikan seluruh hari 1..lastDay agar sumbu X grafik utuh.
 */
export function aggregateDailyTrend(
  transactions: DashboardTxInput[],
  year: number,
  month: number
): DailyTrendItem[] {
  const endDate = endOfMonthStr(year, month);
  const lastDay = Number(endDate.split("-")[2] ?? "31");
  const targetPrefix = `${year}-${String(month).padStart(2, "0")}-`;

  const byDay = new Map<number, number>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const localDate = toJakartaDate(tx.occurred_at);
    if (!localDate.startsWith(targetPrefix)) continue;
    const day = Number(localDate.split("-")[2] ?? "0");
    if (day >= 1 && day <= lastDay) {
      byDay.set(day, (byDay.get(day) ?? 0) + tx.amount);
    }
  }

  const result: DailyTrendItem[] = [];
  for (let day = 1; day <= lastDay; day++) {
    result.push({ day, amount: byDay.get(day) ?? 0 });
  }
  return result;
}

/**
 * Kelompokkan pemasukan vs pengeluaran per minggu (Mg 1..Mg 5) dalam zona WIB.
 * Transfer dikecualikan (T-04).
 */
export function aggregateWeeklyIncomeExpense(
  transactions: DashboardTxInput[],
  year: number,
  month: number
): IncomeExpenseGroupItem[] {
  const targetPrefix = `${year}-${String(month).padStart(2, "0")}-`;
  const endDate = endOfMonthStr(year, month);
  const lastDay = Number(endDate.split("-")[2] ?? "31");
  const weekCount = Math.ceil(lastDay / 7);

  const weeks: IncomeExpenseGroupItem[] = Array.from(
    { length: weekCount },
    (_, idx) => ({
      label: `Mg ${idx + 1}`,
      income: 0,
      expense: 0,
    })
  );

  for (const tx of transactions) {
    if (tx.type !== "income" && tx.type !== "expense") continue;
    const localDate = toJakartaDate(tx.occurred_at);
    if (!localDate.startsWith(targetPrefix)) continue;
    const day = Number(localDate.split("-")[2] ?? "0");
    const weekIdx = Math.min(Math.floor((day - 1) / 7), weekCount - 1);
    const bucket = weeks[weekIdx];
    if (!bucket) continue;
    if (tx.type === "income") bucket.income += tx.amount;
    if (tx.type === "expense") bucket.expense += tx.amount;
  }

  return weeks;
}
