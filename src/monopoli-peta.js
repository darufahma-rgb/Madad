/* Pilihan map Talqeeh Boardgame. Aturannya sama di semua map (src/monopoli.js); yang beda nama tempat, isi kota, dan cuacanya.
   `lahan`: nama dan gambar 15 tempat, urut dari Mulai. `kawasan`: nama lima kawasannya. Bangunannya disusun di monopoli-3d.js.
   Cahaya: matahari [warna, kuat, posisi], langit [warna atas, warna bawah, kuat]. `lampu`: seterang apa jendela dan lampu jalan. */
import { PETAK, KAWASAN } from './monopoli.js';

const BATU_KREM = ['#ffe9ba', '#ffe3ab', '#fbdda2', '#ffedc6', '#fde5b3'];
export const PETA = {
  kairo: {
    nama: 'Kairo Siang', ket: 'Al-Azhar, pasar, dan Sungai Nil di siang yang cerah.',
    matahari: ['#ffedc9', 3.3, [-11, 15, 9]], langit: ['#dff1ff', '#e8b987', 1.5], awan: 0.34, lampu: 0, terang: 1.13, papanTerang: 0,
    latar: '#1fb4d6', kabut: null, luar: 'laut', air: ['#8df2ea', '#29d1db', '#0aa7d2'], pasir: '#ffe7b0', nil: '#2bb3e6',
    papan: { sisi: '#fff3d6', muka: '#fff8e6', kaki: '#dc9a45', hias: '#0f9d68', tanah: '#e6c88f', batu: BATU_KREM, rumput: ['#7ccf63', '#95de78', '#62b950'] },
  },
  malam: {
    nama: 'Kairo Malam', ket: 'Lampu jalan, fanus, dan jendela yang menyala.',
    matahari: ['#b4c8ff', 1.9, [-10, 15, 7]], langit: ['#7a92e6', '#4a3a78', 1.3], awan: 0.25, lampu: 1, terang: 1.12, papanTerang: 0.13,
    latar: '#0c1c46', kabut: ['#0c1c46', 34, 70], luar: 'laut', air: ['#2f79a8', '#17508c', '#0d2f66'], pasir: '#c9b48c', nil: '#1b5aa0',
    papan: { sisi: '#2a3b78', muka: '#f3e6c4', kaki: '#141f4a', hias: '#e8b440', tanah: '#cdb27c', batu: BATU_KREM, rumput: ['#5fae58', '#7cc46b', '#4a9548'] },
  },
  gurun: {
    nama: 'Gurun Senja', ket: 'Piramida, unta, dan balon udara saat matahari turun.',
    matahari: ['#ffab5e', 5.4, [-15, 8, 6]], langit: ['#c9a6e8', '#8a4a6a', 1.15], awan: 0.12, lampu: 0.5, terang: 1.08, papanTerang: 0.03,
    latar: '#e58a56', kabut: ['#ee9a68', 42, 110], luar: 'gurun', air: ['#ffd9a0', '#f6b26a', '#e58a56'], pasir: '#f7c07a', nil: '#3aa3b8',
    papan: { sisi: '#d9774a', muka: '#ffe9c8', kaki: '#8f3f2c', hias: '#ffd062', tanah: '#e0b06c', batu: ['#f7d28f', '#f2c87f', '#ecc075', '#fbdba0', '#f4cd88'], rumput: ['#8fbf55', '#a9d46b', '#739f45'] },
    lahan: [['Piramida Khufu', 'piramida'], ['Piramida Khafre', 'piramida'], ['Sphinx', 'sphinx'], ['Oasis Siwa', 'oasis'], ['Danau Fayoum', 'nil'], ['Wadi Rayan', 'tenda'], ['Karnak', 'kuil'], ['Lembah Raja', 'gunung'], ['Balon Luxor', 'balon'],
      ['Pulau Philae', 'obelisk'], ['Kampung Nubia', 'nubia'], ['Bendungan Aswan', 'bendungan'], ['Dahab', 'payung'], ['Kafilah Sinai', 'unta'], ['Jabal Musa', 'gunung']],
    kawasan: { azhar: 'Giza', nasr: 'Siwa dan Fayoum', kairo: 'Luxor', nil: 'Aswan', kampus: 'Sinai' },
  },
  iskandariyah: {
    nama: 'Iskandariyah Hujan', ket: 'Kota pelabuhan di musim dingin, dengan mercusuar yang berputar.',
    matahari: ['#d5e2f2', 1.7, [-9, 16, 8]], langit: ['#c3d4e4', '#76869a', 1.75], awan: 0.6, lampu: 0.75, terang: 1, papanTerang: 0.04, hujan: true,
    latar: '#4f7f98', kabut: ['#6d97ab', 30, 74], luar: 'laut', air: ['#9fd0d2', '#4e96a8', '#32708a'], pasir: '#dcc9a0', nil: '#4a93ab',
    papan: { sisi: '#e9f1f6', muka: '#f7fafc', kaki: '#5b7f97', hias: '#2b7fb5', tanah: '#b7bfc6', batu: ['#dfe5e8', '#d3dbe0', '#e8ecee', '#cbd5db', '#dae1e5'], rumput: ['#6cb56a', '#86c97f', '#549c55'] },
    lahan: [['Masjid Abul Abbas', 'abbas'], ['Benteng Qaitbay', 'qaitbay'], ['Pasar Manshiyya', 'pasar'], ['Stanley', 'jembatan'], ['Sidi Gaber', 'flat'], ['Sidi Bisyr', 'flat'], ['Mercusuar', 'mercusuar'], ['Pasar Ikan', 'pasar'], ['Pelabuhan Timur', 'nil'],
      ['Taman Montaza', 'taman'], ['Istana Montaza', 'museum'], ['Pantai Maamoura', 'payung'], ['Kampus Iskandariyah', 'kampus'], ["Ma'had Al-Azhar", 'kampus'], ['Perpustakaan Iskandariyah', 'perpusalex']],
    kawasan: { azhar: 'Kota Tua', nasr: 'Corniche', kairo: 'Pelabuhan', nil: 'Montaza', kampus: 'Kawasan Kampus' },
  },
};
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
