/* Diorama tiap tempat di papan Talqeeh Boardgame: satu pemandangan mungil untuk setiap nama di monopoli.js (Kairo) dan monopoli-peta.js
   (rihlah). Dipakai monopoli-mini.js. Bidangnya 1,6 (kanan-kiri, x) x 1,14 (depan-belakang, z), kaki di y = 0, muka ke +z. Di sisi
   papan yang tegak semuanya diputar, jadi jendelanya ada di kiri, kanan, dan depan. Rincian kecil sengaja dari kotak biasa supaya ringan. */
import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { RUPA } from './monopoli-tekstur.js';

const { PI, cos, sin } = Math;
const KREM = '#fff1d6', GADING = '#f8e2b4', PUTIH = '#ffffff', TUA = '#0b4a38', EMAS = '#ffc531', KACA = '#2c7f8f', KAYU = '#a8703c', JINGGA = '#ef7a35', MERAH = '#e2483a', BIRU = '#2f86d1', HIJAU = '#17a06b', MUDA = '#e0527f', BATA = '#d99868', BATU = '#f2c46d', BATU2 = '#e6ad4e', ABU = '#aab8b2', AIR = '#45c4e0', AIR2 = '#8fe3f0', NYALA = ['#ffd45e', '#ffe39a', '#ffb84a'];
// Warna tanah dioramanya.
const PAVING = '#e3d3ac', RUMPUT = '#7fcf83', PASIR = '#f0cb84', ASPAL = '#8b979c', LAUT = '#3fb9d6';

/* ── Bagian-bagiannya ── */
const K = (r, w, h, d, c, x = 0, y = 0, z = 0) => r.kotak(w, h, d, c, x, y, z, 0);
// Kotak yang atasnya menyempit: atap pelana (a = 1, b = 0), limas (0, 0), atau joglo.
const limas = (r, w, h, d, c, x, y, z, a = 0, b = 0) => { const g = new BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * a, p.getY(i), p.getZ(i) * b); g.computeVertexNormals(); return r.pasang(g, c, x, y + h / 2, z); };
const kubah = (r, j, c, x, y, z, bulan = EMAS) => r.pasang(new SphereGeometry(j, 18, 8, 0, PI * 2, 0, PI / 2).scale(1, 1.15, 1), c, x, y, z).pasang(new ConeGeometry(j * 0.16, j * 0.7, 6), bulan, x, y + j * 1.42, z);
// Satu kaca yang menyala di map malam.
const kaca = (r, w, h, d, x, y, z, c = KACA) => { const hidup = r.malam && ++r.no * 7 % 10 < 7; return r.pasang(new BoxGeometry(w, h, d), hidup ? NYALA[r.no % 3] : c, x, y, z, hidup ? r.nyala : r.padat); };
const jendela = (r, w, h, d, kolom, baris, lis, c, y0 = 0) => {
  const l = w / (kolom * 1.95), t = h / baris * 0.5, m = Math.max(1, Math.round(kolom * d / w)), e = d / (m * 1.95);
  for (let j = 0; j < baris; j++) { const y = y0 + h * (j + 0.56) / baris;
    for (let i = 0; i < kolom; i++) { const x = ((i + 0.5) / kolom - 0.5) * w * 0.94; kaca(r, l, t, 0.03, x, y, d / 2, c); if (lis) K(r, l + 0.03, 0.022, 0.06, lis, x, y - t / 2 - 0.022, d / 2); }
    for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const z = ((i + 0.5) / m - 0.5) * d * 0.94; kaca(r, 0.03, t, e, s * w / 2, y, z, c); if (lis) K(r, 0.06, 0.022, e + 0.03, lis, s * w / 2, y - t / 2 - 0.022, z); } }
};
const gedung = (r, x, z, w, h, d, warna, { kolom = 2, baris = 3, lis = KREM, c } = {}) => r.di(x, 0, z, 0, 1, () => { r.kotak(w, h, d, warna, 0, 0, 0, 0.03); K(r, w + 0.06, 0.05, d + 0.06, lis, 0, h); jendela(r, w, h, d, kolom, baris, lis, c); });
// Lubang lengkung di muka depan: pintu, gerbang, dan serambi.
const lengkung = (r, w, h, c, x, y, z, t = 0.03) => { const l = r.malam && c === TUA ? r.nyala : r.padat, q = l === r.nyala ? NYALA[0] : c; return r.pasang(new BoxGeometry(w, h, t), q, x, y + h / 2, z, l).pasang(new CylinderGeometry(w / 2, w / 2, t, 12, 1, false, PI / 2, PI).rotateX(PI / 2), q, x, y + h, z, l); };
const tiang = (r, x, z, h, c = KREM, j = 0.035, y = 0) => { r.tabung(j, j * 1.15, h, c, x, y, z, 8); K(r, j * 3, 0.03, j * 3, c, x, y + h, z); };
const serambi = (r, n, w, h, x, y, z, sisi) => { for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * w; if (sisi) r.di(x, 0, z, sisi * PI / 2, 1, () => lengkung(r, w / n * 0.6, h, TUA, u, y, 0)); else lengkung(r, w / n * 0.6, h, TUA, x + u, y, z); } };
// Menara azan; `ganda`: kepalanya dua, seperti menara Al-Ghuri.
const menara = (r, x, z, h, c = GADING, { tebal = 0.09, puncak = c, ganda } = {}) => r.di(x, 0, z, 0, 1, () => {
  K(r, tebal * 2.1, h * 0.34, tebal * 2.1, c); r.tabung(tebal * 0.86, tebal, h * 0.36, c, 0, h * 0.34, 0, 8).tabung(tebal * 1.4, tebal * 0.9, 0.05, GADING, 0, h * 0.36, 0, 8).tabung(tebal * 1.35, tebal * 0.85, 0.05, GADING, 0, h * 0.69, 0, 8);
  for (const u of ganda ? [-tebal * 0.7, tebal * 0.7] : [0]) r.tabung(tebal * 0.42, tebal * 0.5, h * 0.18, c, u, h * 0.72, 0, 8).pasang(new SphereGeometry(tebal * 0.6, 10, 8).scale(1, 1.4, 1), puncak, u, h * 0.95, 0).pasang(new ConeGeometry(0.014, 0.12, 5), EMAS, u, h * 0.95 + tebal * 1.3, 0);
});
const palem = (r, x, z, h = 0.6, no = 0) => r.di(x, 0, z, no * 1.3, 1, () => {
  for (let i = 0; i < 3; i++) r.tabung(0.03, 0.042, h / 3 + 0.01, i % 2 ? KAYU : '#bb8149', i * i * 0.012, i * h / 3, 0, 7);
  for (let i = 0; i < 7; i++) r.di(0.05, h, 0, i * PI * 2 / 7, 1, () => { const w = i % 2 ? '#22b378' : '#17996a'; r.pasang(new BoxGeometry(0.2, 0.025, 0.09).rotateZ(0.32), w, 0.09, 0.03, 0).pasang(new BoxGeometry(0.18, 0.022, 0.07).rotateZ(-0.62), w, 0.25, 0.01, 0); });
  for (const a of [0, 2.1, 4.2]) r.pasang(new SphereGeometry(0.032, 6, 5), JINGGA, 0.05 + cos(a) * 0.05, h - 0.04, sin(a) * 0.05);
});
const pohon = (r, x, z, b = 1, no = 0) => { const [a, c] = [['#22b378', '#17996a'], ['#4fc46a', '#34a856'], ['#7ccf5b', '#58b548']][no % 3]; r.tabung(0.025 * b, 0.035 * b, 0.2 * b, '#8a5a30', x, 0, z, 7); for (const [u, y, v, j, w] of [[0, 0.3, 0, 0.16, c], [0.08, 0.38, 0.05, 0.11, a], [-0.07, 0.4, 0.02, 0.11, a]]) r.pasang(new SphereGeometry(j * b, 9, 7), w, x + u * b, y * b, z + v * b); };
const semak = (r, x, z, c = '#34a856', b = 1) => r.pasang(new SphereGeometry(0.08 * b, 8, 6).scale(1.2, 0.8, 1), c, x, 0.05 * b, z);
const orang = (r, x, z, baju = PUTIH, kepala = PUTIH) => r.pasang(new CylinderGeometry(0.026, 0.055, 0.15, 8), baju, x, 0.075, z).pasang(new SphereGeometry(0.036, 8, 6), '#e9a873', x, 0.18, z).tabung(0.03, 0.036, 0.026, kepala, x, 0.196, z, 8);
const lampu = (r, x, z, h = 0.42) => { r.tabung(0.012, 0.018, h, TUA, x, 0, z, 6).pasang(new SphereGeometry(0.036, 8, 6), r.malam ? NYALA[0] : '#fff3d0', x, h + 0.03, z, r.malam ? r.nyala : r.padat); };
const payung = (r, x, z, c = PUTIH, h = 0.34, j = 0.19) => { r.tabung(0.01, 0.012, h, TUA, x, 0, z, 6); r.pakai(RUPA.TENDA, () => r.pasang(new ConeGeometry(j, 0.1, 8), c, x, h + 0.03, z)); };
// Bendera: `warna` dari atas ke bawah.
const bendera = (r, x, y, z, h, warna, l = 0.24) => { r.tabung(0.012, 0.014, h, TUA, x, y, z, 6).pasang(new SphereGeometry(0.022, 6, 5), EMAS, x, y + h, z); const t = 0.15 / warna.length; warna.forEach((c, i) => r.kain(l, t, 0.014, c, x + l / 2 + 0.012, y + h - 0.03 - t * (i + 1), z)); };
const tenda = (r, x, y, z, w, c, n = 5) => r.pakai(RUPA.TENDA, () => { for (let i = 0; i < n; i++) r.pasang(new BoxGeometry(w / n, 0.025, 0.2).rotateX(0.5), i % 2 ? PUTIH : c, x + ((i + 0.5) / n - 0.5) * w, y, z); });
const mobil = (r, x, z, c, putar = 0, b = 1) => r.di(x, 0, z, putar, b, () => { r.kotak(0.4, 0.1, 0.2, c, 0, 0.035, 0, 0.03).kotak(0.23, 0.09, 0.17, '#1d4450', -0.02, 0.125, 0, 0.03); K(r, 0.2, 0.02, 0.16, c, -0.02, 0.212); for (const u of [-0.12, 0.12]) r.pasang(new CylinderGeometry(0.045, 0.045, 0.215, 10).rotateX(PI / 2), '#20302b', u, 0.045, 0); for (const s of [-0.06, 0.06]) r.pasang(new BoxGeometry(0.02, 0.035, 0.04), '#ffe9a8', 0.2, 0.09, s, r.malam ? r.nyala : r.padat); });
const jemuran = (r, x, y, z, w, no = 0) => { K(r, w, 0.01, 0.01, TUA, x, y, z); for (let i = 0; i < 4; i++) r.kain(w / 5.4, 0.1, 0.012, [MUDA, BIRU, EMAS, PUTIH, JINGGA][(i + no) % 5], x + ((i + 0.5) / 4 - 0.5) * w * 0.94, y - 0.1, z); };
const parabola = (r, x, y, z) => { r.tabung(0.01, 0.01, 0.09, TUA, x, y, z, 5).pasang(new SphereGeometry(0.085, 10, 4, 0, PI * 2, 0, 0.95).rotateX(-0.95), '#f4f7f5', x, y + 0.07, z - 0.02); };
const tandon = (r, x, y, z, c = BIRU) => r.tabung(0.06, 0.06, 0.11, c, x, y, z, 10);
const papan = (r, x, y, z, w, c = HIJAU) => { K(r, w, 0.11, 0.03, c, x, y, z); K(r, w * 0.68, 0.022, 0.036, PUTIH, x, y + 0.06, z); K(r, w * 0.44, 0.018, 0.036, EMAS, x, y + 0.026, z); };
const ombak = (r, daftar) => { for (const [x, z, l] of daftar) K(r, l, 0.008, 0.022, PUTIH, x, 0, z); };
const kapal = (r, x, z, b = 1, putar = 0, layar = '#fff6df') => r.di(x, 0, z, putar, b, () => { const g = new BoxGeometry(0.3, 0.56, 0.016), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, -0.13); g.computeVertexNormals(); r.kotak(0.56, 0.1, 0.2, KAYU, 0, 0, 0, 0.045); K(r, 0.5, 0.025, 0.21, KREM, 0, 0.085); r.tabung(0.012, 0.014, 0.66, TUA, -0.05, 0.08, 0, 6); r.pakai(RUPA.TENDA, () => r.pasang(g, layar, 0.12, 0.44, 0)); });
const tangga = (r, w, n, x, z, c = GADING, t = 0.035, l = 0.055) => { for (let i = 0; i < n; i++) K(r, w, t * (n - i), l, c, x, 0, z + i * l); };
const bukit = (r, x, z, j, h, c, n = 7, putar = 0) => r.pasang(new ConeGeometry(j, h, n).rotateY(putar), c, x, h / 2, z);
const gigi = (r, w, d, y, c, n = 5, m = 4) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) K(r, w / n * 0.55, 0.055, 0.05, c, ((i + 0.5) / n - 0.5) * w, y, s * (d / 2 - 0.025)); for (let i = 0; i < m; i++) for (const s of [-1, 1]) K(r, 0.05, 0.055, d / m * 0.55, c, s * (w / 2 - 0.025), y, ((i + 0.5) / m - 0.5) * d); };
const buku = (r, x, y, z, b, putar = 0, c = HIJAU) => r.di(x, y, z, putar, b, () => { for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.3, 0.035, 0.36).rotateZ(s * 0.3), c, s * 0.145, 0.05, 0).pasang(new BoxGeometry(0.27, 0.04, 0.32).rotateZ(s * 0.3), PUTIH, s * 0.138, 0.08, 0); });
const balon = (r, x, y, z, b, c) => r.di(x, y, z, 0, b, () => { r.pasang(new SphereGeometry(0.3, 18, 12).scale(1, 1.14, 1), c, 0, 0.56, 0).pasang(new CylinderGeometry(0.303, 0.303, 0.1, 18), KREM, 0, 0.56, 0).pasang(new CylinderGeometry(0.17, 0.07, 0.14, 12), c, 0, 0.2, 0); K(r, 0.13, 0.1, 0.13, KAYU); });

