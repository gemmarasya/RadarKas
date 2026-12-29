/**
 * Tes integrasi dompet (FR-03, FR-04) dan kategori (FR-07).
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

describe.skipIf(!SERVICE_KEY)("Dompet dan kategori — integrasi DB", () => {
  let admin: ReturnType<typeof createSupabaseClient<Database>>;
  let client: ReturnType<typeof createSupabaseClient<Database>>;
  let userId: string | undefined;

  beforeAll(async () => {
    admin = createSupabaseClient<Database>(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const email = `wallet-cat-${Date.now()}@test.invalid`;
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
  });

  afterAll(async () => {
    if (userId) {
      await admin.auth.admin.deleteUser(userId);
    }
  });

  it("buat, edit, arsipkan, pulihkan dompet dengan tujuan dan saldo dari wallet_balances", async () => {
    const { data: created, error: createErr } = await client
      .from("wallets")
      .insert({
        name: "BCA Utama",
        type: "bank",
        institution: "BCA",
        purpose: "tabungan",
        initial_balance: 100000,
      })
      .select("id")
      .single();
    expect(createErr).toBeNull();
    const walletId = created!.id;

    // Nama duplikat ditolak
    const { error: dupErr } = await client
      .from("wallets")
      .insert({ name: "BCA Utama", type: "bank", initial_balance: 0 });
    expect(dupErr?.code).toBe("23505");

    // Saldo awal muncul di view wallet_balances
    const { data: bal1 } = await client
      .from("wallet_balances")
      .select("balance")
      .eq("id", walletId)
      .single();
    expect(Number(bal1?.balance)).toBe(100000);

    // Edit nama, tujuan, dan saldo awal
    const { error: updateErr } = await client
      .from("wallets")
      .update({
        name: "BCA Tabungan",
        purpose: "deposito",
        initial_balance: 250000,
      })
      .eq("id", walletId);
    expect(updateErr).toBeNull();

    const { data: bal2 } = await client
      .from("wallet_balances")
      .select("name, balance")
      .eq("id", walletId)
      .single();
    expect(bal2?.name).toBe("BCA Tabungan");
    expect(Number(bal2?.balance)).toBe(250000);

    // Arsipkan lalu pulihkan
    const { error: archiveErr } = await client
      .from("wallets")
      .update({ archived: true })
      .eq("id", walletId);
    expect(archiveErr).toBeNull();

    const { data: afterArchive } = await client
      .from("wallets")
      .select("archived, purpose")
      .eq("id", walletId)
      .single();
    expect(afterArchive?.archived).toBe(true);
    expect(afterArchive?.purpose).toBe("deposito");

    const { error: restoreErr } = await client
      .from("wallets")
      .update({ archived: false })
      .eq("id", walletId);
    expect(restoreErr).toBeNull();

    const { data: afterRestore } = await client
      .from("wallets")
      .select("archived")
      .eq("id", walletId)
      .single();
    expect(afterRestore?.archived).toBe(false);
  });

  it("tambah kategori, tolak duplikat, hapus kategori yang belum dipakai", async () => {
    const { data: cat, error: createErr } = await client
      .from("categories")
      .insert({ name: "Kopi", kind: "expense" })
      .select("id")
      .single();
    expect(createErr).toBeNull();

    const { error: dupErr } = await client
      .from("categories")
      .insert({ name: "Kopi", kind: "expense" });
    expect(dupErr?.code).toBe("23505");

    const { error: delErr } = await client
      .from("categories")
      .delete()
      .eq("id", cat!.id);
    expect(delErr).toBeNull();
  });

  it("menolak hapus kategori yang sedang dipakai transaksi", async () => {
    const { data: wallet } = await client
      .from("wallets")
      .insert({ name: "GoPay Test", type: "ewallet", initial_balance: 100000 })
      .select("id")
      .single();

    const { data: cat } = await client
      .from("categories")
      .insert({ name: "Parkir Khusus", kind: "expense" })
      .select("id")
      .single();

    const { error: txErr } = await client.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: wallet!.id,
        amount: 22000,
        source: "manual",
        items: [
          { name: "Parkir", category_id: cat!.id, qty: 1, line_total: 22000 },
        ],
      },
    });
    expect(txErr).toBeNull();

    // T-03: saldo awal 100.000 - pengeluaran 22.000 = 78.000
    const { data: bal } = await client
      .from("wallet_balances")
      .select("balance")
      .eq("id", wallet!.id)
      .single();
    expect(Number(bal?.balance)).toBe(78000);

    // Kategori masih dipakai → FK violation 23503
    const { error: delErr } = await client
      .from("categories")
      .delete()
      .eq("id", cat!.id);
    expect(delErr?.code).toBe("23503");
  });
});
