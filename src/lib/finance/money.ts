/**
 * Utilitas keuangan murni (pure functions, tanpa efek samping).
 *
 * Aturan keras:
 * - Semua nilai uang adalah integer Rupiah (bigint-safe number).
 * - Jangan gunakan floating-point untuk perhitungan uang.
 */

const IDR_FORMATTER = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format integer Rupiah menjadi string tampilan.
 * @example formatRupiah(22000) → "Rp 22.000"
 */
export function formatRupiah(amount: number): string {
  return IDR_FORMATTER.format(amount);
}

/**
 * Parse string uang dari input chat/pengguna ke integer Rupiah.
 * Mengenali singkatan "rb"/"k" (ribu) dan "jt" (juta).
 * Menolak desimal tanpa satuan (tidak ada sen di Rupiah).
 *
 * @returns integer Rupiah, atau null jika tidak valid
 * @example parseRupiah("22rb")  → 22000
 * @example parseRupiah("1.5jt") → 1500000
 * @example parseRupiah("22.000") → 22000  (titik ribuan)
 */
export function parseRupiah(input: string): number | null {
  const clean = input.trim().toLowerCase().replace(/\s/g, "");

  // Pecah angka dari satuan
  const match = /^([\d.,]+)(rb|k|ribu|jt|juta)?$/.exec(clean);
  if (!match) return null;

  const [, numStr = "", unit] = match;

  let base: number;

  if (unit) {
    // Ada satuan (rb/jt) → titik/koma adalah pemisah desimal
    // "1.5jt", "1,5jt", "1.500rb" — hapus titik ribuan hanya jika >3 digit setelah titik terakhir tidak ada
    // Strategi sederhana: ganti koma → titik desimal, hapus titik jika pola ribuan (digit.3digit)
    const withoutThousands = numStr.replace(/\.(\d{3})(?=\.|$)/g, "$1");
    const normalized = withoutThousands.replace(",", ".");
    base = parseFloat(normalized);
  } else {
    // Tanpa satuan → titik adalah pemisah ribuan (format Indonesia), koma adalah desimal
    // Jika ada koma → ada desimal → Rupiah tidak punya desimal, tolak
    if (numStr.includes(",")) return null;
    // Hapus semua titik (pemisah ribuan)
    const normalized = numStr.replace(/\./g, "");
    base = parseFloat(normalized);
    // Harus integer bulat
    if (!Number.isInteger(base)) return null;
  }

  if (isNaN(base) || base <= 0) return null;

  let multiplier = 1;
  if (unit === "rb" || unit === "k" || unit === "ribu") multiplier = 1_000;
  if (unit === "jt" || unit === "juta") multiplier = 1_000_000;

  const result = Math.round(base * multiplier);
  if (!Number.isInteger(result) || result <= 0) return null;
  return result;
}

/**
 * Hitung saldo dompet dari saldo awal dan daftar transaksi.
 * Tidak menyimpan ke mana pun — hanya menghitung.
 */
export function calculateBalance(
  initialBalance: number,
  transactions: Array<{
    type: "expense" | "income" | "transfer";
    amount: number;
    wallet_id: string;
    to_wallet_id: string | null;
  }>,
  walletId: string
): number {
  return transactions.reduce((balance, tx) => {
    if (tx.type === "income" && tx.wallet_id === walletId) {
      return balance + tx.amount;
    }
    if (tx.type === "expense" && tx.wallet_id === walletId) {
      return balance - tx.amount;
    }
    if (tx.type === "transfer") {
      if (tx.wallet_id === walletId) return balance - tx.amount;
      if (tx.to_wallet_id === walletId) return balance + tx.amount;
    }
    return balance;
  }, initialBalance);
}
