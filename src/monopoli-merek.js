/* Ciri khas Talqeeh di permainan ini: lambang 3D di petak Mulai, Pohon Talqeeh yang tumbuh dari jawaban benar (talqih =
   penyerbukan, membuat sesuatu tumbuh dan berbuah), dan bintang segi delapan di pinggir papan. Tanpa DOM supaya bisa diuji.
   Aturan pohonnya di monopoli.js (tahapPohon), gambar cetaknya di lembar `merek` (monopoli-lembar.js). */
import { Voxel, acak } from './monopoli-voxel.js';
import { LOGO } from './monopoli-logo.js';

export const MEREK = { hijau: '#0f6244', tua: '#0a3d2b', muda: '#17805a', emas: '#ffc322', krem: '#fff6df' };
const { hijau: H, tua: T, muda: M, emas: E, krem: K } = MEREK, E2 = '#e09c14', PUTIH = '#ffffff';
const DAUN = '#1f9a4c', DAUN2 = '#46bf5e', DAUN3 = '#d6ee6e', BATANG = ['#dc9f2c', '#b87a1b', '#f3c148', '#dc9f2c'];   // batangnya emas supaya beda dari kurma biasa di kota

// Bintang segi delapan di pinggir papan: `a` jarak dari tengah bintang sepanjang sisi, `b` tingginya dari tengah.
export const khatam = (a, b) => { const x = Math.abs(a), y = Math.abs(b); return x + y <= 1 ? K : Math.max(x, y) <= 2 || x + y <= 3 ? E : x === 6 && y <= 1 ? M : x === 5 && !y ? M : null; };

/* Logo Talqeeh: lengkung mihrab emas, tulisan putih, dan papan hijau di belakangnya. Dua sisi supaya terbaca dari depan
   dan belakangnya tetap rapi waktu berputar. */
export const lambang = () => {
  const w = LOGO[0].length, h = LOGO.length, v = new Voxel(w, h + 5, 11);
  LOGO.forEach((b, j) => [...b].forEach((c, i) => {
    const y = h + 4 - j; if (c === '.') return;
    if (c === 'o') { const s = Math.abs((i + j) % 10 - 5) + Math.abs((i - j + 100) % 10 - 5); v.kotak(i, y, 4, 1, 1, 3, s === 5 ? H : T); }
    else if (c === 'A') v.kotak(i, y, 2, 1, 1, 7, E).set(i, y, 1, E2);
    else v.kotak(i, y, 3, 1, 1, 7, PUTIH);
  }));
  return v;
};

