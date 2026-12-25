-- Mengembalikan jatah "buat materi" yang terpotong oleh percobaan yang gagal disimpan (7–25 Desember 2026).
-- Penyebabnya karakter rusak dari PDF, sudah diperbaiki di api/_lib/db-text.js.
--
-- Jalankan sekali di Supabase → SQL Editor. Aman diulang: kegagalan yang sudah dihitung ditandai di ai_failures,
-- jadi jatahnya tidak dikembalikan dua kali. Hasilnya: siapa saja yang jatahnya kembali dan berapa.

with gagal as (
  update public.ai_failures
     set message = message || ' (jatah dikembalikan)'
   where kind in ('create', 'create-batch')
     and message = 'Gagal menyimpan materi (400)'
  returning member_code, day
),
hitung as (
  -- Tidak pernah lebih dari yang tercatat terpakai di hari itu.
  select u.member_code, u.day, least(u.count, count(*)::int) as n
    from gagal g
    join public.ai_usage u on u.member_code = g.member_code and u.day = g.day and u.kind = 'create'
   group by u.member_code, u.day, u.count
),
kembali as (
  update public.ai_usage u
     set count = u.count - h.n
    from hitung h
   where u.member_code = h.member_code and u.day = h.day and u.kind = 'create'
  returning u.member_code, h.n
)
select k.member_code as kode, m.name as nama, sum(k.n)::int as jatah_dikembalikan
  from kembali k
  left join public.members m on m.code = k.member_code
 group by k.member_code, m.name
 order by jatah_dikembalikan desc;
