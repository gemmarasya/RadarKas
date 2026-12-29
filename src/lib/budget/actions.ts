"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/supabase/actions";

const UpsertBudgetSchema = z.object({
  category_id: z.string().uuid("Kategori tidak valid."),
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  limit_amount: z.coerce
    .number()
    .int("Limit harus bilangan bulat Rupiah.")
    .positive("Limit harus lebih dari 0."),
});

const IdSchema = z.string().uuid("ID anggaran tidak valid.");

function revalidateBudgetPaths() {
  revalidatePath("/budgets");
  revalidatePath("/anomaly");
  revalidatePath("/dashboard");
}

export async function upsertBudgetAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    category_id: formData.get("category_id"),
    year: formData.get("year"),
    month: formData.get("month"),
    limit_amount: formData.get("limit_amount"),
  };

  const parsed = UpsertBudgetSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (typeof k === "string") fields[k] = issue.message;
    }
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data anggaran tidak valid.",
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
  const { error } = await supabase.from("category_budgets").upsert(
    {
      user_id: user.id,
      category_id: d.category_id,
      year: d.year,
      month: d.month,
      limit_amount: d.limit_amount,
    },
    { onConflict: "user_id,category_id,year,month" }
  );

  if (error) {
    return { success: false, error: "Gagal menyimpan limit anggaran." };
  }

  revalidateBudgetPaths();
  return { success: true };
}

export async function deleteBudgetAction(id: string): Promise<ActionResult> {
  const parsed = IdSchema.safeParse(id);
  if (!parsed.success) {
    return { success: false, error: "ID anggaran tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase
    .from("category_budgets")
    .delete()
    .eq("id", parsed.data)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: "Gagal menghapus limit anggaran." };
  }

  revalidateBudgetPaths();
  return { success: true };
}
