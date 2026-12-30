/* Talqeeh Boardgame (halaman /battle, src/pages/monopoli.jsx): aturan permainan tanpa React dan tanpa DOM supaya bisa diuji
   langsung (scripts/monopoli.test.mjs).

   Dadunya acak (keputusan pemilik Talqeeh): peluangnya sama dengan dua dadu sungguhan. Pengacaknya selalu diberikan pemanggil
   (tenagaAcak), jadi aturan di berkas ini sendiri tidak mengundi apa pun dan bisa diuji. Tidak ada taruhan, uang sungguhan, atau
   undian hadiah: urutan kartu Kejutan dan hadiah tetap, dan karakter naik kelas dari poin belajar.

   Giliran: lempar dadu, jalan, lalu jawab soal untuk memakai petaknya. Menyewa n lantai = soal tingkat n. Di rumah lawan,
   jawaban benar memotong biayanya separuh dan membuka pilihan ambil alih. Dadu kembar = main lagi, tiga kali berturut-turut =
   ditahan di Syu'un.

   Yang dipinjam dari permainan sejenis (LINE Let's Get Rich): lantai keempat jadi markaz yang tidak bisa direbut, rumah lawan
   bisa diambil alih dengan dua kali nilainya, kelas dan kekuatan karakter, dan menang mendadak: satu sisi papan, satu
   tempat di tiap warna, dua warna penuh, atau tiga markaz. Di putaran-putaran terakhir (Musim Imtihan) biaya mampir dua kali lipat.

   Pohon Talqeeh milik bersama: tumbuh satu tahap tiap ada yang menjawab benar. Di tahap kelima pohonnya berbuah, dan yang
   jawabannya membuat pohon berbuah memanen PANEN. Sesudah itu tumbuh lagi dari awal.

   Kekuatan karakter: tiap jawaban benar mengisi satu ruas daya. Kalau sudah DAYA_PENUH, kekuatannya aktif sendiri di kesempatan
   berikutnya, lalu dayanya kosong lagi. Tidak ada peluang di sini: syarat dan akibatnya selalu sama. Karakter buatan sendiri
   memasang paling banyak SLOT kekuatan dari koleksi, yang terbuka dari catatan belajar atau dibuka dengan token Talqeeh
   (monopoli-harga.js), tidak diundi.

   Dadu: isinya di monopoli-isi-dadu.js, `p.dadu` = { [kode]: sisa bonusnya }. Angkanya diundi sama untuk semua dadu.
   Liontin dan Kartu Khusus: isinya di monopoli-liontin.js. `p.liontin` dan `p.simpan` = { [kode]: sisa pakainya }. Yang terpakai dicatat
   di `s.nyala`. Kartu yang tertutup dikocok dengan `s.bibit` dari layarnya; tanpa bibit (simpanan lama) petak Kejutan langsung
   membuka kabarnya.

   Syu'un adalah penjaranya: keluar dengan jawaban benar, dadu kembar, atau membayar TEBUS. */
import { CEPAT_PAKET } from './arena-cepat.js';
import { dibeli } from './monopoli-harga.js';
import { KEJUTAN, kejutanPeta } from './monopoli-kabar.js';
import { KARTU, KARTU_TERTUTUP, LIONTIN, TANTANGAN, isiLiontin } from './monopoli-liontin.js';
import { DADU, isiDadu } from './monopoli-isi-dadu.js';

// Semua angka dalam LE, dekat dengan harga sungguhan di Kairo akhir 2026 (penjelasannya di monopoli-uang.js).
export const MODAL = 25000;
export const BONUS_PUTARAN = 5000;   // kiriman orang tua
export const BEKAL_BELAKANG = 1500;  // tambahan untuk tiap urutan jalan di belakang, karena tempat murahnya sudah keduluan
export const LANTAI_MAKS = 3;
export const MARKAZ = 4;             // lantai keempat: tidak bisa diambil alih atau dibongkar
export const PANEN = 2500;
export const TALANGAN = 6000;        // patungan kekeluargaan, sekali per pemain, saat uangnya habis
export const ONGKOS_TRAMCO = 500;
export const BERUNTUN = 3;           // sekian jawaban benar beruntun = dapat satu bekal
export const ANTRE_MAKS = 3;         // paling lama tertahan di Syu'un
export const TEBUS = 2000;           // uang jalan supaya langsung keluar dari Syu'un
export const KEMBAR_MAKS = 3;        // dadu kembar sekian kali berturut-turut = ditahan di Syu'un
export const RONDE = { singkat: 8, sedang: 12, panjang: 18 };

const lahan = (nama, kawasan, harga, gambar) => ({ jenis: 'lahan', nama, kawasan, harga, gambar });
export const PETAK = [
  { jenis: 'mulai', nama: 'Mulai', gambar: 'mulai' },
  lahan('Darrasah', 'azhar', 3000, 'flat'),
  lahan("Bu'uts", 'azhar', 3000, 'kampus'),
  { jenis: 'kartu', nama: 'Talaqqi', gambar: 'kartu' },
  lahan('Husein', 'azhar', 4000, 'menara'),
  lahan('Bawabah', 'asyir', 5000, 'flat'),
  { jenis: 'tramco', nama: 'Mahattah', gambar: 'tramco' },
  lahan('Suq Sayyarat', 'asyir', 5000, 'pasar'),
  { jenis: 'kejutan', nama: 'Kejutan', gambar: 'kejutan' },
  lahan('Mutsallats', 'asyir', 6000, 'flat'),
  { jenis: 'kitab', nama: 'Maktabah', gambar: 'kitab', harga: 500 },
  lahan("Hay Sabi'", 'nasr', 7000, 'flat'),
  { jenis: 'daurah', nama: 'Daurah', gambar: 'daurah' },
  lahan("Rab'ah", 'nasr', 7000, 'flat'),
  lahan('Wisma Nusantara', 'nasr', 8000, 'wisma'),
  { jenis: 'kejutan', nama: 'Kejutan', gambar: 'kejutan' },
  lahan('Sungai Nil', 'nil', 9000, 'nil'),
  lahan('KBRI Kairo', 'nil', 9000, 'kbri'),
  { jenis: 'syuun', nama: "Syu'un", gambar: 'syuun' },
  lahan('Piramida Giza', 'nil', 10000, 'piramida'),
  { jenis: 'kartu', nama: 'Talaqqi', gambar: 'kartu' },
  lahan('Kuliah Banin', 'kampus', 11000, 'kampus'),
  lahan('Kuliah Banat', 'kampus', 11000, 'kampus'),
  lahan("Jami' Al-Azhar", 'kampus', 12000, 'kubah'),
];
export const KAWASAN = {
  azhar: { nama: 'Darrasah dan Husein', warna: '#c2622d' },
  asyir: { nama: "Hay 'Asyir", warna: '#3f8fd6' },
  nasr: { nama: 'Madinat Nasr', warna: '#d9609b' },
  nil: { nama: 'Nil dan Giza', warna: '#e0a526' },
  kampus: { nama: 'Al-Azhar', warna: '#1a9e68' },
};
/* Keistimewaan tiap kawasan, aktif selama satu pemain punya ISTIMEWA_MULAI tempat di sana dan hilang begitu kurang. `nilai`: pengali
   yang dipakai aturannya. Tiga tempatnya lengkap: biaya mampirnya juga dua kali lipat. */
export const ISTIMEWA_MULAI = 2;
export const ISTIMEWA = {
  azhar: { nama: 'Kiriman Lancar', ket: 'Kiriman tiap lewat Mulai jadi satu setengah kali.', gambar: 'paket', nilai: 1.5 },
  asyir: { nama: 'Harga Tetangga', ket: 'Menyewa dan menambah lantai di mana saja 25% lebih murah.', gambar: 'kantong', nilai: 0.75 },
  nasr: { nama: 'Gerbang Terkunci', ket: 'Lawan bayar 50% lebih mahal untuk mengambil alih rumahmu di mana saja.', gambar: 'gembok', nilai: 1.5 },
  nil: { nama: 'Tempat Wisata', ket: 'Yang numpang di kawasan ini bayar 25% lebih mahal lagi.', gambar: 'balon', nilai: 1.25 },
  kampus: { nama: 'Semangat Belajar', ket: 'Tiap jawaban benar mengisi kekuatan karaktermu dua kali.', gambar: 'kekuatan', nilai: 2 },
};
// Tempat yang bisa disewa di tiap sisi papan; menguasai semuanya di satu sisi langsung menang.
export const SISI_PAPAN = [0, 1, 2, 3].map(n => PETAK.map((_, i) => i).filter(i => PETAK[i].kawasan && Math.floor(i / 6) === n));

export const DAYA_PENUH = 2, SLOT = 2, UANG_SAKU = 2000;
// `syarat`: catatan main yang membukanya di koleksi: [yang dihitung, jumlahnya]. Tanpa syarat = terbuka dari awal.
export const KEKUATAN = {
  saku: { nama: 'Beasiswa Kilat', ket: 'Jawaban benar berikutnya dapat uang 2.000 LE.', gambar: 'uang' },
  kiriman: { nama: 'Kiriman Dobel', ket: 'Kiriman berikutnya di Mulai jadi dua kali lipat.', gambar: 'paket' },
  kenal: { nama: 'Kenal Petugas', ket: "Sekali bebas antre di Syu'un.", gambar: 'izin', syarat: ['benar', 20] },
  nego: { nama: 'Nego Kilat', ket: 'Sewa atau tambah lantai berikutnya setengah harga.', gambar: 'kantong', syarat: ['main', 3] },
  tamu: { nama: 'Tamu Kehormatan', ket: 'Numpang berikutnya di rumah lawan gratis.', gambar: 'teko', syarat: ['benar', 50] },
  ramai: { nama: 'Rumah Ramai', ket: 'Lawan berikutnya yang numpang di rumahmu bayar dua kali lipat.', gambar: 'kunci', syarat: ['menang', 2] },
  lagi: { nama: 'Begadang Bahts', ket: 'Sesudah jawaban benar berikutnya, melempar sekali lagi.', gambar: 'buku', syarat: ['benar', 100] },
  lobi: { nama: 'Lobi Jitu', ket: 'Ambil alih berikutnya cukup setengah harga.', gambar: 'toa', syarat: ['menang', 5] },
  tameng: { nama: 'Kunci Ganda', ket: 'Sekali rumahmu tidak bisa diambil alih.', gambar: 'tameng', syarat: ['benar', 200] },
};
export const koleksi = (t) => Object.entries(KEKUATAN).map(([kode, { syarat }]) => { const [apa, target] = syarat || ['benar', 0], n = Math.min(target, t[apa] || 0); return { kode, apa, n, target, buka: n >= target || dibeli(t, 'kekuatan', kode) }; });
// Kekuatan yang dipasang di karakter sendiri, dari pilihan yang tersimpan. Yang belum terbuka dibuang, slot kosong diisi yang ada.
export const pasangan = (t, pilih = []) => { const buka = koleksi(t).filter(x => x.buka).map(x => x.kode); return [...new Set([...pilih.filter(k => buka.includes(k)), ...(pilih.length ? [] : buka)])].slice(0, SLOT); };

