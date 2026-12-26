/* Papan 3D Monopoli Imtihan: Kairo dari balok-balok kecil. Dimuat hanya saat bermain (import() di monopoli-art.jsx),
   jadi three.js tidak membebani halaman lain. Bentuk bangunannya di monopoli-bangunan.js, hitungannya di monopoli-voxel.js.
   Satuan: satu petak lebarnya 2. Kamera selalu melihat dari pojok Mulai (+x, +z). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Color, HemisphereLight, DirectionalLight, BufferGeometry, Float32BufferAttribute, Mesh, Group,
  MeshLambertMaterial, MeshBasicMaterial, PlaneGeometry, CircleGeometry, CylinderGeometry, CanvasTexture, Sprite, SpriteMaterial, Vector3, Box3,
  SRGBColorSpace, LinearMipmapLinearFilter, PCFShadowMap, DoubleSide, Raycaster, Plane, Vector2,
} from 'three';
import { Voxel, acak, gembul, jala, letak3d, dalamPetak, petakDi3d, SISI } from './monopoli-voxel.js';
import * as B from './monopoli-bangunan.js';
import { PETAK } from './monopoli.js';

const HURUF = '"Lilita One", "DM Sans", system-ui, sans-serif';
const TINTA = '#12384a', EMAS = '#ffc322', LAUT = '#1fb4d6';
const JEDA = Math.PI / 4;   // menghadap kamera

/* ── Merakit geometri ── */
const TEDUH = [0.5, 0.7, 0.87, 1];
class Rakit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.vok = []; this.idx = []; this.c = new Color(); }
  tambah(v, { x = 0, y = 0, z = 0, putar = 0, skala = 0.05, lantai = true } = {}) {
    const cos = Math.cos(putar), sin = Math.sin(putar);
    for (const s of jala(v, { lantai })) {
      const awal = this.pos.length / 3; this.c.set(s.warna);
      s.titik.forEach(([a, b, d], i) => {
        const t = TEDUH[s.ao[i]];
        this.pos.push(x + (a * cos + d * sin) * skala, y + b * skala, z + (d * cos - a * sin) * skala);
        this.nor.push(s.nor[0] * cos + s.nor[2] * sin, s.nor[1], s.nor[2] * cos - s.nor[0] * sin);
        this.col.push(this.c.r * t, this.c.g * t, this.c.b * (t * 0.92 + 0.08)); this.vok.push(...s.kotak[i]);
      });
      // Diagonal dipilih supaya bayangan sudutnya tidak patah.
      const g = s.ao[0] + s.ao[2] >= s.ao[1] + s.ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]; g.forEach(n => this.idx.push(awal + n));
    }
    return this;
  }
  jadi() {
    const g = new BufferGeometry();
    for (const [n, a] of [['position', this.pos], ['normal', this.nor], ['color', this.col], ['vok', this.vok]]) g.setAttribute(n, new Float32BufferAttribute(a, 3));
    g.setIndex(this.idx); return g;
  }
}

