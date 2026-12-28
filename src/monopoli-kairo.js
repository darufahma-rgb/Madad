/* Alun-alun di belakang karakter di lobi Talqeeh Boardgame. Kairo: masjid bergaya Al-Azhar dengan menaranya, rumah tua bermashrabiya di
   sepanjang jalan pasar, ahwah, roti 'aisy, dan benteng di kejauhan. Dua map rihlah memakai bangunan yang sama dengan papannya, disusun menghadap kamera lobi. Hanya dimuat bersama panggung lobinya (monopoli-pentas.js); kota
   di sekitar papan disusun di monopoli-dunia.js. Dirakit dengan Rakit seperti benda lainnya: kakinya di y = 0, mukanya ke +z. */
import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { BANGUN } from './monopoli-mainan.js';
import { RUPA } from './monopoli-tekstur.js';

const { PI, SQRT1_2 } = Math;
const KRIM = '#f6dfb0', PASIR = '#eac58b', BATA = '#c97c50', KAYU = '#8a5a30', KAYU2 = '#b0743c', GELAP = '#3b2a1e', EMAS = '#ffc531', DAUN = '#0f8a5f', LAMPU = '#ffd45e', REMANG = '#c9822c';

/* Letak menurut kamera lobi: `k` ke kanan dan `d` ke dalam layar, dari tempat karakternya berdiri. HADAP: mukanya ke kamera. */
export const letak = (k, d) => [(k - d) * SQRT1_2, (-k - d) * SQRT1_2];
const HADAP = PI / 4;

// Lubang pintu atau jendela berlengkung lancip di muka bangunan. Malam hari menyala.
const lengkung = (r, w, h, x, y, z, warna = GELAP) => {
  const l = r.malam ? r.nyala : r.padat, c = r.malam ? REMANG : warna, b = h - w * 0.62;
  return r.pasang(new BoxGeometry(w, b, 0.08), c, x, y + b / 2, z, l).pasang(new CylinderGeometry(w / 2, w / 2, 0.08, 20, 1, false, PI / 2, PI).rotateX(PI / 2).scale(1, 1.24, 1), c, x, y + b, z, l);
};
// Bingkai batu di sekelilingnya.
const bingkai = (r, w, h, x, y, z, warna) => { const b = h - w * 0.62; return r.pasang(new BoxGeometry(w + 0.2, b, 0.07), warna, x, y + b / 2, z - 0.02).pasang(new CylinderGeometry(w / 2 + 0.1, w / 2 + 0.1, 0.07, 20, 1, false, PI / 2, PI).rotateX(PI / 2).scale(1, 1.24, 1), warna, x, y + b, z - 0.02); };
// Gerigi di tepi atap: dua tingkat seperti di masjid-masjid Kairo.
const gerigi = (r, w, y, z, n, warna, besar = 1) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; r.pasang(new BoxGeometry(w / n * 0.72, 0.16 * besar, 0.14), warna, x, y + 0.08 * besar, z).pasang(new BoxGeometry(w / n * 0.36, 0.18 * besar, 0.14), warna, x, y + 0.25 * besar, z); } return r; };
// Tembok belang batu muda dan merah bata (ablaq).
const ablaq = (r, w, h, d, n, a = KRIM, b = '#dfa06c') => { for (let i = 0; i < n; i++) r.kotak(w, h / n + 0.01, d, i % 2 ? b : a, 0, i * h / n, 0, 0); return r; };
const hilal = (r, x, y, z, b = 1) => r.tabung(0.025 * b, 0.03 * b, 0.42 * b, EMAS, x, y, z, 6).bola(0.07 * b, EMAS, x, y + 0.12 * b, z).pasang(new TorusGeometry(0.13 * b, 0.035 * b, 6, 16, PI * 1.45).rotateZ(PI * 0.78), EMAS, x, y + 0.56 * b, z);
const kubah = (r, R, x, y, z, warna) => { r.tabung(R * 0.98, R * 1.04, R * 0.55, KRIM, x, y, z, 28); for (let i = 0; i < 9; i++) { const a = i / 8 * PI - PI / 2 + PI / 2; r.pasang(new BoxGeometry(R * 0.17, R * 0.32, 0.05).rotateY(PI / 2 - a), r.malam ? LAMPU : GELAP, x + Math.cos(a) * R * 1.01, y + R * 0.28, z + Math.sin(a) * R * 1.01, r.malam ? r.nyala : r.padat); } r.pasang(new SphereGeometry(R, 28, 14, 0, PI * 2, 0, PI / 2).scale(1, 1.22, 1), warna, x, y + R * 0.55, z); return hilal(r, x, y + R * 1.75, z, R * 0.75); };