/* Karakter: kekuatannya dalam persen, naik bersama levelnya. Level naik dengan poin ilmu dari soal yang dijawab benar. */
export const STAT = { dadu: 'Kendali dadu', sewa: 'Sewa murah', mampir: 'Numpang murah', tarif: 'Tarif rumah', rebut: 'Ambil alih murah', kiriman: 'Kiriman rumah' };
export const KEAHLIAN = {
  maba: { nama: 'Mahasiswa Baru', putri: 'Mahasiswi Baru', tingkat: 'B', ket: 'Baru sampai di Kairo, kiriman dari rumah paling lancar.', gambar: 'paket', daya: 'kiriman', stat: { dadu: 6, sewa: 5, mampir: 5, tarif: 4, rebut: 5, kiriman: 11 } },
  thalib: { nama: 'Thalibul Ilm', putri: 'Thalibatul Ilm', tingkat: 'A', ket: 'Pandai berhemat, harga sewa flat selalu turun di tangannya.', gambar: 'kantong', daya: 'nego', syarat: 20, stat: { dadu: 8, sewa: 11, mampir: 4, tarif: 4, rebut: 8, kiriman: 4 } },
  mulazim: { nama: 'Mulazim Ilm', putri: 'Mulazimah Ilm', tingkat: 'A+', ket: 'Rumahnya jadi tempat mudzakarah, yang numpang bayar lebih mahal.', gambar: 'kunci', daya: 'ramai', syarat: 60, stat: { dadu: 12, sewa: 11, mampir: 9, tarif: 28, rebut: 11, kiriman: 8 } },
  bahits: { nama: 'Bahits', putri: 'Bahitsah', tingkat: 'S', ket: 'Cukup 2 jawaban benar beruntun untuk dapat bekal, bukan 3.', gambar: 'buku', daya: 'lagi', syarat: 120, stat: { dadu: 25, sewa: 7, mampir: 8, tarif: 8, rebut: 6, kiriman: 6 } },
  azhariy: { nama: 'Azhariy', putri: 'Azhariyyah', tingkat: 'S+', ket: 'Omongannya didengar, jadi paling jago melobi pemilik rumah.', gambar: 'toa', daya: 'lobi', syarat: 200, stat: { dadu: 14, sewa: 11, mampir: 12, tarif: 14, rebut: 30, kiriman: 8 } },
  syaikh: { nama: 'Syaikh', putri: 'Syaikhah', tingkat: 'SS', ket: 'Dihormati di mana-mana, numpangnya selalu dikasih murah.', gambar: 'teko', daya: 'tamu', syarat: 300, stat: { dadu: 14, sewa: 12, mampir: 30, tarif: 12, rebut: 12, kiriman: 10 } },
};
export const KEAHLIAN_AWAL = 'maba';
/* Karakter yang tingkatnya lebih tinggi terbuka dari jumlah soal yang pernah dijawab benar (`syarat`). Yang levelnya pernah
   dinaikkan selalu terbuka, supaya karakter yang sudah dipakai pemain lama tidak terkunci lagi. */
export const bukaKarakter = (t, id) => { const target = KEAHLIAN[id]?.syarat || 0, n = Math.min(target, t?.benar || 0); return { n, target, apa: 'benar', buka: n >= target || (t?.lv?.[id] || 1) > 1 || dibeli(t, 'karakter', id) }; };
// Nama karakter di simpanan yang dibuat sebelum ada tingkat B sampai SS.
const NAMA_LAMA = { kesayangan: 'maba', nawar: 'thalib', juragan: 'mulazim', bahts: 'bahits', ketua: 'azhariy', ramah: 'syaikh' };
export const namaBaru = (id) => (Object.hasOwn(NAMA_LAMA, id || '') ? NAMA_LAMA[id] : id);
export const rapikanTabungan = (t) => ({ poin: 0, ...t, lv: Object.fromEntries(Object.entries(t?.lv || {}).map(([k, n]) => [namaBaru(k), n])) });
// Karakter buatan sendiri: angkanya rata, kekuatannya dipilih dari koleksi.
export const SENDIRI = { nama: 'Karakterku', ket: 'Tampilan dan kekuatannya kamu atur sendiri.', gambar: 'sendiri', stat: { dadu: 13, sewa: 9, mampir: 10, tarif: 9, rebut: 11, kiriman: 9 } };
export const karakter = (id) => KEAHLIAN[id] || (id === 'sendiri' ? SENDIRI : undefined);
export const namaKarakter = (id, putri) => { const x = karakter(id); return (putri && x?.putri) || x?.nama; };
export const kekuatanDari = (p) => p?.kekuatan || [karakter(p?.keahlian)?.daya].filter(Boolean);
export const LEVEL_MAKS = 25;
// Tingkat karakter `p`. Karakter buatan sendiri tidak punya tingkat tetap: tingkatnya ikut levelnya.
export const KELAS = [[22, 'SS'], [18, 'S+'], [13, 'S'], [9, 'A+'], [5, 'A'], [1, 'B']];
export const kelas = (p) => KEAHLIAN[p?.keahlian]?.tingkat || KELAS.find(([n]) => (p?.lv || 1) >= n)[1];
// `setara`: di final Piala semua karakter kemampuannya sama (piala-config.js).
const SETARA = 10;
export const nilaiStat = (p, k) => (p?.setara ? SETARA : Math.round((karakter(p?.keahlian)?.stat[k] || 0) * (1 + ((p?.lv || 1) - 1) * 0.03)) + (BARANG[p?.barang]?.stat?.[k] || 0));
export const biayaNaik = (lv) => 30 + lv * 10;
export const poinMain = (benar, juara) => benar * 10 + (juara ? 40 : 0);
// `t` = { poin, lv: { [karakter]: level } }. Menaikkan satu level, atau `t` yang sama kalau poinnya belum cukup.
export const naikLevel = (t, id) => { const lv = t.lv?.[id] || 1, harga = biayaNaik(lv); return lv >= LEVEL_MAKS || (t.poin || 0) < harga ? t : { ...t, poin: t.poin - harga, lv: { ...t.lv, [id]: lv + 1 } }; };

// Riwayat pemain di lobi: berapa kali main dan menang, dan berapa soal yang dijawab benar.
export const RIWAYAT_MAKS = 5;
export const catatMain = (t, { benar, jawab, juara, riwayat }) => ({ ...t, ...(riwayat ? { riwayat: [{ ...riwayat, benar, jawab, juara }, ...(t.riwayat || [])].slice(0, RIWAYAT_MAKS) } : {}), poin: (t.poin || 0) + poinMain(benar, juara), main: (t.main || 0) + 1, menang: (t.menang || 0) + (juara ? 1 : 0), benar: (t.benar || 0) + benar, jawab: (t.jawab || 0) + jawab });
// Capaian di lobi, dihitung dari catatan main sendiri: [yang dihitung, batas tiap bintang].
export const CAPAIAN = [['main', [1, 5, 20]], ['menang', [1, 5, 15]], ['benar', [20, 100, 300]]];
export const capaian = (t) => CAPAIAN.map(([kode, batas]) => { const n = t[kode] || 0, bintang = batas.filter(b => n >= b).length; return { kode, n, bintang, target: batas[Math.min(bintang, batas.length - 1)] }; });

/* Barang bawaan: satu dipilih sebelum main. Bekal yang dipakai saat main: bantuan (buang 2 pilihan), karneh (numpang gratis),
   pihak (menentukan ganjil atau genap), izin (menolak satu gangguan lawan). `rihlah`: didapat dari mode petualangan, atau dibuka dengan token
   (monopoli-petualangan.js); `stat`: menambah angka karakternya, dalam persen. */
export const BARANG = {
  ransel: { nama: 'Ransel', ket: 'Isinya diktat: 2 bantuan tambahan.', gambar: 'ransel', isi: { bantuan: 2 } },
  kompas: { nama: 'Kompas', ket: '2 kali tambahan memilih ganjil atau genap.', gambar: 'kompas', isi: { pihak: 2 } },
  berkas: { nama: 'Map Berkas', ket: 'Berisi 1 karneh dan 1 surat izin.', gambar: 'berkas', isi: { karneh: 1, izin: 1 } },
  celengan: { nama: 'Celengan', ket: 'Bekal awal bertambah 3.000 LE.', gambar: 'celengan', isi: { uang: 3000 } },
  termos: { rihlah: true, nama: 'Termos Teh', ket: '1 bantuan, 1 karneh, dan 1.000 LE.', gambar: 'teko', isi: { bantuan: 1, karneh: 1, uang: 1000 } },
  stempel: { rihlah: true, nama: "Stempel Syu'un", ket: '2 surat izin, 1 karneh, dan 1 ganjil atau genap.', gambar: 'izin', isi: { izin: 2, karneh: 1, pihak: 1 } },
  fanus: { rihlah: true, nama: 'Fanus', ket: 'Kekuatanmu sudah penuh dari awal, ditambah 1 bantuan.', gambar: 'fanus', isi: { daya: 2, bantuan: 1 } },
  kunciwisma: { rihlah: true, nama: 'Kunci Wisma', ket: 'Sewa 10% lebih murah, dan bekal awal bertambah 2.000 LE.', gambar: 'kunci', isi: { uang: 2000 }, stat: { sewa: 10 } },
  jaket: { rihlah: true, nama: 'Jaket Tebal', ket: 'Numpang 15% lebih murah, ditambah 1 karneh.', gambar: 'baju', isi: { karneh: 1 }, stat: { mampir: 15 } },
  suar: { rihlah: true, nama: 'Lampu Mercusuar', ket: 'Kendali dadu bertambah 12%, dan 3 kali memilih ganjil atau genap.', gambar: 'mercusuar', isi: { pihak: 3 }, stat: { dadu: 12 } },
  pelana: { rihlah: true, nama: 'Pelana Unta', ket: 'Kiriman di Mulai bertambah 40%, ditambah 1.000 LE.', gambar: 'unta', isi: { uang: 1000 }, stat: { kiriman: 40 } },
  petarihlah: { rihlah: true, nama: 'Peta Rihlah', ket: 'Kekuatan penuh dari awal, 2 bantuan, 1 karneh, dan 1 surat izin.', gambar: 'petarihlah', isi: { daya: 2, bantuan: 2, karneh: 1, izin: 1 } },
};
export const BARANG_BIASA = Object.keys(BARANG).filter(k => !BARANG[k].rihlah);   // terbuka dari awal; komputer juga cuma membawa ini
export const BARANG_AWAL = 'ransel';
export const HADIAH = ['pihak', 'karneh', 'bantuan', 'izin'];   // bergiliran, tidak diundi

