/* Papan miring Talqeeh Boardgame: ukuran, letak petak, dan gambarnya. Semua dihitung per piksel di kanvas kecil (satu piksel
   kanvas = SKALA piksel layar), jadi garis miringnya berundak seperti pixel art, sama dengan tokohnya.

   Koordinat papan: u dan v, dari 0 sampai S. Di layar u berjalan ke kanan bawah dan v ke kiri bawah, jadi petak Mulai
   (u dan v terbesar) ada di pojok paling depan. Urutannya searah jarum jam: kiri, belakang, kanan, lalu kembali ke depan. */
import { GAMBAR, WARNA } from './monopoli-gambar.js';
import { PETAK, KAWASAN, TAHAP_BUAH, MARKAZ } from './monopoli.js';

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
const dariTengah = (k, u, v) => [v - k.v, k.u + D - u, k.v + D - v, u - k.u][k.sisi];

const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const campur = (a, b, x) => rgb(a).map((n, i) => Math.round(n + (rgb(b)[i] - n) * x));
const DASAR = { lahan: '#dcebd9', mulai: '#bfe8cd', kartu: '#cbe4f6', kejutan: '#f8d0da', kitab: '#f9e2a9', tramco: '#cfe0f7', daurah: '#ddd3f7', syuun: '#f6c9bb' };
const RUMPUT = '#3c9a68';
export const LATAR = RUMPUT;

const acak = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const tanah = (u, v, x, y) => {
  const r = Math.max(Math.abs(u - S / 2), Math.abs(v - S / 2)) - S / 2, panjang = Math.abs(u - S / 2) > Math.abs(v - S / 2) ? v : u;
  if (r < 11) return Math.floor(panjang / 9) % 2 ? '#ddc791' : '#e6d3a3';
  if (r < 31) return r > 20 && r < 22 && ((panjang % 14) + 14) % 14 < 7 ? '#f8efda' : r < 12 || r > 30 ? '#33424f' : '#4a5b69';
  if (r < 38) return '#ddc791';
  const a = acak(x >> 1, y);
  return a > 0.985 ? '#57b981' : a < 0.02 ? '#2f855a' : RUMPUT;
};
const tengah = (u, v, x, y) => {
  const nil = Math.abs(v - (D + 19 + 3 * Math.sin(u / 9)));
  if (nil < 9) return nil > 7.6 ? '#2b6cb0' : acak(x >> 2, y) > 0.93 ? '#cfeaff' : '#4a9ee0';
  if (nil < 12) return '#4fae7b';
  if (Math.min(u - D, v - D, S - D - u, S - D - v) < 2) return '#c99f45';
  return (Math.floor(u / 10) + Math.floor(v / 10)) % 2 ? '#eccb7c' : '#e7c26d';
};

// Bagian yang tidak pernah berubah dihitung sekali: warna tanah, dan petak mana yang ada di tiap piksel.
let peta = null;
const hitungPeta = () => {
  const n = LEBAR * TINGGI, warna = new Uint8Array(n * 3), petak = new Int8Array(n).fill(-1), jenis = new Uint8Array(n);
  for (let y = 0, i = 0; y < TINGGI; y++) for (let x = 0; x < LEBAR; x++, i++) {
    const sx = x + 0.5 - S - TEPI, sy = (y + 0.5 - ATAS) * 2, u = (sy + sx) / 2, v = (sy - sx) / 2;
    const dalam = (a, b) => a >= 0 && b >= 0 && a < S && b < S;
    let c;
    if (dalam(u, v)) {
      const p = petakDi(u, v);
      if (p >= 0) {
        const k = KOTAK[p];
        petak[i] = p;
        const jarak = dariTengah(k, u, v);
        if (u - k.u < 1 || v - k.v < 1 || S - u < 1 || S - v < 1) jenis[i] = 2;
        else if (PETAK[p].kawasan && jarak < PITA) jenis[i] = jarak > PITA - 1 ? 2 : 1;
        continue;
      }
      c = tengah(u, v, x, y);
    } else if (dalam(u - TEBAL, v - TEBAL)) c = Math.floor((v > u ? u : v) / 6) % 2 ? '#e9b949' : v > u ? '#0f6244' : '#0a4a33';
    else if (dalam(u - TEBAL - 1, v - TEBAL - 1)) c = '#0c2a1f';
    else if (dalam(u - TEBAL - 7, v - TEBAL - 7)) c = '#a98f57';
    else c = tanah(u, v, x, y);
    warna.set(rgb(c), i * 3);
  }
  return { warna, petak, jenis };
};

