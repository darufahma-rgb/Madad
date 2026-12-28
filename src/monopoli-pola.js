/* Pola khatam (bintang segi delapan) dan siluet kota untuk latar Talqeeh Boardgame dan syahadahnya. Semuanya path SVG, jadi bisa
   dipakai di CSS, SVG, dan kanvas (new Path2D). */
const n1 = (x) => Math.round(x * 10) / 10;

// Bintang bersudut `sudut` di (x, y); `R` jari-jari ujungnya, `r` jari-jari lekuknya.
export const bintang = (x, y, R, r, sudut = 8, putar = 0) => Array.from({ length: sudut * 2 }, (_, i) => { const a = putar + i * Math.PI / sudut, j = i % 2 ? r : R; return `${i ? 'L' : 'M'}${n1(x + Math.cos(a) * j)} ${n1(y + Math.sin(a) * j)}`; }).join('') + 'z';
// Khatam: dua persegi yang bertumpuk. Kalau ditata serapat 2R, ujungnya bersentuhan dan sela di antaranya jadi bentuk silang.
export const khatam = (x, y, R) => bintang(x, y, R, R * 0.7654);

// Satu ubin pola untuk background-image CSS.
export const ubin = (warna, pekat = 1, s = 96) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'><g fill='none' stroke='${warna}' stroke-opacity='${pekat}' stroke-width='3' stroke-linejoin='round'><path d='${khatam(s / 2, s / 2, s / 2 - 1)}'/><path d='${khatam(s / 2, s / 2, s * 0.25)}'/></g><path d='${khatam(s / 2, s / 2, s * 0.13)}' fill='${warna}' fill-opacity='${pekat}'/></svg>`)}")`;

/* Warna turunan: warnanya dikalikan dirinya sendiri, seperti lapisan multiply. Makin besar `k` makin tua, tapi tetap sewarna;
   k negatif lebih muda, untuk lapisan yang nanti dikalikan lagi dengan warna aslinya. */
export const turunan = (hex, k = 1) => `#${[1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return Math.round(255 * c ** (1 + k)).toString(16).padStart(2, '0'); }).join('')}`;

