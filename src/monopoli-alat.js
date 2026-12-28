/* Isi panggung adegan Talqeeh Boardgame (monopoli-bioskop.js): orang-orangan kayu, benda, dan latarnya. Semuanya dirakit dari bentuk
   sederhana seperti bangunan di papannya (Rakit di monopoli-mainan.js). Kaki benda di y = 0, mukanya ke +z. Karakter pemainnya
   setinggi kira-kira 2,2. */
import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { RUPA } from './monopoli-tekstur.js';
import { BANGUN } from './monopoli-mainan.js';
import { TEMPAT } from './monopoli-tempat.js';

const { PI, cos, sin } = Math;
const KREM = '#fff1d6', GADING = '#f8e2b4', PUTIH = '#ffffff', TUA = '#0b4a38', HITAM = '#20302b', EMAS = '#ffc531', KACA = '#2c7f8f', KAYU = '#a8703c', KAYU2 = '#8a5a30', JINGGA = '#ef7a35', MERAH = '#e2483a', BIRU = '#2f86d1', HIJAU = '#17a06b', MUDA = '#e0527f', ABU = '#aab8b2', AIR = '#45c4e0', KULIT = '#e9a873', NYALA = '#ffd45e';

/* ── Orang-orangan ── [baju, tutup kepala, warnanya, { janggut, kumis, kacamata, tas, celemek }] */
export const ORANG = {
  teman: [BIRU, 'rambut', '#3a2a20'], teman2: [JINGGA, 'peci', HITAM], teman3: ['#8bc34a', 'rambut', '#5a3a22'], putri: [MUDA, 'kerudung', '#f6b8cb'], putri2: ['#4fb3bf', 'kerudung', KREM],
  senior: [HIJAU, 'peci', HITAM, { kacamata: true }], maba: ['#6fb7e9', 'rambut', '#3a2a20', { tas: MERAH }], syekh: ['#f3ead0', 'emmah', PUTIH, { janggut: '#eef1ee' }], duktur: ['#5b6d77', 'emmah', PUTIH, { kacamata: true, janggut: '#6b4a33' }],
  petugas: ['#34566e', 'topi', '#1d3b50', { kumis: true }], bawwab: ['#7f9bb0', 'serban', PUTIH, { kumis: true }], pedagang: ['#c98a4b', 'serban', KREM, { celemek: PUTIH, kumis: true }], badui: ['#d9b27a', 'serban', MERAH, { janggut: '#4a3527' }],
  jamaah: [PUTIH, 'peci', PUTIH], jamaah2: [PUTIH, 'kerudung', PUTIH], tukang: ['#e0a526', 'topi', MERAH],
};
export const orang = (r, jenis) => {
  const [baju, tutup, warna, x = {}] = ORANG[jenis], putri = tutup === 'kerudung', z = putri ? 0.1 : 0, bola = (j, c, a, y, b, s = [1, 1, 1]) => r.pasang(new SphereGeometry(j, 16, 12).scale(...s), c, a, y, b);
  r.pakai(RUPA.TENDA, () => { r.tabung(0.25, putri ? 0.5 : 0.43, 1.12, baju, 0, 0, 0, 20); for (const s of [-1, 1]) r.pasang(new CylinderGeometry(0.085, 0.11, 0.58, 10).rotateZ(s * 0.42), baju, s * 0.36, 0.8, 0.04); if (x.celemek) r.kotak(0.42, 0.62, 0.06, x.celemek, 0, 0.2, 0.36, 0.02); });
  for (const s of [-1, 1]) bola(0.095, KULIT, s * 0.49, 0.53, 0.06);
  bola(putri ? 0.31 : 0.35, KULIT, 0, 1.4, z);
  for (const s of [-1, 1]) bola(0.042, HITAM, s * 0.12, 1.43, z + (putri ? 0.285 : 0.325));
  r.pasang(new TorusGeometry(0.07, 0.016, 6, 12, PI).rotateZ(PI), '#8a3b2a', 0, 1.33, z + (putri ? 0.29 : 0.33));
  if (tutup === 'rambut') bola(0.365, warna, 0, 1.47, -0.05, [1, 0.86, 1]);
  if (tutup === 'peci') r.tabung(0.31, 0.335, 0.24, warna, 0, 1.56, -0.02, 22);
  if (tutup === 'emmah') r.tabung(0.345, 0.375, 0.17, PUTIH, 0, 1.54, -0.02, 22).tabung(0.25, 0.28, 0.17, '#c7352b', 0, 1.7, -0.02, 20);
  if (tutup === 'serban') r.tabung(0.33, 0.37, 0.18, warna, 0, 1.54, -0.02, 20).pasang(new SphereGeometry(0.28, 14, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 1), warna, 0, 1.71, -0.02);
  if (tutup === 'topi') r.tabung(0.36, 0.34, 0.16, warna, 0, 1.6, -0.02, 20).kotak(0.46, 0.04, 0.26, HITAM, 0, 1.58, 0.33, 0.02);
  if (putri) r.pakai(RUPA.TENDA, () => { bola(0.41, warna, 0, 1.42, -0.07); r.tabung(0.22, 0.45, 0.42, warna, 0, 0.84, 0, 20); });
  if (x.janggut) bola(0.21, x.janggut, 0, 1.17, 0.19, [1.1, 1, 0.75]);
  if (x.kumis) bola(0.1, '#4a3527', 0, 1.365, 0.33, [1.6, 0.42, 0.5]);
  if (x.kacamata) for (const s of [-1, 1]) r.pasang(new TorusGeometry(0.085, 0.015, 6, 16), HITAM, s * 0.12, 1.43, 0.35);
  if (x.tas) r.kotak(0.5, 0.6, 0.26, x.tas, 0, 0.5, -0.4, 0.1).kotak(0.34, 0.24, 0.08, EMAS, 0, 0.56, -0.54, 0.04);
};