/* ── Benda yang berdiri di atas papan ── */
const O = WARNA.o;
const lukis = (g, gambar, x, y, ganti) => gambar.forEach((b, j) => {   // x = tengah, y = kaki
  for (let i = 0; i < b.length; i++) { const w = ganti?.[b[i]] || WARNA[b[i]]; if (w) { g.fillStyle = w; g.fillRect(Math.round(x - b.length / 2) + i, y - gambar.length + j, 1, 1); } }
});
const balok = (g, x, y, w, h, c, sisi) => { g.fillStyle = O; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x + 1, y + 1, w - 2, h - 2); if (sisi) { g.fillStyle = sisi; g.fillRect(x + w - 1 - Math.ceil(w / 5), y + 1, Math.ceil(w / 5), h - 2); } };
const isi = (g, c, ...r) => { g.fillStyle = c; for (const [x, y, w, h] of r) g.fillRect(x, y, w, h); };
const bayang = (g, x, y, w) => { g.fillStyle = 'rgba(12,42,31,.28)'; g.fillRect(x - w / 2, y - 1, w, 2); g.fillRect(x - w / 2 + 2, y + 1, w - 4, 1); };

const masjid = (g, x, y) => {
  bayang(g, x, y, 66);
  for (const m of [-27, 21]) {
    balok(g, x + m, y - 34, 7, 34, '#e3c07a', '#b98a3a'); balok(g, x + m - 2, y - 36, 11, 4, '#f4f1ea');
    balok(g, x + m + 1, y - 46, 5, 11, '#e3c07a', '#b98a3a'); balok(g, x + m - 1, y - 47, 9, 3, '#f4f1ea');
    balok(g, x + m + 1, y - 52, 5, 6, '#f4f1ea', '#cfcabd'); isi(g, '#e9b949', [x + m + 3, y - 55, 1, 3]);
  }
  balok(g, x - 21, y - 20, 42, 20, '#efd294', '#cda65a');
  [[3, 2], [5, 2], [7, 2], [8, 3], [9, 4]].reduce((t, [w, h]) => { isi(g, O, [x - w - 1, y - t, w * 2 + 2, h]); isi(g, '#f4f1ea', [x - w, y - t + (t === 35 ? 1 : 0), w * 2, h]); isi(g, '#cfcabd', [x + Math.floor(w / 2), y - t + (t === 35 ? 1 : 0), w - Math.floor(w / 2), h]); return t - h; }, 35);
  isi(g, '#e9b949', [x - 1, y - 39, 2, 4], [x - 2, y - 38, 4, 1]);
  balok(g, x - 11, y - 23, 22, 4, '#f4f1ea', '#cfcabd');
  for (let i = -20; i < 20; i += 4) isi(g, O, [x + i, y - 22, 2, 2]);
  for (const j of [-17, -10, 6, 13]) { isi(g, O, [x + j, y - 13, 4, 13], [x + j + 1, y - 14, 2, 1]); isi(g, '#5a3819', [x + j + 1, y - 12, 2, 11]); }
  isi(g, O, [x - 4, y - 16, 8, 16], [x - 3, y - 17, 6, 1]); isi(g, '#0f6b45', [x - 3, y - 14, 6, 14]); isi(g, '#e9b949', [x - 1, y - 14, 1, 14], [x - 3, y - 15, 6, 1]);
};
const piramida = (g, x, y, t) => {
  bayang(g, x + 2, y, t * 2);
  for (let i = 0; i < t; i++) {
    const w = i + 1; isi(g, O, [x - w - 1, y - t + i, w * 2 + 2, 1]);
    isi(g, i % 5 === 4 ? '#d3ad62' : '#efd08a', [x - w, y - t + i, w, 1]); isi(g, i % 5 === 4 ? '#a3772c' : '#b98a3a', [x, y - t + i, w, 1]);
  }
  isi(g, O, [x - 1, y - t - 1, 2, 1], [x - t - 1, y, t * 2 + 2, 1]);
};
const kurma = (g, x, y) => { bayang(g, x, y, 10); lukis(g, GAMBAR.kurma, x, y); };

// Pohon Talqeeh: makin tinggi tiap tahap, mayang putih di tahap keempat, kurma emas di tahap kelima.
const pohonPixel = (g, x, y, n) => {
  bayang(g, x, y, 20); balok(g, x - 9, y - 7, 18, 7, '#0f6244', '#0a3d2b'); isi(g, '#e9b949', [x - 8, y - 6, 16, 1]);
  if (!n) return isi(g, '#57b981', [x - 1, y - 11, 1, 4], [x - 3, y - 12, 2, 1], [x, y - 12, 2, 1]);
  const t = n * 3; isi(g, O, [x - 2, y - 8 - t, 4, t + 1]); isi(g, '#e9b949', [x - 1, y - 8 - t, 2, t + 1]);
  lukis(g, GAMBAR.kurma.slice(0, 6), x, y - 5 - t, { n: '#e9b949', N: '#b98a3a' });
  if (n >= TAHAP_BUAH - 1) isi(g, n === TAHAP_BUAH ? '#f0861a' : '#fffaf0', [x - 5, y - 6 - t, 2, 4], [x + 3, y - 6 - t, 2, 4], [x - 2, y - 5 - t, 1, 3], [x + 1, y - 5 - t, 1, 3]);
};

