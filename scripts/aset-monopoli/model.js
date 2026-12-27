/* Isi lembar gambar Talqeeh Boardgame: ikon, gambar kartu, dan tokoh. Dicetak dari model balok yang sama dengan papan 3D-nya
   oleh index.html di folder ini (cara memakainya di cetak.mjs), hasilnya di public/assets/monopoli/. Urutan selnya mengikuti
   LEMBAR di src/monopoli-lembar.js. Tiap isi: [bentuk, arah kamera]. */
import { Voxel } from '../../src/monopoli-voxel.js';
import * as B from '../../src/monopoli-bangunan.js';
import * as L from '../../src/monopoli-bangunan-lain.js';
import { lambang, pohon, panen } from '../../src/monopoli-merek.js';

const EMAS = '#ffc322', EMAS2 = '#f2a30f', TERANG = '#ffe27a', PUTIH = '#ffffff', TINTA = '#2a3f4c', KAYU = '#a8622e', KAYU2 = '#d99255', KERTAS = '#fff8e6', MERAH = '#ef4146', BIRU = '#2f9bf0', HIJAU = '#17b56f', KACA = '#4dbdf0';
const DEPAN = [0.55, 0.42, 1];

const tempel = (v, u, x, y, z) => { for (let c = 0; c < u.nz; c++) for (let b = 0; b < u.ny; b++) for (let a = 0; a < u.nx; a++) { const i = u.ada(a, b, c); if (i) v.set(x + a, y + b, z + c, u.warna[i]); } return v; };
const segi8 = (r, taruh) => { const n = Math.ceil(r), s = r * 0.72; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (Math.max(Math.abs(a), Math.abs(b)) <= s || Math.abs(a) + Math.abs(b) <= r) taruh(a, b, Math.hypot(a, b) < r * 0.36); };
const koin = (v, x, y, z, n, r = 7) => { for (let i = 0; i < n; i++) v.tabung(x, y + i * 3, z, r, 2, EMAS).tabung(x, y + i * 3 + 2, z, r - 0.8, 1, EMAS2); return v.tabung(x, y + n * 3 - 1, z, r, 1, EMAS).tabung(x, y + n * 3 - 1, z, r * 0.55, 1, TERANG); };
const ikat = (v, x, y, z) => {   // segepok uang kertas
  for (let j = 0; j < 9; j++) v.kotak(x, y + j, z, 32, 1, 18, j % 2 ? '#c9f2d8' : '#1fae6f');
  v.kotak(x + 2, y + 8, z + 2, 28, 1, 14, '#53d397').kotak(x + 3, y + 8, z + 3, 26, 1, 12, '#1fae6f').tabung(x + 23, y + 8, z + 9, 3, 1, '#c9f2d8');
  return v.kotak(x + 11, y, z, 7, 9, 18, PUTIH).kotak(x + 11, y + 3, z + 17, 7, 3, 1, EMAS);
};