/* ── Bahan ── */
// Tiap balok kelihatan: tepinya sedikit gelap dan warnanya sedikit beda dari tetangganya. Hilang sendiri kalau baloknya terlalu kecil di layar.
const bahanBalok = () => {
  const m = new MeshLambertMaterial({ vertexColors: true, shadowSide: DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 vok; varying vec3 vVok;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVok = vok;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVok;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 lebarPx = fwidth(vVok.xy), sisiB = min(fract(vVok.xy), 1.0 - fract(vVok.xy));
      float jelas = 1.0 - smoothstep(0.14, 0.42, max(lebarPx.x, lebarPx.y));
      vec2 tepiB = smoothstep(vec2(0.0), max(lebarPx * 1.2, vec2(0.07)), sisiB);
      float bedaB = fract(sin(dot(floor(vVok.xy + 0.001) + floor(vVok.z + 0.5) * 7.3, vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor.rgb *= mix(1.0, mix(0.84, 1.0, min(tepiB.x, tepiB.y)) * (0.965 + bedaB * 0.07), jelas);`);
  };
  return m;
};
// Air dengan garis pantulan cahaya yang bergerak. `pantai`: laut di sekeliling papan lengkap dengan pasir dan buih.
const bahanAir = (waktu, pantai) => {
  const m = new MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWaktu = waktu;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDunia;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = (modelMatrix * vec4(transformed, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uWaktu; varying vec2 vDunia;
      float acakA(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bisik(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acakA(i), acakA(i + vec2(1, 0)), f.x), mix(acakA(i + vec2(0, 1)), acakA(i + vec2(1, 1)), f.x), f.y); }
      float jaring(vec2 p, float t) { vec2 q = p + vec2(bisik(p * 0.7 + t * 0.25), bisik(p * 0.7 - t * 0.22 + 9.0)) * 1.5; float a = abs(bisik(q + t * 0.12) - 0.5), b = abs(bisik(q * 1.7 - t * 0.16 + 4.0) - 0.5); return smoothstep(0.075, 0.0, a) * 0.75 + smoothstep(0.05, 0.0, b) * 0.35; }
      vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }`).replace('#include <map_fragment>', pantai ? `
      float sud = atan(vDunia.y, vDunia.x);
      float r = 10.0 * pow(pow(abs(vDunia.x) / 10.0, 9.0) + pow(abs(vDunia.y) / 10.0, 9.0), 1.0 / 9.0) - 10.35 - 0.45 * sin(sud * 5.0 + 1.0) - 0.3 * sin(sud * 9.0 + 2.0) - 0.5 * bisik(vDunia * 0.8);
      float ombak = sin(uWaktu * 0.8 + sud * 3.0) * 0.16;
      vec3 pasir = srgb(vec3(1.0, 0.905, 0.69)) * (0.93 + 0.1 * bisik(vDunia * 14.0) + 0.05 * bisik(vDunia * 2.5)) * (1.0 - 0.16 * smoothstep(-0.55, 0.05, r - ombak));
      vec3 air = mix(srgb(vec3(0.55, 0.95, 0.92)), srgb(vec3(0.16, 0.82, 0.86)), smoothstep(0.0, 1.9, r)); air = mix(air, srgb(vec3(0.04, 0.68, 0.84)), smoothstep(1.4, 7.0, r)); air *= 0.95 + 0.1 * bisik(vDunia * 0.35 + uWaktu * 0.04);
      air += jaring(vDunia * 0.95, uWaktu) * mix(0.3, 0.075, smoothstep(0.4, 5.5, r));
      float buih = smoothstep(0.16, 0.04, abs(r - 0.1 - ombak)) + 0.7 * smoothstep(0.09, 0.02, abs(r - 0.75 - ombak * 1.6 - 0.25 * bisik(vDunia * 1.6))) * step(0.35, bisik(vDunia * 2.1 + uWaktu * 0.1));
      diffuseColor.rgb = mix(mix(pasir, air, smoothstep(0.02, 0.08, r - ombak)), vec3(1.0), clamp(buih, 0.0, 1.0));` : `
      diffuseColor.rgb = srgb(vec3(0.17, 0.7, 0.9)) + jaring(vDunia * 2.3 + vec2(uWaktu * 0.12, 0.0), uWaktu) * 0.34;`);
  };
  m.customProgramCacheKey = () => (pantai ? 'laut' : 'nil');
  return m;
};

/* ── Tokoh ── */
const boneka = (tokoh) => gembul(tokoh.baris, tokoh.warna, {
  samping: { e: tokoh.warna.s, m: tokoh.warna.s },
  belakang: (c, y) => (y < 13 && 'seSmd'.includes(c) ? tokoh.warna.v || tokoh.warna.k : null),
});

/* ── Gambar datar ── */
const kanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tekstur = (c) => { const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; x.minFilter = LinearMipmapLinearFilter; return x; };
const DASAR = { mulai: ['#4fe09a', '#25c07a'], kartu: ['#9be0ff', '#62c4f7'], kejutan: ['#ffb3d6', '#ff86bd'], kitab: ['#ffe48a', '#ffcd45'], ahwah: ['#ffc896', '#ffa663'], syuun: ['#ffb0a4', '#ff8778'] };
const CERAH = { azhar: ['#ff9a4d', '#f9771f'], nasr: ['#58b6ff', '#2590f0'], kairo: ['#ff79b8', '#f5478f'], nil: ['#ffd23e', '#f7ae0c'], kampus: ['#3bd895', '#10b56b'] };
const NIL = [[1.0, -4.42], [1.05, -2.3], [1.9, -1.15], [4.42, -1.05]];
const diNil = (t) => { const a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; return [0, 1].map(i => a * NIL[0][i] + b * NIL[1][i] + c * NIL[2][i] + d * NIL[3][i]); };

/* Letak bangunan kota: [bentuk, x, z, skala, putar]. Di luar ±4.4 ada jalan raya, jadi semuanya di dalamnya. */
const kota = () => [
  [B.masjidAzhar(), -0.78, 0.55, 0.0455], [B.piramida(44), 3.1, -3.25, 0.05], [B.piramida(24), 3.75, -1.98, 0.043], [B.sphinx(), 2.35, -2.35, 0.021], [B.unta(), 1.95, -3.5, 0.022, 0.5], [B.unta(), 2.05, -4.05, 0.02, 0.9],
  [B.menaraKairo(), -0.1, -3.6, 0.045], [B.benteng(), -2.75, -3.4, 0.041], [B.museum(), -1.25, -1.98, 0.034], [B.kampus(), 3.3, 0.62, 0.038],
  ...B.FLAT.map((f, i) => [B.flat(...f), [-3.75, -3.75, -2.6, -3.75][i], [3.72, 2.68, 3.8, 1.62][i], 0.043]),
  ...['#ff5a4e', '#2f9bf0', '#17b56f'].map((w, i) => [B.lapak(w), -1.35 + i * 1.2, 3.72, 0.042]),
  ...[[1.62, 2.55, 13], [-2.85, 2.95, 15], [2.15, 0.05, 12], [0.3, -2.45, 13], [4.1, -0.1, 11], [-1.95, 3.05, 12], [-2.6, -0.95, 13], [1.6, 1.35, 11]].map(([x, z, h]) => [B.kurma(h), x, z, 0.043]),
  ...[[-4.05, -2.25, 1], [-3.2, -2.15, 0], [-4.1, -0.15, 1], [-3.05, -0.2, 0], [-4.2, -1.3, 0], [-3.1, 0.75, 0]].map(([x, z, b]) => [B.pohon(b), x, z, 0.043]),
  ...[[-3.5, 0.3, '#ff7aa9'], [-2.85, -1.6, '#ffd23e'], [4.2, 1.2, '#ff7aa9'], [2.3, 1.45, '#ffffff'], [-0.45, 2.75, '#ffd23e'], [1.55, 0.7, '#ff7aa9'], [0.55, -1.55, '#ffffff']].map(([x, z, w]) => [B.semak(w), x, z, 0.03]),
  ...[[4.32, 4.32], [-4.32, 4.32], [4.32, -4.32], [-4.32, -4.32], [0, 4.32], [4.32, 0.3], [-4.32, 0.6], [-1.4, -4.32]].map(([x, z]) => [B.lampu(), x, z, 0.03]),
];

const gambarPapan = (N, t, ikon, denah) => {
  const k = N / SISI, [c, g] = kanvas(N), m = (u) => (u + SISI / 2) * k;
  const bulat = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x * k, y * k, w * k, h * k, r * k); g.fill(); };
  const naik = (y0, y1, [a, b]) => { const x = g.createLinearGradient(0, y0 * k, 0, y1 * k); x.addColorStop(0, a); x.addColorStop(1, b); return x; };
  g.fillStyle = '#eed3a0'; g.fillRect(0, 0, N, N);
  // Pelataran kota: ubin batu yang warnanya sedikit beda-beda.
  g.save(); g.beginPath(); g.roundRect(m(-5), m(-5), 10 * k, 10 * k, 0.3 * k); g.clip(); g.fillStyle = '#e6c88f'; g.fillRect(m(-5), m(-5), 10 * k, 10 * k);
  const batu = ['#ffe9ba', '#ffe3ab', '#fbdda2', '#ffedc6', '#fde5b3'], u = 0.25;
  for (let j = 0; j < 40; j++) for (let i = -1; i < 40; i++) { g.fillStyle = batu[Math.floor(acak(i, j) * 5)]; g.beginPath(); g.roundRect(m(-5 + i * u + (j % 2) * u / 2) + 0.012 * k, m(-5 + j * u) + 0.012 * k, (u - 0.024) * k, (u - 0.024) * k, 0.03 * k); g.fill(); }
  // Rumput: tepi sungai, taman, dan kampus.
  const rumput = (jalur, luas) => { g.save(); g.fillStyle = '#7ccf63'; jalur(); luas ? (g.lineWidth = luas * k, g.strokeStyle = '#dcbf83', g.stroke(), g.lineWidth = (luas - 0.1) * k, g.strokeStyle = '#7ccf63', g.stroke()) : (g.lineWidth = 0.1 * k, g.strokeStyle = '#dcbf83', g.stroke(), g.fill()); g.restore(); };
  const alur = () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = diNil(-0.12 + i / 40 * 1.24); i ? g.lineTo(m(x), m(y)) : g.moveTo(m(x), m(y)); } };
  const elips = (x, y, a, b) => () => { g.beginPath(); g.ellipse(m(x), m(y), a * k, b * k, 0, 0, 7); };
  rumput(alur, 1.95); rumput(elips(-3.6, -1.15, 1.05, 1.5)); rumput(() => { g.beginPath(); g.roundRect(m(2.15), m(-0.35), 2.2 * k, 2.15 * k, 0.25 * k); });
  // Helai rumput dan bunga kecil di atas semua yang hijau.
  for (let i = 0; i < 5200; i++) {
    const x = -4.4 + acak(i, 1) * 8.8, y = -4.4 + acak(i, 2) * 8.8; let hijau = ((x + 3.6) / 1) ** 2 + ((y + 1.15) / 1.45) ** 2 < 1 || (x > 2.2 && x < 4.3 && y > -0.3 && y < 1.75);
    if (!hijau) for (let n = 0; n <= 14 && !hijau; n++) { const [a, b] = diNil(n / 14); hijau = Math.hypot(x - a, y - b) < 0.86; }
    if (!hijau) continue; const w = acak(i, 3); g.fillStyle = w > 0.97 ? '#ff8fbd' : w > 0.94 ? '#fff3a8' : w > 0.45 ? '#95de78' : '#62b950'; w > 0.94 ? (g.beginPath(), g.arc(m(x), m(y), 0.022 * k, 0, 7), g.fill()) : g.fillRect(m(x), m(y), 0.014 * k, (0.035 + acak(i, 4) * 0.04) * k);
  }
  elips(-3.45, -1.0, 0.44, 0.6)(); g.fillStyle = '#e8cf97'; g.fill(); elips(-3.45, -1.0, 0.38, 0.54)(); g.fillStyle = '#49c4ea'; g.fill(); elips(-3.52, -1.12, 0.2, 0.26)(); g.fillStyle = '#7ddcf5'; g.fill();
  for (const [w, s] of [[1.42, '#d9b878'], [1.36, '#ffedc4'], [1.26, '#2ca9d2']]) { alur(); g.lineWidth = w * k; g.strokeStyle = s; g.stroke(); }
  // Jalan raya mengelilingi kota: trotoar, aspal, garis, dan zebra cross.
  const cincin = (r, w, s, garis) => { g.beginPath(); g.roundRect(m(-r), m(-r), 2 * r * k, 2 * r * k, 0.35 * k); g.lineWidth = w * k; g.strokeStyle = s; g.setLineDash((garis || []).map(x => x * k)); g.stroke(); g.setLineDash([]); };
  cincin(4.73, 0.66, '#cfa968'); cincin(4.73, 0.62, '#fff1cf'); cincin(4.73, 0.5, '#4b5f73'); cincin(4.73, 0.46, '#566c82'); cincin(4.73, 0.025, '#ffffff', [0.16, 0.14]);
  for (let i = 0; i < 2600; i++) { const s = acak(i, 7) * 4, a = -4.9 + (s % 1) * 9.8, b = 4.52 + acak(i, 8) * 0.42, [x, y] = [[a, b], [a, -b], [b, a], [-b, a]][Math.floor(s)]; g.fillStyle = acak(i, 9) > 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(20,30,45,.13)'; g.fillRect(m(x), m(y), 0.02 * k, 0.02 * k); }
  g.fillStyle = '#ffffff'; for (const p of [-2.1, 2.9]) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { g.fillRect(m(p + i * 0.1), m(s * 4.73 - 0.22), 0.055 * k, 0.44 * k); g.fillRect(m(s * 4.73 - 0.22), m(p + i * 0.1), 0.44 * k, 0.055 * k); }
  // Bayangan lembut di kaki tiap bangunan.
  g.shadowColor = 'rgba(122,74,20,.5)'; g.fillStyle = '#000'; for (const [v, x, z, s, putar = 0] of denah) { const w = v.nx * s, d = v.nz * s, kecil = w < 0.9 && v.ny > v.nx * 0.55; g.shadowBlur = (kecil ? 0.1 : 0.2) * k; g.shadowOffsetX = N * 3; g.save(); g.translate(m(x) - N * 3, m(z)); g.rotate(-putar); const f = kecil ? 0.45 : 0.98; g.fillRect(-w * f / 2 * k, -d * f / 2 * k, w * f * k, d * f * k); g.restore(); }
  g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = 0; g.restore();
  // Nama permainan di alun-alun depan, dibaca mendatar dari arah kamera.
  g.save(); g.translate(m(2.98), m(2.98)); g.rotate(-Math.PI / 4); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const [teks, y, w] of [['MONOPOLI', -0.33, ['#ffffff', '#e2f6ff']], ['IMTIHAN', 0.36, ['#ffe47a', '#ffbd1f']]]) { g.font = `400 ${0.76 * k}px ${HURUF}`; g.lineWidth = 0.23 * k; g.strokeStyle = '#075f42'; g.strokeText(teks, 0, (y + 0.09) * k); g.strokeStyle = '#0c9a68'; g.strokeText(teks, 0, y * k); g.fillStyle = naik(y - 0.3, y + 0.3, w); g.fillText(teks, 0, y * k); }
  g.restore();
  // Petak.
  PETAK.forEach((p, i) => {
    const q = letak3d(i), w = q.pojok ? 3 : 2;
    g.save(); g.translate(m(q.x), m(q.z)); if (!q.pojok && q.samping) g.rotate(-Math.PI / 2);
    g.fillStyle = '#c99c58'; bulat(-w / 2 + 0.04, -1.46, w - 0.08, 2.94, 0.17); g.fillStyle = '#ffffff'; bulat(-w / 2 + 0.04, -1.46, w - 0.08, 2.88, 0.17);
    g.fillStyle = naik(-1.4, 1.4, DASAR[p.jenis] || ['#ffffff', '#f3f8fa']); bulat(-w / 2 + 0.09, -1.41, w - 0.18, 2.77, 0.13);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tulis = (teks, y, besar, lebar, tebal) => { let z = besar; do { g.font = `400 ${z * k}px ${HURUF}`; z *= 0.95; } while (g.measureText(teks).width > lebar * k); if (tebal) { g.lineJoin = 'round'; g.lineWidth = tebal * k; g.strokeStyle = '#ffffff'; g.strokeText(teks, 0, y * k); } g.fillText(teks, 0, y * k); };
    const nama = t(p.nama).toUpperCase(), kata = nama.split(' ');
    if (q.pojok) {
      g.save(); g.beginPath(); g.roundRect(-1.41 * k, -1.41 * k, 2.82 * k, 2.77 * k, 0.13 * k); g.clip(); g.fillStyle = 'rgba(255,255,255,.22)'; for (let n = 0; n < 16; n += 2) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 3 * k, n * Math.PI / 8, (n + 1) * Math.PI / 8); g.fill(); } g.restore();
      g.rotate(-Math.PI / 4); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(0, -0.3 * k, 1.05 * k, 0, 7); g.fill(); g.fillStyle = TINTA; tulis(nama, 1.08, 0.5, 1.95, 0.13);
    } else {
      const jauh = !q.depan;   // sisi dekat kamera: pita di atas; sisi jauh: pita di bawah
      if (p.kawasan) {
        const y = jauh ? 0.74 : -1.41, sudut = (jauh ? [0, 0, 0.13, 0.13] : [0.13, 0.13, 0, 0]).map(x => x * k); g.fillStyle = naik(y, y + 0.62, CERAH[p.kawasan]); g.beginPath(); g.roundRect(-0.91 * k, y * k, 1.82 * k, 0.62 * k, sudut); g.fill();
        g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 0.02 * k; for (let n = -3; n <= 3; n++) for (const r of [0, Math.PI / 4]) { g.save(); g.translate(n * 0.36 * k, (y + 0.31) * k); g.rotate(r); g.strokeRect(-0.12 * k, -0.12 * k, 0.24 * k, 0.24 * k); g.restore(); } g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-0.91 * k, y * k, 1.82 * k, 0.05 * k); g.restore();
        const gb = ikon[i], s = 1.32; g.fillStyle = `${CERAH[p.kawasan][0]}38`; g.beginPath(); g.arc(0, (jauh ? -0.72 : -0.13) * k, 0.62 * k, 0, 7); g.fill(); g.drawImage(gb, -s / 2 * k, ((jauh ? -0.75 : -0.16) - s / 2) * k, s * k, s * k);
      }
      g.fillStyle = TINTA; const y = p.kawasan ? (jauh ? 0.06 : 0.7) : (jauh ? 0.85 : 0.95);
      if (kata.length > 1) { tulis(kata[0], y - 0.13, 0.29, 1.74, 0.08); tulis(kata.slice(1).join(' '), y + 0.13, 0.29, 1.74, 0.08); } else tulis(nama, y, 0.35, 1.74, 0.08);
      if (p.kawasan) { g.font = `400 ${0.34 * k}px ${HURUF}`; g.fillStyle = '#07875a'; tulis(`${p.harga} LE`, y + 0.45, 0.32, 1.5); }
    }
    g.restore();
  });
  return tekstur(c);
};
const gambarLabel = (teks, { latar = '#ffffff', huruf = TINTA, garis = TINTA, polos } = {}) => {
  const [c, g] = kanvas(512, 256); g.scale(2, 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let z = 86; do { g.font = `400 ${z}px ${HURUF}`; z -= 4; } while (g.measureText(teks).width > 200);
  if (!polos) {
    const w = Math.max(104, g.measureText(teks).width + 52); g.fillStyle = garis; g.beginPath(); g.roundRect(128 - w / 2 - 7, 7, w + 14, 118, 44); g.fill(); g.fillStyle = latar; g.beginPath(); g.roundRect(128 - w / 2, 14, w, 98, 38); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.roundRect(128 - w / 2 + 16, 20, w - 32, 12, 6); g.fill();
  } else { g.lineWidth = 20; g.strokeStyle = '#ffffff'; g.strokeText(teks, 128, 68); }
  g.fillStyle = huruf; g.fillText(teks, 128, 68);
  return tekstur(c);
};

const luwes = (a, b, laju, dt) => a + (b - a) * (1 - Math.exp(-laju * dt));
const gelapkan = (w, n = 0.5) => `#${new Color(w).multiplyScalar(n).getHexString()}`;
const SELA = { 1: [[0, 0.1]], 2: [[-0.46, 0.1], [0.46, 0.1]], 3: [[-0.52, -0.2], [0, 0.45], [0.52, -0.2]], 4: [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.5], [0.5, 0.5]] };

