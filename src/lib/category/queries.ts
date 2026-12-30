import { createClient } from "@/lib/supabase/server";

export interface CategoryRow {
  id: string;
  user_id: string;
  name: string;
  kind: "expense" | "income";
}

/** Ambil semua kategori pengguna. Melempar Error jika query gagal. */
export async function getCategories(): Promise<CategoryRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, user_id, name, kind")
    .order("kind")
    .order("name");

  if (error) {
    console.error("[radarKas] getCategories:", {
      code: error.code,
      message: error.message,
    });
    throw new Error("Gagal memuat daftar kategori.");
  }

  return (data ?? []).map((c) => ({
    ...c,
    kind: c.kind === "income" ? "income" : "expense",
  }));
}