/* ── Benda ── */
const kaki = (r, w, d, h, c = KAYU2) => { for (const x of [-1, 1]) for (const z of [-1, 1]) r.kotak(0.09, h, 0.09, c, x * (w / 2 - 0.09), 0, z * (d / 2 - 0.09), 0.02); };
const nyala = (r, geo, x, y, z, c = NYALA) => r.pasang(geo, r.malam ? c : '#fff3d0', x, y, z, r.malam ? r.nyala : r.padat);
const bukuTutup = (r, w, h, d, c, x, y, z, putar = 0) => r.di(x, y, z, putar, 1, () => r.kotak(w, h, d, c, 0, 0, 0, 0.02).kotak(w - 0.05, h * 0.62, d, PUTIH, 0.04, h * 0.19, 0.02, 0));
const garis = (r, w, y, z, n, c = ABU) => { for (let i = 0; i < n; i++) r.kotak(w * (i === n - 1 ? 0.6 : 1), 0.035, 0.02, c, i === n - 1 ? -w * 0.2 : 0, y - i * 0.11, z, 0); };
export const ALAT = {
  tempat: (r, nama) => TEMPAT[nama][1](r),
  gapura: (r) => { if (r.model.gapura) return r.bangun('gapura'); for (const x of [-1, 1]) r.kotak(0.34, 2, 0.34, KREM, x, 0, 0, 0.05).bola(0.2, EMAS, x, 2.16); r.kotak(2.5, 0.42, 0.38, EMAS, 0, 1.62, 0, 0.08); },
  orang,
  meja: (r, w = 1.7, d = 0.8, c = KAYU) => { r.kotak(w, 0.1, d, c, 0, 0.78, 0, 0.03); kaki(r, w, d, 0.78); },
  mejaRendah: (r, w = 1.5, d = 0.8) => { r.kotak(w, 0.09, d, KAYU, 0, 0.36, 0, 0.03); kaki(r, w, d, 0.36); },
  kursi: (r, c = BIRU) => { r.kotak(0.56, 0.08, 0.52, c, 0, 0.46, 0, 0.03).kotak(0.56, 0.6, 0.07, c, 0, 0.54, -0.24, 0.03); kaki(r, 0.56, 0.52, 0.46, HITAM); },
  bangkuKuliah: (r, n = 4) => { r.kotak(n * 0.8, 0.09, 0.42, KAYU, 0, 0.72, 0.16, 0.03).kotak(n * 0.8, 0.09, 0.36, KAYU, 0, 0.42, -0.26, 0.03); for (const s of [-1, 1]) r.kotak(0.09, 0.72, 0.7, TUA, s * (n * 0.4 - 0.1), 0, 0, 0.02); },
  loket: (r, papan = HIJAU) => { r.kotak(2.5, 1.02, 0.6, KREM, 0, 0, 0, 0.05).kotak(2.66, 0.1, 0.78, KAYU, 0, 1.02, 0, 0.03).kotak(2.5, 0.42, 0.2, papan, 0, 2.38, 0, 0.05).kotak(1.3, 0.06, 0.02, PUTIH, 0, 2.6, 0.11, 0).kotak(0.8, 0.05, 0.02, EMAS, 0, 2.48, 0.11, 0); for (const s of [-1, 1]) r.kotak(0.12, 1.3, 0.16, papan, s * 1.19, 1.1, 0, 0.03); },
  kertas: (r, cap) => { r.kotak(0.72, 0.96, 0.035, PUTIH, 0, 0, 0, 0.01); garis(r, 0.5, 0.78, 0.025, 4); if (cap) r.pasang(new TorusGeometry(0.13, 0.028, 6, 20), cap, 0.15, 0.24, 0.03); },
  stempel: (r) => { r.tabung(0.2, 0.22, 0.12, HITAM, 0, 0, 0, 20).tabung(0.07, 0.1, 0.3, KAYU, 0, 0.12, 0, 12).bola(0.14, KAYU, 0, 0.5, 0); },
  karneh: (r) => { r.kotak(1.5, 0.98, 0.07, HIJAU, 0, 0, 0, 0.03).kotak(1.36, 0.6, 0.02, PUTIH, 0, 0.08, 0.04, 0).kotak(0.4, 0.46, 0.02, '#cfe0ef', -0.42, 0.15, 0.055, 0).bola(0.12, KULIT, -0.42, 0.44, 0.06).kotak(0.34, 0.15, 0.03, BIRU, -0.42, 0.16, 0.06, 0).kotak(0.9, 0.08, 0.02, EMAS, 0, 0.8, 0.04, 0); r.di(0.28, 0, 0.055, 0, 1, () => garis(r, 0.6, 0.52, 0, 3)); },
  kitab: (r, n = 3) => { const W = [HIJAU, MERAH, BIRU, EMAS, MUDA, JINGGA]; for (let i = 0; i < n; i++) bukuTutup(r, 0.74, 0.16, 0.54, W[i % 6], 0, i * 0.165, 0, sin(i * 2.4) * 0.22); },
  kitabBuka: (r, c = HIJAU) => { for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.52, 0.05, 0.7).rotateZ(s * 0.24), c, s * 0.25, 0.09, 0).pasang(new BoxGeometry(0.47, 0.06, 0.63).rotateZ(s * 0.24), PUTIH, s * 0.24, 0.14, 0); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.32, 0.012, 0.035).rotateZ(s * 0.24), TUA, s * 0.24, 0.182, -0.2 + i * 0.13); },
  rehal: (r) => { for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.07, 0.62, 0.56).rotateZ(s * 0.62), KAYU, s * 0.02, 0.24, 0); r.di(0, 0.44, 0, 0, 0.92, () => ALAT.kitabBuka(r)); },
  rak: (r) => { r.kotak(1.7, 2.3, 0.44, KAYU2, 0, 0, 0, 0.03).kotak(1.54, 2.14, 0.1, '#6d4524', 0, 0.08, 0.2, 0); const W = [HIJAU, MERAH, BIRU, EMAS, MUDA, KREM, JINGGA]; for (let j = 0; j < 4; j++) { r.kotak(1.6, 0.06, 0.42, KAYU, 0, 0.1 + j * 0.54, 0.05, 0.01); for (let i = 0; i < 9; i++) if ((i * 5 + j * 3) % 8) r.kotak(0.13, 0.3 + ((i * 7 + j) % 3) * 0.05, 0.28, W[(i * 3 + j) % 7], -0.66 + i * 0.165, 0.16 + j * 0.54, 0.12, 0.01); } },
  koper: (r, c = MERAH) => { r.kotak(0.78, 0.98, 0.36, c, 0, 0.1, 0, 0.1).kotak(0.8, 0.07, 0.38, HITAM, 0, 0.55, 0, 0.02).kotak(0.34, 0.24, 0.05, HITAM, 0, 1.06, 0, 0.02); for (const s of [-1, 1]) r.bola(0.08, HITAM, s * 0.28, 0.08, 0); },
  dus: (r, b = 0.8, c = '#c98f4e') => { r.kotak(b, b * 0.8, b * 0.86, c, 0, 0, 0, 0.03).kotak(b * 0.18, b * 0.82, b * 0.88, KREM, 0, 0, 0, 0.01); },
  paket: (r) => { ALAT.dus(r, 0.9); r.kotak(0.92, 0.1, 0.8, MERAH, 0, 0.32, 0, 0.01).bola(0.1, MERAH, -0.1, 0.8).bola(0.1, MERAH, 0.1, 0.8); },
  lemari: (r) => { r.kotak(1.1, 1.9, 0.6, KAYU, 0, 0, 0, 0.05).kotak(0.48, 1.7, 0.04, '#c08a50', -0.26, 0.1, 0.3, 0.01).kotak(0.48, 1.7, 0.04, '#c08a50', 0.26, 0.1, 0.3, 0.01); for (const s of [-1, 1]) r.bola(0.045, EMAS, s * 0.07, 0.95, 0.34); },
  kasur: (r, c = BIRU) => { r.kotak(2, 0.26, 1.1, KAYU2, 0, 0, 0, 0.04).kotak(1.9, 0.26, 1, PUTIH, 0, 0.24, 0, 0.08).kotak(1.25, 0.12, 1.04, c, 0.32, 0.46, 0, 0.05).kotak(0.46, 0.18, 0.7, KREM, -0.68, 0.48, 0, 0.08); },
  kompor: (r) => { r.kotak(1.4, 0.9, 0.8, '#dfe8e4', 0, 0, 0, 0.05).kotak(1.42, 0.08, 0.82, HITAM, 0, 0.9, 0, 0.02).kotak(0.8, 0.44, 0.03, HITAM, 0, 0.2, 0.4, 0.02); for (let i = 0; i < 3; i++) r.bola(0.05, MERAH, -0.3 + i * 0.3, 0.78, 0.41); r.di(0, 0.98, 0, 0, 1, () => ALAT.panci(r)); },
  panci: (r, isi = '#7a3b1e') => { r.tabung(0.5, 0.44, 0.5, MERAH, 0, 0, 0, 26).tabung(0.53, 0.53, 0.06, '#f0705f', 0, 0.48, 0, 26).tabung(0.45, 0.45, 0.03, isi, 0, 0.52, 0, 24); for (const s of [-1, 1]) r.kotak(0.18, 0.08, 0.2, HITAM, s * 0.58, 0.34, 0, 0.03); for (const [x, z] of [[-0.16, 0.1], [0.14, 0.16], [0.02, -0.16], [0.24, -0.08]]) r.bola(0.1, '#9c5228', x, 0.56, z); },
  piring: (r, isi = '#b0743c') => { r.tabung(0.32, 0.2, 0.08, PUTIH, 0, 0, 0, 22).pasang(new SphereGeometry(0.23, 14, 6, 0, PI * 2, 0, PI / 2).scale(1, 0.6, 1), isi, 0, 0.07, 0); },
  nasiKotak: (r) => { r.kotak(0.6, 0.24, 0.6, KREM, 0, 0, 0, 0.03).kotak(0.63, 0.07, 0.63, HIJAU, 0, 0.22, 0, 0.02).kotak(0.3, 0.02, 0.2, EMAS, 0, 0.29, 0, 0); },
  mangkuk: (r) => { r.tabung(0.3, 0.17, 0.24, PUTIH, 0, 0, 0, 22).tabung(0.27, 0.27, 0.02, '#d99a52', 0, 0.2, 0, 20); for (const [x, z] of [[-0.1, 0.04], [0.1, 0.08], [0.02, -0.1]]) r.bola(0.085, '#9a7a5c', x, 0.25, z); },
  teko: (r) => { r.tabung(0.16, 0.24, 0.34, EMAS, 0, 0, 0, 18).pasang(new ConeGeometry(0.17, 0.16, 16), EMAS, 0, 0.42, 0).bola(0.05, MERAH, 0, 0.53).pasang(new CylinderGeometry(0.035, 0.06, 0.34, 8).rotateZ(-0.8), EMAS, 0.3, 0.22, 0).pasang(new TorusGeometry(0.13, 0.03, 6, 14, PI).rotateZ(PI / 2), EMAS, -0.2, 0.2, 0); for (const [x, z] of [[-0.5, 0.18], [0.55, 0.22]]) r.tabung(0.08, 0.07, 0.17, '#b5562b', x, 0, z, 12); },
  mejaTeh: (r) => { r.tabung(0.52, 0.52, 0.07, KAYU, 0, 0.7, 0, 26).tabung(0.07, 0.07, 0.7, HITAM, 0, 0, 0, 10).tabung(0.3, 0.34, 0.06, HITAM, 0, 0, 0, 18).di(0, 0.77, 0, 0, 0.85, () => ALAT.teko(r)); },
  hidangan: (r, n = 5) => { r.kotak(n * 0.9, 0.1, 1, MERAH, 0, 0.4, 0, 0.03); kaki(r, n * 0.9, 1, 0.4); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.84; r.di(x, 0.5, 0.1, 0, 0.9, () => ALAT.piring(r, ['#b0743c', '#e0a526', '#7ccf5b'][i % 3])); r.bola(0.08, '#5a3420', x + 0.3, 0.56, -0.26).tabung(0.07, 0.06, 0.18, AIR, x - 0.3, 0.5, -0.26, 10); } },
  fanus: (r) => { r.tabung(0.06, 0.24, 0.14, EMAS, 0, 0.56, 0, 8).tabung(0.24, 0.2, 0.07, EMAS, 0, 0, 0, 8); nyala(r, new CylinderGeometry(0.2, 0.16, 0.48, 8), 0, 0.32, 0); for (let i = 0; i < 4; i++) r.tabung(0.02, 0.02, 0.5, EMAS, cos(i * PI / 2) * 0.2, 0.06, sin(i * PI / 2) * 0.2, 6); r.pasang(new TorusGeometry(0.07, 0.018, 6, 14), EMAS, 0, 0.77, 0); },
  laptop: (r, layar = '#8fe3f0') => { r.kotak(1.1, 0.07, 0.72, ABU, 0, 0, 0, 0.02).kotak(0.94, 0.02, 0.4, HITAM, 0, 0.065, -0.06, 0); r.pasang(new BoxGeometry(1.1, 0.74, 0.05).rotateX(-0.24), HITAM, 0, 0.42, -0.44).pasang(new BoxGeometry(0.98, 0.62, 0.03).rotateX(-0.24), layar, 0, 0.42, -0.405, r.malam ? r.nyala : r.padat); },
  router: (r) => { r.kotak(0.8, 0.16, 0.5, PUTIH, 0, 0, 0, 0.05); for (const s of [-1, 1]) r.pasang(new CylinderGeometry(0.03, 0.035, 0.62, 8).rotateZ(-s * 0.18), HITAM, s * 0.36, 0.42, -0.14); for (let i = 0; i < 3; i++) r.bola(0.035, i ? '#7ccf5b' : MERAH, -0.14 + i * 0.14, 0.1, 0.26); },
  sinyal: (r, c = BIRU) => { for (let i = 0; i < 3; i++) r.pasang(new TorusGeometry(0.2 + i * 0.2, 0.05, 6, 18, PI / 2).rotateZ(PI / 4), c, 0, 0, 0); r.bola(0.08, c, 0, 0.02, 0); },
  silang: (r, c = MERAH) => { for (const s of [-1, 1]) r.pasang(new BoxGeometry(1, 0.2, 0.14).rotateZ(s * PI / 4), c, 0, 0.5, 0); },
  centang: (r, c = HIJAU) => { r.pasang(new BoxGeometry(0.42, 0.17, 0.14).rotateZ(-PI / 4), c, -0.26, 0.24, 0).pasang(new BoxGeometry(0.86, 0.17, 0.14).rotateZ(PI / 4 + 0.12), c, 0.18, 0.38, 0); },
  petir: (r) => { r.pasang(new BoxGeometry(0.24, 0.7, 0.14).rotateZ(-0.42), EMAS, 0.1, 0.98, 0).pasang(new BoxGeometry(0.5, 0.17, 0.14), EMAS, 0.02, 0.66, 0).pasang(new BoxGeometry(0.2, 0.7, 0.14).rotateZ(-0.42), EMAS, 0.02, 0.32, 0); },
  uang: (r, n = 4) => { for (let i = 0; i < n; i++) r.di(0, i * 0.13, 0, sin(i * 2) * 0.16, 1, () => r.kotak(0.92, 0.12, 0.5, '#8fdcb0', 0, 0, 0, 0.02).kotak(0.22, 0.126, 0.51, EMAS, 0, 0, 0, 0.01)); },
  dompet: (r) => { r.kotak(0.8, 0.56, 0.22, KAYU2, 0, 0, 0, 0.07).kotak(0.82, 0.1, 0.24, '#6d4524', 0, 0.44, 0, 0.03).bola(0.06, EMAS, 0, 0.42, 0.13); },
  piala: (r) => { r.kotak(0.52, 0.2, 0.52, KAYU2, 0, 0, 0, 0.04).tabung(0.08, 0.2, 0.26, EMAS, 0, 0.2, 0, 18).tabung(0.42, 0.14, 0.56, EMAS, 0, 0.44, 0, 24); for (const s of [-1, 1]) r.pasang(new TorusGeometry(0.17, 0.045, 8, 16), EMAS, s * 0.42, 0.76, 0); },
  podium: (r) => { r.kotak(1.1, 0.8, 0.9, HIJAU, 0, 0, 0, 0.05).kotak(1, 0.55, 0.88, BIRU, -1.05, 0, 0, 0.05).kotak(1, 0.38, 0.86, JINGGA, 1.05, 0, 0, 0.05); for (const [x, y] of [[0, 0.4], [-1.05, 0.28], [1.05, 0.2]]) r.tabung(0.17, 0.17, 0.02, KREM, 0, 0, 0, 3).pasang(new CylinderGeometry(0.17, 0.17, 0.03, 20).rotateX(PI / 2), EMAS, x, y, 0.45); },
  pengumuman: (r) => { for (const s of [-1, 1]) r.kotak(0.1, 1.9, 0.1, KAYU2, s * 1.1, 0, 0, 0.02); r.kotak(2.4, 1.3, 0.1, HIJAU, 0, 0.8, 0, 0.03).kotak(2.52, 0.12, 0.16, KAYU, 0, 2.08, 0, 0.02); for (let i = 0; i < 3; i++) r.di(-0.74 + i * 0.74, 0.96, 0.07, 0, 0.96, () => ALAT.kertas(r, [MERAH, BIRU, MERAH][i])); },
  papanTulis: (r) => { r.kotak(3, 1.44, 0.1, '#0f5a44', 0, 0.8, 0, 0.03).kotak(3.14, 0.1, 0.16, KAYU, 0, 0.72, 0, 0.02).kotak(3.14, 0.1, 0.16, KAYU, 0, 2.22, 0, 0.02); for (const [w, x, y, c] of [[1.5, 0.4, 1.92, PUTIH], [2.1, 0.1, 1.66, PUTIH], [1.7, 0.3, 1.4, EMAS], [1.1, 0.6, 1.14, PUTIH]]) r.kotak(w, 0.055, 0.02, c, x, y, 0.06, 0); },
  pintu: (r, c = '#2d6f8e') => { r.kotak(1.5, 2.6, 0.24, KREM, 0, 0, 0, 0.04).kotak(1.14, 2.3, 0.1, c, 0, 0, 0.12, 0.03).kotak(0.76, 0.7, 0.04, KAYU2, 0, 1.3, 0.17, 0.02).kotak(0.76, 0.7, 0.04, KAYU2, 0, 0.36, 0.17, 0.02).bola(0.08, EMAS, 0.42, 1.12, 0.22); },
  kunci: (r) => { r.pasang(new TorusGeometry(0.24, 0.075, 8, 22), EMAS, 0, 0.98, 0).kotak(0.12, 0.76, 0.1, EMAS, 0, 0, 0, 0.02).kotak(0.26, 0.1, 0.1, EMAS, 0.16, 0.05, 0, 0.02).kotak(0.2, 0.1, 0.1, EMAS, 0.14, 0.24, 0, 0.02); },
  jaket: (r) => { for (const s of [-1, 1]) r.kotak(0.08, 1.9, 0.08, HITAM, s * 1.05, 0, 0, 0.02).kotak(0.1, 0.07, 0.7, HITAM, s * 1.05, 0, 0, 0.02); r.kotak(2.2, 0.07, 0.07, HITAM, 0, 1.88, 0, 0.02); r.pakai(RUPA.TENDA, () => [MERAH, BIRU, HIJAU, EMAS].forEach((c, i) => { const x = -0.72 + i * 0.48; r.kotak(0.4, 0.92, 0.28, c, x, 0.86, 0, 0.08); for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.13, 0.72, 0.2).rotateZ(s * 0.14), c, x + s * 0.22, 1.32, 0); })); },
  toa: (r) => { r.pasang(new CylinderGeometry(0.1, 0.46, 0.8, 24).rotateZ(PI / 2), MERAH, 0.1, 0.5, 0).pasang(new CylinderGeometry(0.42, 0.42, 0.03, 24).rotateZ(PI / 2), KREM, 0.51, 0.5, 0).pasang(new CylinderGeometry(0.13, 0.13, 0.24, 16).rotateZ(PI / 2), HITAM, -0.38, 0.5, 0).kotak(0.12, 0.36, 0.14, HITAM, -0.2, 0.08, 0, 0.03); },
  panggungAcara: (r) => { r.kotak(4.2, 0.34, 1.6, KAYU, 0, 0, 0, 0.04); for (const s of [-1, 1]) r.tabung(0.05, 0.05, 2.5, HITAM, s * 1.95, 0.3, -0.6, 8); r.pakai(RUPA.TENDA, () => r.kotak(3.9, 1.5, 0.06, HIJAU, 0, 1.1, -0.6, 0.02)); r.kotak(2.2, 0.12, 0.02, PUTIH, 0, 2.1, -0.56, 0).kotak(1.5, 0.1, 0.02, EMAS, 0, 1.84, -0.56, 0); for (let i = 0; i < 9; i++) r.kain(0.28, 0.26, 0.03, [MERAH, EMAS, PUTIH, BIRU, MUDA][i % 5], -1.7 + i * 0.425, 2.5, -0.56, true); },
  mik: (r) => { r.tabung(0.2, 0.24, 0.05, HITAM, 0, 0, 0, 18).tabung(0.025, 0.025, 1.3, ABU, 0, 0.04, 0, 8).bola(0.09, HITAM, 0, 1.4, 0); },
  stan: (r, c = JINGGA) => { r.kotak(2.4, 0.9, 0.8, KREM, 0, 0, 0, 0.04).kotak(2.5, 0.08, 0.92, KAYU, 0, 0.9, 0, 0.02); for (const s of [-1, 1]) r.tabung(0.045, 0.045, 1.5, KAYU2, s * 1.14, 0.95, 0.28, 8); r.pakai(RUPA.TENDA, () => { for (let i = 0; i < 7; i++) r.pasang(new BoxGeometry(0.375, 0.06, 1.3).rotateX(0.3), i % 2 ? PUTIH : c, -1.125 + i * 0.375, 2.4, 0.06); }); r.di(-0.7, 0.98, 0, 0, 0.8, () => ALAT.nasiKotak(r)).di(0, 0.98, 0, 0, 0.8, () => ALAT.kitab(r, 2)).di(0.72, 0.98, 0, 0, 0.8, () => ALAT.mangkuk(r)); },
  gerobakBuku: (r) => { r.kotak(2.1, 0.5, 1, HIJAU, 0, 0.42, 0, 0.05); for (const s of [-1, 1]) r.pasang(new CylinderGeometry(0.34, 0.34, 0.1, 20).rotateX(PI / 2), HITAM, s * 0.66, 0.34, 0.54); [[-0.68, 4], [0, 3], [0.68, 5]].forEach(([x, n], i) => r.di(x, 0.92, 0.04, i * 0.3 - 0.2, 0.86, () => ALAT.kitab(r, n))); },
  palu: (r) => { r.kotak(0.1, 1.2, 0.1, KAYU, 0, 0, 0, 0.03).kotak(0.62, 0.3, 0.3, '#5d6f78', 0, 1.14, 0, 0.05); },
  rumahLantai: (r, n = 3, c = BIRU) => { for (let i = 0; i < n; i++) { r.kotak(1.7, 0.78, 1.4, KREM, 0, i * 0.86, 0, 0.05).kotak(1.82, 0.1, 1.52, c, 0, i * 0.86 + 0.77, 0, 0.03); for (const x of [-0.45, 0.45]) nyala(r, new BoxGeometry(0.4, 0.42, 0.06), x, i * 0.86 + 0.4, 0.71, NYALA); } },
  flatNyala: (r, n = 4) => { r.kotak(2, n * 0.72 + 0.1, 1.5, '#e6cf9f', 0, 0, 0, 0.05).kotak(2.12, 0.14, 1.62, JINGGA, 0, n * 0.72 + 0.1, 0, 0.03); for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) r.kotak(0.4, 0.42, 0.05, '#33524e', (i - 1) * 0.6, 0.18 + j * 0.72, 0.74, 0).pasang(new BoxGeometry(0.36, 0.38, 0.06), NYALA, (i - 1) * 0.6, 0.39 + j * 0.72, 0.755, r.malam ? r.nyala : r.padat); },
  flatTinggi: (r) => { r.kotak(2.2, 3.7, 1.4, '#e6cf9f', 0, 0, 0, 0.05).kotak(2.34, 0.14, 1.54, HIJAU, 0, 3.7, 0, 0.03).kotak(0.62, 0.62, 0.06, TUA, -0.6, 0, 0.7, 0.02); for (let j = 0; j < 5; j++) { for (const x of j ? [-0.6, 0.6] : [0.6]) r.kotak(0.5, 0.36, 0.05, KACA, x, 0.2 + j * 0.72, 0.7, 0); if (j) r.kotak(2.2, 0.05, 0.1, GADING, 0, j * 0.72 + 0.02, 0.7, 0); } },
  pesawat: (r) => { r.pasang(new CylinderGeometry(0.38, 0.3, 3, 20).rotateZ(-PI / 2), PUTIH, 0, 0.5, 0).pasang(new SphereGeometry(0.38, 18, 12).scale(1.5, 1, 1), PUTIH, 1.5, 0.5, 0).pasang(new SphereGeometry(0.2, 12, 8).scale(1.2, 0.8, 1.6), KACA, 1.72, 0.64, 0).kotak(0.9, 0.08, 3.4, HIJAU, 0, 0.36, 0, 0.03).kotak(0.5, 0.06, 1.3, HIJAU, -1.35, 0.6, 0, 0.02).pasang(new BoxGeometry(0.6, 0.85, 0.08).rotateZ(0.35), MERAH, -1.4, 1, 0); for (const s of [-1, 1]) r.pasang(new CylinderGeometry(0.16, 0.13, 0.6, 14).rotateZ(-PI / 2), ABU, 0.2, 0.2, s * 0.85); for (let i = 0; i < 6; i++) r.kotak(0.15, 0.15, 0.78, KACA, -0.9 + i * 0.36, 0.54, 0, 0.02); },
  gerbong: (r, c = BIRU, n = 4) => { r.kotak(4.4, 1.7, 1.1, PUTIH, 0, 0.22, 0, 0.12).kotak(4.42, 0.4, 1.12, c, 0, 0.34, 0, 0.04).kotak(4.2, 0.12, 1, ABU, 0, 1.92, 0, 0.04).kotak(4, 0.24, 0.9, HITAM, 0, 0, 0, 0.03); for (let i = 0; i < n; i++) nyala(r, new BoxGeometry(0.66, 0.62, 1.14), (i - (n - 1) / 2) * 1.02, 1.28, 0, '#ffe39a'); for (const s of [-1, 1]) r.kotak(0.04, 1.3, 0.5, c, s * 0.52, 0.3, 0.55, 0); },
  payungTerbalik: (r) => { r.tabung(0.03, 0.03, 1.1, HITAM, 0, 0, 0, 8).pasang(new ConeGeometry(0.75, 0.42, 8).rotateX(PI), MERAH, 0, 1.26, 0); },
  payungTangan: (r) => { r.tabung(0.03, 0.03, 1.1, HITAM, 0, 0, 0, 8).pasang(new ConeGeometry(0.75, 0.4, 8), MERAH, 0, 1.18, 0); },
  panggangan: (r) => { r.kotak(1.5, 0.26, 0.7, HITAM, 0, 0.6, 0, 0.04); kaki(r, 1.5, 0.7, 0.62, HITAM); nyala(r, new BoxGeometry(1.36, 0.05, 0.56), 0, 0.86, 0, '#ff8a3c'); for (let i = 0; i < 3; i++) r.pasang(new SphereGeometry(0.22, 12, 8).scale(1.5, 0.4, 0.7), '#c9d3d8', -0.44 + i * 0.44, 0.95, 0).pasang(new ConeGeometry(0.11, 0.16, 4).rotateZ(PI / 2).scale(1, 1, 0.4), '#9fb0b8', -0.1 + i * 0.44, 0.95, 0.02); },
  kameraFoto: (r) => { r.kotak(0.8, 0.52, 0.36, HITAM, 0, 0, 0, 0.07).pasang(new CylinderGeometry(0.19, 0.21, 0.26, 20).rotateX(PI / 2), ABU, 0, 0.26, 0.26).pasang(new CylinderGeometry(0.13, 0.13, 0.03, 18).rotateX(PI / 2), KACA, 0, 0.26, 0.4).kotak(0.24, 0.1, 0.2, MERAH, -0.2, 0.52, 0, 0.02); },
  paspor: (r) => { r.kotak(0.66, 0.9, 0.08, '#176b4d', 0, 0, 0, 0.03).pasang(new CylinderGeometry(0.15, 0.15, 0.03, 20).rotateX(PI / 2), EMAS, 0, 0.52, 0.045).kotak(0.36, 0.05, 0.02, EMAS, 0, 0.2, 0.045, 0).kotak(0.36, 0.05, 0.02, EMAS, 0, 0.76, 0.045, 0); },
  ijazah: (r) => { r.kotak(1.5, 1.08, 0.05, KREM, 0, 0, 0, 0.01).kotak(1.36, 0.94, 0.02, PUTIH, 0, 0.07, 0.03, 0); garis(r, 0.9, 0.78, 0.045, 4, TUA); r.pasang(new CylinderGeometry(0.13, 0.13, 0.03, 16).rotateX(PI / 2), MERAH, 0.46, 0.22, 0.05); for (const y of [0, 1.08]) r.pasang(new CylinderGeometry(0.07, 0.07, 1.66, 12).rotateZ(PI / 2), KAYU, 0, y, 0); },
  kantongKurma: (r) => { r.pakai(RUPA.TENDA, () => r.pasang(new SphereGeometry(0.44, 16, 12).scale(1, 0.9, 0.85), '#d9b27a', 0, 0.36, 0)); for (const [x, z] of [[-0.14, 0.05], [0.12, 0.1], [0, -0.12], [0.2, -0.06]]) r.pasang(new SphereGeometry(0.1, 8, 6).scale(1, 0.7, 0.7), '#5a3420', x, 0.76, z); },
  tangga: (r, n = 5) => { for (let i = 0; i < n; i++) r.kotak(1.4, 0.2 * (n - i), 0.32, GADING, 0, 0, -0.64 + i * 0.32, 0.02); },
  matahari: (r) => { r.pasang(new SphereGeometry(0.7, 22, 16), '#ffd45e', 0, 0, 0, r.malam ? r.nyala : r.padat); for (let i = 0; i < 12; i++) r.pasang(new ConeGeometry(0.1, 0.36, 5).translate(0, 1.02, 0).rotateZ(i * PI / 6), '#ffb84a', 0, 0, 0, r.malam ? r.nyala : r.padat); },
  bulan: (r) => { nyala(r, new SphereGeometry(0.5, 20, 14), 0, 0, 0, '#fff3c4'); },
  bintang: (r) => { for (const [x, y, z] of [[-2.8, 0.4, 0], [-1.9, 1.1, -0.3], [-0.8, 0.5, 0.2], [0.2, 1.3, -0.2], [1.1, 0.6, 0], [2.1, 1.1, 0.1], [2.9, 0.3, -0.2]]) nyala(r, new SphereGeometry(0.075, 8, 6), x, y, z, '#fff3c4'); },
  awan: (r) => { for (const [x, y, j] of [[-0.6, 0, 0.36], [0, 0.14, 0.5], [0.6, 0, 0.38]]) r.pasang(new SphereGeometry(j, 14, 10).scale(1.2, 0.8, 0.8), PUTIH, x, y, 0); },
  zzz: (r) => { for (const [x, y, b] of [[0, 0, 0.26], [0.3, 0.4, 0.36], [0.72, 0.92, 0.48]]) r.kotak(b, b * 0.2, 0.08, PUTIH, x, y, 0, 0).kotak(b, b * 0.2, 0.08, PUTIH, x, y + b * 0.8, 0, 0).pasang(new BoxGeometry(b * 1.1, b * 0.2, 0.08).rotateZ(0.8), PUTIH, x, y + b * 0.5, 0); },
  bola3: (r, c = PUTIH) => { r.bola(0.12, c, -0.34, 0, 0).bola(0.12, c, 0, 0, 0).bola(0.12, c, 0.34, 0, 0); },
  fotokopi: (r) => { r.kotak(1.3, 1, 0.8, '#dfe8e4', 0, 0, 0, 0.05).kotak(1.34, 0.12, 0.84, HITAM, 0, 1, 0, 0.03).kotak(0.5, 0.08, 0.3, '#7ccf5b', 0.36, 1.1, 0.2, 0.02).kotak(0.8, 0.05, 0.4, PUTIH, -0.1, 0.62, 0.5, 0.01); },
};
// Benda menurut namanya; yang tidak ada di ALAT diambil dari bangunan dan kendaraan di papannya.
export const rakitAlat = (r, nama, ...isi) => (ALAT[nama] ? ALAT[nama](r, ...isi) : r.bangun(nama, ...isi));
export const adaAlat = (nama) => !!(ALAT[nama] || BANGUN[nama]);

