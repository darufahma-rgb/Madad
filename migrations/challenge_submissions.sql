-- Challenge upload story/reels Talqeeh (halaman /challenge). Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
-- Peserta mengirim bukti → admin memeriksa di Instagram → disetujui: token hadiah diberikan sekali per akun.
create table if not exists challenge_submissions (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null,
  member_code   text not null,
  email         text,
  name          text,
  ig_username   text not null,
  kind          text not null check (kind in ('story', 'reels')),
  link          text,
  note          text,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reject_reason text,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists challenge_submissions_slug_status on challenge_submissions (slug, status, created_at desc);
create index if not exists challenge_submissions_member on challenge_submissions (member_code, slug);
alter table challenge_submissions enable row level security;
