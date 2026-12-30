/* Harga Paket Imtihan dari dua bonus diskon. Sama dengan BONUS di api/_lib/offer.js (diuji di scripts/bonus-diskon.test.mjs).
   Berkas ini sengaja kecil: dipakai halaman harga dan permainannya, tanpa saling memuat. */
export const HARGA_MAIN = 169000;    // selesai main 1 ronde coba Talqeeh Boardgame
export const HARGA_STORY = 134000;   // story Instagram saat belajar pakai Talqeeh
export const TOKEN_STORY = 80000;
export const TAUTAN_COBA = '/battle?coba=1';
// Spasi tetap: "Rp" tidak boleh terpisah baris dari angkanya.
export const rapat = (harga) => String(harga).replace(/ /g, '\u00a0');
