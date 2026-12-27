/* Bangunan untuk map Gurun Senja dan Iskandariyah, plus fanus untuk Kairo Malam (monopoli-peta.js). Caranya sama dengan
   monopoli-bangunan.js: tiap fungsi mengembalikan Voxel, ukurannya ditentukan waktu ditaruh di monopoli-3d.js. */
import { Voxel, acak } from './monopoli-voxel.js';
import { lengkung, gerigi, menara, kubahUkir, sabit, kurma, piramida, sphinx, unta, flat, museum } from './monopoli-bangunan.js';

const KREM = '#ffe9c0', KREM2 = '#f0cb8b', EMAS = '#ffc322', PUTIH = '#ffffff', KACA = '#4dbdf0', KAYU = '#a8622e', KAYU2 = '#d99255', GELAP = '#8f5a30', TERAKOTA = '#e58a4e', TERANG = '#fff2b0';
const PASIR = '#f0c27c', BATA = ['#f5cc8b', '#e8b86f', '#f8d59a', '#ecbf78'];

export const kuil = () => {
  const v = new Voxel(76, 50, 52);
  v.kotak(0, 0, 0, 76, 2, 52, '#f8dba6');
  // Dua gapura miring, lalu deretan tiang di belakangnya.
  for (const x of [4, 45]) for (let j = 0; j < 40; j++) { const s = Math.floor(j / 7); v.kotak(x + s, 2 + j, 34 + (s >> 1), 27 - s * 2, 1, 13 - (s >> 1) * 2, PASIR); }
  for (const x of [4, 45]) { v.kotak(x + 4, 42, 34, 19, 3, 13, KREM2).kotak(x + 3, 44, 33, 21, 2, 15, KREM); for (let i = 0; i < 4; i++) v.kotak(x + 7 + i * 4, 14 + (i % 2) * 6, 46, 2, 8, 1, GELAP); v.kotak(x + 6, 32, 45, 15, 3, 1, '#4aa7d8').kotak(x + 6, 30, 45, 15, 1, 1, EMAS); }
  v.kotak(29, 2, 36, 18, 24, 8, null).kotak(28, 24, 36, 20, 6, 8, PASIR).kotak(27, 30, 35, 22, 2, 10, KREM).tabung(38, 27, 44, 2, 1, EMAS);
  for (const z of [6, 15, 24]) for (const x of [10, 22, 34, 46, 58]) v.tabung(x + 4, 2, z, 3.2, 22, j => (j % 7 === 6 ? '#e08a4a' : PASIR)).tabung(x + 4, 24, z, u => 3.2 + u * 1.6, 4, KREM);
  for (const z of [6, 15, 24]) v.kotak(9, 28, z - 3, 58, 4, 7, KREM2);
  return v.jorok([GELAP]).bata(PASIR, BATA, 7, 3);
};
export const obelisk = () => { const v = new Voxel(18, 70, 18); v.kotak(1, 0, 1, 16, 3, 16, KREM).kotak(3, 3, 3, 12, 4, 12, KREM2); for (let j = 0; j < 54; j++) { const s = Math.floor(j / 18); v.kotak(5 + s, 7 + j, 5 + s, 8 - s * 2, 1, 8 - s * 2, PASIR); if (j % 6 < 3 && j < 50) v.kotak(8, 7 + j, 12 - s, 2, 1, 1, GELAP).kotak(12 - s, 7 + j, 8, 1, 1, 2, GELAP); } for (let j = 0; j < 3; j++) v.kotak(7 + (j >> 1), 61 + j, 7 + (j >> 1), 4 - (j >> 1) * 2, 1, 4 - (j >> 1) * 2, EMAS); return v; };
export const gunung = (n = 56, h = 40) => {
  const v = new Voxel(n, h + 2, n), c = n / 2, lapis = ['#b5623c', '#c9764a', '#a75536', '#d68a58', '#bd6b42'];
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    let t = 0; for (const [a, b, q, r] of [[0, 0, 1, 0.5], [-0.24, 0.12, 0.72, 0.3], [0.22, 0.18, 0.6, 0.28], [0.08, -0.26, 0.66, 0.26]]) t = Math.max(t, q - Math.hypot((x - c) / n - a, (z - c) / n - b) / r * q);
    const y = Math.floor(h * t * (0.86 + acak(x >> 2, z >> 2) * 0.2)); if (y > 0) for (let j = Math.max(0, y - 9); j <= y; j++) v.set(x, j, z, j > h * 0.82 ? '#f0b384' : lapis[Math.floor(j / 3 + acak(x >> 3, z >> 3)) % 5]);
  }
  return v;
};
export const balon = (a = '#ff5a4e', b = '#ffc322') => {
  const v = new Voxel(37, 58, 37), c = 18;
  for (let j = 0; j < 40; j++) { const u = j / 39, r = u < 0.45 ? 4 + 13 * Math.sin(u / 0.45 * Math.PI / 2) : 17 * Math.sqrt(Math.max(0, 1 - ((u - 0.45) / 0.56) ** 2)), n = Math.ceil(r); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) { const q = Math.hypot(x, z); if (q > r + 0.15 || (q < r - 2.4 && j < 36)) continue; const s = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 6); v.set(c + x, 16 + j, c + z, j === 14 || j === 15 ? PUTIH : s % 2 ? a : b); } }
  v.kotak(c - 4, 0, c - 4, 9, 7, 9, KAYU2).kotak(c - 3, 5, c - 3, 7, 2, 7, null).kotak(c - 5, 6, c - 5, 11, 1, 11, KAYU).kotak(c - 3, 6, c - 3, 7, 1, 7, null).kotak(c - 1, 10, c - 1, 3, 3, 3, TERANG);
  for (const x of [-4, 4]) for (const z of [-4, 4]) v.kotak(c + x, 7, c + z, 1, 10, 1, KAYU); return v;
};
export const tenda = (w = '#b3293a') => { const v = new Voxel(46, 26, 34); for (let x = 2; x < 44; x++) { const h = Math.round(20 - Math.abs(x - 23) * 0.42 - 2 * Math.sin((x - 2) / 41 * Math.PI * 2) ** 2); for (let z = 3; z < 30; z++) { const y = h - Math.round(Math.max(0, 10 - z) * 0.8); if (y > 1) v.kotak(x, y, z, 1, 2, 1, Math.floor(x / 5) % 2 ? w : KREM); } v.kotak(x, 1, 3, 1, Math.max(1, h - 7), 1, '#8a5a3a'); if (x % 3) v.set(x, h - 1, 29, EMAS); } for (const x of [4, 23, 42]) v.kotak(x, 0, 29, 1, x === 23 ? 20 : 12, 1, KAYU); return v.kotak(5, 0, 5, 36, 1, 24, '#d9483b').kotak(7, 1, 7, 32, 1, 20, '#f0a64a').kotak(10, 1, 9, 12, 4, 6, '#3e9bf5').kotak(26, 1, 9, 12, 4, 6, '#17a56b').tabung(23, 1, 20, 3, 4, EMAS); };
export const nubia = (w = '#3f9ee0', p = '#ffb13d') => {
  const v = new Voxel(46, 40, 34); v.kotak(1, 0, 1, 44, 1, 32, KREM).kotak(2, 1, 2, 24, 20, 24, w).kotak(26, 1, 6, 18, 14, 20, p).kotak(2, 20, 2, 24, 2, 24, PUTIH).kotak(26, 14, 6, 18, 2, 20, PUTIH);
  v.kotak(10, 1, 25, 8, 12, 1, KAYU).kotak(4, 9, 25, 4, 6, 1, KACA).kotak(20, 9, 25, 4, 6, 1, KACA).kotak(31, 5, 25, 8, 6, 1, KACA).kotak(43, 5, 11, 1, 6, 8, KACA).jorok([KAYU, KACA]);
  for (let i = 0; i < 24; i += 4) v.kotak(2 + i, 16, 26, 2, 2, 1, EMAS).kotak(4 + i, 17, 26, 2, 2, 1, PUTIH); gerigi(v, 2, 2, 24, 24, 22, w);
  v.tabung(14, 22, 14, 8.4, 2, PUTIH); kubahUkir(v, 14, 24, 14, 8, 1, PUTIH, w); return v.kotak(30, 16, 10, 5, 5, 5, KAYU2).kotak(37, 16, 18, 4, 3, 4, '#17a56b');
};
export const bendungan = () => { const v = new Voxel(70, 34, 40), A = '#d8dfe3', B = '#aebcc5'; v.kotak(0, 0, 0, 70, 1, 40, '#7fb04f').kotak(0, 1, 0, 70, 20, 14, '#2f9fd0').kotak(2, 1, 22, 66, 3, 17, '#49b6df'); for (let j = 0; j < 26; j++) v.kotak(0, 1 + j, 13, 70, 1, 11 - Math.floor(j / 4), j % 6 === 5 ? B : A); for (let x = 7; x < 64; x += 12) { v.kotak(x, 4, 20, 6, 12, 4, '#e8fbff').kotak(x + 1, 2, 22, 4, 4, 4, PUTIH).kotak(x - 2, 1, 15, 2, 26, 8, B); } v.kotak(0, 27, 12, 70, 2, 9, '#566c82').kotak(0, 29, 12, 70, 1, 1, PUTIH).kotak(0, 29, 20, 70, 1, 1, PUTIH); for (let x = 5; x < 68; x += 12) v.kotak(x, 28, 16, 5, 1, 1, PUTIH); return v; };
export const payung = (w = '#ff5a4e') => { const v = new Voxel(38, 36, 32), c = 17; v.tabung(c, 0, 14, 13.5, 1, '#ffe3a6').kotak(c, 0, 14, 2, 28, 2, KAYU2); for (let j = 0; j < 9; j++) { const r = 15 * Math.sqrt(1 - (j / 9.4) ** 2), n = Math.ceil(r); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) { const q = Math.hypot(x, z); if (q <= r && q > r - 4) v.set(c + x, 24 + j, 14 + z, Math.floor((Math.atan2(z, x) / Math.PI + 1) * 5) % 2 ? w : PUTIH); } } v.kotak(c, 32, 14, 2, 3, 2, EMAS); for (let i = 0; i < 16; i++) v.kotak(22, 2 + (i > 9 ? i - 9 : 0), 10 + i, 9, 1, 1, i % 4 ? '#3e9bf5' : PUTIH); return v.kotak(22, 0, 11, 1, 2, 12, KAYU).kotak(30, 0, 11, 1, 2, 12, KAYU).tabung(9, 1, 25, 3, 5, j => (j % 2 ? PUTIH : w)); };
export const oasis = () => { const v = new Voxel(60, 44, 56), k = kurma(13), k2 = kurma(9); v.tabung(30, 0, 28, 26, 1, '#efc47c'); for (let z = 0; z < 56; z++) for (let x = 0; x < 60; x++) { const q = Math.hypot((x - 32) / 17, (z - 32) / 13); if (q < 1.25) v.set(x, 1, z, q < 0.82 ? '#2fb6d8' : q < 1 ? '#7fe0ea' : '#7ccf63'); } for (const [m, a, b] of [[k, -2, 2], [k2, 24, -3], [k2, 2, 24]]) for (let z = 0; z < m.nz; z++) for (let y = 0; y < Math.min(m.ny, 43); y++) for (let x = 0; x < m.nx; x++) { const i = m.ada(x, y, z); if (i) v.set(x + a, y + 1, z + b, m.warna[i]); } return v; };

