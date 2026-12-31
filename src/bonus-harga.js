/* Harga Paket Imtihan dari dua bonus diskon. Sama dengan BONUS di api/_lib/offer.js (diuji di scripts/bonus-diskon.test.mjs).
   Berkas ini sengaja kecil: dipakai halaman harga dan permainannya, tanpa saling memuat. */
export const HARGA_MAIN = 169000;    // selesai main 1 ronde coba Talqeeh Boardgame
export const HARGA_STORY = 134000;   // story Instagram saat belajar pakai Talqeeh
export const TOKEN_STORY = 80000;    // paling sedikit; tidak pernah di bawah token paket normal
export const TAUTAN_COBA = '/battle?coba=1';
// Spasi tetap: "Rp" tidak boleh terpisah baris dari angkanya.
export const rapat = (harga) => String(harga).replace(/ /g, '\u00a0');

/* Asal potongan yang sedang dipakai akun ini, supaya pembeli tahu harganya turun karena apa → [teks, isian] untuk t().
   offer: dari server (offerFromRow di api/_lib/offer.js) atau ajakan mitra (ajakanMitra di src/layout.jsx). */
export const asalPotongan = (offer) => (
  offer?.dari ? ['Diajak {name}', { name: offer.dari.length > 24 ? `${offer.dari.slice(0, 23).trimEnd()}…` : offer.dari }]
  : offer?.name ? [offer.name]
  : offer?.kind === 'story' ? ['Potongan story kamu']
  : offer?.kind === 'game' ? ['Hadiah main Boardgame']
  : offer?.code ? ['Kupon khusus dari Talqeeh']
  : ['Hadiah khusus']);
