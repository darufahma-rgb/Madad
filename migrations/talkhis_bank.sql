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
