"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import type { ActionResult } from "@/lib/supabase/actions";
import {
  CreateTransactionSchema,
  UpdateTransactionSchema,
  normalizeOccurredAt,
  type CreateTransactionInput,
} from "@/lib/transaction/validation";

const IdSchema = z.string().uuid("ID transaksi tidak valid");

function extractFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildItemsFromForm(formData: FormData, type: string, amount: unknown) {
  if (type === "transfer") return [];

  const itemsJson = emptyToNull(formData.get("items_json"));
  if (itemsJson) {
    try {
      const parsed: unknown = JSON.parse(itemsJson);
      if (Array.isArray(parsed)) return parsed;
      return [];
    } catch {
      return [];
    }
  }

  const merchant = emptyToNull(formData.get("merchant"));
  const categoryId = emptyToNull(formData.get("category_id"));
  const fallbackName = type === "income" ? "Pemasukan" : "Pengeluaran";

  return [
    {
      name: merchant ?? fallbackName,
      qty: 1,
      line_total: amount,
      category_id: categoryId,
    },
  ];
}

function mapTransactionDbError(code?: string, message?: string): string {
  if (code === "23503") return "Dompet atau kategori tidak valid.";
  if (code === "23505") return "Transaksi ini sudah pernah disimpan.";
  if (code === "23514") return "Data transaksi tidak memenuhi aturan validasi.";
  if (message && message.includes("Total item")) {
    return "Total item tidak sama dengan nominal transaksi.";
  }
  if (message && message.includes("tidak ditemukan")) {
    return "Transaksi tidak ditemukan.";
  }
  return "Gagal menyimpan transaksi. Coba lagi.";
}

function revalidateFinancePaths() {
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/wallets");
}

/** Simpan transaksi baru lewat fungsi database atomik `create_transaction`. */
export async function createTransactionAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const type = String(formData.get("type") ?? "expense");
  const rawAmount = formData.get("amount");

  const raw = {
    type,
    wallet_id: formData.get("wallet_id"),
    to_wallet_id: type === "transfer" ? emptyToNull(formData.get("to_wallet_id")) : null,
    amount: rawAmount,
    occurred_at: formData.get("occurred_at"),
    merchant: emptyToNull(formData.get("merchant")),
    source: emptyToNull(formData.get("source")) ?? "manual",
    receipt_id: emptyToNull(formData.get("receipt_id")),
    idempotency_key: emptyToNull(formData.get("idempotency_key")),
    items: buildItemsFromForm(formData, type, rawAmount),
  };

  const parsed = CreateTransactionSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = extractFieldErrors(parsed.error);
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid.",
      fields,
    };
  }

  return createTransactionRecord(parsed.data);
}

/**
 * Helper server action terprogram (dipakai konfirmasi draf chat & scan struk).
 * Selalu memvalidasi Zod, mengambil user dari sesi login, dan memanggil RPC
 * `create_transaction` (dengan dukungan `idempotency_key`).
 */
export async function createTransactionRecord(
  input: CreateTransactionInput
): Promise<ActionResult & { id?: string }> {
  const parsed = CreateTransactionSchema.safeParse(input);
  if (!parsed.success) {
    const fields = extractFieldErrors(parsed.error);
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid.",
      fields,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const d = parsed.data;
  const payload: Json = {
    type: d.type,
    wallet_id: d.wallet_id,
    to_wallet_id: d.type === "transfer" ? (d.to_wallet_id ?? null) : null,
    amount: d.amount,
    occurred_at: normalizeOccurredAt(d.occurred_at),
    merchant: d.merchant ?? null,
    source: d.source,
    receipt_id: d.receipt_id ?? null,
    idempotency_key: d.idempotency_key ?? null,
    items:
      d.type === "transfer"
        ? []
        : d.items.map((item) => ({
            category_id: item.category_id ?? null,
            name: item.name,
            qty: item.qty,
            line_total: item.line_total,
          })),
  };

  const { data: txId, error } = await supabase.rpc("create_transaction", {
    p: payload,
  });

  if (error) {
    return {
      success: false,
      error: mapTransactionDbError(error.code, error.message),
    };
  }

  revalidateFinancePaths();
  return { success: true, id: txId };
}

/**
 * Edit transaksi secara ATOMIK lewat fungsi database `update_transaction`.
 * Tidak melakukan delete lalu create terpisah sehingga data lama aman jika gagal.
 */
export async function updateTransactionAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const type = String(formData.get("type") ?? "expense");
  const rawAmount = formData.get("amount");

  const raw = {
    id: formData.get("id"),
    type,
    wallet_id: formData.get("wallet_id"),
    to_wallet_id: type === "transfer" ? emptyToNull(formData.get("to_wallet_id")) : null,
    amount: rawAmount,
    occurred_at: formData.get("occurred_at"),
    merchant: emptyToNull(formData.get("merchant")),
    items: buildItemsFromForm(formData, type, rawAmount),
  };

  const parsed = UpdateTransactionSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = extractFieldErrors(parsed.error);
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid.",
      fields,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const d = parsed.data;
  const payload: Json = {
    id: d.id,
    type: d.type,
    wallet_id: d.wallet_id,
    to_wallet_id: d.type === "transfer" ? (d.to_wallet_id ?? null) : null,
    amount: d.amount,
    occurred_at: normalizeOccurredAt(d.occurred_at),
    merchant: d.merchant ?? null,
    items:
      d.type === "transfer"
        ? []
        : d.items.map((item) => ({
            category_id: item.category_id ?? null,
            name: item.name,
            qty: item.qty,
            line_total: item.line_total,
          })),
  };

  const { error } = await supabase.rpc("update_transaction", { p: payload });
  if (error) {
    return {
      success: false,
      error: mapTransactionDbError(error.code, error.message),
    };
  }

  revalidateFinancePaths();
  return { success: true };
}

/** Hapus transaksi milik pengguna yang sedang login (`transaction_items` ikut terhapus cascade). */
export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  const parsedId = IdSchema.safeParse(id);
  if (!parsedId.success) {
    return { success: false, error: "ID transaksi tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: "Gagal menghapus transaksi. Coba lagi." };
  }

  revalidateFinancePaths();
  return { success: true };
}
