# Desain Database

```mermaid
erDiagram
  AUTH_USERS ||--o{ WALLETS : memiliki
  AUTH_USERS ||--o{ CATEGORIES : memiliki
  AUTH_USERS ||--o{ TRANSACTIONS : mencatat
  AUTH_USERS ||--o{ RECEIPTS : mengunggah
  AUTH_USERS ||--o{ AI_LOGS : menghasilkan
  WALLETS ||--o{ TRANSACTIONS : sumber
  WALLETS |o--o{ TRANSACTIONS : tujuan_transfer
  TRANSACTIONS ||--o{ TRANSACTION_ITEMS : berisi
  CATEGORIES |o--o{ TRANSACTION_ITEMS : mengelompokkan
  RECEIPTS |o--o| TRANSACTIONS : menjadi

  WALLETS {
    uuid id PK
    uuid user_id FK
    text name
    text type
    bigint initial_balance
    boolean archived
  }
  CATEGORIES {
    uuid id PK
    uuid user_id FK
    text name
    text kind
  }
  TRANSACTIONS {
    uuid id PK
    uuid user_id FK
    text type
    uuid wallet_id FK
    uuid to_wallet_id FK
    bigint amount
    timestamptz occurred_at
    text merchant
    text source
    uuid receipt_id FK
    text import_hash
  }
  TRANSACTION_ITEMS {
    uuid id PK
    uuid transaction_id FK
    uuid category_id FK
    text name
    numeric qty
    bigint line_total
  }
  RECEIPTS {
    uuid id PK
    uuid user_id FK
    text storage_path
    text status
    jsonb extraction
  }
  AI_LOGS {
    uuid id PK
    uuid user_id FK
    text feature
    text model
    int latency_ms
    boolean success
    boolean user_edited
  }
```

## Keputusan desain (bahan wawancara)
- **Kategori ada di item, bukan di transaksi.** Input manual menghasilkan satu item, struk menghasilkan banyak item. Laporan cukup membaca satu tabel.
- **Pajak, biaya layanan, diskon** disimpan sebagai item (`line_total` diskon bernilai negatif), sehingga jumlah item selalu sama dengan `amount`.
- **Saldo berupa view** `wallet_balances`, sehingga tidak bisa tidak sinkron.
- **Foreign key gabungan `(id, user_id)`** mencegah transaksi menunjuk dompet milik orang lain.
- **`import_hash`** mencegah baris mutasi masuk dua kali.

SQL lengkap: `supabase/migrations/0001_init.sql`.
