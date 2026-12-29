"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/supabase/actions";

const CategorySchema = z.object({
  name: z.string().min(1, "Nama wajib diisi").max(50, "Nama maksimal 50 karakter"),
  kind: z.enum(["expense", "income"], {
    errorMap: () => ({ message: "Jenis kategori tidak valid" }),
  }),
});

export async function createCategoryAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    kind: formData.get("kind"),
  };

  const parsed = CategorySchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string") fields[key] = issue.message;
    }
    return { success: false, error: "Data tidak valid.", fields };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase.from("categories").insert({
    name: parsed.data.name,
    kind: parsed.data.kind,
    user_id: user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return { success: false, error: "Kategori dengan nama dan jenis ini sudah ada.", fields: { name: "Sudah ada." } };
    }
    return { success: false, error: "Gagal membuat kategori. Coba lagi." };
  }

  revalidatePath("/categories");
  return { success: true };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  if (!id) return { success: false, error: "ID tidak valid." };

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23503") {
      return {
        success: false,
        error: "Kategori masih digunakan oleh transaksi dan tidak bisa dihapus.",
      };
    }
    return { success: false, error: "Gagal menghapus kategori." };
  }

  revalidatePath("/categories");
  return { success: true };
}
