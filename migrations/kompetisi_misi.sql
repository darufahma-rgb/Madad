-- Misi agen Piala Talqeeh (halaman /kompetisi, server api/_lib/kompetisi.js).
-- Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
-- Sebelum dijalankan, halaman kompetisi tetap berjalan tetapi misinya belum dibuka.

-- Misi share: satu kiriman per agen per hari (tanggal Kairo), diperiksa admin di Admin > Mitra.
create table if not exists public.kompetisi_misi (
  id            uuid primary key default gen_random_uuid(),
  member_code   text not null,
  day           date not null,
  places        jsonb not null default '[]'::jsonb,    -- 5 tempat share yang ditulis agen
  photos        jsonb not null default '[]'::jsonb,    -- path di bucket privat kompetisi-misi
  hashes        text[] not null default '{}',          -- sidik jari screenshot, supaya tidak dikirim dua kali
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reject_reason text,
  submitted_at  timestamptz not null default now(),
  reviewed_at   timestamptz,
  unique (member_code, day)
);
create index if not exists kompetisi_misi_status_idx on public.kompetisi_misi (status, submitted_at);
create index if not exists kompetisi_misi_hashes_idx on public.kompetisi_misi using gin (hashes);
-- Hanya server (service role) yang membaca/menulis: RLS aktif tanpa policy.
alter table public.kompetisi_misi enable row level security;

-- Misi ajak agen: kode member agen yang mengajak pendaftar ini.
alter table public.affiliates add column if not exists invited_by text;

-- Screenshot bisa memuat nama grup dan nomor orang lain, jadi bucket-nya privat (admin memakai tautan sementara).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kompetisi-misi', 'kompetisi-misi', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

notify pgrst, 'reload schema';
