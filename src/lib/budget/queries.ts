import { createClient } from "@/lib/supabase/server";
import { getMonthRangeUtc } from "@/lib/dashboard/aggregation";
import { getWallets } from "@/lib/wallet/queries";
import { getCategories } from "@/lib/category/queries";
import { endOfDayJakarta, startOfDayJakarta, toJakartaDate } from "@/lib/finance/date";
import {
  buildCategory90DayStats,
  calculateSafeRemainingBalance,
  evaluateCategoryBudgetStatus,
  evaluateTransactionRadarStatus,
  type AnomalyTransactionItem,
  type Category90DayStat,
  type CategoryBudgetProgress,
  type RadarStatus,
} from "@/lib/budget/radar";

export interface BudgetAndRadarOverview {
  year: number;
  month: number;
  hasBudgets: boolean;
  totalActiveBalance: number;
  safeBalance: number;
  totalLimit: number;
  totalSpentOnBudgets: number;
  unusedBudgetTotal: number;
  budgets: CategoryBudgetProgress[];
  anomalies: AnomalyTransactionItem[];
  budgetStatusByCategory: Map<string, RadarStatus>;
  stats90dByCategory: Map<string, Category90DayStat>;
  warningCount: number;
  borosCount: number;
}

function get90DaysStartDateStr(year: number, month: number): string {
  const endStr = getMonthRangeUtc(year, month).endDate;
  const endMs = new Date(`${endStr}T00:00:00+07:00`).getTime();
  const startMs = endMs - 90 * 24 * 60 * 60 * 1000;
  return toJakartaDate(new Date(startMs));
}