export const mercusuar = () => {
  const v = new Voxel(39, 112, 39), c = 19, A = '#fbf1dc';
  v.kotak(1, 0, 1, 37, 5, 37, '#c9b48c').kotak(3, 5, 3, 33, 2, 33, KREM2); for (let j = 0; j < 36; j++) { const s = Math.floor(j / 12); v.kotak(8 + s, 7 + j, 8 + s, 23 - s * 2, 1, 23 - s * 2, A); }
  for (const y of [13, 24, 34]) { const s = Math.floor((y - 7) / 12); v.kotak(c - 1, y, 30 - s, 3, 5, 1, KACA).kotak(30 - s, y, c - 1, 1, 5, 3, KACA); } v.kotak(c - 3, 7, 30, 7, 9, 1, KAYU).jorok([KACA, KAYU]);
  v.kotak(7, 43, 7, 25, 2, 25, KREM2); gerigi(v, 7, 7, 25, 25, 45, A);
  v.tabung(c, 45, c, u => 8.4 - u, 26, j => (j % 9 > 5 ? '#e5484d' : A)).tabung(c, 71, c, 9.4, 2, KREM2); for (let i = 0; i < 12; i++) { const s = i * Math.PI / 6; v.kotak(Math.round(c + Math.cos(s) * 8.8), 73, Math.round(c + Math.sin(s) * 8.8), 1, 3, 1, PUTIH); }
  v.tabung(c, 73, c, u => 5.4 - u * 0.6, 14, A).tabung(c, 87, c, 7, 1, KREM2).tabung(c, 88, c, 4.6, 8, TERANG); for (let i = 0; i < 6; i++) { const s = i * Math.PI / 3; v.kotak(Math.round(c + Math.cos(s) * 5.4), 88, Math.round(c + Math.sin(s) * 5.4), 1, 8, 1, '#2a3f4c'); }
  v.tabung(c, 96, c, 6.6, 1, '#c33a3f').kubah(c, 97, c, 6, '#e5484d', 1); return v.kotak(c, 103, c, 1, 5, 1, EMAS);
};
export const qaitbay = () => {
  const v = new Voxel(80, 62, 64), B = '#f3d9a6';
  v.kotak(0, 0, 0, 80, 3, 64, '#c9b48c').kotak(3, 3, 3, 74, 13, 58, B).kotak(9, 12, 9, 62, 5, 46, null).kotak(9, 11, 9, 62, 1, 46, '#d9c08c'); gerigi(v, 3, 3, 74, 58, 16, B);
  for (const [x, z] of [[7, 7], [72, 7], [7, 56], [72, 56]]) v.tabung(x, 3, z, 6.4, 18, B).tabung(x, 21, z, 7.2, 2, KREM2).tabung(x, 23, z, 6.4, 1, B);
  v.kotak(20, 12, 13, 40, 30, 34, B).kotak(20, 40, 13, 40, 2, 34, KREM2); gerigi(v, 20, 13, 40, 34, 42, B); for (const [x, z] of [[21, 14], [58, 14], [21, 45], [58, 45]]) v.tabung(x, 12, z, 5, 36, B).tabung(x, 48, z, 5.6, 2, KREM2).tabung(x, 50, z, 4.6, 1, B);
  lengkung(v, { z: 46, dari: 29, sampai: 52, y: 18, tinggi: 7, jarak: 8, lebar: 4, warna: KACA }); lengkung(v, { z: 46, dari: 29, sampai: 52, y: 30, tinggi: 6, jarak: 8, lebar: 4, warna: KACA }); lengkung(v, { x: 59, dari: 20, sampai: 42, y: 22, tinggi: 7, jarak: 8, lebar: 4, warna: KACA });
  lengkung(v, { z: 60, dari: 34, sampai: 46, y: 3, tinggi: 11, lebar: 12, warna: KAYU }); v.jorok([KACA, KAYU]).bata(B, ['#ecd09a', '#f8e2b6', '#e6c88e']);
  return v.kotak(40, 44, 30, 1, 14, 1, KAYU).kotak(41, 53, 30, 8, 5, 1, '#e5383b').kotak(41, 54, 30, 8, 2, 1, PUTIH);
};
export const abbas = () => {
  const v = new Voxel(84, 104, 74), B = '#fff0d0';
  v.kotak(0, 0, 0, 84, 2, 74, '#eef3f5').kotak(8, 2, 8, 58, 24, 52, B).kotak(8, 26, 8, 58, 2, 52, KREM2).kotak(28, 2, 58, 18, 30, 6, B);
  lengkung(v, { z: 59, dari: 11, sampai: 28, y: 5, tinggi: 13, jarak: 8, lebar: 5, warna: KACA }); lengkung(v, { z: 59, dari: 49, sampai: 64, y: 5, tinggi: 13, jarak: 8, lebar: 5, warna: KACA }); lengkung(v, { x: 65, dari: 12, sampai: 56, y: 5, tinggi: 13, jarak: 9, lebar: 5, warna: KACA });
  lengkung(v, { z: 63, dari: 32, sampai: 42, y: 2, tinggi: 20, lebar: 10, warna: '#0f8f5e' }); v.jorok([KACA, '#0f8f5e']).kotak(31, 25, 64, 12, 3, 1, EMAS).kotak(26, 0, 62, 22, 1, 10, PUTIH); gerigi(v, 8, 8, 58, 52, 28, B); gerigi(v, 28, 58, 18, 6, 32, B);
  v.tabung(37, 28, 34, 15, 8, B).tabung(37, 36, 34, 16, 1, KREM2); for (let i = 0; i < 18; i++) { const s = i * Math.PI / 9; v.kotak(Math.round(37 + Math.cos(s) * 14.8), 30, Math.round(34 + Math.sin(s) * 14.8), 1, 4, 1, KACA); }
  kubahUkir(v, 37, 37, 34, 15, 1.15, '#fff6e2', '#e8c887'); sabit(v, 37, 54, 34); for (const [x, z] of [[17, 17], [57, 17], [17, 51], [57, 51]]) { v.tabung(x, 28, z, 6, 3, B); kubahUkir(v, x, 31, z, 5.8, 1.15, '#fff6e2', '#e8c887'); v.kotak(x, 38, z, 1, 3, 1, EMAS); }
  menara(v, 74, 62, 2); v.kotak(69, 0, 57, 11, 26, 11, B).kotak(69, 26, 57, 11, 1, 11, KREM2); v.kotak(70, 27, 58, 9, 1, 9, B); return v.bata(B, ['#fff6e0', '#fde8c0', '#fff3d8']);
};
export const perpusalex = () => {
  // Cakram miring dari kaca, dindingnya batu abu berukir huruf.
  const v = new Voxel(76, 52, 76), c = 37, r = 34;
  v.tabung(c, 0, c, 37, 1, '#bfe6ef');
  for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { const q = Math.hypot(x, z); if (q > r) continue; const h = Math.round(24 - (z + x * 0.35) * 0.5); if (h < 2) continue; const tepi = q > r - 2.4; for (let y = tepi ? 1 : Math.max(1, h - 2); y <= h; y++) v.set(c + x, y, c + z, y < h ? (tepi && acak(Math.floor(Math.atan2(z, x) * 14), y >> 1) > 0.62 && y > 3 ? '#8d99a3' : '#c5ced4') : tepi ? PUTIH : (x + 70) % 8 < 1 || (z + 70) % 8 < 1 ? '#e7f1f5' : (Math.floor((x + 70) / 8) + Math.floor((z + 70) / 8)) % 3 ? KACA : '#8fdcf7'); }
  return v;
};
export const jembatan = () => { const v = new Voxel(84, 40, 24), A = '#ffe2b4'; v.kotak(0, 14, 3, 84, 5, 18, A).kotak(0, 19, 3, 84, 1, 18, '#566c82').kotak(0, 19, 3, 84, 3, 1, PUTIH).kotak(0, 19, 20, 84, 3, 1, PUTIH); for (let i = 0; i < 6; i++) { const x = i * 14; v.kotak(x, 0, 4, 4, 14, 16, A); for (let k = 0; k < 10; k++) { const h = 14 - Math.round(Math.sqrt(Math.max(0, 25 - (k - 4.5) ** 2)) * 1.1) + 0; v.kotak(x + 4 + k, Math.max(8, h + 3), 4, 1, 14 - Math.max(8, h + 3), 16, A); } } for (const x of [22, 56]) for (const z of [2, 17]) v.kotak(x, 14, z, 6, 17, 5, A).kotak(x + 2, 22, z + (z > 9 ? 4 : 0), 2, 5, 1, KACA).kotak(x - 1, 31, z - 1, 8, 1, 7, KREM2).kubah(x + 3, 32, z + 2, 3, '#e5794a', 1.1); return v.jorok([KACA]).kotak(0, 0, 0, 84, 1, 24, '#49b6df'); };

