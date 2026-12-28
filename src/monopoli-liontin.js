/* Liontin dan Kartu Khusus Talqeeh Boardgame: isinya saja, tanpa aturan mainnya (itu di monopoli.js) dan tanpa gambar.

   Liontin: hiasan yang dipilih sebelum main, paling banyak SLOT_LIONTIN. Masing-masing menyala sendiri di kesempatannya, sebanyak
   `kali` tiap permainan. Akibatnya selalu sama, tidak diundi. `syarat`: catatan main yang membukanya, sama seperti KEKUATAN; tanpa
   syarat = terbuka dari awal. Yang terkunci juga bisa dibuka dengan token (monopoli-harga.js).

   Pemainnya mahasiswa agama, jadi liontinnya cuma hiasan permainan: tidak disebut jimat, dan gambarnya tidak memakai lafaz atau ayat.

   Kartu Khusus: keluar dari petak Kejutan. Pemain mengambil satu dari tiga kartu tertutup; yang bisa keluar cuma kartu yang ada
   gunanya saat itu. `simpan`: dipegang dulu dan terpakai sendiri di kesempatannya, yang lain langsung berlaku. */
import { dibeli } from './monopoli-harga.js';

export const SLOT_LIONTIN = 2;
export const LIONTIN = {
  sabit: { nama: 'Bulan Sabit', ket: 'Kiriman saat lewat Mulai bertambah 1.500 LE.', kali: 3, nilai: 1500 },
  pena: { nama: 'Pena Emas', ket: 'Jawaban benar di soal sulit dapat 2.000 LE.', kali: 3, nilai: 2000 },
  nil: { nama: 'Tetes Nil', ket: 'Numpang di rumah lawan 30% lebih murah.', kali: 3, nilai: 0.7 },
  bintang: { nama: 'Bintang Delapan', ket: 'Salah jawab tidak memutus jawaban benar beruntunmu.', kali: 2, syarat: ['benar', 30] },
  kembar: { nama: 'Manik Kembar', ket: 'Tiap dadumu kembar, dapat 1.500 LE.', kali: 3, nilai: 1500, syarat: ['main', 5] },
  payung: { nama: 'Payung Emas', ket: 'Berhenti di petak Kejutan langsung dapat 2.500 LE.', kali: 3, nilai: 2500, syarat: ['main', 10] },
  gerbang: { nama: 'Gerbang', ket: 'Lawan yang numpang di rumahmu bayar 30% lebih mahal.', kali: 3, nilai: 1.3, syarat: ['benar', 80] },
  kurma: { nama: 'Buah Kurma', ket: 'Panen Pohon Talqeeh jadi dua kali lipat.', kali: 2, syarat: ['menang', 3] },
  kitab: { nama: 'Kitab Kecil', ket: 'Talaqqi dan Maktabah memberi satu bekal lagi.', kali: 3, syarat: ['benar', 150] },
  kubah: { nama: 'Kubah', ket: 'Rumah baru yang kamu buka langsung dapat satu lantai lagi.', kali: 2, syarat: ['benar', 250] },
};
export const gambarLiontin = (kode) => `liontin-${kode}`;   // nama ikonnya (monopoli-liontin-art.jsx)
export const LIONTIN_AWAL = Object.keys(LIONTIN).filter(k => !LIONTIN[k].syarat);
export const adaLiontin = (k) => typeof k === 'string' && Object.hasOwn(LIONTIN, k);
export const koleksiLiontin = (t) => Object.entries(LIONTIN).map(([kode, { syarat }]) => { const [apa, target] = syarat || ['benar', 0], n = Math.min(target, t?.[apa] || 0); return { kode, apa, n, target, buka: n >= target || dibeli(t, 'liontin', kode) }; });
/* Liontin yang dipakai, dari pilihan yang tersimpan. Yang belum terbuka dibuang. Belum pernah memilih = dua yang pertama. */
export const liontinKu = (t, pilih) => { const buka = koleksiLiontin(t).filter(x => x.buka).map(x => x.kode); return [...new Set(Array.isArray(pilih) ? pilih.filter(k => buka.includes(k)) : buka)].slice(0, SLOT_LIONTIN); };
// Pasangan liontin awal untuk lawan komputer dan teman ke-`i`, bergiliran.
export const liontinLawan = (i) => Array.from({ length: SLOT_LIONTIN }, (_, n) => LIONTIN_AWAL[(i + n) % LIONTIN_AWAL.length]);
export const isiLiontin = (daftar) => Object.fromEntries((daftar || []).filter(adaLiontin).slice(0, SLOT_LIONTIN).map(k => [k, LIONTIN[k].kali]));

export const TANTANGAN = 4000;   // hadiah kartu Tantangan
export const KARTU = {
  bebas: { nama: 'Bebas Antre', ket: "Simpan. Kalau nanti kena Syu'un, kamu langsung lolos.", gambar: 'izin', simpan: true },
  perisai: { nama: 'Gembok Baja', ket: 'Simpan. Rumahmu sekali tidak bisa diambil alih atau ditukar.', gambar: 'gembok', simpan: true },
  kupon: { nama: 'Kupon Sewa', ket: 'Simpan. Sewa atau tambah lantai berikutnya setengah harga.', gambar: 'kantong', simpan: true },
  terbang: { nama: 'Tramco Gratis', ket: 'Pergi ke petak mana saja, tanpa ongkos.', gambar: 'tramco' },
  tukang: { nama: 'Tukang Datang', ket: 'Tambah satu lantai gratis di rumah pilihanmu.', gambar: 'bongkar' },
  tukar: { nama: 'Tukar Kunci', ket: 'Tukar rumahmu yang paling murah dengan satu rumah lawan.', gambar: 'kunci' },
  jemput: { nama: "Panggilan Syu'un", ket: "Lawan yang paling kaya langsung ditahan di Syu'un.", gambar: 'toa' },
  tantang: { nama: 'Tantangan', ket: 'Jawab satu soal sulit. Benar dapat 4.000 LE, salah tidak rugi.', gambar: 'kitab' },
};
export const KARTU_TERTUTUP = 3;
