import { describe, it, expect } from "vitest";
import {
  aggregateCategoryBreakdown,
  aggregateDailyTrend,
  aggregateWeeklyIncomeExpense,
  getMonthRangeUtc,
  previousYearMonth,
  summarizeTransactions,
} from "@/lib/dashboard/aggregation";

describe("dashboard aggregation (WIB / Asia/Jakarta)", () => {
  it("getMonthRangeUtc memakai batas 00:00:00–23:59:59.999 WIB", () => {
    const range = getMonthRangeUtc(2026, 1);
    expect(range.startDate).toBe("2026-01-01");
    expect(range.endDate).toBe("2026-01-31");
    expect(range.startIso).toBe("2025-12-31T17:00:00.000Z");
    expect(range.endIso).toBe("2026-01-31T16:59:59.999Z");
  });

  it("T-04: summarizeTransactions tidak menghitung transfer sebagai income/expense", () => {
    const result = summarizeTransactions([
      { type: "income", amount: 500000, occurred_at: "2026-01-01T05:00:00Z" },
      { type: "expense", amount: 22000, occurred_at: "2026-01-02T05:00:00Z" },
      { type: "transfer", amount: 50000, occurred_at: "2026-01-03T05:00:00Z" },
    ]);
    expect(result).toEqual({ income: 500000, expense: 22000 });
  });

  it("T-07: transaksi pukul 00:30 WIB tanggal 1 masuk bulan baru hari ke-1", () => {
    // 2025-12-31T17:30:00Z === 2026-01-01T00:30:00+07:00 (WIB)
    const txJanEarly = {
      type: "expense",
      amount: 15000,
      occurred_at: "2025-12-31T17:30:00.000Z",
    };
    // 2025-12-31T16:59:00Z === 2025-12-31T23:59:00+07:00 (masih Desember WIB)
    const txDecLate = {
      type: "expense",
      amount: 30000,
      occurred_at: "2025-12-31T16:59:00.000Z",
    };

    const janTrend = aggregateDailyTrend([txJanEarly, txDecLate], 2026, 1);
    expect(janTrend).toHaveLength(31);
    expect(janTrend[0]).toEqual({ day: 1, amount: 15000 });
    expect(janTrend.reduce((s, d) => s + d.amount, 0)).toBe(15000);

    const decTrend = aggregateDailyTrend([txJanEarly, txDecLate], 2025, 12);
    expect(decTrend).toHaveLength(31);
    expect(decTrend[30]).toEqual({ day: 31, amount: 30000 });
    expect(decTrend.reduce((s, d) => s + d.amount, 0)).toBe(30000);
  });

  it("aggregateDailyTrend mengabaikan pemasukan dan transfer", () => {
    const trend = aggregateDailyTrend(
      [
        { type: "income", amount: 1000000, occurred_at: "2026-02-10T05:00:00Z" },
        { type: "transfer", amount: 200000, occurred_at: "2026-02-10T06:00:00Z" },
        { type: "expense", amount: 25000, occurred_at: "2026-02-10T07:00:00Z" },
      ],
      2026,
      2
    );
    expect(trend).toHaveLength(28);
    expect(trend[9]).toEqual({ day: 10, amount: 25000 });
    expect(trend.reduce((s, d) => s + d.amount, 0)).toBe(25000);
  });

  it("aggregateCategoryBreakdown mengelompokkan, menghitung diskon, dan mengurutkan menurun", () => {
    const res = aggregateCategoryBreakdown([
      { categoryName: "Belanja", lineTotal: 50000 },
      { categoryName: "Belanja", lineTotal: -5000 },
      { categoryName: "Makan", lineTotal: 80000 },
      { categoryName: null, lineTotal: 10000 },
    ]);
    expect(res).toEqual([
      { name: "Makan", amount: 80000 },
      { name: "Belanja", amount: 45000 },
      { name: "Tanpa kategori", amount: 10000 },
    ]);
  });

  it("aggregateWeeklyIncomeExpense mengelompokkan per minggu WIB dan mengabaikan transfer", () => {
    const groups = aggregateWeeklyIncomeExpense(
      [
        { type: "income", amount: 5000000, occurred_at: "2026-01-01T02:00:00Z" },
        { type: "expense", amount: 50000, occurred_at: "2026-01-02T05:00:00Z" },
        { type: "transfer", amount: 300000, occurred_at: "2026-01-09T05:00:00Z" },
        { type: "expense", amount: 120000, occurred_at: "2026-01-10T05:00:00Z" },
      ],
      2026,
      1
    );
    expect(groups).toHaveLength(5);
    expect(groups[0]).toEqual({ label: "Mg 1", income: 5000000, expense: 50000 });
    expect(groups[1]).toEqual({ label: "Mg 2", income: 0, expense: 120000 });
  });

  it("previousYearMonth menghitung pergantian tahun dengan benar", () => {
    expect(previousYearMonth(2026, 1)).toEqual({ year: 2025, month: 12 });
    expect(previousYearMonth(2026, 5)).toEqual({ year: 2026, month: 4 });
  });
});