// Fanus: lampu gantung khas Ramadan. Kacanya menyala di malam hari.
export const FANUS = ['#ff6a5a', '#ffd34d', '#5fe0a0', '#62b8ff'];
export const fanus = (i = 0) => new Voxel(13, 24, 13).tabung(6, 0, 6, 3, 1, '#c98a12').tabung(6, 1, 6, 4.4, 1, EMAS).tabung(6, 2, 6, u => 3.6 + Math.sin(u * Math.PI) * 1.6, 10, FANUS[i % 4]).tabung(6, 12, 6, 4.6, 1, EMAS).kubah(6, 13, 6, 4, '#c98a12', 1.1).kotak(6, 18, 6, 1, 4, 1, EMAS);
export const cemara = () => { const v = new Voxel(17, 38, 17); v.kotak(7, 0, 7, 3, 7, 3, KAYU); for (let j = 0; j < 30; j++) { const r = 7.6 * (1 - j / 31) * (0.72 + (5 - j % 6) * 0.075), n = Math.ceil(r); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) if (Math.hypot(x, z) <= r) v.set(8 + x, 6 + j, 8 + z, acak(x, j, z) > 0.6 ? '#3f9a5c' : j % 6 === 5 ? '#5cb877' : '#2c7f49'); } v.goyang = 0.7; return v; };
export const perahuIkan = (w = '#3e9bf5') => { const v = new Voxel(15, 26, 38), c = 7; for (let z = 0; z < 38; z++) { const u = z < 8 ? z / 8 : z > 28 ? (37 - z) / 9 : 1, r = Math.round(6 * Math.sqrt(Math.max(0, u))); for (let y = 0; y < 6; y++) { const q = Math.round(r * (0.6 + y * 0.08)); v.kotak(c - q, y + (z > 32 ? 1 : 0), z, q * 2 + 1, 1, 1, y === 5 ? PUTIH : y > 3 ? w : '#c33a3f'); } if (r > 2) v.kotak(c - r + 2, 5, z, r * 2 - 3, 1, 1, KAYU2); } return v.kotak(4, 6, 8, 7, 7, 8, PUTIH).kotak(4, 9, 15, 7, 3, 1, KACA).kotak(3, 13, 7, 9, 1, 10, w).kotak(c, 14, 10, 1, 10, 1, KAYU).kotak(c - 2, 6, 22, 5, 2, 5, TERAKOTA); };

