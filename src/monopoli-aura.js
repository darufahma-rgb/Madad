/* Aura dan bayangan karakter di papan 3D Talqeeh Boardgame. Dipakai monopoli-3d.js.
   Aura mengikuti tingkat karakternya dan gambar aslinya: bintang (B, A), pita cahaya (A sampai SS), roset di belakang kepala (A+, S),
   dan mihrab bercahaya (S+, SS). Menguat saat gilirannya, dan paling terang saat jawabannya benar.
   Bayangannya bentuk karakter itu sendiri: siluetnya digambar kecil dari arah matahari, lalu dilembutkan makin jauh dari kaki. */
import { BufferGeometry, CanvasTexture, Color, CustomBlending, DoubleSide, Float32BufferAttribute, Group, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, Points, Scene, ShaderMaterial, SkinnedMesh, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { acak } from './monopoli-letak.js';

/* `warna`: utama, kedua, dan inti yang paling terang. `pita`: [jari-jari, tinggi awal, naik, putaran, lebar, laju, mulai, warna kedua?].
   `latar`: gambar di belakang badan. `bintang`: banyaknya. */
const AURA = {
  B: { warna: ['#2fb878', '#f2c94f', '#eafff2'], bintang: 9, pita: [], alas: 0.8 },
  A: { warna: ['#2f7df0', '#7cc4ff', '#eaf6ff'], bintang: 11, pita: [[1.0, 0.5, 1.0, 0.62, 0.2, 1.1, 0, 0]], alas: 0.9 },
  'A+': { warna: ['#f0a818', '#ffd95e', '#fffbe0'], bintang: 12, pita: [[1.08, 0.3, 0.75, 0.95, 0.2, 1.3, 0, 0], [0.98, 0.75, 1.25, 0.85, 0.2, 1.3, 3.1, 1]], alas: 1, latar: 'roset', redup: 0 },
  S: { warna: ['#d8213f', '#ff9a5c', '#fff0e2'], bintang: 13, pita: [[1.12, 0.3, 0.95, 1.05, 0.23, -1.4, 0, 0], [1.0, 0.7, 1.7, 0.95, 0.22, -1.4, 3.1, 0]], alas: 1, latar: 'roset', redup: 0.6 },
  'S+': { warna: ['#22a946', '#c9e84a', '#fbffd8'], bintang: 15, pita: [[1.16, 0.3, 1.05, 1.05, 0.23, 1.4, 0, 0], [1.04, 0.7, 1.8, 1.0, 0.22, 1.4, 3.1, 1]], alas: 1.1, latar: 'mihrab', redup: 0.62 },
  SS: { warna: ['#2b86e8', '#ffc83c', '#ffffff'], bintang: 20, pita: [[1.2, 0.25, 1.0, 1.1, 0.24, 1.5, 0, 0], [1.08, 0.6, 1.75, 1.05, 0.24, 1.5, 2.1, 1], [1.0, 1.0, 1.7, 0.8, 0.17, 1.5, 4.2, 0]], alas: 1.25, latar: 'mihrab', redup: 0.75 },
};

/* Warna dicampur setengah menimpa dan setengah menambah terang, jadi tetap kelihatan di papan siang yang krem dan di map malam. */
const sihir = (uniforms, vertexShader, fragmentShader, lain) => new ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, side: DoubleSide, toneMapped: false, fog: false, ...lain });
const KEPALA = 'uniform float uJam, uKuat, uHebat; uniform vec3 uW1, uW2, uInti;';

