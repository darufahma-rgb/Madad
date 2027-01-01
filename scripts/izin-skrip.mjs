/* Daftar skrip yang boleh jalan di aplikasi (Content-Security-Policy), dipasang ke index.html saat build.
   Kode titipan dari isian pengguna (<img onerror=…>, <script src="alamat asing">) ditolak browser walau suatu hari ada celah.
   - Skrip di dalam index.html dan di jendela cetak diizinkan lewat sidik isinya, dihitung sendiri saat build.
   - Atribut onclick="…"/onload="…" di HTML TIDAK jalan. Pakai onClick React atau addEventListener.
   - Skrip dari server lain harus didaftarkan di SKRIP_LUAR, sampai ke folder versinya.
   Dipasang sebagai <meta>, bukan header: jendela cetak ikut aturan ini, sedangkan game (/permainan) dan halaman dari api/login.js
   (/kompetisi, /my, …) punya skrip sendiri dan tidak terpengaruh. */
import { createHash } from 'node:crypto';
import { PRINT_SCRIPT } from '../src/talkhis-doc.js';
import { CETAK_SEGERA } from '../src/cetak-segera.js';

export const SKRIP_LUAR = [
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/',
  'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/',
];

// Browser menghitung sidik dari isi dengan baris baru LF, apa pun yang tersimpan di berkas.
const sidik = (isi) => `'sha256-${createHash('sha256').update(isi.replace(/\r\n?/g, '\n')).digest('base64')}'`;
const skripDalam = (html) => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);

export const aturanSkrip = (html) => [
  `script-src 'self' ${[...SKRIP_LUAR, ...new Set([html, PRINT_SCRIPT, CETAK_SEGERA].flatMap(skripDalam).map(sidik))].join(' ')}`,
  "worker-src 'self' blob:",   // pembaca PDF berjalan di worker blob
  "object-src 'none'",
  "base-uri 'none'",
].join('; ');

export const pasangIzin = (html) => {
  const hasil = html.replace(/<meta charset="UTF-8"\s*\/?>/i, (m) => `${m}\n  <meta http-equiv="Content-Security-Policy" content="${aturanSkrip(html)}" />`);
  if (hasil === html) throw new Error('izin-skrip: <meta charset> tidak ditemukan di index.html');
  return hasil;
};

// Harus plugin terakhir: sidiknya dihitung setelah plugin lain selesai menambah skrip ke index.html.
export const pluginIzinSkrip = () => ({
  name: 'izin-skrip', apply: 'build', enforce: 'post',
  transformIndexHtml: { order: 'post', handler: pasangIzin },
});
