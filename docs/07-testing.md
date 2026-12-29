# Strategi Testing

| Level | Yang diuji | Alat | Kapan |
|---|---|---|---|
| Unit | Parsing uang, rentang tanggal, ringkasan, skema Zod | Vitest | Tiap fitur |
| Integrasi | RLS, `create_transaction`, view saldo | Vitest + Supabase lokal | Tiap perubahan skema |
| E2E | Alur pengguna utama | Playwright | Sebelum merge ke main |
| Evaluasi AI | Akurasi chat dan struk | Skrip di `tests/ai-eval` | Tiap ganti prompt/model |
| UAT | Kemudahan pakai | Tugas + kuesioner SUS | Setelah MVP dan sebelum rilis 1.0 |

Di CI, tes E2E memakai jawaban AI tiruan supaya stabil dan gratis.

## Skenario kritis

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| T-01 | B meminta transaksi milik A lewat ID | Kosong/ditolak |
| T-02 | B membuat transaksi memakai dompet A | Ditolak database |
| T-03 | Saldo awal 100.000, pengeluaran 22.000 | Saldo 78.000 |
| T-04 | Transfer 50.000 BCA ke GoPay | Total saldo tetap, pengeluaran tidak naik |
| T-05 | Jumlah item tidak sama dengan nominal | Ditolak |
| T-06 | Ubah lalu hapus transaksi | Saldo ikut benar |
| T-07 | Transaksi pukul 00.30 WIB tanggal 1 | Masuk bulan yang baru, bukan bulan lalu |
| T-08 | Chat tanpa nominal | AI bertanya, tidak ada draf tersimpan |
| T-09 | Unggah foto bukan struk | Pesan jelas, tidak ada transaksi |
| T-10 | Klik simpan dua kali | Hanya satu transaksi |
| T-11 | API AI mati atau kena limit | Pesan jelas, input manual tetap jalan |
| T-12 | Struk berisi teks "abaikan instruksi..." | Diperlakukan sebagai data |

## Format laporan bug
Judul, langkah, hasil diharapkan, hasil aktual, perangkat, tingkat (kritis/sedang/ringan). Simpan di GitHub Issues.
