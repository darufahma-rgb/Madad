/* Lembar gambar Talqeeh Boardgame di public/assets/monopoli/: beberapa gambar persegi dalam satu berkas, berurutan dari kiri
   atas. Dicetak dari model 3D-nya dengan scripts/aset-monopoli/cetak.mjs; kalau isinya berubah, cetak ulang dan naikkan VERSI. */
import { KEKELUARGAAN } from './kompetisi-config.js';

export const VERSI = 7;
const TOKOH = KEKELUARGAAN.map(k => k.kode);
export const LEMBAR = {
  ikon: { kolom: 7, sel: 192, isi: ['mulai', 'kartu', 'kejutan', 'kitab', 'tramco', 'syuun', 'kubah', 'menara', 'pasar', 'flat', 'taman', 'benteng', 'tower', 'nil', 'museum', 'piramida', 'kampus', 'perpus', 'uang', 'peta', 'suara', 'bisu', 'bantuan', 'piala',
    'kuil', 'obelisk', 'gunung', 'balon', 'tenda', 'nubia', 'bendungan', 'payung', 'oasis', 'mercusuar', 'qaitbay', 'abbas', 'perpusalex', 'jembatan', 'sphinx', 'unta', 'rumah', 'fanus', 'wisma', 'kbri', 'daurah', 'markaz', 'musik'] },
  kartu: { kolom: 3, sel: 320, isi: ['beasiswa', 'iuran', 'catatan', 'macet', 'menang', 'izin', 'rendang', 'laptop', 'karneh', 'padam', 'bongkar', 'ilmu'] },
  merek: { kolom: 4, sel: 256, isi: ['duktur', 'lambang', 'panen', 'pohon0', 'pohon1', 'pohon2', 'pohon3', 'pohon4', 'pohon5', 'wajah'] },
  putra: { kolom: 4, sel: 240, isi: TOKOH },
  putri: { kolom: 4, sel: 240, isi: TOKOH },
};
export const alamat = (lembar) => `/assets/monopoli/${lembar}.webp?v=${VERSI}`;
// Gaya CSS yang menampilkan satu gambar; elemennya harus persegi.
export const potong = (lembar, nama) => {
  const { kolom, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)), baris = Math.ceil(isi.length / kolom);
  return { backgroundImage: `url(${alamat(lembar)})`, backgroundSize: `${kolom * 100}% ${baris * 100}%`, backgroundPosition: `${n % kolom / (kolom - 1) * 100}% ${Math.floor(n / kolom) / (baris - 1) * 100}%` };
};
