# Software Requirements Specification

## Use case

```mermaid
flowchart LR
  U([Pengguna])
  U --> A(Daftar / Masuk)
  U --> W(Kelola dompet)
  U --> K(Kelola kategori)
  U --> M(Input manual)
  U --> C(Input via chat)
  U --> S(Scan struk)
  U --> D(Lihat dashboard)
  U --> E(Ekspor laporan)
  U --> I(Impor mutasi CSV)
  U --> Q(Tanya data keuangan)
  C --> V(Konfirmasi draf)
  S --> V
  AI([Layanan AI]) --- C
  AI --- S
  AI --- Q
```

## Kebutuhan fungsional

| ID | Kebutuhan | Kriteria terima | Fase |
|---|---|---|---|
| FR-01 | Registrasi dan login | Email + password; halaman privat menolak tamu | MVP |
| FR-02 | Isolasi data | Pengguna A tidak bisa membaca/mengubah data B, termasuk lewat API | MVP |
| FR-03 | Kelola dompet | Buat, ubah, arsipkan; jenis bank/e-wallet/tunai; saldo awal | MVP |
| FR-04 | Saldo | Saldo per dompet dan gabungan berubah sesuai transaksi | MVP |
| FR-05 | Transfer | Saldo berpindah, total tetap, tidak masuk laporan pengeluaran | MVP |
| FR-06 | Input manual | Pemasukan/pengeluaran; bisa diubah dan dihapus | MVP |
| FR-07 | Kategori | Ada kategori bawaan; pengguna bisa menambah | MVP |
| FR-08 | Input chat | "kopi 22rb gopay, parkir 2rb cash" menghasilkan 2 draf yang benar | MVP |
| FR-09 | Ambiguitas | Jika dompet tidak disebut/tidak dikenal, pengguna diminta memilih | MVP |
| FR-10 | Scan struk | Ekstrak toko, tanggal, item, nominal, kategori per item | MVP |
| FR-11 | Koreksi struk | Selisih jumlah item vs total ditandai dan harus diselesaikan sebelum simpan | MVP |
| FR-12 | Dashboard | Total harian/bulanan, komposisi kategori, grafik tren | MVP |
| FR-13 | Ekspor | CSV dan PDF sesuai rentang tanggal | 1.0 |
| FR-14 | Impor CSV | Pratinjau dulu; baris yang sudah pernah diimpor ditolak | 1.0 |
| FR-15 | Ask Your Data | Angka jawaban sama dengan angka dashboard | 1.0 |
| FR-16 | Hapus akun | Data dan foto struk pengguna ikut terhapus | 1.0 |

## Kebutuhan non-fungsional

| ID | Kategori | Kebutuhan |
|---|---|---|
| NFR-01 | Keamanan | HTTPS, RLS, secret hanya di server |
| NFR-02 | Privasi | Pengguna diberi tahu bahwa struk/chat diproses layanan AI pihak ketiga; pelajari kewajiban UU PDP sebelum membuka ke publik |
| NFR-03 | Performa | Dashboard < 3 detik; hasil scan < 15 detik (target) |
| NFR-04 | Keandalan | Jika AI gagal, input manual tetap berfungsi |
| NFR-05 | Usability | Nyaman di lebar 360 px |
| NFR-06 | Batas biaya | Batas jumlah panggilan AI per pengguna per hari; foto maksimal 5 MB |
