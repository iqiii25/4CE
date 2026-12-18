-- =========================================
-- 4CE: tabel order + nomor antrian + RLS
-- =========================================

-- nomor antrian berurutan: 4CE-0001, 4CE-0002, ...
create sequence if not exists public.order_seq start 1;

create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  queue_no    text unique,
  package     text not null,
  scheme      text not null check (scheme in ('package', 'per-star')),
  stars       int,
  total       int not null check (total > 0),
  nickname    text not null check (char_length(nickname) between 2 and 40),
  user_id     text not null check (user_id ~ '^[0-9]{5,15}$'),
  server_id   text check (server_id is null or server_id ~ '^[0-9]{1,6}$'),
  status      text not null default 'menunggu'
              check (status in ('menunggu', 'diterima', 'dikerjakan', 'selesai', 'dibatalkan')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- isi nomor antrian otomatis
create or replace function public.set_queue_no()
returns trigger language plpgsql as $$
begin
  if new.queue_no is null then
    new.queue_no := '4CE-' || lpad(nextval('public.order_seq')::text, 4, '0');
  end if;
  return new;
end $$;

drop trigger if exists orders_queue on public.orders;
create trigger orders_queue
  before insert on public.orders
  for each row execute function public.set_queue_no();

-- catat waktu setiap kali status diubah
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists orders_updated on public.orders;
create trigger orders_updated
  before update on public.orders
  for each row execute function public.set_updated_at();

-- =========================================
-- RLS: tabel orders tertutup untuk publik
-- =========================================
alter table public.orders enable row level security;

-- admin (login email) boleh lihat semua dan ubah status
drop policy if exists "admin lihat order" on public.orders;
create policy "admin lihat order" on public.orders
  for select to authenticated using (true);

drop policy if exists "admin ubah order" on public.orders;
create policy "admin ubah order" on public.orders
  for update to authenticated using (true) with check (true);

-- =========================================
-- Fungsi untuk pelanggan (publik)
-- =========================================

-- 1. buat order dari website, balikin nomor antrian
create or replace function public.buat_order(
  p_package   text,
  p_scheme    text,
  p_stars     int,
  p_total     int,
  p_nickname  text,
  p_user_id   text,
  p_server_id text
) returns text
language plpgsql security definer set search_path = public as $$
declare
  q text;
begin
  insert into public.orders (package, scheme, stars, total, nickname, user_id, server_id)
  values (p_package, p_scheme, p_stars, p_total, p_nickname, p_user_id, nullif(p_server_id, ''))
  returning queue_no into q;

  return q;
end $$;

-- 2. cek status pakai nomor antrian (hanya satu order, tanpa daftar)
create or replace function public.lacak_order(p_queue text)
returns table (
  queue_no   text,
  package    text,
  status     text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql security definer set search_path = public as $$
  select o.queue_no, o.package, o.status, o.created_at, o.updated_at
  from public.orders o
  where o.queue_no = upper(trim(p_queue))
  limit 1;
$$;

grant execute on function public.buat_order(text, text, int, int, text, text, text) to anon;
grant execute on function public.lacak_order(text) to anon;
