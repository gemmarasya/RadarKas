import { createClient } from "@/lib/supabase/server";
import {
  aggregateCategoryBreakdown,
  summarizeTransactions,
  type CategoryBreakdownItem,
} from "@/lib/dashboard/aggregation";
import {
  aggregateDailyByType,
  aggregateYearlyMonthly,
  buildYearComparison,
  getMonthUtcBounds,
  getYearRangeUtc,
  type MonthlySummaryItem,
  type StatTxInput,
  type YearComparisonItem,
} from "@/lib/statistics/aggregation";

export interface StatisticsData {
  year: number;
  month: number;
  compareYear: number;
  monthIncome: number;
  monthExpense: number;
  dailyExpense: Array<{ day: number; amount: number }>;
  dailyIncome: Array<{ day: number; amount: number }>;
  expenseByCategory: CategoryBreakdownItem[];
  incomeByCategory: CategoryBreakdownItem[];
  yearlyMonthly: MonthlySummaryItem[];
  compareMonthly: MonthlySummaryItem[];
  yearComparison: YearComparisonItem[];
}

async function fetchTransactionsInRange(
  startIso: string,
  endIso: string
): Promise<StatTxInput[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("id, type, amount, occurred_at")
    .gte("occurred_at", startIso)
    .lte("occurred_at", endIso);

  if (error) throw new Error("Gagal memuat data statistik transaksi.");
  return (data ?? []).map((t) => ({
    id: t.id,
    type: t.type,
    amount: Number(t.amount),
    occurred_at: t.occurred_at,
  }));
}

async function fetchCategoryBreakdownForIds(
  txIds: string[]
): Promise<CategoryBreakdownItem[]> {
  if (txIds.length === 0) return [];
  const supabase = await createClient();

  const [{ data: items, error: itemsErr }, { data: cats, error: catErr }] =
    await Promise.all([
      supabase
        .from("transaction_items")
        .select("category_id, line_total")
        .in("transaction_id", txIds),
      supabase.from("categories").select("id, name"),
    ]);

  if (itemsErr) throw new Error("Gagal memuat item kategori statistik.");
  if (catErr) throw new Error("Gagal memuat daftar kategori.");

  const catMap = new Map<string, string>();
  for (const c of cats ?? []) catMap.set(c.id, c.name);

  return aggregateCategoryBreakdown(
    (items ?? []).map((it) => ({
      categoryName: it.category_id ? catMap.get(it.category_id) ?? null : null,
      lineTotal: Number(it.line_total),
    }))
  );
}

export async function getStatisticsData(params: {
  year: number;
  month: number;
  compareYear: number;
}): Promise<StatisticsData> {
  const { year, month, compareYear } = params;
  const monthBounds = getMonthUtcBounds(year, month);
  const yearBounds = getYearRangeUtc(year);
  const compareBounds = getYearRangeUtc(compareYear);

  const [monthTxs, yearTxs, compareTxs] = await Promise.all([
    fetchTransactionsInRange(monthBounds.startIso, monthBounds.endIso),
    fetchTransactionsInRange(yearBounds.startIso, yearBounds.endIso),
    compareYear === year
      ? Promise.resolve<StatTxInput[]>([])
      : fetchTransactionsInRange(compareBounds.startIso, compareBounds.endIso),
  ]);

  const effectiveCompareTxs = compareYear === year ? yearTxs : compareTxs;

  const { income: monthIncome, expense: monthExpense } =
    summarizeTransactions(monthTxs);
  const dailyExpense = aggregateDailyByType(monthTxs, year, month, "expense");
  const dailyIncome = aggregateDailyByType(monthTxs, year, month, "income");

  const expenseIds = monthTxs.filter((t) => t.type === "expense").map((t) => t.id);
  const incomeIds = monthTxs.filter((t) => t.type === "income").map((t) => t.id);

  const [expenseByCategory, incomeByCategory] = await Promise.all([
    fetchCategoryBreakdownForIds(expenseIds),
    fetchCategoryBreakdownForIds(incomeIds),
  ]);

  const yearlyMonthly = aggregateYearlyMonthly(yearTxs, year);
  const compareMonthly = aggregateYearlyMonthly(effectiveCompareTxs, compareYear);
  const yearComparison = buildYearComparison(yearlyMonthly, compareMonthly);

  return {
    year,
    month,
    compareYear,
    monthIncome,
    monthExpense,
    dailyExpense,
    dailyIncome,
    expenseByCategory,
    incomeByCategory,
    yearlyMonthly,
    compareMonthly,
    yearComparison,
  };
}
