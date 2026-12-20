-- Rating kepuasan (bintang 1-5) dan aspirasi pengguna (server api/_lib/ratings.js, Admin > Kepuasan & Aspirasi).
-- Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
-- Sebelum dijalankan, pop-up rating tidak muncul.
create table if not exists public.user_ratings (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  member_code text not null,
  rating      smallint not null check (rating between 1 and 5),
  aspirasi    text check (char_length(aspirasi) <= 1500)
);
create index if not exists user_ratings_member_idx on public.user_ratings (member_code, id desc);
-- Hanya server (service role) yang membaca/menulis: RLS aktif tanpa policy.
alter table public.user_ratings enable row level security;
revoke all on public.user_ratings from anon, authenticated;

notify pgrst, 'reload schema';
