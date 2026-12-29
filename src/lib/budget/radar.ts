export type RadarStatus = "Aman" | "Waspada" | "Boros";

export interface CategoryBudgetProgress {
  budgetId: string;
  categoryId: string;
  categoryName: string;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentUsed: number;
  status: RadarStatus;
}

export interface Category90DayStat {
  count: number;
  averageAmount: number;
}

export interface AnomalyTransactionItem {
  transactionId: string;
  merchant: string | null;
  occurredAt: string;
  amount: number;
  categoryId: string | null;
  categoryName: string | null;
  reason: string;
  status: RadarStatus;
}

/**
 * Aturan status kategori terhadap limit bulanan:
 * - Boros: pemakaian > 100% limit
 * - Waspada: pemakaian 80%..100% limit
 * - Aman: < 80% limit
 */
export function evaluateCategoryBudgetStatus(
  spentAmount: number,
  limitAmount: number
): RadarStatus {
  if (limitAmount <= 0) return "Aman";
  if (spentAmount > limitAmount) return "Boros";
  if (spentAmount * 100 >= limitAmount * 80) return "Waspada";
  return "Aman";
}

/**
 * Sisa Saldo Aman = total saldo dompet aktif dikurangi sisa anggaran bulan ini
 * yang belum terpakai (untuk kategori yang sudah diberi limit).
 */
export function calculateSafeRemainingBalance(
  totalActiveBalance: number,
  budgets: Array<{ limitAmount: number; spentAmount: number }>
): {
  safeBalance: number;
  totalLimit: number;
  totalSpentOnBudgets: number;
  unusedBudgetTotal: number;
} {
  let totalLimit = 0;
  let totalSpentOnBudgets = 0;
  let unusedBudgetTotal = 0;

  for (const b of budgets) {
    totalLimit += b.limitAmount;
    totalSpentOnBudgets += b.spentAmount;
    unusedBudgetTotal += Math.max(0, b.limitAmount - b.spentAmount);
  }

  return {
    safeBalance: totalActiveBalance - unusedBudgetTotal,
    totalLimit,
    totalSpentOnBudgets,
    unusedBudgetTotal,
  };
}

/**
 * Hitung statistik 90 hari per kategori untuk deteksi anomali.
 * Minimal 5 transaksi diperlukan agar aturan > 2x rata-rata aktif.
 */
export function buildCategory90DayStats(
  items: Array<{ categoryId: string | null; amount: number }>
): Map<string, Category90DayStat> {
  const agg = new Map<string, { count: number; sum: number }>();
  for (const it of items) {
    if (!it.categoryId || it.amount <= 0) continue;
    const prev = agg.get(it.categoryId) ?? { count: 0, sum: 0 };
    agg.set(it.categoryId, {
      count: prev.count + 1,
      sum: prev.sum + it.amount,
    });
  }

  const stats = new Map<string, Category90DayStat>();
  for (const [catId, val] of agg.entries()) {
    stats.set(catId, {
      count: val.count,
      averageAmount: val.count > 0 ? Math.round(val.sum / val.count) : 0,
    });
  }
  return stats;
}

/**
 * Evaluasi Status Radar untuk satu transaksi pengeluaran:
 * - Boros jika melebihi limit kategori (>100%) ATAU nominal > 2x rata-rata 90 hari kategori (min 5 transaksi)
 * - Waspada jika kategori 80–100% limit
 * - Aman jika tidak ada pelanggaran
 */
export function evaluateTransactionRadarStatus(params: {
  type: string;
  amount: number;
  categoryIds: Array<string | null>;
  budgetStatusByCategory: Map<string, RadarStatus>;
  stats90dByCategory: Map<string, Category90DayStat>;
}): { status: RadarStatus; isSpikeAnomaly: boolean; reason: string | null } {
  const { type, amount, categoryIds, budgetStatusByCategory, stats90dByCategory } =
    params;

  if (type !== "expense") {
    return { status: "Aman", isSpikeAnomaly: false, reason: null };
  }

  let isSpikeAnomaly = false;
  let spikeReason: string | null = null;
  let worstBudgetStatus: RadarStatus = "Aman";

  for (const catId of categoryIds) {
    if (!catId) continue;
    const stat = stats90dByCategory.get(catId);
    if (stat && stat.count >= 5 && stat.averageAmount > 0 && amount > stat.averageAmount * 2) {
      isSpikeAnomaly = true;
      spikeReason = `Nominal melebihi 2x rata-rata 90 hari (${stat.count} transaksi)`;
    }

    const catStatus = budgetStatusByCategory.get(catId);
    if (catStatus === "Boros") {
      worstBudgetStatus = "Boros";
    } else if (catStatus === "Waspada" && worstBudgetStatus === "Aman") {
      worstBudgetStatus = "Waspada";
    }
  }

  if (isSpikeAnomaly) {
    return { status: "Boros", isSpikeAnomaly: true, reason: spikeReason };
  }
  if (worstBudgetStatus === "Boros") {
    return {
      status: "Boros",
      isSpikeAnomaly: false,
      reason: "Pengeluaran kategori melebihi 100% limit bulanan",
    };
  }
  if (worstBudgetStatus === "Waspada") {
    return {
      status: "Waspada",
      isSpikeAnomaly: false,
      reason: "Pemakaian kategori mencapai 80–100% limit bulanan",
    };
  }

  return { status: "Aman", isSpikeAnomaly: false, reason: null };
}
