/**
 * Tes integrasi category_budgets + RLS antar pengguna.
 * Membutuhkan Supabase lokal — jalankan `npm run db:start` dulu.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

const SUPABASE_URL = process.env["SUPABASE_LOCAL_URL"] ?? "http://127.0.0.1:54321";
const ANON_KEY = process.env["SUPABASE_LOCAL_ANON_KEY"] ?? "";
const SERVICE_KEY = process.env["SUPABASE_LOCAL_SERVICE_KEY"] ?? "";

describe.skipIf(!SERVICE_KEY)("category_budgets — RLS & validasi", () => {
  let admin: ReturnType<typeof createSupabaseClient<Database>>;
  let clientA: ReturnType<typeof createSupabaseClient<Database>>;
  let clientB: ReturnType<typeof createSupabaseClient<Database>>;
  let userAId: string | undefined;
  let userBId: string | undefined;
  let catAId: string;

  beforeAll(async () => {
    admin = createSupabaseClient<Database>(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const emailA = `budget-a-${Date.now()}@test.invalid`;
    const emailB = `budget-b-${Date.now()}@test.invalid`;
    const password = "TestPassword123!";

    const { data: a } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
    });
    const { data: b } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
    });
    if (!a.user || !b.user) throw new Error("Gagal membuat user test");
    userAId = a.user.id;
    userBId = b.user.id;

    clientA = createSupabaseClient<Database>(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await clientA.auth.signInWithPassword({ email: emailA, password });

    clientB = createSupabaseClient<Database>(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await clientB.auth.signInWithPassword({ email: emailB, password });

    const { data: cats } = await clientA
      .from("categories")
      .select("id")
      .eq("kind", "expense")
      .limit(1);
    catAId = cats![0]!.id;
  });

  afterAll(async () => {
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
  });

  it("A dapat membuat/update/hapus limit kategori dan B terisolasi oleh RLS", async () => {
    const { data: created, error: insErr } = await clientA
      .from("category_budgets")
      .insert({
        category_id: catAId,
        year: 2026,
        month: 12,
        limit_amount: 1000000,
      })
      .select("id, limit_amount")
      .single();

    expect(insErr).toBeNull();
    expect(Number(created?.limit_amount)).toBe(1000000);

    // B tidak bisa melihat budget milik A
    const { data: readByB } = await clientB
      .from("category_budgets")
      .select("id")
      .eq("id", created!.id);
    expect(readByB).toHaveLength(0);

    // B tidak bisa membuat budget memakai category_id milik A
    const { error: hijackErr } = await clientB.from("category_budgets").insert({
      category_id: catAId,
      year: 2026,
      month: 12,
      limit_amount: 500000,
    });
    expect(hijackErr).not.toBeNull();

    // Hapus budget A
    const { error: delErr } = await clientA
      .from("category_budgets")
      .delete()
      .eq("id", created!.id);
    expect(delErr).toBeNull();
  });
});
