/* Toko Talqeeh Boardgame: membuka karakter, kekuatan, dan barang dengan token Talqeeh (migrations/boardgame_toko.sql).
   Harga dan yang dijual ada di src/monopoli-harga.js. Browser ikut mengirim harga yang ia tampilkan; kalau berbeda dengan harga di
   sini, pembeliannya ditolak, jadi tidak ada yang membayar angka yang tidak ia lihat.
   Potong saldo dan catat barang terjadi di satu fungsi database (buy_game_item). Membeli lagi barang yang sudah dimiliki tidak
   memotong apa pun, jadi aman diulang kalau jawaban pertamanya tidak sampai ke browser. */
import { sbConfig, sbHeaders } from './member.js';
import { readSettings } from './settings.js';
import { tokensOn, tokenState, ensureGrants, GAME_SHOP_REASON } from './tokens.js';
import { hargaToko, kunciToko } from '../../src/monopoli-harga.js';

const bawaan = {
  buka: async () => (await tokensOn()) && (await readSettings(['gameToko'])).gameToko === 'on',
  siapkan: (kode) => ensureGrants(kode),
  saldo: tokenState,
  // Daftar milik akun, ['karakter:thalib', ...]; null kalau tidak terbaca.
  punya: async (kode) => {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/ai_token_ledger?member_code=eq.${encodeURIComponent(kode)}&reason=eq.${GAME_SHOP_REASON}&select=ref&limit=200`, { headers: sbHeaders(key) });
    if (!r.ok) return null;
    return (await r.json()).map(x => String(x.ref || '')).filter(x => x.startsWith('game:')).map(x => x.slice(5));
  },
  beli: async (kode, barang, harga) => {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/rpc/buy_game_item`, { method: 'POST', headers: sbHeaders(key), body: JSON.stringify({ p_code: kode, p_item: barang, p_price: harga }) });
    if (!r.ok) throw new Error(`buy_game_item ${r.status}: ${(await r.text().catch(() => '')).slice(0, 160)}`);
    return (await r.json())?.[0] || null;
  },
};

/* body: { op: 'lihat' } atau { op: 'beli', jenis, kode, harga }.
   Kembalian: { ok: true, akun, saldo, punya } (lihat), { ok: true, akun, saldo, barang, sudah } (beli), atau
   { ok: false, status: 'no_member' | 'unavailable' | 'tidak_sah' | 'harga_beda' | 'no_tokens', saldo?, harga? }. */
export async function gameToko(member, body, deps = bawaan) {
  if (!member?.code || member.status !== 'active') return { ok: false, status: 'no_member' };
  const akun = member.code, op = body?.op;
  if (op !== 'lihat' && op !== 'beli') return { ok: false, status: 'tidak_sah' };
  if (!(await deps.buka())) return { ok: false, status: 'unavailable' };

  if (op === 'lihat') {
    await deps.siapkan(akun);
    const [state, punya] = await Promise.all([deps.saldo(akun), deps.punya(akun)]);
    return state && punya ? { ok: true, akun, saldo: Math.max(0, state.balance), punya } : { ok: false, status: 'unavailable' };
  }

  const harga = hargaToko(body.jenis, body.kode);
  if (harga == null) return { ok: false, status: 'tidak_sah' };
  if (body.harga !== harga) return { ok: false, status: 'harga_beda', harga };
  await deps.siapkan(akun);
  const barang = kunciToko(body.jenis, body.kode), r = await deps.beli(akun, barang, harga), saldo = Math.max(0, Number(r?.saldo) || 0);
  if (r?.hasil === 'ok' || r?.hasil === 'owned') return { ok: true, akun, saldo, barang, sudah: r.hasil === 'owned' };
  return { ok: false, status: ['no_tokens', 'no_member'].includes(r?.hasil) ? r.hasil : 'unavailable', saldo };
}