const piala = (bintang = true) => {
  const v = new Voxel(49, 58, 27), c = 24, d = 13;
  v.kotak(c - 11, 0, d - 9, 23, 7, 19, KAYU).kotak(c - 12, 0, d - 10, 25, 2, 21, '#8a4c20').kotak(c - 7, 2, d + 10, 15, 4, 1, TERANG);
  v.tabung(c, 7, d, 7, 2, EMAS2).tabung(c, 9, d, u => 5 - Math.sin(u * Math.PI) * 2.4, 11, EMAS).tabung(c, 19, d, 4.5, 2, EMAS2);
  for (let j = 0; j < 30; j++) { const r = 11.6 * Math.sqrt(Math.min(1, (j + 1) / 13)); v.tabung(c, 21 + j, d, r, 1, j > 26 ? TERANG : j === 22 ? EMAS2 : EMAS); }
  v.tabung(c, 49, d, 9.6, 2, null).tabung(c, 48, d, 9.6, 1, '#c97f08');
  for (const s of [-1, 1]) for (let a = 0; a <= 40; a++) { const u = -Math.PI / 2 + a / 40 * Math.PI, x = c + s * (11 + Math.cos(u) * 9.5), y = 37 + Math.sin(u) * 8.5; v.kotak(Math.round(x) - 1, Math.round(y) - 1, d - 2, 3, 3, 4, a > 26 ? TERANG : EMAS); }
  if (bintang) segi8(5.4, (a, b, inti) => v.set(c + a, 37 + b, d + 12, inti ? PUTIH : HIJAU).set(c + a, 37 + b, d + 11, HIJAU));
  return v;
};
const suara = (bisu) => {
  const v = new Voxel(44, 40, 15), g = bisu ? '#8fa7b5' : BIRU, t = bisu ? '#b9cbd5' : '#7cc9ff';
  v.kotak(0, 13, 3, 9, 14, 9, g).kotak(0, 24, 3, 9, 3, 9, t);
  for (let i = 0; i < 12; i++) { const h = 7 + i; v.kotak(9 + i, 20 - h, 3 - Math.min(3, i >> 2), 1, h * 2, 9 + Math.min(3, i >> 2) * 2, i > 9 ? t : g); }
  if (bisu) for (let i = 0; i < 16; i++) v.kotak(26 + i, 12 + i, 5, 3, 3, 5, MERAH).kotak(26 + i, 27 - i, 5, 3, 3, 5, MERAH);
  else for (const r of [10, 18]) for (let a = -48; a <= 48; a += 2) { const u = a * Math.PI / 180; v.kotak(Math.round(20 + Math.cos(u) * r), Math.round(19 + Math.sin(u) * r), 5, 3, 3, 5, EMAS); }
  return v;
};
const peta = () => {
  const v = new Voxel(50, 54, 18), dalam = (x) => { const n = x % 32; return Math.round((n < 16 ? n : 32 - n) * 0.45); };
  for (let x = 0; x < 48; x++) {
    const z = dalam(x), sungai = 14 + Math.round(Math.sin(x / 8) * 5);
    for (let y = 0; y < 32; y++) {
      const tepi = x < 2 || x > 45 || y < 2 || y > 29, gelap = Math.floor(x / 16) % 2;
      v.kotak(x, y, z, 1, 1, 2, tepi ? PUTIH : Math.abs(y - sungai) < 3 ? (gelap ? '#35a9e0' : KACA) : (x > 5 && x < 14 && y > 21 && y < 27) || (x > 34 && x < 42 && y > 3 && y < 9) ? '#ffd976' : gelap ? '#63c26b' : '#86de76');
    }
  }
  for (let i = 0; i < 9; i++) { const x = 6 + i * 2; v.kotak(x, 6 + (i * 3) % 5, dalam(x) + 2, 1, 1, 1, PUTIH); }
  for (let j = 0; j < 12; j++) v.tabung(31, 20 + j, 12, j * 0.45 + 0.4, 1, MERAH);
  v.kubah(31, 36, 12, 6, MERAH).tabung(31, 31, 12, 6, 5, MERAH); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b) < 3) v.kotak(31 + a, 36 + b, 16, 1, 1, 2, PUTIH);
  return v;
};
const lampuIde = () => {
  const v = new Voxel(37, 52, 37), c = 18;
  v.tabung(c, 2, c, 5, 3, '#8fa3b0').tabung(c, 5, c, 6.5, 8, j => (j % 3 === 2 ? '#8fa3b0' : '#c9d6de')).tabung(c, 0, c, 3, 2, TINTA);
  for (let j = 0; j < 30; j++) { const y = j - 15, r = j < 9 ? 6.5 + j * 0.75 : Math.sqrt(Math.max(0, 15.2 ** 2 - y * y)); if (r > 0.5) v.tabung(c, 13 + j, c, Math.min(r, 14.6), 1, j > 22 ? '#fff3b8' : j > 8 ? '#ffd94a' : EMAS); }
  for (const [x, z] of [[c - 6, c + 12], [c + 12, c - 6]]) v.kotak(x, 30, z, 3, 6, 3, PUTIH);
  return v;
};

