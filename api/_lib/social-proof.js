/* Bukti sosial dengan angka asli (halaman Gabung, Mode Imtihan, promo): berapa akun Talqeeh, berapa mahasiswa satu fakultas
   & tingkat yang memakainya (dari profil belajar), dan berapa pembelian paket dalam 30 hari. Dihitung dengan count=exact
   Supabase dan disimpan 10 menit di memori. Ditampilkan hanya kalau angkanya cukup besar (diputuskan di browser). */
import { sbConfig, sbHeaders } from './member.js';

const TTL = 10 * 60e3;
const cache = new Map();   // kunci → { at, value }

const countOf = async (path) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key, { Prefer: 'count=exact', Range: '0-0' }) });
  if (!r.ok && r.status !== 206) return null;
  const m = String(r.headers.get('content-range') || '').match(/\/(\d+)$/);
  return m ? Number(m[1]) : null;
};
const cached = async (k, fn) => {
  const hit = cache.get(k);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = await fn().catch(() => null);
  cache.set(k, { at: Date.now(), value });
  return value;
};

const ID_RE = /^[a-z][a-z_-]{1,29}$/;
export async function socialProof(body = {}) {
  const faculty = ID_RE.test(String(body.faculty || '')) ? body.faculty : '';
  const level = /^[1-5]$/.test(String(body.level || '')) ? String(body.level) : '';
  const since = new Date(Date.now() - 30 * 86400e3).toISOString();
  const [members, buyers30, cohort] = await Promise.all([
    cached('members', () => countOf('members?status=eq.active&select=code')),
    cached('buyers30', () => countOf(`payment_checkouts?status=eq.paid&plan=in.(imtihan,rombongan,token)&paid_at=gte.${since.slice(0, 10)}&select=id`)),
    faculty && level ? cached(`cohort:${faculty}:${level}`, () => countOf(`user_profiles?profile->>faculty=eq.${faculty}&profile->>level=eq.${level}&select=member_code`)) : null,
  ]);
  return { ok: true, members, buyers30, cohort, faculty, level };
}
