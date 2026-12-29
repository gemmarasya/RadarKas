-- Migrasi 0005: Tujuan dompet (Tabungan, Deposito, Investasi, Harian)
-- dan nama penyedia/institusi opsional. Data dompet lama tetap aman (nullable).

alter table wallets
  add column purpose text check (purpose in ('tabungan', 'deposito', 'investasi', 'harian')),
  add column institution text;