// Bangunan dengan bendera merah putih di depannya: Wisma Nusantara dan KBRI.
const merahPutih = (u) => {
  const t = Math.max(u.ny + 6, 46), v = new Voxel(u.nx + 20, t + 2, u.nz + 6), x = u.nx + 3, z = u.nz + 1;
  for (let c = 0; c < u.nz; c++) for (let b = 0; b < u.ny; b++) for (let a = 0; a < u.nx; a++) { const i = u.ada(a, b, c); if (i) v.set(a, b, c, u.warna[i]); }
  v.kotak(x - 3, 0, z - 2, 7, 2, 6, PUTIH).kotak(x, 2, z, 2, t - 3, 2, '#c9d3d9').kotak(x, t - 1, z, 2, 2, 2, EMAS);
  for (let i = 0; i < 15; i++) { const y = t - 13 + Math.round(Math.sin(i / 2.6)); v.kotak(x + 2 + i, y + 6, z, 1, 6, 1, '#e02b30').kotak(x + 2 + i, y, z, 1, 6, 1, PUTIH); }
  return v;
};
export const wisma = () => merahPutih(flat('#fff1d6', '#e2574c', 18));
export const kbri = () => merahPutih(museum());
export const IKON = { wisma, kbri, kuil, obelisk, gunung: () => gunung(), balon: () => balon(), tenda: () => tenda(), nubia: () => nubia(), bendungan, payung: () => payung(), oasis, mercusuar, qaitbay, abbas, perpusalex, jembatan, sphinx, unta, piramida: () => piramida(44) };
