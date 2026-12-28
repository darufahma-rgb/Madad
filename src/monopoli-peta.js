/* Pilihan map Talqeeh Boardgame. Aturannya sama di semua map (src/monopoli.js); yang beda nama tempat, isi kota, dan cuacanya.
   `lahan`: nama dan gambar 15 tempat, urut dari Mulai. `kawasan`: nama lima kawasannya. Bangunannya disusun di monopoli-3d.js.
   Cahaya: matahari [warna, kuat], langit [warna atas, warna bawah, kuat], `lingkungan`: seterang apa sekelilingnya. `lampu`: map
   malam, jendela dan lampunya menyala. `latar`: warna halaman yang sekaligus jadi lantai papannya, `tua`: tombol di atasnya. `bayang` dan `pekat`: bayangannya.
   `papan`: warna badan papan, alas tengahnya, dan logonya. */
import { PETAK, KAWASAN } from './monopoli.js';

export const PETA = {
  kairo: {
    nama: 'Kairo Siang', ket: "Rute harian Masisir: Darrasah, Hay 'Asyir, Madinat Nasr, sampai kuliah.",
    matahari: ['#fff4e0', 2.15], langit: ['#ffffff', '#7fc3a4', 0.95], lingkungan: 0.42, latar: '#0d8159', tua: '#07543b', bayang: '#033323', pekat: 0.36,
    papan: { badan: '#07543b', tengah: '#0b6e4c', tulisan: '#fff6df' },
  },
  malam: {
    nama: 'Kairo Malam', ket: 'Rute yang sama sesudah Isya, dengan lampu jalan dan fanus menyala.',
    matahari: ['#d6eadf', 1.15], langit: ['#b9dccb', '#1c4a3a', 0.85], lingkungan: 0.24, lampu: true, latar: '#0a3a2d', tua: '#04251b', bayang: '#01140d', pekat: 0.5,
    papan: { badan: '#04251b', tengah: '#0d4d3a', tulisan: '#ffd76b' },
  },
  gurun: {
    nama: 'Rihlah Gurun', ket: 'Rihlah ke Giza, Siwa, Luxor, Aswan, sampai Dahab dan Jabal Musa.',
    matahari: ['#ffeccb', 2.3], langit: ['#fff6e6', '#e0a868', 0.95], lingkungan: 0.4, latar: '#b9772f', tua: '#7a4a14', bayang: '#4a2606', pekat: 0.36,
    papan: { badan: '#07543b', tengah: '#0b6e4c', tulisan: '#fff6df' },
    lahan: [['Piramida Khufu', 'piramida'], ['Piramida Khafre', 'piramida'], ['Sphinx', 'sphinx'], ['Oasis Siwa', 'oasis'], ['Danau Fayoum', 'nil'], ['Wadi Rayan', 'tenda'], ['Karnak', 'kuil'], ['Lembah Raja', 'gunung'], ['Balon Luxor', 'balon'],
      ['Pulau Philae', 'obelisk'], ['Kampung Nubia', 'nubia'], ['Bendungan Aswan', 'bendungan'], ['Dahab', 'payung'], ['Kafilah Sinai', 'unta'], ['Jabal Musa', 'gunung']],
    kawasan: { azhar: 'Giza', asyir: 'Siwa dan Fayoum', nasr: 'Luxor', nil: 'Aswan', kampus: 'Sinai' },
  },
  iskandariyah: {
    nama: 'Rihlah Iskandariyah', ket: 'Ziarah dan jalan-jalan di tepi laut waktu musim dingin.',
    matahari: ['#f2fbff', 1.75], langit: ['#f0fbff', '#8fd0cc', 1.05], lingkungan: 0.42, hujan: true, latar: '#15737a', tua: '#0a4a52', bayang: '#042c33', pekat: 0.34,
    papan: { badan: '#0a4a52', tengah: '#0f6169', tulisan: '#fff6df' },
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
