import { createClient } from "@/lib/supabase/server";
import type { WalletPurpose, WalletType } from "@/lib/wallet/catalog";

export interface WalletBalance {
  id: string;
  user_id: string;
  name: string;
  type: WalletType;
  purpose: WalletPurpose | null;
  institution: string | null;
  initial_balance: number;
  archived: boolean;
  balance: number;
}

export interface WalletRow {
  id: string;
  user_id: string;
  name: string;
  type: WalletType;
  purpose: WalletPurpose | null;
  institution: string | null;
  initial_balance: number;
  archived: boolean;
}

function normalizeWalletType(type: string): WalletType {
  if (type === "bank" || type === "ewallet" || type === "cash") return type;
  return "cash";
}

function normalizePurpose(purpose: string | null): WalletPurpose | null {
  if (
    purpose === "tabungan" ||
    purpose === "deposito" ||
    purpose === "investasi" ||
    purpose === "harian"
  ) {
    return purpose;
  }
  return null;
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
    .select(
      "id, user_id, name, type, purpose, institution, initial_balance, archived"
    )
    .order("archived")
    .order("name");

  if (!includeArchived) {
    walletsQuery = walletsQuery.eq("archived", false);
  }

  const [
    { data: walletRows, error: walletsError },
    { data: balanceRows, error: balancesError },
  ] = await Promise.all([
    walletsQuery,
    supabase.from("wallet_balances").select("id, balance"),
  ]);

  if (walletsError) {
    console.error("[radarKas] getWallets.wallets:", {
      code: walletsError.code,
      message: walletsError.message,
    });
    throw new Error("Gagal memuat daftar dompet.");
  }
  if (balancesError) {
    console.error("[radarKas] getWallets.wallet_balances:", {
      code: balancesError.code,
      message: balancesError.message,
    });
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
    purpose: normalizePurpose(w.purpose),
    institution: w.institution,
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
    .select(
      "id, user_id, name, type, purpose, institution, initial_balance, archived"
    )
    .order("archived")
    .order("name");

  if (error) {
    throw new Error("Gagal memuat daftar dompet.");
  }

  return (data ?? []).map((w) => ({
    ...w,
    type: normalizeWalletType(w.type),
    purpose: normalizePurpose(w.purpose),
    initial_balance: Number(w.initial_balance),
  }));
}
