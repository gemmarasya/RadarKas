"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// ─── Skema validasi ───────────────────────────────────────────────────────────

const PasswordFieldSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password terlalu panjang");

const RegisterSchema = z
  .object({
    email: z.string().email("Email tidak valid"),
    password: PasswordFieldSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

const UpdatePasswordSchema = z
  .object({
    password: PasswordFieldSchema,
    confirmPassword: z.string(),
    nonce: z.string().trim().max(16, "Kode verifikasi tidak valid").optional(),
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

export type UpdatePasswordResult =
  | { success: true; message: string }
  | {
      success: false;
      error: string;
      fields?: Record<string, string>;
      needsReauth?: boolean;
    };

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

// ─── Buat / ubah password ─────────────────────────────────────────────────────

function isReauthError(message: string): boolean {
  const msg = message.toLowerCase();
  return (
    msg.includes("reauthentication") ||
    msg.includes("re-auth") ||
    msg.includes("nonce") ||
    msg.includes("recently signed in") ||
    msg.includes("secure password change")
  );
}

export async function updatePasswordAction(
  _prev: UpdatePasswordResult | null,
  formData: FormData
): Promise<UpdatePasswordResult> {
  const rawNonce = formData.get("nonce");
  const raw = {
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    nonce:
      typeof rawNonce === "string" && rawNonce.trim().length > 0
        ? rawNonce.trim()
        : undefined,
  };

  const parsed = UpdatePasswordSchema.safeParse(raw);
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
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Sesi tidak valid. Silakan masuk kembali.",
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
      ...(parsed.data.nonce ? { nonce: parsed.data.nonce } : {}),
    });

    if (error) {
      if (isReauthError(error.message)) {
        return {
          success: false,
          needsReauth: true,
          error:
            "Perubahan password memerlukan verifikasi ulang. Klik \"Kirim kode verifikasi\" lalu masukkan kodenya, atau keluar lalu masuk kembali sebelum mencoba lagi.",
        };
      }
      if (error.message.toLowerCase().includes("different from the old password")) {
        return {
          success: false,
          error: "Password baru harus berbeda dari password sebelumnya.",
        };
      }
      return {
        success: false,
        error: "Gagal menyimpan password. Silakan coba lagi.",
      };
    }

    revalidatePath("/settings");
    return {
      success: true,
      message:
        "Password berhasil disimpan. Kamu sekarang bisa masuk dengan email dan password.",
    };
  } catch {
    return {
      success: false,
      error: "Gagal terhubung ke layanan autentikasi. Coba lagi.",
    };
  }
}

export async function requestReauthAction(): Promise<
  { success: true; message: string } | { success: false; error: string }
> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Sesi tidak valid. Silakan masuk kembali.",
      };
    }

    const { error } = await supabase.auth.reauthenticate();
    if (error) {
      return {
        success: false,
        error:
          "Gagal mengirim kode verifikasi. Coba keluar lalu masuk kembali.",
      };
    }

    return {
      success: true,
      message: "Kode verifikasi sudah dikirim ke email akun kamu.",
    };
  } catch {
    return {
      success: false,
      error: "Gagal terhubung ke layanan autentikasi. Coba lagi.",
    };
  }
}
