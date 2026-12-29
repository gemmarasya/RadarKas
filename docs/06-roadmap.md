# Roadmap

Tanpa tenggat: kerjakan berurutan sesuai waktu luang. Satu tahap selesai dulu, baru lanjut. Setelah jeda lama, buka lagi AGENTS.md dan cek tahap terakhir di sini.

| Tahap | Analyst & UI/UX | Developer | Selesai jika |
|---|---|---|---|
| 0 | PRD, SRS, pembanding aplikasi | Setup repo, belajar dasar Supabase | Ruang lingkup disepakati |
| 1 | Figma layar MVP, ERD | Migrasi, deploy kerangka | URL live |
| 2 | Tes isolasi akun | Auth | FR-01, FR-02 |
| 3 | Uji dompet, kategori bawaan | Dompet, kategori, saldo | FR-03, FR-04, FR-07 |
| 4 | Skenario uji transaksi | Input manual, transfer | FR-05, FR-06 |
| 5 | Uji usability | Dashboard | FR-12; mulai dipakai harian |
| 6 | Susun 50 kalimat uji | Chat input | FR-08, FR-09 |
| 7 | Kumpulkan 30 struk | Scan struk | FR-10, FR-11 |
| 8 | Evaluasi AI, UAT kecil | Perbaikan bug | **Rilis MVP** |
| 9 | Review temuan pemakaian | Analitik item, perbaikan | Daftar temuan tertangani |
| 10 | Uji impor | Ekspor dan impor CSV | FR-13, FR-14 |
| 11 | 15 pertanyaan uji | Ask Your Data, hapus akun | FR-15, FR-16 |
| 12 | UAT 5+ orang | Hardening, PWA | Rilis 1.0 |
| 13 | Studi kasus, dokumen final | README, video demo | Portofolio siap |

## Jika waktu terbatas, potong dengan urutan ini
PWA, ekspor PDF, impor CSV, Ask Your Data. Jangan potong: auth/RLS, transaksi, tes, dokumentasi.

## Pembagian agar seimbang
Analyst memegang dataset evaluasi AI dan tes E2E, serta boleh mengerjakan halaman UI sederhana dengan AI (direview Developer). Developer menulis catatan keputusan teknis. Keduanya harus bisa mendemokan seluruh aplikasi.