// Gambar latar: merah untuk garis tepi, hijau untuk ukirannya, biru untuk cahaya yang mengisi.
const lukis = (kerja, w, h) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'; kerja(g); const t = new CanvasTexture(c); t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
const bintang = (g, x, y, r, n = 8, dalam = 0.765, putar = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = putar + i * Math.PI / n, q = i % 2 ? r * dalam : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const roset = () => lukis((g) => {
  const c = 256, w = g.createRadialGradient(c, c, 0, c, c, 250); w.addColorStop(0, '#0000ff'); w.addColorStop(0.55, '#000080'); w.addColorStop(1, '#000000'); g.fillStyle = w; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#ff0000'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6, m = a + Math.PI / 12; if (!i) g.moveTo(c + Math.cos(a) * 196, c + Math.sin(a) * 196); g.quadraticCurveTo(c + Math.cos(m) * 262, c + Math.sin(m) * 262, c + Math.cos(b) * 196, c + Math.sin(b) * 196); } g.closePath(); g.stroke();
  g.strokeStyle = '#00ff00'; g.lineWidth = 6; for (const [r, d, p] of [[190, 0.72, 0], [150, 0.7, Math.PI / 12], [112, 0.66, 0]]) { bintang(g, c, c, r, 12, d, p); g.stroke(); }
  g.lineWidth = 4; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(c + Math.cos(a) * 70, c + Math.sin(a) * 70); g.lineTo(c + Math.cos(a) * 192, c + Math.sin(a) * 192); g.stroke(); }
}, 512, 512);
const lengkung = (g, d) => { const a = 218 - d, y = 330, p = 34 + d * 1.25; g.beginPath(); g.moveTo(256 - a, 760); g.lineTo(256 - a, y); g.bezierCurveTo(256 - a, 210 + d * 0.5, 256 - a * 0.55, 150 + d, 256, p); g.bezierCurveTo(256 + a * 0.55, 150 + d, 256 + a, 210 + d * 0.5, 256 + a, y); g.lineTo(256 + a, 760); };
const mihrab = () => lukis((g) => {
  g.save(); lengkung(g, 0); g.clip(); const w = g.createLinearGradient(0, 40, 0, 760); w.addColorStop(0, '#0000ff'); w.addColorStop(0.6, '#0000a0'); w.addColorStop(1, '#000030'); g.fillStyle = w; g.fillRect(0, 0, 512, 768); g.restore();
  g.save(); lengkung(g, 34); g.clip(); g.strokeStyle = '#00ff00'; for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) { const px = 26 + x * 92, py = 48 + y * 92; g.lineWidth = 6; bintang(g, px, py, 42); g.stroke(); g.lineWidth = 4; bintang(g, px, py, 19); g.stroke(); bintang(g, px + 46, py + 46, 21, 4, 0.5); g.stroke(); } g.restore();
  g.strokeStyle = '#ff0000'; g.lineWidth = 15; lengkung(g, 6); g.stroke(); g.lineWidth = 6; lengkung(g, 30); g.stroke();
}, 512, 768);

const LATAR = {
  roset: { gambar: roset, ukuran: [2.7, 2.7], letak: [0.5, 2.45] },     // letak: [mundur dari badan, tinggi tengahnya]
  mihrab: { gambar: mihrab, ukuran: [2.5, 3.9], letak: [0.62, 1.95] },
};

// Bahan bersama semua aura di satu papan. `uPx`: piksel per satuan dunia, supaya bintangnya tetap sebesar itu di layar mana pun.
export class SanggarAura {
  constructor(uPx, diam) { this.uPx = uPx; this.diam = diam; this.gambar = {}; this.buang = []; }
  latar(nama) { return (this.gambar[nama] ||= (() => { const t = LATAR[nama].gambar(); this.buang.push(t); return t; })()); }
  buat(tingkat) { const a = new Aura(AURA[tingkat] || AURA.B, this); this.buang.push(a); return a; }
  dispose() { this.buang.forEach(x => x.dispose()); }
}