// Menara: kaki persegi, badan segi delapan, dua balkon, lalu pucuknya. `kembar`: berpucuk dua seperti menara Al-Ghuri.
const menara = (r, x, z, h, kembar) => r.di(x, 0, z, 0, h / 8, () => {
  r.kotak(1.15, 2.7, 1.15, KRIM, 0, 0, 0, 0.04).kotak(1.25, 0.16, 1.25, PASIR, 0, 2.66, 0, 0.03); lengkung(r, 0.36, 1, 0, 1.3, 0.58);
  r.tabung(0.47, 0.52, 1.7, KRIM, 0, 2.8, 0, 8); for (let i = 0; i < 3; i++) r.tabung(0.52, 0.52, 0.12, '#dfa06c', 0, 3.1 + i * 0.46, 0, 8);
  const balkon = (y, R) => { r.tabung(R, R * 0.6, 0.3, PASIR, 0, y, 0, 16).tabung(R * 1.03, R * 1.03, 0.2, KRIM, 0, y + 0.3, 0, 16).tabung(R * 0.93, R * 0.93, 0.03, r.malam ? LAMPU : PASIR, 0, y + 0.5, 0, 16); if (r.malam) r.pasang(new CylinderGeometry(R * 1.05, R * 1.05, 0.05, 16), '#7dffb4', 0, y + 0.3, 0, r.nyala); };
  balkon(4.4, 0.8);
  if (kembar) { r.kotak(0.72, 1.15, 0.6, KRIM, 0, 4.9, 0, 0.03); balkon(5.95, 0.64); for (const s of [-0.27, 0.27]) { r.kotak(0.3, 0.72, 0.3, KRIM, s, 6.4, 0, 0.02).pasang(new SphereGeometry(0.21, 16, 12).scale(1, 1.55, 1), PASIR, s, 7.36, 0); hilal(r, s, 7.62, 0, 0.8); } }
  else { r.tabung(0.33, 0.37, 1.2, KRIM, 0, 4.9, 0, 16); for (let i = 0; i < 4; i++) r.tabung(0.375, 0.375, 0.07, '#dfa06c', 0, 5.05 + i * 0.27, 0, 16); balkon(6, 0.56); for (let i = 0; i < 6; i++) r.tabung(0.05, 0.05, 0.56, KRIM, Math.cos(i * PI / 3) * 0.27, 6.45, Math.sin(i * PI / 3) * 0.27, 6); r.tabung(0.38, 0.36, 0.1, PASIR, 0, 7, 0, 16).pasang(new SphereGeometry(0.27, 18, 12).scale(1, 1.45, 1), PASIR, 0, 7.36, 0); hilal(r, 0, 7.68, 0, 0.9); }
});

