import { describe, it, expect } from "vitest";
import { formatRupiah, parseRupiah, calculateBalance } from "@/lib/finance/money";

describe("formatRupiah", () => {
  it("memformat angka menjadi Rupiah", () => {
    // Normalize spasi (Intl bisa menghasilkan narrow no-break space U+202F)
    const normalize = (s: string) => s.replace(/\s/g, " ");
    expect(normalize(formatRupiah(22000))).toBe("Rp 22.000");
    expect(normalize(formatRupiah(1500000))).toBe("Rp 1.500.000");
    expect(normalize(formatRupiah(0))).toBe("Rp 0");
  });

  it("mengandung simbol Rp dan angka", () => {
    expect(formatRupiah(22000)).toContain("22.000");
    expect(formatRupiah(22000)).toContain("Rp");
  });
});

describe("parseRupiah", () => {
  it("parse angka biasa", () => {
    expect(parseRupiah("22000")).toBe(22000);
    expect(parseRupiah("1500000")).toBe(1500000);
  });

  it("parse singkatan rb/k", () => {
    expect(parseRupiah("22rb")).toBe(22000);
    expect(parseRupiah("22k")).toBe(22000);
    expect(parseRupiah("22ribu")).toBe(22000);
  });

  it("parse singkatan jt", () => {
    expect(parseRupiah("1jt")).toBe(1000000);
    expect(parseRupiah("1.5jt")).toBe(1500000);
    expect(parseRupiah("1juta")).toBe(1000000);
  });

  it("parse dengan titik ribuan", () => {
    expect(parseRupiah("22.000")).toBe(22000);
    expect(parseRupiah("1.500.000")).toBe(1500000);
  });

  it("tolak input tidak valid", () => {
    expect(parseRupiah("abc")).toBeNull();
    expect(parseRupiah("")).toBeNull();
    expect(parseRupiah("-100")).toBeNull();
    expect(parseRupiah("0")).toBeNull();
  });
});

describe("calculateBalance", () => {
  const walletId = "wallet-1";
  const otherWalletId = "wallet-2";

  it("T-03: saldo awal 100.000, pengeluaran 22.000 → 78.000", () => {
    const txs = [
      {
        type: "expense" as const,
        amount: 22000,
        wallet_id: walletId,
        to_wallet_id: null,
      },
    ];
    expect(calculateBalance(100_000, txs, walletId)).toBe(78_000);
  });

  it("pemasukan menambah saldo", () => {
    const txs = [
      {
        type: "income" as const,
        amount: 50000,
        wallet_id: walletId,
        to_wallet_id: null,
      },
    ];
    expect(calculateBalance(0, txs, walletId)).toBe(50_000);
  });

  it("T-04: transfer mengurangi sumber dan menambah tujuan", () => {
    const txs = [
      {
        type: "transfer" as const,
        amount: 50000,
        wallet_id: walletId,
        to_wallet_id: otherWalletId,
      },
    ];
    const sourceBalance = calculateBalance(100_000, txs, walletId);
    const destBalance = calculateBalance(0, txs, otherWalletId);

    expect(sourceBalance).toBe(50_000);
    expect(destBalance).toBe(50_000);
    // Total saldo keduanya tetap sama
    expect(sourceBalance + destBalance).toBe(100_000);
  });

  it("transfer tidak mempengaruhi dompet lain yang tidak terlibat", () => {
    const thirdWallet = "wallet-3";
    const txs = [
      {
        type: "transfer" as const,
        amount: 50000,
        wallet_id: walletId,
        to_wallet_id: otherWalletId,
      },
    ];
    expect(calculateBalance(200_000, txs, thirdWallet)).toBe(200_000);
  });
});
