/* Bangunan dan benda kota Talqeeh Boardgame, disusun dari balok kecil (monopoli-voxel.js). Bentuk kasarnya dibuat dulu,
   lalu .halus() memecah tiap balok jadi 2 x 2 x 2 dan rinciannya (bata, jendela menjorok, kubah bulat) ditambahkan.
   Tiap fungsi mengembalikan Voxel; ukurannya di layar ditentukan `skala` waktu ditaruh (monopoli-3d.js). */
import { Voxel, acak } from './monopoli-voxel.js';

const KREM = '#ffe9c0', KREM2 = '#f0cb8b', EMAS = '#ffc322', PUTIH = '#ffffff', KACA = '#4dbdf0', KAYU = '#a8622e', KAYU2 = '#d99255', GELAP = '#8f5a30', TINTA = '#2a3f4c';
const DAUN = '#2fae54', DAUN2 = '#54c964', DAUN3 = '#86de76', TERAKOTA = '#e58a4e', HIJAU = '#0f8f5e';
const BATA_KREM = ['#ffe2b0', '#fbe0ad', '#fff0d2', '#f7d9a2'];

// Deret lengkung di sisi depan (z) atau samping (x) sebuah balok.
export const lengkung = (v, { z, x, dari, sampai, y, tinggi, jarak = 4, lebar = 2, warna = GELAP }) => {
  for (let i = dari; i + lebar <= sampai; i += jarak) for (let j = 0; j < tinggi; j++) for (let k = 0; k < lebar; k++) {
    const potong = lebar > 5 ? (j === tinggi - 1 ? 2 : j === tinggi - 2 ? 1 : 0) : j === tinggi - 1 && lebar > 2 ? 1 : 0;
    if (k < potong || k >= lebar - potong) continue;
    z != null ? v.set(i + k, y + j, z, warna) : v.set(x, y + j, i + k, warna);
  }
};
// Gerigi berundak di sepanjang tepi atap.
export const gerigi = (v, x, z, w, d, y, c) => {
  const satu = (i, k) => { const n = i % 6; if (n < 4) v.kotak(k[0], y, k[1], 1, n === 0 || n === 3 ? 1 : 3, 1, c); };
  for (let i = 0; i < w; i++) { satu(i, [x + i, z]); satu(i, [x + i, z + d - 1]); } for (let i = 0; i < d; i++) { satu(i, [x, z + i]); satu(i, [x + w - 1, z + i]); }
};
export const sabit = (v, x, y, z) => v.kotak(x, y, z, 1, 4, 1, EMAS).set(x - 1, y + 4, z, EMAS).set(x - 1, y + 5, z, EMAS).set(x, y + 6, z, EMAS).set(x + 1, y + 6, z, EMAS).set(x + 1, y + 4, z, EMAS);

// Bintang segi delapan (persegi dan wajik ditumpuk) dan bulan sabit. `taruh(a, b)` memasang satu balok di bidangnya.
const bintang8 = (r, taruh, inti) => { const n = Math.ceil(r), s = r * 0.72; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (Math.max(Math.abs(a), Math.abs(b)) <= s || Math.abs(a) + Math.abs(b) <= r) taruh(a, b, inti && Math.hypot(a, b) < r * 0.34); };
const bulan = (r, taruh) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) <= r + 0.2 && Math.hypot(a - r * 0.5, b - r * 0.15) > r * 0.78) taruh(a, b); };

export const menara = (v, cx, cz, y, kembar) => {
  v.kotak(cx - 4, y, cz - 4, 9, 24, 9, KREM); for (const j of [6, 12, 18]) v.kotak(cx - 4, y + j, cz - 4, 9, 1, 9, TERAKOTA);
  for (const j of [2, 8, 14]) { v.kotak(cx - 1, y + j, cz + 4, 3, 3, 1, GELAP).set(cx, y + j + 3, cz + 4, GELAP); v.kotak(cx + 4, y + j, cz - 1, 1, 3, 3, GELAP).set(cx + 4, y + j + 3, cz, GELAP); }
  const balkon = (j, r) => v.tabung(cx, j, cz, r - 1, 1, KREM2).tabung(cx, j + 1, cz, r, 1, KREM2).tabung(cx, j + 2, cz, r, 2, k => (k ? PUTIH : TERAKOTA)).tabung(cx, j + 2, cz, r - 1, 2, null);
  balkon(y + 23, 6.4); v.tabung(cx, y + 25, cz, 3.4, 19, j => (j % 5 === 4 ? TERAKOTA : j % 5 === 2 ? '#fbdfae' : KREM));
  for (const [a, b] of [[1, 0], [0, 1]]) v.kotak(cx + a * 3, y + 29, cz + b * 3, 1, 5, 1, GELAP);
  balkon(y + 43, 5);
  if (kembar) for (const d of [-2, 3]) v.kotak(cx + d - 1, y + 45, cz - 1, 3, 7, 3, KREM).kotak(cx + d - 1, y + 48, cz - 1, 3, 1, 3, TERAKOTA).kubah(cx + d, y + 52, cz, 2.2, '#fff6e0', 1.4).kotak(cx + d, y + 55, cz, 1, 3, 1, EMAS);
  else { v.tabung(cx, y + 45, cz, 2.2, 8, KREM).tabung(cx, y + 53, cz, 3, 1, KREM2).kubah(cx, y + 54, cz, 3, '#fff6e0', 1.5); sabit(v, cx, y + 58, cz); }
};
// Kubah berusuk seperti kubah masjid Mamluk.
export const kubahUkir = (v, cx, y, cz, r, tinggi, terang, gelap) => {
  for (let j = 0; j <= r * tinggi; j++) {
    const a = Math.sqrt(Math.max(0, r * r - (j / tinggi) ** 2)), n = Math.ceil(a); if (a < 0.4) continue;
    for (let k = -n; k <= n; k++) for (let i = -n; i <= n; i++) if (Math.hypot(i, k) <= a + 0.15) { const s = Math.atan2(k, i) * 12 / Math.PI; v.set(cx + i, y + j, cz + k, Math.abs(((s + j * 0.42) % 3 + 3) % 3 - 1.5) < 0.42 || Math.abs(((s - j * 0.42) % 3 + 3) % 3 - 1.5) < 0.42 ? gelap : terang); }
  }
};

