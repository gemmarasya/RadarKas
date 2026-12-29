# Arsitektur dan Tech Stack

Cek ulang versi, harga, dan batas gratis saat mulai.

| Lapisan | Pilihan | Versi | Alasan |
|---|---|---|---|
| Framework | Next.js (App Router) + TypeScript strict | 15.x | Frontend dan backend satu repo |
| UI | Tailwind v4, shadcn/ui, Recharts | 4.x / latest / 2.x | Cepat, mobile-friendly |
| Data | Supabase: Postgres, Auth, Storage | 2.x | SQL + RLS, cocok untuk ERD |
| Validasi | Zod | 3.x | Skema yang sama untuk form dan output AI |
| AI | Gemini API (`@google/genai`), mulai dari Flash-Lite | 1.x | Mendukung gambar dan function calling |
| Hosting | Vercel | — | Deploy otomatis dari GitHub |
| Tes | Vitest, Playwright | 2.x / 1.x | Unit dan E2E |

Simpan nama model di variabel `AI_MODEL` agar mudah diganti.

## Dua hal yang harus diperhatikan
1. **Privasi:** pada free tier Gemini, isi permintaan dipakai Google untuk meningkatkan produknya. Pakai data palsu saat pengembangan. Aktifkan paid tier sebelum memproses data keuangan asli.
2. **Supabase Free** menjeda proyek yang minim aktivitas selama seminggu. Cek aplikasi sebelum demo/melamar kerja.

## Gambaran sistem

```mermaid
flowchart LR
  B[Browser] --> N[Next.js di Vercel]
  N --> DB[(Postgres + RLS)]
  N --> ST[(Storage privat)]
  N --> AI[Gemini API]
```

## Alur scan struk

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant W as Web
  participant S as Server
  participant A as AI
  participant D as Database
  U->>W: Unggah foto
  W->>S: Foto (dikompres)
  S->>D: Simpan file, receipt = draft
  S->>A: Gambar + skema JSON
  A-->>S: JSON
  S->>S: Validasi Zod dan cek selisih
  S-->>W: Draf yang bisa diedit
  U->>W: Koreksi, pilih dompet, konfirmasi
  W->>S: Data final
  S->>D: create_transaction
```

## Struktur folder

```
RadarKas/
│
├── config/                        # Konfigurasi tooling testing
│   ├── vitest.config.ts           # Vitest (unit + integrasi)
│   └── playwright.config.ts       # Playwright (E2E)
│
├── docs/                          # Dokumentasi proyek
│   ├── 01-prd.md
│   ├── 02-srs.md
│   ├── 03-database.md
│   ├── 04-arsitektur.md           # ← file ini
│   ├── 05-ai-spec.md
│   ├── 06-roadmap.md
│   ├── 07-testing.md
│   └── 08-prompt-vibe-coding.md
│
├── src/
│   ├── app/
│   │   ├── (auth)/                # Halaman publik: login, register
│   │   ├── (app)/                 # Halaman privat: dashboard, wallets,
│   │   │                          #   transactions, chat, scan
│   │   └── api/ai/                # Route Handler: chat, receipt
│   │
│   ├── components/
│   │   ├── auth/                  # register-form, login-form, logout-button
│   │   ├── layout/                # app-header, bottom-nav
│   │   └── ui/                    # Komponen shadcn/ui (button, input, card, …)
│   │
│   ├── lib/
│   │   ├── supabase/              # client.ts, server.ts, types.ts, actions.ts
│   │   ├── ai/                    # prompts.ts, tools.ts, schemas.ts
│   │   └── finance/               # money.ts, date.ts  (pure functions)
│   │
│   └── middleware.ts              # Auth: session refresh + redirect
│
├── supabase/
│   ├── config.jsonc               # Konfigurasi Supabase lokal
│   └── migrations/                # SQL migrasi (satu file per perubahan skema)
│       ├── 0001_init.sql          # Skema utama + RLS + fungsi
│       └── 0002_seed_categories.sql  # Trigger kategori bawaan per user baru
│
├── tests/
│   ├── unit/                      # Vitest — logika bisnis murni
│   ├── integration/               # Vitest + Supabase lokal — RLS, fungsi DB
│   ├── e2e/                       # Playwright — alur pengguna
│   └── ai-eval/                   # Skrip evaluasi akurasi AI
│
├── .github/
│   └── workflows/
│       └── ci.yml                 # CI: type-check → lint → test → build
│
│   # ── File konfigurasi root (wajib di root oleh tooling) ──
├── .env.example                   # Template variabel lingkungan
├── .gitignore
├── AGENTS.md                      # Aturan untuk AI coding agent
├── components.json                # Konfigurasi shadcn/ui CLI
├── eslint.config.mjs              # ESLint flat config
├── next.config.ts                 # Konfigurasi Next.js
├── next-env.d.ts                  # Tipe Next.js (di-generate, jangan diedit)
├── package.json
├── package-lock.json
├── postcss.config.mjs             # PostCSS (Tailwind v4)
├── README.md
└── tsconfig.json
```

> **Catatan pengelompokan:** `eslint.config.mjs`, `next.config.ts`, `components.json`, dan semua `*.json` lainnya wajib berada di root karena tooling (Next.js, ESLint, shadcn CLI, npm) mencarinya di sana secara konvensi. Hanya config testing (`vitest`, `playwright`) yang fleksibel dan dipindah ke `config/`.

## Variabel lingkungan

| Variabel | Sisi | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + Server | Anon/publishable key |
| `GEMINI_API_KEY` | **Server only** | Jangan beri awalan `NEXT_PUBLIC_` |
| `AI_MODEL` | **Server only** | Nama model, contoh: `gemini-3.5-flash-lite` |

Lihat `.env.example` untuk template lengkap.

## Menjalankan lokal

```bash
# 1. Salin environment template
cp .env.example .env.local

# 2. Pastikan Docker Desktop berjalan, lalu nyalakan Supabase lokal
npm run db:start          # tunggu ~1 menit pertama kali

# 3. Salin URL dan key dari output di atas ke .env.local
#    API URL   → NEXT_PUBLIC_SUPABASE_URL
#    anon key  → NEXT_PUBLIC_SUPABASE_ANON_KEY
#    service_role key → SUPABASE_LOCAL_SERVICE_KEY (hanya untuk tes integrasi)

# 4. Jalankan dev server
npm run dev               # http://localhost:3000

# 5. (Opsional) Jalankan tes integrasi dengan Supabase lokal aktif
npm run test

# Perintah database lainnya
npm run db:stop           # hentikan Supabase lokal
npm run db:reset          # reset + jalankan ulang semua migrasi
npm run db:types          # generate ulang types.ts dari skema DB
```
