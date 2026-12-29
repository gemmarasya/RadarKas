"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import type { ActionResult } from "@/lib/supabase/actions"

// ─── Schema ───────────────────────────────────────────────────────────────────

const WalletSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi").max(50, "Nama maksimal 50 karakter"),
  type: z.enum(["bank", "ewallet", "cash"], {
    errorMap: () => ({ message: "Jenis dompet tidak valid" }),
  }),
  initial_balance: z.coerce
    .number()
    .int("Saldo awal harus bilangan bulat")
    .min(0, "Saldo awal tidak boleh negatif")
    .default(0),
})

// ─── createWalletAction ───────────────────────────────────────────────────────

export async function createWalletAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    type: formData.get("type"),
    initial_balance: formData.get("initial_balance") ?? 0,
  }

  const parsed = WalletSchema.safeParse(raw)
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === "string") fields[key] = issue.message
    }
    return { success: false, error: "Data tidak valid.", fields }
  }

  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { success: false, error: "Sesi tidak valid." }

  const { error } = await supabase.from("wallets").insert({
    name: parsed.data.name,
    type: parsed.data.type,
    initial_balance: parsed.data.initial_balance,
    user_id: user.id,
  })

  if (error) {
    if (error.code === "23505") {
      return { success: false, error: "Nama dompet sudah digunakan.", fields: { name: "Nama dompet sudah digunakan." } }
    }
    return { success: false, error: "Gagal membuat dompet. Coba lagi." }
  }

  revalidatePath("/wallets")
  revalidatePath("/dashboard")
  return { success: true }
}

// ─── updateWalletAction ───────────────────────────────────────────────────────

export async function updateWalletAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const id = formData.get("id")
  if (!id || typeof id !== "string") return { success: false, error: "ID dompet tidak valid." }

  const raw = {
    name: formData.get("name"),
    type: formData.get("type"),
    initial_balance: formData.get("initial_balance") ?? 0,
  }

  const parsed = WalletSchema.safeParse(raw)
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === "string") fields[key] = issue.message
    }
    return { success: false, error: "Data tidak valid.", fields }
  }

  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { success: false, error: "Sesi tidak valid." }

  const { error } = await supabase
    .from("wallets")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      initial_balance: parsed.data.initial_balance,
    })
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) {
    if (error.code === "23505") {
      return { success: false, error: "Nama dompet sudah digunakan.", fields: { name: "Nama dompet sudah digunakan." } }
    }
    return { success: false, error: "Gagal memperbarui dompet. Coba lagi." }
  }

  revalidatePath("/wallets")
  revalidatePath("/dashboard")
  return { success: true }
}

// ─── archiveWalletAction ──────────────────────────────────────────────────────

export async function archiveWalletAction(id: string): Promise<ActionResult> {
  if (!id) return { success: false, error: "ID dompet tidak valid." }

  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { success: false, error: "Sesi tidak valid." }

  const { error } = await supabase
    .from("wallets")
    .update({ archived: true })
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) return { success: false, error: "Gagal mengarsipkan dompet. Coba lagi." }

  revalidatePath("/wallets")
  revalidatePath("/dashboard")
  return { success: true }
}