const JEMUR = ['#e0527f', '#2f86d1', '#ffffff', '#ffc531', '#17a06b'];
// Mashrabiya: jendela kayu berkisi yang menonjol dari tembok.
const mashrabiya = (r, x, y, z, w = 1, h = 1.15) => {
  r.kotak(w, h, 0.42, KAYU, x, y, z + 0.18, 0.03).kotak(w + 0.14, 0.09, 0.54, KAYU2, x, y - 0.06, z + 0.18, 0.02).kotak(w + 0.14, 0.09, 0.54, KAYU2, x, y + h, z + 0.18, 0.02).pasang(new BoxGeometry(w * 0.82, h * 0.72, 0.03), r.malam ? REMANG : '#4a3020', x, y + h * 0.52, z + 0.4, r.malam ? r.nyala : r.padat);
  for (let i = 0; i < 5; i++) r.pasang(new BoxGeometry(0.045, h * 0.72, 0.05), KAYU2, x + (i - 2) * w * 0.19, y + h * 0.52, z + 0.42); for (let i = 0; i < 4; i++) r.pasang(new BoxGeometry(w * 0.84, 0.045, 0.05), KAYU2, x, y + h * (0.22 + i * 0.2), z + 0.425);
  for (const s of [-0.36, 0.36]) r.pasang(new BoxGeometry(0.1, 0.24, 0.3), KAYU, x + s * w, y - 0.16, z + 0.12); return r;
};
// Jendela berdaun kayu hijau.
const jendela = (r, x, y, z, daun = DAUN) => { r.no++; const n = r.malam && r.no % 3; r.pasang(new BoxGeometry(0.42, 0.7, 0.05), n ? '#e0a03c' : '#2c4a4a', x, y + 0.35, z + 0.01, n ? r.nyala : r.padat).pasang(new BoxGeometry(0.6, 0.08, 0.16), KRIM, x, y - 0.04, z + 0.05); for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.2, 0.74, 0.05).rotateY(s * 0.35), daun, x + s * 0.32, y + 0.35, z + 0.06); return r; };
const parabola = (r, x, y, z) => r.di(x, y, z, 0.5, 1, () => r.tabung(0.03, 0.03, 0.34, GELAP, 0, 0, 0, 6).pasang(new SphereGeometry(0.34, 16, 6, 0, PI * 2, 0, 0.9).rotateX(-0.9).rotateY(PI), '#eef1ec', 0, 0.26, 0.1));