/* ── Latar ── [warna lantai panggung, isinya]. Panggungnya 7,1 x 5,7; latarnya di belakang, z di bawah -1,4. */
const flat = (r, x, z, b, c, a, h) => r.di(x, 0, z, 0, b, () => r.bangun('flat', c, a, h));
const dinding = (r, c, lis = KAYU) => { r.kotak(6.7, 2.9, 0.16, c, 0, 0, -2.62, 0.03).kotak(6.74, 0.22, 0.22, lis, 0, 0, -2.6, 0.02).kotak(6.8, 0.12, 0.24, lis, 0, 2.86, -2.62, 0.02); };
const jendela = (r, x, y, w = 1.2, h = 1.2) => { r.kotak(w + 0.2, h + 0.2, 0.1, PUTIH, x, y - 0.1, -2.52, 0.03); nyala(r, new BoxGeometry(w, h, 0.06), x, y + h / 2, -2.47, '#8fd0f0'); r.kotak(0.06, h, 0.05, PUTIH, x, y, -2.43, 0).kotak(w, 0.06, 0.05, PUTIH, x, y + h / 2, -2.43, 0); };
export const LATAR = {
  polos: ['#e3d3ac', () => {}],
  tepi: ['#3fb9d6', (r) => { r.kotak(7.1, 0.05, 1.5, '#f0d79a', 0, 0, 2, 0).kotak(7.1, 0.055, 0.1, PUTIH, 0, 0, 1.22, 0); }],   // tempat di atas air: karakternya berdiri di pasir
  kota: ['#e3d3ac', (r) => { flat(r, -2.5, -1.95, 0.62, KREM, HIJAU, 3.2); flat(r, 2.5, -2, 0.7, '#f6dfb0', JINGGA, 3.8); flat(r, 0.1, -2.25, 0.56, '#f3d9b8', BIRU, 2.6); }],
  jalan: ['#e3d3ac', (r) => { LATAR.kota[1](r); r.kotak(7, 0.02, 1.7, '#66757b', 0, 0, 0.1, 0); for (let i = 0; i < 6; i++) r.kotak(0.6, 0.03, 0.09, PUTIH, -2.9 + i * 1.16, 0, 0.1, 0); }],
  rumah: ['#d6a468', (r) => { dinding(r, '#ffe9bf'); jendela(r, -1.7, 1.1); r.kotak(0.9, 0.7, 0.06, KAYU, 1.5, 1.5, -2.5, 0.02).kotak(0.76, 0.56, 0.04, '#8fdcb0', 1.5, 1.57, -2.46, 0); r.pakai(RUPA.TENDA, () => r.kotak(4.2, 0.03, 2.4, '#c8503f', 0, 0, 0.5, 0).kotak(3.8, 0.04, 2, '#e88a5b', 0, 0, 0.5, 0)); }],
  kantor: ['#c9d8d2', (r) => { dinding(r, '#cfe8da', HIJAU); r.pasang(new CylinderGeometry(0.34, 0.34, 0.08, 24).rotateX(PI / 2), PUTIH, 2.5, 2.2, -2.48).kotak(0.05, 0.22, 0.03, HITAM, 2.5, 2.2, -2.43, 0).kotak(0.18, 0.05, 0.03, HITAM, 2.58, 2.18, -2.43, 0); }],
  kelas: ['#d6a468', (r) => { dinding(r, '#f3e6c4', HIJAU); r.di(0, 0.18, -2.46, 0, 1, () => ALAT.papanTulis(r)); }],
  masjid: ['#b23a34', (r) => { dinding(r, GADING, EMAS); for (let i = 0; i < 4; i++) { const x = -2.4 + i * 1.6; r.kotak(0.9, 1.5, 0.06, TUA, x, 0.1, -2.52, 0).pasang(new CylinderGeometry(0.45, 0.45, 0.06, 20, 1, false, PI / 2, PI).rotateX(PI / 2), TUA, x, 1.6, -2.52); } for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) r.tabung(0.12, 0.14, 2.4, KREM, x, 0, -2.4, 14).kotak(0.36, 0.14, 0.36, EMAS, x, 2.4, -2.4, 0.03); for (let i = 0; i < 5; i++) r.kotak(6.6, 0.02, 0.06, EMAS, 0, 0, -1.6 + i * 0.95, 0); }],
  taman: ['#7fcf83', (r) => { r.di(-2.6, 0, -1.9, 0, 1, () => BANGUN.pohon(r, 0)).di(2.6, 0, -1.8, 1, 1.1, () => BANGUN.pohon(r, 1)).di(0.4, 0, -2.3, 0, 1, () => BANGUN.semak(r, 1)).di(-1.1, 0, -2.2, 0, 1, () => BANGUN.semak(r, 0)); }],
  pasir: ['#f0cb84', (r) => { for (const [x, z, j, h] of [[-2.2, -2, 1.5, 0.5], [1.4, -2.2, 1.9, 0.62], [3, -1.7, 0.9, 0.36]]) r.pasang(new SphereGeometry(j, 20, 10).scale(1, h / j, 0.5), '#e2b469', x, 0, z); r.di(-2.9, 0, -1.4, 0.4, 0.86, () => BANGUN.kurma(r)); }],
  laut: ['#f0d79a', (r) => { r.kotak(6.9, 0.03, 2.5, '#3fb9d6', 0, 0, -1.5, 0).kotak(6.9, 0.035, 0.14, PUTIH, 0, 0, -0.26, 0); for (const [x, z, l] of [[-2, -1.2, 1.1], [0.6, -1.8, 1.4], [2.2, -1, 0.9], [-0.6, -2.3, 1]]) r.kotak(l, 0.045, 0.06, '#bdeaf4', x, 0, z, 0); }],
  bandara: ['#8796a0', (r) => { r.kotak(6.9, 0.02, 1.7, '#56646c', 0, 0, -1.5, 0); for (let i = 0; i < 5; i++) r.kotak(0.8, 0.03, 0.12, PUTIH, -2.7 + i * 1.35, 0, -1.5, 0); r.di(2.75, 0, -2.2, 0, 1, () => { r.tabung(0.3, 0.42, 2.2, PUTIH, 0, 0, 0, 16).tabung(0.62, 0.42, 0.4, KACA, 0, 2.2, 0, 18).tabung(0.66, 0.66, 0.1, MERAH, 0, 2.6, 0, 18); }); for (let i = 0; i < 6; i++) nyala(r, new SphereGeometry(0.07, 8, 6), -3 + i * 1.1, 0.08, -0.56); }],
  stasiun: ['#d9cba6', (r) => { r.kotak(6.9, 0.02, 1.5, '#6f665a', 0, 0, -1.7, 0); for (const z of [-2, -1.4]) r.kotak(6.9, 0.07, 0.08, ABU, 0, 0, z, 0); r.kotak(6.9, 0.05, 0.14, EMAS, 0, 0, -0.76, 0); }],
};