export { KARTU, KEJUTAN, TANTANGAN, kejutanPeta };
export const HADIAH_KARTU = 1000;

/* ── Dadu ──
   Angka 0..1 dibagi sebelas ruas untuk jumlah 2..12, lebarnya sebanding dengan peluang dua dadu sungguhan. Tengah ruas genap =
   kembar. Jadi angka yang acak merata menghasilkan dadu yang adil. */
export const LEBAR_RUAS = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
export const RUAS = LEBAR_RUAS.map((l, i) => { const a = LEBAR_RUAS.slice(0, i).reduce((x, y) => x + y, 0); return { jumlah: i + 2, dari: a / 36, sampai: (a + l) / 36 }; });
export const dadu = (u, pihak) => {
  const x = Math.min(0.99999, Math.max(0, u)), r = RUAS.find(q => x < q.sampai), l = LEBAR_RUAS[r.jumlah - 2], f = (x - r.dari) * 36 - (l - 1) / 2;
  let n = r.jumlah, kembar = n % 2 === 0 && f >= 0 && f < 1;
  if (pihak && (n % 2 === 0) !== (pihak === 'genap')) { n = Math.min(12, Math.max(2, n + (x < (r.dari + r.sampai) / 2 ? -1 : 1))); if ((n % 2 === 0) !== (pihak === 'genap')) n += n > 7 ? -1 : 1; kembar = n === 2 || n === 12; }
  return kembar ? [n / 2, n / 2] : n % 2 ? [(n - 1) / 2, (n + 1) / 2] : [n / 2 - 1, n / 2 + 1];
};

/* Lemparan acak untuk pemain yang sedang jalan. `tenaga` 0..1 dari meterannya: pelan, sedang, atau kencang. Kendali dadu adalah
   peluang hasilnya ikut tenaganya (jumlah 2-5, 6-8, atau 9-12); selebihnya acak penuh. */
export const PITA = [[0, 10 / 36], [10 / 36, 26 / 36], [26 / 36, 1]];
export const tenagaAcak = (s, tenaga, acak) => {
  const [a, b] = PITA[tenaga < 1 / 3 ? 0 : tenaga < 2 / 3 ? 1 : 2];
  return acak() < persen(s, s.giliran, 'dadu') ? a + (b - a) * acak() : acak();
};

/* Pemain yang karakternya persis sama dengan pemain sebelumnya diberi setelan baju lain: `rupa.setelan` 1, 2, atau 3 (lihat
   monopoli-lembar.js). Yang duduk paling dulu tetap memakai baju aslinya. */
export const setelkan = (pemain) => {
  const jenis = (p) => JSON.stringify([p.keahlian, !!(p.putri ?? p.rupa?.putri), p.keahlian === 'sendiri' ? p.rupa?.sendiri : 0]), ada = {};
  return pemain.map(p => { const k = jenis(p), n = ada[k] || 0, { setelan, ...rupa } = p.rupa || {}; ada[k] = n + 1; return { ...p, rupa: n ? { ...rupa, setelan: Math.min(3, n) } : rupa }; });
};

// `kejutan`: kartu Kejutan keberapa yang keluar lebih dulu. Layarnya memberi angka acak supaya tiap permainan ceritanya lain.
export const mulai = ({ materi, pemain, rondeMaks = RONDE.sedang, peta = 'kairo', undi = false, kejutan = 0, bibit }) => ({
  v: 4, ...(undi ? { undi: true } : {}), ...(bibit != null ? { bibit } : {}), materi, peta, ronde: 1, rondeMaks, giliran: 0, ekstra: 0, kembar: 0, fase: 'lempar', milik: {}, kejutan, kartu: 0, hadiah: 0, panen: 0, dadu: null, jalan: null, tiba: null, daurah: null,
  pemain: setelkan(pemain).map((p, i) => { const x = BARANG[p.barang]?.isi || {}; return { nama: p.nama, rupa: p.rupa, jenis: p.jenis, keahlian: p.keahlian, ...(p.kekuatan ? { kekuatan: p.kekuatan } : {}), ...(p.setara ? { setara: true } : {}), daya: Math.min(DAYA_PENUH, x.daya || 0), lv: p.lv || 1, barang: p.barang, ...(p.liontin?.length ? { liontin: isiLiontin(p.liontin) } : {}), dadu: isiDadu(p.dadu), uang: MODAL + i * BEKAL_BELAKANG + (x.uang || 0), pos: 0, antre: false, tunggu: 0, bantuan: 1 + (x.bantuan || 0), karneh: x.karneh || 0, pihak: 1 + (x.pihak || 0), izin: x.izin || 0, runtun: 0, keluar: false, benar: 0, jawab: 0 }; }),
});

// Memasang liontin pilihan pemain `i` sebelum permainannya jalan.
export const pasangLiontin = (s, i, daftar) => ({ ...s, pemain: s.pemain.map((p, n) => (n === i ? { ...p, liontin: isiLiontin(daftar) } : p)) });
export const pasangDadu = (s, i, kode) => ({ ...s, pemain: s.pemain.map((p, n) => (n === i ? { ...p, dadu: isiDadu(kode) } : p)) });

/* Pilih giliran: tiap pemain memegang kartu bernomor urutan jalannya. `kartuku`: nomor (0 = paling dulu) milik pemain pertama; yang
   lain menyusul searah meja. Yang jalan belakangan mendapat tambahan bekal, jadi uangnya ikut dihitung ulang. */
export const urutanJalan = (n, kartuku) => Array.from({ length: n }, (_, i) => (kartuku + i) % n);
export const tentukanGiliran = (lama, kartuku) => {
  if (!lama.undi) return lama;
  const { undi, ...s } = salin(lama), urutan = urutanJalan(s.pemain.length, kartuku);
  s.pemain.forEach((p, i) => { p.uang += (urutan[i] - i) * BEKAL_BELAKANG; }); s.duluan = s.giliran = urutan.indexOf(0);
  return s;
};

/* Tahap pohon 0..5 dihitung dari jumlah jawaban benar semua pemain, jadi tidak perlu disimpan sendiri dan simpanan lama tetap
   cocok. Tahap 5 bertahan sampai jawaban benar berikutnya. */
export const TAHAP_BUAH = 5;
export const tahapPohon = (s) => { const n = s.pemain.reduce((a, p) => a + (p.benar || 0), 0); return n ? (n - 1) % TAHAP_BUAH + 1 : 0; };

const N = PETAK.length;
const salin = (s) => ({ ...s, pemain: s.pemain.map(p => ({ ...p })), milik: Object.fromEntries(Object.entries(s.milik).map(([i, m]) => [i, { ...m }])) });
const bulat = (n) => Math.round(n / 50) * 50;
const persen = (s, siapa, k) => nilaiStat(s.pemain?.[siapa], k) / 100;

// Dayanya penuh dan karakternya punya kekuatan itu. `pakai` mengosongkan dayanya dan mencatatnya untuk diumumkan.
export const siap = (s, siapa, kode) => { const p = s.pemain?.[siapa]; return !!p && !p.keluar && (p.daya || 0) >= DAYA_PENUH && kekuatanDari(p).includes(kode); };
const pakai = (s, siapa, kode) => { s.pemain[siapa].daya = 0; s.nAktif = (s.nAktif || 0) + 1; s.aktif = [...(s.aktif || []), { n: s.nAktif, siapa, kode }].slice(-6); };

/* Memakai satu liontin, kartu simpanan, atau bonus dadu (`tas`) pemain itu. Kembaliannya catatan yang baru (boleh ditambahi `uang` atau `bekal`), atau null
   kalau sudah habis atau tidak punya. `s` harus sudah salinan. */
const pegang = (s, siapa, tas, kode) => (s.pemain?.[siapa]?.[tas]?.[kode] || 0) > 0 && !s.pemain[siapa].keluar;
const nyalakan = (s, siapa, kode, isi, tas = 'liontin') => {
  if (!pegang(s, siapa, tas, kode)) return null; const p = s.pemain[siapa], x = { n: (s.nNyala || 0) + 1, siapa, kode, ...(tas === 'dadu' && { dadu: true }), ...isi };
  p[tas] = { ...p[tas], [kode]: p[tas][kode] - 1 }; s.nNyala = x.n; s.nyala = [...(s.nyala || []), x].slice(-6); return x;
};
const untung = (s, siapa, kode) => { const uang = LIONTIN[kode].nilai, x = nyalakan(s, siapa, kode, { uang }); if (x) s.pemain[siapa].uang += uang; return x; };
/* Bonus dadu. `duit`: bonus yang berupa uang. Jumlah dadu giliran ini null kalau belum melempar; jumlahnya tetap berlaku sampai
   gilirannya selesai, juga sesudah naik tramco. */
const duit = (s, siapa, kode) => { const uang = DADU[kode].nilai, x = nyalakan(s, siapa, kode, { uang }, 'dadu'); if (x) s.pemain[siapa].uang += uang; };
const jumlahDadu = (s) => (s.fase !== 'lempar' && s.dadu ? s.dadu[0] + s.dadu[1] : null);
const murahGenap = (s, siapa) => siapa === s.giliran && jumlahDadu(s) != null && jumlahDadu(s) % 2 === 0 && pegang(s, siapa, 'dadu', 'kristal');
// Angka acak 0..1 berikutnya dari bibit permainannya.
const acakBibit = (s) => { s.bibit = (Math.imul(s.bibit, 1664525) + 1013904223) >>> 0; return s.bibit / 2 ** 32; };

/* Musim Imtihan: seperempat putaran terakhir, semua biaya mampir dua kali lipat. */
export const lamaMusim = (rondeMaks) => Math.round(rondeMaks / 4);
export const musimImtihan = (s) => s.ronde > s.rondeMaks - lamaMusim(s.rondeMaks);
export const padam = (s, i) => (s.milik[i]?.padam || 0) >= s.ronde;

