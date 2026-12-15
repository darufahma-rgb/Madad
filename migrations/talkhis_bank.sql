-- Bank Talkhis: talkhis muqarrar yang diterbitkan admin untuk dibaca semua pengguna (#/bank-talkhis).
-- Aman diulang. Dibaca & ditulis lewat server saja (api/login.js action talkhis-bank, api/admin-members.js),
-- jadi anon/authenticated tidak diberi akses langsung: isi lengkapnya hanya dikirim ke akun yang sudah masuk.

create table if not exists talkhis_bank (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  title         text not null,
  maddah        text not null,
  fakultas      text not null default 'umum',
  tingkat       smallint check (tingkat between 1 and 6),
  kitab         text,
  tahun         text,                       -- tahun ajaran muqarrar, mis. 2025/2026
  fashl         text check (fashl in ('awwal','tsani')),
  halaman       text,                       -- rentang halaman muqarrar, mis. ص ٣–١٥٤
  body_md       text not null,
  topics        integer not null default 0,
  status        text not null default 'draft' check (status in ('draft','published')),
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists talkhis_bank_status_idx on talkhis_bank (status, published_at desc);
alter table talkhis_bank enable row level security;
revoke all on talkhis_bank from anon, authenticated;

-- Talkhis berbayar: harga per talkhis (rupiah; 0 = gratis untuk semua akun yang masuk). Member berbayar (Paket Imtihan,
-- paket token, Library) membaca semuanya tanpa membeli.
alter table talkhis_bank add column if not exists price integer not null default 20000 check (price between 0 and 1000000);

-- Pembelian satu talkhis memakai tagihan Mayar biasa (plan 'talkhis_bank'); talkhis yang dibeli dicatat di talkhis_id.
-- Daftar plan mengikuti migrations/ai_tokens.sql.
alter table public.payment_checkouts drop constraint if exists payment_checkouts_plan_check;
alter table public.payment_checkouts
  add constraint payment_checkouts_plan_check check (plan in ('library', 'library_ai', 'ai', 'imtihan', 'rombongan', 'talkhis_1', 'talkhis_3', 'token', 'talkhis_bank'));
alter table public.payment_checkouts add column if not exists talkhis_id uuid;
create index if not exists payment_checkouts_talkhis_idx on public.payment_checkouts (talkhis_id, auth_user_id) where talkhis_id is not null;

-- Versi bagan (تلخيص مشجّر, src/bagan-doc.js): opsional, ikut terbuka bersama talkhis lengkapnya (harga yang sama).
alter table talkhis_bank add column if not exists bagan_md text;