const RAKIT = {
  /* Rumah tua: kaki belang bertoko lengkung dan tenda, lantai atas bermashrabiya dan berjendela, atap berisi tandon, parabola, dan jemuran. */
  rumahTua: (r, w = 3.4, lantai = 3, tembok = PASIR, tenda = '#e0527f', no = 0) => {
    const d = 2.4, t = 1.75, s = 1.42, h = t + lantai * s, f = d / 2, toko = w > 3 ? 2 : 1;
    ablaq(r, w, t, d, 5, KRIM, no % 2 ? '#dfa06c' : '#d9ae74').kotak(w, h - t, d, tembok, 0, t, 0, 0.03).kotak(w + 0.18, 0.14, d + 0.18, KRIM, 0, t - 0.06, 0, 0.02);
    for (let i = 0; i < toko; i++) { const x = (i - (toko - 1) / 2) * w * 0.46; bingkai(r, 0.86, 1.32, x, 0.02, f + 0.02, KRIM); lengkung(r, 0.86, 1.32, x, 0.02, f + 0.03); }
    r.pakai(RUPA.TENDA, () => { for (let i = 0; i < 8; i++) r.pasang(new BoxGeometry(w * 0.94 / 8, 0.05, 0.86).rotateX(0.42), i % 2 ? '#fff6df' : tenda, (i - 3.5) * w * 0.94 / 8, 1.5, f + 0.42); });
    for (let j = 0; j < lantai; j++) {
      const y = t + j * s + 0.36, tengah = (j + no) % 2 === 0; if (j) r.kotak(w + 0.08, 0.07, d + 0.08, KRIM, 0, t + j * s, 0, 0);
      if (tengah) { mashrabiya(r, 0, y - 0.08, f, 1.08, 1.1); for (const x of [-1, 1]) if (w > 2.8) jendela(r, x * w * 0.36, y, f); } else { for (const x of w > 3 ? [-0.34, 0, 0.34] : [-0.25, 0.25]) jendela(r, x * w, y, f); r.kotak(w * 0.5, 0.07, 0.42, KRIM, 0, y - 0.12, f + 0.18, 0).kotak(w * 0.5, 0.26, 0.04, KAYU, 0, y - 0.06, f + 0.38, 0); for (let i = 0; i < 4; i++) r.kain(0.2, 0.3, 0.03, JEMUR[(i + j + no) % 5], (i - 1.5) * w * 0.11, y - 0.24, f + 0.45); }
      for (const x of [-1, 1]) r.di(x * w / 2, 0, 0, x * PI / 2, 1, () => { for (const z of [-0.5, 0.5]) jendela(r, z, y, 0.01, no % 2 ? '#2c7f8f' : DAUN); });
    }
    r.kotak(w + 0.24, 0.16, d + 0.24, KRIM, 0, h, 0, 0.03); gerigi(r, w + 0.1, h + 0.14, f + 0.03, Math.round(w * 2.4), tembok); for (const x of [-1, 1]) r.di(x * (w / 2 + 0.03), 0, 0, x * PI / 2, 1, () => gerigi(r, d, h + 0.14, 0, 6, tembok));
    r.tabung(0.34, 0.34, 0.72, '#4f93b8', -w * 0.26, h + 0.3, -0.3, 16).tabung(0.36, 0.36, 0.08, '#3a7797', -w * 0.26, h + 1, -0.3, 16); parabola(r, w * 0.28, h + 0.4, 0.2); if (no % 2) parabola(r, w * 0.02, h + 0.4, -0.3);
    if (no === 2) { for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) r.kotak(0.07, 1.3, 0.07, KAYU, x, h, z - 0.3, 0); for (let i = 0; i < 3; i++) r.kotak(0.9, 0.34, 0.9, i % 2 ? '#e0527f' : KAYU2, 0, h + 1.2 + i * 0.35, -0.3, 0.02); r.kotak(1.06, 0.08, 1.06, KAYU, 0, h + 2.26, -0.3, 0); }
  },
  // Masjid bergaya Al-Azhar: gerbang berlengkung ganda, tembok bergerigi, kubah batu, dan tiga menara yang tidak sama.
  azhar: (r) => {
    r.kotak(12.4, 2.7, 3, KRIM, 0, 0, 0, 0.04).kotak(12.5, 0.24, 3.1, '#dfa06c', 0, 0, 0, 0.02).kotak(12.56, 0.16, 3.14, PASIR, 0, 2.5, 0, 0.02); gerigi(r, 12.3, 2.7, 1.46, 25, KRIM, 1.25);
    for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 1.02; if (Math.abs(x) < 1.9) continue; bingkai(r, 0.56, 1.5, x, 0.5, 1.53, PASIR); lengkung(r, 0.56, 1.5, x, 0.5, 1.54); r.pasang(new CylinderGeometry(0.13, 0.13, 0.05, 8).rotateX(PI / 2), r.malam ? LAMPU : GELAP, x, 2.24, 1.53, r.malam ? r.nyala : r.padat); }
    r.di(0, 0, 0.35, 0, 1, () => { ablaq(r, 3.8, 3.7, 3, 9); r.kotak(4, 0.2, 3.2, PASIR, 0, 3.66, 0, 0.03); gerigi(r, 3.8, 3.86, 1.5, 8, KRIM, 1.4); for (const x of [-0.82, 0.82]) { bingkai(r, 1.16, 2.5, x, 0, 1.53, '#c98a56'); lengkung(r, 1.16, 2.5, x, 0, 1.54); r.pasang(new CylinderGeometry(0.03, 0.03, 0.5, 5), GELAP, x, 2.2, 1.7).pasang(new CylinderGeometry(0.15, 0.1, 0.32, 6), r.malam ? LAMPU : EMAS, x, 1.82, 1.7, r.malam ? r.nyala : r.padat); } r.kotak(3, 0.42, 0.06, DAUN, 0, 2.92, 1.5, 0.02).kotak(2.7, 0.05, 0.06, EMAS, 0, 3.03, 1.53, 0).kotak(2.7, 0.05, 0.06, EMAS, 0, 3.2, 1.53, 0); });
    kubah(r, 1.25, -3.7, 2.7, -0.5, PASIR); kubah(r, 0.86, 4.9, 2.7, -0.3, PASIR);
    menara(r, -1.9, -1, 8.4); menara(r, 1.35, -1.1, 7.7); menara(r, 3.3, -0.9, 8.9, true);
  },
  // Benteng Shalahuddin dan masjid berkubah besarnya di atas bukit, untuk kejauhan.
  benteng: (r) => {
    r.pasang(new CylinderGeometry(6, 9.5, 3.4, 12).scale(1, 1, 0.5), '#dcb27c', 0, 1.7, 0).kotak(11.4, 1.3, 1, PASIR, 0, 3.2, 1.2, 0.04); gerigi(r, 11.4, 4.5, 1.6, 20, PASIR, 1.4); for (const x of [-5.6, -2.6, 3, 5.6]) r.tabung(0.72, 0.82, 1.9, KRIM, x, 3, 1.4, 14);
    r.kotak(5, 1.5, 3, KRIM, 0, 4.2, -0.6, 0.05).pasang(new SphereGeometry(1.6, 24, 12, 0, PI * 2, 0, PI / 2), '#c9d2cf', 0, 5.9, -0.6).tabung(1.62, 1.66, 0.5, KRIM, 0, 5.5, -0.6, 24); for (const x of [-1.9, 1.9]) r.pasang(new SphereGeometry(0.72, 18, 10, 0, PI * 2, 0, PI / 2), '#c9d2cf', x, 5.7, 0.2); hilal(r, 0, 7.4, -0.6, 1.2);
    for (const x of [-2.9, 2.9]) r.tabung(0.2, 0.26, 5.2, KRIM, x, 4.2, -0.4, 12).tabung(0.36, 0.26, 0.2, PASIR, x, 7.2, -0.4, 12).pasang(new ConeGeometry(0.24, 1.1, 12), '#c9d2cf', x, 9.9, -0.4);
  },
  // Ahwah: meja kuningan, kursi rotan, gelas teh, dan payungnya.
  ahwah: (r, warna = DAUN) => {
    const kursi = (x, z, a) => r.di(x, 0, z, a, 1, () => { r.kotak(0.5, 0.07, 0.5, EMAS, 0, 0.46, 0, 0.02).kotak(0.5, 0.56, 0.06, KAYU2, 0, 0.52, -0.24, 0.02); for (const [a1, b1] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) r.kotak(0.06, 0.48, 0.06, KAYU, a1, 0, b1, 0); });
    kursi(-0.95, 0.05, PI / 2); kursi(0.95, 0.05, -PI / 2); kursi(0, -0.9, 0); r.tabung(0.06, 0.26, 0.72, GELAP, 0, 0, 0, 12).tabung(0.56, 0.56, 0.06, EMAS, 0, 0.7, 0, 24);
    for (const [x, z] of [[-0.24, 0.12], [0.22, 0.16]]) r.tabung(0.075, 0.06, 0.18, '#b4481e', x, 0.77, z, 10).tabung(0.12, 0.12, 0.02, '#ffffff', x, 0.76, z, 12); r.tabung(0.13, 0.16, 0.22, '#dfe8e4', 0, 0.76, -0.2, 12).tabung(0.03, 0.03, 2.2, KAYU, 0, 0.7, 0, 6); r.pakai(RUPA.TENDA, () => { for (let i = 0; i < 8; i++) r.pasang(new ConeGeometry(1.55, 0.6, 3, 1, true, i * PI / 4, PI / 4), i % 2 ? '#fff6df' : warna, 0, 2.75, 0); });
  },
  // Rak roti 'aisy dari pelepah kurma.
  roti: (r) => { for (let j = 0; j < 3; j++) r.di(0, 0.35 + j * 0.46, -j * 0.2, 0, 1, () => { r.kotak(1.7, 0.06, 0.8, KAYU2, 0, 0, 0, 0); for (let i = 0; i < 4; i++) for (const z of [-0.18, 0.18]) r.pasang(new SphereGeometry(0.19, 14, 8).scale(1, 0.42, 1), (i + j) % 2 ? '#e2a55a' : '#eebb74', -0.6 + i * 0.4, 0.11, z); }); for (const x of [-0.82, 0.82]) r.kotak(0.08, 1.6, 0.08, KAYU, x, 0, -0.35, 0).kotak(0.08, 0.5, 0.08, KAYU, x, 0, 0.3, 0); },
  // Pengantar roti: bersepeda sambil menjunjung nampan panjang penuh roti. Menghadap +x.
  sepeda: (r) => {
    for (const x of [-0.72, 0.72]) r.pasang(new TorusGeometry(0.44, 0.06, 6, 22), '#20302b', x, 0.5, 0).pasang(new CylinderGeometry(0.07, 0.07, 0.14, 8).rotateX(PI / 2), '#dfe8e4', x, 0.5, 0);
    for (const [x, y, p, a] of [[0, 0.98, 1.1, 0], [-0.36, 0.72, 0.76, 0.75], [0.3, 0.74, 0.8, -0.65], [0.68, 0.95, 0.76, 1.35]]) r.pasang(new BoxGeometry(p, 0.075, 0.075).rotateZ(a), '#d9432f', x, y, 0); r.kotak(0.08, 0.08, 0.7, '#20302b', 0.6, 1.3, 0, 0.03);
    r.tabung(0.24, 0.34, 0.9, '#eaf4ff', -0.2, 1.05, 0, 14).bola(0.27, '#e9a873', -0.16, 2.14, 0).tabung(0.24, 0.27, 0.16, '#fff9ec', -0.16, 2.28, 0, 14); for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.72, 0.13, 0.13).rotateZ(-0.38), '#eaf4ff', 0.22, 1.62, s * 0.28).pasang(new BoxGeometry(0.14, 0.7, 0.14), '#7d8f8a', 0, 0.82, s * 0.16); r.kotak(0.1, 0.82, 0.1, '#e9a873', -0.16, 1.82, 0.32, 0.04);
    r.kotak(2.3, 0.08, 1, KAYU2, -0.16, 2.5, 0, 0.02); for (let i = 0; i < 6; i++) for (const z of [-0.26, 0.26]) r.pasang(new SphereGeometry(0.2, 12, 8).scale(1, 0.5, 1), i % 2 ? '#e2a55a' : '#eebb74', -1.08 + i * 0.37, 2.66, z);
  },
  // Kurma rimbun: pelepahnya melengkung turun dan berbuah.
  kurmaRimbun: (r, no = 0) => {
    for (let i = 0; i < 9; i++) r.tabung(0.15, 0.21, 0.42, i % 2 ? '#a8703c' : '#bb8149', Math.sin(i * 0.2 + no) * 0.16, i * 0.38, 0, 10);
    const x0 = Math.sin(1.7 + no) * 0.16; for (let i = 0; i < 13; i++) r.di(x0, 3.5 + (i % 3) * 0.07, 0, i * PI * 2 / 13 + no, 1, () => { const w = ['#1f9e63', '#2fb873', '#178a56'][i % 3], n = i % 3 ? 0.16 : 0.42; let x = 0, y = 0; for (let j = 0; j < 4; j++) { const a = n + 0.42 - j * 0.55, p = 0.5; r.pasang(new BoxGeometry(p + 0.08, 0.05, [0.26, 0.42, 0.34, 0.16][j]).rotateZ(a), w, x + Math.cos(a) * p / 2, y + Math.sin(a) * p / 2, 0); x += Math.cos(a) * p; y += Math.sin(a) * p; } });
    for (let i = 0; i < 4; i++) r.pasang(new SphereGeometry(0.16, 10, 8).scale(1, 1.5, 1), '#d9662a', x0 + Math.cos(i * 1.6 + 0.4) * 0.3, 3.22, Math.sin(i * 1.6 + 0.4) * 0.3);
  },
  // Kain khayamiyah dan fanus yang digantung melintang di atas alun-alun.
  untaian: (r, w = 9, y = 5) => { const N = 15, W = ['#d9432f', '#ffc531', '#17a06b', '#fff6df', '#2f86d1']; for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * 2 - 1, x = u * w / 2, h = y - (1 - u * u) * 0.9; r.pasang(new BoxGeometry(w / N + 0.02, 0.025, 0.025).rotateZ(u * 0.4), GELAP, x, h, 0); if (i % 5 === 2) { r.pasang(new CylinderGeometry(0.17, 0.11, 0.38, 6), r.malam ? LAMPU : W[(i / 5 | 0) % 3], x, h - 0.36, 0, r.malam ? r.nyala : r.padat).pasang(new ConeGeometry(0.2, 0.18, 6), EMAS, x, h - 0.08, 0).tabung(0.13, 0.08, 0.07, EMAS, x, h - 0.62, 0, 6); } else r.kain(0.34, 0.4, 0.03, W[i % 5], x, h - 0.4, 0, true); } },
};
Object.assign(BANGUN, RAKIT);

