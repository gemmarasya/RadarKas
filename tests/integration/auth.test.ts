/**
 * Tes integrasi Auth (register, login, logout) dan trigger kategori bawaan.
 * Membutuhkan Supabase lokal — jalankan `npm run db:start` dulu.
 *
 * Jika SUPABASE_LOCAL_SERVICE_KEY tidak di-set, seluruh suite dilewati
 * secara otomatis (aman di CI tanpa Docker).
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

const SUPABASE_URL = process.env["SUPABASE_LOCAL_URL"] ?? "http://127.0.0.1:54321";
const ANON_KEY = process.env["SUPABASE_LOCAL_ANON_KEY"] ?? "";
const SERVICE_KEY = process.env["SUPABASE_LOCAL_SERVICE_KEY"] ?? "";

describe.skipIf(!SERVICE_KEY)("Auth & trigger kategori bawaan", () => {
  let admin: ReturnType<typeof createSupabaseClient<Database>>;
  let userId: string | undefined;
  const email = `auth-test-${Date.now()}@test.invalid`;
  const password = "TestPassword123!";

  beforeAll(() => {
    admin = createSupabaseClient<Database>(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });

  afterAll(async () => {
    if (userId) {
      await admin.auth.admin.deleteUser(userId);
    }
  });

  it("register membuat user baru dan trigger membuat 12 kategori bawaan", async () => {
    const client = createSupabaseClient<Database>(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await client.auth.signUp({ email, password });
    expect(error).toBeNull();
    expect(data.user).not.toBeNull();
    userId = data.user!.id;

    // Pastikan sesi aktif (enable_confirmations = false di lokal)
    expect(data.session).not.toBeNull();

    const { data: categories, error: catError } = await client
      .from("categories")
      .select("id, name, kind");

    expect(catError).toBeNull();
    expect(categories).not.toBeNull();
    expect(categories!).toHaveLength(12);
    expect(categories!.filter((c) => c.kind === "expense")).toHaveLength(8);
    expect(categories!.filter((c) => c.kind === "income")).toHaveLength(4);
  });

  it("login berhasil dengan kredensial benar dan logout menghapus sesi", async () => {
    const client = createSupabaseClient<Database>(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    expect(error).toBeNull();
    expect(data.user?.id).toBe(userId);
    expect(data.session).not.toBeNull();

    const { error: signOutError } = await client.auth.signOut();
    expect(signOutError).toBeNull();

    const { data: sessionData } = await client.auth.getSession();
    expect(sessionData.session).toBeNull();
  });

  it("login gagal dengan password salah", async () => {
    const client = createSupabaseClient<Database>(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await client.auth.signInWithPassword({
      email,
      password: "WrongPassword999!",
    });
    expect(error).not.toBeNull();
    expect(data.session).toBeNull();
  });
});
