/* Papan 3D Talqeeh Boardgame dari balok-balok kecil. Dimuat hanya saat bermain (import() di monopoli-art.jsx), jadi three.js
   tidak membebani halaman lain. Bentuk bangunannya di monopoli-bangunan.js dan monopoli-bangunan-lain.js, hitungannya di
   monopoli-voxel.js, pilihan map di monopoli-peta.js, cahaya dan pantulannya di monopoli-cahaya.js, efek geraknya di
   monopoli-efek.js.
   Satuan: satu petak lebarnya 2. Kamera selalu melihat dari pojok Mulai (+x, +z). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Color, HemisphereLight, DirectionalLight, BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute, Mesh, Group,
  MeshLambertMaterial, MeshBasicMaterial, PlaneGeometry, CylinderGeometry, CanvasTexture, Sprite, SpriteMaterial, Vector3, Box3,
  SRGBColorSpace, LinearMipmapLinearFilter, PCFShadowMap, DoubleSide, Raycaster, Plane, Vector2, Vector4, Fog, Points,
  LineSegments, ShaderMaterial, ConeGeometry, AdditiveBlending, NeutralToneMapping, NoToneMapping, InstancedMesh, BoxGeometry, Matrix4, Quaternion, Euler,
} from 'three';
import { Voxel, acak, gembul, jala, letak3d, dalamPetak, petakDi3d, SISI } from './monopoli-voxel.js';
import * as B from './monopoli-bangunan.js';
import * as L from './monopoli-bangunan-lain.js';
import { PETA, petaAda, petakPeta } from './monopoli-peta.js';
import { MEREK, khatam, lambang, pohon } from './monopoli-merek.js';
import { tahapPohon, TAHAP_BUAH, padam, MARKAZ } from './monopoli.js';
import { cuaca, bayangTokoh, Pantulan, LAPIS_PANTUL } from './monopoli-cahaya.js';
import { Efek } from './monopoli-efek.js';
import { le } from './monopoli-uang.js';

const HURUF = '"Lilita One", "DM Sans", system-ui, sans-serif';
const TINTA = '#123a2c', EMAS = '#ffc322';
const JEDA = Math.PI / 4;   // menghadap kamera

/* ── Merakit geometri ── */
const TEDUH = [0.42, 0.66, 0.86, 1];
// Warna balok yang menyala saat gelap: jendela, lampu, dan fanus.
const NYALA = { '#4dbdf0': '#ffb347', '#fff2b0': '#ffe6a0', '#ffe27a': '#ffdf80', '#ff4d42': '#ff3a24', '#fffdf4': '#b9b4a2', '#ffc21f': '#a06f12', ...Object.fromEntries(L.FANUS.map(w => [w, w])) };
class Rakit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.vok = []; this.nya = []; this.idx = []; this.c = new Color(); this.n = new Color(); this.ke = 0; }
  tambah(v, { x = 0, y = 0, z = 0, putar = 0, skala = 0.05, lantai = true } = {}) {
    const cos = Math.cos(putar), sin = Math.sin(putar); this.ke += 1;
    for (const s of jala(v, { lantai })) {
      const awal = this.pos.length / 3; this.c.set(s.warna);
      // Sebagian jendela gelap: satu ruangan (8 balok) menyala atau padam bersama.
      const w = NYALA[s.warna], [a0, b0, c0] = s.titik[0], [a1, b1, c1] = s.titik[2], hidup = w && (s.warna !== '#4dbdf0' || acak(Math.floor((a0 + a1) / 16) + this.ke, Math.floor((b0 + b1) / 16), Math.floor((c0 + c1) / 16)) > 0.26);
      this.n.set(hidup ? w : '#000000'); const nya = [this.n.r, this.n.g, this.n.b].map(x => Math.round(x * 255));
      s.titik.forEach(([a, b, d], i) => {
        const goyang = v.goyang ? Math.round(Math.min(1, b / v.ny) ** 2 * v.goyang * 255) : 0;
        const t = TEDUH[s.ao[i]];
        this.pos.push(x + (a * cos + d * sin) * skala, y + b * skala, z + (d * cos - a * sin) * skala);
        this.nor.push(s.nor[0] * cos + s.nor[2] * sin, s.nor[1], s.nor[2] * cos - s.nor[0] * sin);
        this.col.push(this.c.r * t, this.c.g * t, this.c.b * (t * 0.92 + 0.08)); this.vok.push(...s.kotak[i]); this.nya.push(...nya, goyang);
      });
      // Diagonal dipilih supaya bayangan sudutnya tidak patah.
      const g = s.ao[0] + s.ao[2] >= s.ao[1] + s.ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]; g.forEach(n => this.idx.push(awal + n));
    }
    return this;
  }
  jadi() {
    const g = new BufferGeometry();
    for (const [n, a] of [['position', this.pos], ['normal', this.nor], ['color', this.col], ['vok', this.vok]]) g.setAttribute(n, new Float32BufferAttribute(a, 3));
    g.setAttribute('nyala', new Uint8BufferAttribute(this.nya, 4, true)); g.setIndex(this.idx); return g;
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
/* Permukaan di luar papan (`jenis` 'laut' atau 'gurun') dan sungai ('nil'), dengan garis pantulan cahaya yang bergerak. */
const bahanAir = (waktu, jenis, P) => {
  const m = new MeshLambertMaterial({ color: '#ffffff' }), warna = Object.fromEntries([['uA', P.air[0]], ['uB', P.air[1]], ['uC', P.air[2]], ['uPasir', P.pasir], ['uNil', P.nil]].map(([k, w]) => [k, { value: new Color(w) }]));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, warna, { uWaktu: waktu, uKilau: { value: P.lampu > 0.9 ? 0.4 : P.hujan ? 0.5 : 1 }, uHujan: { value: P.hujan ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDunia;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = (modelMatrix * vec4(transformed, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uWaktu, uKilau, uHujan; uniform vec3 uA, uB, uC, uPasir, uNil; varying vec2 vDunia;
      float acakA(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bisik(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acakA(i), acakA(i + vec2(1, 0)), f.x), mix(acakA(i + vec2(0, 1)), acakA(i + vec2(1, 1)), f.x), f.y); }
      float jaring(vec2 p, float t) { vec2 q = p + vec2(bisik(p * 0.7 + t * 0.25), bisik(p * 0.7 - t * 0.22 + 9.0)) * 1.5; float a = abs(bisik(q + t * 0.12) - 0.5), b = abs(bisik(q * 1.7 - t * 0.16 + 4.0) - 0.5); return smoothstep(0.075, 0.0, a) * 0.75 + smoothstep(0.05, 0.0, b) * 0.35; }
      float riak(vec2 p, float t) { vec2 c = floor(p), f = fract(p) - 0.5; float h = acakA(c), u = fract(t * 0.9 + h); return smoothstep(0.05, 0.0, abs(length(f - (vec2(acakA(c + 3.0), h) - 0.5) * 0.4) - u * 0.32)) * (1.0 - u); }
      float bukit(vec2 p) { return bisik(p * 0.15) * 1.7 + bisik(p * 0.36 + 3.0) * 0.6; }`).replace('#include <map_fragment>', {
      laut: `
      float sud = atan(vDunia.y, vDunia.x);
      float r = 10.0 * pow(pow(abs(vDunia.x) / 10.0, 9.0) + pow(abs(vDunia.y) / 10.0, 9.0), 1.0 / 9.0) - 10.35 - 0.45 * sin(sud * 5.0 + 1.0) - 0.3 * sin(sud * 9.0 + 2.0) - 0.5 * bisik(vDunia * 0.8);
      float ombak = sin(uWaktu * 0.8 + sud * 3.0) * 0.16;
      vec3 pasir = uPasir * (0.93 + 0.1 * bisik(vDunia * 14.0) + 0.05 * bisik(vDunia * 2.5)) * (1.0 - 0.2 * smoothstep(-0.55, 0.05, r - ombak));
      vec3 air = mix(uA, uB, smoothstep(0.0, 1.9, r)); air = mix(air, uC, smoothstep(1.4, 7.0, r)); air *= 0.92 + 0.16 * bisik(vDunia * 0.35 + uWaktu * 0.04);
      air += jaring(vDunia * 0.95, uWaktu) * mix(0.3, 0.085, smoothstep(0.4, 5.5, r)) * uKilau + uHujan * riak(vDunia * 1.7, uWaktu) * 0.3;
      float buih = smoothstep(0.16, 0.04, abs(r - 0.1 - ombak)) + 0.7 * smoothstep(0.09, 0.02, abs(r - 0.75 - ombak * 1.6 - 0.25 * bisik(vDunia * 1.6))) * step(0.35, bisik(vDunia * 2.1 + uWaktu * 0.1));
      diffuseColor.rgb = mix(mix(pasir, air, smoothstep(0.02, 0.08, r - ombak)), vec3(1.0), clamp(buih, 0.0, 1.0));`,
      gurun: `
      float hB = bukit(vDunia), sisiB = clamp(0.5 + ((bukit(vDunia + vec2(0.3, 0.0)) - hB) * 1.0 - (bukit(vDunia + vec2(0.0, 0.3)) - hB) * 0.45) * 2.6, 0.0, 1.0);
      float alur = 0.5 + 0.5 * sin((vDunia.x * 0.9 + vDunia.y * 2.0) * 4.6 + bisik(vDunia * 0.8) * 7.0);
      diffuseColor.rgb = mix(mix(uC * 0.8, uA, sisiB), uB, 0.35) * (0.93 + 0.08 * alur + 0.07 * bisik(vDunia * 15.0));`,
      nil: `
      diffuseColor.rgb = uNil * (0.94 + 0.12 * bisik(vDunia * 1.1 + uWaktu * 0.06)) + jaring(vDunia * 2.3 + vec2(uWaktu * 0.12, 0.0), uWaktu) * 0.34 * uKilau + uHujan * riak(vDunia * 3.0, uWaktu) * 0.4;`,
    }[jenis]);
  };
  return m;
};

/* ── Tokoh ── */
export const boneka = (tokoh) => gembul(tokoh.baris, tokoh.warna, {
  samping: { e: tokoh.warna.s, m: tokoh.warna.s },
  belakang: (c, y) => (y < 13 && 'seSmd'.includes(c) ? tokoh.warna.v || tokoh.warna.k : null),
});

/* ── Gambar datar ── */
const kanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tekstur = (c) => { const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; x.minFilter = LinearMipmapLinearFilter; return x; };
const DASAR = { mulai: ['#1d9468', '#0f6244'], kartu: ['#9be0ff', '#62c4f7'], kejutan: ['#ffb3d6', '#ff86bd'], kitab: ['#ffe48a', '#ffcd45'], tramco: ['#cfe3ff', '#8db9f7'], daurah: ['#d8ccff', '#a98cf0'], syuun: ['#ffb0a4', '#ff8778'] };
const CERAH = { azhar: ['#ff9a4d', '#f9771f'], asyir: ['#58b6ff', '#2590f0'], nasr: ['#ff79b8', '#f5478f'], nil: ['#ffd23e', '#f7ae0c'], kampus: ['#3bd895', '#10b56b'] };
/* Letak bangunan kota: [bentuk, x, z, skala, putar]. Di luar ±4.4 ada jalan raya, jadi semuanya di dalamnya.
   Tengah kota milik taman bertingkat dengan tulisan TALQEEH BOARDGAME (tulisanKota), jadi bangunan tinggi di belakangnya
   (x + z < -1.5) dan yang di depannya rendah; kalau tidak, tulisannya tertutup.
   `air`: lengkung sungai atau teluknya. `taman`, `kolam`: [x, z, lebar, dalam] elips hijau dan kolam. `lampu`: tambahan selain di jalan. */
const banyak = (daftar, buat) => daftar.map(([x, z, ...sisa]) => { const [v, s, r] = buat(...sisa); return [v, x, z, s, r]; });
const DI_NIL = [[1.9, -4.42], [2.05, -3.0], [3.0, -2.05], [4.42, -1.9]];
// Deretan bunga di depan taman tulisan.
const BUNGA = [[0.02, 2.96, '#ffd23e'], [0.5, 2.5, '#ff7aa9'], [0.98, 2.02, '#ffffff'], [2.02, 0.98, '#ffffff'], [2.5, 0.5, '#ff7aa9'], [2.96, 0.02, '#ffd23e']].map(([x, z, w]) => [B.semak(w), x, z, 0.024]);
const TATA = {
  kairo: { air: DI_NIL, taman: [[3.55, 1.35, 0.8, 1.15]], halaman: [], kolam: [[3.6, 1.95, 0.36, 0.3]], isi: () => [
  [B.masjidAzhar(), -2.36, -2.36, 0.038], [B.piramida(44), 3.64, -3.64, 0.033], [B.piramida(24), 2.95, -4.08, 0.032], [B.unta(), 4.15, -2.72, 0.019, 0.5],
  [B.menaraKairo(), 0.28, -3.74, 0.041], [B.kampus(), -3.46, 0.14, 0.034], [L.kbri(), 3.52, 0.62, 0.025],
  ...B.FLAT.map((f, i) => [B.flat(...f), [-3.75, -3.75, -2.75, -3.75][i], [3.72, 2.68, 3.8, 1.66][i], 0.043]),
  ...['#ff5a4e', '#2f9bf0', '#17b56f'].map((w, i) => [B.lapak(w), [-1.85, -0.85, 0.35][i], 3.84, 0.036]),
  ...[[1.35, 3.95, 11], [-2.75, 2.75, 14], [4.1, 2.35, 11], [1.15, -3.0, 13], [4.08, -0.75, 11], [-1.95, 3.1, 11], [-4.12, -0.95, 13]].map(([x, z, h]) => [B.kurma(h), x, z, 0.04]),
  ...[[-0.35, -4.12, 1], [-4.15, 1.05, 0], [3.1, -0.95, 0], [1.05, -4.1, 0]].map(([x, z, b]) => [B.pohon(b), x, z, 0.04]), ...BUNGA,
  ...[[-2.45, 0.95, '#ff7aa9'], [2.95, 1.2, '#ff7aa9'], [2.45, 4.1, '#ffd23e'], [4.1, 3.1, '#ff7aa9']].map(([x, z, w]) => [B.semak(w), x, z, 0.028]),
  ] },
  gurun: { air: DI_NIL, taman: [[3.55, 1.3, 0.8, 1.1]], halaman: [], kolam: [[3.6, 1.75, 0.4, 0.42]], isi: () => [
    [B.piramida(80), -2.46, -2.46, 0.042], [B.piramida(54), -3.5, 0.72, 0.03], [B.piramida(34), -3.72, 2.25, 0.03], [B.sphinx(), 3.62, 0.35, 0.034],
    [L.kuil(), 3.5, -3.68, 0.022], [L.obelisk(), 0.25, -3.5, 0.024], [L.obelisk(), 1.0, -3.1, 0.021], [L.nubia('#3f9ee0', '#ffb13d'), 3.72, -0.72, 0.022],
    [L.tenda('#b3293a'), -1.75, 3.75, 0.03], [L.tenda('#2f6fb5'), 0.4, 3.85, 0.026], [L.tenda('#1c8a63'), -3.85, 3.85, 0.024, 0.8],
    ...banyak([[-0.75, 3.3, 0.5], [1.3, 3.5, 0.9], [2.9, 2.1, 2.2], [-2.6, 2.6, 1.3], [-4.0, -0.45, 1.8]], (r) => [B.unta(), 0.0225, r]),
    ...banyak([[-0.3, -4.0, 15], [1.2, -4.05, 12], [4.1, -0.1, 11], [4.1, 2.35, 12], [3.05, 1.2, 10], [-4.1, 3.15, 11], [-2.5, 1.6, 12]], (h) => [B.kurma(h), 0.04]), ...BUNGA,
  ] },
  iskandariyah: { air: [[-4.42, -0.55], [-2.2, -0.45], [-0.95, -1.5], [-0.85, -4.42]], taman: [[3.55, 1.1, 0.8, 1.5]], halaman: [], kolam: [[3.6, 0.1, 0.4, 0.32]], isi: () => [
    [L.qaitbay(), -3.0, -2.72, 0.029], [L.mercusuar(), -2.08, -3.72, 0.0365], [L.abbas(), 1.52, -3.22, 0.0275], [L.perpusalex(), 3.52, -2.2, 0.0235], [B.kampus('#3aa0dc'), 3.62, 1.72, 0.027], [L.jembatan(), -2.55, -0.62, 0.0215, 0.5],
    ...B.FLAT.map((f, i) => [B.flat(['#ffd9a0', '#bfe0f2', '#ffc2c8', '#e8e2f7'][i], f[1], f[2]), [-3.75, -3.75, -2.75, -3.75][i], [3.72, 2.55, 3.8, 1.4][i], 0.043]),
    ...['#2f9bf0', '#17b56f', '#ff5a4e'].map((w, i) => [B.lapak(w), [-1.85, -0.85, 0.35][i], 3.84, 0.036]),
    ...banyak([[0.05, -3.9], [3.2, -4.0], [4.05, -3.65], [4.1, -0.85], [-2.7, 1.5], [-2.45, 2.75], [1.35, 3.95]], () => [L.cemara(), 0.034]),
    ...banyak([[3.05, -0.95, 0], [4.1, 0.7, 0]], (b) => [B.pohon(b), 0.036]), ...BUNGA,
  ] },
};
TATA.malam = TATA.kairo;
const POHON = [3.3, 3.3], DUKTUR = [2.05, 3.72];
const TIANG = [[4.32, 4.32], [-4.32, 4.32], [4.32, -4.32], [-4.32, -4.32], [0, 4.32], [4.32, 0.3], [-4.32, 0.6], [-1.4, -4.32]];
/* Taman bertingkat di tengah kota, tiap tingkat: [lebar, dalam, tinggi] dalam balok 0.05, dari belakang ke depan. `MAJU`: jarak
   tengahnya dari tengah papan ke arah kamera. */
const TERAS = [[62, 18, 36], [112, 23, 14], [92, 17, 8]], MAJU = 0.42;
const diAir = (kurva, t) => { const a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; return [0, 1].map(i => a * kurva[0][i] + b * kurva[1][i] + c * kurva[2][i] + d * kurva[3][i]); };

const gambarPapan = (N, t, ikon, denah, peta) => {
  const P = PETA[peta].papan, T = TATA[peta], diNil = (u) => diAir(T.air, u), [hijau0, hijau1, hijau2] = P.rumput;
  const k = N / SISI, [c, g] = kanvas(N), m = (u) => (u + SISI / 2) * k;
  const bulat = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x * k, y * k, w * k, h * k, r * k); g.fill(); };
  const naik = (y0, y1, [a, b]) => { const x = g.createLinearGradient(0, y0 * k, 0, y1 * k); x.addColorStop(0, a); x.addColorStop(1, b); return x; };
  g.fillStyle = P.tanah; g.fillRect(0, 0, N, N);
  // Pelataran kota: ubin batu yang warnanya sedikit beda-beda.
  g.save(); g.beginPath(); g.roundRect(m(-5), m(-5), 10 * k, 10 * k, 0.3 * k); g.clip(); g.fillStyle = P.tanah; g.fillRect(m(-5), m(-5), 10 * k, 10 * k);
  const batu = P.batu, u = 0.25;
  for (let j = 0; j < 40; j++) for (let i = -1; i < 40; i++) { g.fillStyle = batu[Math.floor(acak(i, j) * 5)]; g.beginPath(); g.roundRect(m(-5 + i * u + (j % 2) * u / 2) + 0.012 * k, m(-5 + j * u) + 0.012 * k, (u - 0.024) * k, (u - 0.024) * k, 0.03 * k); g.fill(); if (peta !== 'gurun') { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(m(-5 + i * u + (j % 2) * u / 2) + 0.03 * k, m(-5 + j * u) + 0.018 * k, (u - 0.06) * k, 0.012 * k); } }
  // Rumput: tepi sungai, taman, dan kampus.
  const rumput = (jalur, luas) => { g.save(); g.fillStyle = hijau0; jalur(); luas ? (g.lineWidth = luas * k, g.strokeStyle = '#dcbf83', g.stroke(), g.lineWidth = (luas - 0.1) * k, g.strokeStyle = hijau0, g.stroke()) : (g.lineWidth = 0.1 * k, g.strokeStyle = '#dcbf83', g.stroke(), g.fill()); g.restore(); };
  const alur = () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = diNil(-0.12 + i / 40 * 1.24); i ? g.lineTo(m(x), m(y)) : g.moveTo(m(x), m(y)); } };
  const elips = (x, y, a, b) => () => { g.beginPath(); g.ellipse(m(x), m(y), a * k, b * k, 0, 0, 7); };
  rumput(alur, 1.95); T.taman.forEach(q => rumput(elips(...q))); T.halaman.forEach(([x, y, a, b]) => rumput(() => { g.beginPath(); g.roundRect(m(x), m(y), a * k, b * k, 0.25 * k); }));
  // Helai rumput dan bunga kecil di atas semua yang hijau.
  for (let i = 0; i < 5200; i++) {
    const x = -4.4 + acak(i, 1) * 8.8, y = -4.4 + acak(i, 2) * 8.8; let hijau = T.taman.some(([p, q, a, b]) => ((x - p) / (a - 0.05)) ** 2 + ((y - q) / (b - 0.05)) ** 2 < 1) || T.halaman.some(([p, q, a, b]) => x > p + 0.05 && x < p + a - 0.05 && y > q + 0.05 && y < q + b - 0.05);
    if (!hijau) for (let n = 0; n <= 14 && !hijau; n++) { const [a, b] = diNil(n / 14); hijau = Math.hypot(x - a, y - b) < 0.86; }
    if (!hijau) continue; const w = acak(i, 3); g.fillStyle = w > 0.97 ? '#ff8fbd' : w > 0.94 ? '#fff3a8' : w > 0.45 ? hijau1 : hijau2; w > 0.94 ? (g.beginPath(), g.arc(m(x), m(y), 0.022 * k, 0, 7), g.fill()) : g.fillRect(m(x), m(y), 0.014 * k, (0.035 + acak(i, 4) * 0.04) * k);
  }
  for (const [x, y, a, b] of T.kolam) { elips(x, y, a, b)(); g.fillStyle = '#e8cf97'; g.fill(); elips(x, y, a - 0.06, b - 0.06)(); g.fillStyle = '#49c4ea'; g.fill(); elips(x - 0.07, y - b * 0.2, a * 0.45, b * 0.43)(); g.fillStyle = '#7ddcf5'; g.fill(); }
  for (const [w, s] of [[1.42, '#d9b878'], [1.36, '#ffedc4'], [1.26, P.dasarAir]]) { alur(); g.lineWidth = w * k; g.strokeStyle = s; g.stroke(); }
  // Jalan raya mengelilingi kota: trotoar, aspal, garis, dan zebra cross.
  const cincin = (r, w, s, garis) => { g.beginPath(); g.roundRect(m(-r), m(-r), 2 * r * k, 2 * r * k, 0.35 * k); g.lineWidth = w * k; g.strokeStyle = s; g.setLineDash((garis || []).map(x => x * k)); g.stroke(); g.setLineDash([]); };
  cincin(4.73, 0.66, '#cfa968'); cincin(4.73, 0.62, '#fff1cf'); cincin(4.73, 0.5, '#4b5f73'); cincin(4.73, 0.46, '#566c82'); cincin(4.73, 0.025, '#ffffff', [0.16, 0.14]);
  for (let i = 0; i < 2600; i++) { const s = acak(i, 7) * 4, a = -4.9 + (s % 1) * 9.8, b = 4.52 + acak(i, 8) * 0.42, [x, y] = [[a, b], [a, -b], [b, a], [-b, a]][Math.floor(s)]; g.fillStyle = acak(i, 9) > 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(20,30,45,.13)'; g.fillRect(m(x), m(y), 0.02 * k, 0.02 * k); }
  g.fillStyle = '#ffffff'; for (const p of [-2.1, 2.9]) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { g.fillRect(m(p + i * 0.1), m(s * 4.73 - 0.22), 0.055 * k, 0.44 * k); g.fillRect(m(s * 4.73 - 0.22), m(p + i * 0.1), 0.44 * k, 0.055 * k); }
  // Bayangan lembut di kaki tiap bangunan.
  g.shadowColor = 'rgba(122,74,20,.5)'; g.fillStyle = '#000'; for (const [v, x, z, s, putar = 0] of denah) { const w = v.nx * s, d = v.nz * s, kecil = w < 0.9 && v.ny > v.nx * 0.55; g.shadowBlur = (kecil ? 0.1 : 0.2) * k; g.shadowOffsetX = N * 3; g.save(); g.translate(m(x) - N * 3, m(z)); g.rotate(-putar); const f = kecil ? 0.45 : 0.98; g.fillRect(-w * f / 2 * k, -d * f / 2 * k, w * f * k, d * f * k); g.restore(); }
  g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = 0; g.restore();
  // Petak.
  petakPeta(peta).forEach((p, i) => {
    const q = letak3d(i), w = q.pojok ? 3 : 2;
    g.save(); g.translate(m(q.x), m(q.z)); if (!q.pojok && q.samping) g.rotate(-Math.PI / 2);
    g.fillStyle = '#c99c58'; bulat(-w / 2 + 0.04, -1.46, w - 0.08, 2.94, 0.17); g.fillStyle = '#ffffff'; bulat(-w / 2 + 0.04, -1.46, w - 0.08, 2.88, 0.17);
    g.fillStyle = naik(-1.4, 1.4, DASAR[p.jenis] || ['#ffffff', '#f3f8fa']); bulat(-w / 2 + 0.09, -1.41, w - 0.18, 2.77, 0.13);
    // Serat kertas halus, kilau di tepi atas, dan garis emas di sekeliling petak.
    g.save(); g.beginPath(); g.roundRect((-w / 2 + 0.09) * k, -1.41 * k, (w - 0.18) * k, 2.77 * k, 0.13 * k); g.clip();
    for (let n = 0; n < 420; n++) { g.fillStyle = acak(n, i, 1) > 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(150,110,50,.07)'; g.fillRect((acak(n, i, 2) - 0.5) * w * k, (acak(n, i, 3) - 0.5) * 2.9 * k, (0.03 + acak(n, i, 4) * 0.1) * k, 0.007 * k); }
    g.lineWidth = 0.05 * k; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.roundRect((-w / 2 + 0.1) * k, -1.395 * k, (w - 0.2) * k, 2.9 * k, 0.13 * k); g.stroke(); g.restore();
    g.lineWidth = 0.014 * k; g.strokeStyle = 'rgba(203,150,48,.75)'; g.beginPath(); g.roundRect((-w / 2 + 0.135) * k, -1.365 * k, (w - 0.27) * k, 2.68 * k, 0.1 * k); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const tulis = (teks, y, besar, lebar, tebal) => { let z = besar; do { g.font = `400 ${z * k}px ${HURUF}`; z *= 0.95; } while (g.measureText(teks).width > lebar * k); if (tebal) { g.lineJoin = 'round'; g.lineWidth = tebal * k; g.strokeStyle = '#ffffff'; g.strokeText(teks, 0, y * k); } g.fillText(teks, 0, y * k); };
    const nama = t(p.nama).toUpperCase(), kata = nama.split(' ');
    if (q.pojok) {
      g.save(); g.beginPath(); g.roundRect(-1.41 * k, -1.41 * k, 2.82 * k, 2.77 * k, 0.13 * k); g.clip(); g.fillStyle = 'rgba(255,255,255,.22)'; for (let n = 0; n < 16; n += 2) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 3 * k, n * Math.PI / 8, (n + 1) * Math.PI / 8); g.fill(); } g.restore();
      g.rotate(-Math.PI / 4); bintang8(g, 0, -0.3 * k, 1.12 * k); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); g.lineWidth = 0.05 * k; g.strokeStyle = '#ffc322'; g.stroke(); bintang8(g, 0, -0.3 * k, 0.98 * k); g.lineWidth = 0.015 * k; g.stroke(); g.fillStyle = TINTA; tulis(nama, 1.08, 0.5, 1.95, 0.13);
    } else {
      if (!p.kawasan) for (let a = 0; a < 4; a++) for (let b = 0; b < 6; b++) { bintang8(g, (a - 1.5) * 0.46 * k, (b - 2.5) * 0.46 * k, 0.19 * k); g.lineWidth = 0.016 * k; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(); }
      const jauh = !q.depan;   // sisi dekat kamera: pita di atas; sisi jauh: pita di bawah
      if (p.kawasan) {
        const y = jauh ? 0.74 : -1.41, sudut = (jauh ? [0, 0, 0.13, 0.13] : [0.13, 0.13, 0, 0]).map(x => x * k); g.fillStyle = naik(y, y + 0.62, CERAH[p.kawasan]); g.beginPath(); g.roundRect(-0.91 * k, y * k, 1.82 * k, 0.62 * k, sudut); g.fill();
        g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 0.02 * k; for (let n = -3; n <= 3; n++) for (const r of [0, Math.PI / 4]) { g.save(); g.translate(n * 0.36 * k, (y + 0.31) * k); g.rotate(r); g.strokeRect(-0.12 * k, -0.12 * k, 0.24 * k, 0.24 * k); g.restore(); } g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-0.91 * k, y * k, 1.82 * k, 0.05 * k); g.restore();
        const gb = ikon[i], s = 1.32; lengkungMihrab(g, 0, (jauh ? -0.75 : -0.14) * k, 1.4 * k, 1.2 * k); g.fillStyle = `${CERAH[p.kawasan][0]}4d`; g.fill(); g.lineWidth = 0.035 * k; g.strokeStyle = '#dfa02a'; g.stroke(); g.drawImage(gb, -s / 2 * k, ((jauh ? -0.75 : -0.16) - s / 2) * k, s * k, s * k);
      }
      g.fillStyle = TINTA; const y = p.kawasan ? (jauh ? 0.06 : 0.7) : (jauh ? 0.85 : 0.95);
      if (kata.length > 1) { tulis(kata[0], y - 0.13, 0.29, 1.74, 0.08); tulis(kata.slice(1).join(' '), y + 0.13, 0.29, 1.74, 0.08); } else tulis(nama, y, 0.35, 1.74, 0.08);
      if (p.kawasan) { g.font = `400 ${0.34 * k}px ${HURUF}`; g.fillStyle = '#07875a'; tulis(`${le(p.harga)} LE`, y + 0.45, 0.32, 1.62); }
    }
    g.restore();
  });
  return tekstur(c);
};
const lengkungMihrab = (g, x, y, w, h) => { const a = w / 2, d = h / 2; g.beginPath(); g.moveTo(x - a, y + d); g.lineTo(x - a, y - d * 0.3); g.quadraticCurveTo(x - a, y - d * 0.56, x - a * 0.62, y - d * 0.72); g.lineTo(x, y - d); g.lineTo(x + a * 0.62, y - d * 0.72); g.quadraticCurveTo(x + a, y - d * 0.56, x + a, y - d * 0.3); g.lineTo(x + a, y + d); g.closePath(); };
const bintang8 = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.765 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
/* Tulisan jadi huruf balok yang berdiri sendiri, selebar `lebar` balok: muka `muka`, badan `badan`, dan pelat `pelat` sedikit
   lebih besar di belakangnya supaya terbaca di depan bangunan apa pun. */
const hurufBalok = (teks, lebar, { muka, badan, pelat, tebal = 7 }) => {
  const [c, g] = kanvas(lebar * 2, lebar), sela = lebar * 0.012, atur = (z) => { g.font = `400 ${z}px ${HURUF}`; g.textBaseline = 'alphabetic'; };
  const panjang = () => [...teks].reduce((n, h) => n + g.measureText(h).width + sela, -sela);
  atur(100); const z = 100 * lebar / panjang(); atur(z); let x = 8; for (const h of teks) { g.fillText(h, x, z); x += g.measureText(h).width + sela; }
  const { data } = g.getImageData(0, 0, c.width, c.height), isi = (i, j) => i >= 0 && j >= 0 && i < c.width && j < c.height && data[(i + j * c.width) * 4 + 3] > 127;
  let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0; for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (isi(i, j)) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const p = 2, w = x1 - x0 + 1 + p * 2, h = y1 - y0 + 1 + p, v = new Voxel(w, h, tebal + 3);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = x0 + i - p, b = y1 - j;
    if (isi(a, b)) v.kotak(i, j, 0, 1, 1, 3, pelat).kotak(i, j, 3, 1, 1, tebal - 1, badan).set(i, j, tebal + 2, muka);
    else sekitar: for (let q = -p; q <= p; q++) for (let r = -p; r <= p; r++) if (Math.hypot(q, r) < p + 0.5 && isi(a + q, b + r)) { v.kotak(i, j, 0, 1, 1, 3, pelat); break sekitar; }
  }
  return v;
};
// Taman batu bertingkat tempat tulisannya berdiri: dinding batu, bibir terang, rumput, dan bunga.
const teras = (batu) => {
  const w = Math.max(...TERAS.map(q => q[0])), d = TERAS.reduce((n, q) => n + q[1], 0), v = new Voxel(w, TERAS[0][2] + 2, d); let z = 0;
  TERAS.forEach(([l, m, t], n) => {
    const x = (w - l) / 2, y = t - 2; v.kotak(x, 0, z, l, y, m, batu[0]).kotak(x, y, z, l, 2, m, '#fff4d8').kotak(x + 3, y + 1, z + (n ? 0 : 3), l - 6, 1, m - (n ? 3 : 6), '#43b356');
    for (let i = x + 3; i < x + l - 3; i++) for (let j = z + (n ? 0 : 3); j < z + m - 3; j++) { const q = acak(i, j, n); if (q > 0.93) v.set(i, y + 2, j, q > 0.985 ? '#ff7aa9' : q > 0.97 ? '#fff3a8' : '#2f9a45'); else if (q < 0.2) v.set(i, y + 1, j, '#57c767'); }
    z += m;
  });
  return v.bata(batu[0], batu.slice(1), 7, 4);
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

const DARI_DEPAN = new Vector3(0.18, 0.12, 1).normalize(), DARI_POJOK = new Vector3(1, 0.95, 1).normalize();
const luwes = (a, b, laju, dt) => a + (b - a) * (1 - Math.exp(-laju * dt));
const gelapkan = (w, n = 0.5) => `#${new Color(w).multiplyScalar(n).getHexString()}`;
const SELA = { 1: [[0, 0.1]], 2: [[-0.46, 0.1], [0.46, 0.1]], 3: [[-0.52, -0.2], [0, 0.45], [0.52, -0.2]], 4: [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.5], [0.5, 0.5]] };

export class Dunia {
  constructor(el, { tokoh, warna, warga = [], duktur, t = x => x, diam = false, peta }) {
    this.peta = petaAda(peta); const P = this.P = PETA[this.peta];
    this.el = el; this.diam = diam; this.zum = 1; this.warna = warna; this.buang = []; this.waktu = 0; this.uWaktu = { value: 3 };
    const r = this.r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: 'high-performance' }), lebar = window.innerWidth > 760;
    this.mutu = Math.min(window.devicePixelRatio || 1, lebar ? 2 : 2.5);
    r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.bahanCetak = bahanBalok(); this.tiang = [...TIANG.map(([x, z]) => [x, 0.98, z, 0.95]), [POHON[0] + 0.5, 0.9, POHON[1] + 0.5, 0.8], ...(this.peta === 'iskandariyah' ? [[-2.08, 3.35, -3.72, 3.2], [0.4, 0.7, 3.1, 0.8]] : this.peta === 'gurun' ? [[0.1, 0.5, 3.3, 1.5]] : this.peta === 'malam' ? [[-0.5, 0.75, 3.35, 0.95], [2.55, 0.75, 1.3, 0.8], [-0.35, 0.8, -1.35, 0.8]] : [])];
    // Lampu pertama mengikuti tokoh yang sedang jalan supaya kelihatan di tempat gelap.
    this.u = { uJam: this.uWaktu, uAwan: { value: P.awan }, uNyala: { value: P.lampu }, uLampu: { value: [new Vector4(0, -50, 0, 1.1), ...this.tiang.map(q => new Vector4(...q))] },
      uBakar: { value: 0 }, uTanah: { value: new Color(P.memantul) }, uKilap: { value: new Color(P.kilap[0]).multiplyScalar(P.kilap[1]) }, uKotak: { value: new Vector3(-0.62, 0.62, -0.45).normalize() }, uPantul: { value: null } };
    this.titik = lebar ? 14 : 8; this.pantulan = new Pantulan(lebar ? 1536 : 1024); this.u.uPantul.value = this.pantulan.kanvas.texture; this.buang.push(this.pantulan);
    this.bahan = cuaca(bahanBalok(), this.u, 'balok', { balok: true, titik: this.titik }); this.adegan = new Scene(); this.adegan.background = new Color(P.latar); if (P.kabut) this.adegan.fog = new Fog(...P.kabut); this.kamera = new PerspectiveCamera(30, 1, 1, 200);
    this.wajah = tokoh.map(x => this.cetak(boneka(x), 224, 0.62).toDataURL());
    const langit = new HemisphereLight(...P.langit); langit.layers.enable(LAPIS_PANTUL); this.adegan.add(langit);
    const [wm, km, pm] = P.matahari, m = new DirectionalLight(wm, km); m.position.set(...pm); m.castShadow = true; m.shadow.mapSize.setScalar(lebar ? 4096 : 2048); m.shadow.radius = P.lembut[0] * m.shadow.mapSize.x / 26; m.shadow.intensity = P.lembut[1]; m.layers.enable(LAPIS_PANTUL);
    Object.assign(m.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 2, far: 45 }); m.shadow.bias = -0.0005; m.shadow.normalBias = 0.02; this.adegan.add(m); r.shadowMap.enabled = true;
    this.efek = new Efek(this.adegan, diam); this.buang.push(this.efek); this.siluet = bayangTokoh(pm); this.bahanBayang = new MeshBasicMaterial({ map: this.siluet.map, color: P.bayang, transparent: true, opacity: 0.62, depthWrite: false }); this.buang.push(this.siluet.map, this.siluet.geo, this.bahanBayang);
    this.bangunKota(t, Math.min(r.capabilities.maxTextureSize, lebar || navigator.deviceMemory >= 6 ? 4096 : 3072));
    this.sorot = this.buatSorot();
    this.rumah = {}; this.label = []; this.apungan = [];
    this.pion = tokoh.map((x, i) => this.buatTokoh(x, warna[i]));
    this.warga = warga.map((x, i) => ({ ...this.buatTokoh(x, null, 0.0185), a: x.dari, b: x.ke, lama: 11 + i * 1.7, fase: i * 0.37 }));
    if (duktur) { this.duktur = this.buatTokoh(duktur, null, 0.041); this.duktur.g.position.set(DUKTUR[0], 0, DUKTUR[1]); this.duktur.badan.rotation.y = JEDA; }
    this.siapkanSerbuk();
    this.tuju = new Vector3(); this.tujuKini = null; this.geser = new Vector3(); this.jarakKini = 0;
    this.arah = new Vector3(1, 1.32, 1).normalize();
    this.kanan = new Vector3(1, 0, -1).normalize(); this.naik = new Vector3().crossVectors(this.arah, this.kanan).normalize();
    r.shadowMap.needsUpdate = true; r.toneMapping = NeutralToneMapping; r.toneMappingExposure = P.terang;
  }

  jejaring(geo, bahan = this.bahan, bayang = true) { const m = new Mesh(geo, bahan); m.castShadow = m.receiveShadow = bayang; this.buang.push(geo); return m; }
  model(v, skala, lantai = true) { return this.jejaring(new Rakit().tambah(v, { skala, lantai }).jadi()); }
  tercermin(m) { m.layers.enable(LAPIS_PANTUL); this.pantulan.basi = true; return m; }
  // Bayangan lembut untuk benda yang bergerak; `r`: jari-jari bendanya.
  bayangan(r, x = 0, z = 0) { const m = new Mesh(this.siluet.geo, this.bahanBayang); m.scale.setScalar(r); m.position.set(x, 0.026, z); return m; }

  /* Satu bentuk → gambar berlatar bening. `atas`: hanya bagian atasnya yang masuk (untuk foto wajah). `arah`: dari mana dilihat. */
  cetak(v, px, atas = 1, arah = atas < 1 ? DARI_DEPAN : DARI_POJOK) {
    const a = new Scene(), m = new Mesh(new Rakit().tambah(v, { skala: 1, lantai: false }).jadi(), this.bahanCetak), wajah = atas < 1, nada = this.r.toneMapping; this.r.toneMapping = NoToneMapping; a.add(m, new HemisphereLight('#f3fbff', '#ffd9a0', wajah ? 2.7 : 2.1));
    const l = new DirectionalLight('#fff1d2', 2.2); l.position.set(-9, 19, wajah ? 26 : 13); a.add(l);
    const kotak = new Box3().setFromObject(m), k = new OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
    if (wajah) kotak.min.y = kotak.max.y * (1 - atas);
    const tengah = kotak.getCenter(new Vector3()); k.position.copy(tengah).addScaledVector(arah, 500); k.lookAt(tengah); k.updateMatrixWorld();
    let q = 0; for (let i = 0; i < 8; i++) { const p = new Vector3(i & 1 ? kotak.min.x : kotak.max.x, i & 2 ? kotak.min.y : kotak.max.y, i & 4 ? kotak.min.z : kotak.max.z).applyMatrix4(k.matrixWorldInverse); q = Math.max(q, Math.abs(p.x), Math.abs(p.y)); }
    q *= 1.03; Object.assign(k, { left: -q, right: q, top: q, bottom: -q }); k.updateProjectionMatrix();
    this.r.setPixelRatio(1); this.r.setSize(px, px, false); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(a, k);
    const [c, g] = kanvas(px); g.drawImage(this.el, 0, 0); m.geometry.dispose(); this.r.toneMapping = nada; return c;
  }

  bangunKota(t, N) {
    const a = this.adegan, k = new Rakit(), P = this.P, W = P.papan, T = TATA[this.peta], gurun = P.luar === 'gurun', diNil = (u) => diAir(T.air, u), petak = petakPeta(this.peta);
    const denah = [...T.isi(), ...TIANG.map(([x, z]) => [B.lampu(), x, z, 0.03]), [teras(W.batu), MAJU * Math.SQRT1_2, MAJU * Math.SQRT1_2, 0.05, JEDA]];
    // Papan tebal, pinggirannya hijau berhias bintang segi delapan.
    const alas = new Voxel(172, 18, 172); alas.kotak(3, 0, 3, 166, 8, 166, MEREK.tua).kotak(2, 7, 2, 168, 1, 168, '#ffc322').kotak(0, 8, 0, 172, 9, 172, MEREK.hijau).kotak(1, 17, 1, 170, 1, 170, W.muka);
    for (let i = 0; i < 172; i++) { for (let y = 0; y < 9; y++) { const w = y === 0 || y === 8 ? '#ffc322' : khatam((i + 4) % 12 - 6, y - 4); if (w) alas.set(i, 8 + y, 171, w).set(171, 8 + y, i, w); } }
    k.tambah(alas, { skala: 0.1, y: -1.801 });
    for (const [v, x, z, skala, putar = 0] of denah) k.tambah(v, { x, z, skala, putar });
    // Pantai di luar papan.
    [[9.7, 9.7, 15], [-9.7, 5.5, 17], [-9.6, 9.5, 13], [9.6, -5.8, 16], [5.2, 9.75, 12], [-4.3, -9.6, 15], [9.75, 2.4, 13], [-9.75, -3.2, 14], [2.6, -9.75, 15], [-9.6, -9.6, 16], [9.6, -9.6, 14], [-2.5, 9.8, 14]].forEach(([x, z, h], i) => k.tambah(gurun && i % 3 === 1 ? L.gunung(40, 26) : B.kurma(h), { x: gurun && i % 3 === 1 ? x * 1.95 : x, z: gurun && i % 3 === 1 ? z * 1.95 : z, putar: i * 0.8, skala: gurun && i % 3 === 1 ? 0.15 : 0.055, y: -1.8 }));
    [[9.5, 8.6, '#ff7aa9'], [8.7, 9.6, '#ffd23e'], [-9.5, 8.4, '#ffffff'], [-9.5, 1.2, '#ff7aa9'], [9.5, -3.2, '#ffd23e'], [1.4, 9.6, '#ff7aa9'], [9.6, 5.4, '#ffffff'], [-6.5, 9.6, '#ffd23e']].forEach(([x, z, w]) => k.tambah(B.semak(w), { x, z, skala: 0.05, y: -1.8 }));
    if (gurun) [[11.5, 4, 0.4], [12.4, 6.2, 0.7], [11.8, 8.6, 0.5], [-3, 12, 1.5], [-5.4, 12.4, 1.7], [4.6, 12.2, 1.4]].forEach(([x, z, putar]) => k.tambah(B.unta(), { x, z, putar, skala: 0.06, y: -1.8 }));
    else if (!P.hujan) [[10.6, 7.2, '#ff5a4e'], [10.9, -1.2, '#2f9bf0'], [6.8, 10.9, '#17b56f'], [-0.6, 10.8, '#ffb02e']].forEach(([x, z, w]) => k.tambah(L.payung(w), { x, z, skala: 0.045, y: -1.8, putar: 0.7 }));
    this.hiasKota(k, denah); this.tulisanKota(k);
    a.add(this.tercermin(this.jejaring(k.jadi())));
    const siap = {}, ikon = petak.map((p, i) => p.kawasan && (siap[p.gambar === 'flat' || p.gambar === 'kampus' ? i : p.gambar] ||= this.cetak(p.gambar === 'flat' ? B.flat(...B.FLAT[i % 4]) : p.gambar === 'kampus' ? B.kampus(i % 2 ? '#22b878' : '#ff6f9f') : ({ ...B.IKON, ...L.IKON })[p.gambar](), 384)));
    const datar = (geo, bahan, y) => { const m = this.jejaring(geo, bahan, false); m.position.y = y; m.receiveShadow = true; this.buang.push(bahan); a.add(m); return m; };
    const map = gambarPapan(N, t, ikon, denah, this.peta); map.anisotropy = this.r.capabilities.getMaxAnisotropy(); this.buang.push(map);
    datar(new PlaneGeometry(SISI, SISI).rotateX(-Math.PI / 2), cuaca(new MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: P.papanTerang }), this.u, 'papan', { licin: P.hujan ? 0.46 : 0.36, kilap: P.hujan ? 0.4 : 0.45, basah: !!P.hujan, titik: this.titik }), 0.012);
    datar(new PlaneGeometry(170, 170).rotateX(-Math.PI / 2), cuaca(bahanAir(this.uWaktu, P.luar, P), this.u, P.luar, gurun ? { titik: this.titik } : { air: true, kilap: 0.6, titik: this.titik }), -1.8);
    // Sungai Nil: pita air mengikuti lengkungnya, berhenti di jembatan jalan raya.
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= 36; i++) { const [x, z] = diNil(i / 36), [x1, z1] = diNil(i / 36 + 0.01), p = Math.hypot(x1 - x, z1 - z), nx = -(z1 - z) / p * 0.63, nz = (x1 - x) / p * 0.63; pos.push(x + nx, 0, z + nz, x - nx, 0, z - nz); nor.push(0, 1, 0, 0, 1, 0); if (i) { const b = i * 2; idx.push(b - 2, b, b - 1, b, b + 1, b - 1); } }
    const nil = new BufferGeometry(); nil.setAttribute('position', new Float32BufferAttribute(pos, 3)); nil.setAttribute('normal', new Float32BufferAttribute(nor, 3)); nil.setIndex(idx); datar(nil, cuaca(bahanAir(this.uWaktu, 'nil', P), this.u, 'nil', { air: true, licin: 0.55, kilap: 1, titik: this.titik }), 0.02);
    this.benda = petak.flatMap((p, i) => {
      if (p.kawasan) return [];
      const q = letak3d(i), mulai = p.jenis === 'mulai', m = this.model(mulai ? lambang() : B.BENDA[p.jenis](), mulai ? 0.034 : q.pojok ? 0.044 : 0.037, false); m.castShadow = false; m.rotation.y = JEDA;
      const [x, z] = q.pojok ? [q.x - 0.72, q.z - 0.72] : dalamPetak(i, 0, q.depan ? -0.7 : -0.5), y = q.pojok ? 0.12 : 0.25; m.position.set(x, y, z); a.add(m, this.bayangan(q.pojok ? 0.52 : 0.4, x, z)); return [{ m, y, fase: i, petak: i }];
    });
    const layar = P.hujan ? L.perahuIkan('#3e9bf5') : B.felucca();
    this.perahu = gurun ? [] : [[12.8, 13.6, 9], [-14, 12, 11], [14, -11.6, 13]].map(([x, z, lama], i) => { const m = this.model(P.hujan ? L.perahuIkan(['#3e9bf5', '#17a56b', '#ffb02e'][i]) : layar, P.hujan ? 0.075 : 0.065); a.add(m); return { m, x, z, lama, fase: i * 2 }; });
    this.layar = this.model(layar, P.hujan ? 0.027 : 0.021); a.add(this.layar);
    // Di gurun yang lewat di jalan raya kafilah unta, bukan taksi.
    const mobil = gurun ? B.unta() : B.taksi(); this.taksi = (gurun ? [0, 0.035, 0.07, 0.5, 0.535] : [0, 0.31, 0.55, 0.8]).map(fase => { const m = this.model(mobil, gurun ? 0.027 : 0.0205); m.castShadow = false; const b = this.bayangan(gurun ? 0.24 : 0.3); a.add(m, b); return { m, b, fase }; });
    this.suasana();
  }

  /* TALQEEH BOARDGAME sebagai huruf balok di taman tengah kota, seperti tulisan nama kota di alun-alun, dengan logonya di belakang.
     Hurufnya rebah sedikit ke arah kamera dan bermandi cahaya sendiri, karena mataharinya datang dari belakang. */
  tulisanKota(k) {
    const dalam = TERAS.reduce((n, q) => n + q[1], 0) * 0.05, bahan = cuaca(bahanBalok(), { ...this.u, uNyala: { value: Math.max(this.P.lampu, 0.8) }, ...(!this.P.lampu && { uLampu: { value: this.u.uLampu.value.map(() => new Vector4(0, -50, 0, 1)) } }) }, 'balok', { balok: true, titik: this.titik }); let z = MAJU - dalam / 2; this.buang.push(bahan);
    const tengah = TERAS.map(([, m]) => { z += m * 0.05; return z - m * 0.025; }), letak = (n, u, maju) => { const d = tengah[n] + maju; return { x: (d + u) * Math.SQRT1_2, z: (d - u) * Math.SQRT1_2, y: TERAS[n][2] * 0.05 - 0.01 }; };
    const berdiri = (v, n, skala, u, maju, rebah) => { v.warna = v.warna.map(w => ({ '#ffffff': '#fffdf4', '#ffc322': '#ffc21f' })[w] || w); const m = this.jejaring(new Rakit().tambah(v, { skala, lantai: false }).jadi(), bahan), p = letak(n, u, maju); m.position.set(p.x, p.y - 0.03, p.z); m.rotation.order = 'YXZ'; m.rotation.set(-rebah, JEDA, 0); this.adegan.add(this.tercermin(m)); };
    berdiri(lambang(), 0, 0.0285, -0.13, 0.1, 0.22);
    berdiri(hurufBalok('TALQEEH', 156, { muka: '#fffdf4', badan: '#e8a51c', pelat: MEREK.tua }), 1, 0.0345, 0, 0.24, 0.42);
    berdiri(hurufBalok('BOARDGAME', 138, { muka: '#ffc21f', badan: '#c77d0e', pelat: MEREK.tua, tebal: 6 }), 2, 0.0305, 0, 0.16, 0.42);
    for (const s of [-1, 1]) { k.tambah(B.kurma(12), { ...letak(0, s * 1.2, 0), putar: JEDA, skala: 0.03 }); k.tambah(B.semak(s < 0 ? '#ff7aa9' : '#ffd23e'), { ...letak(1, s * 2.72, 0.36), putar: JEDA, skala: 0.02 }); }
  }

  // Untaian fanus di atas jalan (Kairo Malam). `pendar`: titik yang diberi lingkar cahaya: [x, y, z, warna, besar].
  hiasKota(k) {
    this.pendar = this.P.lampu ? this.tiang.map(([x, y, z, w]) => [x, y - 0.05, z, '#ffc266', w > 3 ? 3.4 : 1.35]) : [];
    if (this.peta !== 'malam') return;
    let n = 0; const tali = [];
    for (const [[x0, z0], [x1, z1]] of [[[0, 4.32], [4.32, 4.32]], [[4.32, 0.3], [4.32, 4.32]], [[-4.32, 4.32], [0, 4.32]], [[4.32, -4.32], [4.32, 0.3]], [[-4.32, 0.6], [-4.32, 4.32]], [[-1.4, -4.32], [4.32, -4.32]], [[-4.32, -4.32], [-1.4, -4.32]]]) {
      const titik = (u) => [x0 + (x1 - x0) * u, 1.02 - Math.sin(u * Math.PI) * 0.22, z0 + (z1 - z0) * u];
      for (let i = 0; i < 16; i++) tali.push(...titik(i / 16), ...titik((i + 1) / 16));
      for (let i = 1; i < 6; i++) { const [x, y, z] = titik(i / 6); k.tambah(L.fanus(n), { x, y: y - 0.36, z, skala: 0.0155, lantai: false }); this.pendar.push([x, y - 0.24, z, L.FANUS[n++ % 4], 0.85]); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(tali, 3)); const m = new LineSegments(g, new MeshBasicMaterial({ color: '#2a2140' })); this.buang.push(g); this.adegan.add(m);
  }

  /* Titik bercahaya, hujan, sorot mercusuar, balon udara, dan burung, sesuai map-nya. */
  suasana() {
    const a = this.adegan, P = this.P, titik = [...this.pendar], c = new Color();
    // Kunang-kunang di malam hari, debu keemasan di gurun.
    const kecil = this.peta === 'malam' ? 46 : this.peta === 'gurun' ? 70 : 0;
    for (let i = 0; i < kecil; i++) titik.push([(acak(i, 1) - 0.5) * 16, 0.5 + acak(i, 2) * 2.6, (acak(i, 3) - 0.5) * 16, this.peta === 'malam' ? '#d8ff9a' : '#ffd9a0', 0.2, 1 + acak(i, 4) * 9]);
    this.uPx = { value: 1000 };
    if (titik.length) {
      const g = new BufferGeometry(), kuat = Math.max(0.35, P.lampu);
      g.setAttribute('position', new Float32BufferAttribute(titik.flatMap(q => q.slice(0, 3)), 3)); g.setAttribute('warna', new Float32BufferAttribute(titik.flatMap(q => { c.set(q[3]); return [c.r * kuat, c.g * kuat, c.b * kuat]; }), 3)); g.setAttribute('gaya', new Float32BufferAttribute(titik.flatMap(q => [q[4], q[5] || 0]), 2));
      const m = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uJam: this.uWaktu, uPx: this.uPx },
        vertexShader: 'attribute vec3 warna; attribute vec2 gaya; varying vec3 vW; uniform float uJam, uPx; void main() { vec3 p = position; float f = gaya.y; float hidup = 1.0; if (f > 0.0) { p += vec3(sin(uJam * 0.5 + f * 7.0), sin(uJam * 0.8 + f * 3.0) * 0.4, cos(uJam * 0.4 + f * 5.0)) * 0.7; hidup = 0.35 + 0.65 * max(0.0, sin(uJam * 1.6 + f * 11.0)); } vW = warna * hidup; vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = gaya.x * uPx / -v.z; }',
        fragmentShader: 'varying vec3 vW; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float s = pow(1.0 - r, 2.2) * 0.62 + pow(max(0.0, 1.0 - r * 3.2), 2.0) * 0.9; gl_FragColor = vec4(vW * s, 1.0); #include <colorspace_fragment>\n }'.replace('#include', '\n#include') }));
      m.frustumCulled = false; m.renderOrder = 4; this.buang.push(g); a.add(m);
    }
    if (P.hujan) {
      const pos = [], ujung = []; for (let i = 0; i < 620; i++) { const q = [(acak(i, 5) - 0.5) * 26, acak(i, 6) * 15, (acak(i, 7) - 0.5) * 26]; pos.push(...q, ...q); ujung.push(0, 1); }
      const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('ujung', new Float32BufferAttribute(ujung, 1));
      const m = new LineSegments(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uJam: this.uWaktu }, vertexShader: 'attribute float ujung; varying float vU; uniform float uJam; void main() { float y = mod(position.y - uJam * 13.0, 15.0) - 0.3; vU = ujung; gl_Position = projectionMatrix * viewMatrix * vec4(position.x + y * 0.09 + ujung * 0.06, y + ujung * 0.62, position.z, 1.0); }', fragmentShader: 'varying float vU; void main() { gl_FragColor = vec4(0.86, 0.94, 1.0, 0.34 * (1.0 - vU)); }' }));
      m.frustumCulled = false; m.renderOrder = 3; this.buang.push(g); a.add(m);
      // Sorot mercusuar: dua kerucut cahaya yang berputar.
      const j = 7.5, kg = new ConeGeometry(0.95, j, 24, 8, true).translate(0, -j / 2, 0).rotateZ(Math.PI / 2 + 0.12), p = kg.attributes.position, w = []; for (let i = 0; i < p.count; i++) { const u = Math.max(0, 1 - Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) / j) ** 1.5 * 0.2; w.push(u, u * 0.86, u * 0.55); }
      kg.setAttribute('color', new Float32BufferAttribute(w, 3)); const b = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
      this.sinar = new Group(); for (const r of [0, Math.PI]) { const s = new Mesh(kg, b); s.rotation.y = r; s.renderOrder = 4; this.sinar.add(s); } this.sinar.position.set(-2.08, 3.35, -3.72); this.buang.push(kg, b); a.add(this.sinar);
    }
    this.balon = this.peta !== 'gurun' ? [] : [[-6.4, 4.6, -10.4, '#ff5a4e', '#ffc322'], [-11.2, 3.0, -4.6, '#3e9bf5', '#ffffff'], [6.6, 5.6, -11.6, '#17a56b', '#ffe27a'], [-12.5, 6.4, 3.4, '#b06be0', '#ffc8dd']].map(([x, y, z, p, q], i) => { const m = this.model(L.balon(p, q), 0.075, false); m.castShadow = false; m.position.set(x, y, z); a.add(m); return { m, x, y, fase: i * 1.7 }; });
    const sayap = new BufferGeometry(); sayap.setAttribute('position', new Float32BufferAttribute([0, 0, 0.09, 0, 0, -0.09, 0.42, 0.05, -0.12], 3)); this.buang.push(sayap); const putih = new MeshBasicMaterial({ color: P.hujan ? '#e6eef4' : '#ffffff', side: DoubleSide }); this.buang.push(putih);
    this.burung = P.lampu > 0.9 || this.peta === 'gurun' ? [] : Array.from({ length: 7 }, (_, i) => { const g = new Group(), s = [1, -1].map(k => { const m = new Mesh(sayap, putih); m.scale.x = k; g.add(m); return m; }); a.add(g); return { g, s, i }; });
  }

  /* Pohon Talqeeh dan serbuk emasnya. Jawaban benar: serbuk terbang dari tokoh ke pohon, lalu pohonnya tumbuh satu tahap.
     Pohon berbuah: kurmanya terbang ke tokoh yang memanen. */
  aturPohon(s, awal) {
    const tahap = tahapPohon(s), benar = s.pemain.reduce((n, p) => n + p.benar, 0);
    if (this.benar === benar) return; this.benar = benar;
    const tunda = awal || this.diam ? 0 : 0.75;
    if (!awal && !this.diam) {
      const q = this.pion[s.giliran].g.position, dari = [q.x, 1.1, q.z], ke = [POHON[0], 1.5, POHON[1]];
      this.kiriman.push({ dari, ke, mulai: this.waktu, n: 26, besar: 1 }); if (tahap === TAHAP_BUAH) this.kiriman.push({ dari: [ke[0], 2.3, ke[2]], ke: s.giliran, mulai: this.waktu + 1.3, n: 34, besar: 1.7 }), this.efek.kembangApi(1.2, POHON);
    }
    this.tahapBaru = { tahap, saat: this.waktu + tunda };
  }
  tumbuhkan(tahap) {
    if (this.pohon) { this.adegan.remove(this.pohon.m); this.pohon.m.geometry.dispose(); this.buang = this.buang.filter(x => x !== this.pohon.m.geometry); }
    const v = pohon(tahap); v.goyang = 0.7; const m = this.tercermin(this.model(v, 0.038)); m.position.set(POHON[0], 0.012, POHON[1]); m.rotation.y = JEDA; this.adegan.add(m);
    this.pohon = { m, mulai: this.pohon ? this.waktu : -9 }; this.tinggiPohon = [0.5, 0.88, 1.3, 1.67, 1.92, 2.05][tahap]; this.r.shadowMap.needsUpdate = true;
  }
  siapkanSerbuk() {
    const g = new BoxGeometry(0.075, 0.075, 0.075), b = new MeshBasicMaterial({ color: '#ffcf3a' }); this.buang.push(g, b);
    this.kiriman = []; this.serbuk = new InstancedMesh(g, b, 110); this.serbuk.frustumCulled = false; this.adegan.add(this.serbuk); this.mx = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Euler()];
  }
  gerakSerbuk(w) {
    const [m, p, q, k, e] = this.mx, S = this.serbuk; let i = 0;
    const taruh = (x, y, z, besar, putar) => { if (i < 110) S.setMatrixAt(i++, m.compose(p.set(x, y, z), q.setFromEuler(e.set(putar, putar * 1.3, 0)), k.setScalar(besar))); };
    // Serbuk yang selalu melayang di sekitar pohon.
    const t = this.tinggiPohon || 0.5; for (let n = 0; n < 14; n++) { const u = (w * (0.09 + acak(n) * 0.05) + acak(n, 2)) % 1, a = n * 2.4 + w * 0.35, r = 0.42 + acak(n, 3) * 0.5; taruh(POHON[0] + Math.cos(a) * r, 0.35 + u * (t + 0.5), POHON[1] + Math.sin(a) * r, 0.55 * Math.sin(u * Math.PI), w + n); }
    this.kiriman = this.kiriman.filter(x => w - x.mulai < 1.9);
    for (const x of this.kiriman) {
      const tj = Array.isArray(x.ke) ? x.ke : (({ x: a, z: b }) => [a, 1.2, b])(this.pion[x.ke].g.position);
      for (let n = 0; n < x.n; n++) { const u = (w - x.mulai - n * 0.022) / 0.95; if (u <= 0 || u >= 1) continue; const h = u * u * (3 - 2 * u), s = Math.sin(u * Math.PI), a = n * 2.4; taruh(x.dari[0] + (tj[0] - x.dari[0]) * h + Math.cos(a) * s * 0.5, x.dari[1] + (tj[1] - x.dari[1]) * h + s * (1.5 + acak(n) * 0.8), x.dari[2] + (tj[2] - x.dari[2]) * h + Math.sin(a) * s * 0.5, x.besar * Math.min(1, s * 2.2), u * 7 + n); }
    }
    S.count = i; S.instanceMatrix.needsUpdate = true;
  }

  buatTokoh(x, warna, skala = 0.041) {
    const g = new Group(), badan = this.model(boneka(x), skala, false); badan.castShadow = false; g.add(badan);
    const jari = warna ? 0.74 : skala * 12, bayang = this.bayangan(jari); g.add(bayang);
    if (warna) {
      const alas = new Mesh(this.geoAlas ||= new CylinderGeometry(0.6, 0.66, 0.16, 48), new MeshLambertMaterial({ color: warna })), pinggir = new Mesh(this.geoPinggir ||= new CylinderGeometry(0.72, 0.74, 0.07, 48), this.bahanPutih ||= new MeshLambertMaterial({ color: '#ffffff' })), atas = new Mesh(this.geoAtas ||= new CylinderGeometry(0.52, 0.52, 0.02, 48), new MeshLambertMaterial({ color: gelapkan(warna, 0.72) }));
      alas.position.y = 0.1; pinggir.position.y = 0.035; atas.position.y = 0.185; g.add(alas, pinggir, atas); badan.position.y = 0.19; this.buang.push(alas.material, atas.material);
    }
    this.adegan.add(g);
    return { g, badan, dasar: badan.position.y, bayang, jari };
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
  atur({ s, posisi, tuju = {}, pilih = -1, tanda = {}, fokus = [], sisa, seluruh }) {
    const awal = !this.keadaan; this.keadaan = { s, posisi, fokus, sisa: { atas: 0, bawah: 0, kiri: 0, kanan: 0, ...sisa }, seluruh };
    this.aturPohon(s, awal);
    // Rumah belajar.
    for (let i = 0; i < 24; i++) {
      const m = s.milik[i], gelap = m && padam(s, i), kunci = m ? `${m.p}-${m.lantai}-${gelap}` : '', ada = this.rumah[i];
      if ((ada?.kunci || '') === kunci) continue;
      if (ada) { this.adegan.remove(ada.m); ada.m.geometry.dispose(); this.lepas(ada.lapis); delete this.rumah[i]; }
      if (m) {
        const q = letak3d(i), tinggi = m.lantai === MARKAZ, w2 = [this.warna[m.p], gelapkan(this.warna[m.p])], g = this.model(tinggi ? B.markaz(...w2) : B.rumahBelajar(m.lantai, ...w2), 0.0425), [x, z] = dalamPetak(i, 0, q.depan ? -1.08 : 1.06);
        g.position.set(x, 0.01, z); g.rotation.y = q.samping ? Math.PI / 2 : 0; this.adegan.add(this.tercermin(g)); if (!awal && ada?.kunci.slice(0, 3) !== kunci.slice(0, 3)) { this.efek.bangun(x, z, this.warna[m.p]); if (tinggi) this.efek.kembangApi(0.5, [x, z]); }
        this.rumah[i] = { kunci, m: g, lapis: this.lapisPetak(i, gelap ? '#14202c' : this.warna[m.p], 0.02, null, gelap ? 0.62 : 0.3), mulai: awal || ada?.kunci.slice(0, 3) === kunci.slice(0, 3) ? -9 : this.waktu };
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
        if (!teks) continue;
        const b = this.tulisan(teks, { latar: n ? '#ffd23e' : '#ffffff' }, n ? 1.75 : 1.25); b.position.set(q.x, n ? 2.35 : 1.35, q.z); b.userData.y = b.position.y; b.userData.pilih = n; this.label.push(b);
      }
      this.sorot.panah.visible = pilih >= 0; if (pilih >= 0) { const q = letak3d(pilih); this.sorot.panah.position.set(q.x, 0.9, q.z); }
    }
    // Tanda yang menetap di atas petak: tinggal satu lagi menang, daurah, atau numpang gratis.
    const kunciTanda = JSON.stringify(tanda);
    if (kunciTanda !== this.kunciTanda) {
      this.kunciTanda = kunciTanda; (this.tanda || []).forEach(b => this.lepas(b));
      this.tanda = Object.entries(tanda).map(([i, x]) => { const q = letak3d(+i), b = this.tulisan(x.teks, { latar: x.latar, huruf: x.huruf, garis: '#ffffff' }, 1.5); b.position.set(q.x, 0, q.z); b.userData.y = s.milik[i] ? 1.75 + s.milik[i].lantai * 0.3 : 1.35; if (x.naik) b.userData.y += 0.75; b.userData.awas = x.awas; return b; });
    }
    // Pion. Uang yang berubah baru diperlihatkan setelah tokohnya sampai.
    const berjalan = posisi[s.giliran] !== s.pemain[s.giliran].pos, ubah = [];
    this.angkot = berjalan && s.jalan?.tramco ? this.pion[s.giliran] : null;
    this.pion.forEach((p, n) => {
      p.g.visible = !s.pemain[n].keluar; if (!p.g.visible) return;
      const serumah = s.pemain.map((_, j) => j).filter(j => !s.pemain[j].keluar && posisi[j] === posisi[n]), [a, b] = SELA[serumah.length][serumah.indexOf(n)];
      const maju = posisi[n] % 6 ? 0 : 0.36, [x, z] = dalamPetak(posisi[n], a, b).map(u => u + maju), giliran = n === s.giliran;   // di petak pojok berdiri di depan bendanya
      if (!p.ke) { p.ke = [x, z]; p.g.position.set(x, 0, z); } else if (p.ke[0] !== x || p.ke[1] !== z) {
        const pindah = p.petak !== posisi[n];
        Object.assign(p, { dari: [p.g.position.x, p.g.position.z], ke: [x, z], mulai: this.waktu, tinggi: pindah ? 0.75 : 0.15 });
        if (pindah) { p.melangkah = true; p.hadap = Math.atan2(x - p.dari[0], z - p.dari[1]); p.jalan = this.waktu; }
      }
      p.petak = posisi[n]; p.giliran = giliran;
      const { uang, jawab, benar } = s.pemain[n];
      if (p.jawab != null && jawab > p.jawab && benar === p.benar) { p.salah = this.waktu; this.efek.salah(...this.kepala(n)); }
      p.jawab = jawab; p.benar = benar;
      if (!berjalan) { if (p.uang != null && uang !== p.uang) ubah.push([n, uang - p.uang]); p.uang = uang; }
    });
    // Koin terbang dari yang membayar ke yang menerima; kalau hanya satu pihak, dari langit atau ke petaknya.
    const keluar = ubah.find(u => u[1] < 0), masuk = ubah.find(u => u[1] > 0), jeda = 0.3;
    for (const [n, beda] of ubah) {
      const terima = beda > 0, banyak = Math.min(12, Math.max(3, Math.round(Math.abs(beda) / 700))), tangan = () => { const [x, z] = this.kepala(n); return [x, 1.35, z]; };
      this.apung(n, beda, jeda + (terima ? 0.6 : 0));
      if (terima && keluar) this.efek.koin(() => { const [x, z] = this.kepala(keluar[0]); return [x, 1.35, z]; }, tangan, banyak, jeda);
      else if (terima) this.efek.koin(() => { const [x, , z] = tangan(); return [x - 0.6, 4.6, z - 0.6]; }, tangan, banyak, jeda);
      else if (!masuk) { const q = letak3d(posisi[n]); this.efek.koin(tangan, [q.x, 0.15, q.z], banyak, jeda - 0.25); }
    }
  }
  tulisan(teks, gaya, besar) {
    const map = gambarLabel(teks, gaya), b = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false, fog: false })); b.scale.set(besar, besar / 2, 1); b.renderOrder = 5; b.userData.map = map; this.adegan.add(b); return b;
  }
  kepala(n) { const p = this.pion[n]; return p.ke || [p.g.position.x, p.g.position.z]; }
  apung(n, beda, jeda = 0) { const b = this.tulisan(`${beda > 0 ? '+' : '−'}${le(Math.abs(beda))}`, { polos: true, huruf: beda > 0 ? '#07945c' : '#e0362b' }, 2.3); b.visible = false; this.apungan.push({ b, n, mulai: this.waktu + (this.diam ? 0 : jeda), besar: b.scale.x }); }

  /* Kamera: jarak terkecil yang memuat semua titik fokus di ruang yang tidak tertutup panel. */
  aturKamera(dt) {
    const { fokus, sisa, seluruh } = this.keadaan, w = this.w, h = this.h, bebas = Math.max(140, h - sisa.atas - sisa.bawah);
    const titik = seluruh ? [[-8.4, -8.4], [8.4, -8.4], [8.4, 8.4], [-8.4, 8.4]].map(([x, z]) => new Vector3(x, 0, z)) : fokus.flatMap(i => { const q = letak3d(i); return [new Vector3(q.x, 0, q.z), new Vector3(q.x, 2.7, q.z)]; });
    const tengah = titik.reduce((a, b) => a.add(b), new Vector3()).divideScalar(titik.length);
    // Sedikit condong ke tengah kota supaya bangunannya ikut kelihatan.
    if (!seluruh) tengah.lerp(new Vector3(0, 0, 0), w > 760 ? 0.3 : 0.2);
    const tv = Math.tan(this.kamera.fov * Math.PI / 360), tx = tv * (w - sisa.kiri - sisa.kanan) / h, ty = tv * bebas / h, lega = seluruh ? 0.35 : 1.75, atas = seluruh ? 0.35 : 0.9;
    let d = seluruh ? 10 : w > 760 ? 17 : 14.5;
    for (const p of titik) { const v = p.clone().sub(tengah), maju = v.dot(this.arah); d = Math.max(d, (Math.abs(v.dot(this.kanan)) + lega) / tx + maju, (Math.abs(v.dot(this.naik)) + atas) / ty + maju); }
    // Zoom dari pemain. Makin jauh, makin ke tengah papan, jadi seluruh kotanya kelihatan.
    d = Math.min(Math.max(d, 58), Math.max(7, d / this.zum)); if (this.zum < 1) tengah.multiplyScalar(Math.max(0, 1 - (1 - this.zum) * 2));
    this.tuju.copy(tengah).add(this.geser);
    const geserY = (sisa.bawah - sisa.atas) / 2;
    if (!this.tujuKini || dt == null) { this.tujuKini = this.tuju.clone(); this.jarakKini = d; this.geserY = geserY; if (dt != null && !this.diam) { this.tujuKini.multiplyScalar(0.2); this.jarakKini = d * 1.9; this.masuk = this.waktu; } }
    // Papan dibuka dari jauh, lalu kameranya mendekat pelan.
    const pembuka = this.masuk != null && this.waktu - this.masuk < 2.2, laju = this.ditarik ? 30 : pembuka ? 2.1 : 4.2;
    for (const s of ['x', 'y', 'z']) this.tujuKini[s] = luwes(this.tujuKini[s], this.tuju[s], laju, dt || 0);
    this.jarakKini = luwes(this.jarakKini, d, pembuka ? 2.1 : this.ditarik ? 24 : 7, dt || 0); this.dizum = Math.abs(this.jarakKini - d) > 0.05; this.geserY = luwes(this.geserY, geserY, 6, dt || 0);
    this.kamera.position.copy(this.tujuKini).addScaledVector(this.arah, this.jarakKini); this.kamera.lookAt(this.tujuKini); this.kamera.position.addScaledVector(this.naik, this.efek.goyang);
    this.kamera.setViewOffset(w, h, (sisa.kanan - sisa.kiri) / 2, this.geserY, w, h);
  }

  ukur(w, h, dpr = this.mutu) {
    if (!w || !h) return; this.w = w; this.h = h; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.kamera.aspect = w / h; this.kamera.updateProjectionMatrix(); this.uPx.value = h * dpr / (2 * Math.tan(this.kamera.fov * Math.PI / 360));
  }

  gerak(dt) {
    const w = (this.waktu += dt), d = this.diam; if (!d) this.uWaktu.value += dt;
    this.pion.forEach(p => {
      if (!p.ke) return;
      const t = p.mulai == null || d ? 1 : Math.min(1, (w - p.mulai) / 0.25);
      if (t >= 1 && p.melangkah) { p.melangkah = false; this.mendarat(p); }
      if (p.dari) p.g.position.set(p.dari[0] + (p.ke[0] - p.dari[0]) * t, 0, p.dari[1] + (p.ke[1] - p.dari[1]) * t);
      const lompat = t < 1 ? Math.sin(t * Math.PI) * p.tinggi : 0, darat = t >= 1 && p.mulai != null ? Math.max(0, 1 - (w - p.mulai - 0.25) / 0.16) : 0;
      const napas = p.giliran && t >= 1 && !d ? Math.abs(Math.sin(w * 3.2)) * 0.09 : 0, gepeng = d ? 0 : Math.sin(darat * Math.PI) * 0.14;
      p.badan.position.y = p.dasar + lompat + napas; p.badan.scale.set(1 + gepeng, 1 - gepeng, 1 + gepeng);
      const hadap = p.jalan != null && w - p.jalan < 0.42 ? p.hadap : JEDA; let beda = hadap - p.badan.rotation.y; beda = Math.atan2(Math.sin(beda), Math.cos(beda)); p.badan.rotation.y += d ? beda : beda * (1 - Math.exp(-14 * dt));
      p.bayang.scale.setScalar(p.jari * (1 + lompat * 0.25)); p.bayang.position.set(this.siluet.arah.x * lompat * this.siluet.condong, 0.026, this.siluet.arah.z * lompat * this.siluet.condong);
      const geleng = p.salah != null && w - p.salah < 0.5 && !d ? Math.sin((w - p.salah) * 38) * (0.5 - w + p.salah) * 0.26 : 0; p.badan.position.x = geleng; p.badan.position.z = -geleng;
    });
    Object.values(this.rumah).forEach(r => { const t = d ? 1 : Math.min(1, (w - r.mulai) / 0.5), k = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1; r.m.scale.set(1, Math.max(0.02, k), 1); if (t < 1) r.bangun = true; else if (r.bangun) { r.bangun = false; this.r.shadowMap.needsUpdate = true; this.pantulan.basi = true; } });
    if (this.tahapBaru && w >= this.tahapBaru.saat) { this.tumbuhkan(this.tahapBaru.tahap); this.tahapBaru = null; }
    if (this.pohon) { const t = d ? 1 : Math.min(1, (w - this.pohon.mulai) / 0.7), k = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1; this.pohon.m.scale.set(0.9 + 0.1 * k, 0.55 + 0.45 * k, 0.9 + 0.1 * k); if (t < 1) this.pohon.gerak = true; else if (this.pohon.gerak) { this.pohon.gerak = false; this.r.shadowMap.needsUpdate = true; this.pantulan.basi = true; } }
    this.gerakSerbuk(d ? 2.4 : w); this.efek.gerak(w);
    if (this.duktur) { const lompat = this.pohon && w - this.pohon.mulai < 1.1 && !d ? Math.abs(Math.sin((w - this.pohon.mulai) * 5.7)) * 0.22 : 0; this.duktur.badan.position.y = lompat + (d ? 0 : Math.abs(Math.sin(w * 1.6)) * 0.02); this.duktur.badan.rotation.y = JEDA + (d ? 0 : Math.sin(w * 0.7) * 0.14); }
    const denyut = d ? 1 : 0.72 + 0.28 * Math.sin(w * 5);
    this.sorot.petak.forEach(m => { if (m.userData.pilih) m.material.opacity = denyut; });
    this.label.forEach(b => { b.position.y = b.userData.y + (b.userData.pilih && !d ? Math.sin(w * 5) * 0.1 : 0); }); (this.tanda || []).forEach(b => { b.position.y = b.userData.y + (d ? 0 : Math.sin(w * (b.userData.awas ? 7 : 2.4)) * (b.userData.awas ? 0.13 : 0.05)); });
    if (this.angkot || this.tramco) { this.tramco ||= (() => { const m = this.model(B.BENDA.tramco(), 0.045, false); m.castShadow = false; this.adegan.add(m); return m; })(); const p = this.angkot; this.tramco.visible = !!p; if (p) { this.tramco.position.set(p.g.position.x, 0.05, p.g.position.z); this.tramco.rotation.y = p.hadap || 0; p.badan.position.y = p.dasar + 0.95; } }
    this.sorot.panah.position.y = 0.72 + (d ? 0 : Math.sin(w * 5) * 0.12);
    this.apungan = this.apungan.filter(({ b, n, mulai, besar }) => { const t = (w - mulai) / 1.5; if (t >= 1) { this.lepas(b); return false; } b.visible = t >= 0; if (t < 0) return true; const u = Math.min(1, t * 7) - 1, k = this.diam ? besar : besar * (1 + 2.7 * u ** 3 + 1.7 * u ** 2); b.scale.set(k, k / 2, 1); const p = this.pion[n].g.position; b.position.set(p.x, 2.1 + t * 1.3, p.z); b.material.opacity = Math.min(1, (1 - t) * 3); return true; });
    // Benda di petak: mengambang pelan, dan berputar gembira saat disinggahi.
    this.benda.forEach(({ m, y, fase, girang }) => { if (d) return; const u = girang == null ? 1 : Math.min(1, (w - girang) / 0.9); m.position.y = y + Math.sin(w * 1.8 + fase) * 0.07 + Math.sin(u * Math.PI) * 0.75; m.rotation.y = JEDA + Math.sin(w * 0.9 + fase) * 0.35 + (1 - (1 - u) ** 3) * Math.PI * 2; });
    this.warga.forEach(({ g, badan, a, b, lama, fase }) => {
      const x = ((d ? 0 : w) / lama + fase) % 1, maju = x < 0.5, t = maju ? x * 2 : 2 - x * 2; g.position.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
      badan.rotation.y = Math.atan2((b[0] - a[0]) * (maju ? 1 : -1), (b[1] - a[1]) * (maju ? 1 : -1)); badan.position.y = d ? 0 : Math.abs(Math.sin(w * 7 + fase * 9)) * 0.045;
    });
    this.perahu.forEach(({ m, x, z, lama, fase }) => { const t = (d ? 0 : w) / lama + fase; m.position.set(x + Math.sin(t) * 1.6, -1.9 + Math.sin(t * 5) * 0.05, z - Math.sin(t) * 1.6); m.rotation.set(0, Math.cos(t) > 0 ? Math.PI * 0.75 : -Math.PI / 4, Math.sin(t * 5) * 0.05); });
    // Taksi mengikuti jalan raya di pinggir kota; satu perahu kecil hilir mudik di Nil.
    this.taksi.forEach(({ m, b, fase }) => { const p = (((d ? 0 : w) / (this.peta === 'gurun' ? 95 : 38) + fase) % 1) * 4, s = Math.floor(p), u = -4.62 + (p - s) * 9.24; const [x, z, r] = [[u, 4.62, Math.PI / 2], [4.62, -u, Math.PI], [-u, -4.62, -Math.PI / 2], [-4.62, u, 0]][s]; m.position.set(x, 0.015, z); m.rotation.y = r; b.position.set(x, 0.026, z); });
    this.balon.forEach(({ m, x, y, fase }) => { const t = (d ? 0 : w) * 0.35 + fase; m.position.x = x + Math.sin(t) * 0.7; m.position.y = y + Math.sin(t * 1.7) * 0.35; m.rotation.y = t * 0.3; });
    this.burung.forEach(({ g, s, i }) => { const t = (d ? 0 : w) * 0.16 + (i < 4 ? i * 0.09 : 3 + i * 0.11), r = 6.2 + (i % 3) * 0.7; g.position.set(Math.cos(t) * r - 6.5, 4.6 + (i % 4) * 0.35 + Math.sin(t * 3 + i) * 0.3, Math.sin(t) * r - 6.5); g.rotation.y = -t - Math.PI; const k = d ? 0.2 : Math.sin(w * 9 + i * 1.3) * 0.55; s[0].rotation.z = k; s[1].rotation.z = -k; });
    if (this.sinar) this.sinar.rotation.y = d ? 0.8 : w * 0.55;
    if (this.P.lampu) { const p = this.pion.find(q => q.giliran); if (p) this.u.uLampu.value[0].set(p.g.position.x, 1.5, p.g.position.z, 1.1); }
    const kurva = TATA[this.peta].air, n = 0.5 + 0.34 * Math.sin((d ? 1 : w) / 9), [x, z] = diAir(kurva, n), [x1, z1] = diAir(kurva, n + 0.01); this.layar.position.set(x, -0.03 + (d ? 0 : Math.sin(w * 2) * 0.012), z); this.layar.rotation.y = Math.atan2(x1 - x, z1 - z);
  }

  // Tokoh menapak di petak baru.
  mendarat(p) {
    const [x, z] = p.ke, benda = this.benda.find(q => q.petak === p.petak); this.efek.jejak(x, z, this.warna[this.pion.indexOf(p)]);
    if (benda) benda.girang = this.waktu; if (p.petak === 0) this.efek.mulai(benda.m.position.x, benda.m.position.z);
  }
  gambar() {
    const basi = this.pantulan.basi && !Object.values(this.rumah).some(r => r.bangun) && !this.pohon?.gerak;
    this.r.render(this.adegan, this.kamera); if (basi) { this.pantulan.gambar(this.r, this.adegan, this.u, this.arah); return true; }
  }

  jalankan() {
    let lalu = performance.now(), hitung = 0, rangka = 0;
    const putar = (kini) => {
      this.rangka = requestAnimationFrame(putar);
      const gerakCepat = this.pion.some(p => p.mulai != null && this.waktu - p.mulai < 0.6) || this.efek.sibuk || this.ditarik || this.dizum || this.tujuKini?.distanceTo(this.tuju) > 0.02;
      if (!gerakCepat && ++hitung % 2) return;   // saat tenang cukup 30 gambar per detik, hemat baterai
      const dt = Math.min(1, (kini - lalu) / 1000); lalu = kini;
      if (!this.keadaan || !this.w) return;
      this.gerak(dt); this.aturKamera(dt); this.gambar();
      // Perangkat yang tersendat: gambarnya sedikit diperkecil sampai gerakannya mulus.
      if (gerakCepat && dt < 0.2) { this.berat = (this.berat ?? 0.016) * 0.95 + dt * 0.05; if (++rangka > 45 && this.berat > 0.03 && this.mutu > 1) { this.mutu = Math.max(1, this.mutu - 0.5); this.ukur(this.w, this.h); rangka = 0; this.berat = 0.016; } }
    };
    this.rangka = requestAnimationFrame(putar);
  }
  // Gambar diam, dipakai untuk gambar pembuka halaman.
  potret(w, h) { this.ukur(w, h, 1); this.gerak(0.016); this.aturKamera(null); this.r.shadowMap.needsUpdate = true; if (this.gambar()) this.r.render(this.adegan, this.kamera); return this.el; }

  // Titik layar → titik di permukaan papan.
  keLantai(px, py) { const s = new Raycaster(), p = new Vector3(); s.setFromCamera(new Vector2(px / this.w * 2 - 1, 1 - py / this.h * 2), this.kamera); return s.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), p); }
  petakDi(px, py) { const p = this.keLantai(px, py); return p ? petakDi3d(p.x, p.z) : -1; }
  tarik(x0, y0, x1, y1) { const a = this.keLantai(x0, y0), b = this.keLantai(x1, y1); if (a && b) { this.geser.add(a.sub(b)); this.geser.clampLength(0, 12); } }
  pulang() { this.geser.set(0, 0, 0); }
  perbesar(kali) { this.zum = Math.min(2.4, Math.max(0.4, this.zum * kali)); return this.zum; }
  // Tokoh di titik layar itu: nomor pemain, 'duktur', atau -1.
  tokohDi(px, py) {
    const ke = (q, y) => { const v = new Vector3(q.x, y, q.z).project(this.kamera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; };
    let hasil = -1, dekat = Infinity;
    [...this.pion, this.duktur].forEach((p, n) => {
      if (!p?.g.visible) return; const [x, bawah] = ke(p.g.position, 0), [, atas] = ke(p.g.position, 1.35), t = bawah - atas, r = Math.max(t * 0.4, 18), jauh = Math.abs(px - x);
      if (jauh < r && py < bawah + t * 0.1 && py > atas - 6 && jauh < dekat) { dekat = jauh; hasil = p === this.duktur ? 'duktur' : n; }
    });
    return hasil;
  }

  tutup() {
    cancelAnimationFrame(this.rangka); this.buang.forEach(x => x.dispose()); this.adegan.traverse(o => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
    this.r.dispose(); this.r.forceContextLoss();
  }
}
