-- Paket Rombongan: satu pembeli membayar Paket Imtihan untuk beberapa orang (lihat api/_lib/events.js & payments.js).
-- Pembeli langsung mendapat Paket Imtihan; untuk teman-temannya dibuat kode yang ditukar setelah login Google.
-- Jalankan sekali di Supabase SQL Editor SEBELUM mengaktifkan event Paket Rombongan. Aman dijalankan ulang.

-- Daftar paket hanya ditulis ulang kalau 'rombongan' belum ada di dalamnya, supaya paket yang lebih baru tidak terhapus dari daftar.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.payment_checkouts'::regclass and conname = 'payment_checkouts_plan_check'
      and pg_get_constraintdef(oid) like '%rombongan%'
  ) then
    alter table public.payment_checkouts drop constraint if exists payment_checkouts_plan_check;
    alter table public.payment_checkouts add constraint payment_checkouts_plan_check
      check (plan in ('library', 'library_ai', 'ai', 'imtihan', 'rombongan', 'talkhis_1', 'talkhis_3', 'token', 'talkhis_bank'));
  end if;
end $$;

-- Jumlah orang di satu tagihan rombongan (termasuk pembelinya).
alter table public.payment_checkouts add column if not exists seats int check (seats is null or seats between 2 and 10);

-- Satu baris per kursi teman. Hanya server (service role) yang membaca/menulis.
create table if not exists public.group_codes (
  code            text primary key,
  checkout_id     uuid not null references public.payment_checkouts(id) on delete cascade,
  seat_no         int  not null,
  buyer_email     text not null,
  redeemed_by     text,              -- member code penukar
  redeemed_email  text,
  redeemed_at     timestamptz,
  created_at      timestamptz not null default now(),
  unique (checkout_id, seat_no)
);
-- Satu akun hanya bisa menukar satu kode rombongan.
create unique index if not exists group_codes_redeemed_email_idx on public.group_codes (redeemed_email) where redeemed_email is not null;
-- Dibaca setiap kali saldo token diperiksa (ensureGrants).
create index if not exists group_codes_redeemed_by_idx on public.group_codes (redeemed_by) where redeemed_by is not null;

alter table public.group_codes enable row level security;
revoke all on public.group_codes from anon, authenticated;
grant all on public.group_codes to service_role;

notify pgrst, 'reload schema';

-- Hasil yang benar: kolom_seats 1, tabel_kode 1, paket_diizinkan true, terkunci true.
select
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'payment_checkouts' and column_name = 'seats') as kolom_seats,
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'group_codes') as tabel_kode,
  (select pg_get_constraintdef(oid) like '%rombongan%' and pg_get_constraintdef(oid) like '%talkhis_bank%'
     from pg_constraint where conrelid = 'public.payment_checkouts'::regclass and conname = 'payment_checkouts_plan_check') as paket_diizinkan,
  (select relrowsecurity from pg_class where oid = 'public.group_codes'::regclass) as terkunci;
