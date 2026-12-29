import { createClient } from "@/lib/supabase/server";

export interface WalletBalance {
  id: string;
  user_id: string;
  name: string;
  type: "bank" | "ewallet" | "cash";
  initial_balance: number;
  archived: boolean;
  balance: number;
}

export interface WalletRow {
  id: string;
  user_id: string;
  name: string;
  type: "bank" | "ewallet" | "cash";
  initial_balance: number;
  archived: boolean;
}

function normalizeWalletType(type: string): "bank" | "ewallet" | "cash" {
  if (type === "bank" || type === "ewallet" || type === "cash") return type;
  return "cash";
}

/**
 * Dompet dengan saldo terhitung dari view `wallet_balances`.
 * Secara default hanya mengembalikan dompet aktif (`archived = false`).
 * Melempar Error jika query gagal agar UI dapat menampilkan state error.
 */
export async function getWallets(options?: {
  includeArchived?: boolean;
}): Promise<WalletBalance[]> {
  const includeArchived = options?.includeArchived ?? false;
  const supabase = await createClient();

  let walletsQuery = supabase
    .from("wallets")
    .select("id, user_id, name, type, initial_balance, archived")
    .order("archived")
    .order("name");

  if (!includeArchived) {
    walletsQuery = walletsQuery.eq("archived", false);
  }

  const [{ data: walletRows, error: walletsError }, { data: balanceRows, error: balancesError }] =
    await Promise.all([
      walletsQuery,
      supabase.from("wallet_balances").select("id, balance"),
    ]);

  if (walletsError) {
    throw new Error("Gagal memuat daftar dompet.");
  }
  if (balancesError) {
    throw new Error("Gagal memuat saldo dompet.");
  }

  const balanceMap = new Map<string, number>();
  for (const row of balanceRows ?? []) {
    balanceMap.set(row.id, Number(row.balance ?? 0));
  }

  return (walletRows ?? []).map((w) => ({
    id: w.id,
    user_id: w.user_id,
    name: w.name,
    type: normalizeWalletType(w.type),
    initial_balance: Number(w.initial_balance),
    archived: w.archived,
    balance: balanceMap.get(w.id) ?? Number(w.initial_balance),
  }));
}

/** Semua dompet termasuk yang diarsipkan, dari tabel wallets langsung. */
export async function getWalletsWithArchived(): Promise<WalletRow[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("wallets")
    .select("id, user_id, name, type, initial_balance, archived")
    .order("archived")
    .order("name");

  if (error) {
    throw new Error("Gagal memuat daftar dompet.");
  }

  return (data ?? []).map((w) => ({
    ...w,
    type: normalizeWalletType(w.type),
    initial_balance: Number(w.initial_balance),
  }));
}