const beasiswa = () => {
  const v = new Voxel(62, 56, 52), c = 27, d = 22, K = '#e8b264', K2 = '#cf9345';
  for (let j = 0; j < 30; j++) { const r = 17.5 * Math.sin(Math.min(1, (j + 9) / 24) * Math.PI / 2) * (j > 18 ? 1 - (j - 18) * 0.052 : 1); v.tabung(c, j, d, r, 1, j % 9 === 8 ? '#dfa553' : K); }
  v.tabung(c, 30, d, 6.4, 3, MERAH).tabung(c, 33, d, u => 6 + u * 4.5, 8, j => (j > 5 ? '#f6cd8b' : K)).tabung(c, 39, d, 7, 2, K2);
  segi8(7.5, (a, b, inti) => { for (let z = 16; z < 19; z++) v.set(c + a, 14 + b, d + z, inti ? PUTIH : HIJAU); });
  koin(v, 49, 0, 34, 4); koin(v, 38, 0, 44, 2); koin(v, 53, 0, 18, 2); return v;
};
const iuran = () => {
  const v = new Voxel(42, 56, 38);
  v.kotak(0, 0, 4, 40, 28, 30, BIRU).kotak(0, 0, 4, 40, 3, 30, '#1c78c4').kotak(-1, 28, 3, 42, 4, 32, '#7cc9ff').kotak(11, 31, 17, 18, 1, 4, TINTA);
  v.kotak(7, 7, 34, 26, 16, 1, PUTIH); segi8(6, (a, b, inti) => v.set(20 + a, 15 + b, 35, inti ? PUTIH : EMAS)); v.kotak(40, 8, 12, 1, 14, 14, PUTIH);
  for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const q = Math.hypot(a, b); if (q <= 9.2) v.kotak(20 + a, 41 + b, 17, 1, 1, 4, q > 7.4 ? EMAS2 : q < 3.6 ? TERANG : EMAS); }
  return v;
};
const catatan = () => {
  const v = new Voxel(54, 40, 50);
  v.kotak(2, 0, 2, 36, 2, 46, HIJAU).kotak(4, 2, 3, 33, 5, 44, KERTAS).kotak(4, 3, 3, 33, 1, 44, '#e8d9b4').kotak(4, 5, 3, 33, 1, 44, '#e8d9b4');
  for (let z = 8; z < 44; z += 5) v.kotak(9, 6, z, z % 3 ? 24 : 17, 1, 1, '#6db7e8'); v.kotak(9, 6, 8, 14, 1, 2, MERAH);
  for (let z = 5; z < 46; z += 4) v.kotak(1, 1, z, 5, 1, 2, TINTA).kotak(1, 1, z, 1, 7, 2, TINTA).kotak(1, 7, z, 5, 1, 2, TINTA);
  // Pensil berdiri miring di atas kertas.
  for (let i = 0; i < 27; i++) { const x = 21 + Math.round(i * 0.75), y = 7 + i, z = 26 - Math.round(i * 0.35); v.kotak(x, y, z, i < 5 ? 1 + (i >> 1) : 5, 1, i < 5 ? 1 + (i >> 1) : 5, i < 2 ? TINTA : i < 5 ? '#ffd9a0' : i > 23 ? '#ff7a9c' : i > 21 ? '#c9d6de' : EMAS); if (i >= 5 && i < 22) v.kotak(x + 4, y, z, 1, 1, 5, EMAS2); }
  return v;
};
const macet = () => {
  const v = new Voxel(56, 42, 60), m = B.taksi();
  v.kotak(0, 0, 0, 46, 1, 60, '#566c82'); for (let z = 2; z < 58; z += 10) v.kotak(22, 0, z, 2, 1, 6, PUTIH).kotak(22, 1, z, 2, 1, 1, null);
  tempel(v, m, 2, 1, 24); tempel(v, m, 26, 1, 4);
  v.kotak(5, 0, 6, 2, 22, 2, TINTA).tabung(6, 0, 7, 3, 2, TINTA).kotak(2, 18, 4, 8, 22, 6, TINTA);
  [[33, '#ff4d42'], [26, '#8a7a34'], [20, '#2f6b47']].forEach(([y, w]) => v.kotak(4, y, 10, 4, 5, 1, w).kotak(10, y, 5, 1, 5, 4, w)); return v;
};
const izin = () => {
  const v = new Voxel(58, 48, 40);
  v.kotak(2, 0, 4, 32, 44, 6, '#0f8f5e').kotak(4, 1, 5, 31, 42, 4, KERTAS).kotak(2, 0, 9, 32, 44, 2, '#13a56d').kotak(2, 0, 4, 2, 44, 7, '#0a6e47');
  segi8(8, (a, b, inti) => v.set(18 + a, 27 + b, 11, inti ? '#13a56d' : EMAS)); v.kotak(9, 38, 11, 18, 2, 1, EMAS).kotak(9, 11, 11, 18, 2, 1, EMAS).kotak(12, 7, 11, 12, 2, 1, EMAS);
  return tempel(v, B.BENDA.syuun(), 29, 0, 12);
};
const rendang = () => {
  const v = new Voxel(58, 34, 46), c = 28, d = 23;
  v.tabung(c, 0, d, 9, 1, TINTA); for (let j = 0; j < 14; j++) v.tabung(c, 1 + j, d, 11 + Math.sqrt(j) * 2.6, 1, j > 11 ? '#5c7686' : '#3a5261');
  v.tabung(c, 13, d, 18.6, 2, null).tabung(c, 12, d, 18, 1, '#8a3d12');
  for (const s of [-1, 1]) v.kotak(c + s * 23 - 3, 12, d - 6, 7, 3, 3, TINTA).kotak(c + s * 23 - 3, 12, d + 4, 7, 3, 3, TINTA).kotak(c + s * 26 - 1, 12, d - 6, 3, 3, 13, TINTA);
  [[-9, -8, 0], [2, -10, 1], [11, -5, 0], [-12, 3, 1], [-1, 1, 2], [9, 7, 1], [-5, 11, 0], [3, 12, 1]].forEach(([x, z, n]) => v.kotak(c + x - 4, 12, d + z - 4, 9, 6 + n * 2, 8, ['#8f4517', '#a4521d', '#7c3a12'][n]).kotak(c + x - 3, 18 + n * 2, d + z - 3, 7, 1, 6, ['#b0622a', '#c47434', '#9c4f1e'][n]));
  v.kotak(c - 13, 19, d - 2, 8, 2, 2, MERAH).kotak(c - 5, 19, d - 2, 2, 2, 2, HIJAU).kotak(c + 7, 20, d - 8, 2, 2, 8, MERAH).kotak(c + 1, 23, d + 1, 8, 1, 4, '#2fae54').kotak(c + 3, 24, d + 2, 4, 1, 2, '#86de76');
  return v;
};
const laptop = () => {
  const v = new Voxel(56, 42, 48), A = '#c9d6de', A2 = '#9fb2bd';
  v.kotak(0, 0, 6, 46, 3, 32, A).kotak(0, 0, 6, 46, 1, 32, A2).kotak(4, 2, 12, 38, 1, 13, TINTA).kotak(16, 2, 28, 14, 1, 7, A2);
  for (let z = 13; z < 25; z += 3) for (let x = 5; x < 41; x += 3) v.kotak(x, 2, z, 2, 1, 2, '#5c7686');
  v.kotak(0, 3, 4, 46, 32, 3, A).kotak(2, 6, 6, 42, 27, 1, '#1c5f94'); for (let j = 0; j < 17; j++) { const w = 17 - j; v.kotak(23 - w, 10 + j, 7, w * 2, 1, 1, EMAS); } v.kotak(22, 15, 7, 2, 7, 1, TINTA).kotak(22, 12, 7, 2, 2, 1, TINTA);
  // Obeng di depannya.
  v.kotak(6, 0, 41, 16, 5, 5, MERAH).kotak(8, 4, 41, 12, 1, 5, '#ff7a6e').kotak(22, 1, 42, 3, 3, 3, A2).kotak(25, 2, 43, 18, 1, 1, A2).kotak(43, 1, 43, 2, 3, 1, A2); return v;
};
const ilmu = () => {
  const v = new Voxel(60, 54, 44), c = 30;
  v.kotak(1, 0, 3, 58, 2, 38, BIRU).kotak(c - 2, 0, 3, 4, 3, 38, '#1c78c4');
  for (let x = 0; x < 27; x++) { const h = 3 + Math.round(Math.sin(Math.min(1, (x + 2) / 27) * Math.PI) * 4); for (const s of [-1, 1]) { const a = s < 0 ? c - 1 - x : c + x; for (let j = 2; j < h + 2; j++) v.kotak(a, j, 5, 1, 1, 34, j % 2 ? KERTAS : '#e8d9b4'); v.kotak(a, h + 2, 5, 1, 1, 34, KERTAS); if (x > 4 && x < 23) for (let z = 10; z < 35; z += 5) if (x < 21 || z % 2) v.set(a, h + 2, z, '#6db7e8').set(a, h + 2, z + 1, '#6db7e8'); } }
  segi8(14, (a, b, inti) => { const q = Math.abs(a) + Math.abs(b); v.kotak(c + a, 36 + b, 20, 1, 1, 6, inti ? PUTIH : q > 11 ? EMAS2 : EMAS); });
  for (const [x, y, z] of [[8, 30, 22], [51, 26, 22], [13, 45, 22], [48, 46, 22]]) v.kotak(x - 1, y, z, 3, 1, 1, TERANG).kotak(x, y - 1, z, 1, 3, 1, TERANG); return v;
};

