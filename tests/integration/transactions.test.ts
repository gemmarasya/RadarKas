/**
 * Tes integrasi transaksi: T-04 (transfer), T-05 (total item),
 * T-06 (update atomik + rollback + delete), RLS update, dan T-10 (idempotency).
 * Membutuhkan Supabase lokal — jalankan `npm run db:start` dulu.
 *
 * Jika SUPABASE_LOCAL_SERVICE_KEY tidak di-set, seluruh suite dilewati.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

const SUPABASE_URL = process.env["SUPABASE_LOCAL_URL"] ?? "http://127.0.0.1:54321";
const ANON_KEY = process.env["SUPABASE_LOCAL_ANON_KEY"] ?? "";
const SERVICE_KEY = process.env["SUPABASE_LOCAL_SERVICE_KEY"] ?? "";

describe.skipIf(!SERVICE_KEY)("Transaksi — atomik, idempotency, dan saldo", () => {
  let admin: ReturnType<typeof createSupabaseClient<Database>>;
  let clientA: ReturnType<typeof createSupabaseClient<Database>>;
  let clientB: ReturnType<typeof createSupabaseClient<Database>>;
  let userAId: string | undefined;
  let userBId: string | undefined;
  let walletBCA: string;
  let walletGoPay: string;

  beforeAll(async () => {
    admin = createSupabaseClient<Database>(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const emailA = `tx-a-${Date.now()}@test.invalid`;
    const emailB = `tx-b-${Date.now()}@test.invalid`;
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

    const { data: bca } = await clientA
      .from("wallets")
      .insert({ name: "BCA", type: "bank", initial_balance: 200000 })
      .select("id")
      .single();
    const { data: gopay } = await clientA
      .from("wallets")
      .insert({ name: "GoPay", type: "ewallet", initial_balance: 50000 })
      .select("id")
      .single();

    walletBCA = bca!.id;
    walletGoPay = gopay!.id;
  });

  afterAll(async () => {
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
  });

  it("T-04: transfer memindahkan saldo antar dompet tanpa mengubah total saldo", async () => {
    const { error } = await clientA.rpc("create_transaction", {
      p: {
        type: "transfer",
        wallet_id: walletBCA,
        to_wallet_id: walletGoPay,
        amount: 50000,
        merchant: "Top up GoPay",
        source: "manual",
        items: [],
      },
    });
    expect(error).toBeNull();

    const { data: balances } = await clientA
      .from("wallet_balances")
      .select("id, balance")
      .in("id", [walletBCA, walletGoPay]);

    const bcaBal = Number(balances?.find((w) => w.id === walletBCA)?.balance);
    const gopayBal = Number(balances?.find((w) => w.id === walletGoPay)?.balance);

    expect(bcaBal).toBe(150000);
    expect(gopayBal).toBe(100000);
    expect(bcaBal + gopayBal).toBe(250000);
  });

  it("T-05: create_transaction menolak total item yang tidak sama dengan nominal", async () => {
    const { error } = await clientA.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: walletGoPay,
        amount: 30000,
        merchant: "Makan",
        source: "manual",
        items: [{ name: "Nasi", qty: 1, line_total: 20000 }],
      },
    });
    expect(error).not.toBeNull();
    expect(error?.message).toContain("Total item");
  });

  it("T-06: update_transaction atomik, rollback aman jika gagal, RLS aktif, dan delete mengembalikan saldo", async () => {
    const { data: txId, error: createErr } = await clientA.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: walletGoPay,
        amount: 22000,
        merchant: "Kopi Awal",
        source: "manual",
        items: [{ name: "Kopi", qty: 1, line_total: 22000 }],
      },
    });
    expect(createErr).toBeNull();
    expect(txId).not.toBeNull();
    const createdTxId = txId!;

    // Update gagal (mismatch item) → harus rollback utuh, data lama tetap ada
    const { error: badUpdateErr } = await clientA.rpc("update_transaction", {
      p: {
        id: createdTxId,
        type: "expense",
        wallet_id: walletGoPay,
        amount: 40000,
        merchant: "Kopi Gagal",
        items: [{ name: "Kopi", qty: 1, line_total: 20000 }],
      },
    });
    expect(badUpdateErr).not.toBeNull();

    const { data: afterRollback } = await clientA
      .from("transactions")
      .select("amount, merchant")
      .eq("id", createdTxId)
      .single();
    expect(Number(afterRollback?.amount)).toBe(22000);
    expect(afterRollback?.merchant).toBe("Kopi Awal");

    const { data: itemsAfterRollback } = await clientA
      .from("transaction_items")
      .select("name, line_total")
      .eq("transaction_id", createdTxId);
    expect(itemsAfterRollback).toHaveLength(1);
    expect(Number(itemsAfterRollback?.[0]?.line_total)).toBe(22000);

    // User B tidak boleh mengedit transaksi user A
    const { error: rlsUpdateErr } = await clientB.rpc("update_transaction", {
      p: {
        id: createdTxId,
        type: "expense",
        wallet_id: walletGoPay,
        amount: 1000,
        merchant: "Hack",
        items: [{ name: "Hack", qty: 1, line_total: 1000 }],
      },
    });
    expect(rlsUpdateErr).not.toBeNull();

    // Update sukses
    const { error: okUpdateErr } = await clientA.rpc("update_transaction", {
      p: {
        id: createdTxId,
        type: "expense",
        wallet_id: walletGoPay,
        amount: 35000,
        merchant: "Kopi Update",
        items: [{ name: "Kopi Besar", qty: 1, line_total: 35000 }],
      },
    });
    expect(okUpdateErr).toBeNull();

    const { data: balAfterUpdate } = await clientA
      .from("wallet_balances")
      .select("balance")
      .eq("id", walletGoPay)
      .single();
    // 100.000 (setelah transfer) - 35.000 = 65.000
    expect(Number(balAfterUpdate?.balance)).toBe(65000);

    // Hapus transaksi → saldo kembali ke 100.000
    const { error: delErr } = await clientA
      .from("transactions")
      .delete()
      .eq("id", createdTxId);
    expect(delErr).toBeNull();

    const { data: balAfterDelete } = await clientA
      .from("wallet_balances")
      .select("balance")
      .eq("id", walletGoPay)
      .single();
    expect(Number(balAfterDelete?.balance)).toBe(100000);
  });

  it("T-10: panggilan create_transaction paralel dengan idempotency_key sama hanya membuat 1 transaksi", async () => {
    const key = `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const payload = {
      type: "expense",
      wallet_id: walletGoPay,
      amount: 15000,
      merchant: "Parkir Double Klik",
      source: "manual",
      idempotency_key: key,
      items: [{ name: "Parkir", qty: 1, line_total: 15000 }],
    };

    const [res1, res2] = await Promise.all([
      clientA.rpc("create_transaction", { p: payload }),
      clientA.rpc("create_transaction", { p: payload }),
    ]);

    expect(res1.error).toBeNull();
    expect(res2.error).toBeNull();
    expect(res1.data).toBe(res2.data);

    const { data: rows } = await clientA
      .from("transactions")
      .select("id")
      .eq("idempotency_key", key);
    expect(rows).toHaveLength(1);

    const { data: items } = await clientA
      .from("transaction_items")
      .select("id")
      .eq("transaction_id", res1.data!);
    expect(items).toHaveLength(1);
  });
});
