# RadarKas — Handoff Document

> **Dibuat otomatis oleh AI coding agent.** Perbarui setiap kali sesi dilanjutkan.
> Dokumen ini menjawab: *"Sudah sampai mana, dan apa yang harus dilanjutkan?"*

---

## Status: Tahap 1–7 UI & Backend Selesai ✅ (Siap uji manual dengan `.env.local` & Gemini API key)

### Checklist per tahap

| Tahap | Deskripsi | Status | Catatan |
|---|---|---|---|
| 0 | Dokumentasi (PRD, SRS, DB, Arsitektur, AI Spec) | ✅ Selesai | — |
| 1 | Fondasi: Next.js, konfigurasi, komponen UI dasar | ✅ Selesai | — |
| 2 | Auth: register, login, logout, middleware | ✅ Selesai | Fail-closed di production, `(app)/layout.tsx` `force-dynamic`, tes integrasi `auth.test.ts` & `rls.test.ts` lulus di Supabase lokal |
| 3 UI | Komponen dompet, kartu, form, list | ✅ Selesai | Terhubung ke backend dompet & kategori |
| 3 Backend | Server actions + queries dompet & kategori | ✅ Selesai | Typed client aktif, UI `/wallets` (buat, edit, arsip) & `/categories` (list, tambah, hapus) tersambung dengan loading/kosong/error + `wallets-categories.test.ts` lulus |
| 4 UI | Komponen transaksi: kartu, form, list | ✅ Selesai | Terhubung ke backend transaksi, bug `SelectItem value=""` & default tanggal UTC diperbaiki |
| 4 Backend | Server actions + queries transaksi | ✅ Selesai | Migrasi `0003_atomic_update_and_idempotency.sql` (`update_transaction` atomik + `idempotency_key` T-10) + `validation/queries/actions` + tes `transactions.test.ts` lulus |
| 5 UI | Dashboard: balance card, grafik, ringkasan | ✅ Selesai | Terhubung ke query nyata zona Asia/Jakarta |
| 5 Backend | Queries dashboard (summary, trend, kategori) | ✅ Selesai | `src/lib/dashboard/aggregation.ts` + `queries.ts` (T-04 & T-07 lulus) |
| 6 UI | Chat: bubble, draft card, container | ✅ Selesai | `DraftCard` diperbaiki (matching nama dompet → UUID, dukung transfer, multi-draf terpisah, `createTransactionRecord`) |
| 6 Backend | API route `/api/ai/chat` + Gemini integration | ✅ Selesai | `gemini-3.5-flash-lite`, `response.text` (properti), function calling, rate limit 50/hari via `ai_logs` tanpa log isi pesan |
| 7 UI | Scan: upload, preview, item editor | ✅ Selesai | `ScanContainer` tersambung ke `wallets`/`categories` nyata, bug `SelectItem value=""` di `item-editor.tsx` diperbaiki |
| 7 Backend | API route `/api/ai/receipt` + Gemini Vision | ✅ Selesai | Migrasi `0004_storage_receipts.sql` (bucket privat + RLS), status tetap `draft` sampai konfirmasi berhasil (`confirmReceiptAction`), tes `receipts-storage.test.ts` lulus |

---

## Cara menjalankan lokal

```bash
# 1. Pastikan Docker Desktop berjalan
# 2. Start Supabase lokal
npm run db:start

# 3. Salin keys dari output ke .env.local
#    - API URL       → NEXT_PUBLIC_SUPABASE_URL
#    - anon key      → NEXT_PUBLIC_SUPABASE_ANON_KEY
#    - service_role  → SUPABASE_LOCAL_SERVICE_KEY (tes integrasi)

# 4. Jalankan dev server
npm run dev   # → http://localhost:3000

# 5. Verifikasi
npm run test   # 34 unit test harus lulus
npm run build  # harus exit 0
```

---

## Yang harus dilanjutkan (berurutan)

### ✅ PRIORITAS 1 — Koneksi DB (selesai, 29 Des 2026)