export const lengkap = (s, kawasan, siapa) => PETAK.every((p, i) => p.kawasan !== kawasan || s.milik[i]?.p === siapa);
// Berapa tempat di kawasan `k` yang dipunyai pemain itu, dan keistimewaannya aktif atau tidak.
export const diKawasan = (s, k, siapa) => PETAK.reduce((n, p, i) => n + (p.kawasan === k && s.milik?.[i]?.p === siapa), 0);
export const punyaIstimewa = (s, k, siapa) => diKawasan(s, k, siapa) >= ISTIMEWA_MULAI;
const istimewa = (s, siapa, k) => (punyaIstimewa(s, k, siapa) ? ISTIMEWA[k].nilai : 1);
export const biayaMampir = (s, i) => {
  const m = s.milik[i];
  if (!m || padam(s, i)) return 0;
  return bulat(PETAK[i].harga * 0.38 * [1, 2.2, 3.6, 6][m.lantai - 1] * (lengkap(s, PETAK[i].kawasan, m.p) ? 2 : 1) * (PETAK[i].kawasan === 'nil' ? istimewa(s, m.p, 'nil') : 1)
    * (s.daurah?.petak === i ? s.daurah.kali : 1) * (musimImtihan(s) ? 2 : 1) * (1 + persen(s, m.p, 'tarif')));
};
export const biayaLantai = (i) => bulat(PETAK[i].harga * 0.6);
// Nilai rumah belajar setinggi `lantai`, dan harga membangunnya dari `dari` lantai untuk pemain itu.
const nilaiLantai = (i, lantai) => (lantai ? PETAK[i].harga + biayaLantai(i) * (Math.min(lantai, LANTAI_MAKS) - 1) + (lantai >= MARKAZ ? PETAK[i].harga : 0) : 0);
export const hargaBangun = (s, i, siapa, dari, ke) => bulat((nilaiLantai(i, ke) - nilaiLantai(i, dari)) * (1 - persen(s, siapa, 'sewa')) * istimewa(s, siapa, 'asyir') * (siap(s, siapa, 'nego') || pegang(s, siapa, 'simpan', 'kupon') ? 0.5 : 1) * (murahGenap(s, siapa) ? DADU.kristal.nilai : 1));
export const hargaRebut = (s, i, siapa = s.giliran) => bulat(nilaiLantai(i, s.milik[i].lantai) * (siap(s, siapa, 'lobi') ? 1 : 2) * istimewa(s, s.milik[i].p, 'nasr') * (1 - persen(s, siapa, 'rebut')));
/* Harga tiap tinggi rumah di petak `i` untuk pemain `siapa`: `harga` dari tempat kosong, `tambah` dari lantainya yang sekarang (kalau
   rumahnya sendiri), dan `mampir` yang dibayar orang yang numpang di sana. */
export const daftarHarga = (s, i, siapa) => {
  const m = s.milik[i];
  return Array.from({ length: MARKAZ }, (_, n) => n + 1).map(lantai => ({
    lantai, harga: hargaBangun(s, i, siapa, 0, lantai), tambah: m?.p === siapa && lantai > m.lantai ? hargaBangun(s, i, siapa, m.lantai, lantai) : null,
    mampir: biayaMampir({ ...s, milik: { ...s.milik, [i]: { p: m?.p ?? siapa, lantai } } }, i),
  }));
};
export const kiriman = (s, siapa) => bulat(BONUS_PUTARAN * (1 + persen(s, siapa, 'kiriman')) * istimewa(s, siapa, 'azhar'));
export const kekayaan = (s, siapa) => (s.pemain[siapa].keluar ? 0
  : s.pemain[siapa].uang + Object.entries(s.milik).reduce((n, [i, m]) => (m.p === siapa ? n + nilaiLantai(+i, m.lantai) : n), 0));
export const peringkat = (s) => s.pemain.map((_, i) => i)
  .sort((a, b) => (s.menang?.siapa === b) - (s.menang?.siapa === a) || kekayaan(s, b) - kekayaan(s, a) || s.pemain[b].benar - s.pemain[a].benar || (a + (s.geser || 0)) % s.pemain.length - (b + (s.geser || 0)) % s.pemain.length);
export const butuhRuntun = (s, siapa) => (s.pemain[siapa].keahlian === 'bahits' ? BERUNTUN - 1 : BERUNTUN);

/* ── Menang mendadak ── */
export const KAWASAN_MENANG = 2, MARKAZ_MENANG = 3;
const petakKawasan = (k) => PETAK.map((_, i) => i).filter(i => PETAK[i].kawasan === k);
const markazMilik = (s, siapa) => milikSiapa(s, q => q.p === siapa && q.lantai === MARKAZ);
const kawasanMilik = (s, siapa) => Object.keys(KAWASAN).filter(k => lengkap(s, k, siapa));
const warnaMilik = (s, siapa) => Object.keys(KAWASAN).filter(k => diKawasan(s, k, siapa) > 0);
// Sejauh mana pemain itu di tiap jalan menang selain satu sisi papan.
export const jalanMenang = (s, siapa) => ({ warna: warnaMilik(s, siapa).length, penuh: kawasanMilik(s, siapa).length, markaz: markazMilik(s, siapa).length });
export const cekMenang = (s) => {
  for (let siapa = 0; siapa < s.pemain.length; siapa++) {
    if (s.pemain[siapa].keluar) continue;
    const baris = SISI_PAPAN.findIndex(b => b.every(i => s.milik[i]?.p === siapa));
    if (baris >= 0) return { siapa, jenis: 'baris', petak: SISI_PAPAN[baris] };
    const k = kawasanMilik(s, siapa); if (k.length >= KAWASAN_MENANG) return { siapa, jenis: 'kawasan', petak: PETAK.map((_, i) => i).filter(i => k.includes(PETAK[i].kawasan)) };
    if (warnaMilik(s, siapa).length === Object.keys(KAWASAN).length) return { siapa, jenis: 'warna', petak: milikSiapa(s, q => q.p === siapa) };
    const z = markazMilik(s, siapa); if (z.length >= MARKAZ_MENANG) return { siapa, jenis: 'markaz', petak: z };
  }
  return null;
};
/* Siapa yang kurang satu tempat lagi untuk menang, dan tempatnya. Markaz lawan tidak bisa diambil, jadi tidak dihitung. `kawasan`:
   untuk jalan 'warna', warna yang masih kurang; tempatnya bisa lebih dari satu. */
export const ancaman = (s) => {
  const hasil = [];
  s.pemain.forEach((p, siapa) => {
    if (p.keluar) return;
    const cek = (petak, jenis) => { const kurang = petak.filter(i => s.milik[i]?.p !== siapa); if (kurang.length === 1 && s.milik[kurang[0]]?.lantai !== MARKAZ && !hasil.some(h => h.siapa === siapa && h.petak === kurang[0])) hasil.push({ siapa, petak: kurang[0], jenis }); };
    SISI_PAPAN.forEach(b => cek(b, 'baris'));
    const punya = kawasanMilik(s, siapa);
    if (punya.length === KAWASAN_MENANG - 1) for (const k of Object.keys(KAWASAN)) if (!punya.includes(k)) cek(petakKawasan(k), 'kawasan');
    const tambah = (petak, x) => { if (!hasil.some(h => h.siapa === siapa && h.petak === petak)) hasil.push({ siapa, petak, ...x }); }, belum = Object.keys(KAWASAN).filter(k => !diKawasan(s, k, siapa));
    if (belum.length === 1) for (const i of petakKawasan(belum[0])) if (s.milik[i]?.lantai !== MARKAZ) tambah(i, { jenis: 'warna', kawasan: belum[0] });
    if (markazMilik(s, siapa).length === MARKAZ_MENANG - 1) for (const i of milikSiapa(s, q => q.p === siapa && q.lantai === LANTAI_MAKS)) tambah(i, { jenis: 'markaz' });
  });
  return hasil;
};

/* Uang kurang: rumah belajar yang paling murah ditutup dulu dan kembali separuh nilainya. Masih kurang juga: sekali ditalangi
   patungan kekeluargaan, sesudah itu keluar. */
const bayar = (s, siapa, jumlah, ke = null) => {
  const p = s.pemain[siapa], tutup = [];
  while (p.uang < jumlah) {
    const punya = Object.entries(s.milik).filter(([, m]) => m.p === siapa).sort((a, b) => nilaiLantai(+a[0], a[1].lantai) - nilaiLantai(+b[0], b[1].lantai));
    if (!punya.length) break;
    const [i, m] = punya[0];
    p.uang += Math.floor(nilaiLantai(+i, m.lantai) / 2);
    delete s.milik[i]; tutup.push(+i);
  }
  const dibayar = Math.min(p.uang, jumlah), talang = dibayar < jumlah && !p.talang;
  p.uang -= dibayar;
  if (ke != null) s.pemain[ke].uang += dibayar;
  if (talang) { p.talang = true; p.uang += TALANGAN; } else if (dibayar < jumlah) p.keluar = true;
  return { dibayar, tutup, talang, bangkrut: p.keluar };
};

/* Melempar dadu; `u` (0..1) dari tenagaAcak. Pion dipindah di sini; `jalan` dipakai layar untuk menganimasikan langkahnya.
   Di paruh pertama permainan, yang memegang Malam Sinai melihat angkanya dulu (tiba 'timbang'), lalu memilih maju (terimaDadu) atau melempar ulang
   (ulangDadu). Bonus dadu yang lain dan akibat angkanya baru dihitung sesudah itu. */
export const lempar = (lama, u, pihak) => {
  if (lama.fase !== 'lempar') return lama;
  const s = salin(lama), p = s.pemain[s.giliran], boleh = pihak && p.pihak > 0 && !p.antre; if (boleh) p.pihak -= 1;
  s.dadu = dadu(u, boleh ? pihak : null);
  if (!p.antre && s.ronde * 2 <= s.rondeMaks && pegang(s, s.giliran, 'dadu', 'langit')) return { ...s, fase: 'tiba', jalan: { dari: p.pos, langkah: 0 }, tiba: { jenis: 'timbang', ...(boleh && { pihak }) } };
  return hitungDadu(s);
};
const timbang = (s) => s.fase === 'tiba' && s.tiba?.jenis === 'timbang';
export const terimaDadu = (lama) => (timbang(lama) ? hitungDadu({ ...salin(lama), jalan: null, tiba: null }) : lama);
// `ulang` menghitung lemparan ulang, supaya layar tahu dadunya dilempar lagi walau angkanya kebetulan sama.
export const ulangDadu = (lama, u) => {
  if (!timbang(lama)) return lama;
  const s = { ...salin(lama), jalan: null, tiba: null, ulang: (lama.ulang || 0) + 1 }; nyalakan(s, s.giliran, 'langit', {}, 'dadu'); s.dadu = dadu(u, lama.tiba.pihak); return hitungDadu(s);
};
// Akibat angka di `s.dadu`: bonusnya, lalu jalannya.
const hitungDadu = (s) => {
  const p = s.pemain[s.giliran], [a, b] = s.dadu, kembar = a === b, langkah = a + b; if (kembar) untung(s, s.giliran, 'kembar');
  if (langkah <= 5) duit(s, s.giliran, 'kayu');
  if (langkah === 7 && nyalakan(s, s.giliran, 'kertas', { bekal: 'bantuan' }, 'dadu')) p.bantuan += 1;
  if (kembar && nyalakan(s, s.giliran, 'syai', { bekal: 'pihak' }, 'dadu')) p.pihak += 1;
  if (kembar && (p.daya || 0) < DAYA_PENUH && nyalakan(s, s.giliran, 'lampu', {}, 'dadu')) p.daya = (p.daya || 0) + 1;
  if (p.antre) {
    p.tunggu = (p.tunggu || 0) + 1;
    if (!kembar && p.tunggu < ANTRE_MAKS) return { ...s, fase: 'tiba', jalan: { dari: p.pos, langkah: 0 }, tiba: { jenis: 'antre' } };
    p.antre = false; p.tunggu = 0; s.lagi = false; return pindah(s, langkah);
  }
  s.kembar = kembar ? (s.kembar || 0) + 1 : 0; s.lagi = kembar;
  if (s.kembar >= KEMBAR_MAKS) {
    const dari = p.pos, i = PETAK.findIndex(x => x.jenis === 'syuun'); p.pos = i; const kenal = siap(s, s.giliran, 'kenal'); if (kenal) pakai(s, s.giliran, 'kenal'); const bebas = !kenal && !!nyalakan(s, s.giliran, 'bebas', {}, 'simpan'); p.antre = !kenal && !bebas; p.tunggu = 0; s.kembar = 0; s.lagi = false;
    return { ...s, fase: 'tiba', jalan: { dari, langkah: (i - dari + N) % N, cepat: true }, tiba: { jenis: 'syuun', petak: i, ngebut: true, kenal: kenal || bebas, ...(bebas && { bebas }) } };
  }
  return pindah(s, langkah);
};
const pindah = (s, langkah, ket) => {
  const p = s.pemain[s.giliran], dari = p.pos, lewatMulai = dari + langkah >= N;
  p.pos = (dari + langkah) % N;
  let dikirim = 0; if (lewatMulai) { dikirim = kiriman(s, s.giliran); if (siap(s, s.giliran, 'kiriman')) { dikirim *= 2; pakai(s, s.giliran, 'kiriman'); } p.uang += dikirim; if (untung(s, s.giliran, 'sabit')) dikirim += LIONTIN.sabit.nilai; }
  const tiba = singgah(s, p.pos);   // singgah() mengubah s, jadi dihitung sebelum s disalin
  return { ...s, fase: 'tiba', jalan: { dari, langkah, lewatMulai, dikirim, ...ket }, tiba };
};

