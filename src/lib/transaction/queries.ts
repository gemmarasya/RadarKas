import { createClient } from "@/lib/supabase/server";
import { endOfDayJakarta, startOfDayJakarta } from "@/lib/finance/date";
import type { TransactionSource, TransactionType } from "@/lib/transaction/validation";

export interface TransactionItemView {
  id: string;
  categoryId: string | null;
  categoryName: string | null;
  name: string;
  qty: number;
  lineTotal: number;
}

export interface TransactionView {
  id: string;
  type: TransactionType;
  amount: number;
  merchant: string | null;
  walletId: string;
  walletName: string;
  toWalletId: string | null;
  toWalletName: string | null;
  occurredAt: string;
  source: TransactionSource;
  receiptId: string | null;
  categoryName: string | null;
  items: TransactionItemView[];
}

export interface GetTransactionsParams {
  limit?: number;
  offset?: number;
  type?: TransactionType;
  walletId?: string;
  dateFrom?: string; // YYYY-MM-DD (WIB)
  dateTo?: string;   // YYYY-MM-DD (WIB)
  search?: string;
}

function normalizeType(value: string): TransactionType {
  if (value === "income" || value === "transfer") return value;
  return "expense";
}

function normalizeSource(value: string): TransactionSource {
  if (value === "chat" || value === "receipt" || value === "import") return value;
  return "manual";
}

/**
 * Ambil daftar transaksi beserta item, nama dompet, dan nama kategori.
 * Diurutkan dari `occurred_at` terbaru. Melempar Error jika query gagal.
 */
export async function getTransactions(
  params: GetTransactionsParams = {}
): Promise<TransactionView[]> {
  const {
    limit = 20,
    offset = 0,
    type,
    walletId,
    dateFrom,
    dateTo,
    search,
  } = params;
  const supabase = await createClient();

  let txQuery = supabase
    .from("transactions")
    .select(
      "id, type, wallet_id, to_wallet_id, amount, occurred_at, merchant, source, receipt_id"
    )
    .order("occurred_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (type) {
    txQuery = txQuery.eq("type", type);
  }
  if (walletId) {
    txQuery = txQuery.or(`wallet_id.eq.${walletId},to_wallet_id.eq.${walletId}`);
  }
  if (dateFrom) {
    txQuery = txQuery.gte("occurred_at", startOfDayJakarta(dateFrom));
  }
  if (dateTo) {
    txQuery = txQuery.lte("occurred_at", endOfDayJakarta(dateTo));
  }
  if (search && search.trim().length > 0) {
    txQuery = txQuery.ilike("merchant", `%${search.trim()}%`);
  }

  const [
    { data: txRows, error: txError },
    { data: walletRows, error: walletError },
    { data: categoryRows, error: categoryError },
  ] = await Promise.all([
    txQuery,
    supabase.from("wallets").select("id, name"),
    supabase.from("categories").select("id, name"),
  ]);

  if (txError) {
    console.error("[radarKas] getTransactions.transactions:", {
      code: txError.code,
      message: txError.message,
    });
    throw new Error("Gagal memuat daftar transaksi.");
  }
  if (walletError) {
    console.error("[radarKas] getTransactions.wallets:", {
      code: walletError.code,
      message: walletError.message,
    });
    throw new Error("Gagal memuat daftar dompet.");
  }
  if (categoryError) {
    console.error("[radarKas] getTransactions.categories:", {
      code: categoryError.code,
      message: categoryError.message,
    });
    throw new Error("Gagal memuat daftar kategori.");
  }

  const transactions = txRows ?? [];
  if (transactions.length === 0) return [];

  const txIds = transactions.map((t) => t.id);
  const { data: itemRows, error: itemsError } = await supabase
    .from("transaction_items")
    .select("id, transaction_id, category_id, name, qty, line_total")
    .in("transaction_id", txIds);

  if (itemsError) throw new Error("Gagal memuat detail item transaksi.");

  const walletMap = new Map<string, string>();
  for (const w of walletRows ?? []) walletMap.set(w.id, w.name);

  const categoryMap = new Map<string, string>();
  for (const c of categoryRows ?? []) categoryMap.set(c.id, c.name);

  const itemsByTx = new Map<string, TransactionItemView[]>();
  for (const it of itemRows ?? []) {
    const list = itemsByTx.get(it.transaction_id) ?? [];
    list.push({
      id: it.id,
      categoryId: it.category_id,
      categoryName: it.category_id ? categoryMap.get(it.category_id) ?? null : null,
      name: it.name,
      qty: Number(it.qty),
      lineTotal: Number(it.line_total),
    });
    itemsByTx.set(it.transaction_id, list);
  }

  return transactions.map((t) => {
    const items = itemsByTx.get(t.id) ?? [];
    const primaryCategory = items.length === 1
      ? items[0]?.categoryName ?? null
      : items.length > 1
        ? `${items.length} item`
        : null;

    return {
      id: t.id,
      type: normalizeType(t.type),
      amount: Number(t.amount),
      merchant: t.merchant,
      walletId: t.wallet_id,
      walletName: walletMap.get(t.wallet_id) ?? "Dompet",
      toWalletId: t.to_wallet_id,
      toWalletName: t.to_wallet_id ? walletMap.get(t.to_wallet_id) ?? "Dompet" : null,
      occurredAt: t.occurred_at,
      source: normalizeSource(t.source),
      receiptId: t.receipt_id,
      categoryName: primaryCategory,
      items,
    };
  });
}

