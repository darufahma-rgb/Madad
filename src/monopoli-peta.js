/* Pilihan map Talqeeh Boardgame. Aturannya sama di semua map (src/monopoli.js); yang beda nama tempat, isi kota, dan cuacanya.
   `lahan`: nama dan gambar 15 tempat, urut dari Mulai. `kawasan`: nama lima kawasannya. Bangunannya disusun di monopoli-3d.js.
   Cahaya: `kartun`: warna kedua nadanya dan kuatnya. matahari [warna, kuat], langit [warna atas, warna bawah, kuat], `lingkungan`: seterang apa sekelilingnya. `tepi`: cahaya di pinggir bendanya [warna, kuat]. `cahaya`: { awan, sinar [warna, kuat], langit, tanah, lampu [warna, kuat], nada (olahan warna: pengali di bagian gelap dan terang, kontras, kejenuhan, gelapnya pinggir layar) } untuk Kilau.terangi. `licin`: sekuat apa pantulan di [lantai, papan]. `udara`: warna langit di lobi [atas, dekat cakrawala]. `lampu`: map
   malam, jendela dan lampunya menyala. `latar`: warna halaman yang sekaligus jadi lantai papannya, `tua`: tombol di atasnya. `bayang` dan `pekat`: bayangannya.
   `papan`: warna badan papan, alas tengahnya, dan logonya. `tanah`: tanah di sekitarnya (monopoli-dunia.js): `air`: airnya mulai dari
   [z, x] berapa, `kolam`: [x, z, setengah lebar, setengah panjang], `perahu`: [menyusuri x atau z, di garis mana, laju, mulai]. */
import { PETAK, KAWASAN } from './monopoli.js';