/* `tanya`: soal yang bisa dijawab untuk memakai petak ini { tingkat }, atau { pilihan: true } kalau tingkatnya mengikuti lantai
   yang dipilih dari `pilihan`. `pilih`: pemain boleh memilih satu dari `pilih.petak` untuk `pilih.aksi` (pilihPetak). `rebut`:
   harga mengambil alih rumah yang baru disinggahi. `lunas`: biaya mampirnya sudah dibayar. */
const milikSiapa = (s, f) => Object.entries(s.milik).filter(([i, m]) => f(m, +i)).map(([i]) => +i);
const bisaBangun = (s, siapa) => milikSiapa(s, (q, j) => q.p === siapa && q.lantai < MARKAZ && s.pemain[siapa].uang >= hargaBangun(s, j, siapa, q.lantai, q.lantai + 1));
// Akibat satu kartu Kejutan, atau satu pilihannya, untuk seorang pemain.
const kenai = (s, siapa, k) => {
  const p = s.pemain[siapa]; for (const b of ['bantuan', 'karneh', 'izin', 'pihak']) if (k[b]) p[b] = (p[b] || 0) + k[b];
  if (k.uang > 0) p.uang += k.uang; return k.uang < 0 ? bayar(s, siapa, -k.uang) : {};
};
const BONGKARAN = (q) => q.lantai > 1 && q.lantai < MARKAZ;
const bukaKabar = (s, siapa, i, nomor) => {
  const k = KEJUTAN[nomor]; if (k.pilihan) return { jenis: 'kejutan', petak: i, nomor, uang: 0, dua: true };
  const akibat = kenai(s, siapa, k);
  const kena = k.aksi === 'padam' ? milikSiapa(s, (q, j) => q.p !== siapa && !padam(s, j)) : k.aksi === 'bongkar' ? milikSiapa(s, q => q.p !== siapa && BONGKARAN(q)) : [];
  return { jenis: 'kejutan', petak: i, nomor, uang: k.uang || 0, ...akibat, pilih: kena.length ? { aksi: k.aksi, petak: kena } : null, sebab: k.aksi && !kena.length ? 'kosong' : null };
};

