"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// ─── Skema validasi ───────────────────────────────────────────────────────────

const RegisterSchema = z
  .object({
    email: z.string().email("Email tidak valid"),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter")
      .max(72, "Password terlalu panjang"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

const LoginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

// ─── Tipe kembalian ───────────────────────────────────────────────────────────

export type ActionResult =
  | { success: true }
  | { success: false; error: string; fields?: Record<string, string> };

// ─── Register ─────────────────────────────────────────────────────────────────

export async function registerAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };

  const parsed = RegisterSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string") fields[key] = issue.message;
    }
    return { success: false, error: "Data tidak valid.", fields };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // Jangan bocorkan detail internal — terjemahkan pesan umum saja
    const msg =
      error.message.toLowerCase().includes("already registered")
        ? "Email ini sudah terdaftar."
        : "Pendaftaran gagal. Coba lagi.";
    return { success: false, error: msg };
  }

  redirect("/dashboard");
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = LoginSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string") fields[key] = issue.message;
    }
    return { success: false, error: "Data tidak valid.", fields };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("email not confirmed")) {
        return {
          success: false,
          error:
            "Email belum dikonfirmasi. Cek kotak masuk atau folder spam email kamu.",
        };
      }
      // Pesan umum — jangan bocorkan apakah email terdaftar atau memakai Google
      return {
        success: false,
        error:
          "Email atau password salah. Pastikan kamu masuk dengan metode yang sama seperti saat mendaftar.",
      };
    }

    revalidatePath("/", "layout");
    return { success: true };
  } catch {
    return {
      success: false,
      error: "Gagal terhubung ke layanan autentikasi. Coba lagi.",
    };
  }
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