const karneh = () => {
  const v = new Voxel(64, 56, 12);
  v.kotak(1, 4, 3, 62, 40, 5, PUTIH).kotak(0, 5, 3, 64, 38, 5, PUTIH).kotak(1, 34, 3, 62, 10, 6, HIJAU).kotak(1, 33, 3, 62, 1, 6, EMAS).kotak(1, 4, 3, 62, 3, 6, EMAS);
  v.kotak(6, 11, 8, 18, 19, 1, '#bfe6ff').tabung(15, 11, 8, 0.6, 1, KAYU); for (let b = 0; b < 8; b++) v.kotak(9 + (b > 5 ? b - 5 : 0), 11 + b, 9, 12 - (b > 5 ? (b - 5) * 2 : 0), 1, 1, '#0f8f5e'); v.kotak(11, 19, 9, 8, 7, 1, '#f3c79a').kotak(10, 25, 9, 10, 4, 1, MERAH).kotak(13, 22, 10, 1, 1, 1, TINTA).kotak(16, 22, 10, 1, 1, 1, TINTA);
  for (const [y, w] of [[26, 28], [21, 22], [16, 28], [11, 16]]) v.kotak(30, y, 8, w, 2, 1, y > 25 ? TINTA : '#a9c3cf');
  segi8(4, (a, b, inti) => v.set(9 + a, 39 + b, 9, inti ? PUTIH : EMAS)); v.kotak(17, 38, 9, 34, 2, 1, PUTIH).kotak(27, 44, 4, 10, 4, 3, '#9fb2bd').kotak(29, 47, 4, 2, 8, 3, BIRU).kotak(34, 47, 4, 2, 8, 3, BIRU); return v;
};
const petir = (v, x, y, z) => { for (let j = 0; j < 30; j++) { const a = j < 15 ? j * 0.55 : 3 + (j - 15) * 0.55, w = j < 15 ? 2 + j * 0.45 : 9 - (j - 15) * 0.1; v.kotak(Math.round(x + a), y + j, z, Math.round(w), 1, 5, j % 9 < 2 ? TERANG : EMAS); } return v; };
const padam = () => petir(tempel(new Voxel(66, 52, 40), B.rumahBelajar(2, '#5a6b7c', '#3c4a58'), 0, 0, 2), 40, 2, 26);
const bongkar = () => {
  const v = tempel(new Voxel(70, 60, 44), B.rumahBelajar(2, '#ff8a4d', '#d9602a'), 0, 0, 2);
  for (let i = 0; i < 30; i++) v.kotak(36 + i, 8 + Math.round(i * 0.8), 27, 4, 4, 4, KAYU2); v.kotak(26, 26, 22, 12, 11, 14, '#8fa3b0').kotak(25, 28, 23, 14, 7, 12, '#b9cbd5').kotak(26, 35, 24, 12, 2, 10, '#5c7686');
  for (const [x, z, s] of [[40, 34, 6], [48, 30, 5], [44, 38, 4], [54, 36, 5], [36, 39, 4]]) v.kotak(x, 0, z, s, s - 1, s - 1, '#e58a4e').kotak(x, s - 1, z, s, 1, s - 1, '#ffb98a'); return v;
};

