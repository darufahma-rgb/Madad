-- Catatan percobaan klaim kupon Instagram (api/_lib/offer.js): hasil tiap percobaan beserta alasannya, supaya keluhan
-- "screenshot tidak bisa" bisa ditelusuri di Admin (Member Access → Percobaan kupon IG) tanpa membuka log server.
-- Hanya server (service role) yang membaca/menulis. Jalankan sekali di Supabase SQL Editor; aman diulang.
create table if not exists public.coupon_attempts (
  id          bigint generated always as identity primary key,
  member_code text not null,
  status      text not null,     -- ok | not_profile | wrong_account | not_following | screenshot_used | rate_limited | ai_failed | ...
  detail      text,              -- alasan teknis singkat bila ada (mis. galat model AI)
  seen        text,              -- yang dibaca AI: username dan tombol (untuk keluhan 'sudah follow tapi ditolak')
  created_at  timestamptz not null default now()
);
create index if not exists coupon_attempts_at_idx on public.coupon_attempts (created_at desc);
create index if not exists coupon_attempts_member_idx on public.coupon_attempts (member_code, created_at desc);
alter table public.coupon_attempts enable row level security;
revoke all on public.coupon_attempts from anon, authenticated;