export const PETA = {
  kairo: {
    nama: 'Kairo Siang', ket: "Rute harian Masisir: Darrasah, Hay 'Asyir, Madinat Nasr, sampai kuliah.",
    kartun: { terang: '#fffaf0', teduh: '#a3b8c9', kuat: 1.06 }, matahari: ['#fff4e0', 2.15], langit: ['#ffffff', '#7fc3a4', 0.95], lingkungan: 0.42, tepi: ['#fff1cf', 0.5], cahaya: { awan: 0.5, sinar: ['#ffe2a0', 3], langit: '#e2f0ff', tanah: '#ffe8c2', nada: { gelap: [0.93, 1, 1.05], terang: [1.04, 1.005, 0.95], kontras: 0.26, jenuh: 0.16, sudut: 0.3 } }, licin: [0.3, 0.3], udara: ['#57b8e6', '#fdeecb'], latar: '#0d8159', tua: '#07543b', bayang: '#033323', pekat: 0.50,
    papan: { badan: '#07543b', tengah: '#0b6e4c', tulisan: '#fff6df' },
    tanah: { air: [13.95, null], perahu: [[0, 15.7, 0.011, 0.1], [0, 17.2, -0.008, 0.45], [0, 15.6, 0.011, 0.62]], warna: { a: '#5fc56d', b: '#74d07c', jalan: '#5d6f78', trotoar: '#f0dfb6', plaza: '#f8ecca', air1: '#45c4e0', air2: '#1f9ccb', buih: '#effcff', tepian: '#e8d3a0' } },
  },
  malam: {
    nama: 'Kairo Malam', ket: 'Rute yang sama sesudah Isya, dengan lampu jalan dan fanus menyala.',
    kartun: { terang: '#c3d9d0', teduh: '#5d8494', kuat: 1 }, matahari: ['#d6eadf', 1.15], langit: ['#b9dccb', '#1c4a3a', 0.85], lingkungan: 0.24, tepi: ['#9fe8c4', 0.5], cahaya: { awan: 0.35, sinar: ['#a5ccff', 1.4], langit: '#d2e2ff', tanah: '#ffe2bc', lampu: ['#ffae4a', 1.25], nada: { gelap: [0.84, 0.98, 1.16], terang: [1.1, 1, 0.86], kontras: 0.3, jenuh: 0.2, sudut: 0.5, tinta: '#010f14' } }, licin: [0.46, 0.42], lampu: true, udara: ['#0a2440', '#2b7a74'], latar: '#0a3a2d', tua: '#04251b', bayang: '#01140d', pekat: 0.64,
    papan: { badan: '#04251b', tengah: '#0d4d3a', tulisan: '#ffd76b' },
    tanah: { air: [13.95, null], perahu: [[0, 15.7, 0.011, 0.1], [0, 17.2, -0.008, 0.45], [0, 15.6, 0.011, 0.62]], warna: { a: '#155c4a', b: '#1a6a53', jalan: '#273c4a', trotoar: '#4b7468', plaza: '#3b6759', air1: '#17758c', air2: '#0b4a68', buih: '#8fe0ea', tepian: '#5a7d6a' } },
  },
  gurun: {
    nama: 'Rihlah Gurun', ket: 'Rihlah ke Giza, Siwa, Luxor, Aswan, sampai Dahab dan Jabal Musa.',
    kartun: { terang: '#fff6e2', teduh: '#c4a4a0', kuat: 1.06 }, matahari: ['#ffeccb', 2.3], langit: ['#fff6e6', '#e0a868', 0.95], lingkungan: 0.4, tepi: ['#fff0c4', 0.5], cahaya: { awan: 0.42, sinar: ['#ffdf9c', 3.1], langit: '#eef4ff', tanah: '#ffdcae', nada: { gelap: [0.98, 0.95, 1.03], terang: [1.05, 1, 0.92], kontras: 0.28, jenuh: 0.12, sudut: 0.32, tinta: '#4a2606' } }, licin: [0.09, 0.28], udara: ['#7fd0ec', '#ffeec6'], latar: '#b9772f', tua: '#7a4a14', bayang: '#4a2606', pekat: 0.50,
    papan: { badan: '#07543b', tengah: '#0b6e4c', tulisan: '#fff6df' },
    tanah: { pasir: true, garis: false, kolam: [-5, 16.4, 5, 2.7], warna: { a: '#f0c176', b: '#f6cf8d', jalan: '#d9a35a', trotoar: '#f8dda3', plaza: '#fbe6b8', air1: '#4fd0cf', air2: '#1f9fb0', buih: '#effffb', tepian: '#e3ab60' } },
    lahan: [['Piramida Khufu', 'piramida'], ['Piramida Khafre', 'piramida'], ['Sphinx', 'sphinx'], ['Oasis Siwa', 'oasis'], ['Danau Fayoum', 'nil'], ['Wadi Rayan', 'tenda'], ['Karnak', 'kuil'], ['Lembah Raja', 'gunung'], ['Balon Luxor', 'balon'],
      ['Pulau Philae', 'obelisk'], ['Kampung Nubia', 'nubia'], ['Bendungan Aswan', 'bendungan'], ['Dahab', 'payung'], ['Kafilah Sinai', 'unta'], ['Jabal Musa', 'gunung']],
    kawasan: { azhar: 'Giza', asyir: 'Siwa dan Fayoum', nasr: 'Luxor', nil: 'Aswan', kampus: 'Sinai' },
  },
  iskandariyah: {
    nama: 'Rihlah Iskandariyah', ket: 'Ziarah dan jalan-jalan di tepi laut waktu musim dingin.',
    kartun: { terang: '#f6fbff', teduh: '#93b1c6', kuat: 1.02 }, matahari: ['#f2fbff', 1.75], langit: ['#f0fbff', '#8fd0cc', 1.05], lingkungan: 0.42, tepi: ['#e6fbff', 0.5], cahaya: { awan: 0.6, sinar: ['#e6f5ff', 2.6], langit: '#e4f3ff', tanah: '#f2f0dc', nada: { gelap: [0.88, 1, 1.09], terang: [1.01, 1.01, 1.01], kontras: 0.26, jenuh: 0.17, sudut: 0.34, tinta: '#042c33' } }, licin: [0.5, 0.42], hujan: true, udara: ['#8ccbdc', '#e6f6f2'], latar: '#15737a', tua: '#0a4a52', bayang: '#042c33', pekat: 0.48,
    papan: { badan: '#0a4a52', tengah: '#0f6169', tulisan: '#fff6df' },
    tanah: { pantai: true, air: [14.5, 14.5], perahu: [[0, 16.6, 0.009, 0.3], [1, 16.6, -0.008, 0.42], [0, 18.4, -0.006, 0.6], [1, 18.2, 0.007, 0.7]], warna: { a: '#6fc08c', b: '#82cb9b', jalan: '#566a76', trotoar: '#e9dcbb', plaza: '#f3ead0', air1: '#46c0cc', air2: '#157f9c', buih: '#f2feff', tepian: '#f4dca6' } },
    lahan: [['Masjid Abul Abbas', 'abbas'], ['Masjid Al-Bushiri', 'kubah'], ['Benteng Qaitbay', 'qaitbay'], ['Jembatan Stanley', 'jembatan'], ['Sidi Gaber', 'flat'], ['Sidi Bisyr', 'flat'], ['Mercusuar', 'mercusuar'], ['Pasar Ikan', 'pasar'], ['Pelabuhan Timur', 'nil'],
      ['Taman Montaza', 'taman'], ['Istana Montaza', 'museum'], ['Pantai Maamoura', 'payung'], ['Kampus Iskandariyah', 'kampus'], ["Ma'had Al-Azhar", 'kampus'], ['Perpustakaan Iskandariyah', 'perpusalex']],
    kawasan: { azhar: 'Kota Tua', asyir: 'Corniche', nasr: 'Pelabuhan', nil: 'Montaza', kampus: 'Kawasan Kampus' },
  },
};
// Warna kawasan di papan, sama di semua map.
export const WARNA_KAWASAN = { azhar: '#ef7a35', asyir: '#2f86d1', nasr: '#e0527f', nil: '#f0a81c', kampus: '#17a06b' };
export const PETA_AWAL = 'kairo';
export const petaAda = (id) => (Object.hasOwn(PETA, id || '') ? id : PETA_AWAL);

// 24 petak dengan nama dan gambar menurut map-nya; harga, kawasan, dan urutannya selalu sama.
const siap = {};
export const petakPeta = (id) => {
  const k = petaAda(id); if (siap[k]) return siap[k];
  const ganti = PETA[k].lahan; let n = 0;
  return (siap[k] = PETAK.map(p => { if (!p.kawasan || !ganti) return p; const [nama, gambar] = ganti[n++]; return { ...p, nama, gambar }; }));
};
export const namaKawasan = (id, kawasan) => PETA[petaAda(id)].kawasan?.[kawasan] || KAWASAN[kawasan].nama;
