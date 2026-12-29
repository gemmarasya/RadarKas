"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/supabase/actions";
import {
  WALLET_CATALOG,
  buildWalletDisplayName,
} from "@/lib/wallet/catalog";

const PurposeSchema = z
  .enum(["tabungan", "deposito", "investasi", "harian"])
  .nullable()
  .optional();

const CreateWalletSchema = z.object({
  institution: z.string().trim().min(1, "Pilih jenis dompet/bank terlebih dahulu."),
  nickname: z.string().trim().max(30, "Nama panggilan maksimal 30 karakter.").optional(),
  type: z.enum(["bank", "ewallet", "cash"], {
    errorMap: () => ({ message: "Jenis dompet tidak valid" }),
  }),
  purpose: PurposeSchema,
  initial_balance: z.coerce
    .number()
    .int("Saldo awal harus bilangan bulat")
    .min(0, "Saldo awal tidak boleh negatif")
    .default(0),
});

const UpdateWalletSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(50, "Nama maksimal 50 karakter"),
  type: z.enum(["bank", "ewallet", "cash"], {
    errorMap: () => ({ message: "Jenis dompet tidak valid" }),
  }),
  purpose: PurposeSchema,
  initial_balance: z.coerce
    .number()
    .int("Saldo awal harus bilangan bulat")
    .min(0, "Saldo awal tidak boleh negatif")
    .default(0),
});

function emptyToNull(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const t = value.trim();
  return t.length > 0 ? t : null;
}

function revalidateWalletPaths() {
  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
}

// ─── createWalletAction ───────────────────────────────────────────────────────

export async function createWalletAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const catalogId = emptyToNull(formData.get("catalog_id"));
  const matchedCatalog = catalogId
    ? WALLET_CATALOG.find((c) => c.id === catalogId)
    : undefined;

  const raw = {
    institution: matchedCatalog?.label ?? emptyToNull(formData.get("institution")) ?? "",
    nickname: emptyToNull(formData.get("nickname")) ?? undefined,
    type: matchedCatalog?.type ?? formData.get("type"),
    purpose: emptyToNull(formData.get("purpose")),
    initial_balance: formData.get("initial_balance") ?? 0,
  };

  const parsed = CreateWalletSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string") fields[key] = issue.message;
    }
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data tidak valid.",
      fields,
    };
  }

  const displayName = buildWalletDisplayName(
    parsed.data.institution,
    parsed.data.nickname
  ).slice(0, 50);

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase.from("wallets").insert({
    name: displayName,
    type: parsed.data.type,
    institution: parsed.data.institution,
    purpose: parsed.data.purpose ?? null,
    initial_balance: parsed.data.initial_balance,
    user_id: user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "Nama dompet sudah digunakan. Tambahkan nama panggilan agar berbeda.",
        fields: { nickname: "Nama dompet sudah digunakan." },
      };
    }
    return { success: false, error: "Gagal membuat dompet. Coba lagi." };
  }

  revalidateWalletPaths();
  return { success: true };
}

// ─── updateWalletAction ───────────────────────────────────────────────────────

export async function updateWalletAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const id = formData.get("id");
  if (!id || typeof id !== "string") {
    return { success: false, error: "ID dompet tidak valid." };
  }

  const raw = {
    name: formData.get("name"),
    type: formData.get("type"),
    purpose: emptyToNull(formData.get("purpose")),
    initial_balance: formData.get("initial_balance") ?? 0,
  };

  const parsed = UpdateWalletSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string") fields[key] = issue.message;
    }
    return { success: false, error: "Data tidak valid.", fields };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase
    .from("wallets")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      purpose: parsed.data.purpose ?? null,
      initial_balance: parsed.data.initial_balance,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "Nama dompet sudah digunakan.",
        fields: { name: "Nama dompet sudah digunakan." },
      };
    }
    return { success: false, error: "Gagal memperbarui dompet. Coba lagi." };
  }

  revalidateWalletPaths();
  return { success: true };
}

// ─── archiveWalletAction & restoreWalletAction ────────────────────────────────

export async function archiveWalletAction(id: string): Promise<ActionResult> {
  if (!id) return { success: false, error: "ID dompet tidak valid." };

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase
    .from("wallets")
    .update({ archived: true })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: "Gagal mengarsipkan dompet. Coba lagi." };
  }

  revalidateWalletPaths();
  return { success: true };
}

export async function restoreWalletAction(id: string): Promise<ActionResult> {
  if (!id) return { success: false, error: "ID dompet tidak valid." };

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Sesi tidak valid." };

  const { error } = await supabase
    .from("wallets")
    .update({ archived: false })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: "Gagal memulihkan dompet. Coba lagi." };
  }

  revalidateWalletPaths();
  return { success: true };
}
