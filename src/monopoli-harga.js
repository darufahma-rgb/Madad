/* Harga toko Talqeeh Boardgame, dalam token Talqeeh (saldo yang sama dengan fitur AI). Dipakai layar tokonya (monopoli-toko.jsx) dan
   server (api/_lib/game-toko.js); yang ditagih selalu harga di server.

   Tokonya jalan pintas: semua yang dijual di sini juga terbuka gratis dari belajar dan petualangan. Harganya tetap, tidak ada undian,
   dan yang sudah dibeli jadi milik akun itu seterusnya. Gelar Rahhalah, bintang, level, dan poin ilmu tidak dijual. */
export const HARGA = {
  karakter: { thalib: 2500, mulazim: 5000, bahits: 8000, azhariy: 11000, syaikh: 15000 },
  kekuatan: { kenal: 1000, nego: 1500, tamu: 2000, ramai: 2500, lagi: 3000, lobi: 3500, tameng: 4000 },
  barang: { termos: 800, stempel: 1200, fanus: 1500, kunciwisma: 2000, jaket: 2000, suar: 2500, pelana: 2500, petarihlah: 4000 },
};
export const kunciToko = (jenis, kode) => `${jenis}:${kode}`;
// Harga satu barang, atau null kalau tidak dijual.
export const hargaToko = (jenis, kode) => (typeof jenis === 'string' && typeof kode === 'string' && Object.hasOwn(HARGA, jenis) && Object.hasOwn(HARGA[jenis], kode) ? HARGA[jenis][kode] : null);
// `t.beli`: salinan daftar milik akun dari server, ['karakter:thalib', ...]. Yang tidak dijual diabaikan.
export const dibeli = (t, jenis, kode) => hargaToko(jenis, kode) != null && Array.isArray(t?.beli) && t.beli.includes(kunciToko(jenis, kode));
