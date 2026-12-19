-- =========================================
-- 4CE: nomor WA pelanggan, harga bisa diedit admin, realtime pesanan
-- =========================================

-- 1. nomor WA pelanggan di tiap order
alter table public.orders add column if not exists phone text;

alter table public.orders drop constraint if exists orders_phone_check;
alter table public.orders add constraint orders_phone_check
  check (phone is null or phone ~ '^(08|62)[0-9]{8,13}$');

-- 2. fungsi buat_order sekarang nerima nomor WA (versi lama dihapus)
drop function if exists public.buat_order(text, text, int, int, text, text, text);

create or replace function public.buat_order(
  p_package   text,
  p_scheme    text,
  p_stars     int,
  p_total     int,
  p_nickname  text,
  p_user_id   text,
  p_server_id text,
  p_phone     text
) returns text
language plpgsql security definer set search_path = public as $$
declare
  q text;
begin
  insert into public.orders (package, scheme, stars, total, nickname, user_id, server_id, phone)
  values (
    p_package, p_scheme, p_stars, p_total, p_nickname, p_user_id,
    nullif(p_server_id, ''), nullif(p_phone, '')
  )
  returning queue_no into q;

  return q;
end $$;

grant execute on function public.buat_order(text, text, int, int, text, text, text, text) to anon;

-- 3. daftar paket & harga (diedit admin lewat halaman admin)
create table if not exists public.paket (
  id           text primary key,
  name         text not null,
  tag          text not null,
  tone         text not null,
  per_star     int  not null check (per_star > 0),
  bundle_stars int  not null check (bundle_stars > 0),
  discount_pct int  not null default 10 check (discount_pct between 0 and 90),
  sort_order   int  not null default 0,
  updated_at   timestamptz not null default now()
);

insert into public.paket (id, name, tag, tone, per_star, bundle_stars, discount_pct, sort_order) values
  ('gm-epic',        'Grandmaster → Epic',                 'Epic',     'epic',     1000,  25,  10, 1),
  ('epic-legend',    'Epic → Legend',                      'Legend',   'legend',   2000,  25,  10, 2),
  ('legend-mythic',  'Legend → Mythic',                    'Mythic',   'mythic',   3000,  25,  10, 3),
  ('mythic-honor',   'Mythic → Mythical Honor',            'Mythical', 'mythic',   4000,  25,  10, 4),
  ('honor-glory',    'Mythical Honor → Mythical Glory',    'Mythical', 'mythic',   6000,  25,  10, 5),
  ('glory-immortal', 'Mythical Glory → Mythical Immortal', 'Immortal', 'immortal', 8000,  50,  10, 6),
  ('immortal-200',   'Mythical Immortal → 200 Bintang',    'Immortal', 'immortal', 12000, 100, 10, 7)
on conflict (id) do nothing;

alter table public.paket enable row level security;

drop policy if exists "paket dilihat publik" on public.paket;
create policy "paket dilihat publik" on public.paket
  for select to anon, authenticated using (true);

drop policy if exists "admin ubah paket" on public.paket;
create policy "admin ubah paket" on public.paket
  for update to authenticated using (true) with check (true);

-- 4. realtime: admin dapat update pesanan baru tanpa refresh
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then
  null;
end $$;
