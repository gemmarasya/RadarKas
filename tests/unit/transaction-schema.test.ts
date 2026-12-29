import { describe, it, expect } from "vitest";
import {
  CreateTransactionSchema,
  UpdateTransactionSchema,
  normalizeOccurredAt,
} from "@/lib/transaction/validation";

const W1 = "11111111-1111-4111-8111-111111111111";
const W2 = "22222222-2222-4222-8222-222222222222";
const TX1 = "33333333-3333-4333-8333-333333333333";

describe("CreateTransactionSchema & UpdateTransactionSchema", () => {
  it("menerima pengeluaran valid dengan item seimbang", () => {
    const res = CreateTransactionSchema.safeParse({
      type: "expense",
      wallet_id: W1,
      amount: 22000,
      occurred_at: "2026-12-29",
      merchant: "Kopi",
      items: [{ name: "Kopi", qty: 1, line_total: 22000 }],
    });
    expect(res.success).toBe(true);
  });

  it("menolak nominal float atau non-positif", () => {
    expect(
      CreateTransactionSchema.safeParse({
        type: "expense",
        wallet_id: W1,
        amount: 22000.5,
        occurred_at: "2026-12-29",
        items: [{ name: "Kopi", qty: 1, line_total: 22000 }],
      }).success
    ).toBe(false);

    expect(
      CreateTransactionSchema.safeParse({
        type: "expense",
        wallet_id: W1,
        amount: 0,
        occurred_at: "2026-12-29",
        items: [{ name: "Kopi", qty: 1, line_total: 0 }],
      }).success
    ).toBe(false);
  });

  it("menolak pengeluaran jika sum(items) != amount (T-05)", () => {
    const res = CreateTransactionSchema.safeParse({
      type: "expense",
      wallet_id: W1,
      amount: 25000,
      occurred_at: "2026-12-29",
      items: [{ name: "Kopi", qty: 1, line_total: 22000 }],
    });
    expect(res.success).toBe(false);
  });

  it("menerima transfer valid dan menolak transfer ke dompet sama / tanpa tujuan", () => {
    expect(
      CreateTransactionSchema.safeParse({
        type: "transfer",
        wallet_id: W1,
        to_wallet_id: W2,
        amount: 50000,
        occurred_at: "2026-12-29",
        items: [],
      }).success
    ).toBe(true);

    expect(
      CreateTransactionSchema.safeParse({
        type: "transfer",
        wallet_id: W1,
        to_wallet_id: W1,
        amount: 50000,
        occurred_at: "2026-12-29",
        items: [],
      }).success
    ).toBe(false);

    expect(
      CreateTransactionSchema.safeParse({
        type: "transfer",
        wallet_id: W1,
        amount: 50000,
        occurred_at: "2026-12-29",
        items: [],
      }).success
    ).toBe(false);
  });

  it("memvalidasi UpdateTransactionSchema dengan id UUID", () => {
    expect(
      UpdateTransactionSchema.safeParse({
        id: TX1,
        type: "expense",
        wallet_id: W1,
        amount: 10000,
        occurred_at: "2026-12-29",
        items: [{ name: "Parkir", qty: 1, line_total: 10000 }],
      }).success
    ).toBe(true);

    expect(
      UpdateTransactionSchema.safeParse({
        id: "not-a-uuid",
        type: "expense",
        wallet_id: W1,
        amount: 10000,
        occurred_at: "2026-12-29",
        items: [{ name: "Parkir", qty: 1, line_total: 10000 }],
      }).success
    ).toBe(false);
  });

  it("normalizeOccurredAt memakai awal hari WIB (Asia/Jakarta)", () => {
    expect(normalizeOccurredAt("2026-01-01")).toBe("2025-12-31T17:00:00.000Z");
  });
});
