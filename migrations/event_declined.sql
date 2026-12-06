-- Penanda "tidak jadi hadir" di check-in panitia (halaman /panitia). Jalankan sekali di Supabase SQL Editor.
-- Aman dijalankan ulang. Tanpa kolom ini, check-in tetap jalan; hanya penanda tidak jadi yang belum bisa disimpan.
alter table public.event_registrations add column if not exists declined_at timestamptz;