class Aura {
  constructor({ warna, bintang: banyak, pita, alas, latar, redup }, sanggar) {
    this.g = new Group(); this.buang = []; this.redup = redup; this.diam = sanggar.diam;
    const [uW1, uW2, uInti] = warna.map(w => ({ value: new Color(w).convertLinearToSRGB() })), u = this.u = { uJam: { value: 2.1 }, uKuat: { value: 0.6 }, uHebat: { value: 0 }, uW1, uW2, uInti };
    const pasang = (m, urut) => { m.renderOrder = urut; m.frustumCulled = false; this.g.add(m); this.buang.push(m.geometry, m.material); return m; };
    // Cahaya di lantai sekeliling kaki, dengan riak yang melebar.
    pasang(new Mesh(new PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2).translate(0, 0.04, 0), sihir({ ...u, uAlas: { value: alas } }, 'varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `${KEPALA} uniform float uAlas; varying vec2 vP;
      void main() {
        float r = length(vP), a = atan(vP.y, vP.x), g = smoothstep(1.0, 0.3, r); g *= g;
        float w = fract(uJam * 0.42), riak = smoothstep(0.05, 0.0, abs(r - mix(0.34, 0.92, w))) * (1.0 - w) * (0.7 + 0.3 * cos(a * 8.0));
        float isi = (g * 0.75 + riak * 0.8) * uAlas * uKuat; vec3 w1 = mix(uW1, uW2, clamp(riak + g * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(w1 * isi, isi * 0.55);
      }`)), 1);
    if (pita.length) pasang(new Mesh(jalurPita(pita), sihir(u, `attribute vec4 aLetak; attribute vec4 aPita; attribute float aMulai; uniform float uJam, uHebat; varying vec2 vP; varying float vDua, vHadap;
      void main() {
        float k = aLetak.x, tipis = pow(sin(k * 3.14159), 0.8), s = aMulai + k * aPita.z * 6.28318 + uJam * aPita.w;
        float r = aPita.x * (1.0 + 0.08 * sin(k * 7.0 + uJam * 1.6) + uHebat * 0.22), y = aPita.y + aLetak.z * k * (1.0 + uHebat * 0.3) + 0.07 * sin(uJam * 1.9 + aMulai) + aLetak.y * aLetak.w * tipis * (0.8 + 0.4 * uHebat);
        vP = aLetak.xy; vDua = step(10.0, abs(aMulai)); vec4 q = modelViewMatrix * vec4(cos(s) * r, y, sin(s) * r, 1.0); vHadap = dot(normalize(mat3(modelViewMatrix) * vec3(cos(s), 0.0, sin(s))), normalize(-q.xyz)); gl_Position = projectionMatrix * q;
      }`, `${KEPALA} varying vec2 vP; varying float vDua, vHadap;
      void main() {
        float t = abs(vP.y), ujung = smoothstep(0.0, 0.3, vP.x) * smoothstep(1.0, 0.72, vP.x), arus = 0.72 + 0.28 * sin(vP.x * 9.0 - uJam * 5.0);
        float inti = smoothstep(0.42, 0.0, t), luar = smoothstep(1.0, 0.25, t); vec3 dasar = mix(uW1, uW2, vDua);
        float a = luar * ujung * arus * clamp(uKuat, 0.0, 1.25) * smoothstep(0.0, 0.42, abs(vHadap));   // tempat pitanya berbelok ke belakang ikut memudar
        gl_FragColor = vec4(mix(dasar, uInti, inti * 0.85) * a, a * 0.8);
      }`)), 4);
    if (latar) {
      const { ukuran, letak } = LATAR[latar];
      this.latar = pasang(new Mesh(new PlaneGeometry(...ukuran), sihir({ ...u, uGambar: { value: sanggar.latar(latar) }, uTampil: this.uTampil = { value: redup }, uPutar: { value: latar === 'roset' ? 1 : 0 } }, 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `${KEPALA} uniform sampler2D uGambar; uniform float uTampil, uPutar; varying vec2 vUv;
        void main() {
          vec2 p = vUv - 0.5; if (uPutar > 0.5) { float s = uJam * 0.22; p = mat2(cos(s), -sin(s), sin(s), cos(s)) * p; }
          vec4 g = texture2D(uGambar, p + 0.5, -0.4); float kaki = mix(smoothstep(0.02, 0.34, vUv.y), 1.0, uPutar), sapu = smoothstep(0.16, 0.0, abs(fract(uJam * 0.16) * 1.6 - 0.3 - vUv.y));
          float sinar = pow(max(0.0, 1.0 - abs(p.x) * 3.2), 2.0) * smoothstep(0.25, 1.0, vUv.y) * g.b * (1.0 - uPutar);
          vec3 w = uW1 * g.b * 0.75 + mix(uW1, uInti, 0.45) * g.g * (0.5 + 0.5 * sapu) + mix(uW2, uInti, 0.3) * g.r * 1.1 + uInti * sinar * 0.55;
          float a = clamp(g.b * 0.55 + g.g * 0.4 + g.r, 0.0, 1.0) * kaki * uTampil; gl_FragColor = vec4(min(w, vec3(1.2)) * kaki * uTampil, a * 0.85);
        }`)), 2);
      this.sandar = new Group(); this.g.add(this.sandar); this.sandar.add(this.latar);
      this.latar.rotation.y = Math.PI / 4; this.latar.position.set(-letak[0] * Math.SQRT1_2, letak[1], -letak[0] * Math.SQRT1_2);
    }
    // Bintang bersudut empat yang naik memutar lalu padam.
    const geo = new BufferGeometry(), a = [], b = []; for (let i = 0; i < banyak; i++) { a.push(acak(i, 3) * 6.283, 0.95 + acak(i, 5) * 0.65, acak(i, 7)); b.push(0.13 + acak(i, 9) * 0.17, 0.16 + acak(i, 11) * 0.13, i % 3 ? 0 : 1); }
    geo.setAttribute('position', new Float32BufferAttribute(a, 3)); geo.setAttribute('aSifat', new Float32BufferAttribute(b, 3));
    pasang(new Points(geo, sihir({ ...u, uPx: sanggar.uPx }, `attribute vec3 aSifat; uniform float uJam, uPx, uKuat, uHebat; varying float vNyala, vDua;
      void main() {
        float k = fract(position.z + uJam * aSifat.y), s = position.x + uJam * 0.55 + k * 1.4; vDua = aSifat.z; vNyala = sin(k * 3.14159) * (0.65 + 0.35 * sin(uJam * 5.0 + position.x * 9.0));
        vec4 p = modelViewMatrix * vec4(cos(s) * position.y, 0.25 + k * (2.9 + uHebat), sin(s) * position.y, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = aSifat.x * (2.0 + uHebat) * vNyala * uPx / -p.z;
      }`, `${KEPALA} varying float vNyala, vDua;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0); float s = smoothstep(1.0, 0.0, pow(p.x, 0.5) + pow(p.y, 0.5)), h = smoothstep(0.7, 0.0, length(p)) * 0.3, a = clamp(s * 1.8 + h, 0.0, 1.0) * clamp(uKuat * 1.25, 0.0, 1.0) * step(0.02, vNyala);
        gl_FragColor = vec4(mix(mix(uW1, uW2, vDua), uInti, smoothstep(0.25, 0.8, s)) * a, a * 0.8);
      }`)), 5);
  }
  // Bidak 3D badannya rebah sekian radian (REBAH di monopoli-tokoh3d.js); gambar latarnya ikut rebah supaya tetap di belakang kepala.
  rebah(a) { this.sandar?.quaternion.setFromAxisAngle(new Vector3(1, 0, -1).normalize(), -a); }
  // `giliran`: sedang gilirannya. `sorak`: detik sejak jawabannya benar, atau null.
  gerak(dt, { giliran, sorak }) {
    const u = this.u, hebat = sorak != null && sorak < 2.2 ? Math.min(1, sorak * 5, (2.2 - sorak) * 1.6) : 0, laju = this.diam ? 1 : 1 - Math.exp(-7 * dt), ke = (x, y) => { x.value += (y - x.value) * laju; };
    if (!this.diam) u.uJam.value += dt * (1 + hebat * 0.8);
    ke(u.uHebat, hebat); ke(u.uKuat, hebat ? 1.25 : giliran ? 0.95 : 0.22);
    if (this.latar) { ke(this.uTampil, Math.max(hebat, giliran ? this.redup : 0)); this.latar.visible = this.uTampil.value > 0.01; if (this.redup < 0.61) this.latar.scale.setScalar(0.86 + 0.24 * u.uHebat.value); }
  }
  dispose() { this.buang.forEach(x => x.dispose()); }
}

// Semua pita satu karakter digabung jadi satu bentuk. aLetak: sepanjang, melintang, naik, lebar. Yang memakai warna kedua mulainya ditambah dua putaran penuh.
const jalurPita = (daftar) => {
  const L = [], P = [], S = [], I = [], n = 56;
  for (const [r, y, naik, putaran, lebar, laju, mulai, dua] of daftar) {
    const awal = S.length;
    for (let i = 0; i <= n; i++) for (const sisi of [-1, 1]) { L.push(i / n, sisi, naik, lebar); P.push(r, y, putaran, laju); S.push(mulai + (dua ? Math.PI * 4 : 0)); }
    for (let i = 0; i < n; i++) { const a = awal + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(new Float32Array(S.length * 3), 3)); g.setAttribute('aLetak', new Float32BufferAttribute(L, 4)); g.setAttribute('aPita', new Float32BufferAttribute(P, 4)); g.setAttribute('aMulai', new Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
};

/* ── Bayangan karakter gambar ──
   Gambarnya sendiri direbahkan di lantai menjauhi matahari, makin jauh makin lembut. `petak`: letak gambarnya di lembar [x, y, lebar, tinggi]. */
export const bayangGambar = ([mx, my, mz], warna, map, petak, besar, tinggi) => {
  const datar = Math.hypot(mx, mz), panjang = Math.min(1.05, datar / my) * tinggi, T = 1.3, geo = new PlaneGeometry(panjang + T * 2, T * 2).translate(panjang / 2, 0, 0).rotateX(-Math.PI / 2).rotateY(Math.atan2(mz, -mx));
  const m = new Mesh(geo, new ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, uniforms: { uGambar: { value: map }, uPetak: { value: new Vector4(...petak) }, uUkur: { value: new Vector3(panjang, T, besar) }, uWarna: { value: new Color(warna).convertLinearToSRGB() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uGambar; uniform vec4 uPetak; uniform vec3 uUkur, uWarna; varying vec2 vUv;
      void main() {
        vec2 p = vec2(vUv.x * (uUkur.x + uUkur.y * 2.0) - uUkur.y, (vUv.y - 0.5) * uUkur.y * 2.0); float jauh = clamp(p.x / uUkur.x, 0.0, 1.0), lebar = mix(0.03, 0.17, jauh), isi = 0.0;
        for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + 0.5) / 14.0) * lebar, s = float(i) * 2.399963; vec2 q = vec2(0.5 + (p.y + sin(s) * r) / uUkur.z, (p.x + cos(s) * r) / uUkur.x + 0.02), d = step(vec2(0.01), q) * step(q, vec2(0.99)); isi += textureLod(uGambar, uPetak.xy + clamp(q, 0.01, 0.99) * uPetak.zw, 1.5 + jauh * 1.5).a * d.x * d.y; }
        float badan = isi / 14.0 * mix(0.8, 0.4, jauh), kaki = smoothstep(1.18, 0.62, length(p - vec2(0.12, 0.0))); kaki *= kaki * 0.62;
        gl_FragColor = vec4(uWarna, 1.0 - (1.0 - badan) * (1.0 - kaki));
      }` }));
  m.renderOrder = 1.5; return m;
};

/* ── Bayangan berbentuk karakter ──
   Semua siluet digambar sekali jalan ke satu lembar, satu baris tiap pemain. */
const BARIS = 4, TEPI = 1.25;
export class BayangBidak {
  constructor([mx, my, mz], warna, px = 256) {
    const datar = Math.hypot(mx, mz); this.condong = Math.min(1.05, datar / my); this.arah = new Vector2(-mx / datar, -mz / datar); this.panjang = this.condong * 3.1 + TEPI * 2;
    this.lembar = new WebGLRenderTarget(px * 2, px * BARIS, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); this.adegan = new Scene(); this.kamera = new OrthographicCamera(); this.isi = []; this.warna = new Color(warna).convertLinearToSRGB(); this.buang = [this.lembar];
    this.geo = new PlaneGeometry(this.panjang, TEPI * 2).translate(this.panjang / 2 - TEPI, 0, 0).rotateX(-Math.PI / 2).rotateY(Math.atan2(-this.arah.y, this.arah.x)); this.buang.push(this.geo);
  }
  // Bayangan untuk pion `p` yang badannya `model`: di lantai, dan sedikit di atas alasnya sendiri (tingginya `alas`, jari-jarinya `jari`).
  tambah(p, model, alas, jari) {
    const no = this.isi.length, uKaki = { value: new Vector3() }, u = { uKaki, uArah: { value: this.arah }, uUkur: { value: new Vector4(this.condong, this.panjang, TEPI, no) } };
    const bahan = new ShaderMaterial({ uniforms: u, side: DoubleSide, depthTest: false, depthWrite: false, vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      uniform vec3 uKaki; uniform vec2 uArah; uniform vec4 uUkur; varying vec2 vS;
      void main() {
        #include <begin_vertex>
        #include <skinbase_vertex>
        #include <skinning_vertex>
        vec3 d = (modelMatrix * vec4(transformed, 1.0)).xyz - uKaki;
        vS = vec2((dot(d.xz, uArah) + max(d.y, 0.0) * uUkur.x + uUkur.z) / uUkur.y, dot(d.xz, vec2(uArah.y, -uArah.x)) / (uUkur.z * 2.0) + 0.5);
        gl_Position = vec4(vS.x * 2.0 - 1.0, (uUkur.w + vS.y) / ${BARIS}.0 * 2.0 - 1.0, 0.0, 1.0);
      }`, fragmentShader: 'varying vec2 vS; void main() { if (vS.y < 0.03 || vS.y > 0.97) discard; gl_FragColor = vec4(1.0); }' });
    model.traverse(o => { if (!o.isSkinnedMesh) return; const m = new SkinnedMesh(o.geometry, bahan); m.bind(o.skeleton, o.bindMatrix); m.frustumCulled = false; this.adegan.add(m); });
    const lembar = (tinggi, batas) => { const b = new ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, uniforms: { uUkur: u.uUkur, uLembar: { value: this.lembar.texture }, uWarna: { value: this.warna }, uAlas: { value: new Vector2(tinggi, batas) } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uLembar; uniform vec4 uUkur; uniform vec3 uWarna; uniform vec2 uAlas; varying vec2 vUv;
      void main() {
        vec2 p = vec2(vUv.x * uUkur.y - uUkur.z, (vUv.y - 0.5) * uUkur.z * 2.0); if (uAlas.y > 0.0 && length(p) > uAlas.y) discard;
        vec2 uv = vUv + vec2(uAlas.x * uUkur.x / uUkur.y, 0.0); float jauh = clamp(p.x / (uUkur.y - uUkur.z * 2.0), 0.0, 1.0), lebar = mix(0.025, 0.15, jauh), isi = 0.0;
        for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + 0.5) / 14.0) * lebar, s = float(i) * 2.399963; vec2 q = uv + vec2(cos(s) * r / uUkur.y, sin(s) * r / (uUkur.z * 2.0)); isi += textureLod(uLembar, vec2(q.x, (uUkur.w + clamp(q.y, 0.02, 0.98)) / ${BARIS}.0), 0.6 + jauh * 1.6).r; }
        isi /= 14.0; float badan = isi * mix(0.8, 0.42, jauh) * smoothstep(1.0, 0.93, vUv.x);
        vec2 k = vec2(p.x - 0.12, p.y); float kaki = smoothstep(1.18, 0.62, length(k)); kaki *= uAlas.y > 0.0 ? 0.0 : kaki * 0.62;
        gl_FragColor = vec4(uWarna, 1.0 - (1.0 - badan) * (1.0 - kaki));
      }` }), m = new Mesh(this.geo, b); m.position.y = tinggi || 0.026; m.renderOrder = 1.5; this.buang.push(b); return m; };
    this.isi.push({ p, uKaki }); this.buang.push(bahan); return [lembar(0, 0), lembar(alas, jari)];
  }
  gambar(r) {
    if (!this.isi.length) return; for (const { p, uKaki } of this.isi) { p.g.updateMatrixWorld(true); uKaki.value.copy(p.g.position); }
    const lama = r.getRenderTarget(); r.setRenderTarget(this.lembar); r.setClearColor(0, 0); r.clear(); r.render(this.adegan, this.kamera); r.setRenderTarget(lama);
  }
  dispose() { this.buang.forEach(x => x.dispose()); }
}