1. Docker Desktop berjalan dan `npm run db:start` sukses; migrasi `0001_init.sql` dan `0002_seed_categories.sql` terpasang.
2. `src/lib/supabase/types.ts` sudah diregenerasi dari schema `public` Supabase lokal (`npx supabase gen types typescript --local --schema public`).
3. Typed `<Database>` client aktif di `src/lib/supabase/client.ts` dan `src/lib/supabase/server.ts` (dengan cast sementara karena `@supabase/ssr@0.5.2` belum selaras dengan generic 3-parameter `SupabaseClient` di `@supabase/supabase-js@2.121.0`). Workaround `as any` di `src/lib/category/actions.ts` sudah dihapus.
4. Hardening auth guard production selesai di `src/middleware.ts`, `src/components/layout/app-header.tsx`, dan `src/app/(app)/layout.tsx` (`force-dynamic`).
5. Tes integrasi `tests/integration/auth.test.ts` (register + trigger 12 kategori bawaan, login/logout, password salah) dan `tests/integration/rls.test.ts` (T-01, T-02) **lulus** terhadap Supabase lokal (`43/43` tes).
6. **Tindakan manual pengguna:** pastikan `.env.local` sudah terisi dari output `npx supabase status` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_LOCAL_URL`, `SUPABASE_LOCAL_ANON_KEY`, `SUPABASE_LOCAL_SERVICE_KEY`) serta `AI_MODEL=gemini-3.5-flash-lite` sebelum menjalankan `npm run dev` di browser.

---

### ✅ PRIORITAS 2 — Tahap 4 Backend: Transaksi (selesai, 29 Des 2026)

1. Migrasi baru `supabase/migrations/0003_atomic_update_and_idempotency.sql` diterapkan ke Supabase lokal (tanpa mengubah migrasi lama):
   - Menambah kolom `transactions.idempotency_key` + `unique (user_id, idempotency_key)` untuk T-10.
   - Memperbarui `create_transaction(p jsonb)` agar idempoten (`on conflict do nothing` lalu kembalikan ID lama tanpa duplikasi item).
   - Menambah fungsi atomik `update_transaction(p jsonb)` (`security invoker`, `for update`, rollback utuh jika validasi/trigger gagal).
2. File baru: `src/lib/transaction/validation.ts`, `src/lib/transaction/queries.ts`, `src/lib/transaction/actions.ts` (`createTransactionAction`, `createTransactionRecord`, `updateTransactionAction`, `deleteTransactionAction`).
3. UI tersambung: `src/app/(app)/transactions/page.tsx` (filter tab URL `?type=...` + loading/kosong/error), `transaction-form.tsx` (mode create/edit, `idempotency_key`, perbaikan `SelectItem value=""` dan default tanggal WIB), `transaction-card.tsx` & `transaction-list.tsx` (edit & hapus).
4. Tes baru: `tests/unit/transaction-schema.test.ts` (6 tes) dan `tests/integration/transactions.test.ts` (4 tes: T-04, T-05, T-06 + rollback atomik + RLS update, dan T-10 paralel). Total `56/56` tes lulus.

---

### ✅ PRIORITAS 3 — Tahap 3 Backend: Sambungkan Dompet & Kategori ke UI (selesai, 29 Des 2026)

1. **`src/lib/wallet/queries.ts`** — `getWallets({ includeArchived })` menggabungkan `wallets` (`initial_balance`, `archived`) dengan view `wallet_balances` (`balance`), dan melempar `Error` jika query gagal.
2. **`src/app/(app)/wallets/page.tsx`**, **`wallet-form.tsx`**, **`wallet-card.tsx`**, **`wallet-list.tsx`** — tersambung penuh ke `getWallets`, `createWalletAction`, `updateWalletAction`, dan `archiveWalletAction` (dengan state loading/kosong/error dan layout nyaman di 360 px).
3. **`src/app/(app)/categories/page.tsx`**, **`category-list.tsx`**, **`src/lib/category/queries.ts`**, **`src/lib/category/actions.ts`** — tersambung ke `CategoryList` dengan state loading/kosong/error dan penanganan FK `23503` saat menghapus kategori yang sedang dipakai transaksi.
4. Tes integrasi baru: `tests/integration/wallets-categories.test.ts` (lulus; total `46/46` tes lulus).

---

### ✅ PRIORITAS 4 — Tahap 5 Backend: Dashboard Queries (selesai, 29 Des 2026)

1. **`src/lib/dashboard/aggregation.ts`** — fungsi pure (`getMonthRangeUtc`, `summarizeTransactions`, `aggregateCategoryBreakdown`, `aggregateDailyTrend`) memakai batas hari/bulan `Asia/Jakarta` (transfer dikecualikan).
2. **`src/lib/dashboard/queries.ts`** — `getTotalBalance`, `getDashboardSummary`, `getDailyTrend`, `getCategoryBreakdown`, dan `getDashboardData` paralel.
3. **`src/app/(app)/dashboard/page.tsx`** — tersambung ke `getDashboardData(year, month)` dengan nama bulan berzona `TZ` dan penanganan error.
4. Tes baru: `tests/unit/dashboard-aggregation.test.ts` (5 tes) dan `tests/integration/dashboard.test.ts` (1 tes T-07 & T-04 di Postgres). Total `62/62` tes lulus.

---

### ✅ PRIORITAS 5 — Tahap 6 Backend: Chat AI (selesai, 29 Des 2026)

1. Model default diperbarui dari `gemini-2.0-flash-lite` → `gemini-3.5-flash-lite` di `.env.example`, `.github/workflows/ci.yml`, `docs/04-arsitektur.md`, dan `src/lib/ai/config.ts` (pengguna perlu memperbarui `.env.local` sendiri).
2. **`src/lib/ai/chat-helpers.ts`** — validasi `ChatRequestSchema`, `resolveWalletIdByName`, `resolveCategoryIdByName`, `formatBalancesReply`, dan `formatSpendingReply`.
3. **`src/app/api/ai/chat/route.ts`** — auth `getUser()`, rate limit 50/hari (`ai_logs`, zona WIB), `GoogleGenAI` + `ThinkingLevel.MEDIUM` + `AI_TOOLS`, `propose_transactions` (validasi Zod → draf, tidak langsung simpan), `query_spending` (query nyata WIB), `get_balances`, dan `response.text` (properti). Error AI → `503` ramah (T-11). Isi pesan tidak pernah di-log.
4. UI tersambung: `src/app/(app)/chat/page.tsx`, `draft-card.tsx` (matching nama dompet → UUID, dukung transfer, edit & loading/error), `chat-container.tsx` (konfirmasi per draf multi-transaksi via `createTransactionRecord` dengan `idempotency_key`).
5. Tes baru: `tests/unit/chat-helpers.test.ts` (7 tes).

---

### ✅ PRIORITAS 6 — Tahap 7 Backend: Scan Struk + Storage (selesai, 29 Des 2026)

1. Migrasi baru `supabase/migrations/0004_storage_receipts.sql` diterapkan ke Supabase lokal (bucket privat `receipts`, maks 5 MB, MIME `jpeg/png/webp`, policy RLS select/insert/update/delete per folder `auth.uid()`).
2. **`src/lib/ai/receipt-helpers.ts`** — validasi magic bytes gambar, ekstensi file, pembersih/parser JSON + Zod `ReceiptExtractionSchema`, `calculateReceiptDiff`, dan `isReceiptExtractionUsable`.
3. **`src/app/api/ai/receipt/route.ts`** — auth `getUser()`, rate limit 50/hari (`ai_logs`), validasi ukuran/MIME/magic bytes, upload ke Storage, simpan `receipts` berstatus **`draft`**, ekstraksi Gemini Vision (`gemini-3.5-flash-lite`, properti `response.text`), status **tetap `draft`** setelah ekstraksi berhasil (hanya `failed` jika bukan struk/gagal). Isi struk tidak pernah di-log.
4. **`src/lib/ai/receipt-actions.ts`** — `confirmReceiptAction`: validasi Zod, simpan via `createTransactionRecord` (`source: "receipt"`, `receipt_id`, `idempotency_key: "receipt-${receiptId}"`), **baru setelah sukses** ubah `receipts.status = "confirmed"`.
5. UI tersambung: `src/app/(app)/scan/page.tsx` (Server Component wrapper), `src/components/scan/scan-container.tsx`, `receipt-preview.tsx` (error state, default tanggal WIB, disable jika tidak seimbang/kosong), dan `item-editor.tsx` (perbaikan bug `SelectItem value=""`).
6. Tes baru: `tests/unit/receipt-helpers.test.ts` (5 tes) dan `tests/integration/receipts-storage.test.ts` (2 tes: RLS Storage & alur `draft` → `confirmed`). Total **15/15 file, 76/76 tes lulus**.

---

## Tes & Cara Evaluasi

```bash
# 1. Pastikan Supabase lokal berjalan (`npm run db:start`)
# 2. Jalankan seluruh unit + integrasi DB (17 file, 88 tes):
npm run test

