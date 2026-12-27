/* Lembar gambar Talqeeh Boardgame di public/assets/monopoli/: beberapa gambar persegi dalam satu berkas, berurutan dari kiri
   atas. Bangunan, benda, dan karakternya dari gambar di scripts/aset-monopoli/ (lihat cetak.mjs).
   Kalau isinya berubah, cetak ulang dan naikkan VERSI. */
export const VERSI = 15;
// Enam karakter (KEAHLIAN di monopoli.js), masing-masing putra dan putri.
const TOKOH = ['maba', 'thalib', 'mulazim', 'bahits', 'azhariy', 'syaikh'].flatMap(k => [`${k}-putra`, `${k}-putri`]);
/* Karakter yang tampil sebagai bidak 3D dari public/assets/monopoli/tokoh3d/ (monopoli-tokoh3d.js), misalnya 'maba-putra'.
   Sengaja kosong: pemilik Talqeeh lebih suka karakter gambarnya. Modelnya untuk semua TOKOH sudah ada kalau mau dipakai lagi. */
export const MODEL = [];
export const LEMBAR = {
  tokoh: { kolom: 4, sel: 400, isi: TOKOH },
  muka: { kolom: 4, sel: 176, isi: TOKOH },
  // Bangunan dan benda yang berdiri di papan 3D.
  kota: { kolom: 6, sel: 288, isi: ['rumah1', 'rumah2', 'rumah3', 'markaz', 'masjid', 'piramida', 'menara', 'felucca', 'azhar', 'kampus', 'kbri', 'pasar', 'flat1', 'flat2', 'taman', 'benteng', 'tramco', 'perpus', 'kurma', 'tower',
    'sphinx', 'kuil', 'obelisk', 'nubia', 'tenda', 'unta', 'oasis', 'gunung', 'balon', 'bendungan', 'payung', 'mercusuar', 'qaitbay', 'abbas', 'jembatan', 'perpusalex'] },
  kartu: { kolom: 4, sel: 240, isi: ['beasiswa', 'iuran', 'catatan', 'macet', 'menang', 'izin', 'rendang', 'laptop', 'karneh', 'padam', 'bongkar', 'ilmu'] },
  merek: { kolom: 4, sel: 200, isi: ['duktur', 'lambang', 'panen', 'pohon0', 'pohon1', 'pohon2', 'pohon3', 'pohon4', 'pohon5', 'wajah'] },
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
