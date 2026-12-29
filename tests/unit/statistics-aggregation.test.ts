import { describe, it, expect } from "vitest";
import {
  aggregateDailyByType,
  aggregateYearlyMonthly,
  buildYearComparison,
  getYearRangeUtc,
} from "@/lib/statistics/aggregation";

describe("statistics aggregation (WIB / Asia/Jakarta)", () => {
  it("getYearRangeUtc menggunakan batas awal dan akhir tahun WIB", () => {
    const r = getYearRangeUtc(2026);
    expect(r.startIso).toBe("2025-12-31T17:00:00.000Z");
    expect(r.endIso).toBe("2026-12-31T16:59:59.999Z");
  });

  it("aggregateYearlyMonthly mengelompokkan per bulan WIB dan mengecualikan transfer", () => {
    const monthly = aggregateYearlyMonthly(
      [
        // 1 Jan 2026 00:30 WIB (masuk Januari 2026)
        { id: "1", type: "expense", amount: 50000, occurred_at: "2025-12-31T17:30:00Z" },
        // 1 Feb 2026 10:00 WIB
        { id: "2", type: "income", amount: 5000000, occurred_at: "2026-02-01T03:00:00Z" },
        // Transfer harus diabaikan
        { id: "3", type: "transfer", amount: 1000000, occurred_at: "2026-02-02T03:00:00Z" },
      ],
      2026
    );

    expect(monthly).toHaveLength(12);
    expect(monthly[0]).toMatchObject({ month: 1, label: "Jan", expense: 50000, income: 0 });
    expect(monthly[1]).toMatchObject({ month: 2, label: "Feb", income: 5000000, expense: 0, net: 5000000 });
  });

  it("buildYearComparison membandingkan dua tahun dengan benar", () => {
    const y2026 = aggregateYearlyMonthly(
      [{ id: "1", type: "expense", amount: 120000, occurred_at: "2026-03-05T05:00:00Z" }],
      2026
    );
    const y2025 = aggregateYearlyMonthly(
      [{ id: "2", type: "expense", amount: 80000, occurred_at: "2025-03-05T05:00:00Z" }],
      2025
    );
    const cmp = buildYearComparison(y2026, y2025);
    expect(cmp[2]).toEqual({
      label: "Mar",
      primaryExpense: 120000,
      compareExpense: 80000,
      primaryIncome: 0,
      compareIncome: 0,
    });
  });

  it("aggregateDailyByType memisahkan income vs expense dan mengabaikan transfer", () => {
    const dailyIncome = aggregateDailyByType(
      [
        { id: "1", type: "income", amount: 250000, occurred_at: "2026-04-02T05:00:00Z" },
        { id: "2", type: "expense", amount: 15000, occurred_at: "2026-04-02T06:00:00Z" },
        { id: "3", type: "transfer", amount: 50000, occurred_at: "2026-04-02T07:00:00Z" },
      ],
      2026,
      4,
      "income"
    );
    expect(dailyIncome[1]).toEqual({ day: 2, amount: 250000 });
    expect(dailyIncome.reduce((s, d) => s + d.amount, 0)).toBe(250000);
  });
});
