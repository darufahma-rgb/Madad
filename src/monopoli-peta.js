/* Pilihan map Talqeeh Boardgame. Aturannya sama di semua map (src/monopoli.js); yang beda nama tempat, isi kota, dan cuacanya.
   `lahan`: nama dan gambar 15 tempat, urut dari Mulai. `kawasan`: nama lima kawasannya. Bangunannya disusun di monopoli-3d.js.
   Cahaya: matahari [warna, kuat, posisi], langit [warna atas, warna bawah, kuat]. `lampu`: seterang apa jendela dan lampu jalan.
   `lembut`: lebar pinggir bayangan dan pekatnya. `bayang`: warna bayangan tokoh. `kilap`: cahaya langit yang memantul di papan
   dan air [warna, kuat]. `kabut`: [warna, mulai, pekat], jaraknya dihitung dari tengah papan. `memantul`: cahaya dari papan yang mengenai kaki bangunan.
   `gambar`: warna cahaya di bangunan dan karakternya. Pinggir papannya sama di semua map: hijau dan emas.
   `papan.tengah`: [warna pinggir, warna tengah, garis motif] hamparan di tengah papan; `tulisan`: warna nama permainannya. */
import { PETAK, KAWASAN } from './monopoli.js';

export const PETA = {
  kairo: {
    nama: 'Kairo Siang', ket: "Rute harian Masisir: Darrasah, Hay 'Asyir, Madinat Nasr, sampai kuliah.",
    matahari: ['#fff1de', 3.2, [-11, 15, 9]], langit: ['#fff8e8', '#b9cfa8', 1.55], awan: 0.16, lampu: 0, terang: 1.12, papanTerang: 0,
    lembut: [0.08, 0.86], bayang: '#0a3a28', kilap: ['#ffffff', 0.16], memantul: '#5a4a24',
    latar: '#166347', kabut: null, luar: 'laut', air: ['#86dccb', '#2fa796', '#14706a'], pasir: '#f0dcae',
    papan: { muka: '#fffaf0', tanah: '#ecd08a', tengah: ['#2c9166', '#46b083', 'rgba(255,255,255,.13)'], tulisan: '#d9f2e2' },
  },
  malam: {
    nama: 'Kairo Malam', ket: 'Rute yang sama sesudah Isya, dengan lampu jalan dan fanus menyala.',
    matahari: ['#c9e6d2', 1.9, [-10, 15, 7]], langit: ['#86bfa4', '#24523f', 1.3], awan: 0.16, lampu: 1, terang: 1.12, papanTerang: 0.13,
    lembut: [0.11, 0.88], bayang: '#04160f', kilap: ['#a8dcc0', 0.2], memantul: '#2a3420',
    gambar: '#b9d3c4', latar: '#0a2419', kabut: ['#0a2419', 14, 55], luar: 'laut', air: ['#2f8a7c', '#12524a', '#08302b'], pasir: '#cdb27a',
    papan: { muka: '#f3ead2', tanah: '#cbb073', tengah: ['#1d6b4a', '#2f8a62', 'rgba(255,255,255,.1)'], tulisan: '#c6e6d2' },
  },
  gurun: {
    nama: 'Rihlah Gurun', ket: 'Rihlah ke Giza, Siwa, Luxor, Aswan, sampai Dahab dan Jabal Musa.',
    matahari: ['#ffdcb4', 3.7, [-15, 9, 6]], langit: ['#fff0d2', '#c98a50', 1.4], awan: 0.08, lampu: 0.5, terang: 1.08, papanTerang: 0.03,
    lembut: [0.1, 0.9], bayang: '#5a3410', kilap: ['#ffd0a0', 0.2], memantul: '#6a3a20',
    gambar: '#fff0e0', latar: '#e0ab52', kabut: ['#e6b660', 18, 80], luar: 'gurun', air: ['#f6d99a', '#e9c06c', '#d29a42'], pasir: '#f3cf88',
    papan: { muka: '#fff3e2', tanah: '#f0c980', tengah: ['#2f8f66', '#4fb184', 'rgba(255,240,200,.16)'], tulisan: '#f6ecc9' },
    lahan: [['Piramida Khufu', 'piramida'], ['Piramida Khafre', 'piramida'], ['Sphinx', 'sphinx'], ['Oasis Siwa', 'oasis'], ['Danau Fayoum', 'nil'], ['Wadi Rayan', 'tenda'], ['Karnak', 'kuil'], ['Lembah Raja', 'gunung'], ['Balon Luxor', 'balon'],
      ['Pulau Philae', 'obelisk'], ['Kampung Nubia', 'nubia'], ['Bendungan Aswan', 'bendungan'], ['Dahab', 'payung'], ['Kafilah Sinai', 'unta'], ['Jabal Musa', 'gunung']],
    kawasan: { azhar: 'Giza', asyir: 'Siwa dan Fayoum', nasr: 'Luxor', nil: 'Aswan', kampus: 'Sinai' },
  },
  iskandariyah: {
    nama: 'Rihlah Iskandariyah', ket: 'Ziarah dan jalan-jalan di tepi laut waktu musim dingin.',
    matahari: ['#e2f2ec', 1.75, [-9, 16, 8]], langit: ['#dcf0ea', '#7fa89c', 1.75], awan: 0.4, lampu: 0.75, terang: 1.02, papanTerang: 0.04, hujan: true,
    lembut: [0.18, 0.78], bayang: '#0a3336', kilap: ['#e0f5f0', 0.3], memantul: '#2a4640',
    gambar: '#e0eee9', latar: '#1f7f78', kabut: ['#3a968c', 13, 52], luar: 'laut', air: ['#8fd8cc', '#3f9f98', '#1f736e'], pasir: '#ecdcae',
    papan: { muka: '#fbf7ec', tanah: '#dccf9f', tengah: ['#24837c', '#3fa79c', 'rgba(255,255,255,.13)'], tulisan: '#d6f2ec' },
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
