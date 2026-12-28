/* Kota yang hidup di sekitar papan Talqeeh Boardgame: tanah, jalan, sungai atau laut, bangunan, dan semua yang bergerak di situ
   (kendaraan, warga, kucing, burung, perahu, kafilah, kunang-kunang). Dipakai monopoli-3d.js. Papannya selebar 16 di tengah; jalan
   lingkarnya di antara 9.9 dan 11.8 dari pusat, trotoarnya sampai 12.4, lalu bangunannya. Kamera melihat dari (+x, +z), jadi yang
   tinggi berdiri di sisi -x dan -z, dan yang rendah di depan. Yang sejenis digambar sekaligus (InstancedMesh). */
import { AdditiveBlending, CanvasTexture, Color, Euler, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, OctahedronGeometry, PlaneGeometry, Quaternion, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import { acak } from './monopoli-letak.js';
import { BANGUN, Rakit } from './monopoli-mainan.js';
import { RUPA } from './monopoli-tekstur.js';
import { lapis } from './monopoli-kilau.js';
import { bahanBangunan } from './monopoli-bangunan.js';

const { sin, cos, abs, PI, floor, max } = Math;

/* ── Tanah ── Satu bidang yang seluruhnya dilukis di kartu grafis, jadi pinggirnya tajam di jarak mana pun. */
export const bahanTanah = (T, malam) => new ShaderMaterial({
  transparent: true, depthWrite: false, toneMapped: false,
  uniforms: {
    uJam: { value: 0 }, uAir: { value: [T.air?.[0] ?? 99, T.air?.[1] ?? 99] }, uKolam: { value: T.kolam || [0, 0, 0, 0] }, uJauh: { value: T.jauh || [25, 38] }, uKabut: { value: new Color().setStyle(T.kabut || '#ffffff', 'srgb-linear') }, uTebal: { value: T.kabut ? 1 : 0 }, uGaya: { value: [T.pasir ? 1 : T.paving ? 2 : 0, T.garis === false ? 0 : 1, T.pantai ? 1 : 0, malam ? 1 : 0] },
    ...Object.fromEntries(['a', 'b', 'jalan', 'trotoar', 'plaza', 'air1', 'air2', 'buih', 'tepian'].map(k => [`w_${k}`, { value: new Color().setStyle(T.warna[k], 'srgb-linear') }])),
  },
  vertexShader: 'varying vec2 p; void main() { vec4 q = modelMatrix * vec4(position, 1.0); p = q.xz; gl_Position = projectionMatrix * viewMatrix * q; }',
  fragmentShader: `varying vec2 p; uniform float uJam, uTebal; uniform vec2 uAir, uJauh; uniform vec3 uKabut; uniform vec4 uKolam, uGaya; uniform vec3 w_a, w_b, w_jalan, w_trotoar, w_plaza, w_air1, w_air2, w_buih, w_tepian;
    float h2(vec2 q) { q = fract(q * vec2(0.1031, 0.1130)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x * 7.13); }
    float bisik(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }
    float kotak(vec2 q, float s, float r) { vec2 d = abs(q) - s + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
    float px; float butir(vec2 q, float s) { return (h2(floor(q * s)) - 0.5) * smoothstep(0.9, 0.3, px * s); } float isi(float d) { return smoothstep(px, -px, d); }
    void main() {
      px = max(length(vec2(dFdx(p.x), dFdy(p.x))), length(vec2(dFdx(p.y), dFdy(p.y)))) * 0.75;
      float n = bisik(p * 0.42) * 0.65 + bisik(p * 1.3 + 7.0) * 0.35, halus = bisik(p * 0.55 + 3.0);
      // Rumput bernada dua, atau pasir beralur angin.
      vec3 w = mix(w_a, w_b, smoothstep(0.5 - px, 0.5 + px, n));
      if (uGaya.x > 1.5) { vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p * 0.62, u = fract(q) - 0.5; float nat = 0.5 - max(abs(u.x), abs(u.y)); w = mix(w_a, w_b, smoothstep(0.42, 0.6, n) * 0.7) * (0.93 + 0.11 * h2(floor(q))) * (1.0 + 0.1 * (bisik(p * 2.3) - 0.5)); { float rP = abs(bisik(p * 0.8 + 17.0) - 0.5); w *= 1.0 - 0.18 * smoothstep(0.012 + px, 0.0, rP) * smoothstep(0.5, 0.65, bisik(p * 0.3 + 4.0)); } w = mix(w, w_tepian, smoothstep(0.02 + px, 0.02, nat) * 0.6); }
      else if (uGaya.x > 0.5) { float alur = abs(fract(p.y * 0.55 + p.x * 0.22 + n * 1.5) - 0.5); w = mix(w, w_tepian, isi((alur - 0.035) * 1.6) * 0.38 * smoothstep(0.3, 0.6, halus)); }
      else { vec2 s = floor(p * 1.15), g = fract(p * 1.15) - 0.5; float r = h2(s), r2 = h2(s + 41.0); vec2 o = g - (vec2(r, r2) - 0.5) * 0.7;
        if (r2 > 0.72) { float t = min(length((o - vec2(0.07, 0.0)) * vec2(2.6, 1.0)), length((o + vec2(0.05, 0.02)) * vec2(2.6, 1.0))) - 0.11; w = mix(w, w * vec3(0.84, 0.9, 0.84), isi(t / 1.15)); }
        else if (r2 < 0.16) { vec3 b = r < 0.35 ? vec3(1.0, 0.97, 0.9) : r < 0.7 ? vec3(1.0, 0.8, 0.25) : vec3(0.98, 0.55, 0.62); float a = atan(o.y, o.x); w = mix(w, b * (1.0 - uGaya.w * 0.55), isi((length(o) - 0.075 - 0.022 * cos(a * 5.0)) / 1.15)); w = mix(w, vec3(1.0, 0.72, 0.18) * (1.0 - uGaya.w * 0.5), isi((length(o) - 0.03) / 1.15)); } }
      w *= 1.0 + 0.09 * butir(p, 9.0) + 0.12 * (bisik(p * vec2(4.6, 1.9) + n * 3.0) - 0.5);
      // Air: makin jauh dari tepi makin tua, dengan buih yang datang dan pergi.
      float goyang = (bisik(p * 0.3 + 20.0) - 0.5) * 0.85, d = max(p.y - uAir.x + goyang, p.x - uAir.y + goyang);
      if (uKolam.z > 0.0) { vec2 k = (p - uKolam.xy) / uKolam.zw; d = max(d, (1.0 - length(k)) * min(uKolam.z, uKolam.w) + goyang * 0.5); }
      float tepi = uGaya.z > 0.5 ? 1.9 : uKolam.z > 0.0 ? 0.7 : 0.34;
      if (d > -tepi - 0.3) {
        w = mix(w, w_tepian, isi(-d - tepi)); if (uGaya.z > 0.5) w = mix(w, w_tepian * 0.9, isi(-d - 0.42 - 0.16 * sin(uJam * 0.9)));
        float ombak = 0.1 * sin(uJam * 0.9) + 0.05 * sin(p.x * 2.0 + p.y * 2.0 + uJam * 1.7), e = d + ombak; vec3 air = mix(w_air1, w_air2, smoothstep(0.2, 5.5, d)); air = mix(air, w_air1, isi(-d) * smoothstep(0.62, 0.64, bisik(p * vec2(0.8, 0.8) + uJam * 0.12)) * 0.5);
        float riak = fract(d * 0.42 - uJam * 0.1 + bisik(p * 0.6) * 0.5), tebal = 0.055 * smoothstep(0.32, 0.6, bisik(p * 0.9 + uJam * 0.08 + 9.0)); air = mix(air, w_buih, smoothstep(tebal + px, tebal, abs(riak - 0.5)) * 0.62 * smoothstep(6.5, 1.0, d) * step(0.01, tebal));
        float kilat = smoothstep(0.86, 0.92, bisik(p * vec2(2.6, 2.6) + vec2(uJam * 0.5, -uJam * 0.35))) * smoothstep(0.45, 0.6, bisik(p * 0.7 - uJam * 0.1)); air = mix(air, vec3(1.0), kilat * 0.6);
        air = mix(air, w_buih, isi(e - 0.17) * 0.95); w = mix(w, air, isi(-e));
      }
      // Trotoar dan jalan yang mengelilingi papannya.
      float luar = kotak(p, 12.4, 2.6), jl = abs(kotak(p, 10.85, 2.0)) - 0.95, dalam = kotak(p, 9.9, 1.05);
      if (luar < px) {
        vec2 u = fract(p * 1.25) - 0.5; float nat = 0.5 - max(abs(u.x), abs(u.y)); vec3 t = dalam < 0.0 ? w_plaza : w_trotoar; vec2 sel = floor(p * 1.25); t *= 0.93 + 0.1 * h2(sel); t *= 1.0 + 0.1 * (bisik(p * 3.1 + 5.0) - 0.5) + 0.07 * butir(p, 14.0); t = mix(t, t * 0.8, smoothstep(0.022 + px, 0.022, nat + 0.05 * (bisik(p * 7.0) - 0.5))); { float rT = abs(bisik(p * 0.9 + 31.0) - 0.5); t *= 1.0 - 0.2 * smoothstep(0.012 + px, 0.0, rT) * smoothstep(0.55, 0.7, bisik(p * 0.35 + 9.0)); }
        w = mix(w, t, isi(luar)); w = mix(w, w_trotoar * 1.06, isi(abs(jl - 0.05) - 0.055));
        vec3 a = w_jalan * (0.9 + 0.2 * bisik(p * 1.7) + 0.2 * butir(p, 17.0)); a = mix(a, a * 0.84, smoothstep(0.66, 0.68, bisik(p * 0.7 + 40.0))); { float rJ = abs(bisik(p * 1.1 + 60.0) - 0.5); a *= 1.0 - 0.3 * smoothstep(0.014 + px, 0.0, rJ) * smoothstep(0.45, 0.6, bisik(p * 0.4)); } float tengah = abs(kotak(p, 10.85, 2.0)), sepanjang = abs(p.x) > abs(p.y) ? p.y : p.x, lurus = isi(abs(sepanjang) - 7.6);
        if (uGaya.y > 0.5) {
          a = mix(a, vec3(1.0, 0.93, 0.72) * (1.0 - uGaya.w * 0.35), isi(tengah - 0.04) * smoothstep(0.24 + px, 0.24, abs(fract(sepanjang * 0.8) - 0.5)) * lurus * step(1.35, abs(sepanjang)));
          a = mix(a, vec3(1.0, 0.98, 0.93) * (1.0 - uGaya.w * 0.35), isi(abs(sepanjang) - 0.95) * smoothstep(0.27 + px, 0.27, abs(fract((abs(p.x) > abs(p.y) ? abs(p.x) : abs(p.y)) * 2.6) - 0.5)) * isi(jl + 0.1));
        } else a = mix(a, a * 0.93, isi(abs(tengah - 0.42) - 0.1));
        w = mix(w, a, isi(jl));
      }
      // Bayangan awan yang lewat pelan.
      w *= 1.0 - 0.13 * smoothstep(0.56, 0.68, bisik(p * 0.13 + vec2(uJam * 0.035, uJam * 0.02)));
      w = mix(w, uKabut, uTebal * smoothstep(uJauh.x * 0.5, uJauh.y, length(p))); gl_FragColor = vec4(w, 1.0 - smoothstep(uJauh.x, uJauh.y, length(p)));
    }`,
});

/* ── Kota ── [bangunan, x, z, putar, besar, ...isian]. Yang tampak paling luas di layar: ujung kiri (-x, +z) dan ujung kanan (+x, -z). */
const pohonan = (daftar, jenis = 'pohon') => daftar.map(([x, z, b = 1], i) => [jenis, x, z, i * 1.3, b, i % 3]);
const KAIRO = [
  ['masjid', -15.7, 5, 0, 1], ['menara', -14.2, 10.6, 0, 0.66], ['toko', -13.5, 0.9, 0, 0.9, '#e0527f', 'x'], ['flat', -14.4, -2.1, 0, 0.95], ['flat', -14.6, -5.1, 0, 0.9, '#f9d9c0', '#ef7a35', 4], ['flat', -14.2, -8, 0, 0.9, '#fbe7a8', '#2f86d1', 3.2], ['flat', -17.6, -1.2, 0, 1, '#ffe3cf', '#e0527f', 4.8], ['flat', -17.8, -5, 0, 1, '#fff1d6', '#0f8a5f', 5.6],
  ['piramida', 5.6, -16.6, 0, 1], ['piramida', 9.9, -15, 0, 0.5], ['toko', 0.9, -13.5, 0, 0.9, '#2f86d1', 'z'], ['flat', -2.2, -14.4, 0, 0.95, '#ffe3cf', '#e0527f', 3.2], ['flat', -5.2, -14.6, 0, 0.9, '#fff1d6', '#0f8a5f', 4], ['flat', -8.2, -14.2, 0, 0.9, '#d9efe0', '#ef7a35', 3.2], ['flat', -1.6, -17.8, 0, 1, '#fbe7a8', '#2f86d1', 4.8],
  ['toko', 13.4, -13.2, 0, 0.8, '#f0a81c', 'z'], ['gerobak', -13.1, 2.9, 0, 0.8, '#ef7a35'], ['gerobak', 3, -13, PI / 2, 0.8, '#e0527f'], ['gerobak', 13.3, 5.2, PI / 2, 0.85, '#2f86d1'], ['kurma', -13.2, 8, 0.4, 0.95], ['kurma', -13.1, 13.4, 1, 1.05], ['kurma', 8, -13.1, 0.2, 0.95], ['kurma', 13.3, -10.4, 1.4, 1.05], ['kurma', -7.4, 13.2, 0, 0.85], ['kurma', -1.6, 13.3, 0.9, 0.8], ['kurma', 4.6, 13.2, 1.7, 0.85],
  ['airmancur', 15.6, -3.2, 0, 1], ['bangku', 13.6, -1.2, PI / 2, 0.9], ['bangku', 13.6, -5.4, PI / 2, 0.9], ['bangku', -4.5, 13.1, 0, 0.9], ['bangku', 1.5, 13.1, 0, 0.9], ...pohonan([[17.8, -6.4, 1.15], [16.2, -8.2], [14.2, -7.6, 0.8], [18.4, -0.4, 1.1], [16.6, 1.9], [14.2, 2.4, 0.85], [17.6, 5], [-16.4, 9.4], [-17.2, 12.4, 1.2], [12.6, -16.4, 1.1], [15.8, -14.6]]), ...pohonan([[13.6, 0.6], [15.2, -6, 0.8], [13.8, 7.4], [-13.4, 6.6, 0.8], [11.2, -13.2, 0.8]], 'semak'),
];
export const KOTA = {
  kairo: KAIRO,
  malam: KAIRO,
  gurun: [
    ['piramida', -16.4, 5.6, 0, 1.05], ['piramida', -15.4, 0.4, 0, 0.68], ['piramida', -17.8, 10.6, 0, 0.6], ['sphinx', -14.4, 9.8, -0.5, 0.82], ['tenda', -14.2, -3, 0, 0.95], ['kuil', 5.4, -14.8, 0, 1], ['obelisk', 1.2, -13.8, 0, 0.9], ['obelisk', 9.4, -13.8, 0, 0.9], ['gunung', -4.6, -18.6, 0, 1], ['gunung', 13.6, -19, 1, 0.8], ['tenda', 13.4, -13.2, 0, 0.95, '#2f86d1'], ['tenda', 15.6, -10.6, 0, 0.8, '#17a06b'],
    ['kurma', -13.4, -6, 0.4, 1], ['kurma', -1.8, -13.6, 0.8, 1], ['kurma', -8.8, 14, 0.2, 1.05], ['kurma', -7.4, 18.6, 1, 1], ['kurma', -1, 13.6, 0.6, 0.9], ['kurma', -0.4, 17, 1.4, 1.1], ['kurma', -9.8, 16.8, 2, 0.85], ['kurma', 13.6, 4.4, 0.4, 0.8], ['tenda', -11.8, 14.8, 0, 0.75, '#ef7a35'], ['unta', -2.6, 13.4, 0.6, 0.6], ['unta', -13, 13.2, 2.4, 0.6], ['gerobak', 13.2, -6.2, PI / 2, 0.8, '#ef7a35'],
    ...pohonan([[-13.4, 2.6], [13.8, -1.6], [17.8, -5], [-6, 13.6, 0.8], [14.2, 8], [11.4, -13.4]], 'batu'), ...pohonan([[-10.6, 13.6], [-2.6, 18, 0.9], [17, 1.6]], 'semak'),
  ],
  iskandariyah: [
    ['qaitbay', -16, 5.4, 0, 0.98], ['mercusuar', -14.2, 10.4, 0, 0.8], ['toko', -13.5, 1.2, 0, 0.9, '#2f86d1', 'x'], ['flat', -14.4, -1.8, 0, 0.95, '#d9efe9', '#ef7a35', 3.2], ['flat', -14.6, -4.8, 0, 0.9, '#fff1d6', '#2f86d1', 4], ['flat', -14.2, -7.8, 0, 0.9, '#ffe3cf', '#e0527f', 3.2], ['flat', -17.6, -2.6, 0, 1, '#fff1d6', '#0f8a5f', 5],
    ['masjid', 6, -16, 0, 0.95, '#fff1d6', '#2f86d1'], ['perpusalex', 0.4, -14.8, 0, 0.8], ['flat', -3.6, -14.4, 0, 0.9, '#d9efe9', '#17a06b', 3.2], ['flat', -6.6, -14.6, 0, 0.9, '#ffe3cf', '#ef7a35', 4], ['toko', 11, -13.5, 0, 0.9, '#e0527f', 'z'],
    ['kurma', -13.1, 8, 0.4, 0.95], ['kurma', 3.2, -13, 0.2, 0.9], ['kurma', 9, -13.1, 1.2, 0.95], ['kurma', -10, 13, 0.7, 0.9], ['kurma', 13, -10, 0, 0.9], ['payung', -6.8, 13.2, 0, 0.8], ['payung', -2.4, 13.3, 0.6, 0.8, '#2f86d1'], ['payung', 2.6, 13.2, 1.2, 0.8, '#ffc531'], ['payung', 13.2, -6.6, 0, 0.8, '#e0527f'], ['payung', 13.3, -1.6, 0.8, 0.8, '#17a06b'], ['payung', 13.2, 3, 0.2, 0.8], ['gerobak', 13.1, -4, PI / 2, 0.75, '#2f86d1'], ['gerobak', -4.6, 13, 0, 0.75, '#ef7a35'],
    ...pohonan([[-13.4, 3.2, 0.8], [-13.6, 12.6], [-17, 11, 1.1]]),
  ],
};
// Layang-layang: [x, tinggi, z, warna].
const LAYANG = { kairo: [[-18.5, 5, 14.5, '#e0527f'], [17.5, 5, 6.5, '#ffbd1c']], iskandariyah: [[-9.5, 5, 17, '#e0527f'], [16.5, 5.2, 5, '#ffbd1c'], [16, 4.6, -7, '#2f86d1']] };
// Bendera segitiga dan fanus yang digantung melintang di atas jalan.
const GANTUNG = [[-1, 3.2], [-1, -4.6], [0, 3.4], [0, -4.4]];

/* ── Yang bergerak ── */
// Titik di jalan lingkar sejauh `L` dari pusat, `u` 0 sampai 1: [x, z, arah x, arah z].
const lingkar = (L, r, u) => {
  const S = 2 * (L - r), B = PI * r / 2, satu = S + B; let s = (((u % 1) + 1) % 1) * 4 * satu; const i = floor(s / satu); s -= i * satu;
  let x, z, dx, dz; if (s < S) { x = L; z = S / 2 - s; dx = 0; dz = -1; } else { const a = (s - S) / r; x = L - r + cos(a) * r; z = -(L - r) - sin(a) * r; dx = -sin(a); dz = -cos(a); }
  for (let n = 0; n < i; n++) { [x, z] = [z, -x]; [dx, dz] = [dz, -dx]; } return [x, z, dx, dz];
};
const BAJU = ['#ffffff', '#fff1d6', '#8fd6b4', '#7fb4ea', '#f4a1bb', '#ffc56b', '#c9e7f2', '#ef9a6a', '#5fb98f', '#f7dfa0'], BULU = ['#f0a04b', '#4a4a52', '#ffffff', '#c9b79c', '#8b8f98'];

const orang = (putri) => {
  const b = new Rakit(), k = new Rakit(), kulit = '#e9a873'; b.rupa = RUPA.TENDA; k.rupa = RUPA.POLOS;
  b.tabung(0.15, 0.25, 0.52, '#ffffff', 0, 0.05, 0, 14).bola(0.155, '#ffffff', 0, 0.57); for (const s of [-1, 1]) b.kotak(0.09, 0.3, 0.1, '#e8e8e8', s * 0.21, 0.26, 0.02, 0.045);
  if (putri) { b.pasang(bulat(0.235, 1.04), '#ffffff', 0, 0.83, -0.02).tabung(0.2, 0.25, 0.14, '#f2f2f2', 0, 0.56, 0, 14); k.pasang(bulat(0.19), kulit, 0, 0.82, 0.07); }
  else { k.pasang(bulat(0.21), kulit, 0, 0.83, 0).tabung(0.185, 0.205, 0.13, '#fff9ec', 0, 0.93, 0, 16); }
  const m = putri ? 0.25 : 0.2; for (const s of [-1, 1]) { k.bola(0.03, '#20302b', s * 0.075, 0.84, m); k.kotak(0.12, 0.06, 0.17, '#5b4030', s * 0.085, 0, 0.05, 0.03); if (!putri) k.bola(0.05, kulit, s * 0.2, 0.82, 0); }
  return [b.jadi(), k.jadi()];
};
function bulat(r, y = 1) { return new Rakit().bola(r, '#ffffff').padat[0].scale(1, y, 1); }
const kucing = () => { const r = new Rakit(); r.rupa = RUPA.BULU; r.kotak(0.2, 0.2, 0.42, '#ffffff', 0, 0.12, 0, 0.09).kotak(0.25, 0.22, 0.22, '#ffffff', 0, 0.26, 0.24, 0.09); for (const s of [-1, 1]) { r.kotak(0.07, 0.1, 0.05, '#ffffff', s * 0.08, 0.44, 0.24, 0.02).bola(0.022, '#20302b', s * 0.06, 0.38, 0.35); for (const z of [-0.14, 0.14]) r.kotak(0.06, 0.15, 0.06, '#f2f2f2', s * 0.06, 0, z, 0.02); } r.di(0, 0.28, -0.2, 0, 1, () => r.kotak(0.055, 0.34, 0.055, '#ffffff', 0, 0, -0.02, 0.025)); return r.jadi(); };
// Sayapnya melengkung ke belakang seperti huruf V, ujungnya abu-abu, supaya dari atas pun terbaca sebagai burung.
const burung = () => { const r = new Rakit(); r.rupa = RUPA.POLOS; r.pasang(bulat(0.1).scale(0.8, 0.75, 1.5), '#ffffff', 0, 0, 0.05).pasang(bulat(0.065), '#ffffff', 0, 0.03, 0.2).kotak(0.05, 0.04, 0.09, '#ef9a3a', 0, 0.005, 0.25, 0.02); for (const s of [-1, 1]) for (const [w, d, x, putar, warna] of [[0.26, 0.15, 0.13, 0.35, '#ffffff'], [0.26, 0.1, 0.33, 0.85, '#aebbb8']]) r.padat.push(new Rakit().pakai(RUPA.POLOS, q => q.kotak(w, 0.03, d, warna, 0, 0, 0, 0.012)).padat[0].rotateY(s * putar).translate(s * x, 0, x > 0.2 ? -0.11 : 0.02).rotateZ(s * 0.4)); return r.jadi(); };
const awan = () => { const r = new Rakit(); r.rupa = RUPA.POLOS; for (const [x, y, z, b] of [[0, 0, 0, 1.25], [1.3, -0.15, 0.2, 0.95], [-1.3, -0.1, -0.1, 1], [0.6, 0.35, -0.5, 0.95], [-0.5, 0.2, 0.6, 0.9], [2.1, -0.35, 0, 0.6], [-2.1, -0.35, 0.1, 0.65]]) r.bola(b, '#ffffff', x, y, z); return r.jadi().scale(1, 0.72, 1); };
const teksBulat = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.45, 'rgba(255,255,255,.62)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };

export class Kehidupan {
  /* `bahan`, `nyala`: bahan dari Kilau. `P`: map di PETA. `lantai`: tinggi tanahnya. `ramai`: 1 lengkap, kurang dari itu untuk HP.
     `model`: bangunan 3D yang sudah dimuat. `alun`: susunan alun-alun di lobi ({ kota, merpati, mobil }), bukan kota di sekitar papan. */
  constructor({ adegan, kilau, bahan, nyala, peta, P, lantai, diam, ramai = 1, model = {}, tajam, alun }) {
    Object.assign(this, { adegan, kilau, bahan, nyala, lantai, diam, malam: !!P.lampu, peta }); this.buang = []; this.kawanan = []; this.gembira = -9; this.sorakN = 0;
    this.m = new Matrix4(); this.p = new Vector3(); this.q = new Quaternion(); this.k = new Vector3(); this.e = new Euler();
    const n = (x) => Math.round(x * ramai), T = P.tanah;
    const tanah = new Mesh(new PlaneGeometry(alun || T.jauh ? 150 : 90, alun || T.jauh ? 150 : 90).rotateX(-PI / 2), this.tanah = bahanTanah(T, this.malam)); tanah.position.y = lantai - 0.01; tanah.renderOrder = -3; adegan.add(tanah); this.buang.push(tanah.geometry, this.tanah);
    this.teks = teksBulat(); this.buang.push(this.teks);
    // Bayangan kecil di kaki semua yang bergerak.
    const gb = new PlaneGeometry(1, 1).rotateX(-PI / 2), mb = new MeshBasicMaterial({ map: this.teks, color: P.bayang, transparent: true, opacity: 0.5, depthWrite: false }); this.bayang = new InstancedMesh(gb, mb, 120); this.bayang.frustumCulled = false; this.bayang.renderOrder = -1; adegan.add(this.bayang); this.buang.push(gb, mb, this.bayang);
    // Kendaraan: jalur dalam dan jalur luar berlawanan arah.
    const jenis = peta === 'gurun' ? [['jip', 3], ['unta', 0]] : [['tramco', 3], ['taksi', 4], ['tuktuk', 2], ...(alun?.mobil || [['bus', 1]])], antre = jenis.flatMap(([j, b]) => Array.from({ length: Math.max(b ? 1 : 0, n(b)) }, () => j)); antre.sort((a, b) => acak(antre.indexOf(a), a.length) - acak(antre.indexOf(b), b.length));
    const jalur = [[], []]; antre.forEach((j, i) => jalur[i % 2].push(j)); this.mobil = jalur.flatMap((d, s) => d.map((j, i) => ({ j, s, u: i / d.length + s * 0.13, fase: i * 2.1 + s })));
    this.jenisMobil = Object.fromEntries([...new Set(antre)].map(j => { const c = antre.filter(x => x === j).length; if (model[j]) { const b = bahanBangunan(kilau, model[j], { tajam }); this.buang.push(b); return [j, [this.banyak(model[j].besar, c, b), null]]; } const r = new Rakit(this.malam); BANGUN[j](r); return [j, [this.banyak(r.jadi(), c), r.nyala.length ? this.banyak(r.jadiNyala(), c, this.nyala) : null]]; }));
    // Warga: yang jalan di trotoar luar, dan yang menonton di pinggir papan.
    this.warga = [];
    for (let i = 0; i < n(26); i++) this.warga.push({ u: acak(i, 21), arah: i % 2 ? 1 : -1, L: 12.02 + acak(i, 22) * 0.24, laju: 0.0068 + acak(i, 23) * 0.005, fase: i * 1.7, besar: 0.92 + acak(i, 24) * 0.2 });
    const TONTON = [-7.2, -6.4, -5.3, -4.1, -3.2, 3, 3.9, 5.1, 6.3, 7]; TONTON.slice(0, max(6, n(10))).forEach((a, i) => { this.warga.push({ x: a, z: 9.12 + acak(i, 31) * 0.4, fase: i * 0.9, besar: 0.95 + acak(i, 32) * 0.2 }, { x: 9.12 + acak(i, 33) * 0.4, z: -a, fase: i * 1.3 + 2, besar: 0.95 + acak(i, 34) * 0.2 }); });
    this.warga.forEach((w, i) => { w.putri = acak(i, 41) > 0.5; }); this.badan = [false, true].map(p => { const [b, k] = orang(p), c = this.warga.filter(w => w.putri === p); const a = this.banyak(b, c.length), d = this.banyak(k, c.length); c.forEach((_, i) => a.setColorAt(i, new Color(BAJU[floor(acak(i, p ? 51 : 52) * BAJU.length)]))); return [a, d]; });
    // Kucing: ada yang duduk, ada yang jalan-jalan.
    this.kucing = [[-8.9, 8.9, 0.8], [8.95, 2.1, 1.2], [2.2, 9.3, 0.3], null, null].slice(0, max(3, n(5))); this.mKucing = this.banyak(kucing(), this.kucing.length); this.kucing.forEach((_, i) => this.mKucing.setColorAt(i, new Color(BULU[i % BULU.length])));
    this.mBurung = this.banyak(burung(), this.nBurung = n(16)); this.nAwan = alun ? 0 : 6; this.mAwan = this.banyak(awan(), this.nAwan);
    // Perahu di sungai atau laut, atau kafilah di gurun.
    this.perahu = P.tanah.perahu || []; if (this.perahu.length) { const r = new Rakit(this.malam); BANGUN.felucca(r); this.mPerahu = this.banyak(r.jadi(), this.perahu.length); }
    if (peta === 'gurun') { const r = new Rakit(); BANGUN.unta(r); this.mUnta = this.banyak(r.jadi(), 5); }
    // Butir yang melayang: kunang-kunang di malam hari, serbuk bunga atau debu di siang hari.
    if (!P.hujan) { const g = new Rakit().bola(0.045, '#ffffff').jadi(), b = this.malam ? nyala : new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }); if (!this.malam) this.buang.push(b); this.mButir = this.banyak(g, n(44), b, this.malam); const W = this.malam ? ['#ffe27a', '#ffd04a', '#c9ffb0'] : peta === 'gurun' ? ['#fff0c9', '#ffe2a4'] : ['#ffffff', '#ffd9e4', '#fff3b8']; for (let i = 0; i < this.mButir.count; i++) this.mButir.setColorAt(i, new Color(W[i % W.length])); }
    // Air mancur, merpati yang makan lalu terbang serentak, dan layang-layang di tepi air.
    this.mancur = (alun?.kota || KOTA[peta]).filter(k => k[0] === 'airmancur'); if (this.mancur.length) { const b = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }); this.buang.push(b); this.mAir = this.banyak(new Rakit().bola(0.085, this.malam ? '#9fd6e6' : '#e6faff').jadi(), this.mancur.length * 30, b); }
    this.merpati = peta === 'gurun' ? [] : (alun?.merpati || [[13.6, 9.6, 0], [-9.6, 13.4, 7]]).flatMap(([x, z, f], k) => Array.from({ length: n(8) }, (_, i) => ({ x: x + (acak(i + k * 9, 91) - 0.5) * 2.2, z: z + (acak(i + k * 9, 92) - 0.5) * 1.8, f, i, arah: acak(i + k * 9, 93) * 6.3 }))); if (this.merpati.length) this.mMerpati = this.banyak(burung(), this.merpati.length);
    this.layang = (LAYANG[peta] || []).map(([x, y, z, w], i) => { const r = new Rakit(); r.rupa = RUPA.TENDA; r.pasang(new OctahedronGeometry(0.72).scale(1, 1.25, 0.12), w).pasang(new OctahedronGeometry(0.4).scale(1, 1.25, 0.24), '#fff6df'); for (let j = 1; j < 5; j++) r.pasang(new OctahedronGeometry(0.13).scale(1.8, 0.8, 0.5), j % 2 ? '#fff6df' : w, Math.sin(j) * 0.16, -0.85 - j * 0.34, 0); r.tabung(0.014, 0.014, 2.1, '#06231a', 0, -2.9, 0, 5); const g = r.jadi(), m = lapis(new Mesh(g, bahan)); adegan.add(m); this.buang.push(g); return { m, x, y, z, f: i * 2.1 }; });
    if (this.malam) this.genangan();
  }

  banyak(geo, n, bahan = this.bahan, pijar) { const m = new InstancedMesh(geo, bahan, max(1, n)); m.frustumCulled = false; m.count = n; m.receiveShadow = false; this.adegan.add(lapis(m, pijar)); this.buang.push(geo, m); this.kawanan.push(m); return m; }
  taruh(m, i, x, y, z, putar, bx = 1, by = bx, bz = bx, rx = 0, rz = 0) { m.setMatrixAt(i, this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, putar, rz, 'YXZ')), this.k.set(bx, by, bz))); }

  // Bangunan dan perabot jalan yang diam: satu benda, ditambah bangunan yang ada modelnya di `foto`. Flat menghadap jalannya.
  static kota(peta, malam, lantai, model, susunan = KOTA[peta]) {
    const r = new Rakit(malam, model); susunan.forEach(([jenis, x, z, putar, besar, ...isi]) => r.di(x, lantai, z, jenis === 'flat' && x < -12 ? PI / 2 : putar, besar, () => r.bangun(jenis, ...isi)));
    for (const [x, z] of LAMPU) r.di(x, lantai, z, 0, 0.82, () => BANGUN.lampu(r));
    if (peta !== 'gurun') for (const [i, [sisi, a]] of GANTUNG.entries()) r.di(sisi ? -10.85 : a, lantai, sisi ? a : -10.85, sisi ? 0 : PI / 2, 1, () => BANGUN.gantungan(r, malam, i));
    return r;
  }
  // Genangan cahaya di bawah lampu jalan.
  genangan() {
    const g = new PlaneGeometry(1, 1).rotateX(-PI / 2), b = new MeshBasicMaterial({ map: this.teks, color: '#ffb648', transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }), m = new InstancedMesh(g, b, LAMPU.length + this.mobil.length); m.frustumCulled = false; m.renderOrder = -1; this.adegan.add(m); this.buang.push(g, b, m); this.sinar = m;
    LAMPU.forEach(([x, z], i) => this.taruh(m, i, x, this.lantai + 0.02, z, 0, 5.4));
  }
  // Penontonnya melompat-lompat; `n`: berapa detik.
  sorak(n = 2) { this.gembira = this.w + n; }

  // `lihat`: titik [x, z] yang ditonton warga, biasanya tokoh yang gilirannya.
  gerak(w, lihat) {
    this.w = w; const { lantai: y0, diam } = this, t = diam ? 4 : w; this.tanah.uniforms.uJam.value = t; if (diam && this.sudah) return; this.sudah = true;
    let nb = 0; const teduh = (x, z, bx, bz = bx, putar = 0) => { if (nb < 120) this.taruh(this.bayang, nb++, x, y0 + 0.025, z, putar, bx, 1, bz); };
    const hitung = {}; let ns = LAMPU.length;
    for (const c of this.mobil) {
      const L = c.s ? 11.32 : 10.38, u = (c.s ? -1 : 1) * (t * 0.0165 + 0.012 * sin(t * 0.45 + c.fase)) + c.u, [x, z, a, b] = lingkar(L, c.s ? 2.5 : 1.5, u), dx = c.s ? -a : a, dz = c.s ? -b : b, putar = Math.atan2(-dz, dx), i = hitung[c.j] = (hitung[c.j] ?? -1) + 1, naik = abs(sin(t * 7 + c.fase)) * 0.035, [m, n] = this.jenisMobil[c.j], goyang = sin(t * 7 + c.fase) * 0.018, k = 0.5;
      this.taruh(m, i, x, y0 + naik, z, putar, k, k * (1 + goyang), k, goyang * 1.2); if (n) this.taruh(n, i, x, y0 + naik, z, putar, k); teduh(x, z, 2.1, 1.15, putar); if (this.sinar) this.taruh(this.sinar, ns++, x + dx * 1.5, y0 + 0.022, z + dz * 1.5, putar, 2.4, 1, 1.5);
    }
    if (this.sinar) this.sinar.instanceMatrix.needsUpdate = true;
    const no = [0, 0], senang = w < this.gembira;
    for (const c of this.warga) {
      let { x, z } = c, putar, loncat, rz = 0;
      if (x == null) { const [a, b, dx, dz] = lingkar(c.L, 3, c.u + c.arah * c.laju * t); x = a; z = b; putar = Math.atan2(dx * c.arah, dz * c.arah); const l = t * 7.5 + c.fase; loncat = abs(sin(l)) * 0.06; rz = sin(l) * 0.1; }
      else { putar = lihat ? Math.atan2(lihat[0] - x, lihat[1] - z) : PI; const l = t * (senang ? 8.5 : 1.8) + c.fase; loncat = senang ? abs(sin(l)) * 0.34 : abs(sin(l)) * 0.02; rz = senang ? sin(l) * 0.12 : sin(l * 0.6) * 0.05; }
      const j = c.putri ? 1 : 0, i = no[j]++, s = c.besar, g = 1 + (loncat < 0.03 ? 0.05 : -0.03); this.badan[j].forEach(m => this.taruh(m, i, x, y0 + loncat, z, putar, s * g, s / g, s * g, 0, rz)); teduh(x, z, 0.72 - loncat * 0.5);
    }
    this.kucing.forEach((c, i) => { if (c) { this.taruh(this.mKucing, i, c[0], y0, c[1], c[2] + sin(t * 0.5 + i) * 0.35, 1.15, 1.15 + sin(t * 2.2 + i) * 0.03); teduh(c[0], c[1], 0.7); return; } const L = 12.55, u = i * 0.37 + (t * 0.004 + max(0, sin(t * 0.25 + i)) * 0.004) * (i % 2 ? 1 : -1), [x, z, dx, dz] = lingkar(L, 3.2, u), s = i % 2 ? 1 : -1; this.taruh(this.mKucing, i, x, y0 + abs(sin(t * 9 + i)) * 0.03, z, Math.atan2(dx * s, dz * s), 1.15); teduh(x, z, 0.7); });
    // Dua kawanan burung yang berputar, sayapnya mengepak lalu melayang.
    for (let i = 0; i < this.nBurung; i++) { const r = i % 2, a = t * (r ? 0.2 : -0.16) + (i >> 1) * 0.13 + r * 2 + acak(i, 61) * 0.12, R = 12.5 + acak(i, 62) * 2.6 + r * 2, x = cos(a) * R - 6, z = sin(a) * R - 6, kepak = sin(t * 13 + i * 1.9) * (sin(t * 0.7 + i) > -0.3 ? 1 : 0.25) * 1.2 + 0.25, s = r ? -1 : 1; this.taruh(this.mBurung, i, x, 3.4 + acak(i, 63) * 1.6 + sin(t * 0.9 + i) * 0.3, z, Math.atan2(sin(a) * s, -cos(a) * s), 0.95, kepak, 0.95, 0, 0.3 * s); }
    for (let i = 0; i < this.nAwan; i++) { const a = i * PI / 3 + 0.3 + t * 0.006, R = 25 + acak(i, 71) * 3, k = 0.9 + acak(i, 72) * 0.5; this.taruh(this.mAwan, i, cos(a) * R, 3.6 + sin(t * 0.3 + i) * 0.25, sin(a) * R, i, k); }
    this.perahu.forEach(([sisi, jalur, laju, geser], i) => { const u = (((t * laju + geser) % 1) + 1) % 1, a = (u - 0.5) * 46, x = sisi ? jalur : a, z = sisi ? -a : jalur, b = sin(t * 1.6 + i * 2); this.taruh(this.mPerahu, i, x, y0 - 0.1 + b * 0.05, z, sisi ? PI / 2 : 0, 0.92, 0.92, 0.92, b * 0.05, sin(t * 1.2 + i) * 0.05); teduh(x, z, sisi ? 1.6 : 3.4, sisi ? 3.4 : 1.6); });
    if (this.mUnta) for (let i = 0; i < 5; i++) { const u = ((t * 0.011 + i * 0.062) % 1), z = 20 - u * 42, x = 15.4 + sin(z * 0.25) * 1.1, l = t * 4 + i; this.taruh(this.mUnta, i, x, y0 + abs(sin(l)) * 0.05, z, PI / 2, 0.68, 0.68, 0.68, 0, sin(l) * 0.05); teduh(x, z, 1, 1.9); }
    if (this.mButir) for (let i = 0; i < this.mButir.count; i++) { const f = i * 2.4, a = acak(i, 81) * 40 - 20 + sin(t * 0.3 + f) * 1.4 + (this.malam ? 0 : t * 0.25), x = ((a + 20) % 40 + 40) % 40 - 20, z = acak(i, 82) * 40 - 20 + cos(t * 0.26 + f) * 1.4, y = 0.4 + acak(i, 83) * 2.6 + sin(t * 0.7 + f) * 0.4, s = this.malam ? 0.45 + 0.75 * max(0, sin(t * 1.4 + f * 3)) : 0.9; this.taruh(this.mButir, i, x, y, z, 0, s); }
    if (this.mAir) this.mancur.forEach(([, x, z], k) => { for (let i = 0; i < 30; i++) { const u = (t * 0.95 + i / 30 + acak(i, 95) * 0.03) % 1, a = i * 2.4, r = 0.08 + u * (i % 3 ? 1.1 : 0.55); this.taruh(this.mAir, k * 30 + i, x + cos(a) * r, y0 + 1.5 + (i % 3 ? 1.9 : 2.7) * u - 3.1 * u * u, z + sin(a) * r, 0, 1.1 - u * 0.4); } });
    this.merpati.forEach((c, i) => {
      const u = (t + c.f) % 15 - 10.5 - c.i * 0.07, l = u > 0 ? Math.min(1, u / 3.6) : 0;   // 10 detik di tanah, lalu satu putaran terbang
      if (!l || l >= 1) { const s = t * 0.6 + c.arah, x = c.x + sin(s) * 0.3, z = c.z + cos(s * 0.8) * 0.3; this.taruh(this.mMerpati, i, x, y0 + 0.12 + max(0, sin(t * 9 + c.i * 2)) * 0.03, z, s * 1.4, 0.42, 0.5, 1, max(0, sin(t * 5 + c.i * 1.7)) * 0.7); teduh(x, z, 0.4); return; }
      const a = l * PI * 2, R = sin(l * PI) * 3.4, x = c.x + sin(a) * R, z = c.z - (1 - cos(a)) * R * 0.5; this.taruh(this.mMerpati, i, x, y0 + 0.15 + sin(l * PI) * 3.6, z, a + PI / 2, 0.85, sin(t * 24 + c.i) * 1.3 + 0.2, 0.85); teduh(x, z, 0.45);
    });
    this.layang.forEach(({ m, x, y, z, f }) => { const a = t * 0.8 + f; m.position.set(x + sin(a) * 0.9, y + sin(a * 1.7) * 0.5, z + cos(a * 0.7) * 0.6); m.rotation.set(-0.35, PI / 4 + sin(a * 0.9) * 0.3, sin(a * 1.3) * 0.32); });
    this.bayang.count = nb; this.bayang.instanceMatrix.needsUpdate = true; this.kawanan.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }
  dispose() { this.buang.forEach(x => x.dispose()); }
}
export const LAMPU = [[-12.15, 8.4], [-12.15, 2], [-12.15, -6.4], [8.4, -12.15], [2, -12.15], [-6.4, -12.15], [-8.6, 12.15], [0.4, 12.15], [7.6, 12.15], [12.15, 7.6], [12.15, 0.4], [12.15, -8.6]];