/* ── Kartu Khusus ── */
const rumahKu = (s, siapa) => milikSiapa(s, q => q.p === siapa && q.lantai < LANTAI_MAKS), bisaTukar = (s, siapa) => milikSiapa(s, q => q.p !== siapa && q.lantai < MARKAZ);
// Rumah sendiri yang paling murah (yang ditukar), dan lawan paling kaya yang belum ditahan.
const termurah = (s, siapa) => milikSiapa(s, q => q.p === siapa).sort((a, b) => nilaiLantai(a, s.milik[a].lantai) - nilaiLantai(b, s.milik[b].lantai) || a - b)[0];
const terkaya = (s, siapa) => s.pemain.map((_, j) => j).filter(j => j !== siapa && !s.pemain[j].keluar && !s.pemain[j].antre).sort((a, b) => kekayaan(s, b) - kekayaan(s, a) || a - b)[0];
export const kartuBerguna = (s, siapa) => Object.keys(KARTU).filter(k => (KARTU[k].simpan ? !pegang(s, siapa, 'simpan', k) : k === 'tukang' ? rumahKu(s, siapa).length > 0 : k === 'tukar' ? termurah(s, siapa) != null && bisaTukar(s, siapa).length > 0 : k === 'jemput' ? terkaya(s, siapa) != null : true));
// Tiga kartu tertutup: dua Kartu Khusus yang berbeda dan satu kabar (null), letaknya diacak.
const kocokKartu = (s, siapa) => {
  const sisa = kartuBerguna(s, siapa), ambil = () => sisa.splice(Math.floor(acakBibit(s) * sisa.length), 1)[0], x = [...Array.from({ length: KARTU_TERTUTUP - 1 }, ambil), null];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(acakBibit(s) * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x;
};
const bukaKartu = (s, siapa, i, sakti) => {
  const t = { jenis: 'kejutan', petak: i, sakti, uang: 0 }, p = s.pemain[siapa];
  if (KARTU[sakti].simpan) { p.simpan = { ...p.simpan, [sakti]: 1 }; return { ...t, selesai: true }; }
  if (sakti === 'terbang') return { ...t, gratis: true, pilih: { aksi: 'tramco', petak: PETAK.map((_, j) => j).filter(j => j !== i) } };
  if (sakti === 'tukang') return { ...t, pilih: { aksi: 'tukang', petak: rumahKu(s, siapa) } };
  if (sakti === 'tukar') return { ...t, milikku: termurah(s, siapa), pilih: { aksi: 'tukar', petak: bisaTukar(s, siapa) } };
  if (sakti === 'tantang') return { ...t, tanya: { tingkat: 3 } };
  const sasaran = terkaya(s, siapa), q = s.pemain[sasaran]; if (nyalakan(s, sasaran, 'bebas', {}, 'simpan')) return { ...t, sasaran, selesai: true, ditolak: 'bebas' };
  if (q.izin > 0) { q.izin -= 1; return { ...t, sasaran, selesai: true, ditolak: 'izin' }; }
  q.pos = PETAK.findIndex(x => x.jenis === 'syuun'); q.antre = true; q.tunggu = 0; return { ...t, sasaran, selesai: true };
};
export const ambilKartu = (lama, n) => {
  const x = lama.tiba; if (lama.fase !== 'tiba' || !Array.isArray(x?.tumpuk) || !(n in x.tumpuk)) return lama;
  const s = salin(lama), kode = x.tumpuk[n], tiba = kode ? bukaKartu(s, s.giliran, x.petak, kode) : bukaKabar(s, s.giliran, x.petak, x.nomor); return { ...s, tiba };
};

const singgah = (s, i) => {
  const siapa = s.giliran, p = s.pemain[siapa], petak = PETAK[i], m = s.milik[i]; s.fase = 'tiba';   // harga di giliran ini sudah boleh memakai angka dadunya
  if (petak.jenis === 'lahan') {
    if (m && m.p !== siapa) {
      let harga = bulat(biayaMampir(s, i) * (1 - persen(s, siapa, 'mampir'))); const tamu = harga > 0 && siap(s, siapa, 'tamu'), ramai = !tamu && harga > 0 && siap(s, m.p, 'ramai');
      if (tamu) { harga = 0; pakai(s, siapa, 'tamu'); } if (ramai) { harga *= 2; pakai(s, m.p, 'ramai'); }
      const gerbang = harga > 0 && !!nyalakan(s, m.p, 'gerbang'), nil = harga > 0 && !!nyalakan(s, siapa, 'nil'); if (gerbang || nil) harga = bulat(harga * (gerbang ? LIONTIN.gerbang.nilai : 1) * (nil ? LIONTIN.nil.nilai : 1));
      const marmer = harga > 0 && jumlahDadu(s) >= 8 && !!nyalakan(s, siapa, 'marmer', {}, 'dadu'); if (marmer) harga = bulat(harga * DADU.marmer.nilai);
      return { jenis: 'mampir', petak: i, pemilik: m.p, harga, ...(tamu && { tamu }), ...(ramai && { ramai }), ...(gerbang && { gerbang }), ...(nil && { nil }), ...(marmer && { marmer }), padam: padam(s, i), lunas: !harga, dibayar: 0, tutup: [], tanya: harga || m.lantai < MARKAZ ? { tingkat: 2 } : null };
    }
    if (m) duit(s, siapa, 'kuningan');
    const kini = m?.lantai || 0, sampai = kini === LANTAI_MAKS ? MARKAZ : LANTAI_MAKS, pilihan = [];
    if (kini < MARKAZ) for (let l = kini + 1; l <= sampai; l++) pilihan.push({ lantai: l, harga: hargaBangun(s, i, siapa, kini, l), tingkat: l === MARKAZ ? 3 : l - kini });
    const cukup = pilihan.length > 0 && p.uang >= pilihan[0].harga;
    return { jenis: m ? 'punyaku' : 'kosong', petak: i, pilihan, ...(siap(s, siapa, 'nego') ? { nego: true } : pegang(s, siapa, 'simpan', 'kupon') ? { kupon: true } : {}), ...(murahGenap(s, siapa) && { kristal: true }), tanya: cukup ? { pilihan: true } : null, sebab: !pilihan.length ? 'penuh' : cukup ? null : 'uang' };
  }
  if (petak.jenis === 'kartu') { p.uang += HADIAH_KARTU; s.kartu += 1; return { jenis: 'kartu', petak: i, nomor: s.kartu - 1, uang: HADIAH_KARTU, tanya: { tingkat: 1 } }; }
  if (petak.jenis === 'kejutan') {
    const daftar = kejutanPeta(s.peta || 'kairo'), nomor = daftar[s.kejutan % daftar.length];
    s.kejutan += 1; untung(s, siapa, 'payung'); return s.bibit == null ? bukaKabar(s, siapa, i, nomor) : { jenis: 'kejutan', petak: i, nomor, uang: 0, tumpuk: kocokKartu(s, siapa) };
  }
  if (petak.jenis === 'kitab') return { jenis: 'kitab', petak: i, harga: petak.harga, boleh: p.uang >= petak.harga, sebab: p.uang < petak.harga ? 'uang' : null };
  if (petak.jenis === 'syuun') { if (siap(s, siapa, 'kenal')) { pakai(s, siapa, 'kenal'); return { jenis: 'syuun', petak: i, kenal: true }; } if (nyalakan(s, siapa, 'bebas', {}, 'simpan')) return { jenis: 'syuun', petak: i, kenal: true, bebas: true }; p.antre = true; p.tunggu = 0; s.lagi = false; return { jenis: 'syuun', petak: i }; }
  const calon = tempatPilihan(s, petak.jenis, i);
  return { jenis: petak.jenis, petak: i, tanya: calon.length ? { tingkat: 2 } : null, sebab: calon.length ? null : petak.jenis === 'tramco' ? 'uang' : 'kosong', ...(petak.jenis === 'tramco' && { harga: ONGKOS_TRAMCO }), ...(petak.jenis === 'daurah' && { kali: kaliDaurah(s) }) };
};
const tempatPilihan = (s, jenis, i) => (jenis === 'tramco' ? (s.pemain[s.giliran].uang >= ONGKOS_TRAMCO ? PETAK.map((_, j) => j).filter(j => j !== i) : [])
  : jenis === 'daurah' ? milikSiapa(s, q => q.p === s.giliran) : bisaBangun(s, s.giliran));
const tawarRebut = (s, i) => (s.milik[i].lantai < MARKAZ ? { harga: hargaRebut(s, i), boleh: s.pemain[s.giliran].uang >= hargaRebut(s, i) } : null);
export const kaliDaurah = (s) => Math.min(5, (s.daurah?.kali || 1) + 1);   // tiap daurah berikutnya makin ramai

const lunasi = (s, t, kali = 1) => { const harga = bulat(t.harga * kali); return { ...t, harga, lunas: true, ...bayar(s, s.giliran, harga, t.pemilik) }; };
// Satu bekal untuk yang sedang jalan, bergiliran menurut HADIAH.
const beriHadiah = (s) => { const k = HADIAH[s.hadiah % HADIAH.length], p = s.pemain[s.giliran]; s.hadiah += 1; p[k] = (p[k] || 0) + 1; return k; };

const bekalLiontin = (s) => { const x = nyalakan(s, s.giliran, 'kitab'); if (x) x.bekal = beriHadiah(s); };

// Tingkat soal yang harus dijawab sekarang (0 = tidak ada): di Syu'un, atau menurut petak dan lantai yang dipilih.
export const tingkatSoal = (s, lantai) => (s.fase === 'lempar' ? (s.pemain[s.giliran].antre ? 1 : 0) : !s.tiba?.tanya ? 0 : s.tiba.tanya.tingkat || s.tiba.pilihan.find(x => x.lantai === lantai)?.tingkat || 0);
export const jawab = (lama, benar, lantai) => {
  if (!tingkatSoal(lama, lantai)) return lama;
  const s = salin(lama), p = s.pemain[s.giliran], x = lama.tiba?.pilihan?.find(q => q.lantai === lantai); if (x && x.harga > p.uang) return lama;
  p.jawab += 1; p.runtun = benar ? (p.runtun || 0) + 1 : p.runtun > 0 && nyalakan(s, s.giliran, 'bintang') ? p.runtun : 0; if (benar) p.benar += 1;
  if (benar && tingkatSoal(lama, lantai) === 3) untung(s, s.giliran, 'pena');
  const panen = benar && tahapPohon(s) === TAHAP_BUAH; if (panen) { p.uang += PANEN + (nyalakan(s, s.giliran, 'kurma', { uang: PANEN }) ? PANEN : 0); s.panen = (s.panen || 0) + 1; }
  // Daya terisi oleh jawaban benar. Yang sudah penuh sebelum soal ini langsung terpakai kalau kekuatannya tentang jawaban benar.
  if (benar) {
    const k = lama.tiba?.nego && x ? 'nego' : lama.fase === 'tiba' && !s.lagi && siap(s, s.giliran, 'lagi') ? 'lagi' : siap(s, s.giliran, 'saku') ? 'saku' : null;
    if (k) { pakai(s, s.giliran, k); if (k === 'lagi') s.lagi = 'daya'; if (k === 'saku') p.uang += UANG_SAKU; } else p.daya = Math.min(DAYA_PENUH, (p.daya || 0) + istimewa(s, s.giliran, 'kampus'));
  }
  let hadiah = null; if (p.runtun >= butuhRuntun(s, s.giliran)) { p.runtun = 0; hadiah = beriHadiah(s); }
  if (lama.fase === 'lempar') { if (!benar) { p.tunggu = (p.tunggu || 0) + 1; if (p.tunggu >= ANTRE_MAKS) { p.antre = false; p.tunggu = 0; } return { ...s, fase: 'tiba', dadu: null, jalan: { dari: p.pos, langkah: 0 }, tiba: { jenis: 'antre', benar } }; } p.antre = false; p.tunggu = 0; return { ...s, hadiahBaru: hadiah }; }
  let t = { ...lama.tiba, tanya: null, benar, panen, hadiah };
  if (t.jenis === 'mampir') { if (!t.lunas) t = lunasi(s, t, benar ? 0.5 : 1); t.rebut = benar && !t.talang && !t.bangkrut ? tawarRebut(s, t.petak) : null; if (t.rebut?.boleh) { const tameng = siap(s, t.pemilik, 'tameng'); if (tameng) pakai(s, t.pemilik, 'tameng'); if (tameng || nyalakan(s, t.pemilik, 'perisai', {}, 'simpan')) { t.rebut = null; t.tameng = true; } } }
  else if (x) { if (benar) { p.uang -= x.harga; if (lama.tiba.kupon) nyalakan(s, s.giliran, 'kupon', {}, 'simpan'); if (lama.tiba.kristal) nyalakan(s, s.giliran, 'kristal', {}, 'dadu'); const jadi = x.lantai + (t.jenis === 'kosong' && x.lantai < LANTAI_MAKS && nyalakan(s, s.giliran, 'kubah') ? 1 : 0); s.milik[t.petak] = { ...s.milik[t.petak], p: s.giliran, lantai: jadi }; s.menang = cekMenang(s); t = { ...t, selesai: true, jadi }; } else t.sebab = 'salah'; }
  else if (t.jenis === 'kartu') { if (benar && !hadiah) t.hadiah = beriHadiah(s); if (benar) bekalLiontin(s); }
  else if (t.sakti === 'tantang') { if (benar) { p.uang += TANTANGAN; t.uang = TANTANGAN; t.selesai = true; } else t.sebab = 'salah'; }
  else if (benar) t.pilih = { aksi: t.jenis === 'mulai' ? 'bangun' : t.jenis, petak: tempatPilihan(s, t.jenis, t.petak) };
  else t.sebab = 'salah';
  return { ...s, tiba: t };
};
// Membayar biaya mampir tanpa menjawab soal, atau dengan karneh.
export const bayarSaja = (lama, karneh = false) => {
  const t = lama.tiba; if (lama.fase !== 'tiba' || t?.jenis !== 'mampir' || t.lunas || (karneh && lama.pemain[lama.giliran].karneh < 1)) return lama;
  const s = salin(lama); if (!karneh) { const u = lunasi(s, t); return { ...s, tiba: { ...u, tanya: null } }; }
  // Karneh membatalkan biayanya, jadi liontin dan bonus dadu yang tadi mengubah harganya dikembalikan.
  for (const [k, siapa, tas] of [['nil', s.giliran, 'liontin'], ['gerbang', t.pemilik, 'liontin'], ['marmer', s.giliran, 'dadu']]) if (t[k]) s.pemain[siapa][tas] = { ...s.pemain[siapa][tas], [k]: s.pemain[siapa][tas][k] + 1 };
  s.pemain[s.giliran].karneh -= 1; return { ...s, tiba: { ...t, harga: 0, lunas: true, karneh: true, tanya: s.milik[t.petak].lantai < MARKAZ ? t.tanya : null } };
};

// Beli diktat di Maktabah.
export const ambil = (lama) => {
  const t = lama.tiba; if (lama.fase !== 'tiba' || t?.jenis !== 'kitab' || !t.boleh || t.selesai) return lama;
  const s = salin(lama), p = s.pemain[s.giliran]; p.uang -= t.harga; p.bantuan += 1; bekalLiontin(s);
  return { ...s, tiba: { ...t, boleh: false, selesai: true } };
};
// Mengambil alih rumah lawan yang baru disinggahi: pemiliknya menerima dua kali nilainya.
export const rebut = (lama) => {
  const t = lama.tiba;
  if (lama.fase !== 'tiba' || !t?.rebut?.boleh || t.selesai) return lama;
  const s = salin(lama);
  s.pemain[s.giliran].uang -= t.rebut.harga; s.pemain[t.pemilik].uang += t.rebut.harga; if (siap(s, s.giliran, 'lobi')) pakai(s, s.giliran, 'lobi');
  s.milik[t.petak].p = s.giliran; s.menang = cekMenang(s);
  return { ...s, tiba: { ...t, selesai: true } };
};
export const pilihPetak = (lama, i) => {
  const t = lama.tiba, aksi = t?.pilih?.aksi;
  if (lama.fase !== 'tiba' || !aksi || t.selesai || !t.pilih.petak.includes(i)) return lama;
  const s = salin(lama), p = s.pemain[s.giliran], m = s.milik[i];
  if (aksi === 'tramco') { if (!t.gratis) p.uang -= ONGKOS_TRAMCO; return pindah(s, (i - p.pos + N) % N, { tramco: true, cepat: true }); }
  if (['padam', 'bongkar'].includes(aksi) && s.pemain[m.p].izin > 0) { s.pemain[m.p].izin -= 1; return { ...s, tiba: { ...t, pilih: null, selesai: true, kena: i, aksi, ditolak: true } }; }
  if (aksi === 'tukar') {
    if (nyalakan(s, m.p, 'perisai', {}, 'simpan')) return { ...s, tiba: { ...t, pilih: null, selesai: true, kena: i, aksi, ditolak: 'perisai' } };
    const punyaku = s.milik[t.milikku]; punyaku.p = m.p; m.p = s.giliran; s.menang = cekMenang(s);
  }
  if (aksi === 'tukang') m.lantai += 1;
  if (aksi === 'daurah') s.daurah = { petak: i, kali: t.kali };
  if (aksi === 'padam') m.padam = s.ronde + 1;
  if (aksi === 'bongkar') m.lantai -= 1;
  if (aksi === 'bangun') { const kristal = murahGenap(s, s.giliran); p.uang -= hargaBangun(s, i, s.giliran, m.lantai, m.lantai + 1); m.lantai += 1; if (kristal) nyalakan(s, s.giliran, 'kristal', {}, 'dadu'); if (siap(s, s.giliran, 'nego')) pakai(s, s.giliran, 'nego'); else nyalakan(s, s.giliran, 'kupon', {}, 'simpan'); s.menang = cekMenang(s); }
  return { ...s, tiba: { ...t, pilih: null, selesai: true, kena: i, aksi } };
};

// Membayar supaya langsung keluar dari Syu'un; sesudahnya melempar seperti biasa.
export const biayaTebus = (s) => (pegang(s, s.giliran, 'dadu', 'batu') ? TEBUS / 2 : TEBUS);
export const bisaTebus = (s) => s.fase === 'lempar' && !!s.pemain[s.giliran].antre && s.pemain[s.giliran].uang >= biayaTebus(s);
export const tebus = (lama) => { if (!bisaTebus(lama)) return lama; const s = salin(lama), p = s.pemain[s.giliran]; p.uang -= biayaTebus(s); nyalakan(s, s.giliran, 'batu', {}, 'dadu'); p.antre = false; p.tunggu = 0; return s; };

// Kartu Kejutan yang menyuruh memilih. Pilihan yang harganya di atas uangnya tidak bisa diambil.
export const bisaKabar = (s, n) => { const o = s.fase === 'tiba' && s.tiba?.dua && !s.tiba.selesai && KEJUTAN[s.tiba.nomor].pilihan[n]; return !!o && s.pemain[s.giliran].uang >= -(o.uang || 0); };
export const pilihKabar = (lama, n) => {
  if (!bisaKabar(lama, n)) return lama;
  const s = salin(lama), o = KEJUTAN[lama.tiba.nomor].pilihan[n]; return { ...s, tiba: { ...lama.tiba, ...kenai(s, s.giliran, o), uang: o.uang || 0, selesai: true, pilihanku: n } };
};

export const pakaiBantuan = (lama) => {
  if (lama.fase === 'selesai' || lama.pemain[lama.giliran].bantuan < 1) return lama;
  const s = salin(lama); s.pemain[s.giliran].bantuan -= 1; return s;
};

export const lanjut = (lama) => {
  if (lama.fase !== 'tiba') return lama;
  if (timbang(lama)) return terimaDadu(lama);   // tidak memilih = maju dengan angkanya
  if (lama.tiba?.jenis === 'mampir' && !lama.tiba.lunas) return lanjut(bayarSaja(lama));
  const s = { ...salin(lama), dadu: null, jalan: null, tiba: null, lagi: false, lagiDaya: lama.lagi === 'daya', hadiahBaru: null, fase: 'lempar' }, p = s.pemain[s.giliran];
  if (s.menang) return { ...s, fase: 'selesai' };
  for (let i = 0; i < s.pemain.length; i++) if (s.pemain[i].keluar) for (const k of Object.keys(s.milik)) if (s.milik[k].p === i) delete s.milik[k];
  const sisa = s.pemain.filter(x => !x.keluar);
  if (sisa.length < 2 || !sisa.some(x => x.jenis !== 'bot')) return { ...s, fase: 'selesai' };
  if (lama.lagi && !p.keluar && !p.antre) return { ...s, ekstra: (s.ekstra || 0) + 1 };
  s.ekstra = 0; s.kembar = 0;
  do {
    s.giliran = (s.giliran + 1) % s.pemain.length;
    if (s.giliran === (s.duluan || 0)) s.ronde += 1;
  } while (s.pemain[s.giliran].keluar);
  return s.ronde > s.rondeMaks ? { ...s, ronde: s.rondeMaks, fase: 'selesai' } : s;
};

/* Kejadian besar di antara dua keadaan, untuk diumumkan di layar (monopoli-semarak.jsx). Urut dari yang harus dilihat dulu. */
export const kejadian = (a, b) => {
  const k = [], taruh = (jenis, siapa, x) => k.push({ jenis, siapa, ...x });
  if ((b.panen || 0) > (a.panen || 0)) taruh('panen', b.giliran);
  const tukar = b.tiba?.sakti === 'tukar' && b.tiba.selesai && !b.tiba.ditolak && !a.tiba?.selesai; if (tukar) taruh('tukar', b.giliran, { petak: b.tiba.kena, dari: b.milik[b.tiba.milikku]?.p });
  if (b.tiba?.sakti === 'jemput' && !b.tiba.ditolak && a.tiba?.tumpuk) taruh('jemput', b.tiba.sasaran);
  for (const [i, m] of Object.entries(b.milik)) { const l = a.milik[i]; if (l && l.p !== m.p && !tukar) taruh('rebut', m.p, { dari: l.p, petak: +i }); if (m.lantai === MARKAZ && l?.lantai !== MARKAZ) taruh('markaz', m.p, { petak: +i }); }
  b.pemain.forEach((p, i) => { if (b.menang?.siapa !== i) for (const w of Object.keys(KAWASAN)) { if (lengkap(b, w, i)) { if (!lengkap(a, w, i)) taruh('kawasan', i, { kawasan: w }); } else if (punyaIstimewa(b, w, i) && !punyaIstimewa(a, w, i)) taruh('istimewa', i, { kawasan: w }); } if (p.talang && !a.pemain[i].talang) taruh('talang', i); if (p.keluar && !a.pemain[i].keluar) taruh('bangkrut', i); });
  if (b.daurah && (a.daurah?.petak !== b.daurah.petak || a.daurah?.kali !== b.daurah.kali)) taruh('daurah', b.giliran, { petak: b.daurah.petak, kali: b.daurah.kali });
  if (b.tiba?.ngebut && !b.tiba.kenal && (!a.tiba || timbang(a))) taruh('ngebut', b.giliran);
  if (b.menang && !a.menang) { taruh('menang', b.menang.siapa, { cara: b.menang.jenis }); return k; }
  if (b.fase === 'selesai') return k;
  if (musimImtihan(b) && !musimImtihan(a)) taruh('musim', null);
  // Jalan 'warna' dan 'markaz' bisa lewat beberapa tempat, tapi cukup diumumkan sekali.
  const tanda = (x) => `${x.siapa}-${x.jenis === 'warna' ? x.kawasan : x.jenis === 'markaz' ? 'markaz' : x.petak}`, lama = new Set(ancaman(a).map(tanda)); for (const x of ancaman(b)) if (!lama.has(tanda(x))) { lama.add(tanda(x)); taruh('awas', x.siapa, { petak: x.petak, cara: x.jenis, ...(x.kawasan && { kawasan: x.kawasan }) }); }
  if ((b.ekstra || 0) > (a.ekstra || 0) && a.lagi !== 'daya') taruh('lagi', b.giliran);
  return k;
};

// Kekuatan yang baru aktif di antara dua keadaan: [{ n, siapa, kode }].
export const dayaAktif = (a, b) => (b.aktif || []).filter(x => x.n > (a.nAktif || 0));

// Liontin, kartu simpanan, dan bonus dadu yang baru terpakai: [{ n, siapa, kode, dadu?, uang?, bekal? }].
export const nyalaBaru = (a, b) => (b.nyala || []).filter(x => x.n > (a.nNyala || 0));

/* ── Lawan komputer ──
   `acak` selalu diberikan pemanggil: untuk dadunya, dan karena ingatan bot tidak sempurna. */
export const PELUANG_BOT = [0.82, 0.66, 0.46];   // peluang benar per tingkat soal
// Seberapa penting petak itu: melengkapi baris atau kawasan sendiri, atau mencegah lawan menang.
const genting = (s, i, siapa) => {
  let n = 0;
  for (const x of ancaman(s)) if (x.petak === i) n += x.siapa === siapa ? 30000 : x.jenis === 'warna' ? 3000 : 9000;
  const sekawasan = PETAK.map((_, j) => j).filter(j => j !== i && PETAK[j].kawasan === PETAK[i].kawasan);
  const ada = sekawasan.filter(j => s.milik[j]?.p === siapa).length; return n + (ada === sekawasan.length ? 4000 : ada ? 1200 : 0);
};
const nilaiSinggah = (s, i) => {
  const p = PETAK[i], m = s.milik[i], u = s.pemain[s.giliran].uang, g = p.kawasan ? genting(s, i, s.giliran) : 0;
  if (p.jenis === 'lahan') {
    if (!m) return u >= p.harga + 2000 ? p.harga * 0.55 + g : 0;
    if (m.p === s.giliran) return m.lantai < MARKAZ && u >= hargaBangun(s, i, s.giliran, m.lantai, m.lantai + 1) + 3000 ? p.harga * (m.lantai === LANTAI_MAKS ? 0.9 : 0.5) + g : 250;
    const biaya = s.pemain[s.giliran].karneh || siap(s, s.giliran, 'tamu') ? 0 : biayaMampir(s, i) * 0.7;
    return -biaya + (m.lantai < MARKAZ && u - biaya >= hargaRebut(s, i) + 1500 ? g * 0.6 : 0);
  }
  const punya = Object.values(s.milik).some(q => q.p === s.giliran);
  return { kartu: HADIAH_KARTU + 500, kejutan: 700, kitab: 250, tramco: 1500, daurah: punya ? 1800 : 0, syuun: -2250, mulai: punya ? 1200 : 0 }[p.jenis];
};
// Seberapa kencang bot melempar: ke jarak yang rata-rata paling menguntungkan.
export const tenagaBot = (s) => {
  const pos = s.pemain[s.giliran].pos, nilai = PITA.map(([a, b]) => { let n = 0; for (let k = 0.5; k < 12; k++) { const [x, y] = dadu(a + (b - a) * k / 12); n += nilaiSinggah(s, (pos + x + y) % N) + (pos + x + y >= N ? BONUS_PUTARAN : 0) + (x === y ? 900 : 0); } return n; });
  return (nilai.indexOf(Math.max(...nilai)) + 0.5) / 3;
};
// Lantai yang mau dibangun bot (0 = tidak), mau mengambil alih atau tidak, dan petak yang dipilihnya (-1 = dilewati).
export const botAmbil = (s) => {
  const t = s.tiba; if (!t?.tanya?.pilihan) return 0;
  const g = genting(s, t.petak, s.giliran), sisa = g >= 9000 ? 0 : 2000, mampu = t.pilihan.filter(x => s.pemain[s.giliran].uang - x.harga >= sisa); if (g >= 4000) return mampu[0]?.lantai || 0;
  return mampu.reduce((a, b) => (PELUANG_BOT[b.tingkat - 1] * b.lantai > (a ? PELUANG_BOT[a.tingkat - 1] * a.lantai : 0) ? b : a), null)?.lantai || 0;
};
export const botRebut = (s) => {
  const t = s.tiba; if (!t?.rebut?.boleh || t.selesai) return false;
  const u = s.pemain[s.giliran].uang, sisa = u - t.rebut.harga; return genting(s, t.petak, s.giliran) >= 4000 ? sisa >= 1000 : t.rebut.harga <= u * 0.7 && sisa >= 4000;
};
export const botPilih = (s) => {
  const x = s.tiba?.pilih; if (!x) return -1;
  const nilai = {
    tramco: (i) => nilaiSinggah(s, i) + (i < s.pemain[s.giliran].pos ? BONUS_PUTARAN : 0) - 900,
    tukang: (i) => PETAK[i].harga * s.milik[i].lantai, tukar: (i) => nilaiLantai(i, s.milik[i].lantai) + genting(s, i, s.giliran) - nilaiLantai(s.tiba.milikku, s.milik[s.tiba.milikku].lantai),
    daurah: (i) => biayaMampir(s, i), padam: (i) => biayaMampir(s, i), bongkar: (i) => PETAK[i].harga * s.milik[i].lantai,
    bangun: (i) => (s.pemain[s.giliran].uang - hargaBangun(s, i, s.giliran, s.milik[i].lantai, s.milik[i].lantai + 1) >= 2000 ? PETAK[i].harga * s.milik[i].lantai : -1),
  }[x.aksi];
  const i = x.petak.reduce((a, b) => (nilai(b) > nilai(a) ? b : a)); return nilai(i) > 0 ? i : -1;
};
// Pilihan bot di kartu Kejutan. Bekal yang tidak berguna buat bot (bantuan) dinilai rendah.
const NILAI_BEKAL = { bantuan: 500, karneh: 900, izin: 600, pihak: 500 };
export const botKabar = (s) => {
  const nilai = (o) => (o.uang || 0) + Object.entries(NILAI_BEKAL).reduce((a, [k, n]) => a + n * (o[k] || 0), 0);
  return KEJUTAN[s.tiba.nomor].pilihan.map((o, i) => [bisaKabar(s, i) ? nilai(o) : -Infinity, i]).sort((a, b) => b[0] - a[0])[0][1];
};
/* Satu langkah bot: melempar, menjawab, membeli, memilih, atau menutup gilirannya. */
export const langkahBot = (s, acak) => {
  const p = s.pemain[s.giliran], t = s.tiba, tahu = (n) => acak() < PELUANG_BOT[n - 1];
  if (s.fase === 'lempar') return p.antre ? jawab(s, tahu(1)) : lempar(s, tenagaAcak(s, tenagaBot(s), acak));
  if (t.jenis === 'mampir' && !t.lunas && p.karneh > 0 && t.harga >= 2500) return bayarSaja(s, true);
  if (t.tumpuk) return ambilKartu(s, Math.floor(acak() * t.tumpuk.length));
  if (t.dua && !t.selesai) return pilihKabar(s, botKabar(s));
  if (t.pilih && !t.selesai) { const i = botPilih(s); if (i >= 0) return pilihPetak(s, i); }
  if (botRebut(s)) return rebut(s);
  if (t.tanya?.pilihan) { const l = botAmbil(s); if (l) return jawab(s, tahu(tingkatSoal(s, l)), l); } else if (t.tanya) return jawab(s, tahu(t.tanya.tingkat));
  return lanjut(s);
};

/* ── Soal: yang pernah salah muncul lagi ──
   ingat = { [nomor soal]: { k: kotak 0..3, t: urutan terakhir ditanyakan } }, disimpan per materi antar permainan.
   Salah → kotak 0 dan muncul lagi setelah JEDA_ULANG soal lain. Benar → naik satu kotak. Kotak 2 ke atas = dikuasai.
   `s` = hari pertama salahnya ('YYYY-MM-DD'). Yang masih salah dari hari sebelumnya disebut utang, dan didahulukan. */
export const JEDA_ULANG = 3;
export const kelompokTingkat = (q) => Math.min(3, Math.max(1, Math.round(Number(q?.level) || 2)));   // level 3 dan 4 = Sulit
export const utang = (r, hari) => r?.k === 0 && r.s !== hari;   // yang dicatat sebelum ada tanggalnya dianggap dari hari sebelumnya
const urutan = (ingat) => Math.max(0, ...Object.values(ingat || {}).map(x => x.t || 0));

// `bab`: { utama, boleh } dari soalBab (monopoli-bab.js), jadi yang keluar cuma soal dari bab yang sudah dibaca. null = semua soal.
export const pilihSoal = (soal, ingat, tingkat, acak = Math.random, bab = null, hari = null) => {
  const kini = urutan(ingat) + 1;
  const calon = soal.map((q, i) => {
    const r = ingat?.[i], jarak = r ? kini - r.t : Infinity;
    let nilai = Math.abs(kelompokTingkat(q) - tingkat) * -100;
    if (!r) nilai += 50;
    else if (r.k === 0) nilai += jarak > JEDA_ULANG ? (hari && utang(r, hari) ? 190 : 70) : -400;
    else nilai += Math.min(jarak, 60) - r.k * 25 - (jarak <= JEDA_ULANG ? 400 : 0);
    if (bab?.utama.has(i)) nilai += 130;
    return { i, nilai: nilai + acak() * 8 };
  }).filter(x => !bab || bab.boleh.has(x.i));
  return calon.reduce((a, b) => (b.nilai > a.nilai ? b : a)).i;
};
export const catatSoal = (ingat, i, benar, hari = null) => {
  const r = ingat?.[i], s = r?.k === 0 ? r.s : hari;   // salah lagi: tanggal pertamanya tetap
  return { ...ingat, [i]: { k: benar ? Math.min(3, (r?.k ?? 0) + (r ? 1 : 2)) : 0, t: urutan(ingat) + 1, ...(!benar && s && { s }) } };
};
export const dikuasai = (soal, ingat) => soal.filter((_, i) => (ingat?.[i]?.k ?? 0) >= 2).length;

export const acakPilihan = (q, acak = Math.random) => {
  if (q.type === 'tf') return q;
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) };
};
export const buangDua = (q, acak = Math.random) => {   // bantuan: sisakan dua pilihan
  const salah = q.options.map((_, i) => i).filter(i => i !== q.answer);
  while (salah.length > 1) salah.splice(Math.floor(acak() * salah.length), 1);
  return q.options.map((_, i) => i).filter(i => i !== q.answer && !salah.includes(i));
};

