-- Toko Talqeeh Boardgame: membuka karakter, kekuatan, dan barang dengan token Talqeeh (api/_lib/game-toko.js).
-- Jalankan sekali di Supabase SQL Editor (sesudah migrations/ai_tokens.sql). Aman dijalankan ulang.
-- Jalankan SEBELUM versi situs yang punya toko dipasang. Tanpa ini toko tidak muncul untuk member yang sudah masuk (gamenya tetap
-- jalan), sedangkan tamu tetap melihat daftar harganya.

-- Yang dibeli dicatat di buku token yang sudah ada: reason 'spend:boardgame', ref 'game:<jenis>:<kode>'. Indeks unik
-- (member_code, ref) menjaga satu barang tidak terbeli dua kali.
-- Saldo dicek, barang dicatat, dan token dipotong dalam satu transaksi: semuanya terjadi, atau tidak sama sekali.
-- Mengembalikan { hasil, saldo }; hasil: 'ok' | 'owned' (sudah punya, tidak dipotong) | 'no_tokens' | 'no_member'.
create or replace function public.buy_game_item(p_code text, p_item text, p_price integer)
returns table (hasil text, saldo integer) language plpgsql security definer set search_path = public as $$
declare v_saldo integer; v_ref text := 'game:' || p_item;
begin
  if p_price is null or p_price <= 0 or p_item is null or p_item !~ '^(karakter|kekuatan|barang):[a-z]{2,20}$' then
    raise exception 'pembelian tidak sah';
  end if;
  -- Baris member dikunci, jadi dua pembelian atau pemakaian AI yang bersamaan diproses bergantian.
  select m.ai_tokens into v_saldo from members m where m.code = p_code and m.status = 'active' for update;
  if not found then
    return query select 'no_member'::text, 0; return;
  end if;
  if exists (select 1 from ai_token_ledger l where l.member_code = p_code and l.ref = v_ref) then
    return query select 'owned'::text, v_saldo; return;
  end if;
  if v_saldo < p_price then
    return query select 'no_tokens'::text, v_saldo; return;
  end if;
  insert into ai_token_ledger (member_code, delta, reason, ref) values (p_code, -p_price, 'spend:boardgame', v_ref);
  update members m set ai_tokens = m.ai_tokens - p_price where m.code = p_code;
  return query select 'ok'::text, v_saldo - p_price;
end $$;

-- Hanya server (service role) yang boleh memanggilnya.
revoke all on function public.buy_game_item(text, text, integer) from public, anon, authenticated;
grant execute on function public.buy_game_item(text, text, integer) to service_role;

-- Tanda bahwa tokonya boleh dibuka. Ganti nilainya jadi 'off' untuk menutup toko; yang sudah dibeli tetap dimiliki.
insert into public.app_settings (key, value) values ('gameToko', 'on') on conflict (key) do nothing;

notify pgrst, 'reload schema';
