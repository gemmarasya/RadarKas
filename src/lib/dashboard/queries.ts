import { createClient } from "@/lib/supabase/server";
import { getWallets } from "@/lib/wallet/queries";
import { getTransactions, type TransactionView } from "@/lib/transaction/queries";
import { getBudgetAndRadarOverview } from "@/lib/budget/queries";
import {
  evaluateTransactionRadarStatus,
  type RadarStatus,
} from "@/lib/budget/radar";
import {
  aggregateCategoryBreakdown,
  aggregateDailyTrend,
  aggregateWeeklyIncomeExpense,
  getMonthRangeUtc,
  previousYearMonth,
  summarizeTransactions,
  type CategoryBreakdownItem,
  type DailyTrendItem,
  type IncomeExpenseGroupItem,
} from "@/lib/dashboard/aggregation";

export interface DashboardTransactionRow extends TransactionView {
  radarStatus: RadarStatus;
}

export interface DashboardData {
  totalBalance: number;
  safeBalance: number;
  hasBudgets: boolean;
  totalBudgetLimit: number;
  totalBudgetSpent: number;
  unusedBudgetTotal: number;
  warningCount: number;
  borosCount: number;
  anomalyCount: number;
  walletCount: number;
  income: number;
  expense: number;
  prevExpense: number;
  txCount: number;
  categoryBreakdown: CategoryBreakdownItem[];
  dailyTrend: DailyTrendItem[];
  incomeExpenseGroups: IncomeExpenseGroupItem[];
  recentTransactions: DashboardTransactionRow[];
}

/** Total saldo dari seluruh dompet aktif (`archived = false`). */
export async function getTotalBalance(): Promise<{
  totalBalance: number;
  walletCount: number;
}> {
  const wallets = await getWallets({ includeArchived: false });
  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);
  return { totalBalance, walletCount: wallets.length };
}

/** Ambil transaksi bulan tertentu dalam batas waktu Asia/Jakarta. */
async function fetchMonthTransactions(year: number, month: number) {
  const { startIso, endIso } = getMonthRangeUtc(year, month);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("transactions")
    .select("id, type, amount, occurred_at")
    .gte("occurred_at", startIso)
    .lte("occurred_at", endIso);

  if (error) {
    console.error("[radarKas] dashboard.fetchMonthTransactions:", {
      code: error.code,
      message: error.message,
    });
    throw new Error("Gagal memuat transaksi bulan ini.");
  }
  return (data ?? []).map((t) => ({
    id: t.id,
    type: t.type,
    amount: Number(t.amount),
    occurred_at: t.occurred_at,
  }));
}

/** Ringkasan pemasukan dan pengeluaran bulan ini (transfer dikecualikan). */
export async function getDashboardSummary(
  year: number,
  month: number
): Promise<{ income: number; expense: number }> {
  const txs = await fetchMonthTransactions(year, month);
  return summarizeTransactions(txs);
}

/** Pengeluaran harian untuk satu bulan (zona Asia/Jakarta). */
export async function getDailyTrend(
  year: number,
  month: number
): Promise<DailyTrendItem[]> {
  const txs = await fetchMonthTransactions(year, month);
  return aggregateDailyTrend(txs, year, month);
}

/** Komposisi pengeluaran per kategori bulan ini (zona Asia/Jakarta). */
export async function getCategoryBreakdown(
  year: number,
  month: number
): Promise<CategoryBreakdownItem[]> {
  const txs = await fetchMonthTransactions(year, month);
  const expenseIds = txs.filter((t) => t.type === "expense").map((t) => t.id);
  if (expenseIds.length === 0) return [];

  const supabase = await createClient();
  const [{ data: items, error: itemsErr }, { data: categories, error: catErr }] =
    await Promise.all([
      supabase
        .from("transaction_items")
        .select("category_id, line_total")
        .in("transaction_id", expenseIds),
      supabase.from("categories").select("id, name"),
    ]);

  if (itemsErr) throw new Error("Gagal memuat item pengeluaran bulan ini.");
  if (catErr) throw new Error("Gagal memuat daftar kategori.");

  const catMap = new Map<string, string>();
  for (const c of categories ?? []) catMap.set(c.id, c.name);

  return aggregateCategoryBreakdown(
    (items ?? []).map((it) => ({
      categoryName: it.category_id ? catMap.get(it.category_id) ?? null : null,
      lineTotal: Number(it.line_total),
    }))
  );
}

