/* Pilihan map Talqeeh Boardgame. Aturannya sama di semua map (src/monopoli.js); yang beda nama tempat, isi kota, dan cuacanya.
   `lahan`: nama dan gambar 15 tempat, urut dari Mulai. `kawasan`: nama lima kawasannya. Bangunannya disusun di monopoli-3d.js.
   Cahaya: matahari [warna, kuat, posisi], langit [warna atas, warna bawah, kuat]. `lampu`: seterang apa jendela dan lampu jalan.
   `lembut`: lebar pinggir bayangan dan pekatnya. `bayang`: warna bayangan tokoh. `kilap`: cahaya langit yang memantul di papan
   dan air [warna, kuat]. `kabut`: [warna, mulai, pekat], jaraknya dihitung dari tengah papan. `memantul`: cahaya dari papan yang mengenai kaki bangunan.
   `gambar`: warna cahaya di bangunan dan karakternya. Pinggir papannya sama di semua map: hijau dan emas Talqeeh. */
import { PETAK, KAWASAN } from './monopoli.js';

const BATU_KREM = ['#ffe9ba', '#ffe3ab', '#fbdda2', '#ffedc6', '#fde5b3'];
export const PETA = {
  kairo: {
    nama: 'Kairo Siang', ket: "Rute harian Masisir: Darrasah, Hay 'Asyir, Madinat Nasr, sampai kuliah.",
    matahari: ['#ffedc9', 3.3, [-11, 15, 9]], langit: ['#dff1ff', '#e8b987', 1.5], awan: 0.34, lampu: 0, terang: 1.13, papanTerang: 0,
    lembut: [0.1, 0.94], bayang: '#43305a', kilap: ['#fff3d6', 0.42], memantul: '#5c4a30',
    latar: '#1fb4d6', kabut: null, luar: 'laut', air: ['#8df2ea', '#29d1db', '#0aa7d2'], pasir: '#ffe7b0', nil: '#2bb3e6',
    papan: { muka: '#fff8e6', dasarAir: '#dc9a45', tanah: '#e6c88f', batu: BATU_KREM, rumput: ['#7ccf63', '#95de78', '#62b950'] },
  },
  malam: {
    nama: 'Kairo Malam', ket: 'Rute yang sama sesudah Isya, dengan lampu jalan dan fanus menyala.',
    matahari: ['#b4c8ff', 1.9, [-10, 15, 7]], langit: ['#7a92e6', '#4a3a78', 1.3], awan: 0.25, lampu: 1, terang: 1.12, papanTerang: 0.13,
    lembut: [0.13, 0.9], bayang: '#050a24', kilap: ['#a9c2ff', 0.34], memantul: '#3a2c1c',
    gambar: '#b4bdf0', latar: '#0c1c46', kabut: ['#0c1c46', 14, 55], luar: 'laut', air: ['#2f79a8', '#17508c', '#0d2f66'], pasir: '#c9b48c', nil: '#1b5aa0',
    papan: { muka: '#f3e6c4', dasarAir: '#141f4a', tanah: '#cdb27c', batu: BATU_KREM, rumput: ['#5fae58', '#7cc46b', '#4a9548'] },
  },
  gurun: {
    nama: 'Rihlah Gurun', ket: 'Rihlah ke Giza, Siwa, Luxor, Aswan, sampai Dahab dan Jabal Musa.',
    matahari: ['#ffcb94', 4.1, [-15, 9, 6]], langit: ['#dcc4ea', '#a8705e', 1.35], awan: 0.12, lampu: 0.5, terang: 1.08, papanTerang: 0.03,
    lembut: [0.12, 0.92], bayang: '#4a1f3a', kilap: ['#ffc28a', 0.5], memantul: '#6a3a20',
    gambar: '#ffe0c2', latar: '#e58a56', kabut: ['#ee9a68', 18, 80], luar: 'gurun', air: ['#ffd9a0', '#f6b26a', '#e58a56'], pasir: '#f7c07a', nil: '#3aa3b8',
    papan: { muka: '#ffe9c8', dasarAir: '#8f3f2c', tanah: '#e0b06c', batu: ['#f7d28f', '#f2c87f', '#ecc075', '#fbdba0', '#f4cd88'], rumput: ['#8fbf55', '#a9d46b', '#739f45'] },
    lahan: [['Piramida Khufu', 'piramida'], ['Piramida Khafre', 'piramida'], ['Sphinx', 'sphinx'], ['Oasis Siwa', 'oasis'], ['Danau Fayoum', 'nil'], ['Wadi Rayan', 'tenda'], ['Karnak', 'kuil'], ['Lembah Raja', 'gunung'], ['Balon Luxor', 'balon'],
      ['Pulau Philae', 'obelisk'], ['Kampung Nubia', 'nubia'], ['Bendungan Aswan', 'bendungan'], ['Dahab', 'payung'], ['Kafilah Sinai', 'unta'], ['Jabal Musa', 'gunung']],
    kawasan: { azhar: 'Giza', asyir: 'Siwa dan Fayoum', nasr: 'Luxor', nil: 'Aswan', kampus: 'Sinai' },
  },
  iskandariyah: {
    nama: 'Rihlah Iskandariyah', ket: 'Ziarah dan jalan-jalan di tepi laut waktu musim dingin.',
    matahari: ['#d5e2f2', 1.7, [-9, 16, 8]], langit: ['#c3d4e4', '#76869a', 1.75], awan: 0.6, lampu: 0.75, terang: 1, papanTerang: 0.04, hujan: true,
    lembut: [0.2, 0.78], bayang: '#14283a', kilap: ['#dcebf5', 0.36], memantul: '#26303a',
    gambar: '#d9e4ec', latar: '#4f7f98', kabut: ['#6d97ab', 13, 52], luar: 'laut', air: ['#9fd0d2', '#4e96a8', '#32708a'], pasir: '#dcc9a0', nil: '#4a93ab',
    papan: { muka: '#f7fafc', dasarAir: '#5b7f97', tanah: '#b7bfc6', batu: ['#dfe5e8', '#d3dbe0', '#e8ecee', '#cbd5db', '#dae1e5'], rumput: ['#6cb56a', '#86c97f', '#549c55'] },
    lahan: [['Masjid Abul Abbas', 'abbas'], ['Masjid Al-Bushiri', 'kubah'], ['Benteng Qaitbay', 'qaitbay'], ['Jembatan Stanley', 'jembatan'], ['Sidi Gaber', 'flat'], ['Sidi Bisyr', 'flat'], ['Mercusuar', 'mercusuar'], ['Pasar Ikan', 'pasar'], ['Pelabuhan Timur', 'nil'],
      ['Taman Montaza', 'taman'], ['Istana Montaza', 'museum'], ['Pantai Maamoura', 'payung'], ['Kampus Iskandariyah', 'kampus'], ["Ma'had Al-Azhar", 'kampus'], ['Perpustakaan Iskandariyah', 'perpusalex']],
    kawasan: { azhar: 'Kota Tua', asyir: 'Corniche', nasr: 'Pelabuhan', nil: 'Montaza', kampus: 'Kawasan Kampus' },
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
