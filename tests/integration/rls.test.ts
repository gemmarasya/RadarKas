/**
 * Tes integrasi RLS dan isolasi data antar pengguna.
 * Membutuhkan Supabase lokal — jalankan `npm run db:start` dulu.
 *
 * Skenario: T-01, T-02 (FR-02)
 *
 * Jika SUPABASE_LOCAL_SERVICE_KEY tidak di-set, seluruh suite dilewati
 * secara otomatis (aman di CI tanpa Docker).
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

const SUPABASE_URL = process.env["SUPABASE_LOCAL_URL"] ?? "http://127.0.0.1:54321";
const ANON_KEY     = process.env["SUPABASE_LOCAL_ANON_KEY"] ?? "";
const SERVICE_KEY  = process.env["SUPABASE_LOCAL_SERVICE_KEY"] ?? "";

// Lewati seluruh suite jika Supabase lokal belum tersedia
// (aman di CI tanpa Docker, dan saat `npm run test` biasa)
describe.skipIf(!SERVICE_KEY)("RLS — isolasi data antar pengguna", () => {
  // Semua variabel dideklarasikan di sini tapi diisi di beforeAll
  let admin: ReturnType<typeof createSupabaseClient<Database>>;
  let clientA: ReturnType<typeof createSupabaseClient<Database>>;
  let clientB: ReturnType<typeof createSupabaseClient<Database>>;
  let userAId: string;
  let userBId: string;
  let walletAId: string;

  beforeAll(async () => {
    admin = createSupabaseClient<Database>(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const emailA = `user-a-${Date.now()}@test.invalid`;
    const emailB = `user-b-${Date.now()}@test.invalid`;
    const password = "TestPassword123!";

    const { data: a } = await admin.auth.admin.createUser({
      email: emailA, password, email_confirm: true,
    });
    const { data: b } = await admin.auth.admin.createUser({
      email: emailB, password, email_confirm: true,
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

    // Buat dompet milik pengguna A
    const { data: wallet, error } = await clientA
      .from("wallets")
      .insert({ name: "BCA A", type: "bank", initial_balance: 100000 })
      .select("id")
      .single();
    if (error) throw error;
    walletAId = wallet.id;
  });

  afterAll(async () => {
    if (!SERVICE_KEY) return;
    // Hapus pengguna test
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
  });

  // ─── T-01 ──────────────────────────────────────────────────────────────────

  it("T-01: B tidak bisa membaca dompet A", async () => {
    const { data, error } = await clientB
      .from("wallets")
      .select("id")
      .eq("id", walletAId);

    expect(error).toBeNull();
    expect(data).toHaveLength(0); // RLS menyaring baris milik A
  });

  it("T-01: B tidak bisa membaca transaksi A lewat API", async () => {
    // Buat satu transaksi sebagai A dulu
    await clientA.rpc("create_transaction", {
      p: {
        type: "income",
        wallet_id: walletAId,
        amount: 50000,
        source: "manual",
        items: [{ name: "Gaji", qty: 1, line_total: 50000 }],
      },
    });

    const { data } = await clientB.from("transactions").select("id");
    expect(data).toHaveLength(0);
  });

  // ─── T-02 ──────────────────────────────────────────────────────────────────

  it("T-02: B tidak bisa membuat transaksi di dompet A", async () => {
    const { error } = await clientB.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: walletAId, // dompet milik A
        amount: 10000,
        source: "manual",
        items: [{ name: "Test", qty: 1, line_total: 10000 }],
      },
    });

    expect(error).not.toBeNull(); // harus ditolak
  });

  it("T-01: B tidak bisa membaca saldo wallet_balances milik A", async () => {
    const { data, error } = await clientB
      .from("wallet_balances")
      .select("id, balance")
      .eq("id", walletAId);

    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("anon ditolak mengakses tabel, view wallet_balances, dan fungsi transaksi", async () => {
    const anonClient = createSupabaseClient<Database>(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: wErr } = await anonClient.from("wallets").select("id");
    expect(wErr).not.toBeNull();

    const { error: vErr } = await anonClient.from("wallet_balances").select("id");
    expect(vErr).not.toBeNull();

    const { error: fnErr } = await anonClient.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: walletAId,
        amount: 1000,
        source: "manual",
        items: [{ name: "Anon", qty: 1, line_total: 1000 }],
      },
    });
    expect(fnErr).not.toBeNull();
  });
});