// Tajuk kurma: `n` pelepah sepanjang `p`, melengkung turun dari (x, y, z).
const tajuk = (v, x, y, z, n, p) => {
  for (let i = 0; i < n; i++) {
    const s = i * Math.PI * 2 / n + (i % 2) * 0.12, naik = i % 2 ? 0.95 : 0.62;
    for (let r = 0; r < p; r += 0.5) {
      const u = r / p, tinggi = y + naik * r - 1.35 * p * u * u * (i % 2 ? 0.6 : 0.72), l = r < 2 ? 0 : u > 0.86 ? 1 : 2;
      for (let k = -l; k <= l; k++) v.set(Math.round(x + Math.cos(s) * r - Math.sin(s) * k), Math.round(tinggi - Math.abs(k) * 0.6), Math.round(z + Math.sin(s) * r + Math.cos(s) * k), k === 0 ? DAUN3 : (Math.round(r * 2) + i) % 3 ? DAUN2 : DAUN);
    }
  }
};
export const TAHAP_POHON = 5;
/* Pohon Talqeeh di pot bintang segi delapan. 0 bibit, 1–3 makin tinggi, 4 berbunga, 5 berbuah lebat. */
export const pohon = (tahap) => {
  const v = new Voxel(49, 62, 49), c = 24, r = 15;
  for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) {
    const a = Math.abs(x), b = Math.abs(z), luar = (q) => Math.max(a, b) <= q * 0.72 || a + b <= q; if (!luar(r)) continue;
    const tepi = !luar(r - 2.4);
    v.kotak(c + x, 0, c + z, 1, 2, 1, E); v.kotak(c + x, 2, c + z, 1, tepi ? 4 : 3, 1, tepi ? ((x + z + 60) % 5 === 0 ? E : H) : '#6b4524');
    if (tepi) v.set(c + x, 6, c + z, K); else v.set(c + x, 5, c + z, acak(x, z) > 0.72 ? DAUN2 : acak(z, x) > 0.4 ? '#7a5230' : '#6b4524');
  }
  if (!tahap) { v.kotak(c, 6, c, 1, 5, 1, DAUN); for (const s of [-1, 1]) for (let i = 1; i < 6; i++) v.kotak(c + s * i, 10 + Math.round(Math.sin(i * 0.6) * 3), c - 1, 1, 1, 3, i > 3 ? DAUN3 : DAUN2); return v; }
  const h = [0, 7, 16, 25, 31, 34][tahap], p = [0, 9, 13, 15.5, 17, 17.5][tahap], b = tahap > 2 ? 2 : 1;
  for (let j = 0; j < h; j++) { v.tabung(c, 6 + j, c, b + (j < 2 ? 1 : 0) + (j % 4 === 3 ? 0.6 : 0), 1, BATANG[j % 4]); }
  tajuk(v, c, 6 + h, c, [0, 7, 9, 11, 13, 13][tahap], p);
  for (let i = 0; i < 6 && tahap > 3; i++) {
    const s = i * Math.PI / 3 + 0.35, x = c + Math.cos(s) * 5.4, z = c + Math.sin(s) * 5.4, y = 3 + h;
    if (tahap === 4) for (let j = 0; j < 7; j++) v.kotak(Math.round(x + Math.cos(s) * j * 0.45), y - j, Math.round(z + Math.sin(s) * j * 0.45), 2, 1, 2, j % 2 ? '#fff3b8' : PUTIH);   // mayang yang siap diserbuki
    else for (let j = 0; j < 11; j++) { const q = j < 2 ? 1 : j > 8 ? 1.5 : 2.6; v.tabung(Math.round(x + Math.cos(s) * j * 0.25), y - j, Math.round(z + Math.sin(s) * j * 0.25), q, 1, k => ['#ffb01f', '#f0761a', '#d94f18', E][Math.floor(acak(i, j, k) * 4)]); }
  }
  return v;
};
// Kurma emas kecil, dipakai di kartu panen dan aturan.
export const panen = () => {
  const v = new Voxel(50, 40, 44);
  for (let j = 0; j < 13; j++) v.tabung(25, j, 22, 13 + j * 0.55, 1, j % 4 === 3 ? E : j % 2 ? '#c98a4a' : '#b87638'); v.tabung(25, 12, 22, 18, 2, null).tabung(25, 10, 22, 17, 2, '#8a5426');
  for (let i = 0; i < 30; i++) { const s = i * 2.4, r = Math.sqrt(i) * 2.9, y = 12 + Math.max(0, 11 - r * 0.75), x = 25 + Math.cos(s) * r, z = 22 + Math.sin(s) * r; for (let j = 0; j < 7; j++) v.tabung(Math.round(x), Math.round(y) + j, Math.round(z), j === 0 || j === 6 ? 1.2 : 2.2, 1, j === 6 ? '#fff0b8' : ['#ffc322', '#f0861a', '#d9571c'][i % 3]); }
  for (const [a, b] of [[-6, 3], [7, -4], [2, 8]]) for (let i = 0; i < 9; i++) v.kotak(25 + a + Math.round(i * a / 9), 22 + Math.round(Math.sin(i / 9 * 3) * 7), 22 + b, 1, 1, 3, i % 2 ? DAUN2 : DAUN3);
  return v;
};