/** Ambil satu transaksi beserta seluruh item dan nama kategori. */
export async function getTransactionWithItems(
  id: string
): Promise<TransactionView | null> {
  const supabase = await createClient();

  const { data: tx, error: txError } = await supabase
    .from("transactions")
    .select(
      "id, type, wallet_id, to_wallet_id, amount, occurred_at, merchant, source, receipt_id"
    )
    .eq("id", id)
    .maybeSingle();

  if (txError) throw new Error("Gagal memuat detail transaksi.");
  if (!tx) return null;

  const [
    { data: itemRows, error: itemsError },
    { data: walletRows, error: walletError },
    { data: categoryRows, error: categoryError },
  ] = await Promise.all([
    supabase
      .from("transaction_items")
      .select("id, category_id, name, qty, line_total")
      .eq("transaction_id", tx.id),
    supabase.from("wallets").select("id, name"),
    supabase.from("categories").select("id, name"),
  ]);

  if (itemsError) throw new Error("Gagal memuat item transaksi.");
  if (walletError) throw new Error("Gagal memuat dompet.");
  if (categoryError) throw new Error("Gagal memuat kategori.");

  const walletMap = new Map<string, string>();
  for (const w of walletRows ?? []) walletMap.set(w.id, w.name);

  const categoryMap = new Map<string, string>();
  for (const c of categoryRows ?? []) categoryMap.set(c.id, c.name);

  const items: TransactionItemView[] = (itemRows ?? []).map((it) => ({
    id: it.id,
    categoryId: it.category_id,
    categoryName: it.category_id ? categoryMap.get(it.category_id) ?? null : null,
    name: it.name,
    qty: Number(it.qty),
    lineTotal: Number(it.line_total),
  }));

  const primaryCategory = items.length === 1
    ? items[0]?.categoryName ?? null
    : items.length > 1
      ? `${items.length} item`
      : null;

  return {
    id: tx.id,
    type: normalizeType(tx.type),
    amount: Number(tx.amount),
    merchant: tx.merchant,
    walletId: tx.wallet_id,
    walletName: walletMap.get(tx.wallet_id) ?? "Dompet",
    toWalletId: tx.to_wallet_id,
    toWalletName: tx.to_wallet_id ? walletMap.get(tx.to_wallet_id) ?? "Dompet" : null,
    occurredAt: tx.occurred_at,
    source: normalizeSource(tx.source),
    receiptId: tx.receipt_id,
    categoryName: primaryCategory,
    items,
  };
}
