/* Jawaban resmi Bank Soal, khusus member Library (action 'jawaban' di api/bank-soal.js).
   Kolom jawaban & penjelasan tidak bisa dibaca kunci publik (migrations/bank_soal_jawaban_terkunci.sql), jadi satu-satunya
   jalan keluarnya lewat sini, setelah status member dicek di server. Pengunjung dan akun gratis hanya diberi tahu
   nomor mana yang sudah punya jawaban, tanpa isinya. */
import { sbConfig, sbHeaders, requireMember } from './member.js';
import { cleanSoalText } from '../../src/tahriri-utils.js';

const MAKS_ID = 30;
const ID = /^[A-Za-z0-9-]{1,64}$/;

export const bersihIds = (ids) =>
  [...new Set((Array.isArray(ids) ? ids : []).map(x => String(x ?? '')).filter(x => ID.test(x)))].slice(0, MAKS_ID);

const daftar = (v) => (Array.isArray(v) ? v.map(x => (typeof x === 'string' ? x : '')) : []);

const bacaBaris = async (ids, kolom) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/bank_soal?id=in.(${ids.join(',')})&status=eq.approved&select=${kolom}`, { headers: sbHeaders(key) });
  if (!r.ok) throw new Error(`jawaban bank soal ${r.status}`);
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
};

// Isi balasan: member dapat teksnya, yang lain hanya tanda ada/belum per nomor.
export const susunJawaban = (rows, member) => {
  const ada = {}, data = {};
  for (const row of rows) {
    const jawaban = daftar(row.jawaban);
    ada[row.id] = jawaban.map(x => !!x.trim());
    if (member) data[row.id] = { jawaban, penjelasan: daftar(row.penjelasan) };
  }
  return member ? { ada, data } : { ada };
};

export async function handleJawaban(req, res, body) {
  res.setHeader('Cache-Control', 'private, no-store');
  const ids = bersihIds(body?.ids);
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Soal tidak valid' });
  try {
    const akses = await requireMember(req);
    const member = akses.ok && akses.member.tier !== 'free';
    const rows = await bacaBaris(ids, member ? 'id,jawaban,penjelasan' : 'id,jawaban');
    return res.status(200).json({ ok: true, member, masuk: akses.ok || akses.status !== 401, ...susunJawaban(rows, member) });
  } catch (err) {
    console.error('[bank-soal] jawaban:', err.message);
    return res.status(503).json({ ok: false, error: 'Jawaban belum bisa dimuat. Coba lagi sebentar.' });
  }
}

// Jawaban resmi satu nomor, untuk acuan penilaian simulasi tahriri. '' = memang belum ada jawabannya.
export const jawabanResmi = async (rowId, nomor) => {
  const [id] = bersihIds([rowId]);
  if (!id || !Number.isInteger(nomor) || nomor < 0) return '';
  const [row] = await bacaBaris([id], 'id,jawaban');
  return cleanSoalText(daftar(row?.jawaban)[nomor]);
};
