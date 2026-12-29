import { z } from "zod";
import { formatRupiah } from "@/lib/finance/money";

export const ChatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Pesan wajib diisi.")
    .max(500, "Pesan maksimal 500 karakter."),
});

export interface NamedOption {
  id: string;
  name: string;
}

export interface CategoryOption extends NamedOption {
  kind: "expense" | "income";
}

/**
 * Cocokkan nama dompet dari output AI ke UUID dompet pengguna.
 * Mengembalikan "" jika kosong, tidak ditemukan, atau ambigu (FR-09).
 */
export function resolveWalletIdByName(
  name: string | null | undefined,
  wallets: NamedOption[]
): string {
  if (!name) return "";
  const needle = name.trim().toLowerCase();
  if (!needle) return "";

  // Jika sudah berupa UUID dompet yang valid
  const byId = wallets.find((w) => w.id === name);
  if (byId) return byId.id;

  // Exact match case-insensitive
  const exact = wallets.find((w) => w.name.trim().toLowerCase() === needle);
  if (exact) return exact.id;

  // Substring match hanya jika hasilnya tunggal (tidak ambigu)
  const partial = wallets.filter((w) => {
    const label = w.name.trim().toLowerCase();
    return label.includes(needle) || needle.includes(label);
  });
  return partial.length === 1 ? (partial[0]?.id ?? "") : "";
}

/** Cocokkan nama kategori dari output AI ke UUID kategori pengguna sesuai kind. */
export function resolveCategoryIdByName(
  name: string | null | undefined,
  kind: "expense" | "income",
  categories: CategoryOption[]
): string | null {
  if (!name) return null;
  const needle = name.trim().toLowerCase();
  if (!needle) return null;

  const sameKind = categories.filter((c) => c.kind === kind);
  const exact = sameKind.find((c) => c.name.trim().toLowerCase() === needle);
  if (exact) return exact.id;

  const partial = sameKind.filter((c) => c.name.trim().toLowerCase().includes(needle));
  return partial.length === 1 ? (partial[0]?.id ?? null) : null;
}

/** Susun jawaban saldo dompet dari data wallet_balances nyata. */
export function formatBalancesReply(
  wallets: Array<{ name: string; balance: number }>
): string {
  if (wallets.length === 0) {
    return "Kamu belum memiliki dompet aktif. Tambahkan dompet dulu di menu Dompet.";
  }

  const total = wallets.reduce((sum, w) => sum + w.balance, 0);
  const lines = wallets.map((w) => `- ${w.name}: ${formatRupiah(w.balance)}`);
  return [
    "Saldo dompet kamu saat ini:",
    ...lines,
    `Total saldo aktif: ${formatRupiah(total)}`,
  ].join("\n");
}

/** Susun jawaban ringkasan pengeluaran dari hasil query database nyata. */
export function formatSpendingReply(params: {
  startDate: string;
  endDate: string;
  total: number;
  rows: Array<{ label: string; amount: number }>;
  categoryFilter?: string | null;
}): string {
  const { startDate, endDate, total, rows, categoryFilter } = params;
  const period =
    startDate === endDate ? startDate : `${startDate} s.d. ${endDate}`;
  const title = categoryFilter
    ? `Pengeluaran kategori "${categoryFilter}" periode ${period}`
    : `Total pengeluaran periode ${period}`;

  if (total === 0 && rows.length === 0) {
    return `${title}: ${formatRupiah(0)}. Belum ada pengeluaran tercatat.`;
  }

  if (rows.length === 0) {
    return `${title}: ${formatRupiah(total)}.`;
  }

  const lines = rows.map((r) => `- ${r.label}: ${formatRupiah(r.amount)}`);
  return [`${title}: ${formatRupiah(total)}`, ...lines].join("\n");
}
