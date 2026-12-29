import { z } from "zod";

/**
 * Skema Zod untuk validasi output AI.
 * Semua output AI WAJIB divalidasi sebelum diproses lebih lanjut.
 */

// ─── propose_transactions ────────────────────────────────────────────────────

export const TransactionDraftSchema = z.object({
  type: z.enum(["expense", "income", "transfer"]),
  amount: z.number().int().positive(),
  wallet: z.string().nullable().optional(),
  to_wallet: z.string().nullable().optional(),
  description: z.string().min(1),
  category: z.string().nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
});

export const ProposeTransactionsSchema = z.object({
  transactions: z.array(TransactionDraftSchema).min(1),
});

export type TransactionDraft = z.infer<typeof TransactionDraftSchema>;
export type ProposeTransactions = z.infer<typeof ProposeTransactionsSchema>;

// ─── query_spending ───────────────────────────────────────────────────────────

export const QuerySpendingSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  group_by: z.enum(["category", "wallet", "day", "item", "none"]),
  category: z.string().nullable().optional(),
});

export type QuerySpending = z.infer<typeof QuerySpendingSchema>;

// ─── Scan struk ──────────────────────────────────────────────────────────────

export const ReceiptItemSchema = z.object({
  name: z.string().min(1),
  qty: z.number().positive(),
  line_total: z.number().int(),
  category: z.string().nullable().optional(),
});

export const ReceiptExtractionSchema = z.object({
  is_receipt: z.boolean(),
  merchant: z.string().nullable().optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  total: z.number().int().nonnegative(),
  items: z.array(ReceiptItemSchema),
});

export type ReceiptItem = z.infer<typeof ReceiptItemSchema>;
export type ReceiptExtraction = z.infer<typeof ReceiptExtractionSchema>;
