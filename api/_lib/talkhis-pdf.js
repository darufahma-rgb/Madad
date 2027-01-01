/* PDF talkhis yang siap diunduh (Supabase Storage, bucket privat). Dibuat oleh scripts/pdf-talkhis.mjs.
   Nama berkasnya memuat sidik isi talkhis: begitu admin mengubah isi atau judulnya, berkas lama tidak dipakai lagi dan pembaca
   diarahkan ke halaman cetak sampai skrip itu dijalankan ulang. */
import { createHash } from 'node:crypto';
import { sbConfig } from './member.js';

export const PDF_BUCKET = 'talkhis-pdf';
const LINK_SECONDS = 300;
// Semua yang tercetak di PDF. Harga dan status tidak ikut, jadi mengubahnya tidak membuang PDF.
const TERCETAK = ['slug', 'title', 'maddah', 'fakultas', 'tingkat', 'kitab', 'tahun', 'fashl', 'halaman'];

export const pdfPath = (row, bagan = false) => {
  const isi = JSON.stringify([...TERCETAK.map(k => row[k] ?? null), String((bagan ? row.bagan_md : row.body_md) || '')]);
  return `${row.slug}/${bagan ? 'bagan' : 'lengkap'}-${createHash('sha256').update(isi).digest('hex').slice(0, 16)}.pdf`;
};
export const pdfName = (row, bagan = false) =>
  `${`Talkhis ${row.maddah}`.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100)}${bagan ? ' (bagan)' : ''} - Talqeeh.pdf`;

// Tautan unduh yang berlaku 5 menit, atau null kalau PDF untuk isi yang sekarang belum dibuat.
export async function pdfLink(row, bagan = false) {
  if (bagan && !String(row.bagan_md || '').trim()) return null;
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/storage/v1/object/sign/${PDF_BUCKET}/${pdfPath(row, bagan)}`, {
    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: LINK_SECONDS }),
  }).catch(() => null);
  const d = r?.ok ? await r.json().catch(() => null) : null;
  if (!d?.signedURL) return null;
  return `${url}/storage/v1${d.signedURL}&download=${encodeURIComponent(pdfName(row, bagan))}`;
}