# 3. Jalankan type-check, lint (ESLint CLI), dan build:
npm run type-check
npm run lint
npm run build

# 4. (Opsional) Tes E2E Playwright (lebar desktop + 360 px):
npx playwright install chromium
npm run test:e2e

# Skenario kritis yang terverifikasi:
# T-01, T-02 — isolasi data RLS (tests/integration/rls.test.ts)
# T-03 — saldo awal 100.000, pengeluaran 22.000 → 78.000 (wallets-categories.test.ts)
# T-04 — transfer tidak masuk pengeluaran (transactions.test.ts & dashboard.test.ts)
# T-05 — total item harus sama dengan nominal (transaction-validation.test.ts & transactions.test.ts)
# T-06 — edit transaksi atomik + rollback + delete (transactions.test.ts)
# T-07 — transaksi 00.30 WIB masuk bulan baru (dashboard-aggregation.test.ts & dashboard.test.ts)
# T-08 — chat tanpa nominal → AI bertanya (api-ai-chat.test.ts)
# T-09 — gambar bukan struk → pesan jelas & status failed (api-ai-receipt.test.ts)
# T-10 — klik simpan dua kali → hanya satu transaksi (transactions.test.ts)
# T-11 — AI mati / key kosong → pesan jelas, input manual tetap jalan (api-ai-chat.test.ts & api-ai-receipt.test.ts)
# T-12 — instruksi di struk diperlakukan sebagai data (prompt sudah diset; evaluasi manual dengan GEMINI_API_KEY)
```

---

## Struktur file yang sudah ada

```text
src/
├── app/
│   ├── (auth)/login/        ✅ Form login nyata
│   ├── (auth)/register/     ✅ Form register nyata
│   ├── (app)/dashboard/     ✅ Tersambung ke getDashboardData() (zona WIB)
│   ├── (app)/wallets/       ✅ Tersambung ke getWallets() + CRUD/arsip
│   ├── (app)/transactions/  ✅ Tersambung ke getTransactions() + CRUD atomik + filter
│   ├── (app)/chat/          ✅ Tersambung ke wallets & categories + ChatContainer
│   ├── (app)/scan/          ✅ Tersambung ke wallets & categories + ScanContainer
│   ├── (app)/categories/    ✅ Tersambung ke getCategories() + CategoryList
│   └── api/ai/
│       ├── chat/            ✅ Route POST /api/ai/chat (Gemini + function calling)
│       └── receipt/         ✅ Route POST /api/ai/receipt (Gemini Vision + Storage)
│
├── components/
│   ├── auth/                ✅ register-form, login-form, logout-button
│   ├── categories/          ✅ category-form, category-list
│   ├── layout/              ✅ app-header, bottom-nav
│   ├── ui/                  ✅ alert, badge, button, card, dialog, input, label,
│   │                           select, separator, skeleton, textarea
│   ├── wallets/             ✅ wallet-card, wallet-form, wallet-list
│   ├── transactions/        ✅ transaction-card, transaction-form, transaction-list
│   ├── dashboard/           ✅ balance-card, summary-cards, spending-chart,
│   │                           category-chart, recent-transactions
│   ├── chat/                ✅ chat-message, chat-input, draft-card, chat-container
│   └── scan/                ✅ image-upload, item-editor, receipt-preview, scan-container
│
├── lib/
│   ├── supabase/            ✅ client, server (typed <Database>), actions (auth), types (generated)
│   ├── wallet/              ✅ actions.ts, queries.ts
│   ├── category/            ✅ actions.ts, queries.ts
│   ├── transaction/         ✅ validation.ts, queries.ts, actions.ts
│   ├── dashboard/           ✅ aggregation.ts, queries.ts
│   ├── ai/                  ✅ config.ts, prompts.ts, tools.ts, schemas.ts,
│   │                           chat-helpers.ts, receipt-helpers.ts, receipt-actions.ts
│   └── finance/             ✅ money.ts, date.ts
│
├── middleware.ts            ✅ Auth redirect (fail-closed di production, bypass hanya dev)
│
supabase/migrations/
├── 0001_init.sql                          ✅ Skema utama + RLS + create_transaction
├── 0002_seed_categories.sql               ✅ Trigger 12 kategori bawaan per user baru
├── 0003_atomic_update_and_idempotency.sql ✅ update_transaction atomik + idempotency_key
└── 0004_storage_receipts.sql              ✅ Bucket privat receipts + policy RLS Storage
```

---

## Aturan wajib (dari AGENTS.md)

1. `user_id` SELALU dari `supabase.auth.getUser()` — tidak pernah dari input
2. Uang = **integer Rupiah**, tidak pernah float
3. Semua input dan output AI **divalidasi dengan Zod**
4. Output AI **tidak langsung disimpan** — pengguna harus konfirmasi
5. `GEMINI_API_KEY` hanya di server — jangan beri awalan `NEXT_PUBLIC_`
6. Transaksi **hanya lewat fungsi DB** `create_transaction` / `update_transaction`
7. Jangan tulis data transaksi atau isi struk ke log
8. Setiap halaman harus punya state: **loading**, **kosong**, dan **error**
9. Build wajib `Exit Code: 0` sebelum commit

---

## Stack & versi

| Teknologi | Versi | Catatan |
|---|---|---|
| Next.js | 15.5.x (App Router) | Lint memakai ESLint CLI (`eslint src tests config --max-warnings 0`) |
| TypeScript | 5.7+ (strict mode) | `noUncheckedIndexedAccess` aktif |
| Tailwind | v4 | Konfigurasi di `globals.css` via `@theme` |
| Supabase | `@supabase/supabase-js` 2.121.x + CLI 3.8+ | Typed `<Database>` client aktif dari `npm run db:types` |
| Gemini | `@google/genai` 1.52.x | Model `gemini-3.5-flash-lite`, `Type.OBJECT`, properti `response.text` |
| Vitest | 2.1.x | Config di `config/vitest.config.ts` (17 file, 88 tes) |
| Playwright | 1.x | Config di `config/playwright.config.ts` (desktop + mobile 360 px) |

---

*Terakhir diperbarui oleh AI agent — sesi Desember 2026.*
