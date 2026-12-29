/**
 * Tes integrasi Storage bucket `receipts` (RLS isolasi antar pengguna)
 * dan alur status `receipts` (draft → confirmed setelah transaksi berhasil).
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

// PNG 1x1 transparan valid
const TINY_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
  0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
  0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

describe.skipIf(!SERVICE_KEY)("Storage receipts & status struk", () => {
  let admin: ReturnType<typeof createSupabaseClient<Database>>;
  let clientA: ReturnType<typeof createSupabaseClient<Database>>;
  let clientB: ReturnType<typeof createSupabaseClient<Database>>;
  let userAId: string | undefined;
  let userBId: string | undefined;
  let uploadedPathA = "";

  beforeAll(async () => {
    admin = createSupabaseClient<Database>(SUPABASE_URL, SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const emailA = `receipt-a-${Date.now()}@test.invalid`;
    const emailB = `receipt-b-${Date.now()}@test.invalid`;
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

    uploadedPathA = `${userAId}/test-struk.png`;
  });

  afterAll(async () => {
    if (uploadedPathA) {
      await admin.storage.from("receipts").remove([uploadedPathA]);
    }
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
  });

  it("RLS Storage: A bisa unggah/baca miliknya, B ditolak mengakses folder A", async () => {
    const { error: uploadA } = await clientA.storage
      .from("receipts")
      .upload(uploadedPathA, TINY_PNG, { contentType: "image/png" });
    expect(uploadA).toBeNull();

    const { data: downloadA, error: dlErrA } = await clientA.storage
      .from("receipts")
      .download(uploadedPathA);
    expect(dlErrA).toBeNull();
    expect(downloadA).not.toBeNull();

    // User B tidak boleh mengunduh file milik A
    const { data: downloadB, error: dlErrB } = await clientB.storage
      .from("receipts")
      .download(uploadedPathA);
    expect(dlErrB).not.toBeNull();
    expect(downloadB).toBeNull();

    // User B tidak boleh mengunggah ke folder milik A
    const { error: uploadB } = await clientB.storage
      .from("receipts")
      .upload(`${userAId}/hack.png`, TINY_PNG, { contentType: "image/png" });
    expect(uploadB).not.toBeNull();
  });

  it("alur status receipts: draft → confirmed hanya setelah transaksi berhasil dibuat", async () => {
    const { data: wallet } = await clientA
      .from("wallets")
      .insert({ name: "Tunai Struk", type: "cash", initial_balance: 100000 })
      .select("id")
      .single();

    const { data: receipt, error: insErr } = await clientA
      .from("receipts")
      .insert({
        storage_path: uploadedPathA,
        status: "draft",
      })
      .select("id, status")
      .single();
    expect(insErr).toBeNull();
    expect(receipt?.status).toBe("draft");

    // Setelah ekstraksi AI, status tetap draft
    const { data: afterExtract, error: extErr } = await clientA
      .from("receipts")
      .update({
        status: "draft",
        extraction: {
          is_receipt: true,
          merchant: "Minimarket",
          total: 25000,
          items: [{ name: "Roti", qty: 1, line_total: 25000 }],
        },
      })
      .eq("id", receipt!.id)
      .select("status")
      .single();
    expect(extErr).toBeNull();
    expect(afterExtract?.status).toBe("draft");

    // Buat transaksi dari struk
    const { data: txId, error: txErr } = await clientA.rpc("create_transaction", {
      p: {
        type: "expense",
        wallet_id: wallet!.id,
        amount: 25000,
        merchant: "Minimarket",
        source: "receipt",
        receipt_id: receipt!.id,
        idempotency_key: `receipt-${receipt!.id}`,
        items: [{ name: "Roti", qty: 1, line_total: 25000 }],
      },
    });
    expect(txErr).toBeNull();
    expect(txId).not.toBeNull();

    // Baru ubah status menjadi confirmed
    const { data: confirmed, error: confErr } = await clientA
      .from("receipts")
      .update({ status: "confirmed" })
      .eq("id", receipt!.id)
      .select("status")
      .single();
    expect(confErr).toBeNull();
    expect(confirmed?.status).toBe("confirmed");
  });
});
