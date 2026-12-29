/* Lembar gambar karakter dan ikon Talqeeh Boardgame di public/assets/monopoli/: beberapa gambar persegi dalam satu berkas, berurutan dari
   kiri atas, dicetak dengan scripts/aset-monopoli/ (lihat cetak.mjs). Kalau gambarnya berubah, naikkan VERSI. */
import { DADU } from './monopoli-isi-dadu.js';

export const VERSI = 25;
// Enam karakter (KEAHLIAN di monopoli.js), masing-masing putra dan putri.
const TOKOH = ['maba', 'thalib', 'mulazim', 'bahits', 'azhariy', 'syaikh'].flatMap(k => [`${k}-putra`, `${k}-putri`]);
// Karakter yang tampil sebagai bidak 3D dari public/assets/monopoli/tokoh3d/ (monopoli-tokoh3d.js).
export const MODEL = TOKOH;
// Ikon berwarna: potret benda 3D-nya (scripts/aset-monopoli/gambar.html). Yang tidak ada di sini digambar garis (monopoli-ikon.js).
export const IKON3D = ('mulai kartu kejutan kitab tramco syuun daurah kubah menara pasar flat taman nil museum piramida kampus kuil obelisk gunung balon tenda nubia bendungan payung oasis mercusuar qaitbay abbas perpusalex jembatan sphinx unta wisma kbri '
  + 'rumah markaz tower benteng perpus fanus uang dadu kantong buku teko kunci toa paket ransel kompas berkas celengan karneh izin pihak bantuan tameng kekuatan gembok piala sendiri pensil wajah topi baju tas komputer padam bongkar panci').split(' ');
export const LEMBAR = {
  ikon: { kolom: 10, sel: 128, isi: IKON3D },
  tokoh: { kolom: 4, sel: 400, isi: TOKOH },
  dadu: { kolom: 5, sel: 224, isi: Object.keys(DADU) },   // potret dadu 3D-nya
};
export const namaTokoh = (keahlian, putri) => { const n = `${keahlian}-${putri ? 'putri' : 'putra'}`; return TOKOH.includes(n) ? n : `maba-${putri ? 'putri' : 'putra'}`; };
/* Pemain yang karakternya sama memakai setelan baju lain (1 sampai 3), diberi oleh setelkan() di monopoli.js dan dicetak dengan
   scripts/aset-monopoli/setelan.py. Namanya berakhiran -s1, -s2, atau -s3: "maba-putra-s1". */
export const SETELAN = [1, 2, 3];
export const setelanKe = (p) => (SETELAN.includes(p?.rupa?.setelan) ? p.rupa.setelan : 0);
export const namaSetelan = (nama, n) => (n ? `${nama}-s${n}` : nama);
export const pisahNama = (nama) => { const m = /^(.+)-s([123])$/.exec(nama); return m ? [m[1], +m[2]] : [nama, 0]; };
// Gambar kartu satu karakter, latarnya bening. Pose: 'biasa', 'menang', atau 'sedih'.
export const POSE = ['biasa', 'menang', 'sedih'];
export const alamatKartu = (nama, pose = 'biasa') => `/assets/monopoli/karakter/${nama}-${pose}.webp?v=${VERSI}`;
// Letak satu gambar di lembarnya, dalam piksel: [x, y, sisi].
export const letakSel = (lembar, nama) => { const { kolom, sel, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(pisahNama(nama)[0])); return [n % kolom * sel, Math.floor(n / kolom) * sel, sel]; };
export const alamat = (lembar) => `/assets/monopoli/${lembar}.webp?v=${VERSI}`;
// Gaya CSS yang menampilkan satu gambar; elemennya harus persegi.
export const potong = (lembar, nama) => {
  const { kolom, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)), baris = Math.ceil(isi.length / kolom);
  return { backgroundImage: `url(${alamat(lembar)})`, backgroundSize: `${kolom * 100}% ${baris * 100}%`, backgroundPosition: `${n % kolom / (kolom - 1) * 100}% ${Math.floor(n / kolom) / (baris - 1) * 100}%` };
};
/* Wajah satu karakter dengan semua ekspresinya, urutannya sama dengan MUKA di monopoli-wajah.js, lalu mata terpejam untuk berkedip.
   Satu berkas tiap karakter, jadi yang dimuat hanya yang ikut main. */
export const WAJAH = { kolom: 4, sel: 176, isi: ['biasa', 'senang', 'sedih', 'kaget', 'mikir', 'berbinar', 'kesal', 'kedip'] };
export const alamatWajah = (nama) => `/assets/monopoli/wajah/${nama}.webp?v=${VERSI}`;
/* Potret dekat, kepala sampai dada, dengan ekspresi yang sama dan sel yang lebih besar: untuk kartu karakter. */
export const DADA = { ...WAJAH, sel: 360 };
export const alamatDada = (nama) => `/assets/monopoli/dada/${nama}.webp?v=${VERSI}`;
export const letakWajah = (muka) => { const n = Math.max(0, WAJAH.isi.indexOf(muka)); return `${n % WAJAH.kolom / (WAJAH.kolom - 1) * 100}% ${Math.floor(n / WAJAH.kolom) * 100}%`; };
