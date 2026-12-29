"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/supabase/actions";
import { getCategories } from "@/lib/category/queries";
import { resolveCategoryIdByName } from "@/lib/ai/chat-helpers";
import { createTransactionRecord } from "@/lib/transaction/actions";
import { toJakartaDate } from "@/lib/finance/date";

const ConfirmReceiptSchema = z
  .object({
    receiptId: z.string().uuid("ID struk tidak valid."),
    walletId: z.string().uuid("Pilih dompet terlebih dahulu."),
    merchant: z.string().trim().max(100).nullable().optional(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
      .nullable()
      .optional(),
    total: z.number().int("Total harus bilangan bulat.").positive("Total harus lebih dari 0."),
    items: z
      .array(
        z.object({
          name: z.string().trim().min(1, "Nama item wajib diisi.").max(120),
          qty: z.number().positive("Jumlah harus lebih dari 0."),
          line_total: z.number().int("Total item harus bilangan bulat."),
          category: z.string().nullable().optional(),
        })
      )
      .min(1, "Daftar item tidak boleh kosong."),
  })
  .superRefine((data, ctx) => {
    const sum = data.items.reduce((acc, it) => acc + it.line_total, 0);
    if (sum !== data.total) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Selisih total item (${sum}) dan total struk (${data.total}) harus 0 sebelum disimpan.`,
        path: ["items"],
      });
    }
  });

export type ConfirmReceiptInput = z.infer<typeof ConfirmReceiptSchema>;

/**
 * Konfirmasi draf scan struk menjadi transaksi nyata.
 * Status `receipts` HANYA diubah ke `confirmed` setelah `create_transaction` berhasil.
 */
export async function confirmReceiptAction(
  input: ConfirmReceiptInput
): Promise<ActionResult> {
  const parsed = ConfirmReceiptSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data struk tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const d = parsed.data;
  const { data: receipt, error: receiptErr } = await supabase
    .from("receipts")
    .select("id, status")
    .eq("id", d.receiptId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (receiptErr || !receipt) {
    return { success: false, error: "Data struk tidak ditemukan." };
  }

  if (receipt.status === "confirmed") {
    return {
      success: false,
      error: "Struk ini sudah pernah dikonfirmasi menjadi transaksi.",
    };
  }

  const categories = await getCategories();
  const mappedItems = d.items.map((it) => ({
    name: it.name,
    qty: it.qty,
    line_total: it.line_total,
    category_id: resolveCategoryIdByName(it.category, "expense", categories),
  }));

  const txResult = await createTransactionRecord({
    type: "expense",
    wallet_id: d.walletId,
    to_wallet_id: null,
    amount: d.total,
    occurred_at: d.date ?? toJakartaDate(new Date()),
    merchant: d.merchant ?? "Struk Belanja",
    source: "receipt",
    receipt_id: d.receiptId,
    idempotency_key: `receipt-${d.receiptId}`,
    items: mappedItems,
  });

  if (!txResult.success) {
    return { success: false, error: txResult.error };
  }

  // Baru ubah status menjadi "confirmed" SETELAH transaksi berhasil dibuat.
  const { error: statusErr } = await supabase
    .from("receipts")
    .update({ status: "confirmed" })
    .eq("id", d.receiptId)
    .eq("user_id", user.id);

  if (statusErr) {
    return {
      success: false,
      error:
        "Transaksi sudah tersimpan, tetapi gagal memperbarui status struk. Muat ulang riwayat transaksi sebelum mencoba lagi.",
    };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/wallets");
  return { success: true };
}
