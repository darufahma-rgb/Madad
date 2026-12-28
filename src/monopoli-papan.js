/* Papan cadangan 2D Talqeeh Boardgame: ukuran, letak petak, dan gambarnya. Dipakai kalau perangkatnya tidak bisa 3D
   (monopoli-datar.jsx). Satu satuan = SKALA piksel layar; rumah dan pohonnya digambar dari kode, warnanya sama dengan papan 3D.

   Koordinat papan: u dan v, dari 0 sampai S. Di layar u berjalan ke kanan bawah dan v ke kiri bawah, jadi petak Mulai
   (u dan v terbesar) ada di pojok paling depan. Urutannya searah jarum jam: kiri, belakang, kanan, lalu kembali ke depan. */
import { PETAK, MARKAZ } from './monopoli.js';
import { goresIkon } from './monopoli-ikon.js';
import { PETA, WARNA_KAWASAN } from './monopoli-peta.js';

export const SKALA = 4;
export const W = 22, D = 32, S = 2 * D + 5 * W;        // lebar petak, dalam petak, panjang sisi papan
const PITA = 7;
export const TEPI = 170, ATAS = 130, BAWAH = 130;      // halaman di sekeliling papan
export const LEBAR = 2 * S + 2 * TEPI, TINGGI = S + ATAS + BAWAH;
export const titik = (u, v) => [u - v + S + TEPI, (u + v) / 2 + ATAS];

export const kotak = (i) => {
  const sisi = Math.floor(i / 6), k = i % 6;
  const maju = k ? D + (k - 1) * W : 0, mundur = k ? S - D - k * W : S - D, p = k ? W : D;
  return [{ u: mundur, v: S - D, w: p, h: D }, { u: 0, v: mundur, w: D, h: p }, { u: maju, v: 0, w: p, h: D }, { u: S - D, v: maju, w: D, h: p }]
    .map(x => ({ ...x, sisi, pojok: !k }))[sisi];
};
const KOTAK = PETAK.map((_, i) => kotak(i));
export const petakDi = (u, v) => KOTAK.findIndex(k => u >= k.u && u < k.u + k.w && v >= k.v && v < k.v + k.h);
// Titik di petak, `dalam` = jarak dari tepi yang menghadap ke tengah papan, `samping` = geser sepanjang sisi papan.
export const diPetak = (i, dalam = D / 2, samping = 0) => {
  const k = KOTAK[i], tu = k.u + k.w / 2, tv = k.v + k.h / 2;
  return [[tu + samping, k.v + dalam], [k.u + D - dalam, tv + samping], [tu + samping, k.v + D - dalam], [k.u + dalam, tv + samping]][k.sisi];
};

const campur = (a, b, x) => { const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), q = rgb(b); return `rgb(${rgb(a).map((n, i) => Math.round(n + (q[i] - n) * x))})`; };
const DASAR = '#fff9ec', KHUSUS = '#ffe3a1', TINTA = '#07382a';
const HALUS = 2.5;   // piksel kanvas tiap satuan

