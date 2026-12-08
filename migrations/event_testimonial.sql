-- Testimoni peserta workshop (pop-up setelah acara, bonus token sekali). Jalankan sekali di Supabase SQL Editor.
-- Aman dijalankan ulang. Tanpa kolom ini pop-up testimoni tidak muncul.
alter table public.event_registrations add column if not exists testimonial text;
alter table public.event_registrations add column if not exists testimonial_rating smallint;
alter table public.event_registrations add column if not exists testimonial_public boolean not null default false;
alter table public.event_registrations add column if not exists testimonial_at timestamptz;
