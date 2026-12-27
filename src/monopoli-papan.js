/* Papan cadangan 2D Talqeeh Boardgame: ukuran, letak petak, dan gambarnya. Dipakai kalau perangkatnya tidak bisa 3D
   (monopoli-datar.jsx). Satu satuan = SKALA piksel layar; bangunannya dari lembar gambar yang sama dengan papan 3D.

   Koordinat papan: u dan v, dari 0 sampai S. Di layar u berjalan ke kanan bawah dan v ke kiri bawah, jadi petak Mulai
   (u dan v terbesar) ada di pojok paling depan. Urutannya searah jarum jam: kiri, belakang, kanan, lalu kembali ke depan. */
import { PETAK, KAWASAN, MARKAZ } from './monopoli.js';
import { letakSel } from './monopoli-lembar.js';
import { goresIkon } from './monopoli-ikon.js';

export const SKALA = 4;
export const W = 22, D = 32, S = 2 * D + 5 * W;        // lebar petak, dalam petak, panjang sisi papan
const PITA = 7, TEBAL = 6;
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
const DASAR = { lahan: '#ffffff', mulai: '#bfe8cd', kartu: '#cbe4f6', kejutan: '#ffd0e2', kitab: '#ffe9a3', tramco: '#d3e4ff', daurah: '#f8ecd2', syuun: '#ffcabf' };
export const LATAR = '#259268';
const HALUS = 2.5;   // piksel kanvas tiap satuan

// Bangunan di tengah kota dan di luar papan: [gambar, u, v, besar]
const KOTA = [['azhar', D + 22, D + 22, 62], ['piramida', D + 22, S - D - 24, 52], ['tower', D + 52, D + 8, 34], ['kampus', S - D - 34, D + 12, 38], ['flat1', D + 12, S - D - 58, 34], ['kurma', S - D - 10, D + 40, 22], ['kurma', D + 48, S - D - 8, 20],
  ...[-20, 18, 60, 104, 150].flatMap(a => [['flat1', a, -50, 38], ['flat2', -50, a + 8, 38]]), ...[-4, 40, 82, 126, 172].flatMap(a => [['kurma', a, -45, 26], ['kurma', -45, a, 26], ['kurma', a, S + 48, 28], ['kurma', S + 48, a, 28]]), ['tramco', 40, S + 20, 24], ['tramco', S + 26, 60, 24]];
/* `gambar`: { kota, merek } dari muatLembar(). */
export const lukisPapan = (kanvas, gambar, { milik = {}, warna = {}, tuju = {}, pilih = -1, petak = PETAK, pohon = 0 } = {}) => {
  const g = kanvas.getContext('2d'); if (!g) return;
  kanvas.width = LEBAR * HALUS; kanvas.height = TINGGI * HALUS; g.setTransform(HALUS, 0, 0, HALUS, 0, 0); g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';
  const bidang = (u, v, w, h, isi, garis, tebal = 1, turun = 0) => { g.beginPath(); [[u, v], [u + w, v], [u + w, v + h], [u, v + h]].forEach((q, i) => { const [x, y] = titik(...q); g[i ? 'lineTo' : 'moveTo'](x, y + turun); }); g.closePath(); if (isi) { g.fillStyle = isi; g.fill(); } if (garis) { g.strokeStyle = garis; g.lineWidth = tebal; g.stroke(); } };
  const lebar = (r, isi) => bidang(-r, -r, S + 2 * r, S + 2 * r, isi);
  g.fillStyle = LATAR; g.fillRect(0, 0, LEBAR, TINGGI); lebar(40, '#f7ebcf'); lebar(32, '#0e6644'); bidang(-22, -22, S + 44, S + 44, null, '#ffffff', 0.8); lebar(12, '#f7ebcf');
  for (let i = TEBAL + 2; i > 0; i--) bidang(0, 0, S, S, i > TEBAL ? '#083a27' : i > TEBAL - 2 ? '#f2bd45' : '#0f704b', null, 1, i);
  bidang(0, 0, S, S, '#f2bd45'); bidang(D, D, S - 2 * D, S - 2 * D, '#fbf6ea', '#e5cc8c', 1.4); bidang(D + 1, D + 14, S - 2 * D - 2, 15, '#58c0f0', '#fcf8ef', 1.6);
  petak.forEach((p, i) => {
    const k = KOTAK[i], m = milik[i], dasar = i === pilih ? '#ffd34d' : tuju[i] ? '#fff6c9' : m ? campur('#ffffff', warna[m.p], 0.42) : DASAR[p.jenis];
    bidang(k.u + 0.6, k.v + 0.6, k.w - 1.2, k.h - 1.2, dasar, '#e1c47b', 0.8);
    if (p.kawasan) bidang(...[[k.u + 1.2, k.v + 1.2, k.w - 2.4, PITA - 1], [k.u + D - PITA, k.v + 1.2, PITA - 1, k.h - 2.4], [k.u + 1.2, k.v + D - PITA, k.w - 2.4, PITA - 1], [k.u + 1.2, k.v + 1.2, PITA - 1, k.h - 2.4]][k.sisi], KAWASAN[p.kawasan].warna);
  });
  const benda = [], taruh = (lembar, nama, [u, v], besar) => benda.push([u + v, () => { const [x, y] = titik(u, v), [a, b, s] = letakSel(lembar, nama); g.fillStyle = 'rgba(20,50,40,.2)'; g.beginPath(); g.ellipse(x, y - 1, besar * 0.3, besar * 0.13, 0, 0, 7); g.fill(); g.drawImage(gambar[lembar], a, b, s, s, x - besar / 2, y - besar, besar, besar); }]);
  const tanda = (nama, [u, v], s) => benda.push([u + v, () => { const [x, y] = titik(u, v); g.fillStyle = '#f2bd45'; g.beginPath(); g.arc(x, y - s / 2, s / 2, 0, 7); g.fill(); g.fillStyle = '#0f704b'; g.beginPath(); g.arc(x, y - s / 2, s * 0.43, 0, 7); g.fill(); goresIkon(g, nama, x, y - s / 2, s * 0.56, [[2.2, '#ffffff']]); }]);
  KOTA.forEach(([nama, u, v, besar]) => taruh('kota', nama, [u, v], besar)); taruh('merek', `pohon${pohon}`, [S - D - 12, S - D - 12], 40);
  petak.forEach((p, i) => {
    const k = KOTAK[i], m = milik[i], depan = k.sisi === 0 || k.sisi === 3;
    if (m) taruh('kota', m.lantai === MARKAZ ? 'markaz' : `rumah${m.lantai}`, diPetak(i, 11), 20 + m.lantai * 3); else tanda(p.gambar, k.pojok ? diPetak(i, D / 2 + (depan ? 0 : 2)) : diPetak(i, depan ? 15 : 12), k.pojok ? 24 : 17);
  });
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
