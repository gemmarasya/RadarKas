-- Migrasi 0007: Beri GRANT minimal hanya ke role `authenticated` (bukan `anon`),
-- pastikan view `wallet_balances` memakai `security_invoker = true`,
-- batasi EXECUTE fungsi transaksi hanya ke `authenticated` dengan cek `auth.uid()`,
-- dan pastikan RLS aktif pada seluruh tabel.

-- 1. Pastikan RLS aktif di semua tabel
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.receipts enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;
alter table public.ai_logs enable row level security;
alter table public.category_budgets enable row level security;

-- 2. Pastikan view wallet_balances memakai security_invoker = true
alter view public.wallet_balances set (security_invoker = true);

-- 3. Pastikan fungsi transaksi memeriksa auth.uid() secara eksplisit
create or replace function public.create_transaction(p jsonb) returns uuid
language plpgsql security invoker as $$
declare
  new_id uuid;
  v_key  text;
begin
  if auth.uid() is null then
    raise exception 'Sesi tidak valid';
  end if;

  v_key := nullif(trim(coalesce(p->>'idempotency_key', '')), '');

  if v_key is not null then
    insert into public.transactions (type, wallet_id, to_wallet_id, amount, occurred_at,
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
      from public.transactions
      where user_id = auth.uid()
        and idempotency_key = v_key;

      if new_id is null then
        raise exception 'Gagal menyimpan transaksi idempoten';
      end if;

      return new_id;
    end if;
  else
    insert into public.transactions (type, wallet_id, to_wallet_id, amount, occurred_at,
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

  insert into public.transaction_items (transaction_id, category_id, name, qty, line_total)
  select new_id,
         (i->>'category_id')::uuid,
         i->>'name',
         coalesce((i->>'qty')::numeric, 1),
         (i->>'line_total')::bigint
  from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) as i;

  return new_id;
end $$;

create or replace function public.update_transaction(p jsonb) returns uuid
language plpgsql security invoker as $$
declare
  tx_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sesi tidak valid';
  end if;

  tx_id := (p->>'id')::uuid;
  if tx_id is null then
    raise exception 'ID transaksi wajib diisi';
  end if;

  perform 1
  from public.transactions
  where id = tx_id
    and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan atau tidak memiliki akses';
  end if;

  update public.transactions
  set type         = p->>'type',
      wallet_id    = (p->>'wallet_id')::uuid,
      to_wallet_id = (p->>'to_wallet_id')::uuid,
      amount       = (p->>'amount')::bigint,
      occurred_at  = coalesce((p->>'occurred_at')::timestamptz, occurred_at),
      merchant     = p->>'merchant'
  where id = tx_id
    and user_id = auth.uid();

  delete from public.transaction_items
  where transaction_id = tx_id
    and user_id = auth.uid();

  insert into public.transaction_items (transaction_id, category_id, name, qty, line_total)
  select tx_id,
         (i->>'category_id')::uuid,
         i->>'name',
         coalesce((i->>'qty')::numeric, 1),
         (i->>'line_total')::bigint
  from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) as i;

  return tx_id;
end $$;

-- 4. Cabut akses dari anon & public, beri GRANT minimal hanya ke authenticated
grant usage on schema public to authenticated;

revoke all on table
  public.wallets,
  public.categories,
  public.receipts,
  public.transactions,
  public.transaction_items,
  public.ai_logs,
  public.category_budgets,
  public.wallet_balances
from public, anon;

grant select, insert, update on table public.wallets to authenticated;
grant select, insert, delete on table public.categories to authenticated;
grant select, insert, update on table public.receipts to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;
grant select, insert, delete on table public.transaction_items to authenticated;
grant select, insert on table public.ai_logs to authenticated;
grant select, insert, update, delete on table public.category_budgets to authenticated;
grant select on table public.wallet_balances to authenticated;

revoke execute on function public.create_transaction(jsonb) from public, anon;
grant execute on function public.create_transaction(jsonb) to authenticated;

revoke execute on function public.update_transaction(jsonb) from public, anon;
grant execute on function public.update_transaction(jsonb) to authenticated;