/* ── Siluet kota ── Alasnya di y = 0, tingginya ke atas (y negatif). */
const blok = (x, w, h) => `M${x} 0v${-h}h${w}v${h}z`;
const kubah = (x, w, h) => { const a = x + w * 0.1, l = w * 0.8, t = -h - w * 0.66; return `${blok(x, w, h)}M${n1(a)} ${-h}C${n1(a - l * 0.12)} ${n1(-h - w * 0.36)} ${n1(a + l * 0.32)} ${n1(-h - w * 0.5)} ${n1(a + l / 2)} ${n1(t)}C${n1(a + l * 0.68)} ${n1(-h - w * 0.5)} ${n1(a + l * 1.12)} ${n1(-h - w * 0.36)} ${n1(a + l)} ${-h}z${`M${n1(x + w / 2 - 2)} ${n1(t + 6)}v-22h4v22z`}`; };
const menara = (x, w, h) => { const c = x + w / 2, k = (y, l, t) => `M${n1(c - l / 2)} ${n1(y)}v${-t}h${n1(l)}v${t}z`; return k(0, w, h * 0.5) + k(-h * 0.48, w * 1.5, h * 0.035) + k(-h * 0.5, w * 0.74, h * 0.26) + k(-h * 0.75, w * 1.2, h * 0.03) + k(-h * 0.77, w * 0.46, h * 0.1) + `M${n1(c - w * 0.36)} ${n1(-h * 0.86)}C${n1(c - w * 0.5)} ${n1(-h * 0.93)} ${n1(c - w * 0.1)} ${n1(-h * 0.95)} ${n1(c)} ${n1(-h)}C${n1(c + w * 0.1)} ${n1(-h * 0.95)} ${n1(c + w * 0.5)} ${n1(-h * 0.93)} ${n1(c + w * 0.36)} ${n1(-h * 0.86)}z`; };
const burj = (x, h) => `M${x - 15} 0L${x - 8} ${-h * 0.72}h16L${x + 15} 0zM${x - 8} ${-h * 0.71}L${x - 21} ${-h * 0.8}v${-h * 0.05}h42v${h * 0.05}L${x + 8} ${-h * 0.71}zM${x - 13} ${-h * 0.84}h26v${-h * 0.05}h-26zM${x - 2} ${-h * 0.88}h4v${-h * 0.12}h-4z`;
const limas = (x, w, h) => `M${x} 0L${x + w / 2} ${-h}L${x + w} 0z`;
const suar = (x, h) => `M${x - 17} 0L${x - 11} ${-h * 0.78}h22L${x + 17} 0zM${x - 17} ${-h * 0.78}h34v${-h * 0.05}h-34zM${x - 9} ${-h * 0.82}h18v${-h * 0.1}h-18zM${x - 13} ${-h * 0.91}L${x} ${-h}L${x + 13} ${-h * 0.91}z`;
const kurma = (x, h) => `M${x - 4} 0q6 ${-h * 0.5} 2 ${-h}h5q3 ${h * 0.5} 1 ${h}z${[-1, 1].map(s => [[34, 4], [30, -15], [15, -26]].map(([a, b]) => `M${x} ${-h}q${s * a * 0.55} ${b - 13} ${s * a} ${b + 6}q${s * -a * 0.5} ${-9} ${s * -a} ${-b - 6}z`).join('')).join('')}`;
const flat = (x, tinggi) => tinggi.map((h, i) => blok(x + i * 46, 44, h) + (i % 2 ? blok(x + i * 46 + 8, 12, h + 13) : `M${x + i * 46 + 24} ${-h}v-15h2v15z`)).join('');

// [jauh, dekat], selebar 1600.
const KAIRO = [
  limas(60, 250, 132) + limas(236, 170, 90) + flat(430, [62, 84, 58, 96, 70]) + burj(720, 214) + flat(772, [74, 52, 88, 66]) + kubah(980, 120, 66) + menara(1112, 18, 190) + flat(1160, [80, 60, 92, 70, 56, 84]) + limas(1420, 170, 84),
  flat(-10, [54, 76, 48, 66]) + menara(196, 20, 176) + kubah(222, 128, 52) + menara(356, 20, 176) + flat(404, [58, 40, 70]) + kurma(566, 62) + kurma(604, 48) + flat(830, [44, 66, 52]) + kubah(986, 92, 40) + menara(1084, 16, 134) + flat(1124, [60, 44, 74, 50]) + menara(1330, 20, 164) + kubah(1354, 112, 48) + flat(1486, [66, 48, 58]),
];
export const SILUET = {
  kairo: KAIRO, malam: KAIRO,
  gurun: [limas(120, 330, 178) + limas(380, 240, 128) + limas(980, 400, 210) + limas(1290, 230, 116), `M0 0V-34C160 -78 300 -20 470 -40S800 -74 960 -36S1330 -66 1600 -30V0z${kurma(150, 96)}${kurma(196, 74)}${kurma(716, 92)}${kurma(1180, 100)}${kurma(1226, 78)}${kurma(1262, 90)}`],
  iskandariyah: [flat(60, [70, 92, 60, 84, 104, 66]) + kubah(380, 128, 58) + menara(516, 18, 180) + flat(880, [62, 90, 74, 100, 64]) + menara(1130, 16, 150) + flat(1170, [84, 60, 76, 96]), flat(-10, [46, 60, 40]) + suar(250, 190) + flat(560, [38, 58, 44]) + kurma(740, 70) + kurma(784, 54) + `M1060 0v-52h34v-22h20v22h60v-32h30v32h34v52z` + kurma(1330, 76) + flat(1400, [52, 40, 64, 46])],
};
