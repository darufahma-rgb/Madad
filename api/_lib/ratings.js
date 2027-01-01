/* Rating kepuasan (1-5) dan aspirasi pengguna (tabel user_ratings, migrations/user_ratings.sql).
   Satu orang boleh mengirim lagi; kiriman lama tetap tersimpan, tetapi rata-rata memakai kiriman TERBARU tiap orang. */
import { sbConfig, sbHeaders } from './member.js';

export const ASPIRASI_MAX = 1500;
export const KIRIM_MAKS = 3;   // per akun dalam 24 jam; batas di api/login.js hanya di memori server
export const MIN_UMUR_AKUN = 2 * 86400e3;   // akun baru belum ditanya: belum sempat memakai
const PAGE = 1000, MAX_ROWS = 50000;

const read = async (path) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) });
  if (r.ok) return r.json();
  if (r.status === 404) return null;   // tabel belum dibuat
  throw new Error(`user_ratings ${r.status}`);
};

// Perlukah pop-up tampil untuk akun ini? Belum pernah mengisi dan akunnya sudah berumur.
export async function ratingStatus(member, now = Date.now()) {
  if (!member?.code || member.status !== 'active') return { ok: true, show: false };
  const code = encodeURIComponent(member.code);
  const rows = await read(`user_ratings?member_code=eq.${code}&select=id&limit=1`);
  if (rows === null) return { ok: true, show: false, reason: 'not_ready' };
  if (rows.length) return { ok: true, show: false, done: true };
  const m = (await read(`members?code=eq.${code}&select=created_at&limit=1`))?.[0];
  return { ok: true, show: !!m?.created_at && now - Date.parse(m.created_at) >= MIN_UMUR_AKUN };
}

export async function submitRating(member, body, now = Date.now()) {
  const rating = Number(body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: 'Pilih bintang 1 sampai 5 dulu, ya.' };
  if (!member?.code || member.status !== 'active') return { ok: false, error: 'Akun belum aktif.' };
  const aspirasi = String(body?.aspirasi || '').trim().slice(0, ASPIRASI_MAX) || null;
  // Gagal menghitung tidak menghalangi orang yang sungguhan mengirim.
  const baru = await read(`user_ratings?member_code=eq.${encodeURIComponent(member.code)}&created_at=gte.${new Date(now - 86400e3).toISOString()}&select=id&limit=${KIRIM_MAKS}`).catch(() => null);
  if (baru?.length >= KIRIM_MAKS) return { ok: false, error: 'Kamu sudah mengirim beberapa kali hari ini. Coba lagi besok, ya.' };
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/user_ratings`, {
    method: 'POST', headers: sbHeaders(key, { Prefer: 'return=minimal' }),
    body: JSON.stringify({ member_code: member.code, rating, aspirasi }),
  });
  if (r.ok) return { ok: true };
  console.error('[rating]', r.status);
  return { ok: false, error: r.status === 404 ? 'Rating belum dibuka. Coba lagi nanti.' : 'Gagal mengirim. Coba lagi.' };
}

// rows: urut dari yang terbaru. Kiriman pertama yang ditemui untuk tiap orang adalah yang terbaru.
export const ringkasRating = (rows) => {
  const seen = new Set(), sebaran = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let jumlah = 0;
  for (const r of rows) {
    if (seen.has(r.member_code)) continue;
    seen.add(r.member_code); sebaran[r.rating] += 1; jumlah += r.rating;
  }
  const orang = seen.size;
  return { orang, rata: orang ? Math.round((jumlah / orang) * 10) / 10 : null, puas: orang ? (sebaran[4] + sebaran[5]) / orang : null, sebaran };
};

// Admin: ringkasan semua orang dan daftar kiriman terbaru (bisa disaring per bintang atau yang beraspirasi saja).
export async function adminRatings({ bintang, aspirasi } = {}) {
  const semua = [];
  for (let offset = 0; offset < MAX_ROWS; offset += PAGE) {
    const rows = await read(`user_ratings?select=member_code,rating&order=id.desc&limit=${PAGE}&offset=${offset}`);
    if (rows === null) return { ready: false };
    semua.push(...rows);
    if (rows.length < PAGE) break;
  }
  const b = Number(bintang);
  const saring = `${Number.isInteger(b) && b >= 1 && b <= 5 ? `&rating=eq.${b}` : ''}${aspirasi ? '&aspirasi=not.is.null' : ''}`;
  const list = (await read(`user_ratings?select=id,created_at,member_code,rating,aspirasi${saring}&order=id.desc&limit=200`)) || [];
  const codes = [...new Set(list.map(r => r.member_code))], nama = {};
  for (let i = 0; i < codes.length; i += 80) {
    const isi = codes.slice(i, i + 80).map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
    for (const m of (await read(`members?code=in.(${encodeURIComponent(isi)})&select=code,name,email`)) || []) nama[m.code] = m;
  }
  return { ready: true, ringkas: ringkasRating(semua),
    list: list.map(r => ({ id: r.id, at: r.created_at, rating: r.rating, aspirasi: r.aspirasi || '', name: nama[r.member_code]?.name || '', email: nama[r.member_code]?.email || r.member_code })) };
}