// [bangunan, x, z, putar, besar, ...isian], sama dengan KOTA di monopoli-dunia.js.
const di = (jenis, k, d, putar = HADAP, besar = 1, ...isi) => { const [x, z] = letak(k, d); return [jenis, x, z, putar, besar, ...isi]; };
const KAIRO = [
  di('azhar', 6.2, 21.5),
  di('rumahTua', -6.1, 15.6, HADAP + 0.35, 1, 3.4, 3, '#e8b878', '#e0527f', 0), di('rumahTua', -9.2, 12.4, HADAP + 0.6, 1.05, 3.6, 3, '#d99868', '#2f86d1', 1), di('rumahTua', -12, 8.6, PI / 2, 1.1, 3.4, 3, '#f0cf95', '#17a06b', 2), di('rumahTua', -2.6, 19.4, HADAP + 0.1, 0.86, 3, 2, '#d8a071', '#f0a81c', 1),
  di('rumahTua', 14.6, 15.4, HADAP - 0.4, 1.1, 3.6, 3, '#e8b878', '#e0527f', 2), di('rumahTua', 13.4, 8.6, 0, 1.05, 3.4, 3, '#d99868', '#17a06b', 1),
  di('benteng', -8, 40, HADAP, 0.95), di('menara', -15.5, 36, 0, 1.25),
  di('ahwah', -4.7, 7.3, HADAP, 0.92), di('ahwah', -6.8, 4.9, HADAP + 0.5, 0.92, '#d9432f'), di('roti', 5, 6.6, HADAP - 0.25, 0.9), di('gerobak', 3.4, 9.4, HADAP - 0.2, 0.85, '#ef7a35'),
  di('kurmaRimbun', -3.3, 16.8, 0.4, 1, 1), di('kurmaRimbun', 0.3, 18, 1.2, 1.1), di('kurmaRimbun', 12, 17.6, 0.2, 1.15, 2), di('kurmaRimbun', 9.8, 12.2, 1.9, 0.95, 1), di('untaian', -4.6, 12.4, HADAP + 0.25, 1, 7.4, 4.9),
];
const GURUN = [
  di('piramida', 8.6, 27, 0, 1.75), di('piramida', 17, 31, 0, 1.3), di('piramida', 0.6, 34, 0, 1.1), di('sphinx', 4.9, 16.2, HADAP - 1.9, 1.05), di('kuil', -9.4, 21, HADAP + 0.35, 1.25), di('obelisk', -4.3, 18.4, 0.3, 1), di('obelisk', -13.4, 16, 0.3, 1),
  di('tenda', -10.4, 10.7, 0.3, 1.1), di('tenda', -5.4, 14.7, 0.9, 0.9, '#2f86d1'), di('tenda', 11.4, 11.4, 0.2, 1, '#17a06b'), di('unta', -5.4, 7, 0.5, 0.75), di('unta', 5.7, 6.4, 2.6, 0.75), di('unta', 9.4, 10.4, 2.9, 0.7),
  ...[[-11, 12.8, 1], [-7.3, 15.4, 1.1], [-3, 15.6, 0.9], [9.6, 16.4, 1.1], [13, 14, 1]].map(([k, d, b], i) => di('kurmaRimbun', k, d, i, b, i % 3)), di('batu', -3.6, 9.4, 0.4, 0.9, 1), di('batu', 2.4, 17, 1.4, 1, 2), di('batu', 11, 9, 2, 0.9, 0),
];
const PESISIR = [
  di('qaitbay', 6.4, 20.2, HADAP - 0.35, 1.3), di('mercusuar', 13.6, 23, 0, 1.15), di('masjid', -8.6, 19.4, HADAP + 0.3, 1.05), di('flat', -12.6, 12.4, HADAP + 0.6, 1.25, '#ffe3cf', '#e0527f', 4), di('flat', -9.4, 13.6, HADAP + 0.5, 1.15, '#fff1d6', '#2f86d1', 3.2), di('flat', 15, 13, HADAP - 0.5, 1.3, '#fff1d6', '#0f8a5f', 4),
  ...[[-3.2, 15.4, 1], [0.9, 18.4, 1.05], [10.6, 14.4, 1.05], [-6, 14.6, 0.95]].map(([k, d, b], i) => di('kurmaRimbun', k, d, i, b, i % 3)),
  di('payung', 4.4, 14.8, 0, 1), di('payung', 7.3, 12, 0.6, 1, '#2f86d1'), di('payung', -1.4, 17.4, 1.2, 1, '#ffc531'), di('ahwah', -4.7, 7.3, HADAP, 0.92, '#2f86d1'), di('ahwah', -6.8, 4.9, HADAP + 0.5, 0.92, '#e0527f'), di('gerobak', 4.2, 8.6, HADAP - 0.2, 0.85, '#2f86d1'),
];
// Kawanan merpati: [x, z, jeda].
const MERPATI = [[...letak(3.6, 4.6), 0], [...letak(-3.4, 8), 7]], LAUT = letak(0, 47);
export const ALUN = { kairo: { kota: KAIRO, merpati: MERPATI, mobil: [['sepeda', 3]] }, gurun: { kota: GURUN }, iskandariyah: { kota: PESISIR, merpati: MERPATI, mobil: [['bus', 1]] } }; ALUN.malam = ALUN.kairo;
// Tanah kotanya: paving batu berdebu, bukan rumput, dan tidak ada sungai di dekatnya.
export const TANAH_ALUN = {
  kairo: { bayang: '#421a05', paving: true, warna: { a: '#ecd2a0', b: '#e3c48e', jalan: '#6a7074', trotoar: '#f6e3b8', plaza: '#f5e0b2', air1: '#45c4e0', air2: '#1f9ccb', buih: '#effcff', tepian: '#d2ab74' } },
  malam: { paving: true, warna: { a: '#4a6f66', b: '#41635e', jalan: '#2a3a46', trotoar: '#5c8073', plaza: '#547a6c', air1: '#17758c', air2: '#0b4a68', buih: '#8fe0ea', tepian: '#34544f' } },
  gurun: { kolam: null },
  iskandariyah: { kolam: [...LAUT, 27, 27], perahu: [[0, -24, 0.009, 0.3], [1, -24, -0.008, 0.5], [0, -28, -0.006, 0.7]] },
};
