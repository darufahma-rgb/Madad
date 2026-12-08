-- Pengaturan per mitra (Admin → Mitra): komisi tetap dalam rupiah dan potongan khusus untuk pembeli.
-- Kosong = ikut pengaturan program (komisi persen & potongan bawaan). Aman dijalankan ulang.
alter table public.affiliates add column if not exists commission_amount integer
  check (commission_amount is null or (commission_amount between 0 and 200000));
alter table public.affiliates add column if not exists buyer_discount integer
  check (buyer_discount is null or (buyer_discount between 0 and 100000));
