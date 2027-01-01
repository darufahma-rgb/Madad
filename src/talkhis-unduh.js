/* Halaman HTML talkhis Bank Talkhis yang siap jadi PDF. Dipakai tombol "Buka halaman cetak" (src/pages/bank-talkhis.jsx) dan
   pembuat PDF siap unduh (scripts/pdf-talkhis.mjs), supaya isi keduanya selalu sama. */
import { talkhisDocHtml } from './talkhis-doc.js';
import { baganDocHtml } from './bagan-doc.js';
import { modelKitab } from './talkhis-cetak.js';

// asal = alamat situs untuk logo & huruf; cetak = langsung buka kotak cetak.
export const dokTalkhis = (item, md, { bagan = false, asal = '', cetak = true } = {}) => (bagan
  ? baganDocHtml(item.maddah, item.title, md, modelKitab(item, md, { asal, bagan: true }), cetak)
  : talkhisDocHtml(`${item.maddah} — ${item.title}`, md, { layout: 'ringkas', color: false, ...modelKitab(item, md, { asal }) }, cetak));
