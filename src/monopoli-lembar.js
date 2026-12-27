/* Lembar gambar Talqeeh Boardgame di public/assets/monopoli/: beberapa gambar persegi dalam satu berkas, berurutan dari kiri
   atas. Digambar dari kode di scripts/aset-monopoli/ (lihat cetak.mjs); kalau isinya berubah, cetak ulang dan naikkan VERSI. */
export const VERSI = 10;
// Enam karakter (KEAHLIAN di monopoli.js), masing-masing putra dan putri.
const TOKOH = ['nawar', 'bahts', 'ramah', 'juragan', 'ketua', 'kesayangan'].flatMap(k => [`${k}-putra`, `${k}-putri`]);
export const LEMBAR = {
  tokoh: { kolom: 4, sel: 400, isi: TOKOH },
  muka: { kolom: 4, sel: 176, isi: TOKOH },
  // Bangunan dan benda yang berdiri di papan 3D.
  kota: { kolom: 6, sel: 288, isi: ['rumah1', 'rumah2', 'rumah3', 'markaz', 'masjid', 'piramida', 'menara', 'felucca', 'azhar', 'kampus', 'kbri', 'pasar', 'flat1', 'flat2', 'taman', 'benteng', 'tramco', 'perpus', 'kurma', 'tower',
    'sphinx', 'kuil', 'obelisk', 'nubia', 'tenda', 'unta', 'oasis', 'gunung', 'balon', 'bendungan', 'payung', 'mercusuar', 'qaitbay', 'abbas', 'jembatan', 'perpusalex'] },
  ikon: { kolom: 7, sel: 160, isi: ['mulai', 'kartu', 'kejutan', 'kitab', 'tramco', 'syuun', 'kubah', 'menara', 'pasar', 'flat', 'taman', 'benteng', 'tower', 'nil', 'museum', 'piramida', 'kampus', 'perpus', 'uang', 'peta', 'suara', 'bisu', 'bantuan', 'piala',
    'kuil', 'obelisk', 'gunung', 'balon', 'tenda', 'nubia', 'bendungan', 'payung', 'oasis', 'mercusuar', 'qaitbay', 'abbas', 'perpusalex', 'jembatan', 'sphinx', 'unta', 'rumah', 'fanus', 'wisma', 'kbri', 'daurah', 'markaz', 'musik',
    'dadu', 'kantong', 'buku', 'teko', 'kunci', 'toa', 'paket', 'ransel', 'kompas', 'berkas', 'celengan', 'karneh', 'izin', 'pihak'] },
  kartu: { kolom: 4, sel: 240, isi: ['beasiswa', 'iuran', 'catatan', 'macet', 'menang', 'izin', 'rendang', 'laptop', 'karneh', 'padam', 'bongkar', 'ilmu'] },
  merek: { kolom: 4, sel: 200, isi: ['duktur', 'lambang', 'panen', 'pohon0', 'pohon1', 'pohon2', 'pohon3', 'pohon4', 'pohon5', 'wajah'] },
};
export const namaTokoh = (keahlian, putri) => { const n = `${keahlian}-${putri ? 'putri' : 'putra'}`; return TOKOH.includes(n) ? n : `nawar-${putri ? 'putri' : 'putra'}`; };
// Letak satu gambar di lembarnya, dalam piksel: [x, y, sisi].
export const letakSel = (lembar, nama) => { const { kolom, sel, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)); return [n % kolom * sel, Math.floor(n / kolom) * sel, sel]; };
export const alamat = (lembar) => `/assets/monopoli/${lembar}.webp?v=${VERSI}`;
// Gaya CSS yang menampilkan satu gambar; elemennya harus persegi.
export const potong = (lembar, nama) => {
  const { kolom, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)), baris = Math.ceil(isi.length / kolom);
  return { backgroundImage: `url(${alamat(lembar)})`, backgroundSize: `${kolom * 100}% ${baris * 100}%`, backgroundPosition: `${n % kolom / (kolom - 1) * 100}% ${Math.floor(n / kolom) / (baris - 1) * 100}%` };
};
