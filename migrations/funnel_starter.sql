-- Corong "Coba dalam 1 menit" (/mulai): izinkan event 'starter' (detail view | quiz_done | ai_click | ai_created | no_token |
-- upload_click) di funnel_events. Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang. Sebelum dijalankan, event
-- 'starter' ditolak tanpa mengganggu apa pun (pencatatan funnel memang diam kalau gagal), hanya saja angkanya belum terkumpul.
alter table public.funnel_events drop constraint if exists funnel_events_event_check;
alter table public.funnel_events
  add constraint funnel_events_event_check
  check (event in ('visit', 'view_gabung', 'view_join', 'view_ai_partner', 'paywall', 'click_pay', 'arena', 'starter'));