/** Muat seluruh anggaran kategori, Sisa Saldo Aman, dan deteksi anomali 90 hari. */
export async function getBudgetAndRadarOverview(
  year: number,
  month: number
): Promise<BudgetAndRadarOverview> {
  const supabase = await createClient();
  const { startIso, endIso, endDate } = getMonthRangeUtc(year, month);
  const start90Iso = startOfDayJakarta(get90DaysStartDateStr(year, month));
  const end90Iso = endOfDayJakarta(endDate);

  const [
    wallets,
    categories,
    { data: budgetRows, error: budgetErr },
    { data: monthTxRows, error: monthTxErr },
    { data: tx90Rows, error: tx90Err },
  ] = await Promise.all([
    getWallets({ includeArchived: false }),
    getCategories(),
    supabase
      .from("category_budgets")
      .select("id, category_id, limit_amount")
      .eq("year", year)
      .eq("month", month),
    supabase
      .from("transactions")
      .select("id, type, amount, occurred_at, merchant")
      .eq("type", "expense")
      .gte("occurred_at", startIso)
      .lte("occurred_at", endIso)
      .order("occurred_at", { ascending: false }),
    supabase
      .from("transactions")
      .select("id, amount")
      .eq("type", "expense")
      .gte("occurred_at", start90Iso)
      .lte("occurred_at", end90Iso),
  ]);

  if (budgetErr) {
    console.error("[radarKas] budget.category_budgets:", {
      code: budgetErr.code,
      message: budgetErr.message,
    });
    throw new Error("Gagal memuat anggaran kategori.");
  }
  if (monthTxErr) {
    console.error("[radarKas] budget.monthTx:", {
      code: monthTxErr.code,
      message: monthTxErr.message,
    });
    throw new Error("Gagal memuat transaksi bulan ini.");
  }
  if (tx90Err) {
    console.error("[radarKas] budget.tx90:", {
      code: tx90Err.code,
      message: tx90Err.message,
    });
    throw new Error("Gagal memuat riwayat 90 hari.");
  }

  const totalActiveBalance = wallets.reduce((s, w) => s + w.balance, 0);
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));

  const tx90Ids = (tx90Rows ?? []).map((t) => t.id);
  const monthTxIds = new Set((monthTxRows ?? []).map((t) => t.id));

  let itemRows: Array<{
    transaction_id: string;
    category_id: string | null;
    line_total: number;
  }> = [];

  if (tx90Ids.length > 0) {
    const { data: rawItems, error: itemErr } = await supabase
      .from("transaction_items")
      .select("transaction_id, category_id, line_total")
      .in("transaction_id", tx90Ids);

    if (itemErr) throw new Error("Gagal memuat rincian item pengeluaran.");
    itemRows = (rawItems ?? []).map((it) => ({
      transaction_id: it.transaction_id,
      category_id: it.category_id,
      line_total: Number(it.line_total),
    }));
  }

  // Hitung pengeluaran bulan ini per kategori
  const spentByCategory = new Map<string, number>();
  const categoryIdsByMonthTx = new Map<string, Array<string | null>>();

  for (const it of itemRows) {
    if (!monthTxIds.has(it.transaction_id)) continue;
    if (it.category_id) {
      spentByCategory.set(
        it.category_id,
        (spentByCategory.get(it.category_id) ?? 0) + it.line_total
      );
    }
    const list = categoryIdsByMonthTx.get(it.transaction_id) ?? [];
    list.push(it.category_id);
    categoryIdsByMonthTx.set(it.transaction_id, list);
  }

  // Statistik 90 hari per kategori (per transaksi per kategori)
  const txAmount90Map = new Map(
    (tx90Rows ?? []).map((t) => [t.id, Number(t.amount)])
  );
  const seenTxCat = new Set<string>();
  const items90ForStats: Array<{ categoryId: string | null; amount: number }> = [];
  for (const it of itemRows) {
    if (!it.category_id) continue;
    const key = `${it.transaction_id}:${it.category_id}`;
    if (seenTxCat.has(key)) continue;
    seenTxCat.add(key);
    items90ForStats.push({
      categoryId: it.category_id,
      amount: txAmount90Map.get(it.transaction_id) ?? it.line_total,
    });
  }
  const stats90dByCategory = buildCategory90DayStats(items90ForStats);

  // Evaluasi budget per kategori
  const budgets: CategoryBudgetProgress[] = (budgetRows ?? []).map((b) => {
    const limitAmount = Number(b.limit_amount);
    const spentAmount = spentByCategory.get(b.category_id) ?? 0;
    const remainingAmount = limitAmount - spentAmount;
    const percentUsed =
      limitAmount > 0 ? Math.round((spentAmount / limitAmount) * 100) : 0;
    const status = evaluateCategoryBudgetStatus(spentAmount, limitAmount);

    return {
      budgetId: b.id,
      categoryId: b.category_id,
      categoryName: categoryNameMap.get(b.category_id) ?? "Kategori",
      limitAmount,
      spentAmount,
      remainingAmount,
      percentUsed,
      status,
    };
  });

  budgets.sort((a, b) => b.percentUsed - a.percentUsed);

  const budgetStatusByCategory = new Map<string, RadarStatus>(
    budgets.map((b) => [b.categoryId, b.status])
  );

  const safeCalc = calculateSafeRemainingBalance(totalActiveBalance, budgets);

  // Evaluasi anomali per transaksi bulan ini
  const anomalies: AnomalyTransactionItem[] = [];
  for (const tx of monthTxRows ?? []) {
    const amount = Number(tx.amount);
    const catIds = categoryIdsByMonthTx.get(tx.id) ?? [];
    const evalRes = evaluateTransactionRadarStatus({
      type: tx.type,
      amount,
      categoryIds: catIds,
      budgetStatusByCategory,
      stats90dByCategory,
    });

    if (evalRes.status !== "Aman" && evalRes.reason) {
      const primaryCatId = catIds.find((c) => c !== null) ?? null;
      anomalies.push({
        transactionId: tx.id,
        merchant: tx.merchant,
        occurredAt: tx.occurred_at,
        amount,
        categoryId: primaryCatId,
        categoryName: primaryCatId ? categoryNameMap.get(primaryCatId) ?? null : null,
        reason: evalRes.reason,
        status: evalRes.status,
      });
    }
  }

  const warningCount = budgets.filter((b) => b.status === "Waspada").length;
  const borosCount =
    budgets.filter((b) => b.status === "Boros").length +
    anomalies.filter((a) => a.status === "Boros").length;

  return {
    year,
    month,
    hasBudgets: budgets.length > 0,
    totalActiveBalance,
    safeBalance: budgets.length > 0 ? safeCalc.safeBalance : totalActiveBalance,
    totalLimit: safeCalc.totalLimit,
    totalSpentOnBudgets: safeCalc.totalSpentOnBudgets,
    unusedBudgetTotal: safeCalc.unusedBudgetTotal,
    budgets,
    anomalies,
    budgetStatusByCategory,
    stats90dByCategory,
    warningCount,
    borosCount,
  };
}
