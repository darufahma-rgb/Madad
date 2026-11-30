/* Majelis Waris — hitungan berbayar token.
   Fitur ini hanya bisa dipakai dengan token: hitungan dijalankan di server (mesin rumus src/mawaris-engine.js, bukan AI)
   dan tiap hitungan memotong MAWARIS_TOKENS dari saldo akun. Mesin hitung tidak ikut dikirim ke browser, jadi tidak
   bisa dipakai tanpa lewat sini. Kasus yang belum didukung (mis. kakek bersama saudara) dan susunan kosong tidak dipotong. */
import { hitungWaris } from '../../src/mawaris-engine.js';
import { tokensOn, tokenState, chargeTokens, ensureGrants } from './tokens.js';

export const MAWARIS_TOKENS = 100;

/* deps (untuk tes): { tokensOn, tokenState, chargeTokens, ensureGrants }.
   Kembalian: { ok: true, result, alt?, cost, balance } atau { ok: false, status: 'no_member' | 'no_tokens' | 'unavailable', cost, balance? }.
   alt = hasil dengan aturan sisa yang satunya (radd/baitul mal), dikirim sekaligus supaya menggantinya tidak dipotong lagi. */
export async function hitungBerbayar(member, body, deps = { tokensOn, tokenState, chargeTokens, ensureGrants }) {
  const cost = MAWARIS_TOKENS;
  if (!member?.code || member.status !== 'active') return { ok: false, status: 'no_member', cost };
  const input = { deceased: body?.deceased === 'f' ? 'f' : 'm', heirs: body?.heirs && typeof body.heirs === 'object' ? body.heirs : {}, sisa: body?.sisa === 'baitulmal' ? 'baitulmal' : 'radd' };
  const result = hitungWaris(input);
  const free = !result.supported || !result.rows.length;

  if (!(await deps.tokensOn())) return { ok: false, status: 'unavailable', cost };
  await deps.ensureGrants(member.code);
  const state = await deps.tokenState(member.code);
  if (!state) return { ok: false, status: 'unavailable', cost };
  if (free) return { ok: true, result, cost: 0, balance: state.balance };
  if (state.balance < cost) return { ok: false, status: 'no_tokens', cost, balance: Math.max(0, state.balance) };

  const after = await deps.chargeTokens(member.code, cost, 'spend:mawaris');
  // Potongan gagal dicatat → hasil tidak diberikan, supaya fitur tidak bisa dipakai gratis saat database bermasalah.
  if (!after) return { ok: false, status: 'unavailable', cost };
  const alt = result.sisaApplies ? hitungWaris({ ...input, sisa: input.sisa === 'radd' ? 'baitulmal' : 'radd' }) : null;
  return { ok: true, result, ...(alt ? { alt } : {}), cost, balance: Math.max(0, after.balance) };
}
