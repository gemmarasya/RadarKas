# Product Requirements Document

## Masalah
Catatan keuangan tersebar di bank, e-wallet, dan uang tunai. Mencatat manual terasa merepotkan, dan total struk tidak menunjukkan uang habis untuk barang apa.

## Pengguna
Mahasiswa dan pekerja muda di Indonesia yang memakai beberapa sumber dana. Pengguna pertama: tim sendiri.

## Nilai utama
1. Semua sumber dana dalam satu tempat.
2. Scan struk sampai tingkat item.
3. Mencatat dengan bahasa sehari-hari.

Catatan klaim: multi-dompet dan scan struk kemungkinan sudah ada di aplikasi lain. Sebelum menulis "novelty", bandingkan 3-5 aplikasi dalam tabel, lalu klaim pembeda yang benar-benar terbukti (misalnya gabungan ketiganya untuk konteks bahasa dan struk Indonesia).

## Ruang lingkup

| MVP | Versi 1.0 | Backlog |
|---|---|---|
| Register/login | Analitik per item | Parser notifikasi email |
| Dompet dan transfer | Ekspor CSV/PDF | Parser mutasi PDF |
| Input manual | Impor mutasi CSV (1 bank/e-wallet) | Baca bukti transfer/QRIS |
| Chat input + konfirmasi | Ask Your Data | Budget dan pengingat |
| Scan struk + koreksi | PWA (ikon di HP) | Dompet bersama |
| Dashboard harian/bulanan | | |

"Sinkronisasi" di versi ini berarti **impor file**, bukan koneksi langsung ke rekening.

## Indikator keberhasilan (target awal, boleh direvisi)
- Mencatat satu pengeluaran lewat chat: di bawah 15 detik.
- Akurasi total struk: minimal 90% pada set uji.
- Tim memakai aplikasi minimal 30 hari berturut-turut.
- Minimal 5 orang luar ikut UAT.