/* ── Bayangan lembut di bawah tokoh ──
   Tokoh selalu bergerak, jadi bayangannya selembar gambar yang memanjang menjauhi matahari. Ukurannya dalam kelipatan
   lebar badan: `scale` 1 berarti badannya berjari-jari 1. */
export const bayangTokoh = ([mx, my, mz]) => {
  const panjang = Math.min(1.5, Math.hypot(mx, mz) / my) * 1.35, c = document.createElement('canvas'), g = c.getContext('2d'), k = 48; c.width = 256; c.height = 128;
  for (let i = 0; i < 16; i++) {
    const u = i / 15, x = 64 + u * panjang * k, r = (1.18 - u * 0.12) * k, w = g.createRadialGradient(x, 64, 0, x, 64, r), a = 0.16 * (1 - u * 0.72);
    w.addColorStop(0, `rgba(255,255,255,${a})`); w.addColorStop(0.5, `rgba(255,255,255,${a * 0.72})`); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.fillRect(0, 0, 256, 128);
  }
  const map = new CanvasTexture(c), p = Math.hypot(mx, mz), arah = new Vector3(-mx / p, 0, -mz / p);
  const geo = new PlaneGeometry(256 / k, 128 / k).translate(64 / k, 0, 0).rotateX(-Math.PI / 2).rotateY(Math.atan2(-arah.z, arah.x));
  return { map, geo, arah, condong: Math.min(1.5, p / my) };
};
