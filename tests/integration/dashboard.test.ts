/**
 * Tes integrasi batas bulan WIB dashboard (T-07) & transfer (T-04).
 * Membutuhkan Supabase lokal — jalankan `npm run db:start` dulu.
 *
 * Jika SUPABASE_LOCAL_SERVICE_KEY tidak di-set, seluruh suite dilewati.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import {
  aggregateDailyTrend,
  getMonthRangeUtc,
  summarizeTransactions,
} from "@/lib/dashboard/aggregation";

const SUPABASE_URL = process.env["SUPABASE_LOCAL_URL"] ?? "http://127.0.0.1:54321";
const ANON_KEY = process.env["SUPABASE_LOCAL_ANON_KEY"] ?? "";
const SERVICE_KEY = process.env["SUPABASE_LOCAL_SERVICE_KEY"] ?? "";

describe.skipIf(!SERVICE_KEY)("Dashboard query — batas bulan Asia/Jakarta", () => {
  let admin: ReturnType<typeof createSupabaseClient<Database>>;
  let client: ReturnType<typeof createSupabaseClient<Database>>;
  let userId: string | undefined;

  beforeAll(async () => {
    admin = createSupabaseClient<Database>(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const email = `dash-wib-${Date.now()}@test.invalid`;
    const password = "TestPassword123!";
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) throw new Error("Gagal membuat user test");
    userId = data.user.id;

    client = createSupabaseClient<Database>(SUPABASE_URL, ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await client.auth.signInWithPassword({ email, password });

    const { data: w1 } = await client
      .from("wallets")
      .insert({ name: "BCA", type: "bank", initial_balance: 500000 })
      .select("id")
      .single();
    const { data: w2 } = await client
      .from("wallets")
      .insert({ name: "GoPay", type: "ewallet", initial_balance: 50000 })
      .select("id")
      .single();

    // 31 Des 2025 pukul 23:30 WIB (masih Desember WIB)
    await client.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: w1!.id,
        amount: 30000,
        occurred_at: "2025-12-31T23:30:00+07:00",
        merchant: "Makan Malam Des",
        source: "manual",
        items: [{ name: "Makan", qty: 1, line_total: 30000 }],
      },
    });

    // 1 Jan 2026 pukul 00:30 WIB (di UTC masih 31 Des 2025 17:30Z — T-07!)
    await client.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: w1!.id,
        amount: 15000,
        occurred_at: "2026-01-01T00:30:00+07:00",
        merchant: "Parkir Tahun Baru",
        source: "manual",
        items: [{ name: "Parkir", qty: 1, line_total: 15000 }],
      },
    });

    // Transfer 50.000 pada 1 Jan 2026 WIB — tidak boleh masuk pengeluaran (T-04)
    await client.rpc("create_transaction", {
      p: {
        type: "transfer",
        wallet_id: w1!.id,
        to_wallet_id: w2!.id,
        amount: 50000,
        occurred_at: "2026-01-01T10:00:00+07:00",
        merchant: "Top up",
        source: "manual",
        items: [],
      },
    });
  });

  afterAll(async () => {
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  it("T-07 & T-04: query rentang bulan WIB memisahkan Desember dan Januari secara akurat", async () => {
    const decRange = getMonthRangeUtc(2025, 12);
    const { data: decTxs } = await client
      .from("transactions")
      .select("type, amount, occurred_at")
      .gte("occurred_at", decRange.startIso)
      .lte("occurred_at", decRange.endIso);

    const decSummary = summarizeTransactions(
      (decTxs ?? []).map((t) => ({ ...t, amount: Number(t.amount) }))
    );
    expect(decSummary).toEqual({ income: 0, expense: 30000 });

    const janRange = getMonthRangeUtc(2026, 1);
    const { data: janTxs } = await client
      .from("transactions")
      .select("type, amount, occurred_at")
      .gte("occurred_at", janRange.startIso)
      .lte("occurred_at", janRange.endIso);

    const janNormalized = (janTxs ?? []).map((t) => ({
      ...t,
      amount: Number(t.amount),
    }));
    const janSummary = summarizeTransactions(janNormalized);
    expect(janSummary).toEqual({ income: 0, expense: 15000 });

    const janTrend = aggregateDailyTrend(janNormalized, 2026, 1);
    expect(janTrend[0]).toEqual({ day: 1, amount: 15000 });
  });
});
