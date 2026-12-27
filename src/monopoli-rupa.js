/* Pilihan tampilan untuk karakter buatan sendiri di Talqeeh Boardgame. Hanya nama dan warnanya; yang menggambar
   monopoli-gambar/tokoh.js, dan yang menampilkan pilihannya monopoli-karakter.jsx. Warna: [terang, gelap]. */
export const KULIT = { cerah: ['#ffd0a8', '#f3a072'], kuning: ['#ffb384', '#ee7b4d'], sawo: ['#f39a66', '#d96a40'], gelap: ['#b87449', '#844629'] };
export const WARNA = {
  hijau: ['#3ccb7f', '#0f8a50'], zamrud: ['#1d9b67', '#0a5a3c'], toska: ['#4fdccb', '#149a9c'], langit: ['#8fd0ff', '#4f97f5'], biru: ['#5a9df0', '#2560b8'], marun: ['#d95f58', '#8f2436'],
  pink: ['#ffb0d0', '#f0629c'], jingga: ['#ffa552', '#f26a1f'], kuning: ['#ffe07a', '#f0ad20'], krem: ['#fff4e0', '#f6d5ab'], putih: ['#ffffff', '#e8e4d2'], hitam: ['#33453f', '#101d18'],
};
const warna = Object.keys(WARNA);
// Pilihan tiap bagian; yang pertama dipakai kalau isinya tidak dikenal.
export const PILIHAN = {
  kulit: Object.keys(KULIT), muka: ['senyum', 'tawa', 'miring', 'kecil'], kacamata: [false, true], janggut: [false, true],
  kepala: ['peci', 'kopiah', 'imamah', 'rambut'], warnaKepala: ['hitam', ...warna.filter(w => w !== 'hitam')], baju: ['koko', 'sarung', 'jubah', 'rompi'], warnaBaju: ['toska', ...warna.filter(w => w !== 'toska')],
  bawa: ['buku', 'kitab', 'teko', 'kantong', 'kunci', 'toa', 'paket'],
};
export const rapikanRupa = (x) => Object.fromEntries(Object.entries(PILIHAN).map(([k, isi]) => [k, isi.includes(x?.[k]) ? x[k] : isi[0]]));
