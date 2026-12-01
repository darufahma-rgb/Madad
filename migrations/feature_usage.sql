-- Pemakaian fitur yang TIDAK memanggil AI (Bank Soal, Majelis Waris, Arena, Library, dll.) per anggota.
-- Satu baris per anggota per fitur per hari; 'view' = membuka halamannya, 'use' = benar-benar memakai (mis. menghitung waris).
-- Ditulis hanya oleh server (service role). Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
-- Sebelum dijalankan, pencatatan diam saja (tidak mengganggu pengguna) dan laporan admin menampilkan petunjuk.
create table if not exists public.feature_usage (
  id          bigint generated always as identity primary key,
  day         date not null default current_date,
  member_code text not null,
  feature     text not null,
  kind        text not null default 'view' check (kind in ('view', 'use')),
  created_at  timestamptz not null default now(),
  unique (day, member_code, feature, kind)
);
create index if not exists feature_usage_day_idx on public.feature_usage (day);
create index if not exists feature_usage_feature_idx on public.feature_usage (feature, day);
alter table public.feature_usage enable row level security;
revoke all on public.feature_usage from anon, authenticated;
