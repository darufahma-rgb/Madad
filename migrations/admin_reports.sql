-- Laporan admin tambahan: kegagalan AI dan catatan keluhan.
-- Jalankan sekali di Supabase SQL Editor; aman diulang. Hanya server (service role) yang membaca/menulis.

-- 1. Kegagalan AI: panggilan yang gagal/ditolak (timeout, model, hasil ditolak pemeriksaan mutu, OCR tak terbaca, ...).
create table if not exists public.ai_failures (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  day         date not null default current_date,
  member_code text,
  kind        text not null,          -- jenis biaya: chat | generate | ocr | analyze | talkhis | ...
  detail      text,                   -- op/mode
  reason      text not null,          -- kelas alasan: timeout | model | kuota | mutu_ditolak | ocr_kosong | ocr_berulang | lainnya
  message     text                    -- pesan teknis singkat (untuk dibaca admin)
);
create index if not exists ai_failures_day_idx on public.ai_failures (day);
create index if not exists ai_failures_kind_idx on public.ai_failures (kind, day);
alter table public.ai_failures enable row level security;
revoke all on public.ai_failures from anon, authenticated;

-- 2. Keluhan/masalah yang dilaporkan pengguna (biasanya lewat WhatsApp), dicatat admin.
create table if not exists public.member_issues (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  member_code text,
  contact     text,                   -- email/WA/nama bila belum ketemu anggotanya
  category    text not null,          -- pdf_ocr | talkhis | token_bayar | kupon_ig | tampilan | jawaban_ai | lainnya
  note        text not null,
  status      text not null default 'open' check (status in ('open', 'resolved'))
);
create index if not exists member_issues_status_idx on public.member_issues (status, created_at desc);
alter table public.member_issues enable row level security;
revoke all on public.member_issues from anon, authenticated;
