/* Teks PDF dari font tanpa peta Unicode sering keluar sebagai campuran huruf Latin beraksen dan simbol
   ("% §t▯ q¿˜Þ▯É sÉ ˆÞ˜▯ …") TANPA huruf Arab sama sekali. Pemeriksaan lama hanya melihat huruf beraksen À–ÿ
   dibanding semua huruf, sehingga lolos kalau banyak huruf ASCII ikut tercampur. Di sini yang dihitung adalah
   porsi simbol aneh (Latin-1 selain huruf biasa, tanda pengubah, karakter pengganti) dari seluruh karakter
   bukan-spasi. Teks Indonesia/Inggris hampir tidak punya karakter seperti ini; Arab asli tidak termasuk. */
const ODD = /[¡-¿À-ÿˆ˜˘-˝‘-•‰-›�\u0000-\u0008\u000E-\u001F-]/g;

export const looksSymbolGarbage = (text) => {
  const t = String(text || '').replace(/\s/g, '');
  if (t.length < 30) return false;
  const arabic = (t.match(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g) || []).length;
  if (arabic / t.length > 0.1) return false;
  const odd = (t.match(ODD) || []).length;
  return odd / t.length > 0.12;
};
