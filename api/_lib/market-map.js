/* Peta Pasar (Admin → Ringkasan → Peta Pasar): ala "Crossing the Chasm" — pilih SATU angkatan untuk dikuasai dulu.
   Per fakultas × tingkat × banin/banat: jumlah akun (profil belajar), yang sudah membayar, konversi, kelengkapan Bank Soal
   (lembar soal & jumlah tahun), dan apakah jadwal imtihannya sudah ada di pustaka jadwal. Skor kandidat menimbang
   ukuran, konversi, dan kesiapan produk; yang tertinggi = kandidat pasar pertama. */
import { NOT_COUPON } from './talkhis-bank.js';
import { sbConfig, sbHeaders } from './member.js';
import { fetchAnalyticsRows } from './analytics-rows.js';

const LEVELS = ['1', '2', '3', '4', '5'];

/* rows: { profiles: [{member_code, profile}], paidCodes: Set, bank: [{fakultas, tingkat, tahun}], jadwal: [{faculty, level, gender}] } */
export const buildMarketMap = ({ profiles = [], paidCodes = new Set(), bank = [], jadwal = [] }) => {
  const groups = new Map();
  const keyOf = (f, l, g) => `${f}|${l}|${g || '-'}`;
  for (const p of profiles) {
    const pr = p?.profile || {};
    const f = String(pr.faculty || ''), l = String(pr.level || ''), g = pr.gender === 'banin' || pr.gender === 'banat' ? pr.gender : '';
    if (!f || f === 'umum' || !LEVELS.includes(l)) continue;
    const k = keyOf(f, l, g);
    const r = groups.get(k) || { faculty: f, level: l, gender: g, users: 0, paid: 0 };
    r.users++; if (paidCodes.has(p.member_code)) r.paid++;
    groups.set(k, r);
  }
  // Bank Soal per fakultas & tingkat (sama untuk banin/banat).
  const bankBy = new Map();
  for (const b of bank) {
    const k = `${String(b.fakultas || '')}|${String(b.tingkat || '')}`;
    const v = bankBy.get(k) || { sheets: 0, years: new Set() };
    v.sheets++; if (b.tahun) v.years.add(String(b.tahun));
    bankBy.set(k, v);
  }
  const jadwalSet = new Set(jadwal.map(j => keyOf(j.faculty, j.level, j.gender)));
  const rows = [...groups.values()].map(r => {
    const b = bankBy.get(`${r.faculty}|${r.level}`);
    const conv = r.users ? r.paid / r.users : 0;
    const bankYears = b ? b.years.size : 0;
    const hasJadwal = jadwalSet.has(keyOf(r.faculty, r.level, r.gender));
    // Skor kandidat: besar pasar (akun) × daya beli (konversi) × kesiapan produk (bank soal ≥3 tahun, jadwal ada).
    const score = r.users * (0.3 + conv) * (bankYears >= 3 ? 1 : bankYears > 0 ? 0.75 : 0.5) * (hasJadwal ? 1.1 : 1);
    return { ...r, conv: Math.round(conv * 1000) / 10, bankSheets: b ? b.sheets : 0, bankYears, hasJadwal, score: Math.round(score * 10) / 10 };
  }).sort((a, b) => b.score - a.score);
  rows.slice(0, 3).forEach((r, i) => { if (r.users >= 5) r.candidate = i + 1; });
  const total = rows.reduce((s, r) => s + r.users, 0), paid = rows.reduce((s, r) => s + r.paid, 0);
  return { rows, total, paid, unmapped: profiles.length - total };
};

const readAll = async (path) => {
  const { url, key } = sbConfig();
  const res = await fetchAnalyticsRows(path, async (p) => { const r = await fetch(`${url}/rest/v1/${p}`, { headers: sbHeaders(key) }); return r.ok ? r.json() : null; });
  return res.rows || [];
};

export async function marketMap() {
  const [profiles, paid, bank, libRows] = await Promise.all([
    readAll('user_profiles?select=member_code,profile'),
    readAll(`payment_checkouts?status=eq.paid&select=member_code${NOT_COUPON}`),
    readAll('bank_soal?status=eq.approved&select=fakultas,tingkat,tahun'),
    readAll('app_settings?key=like.jadwalLib_*&select=value'),
  ]);
  const jadwal = libRows.map(r => { try { return JSON.parse(r.value)?.slot; } catch { return null; } }).filter(Boolean);
  return buildMarketMap({ profiles, paidCodes: new Set(paid.map(p => p.member_code).filter(Boolean)), bank, jadwal });
}
