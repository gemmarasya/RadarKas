import { describe, it, expect } from "vitest";
import {
  buildCategory90DayStats,
  calculateSafeRemainingBalance,
  evaluateCategoryBudgetStatus,
  evaluateTransactionRadarStatus,
} from "@/lib/budget/radar";

describe("budget & anomaly radar rules", () => {
  it("evaluateCategoryBudgetStatus: <80% Aman, 80–100% Waspada, >100% Boros", () => {
    expect(evaluateCategoryBudgetStatus(79000, 100000)).toBe("Aman");
    expect(evaluateCategoryBudgetStatus(80000, 100000)).toBe("Waspada");
    expect(evaluateCategoryBudgetStatus(100000, 100000)).toBe("Waspada");
    expect(evaluateCategoryBudgetStatus(100001, 100000)).toBe("Boros");
  });

  it("calculateSafeRemainingBalance = total saldo aktif - sisa anggaran belum terpakai", () => {
    const res = calculateSafeRemainingBalance(5000000, [
      { limitAmount: 1000000, spentAmount: 400000 }, // sisa 600.000
      { limitAmount: 500000, spentAmount: 650000 },  // overbudget -> sisa 0
    ]);
    expect(res.unusedBudgetTotal).toBe(600000);
    expect(res.safeBalance).toBe(4400000);
  });

  it("deteksi anomali >2x rata-rata 90 hari hanya aktif jika minimal 5 transaksi", () => {
    const stats4 = buildCategory90DayStats([
      { categoryId: "cat-1", amount: 20000 },
      { categoryId: "cat-1", amount: 20000 },
      { categoryId: "cat-1", amount: 20000 },
      { categoryId: "cat-1", amount: 20000 },
    ]);
    const eval4 = evaluateTransactionRadarStatus({
      type: "expense",
      amount: 100000, // 5x rata-rata tapi baru 4 transaksi
      categoryIds: ["cat-1"],
      budgetStatusByCategory: new Map(),
      stats90dByCategory: stats4,
    });
    expect(eval4.status).toBe("Aman");
    expect(eval4.isSpikeAnomaly).toBe(false);

    const stats5 = buildCategory90DayStats([
      { categoryId: "cat-1", amount: 20000 },
      { categoryId: "cat-1", amount: 20000 },
      { categoryId: "cat-1", amount: 20000 },
      { categoryId: "cat-1", amount: 20000 },
      { categoryId: "cat-1", amount: 20000 },
    ]);
    const eval5 = evaluateTransactionRadarStatus({
      type: "expense",
      amount: 45000, // > 2 * 20000
      categoryIds: ["cat-1"],
      budgetStatusByCategory: new Map(),
      stats90dByCategory: stats5,
    });
    expect(eval5.status).toBe("Boros");
    expect(eval5.isSpikeAnomaly).toBe(true);
  });
});