// Gambar pixel terdekat untuk tempat di map lain, yang gambarnya cuma ada versi 3D.
const MIRIP = { tramco: 'taksi', daurah: 'pasar', wisma: 'flat', kbri: 'museum', sphinx: 'piramida', gunung: 'piramida', oasis: 'taman', payung: 'taman', tenda: 'pasar', unta: 'pasar', kuil: 'benteng', qaitbay: 'benteng', balon: 'tower', mercusuar: 'tower', obelisk: 'menara', nubia: 'flat', bendungan: 'nil', jembatan: 'nil', abbas: 'kubah', perpusalex: 'perpus' };
export const gambarPixel = (nama) => GAMBAR[nama] || GAMBAR[MIRIP[nama]];
export const lukisPapan = (kanvas, { milik = {}, warna = {}, tuju = {}, pilih = -1, petak = PETAK, pohon = 0 } = {}) => {
  const g = kanvas.getContext('2d');
  if (!g) return;
  kanvas.width = LEBAR; kanvas.height = TINGGI;
  peta ||= hitungPeta();
  const img = g.createImageData(LEBAR, TINGGI), d = img.data;
  const alas = PETAK.map((p, i) => (i === pilih ? rgb('#ffd34d') : tuju[i] ? rgb('#fff6c9') : milik[i] ? campur(DASAR.lahan, warna[milik[i].p], 0.42) : rgb(DASAR[p.jenis])));
  const pita = PETAK.map(p => (p.kawasan ? rgb(KAWASAN[p.kawasan].warna) : [0, 0, 0])), garis = rgb('#0c2a1f');
  for (let i = 0; i < peta.petak.length; i++) {
    const p = peta.petak[i], j = i * 4;
    if (p < 0) { d[j] = peta.warna[i * 3]; d[j + 1] = peta.warna[i * 3 + 1]; d[j + 2] = peta.warna[i * 3 + 2]; }
    else { const c = [alas, pita][peta.jenis[i]]?.[p] || garis; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; }
    d[j + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  const benda = [], taruh = ([u, v], f) => { const [x, y] = titik(u, v).map(Math.round); benda.push([y, () => f(x, y)]); };
  const T = S / 2;
  taruh([D + 16, D + 16], (x, y) => masjid(g, x, y));
  taruh([D + 20, S - D - 32], (x, y) => piramida(g, x, y, 22));
  taruh([D + 30, S - D - 16], (x, y) => piramida(g, x, y, 13));
  taruh([S - D - 38, D + 19], (x, y) => lukis(g, GAMBAR.nil.slice(0, 9), x, y + 2));
  for (const a of [[D + 8, D + 40], [S - D - 10, D + 36], [S - D - 16, D + 50], [T - 24, D + 36]]) taruh(a, (x, y) => kurma(g, x, y));
  taruh([S - D - 14, S - D - 14], (x, y) => pohonPixel(g, x, y, pohon));
  // Di luar papan: flat, pohon, dan taksi.
  for (const a of [-20, 18, 60, 104, 150]) { taruh([a, -50], (x, y) => { bayang(g, x, y, 12); lukis(g, GAMBAR.flat, x, y); }); taruh([-50, a + 8], (x, y) => { bayang(g, x, y, 12); lukis(g, GAMBAR.flat, x, y); }); }
  for (const a of [-4, 40, 82, 126, 172]) { taruh([a, -45], (x, y) => kurma(g, x, y)); taruh([-45, a], (x, y) => kurma(g, x, y)); taruh([a, S + 48], (x, y) => kurma(g, x, y)); taruh([S + 48, a], (x, y) => kurma(g, x, y)); }
  for (const a of [[40, S + 16], [130, -16], [-16, 70], [S + 26, 60], [S + 16, 150]]) taruh(a, (x, y) => lukis(g, GAMBAR.taksi, x, y));

  petak.forEach((p, i) => {
    const m = milik[i], k = KOTAK[i], depan = k.sisi === 0 || k.sisi === 3;
    if (m?.lantai === MARKAZ) taruh(diPetak(i, PITA / 2 + 2), (x, y) => { bayang(g, x, y, 12); lukis(g, GAMBAR.kubah, x, y + 3, { c: warna[m.p], C: `rgb(${campur(warna[m.p], '#000000', 0.32)})` }); });
    else if (m) for (let n = 0; n < m.lantai; n++) taruh(diPetak(i, PITA / 2 + 1, (n - (m.lantai - 1) / 2) * 7), (x, y) => lukis(g, GAMBAR.rumah, x, y + 3, { R: warna[m.p], r: `rgb(${campur(warna[m.p], '#000000', 0.32)})` }));
    else taruh(k.pojok ? diPetak(i, D / 2 + (depan ? 0 : 2)) : diPetak(i, depan ? 14 : 10), (x, y) => { bayang(g, x, y, 10); lukis(g, gambarPixel(p.gambar), x, y); });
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