export const masjidAzhar = () => {
  const k = new Voxel(44, 20, 38);
  k.kotak(0, 0, 0, 44, 1, 38, '#fff7e3').kotak(2, 1, 2, 40, 9, 34, KREM).kotak(2, 10, 2, 40, 1, 34, '#f6dcae');
  k.kotak(24, 3, 8, 14, 8, 18, null).kotak(24, 2, 8, 14, 1, 18, PUTIH).kotak(16, 1, 34, 11, 14, 4, KREM).kotak(16, 14, 34, 11, 1, 4, KREM2).kotak(6, 10, 10, 14, 3, 14, KREM);
  const v = k.halus(90);
  // Sahn: halaman dalam berlantai marmer bermotif, dikelilingi serambi.
  for (let x = 48; x < 76; x++) for (let z = 16; z < 52; z++) v.set(x, 5, z, (x + z) % 8 < 1 || (x - z + 80) % 8 < 1 ? '#cfe3ec' : x === 48 || x === 75 || z === 16 || z === 51 ? TERAKOTA : PUTIH);
  lengkung(v, { z: 15, dari: 49, sampai: 76, y: 6, tinggi: 10, jarak: 7, lebar: 5 }); lengkung(v, { x: 47, dari: 17, sampai: 52, y: 6, tinggi: 10, jarak: 7, lebar: 5 });
  // Dinding depan dan samping: lengkung besar dengan jendela kisi di atasnya.
  for (const [dari, sampai] of [[8, 30], [58, 82]]) { lengkung(v, { z: 71, dari, sampai, y: 4, tinggi: 10, jarak: 8, lebar: 6 }); lengkung(v, { z: 71, dari: dari + 1, sampai, y: 16, tinggi: 3, jarak: 8, lebar: 4, warna: KACA }); }
  lengkung(v, { x: 83, dari: 8, sampai: 70, y: 4, tinggi: 10, jarak: 8, lebar: 6 }); lengkung(v, { x: 83, dari: 9, sampai: 70, y: 16, tinggi: 3, jarak: 8, lebar: 4, warna: KACA });
  for (const y of [15, 21]) for (let i = 4; i < 84; i++) { v.set(i, y, 71, KREM2); v.set(83, y, Math.min(71, i), KREM2); }
  // Gerbang utama: bingkai belang, pintu hijau, hiasan emas.
  for (let j = 2; j < 26; j++) { const c = Math.floor(j / 2) % 2 ? TERAKOTA : PUTIH; v.kotak(36, j, 75, 2, 1, 1, c).kotak(48, j, 75, 2, 1, 1, c); }
  v.kotak(36, 25, 75, 14, 1, 1, EMAS); lengkung(v, { z: 75, dari: 38, sampai: 48, y: 2, tinggi: 20, lebar: 10, warna: KREM2 }); lengkung(v, { z: 75, dari: 39, sampai: 47, y: 2, tinggi: 15, lebar: 8, warna: HIJAU });
  v.jorok([GELAP, KACA, HIJAU]); v.kotak(43, 2, 74, 1, 13, 1, '#0a6e47').kotak(42, 8, 75, 1, 1, 1, EMAS).kotak(44, 8, 75, 1, 1, 1, EMAS).kotak(41, 18, 75, 4, 2, 1, EMAS);
  v.kotak(34, 0, 75, 18, 1, 1, PUTIH).kotak(35, 1, 75, 16, 1, 1, PUTIH);
  gerigi(v, 4, 4, 80, 68, 22, KREM); gerigi(v, 32, 68, 22, 8, 30, KREM); gerigi(v, 47, 15, 30, 38, 22, KREM);
  v.bata(KREM, BATA_KREM);
  // Kubah besar di atas leher berjendela, dan kubah kecil di serambi.
  v.tabung(26, 26, 34, 12.4, 1, KREM2).tabung(26, 27, 34, 11.6, 6, KREM).tabung(26, 33, 34, 12.4, 1, KREM2);
  for (let i = 0; i < 16; i++) { const s = i * Math.PI / 8; v.kotak(Math.round(26 + Math.cos(s) * 11.4), 28, Math.round(34 + Math.sin(s) * 11.4), 1, 4, 1, KACA); }
  kubahUkir(v, 26, 34, 34, 11.8, 1.25, '#fff4d9', '#efcf93'); sabit(v, 26, 49, 34);
  for (const [x, z] of [[15, 60], [28, 60]]) { v.tabung(x, 22, z, 5.4, 3, j => (j === 1 ? TERAKOTA : KREM)); kubahUkir(v, x, 25, z, 5.2, 1.2, '#fff4d9', '#efcf93'); v.kotak(x, 31, z, 1, 3, 1, EMAS); }
  menara(v, 62, 63, 21, true); menara(v, 77, 11, 21); menara(v, 11, 11, 17);
  return v;
};
export const piramida = (n) => {
  const v = new Voxel(n, n / 2 + 1, n), r = ['#ffd062', '#fbc650', '#f6bb42', '#ffd976', '#f9c14c'];
  for (let j = 0; j * 2 < n; j++) v.kotak(j, j, j, n - j * 2, 1, n - j * 2, '#fbc650');
  for (let z = 0; z < n; z++) for (let y = 0; y <= n / 2; y++) for (let x = 0; x < n; x++) if (v.ada(x, y, z)) { const b = Math.floor((x + z + (y % 2) * 2) / 4); v.set(x, y, z, y > n / 2 - n / 9 ? '#fff3cf' : r[Math.floor(acak(b, y) * 5)]); }
  return v.kotak(n / 2 - 2, 0, n - 2, 4, 5, 2, '#c98d34').kotak(n / 2 - 1, 0, n - 1, 2, 4, 1, '#6d4520');
};
export const sphinx = () => {
  const v = new Voxel(16, 26, 34), P = '#f6c25a', Q = '#e2a53c';
  v.kotak(0, 0, 0, 16, 2, 34, '#ffe2a0').kotak(3, 2, 3, 10, 9, 18, P).kubah(8, 10, 8, 4.6, P, 0.7).kotak(2, 2, 18, 3, 3, 14, P).kotak(11, 2, 18, 3, 3, 14, P).kotak(4, 6, 17, 8, 8, 5, P);
  v.kotak(3, 13, 16, 10, 9, 7, Q); for (let j = 12; j < 22; j += 2) v.kotak(3, j, 16, 10, 1, 7, '#4aa7d8');
  v.kotak(4, 14, 19, 8, 7, 5, P).set(5, 18, 23, TINTA).set(10, 18, 23, TINTA).kotak(7, 16, 24, 2, 2, 1, Q).kotak(6, 15, 23, 4, 1, 1, '#b9762a').kotak(4, 21, 17, 8, 2, 6, Q).kotak(7, 21, 23, 2, 2, 1, EMAS);
  return v;
};
export const unta = () => {
  const v = new Voxel(9, 26, 26), U = '#d99a55', T = '#c4833f';
  for (const x of [1, 6]) for (const z of [4, 15]) v.kotak(x, 0, z, 2, 9, 2, T);
  return v.kotak(1, 8, 3, 7, 6, 15, U).kubah(4, 14, 10, 3.4, U).kotak(0, 12, 8, 9, 3, 6, '#e5484d').kotak(0, 11, 8, 9, 1, 6, EMAS).kotak(3, 15, 9, 3, 2, 4, '#3e9bf5').kotak(3, 12, 17, 3, 9, 3, U).kotak(2, 19, 18, 5, 4, 6, U).kotak(3, 19, 24, 3, 2, 1, T).set(2, 21, 21, TINTA).set(6, 21, 21, TINTA).kotak(2, 23, 18, 1, 1, 1, T).kotak(6, 23, 18, 1, 1, 1, T).kotak(4, 7, 2, 1, 5, 1, T);
};
export const menaraKairo = () => {
  const v = new Voxel(35, 106, 35), c = 17, M = '#f58f6c', L = '#ffe0c4';
  v.tabung(c, 0, c, 15, 2, PUTIH).tabung(c, 2, c, 12, 1, '#dff1f7').tabung(c, 3, c, 10, 6, KACA).tabung(c, 9, c, 11, 2, PUTIH);
  for (let i = 0; i < 12; i++) { const s = i * Math.PI / 6; v.kotak(Math.round(c + Math.cos(s) * 10), 3, Math.round(c + Math.sin(s) * 10), 1, 6, 1, PUTIH); }
  // Kisi belah ketupat khas Menara Kairo.
  for (let j = 11; j < 78; j++) { const r = 6.4 - 1.3 * Math.sin((j - 11) / 67 * Math.PI) - (j - 11) * 0.006, n = Math.ceil(r); for (let z = -n; z <= n; z++) for (let x = -n; x <= n; x++) { const q = Math.hypot(x, z); if (q > r + 0.15) continue; const s = Math.atan2(z, x) / Math.PI * 8; const a = ((s + j / 5) % 2 + 2) % 2, b = ((s - j / 5) % 2 + 2) % 2; v.set(c + x, j, c + z, a < 0.62 || b < 0.62 ? L : q > r - 1 ? M : '#d86f4d'); } }
  v.tabung(c, 78, c, u => 6 + u * 4, 5, L).tabung(c, 83, c, 10.5, 1, PUTIH).tabung(c, 84, c, 9.6, 4, KACA).tabung(c, 88, c, 10.5, 1, PUTIH).tabung(c, 89, c, 8, 2, M).tabung(c, 91, c, 6.5, 3, KACA).tabung(c, 94, c, 7, 1, PUTIH);
  for (let i = 0; i < 16; i++) { const s = i * Math.PI / 8; v.kotak(Math.round(c + Math.cos(s) * 9.6), 84, Math.round(c + Math.sin(s) * 9.6), 1, 4, 1, PUTIH); }
  return v.tabung(c, 95, c, 1.4, 5, PUTIH).kotak(c, 100, c, 1, 6, 1, '#ff4d42');
};
export const benteng = () => {
  const k = new Voxel(34, 16, 24), B = '#f0c98f', D = '#fff3dc';
  k.kotak(0, 0, 0, 34, 7, 24, B).kotak(8, 7, 4, 18, 8, 14, D).kotak(8, 14, 4, 18, 1, 14, '#e8d5ae');
  const v = k.halus(44), K = '#cfe0f4', K2 = '#a9c3e2';
  lengkung(v, { z: 47, dari: 10, sampai: 60, y: 4, tinggi: 6, jarak: 9, lebar: 3 }); lengkung(v, { x: 67, dari: 8, sampai: 42, y: 4, tinggi: 6, jarak: 9, lebar: 3 });
  for (const y of [15, 21]) { lengkung(v, { z: 35, dari: 18, sampai: 51, y, tinggi: 5, jarak: 5, lebar: 3, warna: KACA }); lengkung(v, { x: 51, dari: 10, sampai: 35, y, tinggi: 5, jarak: 5, lebar: 3, warna: KACA }); }
  v.jorok([GELAP, KACA]); gerigi(v, 0, 0, 68, 48, 14, B);
  for (const [x, z] of [[4, 43], [63, 43], [63, 4]]) { v.tabung(x, 0, z, 5.4, 20, B).tabung(x, 20, z, 6.2, 2, '#e0ad6a'); for (let i = 0; i < 10; i++) { const s = i * Math.PI / 5; v.kotak(Math.round(x + Math.cos(s) * 5.6), 22, Math.round(z + Math.sin(s) * 5.6), 1, 2, 1, B); } v.tabung(x, 22, z, 1, 6, KAYU).kotak(x + 1, 25, z, 5, 3, 1, x === 4 ? '#e5383b' : '#17a56b'); }
  v.bata(B, ['#e9be80', '#f6d5a2', '#e4b676', '#f3cf98']);
  v.tabung(34, 30, 22, 10, 4, D).tabung(34, 34, 22, 10.6, 1, '#e8d5ae'); for (let i = 0; i < 14; i++) { const s = i * Math.PI / 7; v.kotak(Math.round(34 + Math.cos(s) * 9.8), 31, Math.round(22 + Math.sin(s) * 9.8), 1, 2, 1, KACA); }
  kubahUkir(v, 34, 35, 22, 10, 1.1, K, K2); sabit(v, 34, 46, 22);
  for (const [x, z] of [[21, 12], [47, 12], [21, 31], [47, 31]]) v.tabung(x, 30, z, 4.6, 1, '#e8d5ae').kubah(x, 31, z, 4.4, K, 1.1).kotak(x, 36, z, 1, 2, 1, EMAS);
  for (const x of [12, 56]) { v.tabung(x, 14, 10, 2.4, 38, j => (j % 9 === 8 ? '#e8d5ae' : D)); for (const y of [30, 42]) v.tabung(x, y, 10, 3.8, 1, '#e8d5ae').tabung(x, y + 1, 10, 3.8, 1, PUTIH); v.tabung(x, 52, 10, u => 2.4 - u * 2.2, 10, K2).kotak(x, 62, 10, 1, 3, 1, EMAS); }
  return v;
};
export const museum = () => {
  const k = new Voxel(30, 14, 18), M = '#ff8f7d', T = '#ffb3a3';
  k.kotak(0, 0, 0, 30, 1, 18, PUTIH).kotak(1, 1, 1, 28, 9, 15, M).kotak(1, 10, 1, 28, 1, 15, PUTIH).kotak(10, 1, 14, 10, 12, 3, T).kotak(10, 13, 14, 10, 1, 3, PUTIH);
  const v = k.halus(16);
  for (const [a, b] of [[4, 18], [42, 57]]) { lengkung(v, { z: 31, dari: a, sampai: b, y: 5, tinggi: 11, jarak: 7, lebar: 4, warna: KACA }); } lengkung(v, { x: 57, dari: 5, sampai: 30, y: 5, tinggi: 11, jarak: 7, lebar: 4, warna: KACA });
  lengkung(v, { z: 33, dari: 23, sampai: 37, y: 2, tinggi: 20, lebar: 14, warna: PUTIH }); lengkung(v, { z: 33, dari: 25, sampai: 35, y: 2, tinggi: 17, lebar: 10, warna: '#7a3b2e' });
  v.jorok([KACA, '#7a3b2e']); for (const x of [21, 38]) v.kotak(x, 2, 34, 1, 20, 1, PUTIH).kotak(x, 22, 34, 1, 1, 1, EMAS); v.kotak(20, 0, 34, 20, 1, 2, PUTIH);
  for (let i = 2; i < 58; i += 4) v.kotak(i, 22, 31, 2, 1, 1, KREM2); v.bata(M, ['#ff8571', '#ff9a89', '#fb8773'], 6, 2);
  v.tabung(30, 22, 16, 9, 4, PUTIH); for (let i = 0; i < 14; i++) { const s = i * Math.PI / 7; v.kotak(Math.round(30 + Math.cos(s) * 8.8), 23, Math.round(16 + Math.sin(s) * 8.8), 1, 2, 1, KACA); } kubahUkir(v, 30, 26, 16, 9, 1, '#ffc7ba', PUTIH);
  return v.kotak(30, 35, 16, 1, 5, 1, KAYU).kotak(31, 37, 16, 5, 1, 1, '#e5383b').kotak(31, 38, 16, 5, 1, 1, PUTIH).kotak(31, 36, 16, 5, 1, 1, TINTA);
};
export const kampus = (atap = '#22b878') => {
  const k = new Voxel(26, 17, 22);
  k.kotak(0, 0, 0, 26, 1, 22, '#e3f6ea').kotak(2, 1, 2, 22, 11, 16, PUTIH).kotak(2, 12, 2, 22, 1, 16, atap).kotak(9, 1, 16, 8, 14, 4, PUTIH).kotak(9, 15, 16, 8, 1, 4, atap);
  const v = k.halus(18);
  for (const y of [4, 11, 18]) { for (const [a, b] of [[5, 18], [35, 48]]) lengkung(v, { z: 35, dari: a, sampai: b, y, tinggi: 5, jarak: 4, lebar: 3, warna: KACA }); lengkung(v, { x: 47, dari: 5, sampai: 36, y, tinggi: 5, jarak: 4, lebar: 3, warna: KACA }); }
  lengkung(v, { z: 39, dari: 21, sampai: 31, y: 2, tinggi: 15, lebar: 10, warna: HIJAU }); v.jorok([KACA, HIJAU]);
  for (const y of [10, 17]) v.kotak(4, y, 35, 44, 1, 1, atap).kotak(47, y, 4, 1, 1, 32, atap); for (const x of [18, 33]) v.kotak(x, 2, 39, 1, 28, 1, '#cfeedd');
  v.kotak(25, 2, 38, 1, 13, 1, '#0a6e47').kotak(21, 21, 39, 10, 6, 1, EMAS).kotak(22, 22, 40, 4, 4, 1, PUTIH).kotak(27, 22, 40, 3, 4, 1, PUTIH).kotak(20, 0, 40, 12, 2, 3, PUTIH);
  for (let i = 5; i < 47; i += 3) v.kotak(i, 26, 35, 1, 2, 1, PUTIH); v.tabung(26, 32, 36, 5.6, 2, PUTIH); kubahUkir(v, 26, 34, 36, 5.6, 1.15, atap, '#5fdca3'); sabit(v, 26, 41, 36);
  for (const x of [6, 14, 38, 45]) v.kotak(x - 1, 2, 40, 4, 2, 3, DAUN).kotak(x, 4, 41, 2, 1, 1, '#ff7aa9');
  return v;
};
export const flat = (warna, garis, tinggi) => {
  const k = new Voxel(12, tinggi + 1, 10); k.kotak(0, 0, 0, 12, tinggi, 10, warna).kotak(0, tinggi, 0, 12, 1, 10, PUTIH);
  const v = k.halus(14), h = tinggi * 2, baju = ['#ff5a4e', '#3e9bf5', EMAS, PUTIH, '#17a56b'];
  for (let y = 10; y + 6 < h; y += 8) {
    for (const x of [2, 10, 17]) v.kotak(x, y, 19, 5, 5, 1, KACA); for (const z of [2, 9]) v.kotak(23, y, z, 1, 5, 5, KACA);
    v.kotak(0, y - 2, 19, 24, 1, 1, garis).kotak(23, y - 2, 0, 1, 1, 20, garis);
  }
  v.kotak(3, 0, 19, 6, 7, 1, KAYU).kotak(12, 0, 19, 10, 6, 1, KACA).jorok([KACA, KAYU]);
  for (let y = 10, n = 0; y + 6 < h; y += 8, n++) {
    for (const x of [2, 10, 17]) v.kotak(x, y - 1, 19, 5, 1, 1, PUTIH).kotak(x + 2, y, 18, 1, 5, 1, PUTIH); for (const z of [2, 9]) v.kotak(22, y, z + 2, 1, 5, 1, PUTIH);
    // Kadang ada AC, kadang jemuran.
    if (n % 2) v.kotak(18, y - 1, 19, 3, 2, 1, '#dfe9ee'); else for (let i = 0; i < 4; i++) v.kotak(9 + i * 2, y - 3 + i % 2, 19, 1, 2, 1, baju[(i + n) % 5]);
  }
  for (let x = 11; x < 23; x++) v.kotak(x, 6, 18, 1, 1, 2, x % 4 < 2 ? garis : PUTIH);
  v.kotak(1, h + 2, 1, 22, 1, 18, null).kotak(3, h + 2, 4, 6, 5, 6, garis).kotak(3, h + 7, 4, 6, 1, 6, PUTIH).tabung(15, h + 2, 6, 2.6, 6, j => (j === 5 ? '#a9bcc8' : '#d9e6ee')).kotak(18, h + 2, 14, 1, 4, 1, '#8fa3b0').tabung(18, h + 6, 14, 1.9, 1, PUTIH);
  return v;
};
export const lapak = (warna) => {
  const k = new Voxel(12, 5, 10); k.kotak(1, 0, 3, 10, 4, 5, KAYU).kotak(1, 4, 3, 10, 1, 5, KAYU2);
  const v = k.halus(18); for (const [x, z] of [[0, 1], [22, 1], [0, 18], [22, 18]]) v.kotak(x, 0, z, 1, 20, 1, KAYU2);
  for (let x = 0; x < 24; x++) for (let z = 0; z < 20; z++) v.set(x, 25 - Math.floor(z * 0.4), z, Math.floor(x / 3) % 2 ? PUTIH : warna); for (let x = 0; x < 24; x++) { const c = Math.floor(x / 3) % 2 ? PUTIH : warna; v.kotak(x, 16, 19, 1, 2, 1, c); if (x % 3 === 1) v.set(x, 15, 19, c); }
  [['#ff5a4e', 3], ['#ffb02e', 8], ['#7ed05a', 13], ['#9a6be8', 18]].forEach(([w, x]) => { v.kotak(x, 10, 7, 4, 1, 8, KAYU); for (let i = 0; i < 4; i++) for (let z = 7; z < 15; z++) if (acak(i, z, x) > 0.25) v.set(x + i, 11 + (acak(z, i, x) > 0.6 ? 1 : 0), z, w).set(x + i, 11, z, w); });
  for (let x = 3; x < 21; x += 3) v.kotak(x, 1, 15, 1, 6, 1, KAYU2);
  return v;
};
export const kurma = (tinggi) => {
  const h = tinggi * 2, v = new Voxel(29, h + 9, 29), c = 14, condong = j => c + Math.round(Math.sin(j / h * 1.5) * 2);
  for (let j = 0; j < h; j++) { const x = condong(j); v.kotak(x - 1, j, c - 1, 3, 1, 3, j % 4 === 3 ? '#d09a5c' : j % 4 === 0 ? '#8d5829' : '#ab7038'); if (j % 4 === 3) v.set(x - 2, j, c, '#b97f45').set(x + 2, j, c, '#b97f45').set(x, j, c - 2, '#b97f45').set(x, j, c + 2, '#b97f45'); }
  const x0 = condong(h);
  for (let i = 0; i < 9; i++) { const s = i * Math.PI * 2 / 9 + 0.2, panjang = 11.5; for (let r = 0; r < panjang; r += 0.5) { const y = h + 1 + 0.72 * r - 0.095 * r * r, x = x0 + Math.cos(s) * r, z = c + Math.sin(s) * r, lebar = r < 2 ? 0 : r > 9.5 ? 1 : 2; for (let n = -lebar; n <= lebar; n++) v.set(Math.round(x - Math.sin(s) * n), Math.round(y - Math.abs(n) * 0.6), Math.round(z + Math.cos(s) * n), n === 0 ? DAUN3 : (Math.round(r * 2) + i) % 3 ? DAUN2 : DAUN); } }
  for (const [a, b] of [[2, 1], [-2, 0], [0, -2], [1, 2]]) v.kotak(x0 + a, h - 3, c + b, 1, 3, 1, '#d9571c').set(x0 + a, h - 4, c + b, '#b8430f');
  v.goyang = 1; return v;   // daunnya bergoyang tertiup angin
};
export const pohon = (besar) => {
  const r = besar ? 8 : 6, v = new Voxel(r * 2 + 7, r * 2 + 13, r * 2 + 7), c = r + 3;
  v.kotak(c - 1, 0, c - 1, 3, 9, 3, KAYU).kotak(c - 2, 0, c - 1, 5, 1, 3, KAYU);
  for (const [dx, dy, dz, q] of [[0, 0, 0, r], [r * 0.5, -r * 0.25, r * 0.35, r * 0.62], [-r * 0.5, -r * 0.2, 1, r * 0.6], [0, r * 0.45, -r * 0.3, r * 0.6]]) { const n = Math.ceil(q); for (let z = -n; z <= n; z++) for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (Math.hypot(x, y, z) <= q) { const a = Math.round(c + dx + x), b = Math.round(8 + r + dy + y), e = Math.round(c + dz + z), t = (b - 8) / (r * 2) + acak(a, b, e) * 0.35; v.set(a, b, e, t > 0.95 ? '#a5ea8c' : t > 0.72 ? DAUN3 : t > 0.42 ? DAUN2 : DAUN); } }
  if (besar) for (let i = 0; i < 16; i++) { const s = i * 2.4, y = 9 + acak(i) * r * 1.5, q = r + 2; for (let k = q; k > 2; k--) { const x = Math.round(c + Math.cos(s) * k), z = Math.round(c + Math.sin(s) * k); if (v.ada(x, Math.round(y), z)) { v.set(x, Math.round(y), z, '#ff8a3d'); break; } } }
  v.goyang = 0.6; return v;
};
export const semak = (bunga) => { const v = new Voxel(13, 9, 13); for (let z = 0; z < 13; z++) for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) if (Math.hypot(x - 6, y * 1.1, z - 6) < 5.6 + acak(x, y, z)) v.set(x, y, z, y > 3 && acak(z, x, y) > 0.84 ? bunga : acak(x, z, y) > 0.5 ? DAUN2 : DAUN); v.goyang = 0.35; return v; };
export const lampu = () => new Voxel(9, 34, 9).tabung(4, 0, 4, 2, 2, TINTA).kotak(4, 2, 4, 1, 22, 1, TINTA).tabung(4, 24, 4, 2, 1, TINTA).tabung(4, 25, 4, u => 2 + u, 5, '#fff2b0').tabung(4, 30, 4, 3.4, 1, TINTA).tabung(4, 31, 4, 1.6, 1, TINTA).set(4, 32, 4, EMAS);
export const taksi = () => {
  const v = new Voxel(18, 17, 34);
  v.kotak(1, 3, 0, 16, 6, 34, PUTIH).kotak(0, 3, 1, 18, 5, 32, PUTIH).kotak(0, 5, 1, 18, 2, 32, TINTA).kotak(2, 9, 8, 14, 6, 18, PUTIH).kotak(3, 15, 9, 12, 1, 16, PUTIH);
  v.kotak(3, 9, 25, 12, 5, 1, KACA).kotak(3, 9, 8, 12, 5, 1, KACA); for (const z of [10, 18]) v.kotak(2, 9, z, 14, 5, 6, KACA); v.kotak(4, 9, 9, 10, 5, 16, KACA);
  v.kotak(6, 16, 15, 6, 1, 4, EMAS); for (const x of [0, 15]) for (const z of [4, 24]) { v.kotak(x, 0, z, 3, 5, 5, TINTA); v.kotak(x ? 17 : 0, 1, z + 1, 1, 3, 3, '#c9d6de'); }
  return v.kotak(2, 6, 33, 3, 2, 1, '#ffe27a').kotak(13, 6, 33, 3, 2, 1, '#ffe27a').kotak(2, 6, 0, 3, 2, 1, '#ff4d42').kotak(13, 6, 0, 3, 2, 1, '#ff4d42').kotak(6, 4, 33, 6, 2, 1, '#9fb2bd');
};
export const felucca = () => {
  const v = new Voxel(19, 60, 48), c = 9;
  for (let z = 0; z < 48; z++) { const u = z < 12 ? z / 12 : z > 36 ? (47 - z) / 11 : 1, r = Math.round(8 * Math.sqrt(Math.max(0, u))); for (let y = 0; y < 6; y++) { const q = Math.round(r * (0.55 + y * 0.09)); v.kotak(c - q, y + (z > 42 || z < 4 ? 1 : 0), z, q * 2 + 1, 1, 1, y === 5 ? EMAS : y > 2 ? PUTIH : '#2b8fd0'); } if (r > 2) v.kotak(c - r + 2, 5, z, r * 2 - 3, 1, 1, z % 6 < 1 ? KAYU : KAYU2); }
  v.kotak(c, 5, 28, 1, 46, 1, KAYU).kotak(4, 6, 12, 11, 2, 2, KAYU);
  for (let j = 0; j < 44; j++) { const p = Math.round((44 - j) * 0.6); v.kotak(c + (j % 44 > 6 && j < 34 ? 1 : 0), 9 + j, Math.max(1, 27 - p), 1, 1, p, j % 11 > 8 ? '#ff8a5c' : (j % 11 === 0 ? '#eef4f7' : PUTIH)); }
  return v;
};
// Rumah belajar: satu lantai per tingkat, atapnya warna pemilik.
export const rumahBelajar = (lantai, warna, tua) => {
  const k = new Voxel(17, lantai * 6 + 1, 9); k.kotak(0, 0, 0, 17, 1, 9, '#fff7e3');
  for (let n = 0; n < lantai; n++) k.kotak(1, 1 + n * 6, 1, 15, 5, 7, '#fffaf0').kotak(1, 6 + n * 6, 1, 15, 1, 7, warna);
  const v = k.halus(22);
  for (let n = 0; n < lantai; n++) {
    const y = 4 + n * 12;
    for (const x of n ? [5, 14, 23] : [4, 24]) for (const z of [15, 2]) v.kotak(x, y, z, 6, 6, 1, KACA);
    for (const x of [31, 2]) for (const z of [4, 10]) v.kotak(x, y, z, 1, 6, 4, KACA);
  }
  v.kotak(13, 2, 15, 8, 9, 1, KAYU).kotak(14, 11, 15, 6, 1, 1, KAYU).jorok([KACA, KAYU]);
  for (let n = 0; n < lantai; n++) { const y = 4 + n * 12; for (const x of n ? [5, 14, 23] : [4, 24]) v.kotak(x, y - 1, 16, 6, 1, 1, warna).kotak(x + 3, y, 14, 1, 6, 1, PUTIH).kotak(x, y + 3, 14, 6, 1, 1, PUTIH); if (n) for (let x = 13; x < 21; x++) v.kotak(x, y - 1, 16, 1, 3, 1, x % 2 ? tua : warna); }
  v.kotak(16, 6, 14, 1, 1, 1, EMAS).kotak(11, 0, 16, 12, 1, 2, PUTIH).kotak(12, 12, 16, 10, 3, 1, EMAS).kotak(13, 13, 17, 3, 1, 1, PUTIH).kotak(17, 13, 17, 4, 1, 1, PUTIH);
  // Atap genteng.
  const y = 2 + lantai * 12;
  for (let j = 0; j < 8; j++) for (let x = j; x < 34 - j; x++) for (let z = j; z < 18 - j; z++) v.set(x, y + j, z, (x + z + j * 2) % 4 < 1 || j === 0 ? tua : warna);
  return v.kotak(26, y + 3, 5, 3, 7, 3, '#fff3dc').kotak(26, y + 10, 5, 3, 1, 3, tua).kotak(16, y + 8, 8, 1, 9, 1, KAYU).kotak(17, y + 12, 8, 7, 4, 1, EMAS).kotak(18, y + 13, 8, 2, 2, 1, PUTIH);
};
// Markaz: lantai keempat, bangunan berkubah warna pemiliknya dengan dua menara kecil.
export const markaz = (warna, tua) => {
  const v = new Voxel(38, 62, 21), A = '#fffaf0';
  v.kotak(0, 0, 0, 38, 2, 21, KREM2).kotak(1, 2, 1, 36, 18, 18, A).kotak(1, 20, 1, 36, 2, 18, warna).kotak(0, 22, 0, 38, 1, 20, EMAS);
  lengkung(v, { z: 18, dari: 3, sampai: 14, y: 4, tinggi: 12, jarak: 6, lebar: 4, warna: KACA }); lengkung(v, { z: 18, dari: 25, sampai: 36, y: 4, tinggi: 12, jarak: 6, lebar: 4, warna: KACA }); lengkung(v, { x: 36, dari: 3, sampai: 18, y: 4, tinggi: 12, jarak: 7, lebar: 5, warna: KACA }); v.jorok([KACA]);
  v.kotak(14, 2, 19, 10, 15, 1, warna).kotak(16, 2, 19, 6, 12, 1, KAYU).kotak(16, 2, 20, 6, 1, 1, PUTIH).kotak(14, 17, 19, 10, 3, 2, EMAS).kotak(16, 18, 20, 2, 1, 1, PUTIH).kotak(19, 18, 20, 3, 1, 1, PUTIH);
  v.tabung(19, 23, 10, 9, 5, j => (j === 4 ? EMAS : A)); kubahUkir(v, 19, 28, 10, 8.6, 1.15, warna, tua); sabit(v, 19, 38, 10);
  for (const x of [4, 33]) { v.tabung(x, 23, 10, 3.2, 17, j => (j % 6 === 5 ? warna : A)).tabung(x, 40, 10, 4.2, 2, EMAS).tabung(x, 42, 10, 2.4, 5, A).kubah(x, 47, 10, 3, warna, 1.5).kotak(x, 51, 10, 1, 4, 1, EMAS); }
  return v;
};
// Benda melayang di petak khusus.
export const BENDA = {
  mulai: () => { const v = new Voxel(26, 40, 8).tabung(4, 0, 4, 3.6, 2, PUTIH).kotak(3, 2, 3, 2, 34, 2, KAYU2).tabung(4, 36, 4, 1.8, 3, EMAS).kotak(5, 20, 3, 19, 14, 2, '#17b56f').kotak(24, 21, 3, 1, 12, 2, '#17b56f').kotak(5, 20, 3, 19, 1, 2, EMAS).kotak(5, 33, 3, 19, 1, 2, EMAS); bulan(5, (a, b) => v.kotak(13 + a, 27 + b, 2, 1, 1, 4, PUTIH)); return v.kotak(17, 27, 2, 2, 2, 4, PUTIH); },
  kartu: () => { const v = new Voxel(24, 32, 5); v.kotak(1, 0, 0, 22, 32, 5, '#2f9bf0').kotak(0, 1, 0, 24, 30, 5, '#2f9bf0').kotak(2, 2, 0, 20, 28, 5, PUTIH).kotak(3, 3, 0, 18, 26, 5, '#eaf6ff'); for (const z of [0, 4]) { bintang8(7, (a, b, i) => v.set(12 + a, 20 + b, z, i ? PUTIH : EMAS), true); v.kotak(6, 10, z, 12, 1, 1, '#7cc4f7').kotak(6, 7, z, 12, 1, 1, '#7cc4f7').kotak(6, 4, z, 8, 1, 1, '#7cc4f7'); } return v; },
  kejutan: () => { const v = new Voxel(26, 32, 26); v.kotak(2, 0, 2, 22, 14, 22, '#ff4f79').kotak(0, 14, 0, 26, 6, 26, '#ff7a9c').kotak(10, 0, 1, 6, 14, 24, EMAS).kotak(1, 0, 10, 24, 14, 6, EMAS).kotak(10, 14, 0, 6, 6, 26, EMAS).kotak(0, 14, 10, 26, 6, 6, EMAS); for (let i = 0; i < 26; i += 5) for (const y of [3, 9]) for (const [x, z] of [[i, 23], [23, i]]) if (v.ada(x, y, z) && Math.abs(i - 12) > 3) v.kotak(x, y, z, 2, 2, 1, '#ffd0dc'); for (const s of [-1, 1]) for (let a = 0; a < 26; a++) { const u = a / 25 * Math.PI * 2; v.kotak(Math.round(12 + s * (5 + Math.cos(u) * 4.4)), Math.round(24 + Math.sin(u) * 3.6), 11, 2, 2, 4, '#ffb400'); } return v.kotak(10, 20, 10, 6, 4, 6, '#ffd75e'); },
  kitab: () => { const v = new Voxel(34, 30, 26); [['#17a56b', 0, 0, 2], ['#ff6a4d', 3, 9, 0], ['#3e9bf5', 1, 18, 3]].forEach(([w, x, y, z]) => { v.kotak(x, y, z, 28, 9, 22, w).kotak(x + 2, y + 2, z, 27, 5, 21, '#fff8e6').kotak(x + 1, y, z, 28, 1, 22, w); for (let i = 2; i < 7; i += 2) v.kotak(x + 28, y + i, z, 1, 1, 21, '#e8d9b4'); v.kotak(x, y + 2, z, 2, 5, 22, w).kotak(x, y + 4, z + 4, 1, 1, 14, EMAS); }); bintang8(8, (a, b, i) => v.set(14 + a, 27, 14 + b, i ? '#3e9bf5' : EMAS), true); return v; },
  // Tramco (minibus putih) dan panggung daurah dengan mimbarnya.
  tramco: () => { const v = new Voxel(20, 30, 36); v.kotak(1, 3, 0, 18, 17, 36, PUTIH).kotak(0, 4, 1, 20, 14, 34, PUTIH).kotak(0, 7, 1, 20, 3, 34, '#2f9bf0').kotak(1, 7, 0, 18, 3, 36, '#2f9bf0'); for (const z of [3, 12, 21]) v.kotak(0, 12, z, 20, 5, 7, KACA); v.kotak(3, 11, 35, 14, 7, 1, KACA).kotak(3, 11, 0, 14, 6, 1, KACA).kotak(2, 5, 35, 3, 2, 1, '#ffe27a').kotak(15, 5, 35, 3, 2, 1, '#ffe27a').kotak(6, 4, 35, 8, 2, 1, '#9fb2bd'); for (const x of [0, 17]) for (const z of [4, 26]) v.kotak(x, 0, z, 3, 6, 6, TINTA).kotak(x ? 19 : 0, 1, z + 1, 1, 4, 4, '#c9d6de'); v.kotak(2, 20, 4, 16, 1, 27, TINTA).kotak(4, 21, 6, 9, 5, 8, '#c8693a').kotak(6, 21, 16, 10, 4, 7, HIJAU).kotak(4, 21, 25, 7, 6, 5, EMAS).kotak(4, 23, 6, 9, 1, 8, KAYU); return v; },
  daurah: () => { const v = new Voxel(32, 36, 24); v.kotak(0, 0, 0, 32, 3, 24, KAYU).kotak(0, 2, 0, 32, 1, 24, EMAS).kotak(1, 3, 1, 30, 1, 22, '#d9483b').kotak(3, 4, 2, 26, 24, 2, HIJAU).kotak(1, 4, 1, 3, 26, 4, EMAS).kotak(28, 4, 1, 3, 26, 4, EMAS).kotak(1, 28, 1, 30, 3, 4, EMAS).kotak(2, 30, 2, 2, 3, 2, '#fff2b0').kotak(28, 30, 2, 2, 3, 2, '#fff2b0'); bintang8(7, (a, b, i) => v.set(16 + a, 19 + b, 4, i ? PUTIH : EMAS), true); return v.kotak(12, 4, 13, 8, 8, 5, KAYU2).kotak(11, 12, 12, 10, 1, 7, EMAS).kotak(13, 13, 13, 6, 1, 5, PUTIH).kotak(15, 6, 18, 2, 4, 1, EMAS).kotak(4, 4, 15, 4, 3, 4, '#3e9bf5').kotak(24, 4, 15, 4, 3, 4, '#17a56b'); },
  syuun: () => new Voxel(28, 34, 28).kotak(0, 0, 0, 28, 1, 28, PUTIH).kotak(3, 1, 3, 10, 1, 1, '#a9cfe0').kotak(3, 1, 24, 16, 1, 1, '#a9cfe0').kotak(5, 1, 5, 18, 3, 18, '#c92a2d').kotak(5, 4, 5, 18, 4, 18, '#ef4146').kotak(6, 8, 6, 16, 2, 16, KAYU).kotak(7, 10, 7, 14, 1, 14, EMAS).tabung(14, 11, 14, u => 4 - Math.sin(u * Math.PI) * 1.4, 11, KAYU2).tabung(14, 22, 14, 4.4, 1, EMAS).kubah(14, 23, 14, 6, '#e8a765', 1.1),
};
// Gambar di petak: model kecil yang dirender lalu dicetak ke papan.
export const IKON = {
  kubah: () => { const v = new Voxel(40, 48, 40); v.kotak(2, 0, 2, 36, 14, 36, KREM); lengkung(v, { z: 37, dari: 5, sampai: 36, y: 1, tinggi: 9, jarak: 10, lebar: 6 }); lengkung(v, { x: 37, dari: 5, sampai: 36, y: 1, tinggi: 9, jarak: 10, lebar: 6 }); v.jorok([GELAP]); gerigi(v, 2, 2, 36, 36, 14, KREM); v.bata(KREM, BATA_KREM).tabung(20, 14, 20, 13, 4, KREM2); kubahUkir(v, 20, 18, 20, 12.6, 1.2, '#4fd0a0', '#1fae7c'); sabit(v, 20, 34, 20); return v; },
  menara: () => { const v = new Voxel(24, 84, 24); v.kotak(2, 0, 2, 20, 6, 20, KREM2); menara(v, 12, 12, 6); return v.bata(KREM, BATA_KREM); },
  pasar: () => lapak('#ff5a4e'), taman: () => pohon(true), benteng, tower: menaraKairo, nil: felucca, museum, piramida: () => piramida(44),
  perpus: () => BENDA.kitab(),
};
export const FLAT = [['#ffb45e', '#ff8f3d', 18], ['#8fd3ff', '#4fb0f0', 24], ['#ffa7c8', '#ff7aa9', 14], ['#c9b3ff', '#a184f0', 20]];