// Piramida bertingkat, puncaknya berlapis batu terang.
const piramid = (r, x, z, l, { n = 8, tinggi = l * 0.74, puncak = KREM, pintu } = {}) => r.di(x, 0, z, 0, 1, () => { const t = tinggi / (n + 1.6); for (let i = 0; i < n; i++) { const w = l * (1 - i / (n + 1.8)); K(r, w, t, w, i % 2 ? BATU2 : BATU, 0, i * t); } const a = l * (1 - n / (n + 1.8)); limas(r, a, a * 0.8, a, puncak, 0, n * t, 0); if (pintu) K(r, l * 0.13, t * 1.7, 0.06, '#5b3a1c', 0, 0, l / 2); });

/* ── Tempat-tempatnya ── [warna tanah, isinya] */
export const TEMPAT = {
  // Kairo
  Darrasah: [PAVING, (r) => {
    gedung(r, -0.45, -0.12, 0.58, 1.02, 0.56, BATA, { kolom: 2, baris: 4 }); gedung(r, 0.42, -0.16, 0.6, 0.74, 0.5, KREM, { kolom: 2, baris: 3, lis: '#e2a55a' });
    // Masyrabiyah dan gang berlengkung di antara dua rumah.
    r.kotak(0.24, 0.24, 0.1, KAYU, -0.45, 0.42, 0.2, 0.02); K(r, 0.28, 0.03, 0.13, EMAS, -0.45, 0.66, 0.2); r.kotak(0.32, 0.17, 0.24, BATA, 0, 0.4, -0.18, 0.02); K(r, 0.36, 0.035, 0.27, KREM, 0, 0.57, -0.18); jemuran(r, 0, 0.84, 0.02, 0.3);
    tandon(r, -0.6, 1.06, -0.2); parabola(r, -0.32, 1.06, -0.06); parabola(r, 0.52, 0.78, -0.12); lengkung(r, 0.13, 0.14, TUA, -0.58, 0, 0.17); tenda(r, 0.42, 0.28, 0.17, 0.52, MERAH);
    r.di(0.44, 0, 0.42, 0, 0.27, () => r.bangun('gerobak', EMAS)); orang(r, 0.1, 0.36, '#8fc6ef'); orang(r, -0.14, 0.44, PUTIH, MERAH); lampu(r, -0.72, 0.42);
  }],
  "Bu'uts": [RUMPUT, (r) => {
    // Asrama tiga lantai berbentuk U dengan gerbang berkubah.
    K(r, 0.52, 0.02, 1.02, PAVING, 0, 0, 0.04); gedung(r, 0, -0.34, 1.5, 0.72, 0.34, KREM, { kolom: 7, baris: 3, lis: HIJAU }); for (const s of [-1, 1]) gedung(r, s * 0.6, 0.02, 0.3, 0.6, 0.42, KREM, { kolom: 1, baris: 3, lis: HIJAU });
    r.kotak(0.34, 0.86, 0.1, GADING, 0, 0, -0.15, 0.02); lengkung(r, 0.18, 0.3, TUA, 0, 0, -0.09); kubah(r, 0.15, HIJAU, 0, 0.86, -0.22); papan(r, 0, 0.56, -0.09, 0.26);
    for (const s of [-1, 1]) { K(r, 0.42, 0.09, 0.03, GADING, s * 0.5, 0, 0.52); r.kotak(0.1, 0.3, 0.1, GADING, s * 0.25, 0, 0.52, 0.02).pasang(new SphereGeometry(0.05, 8, 6), EMAS, s * 0.25, 0.34, 0.52); pohon(r, s * 0.3, 0.2, 0.7, 1); }
    bendera(r, -0.42, 0.65, 0, 0.36, [MERAH, PUTIH, '#20302b']); bendera(r, 0.42, 0.65, 0, 0.36, [MERAH, PUTIH]); orang(r, -0.05, 0.36, PUTIH, MERAH); orang(r, 0.1, 0.26, '#bfe6d3');
  }],
  Husein: [PAVING, (r) => {
    if (r.model.masjid) r.di(-0.16, 0, -0.14, 0, 0.17, () => r.bangun('masjid')); else { r.kotak(0.9, 0.46, 0.7, GADING, -0.16, 0, -0.16, 0.03); gigi(r, 0.9, 0.7, 0.46, GADING); r.di(-0.16, 0, -0.16, 0, 1, () => { serambi(r, 4, 0.84, 0.17, 0, 0.03, 0.355); }); kubah(r, 0.25, KREM, -0.16, 0.52, -0.2); }
    // Menara pensilnya yang ramping, dan payung besar di pelatarannya.
    r.di(0.56, 0, -0.32, 0, 1, () => { K(r, 0.2, 0.44, 0.2, BATA); r.tabung(0.075, 0.085, 0.74, GADING, 0, 0.44, 0, 12).tabung(0.12, 0.08, 0.05, GADING, 0, 0.82, 0, 12).tabung(0.06, 0.065, 0.24, GADING, 0, 1.18, 0, 12).tabung(0.1, 0.07, 0.04, GADING, 0, 1.16, 0, 12).pasang(new ConeGeometry(0.085, 0.36, 12), TUA, 0, 1.6, 0).pasang(new ConeGeometry(0.016, 0.1, 5), EMAS, 0, 1.82, 0); });
    for (const [x, z] of [[-0.6, 0.42], [-0.2, 0.44], [0.2, 0.44], [0.6, 0.4]]) payung(r, x, z, PUTIH, 0.3, 0.2); orang(r, -0.4, 0.5, '#8fc6ef'); orang(r, 0, 0.5, PUTIH, MERAH); orang(r, 0.42, 0.24, '#f2b8cf', '#f2b8cf'); orang(r, 0.68, 0.14);
  }],
  Bawabah: [ASPAL, (r) => {
    // Gerbang kota dengan jalan yang lewat di bawahnya.
    K(r, 0.44, 0.012, 1.12, '#5d6f78'); for (const z of [-0.4, -0.1, 0.2, 0.46]) K(r, 0.03, 0.016, 0.12, PUTIH, 0, 0, z);
    for (const s of [-1, 1]) r.di(s * 0.4, 0, -0.12, 0, 1, () => { r.tabung(0.2, 0.22, 0.86, GADING, 0, 0, 0, 14); for (const y of [0.2, 0.42, 0.64]) r.tabung(0.214 - y * 0.012, 0.216 - y * 0.012, 0.05, '#dfa06c', 0, y, 0, 14); r.tabung(0.24, 0.2, 0.08, GADING, 0, 0.84, 0, 14); for (let i = 0; i < 8; i++) K(r, 0.07, 0.08, 0.07, GADING, cos(i * PI / 4) * 0.2, 0.92, sin(i * PI / 4) * 0.2); kaca(r, 0.06, 0.15, 0.04, 0, 0.55, 0.205, TUA); });
    r.kotak(0.52, 0.34, 0.26, GADING, 0, 0.5, -0.12, 0.02); gigi(r, 0.5, 0.26, 0.84, GADING, 4, 2); r.pasang(new TorusGeometry(0.2, 0.045, 6, 14, PI), '#dfa06c', 0, 0.42, 0.02); papan(r, 0, 0.67, 0.02, 0.34);
    bendera(r, 0.4, 0.92, -0.12, 0.34, [MERAH, PUTIH, '#20302b']); mobil(r, 0.02, 0.36, PUTIH, -PI / 2, 0.8); palem(r, -0.7, 0.34, 0.5); palem(r, 0.7, 0.32, 0.56, 1); lampu(r, -0.34, 0.44); lampu(r, 0.34, 0.44);
  }],
  'Suq Sayyarat': [ASPAL, (r) => {
    // Pasar mobil: ruang pamer, umbul-umbul, dan mobil yang berjejer.
    r.kotak(1.1, 0.42, 0.36, KREM, -0.1, 0, -0.36, 0.03); K(r, 1.2, 0.07, 0.46, BIRU, -0.1, 0.42, -0.34); for (let i = 0; i < 4; i++) kaca(r, 0.21, 0.27, 0.03, -0.48 + i * 0.25, 0.19, -0.175); papan(r, -0.1, 0.52, -0.2, 0.7, MERAH); r.di(-0.1, 0.63, -0.24, 0, 0.8, () => mobil(r, 0, 0, EMAS));
    [[-0.58, 0.08, MERAH], [-0.2, 0.08, PUTIH], [0.18, 0.08, BIRU], [-0.4, 0.42, EMAS], [0.02, 0.42, HIJAU]].forEach(([x, z, c]) => mobil(r, x, z, c, -PI / 3, 0.82));
    r.tabung(0.03, 0.04, 0.9, TUA, 0.62, 0, -0.3, 8); r.kotak(0.34, 0.26, 0.06, BIRU, 0.62, 0.84, -0.3, 0.02); K(r, 0.22, 0.05, 0.07, PUTIH, 0.62, 0.99, -0.3); K(r, 0.16, 0.04, 0.07, EMAS, 0.62, 0.9, -0.3);
    for (let i = 0; i < 7; i++) r.kain(0.09, 0.1, 0.012, [MERAH, EMAS, PUTIH, HIJAU][i % 4], 0.62, 0.62 - Math.abs(i - 3) * -0.02, -0.2 + i * 0.1, true); r.tabung(0.012, 0.014, 0.76, TUA, 0.62, 0, 0.46, 6); orang(r, 0.42, 0.36, '#8fc6ef'); orang(r, 0.54, 0.2);
  }],
  Mutsallats: [PAVING, (r) => {
    // Gedung segitiga di simpang jalan.
    K(r, 1.6, 0.012, 0.22, ASPAL, 0, 0, 0.44); const tri = (j, h, c, y) => r.pasang(new CylinderGeometry(j, j, h, 3).scale(1.18, 1, 0.84), c, -0.08, y + h / 2, -0.12);
    for (let i = 0; i < 4; i++) { tri(0.56, 0.2, i % 2 ? '#f6dfb0' : KREM, i * 0.25); tri(0.6, 0.05, JINGGA, i * 0.25 + 0.2); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (const u of [0.24, 0.5, 0.76]) r.di(-0.08 + s * 0.572 * (1 - u), i * 0.25 + 0.1, -0.12 + (-0.235 + 0.705 * u), s * 1.02, 1, () => kaca(r, 0.12, 0.11, 0.03, 0, 0, 0));
    tri(0.42, 0.06, KREM, 1); r.tabung(0.02, 0.02, 0.26, TUA, -0.08, 1.04, -0.1, 6).pasang(new CylinderGeometry(0.13, 0.13, 0.05, 3).rotateX(PI / 2), EMAS, -0.08, 1.36, -0.1); tandon(r, -0.3, 1.04, -0.24); tandon(r, 0.14, 1.04, -0.26, PUTIH);
    r.di(0.56, 0, 0.12, -0.3, 1, () => { r.kotak(0.32, 0.34, 0.26, MUDA, 0, 0, 0, 0.02); kaca(r, 0.2, 0.15, 0.03, 0, 0.15, 0.13); tenda(r, 0, 0.32, 0.18, 0.36, MUDA, 4); }); r.di(-0.5, 0, 0.44, 0, 0.17, () => r.bangun('tuktuk')); mobil(r, 0.18, 0.45, PUTIH, 0, 0.72); orang(r, -0.66, 0.2, PUTIH, MERAH); orang(r, 0.7, 0.42, '#f2b8cf', '#f2b8cf'); lampu(r, -0.72, -0.2);
  }],
  "Hay Sabi'": [RUMPUT, (r) => {
    // Menara apartemen baru dengan taman bermain.
    gedung(r, -0.48, -0.24, 0.42, 1.3, 0.42, '#f6f3e8', { kolom: 2, baris: 5, lis: MUDA }); gedung(r, 0.04, -0.3, 0.42, 1.04, 0.4, '#f7d3dd', { kolom: 2, baris: 4, lis: PUTIH }); gedung(r, 0.52, -0.26, 0.4, 0.78, 0.42, '#f6f3e8', { kolom: 2, baris: 3, lis: MUDA });
    for (const [x, n, z] of [[-0.48, 4, -0.02], [0.04, 3, -0.09], [0.52, 2, -0.04]]) for (let j = 1; j <= n; j++) { K(r, 0.2, 0.02, 0.09, PUTIH, x, j * 0.26 - 0.01, z); K(r, 0.2, 0.06, 0.012, MUDA, x, j * 0.26, z + 0.045); }
    parabola(r, -0.4, 1.35, -0.2); tandon(r, -0.58, 1.35, -0.3); parabola(r, 0.1, 1.08, -0.26); K(r, 1.5, 0.014, 0.12, PAVING, 0, 0, 0.12);
    // Ayunan dan perosotan.
    for (const x of [-0.5, -0.2]) r.tabung(0.012, 0.012, 0.26, MERAH, x, 0, 0.4, 6); K(r, 0.33, 0.02, 0.02, MERAH, -0.35, 0.25, 0.4); for (const x of [-0.42, -0.28]) { K(r, 0.006, 0.17, 0.006, TUA, x, 0.08, 0.4); K(r, 0.07, 0.014, 0.05, EMAS, x, 0.07, 0.4); }
    K(r, 0.09, 0.2, 0.1, BIRU, 0.16, 0, 0.4); r.pasang(new BoxGeometry(0.3, 0.022, 0.1).rotateZ(-0.72), EMAS, 0.31, 0.11, 0.4); pohon(r, 0.62, 0.38, 0.9, 1); pohon(r, -0.7, 0.42, 0.7, 2); semak(r, 0.02, 0.46); orang(r, 0.42, 0.22, '#8fc6ef', TUA);
  }],
  "Rab'ah": [PAVING, (r) => {
    // Masjid putih bermenara kembar di tepi jalan besar.
    r.kotak(0.92, 0.44, 0.66, PUTIH, 0, 0, -0.18, 0.03); K(r, 0.98, 0.05, 0.72, GADING, 0, 0.44, -0.18); serambi(r, 5, 0.88, 0.17, 0, 0.03, 0.155); for (const s of [-1, 1]) serambi(r, 3, 0.6, 0.17, s * 0.465, 0.03, -0.18, s);
    r.tabung(0.25, 0.27, 0.14, PUTIH, 0, 0.49, -0.2, 16); kubah(r, 0.26, '#22a37a', 0, 0.62, -0.2); for (const s of [-1, 1]) { kubah(r, 0.09, '#22a37a', s * 0.33, 0.49, 0.02); menara(r, s * 0.6, -0.36, 1.34, PUTIH, { tebal: 0.07, puncak: '#22a37a' }); }
    K(r, 1.6, 0.012, 0.18, ASPAL, 0, 0, 0.46); mobil(r, -0.4, 0.46, EMAS, 0, 0.7); mobil(r, 0.3, 0.46, PUTIH, 0, 0.7); palem(r, -0.68, 0.22, 0.46); palem(r, 0.68, 0.24, 0.5, 2); tangga(r, 0.3, 2, 0, 0.19); orang(r, 0.18, 0.3, '#8fc6ef'); orang(r, -0.2, 0.32);
  }],
  'Wisma Nusantara': [RUMPUT, (r) => {
    // Pendopo beratap joglo.
    K(r, 1.24, 0.07, 0.84, '#c98a5a', 0, 0, -0.08); tangga(r, 0.34, 2, 0, 0.36, '#e2a55a'); r.kotak(0.86, 0.36, 0.46, PUTIH, 0, 0.07, -0.18, 0.02); kaca(r, 0.14, 0.18, 0.03, -0.27, 0.27, 0.055); kaca(r, 0.14, 0.18, 0.03, 0.27, 0.27, 0.055); r.kotak(0.18, 0.27, 0.04, KAYU, 0, 0.07, 0.055, 0.01); for (const s of [-1, 1]) kaca(r, 0.03, 0.18, 0.16, s * 0.435, 0.27, -0.18);
    for (const x of [-0.54, -0.19, 0.19, 0.54]) for (const z of [0.26, -0.42]) { r.tabung(0.024, 0.028, 0.37, KAYU, x, 0.07, z, 8); K(r, 0.075, 0.03, 0.075, EMAS, x, 0.07, z); }
    limas(r, 1.42, 0.2, 1, '#b8452f', 0, 0.43, -0.08, 0.52, 0.5); limas(r, 0.76, 0.34, 0.52, '#d2563a', 0, 0.61, -0.08, 0.6, 0.06); K(r, 0.48, 0.035, 0.05, EMAS, 0, 0.94, -0.08); for (const s of [-1, 1]) r.pasang(new ConeGeometry(0.03, 0.13, 5).rotateZ(-s * 0.5), EMAS, s * 0.25, 1, -0.08);
    bendera(r, 0.66, 0, 0.42, 0.92, [MERAH, PUTIH], 0.26); r.di(-0.56, 0, 0.44, 0, 1, () => { r.tabung(0.05, 0.06, 0.12, KAYU, 0, 0, 0, 10).tabung(0.055, 0.05, 0.016, KREM, 0, 0.12, 0, 10); }); pohon(r, -0.7, -0.4, 0.9, 0); pohon(r, 0.7, -0.4, 0.8, 1); semak(r, -0.32, 0.46, '#4fc46a'); orang(r, 0.3, 0.46, BIRU, '#20302b'); orang(r, -0.18, 0.5, '#f2b8cf', '#f2b8cf');
  }],
  'Sungai Nil': [LAUT, (r) => {
    // Menara Kairo di pulaunya, felucca, dan jembatan singa.
    ombak(r, [[-0.3, 0.4, 0.2], [0.3, 0.48, 0.24], [-0.6, 0.2, 0.14], [0.62, 0.24, 0.16], [0.02, 0.16, 0.12]]); r.kotak(0.62, 0.06, 0.4, RUMPUT, 0.42, 0, -0.32, 0.03);
    r.tabung(0.1, 0.13, 0.08, GADING, 0.42, 0.05, -0.32, 14).tabung(0.055, 0.095, 0.98, GADING, 0.42, 0.1, -0.32, 14); for (let i = 0; i < 7; i++) r.tabung(0.108 - i * 0.0062, 0.108 - i * 0.0062, 0.022, '#c98f4e', 0.42, 0.18 + i * 0.12, -0.32, 14); r.tabung(0.14, 0.055, 0.13, GADING, 0.42, 1.06, -0.32, 14).tabung(0.12, 0.14, 0.05, JINGGA, 0.42, 1.19, -0.32, 14).tabung(0.012, 0.02, 0.26, TUA, 0.42, 1.24, -0.32, 6); palem(r, 0.66, -0.26, 0.38); pohon(r, 0.2, -0.38, 0.6, 1);
    K(r, 0.98, 0.045, 0.18, KREM, -0.32, 0.2, -0.36); for (const x of [-0.66, -0.34, -0.02]) { K(r, 0.08, 0.2, 0.16, GADING, x, 0, -0.36); } for (let i = 0; i < 6; i++) K(r, 0.02, 0.05, 0.02, TUA, -0.76 + i * 0.17, 0.245, -0.28); r.di(0, 0.245, 0, 0, 1, () => mobil(r, -0.42, -0.36, MERAH, 0, 0.55));
    kapal(r, -0.36, 0.08, 1.15, 0.35); kapal(r, 0.28, 0.32, 0.9, -0.3, '#ffe0b8');
  }],
  'KBRI Kairo': [RUMPUT, (r) => {
    K(r, 0.4, 0.014, 0.6, PAVING, 0, 0, 0.26); r.kotak(1.1, 0.56, 0.46, PUTIH, 0, 0, -0.24, 0.03); jendela(r, 1.1, 0.52, 0.46, 6, 2, GADING); K(r, 1.18, 0.06, 0.54, GADING, 0, 0.56, -0.24); limas(r, 1.14, 0.2, 0.5, '#c9502f', 0, 0.62, -0.24, 0.66, 0.1);
    // Serambi bertiang dan lambang emasnya.
    r.di(0, 0, -0.24, 0, 1, () => { r.kotak(0.44, 0.6, 0.12, PUTIH, 0, 0, 0.26, 0.01); for (const x of [-0.2, -0.07, 0.07, 0.2]) tiang(r, x, 0.38, 0.48, KREM, 0.026); K(r, 0.52, 0.06, 0.26, GADING, 0, 0.51, 0.33); limas(r, 0.52, 0.15, 0.26, KREM, 0, 0.57, 0.33, 0, 1); r.pasang(new CylinderGeometry(0.05, 0.05, 0.03, 12).rotateX(PI / 2), EMAS, 0, 0.63, 0.465); lengkung(r, 0.13, 0.22, TUA, 0, 0, 0.325); });
    bendera(r, -0.42, 0, 0.3, 1.06, [MERAH, PUTIH], 0.34); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) K(r, 0.018, 0.15, 0.018, TUA, s * (0.26 + i * 0.09), 0, 0.5); K(r, 0.5, 0.018, 0.022, EMAS, s * 0.48, 0.14, 0.5); r.kotak(0.09, 0.24, 0.09, GADING, s * 0.2, 0, 0.5, 0.01); pohon(r, s * 0.68, 0.16, 0.8, s > 0 ? 0 : 1); } mobil(r, 0.42, 0.26, '#20302b', 0.4, 0.7); orang(r, 0.04, 0.34, BIRU, '#20302b');
  }],
  'Piramida Giza': [PASIR, (r) => {
    piramid(r, -0.34, -0.12, 0.78, { pintu: true }); piramid(r, 0.24, -0.33, 0.46, { n: 6 }); piramid(r, 0.62, -0.38, 0.28, { n: 4 }); r.di(0.4, 0, 0.2, 0.2, 0.17, () => r.bangun('sphinx')); r.di(-0.36, 0, 0.45, 0.25, 0.12, () => r.bangun('unta')); orang(r, -0.1, 0.46, '#8fc6ef'); palem(r, 0.72, -0.02, 0.4);
  }],
  'Kuliah Banin': [RUMPUT, (r) => {
    // Gedung kuliah berjam, dengan kitab besar di halamannya.
    K(r, 0.5, 0.014, 0.6, PAVING, 0, 0, 0.26); for (const s of [-1, 1]) gedung(r, s * 0.48, -0.26, 0.54, 0.56, 0.42, KREM, { kolom: 3, baris: 3, lis: HIJAU }); r.kotak(0.44, 0.76, 0.5, GADING, 0, 0, -0.24, 0.02); K(r, 0.5, 0.05, 0.56, HIJAU, 0, 0.76, -0.24); serambi(r, 3, 0.42, 0.25, 0, 0.04, 0.012); papan(r, 0, 0.42, 0.01, 0.34);
    r.kotak(0.22, 0.24, 0.22, GADING, 0, 0.8, -0.24, 0.02).pasang(new CylinderGeometry(0.08, 0.08, 0.03, 16).rotateX(PI / 2), PUTIH, 0, 0.93, -0.125); K(r, 0.012, 0.055, 0.034, TUA, 0, 0.93, -0.12); K(r, 0.045, 0.012, 0.034, TUA, 0.02, 0.925, -0.12); kubah(r, 0.12, HIJAU, 0, 1.04, -0.24); tangga(r, 0.44, 3, 0, 0.04);
    r.tabung(0.13, 0.15, 0.1, GADING, 0, 0, 0.42, 12); buku(r, 0, 0.1, 0.42, 0.56); for (const s of [-1, 1]) { palem(r, s * 0.46, 0.2, 0.46, s + 1); semak(r, s * 0.68, 0.14); orang(r, s * 0.26, 0.42, s > 0 ? PUTIH : '#8fc6ef', MERAH); } bendera(r, 0.7, 0, 0.4, 0.62, [HIJAU, PUTIH]);
  }],
  'Kuliah Banat': [RUMPUT, (r) => {
    // Kampus putri: serambi lengkung, kubah merah muda, dan taman berair mancur.
    r.kotak(1.36, 0.42, 0.4, KREM, 0, 0, -0.3, 0.03); K(r, 1.42, 0.05, 0.46, MUDA, 0, 0.42, -0.3); serambi(r, 7, 1.3, 0.17, 0, 0.03, -0.095); r.kotak(0.7, 0.3, 0.34, KREM, 0, 0.46, -0.32, 0.02); K(r, 0.76, 0.045, 0.4, MUDA, 0, 0.76, -0.32);
    for (let i = 0; i < 4; i++) kaca(r, 0.1, 0.15, 0.03, -0.24 + i * 0.16, 0.61, -0.148); r.tabung(0.15, 0.16, 0.08, KREM, 0, 0.8, -0.32, 14); kubah(r, 0.17, '#e98fb0', 0, 0.88, -0.32); for (const s of [-1, 1]) { r.kotak(0.2, 0.62, 0.2, GADING, s * 0.6, 0, -0.32, 0.02); kubah(r, 0.1, '#e98fb0', s * 0.6, 0.62, -0.32); }
    r.tabung(0.2, 0.22, 0.07, GADING, 0, 0, 0.24, 18); r.pakai(RUPA.HALUS, () => r.tabung(0.17, 0.17, 0.02, AIR, 0, 0.06, 0.24, 18).tabung(0.012, 0.04, 0.2, AIR2, 0, 0.07, 0.24, 8).pasang(new SphereGeometry(0.045, 8, 6), AIR2, 0, 0.28, 0.24));
    for (const s of [-1, 1]) { pohon(r, s * 0.62, 0.14, 0.86, s > 0 ? 2 : 1); for (let i = 0; i < 4; i++) { semak(r, s * (0.3 + i * 0.13), 0.47, '#34a856', 0.8); r.pasang(new SphereGeometry(0.022, 6, 5), [MUDA, EMAS, PUTIH, MUDA][i], s * (0.3 + i * 0.13), 0.11, 0.49); } } orang(r, 0.32, 0.26, MUDA, MUDA); orang(r, -0.32, 0.3, '#bfe6d3', '#bfe6d3'); orang(r, -0.42, 0.24, BIRU, BIRU);
  }],
  "Jami' Al-Azhar": [PAVING, (r) => {
    // Sahn berserambi, kubah, dan tiga menaranya; yang tengah berkepala dua.
    r.kotak(1.3, 0.36, 0.86, GADING, 0, 0, -0.1, 0.03); gigi(r, 1.3, 0.86, 0.36, KREM, 9, 6); serambi(r, 7, 1.22, 0.14, 0, 0.03, 0.335); for (const s of [-1, 1]) serambi(r, 4, 0.8, 0.14, s * 0.655, 0.03, -0.1, s); K(r, 0.72, 0.012, 0.4, PUTIH, 0.06, 0.358, 0);
    r.kotak(0.3, 0.52, 0.12, GADING, 0, 0, 0.32, 0.02); lengkung(r, 0.16, 0.24, TUA, 0, 0, 0.385); K(r, 0.34, 0.04, 0.15, EMAS, 0, 0.52, 0.32); r.tabung(0.17, 0.18, 0.1, KREM, -0.36, 0.36, -0.3, 16); kubah(r, 0.18, KREM, -0.36, 0.46, -0.3);
    menara(r, -0.02, -0.4, 1.36, GADING, { tebal: 0.09, puncak: KREM, ganda: true }); menara(r, 0.38, -0.38, 1.16, GADING, { tebal: 0.08, puncak: KREM }); menara(r, 0.56, 0.16, 0.98, GADING, { tebal: 0.07, puncak: KREM }); orang(r, -0.3, 0.48, PUTIH, MERAH); orang(r, -0.18, 0.5, TUA, MERAH); orang(r, 0.32, 0.48, '#8fc6ef'); orang(r, 0.52, 0.5); lampu(r, -0.68, 0.48); lampu(r, 0.72, 0.48);
  }],

  // Rihlah Gurun
  'Piramida Khufu': [PASIR, (r) => { piramid(r, -0.12, -0.08, 0.98, { n: 9, tinggi: 0.82, puncak: BATU, pintu: true }); r.di(0.56, 0, 0.38, 0.4, 0.13, () => r.bangun('unta')); for (const z of [-0.42, -0.14]) piramid(r, 0.64, z, 0.22, { n: 4, puncak: BATU }); orang(r, 0.34, 0.46, '#8fc6ef'); orang(r, -0.6, 0.46); r.kotak(0.12, 0.06, 0.09, BATU2, -0.7, 0, 0.28, 0.01).kotak(0.09, 0.05, 0.08, BATU, -0.56, 0, 0.24, 0.01); }],
  'Piramida Khafre': [PASIR, (r) => {
    // Puncaknya masih berlapis batu putih, di depannya jalan arak-arakan.
    for (let i = 0; i < 8; i++) { const l = 1.06 * (1 - i / 10.4); K(r, l, 0.092, l * 0.96, i % 2 ? BATU2 : BATU, 0.1, i * 0.09, -0.06); } limas(r, 0.34, 0.27, 0.32, KREM, 0.1, 0.72, -0.06); K(r, 0.2, 0.02, 0.24, GADING, 0.1, 0, 0.5); r.di(-0.6, 0, 0.3, 0, 1, () => { for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) tiang(r, x, z, 0.24, KREM, 0.026); K(r, 0.32, 0.05, 0.3, BATU2, 0, 0.27); }); palem(r, -0.68, -0.3, 0.5); orang(r, 0.3, 0.52); orang(r, -0.3, 0.46, '#8fc6ef');
  }],
  Sphinx: [PASIR, (r) => { r.di(-0.06, 0, 0, -PI / 5, 0.31, () => r.bangun('sphinx')); piramid(r, 0.56, -0.36, 0.38, { n: 6 }); for (const [x, z] of [[-0.62, 0.4], [-0.44, 0.48]]) tiang(r, x, z, 0.22, KREM, 0.03); r.kotak(0.12, 0.06, 0.1, BATU2, -0.66, 0, 0.18, 0.01); orang(r, 0.6, 0.4, '#8fc6ef'); orang(r, 0.72, 0.32); palem(r, -0.68, -0.32, 0.46); }],
  'Oasis Siwa': [PASIR, (r) => {
    // Benteng lumpur Shali di atas mata air.
    for (const [x, z, w, h, d] of [[-0.34, -0.34, 0.46, 0.5, 0.3], [0.02, -0.36, 0.34, 0.72, 0.28], [0.3, -0.3, 0.3, 0.42, 0.28], [-0.56, -0.18, 0.22, 0.3, 0.22]]) { r.kotak(w, h, d, '#d7a262', x, 0, z, 0.05); for (let i = 0; i < 2; i++) kaca(r, 0.05, 0.07, 0.03, x - 0.06 + i * 0.13, h * 0.66, z + d / 2, '#7a4a24'); } r.pasang(new CylinderGeometry(0.06, 0.12, 0.36, 7), '#c98f4e', 0.02, 0.86, -0.36);
    r.pasang(new CylinderGeometry(0.48, 0.52, 0.03, 22).scale(1, 1, 0.52), GADING, 0.08, 0.015, 0.24); r.pakai(RUPA.HALUS, () => r.pasang(new CylinderGeometry(0.42, 0.42, 0.03, 22).scale(1, 1, 0.5), '#4fd0cf', 0.08, 0.025, 0.24)); palem(r, 0.62, 0.02, 0.62); palem(r, 0.7, 0.36, 0.46, 1); palem(r, -0.6, 0.26, 0.54, 2); palem(r, -0.44, 0.44, 0.38, 3); semak(r, 0.5, 0.42, '#4fc46a'); orang(r, -0.22, 0.02, BIRU);
  }],
  'Danau Fayoum': [LAUT, (r) => {
    // Kincir air kayu Fayoum.
    ombak(r, [[-0.4, 0.44, 0.2], [0.14, 0.48, 0.16], [0.6, 0.3, 0.16], [-0.62, 0.1, 0.12]]); r.kotak(1.6, 0.07, 0.36, RUMPUT, 0, 0, -0.4, 0.03);
    for (const [x, z, j] of [[-0.42, -0.12, 0.34], [0.2, -0.14, 0.27]]) r.di(x, j * 0.94, z, 0, 1, () => { r.pasang(new TorusGeometry(j, 0.03, 6, 22), KAYU).pasang(new TorusGeometry(j * 0.62, 0.02, 5, 18), '#8a5a30').pasang(new CylinderGeometry(0.05, 0.05, 0.2, 10).rotateX(PI / 2), '#8a5a30'); for (let i = 0; i < 4; i++) r.pasang(new BoxGeometry(j * 2, 0.03, 0.03).rotateZ(i * PI / 4), KAYU); for (let i = 0; i < 10; i++) r.pasang(new BoxGeometry(0.09, 0.07, 0.13).translate(j + 0.02, 0, 0).rotateZ(i * PI / 5), '#bb8149'); });
    for (const [x, h] of [[-0.42, 0.36], [0.2, 0.3]]) r.kotak(0.12, h, 0.08, GADING, x, 0, -0.28, 0.01); palem(r, 0.62, -0.4, 0.5); palem(r, -0.72, -0.42, 0.42, 1); pohon(r, -0.1, -0.46, 0.7, 1); kapal(r, 0.5, 0.2, 0.85, 0.3);
  }],
  'Wadi Rayan': [PASIR, (r) => {
    // Air terjun di tengah gurun dan kemahnya.
    r.pakai(RUPA.ALAM, () => { r.kotak(0.94, 0.42, 0.34, '#d7a262', -0.24, 0, -0.38, 0.06).kotak(0.3, 0.3, 0.24, '#c98f4e', -0.62, 0, -0.14, 0.05).kotak(0.26, 0.24, 0.22, '#c98f4e', 0.18, 0, -0.2, 0.05); });
    r.pakai(RUPA.HALUS, () => { K(r, 0.34, 0.018, 0.34, AIR, -0.24, 0.415, -0.4); K(r, 0.34, 0.42, 0.03, AIR2, -0.24, 0, -0.2); for (const x of [-0.34, -0.22, -0.13]) K(r, 0.03, 0.4, 0.035, PUTIH, x, 0, -0.195); r.pasang(new CylinderGeometry(0.4, 0.44, 0.03, 20).scale(1, 1, 0.6), AIR, -0.24, 0.018, 0.1); }); for (const [x, z] of [[-0.38, -0.12], [-0.24, -0.1], [-0.1, -0.13]]) r.pasang(new SphereGeometry(0.05, 7, 5), PUTIH, x, 0.04, z);
    r.di(0.46, 0, 0.18, 0.3, 0.2, () => r.bangun('tenda', MUDA)); r.di(-0.52, 0, 0.42, 0.6, 0.12, () => r.bangun('tenda', BIRU)); orang(r, 0.1, 0.42); orang(r, 0, 0.36, '#8fc6ef'); for (let i = 0; i < 3; i++) r.pasang(new CylinderGeometry(0.012, 0.012, 0.13, 5).rotateZ(1.2).rotateY(i * 2.1), KAYU, 0.06, 0.03, 0.5); r.pasang(new ConeGeometry(0.032, 0.1, 6), JINGGA, 0.06, 0.08, 0.5, r.malam ? r.nyala : r.padat); palem(r, 0.68, -0.32, 0.5);
  }],
  Karnak: [PASIR, (r) => {
    r.di(0, 0, -0.22, 0, 0.24, () => r.bangun('kuil')); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) r.di(s * 0.2, 0, 0.2 + i * 0.14, s > 0 ? PI : 0, 1, () => { r.kotak(0.13, 0.04, 0.08, BATU2, 0, 0, 0, 0.01).kotak(0.11, 0.055, 0.06, BATU, 0, 0.04, 0, 0.02); r.pasang(new SphereGeometry(0.035, 7, 6), BATU, 0.05, 0.12, 0); }); r.di(s * 0.66, 0, 0.14, 0, 0.13, () => r.bangun('obelisk')); }
    K(r, 0.18, 0.012, 0.44, GADING, 0, 0, 0.34); orang(r, 0, 0.42, '#8fc6ef'); palem(r, 0.62, 0.42, 0.4); palem(r, -0.64, 0.42, 0.44, 1);
  }],
  'Lembah Raja': [PASIR, (r) => {
    bukit(r, -0.3, -0.24, 0.56, 0.86, '#c97f3c', 7); bukit(r, 0.34, -0.26, 0.46, 0.64, '#b86d2f', 6, 0.5); bukit(r, 0.02, -0.32, 0.4, 1.02, '#d7a262', 6, 0.2);
    // Pintu makam yang dipahat di kaki bukitnya.
    r.kotak(0.42, 0.4, 0.2, BATU, 0.02, 0, 0.06, 0.02); K(r, 0.5, 0.06, 0.24, BATU2, 0.02, 0.4, 0.06); K(r, 0.17, 0.27, 0.03, '#4a2c14', 0.02, 0, 0.165); for (const s of [-1, 1]) { K(r, 0.05, 0.28, 0.05, s > 0 ? BIRU : JINGGA, 0.02 + s * 0.13, 0, 0.18); r.di(0.02 + s * 0.3, 0, 0.22, 0, 1, () => { r.kotak(0.11, 0.2, 0.11, BATU, 0, 0, 0, 0.01).kotak(0.09, 0.1, 0.09, BATU, 0, 0.2, 0, 0.02); K(r, 0.12, 0.08, 0.1, BIRU, 0, 0.23, -0.02); }); } r.pasang(new CylinderGeometry(0.045, 0.045, 0.02, 12).rotateX(PI / 2), EMAS, 0.02, 0.34, 0.17);
    tangga(r, 0.24, 2, 0.02, 0.19); orang(r, 0.14, 0.46); orang(r, -0.2, 0.46, '#8fc6ef'); lampu(r, -0.56, 0.36, 0.26); lampu(r, 0.6, 0.36, 0.26); r.kotak(0.14, 0.08, 0.12, '#c98f4e', -0.68, 0, 0.16, 0.02);
  }],
  'Balon Luxor': [RUMPUT, (r) => { r.kotak(1.6, 0.014, 0.4, '#a9d86a', 0, 0, 0.34, 0); for (let i = 0; i < 7; i++) K(r, 0.09, 0.03, 0.36, i % 2 ? '#58b548' : '#7ccf5b', -0.66 + i * 0.22, 0, 0.34); balon(r, -0.3, 0.42, -0.14, 1.12, MERAH); balon(r, 0.42, 0.14, -0.26, 0.8, EMAS); balon(r, 0.52, 0.06, 0.3, 0.5, BIRU); for (const x of [-0.42, -0.18]) K(r, 0.008, 0.42, 0.008, KAYU, x, 0, -0.14); mobil(r, -0.1, 0.08, KREM, 0.2, 0.7); orang(r, -0.5, 0.06); orang(r, 0.16, 0.02, '#8fc6ef'); palem(r, 0.7, -0.4, 0.44); }],
  'Pulau Philae': [LAUT, (r) => {
    ombak(r, [[-0.5, 0.48, 0.2], [0.5, 0.46, 0.2], [0, 0.52, 0.14]]); r.pakai(RUPA.ALAM, () => r.kotak(1.34, 0.09, 0.8, '#c98f4e', 0, 0, -0.12, 0.05)); r.kotak(1.24, 0.05, 0.7, PASIR, 0, 0.07, -0.12, 0.02);
    for (const s of [-1, 1]) { limas(r, 0.36, 0.56, 0.24, BATU, s * 0.24 - 0.1, 0.12, -0.3, 0.8, 0.7); K(r, 0.33, 0.05, 0.2, BATU2, s * 0.24 - 0.1, 0.68, -0.3); K(r, 0.05, 0.3, 0.03, s > 0 ? BIRU : JINGGA, s * 0.24 - 0.1, 0.24, -0.185); } K(r, 0.14, 0.3, 0.16, BATU2, -0.1, 0.12, -0.3); K(r, 0.1, 0.22, 0.03, '#4a2c14', -0.1, 0.12, -0.215);
    r.di(0.46, 0.12, 0, 0, 1, () => { for (const x of [-0.11, 0.11]) for (const z of [-0.1, 0.1]) tiang(r, x, z, 0.32, KREM, 0.03); K(r, 0.34, 0.07, 0.32, BATU2, 0, 0.35); }); r.di(-0.52, 0.1, 0.06, 0, 0.12, () => r.bangun('obelisk')); palem(r, 0.62, -0.36, 0.56); palem(r, -0.6, -0.38, 0.5, 1); kapal(r, 0.02, 0.42, 0.66, 0.1);
  }],
  'Kampung Nubia': [PASIR, (r) => {
    // Rumah biru dan kuning berkubah, dengan lukisan di dindingnya.
    const rumah = (x, z, w, h, d, c, atap) => r.di(x, 0, z, 0, 1, () => { r.kotak(w, h, d, c, 0, 0, 0, 0.04); if (atap) kubah(r, w * 0.34, atap, 0, h - 0.02, 0, c); else gigi(r, w, d, h, PUTIH, 3, 3); K(r, w * 0.86, 0.035, 0.03, PUTIH, 0, h * 0.72, d / 2); lengkung(r, w * 0.24, h * 0.32, c === EMAS ? MERAH : JINGGA, 0, 0, d / 2); for (const s of [-1, 1]) { K(r, w * 0.12, w * 0.12, 0.03, s > 0 ? EMAS : PUTIH, s * w * 0.32, h * 0.4, d / 2); for (const q of [-1, 1]) kaca(r, 0.03, h * 0.24, d * 0.2, s * w / 2, h * 0.5, q * d * 0.22, PUTIH); } });
    rumah(-0.48, -0.2, 0.48, 0.52, 0.46, '#4cb6e0', PUTIH); rumah(0.06, -0.26, 0.46, 0.68, 0.42, EMAS, '#4cb6e0'); rumah(0.56, -0.2, 0.4, 0.42, 0.44, '#f08a6a', null); tangga(r, 0.18, 3, 0.31, 0.1, PUTIH); r.di(-0.34, 0, 0.38, 0.4, 0.13, () => r.bangun('unta')); palem(r, 0.7, 0.32, 0.5); palem(r, -0.72, 0.28, 0.42, 1); orang(r, 0.1, 0.34, PUTIH, PUTIH); orang(r, 0.42, 0.46, MUDA, MUDA); r.tabung(0.04, 0.03, 0.09, '#b9643a', -0.06, 0, 0.12, 9);
  }],
  'Bendungan Aswan': [LAUT, (r) => {
    ombak(r, [[-0.5, 0.42, 0.2], [0.1, 0.48, 0.24], [0.56, 0.4, 0.16]]); K(r, 1.6, 0.09, 0.42, LAUT, 0, 0, -0.38); r.kotak(1.6, 0.42, 0.24, ABU, 0, 0, -0.08, 0.02); K(r, 1.6, 0.03, 0.3, '#5d6f78', 0, 0.42, -0.08); for (const z of [-0.22, 0.06]) K(r, 1.6, 0.045, 0.02, KREM, 0, 0.44, z);
    for (let i = 0; i < 6; i++) { const x = -0.66 + i * 0.264; r.kotak(0.08, 0.5, 0.34, '#d9dfdb', x - 0.132, 0, -0.04, 0.01); r.pakai(RUPA.HALUS, () => r.pasang(new BoxGeometry(0.15, 0.32, 0.03).rotateX(-0.35), AIR2, x, 0.16, 0.1)); r.pasang(new SphereGeometry(0.055, 7, 5), PUTIH, x, 0.03, 0.2); } r.kotak(0.08, 0.5, 0.34, '#d9dfdb', 0.79, 0, -0.04, 0.01);
    // Monumen teratai persahabatan.
    r.tabung(0.1, 0.12, 0.05, KREM, 0.5, 0.44, -0.36, 10); for (let i = 0; i < 5; i++) r.di(0.5, 0.42, -0.36, i * PI * 2 / 5, 1, () => r.pasang(new BoxGeometry(0.045, 0.36, 0.07).rotateZ(-0.2), PUTIH, 0.09, 0.18, 0)); r.pasang(new TorusGeometry(0.11, 0.016, 5, 16).rotateX(PI / 2), EMAS, 0.5, 0.74, -0.36); r.di(0, 0.44, 0, 0, 1, () => { mobil(r, -0.1, -0.08, EMAS, 0, 0.6); mobil(r, 0.3, -0.08, PUTIH, 0, 0.6); }); kapal(r, -0.36, 0.42, 0.6, 0.2);
  }],
  Dahab: [LAUT, (r) => {
    // Laut Merah: gunung Sinai, pantai berpayung daun, dan karang.
    r.kotak(1.6, 0.06, 0.62, PASIR, 0, 0, -0.26, 0.03); bukit(r, -0.42, -0.4, 0.4, 0.72, '#c97f3c', 6); bukit(r, 0.02, -0.44, 0.34, 0.52, '#b86d2f', 7, 0.4); bukit(r, 0.42, -0.42, 0.36, 0.62, '#c98f4e', 6, 0.8); ombak(r, [[-0.4, 0.2, 0.5], [0.3, 0.16, 0.6], [0, 0.42, 0.2]]);
    for (const [x, z] of [[-0.52, -0.06], [-0.08, -0.04], [0.36, -0.06]]) r.di(0, 0.05, 0, 0, 1, () => { r.tabung(0.014, 0.016, 0.3, KAYU, x, 0, z, 6).pasang(new ConeGeometry(0.2, 0.13, 9), '#e2a55a', x, 0.33, z); r.kotak(0.2, 0.05, 0.08, x < 0 ? BIRU : MUDA, x + 0.16, 0.02, z + 0.08, 0.02); });
    for (const [x, z, c] of [[-0.6, 0.44, MUDA], [-0.48, 0.48, JINGGA], [0.6, 0.46, MUDA], [0.7, 0.4, EMAS]]) for (let i = 0; i < 3; i++) r.pasang(new CylinderGeometry(0.014, 0.02, 0.13, 5).rotateZ((i - 1) * 0.5), c, x + (i - 1) * 0.03, 0.06, z); kapal(r, 0.1, 0.34, 0.8, -0.2, '#ffd9a0'); palem(r, 0.7, -0.1, 0.5); r.kotak(0.34, 0.03, 0.09, MERAH, -0.3, 0.01, 0.32, 0.014);
  }],
  'Kafilah Sinai': [PASIR, (r) => {
    r.pakai(RUPA.ALAM, () => { r.pasang(new SphereGeometry(0.42, 12, 6, 0, PI * 2, 0, PI / 2).scale(1.4, 0.5, 0.6), '#e6b56a', -0.3, 0, -0.36).pasang(new SphereGeometry(0.36, 12, 6, 0, PI * 2, 0, PI / 2).scale(1.4, 0.6, 0.6), '#dcb27c', 0.42, 0, -0.4); });
    [[-0.5, 0.22, 0.19], [0, 0.14, 0.21], [0.48, 0.24, 0.19]].forEach(([x, z, b]) => r.di(x, 0, z, 0.12, b, () => r.bangun('unta'))); for (const x of [-0.5, 0, 0.48]) r.kotak(0.1, 0.08, 0.19, [BIRU, EMAS, HIJAU][x < 0 ? 0 : x ? 2 : 1], x, 0.36, x ? 0.23 : 0.14, 0.02); orang(r, -0.18, 0.44); orang(r, 0.24, 0.46, '#8fc6ef'); orang(r, 0.72, 0.4, PUTIH, MERAH); r.di(-0.5, 0, -0.2, 0.2, 0.15, () => r.bangun('tenda', MERAH)); palem(r, 0.68, -0.14, 0.54); palem(r, 0.1, -0.34, 0.6, 1);
  }],
  'Jabal Musa': [PASIR, (r) => {
    bukit(r, -0.1, -0.22, 0.66, 1.16, '#b86d2f', 7); bukit(r, 0.44, -0.26, 0.42, 0.7, '#c97f3c', 6, 0.4); bukit(r, -0.54, -0.28, 0.38, 0.6, '#c98f4e', 6, 0.9); limas(r, 0.18, 0.12, 0.18, KREM, -0.1, 1.05, -0.22, 0.2, 0.2);
    // Biara di kakinya dan tangga pendaki.
    r.kotak(0.56, 0.24, 0.28, GADING, 0.24, 0, 0.26, 0.02); gigi(r, 0.56, 0.28, 0.24, GADING, 5, 3); r.kotak(0.12, 0.42, 0.12, GADING, 0.42, 0, 0.24, 0.01); limas(r, 0.16, 0.12, 0.16, MERAH, 0.42, 0.42, 0.24); lengkung(r, 0.08, 0.1, TUA, 0.18, 0, 0.405); for (let i = 0; i < 6; i++) K(r, 0.12, 0.025, 0.06, KREM, -0.34 + i * 0.035, 0.05 + i * 0.11, 0.34 - i * 0.07); orang(r, -0.4, 0.46); orang(r, -0.22, 0.5, '#8fc6ef', TUA); pohon(r, 0.66, 0.36, 0.7, 0); pohon(r, -0.66, 0.3, 0.6, 0);
  }],

  // Rihlah Iskandariyah
  'Masjid Abul Abbas': [PAVING, (r) => {
    r.kotak(1, 0.48, 0.74, KREM, -0.08, 0, -0.14, 0.03); K(r, 1.06, 0.05, 0.8, GADING, -0.08, 0.48, -0.14); r.di(-0.08, 0, 0, 0, 1, () => { serambi(r, 5, 0.96, 0.2, 0, 0.03, 0.235); for (const s of [-1, 1]) serambi(r, 4, 0.7, 0.2, s * 0.505, 0.03, -0.14, s); }); r.tabung(0.22, 0.24, 0.14, KREM, -0.08, 0.53, -0.16, 8); kubah(r, 0.24, GADING, -0.08, 0.66, -0.16); for (const [x, z] of [[-0.42, -0.36], [0.26, -0.36], [-0.42, 0.08], [0.26, 0.08]]) kubah(r, 0.1, GADING, x, 0.53, z);
    menara(r, 0.6, 0.1, 1.5, KREM, { tebal: 0.095, puncak: GADING }); tangga(r, 0.36, 3, -0.08, 0.26); palem(r, 0.7, -0.38, 0.5); lampu(r, -0.7, 0.44); orang(r, 0.24, 0.44, '#8fc6ef'); orang(r, -0.46, 0.46); orang(r, 0.42, 0.48, MUDA, MUDA);
  }],
  'Masjid Al-Bushiri': [PAVING, (r) => {
    // Pelataran segi delapan, kubah biru, dan bait burdah di dindingnya.
    r.kotak(0.84, 0.46, 0.66, PUTIH, -0.2, 0, -0.18, 0.03); K(r, 0.86, 0.06, 0.68, BIRU, -0.2, 0.32, -0.18); K(r, 0.6, 0.02, 0.69, EMAS, -0.2, 0.34, -0.18); K(r, 0.9, 0.045, 0.72, GADING, -0.2, 0.46, -0.18); serambi(r, 4, 0.78, 0.13, -0.2, 0.03, 0.155); r.tabung(0.24, 0.26, 0.12, PUTIH, -0.2, 0.5, -0.2, 8); kubah(r, 0.26, BIRU, -0.2, 0.61, -0.2); for (const s of [-1, 1]) kubah(r, 0.09, BIRU, -0.2 + s * 0.32, 0.5, 0.04);
    menara(r, 0.42, -0.34, 1.3, PUTIH, { tebal: 0.08, puncak: BIRU }); r.tabung(0.2, 0.22, 0.05, GADING, 0.48, 0, 0.2, 8); r.pakai(RUPA.HALUS, () => r.tabung(0.16, 0.16, 0.02, AIR, 0.48, 0.045, 0.2, 8).tabung(0.01, 0.03, 0.14, AIR2, 0.48, 0.05, 0.2, 7)); palem(r, -0.72, 0.3, 0.5); palem(r, 0.72, -0.12, 0.46, 1); orang(r, 0.1, 0.42); orang(r, -0.3, 0.46, TUA, MERAH); orang(r, -0.1, 0.36, '#8fc6ef');
  }],
  'Benteng Qaitbay': [LAUT, (r) => { r.pakai(RUPA.ALAM, () => { r.kotak(1.3, 0.09, 0.94, '#c98f4e', -0.04, 0, -0.08, 0.05); for (const [x, z] of [[0.7, 0.3], [-0.7, 0.36], [0.62, 0.46]]) r.pasang(new SphereGeometry(0.09, 6, 5), '#d7a262', x, 0.03, z); }); r.di(-0.04, 0.08, -0.1, 0, 0.23, () => r.bangun('qaitbay')); ombak(r, [[-0.4, 0.48, 0.3], [0.2, 0.5, 0.26]]); bendera(r, 0.46, 0.08, 0.26, 0.5, [MERAH, PUTIH, '#20302b']); orang(r, -0.5, 0.36); kapal(r, 0.66, 0.06, 0.6, 1.2); }],
  'Jembatan Stanley': [LAUT, (r) => {
    ombak(r, [[-0.5, 0.42, 0.24], [0.14, 0.46, 0.3], [0.56, 0.36, 0.16], [0, -0.44, 0.3]]); for (let i = 0; i < 5; i++) { const x = -0.64 + i * 0.32; K(r, 0.09, 0.22, 0.34, GADING, x, 0, 0); if (i < 4) r.pasang(new TorusGeometry(0.115, 0.03, 5, 10, PI), KREM, x + 0.16, 0.12, 0.16); } K(r, 1.6, 0.07, 0.4, KREM, 0, 0.22); K(r, 1.6, 0.012, 0.28, '#5d6f78', 0, 0.29); for (const z of [-0.19, 0.19]) { K(r, 1.6, 0.02, 0.02, PUTIH, 0, 0.35, z); for (let i = 0; i < 12; i++) K(r, 0.018, 0.06, 0.018, PUTIH, -0.74 + i * 0.134, 0.29, z); }
    // Empat menara khasnya.
    for (const x of [-0.46, 0.46]) for (const z of [-0.23, 0.23]) { r.kotak(0.17, 0.72, 0.15, '#f8e2b4', x, 0.1, z, 0.01); lengkung(r, 0.07, 0.1, TUA, x, 0.5, z + 0.077); K(r, 0.21, 0.04, 0.19, KREM, x, 0.82, z); limas(r, 0.18, 0.18, 0.16, '#d2563a', x, 0.86, z); } r.di(0, 0.29, 0, 0, 1, () => { mobil(r, -0.2, 0.05, EMAS, 0, 0.62); mobil(r, 0.16, -0.05, PUTIH, PI, 0.62); }); kapal(r, 0, 0.42, 0.56, 0.2); payung(r, -0.72, 0.42, MERAH, 0.2, 0.14);
  }],
  'Sidi Gaber': [PAVING, (r) => {
    // Stasiun kereta dan keretanya.
    r.kotak(1.24, 0.5, 0.36, KREM, 0, 0, -0.36, 0.03); K(r, 1.32, 0.05, 0.42, BIRU, 0, 0.5, -0.36); serambi(r, 6, 1.18, 0.2, 0, 0.03, -0.175); r.kotak(0.3, 0.78, 0.4, GADING, 0, 0, -0.35, 0.02).pasang(new CylinderGeometry(0.095, 0.095, 0.03, 18).rotateX(PI / 2), PUTIH, 0, 0.62, -0.145); K(r, 0.014, 0.07, 0.034, TUA, 0, 0.62, -0.14); K(r, 0.055, 0.014, 0.034, TUA, 0.025, 0.613, -0.14); limas(r, 0.36, 0.16, 0.44, BIRU, 0, 0.78, -0.35); lengkung(r, 0.16, 0.24, TUA, 0, 0, -0.145);
    K(r, 1.6, 0.05, 0.14, ABU, 0, 0, -0.02); K(r, 1.6, 0.014, 0.4, '#8a7a64', 0, 0, 0.3); for (let i = 0; i < 11; i++) K(r, 0.05, 0.022, 0.3, KAYU, -0.74 + i * 0.148, 0, 0.3); for (const z of [0.2, 0.4]) K(r, 1.6, 0.034, 0.022, '#6f7d79', 0, 0, z);
    for (const [x, w] of [[-0.42, 0.62], [0.26, 0.62]]) { r.kotak(w, 0.26, 0.25, MERAH, x, 0.05, 0.3, 0.035); K(r, w + 0.004, 0.05, 0.256, KREM, x, 0.09, 0.3); for (let i = 0; i < 4; i++) kaca(r, 0.1, 0.09, 0.262, x - 0.21 + i * 0.14, 0.22, 0.3); K(r, w * 0.7, 0.03, 0.18, ABU, x, 0.31, 0.3); } kaca(r, 0.262, 0.1, 0.18, 0.448, 0.22, 0.3); orang(r, -0.3, -0.02); orang(r, 0.36, -0.02, MUDA, MUDA); lampu(r, -0.72, -0.02, 0.36); lampu(r, 0.7, -0.02, 0.36);
  }],
  'Sidi Bisyr': [PASIR, (r) => {
    // Flat tepi laut dan pantainya.
    gedung(r, -0.46, -0.3, 0.44, 0.98, 0.38, PUTIH, { kolom: 2, baris: 4, lis: BIRU }); gedung(r, 0.04, -0.34, 0.42, 0.76, 0.34, '#ffe3cf', { kolom: 2, baris: 3, lis: JINGGA }); gedung(r, 0.52, -0.32, 0.42, 1.14, 0.36, '#fff1d6', { kolom: 2, baris: 5, lis: HIJAU }); for (const [x, n, z, c] of [[-0.46, 3, -0.1, BIRU], [0.52, 4, -0.13, HIJAU]]) for (let j = 1; j <= n; j++) { K(r, 0.32, 0.02, 0.09, KREM, x, j * 0.235, z); K(r, 0.32, 0.06, 0.012, c, x, j * 0.235, z + 0.045); } parabola(r, -0.4, 1.02, -0.28); tandon(r, 0.44, 1.18, -0.36); jemuran(r, 0.04, 0.95, -0.24, 0.32, 2);
    K(r, 1.6, 0.014, 0.12, '#5d6f78', 0, 0, 0.02); r.pakai(RUPA.HALUS, () => K(r, 1.6, 0.02, 0.18, AIR, 0, 0, 0.48)); K(r, 1.6, 0.024, 0.025, PUTIH, 0, 0, 0.385); for (const [x, c] of [[-0.54, MERAH], [-0.12, BIRU], [0.34, EMAS]]) { payung(r, x, 0.24, c, 0.24, 0.16); K(r, 0.16, 0.03, 0.07, PUTIH, x + 0.16, 0, 0.28); } mobil(r, 0.1, 0.02, EMAS, 0, 0.6); orang(r, 0.62, 0.26, '#8fc6ef');
  }],
  Mercusuar: [LAUT, (r) => {
    // Mercusuar Iskandariyah kuno: tiga tingkat, apinya menyala di puncak.
    r.pakai(RUPA.ALAM, () => { r.kotak(1.1, 0.1, 0.86, '#c98f4e', -0.06, 0, -0.1, 0.05); for (const [x, z] of [[0.6, 0.3], [-0.68, 0.3], [0.66, -0.3]]) r.pasang(new SphereGeometry(0.1, 6, 5), '#d7a262', x, 0.03, z); }); r.kotak(0.78, 0.16, 0.66, GADING, -0.06, 0.08, -0.12, 0.02); limas(r, 0.42, 0.62, 0.42, KREM, -0.06, 0.24, -0.12, 0.8, 0.8); K(r, 0.4, 0.05, 0.4, GADING, -0.06, 0.86, -0.12); for (let j = 0; j < 3; j++) { kaca(r, 0.05, 0.09, 0.4 - j * 0.03, -0.06, 0.4 + j * 0.17, -0.12, TUA); kaca(r, 0.4 - j * 0.03, 0.09, 0.05, -0.06, 0.4 + j * 0.17, -0.12, TUA); }
    r.tabung(0.12, 0.14, 0.32, KREM, -0.06, 0.91, -0.12, 8).tabung(0.16, 0.14, 0.04, GADING, -0.06, 1.23, -0.12, 8); for (let i = 0; i < 6; i++) r.tabung(0.013, 0.013, 0.13, KREM, -0.06 + cos(i * PI / 3) * 0.09, 1.27, -0.12 + sin(i * PI / 3) * 0.09, 5); r.pasang(new SphereGeometry(0.05, 8, 6).scale(1, 1.4, 1), EMAS, -0.06, 1.34, -0.12, r.malam ? r.nyala : r.padat).pasang(new ConeGeometry(0.13, 0.13, 8), MERAH, -0.06, 1.46, -0.12); tangga(r, 0.2, 3, -0.06, 0.24); ombak(r, [[-0.3, 0.5, 0.3], [0.36, 0.48, 0.24]]); kapal(r, 0.56, 0.12, 0.72, 0.9); orang(r, 0.24, 0.26);
  }],
  'Pasar Ikan': [PAVING, (r) => {
    r.kotak(0.6, 0.5, 0.36, BIRU, -0.44, 0, -0.34, 0.03); K(r, 0.66, 0.05, 0.42, PUTIH, -0.44, 0.5, -0.34); kaca(r, 0.3, 0.17, 0.03, -0.5, 0.26, -0.155); // Papan nama berbentuk ikan.
    r.di(-0.44, 0.74, -0.3, 0, 1, () => { r.pasang(new SphereGeometry(0.16, 14, 9).scale(1.35, 0.8, 0.4), JINGGA).pasang(new ConeGeometry(0.12, 0.16, 4).rotateZ(-PI / 2).scale(1, 1, 0.3), JINGGA, -0.27, 0, 0).pasang(new SphereGeometry(0.025, 6, 5), PUTIH, 0.13, 0.04, 0.055); K(r, 0.03, 0.12, 0.03, TUA, 0, -0.22); });
    const lapak = (x, z, c) => { r.kotak(0.42, 0.17, 0.24, KAYU, x, 0, z, 0.01); K(r, 0.4, 0.03, 0.22, '#dff3fa', x, 0.17, z); for (let i = 0; i < 4; i++) r.pasang(new SphereGeometry(0.045, 7, 5).scale(1.5, 0.45, 0.6), i % 2 ? '#8fb3c4' : '#f08a6a', x - 0.14 + i * 0.095, 0.215, z + (i % 2 ? 0.045 : -0.045)); for (const s of [-1, 1]) K(r, 0.018, 0.46, 0.018, TUA, x + s * 0.2, 0, z - 0.1); tenda(r, x, 0.45, z, 0.48, c, 4); };
    lapak(0.16, -0.24, MERAH); lapak(0.6, -0.2, HIJAU); lapak(-0.26, 0.24, BIRU); lapak(0.3, 0.26, JINGGA); orang(r, -0.62, 0.32); orang(r, 0, 0.44, MUDA, MUDA); orang(r, 0.64, 0.28, '#8fc6ef'); orang(r, -0.04, 0.06); r.kotak(0.13, 0.1, 0.12, KAYU, -0.7, 0, 0.02, 0.01).kotak(0.13, 0.1, 0.12, KAYU, 0.7, 0, 0.46, 0.01); lampu(r, -0.05, -0.44, 0.6);
  }],
  'Pelabuhan Timur': [LAUT, (r) => {
    ombak(r, [[-0.4, 0.46, 0.22], [0.2, 0.4, 0.2], [0.62, 0.1, 0.16], [-0.1, 0.12, 0.14]]); r.kotak(1.6, 0.09, 0.3, GADING, 0, 0, -0.42, 0.02); K(r, 0.18, 0.05, 0.62, KAYU, -0.5, 0.03, 0.02); for (const z of [0, 0.3]) for (const x of [-0.58, -0.42]) r.tabung(0.018, 0.018, 0.12, '#8a5a30', x, 0, z, 6);
    r.di(0, 0.09, 0, 0, 1, () => { gedung(r, -0.52, -0.44, 0.34, 0.44, 0.22, MERAH, { kolom: 2, baris: 2 }); gedung(r, -0.14, -0.44, 0.34, 0.6, 0.22, KREM, { kolom: 2, baris: 3, lis: BIRU }); gedung(r, 0.24, -0.44, 0.34, 0.5, 0.22, EMAS, { kolom: 2, baris: 2 }); r.tabung(0.05, 0.07, 0.6, PUTIH, 0.62, 0, -0.42, 10).tabung(0.062, 0.062, 0.09, MERAH, 0.62, 0.22, -0.42, 10).tabung(0.075, 0.06, 0.03, TUA, 0.62, 0.6, -0.42, 10).pasang(new CylinderGeometry(0.035, 0.035, 0.08, 8), EMAS, 0.62, 0.67, -0.42, r.malam ? r.nyala : r.padat).pasang(new ConeGeometry(0.06, 0.08, 10), MERAH, 0.62, 0.75, -0.42); });
    // Kapal nelayan berwarna-warni.
    const nelayan = (x, z, c, putar) => r.di(x, 0, z, putar, 1, () => { r.kotak(0.42, 0.11, 0.17, c, 0, 0, 0, 0.045); K(r, 0.38, 0.022, 0.18, PUTIH, 0, 0.095); r.kotak(0.13, 0.11, 0.11, PUTIH, -0.08, 0.1, 0, 0.015); r.tabung(0.009, 0.01, 0.32, TUA, 0.06, 0.1, 0, 5); r.kain(0.09, 0.06, 0.01, EMAS, 0.11, 0.34, 0); });
    nelayan(-0.2, -0.08, HIJAU, 0.1); nelayan(0.3, -0.06, MERAH, -0.12); nelayan(-0.14, 0.3, BIRU, 0.2); nelayan(0.56, 0.32, JINGGA, -0.3); orang(r, -0.5, 0.22);
  }],
  'Taman Montaza': [RUMPUT, (r) => {
    K(r, 0.16, 0.014, 1.1, PAVING, 0, 0, 0); K(r, 1.56, 0.014, 0.14, PAVING, 0, 0, 0.2); r.tabung(0.2, 0.22, 0.06, GADING, 0, 0, 0.2, 18); r.pakai(RUPA.HALUS, () => r.tabung(0.17, 0.17, 0.02, AIR, 0, 0.05, 0.2, 18).tabung(0.012, 0.035, 0.18, AIR2, 0, 0.06, 0.2, 8));
    // Gazebo di tengah pohon-pohonnya.
    r.di(0, 0, -0.32, 0, 1, () => { r.tabung(0.24, 0.26, 0.05, PUTIH, 0, 0, 0, 8); for (let i = 0; i < 8; i++) r.tabung(0.014, 0.014, 0.34, PUTIH, cos(i * PI / 4 + 0.39) * 0.2, 0.05, sin(i * PI / 4 + 0.39) * 0.2, 6); r.pasang(new ConeGeometry(0.3, 0.2, 8), '#d2563a', 0, 0.48, 0).pasang(new SphereGeometry(0.03, 7, 6), EMAS, 0, 0.6, 0); }); [[-0.62, -0.34, 1.3, 0], [-0.34, -0.42, 1, 1], [0.38, -0.42, 1.1, 2], [0.66, -0.32, 1.35, 0], [-0.66, 0.04, 0.8, 2], [0.66, 0.02, 0.85, 1]].forEach(a => pohon(r, ...a)); palem(r, -0.4, -0.1, 0.6); palem(r, 0.4, -0.12, 0.66, 1);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { semak(r, s * (0.2 + i * 0.13), 0.44, i % 2 ? '#4fc46a' : '#34a856', 0.8); r.pasang(new SphereGeometry(0.026, 6, 5), [MUDA, EMAS, PUTIH, MERAH, MUDA][i], s * (0.2 + i * 0.13), 0.115, 0.46); } orang(r, 0.32, 0.22, MUDA, MUDA); orang(r, -0.36, 0.2, '#8fc6ef'); lampu(r, 0.54, 0.3, 0.32);
  }],
  'Istana Montaza': [RUMPUT, (r) => {
    // Istana bergaris merah dan krem dengan menara tingginya.
    K(r, 0.3, 0.014, 0.5, PAVING, -0.06, 0, 0.32); const lorek = (w, h, d, x, z, n) => { for (let i = 0; i < n; i++) K(r, w, h / n, d, i % 2 ? '#c9604a' : KREM, x, i * h / n, z); }; lorek(1.12, 0.48, 0.48, -0.06, -0.2, 6); K(r, 1.18, 0.05, 0.54, GADING, -0.06, 0.48, -0.2); gigi(r, 1.12, 0.48, 0.53, GADING, 8, 4); serambi(r, 6, 1.06, 0.16, -0.06, 0.03, 0.05);
    lorek(0.26, 1.08, 0.26, 0.42, -0.28, 12); K(r, 0.34, 0.06, 0.34, GADING, 0.42, 1.08, -0.28); for (const s of [-1, 1]) for (const q of [-1, 1]) K(r, 0.03, 0.16, 0.03, KREM, 0.42 + s * 0.09, 1.14, -0.28 + q * 0.09); limas(r, 0.28, 0.2, 0.28, '#d2563a', 0.42, 1.3, -0.28); kaca(r, 0.09, 0.14, 0.275, 0.42, 0.84, -0.28); kaca(r, 0.275, 0.14, 0.09, 0.42, 0.84, -0.28); lorek(0.22, 0.66, 0.22, -0.52, -0.1, 7); limas(r, 0.28, 0.17, 0.28, '#d2563a', -0.52, 0.66, -0.1);
    tangga(r, 0.34, 2, -0.06, 0.07); palem(r, 0.62, 0.22, 0.56); palem(r, -0.7, 0.3, 0.5, 1); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) semak(r, -0.06 + s * (0.24 + i * 0.14), 0.4, '#34a856'); orang(r, 0, 0.42); orang(r, 0.38, 0.36, MUDA, MUDA);
  }],
  'Pantai Maamoura': [PASIR, (r) => {
    r.pakai(RUPA.HALUS, () => { K(r, 1.6, 0.02, 0.46, AIR, 0, 0, -0.34); K(r, 1.6, 0.022, 0.2, LAUT, 0, 0, -0.47); }); K(r, 1.6, 0.026, 0.03, PUTIH, 0, 0, -0.1); K(r, 0.7, 0.026, 0.02, PUTIH, -0.2, 0, -0.26); [[-0.56, 0.1, MERAH], [-0.14, 0.04, EMAS], [0.3, 0.1, BIRU], [-0.36, 0.4, HIJAU], [0.1, 0.4, MUDA]].forEach(([x, z, c]) => { payung(r, x, z, c, 0.3, 0.2); r.pasang(new BoxGeometry(0.2, 0.02, 0.08), PUTIH, x + 0.16, 0.05, z + 0.06).pasang(new BoxGeometry(0.09, 0.02, 0.08).rotateZ(0.7), PUTIH, x + 0.28, 0.08, z + 0.06); });
    // Pos penjaga pantai, istana pasir, dan bola.
    r.di(0.6, 0, 0.3, 0, 1, () => { for (const x of [-0.09, 0.09]) for (const z of [-0.08, 0.08]) K(r, 0.022, 0.3, 0.022, KAYU, x, 0, z); r.kotak(0.27, 0.2, 0.24, PUTIH, 0, 0.3, 0, 0.01); K(r, 0.28, 0.06, 0.25, MERAH, 0, 0.32); limas(r, 0.34, 0.12, 0.3, MERAH, 0, 0.5, 0, 0.5, 0); bendera(r, 0.1, 0.56, 0, 0.24, [MERAH], 0.14); }); r.tabung(0.035, 0.045, 0.1, '#e6b56a', 0.42, 0, 0.5, 8).tabung(0.035, 0.045, 0.08, '#e6b56a', 0.32, 0, 0.5, 8).pasang(new SphereGeometry(0.05, 10, 8), MUDA, -0.64, 0.05, 0.42); kapal(r, 0.42, -0.36, 0.8, 0.2); kapal(r, -0.46, -0.4, 0.6, -0.2, '#ffd9a0'); orang(r, -0.06, 0.24, '#8fc6ef');
  }],
  'Kampus Iskandariyah': [RUMPUT, (r) => {
    // Gedung bertiang gaya Yunani.
    K(r, 0.34, 0.014, 0.5, PAVING, 0, 0, 0.34); K(r, 1.24, 0.08, 0.72, GADING, 0, 0, -0.18); r.kotak(1.04, 0.5, 0.44, KREM, 0, 0.08, -0.26, 0.02); for (let i = 0; i < 6; i++) tiang(r, -0.5 + i * 0.2, 0.1, 0.46, PUTIH, 0.036, 0.08); for (const s of [-1, 1]) for (const z of [-0.36, -0.14]) kaca(r, 0.03, 0.22, 0.1, s * 0.52, 0.34, z); lengkung(r, 0.15, 0.24, TUA, 0, 0.08, -0.035); for (const x of [-0.36, -0.2, 0.2, 0.36]) kaca(r, 0.09, 0.22, 0.03, x, 0.34, -0.035);
    K(r, 1.2, 0.08, 0.7, GADING, 0, 0.58, -0.18); limas(r, 1.2, 0.24, 0.7, '#e6dcc4', 0, 0.66, -0.18, 0, 1); r.pasang(new CylinderGeometry(0.055, 0.055, 0.03, 14).rotateX(PI / 2), EMAS, 0, 0.75, 0.175); tangga(r, 0.6, 3, 0, 0.18, KREM, 0.027); for (const s of [-1, 1]) { pohon(r, s * 0.68, 0.12, 0.9, 1); buku(r, s * 0.4, 0, 0.42, 0.4, 0, s > 0 ? BIRU : MERAH); } orang(r, 0.1, 0.46, '#8fc6ef', TUA); orang(r, -0.12, 0.42, MUDA, MUDA); bendera(r, -0.72, 0, 0.42, 0.6, [BIRU, PUTIH]);
  }],
  "Ma'had Al-Azhar": [RUMPUT, (r) => {
    K(r, 0.56, 0.014, 0.6, PAVING, 0, 0, 0.26); gedung(r, 0, -0.32, 1.4, 0.5, 0.34, KREM, { kolom: 7, baris: 2, lis: HIJAU }); r.kotak(0.4, 0.7, 0.44, GADING, 0, 0, -0.28, 0.02); K(r, 0.46, 0.05, 0.5, HIJAU, 0, 0.7, -0.28); lengkung(r, 0.18, 0.28, TUA, 0, 0, -0.055); papan(r, 0, 0.5, -0.055, 0.32); r.tabung(0.15, 0.16, 0.07, GADING, 0, 0.75, -0.28, 14); kubah(r, 0.17, HIJAU, 0, 0.82, -0.28); menara(r, 0.56, -0.02, 0.96, GADING, { tebal: 0.065, puncak: HIJAU });
    // Halaqah di halamannya: para thalib duduk melingkar.
    r.pakai(RUPA.TENDA, () => r.pasang(new CylinderGeometry(0.24, 0.24, 0.014, 20), MERAH, -0.02, 0.02, 0.3)); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.3; r.pasang(new SphereGeometry(0.05, 8, 6).scale(1, 0.85, 1), i ? PUTIH : TUA, -0.02 + cos(a) * 0.19, 0.055, 0.3 + sin(a) * 0.19).pasang(new SphereGeometry(0.034, 8, 6), '#e9a873', -0.02 + cos(a) * 0.19, 0.125, 0.3 + sin(a) * 0.19).tabung(0.026, 0.032, 0.026, i % 2 ? PUTIH : MERAH, -0.02 + cos(a) * 0.19, 0.142, 0.3 + sin(a) * 0.19, 7); } pohon(r, -0.6, 0.14, 1, 1); pohon(r, -0.66, 0.44, 0.7, 2); palem(r, 0.68, 0.4, 0.5); semak(r, 0.4, 0.46);
  }],
  'Perpustakaan Iskandariyah': [LAUT, (r) => { r.kotak(1.5, 0.05, 0.62, PAVING, 0, 0, -0.24, 0.02); ombak(r, [[-0.4, 0.3, 0.26], [0.3, 0.42, 0.3], [-0.1, 0.5, 0.2]]); r.di(-0.1, 0.04, -0.14, 0, 0.25, () => r.bangun('perpusalex')); buku(r, 0.6, 0.05, -0.02, 0.52, -0.2, BIRU); palem(r, 0.66, -0.4, 0.46); orang(r, 0.42, 0.02, '#8fc6ef', TUA); r.di(0, 0.05, 0, 0, 1, () => orang(r, 0.5, -0.2, MUDA, MUDA)); r.pasang(new SphereGeometry(0.1, 14, 10), '#cfe6e4', -0.66, 0.14, 0.02); }],
};
export const TINGGI_ALAS = 0.085;
// Alas timbul setiap tempat: bingkai sewarna kawasannya, lalu tanahnya. `p`: petak dari petakPeta(). Sudah di bidang yang diputar.
export const alasTempat = (r, p, warna) => {
  const tanah = TEMPAT[p.nama]?.[0] || PAVING, air = tanah === LAUT; r.kotak(1.76, 0.06, 1.28, warna, 0, 0, 0, 0.026).kotak(1.7, 0.02, 1.22, EMAS, 0, 0.048, 0, 0.008);
  r.pakai(air ? RUPA.HALUS : tanah === RUMPUT ? RUPA.TENDA : RUPA.ALAM, () => r.kotak(1.64, 0.06, 1.16, tanah, 0, TINGGI_ALAS - 0.06, 0, 0.02));
};
