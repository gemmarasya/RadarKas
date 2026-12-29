import { describe, it, expect } from "vitest";
import {
  TransactionDraftSchema,
  ProposeTransactionsSchema,
  ReceiptExtractionSchema,
} from "@/lib/ai/schemas";

describe("TransactionDraftSchema", () => {
  it("menerima input valid", () => {
    const result = TransactionDraftSchema.safeParse({
      type: "expense",
      amount: 22000,
      wallet: "GoPay",
      description: "Kopi",
      date: "2024-02-01",
    });
    expect(result.success).toBe(true);
  });

  it("tolak amount desimal", () => {
    const result = TransactionDraftSchema.safeParse({
      type: "expense",
      amount: 22.5,
      description: "Kopi",
      date: "2024-02-01",
    });
    expect(result.success).toBe(false);
  });

  it("tolak amount negatif", () => {
    const result = TransactionDraftSchema.safeParse({
      type: "expense",
      amount: -1000,
      description: "Kopi",
      date: "2024-02-01",
    });
    expect(result.success).toBe(false);
  });

  it("tolak format tanggal salah", () => {
    const result = TransactionDraftSchema.safeParse({
      type: "expense",
      amount: 22000,
      description: "Kopi",
      date: "01-02-2024",
    });
    expect(result.success).toBe(false);
  });

  it("tolak type tidak dikenal", () => {
    const result = TransactionDraftSchema.safeParse({
      type: "unknown",
      amount: 22000,
      description: "Kopi",
      date: "2024-02-01",
    });
    expect(result.success).toBe(false);
  });
});

describe("ProposeTransactionsSchema", () => {
  it("tolak array kosong", () => {
    const result = ProposeTransactionsSchema.safeParse({ transactions: [] });
    expect(result.success).toBe(false);
  });

  it("menerima array dengan satu item valid", () => {
    const result = ProposeTransactionsSchema.safeParse({
      transactions: [
        { type: "expense", amount: 5000, description: "Parkir", date: "2024-02-01" },
      ],
    });
    expect(result.success).toBe(true);
  });
});

describe("ReceiptExtractionSchema", () => {
  it("menerima ekstraksi valid", () => {
    const result = ReceiptExtractionSchema.safeParse({
      is_receipt: true,
      merchant: "Indomaret",
      date: "2024-02-01",
      total: 25000,
      items: [
        { name: "Aqua 600ml", qty: 1, line_total: 4000, category: "Makanan" },
        { name: "Indomie Goreng", qty: 2, line_total: 7000 },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("T-09: bukan struk → is_receipt false", () => {
    const result = ReceiptExtractionSchema.safeParse({
      is_receipt: false,
      merchant: null,
      date: null,
      total: 0,
      items: [],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.is_receipt).toBe(false);
    }
  });

  it("tolak total negatif", () => {
    const result = ReceiptExtractionSchema.safeParse({
      is_receipt: true,
      total: -1000,
      items: [],
    });
    expect(result.success).toBe(false);
  });
});
