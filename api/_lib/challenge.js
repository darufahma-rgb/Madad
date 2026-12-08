/* Challenge upload story/reels Talqeeh → token hadiah.
   Posting Instagram tidak bisa diperiksa otomatis, jadi tiap kiriman diperiksa admin (Admin → Challenge) sebelum token
   diberikan. Satu hadiah per akun per challenge (ref unik di ai_token_ledger), alasan 'free' supaya akun tetap dihitung
   pemakai token gratis (mis. batas baca halaman scan). Tabel: migrations/challenge_submissions.sql. */
import { sbConfig, sbHeaders } from './member.js';
import { tokensOn, grantTokens } from './tokens.js';

export const CHALLENGE = {
  slug: 'story-reels-des-2026',
  tokens: 25000,
  handle: '@talqeeh',
  open: true,
};
const ref = () => `challenge:${CHALLENGE.slug}`;
const FIELDS = 'id,slug,member_code,email,name,ig_username,kind,link,note,status,reject_reason,reviewed_at,created_at';

const sb = () => { const { url, key } = sbConfig(); return { url, h: (x) => sbHeaders(key, x) }; };
async function select(q) {
  const { url, h } = sb();
  if (!url) return null;
  const r = await fetch(`${url}/rest/v1/challenge_submissions?${q}`, { headers: h() }).catch(() => null);
  if (!r || !r.ok) return null;
  return r.json().catch(() => null);
}

export const cleanUsername = (v) => String(v || '').trim().replace(/^@+/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').toLowerCase();
export const validUsername = (u) => /^[a-z0-9._]{1,30}$/.test(u);
export const validLink = (l) => !l || /^https:\/\/(www\.)?instagram\.com\/(reel|reels|p|stories)\/[A-Za-z0-9._/-]+/i.test(l);

// Kiriman terakhir akun ini untuk challenge yang berjalan. ready=false → tabel belum ada.
export async function myChallenge(member) {
  if (!member?.code) return { ok: false, status: 'no_member' };
  const rows = await select(`slug=eq.${CHALLENGE.slug}&member_code=eq.${encodeURIComponent(member.code)}&order=created_at.desc&limit=1&select=${FIELDS}`);
  if (rows === null) return { ok: true, ready: false, challenge: CHALLENGE };
  return { ok: true, ready: true, challenge: CHALLENGE, submission: rows[0] || null };
}

export async function submitChallenge(member, body) {
  if (!member?.code || member.status !== 'active') return { ok: false, error: 'Masuk dulu dengan akun Talqeeh.' };
  if (!CHALLENGE.open) return { ok: false, error: 'Challenge ini sudah ditutup.' };
  const ig = cleanUsername(body?.ig_username);
  const kind = body?.kind === 'reels' ? 'reels' : 'story';
  const link = String(body?.link || '').trim().slice(0, 300);
  const note = String(body?.note || '').trim().slice(0, 300);
  if (!validUsername(ig)) return { ok: false, error: 'Isi username Instagram yang benar (tanpa spasi).' };
  if (kind === 'reels' && !link) return { ok: false, error: 'Untuk reels, tempel link reels-nya.' };
  if (!validLink(link)) return { ok: false, error: 'Link harus link Instagram (instagram.com/reel/… atau instagram.com/stories/…).' };
  const mine = await myChallenge(member);
  if (!mine.ready) return { ok: false, error: 'Challenge belum aktif. Coba lagi nanti.' };
  const last = mine.submission;
  if (last && last.status === 'approved') return { ok: false, error: 'Kamu sudah menerima hadiah challenge ini.' };
  if (last && last.status === 'pending') return { ok: false, error: 'Kirimanmu sedang diperiksa admin. Tunggu sebentar, ya.' };
  // Satu username Instagram tidak boleh dipakai banyak akun untuk mengklaim.
  const usedBy = await select(`slug=eq.${CHALLENGE.slug}&ig_username=eq.${encodeURIComponent(ig)}&member_code=neq.${encodeURIComponent(member.code)}&status=in.(pending,approved)&select=id&limit=1`);
  if (usedBy && usedBy.length) return { ok: false, error: 'Username Instagram ini sudah dipakai akun lain untuk challenge ini.' };
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/challenge_submissions?select=${FIELDS}`, {
    method: 'POST', headers: h({ Prefer: 'return=representation' }),
    body: JSON.stringify({ slug: CHALLENGE.slug, member_code: member.code, email: member.email || null, name: member.name || null, ig_username: ig, kind, link: link || null, note: note || null }),
  }).catch(() => null);
  if (!r || !r.ok) return { ok: false, error: 'Gagal mengirim. Coba lagi.' };
  return { ok: true, submission: (await r.json().catch(() => []))?.[0] || null };
}

// Admin
export async function listChallenge(status = 'pending') {
  const s = ['pending', 'approved', 'rejected'].includes(status) ? `&status=eq.${status}` : '';
  const rows = await select(`slug=eq.${CHALLENGE.slug}${s}&order=created_at.${status === 'pending' ? 'asc' : 'desc'}&limit=500&select=${FIELDS}`);
  if (rows === null) return { ready: false, rows: [], challenge: CHALLENGE };
  const counts = await select(`slug=eq.${CHALLENGE.slug}&select=status`);
  const by = (k) => (counts || []).filter(x => x.status === k).length;
  return { ready: true, rows, challenge: CHALLENGE, counts: { pending: by('pending'), approved: by('approved'), rejected: by('rejected') } };
}

export async function reviewChallenge(id, approve, reason) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return { ok: false, error: 'Permintaan tidak valid' };
  const rows = await select(`id=eq.${id}&select=${FIELDS}&limit=1`);
  const row = rows?.[0];
  if (!row) return { ok: false, error: 'Kiriman tidak ditemukan' };
  if (row.status !== 'pending') return { ok: false, error: 'Kiriman ini sudah diperiksa.' };
  let granted = 0;
  if (approve) {
    if (!(await tokensOn())) return { ok: false, error: 'Model token belum aktif.' };
    const st = await grantTokens(row.member_code, CHALLENGE.tokens, 'free', ref());
    if (!st) return { ok: false, error: 'Gagal memberi token. Coba lagi.' };
    granted = CHALLENGE.tokens;
  }
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/challenge_submissions?id=eq.${encodeURIComponent(id)}&status=eq.pending&select=${FIELDS}`, {
    method: 'PATCH', headers: h({ Prefer: 'return=representation' }),
    body: JSON.stringify({ status: approve ? 'approved' : 'rejected', reject_reason: approve ? null : String(reason || '').slice(0, 200) || null, reviewed_at: new Date().toISOString() }),
  }).catch(() => null);
  if (!r || !r.ok) return { ok: false, error: 'Gagal menyimpan hasil pemeriksaan.' };
  return { ok: true, granted, row: (await r.json().catch(() => []))?.[0] };
}
