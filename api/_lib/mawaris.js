/* Majelis Waris — hitungan berbayar token.
   Fitur ini hanya bisa dipakai dengan token: hitungan dijalankan di server (mesin rumus src/mawaris-engine.js, bukan AI)
   dan tiap hitungan memotong MAWARIS_TOKENS dari saldo akun. Mesin hitung tidak ikut dikirim ke browser, jadi tidak
   bisa dipakai tanpa lewat sini. Kasus yang belum didukung (mis. kakek bersama saudara) dan susunan kosong tidak dipotong.
   Token gratis (hadiah akun baru) hanya berlaku untuk SATU hitungan coba. Akun yang belum pernah mendapat token selain
   yang gratis itu harus membeli token untuk hitungan berikutnya, walaupun saldo gratisnya masih ada. */
import { hitungWaris } from '../../src/mawaris-engine.js';
import { tokensOn, tokenState, chargeTokens, ensureGrants, getTokenConfig, DEFAULT_TOKENS } from './tokens.js';
import { sbConfig, sbHeaders } from './member.js';

// Harga bawaan satu hitungan; harga yang berlaku diatur admin (setting aiTokens → fixed.mawaris).
export const MAWARIS_TOKENS = DEFAULT_TOKENS.fixed.mawaris;
const mawarisPrice = async () => (await getTokenConfig().catch(() => null))?.fixed?.mawaris ?? MAWARIS_TOKENS;
export const MAWARIS_FREE_TRIES = 1;

/* Riwayat token akun untuk aturan coba gratis: { paid, used } atau null kalau tidak terbaca.
   paid = pernah menerima token selain token gratis akun baru (beli, konversi paket lama, hadiah member, dari admin).
   used = sudah pernah memakai Majelis Waris. */
export const mawarisHistory = async (code) => {
  try {
    const { url, key } = sbConfig();
    const base = `${url}/rest/v1/ai_token_ledger?member_code=eq.${encodeURIComponent(code)}&select=id&limit=${MAWARIS_FREE_TRIES}`;
    const [paid, used] = await Promise.all([
      fetch(`${base}&delta=gt.0&reason=neq.free`, { headers: sbHeaders(key) }),
      fetch(`${base}&reason=eq.spend:mawaris`, { headers: sbHeaders(key) }),
    ]);
    if (!paid.ok || !used.ok) return null;
    return { paid: (await paid.json()).length > 0, used: (await used.json()).length };
  } catch (err) {
    console.warn('[mawaris] riwayat token gagal dibaca:', err.message);
    return null;
  }
};

/* deps (untuk tes): { tokensOn, tokenState, chargeTokens, ensureGrants, history }.
   Kembalian: { ok: true, result, alt?, cost, balance, trial? } atau
   { ok: false, status: 'no_member' | 'no_tokens' | 'trial_used' | 'unavailable', cost, balance? }. trial = ini hitungan coba gratis.
   alt = hasil dengan aturan sisa yang satunya (radd/baitul mal), dikirim sekaligus supaya menggantinya tidak dipotong lagi. */
export async function hitungBerbayar(member, body, deps = { tokensOn, tokenState, chargeTokens, ensureGrants, history: mawarisHistory, price: mawarisPrice }) {
  const cost = deps.price ? await deps.price() : MAWARIS_TOKENS;
  if (!member?.code || member.status !== 'active') return { ok: false, status: 'no_member', cost };
  const input = { deceased: body?.deceased === 'f' ? 'f' : 'm', heirs: body?.heirs && typeof body.heirs === 'object' ? body.heirs : {}, sisa: body?.sisa === 'baitulmal' ? 'baitulmal' : 'radd' };
  const result = hitungWaris(input);
  const free = !result.supported || !result.rows.length;

  if (!(await deps.tokensOn())) return { ok: false, status: 'unavailable', cost };
  await deps.ensureGrants(member.code);
  const state = await deps.tokenState(member.code);
  if (!state) return { ok: false, status: 'unavailable', cost };
  if (free) return { ok: true, result, cost: 0, balance: state.balance };
  const history = await deps.history(member.code);
  if (!history) return { ok: false, status: 'unavailable', cost };
  const trial = !history.paid;
  if (trial && history.used >= MAWARIS_FREE_TRIES) return { ok: false, status: 'trial_used', cost, balance: Math.max(0, state.balance) };
  if (state.balance < cost) return { ok: false, status: 'no_tokens', cost, balance: Math.max(0, state.balance) };

  const after = await deps.chargeTokens(member.code, cost, 'spend:mawaris');
  // Potongan gagal dicatat → hasil tidak diberikan, supaya fitur tidak bisa dipakai gratis saat database bermasalah.
  if (!after) return { ok: false, status: 'unavailable', cost };
  const alt = result.sisaApplies ? hitungWaris({ ...input, sisa: input.sisa === 'radd' ? 'baitulmal' : 'radd' }) : null;
  return { ok: true, result, ...(alt ? { alt } : {}), cost, balance: Math.max(0, after.balance), ...(trial ? { trial: true } : {}) };
}