const teks = (v, n = 1500) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
export const soalSah = (daftar) => (Array.isArray(daftar) ? daftar : []).filter(q => teks(q?.question) && Array.isArray(q.options)
  && q.options.length >= 2 && q.options.length <= 5 && q.options.every(o => teks(o)) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);

/* Materi siap main dari paket bawaan (arena-paket.js) atau hasil AI. Soal bawaan tidak punya level; diambil dari tahap Arena-nya. */
export const materiPaket = (p) => ({
  id: p.id, judul: p.title, maddah: p.maddah, bawaan: true, ringkas: p.summary || [], istilah: p.terms || [], kartu: p.flashcards || [],
  soal: soalSah(p.quiz.map((q, i) => ({ ...q, quick: CEPAT_PAKET[p.id]?.[i] || '', level: q.level || p.stages.find(x => x.quizIndices.includes(i))?.id || 2 }))),
});
export const materiAi = ({ id, judul, data, tanggal }) => ({
  id, judul: teks(judul, 160) || 'Muqarrar', maddah: teks(data.maddah, 120), tanggal,
  ringkas: data.summary || [], istilah: data.terms || [], kartu: data.flashcards || [], soal: soalSah(data.quiz),
});
/* Isi petak Kartu Ilmu, bergiliran: flashcard, istilah, lalu ringkasan. */
export const daftarKartu = (m) => [
  ...m.kartu.map(x => ({ judul: x.q, isi: x.a })), ...m.istilah.map(x => ({ judul: x.term, isi: x.def })),
  ...m.ringkas.map(x => ({ judul: x.heading, arab: x.arabic, isi: x.body })),
].filter(x => teks(x.judul) && teks(x.isi));

