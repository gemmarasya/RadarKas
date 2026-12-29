-- Migrasi 0006: Limit anggaran bulanan per kategori + Row Level Security

create table category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null,
  year int not null check (year between 2000 and 2100),
  month int not null check (month between 1 and 12),
  limit_amount bigint not null check (limit_amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, category_id, year, month),
  foreign key (category_id, user_id) references categories (id, user_id) on delete cascade
);

create index on category_budgets (user_id, year, month);

alter table category_budgets enable row level security;

create policy own on category_budgets
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
