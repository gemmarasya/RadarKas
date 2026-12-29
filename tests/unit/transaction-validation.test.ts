import { describe, it, expect } from "vitest";

/**
 * T-05: Validasi jumlah item harus sama dengan nominal.
 * Logika ini diterapkan di database (constraint trigger),
 * tetapi kita juga validasi di sisi klien sebelum kirim.
 */

interface TransactionItem {
  name: string;
  qty: number;
  line_total: number;
}

/** Validasi bahwa sum(line_total) === amount. Kembalikan selisih. */
function validateItemTotal(amount: number, items: TransactionItem[]): number {
  const sum = items.reduce((acc, item) => acc + item.line_total, 0);
  return sum - amount;
}

describe("T-05: validasi total item vs nominal", () => {
  it("tidak ada selisih jika item cocok", () => {
    const items = [
      { name: "Aqua", qty: 2, line_total: 8000 },
      { name: "Indomie", qty: 1, line_total: 3500 },
    ];
    expect(validateItemTotal(11500, items)).toBe(0);
  });

  it("selisih positif jika total item lebih besar dari nominal", () => {
    const items = [{ name: "Kopi", qty: 1, line_total: 25000 }];
    expect(validateItemTotal(20000, items)).toBe(5000);
  });

  it("selisih negatif jika total item lebih kecil dari nominal", () => {
    const items = [{ name: "Makan", qty: 1, line_total: 15000 }];
    expect(validateItemTotal(20000, items)).toBe(-5000);
  });

  it("diskon (line_total negatif) diperhitungkan dengan benar", () => {
    const items = [
      { name: "Burger",  qty: 1, line_total: 45000 },
      { name: "Diskon",  qty: 1, line_total: -5000 },
      { name: "Service", qty: 1, line_total: 4500 },
    ];
    // Total: 44500 → harus sama dengan amount 44500
    expect(validateItemTotal(44500, items)).toBe(0);
  });

  it("satu item untuk transaksi manual sederhana", () => {
    const items = [{ name: "Parkir", qty: 1, line_total: 5000 }];
    expect(validateItemTotal(5000, items)).toBe(0);
  });

  it("item kosong → selisih sama dengan negatif amount", () => {
    expect(validateItemTotal(10000, [])).toBe(-10000);
  });
});