/** Muat seluruh data dashboard secara efisien dalam satu panggilan paralel. */
export async function getDashboardData(
  year: number,
  month: number
): Promise<DashboardData> {
  const prev = previousYearMonth(year, month);
  const { startDate, endDate } = getMonthRangeUtc(year, month);

  const [
    { totalBalance, walletCount },
    monthTxs,
    prevMonthTxs,
    recentRaw,
    radarOverview,
  ] = await Promise.all([
    getTotalBalance(),
    fetchMonthTransactions(year, month),
    fetchMonthTransactions(prev.year, prev.month),
    getTransactions({ limit: 8, dateFrom: startDate, dateTo: endDate }),
    getBudgetAndRadarOverview(year, month),
  ]);

  const { income, expense } = summarizeTransactions(monthTxs);
  const { expense: prevExpense } = summarizeTransactions(prevMonthTxs);
  const dailyTrend = aggregateDailyTrend(monthTxs, year, month);
  const incomeExpenseGroups = aggregateWeeklyIncomeExpense(
    monthTxs,
    year,
    month
  );

  const expenseIds = monthTxs
    .filter((t) => t.type === "expense")
    .map((t) => t.id);

  let categoryBreakdown: CategoryBreakdownItem[] = [];
  if (expenseIds.length > 0) {
    const supabase = await createClient();
    const [{ data: items, error: itemsErr }, { data: categories, error: catErr }] =
      await Promise.all([
        supabase
          .from("transaction_items")
          .select("category_id, line_total")
          .in("transaction_id", expenseIds),
        supabase.from("categories").select("id, name"),
      ]);

    if (itemsErr) throw new Error("Gagal memuat item pengeluaran bulan ini.");
    if (catErr) throw new Error("Gagal memuat daftar kategori.");

    const catMap = new Map<string, string>();
    for (const c of categories ?? []) catMap.set(c.id, c.name);

    categoryBreakdown = aggregateCategoryBreakdown(
      (items ?? []).map((it) => ({
        categoryName: it.category_id ? catMap.get(it.category_id) ?? null : null,
        lineTotal: Number(it.line_total),
      }))
    );
  }

  const recentTransactions: DashboardTransactionRow[] = recentRaw.map((tx) => {
    const evalRes = evaluateTransactionRadarStatus({
      type: tx.type,
      amount: tx.amount,
      categoryIds: tx.items.map((it) => it.categoryId),
      budgetStatusByCategory: radarOverview.budgetStatusByCategory,
      stats90dByCategory: radarOverview.stats90dByCategory,
    });
    return {
      ...tx,
      radarStatus: evalRes.status,
    };
  });

  return {
    totalBalance,
    safeBalance: radarOverview.safeBalance,
    hasBudgets: radarOverview.hasBudgets,
    totalBudgetLimit: radarOverview.totalLimit,
    totalBudgetSpent: radarOverview.totalSpentOnBudgets,
    unusedBudgetTotal: radarOverview.unusedBudgetTotal,
    warningCount: radarOverview.warningCount,
    borosCount: radarOverview.borosCount,
    anomalyCount: radarOverview.anomalies.length,
    walletCount,
    income,
    expense,
    prevExpense,
    txCount: monthTxs.length,
    categoryBreakdown,
    dailyTrend,
    incomeExpenseGroups,
    recentTransactions,
  };
}
