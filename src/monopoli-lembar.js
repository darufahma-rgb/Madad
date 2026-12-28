/* Lembar gambar karakter Talqeeh Boardgame di public/assets/monopoli/: beberapa gambar persegi dalam satu berkas, berurutan dari
   kiri atas, dicetak dengan scripts/aset-monopoli/ (lihat cetak.mjs). Kalau gambarnya berubah, naikkan VERSI. */
export const VERSI = 17;
// Enam karakter (KEAHLIAN di monopoli.js), masing-masing putra dan putri.
const TOKOH = ['maba', 'thalib', 'mulazim', 'bahits', 'azhariy', 'syaikh'].flatMap(k => [`${k}-putra`, `${k}-putri`]);
// Karakter yang tampil sebagai bidak 3D dari public/assets/monopoli/tokoh3d/ (monopoli-tokoh3d.js).
export const MODEL = TOKOH;
export const LEMBAR = {
  tokoh: { kolom: 4, sel: 400, isi: TOKOH },
  muka: { kolom: 4, sel: 176, isi: TOKOH },
};
export const namaTokoh = (keahlian, putri) => { const n = `${keahlian}-${putri ? 'putri' : 'putra'}`; return TOKOH.includes(n) ? n : `maba-${putri ? 'putri' : 'putra'}`; };
// Gambar kartu satu karakter, latarnya bening. Pose: 'biasa', 'menang', atau 'sedih'.
export const POSE = ['biasa', 'menang', 'sedih'];
export const alamatKartu = (nama, pose = 'biasa') => `/assets/monopoli/karakter/${nama}-${pose}.webp?v=${VERSI}`;
// Letak satu gambar di lembarnya, dalam piksel: [x, y, sisi].
export const letakSel = (lembar, nama) => { const { kolom, sel, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)); return [n % kolom * sel, Math.floor(n / kolom) * sel, sel]; };
export const alamat = (lembar) => `/assets/monopoli/${lembar}.webp?v=${VERSI}`;
// Gaya CSS yang menampilkan satu gambar; elemennya harus persegi.
export const potong = (lembar, nama) => {
  const { kolom, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)), baris = Math.ceil(isi.length / kolom);
  return { backgroundImage: `url(${alamat(lembar)})`, backgroundSize: `${kolom * 100}% ${baris * 100}%`, backgroundPosition: `${n % kolom / (kolom - 1) * 100}% ${Math.floor(n / kolom) / (baris - 1) * 100}%` };
};