// Simpanan yang rusak diabaikan, bukan bikin halaman gagal. Simpanan v1 memakai harga mainan (modal 500); dikali 50 jadi harga v2.
// v3: isi dan urutan petaknya berubah. v4: pakai dadu. Giliran yang sedang singgah diselesaikan dulu.
const naikV2 = (s) => {
  const x = (o) => o && Object.fromEntries(Object.entries(o).map(([k, n]) => [k, ['uang', 'harga', 'dibayar'].includes(k) && typeof n === 'number' ? n * 50 : n]));
  return { ...s, v: 2, pemain: s.pemain.map(x), tiba: x(s.tiba) };
};
export const bacaSimpanan = (raw) => {
  try {
    let s = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (s?.v === 1 && Array.isArray(s.pemain)) s = naikV2(s);
    if (s?.v === 2 && Array.isArray(s.pemain)) s = { ...s, v: 3 };
    if (s?.v === 3 && Array.isArray(s.pemain)) { const singgah = s.fase === 'tiba'; s = { ...s, v: 4, fase: singgah ? 'tiba' : 'lempar', tiba: singgah ? { jenis: 'antre' } : null, jalan: null, lagi: false, dadu: null, kembar: 0, hadiah: 0, panen: 0, pemain: s.pemain.map(p => ({ ...p, lv: 1, tunggu: 0, pihak: 1, izin: 0, karneh: p.karneh || 0 })) }; if (singgah) s = lanjut(s); }
    if (Array.isArray(s?.pemain) && s.pemain.some(p => namaBaru(p.keahlian) !== p.keahlian)) s = { ...s, pemain: s.pemain.map(p => ({ ...p, keahlian: namaBaru(p.keahlian) })) };
    return s?.v === 4 && Array.isArray(s.pemain) && s.pemain.length >= 2 && s.pemain[s.giliran] && ['lempar', 'tiba'].includes(s.fase) && s.pemain.every(p => PETAK[p.pos]) ? s : null;
  } catch { return null; }
};

/* Memilih `n` tokoh yang warnanya gampang dibedakan dari `awal` dan satu sama lain. `calon`: [{ kode, warna: [alas, kepala] }]
   dalam urutan acak; yang pertama cukup beda langsung dipakai, kalau tidak ada dipilih yang paling beda. */
const jarakWarna = (a, b) => { const k = (w) => [1, 3, 5].map(i => parseInt(w.slice(i, i + 2), 16)), x = k(a), y = k(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
export const pilihBeda = (calon, awal, n) => {
  const pakai = [awal], hasil = []; let sisa = [...calon];
  while (hasil.length < n && sisa.length) {
    const nilai = (c) => Math.min(...pakai.map(p => Math.min(jarakWarna(c.warna[0], p[0]), jarakWarna(c.warna[1], p[1]) * 1.2)));
    const c = sisa.find(x => nilai(x) > 105) || sisa.reduce((a, b) => (nilai(b) > nilai(a) ? b : a));
    hasil.push(c.kode); pakai.push(c.warna); sisa = sisa.filter(x => x !== c);
  }
  return hasil;
};
