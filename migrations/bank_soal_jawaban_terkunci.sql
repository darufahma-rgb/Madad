-- Kunci jawaban Bank Soal: kolom jawaban & penjelasan tidak lagi bisa dibaca dengan kunci publik (anon key).
-- Setelah ini jawaban hanya keluar lewat /api/bank-soal?action=jawaban, sesudah server memastikan pembacanya member.
-- Jalankan sekali di Supabase SQL Editor, SETELAH versi situs yang memakai jalur baru itu tayang. Aman dijalankan ulang.
-- Soalnya sendiri tetap terbuka untuk umum. Server (service role) tidak terpengaruh.

begin;

-- Mencabut hak di tabel ikut mencabut hak per kolom, lalu kolom yang boleh dibaca umum diberikan lagi satu per satu.
revoke all on public.bank_soal from public, anon, authenticated;
grant select (
  id, maddah_id, maddah_nama, fakultas, tingkat, tahun, fashl,
  soal, arti_soal, status, approved_at
) on public.bank_soal to anon, authenticated;

commit;

notify pgrst, 'reload schema';

-- Hasil yang benar: dua baris, soal_terbaca = true dan tiga kolom lainnya = false.
select r.role,
       has_column_privilege(r.role, 'public.bank_soal', 'soal', 'select')          as soal_terbaca,
       has_column_privilege(r.role, 'public.bank_soal', 'jawaban', 'select')       as jawaban_terbaca,
       has_column_privilege(r.role, 'public.bank_soal', 'penjelasan', 'select')    as penjelasan_terbaca,
       has_column_privilege(r.role, 'public.bank_soal', 'jawaban_draft', 'select') as draf_terbaca
from (values ('anon'), ('authenticated')) as r(role);
