/* Sepuluh dadu Talqeeh Boardgame: isinya saja. Aturan mainnya di monopoli.js, gambarnya di monopoli-muka-dadu.js, geraknya di
   monopoli-dadu.js.

   Tiap pemain membawa satu dadu, dipilih sebelum main. Angkanya selalu diundi dengan cara yang sama untuk semua dadu; yang berbeda
   cuma tampilannya dan bonus kecilnya, yang akibatnya selalu sama dan terpakai sendiri sebanyak `kali` tiap permainan. Hanya Langit
   Sahara yang bertanya dulu. `syarat`: catatan main yang membukanya, sama seperti andalan (monopoli-liontin.js); yang terkunci juga
   bisa dibuka dengan token (monopoli-harga.js). Kodenya tersimpan di catatan pembelian, jadi jangan diganti. */
import { dibeli } from './monopoli-harga.js';

export const DADU = {
  talqeeh: { nama: 'Dadu Talqeeh', ket: 'Dadu bawaan, tanpa bonus.', kali: 0 },
  kayu: { nama: 'Kayu Arabesque', ket: 'Jumlah dadumu 5 ke bawah, dapat 1.000 LE.', kali: 2, nilai: 1000, syarat: ['main', 3] },
  syai: { nama: 'Gelas Syai', ket: 'Dadumu kembar, dapat 1 kali memilih ganjil atau genap.', kali: 3, syarat: ['benar', 40] },
  kertas: { nama: 'Kertas Diktat', ket: 'Jumlah dadumu 7, dapat 1 bantuan soal.', kali: 3, syarat: ['benar', 70] },
  batu: { nama: 'Batu Piramida', ket: "Bayar keluar dari Syu'un cukup separuh.", kali: 3, syarat: ['main', 10] },
  marmer: { nama: 'Marmer Masjid', ket: 'Jumlah dadumu 8 ke atas, numpang di giliran itu 30% lebih murah.', kali: 3, nilai: 0.7, syarat: ['benar', 120] },
  lampu: { nama: 'Fanus', ket: 'Dadumu kembar, kekuatanmu terisi 1.', kali: 3, syarat: ['menang', 3] },
  kristal: { nama: 'Kristal Nil', ket: 'Jumlah dadumu genap, sewa di giliran itu 10% lebih murah.', kali: 3, nilai: 0.9, syarat: ['benar', 180] },
  kuningan: { nama: 'Kuningan Khan Khalili', ket: 'Berhenti di rumah sendiri, dapat 2.000 LE.', kali: 3, nilai: 2000, syarat: ['menang', 6] },
  langit: { nama: 'Langit Sahara', ket: 'Sekali di paruh pertama permainan, boleh melempar ulang.', kali: 1, syarat: ['benar', 300] },
};
export const DADU_AWAL = 'talqeeh';
export const adaDadu = (k) => typeof k === 'string' && Object.hasOwn(DADU, k);
export const gambarDadu = (kode) => `dadu-${kode}`;   // nama ikonnya
export const koleksiDadu = (t) => Object.entries(DADU).map(([kode, { syarat }]) => { const [apa, target] = syarat || ['benar', 0], n = Math.min(target, t?.[apa] || 0); return { kode, apa, n, target, buka: n >= target || dibeli(t, 'dadu', kode) }; });
// Dadu yang dipakai, dari pilihan yang tersimpan. Yang belum terbuka diganti dadu bawaan.
export const daduKu = (t, pilih) => (koleksiDadu(t).find(x => x.kode === pilih)?.buka ? pilih : DADU_AWAL);
// `p.dadu` = { [kode]: sisa pakainya }, isinya selalu satu. Permainan yang disimpan sebelum ada dadu ini memakai dadu bawaan.
export const isiDadu = (kode) => { const k = adaDadu(kode) ? kode : DADU_AWAL; return { [k]: DADU[k].kali }; };
export const daduDari = (p) => Object.keys(p?.dadu || {}).find(adaDadu) || DADU_AWAL;
