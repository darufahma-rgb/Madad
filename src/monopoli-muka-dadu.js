/* Bentuk sepuluh dadu Talqeeh Boardgame (isinya di monopoli-isi-dadu.js). Semuanya kotak dan mata dadu yang sama besar; yang berbeda
   warnanya, tekstur permukaannya (monopoli-tekstur.js), dan hiasan tipis di keenam mukanya. Dipakai monopoli-3d.js dan pencetak ikonnya.
   Hiasannya digambar di muka atas (x dan z dari -0.33 sampai 0.33 adalah bagian yang datar), lalu diputar ke muka yang lain. */
import { CircleGeometry, Color, Euler, Matrix4, PlaneGeometry, RingGeometry } from 'three';
import { HADAP_DADU, TITIK_DADU, berupa, berwarna, gabung, kotakBulat } from './monopoli-mainan.js';
import { RUPA } from './monopoli-tekstur.js';

const HIAS = 0.5022, HIAS2 = 0.5038, MATA = 0.5056;   // tinggi hiasan dan mata dadu dari pusatnya; mukanya di 0.5
const rebah = (geo) => geo.rotateX(-Math.PI / 2);
const cat = (geo, warna, rupa = RUPA.HALUS) => berupa(berwarna(geo, warna), rupa);
const piring = (r, x, z, warna, y = HIAS, sisi = 22, rupa) => cat(rebah(new CircleGeometry(r, sisi)).translate(x, y, z), warna, rupa);
const gelang = (r0, r1, warna, { x = 0, z = 0, y = HIAS, sisi = 40, putar = 0 } = {}) => cat(rebah(new RingGeometry(r0, r1, sisi, 1)).rotateY(putar).translate(x, y, z), warna);
const papan = (w, d, x, z, warna, y = HIAS, rupa) => cat(rebah(new PlaneGeometry(w, d)).translate(x, y, z), warna, rupa);
// Garis setebal `t` lewat titik-titik [x, z].
const garis = (titik, t, warna, tutup, y = HIAS) => titik.slice(tutup ? 0 : 1).map((b, i) => { const a = tutup ? titik[(i + titik.length - 1) % titik.length] : titik[i], dx = b[0] - a[0], dz = b[1] - a[1]; return cat(rebah(new PlaneGeometry(Math.hypot(dx, dz) + t * 0.8, t)).rotateY(-Math.atan2(dz, dx)).translate((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), warna); });
const segi = (n, r, putar = 0) => Array.from({ length: n }, (_, i) => { const a = putar + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
const bingkai = (s, t, warna, y) => garis([[-s, -s], [s, -s], [s, s], [-s, s]], t, warna, true, y);
const khatam = (r, t, warna, y) => [...garis(segi(4, r), t, warna, true, y), ...garis(segi(4, r, Math.PI / 4), t, warna, true, y)];   // bintang delapan: dua persegi bersilang
const bintang = (r, x, z, y) => { const g = new CircleGeometry(r, 10), p = g.attributes.position; for (let i = 1; i < p.count; i++) if (i % 2 === 0) p.setXY(i, p.getX(i) * 0.46, p.getY(i) * 0.46); return rebah(g.rotateZ(Math.PI / 2)).translate(x, y, z); };
const ombak = (z, t, warna, geser) => garis(Array.from({ length: 9 }, (_, i) => [-0.34 + i * 0.085, z + Math.sin(i * 1.25 + geser) * 0.026]), t, warna);

/* `badan`: [warna, tekstur]. `mata`: warna mata dadu, `satu`: warna mata yang sendirian. `hias(mata)`: hiasan satu muka. `bintang`: matanya
   berbentuk bintang. `nyala`: matanya bersinar sendiri. `cincin`: warna pinggiran matanya. `ujung`: [warna rusuk, warna sudut]. */
const KACA = ['#ee6a5a', '#54cf9b', '#ffd65a', '#58b4ee'];
const MUKA = {
  talqeeh: { badan: ['#fffaf0', RUPA.HALUS], mata: '#0a7a52', satu: '#0a7a52', hias: () => bingkai(0.335, 0.022, '#f2b92e') },
  kayu: { badan: ['#c0803f', RUPA.KAYU], mata: '#fff0cf', satu: '#fff0cf', hias: () => [...bingkai(0.35, 0.034, '#7a4520'), ...khatam(0.315, 0.024, '#8d5427')] },
  syai: { badan: ['#c9501a', RUPA.KACA], mata: '#fff3dc', satu: '#fff3dc', hias: (n) => [papan(0.66, 0.66, 0, 0, '#ea7a2a', HIAS, RUPA.KACA), papan(0.66, 0.2, 0, -0.23, '#f7a548', HIAS2, RUPA.KACA), ...bingkai(0.35, 0.03, '#ffd98a', HIAS2), ...[[0.05, 0.06, 0.03], [-0.13, 0.1, 0.022], [0.14, -0.09, 0.018], [-0.07, -0.02, 0.016]].map(([x, z, r]) => piring(r, n % 2 ? z : x, n % 2 ? x : z, '#ffc98a', HIAS2 + 0.0006, 12))] },
  kertas: { badan: ['#fbfaf3', RUPA.HALUS], mata: '#2356d8', satu: '#d8402f', hias: () => [...[-0.29, -0.175, -0.06, 0.055, 0.17, 0.285].map(z => papan(0.74, 0.014, 0, z, '#9cc3ee')), papan(0.34, 0.07, 0.08, 0.112, '#ffe680', HIAS - 0.0008), papan(0.016, 0.74, -0.345, 0, '#ef8f86', HIAS2)] },
  batu: { badan: ['#eec06a', RUPA.ALAM], mata: '#93501a', satu: '#93501a', hias: () => [...[-0.12, 0.12].map(z => papan(0.78, 0.02, 0, z, '#c58f3d')), ...[[-0.14, -0.245], [0.2, -0.245], [0.02, 0], [-0.26, 0], [0.29, 0], [-0.14, 0.245], [0.2, 0.245]].map(([x, z]) => papan(0.02, 0.24, x, z, '#c58f3d'))] },
  marmer: { badan: ['#b4dfcb', RUPA.HALUS], mata: '#0b5a40', satu: '#0b5a40', cincin: '#eab53a', hias: (n) => [...garis(n % 2 ? [[-0.36, -0.12], [-0.2, -0.03], [-0.1, -0.1], [0.08, 0.05], [0.18, 0.02], [0.36, 0.17]] : [[-0.1, -0.36], [-0.03, -0.18], [-0.13, -0.05], [0.04, 0.1], [0.0, 0.22], [0.14, 0.36]], 0.018, '#eefaf3'), ...bingkai(0.35, 0.028, '#eab53a', HIAS2)] },
  lampu: { badan: ['#e8a41f', RUPA.HALUS], mata: '#fffbe8', satu: '#fffbe8', hias: (n) => Array.from({ length: 9 }, (_, i) => { const a = i % 3, b = Math.floor(i / 3); return papan(0.232, 0.232, (a - 1) * 0.262, (b - 1) * 0.262, KACA[(a + b * 2 + n) % 4], HIAS, RUPA.KACA); }) },
  kristal: { badan: ['#2f9fd0', RUPA.KACA], mata: '#f4fdff', satu: '#f4fdff', hias: () => [...[-0.28, -0.14, 0, 0.14, 0.28].flatMap((z, i) => ombak(z, i % 2 ? 0.016 : 0.026, i % 2 ? '#6cc9ec' : '#8fdcf5', i * 1.7)), ...bingkai(0.36, 0.022, '#c9f1fc', HIAS2)] },
  kuningan: { badan: ['#c98c1a', RUPA.EMAS], mata: '#3f1d04', satu: '#3f1d04', hias: () => [...bingkai(0.35, 0.026, '#9a5a0e'), gelang(0.3, 0.325, '#9a5a0e'), ...khatam(0.3, 0.014, '#b06d14'), ...segi(12, 0.268, 0.13).map(([x, z]) => piring(0.017, x, z, '#9a5a0e', HIAS2, 8))] },
  langit: { badan: ['#14307f', RUPA.HALUS], ujung: ['#3a78e0', '#ff9a52'], mata: '#ffe27a', satu: '#ffe27a', bintang: true, nyala: true, hias: (n) => [...Array.from({ length: 13 }, (_, i) => { const a = i * 2.399 + n, r = 0.07 + 0.026 * i; return piring(i % 3 ? 0.008 : 0.013, Math.cos(a) * r, Math.sin(a) * r, '#dbe8ff', HIAS2, 6); })] },
};

const ujungan = (geo, warna) => { const p = geo.attributes.position, w = geo.attributes.color, c = warna.map(x => new Color(x)); for (let i = 0; i < p.count; i++) { const n = [p.getX(i), p.getY(i), p.getZ(i)].filter(v => Math.abs(v) > 0.36).length, x = c[n - 2]; if (x) w.setXYZ(i, x.r, x.g, x.b); } return geo; };

/* Satu dadu: { padat, nyala }. `padat` untuk bahan biasa, `nyala` (atau null) untuk bahan yang bersinar. Sisinya 1, pusatnya di (0, 0, 0). */
export const rakitDadu = (kode) => {
  const M = MUKA[kode] || MUKA.talqeeh, badan = cat(kotakBulat(1, 1, 1, 0.17, M.badan[0]), ...M.badan), padat = [M.ujung ? ujungan(badan, M.ujung) : badan], nyala = [];
  for (const [mata, [x, z]] of Object.entries(HADAP_DADU)) {
    const balik = new Matrix4().makeRotationFromEuler(new Euler(x, 0, z)).invert(), n = +mata, r = n === 1 ? 0.165 : 0.092, warna = n === 1 ? M.satu : M.mata, muka = M.hias(n), titik = [];
    for (const [a, b] of TITIK_DADU[n]) { const p = [a * 0.235, b * 0.235]; if (M.cincin) muka.push(piring(r * 1.2, ...p, M.cincin, MATA - 0.0008)); titik.push(M.bintang ? cat(bintang(r * 1.25, ...p, MATA), warna) : piring(r, ...p, warna, MATA, 26)); }
    (M.nyala ? nyala : padat).push(...titik.map(g => g.applyMatrix4(balik))); padat.push(...muka.map(g => g.applyMatrix4(balik)));
  }
  return { padat: gabung(padat), nyala: nyala.length ? gabung(nyala) : null };
};
