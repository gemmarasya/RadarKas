# RadarKas: Starter Kit Vibe Coding

Nama aplikasi: **RadarKas**.

## Isi

| File | Fungsi | Penanggung jawab utama |
|---|---|---|
| `AGENTS.md` | Aturan tetap untuk AI coding | Developer |
| `HANDOFF.md` | Status progress + tugas berikutnya untuk AI | Developer / AI |
| `docs/01-prd.md` | Masalah, pengguna, ruang lingkup | Analyst |
| `docs/02-srs.md` | Kebutuhan, kriteria terima, use case | Analyst |
| `docs/03-database.md` | ERD dan penjelasan skema | Berdua |
| `supabase/migrations/0001_init.sql` | Skema + keamanan per pengguna | Developer |
| `docs/04-arsitektur.md` | Tech stack, struktur folder, alur | Developer |
| `docs/05-ai-spec.md` | Prompt, function calling, evaluasi AI | Berdua |
| `docs/06-roadmap.md` | Urutan tahap tanpa tenggat | Berdua |
| `docs/07-testing.md` | Strategi dan skenario uji | Analyst |
| `docs/08-prompt-vibe-coding.md` | Prompt siap tempel per tahap | Developer |

## Alur tahapan

| Tahap | Kegiatan | Lanjut jika |
|---|---|---|
| 1. Requirement | Baca dan revisi PRD + SRS | Berdua setuju ruang lingkup MVP |
| 2. Desain | Figma + ERD | Semua layar MVP punya desain dan datanya ada di ERD |
| 3. Fondasi | Repo, database, auth, deploy kosong | Dua akun tidak bisa saling melihat data |
| 4. Fitur inti | Dompet, transaksi manual, dashboard | Saldo cocok dengan hitungan tangan |
| 5. Fitur AI | Chat, lalu scan struk | Lolos target evaluasi di `05-ai-spec.md` |
| 6. Testing | Unit, integrasi, E2E, UAT | Semua skenario kritis lolos |
| 7. Rilis | Dokumentasi portofolio | Demo bisa dibuka orang lain |

Testing juga dikerjakan **di setiap tahap**, bukan hanya di tahap 6.

## Siklus kerja per fitur

1. Tulis/cek kriteria terima di SRS.
2. Minta AI membuat rencana dulu, tanpa kode.
3. Baca rencananya, koreksi.
4. Minta AI mengerjakan satu bagian kecil beserta tesnya.
5. Jalankan sendiri, cek di HP.
6. Commit. Perbarui dokumen kalau ada keputusan berubah.

Aturan tim: **jangan commit kode yang tidak bisa kalian jelaskan.** Ini yang akan ditanyakan saat wawancara kerja.
