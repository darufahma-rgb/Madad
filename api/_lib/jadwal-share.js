/* Jadwal angkatan (Mode Imtihan): satu orang memotret jadwal imtihan, lalu membagikan tautan talqeeh.id/jadwal/<KODE>.
   Teman seangkatan yang membuka tautan itu langsung mendapat jadwal yang sama untuk rencananya sendiri.
   Disimpan di app_settings (key jadwal_<KODE>) supaya tidak perlu tabel baru. Hanya nama maddah, tanggal, jenis ujian,
   dan judul angkatan yang disimpan; materi & centangan pemiliknya tidak ikut. Kalau pembuatnya mitra aktif, kode mitranya
   ikut di tautan (pembeli lewat jadwal itu tercatat ke mitra). */
import crypto from 'crypto';
import { sbConfig, sbHeaders } from './member.js';
import { getAffiliateByMember } from './affiliates.js';
import { cleanExams } from '../../src/imtihan-plan.js';

export const JADWAL_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;   // tanpa I, O, 0, 1 supaya tidak tertukar saat diketik
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.randomBytes(6), b => ALPHA[b % ALPHA.length]).join('');
const keyOf = (code) => `jadwal_${code}`;

// Isi yang disimpan/dibagikan: tanpa materi AI Partner & Bank Soal pemiliknya.
export const shareable = (body) => ({
  title: String(body?.title || '').replace(/\s+/g, ' ').trim().slice(0, 80),
  exams: cleanExams(body?.exams).filter(e => e.date).map(({ maddah, date, kind }) => ({ maddah, date, kind })).slice(0, 20),
});

export async function readJadwal(code) {
  const c = String(code || '').toUpperCase();
  if (!JADWAL_CODE_RE.test(c)) return null;
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/app_settings?select=value&key=eq.${keyOf(c)}`, { headers: sbHeaders(key) });
  if (!r.ok) return null;
  try { const v = JSON.parse((await r.json())?.[0]?.value || 'null'); return v ? { code: c, ...v } : null; } catch { return null; }
}

export async function createJadwal(member, body) {
  const data = shareable(body);
  if (!data.exams.length) return { ok: false, error: 'Isi minimal satu mata kuliah dengan tanggal.' };
  const aff = await getAffiliateByMember(member.code).catch(() => null);
  const record = { ...data, ref: aff?.status === 'approved' ? aff.slug : '', by: member.code, at: new Date().toISOString() };
  const { url, key } = sbConfig();
  for (let i = 0; i < 4; i++) {
    const code = newCode();
    // ignore-duplicates: kode yang (sangat jarang) sudah dipakai tidak ditimpa; dicek ulang dengan membacanya kembali.
    const r = await fetch(`${url}/rest/v1/app_settings?on_conflict=key`, {
      method: 'POST', headers: sbHeaders(key, { Prefer: 'resolution=ignore-duplicates,return=representation' }),
      body: JSON.stringify([{ key: keyOf(code), value: JSON.stringify(record) }]),
    });
    if (!r.ok) return { ok: false, error: 'Jadwal belum bisa dibagikan. Coba lagi sebentar.' };
    const rows = await r.json().catch(() => []);
    if (Array.isArray(rows) && rows.length) return { ok: true, code, ref: record.ref };
  }
  return { ok: false, error: 'Jadwal belum bisa dibagikan. Coba lagi sebentar.' };
}

// Tampilan publik: tanpa kode pembuat.
export const publicJadwal = (j) => (j ? { code: j.code, title: j.title || '', exams: j.exams || [], ref: j.ref || '' } : null);
