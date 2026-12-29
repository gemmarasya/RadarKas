-- Kategori bawaan dibuat otomatis saat pengguna baru mendaftar
-- via trigger after insert on auth.users

create or replace function create_default_categories()
returns trigger language plpgsql security definer as $$
begin
  insert into public.categories (user_id, name, kind) values
    -- Pengeluaran
    (new.id, 'Makanan & Minuman', 'expense'),
    (new.id, 'Transportasi',      'expense'),
    (new.id, 'Belanja',           'expense'),
    (new.id, 'Tagihan & Utilitas','expense'),
    (new.id, 'Kesehatan',         'expense'),
    (new.id, 'Hiburan',           'expense'),
    (new.id, 'Pendidikan',        'expense'),
    (new.id, 'Lainnya',           'expense'),
    -- Pemasukan
    (new.id, 'Gaji',              'income'),
    (new.id, 'Freelance',         'income'),
    (new.id, 'Hadiah',            'income'),
    (new.id, 'Lainnya',           'income');
  return new;
end $$;

-- Pasang trigger ke auth.users
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function create_default_categories();
