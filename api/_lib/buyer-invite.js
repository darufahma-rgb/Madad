/* Ajakan untuk pembeli (src/components/buyer-invite.jsx): pembeli mendapat link Program Mitra sendiri dengan sekali tekan,
   tanpa formulir dan tanpa menunggu persetujuan admin. Barisnya sama dengan mitra biasa (migrations/mitra.sql), jadi harga
   teman, komisi, dan panel admin memakai alur yang sudah ada. Rekening diisi belakangan di #/mitra. */
import { sbConfig, sbHeaders } from './member.js';
import { imtihanPrice } from './payments.js';
import {
  readAffiliateProgram, getAffiliateByMember, commissionAmount, affiliateDiscount, slugFromName, slugAllowed, AFFILIATE_FIELDS_BASE,
} from './affiliates.js';
import { kekeluargaanOf, masihLomba } from '../../src/kompetisi-config.js';
import { hargaUtama } from '../../src/termin.js';

// Tampil di Admin → Mitra pada "Cara mengajak", supaya mudah dibedakan dari pendaftar formulir.
export const BUYER_CHANNEL = 'Pembeli, link langsung aktif dari akunnya';

/* 'new' = boleh mengambil link; 'active' = sudah punya; null = tidak ditawari (belum membeli, program ditutup, pendaftaran lama
   masih diperiksa/ditolak/dinonaktifkan admin, atau peserta Piala selama lombanya berjalan, yang sudah punya link lomba). */
export const inviteState = ({ paid, program, affiliate, now = Date.now() }) => {
  if (!paid || !program?.open) return null;
  if (!affiliate) return 'new';
  return affiliate.status === 'approved' && !masihLomba(affiliate.slug, now) ? 'active' : null;
};

// Percobaan ke-0: nama apa adanya; berikutnya diberi angka acak. Awalan kekeluargaan hanya untuk peserta Piala.
export const slugCandidate = (name, attempt = 0, rand = Math.random) => {
  let base = slugFromName(name);
  if (kekeluargaanOf(base)) base = `teman-${base}`;
  if (attempt === 0 && slugAllowed(base)) return base;
  const short = (base || 'teman').slice(0, 19).replace(/-+$/, '');
  return `${short}-${1000 + Math.floor(rand() * 9000)}`;
};

const view = (state, affiliate, program, base) => (state ? {
  state, slug: affiliate?.slug || null, base,
  discount: affiliateDiscount(affiliate, program), commission: commissionAmount(affiliate, program),
} : null);

const createLink = async (member) => {
  const { url, key } = sbConfig();
  const rows = await fetch(`${url}/rest/v1/members?code=eq.${encodeURIComponent(member.code)}&select=whatsapp&limit=1`, { headers: sbHeaders(key) })
    .then(r => (r.ok ? r.json() : [])).catch(() => []);
  const now = new Date().toISOString();
  const row = {
    member_code: member.code, name: String(member.name || '').trim().slice(0, 60) || 'Teman Talqeeh',
    whatsapp: String(rows?.[0]?.whatsapp || '').replace(/\D/g, ''), payout: '', channel: BUYER_CHANNEL, status: 'approved', approved_at: now,
  };
  for (let i = 0; i < 6; i++) {
    const r = await fetch(`${url}/rest/v1/affiliates?select=${AFFILIATE_FIELDS_BASE}`, {
      method: 'POST', headers: sbHeaders(key, { Prefer: 'return=representation' }), body: JSON.stringify({ ...row, slug: slugCandidate(member.name, i) }),
    });
    if (r.ok) return (await r.json())?.[0] || null;
    if (r.status !== 409) throw new Error(`affiliates ${r.status} ${(await r.text()).slice(0, 160)}`);
    // Bentrok: akun ini sudah punya baris (tombol tertekan dua kali), atau kodenya dipakai orang lain → coba kode berikutnya.
    const mine = await getAffiliateByMember(member.code);
    if (mine) return mine;
  }
  throw new Error('kode link tidak tersedia');
};

export async function buyerInvite(member, { paid, start = false } = {}) {
  if (!paid) return { ok: true, invite: null };
  const [program, base] = await Promise.all([readAffiliateProgram(), imtihanPrice().catch(() => hargaUtama())]);
  let affiliate;
  try { affiliate = await getAffiliateByMember(member.code); }
  catch (err) {
    console.warn('[buyer-invite]', err.message);
    return start ? { ok: false, status: 'error' } : { ok: true, invite: null };
  }
  let state = inviteState({ paid, program, affiliate });
  if (start && state === 'new') {
    try { affiliate = await createLink(member); }
    catch (err) { console.error('[buyer-invite]', err.message); return { ok: false, status: 'error' }; }
    state = inviteState({ paid, program, affiliate });
  }
  return { ok: true, invite: view(state, affiliate, program, base) };
}

/* Rekening komisi, hanya selama masih kosong. Sesudah terisi, perubahan lewat admin seperti mitra lain. */
export async function setPayout(member, raw) {
  const payout = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (payout.length < 8) return { ok: false, error: 'Isi rekening atau e-wallet tujuan (contoh: DANA 0812xxxx a.n. Ahmad).' };
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/affiliates?member_code=eq.${encodeURIComponent(member.code)}&payout=eq.&select=member_code`, {
    method: 'PATCH', headers: sbHeaders(key, { Prefer: 'return=representation' }), body: JSON.stringify({ payout }),
  });
  if (!r.ok) { console.error('[buyer-invite:payout]', r.status); return { ok: false, error: 'Gagal menyimpan. Coba lagi sebentar.' }; }
  return (await r.json())?.length ? { ok: true, payout } : { ok: false, error: 'Rekeningmu sudah terisi. Untuk menggantinya, hubungi admin.' };
}
