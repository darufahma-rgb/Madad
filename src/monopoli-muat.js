/* Yang dimuat di halaman loading Talqeeh Boardgame. Satu tugas: [beratnya dalam KB, kerjanya], dan kerjanya boleh melaporkan kemajuannya
   sendiri (0 sampai 1). Yang gagal dilewati, karena permainannya tetap jalan memakai gambar penggantinya. */
export const muatSemua = (tugas, lapor = () => {}) => {
  const maju = tugas.map(() => 0), total = tugas.reduce((n, [b]) => n + b, 0) || 1, kabar = (i, x) => { maju[i] = Math.max(maju[i], Math.min(1, x)); lapor(tugas.reduce((n, [b], k) => n + b * maju[k], 0) / total); };
  return Promise.all(tugas.map(([, kerja], i) => Promise.resolve().then(() => kerja((x) => kabar(i, x))).catch(e => console.warn('Ada yang gagal dimuat:', e)).then(() => kabar(i, 1))));
};
const gambar = (src) => new Promise(r => { const g = new Image(); g.onload = g.onerror = r; g.src = src; });

const bangunan = (peta) => [1500, (lapor) => import('./monopoli-bangunan.js').then(m => m.muatBangunan(peta, 25000, lapor))];
const model = (nama) => [270, () => import('./monopoli-tokoh3d.js').then(m => m.muatModel(nama))];
// `nama`: karakter pemainnya. `lembar`: alamat gambar yang dipakai layarnya.
export const bekalLobi = ({ peta, nama, lembar, huruf }) => [[330, () => import('./monopoli-pentas.js')], model(nama), bangunan(peta), ...lembar.map(x => [150, () => gambar(x)]), [40, huruf]];
export const bekalPapan = ({ peta, nama, lembar }) => [[330, () => import('./monopoli-3d.js')], ...[...new Set(nama)].map(model), bangunan(peta), ...lembar.map(x => [50, () => gambar(x)])];

// Yang sudah pernah selesai dimuat selama halaman ini terbuka tidak perlu ditunggu lagi.
const beres = new Set();
export const sudahMuat = (kunci) => beres.has(kunci), tandaiMuat = (kunci) => { beres.add(kunci); };
