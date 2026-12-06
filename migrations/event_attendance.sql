-- Daftar hadir workshop (tab Peserta Workshop di admin, mode Check-in). Jalankan sekali di Supabase SQL Editor.
-- Aman dijalankan ulang. Tanpa kolom ini, daftar peserta tetap tampil, hanya check-in yang belum bisa disimpan.
alter table public.event_registrations add column if not exists attended_at timestamptz;
