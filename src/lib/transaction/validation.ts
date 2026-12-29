import { z } from "zod";
import { startOfDayJakarta } from "@/lib/finance/date";

export const TransactionTypeSchema = z.enum(["expense", "income", "transfer"]);
export type TransactionType = z.infer<typeof TransactionTypeSchema>;

export const TransactionSourceSchema = z.enum([
  "manual",
  "chat",
  "receipt",
  "import",
]);
export type TransactionSource = z.infer<typeof TransactionSourceSchema>;

export const TransactionItemInputSchema = z.object({
  category_id: z.string().uuid("Kategori tidak valid").nullable().optional(),
  name: z.string().trim().min(1, "Nama item wajib diisi").max(120),
  qty: z.coerce.number().positive("Jumlah harus lebih dari 0").default(1),
  line_total: z.coerce
    .number()
    .int("Nominal item harus bilangan bulat Rupiah"),
});

export type TransactionItemInput = z.infer<typeof TransactionItemInputSchema>;

const OccurredAtSchema = z
  .string()
  .trim()
  .min(1, "Tanggal wajib diisi")
  .refine(
    (val) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return !Number.isNaN(Date.parse(`${val}T00:00:00+07:00`));
      return !Number.isNaN(Date.parse(val));
    },
    { message: "Format tanggal tidak valid" }
  );

const BaseTransactionFields = {
  type: TransactionTypeSchema,
  wallet_id: z.string().uuid("Dompet asal tidak valid"),
  to_wallet_id: z.string().uuid("Dompet tujuan tidak valid").nullable().optional(),
  amount: z.coerce
    .number()
    .int("Nominal harus bilangan bulat Rupiah")
    .positive("Nominal harus lebih dari 0"),
  occurred_at: OccurredAtSchema,
  merchant: z.string().trim().max(100, "Keterangan maksimal 100 karakter").nullable().optional(),
  items: z.array(TransactionItemInputSchema).default([]),
};

function refineTransactionBusinessRules(
  data: {
    type: TransactionType;
    wallet_id: string;
    to_wallet_id?: string | null | undefined;
    amount: number;
    items: TransactionItemInput[];
  },
  ctx: z.RefinementCtx
) {
  if (data.type === "transfer") {
    if (!data.to_wallet_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Dompet tujuan wajib dipilih untuk transfer",
        path: ["to_wallet_id"],
      });
    } else if (data.to_wallet_id === data.wallet_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Dompet tujuan harus berbeda dari dompet asal",
        path: ["to_wallet_id"],
      });
    }
    return;
  }

  if (data.to_wallet_id) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Dompet tujuan hanya digunakan untuk transfer",
      path: ["to_wallet_id"],
    });
  }

  if (data.items.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Minimal satu item wajib ada",
      path: ["items"],
    });
    return;
  }

  const totalItems = data.items.reduce((sum, item) => sum + item.line_total, 0);
  if (totalItems !== data.amount) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Total item (${totalItems}) tidak sama dengan nominal (${data.amount})`,
      path: ["items"],
    });
  }
}

export const CreateTransactionSchema = z
  .object({
    ...BaseTransactionFields,
    source: TransactionSourceSchema.default("manual"),
    receipt_id: z.string().uuid("ID struk tidak valid").nullable().optional(),
    idempotency_key: z
      .string()
      .trim()
      .min(8, "Idempotency key tidak valid")
      .max(128, "Idempotency key terlalu panjang")
      .nullable()
      .optional(),
  })
  .superRefine(refineTransactionBusinessRules);

export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>;

export const UpdateTransactionSchema = z
  .object({
    id: z.string().uuid("ID transaksi tidak valid"),
    ...BaseTransactionFields,
  })
  .superRefine(refineTransactionBusinessRules);

export type UpdateTransactionInput = z.infer<typeof UpdateTransactionSchema>;

/** Konversi YYYY-MM-DD ke timestamp awal hari WIB (ISO UTC) atau pertahankan ISO string. */
export function normalizeOccurredAt(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return startOfDayJakarta(trimmed);
  }
  return new Date(trimmed).toISOString();
}