const musik = () => {
  const v = new Voxel(46, 48, 12), W = '#17b56f', T = '#0d7d4c';
  for (const x of [4, 28]) for (let i = 0; i < 14; i++) for (let j = 0; j < 11; j++) if (((i - 6.5) / 7) ** 2 + ((j - 5) / 5.5) ** 2 <= 1) v.kotak(x + i, 1 + j + (x > 9 ? 4 : 0), 2, 1, 1, 8, j < 3 ? T : W);
  v.kotak(14, 7, 3, 4, 34, 6, W).kotak(38, 11, 3, 4, 34, 6, W); for (let i = 0; i < 28; i++) v.kotak(14 + i, 35 + Math.round(i / 7), 2, 1, 9, 8, W).kotak(14 + i, 43 + Math.round(i / 7), 2, 1, 1, 8, EMAS);
  return v;
};

export const IKON = {
  ...B.IKON, ...L.IKON, ...B.BENDA, rumah: () => B.rumahBelajar(2, '#17b56f', '#0d7d4c'), markaz: () => B.markaz('#17b56f', '#0d7d4c'), fanus: () => L.fanus(0), flat: () => B.flat(...B.FLAT[0]), kampus: () => B.kampus(),
  uang: () => koin(koin(ikat(ikat(new Voxel(46, 34, 34), 0, 0, 2), 3, 9, 0), 36, 0, 25, 4, 6.5), 22, 0, 27, 2, 6), piala, bantuan: lampuIde,
  peta: [peta, DEPAN], suara: [() => suara(false), DEPAN], bisu: [() => suara(true), DEPAN], musik: [musik, DEPAN], kartu: [B.BENDA.kartu, DEPAN], mulai: [lambang, [0.32, 0.18, 1]],
};
export const MEREK = { lambang: [lambang, [0.32, 0.18, 1]], panen, ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(n => [`pohon${n}`, () => pohon(n)])) };
export const KARTU = { beasiswa, iuran, catatan, macet, menang: [piala, [0.45, 0.35, 1]], izin: [izin, DEPAN], rendang, laptop: [laptop, [0.6, 0.6, 1]], karneh: [karneh, DEPAN], padam: [padam, DEPAN], bongkar: [bongkar, DEPAN], ilmu: [ilmu, [0.35, 0.75, 1]] };
