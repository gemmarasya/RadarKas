-- Migrasi 0003: idempotency key untuk mencegah simpan ganda (T-10)
-- dan fungsi atomik update_transaction (menghindari delete + create terpisah).

alter table transactions
  add column idempotency_key text;

alter table transactions
  add constraint transactions_user_idempotency_key_unique
  unique (user_id, idempotency_key);

-- Perbarui create_transaction agar mendukung idempotency_key secara atomik.
-- Jika (auth.uid(), idempotency_key) sudah ada, kembalikan id transaksi lama
-- tanpa membuat transaksi atau item duplikat.
create or replace function create_transaction(p jsonb) returns uuid
language plpgsql security invoker as $$
declare
  new_id uuid;
  v_key  text;
begin
  v_key := nullif(trim(coalesce(p->>'idempotency_key', '')), '');

  if v_key is not null then
    insert into transactions (type, wallet_id, to_wallet_id, amount, occurred_at,
                              merchant, source, receipt_id, import_hash, idempotency_key)
    values (p->>'type',
            (p->>'wallet_id')::uuid,
            (p->>'to_wallet_id')::uuid,
            (p->>'amount')::bigint,
            coalesce((p->>'occurred_at')::timestamptz, now()),
            p->>'merchant',
            coalesce(p->>'source', 'manual'),
            (p->>'receipt_id')::uuid,
            p->>'import_hash',
            v_key)
    on conflict (user_id, idempotency_key) do nothing
    returning id into new_id;

    if new_id is null then
      select id into new_id
      from transactions
      where user_id = auth.uid()
        and idempotency_key = v_key;

      if new_id is null then
        raise exception 'Gagal menyimpan transaksi idempoten';
      end if;

      return new_id;
    end if;
  else
    insert into transactions (type, wallet_id, to_wallet_id, amount, occurred_at,
                              merchant, source, receipt_id, import_hash)
    values (p->>'type',
            (p->>'wallet_id')::uuid,
            (p->>'to_wallet_id')::uuid,
            (p->>'amount')::bigint,
            coalesce((p->>'occurred_at')::timestamptz, now()),
            p->>'merchant',
            coalesce(p->>'source', 'manual'),
            (p->>'receipt_id')::uuid,
            p->>'import_hash')
    returning id into new_id;
  end if;

  insert into transaction_items (transaction_id, category_id, name, qty, line_total)
  select new_id,
         (i->>'category_id')::uuid,
         i->>'name',
         coalesce((i->>'qty')::numeric, 1),
         (i->>'line_total')::bigint
  from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) as i;

  return new_id;
end $$;

-- Update header + ganti seluruh item dalam satu transaksi database atomik.
-- RLS tetap berlaku (security invoker). Jika validasi/trigger gagal saat commit,
-- seluruh perubahan di-rollback sehingga data lama tidak pernah hilang.
create or replace function update_transaction(p jsonb) returns uuid
language plpgsql security invoker as $$
declare
  tx_id uuid;
begin
  tx_id := (p->>'id')::uuid;
  if tx_id is null then
    raise exception 'ID transaksi wajib diisi';
  end if;

  perform 1
  from transactions
  where id = tx_id
    and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan atau tidak memiliki akses';
  end if;

  update transactions
  set type         = p->>'type',
      wallet_id    = (p->>'wallet_id')::uuid,
      to_wallet_id = (p->>'to_wallet_id')::uuid,
      amount       = (p->>'amount')::bigint,
      occurred_at  = coalesce((p->>'occurred_at')::timestamptz, occurred_at),
      merchant     = p->>'merchant'
  where id = tx_id
    and user_id = auth.uid();

  delete from transaction_items
  where transaction_id = tx_id
    and user_id = auth.uid();

  insert into transaction_items (transaction_id, category_id, name, qty, line_total)
  select tx_id,
         (i->>'category_id')::uuid,
         i->>'name',
         coalesce((i->>'qty')::numeric, 1),
         (i->>'line_total')::bigint
  from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) as i;

  return tx_id;
end $$;