// Pohon di sekeliling papan: [u, v, besar].
const TAMAN = [...[-20, 40, 104, 160].flatMap(a => [[a, -30, 24], [-30, a, 24]]), ...[20, 110].flatMap(a => [[a, S + 34, 26], [S + 34, a, 26]])];
export const lukisPapan = (kanvas, { milik = {}, warna = {}, tuju = {}, pilih = -1, petak = PETAK, pohon = 0, peta = 'kairo' } = {}) => {
  const g = kanvas.getContext('2d'), P = PETA[peta]; if (!g) return;
  kanvas.width = LEBAR * HALUS; kanvas.height = TINGGI * HALUS; g.setTransform(HALUS, 0, 0, HALUS, 0, 0); g.lineJoin = 'round';
  // Satu bidang di papan. `naik`: setinggi apa dari lantainya.
  const bidang = (titikTitik, isi) => { g.beginPath(); titikTitik.forEach(([u, v, naik = 0], i) => { const [x, y] = titik(u, v); g[i ? 'lineTo' : 'moveTo'](x, y - naik); }); g.closePath(); g.fillStyle = isi; g.fill(); }, rata = (u, v, w, h, isi, naik = 0) => bidang([[u, v, naik], [u + w, v, naik], [u + w, v + h, naik], [u, v + h, naik]], isi);
  // Balok yang dasarnya di (u, v), dengan dua sisi yang menghadap kamera.
  const balok = (u, v, w, h, bawah, atas, isi) => { bidang([[u, v + h, bawah], [u + w, v + h, bawah], [u + w, v + h, atas], [u, v + h, atas]], campur(isi, TINTA, 0.1)); bidang([[u + w, v, bawah], [u + w, v + h, bawah], [u + w, v + h, atas], [u + w, v, atas]], campur(isi, TINTA, 0.24)); rata(u, v, w, h, isi, atas); };
  g.clearRect(0, 0, LEBAR, TINGGI); balok(-5, -5, S + 10, S + 10, -9, 0, P.papan.badan); rata(D, D, S - 2 * D, S - 2 * D, P.papan.tengah);
  const benda = [];
  petak.forEach((p, i) => {
    const k = KOTAK[i], m = milik[i], isi = i === pilih ? '#ffc531' : tuju[i] ? '#ffe9b0' : m ? campur(DASAR, warna[m.p], 0.45) : p.kawasan ? DASAR : k.pojok ? '#17a06b' : KHUSUS, depan = k.sisi === 0 || k.sisi === 3;
    rata(k.u + 0.7, k.v + 0.7, k.w - 1.4, k.h - 1.4, isi);
    if (p.kawasan) rata(...[[k.u + 0.7, k.v + 0.7, k.w - 1.4, PITA], [k.u + D - PITA - 0.7, k.v + 0.7, PITA, k.h - 1.4], [k.u + 0.7, k.v + D - PITA - 0.7, k.w - 1.4, PITA], [k.u + 0.7, k.v + 0.7, PITA, k.h - 1.4]][k.sisi], WARNA_KAWASAN[p.kawasan]);
    const geser = (n) => n + D / 2 + (n < S / 2 ? 5 : -5), [a, b] = k.pojok ? [geser(k.u), geser(k.v)] : diPetak(i, depan ? 15 : 12);   // ikon pojok agak ke tengah papan, namanya di tepi luar
    if (!m) benda.push([a + b, () => { const [x, y] = titik(a, b), s = k.pojok ? 13 : 11; goresIkon(g, p.gambar, x, y - 5, s, [[2.2, k.pojok && !tuju[i] && i !== pilih ? '#ffffff' : TINTA]]); }]);
    else {
      const [u, v] = diPetak(i, 11), r = 5.6, atap = warna[m.p], n = Math.min(3, m.lantai), t0 = 5 + n * 6;
      benda.push([u + v, () => {
        balok(u - r, v - r, r * 2, r * 2, 0, t0, '#fff6df'); for (let l = 0; l < n; l++) for (const [x, y] of [[-0.45, 1], [0.45, 1], [1, -0.45], [1, 0.45]]) { const [a1, b1] = titik(u + x * r, v + y * r); g.fillStyle = TINTA; g.fillRect(a1 - 1, b1 - 6 - l * 6, 2, 3); }
        const q = r + 1.4, puncak = [u, v, t0 + 9]; bidang([[u - q, v + q, t0], [u + q, v + q, t0], puncak], atap); bidang([[u + q, v - q, t0], [u + q, v + q, t0], puncak], campur(atap, TINTA, 0.22));
        if (m.lantai === MARKAZ) { const [x, y] = titik(u, v); g.fillStyle = '#ffc531'; g.fillRect(x - 0.6, y - t0 - 21, 1.2, 13); g.beginPath(); g.moveTo(x, y - t0 - 21); g.lineTo(x + 9, y - t0 - 18); g.lineTo(x, y - t0 - 15); g.fill(); }
      }]);
    }
  });
  const tanam = (u, v, s, buah) => benda.push([u + v, () => { const [x, y] = titik(u, v), bulat = (a, b, r, w) => { g.fillStyle = w; g.beginPath(); g.arc(x + a * s, y - b * s, r * s, 0, 7); g.fill(); }; g.fillStyle = '#8a5420'; g.fillRect(x - s * 0.05, y - s * 0.5, s * 0.1, s * 0.5); bulat(-0.17, 0.56, 0.24, '#2f9d68'); bulat(0.18, 0.6, 0.24, '#3fb27b'); bulat(0, 0.8, 0.26, '#5fc48b'); if (buah) for (const [a, b] of [[-0.2, 0.6], [0.2, 0.66], [0, 0.86], [0.02, 0.56]]) bulat(a, b, 0.06, '#ffc531'); }]);
  TAMAN.forEach(x => tanam(...x)); tanam(D + 14, S - D - 14, 14 + pohon * 5, pohon === 5);
  benda.sort((a, b) => a[0] - b[0]).forEach(b => b[1]());
};

/* Kamera: geser dan perbesaran supaya semua titik fokus muat di ruang yang tidak tertutup panel atas dan bawah. */
export const kamera = (titikFokus, { w, h, atas, bawah }, { maks = 1, min = 0.4, lega = 150 } = {}) => {
  const xs = titikFokus.map(p => titik(...p)[0] * SKALA), ys = titikFokus.map(p => titik(...p)[1] * SKALA);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), ruang = Math.max(120, h - atas - bawah);
  const z = Math.max(min, Math.min(maks, w / (x1 - x0 + lega), ruang / (y1 - y0 + lega)));
  return { z, x: w / 2 - (x0 + x1) / 2 * z, y: atas + ruang / 2 - (y0 + y1) / 2 * z };
};
export const SUDUT = [[0, 0], [S, 0], [0, S], [S, S]];
