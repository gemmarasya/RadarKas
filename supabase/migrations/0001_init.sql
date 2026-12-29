create table wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  type text not null check (type in ('bank','ewallet','cash')),
  initial_balance bigint not null default 0,
  archived boolean not null default false,
  unique (id, user_id),
  unique (user_id, name)
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  kind text not null check (kind in ('expense','income')),
  unique (id, user_id),
  unique (user_id, name, kind)
);

create table receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  storage_path text not null,
  status text not null default 'draft' check (status in ('draft','confirmed','failed')),
  extraction jsonb,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type text not null check (type in ('expense','income','transfer')),
  wallet_id uuid not null,
  to_wallet_id uuid,
  amount bigint not null check (amount > 0),
  occurred_at timestamptz not null default now(),
  merchant text,
  source text not null default 'manual' check (source in ('manual','chat','receipt','import')),
  receipt_id uuid unique,
  import_hash text,
  unique (id, user_id),
  unique (user_id, import_hash),
  foreign key (wallet_id, user_id) references wallets (id, user_id),
  foreign key (to_wallet_id, user_id) references wallets (id, user_id),
  foreign key (receipt_id, user_id) references receipts (id, user_id),
  check ((type = 'transfer') = (to_wallet_id is not null)),
  check (to_wallet_id is distinct from wallet_id)
);
create index on transactions (user_id, occurred_at desc);

create table transaction_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  transaction_id uuid not null,
  category_id uuid,
  name text not null,
  qty numeric(10,3) not null default 1 check (qty > 0),
  line_total bigint not null,
  foreign key (transaction_id, user_id) references transactions (id, user_id) on delete cascade,
  foreign key (category_id, user_id) references categories (id, user_id)
);
create index on transaction_items (transaction_id);

create table ai_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  feature text not null check (feature in ('chat','receipt','ask')),
  model text not null,
  latency_ms int,
  success boolean not null,
  user_edited boolean,
  created_at timestamptz not null default now()
);

-- Jumlah item harus sama dengan nominal (diperiksa saat commit)
create function check_item_total() returns trigger language plpgsql as $$
declare
  tx_id uuid;
  tx record;
  total bigint;
begin
  if tg_table_name = 'transactions' then
    tx_id := new.id;
  elsif tg_op = 'DELETE' then
    tx_id := old.transaction_id;
  else
    tx_id := new.transaction_id;
  end if;

  select type, amount into tx from transactions where id = tx_id;
  if not found or tx.type = 'transfer' then
    return null;
  end if;

  select coalesce(sum(line_total), 0) into total
  from transaction_items where transaction_id = tx_id;

  if total <> tx.amount then
    raise exception 'Total item (%) tidak sama dengan nominal (%)', total, tx.amount;
  end if;
  return null;
end $$;

create constraint trigger tx_total after insert or update on transactions
  deferrable initially deferred for each row execute function check_item_total();
create constraint trigger item_total after insert or update or delete on transaction_items
  deferrable initially deferred for each row execute function check_item_total();

-- Simpan header + item sekaligus (atomik). RLS tetap berlaku.
create function create_transaction(p jsonb) returns uuid
language plpgsql security invoker as $$
declare
  new_id uuid;
begin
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

  insert into transaction_items (transaction_id, category_id, name, qty, line_total)
  select new_id,
         (i->>'category_id')::uuid,
         i->>'name',
         coalesce((i->>'qty')::numeric, 1),
         (i->>'line_total')::bigint
  from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) as i;

  return new_id;
end $$;

create view wallet_balances with (security_invoker = true) as
select w.id, w.user_id, w.name, w.type,
  w.initial_balance + coalesce(sum(
    case
      when t.type = 'income'  and t.wallet_id = w.id then t.amount
      when t.type = 'expense' and t.wallet_id = w.id then -t.amount
      when t.type = 'transfer' and t.wallet_id = w.id then -t.amount
      when t.type = 'transfer' and t.to_wallet_id = w.id then t.amount
      else 0
    end), 0)::bigint as balance
from wallets w
left join transactions t on t.wallet_id = w.id or t.to_wallet_id = w.id
group by w.id;

alter table wallets enable row level security;
alter table categories enable row level security;
alter table receipts enable row level security;
alter table transactions enable row level security;
alter table transaction_items enable row level security;
alter table ai_logs enable row level security;

create policy own on wallets for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on categories for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on receipts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on transactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on transaction_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on ai_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
