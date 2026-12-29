/**
 * Script seed data demo lokal (5 transaksi) untuk satu akun uji.
 * Hanya untuk development lokal — tidak pernah dijalankan di production atau UI.
 *
 * Cara pakai:
 *   node scripts/seed-demo.mjs <email-user-yang-sudah-terdaftar>
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/#.*$/, "").trim();
    }
  }
}

loadEnvLocal();

const targetEmail = process.argv[2];
if (!targetEmail) {
  console.error("Pemakaian: node scripts/seed-demo.mjs <email-user>");
  process.exit(1);
}

const url = process.env.SUPABASE_LOCAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_LOCAL_SERVICE_KEY;
if (!url || !serviceKey) {
  console.error("Pastikan SUPABASE_LOCAL_URL dan SUPABASE_LOCAL_SERVICE_KEY terisi di .env.local");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: usersData, error: usersErr } = await admin.auth.admin.listUsers();
if (usersErr) throw usersErr;

const user = usersData.users.find(
  (u) => u.email?.toLowerCase() === targetEmail.toLowerCase()
);
if (!user) {
  console.error(`Pengguna dengan email ${targetEmail} tidak ditemukan.`);
  process.exit(1);
}

const userId = user.id;

// Pastikan ada minimal 2 dompet
const { data: existingWallets } = await admin
  .from("wallets")
  .select("id, name")
  .eq("user_id", userId);

let bcaId = existingWallets?.find((w) => w.name === "BCA")?.id;
let gopayId = existingWallets?.find((w) => w.name === "GoPay")?.id;

if (!bcaId) {
  const { data: w } = await admin
    .from("wallets")
    .insert({ user_id: userId, name: "BCA", type: "bank", initial_balance: 5000000 })
    .select("id")
    .single();
  bcaId = w.id;
}

if (!gopayId) {
  const { data: w } = await admin
    .from("wallets")
    .insert({ user_id: userId, name: "GoPay", type: "ewallet", initial_balance: 500000 })
    .select("id")
    .single();
  gopayId = w.id;
}

const { data: cats } = await admin
  .from("categories")
  .select("id, name, kind")
  .eq("user_id", userId);

const findCat = (name, kind) =>
  cats?.find((c) => c.kind === kind && c.name.toLowerCase().includes(name.toLowerCase()))?.id ?? null;

const now = new Date();
const y = now.getUTCFullYear();
const m = String(now.getUTCMonth() + 1).padStart(2, "0");

const demoTxs = [
  {
    type: "income",
    wallet_id: bcaId,
    amount: 6500000,
    occurred_at: `${y}-${m}-01T09:00:00+07:00`,
    merchant: "Gaji Bulanan",
    items: [{ name: "Gaji", qty: 1, line_total: 6500000, category_id: findCat("gaji", "income") }],
  },
  {
    type: "expense",
    wallet_id: gopayId,
    amount: 28000,
    occurred_at: `${y}-${m}-03T12:30:00+07:00`,
    merchant: "Kopi Susu",
    items: [{ name: "Kopi Susu", qty: 1, line_total: 28000, category_id: findCat("makan", "expense") }],
  },
  {
    type: "expense",
    wallet_id: bcaId,
    amount: 145000,
    occurred_at: `${y}-${m}-05T19:15:00+07:00`,
    merchant: "Belanja Minimarket",
    items: [{ name: "Kebutuhan Harian", qty: 1, line_total: 145000, category_id: findCat("belanja", "expense") }],
  },
  {
    type: "expense",
    wallet_id: gopayId,
    amount: 35000,
    occurred_at: `${y}-${m}-07T08:10:00+07:00`,
    merchant: "Ojek Online",
    items: [{ name: "Transportasi", qty: 1, line_total: 35000, category_id: findCat("transport", "expense") }],
  },
  {
    type: "transfer",
    wallet_id: bcaId,
    to_wallet_id: gopayId,
    amount: 250000,
    occurred_at: `${y}-${m}-08T10:00:00+07:00`,
    merchant: "Top up GoPay",
    items: [],
  },
];

for (let i = 0; i < demoTxs.length; i++) {
  const tx = demoTxs[i];
  const { data: txRow, error: txErr } = await admin
    .from("transactions")
    .insert({
      user_id: userId,
      type: tx.type,
      wallet_id: tx.wallet_id,
      to_wallet_id: tx.to_wallet_id ?? null,
      amount: tx.amount,
      occurred_at: tx.occurred_at,
      merchant: tx.merchant,
      source: "manual",
      idempotency_key: `demo-seed-${y}-${m}-${i + 1}`,
    })
    .select("id")
    .single();

  if (txErr) {
    console.warn(`Lewati transaksi ${i + 1}:`, txErr.message);
    continue;
  }

  if (tx.items.length > 0) {
    await admin.from("transaction_items").insert(
      tx.items.map((it) => ({
        user_id: userId,
        transaction_id: txRow.id,
        category_id: it.category_id,
        name: it.name,
        qty: it.qty,
        line_total: it.line_total,
      }))
    );
  }
}

console.log(`Seed 5 transaksi demo selesai untuk ${targetEmail}.`);
