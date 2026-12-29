# Prompt Siap Tempel

Pakai berurutan. Satu prompt per sesi. Selalu jalankan dan commit sebelum lanjut.

## 0. Review dokumen
```
Baca AGENTS.md dan semua file di docs/. Jangan menulis kode.
Sebutkan kontradiksi, kebutuhan yang ambigu, dan risiko terbesar.
```

## 1. Fondasi
```
Buat proyek Next.js TypeScript dengan Tailwind, shadcn/ui, Supabase client/server,
Vitest, dan Playwright sesuai struktur di docs/04-arsitektur.md.
Sediakan .env.example dan CI GitHub Actions (lint, test, build). Belum ada fitur.
```

## 2. Database dan auth
```
Jalankan migrasi supabase/migrations/0001_init.sql di Supabase lokal.
Buat register, login, logout, dan proteksi halaman (FR-01).
Tulis tes integrasi T-01, T-02, T-05 (FR-02).
```

## 3. Dompet dan kategori
```
Kerjakan FR-03, FR-04, FR-07. Tambahkan migrasi untuk kategori bawaan
saat pengguna baru mendaftar. Saldo dibaca dari view wallet_balances. Tes T-03.
```

## 4. Transaksi
```
Kerjakan FR-05 dan FR-06 lewat create_transaction. Untuk edit, buat fungsi
update_transaction yang atomik. Cegah simpan ganda. Tes T-04, T-06, T-10.
```

## 5. Dashboard
```
Kerjakan FR-12. Hitung batas hari/bulan memakai Asia/Jakarta, agregasi di database.
Buat tampilan kosong untuk pengguna baru. Tes T-07.
```

## 6. Chat input
```
Kerjakan FR-08 dan FR-09 mengikuti docs/05-ai-spec.md. Hanya propose_transactions.
Draf bisa diedit sebelum disimpan. Validasi Zod, batas panggilan harian, catat ai_logs.
Tes T-08, T-11 dengan AI tiruan, dan buat skrip evaluasi chat.
```

## 7. Scan struk
```
Kerjakan FR-10 dan FR-11 mengikuti docs/05-ai-spec.md. Bucket privat dengan policy
per pengguna, kompres gambar, layar koreksi dengan indikator selisih.
Tes T-09, T-12, dan buat skrip evaluasi struk.
```

## Prompt saat error
```
Error: <tempel pesan>. Langkah: <...>. Harapan: <...>.
Jelaskan penyebabnya dulu, tulis tes yang gagal, baru perbaiki sekecil mungkin.
```

## Prompt review sebelum merge
```
Review perubahan di branch ini terhadap AGENTS.md. Fokus pada kebocoran data
antar pengguna, secret di klien, dan perhitungan uang. Jangan mengubah kode.
```

## Prompt belajar
```
Jelaskan alur kode fitur ini seolah saya akan ditanya pewawancara,
lalu beri 5 pertanyaan untuk menguji pemahaman saya.
```
