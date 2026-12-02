/* Komunitas Talqeeh (grup WhatsApp) + token hadiah untuk yang bergabung.
   Bergabung di grup WhatsApp tidak bisa diperiksa dari sistem, jadi klaim memakai pagar:
   - wajib mengisi nomor WhatsApp (tersimpan di akun, jadi admin bisa mencocokkan dengan daftar anggota grup);
   - satu kali per akun dan satu kali per nomor;
   - batas total klaim per hari.
   Token dicatat dengan alasan 'free' supaya akun ini tetap dihitung akun gratis (mis. jatah coba Majelis Waris). */
import { sbConfig, sbHeaders, consumeQuota } from './member.js';
import { tokensOn, grantTokens } from './tokens.js';
import { normalizeWa } from './whatsapp.js';

export const COMMUNITY = {
  link: 'https://chat.whatsapp.com/HmHrfYDrDoqEPXDdb6VDjq',
  tokens: 5000,
  dailyCap: 150,
  ref: 'community:join',
};

const get = async (path) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) });
  if (!r.ok) throw new Error(`${path.split('?')[0]} ${r.status}`);
  return r.json();
};

const realDeps = {
  tokensOn,
  claimed: async (code) => (await get(`ai_token_ledger?member_code=eq.${encodeURIComponent(code)}&ref=eq.${COMMUNITY.ref}&select=id&limit=1`)).length > 0,
  whatsappOf: async (code) => String((await get(`members?code=eq.${encodeURIComponent(code)}&select=whatsapp&limit=1`))?.[0]?.whatsapp || '').trim(),
  saveWhatsapp: async (code, wa) => {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/members?code=eq.${encodeURIComponent(code)}`, { method: 'PATCH', headers: sbHeaders(key, { Prefer: 'return=minimal' }), body: JSON.stringify({ whatsapp: wa }) });
    return r.ok;
  },
  // Nomor ini sudah dipakai akun LAIN yang sudah mengklaim?
  numberUsedByOther: async (code, wa) => {
    const others = (await get(`members?whatsapp=eq.${encodeURIComponent(wa)}&code=neq.${encodeURIComponent(code)}&select=code&limit=20`)).map(m => m.code);
    if (!others.length) return false;
    const list = others.map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
    return (await get(`ai_token_ledger?ref=eq.${COMMUNITY.ref}&member_code=in.(${list})&select=id&limit=1`)).length > 0;
  },
  underCap: () => consumeQuota('TOKEN-COMMUNITY', 'community_grant', COMMUNITY.dailyCap),
  grant: (code) => grantTokens(code, COMMUNITY.tokens, 'free', COMMUNITY.ref),
};

/* Status untuk pop-up: { ok, claimed, hasWhatsapp, link, tokens }. claimed = true juga bila model token tidak berlaku
   (tidak ada hadiah yang bisa diberikan, jadi pop-up tidak tampil). */
export async function communityStatus(member, deps = realDeps) {
  if (!member?.code || member.status !== 'active') return { ok: false, status: 'no_member' };
  if (!(await deps.tokensOn())) return { ok: true, claimed: true, hasWhatsapp: false, link: COMMUNITY.link, tokens: 0 };
  const [claimed, wa] = await Promise.all([deps.claimed(member.code), deps.whatsappOf(member.code)]);
  return { ok: true, claimed, hasWhatsapp: !!wa, link: COMMUNITY.link, tokens: COMMUNITY.tokens };
}

/* Klaim token. status: ok | already | invalid | number_used | cap | unavailable | no_member */
export async function claimCommunity(member, whatsapp, deps = realDeps) {
  if (!member?.code || member.status !== 'active') return { ok: false, status: 'no_member' };
  try {
    if (!(await deps.tokensOn())) return { ok: false, status: 'unavailable' };
    if (await deps.claimed(member.code)) return { ok: true, status: 'already', claimed: true };
    let wa = await deps.whatsappOf(member.code);
    if (!wa) {
      wa = normalizeWa(whatsapp);
      if (!wa) return { ok: false, status: 'invalid' };
    } else if (whatsapp) {
      const fresh = normalizeWa(whatsapp);
      if (fresh) wa = fresh;
    }
    wa = normalizeWa(wa) || wa;
    if (await deps.numberUsedByOther(member.code, wa)) return { ok: false, status: 'number_used' };
    if (!(await deps.underCap())) return { ok: false, status: 'cap' };
    if (!(await deps.saveWhatsapp(member.code, wa))) return { ok: false, status: 'unavailable' };
    const st = await deps.grant(member.code);
    if (!st || st.missing) return { ok: false, status: 'unavailable' };
    return { ok: true, status: 'ok', claimed: true, tokens: COMMUNITY.tokens, balance: st.balance };
  } catch (err) {
    console.warn('[community] klaim gagal:', err.message);
    return { ok: false, status: 'unavailable' };
  }
}