export class Dunia {
  constructor(el, { tokoh, warna, warga = [], t = x => x, diam = false }) {
    this.el = el; this.diam = diam; this.warna = warna; this.buang = []; this.waktu = 0; this.uWaktu = { value: 3 };
    const r = this.r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: 'high-performance' }), lebar = window.innerWidth > 760;
    this.mutu = Math.min(window.devicePixelRatio || 1, lebar ? 2 : 2.5);
    r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.bahan = bahanBalok(); this.adegan = new Scene(); this.adegan.background = new Color(LAUT); this.kamera = new PerspectiveCamera(30, 1, 1, 200);
    this.wajah = tokoh.map(x => this.cetak(boneka(x), 224, 0.62).toDataURL()); this.badan = tokoh.map(x => this.cetak(boneka(x), 320, 0.999).toDataURL());
    this.adegan.add(new HemisphereLight('#f3fbff', '#ffd9a0', 1.95));
    const m = new DirectionalLight('#fff1d2', 2.35); m.position.set(-9, 19, 13); m.castShadow = true; m.shadow.mapSize.setScalar(lebar ? 4096 : 2048); m.shadow.radius = 2;
    Object.assign(m.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 45 }); m.shadow.bias = -0.0005; m.shadow.normalBias = 0.02; this.adegan.add(m); r.shadowMap.enabled = true;
    this.bangunKota(t, Math.min(r.capabilities.maxTextureSize, lebar || navigator.deviceMemory >= 6 ? 4096 : 3072));
    this.sorot = this.buatSorot();
    this.rumah = {}; this.label = []; this.apungan = [];
    this.pion = tokoh.map((x, i) => this.buatTokoh(x, warna[i]));
    this.warga = warga.map((x, i) => ({ ...this.buatTokoh(x, null, 0.0185), a: x.dari, b: x.ke, lama: 11 + i * 1.7, fase: i * 0.37 }));
    this.tuju = new Vector3(); this.tujuKini = null; this.geser = new Vector3(); this.jarakKini = 0;
    this.arah = new Vector3(1, 1.32, 1).normalize();
    this.kanan = new Vector3(1, 0, -1).normalize(); this.naik = new Vector3().crossVectors(this.arah, this.kanan).normalize();
    r.shadowMap.needsUpdate = true;
  }

  jejaring(geo, bahan = this.bahan, bayang = true) { const m = new Mesh(geo, bahan); m.castShadow = m.receiveShadow = bayang; this.buang.push(geo); return m; }
  model(v, skala, lantai = true) { return this.jejaring(new Rakit().tambah(v, { skala, lantai }).jadi()); }

  /* Satu bentuk → gambar berlatar bening. `atas`: hanya bagian atasnya yang masuk (untuk foto wajah). */
  cetak(v, px, atas = 1) {
    const a = new Scene(), m = new Mesh(new Rakit().tambah(v, { skala: 1, lantai: false }).jadi(), this.bahan), wajah = atas < 1; if (!wajah) m.rotation.y = 0; a.add(m, new HemisphereLight('#f3fbff', '#ffd9a0', wajah ? 2.7 : 2.1));
    const l = new DirectionalLight('#fff1d2', 2.2); l.position.set(-9, 19, wajah ? 26 : 13); a.add(l);
    const arah = wajah ? new Vector3(0.18, 0.12, 1).normalize() : new Vector3(1, 0.95, 1).normalize(), kotak = new Box3().setFromObject(m), k = new OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
    if (wajah) kotak.min.y = kotak.max.y * (1 - atas);
    const tengah = kotak.getCenter(new Vector3()); k.position.copy(tengah).addScaledVector(arah, 500); k.lookAt(tengah); k.updateMatrixWorld();
    let q = 0; for (let i = 0; i < 8; i++) { const p = new Vector3(i & 1 ? kotak.min.x : kotak.max.x, i & 2 ? kotak.min.y : kotak.max.y, i & 4 ? kotak.min.z : kotak.max.z).applyMatrix4(k.matrixWorldInverse); q = Math.max(q, Math.abs(p.x), Math.abs(p.y)); }
    q *= 1.03; Object.assign(k, { left: -q, right: q, top: q, bottom: -q }); k.updateProjectionMatrix();
    this.r.setPixelRatio(1); this.r.setSize(px, px, false); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(a, k);
    const [c, g] = kanvas(px); g.drawImage(this.el, 0, 0); m.geometry.dispose(); return c;
  }

  bangunKota(t, N) {
    const a = this.adegan, k = new Rakit(), denah = kota();
    // Papan tebal, pinggirannya berhias wajik.
    const alas = new Voxel(172, 18, 172); alas.kotak(3, 0, 3, 166, 8, 166, '#dc9a45').kotak(2, 7, 2, 168, 1, 168, '#b87830').kotak(0, 8, 0, 172, 9, 172, '#fff3d6').kotak(1, 17, 1, 170, 1, 170, '#fff8e6');
    for (let i = 0; i < 172; i++) { const n = Math.abs(i % 12 - 6); for (let y = 0; y < 9; y++) { const w = y === 0 || y === 8 ? '#ffc322' : Math.abs(y - 4) + n < 4 ? (Math.abs(y - 4) + n < 2 ? '#ffc322' : '#0f9d68') : null; if (w) alas.set(i, 8 + y, 171, w).set(171, 8 + y, i, w); } }
    k.tambah(alas, { skala: 0.1, y: -1.801 });
    for (const [v, x, z, skala, putar = 0] of denah) k.tambah(v, { x, z, skala, putar });
    // Pantai di luar papan.
    [[9.7, 9.7, 15], [-9.7, 5.5, 17], [-9.6, 9.5, 13], [9.6, -5.8, 16], [5.2, 9.75, 12], [-4.3, -9.6, 15], [9.75, 2.4, 13], [-9.75, -3.2, 14], [2.6, -9.75, 15], [-9.6, -9.6, 16], [9.6, -9.6, 14], [-2.5, 9.8, 14]].forEach(([x, z, h], i) => k.tambah(B.kurma(h), { x, z, putar: i * 0.8, skala: 0.055, y: -1.8 }));
    [[9.5, 8.6, '#ff7aa9'], [8.7, 9.6, '#ffd23e'], [-9.5, 8.4, '#ffffff'], [-9.5, 1.2, '#ff7aa9'], [9.5, -3.2, '#ffd23e'], [1.4, 9.6, '#ff7aa9'], [9.6, 5.4, '#ffffff'], [-6.5, 9.6, '#ffd23e']].forEach(([x, z, w]) => k.tambah(B.semak(w), { x, z, skala: 0.05, y: -1.8 }));
    a.add(this.jejaring(k.jadi()));
    const siap = {}, ikon = PETAK.map((p, i) => p.kawasan && (siap[p.gambar === 'flat' || p.gambar === 'kampus' ? i : p.gambar] ||= this.cetak(p.gambar === 'flat' ? B.flat(...B.FLAT[i % 4]) : p.gambar === 'kampus' ? B.kampus(i % 2 ? '#22b878' : '#ff6f9f') : B.IKON[p.gambar](), 384)));
    const datar = (geo, bahan, y) => { const m = this.jejaring(geo, bahan, false); m.position.y = y; m.receiveShadow = true; this.buang.push(bahan); a.add(m); return m; };
    const map = gambarPapan(N, t, ikon, denah); map.anisotropy = this.r.capabilities.getMaxAnisotropy(); this.buang.push(map);
    datar(new PlaneGeometry(SISI, SISI).rotateX(-Math.PI / 2), new MeshLambertMaterial({ map }), 0.012);
    datar(new PlaneGeometry(170, 170).rotateX(-Math.PI / 2), bahanAir(this.uWaktu, true), -1.8);
    // Sungai Nil: pita air mengikuti lengkungnya, berhenti di jembatan jalan raya.
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= 36; i++) { const [x, z] = diNil(i / 36), [x1, z1] = diNil(i / 36 + 0.01), p = Math.hypot(x1 - x, z1 - z), nx = -(z1 - z) / p * 0.63, nz = (x1 - x) / p * 0.63; pos.push(x + nx, 0, z + nz, x - nx, 0, z - nz); nor.push(0, 1, 0, 0, 1, 0); if (i) { const b = i * 2; idx.push(b - 2, b, b - 1, b, b + 1, b - 1); } }
    const nil = new BufferGeometry(); nil.setAttribute('position', new Float32BufferAttribute(pos, 3)); nil.setAttribute('normal', new Float32BufferAttribute(nor, 3)); nil.setIndex(idx); datar(nil, bahanAir(this.uWaktu, false), 0.02);
    this.benda = PETAK.flatMap((p, i) => {
      if (p.kawasan) return [];
      const q = letak3d(i), m = this.model(B.BENDA[p.jenis](), q.pojok ? 0.044 : 0.037, false); m.castShadow = false; m.rotation.y = JEDA;
      const [x, z] = q.pojok ? [q.x - 0.72, q.z - 0.72] : dalamPetak(i, 0, q.depan ? -0.7 : -0.5), y = q.pojok ? 0.12 : 0.25; m.position.set(x, y, z); a.add(m); return [{ m, y, fase: i }];
    });
    const layar = B.felucca();
    this.perahu = [[12.8, 13.6, 9], [-14, 12, 11], [14, -11.6, 13]].map(([x, z, lama], i) => { const m = this.model(layar, 0.065); a.add(m); return { m, x, z, lama, fase: i * 2 }; });
    this.layar = this.model(layar, 0.021); a.add(this.layar);
    const mobil = B.taksi(); this.taksi = [0, 0.31, 0.55, 0.8].map(fase => { const m = this.model(mobil, 0.0205); m.castShadow = false; a.add(m); return { m, fase }; });
  }

  buatTokoh(x, warna, skala = 0.041) {
    const g = new Group(), badan = this.model(boneka(x), skala, false); badan.castShadow = false; g.add(badan);
    const b = this.bahanBayang ||= new MeshBasicMaterial({ color: '#0b3d52', transparent: true, opacity: 0.26, depthWrite: false });
    const bayang = new Mesh(this.geoBayang ||= new CircleGeometry(1, 32).rotateX(-Math.PI / 2), b); this.besarBayang = 17; bayang.scale.setScalar(skala * 13); bayang.position.y = 0.025; g.add(bayang);
    if (warna) {
      const alas = new Mesh(this.geoAlas ||= new CylinderGeometry(0.6, 0.66, 0.16, 48), new MeshLambertMaterial({ color: warna })), pinggir = new Mesh(this.geoPinggir ||= new CylinderGeometry(0.72, 0.74, 0.07, 48), this.bahanPutih ||= new MeshLambertMaterial({ color: '#ffffff' })), atas = new Mesh(this.geoAtas ||= new CylinderGeometry(0.52, 0.52, 0.02, 48), new MeshLambertMaterial({ color: gelapkan(warna, 0.72) }));
      alas.position.y = 0.1; pinggir.position.y = 0.035; atas.position.y = 0.185; g.add(alas, pinggir, atas); badan.position.y = 0.19; this.buang.push(alas.material, atas.material);
    }
    this.adegan.add(g);
    return { g, badan, dasar: badan.position.y, bayang, lebar: skala * 17 };
  }

  buatSorot() {
    const g = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), [c, x] = kanvas(256);
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.roundRect(12, 12, 232, 232, 28); x.fill(); x.lineWidth = 17; x.strokeStyle = '#fff'; x.stroke();
    this.teksSorot = tekstur(c); this.geoPetak = g; this.buang.push(g, this.teksSorot);
    const v = new Voxel(18, 22, 7); v.kotak(5, 10, 1, 8, 12, 5, EMAS); for (let j = 0; j < 10; j++) v.kotak(8 - j, 1 + j, 1, 2 + j * 2, 1, 5, EMAS); v.kotak(6, 11, 5, 2, 10, 1, '#ffe27a');
    const panah = this.model(v, 0.034, false); panah.castShadow = false; panah.rotation.y = JEDA; panah.visible = false; this.adegan.add(panah);
    return { panah, petak: [] };
  }
  lapisPetak(i, warna, y, map, opacity = 1) {
    const q = letak3d(i), m = new Mesh(this.geoPetak, new MeshBasicMaterial({ color: warna, map, transparent: true, opacity, depthWrite: false }));
    m.scale.set(q.pojok || q.samping ? 2.96 : 1.96, 1, q.pojok || !q.samping ? 2.96 : 1.96); m.position.set(q.x, y, q.z); m.renderOrder = 1; this.adegan.add(m); return m;
  }
  lepas(m) { this.adegan.remove(m); m.material.dispose(); if (m.userData.map) m.userData.map.dispose(); }

  /* Keadaan permainan → dunia. `awal`: tanpa animasi. */
  atur({ s, posisi, tuju = {}, pilih = -1, fokus = [], sisa, seluruh }) {
    const awal = !this.keadaan; this.keadaan = { s, posisi, fokus, sisa: { atas: 0, bawah: 0, kiri: 0, ...sisa }, seluruh };
    // Rumah belajar.
    for (let i = 0; i < 24; i++) {
      const m = s.milik[i], kunci = m ? `${m.p}-${m.lantai}` : '', ada = this.rumah[i];
      if ((ada?.kunci || '') === kunci) continue;
      if (ada) { this.adegan.remove(ada.m); ada.m.geometry.dispose(); this.lepas(ada.lapis); delete this.rumah[i]; }
      if (m) {
        const q = letak3d(i), g = this.model(B.rumahBelajar(m.lantai, this.warna[m.p], gelapkan(this.warna[m.p])), 0.0425), [x, z] = dalamPetak(i, 0, q.depan ? -1.08 : 1.06);
        g.position.set(x, 0.01, z); g.rotation.y = q.samping ? Math.PI / 2 : 0; this.adegan.add(g);
        this.rumah[i] = { kunci, m: g, lapis: this.lapisPetak(i, this.warna[m.p], 0.02, null, 0.3), mulai: awal ? -9 : this.waktu };
      }
      this.r.shadowMap.needsUpdate = true;
    }
    // Petak tujuan.
    const kunciTuju = JSON.stringify([tuju, pilih]);
    if (kunciTuju !== this.kunciTuju) {
      this.kunciTuju = kunciTuju; [...this.sorot.petak, ...this.label].forEach(m => this.lepas(m)); this.sorot.petak = []; this.label = [];
      for (const [i, teks] of Object.entries(tuju)) {
        const n = +i === pilih, q = letak3d(+i);
        const l = this.lapisPetak(+i, n ? '#ffc400' : '#ffffff', 0.03, this.teksSorot, n ? 1 : 0.8); l.userData.pilih = n; this.sorot.petak.push(l);
        const b = this.tulisan(teks, { latar: n ? '#ffd23e' : '#ffffff' }, n ? 1.75 : 1.25); b.position.set(q.x, n ? 2.35 : 1.35, q.z); b.userData.y = b.position.y; b.userData.pilih = n; this.label.push(b);
      }
      this.sorot.panah.visible = pilih >= 0; if (pilih >= 0) { const q = letak3d(pilih); this.sorot.panah.position.set(q.x, 0.9, q.z); }
    }
    // Pion.
    this.pion.forEach((p, n) => {
      p.g.visible = !s.pemain[n].keluar; if (!p.g.visible) return;
      const serumah = s.pemain.map((_, j) => j).filter(j => !s.pemain[j].keluar && posisi[j] === posisi[n]), [a, b] = SELA[serumah.length][serumah.indexOf(n)];
      const maju = posisi[n] % 6 ? 0 : 0.36, [x, z] = dalamPetak(posisi[n], a, b).map(u => u + maju), giliran = n === s.giliran;   // di petak pojok berdiri di depan bendanya
      if (!p.ke) { p.ke = [x, z]; p.g.position.set(x, 0, z); } else if (p.ke[0] !== x || p.ke[1] !== z) {
        const pindah = p.petak !== posisi[n];
        Object.assign(p, { dari: [p.g.position.x, p.g.position.z], ke: [x, z], mulai: this.waktu, tinggi: pindah ? 0.75 : 0.15 });
        if (pindah) { p.hadap = Math.atan2(x - p.dari[0], z - p.dari[1]); p.jalan = this.waktu; }
      }
      p.petak = posisi[n]; p.giliran = giliran;
      // Uang yang baru masuk atau keluar melayang di atas kepala.
      const uang = s.pemain[n].uang; if (p.uang != null && uang !== p.uang) this.apung(n, uang - p.uang); p.uang = uang;
    });
  }
  tulisan(teks, gaya, besar) {
    const map = gambarLabel(teks, gaya), b = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false })); b.scale.set(besar, besar / 2, 1); b.renderOrder = 5; b.userData.map = map; this.adegan.add(b); return b;
  }
  apung(n, beda) { const b = this.tulisan(`${beda > 0 ? '+' : ''}${beda}`, { polos: true, huruf: beda > 0 ? '#07945c' : '#e0362b' }, 2.3); this.apungan.push({ b, n, mulai: this.waktu }); }

  /* Kamera: jarak terkecil yang memuat semua titik fokus di ruang yang tidak tertutup panel. */
  aturKamera(dt) {
    const { fokus, sisa, seluruh } = this.keadaan, w = this.w, h = this.h, bebas = Math.max(140, h - sisa.atas - sisa.bawah);
    const titik = seluruh ? [[-8.4, -8.4], [8.4, -8.4], [8.4, 8.4], [-8.4, 8.4]].map(([x, z]) => new Vector3(x, 0, z)) : fokus.flatMap(i => { const q = letak3d(i); return [new Vector3(q.x, 0, q.z), new Vector3(q.x, 2.7, q.z)]; });
    const tengah = titik.reduce((a, b) => a.add(b), new Vector3()).divideScalar(titik.length);
    // Sedikit condong ke tengah kota supaya bangunannya ikut kelihatan.
    if (!seluruh) tengah.lerp(new Vector3(0, 0, 0), 0.16);
    const tv = Math.tan(this.kamera.fov * Math.PI / 360), tx = tv * (w - sisa.kiri) / h, ty = tv * bebas / h, lega = seluruh ? 0.35 : 1.75, atas = seluruh ? 0.35 : 0.9;
    let d = seluruh ? 10 : w > 760 ? 17 : 14.5;
    for (const p of titik) { const v = p.clone().sub(tengah), maju = v.dot(this.arah); d = Math.max(d, (Math.abs(v.dot(this.kanan)) + lega) / tx + maju, (Math.abs(v.dot(this.naik)) + atas) / ty + maju); }
    this.tuju.copy(tengah).add(this.geser);
    const geserY = (sisa.bawah - sisa.atas) / 2;
    if (!this.tujuKini || dt == null) { this.tujuKini = this.tuju.clone(); this.jarakKini = d; this.geserY = geserY; }
    const laju = this.ditarik ? 30 : 4.2; for (const s of ['x', 'y', 'z']) this.tujuKini[s] = luwes(this.tujuKini[s], this.tuju[s], laju, dt || 0);
    this.jarakKini = luwes(this.jarakKini, d, 4.2, dt || 0); this.geserY = luwes(this.geserY, geserY, 6, dt || 0);
    this.kamera.position.copy(this.tujuKini).addScaledVector(this.arah, this.jarakKini); this.kamera.lookAt(this.tujuKini);
    this.kamera.setViewOffset(w, h, -sisa.kiri / 2, this.geserY, w, h);
  }

  ukur(w, h, dpr = this.mutu) {
    if (!w || !h) return; this.w = w; this.h = h; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.kamera.aspect = w / h; this.kamera.updateProjectionMatrix();
  }

  gerak(dt) {
    const w = (this.waktu += dt), d = this.diam; if (!d) this.uWaktu.value += dt;
    this.pion.forEach(p => {
      if (!p.ke) return;
      const t = p.mulai == null || d ? 1 : Math.min(1, (w - p.mulai) / 0.25);
      if (p.dari) p.g.position.set(p.dari[0] + (p.ke[0] - p.dari[0]) * t, 0, p.dari[1] + (p.ke[1] - p.dari[1]) * t);
      const lompat = t < 1 ? Math.sin(t * Math.PI) * p.tinggi : 0, darat = t >= 1 && p.mulai != null ? Math.max(0, 1 - (w - p.mulai - 0.25) / 0.16) : 0;
      const napas = p.giliran && t >= 1 && !d ? Math.abs(Math.sin(w * 3.2)) * 0.09 : 0, gepeng = d ? 0 : Math.sin(darat * Math.PI) * 0.14;
      p.badan.position.y = p.dasar + lompat + napas; p.badan.scale.set(1 + gepeng, 1 - gepeng, 1 + gepeng);
      const hadap = p.jalan != null && w - p.jalan < 0.42 ? p.hadap : JEDA; let beda = hadap - p.badan.rotation.y; beda = Math.atan2(Math.sin(beda), Math.cos(beda)); p.badan.rotation.y += d ? beda : beda * (1 - Math.exp(-14 * dt));
      p.bayang.scale.setScalar(0.78 - lompat * 0.2);
    });
    Object.values(this.rumah).forEach(r => { const t = d ? 1 : Math.min(1, (w - r.mulai) / 0.5), k = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1; r.m.scale.set(1, Math.max(0.02, k), 1); if (t < 1) r.bangun = true; else if (r.bangun) { r.bangun = false; this.r.shadowMap.needsUpdate = true; } });
    const denyut = d ? 1 : 0.72 + 0.28 * Math.sin(w * 5);
    this.sorot.petak.forEach(m => { if (m.userData.pilih) m.material.opacity = denyut; });
    this.label.forEach(b => { b.position.y = b.userData.y + (b.userData.pilih && !d ? Math.sin(w * 5) * 0.1 : 0); }); this.sorot.panah.position.y = 0.72 + (d ? 0 : Math.sin(w * 5) * 0.12);
    this.apungan = this.apungan.filter(({ b, n, mulai }) => { const t = (w - mulai) / 1.5; if (t >= 1) { this.lepas(b); return false; } const p = this.pion[n].g.position; b.position.set(p.x, 2.1 + t * 1.3, p.z); b.material.opacity = Math.min(1, (1 - t) * 3); return true; });
    this.benda.forEach(({ m, y, fase }) => { if (!d) { m.position.y = y + Math.sin(w * 1.8 + fase) * 0.07; m.rotation.y = JEDA + Math.sin(w * 0.9 + fase) * 0.35; } });
    this.warga.forEach(({ g, badan, a, b, lama, fase }) => {
      const x = ((d ? 0 : w) / lama + fase) % 1, maju = x < 0.5, t = maju ? x * 2 : 2 - x * 2; g.position.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
      badan.rotation.y = Math.atan2((b[0] - a[0]) * (maju ? 1 : -1), (b[1] - a[1]) * (maju ? 1 : -1)); badan.position.y = d ? 0 : Math.abs(Math.sin(w * 7 + fase * 9)) * 0.045;
    });
    this.perahu.forEach(({ m, x, z, lama, fase }) => { const t = (d ? 0 : w) / lama + fase; m.position.set(x + Math.sin(t) * 1.6, -1.9 + Math.sin(t * 5) * 0.05, z - Math.sin(t) * 1.6); m.rotation.set(0, Math.cos(t) > 0 ? Math.PI * 0.75 : -Math.PI / 4, Math.sin(t * 5) * 0.05); });
    // Taksi mengikuti jalan raya di pinggir kota; satu perahu kecil hilir mudik di Nil.
    this.taksi.forEach(({ m, fase }) => { const p = (((d ? 0 : w) / 38 + fase) % 1) * 4, s = Math.floor(p), u = -4.62 + (p - s) * 9.24; const [x, z, r] = [[u, 4.62, Math.PI / 2], [4.62, -u, Math.PI], [-u, -4.62, -Math.PI / 2], [-4.62, u, 0]][s]; m.position.set(x, 0.015, z); m.rotation.y = r; });
    const n = 0.5 + 0.34 * Math.sin((d ? 1 : w) / 9), [x, z] = diNil(n), [x1, z1] = diNil(n + 0.01); this.layar.position.set(x, -0.03 + (d ? 0 : Math.sin(w * 2) * 0.012), z); this.layar.rotation.y = Math.atan2(x1 - x, z1 - z);
  }

  jalankan() {
    let lalu = performance.now(), hitung = 0, rangka = 0;
    const putar = (kini) => {
      this.rangka = requestAnimationFrame(putar);
      const gerakCepat = this.pion.some(p => p.mulai != null && this.waktu - p.mulai < 0.6) || this.ditarik || this.tujuKini?.distanceTo(this.tuju) > 0.02;
      if (!gerakCepat && ++hitung % 2) return;   // saat tenang cukup 30 gambar per detik, hemat baterai
      const dt = Math.min(1, (kini - lalu) / 1000); lalu = kini;
      if (!this.keadaan || !this.w) return;
      this.gerak(dt); this.aturKamera(dt); this.r.render(this.adegan, this.kamera);
      // Perangkat yang tersendat: gambarnya sedikit diperkecil sampai gerakannya mulus.
      if (gerakCepat && dt < 0.2) { this.berat = (this.berat ?? 0.016) * 0.95 + dt * 0.05; if (++rangka > 45 && this.berat > 0.03 && this.mutu > 1) { this.mutu = Math.max(1, this.mutu - 0.5); this.ukur(this.w, this.h); rangka = 0; this.berat = 0.016; } }
    };
    this.rangka = requestAnimationFrame(putar);
  }
  // Gambar diam, dipakai untuk gambar pembuka halaman.
  potret(w, h) { this.ukur(w, h, 1); this.gerak(0.016); this.aturKamera(null); this.r.shadowMap.needsUpdate = true; this.r.render(this.adegan, this.kamera); return this.el; }

  // Titik layar → titik di permukaan papan.
  keLantai(px, py) { const s = new Raycaster(), p = new Vector3(); s.setFromCamera(new Vector2(px / this.w * 2 - 1, 1 - py / this.h * 2), this.kamera); return s.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), p); }
  petakDi(px, py) { const p = this.keLantai(px, py); return p ? petakDi3d(p.x, p.z) : -1; }
  tarik(x0, y0, x1, y1) { const a = this.keLantai(x0, y0), b = this.keLantai(x1, y1); if (a && b) { this.geser.add(a.sub(b)); this.geser.clampLength(0, 12); } }
  pulang() { this.geser.set(0, 0, 0); }

  tutup() {
    cancelAnimationFrame(this.rangka); this.buang.forEach(x => x.dispose()); this.adegan.traverse(o => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
    this.r.dispose(); this.r.forceContextLoss();
  }
}
