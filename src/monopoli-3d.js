/* Papan 3D Talqeeh Boardgame. Dimuat hanya saat bermain (import() di monopoli-art.jsx), jadi three.js tidak membebani halaman
   lain. Papan, dadu, dan uangnya benda 3D; karakter, rumah, dan bangunannya gambar 3D (lembar di monopoli-lembar.js) yang
   berdiri menghadap kamera. Bisa begitu karena kameranya tidak pernah berputar: selalu melihat dari pojok Mulai (+x, +z).
   Letak petaknya di monopoli-letak.js, pilihan map di monopoli-peta.js, cahaya dan pantulannya di monopoli-cahaya.js, efek
   geraknya di monopoli-efek.js. Satuan: satu petak lebarnya 2. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, BufferGeometry, Float32BufferAttribute, Mesh, Group,
  MeshLambertMaterial, MeshBasicMaterial, PlaneGeometry, CylinderGeometry, CanvasTexture, Texture, Sprite, SpriteMaterial, Vector3,
  SRGBColorSpace, LinearMipmapLinearFilter, PCFShadowMap, DoubleSide, Raycaster, Plane, Vector2, Vector4, Fog, Points,
  LineSegments, ShaderMaterial, ConeGeometry, SphereGeometry, IcosahedronGeometry, AdditiveBlending, NeutralToneMapping, InstancedMesh, BoxGeometry, Matrix4, Quaternion, Euler,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { acak, letak3d, dalamPetak, petakDi3d, SISI, SUDUT_PEMAIN } from './monopoli-letak.js';
import { PETA, petaAda, petakPeta } from './monopoli-peta.js';
import { LEMBAR, letakSel } from './monopoli-lembar.js';
import { TANDA, goresIkon, lembarTanda } from './monopoli-ikon.js';
import { tahapPohon, TAHAP_BUAH, DAYA_PENUH, padam, MARKAZ, biayaMampir } from './monopoli.js';
import { cuaca, bayangTokoh, Pantulan, LAPIS_PANTUL } from './monopoli-cahaya.js';
import { Efek } from './monopoli-efek.js';
import { BayangBidak, SanggarAura, bayangGambar } from './monopoli-aura.js';
import { le } from './monopoli-uang.js';

const HURUF = '"Baloo 2", "Poppins", system-ui, sans-serif', JUDUL = '"Lilita One", "Baloo 2", "Poppins", sans-serif';
const TINTA = '#0c2a1f', EMAS = '#f2bd45', HIJAU = '#0e6650', TUA = '#0a3a2e', BATU = '#d8b984';
const JEDA = Math.PI / 4;   // menghadap kamera
// Arah kamera tetap. Gambar yang berdiri tegak dipanjangkan `TEGAK` kali supaya dari arah itu terlihat seperti aslinya.
const ARAH = new Vector3(1, 1.32, 1).normalize(), TEGAK = 1 / Math.hypot(ARAH.x, ARAH.z);

/* ── Benda padat ── Beberapa bentuk digabung jadi satu, warnanya di tiap titik. */
const berwarna = (geo, warna) => { const g = geo.index ? geo.toNonIndexed() : geo, c = new Color(warna), n = g.attributes.position.count, w = new Float32Array(n * 3); for (let i = 0; i < n; i++) w.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new Float32BufferAttribute(w, 3)); g.deleteAttribute('uv'); return g; };
const gabung = (daftar) => { const g = mergeGeometries(daftar); daftar.forEach(x => x.dispose()); return g; };
const kotakBulat = (w, h, d, r, warna, x = 0, y = 0, z = 0) => berwarna(new RoundedBoxGeometry(w, h, d, 3, r), warna).translate(x, y, z);

// Dadu: atas 1, depan 2, kanan 3, kiri 4, belakang 5, bawah 6. Sisinya 1, titik tengahnya di pusat dadu.
const TITIK = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, -1], [-1, 1], [1, -1], [1, 1]], 5: [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
export const HADAP_DADU = { 1: [0, 0], 6: [Math.PI, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2] };   // putaran [x, z] supaya mata itu di atas
export const dadu3d = () => gabung([kotakBulat(1, 1, 1, 0.17, '#ffffff'), ...Object.entries(HADAP_DADU).flatMap(([mata, [x, z]]) => {
  const balik = new Matrix4().makeRotationFromEuler(new Euler(x, 0, z)).invert();
  const keping = (a, b, r, w, y = 0.497) => berwarna(new CylinderGeometry(r, r, 0.014, 28), w).translate(a, y, b).applyMatrix4(balik);
  return mata === '1' ? [keping(0, 0, 0.21, HIJAU), keping(0, 0, 0.1, EMAS, 0.503)] : TITIK[mata].map(([a, b]) => keping(a * 0.25, b * 0.25, 0.095, mata === '6' ? '#c7321f' : HIJAU));
})]);
// Segepok uang berpita warna pemiliknya, dan rak kayu tempat menumpuknya.
const gepok = (pita) => [kotakBulat(0.62, 0.13, 0.35, 0.02, '#2fb87a'), kotakBulat(0.5, 0.012, 0.24, 0.005, '#7fe0ae', 0, 0.064), kotakBulat(0.17, 0.138, 0.36, 0.012, pita)];
const rak = () => gabung([kotakBulat(2.9, 0.34, 1.02, 0.12, '#12865a', 0, 0.15), kotakBulat(2.72, 0.06, 0.84, 0.03, '#e1c47a', 0, 0.32), kotakBulat(2.94, 0.07, 1.06, 0.035, EMAS, 0, 0.09)]);
const tiangLampu = () => [berwarna(new CylinderGeometry(0.075, 0.1, 0.09, 14), '#0a4c33').translate(0, 0.045, 0), berwarna(new CylinderGeometry(0.024, 0.032, 0.94, 10), '#0a4c33').translate(0, 0.5, 0), berwarna(new SphereGeometry(0.095, 16, 12), '#fff0b8').translate(0, 1.0, 0), berwarna(new ConeGeometry(0.1, 0.07, 14), '#0a4c33').translate(0, 1.1, 0)];

/* Permukaan di luar papan (`jenis` 'laut' atau 'gurun'), dengan garis pantulan cahaya yang bergerak. */
const bahanAir = (waktu, jenis, P) => {
  const m = new MeshLambertMaterial({ color: '#ffffff' }), warna = Object.fromEntries([['uA', P.air[0]], ['uB', P.air[1]], ['uC', P.air[2]], ['uPasir', P.pasir]].map(([k, w]) => [k, { value: new Color(w) }]));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, warna, { uWaktu: waktu, uKilau: { value: P.lampu > 0.9 ? 0.14 : P.hujan ? 0.3 : 0.24 }, uHujan: { value: P.hujan ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDunia;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = (modelMatrix * vec4(transformed, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uWaktu, uKilau, uHujan; uniform vec3 uA, uB, uC, uPasir; varying vec2 vDunia;
      float acakA(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bisik(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acakA(i), acakA(i + vec2(1, 0)), f.x), mix(acakA(i + vec2(0, 1)), acakA(i + vec2(1, 1)), f.x), f.y); }
      float jaring(vec2 p, float t) { vec2 q = p + vec2(bisik(p * 0.7 + t * 0.25), bisik(p * 0.7 - t * 0.22 + 9.0)) * 1.5; float a = abs(bisik(q + t * 0.12) - 0.5), b = abs(bisik(q * 1.7 - t * 0.16 + 4.0) - 0.5); return smoothstep(0.075, 0.0, a) * 0.75 + smoothstep(0.05, 0.0, b) * 0.35; }
      float riak(vec2 p, float t) { vec2 c = floor(p), f = fract(p) - 0.5; float h = acakA(c), u = fract(t * 0.9 + h); return smoothstep(0.05, 0.0, abs(length(f - (vec2(acakA(c + 3.0), h) - 0.5) * 0.4) - u * 0.32)) * (1.0 - u); }
      float bukit(vec2 p) { return bisik(p * 0.15) * 1.7 + bisik(p * 0.36 + 3.0) * 0.6; }`).replace('#include <map_fragment>', {
      laut: `
      float sud = atan(vDunia.y, vDunia.x);
      float r = 10.0 * pow(pow(abs(vDunia.x) / 10.0, 9.0) + pow(abs(vDunia.y) / 10.0, 9.0), 1.0 / 9.0) - 14.6 - 0.45 * sin(sud * 5.0 + 1.0) - 0.3 * sin(sud * 9.0 + 2.0) - 0.5 * bisik(vDunia * 0.8);
      float ombak = sin(uWaktu * 0.8 + sud * 3.0) * 0.16;
      vec3 pasir = uPasir * (0.97 + 0.04 * bisik(vDunia * 14.0) + 0.02 * bisik(vDunia * 2.5)) * (1.0 - 0.2 * smoothstep(-0.55, 0.05, r - ombak));
      vec3 air = mix(uA, uB, smoothstep(0.0, 1.9, r)); air = mix(air, uC, smoothstep(1.4, 7.0, r)); air *= 0.97 + 0.06 * bisik(vDunia * 0.35 + uWaktu * 0.04); air = mix(air, uA, 0.16 * step(0.62, bisik(vDunia * vec2(0.22, 0.5) + uWaktu * 0.05)));
      air += jaring(vDunia * 0.95, uWaktu) * mix(0.3, 0.085, smoothstep(0.4, 5.5, r)) * uKilau + uHujan * riak(vDunia * 1.7, uWaktu) * 0.3;
      float buih = smoothstep(0.16, 0.04, abs(r - 0.1 - ombak)) + 0.7 * smoothstep(0.09, 0.02, abs(r - 0.75 - ombak * 1.6 - 0.25 * bisik(vDunia * 1.6))) * step(0.35, bisik(vDunia * 2.1 + uWaktu * 0.1));
      diffuseColor.rgb = mix(mix(pasir, air, smoothstep(0.02, 0.08, r - ombak)), vec3(1.0), clamp(buih, 0.0, 1.0));`,
      gurun: `
      float hB = bukit(vDunia), sisiB = clamp(0.5 + ((bukit(vDunia + vec2(0.3, 0.0)) - hB) * 1.0 - (bukit(vDunia + vec2(0.0, 0.3)) - hB) * 0.45) * 2.6, 0.0, 1.0);
      float alur = 0.5 + 0.5 * sin((vDunia.x * 0.9 + vDunia.y * 2.0) * 4.6 + bisik(vDunia * 0.8) * 7.0);
      diffuseColor.rgb = mix(mix(uC * 0.8, uA, sisiB), uB, 0.35) * (0.97 + 0.03 * alur + 0.03 * bisik(vDunia * 15.0));`,
    }[jenis]);
  };
  return m;
};

/* ── Gambar datar ── */
const kanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tekstur = (c) => { const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; x.minFilter = LinearMipmapLinearFilter; return x; };
const DASAR = { mulai: ['#2fb886', '#0c7a50'], kartu: ['#c9e8f7', '#8fcdec'], kejutan: ['#ffd3e5', '#ffa6cb'], kitab: ['#fff0b8', '#ffd95e'], tramco: ['#d3f0d8', '#9ad6a9'], daurah: ['#ffdcba', '#ffb676'], syuun: ['#ffc4b8', '#ff907a'] };
// Petak yang bisa disewa berwarna penuh menurut kawasannya: [terang, gelap].
const CERAH = { azhar: ['#ff9c4f', '#ee6418'], asyir: ['#5fb4f2', '#2577cb'], nasr: ['#ff86ba', '#e5427f'], nil: ['#ffd44f', '#f0a30c'], kampus: ['#3fd694', '#0d9a60'] };
/* Tengah papannya kosong supaya dadu, tombol, dan pengumumannya lega. Bangunan khas tiap map berdiri di luar papan, di belakang
   kiri (-x) dan belakang kanan (-z): [gambar, x, z, besar]. */
const KELILING = {
  kairo: [['azhar', -12.3, 6.0, 6.0], ['menara', -11.5, 2.6, 4.6], ['flat1', -11.1, 0.2, 3.2], ['kurma', -10.8, -2.4, 2.4], ['tramco', -10.9, 9.6, 2.5], ['piramida', 6.6, -12.6, 5.6], ['piramida', 2.9, -12.0, 3.6], ['kampus', -0.4, -11.0, 2.9], ['kurma', -3.0, -10.7, 2.3], ['pasar', 9.7, -11.0, 2.6],
    ['payung', -7.2, 11.4, 2.4], ['kurma', -3.0, 11.8, 3.0], ['payung', 11.4, -3.4, 2.3], ['kurma', 11.9, 2.6, 3.0]],
  gurun: [['piramida', -12.6, 5.6, 6.4], ['piramida', -11.6, 1.2, 3.8], ['sphinx', -11.2, 9.4, 3.2], ['kurma', -10.8, -1.6, 2.4], ['kuil', 6.4, -12.2, 4.8], ['obelisk', 3.4, -11.5, 4.0], ['nubia', 0.6, -11.0, 2.8], ['tenda', 9.8, -11.2, 2.9], ['kurma', -2.4, -10.7, 2.3],
    ['tenda', -7.4, 11.6, 2.8], ['unta', -4.2, 11.4, 2.1], ['oasis', 12.6, -3.2, 3.6], ['unta', 11.6, 2.6, 2.1]],
  iskandariyah: [['qaitbay', -12.2, 5.8, 5.2], ['mercusuar', -11.4, 1.8, 4.6], ['flat1', -11.0, -0.8, 2.9], ['jembatan', -11.2, 9.6, 3.2], ['abbas', 6.4, -12.4, 5.6], ['perpusalex', 2.8, -11.6, 3.7], ['kurma', 0.0, -10.9, 2.5], ['kurma', 9.8, -11.0, 2.8],
    ['payung', -7.2, 11.4, 2.4], ['kurma', -3.0, 11.8, 3.0], ['payung', 11.4, -3.4, 2.3], ['kurma', 11.9, 2.6, 3.0]],
};
KELILING.malam = KELILING.kairo;
// Lebar gambar di dalam selnya; yang tidak disebut memenuhi selnya. Dipakai menghitung tapaknya.
const RAMPING = { rumah2: 0.75, rumah3: 0.57, markaz: 0.8, masjid: 0.68, menara: 0.27, felucca: 0.62, azhar: 0.94, flat1: 0.68, flat2: 0.74, kurma: 0.89, tower: 0.52, obelisk: 0.43, balon: 0.71, mercusuar: 0.57, abbas: 0.87 };
const tapak = (nama, besar) => besar * 0.97 * (RAMPING[nama] || 1) / Math.SQRT2;
const RATA = new Set(['oasis', 'payung', 'unta', 'jembatan', 'kurma', 'taman']);   // tidak dibuatkan bayangan kotak
const POHON = [-3.55, 3.55], DUKTUR = [3.7, -3.7];   // pojok kiri dan kanan tengah papan, tidak pernah di bawah tombol
const TIANG = [[4.55, 4.55], [-4.55, 4.55], [4.55, -4.55], [-4.55, -4.55]];

const gambarPapan = (N, t, peta, merek) => {
  const P = PETA[peta].papan, [tua, muda, garis] = P.tengah;
  const k = N / SISI, [c, g] = kanvas(N), m = (u) => (u + SISI / 2) * k;
  const bulat = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x * k, y * k, w * k, h * k, r * k); g.fill(); };
  const naik = (y0, y1, [a, b]) => { const x = g.createLinearGradient(0, y0 * k, 0, y1 * k); x.addColorStop(0, a); x.addColorStop(1, b); return x; };
  g.fillStyle = P.tanah; g.fillRect(0, 0, N, N);
  // Tengah papan: hamparan polos bermotif bintang segi delapan, dibingkai garis emas.
  g.fillStyle = '#d9b056'; bulat(3, 3, 10, 10, 0.3); g.fillStyle = P.muka; bulat(3.06, 3.06, 9.88, 9.88, 0.26);
  g.save(); g.beginPath(); g.roundRect(m(-4.7), m(-4.7), 9.4 * k, 9.4 * k, 0.2 * k); g.clip();
  const cahaya = g.createRadialGradient(m(0), m(0), 0, m(0), m(0), 6.4 * k); cahaya.addColorStop(0, muda); cahaya.addColorStop(1, tua); g.fillStyle = cahaya; g.fillRect(m(-4.7), m(-4.7), 9.4 * k, 9.4 * k);
  g.strokeStyle = garis; g.lineWidth = 0.022 * k; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { bintang8(g, m(i * 1.175), m(j * 1.175), 0.5 * k); g.stroke(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = acak(i, 9) > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(6,28,20,.06)'; g.fillRect(m(-4.7 + acak(i, 1) * 9.4), m(-4.7 + acak(i, 2) * 9.4), 0.03 * k, 0.03 * k); }
  // Nama permainannya tercetak samar di lantai, dibaca dari arah kamera.
  g.translate(m(0.55), m(0.55)); g.rotate(-Math.PI / 4); g.fillStyle = tua; g.beginPath(); g.ellipse(0, 0, 3.75 * k, 2.75 * k, 0, 0, 7); g.fill(); g.lineWidth = 0.05 * k; g.strokeStyle = garis; g.beginPath(); g.ellipse(0, 0, 3.5 * k, 2.52 * k, 0, 0, 7); g.stroke();
  g.globalAlpha = 0.62; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = P.tulisan; g.imageSmoothingQuality = 'high'; { const [x, y, z] = letakSel('merek', 'lambang'); g.drawImage(merek, x, y, z, z, -0.62 * k, -2.25 * k, 1.24 * k, 1.24 * k); }
  const samar = (teks, y, lebar) => { g.font = `400 ${k}px ${JUDUL}`; g.font = `400 ${lebar * k * k / g.measureText(teks).width}px ${JUDUL}`; g.fillText(teks, 0, y * k); }; samar('Talqeeh', 0.42, 4.5); samar('Boardgame', 1.48, 4.5); g.restore();
  // Petak.
  petakPeta(peta).forEach((p, i) => {
    const q = letak3d(i), w = q.pojok ? 3 : 2;
    g.save(); g.translate(m(q.x), m(q.z)); if (!q.pojok && q.samping) g.rotate(-Math.PI / 2);
    g.fillStyle = '#dcb866'; bulat(-w / 2 + 0.04, -1.46, w - 0.08, 2.94, 0.17); g.fillStyle = '#ffffff'; bulat(-w / 2 + 0.04, -1.46, w - 0.08, 2.88, 0.17);
    g.fillStyle = naik(-1.4, 1.4, CERAH[p.kawasan] || DASAR[p.jenis]); bulat(-w / 2 + 0.09, -1.41, w - 0.18, 2.77, 0.13);
    // Serat kertas halus, kilau di tepi atas, dan garis emas di sekeliling petak.
    g.save(); g.beginPath(); g.roundRect((-w / 2 + 0.09) * k, -1.41 * k, (w - 0.18) * k, 2.77 * k, 0.13 * k); g.clip();
    for (let n = 0; n < 420; n++) { g.fillStyle = acak(n, i, 1) > 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(12,122,80,.05)'; g.fillRect((acak(n, i, 2) - 0.5) * w * k, (acak(n, i, 3) - 0.5) * 2.9 * k, (0.03 + acak(n, i, 4) * 0.1) * k, 0.007 * k); }
    g.lineWidth = 0.05 * k; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.roundRect((-w / 2 + 0.1) * k, -1.395 * k, (w - 0.2) * k, 2.9 * k, 0.13 * k); g.stroke(); g.restore();
    g.lineWidth = 0.014 * k; g.strokeStyle = 'rgba(12,122,80,.38)'; g.beginPath(); g.roundRect((-w / 2 + 0.135) * k, -1.365 * k, (w - 0.27) * k, 2.68 * k, 0.1 * k); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // Huruf putih atau kuning bergaris tepi gelap; ukurannya diturunkan sampai muat di `lebar`, termasuk garis tepinya.
    const tulis = (teks, y, besar, lebar, warna = '#ffffff') => { let z = besar; do { g.font = `700 ${z * k}px ${HURUF}`; z *= 0.95; } while (g.measureText(teks).width > (lebar - 0.09) * k); g.lineJoin = 'round'; g.lineWidth = 0.09 * k; g.strokeStyle = 'rgba(6,34,24,.88)'; g.strokeText(teks, 0, y * k); g.fillStyle = warna; g.fillText(teks, 0, y * k); };
    const nama = t(p.nama), kata = nama.split(' ');
    if (q.pojok) {
      g.save(); g.beginPath(); g.roundRect(-1.41 * k, -1.41 * k, 2.82 * k, 2.77 * k, 0.13 * k); g.clip(); g.fillStyle = 'rgba(255,255,255,.22)'; for (let n = 0; n < 16; n += 2) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 3 * k, n * Math.PI / 8, (n + 1) * Math.PI / 8); g.fill(); } g.restore();
      g.rotate(-Math.PI / 4); bintang8(g, 0, -0.42 * k, 1.06 * k); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); g.lineWidth = 0.05 * k; g.strokeStyle = EMAS; g.stroke(); bintang8(g, 0, -0.42 * k, 0.93 * k); g.lineWidth = 0.015 * k; g.stroke(); tulis(nama, 0.9, 0.42, 1.62);
    } else {
      if (!p.kawasan) for (let a = 0; a < 4; a++) for (let b = 0; b < 6; b++) { bintang8(g, (a - 1.5) * 0.46 * k, (b - 2.5) * 0.46 * k, 0.19 * k); g.lineWidth = 0.016 * k; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(); }
      const jauh = !q.depan;   // sisi dekat kamera: pita di atas; sisi jauh: pita di bawah
      if (p.kawasan) {
        // Lengkung mihrab dengan ikon tempatnya. Baru tertutup kalau sudah ada rumah belajar di atasnya.
        const y = jauh ? -0.72 : -0.62; lengkungMihrab(g, 0, y * k, 1.42 * k, 1.24 * k); g.fillStyle = 'rgba(255,255,255,.26)'; g.fill(); g.lineWidth = 0.035 * k; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(); goresIkon(g, p.gambar, 0, (y + 0.05) * k, 0.86 * k, [[4.2, 'rgba(6,34,24,.5)'], [2, '#ffffff']]);
      }
      const y = p.kawasan ? (jauh ? 0.42 : 0.36) : (jauh ? 0.85 : 0.95);
      if (kata.length > 1) { tulis(kata[0], y - 0.18, 0.28, 1.62); tulis(kata.slice(1).join(' '), y + 0.1, 0.28, 1.62); } else tulis(nama, y, 0.34, 1.62);
      if (p.kawasan) tulis(`${le(p.harga)} LE`, y + 0.62, 0.31, 1.5, '#fff0a8');
    }
    g.restore();
  });
  return tekstur(c);
};
const lengkungMihrab = (g, x, y, w, h) => { const a = w / 2, d = h / 2; g.beginPath(); g.moveTo(x - a, y + d); g.lineTo(x - a, y - d * 0.3); g.quadraticCurveTo(x - a, y - d * 0.56, x - a * 0.62, y - d * 0.72); g.lineTo(x, y - d); g.lineTo(x + a * 0.62, y - d * 0.72); g.quadraticCurveTo(x + a, y - d * 0.56, x + a, y - d * 0.3); g.lineTo(x + a, y + d); g.closePath(); };
const bintang8 = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.765 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };

const gambarLabel = (teks, { latar = '#ffffff', huruf = TINTA, garis = TINTA, polos, tepi = '#ffffff' } = {}) => {
  const [c, g] = kanvas(512, 256); g.scale(2, 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let z = 86; do { g.font = `700 ${z}px ${HURUF}`; z -= 4; } while (g.measureText(teks).width > 200);
  if (!polos) {
    const w = Math.max(104, g.measureText(teks).width + 52); g.fillStyle = garis; g.beginPath(); g.roundRect(128 - w / 2 - 7, 7, w + 14, 118, 44); g.fill(); g.fillStyle = latar; g.beginPath(); g.roundRect(128 - w / 2, 14, w, 98, 38); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.roundRect(128 - w / 2 + 16, 20, w - 32, 12, 6); g.fill();
  } else { g.lineWidth = 20; g.strokeStyle = tepi; g.strokeText(teks, 128, 68); }
  g.fillStyle = huruf; g.fillText(teks, 128, 68);
  return tekstur(c);
};

// Papan biaya di petak yang sudah ada rumahnya, menutup harga sewanya.
const gambarBiaya = (teks, warna) => {
  const [c, g] = kanvas(256, 64); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(1, 1, 254, 62, 20); g.fill(); g.fillStyle = warna; g.beginPath(); g.roundRect(6, 6, 244, 52, 16); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `700 50px ${HURUF}`; g.lineWidth = 9; g.strokeStyle = 'rgba(6,28,20,.6)'; g.strokeText(teks, 128, 35); g.fillStyle = '#ffffff'; g.fillText(teks, 128, 35); return tekstur(c);
};
// Uang tiap pemain ditumpuk di sisi papan yang sejajar dengan panelnya: [x, z, putar].
const TEPI_UANG = { 'kiri-bawah': [0, 9.12, 0], 'kiri-atas': [-9.12, 0, Math.PI / 2], 'kanan-atas': [0, -9.12, 0], 'kanan-bawah': [9.12, 0, Math.PI / 2] };

// Sisi papan: hijau dengan deretan bintang segi delapan emas.
const gambarSisi = () => {
  const [c, g] = kanvas(256, 128); g.fillStyle = HIJAU; g.fillRect(0, 0, 256, 128);
  for (const x of [0, 128, 256]) { bintang8(g, x, 64, 44); g.fillStyle = EMAS; g.fill(); bintang8(g, x, 64, 33); g.fillStyle = TUA; g.fill(); bintang8(g, x, 64, 20); g.fillStyle = '#fbd56f'; g.fill(); }
  for (const x of [64, 192]) { g.save(); g.translate(x, 64); g.rotate(Math.PI / 4); g.fillStyle = '#2db682'; g.fillRect(-13, -13, 26, 26); g.restore(); } return c;
};
/* Atap hijau rumah belajar diganti warna pemiliknya. Empat gambar (1, 2, 3 lantai, dan markaz) jadi satu lembar 2 × 2. */
const RUMAH = ['rumah1', 'rumah2', 'rumah3', 'markaz'];
const rumahBerwarna = (kota, warna) => {
  const s = LEMBAR.kota.sel, [c, g] = kanvas(s * 2); RUMAH.forEach((n, i) => { const [x, y] = letakSel('kota', n); g.drawImage(kota, x, y, s, s, i % 2 * s, (i >> 1) * s, s, s); });
  const d = g.getImageData(0, 0, s * 2, s * 2), a = d.data, [r, h, b] = new Color(warna).convertLinearToSRGB().toArray().map(x => x * 255);
  for (let i = 0; i < a.length; i += 4) {
    const R = a[i], H = a[i + 1], B = a[i + 2]; if (a[i + 3] < 8 || H < 24 || H <= B * 1.08 || H <= R * 1.32) continue;   // hanya yang benar-benar hijau atap, bukan daun kekuningan
    const t = H / 150, putih = Math.max(0, Math.min(R, B) - 60) * 0.8; a[i] = Math.min(255, r * t + putih); a[i + 1] = Math.min(255, h * t + putih); a[i + 2] = Math.min(255, b * t + putih);
  }
  g.putImageData(d, 0, 0); return c;
};

const luwes = (a, b, laju, dt) => a + (b - a) * (1 - Math.exp(-laju * dt));
const gelapkan = (w, n = 0.5) => `#${new Color(w).multiplyScalar(n).getHexString()}`;
const SELA = { 1: [[0, 0.1]], 2: [[-0.46, 0.1], [0.46, 0.1]], 3: [[-0.52, -0.2], [0, 0.45], [0.52, -0.2]], 4: [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.5], [0.5, 0.5]] };

export class Dunia {
  /* `gambar`: { tokoh, kota, merek }, lembar gambar yang sudah dimuat. `tokoh`: nama gambar tiap pemain di lembar tokoh, atau
     kanvasnya untuk karakter buatan sendiri. */
  constructor(el, { gambar, tokoh, warna, warga = [], t = x => x, diam = false, peta }) {
    this.peta = petaAda(peta); const P = this.P = PETA[this.peta]; this.lembar = gambar = { ...gambar, tanda: lembarTanda() };
    this.el = el; this.diam = diam; this.zum = 1; this.warna = warna; this.buang = []; this.waktu = 0; this.uWaktu = { value: 3 };
    const r = this.r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: 'high-performance' }), lebar = window.innerWidth > 760;
    this.mutu = Math.min(window.devicePixelRatio || 1, lebar ? 2 : 2.5);
    r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.tiang = TIANG.map(([x, z]) => [x, 0.98, z, 0.95]);
    // Lampu pertama mengikuti tokoh yang sedang jalan supaya kelihatan di tempat gelap.
    this.u = { uJam: this.uWaktu, uAwan: { value: P.awan }, uNyala: { value: P.lampu }, uLampu: { value: [new Vector4(0, -50, 0, 1.1), ...this.tiang.map(q => new Vector4(...q))] },
      uBakar: { value: 0 }, uTanah: { value: new Color(P.memantul) }, uKilap: { value: new Color(P.kilap[0]).multiplyScalar(P.kilap[1]) }, uKotak: { value: new Vector3(-0.62, 0.62, -0.45).normalize() }, uPantul: { value: null } };
    this.titik = lebar ? 14 : 8; this.pantulan = new Pantulan(lebar ? 1536 : 1024); this.u.uPantul.value = this.pantulan.kanvas.texture; this.buang.push(this.pantulan);
    this.polos = new MeshLambertMaterial({ vertexColors: true }); this.bahan = cuaca(new MeshLambertMaterial({ vertexColors: true }), this.u, 'padat', { titik: this.titik }); this.kasat = new MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.buang.push(this.polos, this.bahan, this.kasat);
    this.adegan = new Scene(); this.adegan.background = new Color(P.latar); if (P.kabut) this.adegan.fog = new Fog(...P.kabut); this.kamera = new PerspectiveCamera(30, 1, 1, 200);
    const langit = new HemisphereLight(...P.langit); langit.layers.enable(LAPIS_PANTUL); this.adegan.add(langit);
    const [wm, km, pm] = P.matahari, m = new DirectionalLight(wm, km); m.position.set(...pm); m.castShadow = true; m.shadow.mapSize.setScalar(lebar ? 4096 : 2048); m.shadow.radius = P.lembut[0] * m.shadow.mapSize.x / 26; m.shadow.intensity = P.lembut[1]; m.layers.enable(LAPIS_PANTUL);
    Object.assign(m.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 2, far: 45 }); m.shadow.bias = -0.0005; m.shadow.normalBias = 0.02; this.adegan.add(m); r.shadowMap.enabled = true;
    // Bahan tiap lembar gambar, dan rumah belajar dengan warna tiap pemain.
    const tajam = r.capabilities.getMaxAnisotropy(), keTekstur = (x) => { const q = x instanceof HTMLCanvasElement ? new CanvasTexture(x) : new Texture(x); q.colorSpace = SRGBColorSpace; q.minFilter = LinearMipmapLinearFilter; q.anisotropy = tajam; q.needsUpdate = true; this.buang.push(q); return q; }; this.keTekstur = keTekstur;
    this.rupa = Object.fromEntries(Object.entries(gambar).map(([k, x]) => [k, this.bahanGambar(keTekstur(x))]));
    this.rupaRumah = warna.map(w => { const map = keTekstur(rumahBerwarna(gambar.kota, w)); return [this.bahanGambar(map), this.bahanGambar(map, '#5a6880')]; });
    this.efek = new Efek(this.adegan, diam); this.buang.push(this.efek); this.siluet = bayangTokoh(pm); this.bahanBayang = new MeshBasicMaterial({ map: this.siluet.map, color: P.bayang, transparent: true, opacity: 0.62, depthWrite: false }); this.buang.push(this.siluet.map, this.siluet.geo, this.bahanBayang);
    this.bangunKota(t, Math.min(r.capabilities.maxTextureSize, lebar || navigator.deviceMemory >= 6 ? 4096 : 3072));
    this.sorot = this.buatSorot();
    this.rumah = {}; this.label = []; this.apungan = [];
    this.pion = tokoh.map((n, i) => this.buatTokoh('tokoh', n, 2.6, warna[i]));
    this.warga = warga.map(([n, x, z], i) => { const w = this.buatTokoh('tokoh', n, 0.9); w.g.position.set(x, 0, z); return { ...w, fase: i * 1.7 }; });
    this.duktur = this.buatTokoh('merek', 'duktur', 1.45); this.duktur.g.position.set(DUKTUR[0], 0, DUKTUR[1]);
    this.siapkanSerbuk(); this.siapkanUang(tokoh.length);
    this.tuju = new Vector3(); this.tujuKini = null; this.geser = new Vector3(); this.jarakKini = 0;
    this.arah = ARAH.clone();
    this.kanan = new Vector3(1, 0, -1).normalize(); this.naik = new Vector3().crossVectors(this.arah, this.kanan).normalize();
    r.shadowMap.needsUpdate = true; r.toneMapping = NeutralToneMapping; r.toneMappingExposure = P.terang;
  }

  jejaring(geo, bahan = this.bahan, bayang = true) { const m = new Mesh(geo, bahan); m.castShadow = m.receiveShadow = bayang; this.buang.push(geo); return m; }
  tercermin(m) { m.layers.enable(LAPIS_PANTUL); this.pantulan.basi = true; return m; }
  // Bayangan lembut untuk benda yang bergerak; `r`: jari-jari bendanya.
  bayangan(r, x = 0, z = 0) { const m = new Mesh(this.siluet.geo, this.bahanBayang); m.scale.setScalar(r); m.position.set(x, 0.026, z); return m; }

  /* ── Gambar yang berdiri ── Warnanya mengikuti cahaya map-nya. Pantulannya di papan makin pudar makin tinggi. */
  bahanGambar(map, warna) {
    const m = new MeshBasicMaterial({ map, color: new Color(this.P.gambar || '#ffffff').multiply(new Color(warna || '#ffffff')), transparent: true, alphaTest: 0.25, side: DoubleSide, toneMapped: false });
    m.onBeforeCompile = (s) => {
      s.uniforms.uBakar = this.u.uBakar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTinggi;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvTinggi = (modelMatrix * vec4(transformed, 1.0)).y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTinggi; uniform float uBakar;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor *= mix(1.0, 0.8 * exp(-max(vTinggi, 0.0) * 0.55), uBakar);');
    };
    this.buang.push(m); return m;
  }
  // Selembar persegi berkaki di titik (0, 0) dengan potongan gambar `kolom`, `baris` dari lembar `K` × `B`.
  potongan(K, B, kolom, baris) {
    const k = `${K}-${B}-${kolom}-${baris}`; this.potong ||= {}; if (this.potong[k]) return this.potong[k];
    const g = new PlaneGeometry(1, 1).translate(0, 0.5, 0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (kolom + uv.getX(i)) / K, 1 - (baris + 1 - uv.getY(i)) / B); this.buang.push(g); return (this.potong[k] = g);
  }
  gambarDiri(lembar, nama, besar, x = 0, y = 0, z = 0) {
    const { kolom, isi } = lembar === 'tanda' ? TANDA : LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)), m = new Mesh(this.potongan(kolom, Math.ceil(isi.length / kolom), n % kolom, Math.floor(n / kolom)), this.rupa[lembar]);
    m.scale.set(besar, besar * TEGAK, 1); m.rotation.y = JEDA; m.position.set(x, y, z); m.renderOrder = 3; return m;
  }
  // Bangunan yang tapaknya berpusat di (x, z): gambarnya berdiri di sudut depannya, bayangannya dari kotak yang tidak kelihatan.
  bangunan(nama, x, z, besar, bahan) {
    const g = new Group(), s = tapak(nama, besar), m = this.gambarDiri('kota', nama, besar, s / 2, 0, s / 2); if (bahan) m.material = bahan; g.add(this.tercermin(m));
    if (!RATA.has(nama)) { const h = Math.max(0.3, (besar * 0.97 - s * Math.SQRT1_2) * TEGAK * 0.72), k = new Mesh(this.geoKotak ||= new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), this.kasat); k.scale.set(s * 0.86, h, s * 0.86); k.castShadow = true; g.add(k); }
    g.position.set(x, 0, z); return g;
  }

  bangunKota(t, N) {
    const a = this.adegan, P = this.P, gurun = P.luar === 'gurun', petak = petakPeta(this.peta), S2 = 17.2;
    // Papan tebal bersudut bulat, sisinya hijau berhias bintang segi delapan.
    a.add(this.tercermin(this.jejaring(gabung([kotakBulat(S2 + 1.5, 0.5, S2 + 1.5, 0.12, BATU, 0, -1.66), kotakBulat(S2 + 1.62, 0.1, S2 + 1.62, 0.05, '#ecd3a2', 0, -1.4), kotakBulat(S2 - 0.1, 1.2, S2 - 0.1, 0.2, HIJAU, 0, -0.9), kotakBulat(S2 + 0.02, 0.13, S2 + 0.02, 0.06, EMAS, 0, -1.3), kotakBulat(S2 + 0.02, 0.24, S2 + 0.02, 0.1, EMAS, 0, -0.19), kotakBulat(S2 - 0.16, 0.2, S2 - 0.16, 0.09, P.papan.muka, 0, -0.1)]))));
    const sisi = new CanvasTexture(gambarSisi()); sisi.colorSpace = SRGBColorSpace; sisi.wrapS = 1000; sisi.repeat.set(12, 1); sisi.anisotropy = 4; const bahanSisi = new MeshLambertMaterial({ map: sisi }); this.buang.push(sisi, bahanSisi);
    for (const r of [0, Math.PI / 2]) { const m = this.jejaring(new PlaneGeometry(S2 - 0.7, 0.82), bahanSisi, false), d = S2 / 2 - 0.04; m.position.set(r ? d : 0, -0.75, r ? 0 : d); m.rotation.y = r; a.add(m); }
    a.add(this.jejaring(gabung(TIANG.flatMap(([x, z]) => tiangLampu().map(g => g.translate(x, 0, z))))));
    // Pantai atau gurun di luar papan, dengan bangunan khas map-nya. Yang di dekat kamera hanya yang pendek.
    KELILING[this.peta].forEach(([nama, x, z, besar]) => a.add(this.gambarDiri('kota', nama, besar, x, -1.8, z), this.bayangan(besar * (RAMPING[nama] || 1) * 0.34, x, z).translateY(-1.8)));
    if (gurun) [[-19, -9, 9], [-9, -19, 10], [-20, 4, 7], [5, -20, 8]].forEach(([x, z, b]) => a.add(this.gambarDiri('kota', 'gunung', b, x, -1.9, z)));
    this.hiasKota();
    const datar = (geo, bahan, y) => { const m = this.jejaring(geo, bahan, false); m.position.y = y; m.receiveShadow = true; this.buang.push(bahan); a.add(m); return m; };
    const map = gambarPapan(N, t, this.peta, this.lembar.merek); map.anisotropy = this.r.capabilities.getMaxAnisotropy(); this.buang.push(map);
    datar(new PlaneGeometry(SISI, SISI).rotateX(-Math.PI / 2), cuaca(new MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: P.papanTerang }), this.u, 'papan', { licin: P.hujan ? 0.42 : 0.26, kilap: P.hujan ? 0.4 : 0.45, basah: !!P.hujan, titik: this.titik }), 0.012);
    datar(new PlaneGeometry(170, 170).rotateX(-Math.PI / 2), cuaca(bahanAir(this.uWaktu, P.luar, P), this.u, P.luar, gurun ? { titik: this.titik } : { air: true, kilap: 0.6, titik: this.titik }), -1.8);
    this.benda = petak.flatMap((p, i) => {
      if (p.kawasan) return [];
      const q = letak3d(i), besar = q.pojok ? 1.75 : 1.2, m = p.jenis === 'mulai' ? this.gambarDiri('merek', 'lambang', besar) : this.gambarDiri('tanda', p.jenis, besar);
      const [x, z] = q.pojok ? [q.x - 0.62, q.z - 0.62] : dalamPetak(i, 0, -0.42), y = 0.12; m.position.set(x, y, z); a.add(m, this.bayangan(q.pojok ? 0.5 : 0.38, x, z)); return [{ m, y, besar, fase: i, petak: i }];
    });
    this.perahu = gurun ? [] : [[17.4, 17.8, 9], [-19, 14, 11], [18, -13.6, 13]].map(([x, z, lama], i) => { const m = this.gambarDiri('kota', 'felucca', 3.6, x, -1.9, z); a.add(m); return { m, x, z, lama, fase: i * 2 }; });
    this.suasana();
  }

  // Untaian fanus mengelilingi tengah papan (Kairo Malam). `pendar`: titik yang diberi lingkar cahaya: [x, y, z, warna, besar].
  hiasKota() {
    this.pendar = this.P.lampu ? this.tiang.map(([x, y, z, w]) => [x, y - 0.05, z, '#ffc266', w > 3 ? 3.4 : 1.35]) : [];
    if (this.peta !== 'malam') return;
    let n = 0; const tali = [];
    for (const [[x0, z0], [x1, z1]] of [[0, 1], [1, 3], [3, 2], [2, 0]].map(q => q.map(i => TIANG[i]))) {
      const titik = (u) => [x0 + (x1 - x0) * u, 1.02 - Math.sin(u * Math.PI) * 0.22, z0 + (z1 - z0) * u];
      for (let i = 0; i < 16; i++) tali.push(...titik(i / 16), ...titik((i + 1) / 16));
      for (let i = 1; i < 6; i++) { const [x, y, z] = titik(i / 6); this.adegan.add(this.gambarDiri('tanda', 'fanus', 0.46, x, y - 0.5, z)); this.pendar.push([x, y - 0.28, z, ['#ffb347', '#7dffa8', '#ff7a5c', '#7cc9ff'][n++ % 4], 0.85]); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(tali, 3)); const m = new LineSegments(g, new MeshBasicMaterial({ color: '#062e1f' })); this.buang.push(g); this.adegan.add(m);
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
      this.sinar = new Group(); for (const r of [0, Math.PI]) { const s = new Mesh(kg, b); s.rotation.y = r; s.renderOrder = 4; this.sinar.add(s); } this.sinar.position.set(-10.9, 2.6, 2.3); this.buang.push(kg, b); a.add(this.sinar);
    }
    this.balon = this.peta !== 'gurun' ? [] : [[-6.4, 3.6, -10.4, 3.1], [-11.2, 2.0, -4.6, 3.4], [6.6, 4.6, -11.6, 2.9], [-12.5, 5.0, 3.4, 3.2]].map(([x, y, z, b], i) => { const m = this.gambarDiri('kota', 'balon', b, x, y, z); a.add(m); return { m, x, y, fase: i * 1.7 }; });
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
    if (this.pohon) this.adegan.remove(this.pohon.m);
    const m = this.tercermin(this.gambarDiri('merek', `pohon${tahap}`, 2.35, POHON[0], 0.01, POHON[1])); this.adegan.add(m);
    this.pohon = { m, mulai: this.pohon ? this.waktu : -9 }; this.tinggiPohon = [0.7, 1.1, 1.6, 2.1, 2.6, 2.6][tahap];
  }
  siapkanSerbuk() {
    const g = new IcosahedronGeometry(0.05, 1), b = new MeshBasicMaterial({ color: '#ffcf3a' }); this.buang.push(g, b);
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

  buatTokoh(lembar, nama, besar, warna) {
    const g = new Group(), sendiri = typeof nama !== 'string', badan = this.gambarDiri(lembar, sendiri ? '' : nama, besar); if (sendiri) { badan.geometry = this.potongan(1, 1, 0, 0); badan.material = this.bahanGambar(this.keTekstur(nama)); }
    let aura = null; const jari = warna ? 0.74 : besar * 0.27, bayang = this.bayangan(jari); badan.rotation.order = 'YXZ'; g.add(badan, bayang);
    if (warna) {
      const alas = new Mesh(this.geoAlas ||= new CylinderGeometry(0.58, 0.66, 0.15, 56), new MeshLambertMaterial({ color: warna })), pinggir = new Mesh(this.geoPinggir ||= new CylinderGeometry(0.72, 0.74, 0.06, 56), this.bahanPutih ||= new MeshLambertMaterial({ color: '#ffffff' })), atas = new Mesh(this.geoAtas ||= new CylinderGeometry(0.5, 0.5, 0.02, 56), new MeshLambertMaterial({ color: gelapkan(warna, 0.72) }));
      alas.position.y = 0.1; pinggir.position.y = 0.035; atas.position.y = 0.175; g.add(alas, pinggir, atas); badan.position.y = 0.17; this.buang.push(alas.material, atas.material);
      // Lingkar bintang di kaki tokoh yang kekuatannya siap dipakai.
      aura = new Mesh(this.geoAura ||= new PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: this.efek.tex, color: '#ffd24a', transparent: true, depthWrite: false, toneMapped: false })); aura.position.y = 0.05; aura.renderOrder = 2; aura.visible = false; g.add(aura); this.buang.push(this.geoAura, aura.material);
    }
    this.adegan.add(g); return { g, badan, besar, tinggi: besar * TEGAK, dasar: badan.position.y, bayang, jari, aura };
  }
  // Aura karakter pemain ke-`n` menurut tingkatnya ('B' sampai 'SS'), dan bayangan yang mengikuti gambarnya.
  pasangAura(n, tingkat) {
    if (!this.sanggar) { this.sanggar = new SanggarAura(this.uPx, this.diam); this.buang.push(this.sanggar); }
    const p = this.pion[n]; p.cahaya = this.sanggar.buat(tingkat); p.g.add(p.cahaya.g);
    const uv = p.badan.geometry.attributes.uv, x = [0, 1, 2, 3].map(i => uv.getX(i)), y = [0, 1, 2, 3].map(i => uv.getY(i)), kiri = Math.min(...x), bawah = Math.min(...y);
    p.g.remove(p.bayang); p.bayang = bayangGambar(this.P.matahari[2], this.P.bayang, p.badan.material.map, [kiri, bawah, Math.max(...x) - kiri, Math.max(...y) - bawah], p.besar, p.tinggi); p.jari = 1; p.g.add(p.bayang); this.buang.push(p.bayang.geometry, p.bayang.material);
  }
  // Ganti gambar pemain ke-`n` dengan bidak 3D-nya (monopoli-tokoh3d.js) begitu modelnya selesai dimuat.
  pasangModel(n, nama, Bidak, isi) {
    const p = this.pion[n], b = new Bidak(isi, this.u, { nama, titik: this.titik, tajam: this.r.capabilities.getMaxAnisotropy(), diam: this.diam, terang: 0.2 });
    p.g.remove(p.badan); b.g.position.y = p.dasar; p.g.add(b.g); this.buang.push(b); Object.assign(p, { model: b, badan: b.g, tinggi: b.tinggi });
    if (!this.bayangBidak) { this.bayangBidak = new BayangBidak(this.P.matahari[2], this.P.bayang, this.mutu > 1 ? 256 : 192); this.buang.push(this.bayangBidak); }
    p.g.remove(p.bayang); p.g.add(...this.bayangBidak.tambah(p, b.g, 0.19, 0.57)); p.cahaya?.rebah(0.4);
  }

  buatSorot() {
    const g = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), [c, x] = kanvas(256);
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.roundRect(12, 12, 232, 232, 28); x.fill(); x.lineWidth = 17; x.strokeStyle = '#fff'; x.stroke();
    this.teksSorot = tekstur(c); this.geoPetak = g; const [e, b] = kanvas(256); b.lineWidth = 20; b.strokeStyle = '#fff'; b.beginPath(); b.roundRect(20, 20, 216, 216, 22); b.stroke(); this.teksBingkai = tekstur(e); this.buang.push(g, this.teksSorot, this.teksBingkai);
    const panah = this.jejaring(gabung([berwarna(new ConeGeometry(0.3, 0.42, 32).rotateX(Math.PI), EMAS).translate(0, 0.21, 0), berwarna(new CylinderGeometry(0.12, 0.12, 0.34, 24), '#fbd56f').translate(0, 0.58, 0)]), this.polos, false); panah.visible = false; this.adegan.add(panah);
    return { panah, petak: [] };
  }
  lapisPetak(i, warna, y, map, opacity = 1) {
    const q = letak3d(i), m = new Mesh(this.geoPetak, new MeshBasicMaterial({ color: warna, map, transparent: true, opacity, depthWrite: false }));
    m.scale.set(q.pojok || q.samping ? 2.96 : 1.96, 1, q.pojok || !q.samping ? 2.96 : 1.96); m.position.set(q.x, y, q.z); m.renderOrder = 1; this.adegan.add(m); return m;
  }
  lepas(m) { this.adegan.remove(m); m.material.dispose(); if (m.userData.map) m.userData.map.dispose(); }

  /* ── Dadu ── Dilempar di depan kamera, jadi selalu kelihatan di map dan jarak mana pun. */
  lemparDadu([a, b]) {
    if (!this.dadu) { const geo = dadu3d().scale(0.62, 0.62, 0.62); this.dadu = { m: [0, 1].map(() => { const m = this.jejaring(geo, this.polos, false); m.renderOrder = 6; this.adegan.add(m); return m; }) }; }
    const putar = (n, y) => { const [x, z] = HADAP_DADU[n]; return new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), y).multiply(new Quaternion().setFromEuler(new Euler(x, 0, z))); };
    Object.assign(this.dadu, { mulai: this.waktu, akhir: [putar(a, JEDA + 0.32), putar(b, JEDA - 0.42)], kembar: a === b });
  }
  gerakDadu(w) {
    const D = this.dadu; if (!D) return; const umur = w - D.mulai, tampil = D.mulai != null && umur < 2.15; D.m.forEach(m => { m.visible = tampil; }); if (!tampil || !this.jarakKini) return;
    const jarak = Math.min(9, this.jarakKini * 0.62), k = jarak / 9 * (this.w < 760 ? 0.8 : 1), q = new Quaternion(), poros = new Vector3();
    D.m.forEach((m, i) => {
      const u = this.diam ? 1 : Math.min(1, Math.max(0, (umur - i * 0.07) / 0.92)), e = 1 - (1 - u) ** 2.3, sisi = i ? 1 : -1;
      const x = sisi * 0.41 + (1 - e) * (2.3 + i * 0.5), y = -0.12 - (1 - e) * 2.7 + Math.abs(Math.sin(u * Math.PI * 2.5)) * (1 - u) * 1.15 + (i ? 0.05 : -0.05);
      m.position.copy(this.tujuKini).addScaledVector(this.arah, this.jarakKini - jarak).addScaledVector(this.kanan, x * k).addScaledVector(this.naik, y * k);
      m.quaternion.copy(q.setFromAxisAngle(poros.set(0.6 * sisi, 0.35, -0.72).normalize(), (1 - e) * (12 + i * 3))).multiply(D.akhir[i]);
      const gembira = D.kembar && umur > 1 ? 1 + Math.max(0, Math.sin((umur - 1) * 11)) * 0.13 * Math.max(0, 1.6 - umur) : 1, pergi = Math.min(1, Math.max(0, (2.15 - umur) / 0.22)); m.scale.setScalar(k * gembira * pergi);
    });
  }

  /* ── Tumpukan uang di pinggir papan ── */
  siapkanUang(n) {
    this.uangTepi = (SUDUT_PEMAIN[n] || []).map((p) => { const [x, z, putar] = TEPI_UANG[p], alas = this.jejaring(rak()); alas.position.set(x, -0.46, z); alas.rotation.y = putar; this.adegan.add(alas); return { x, z, putar, isi: -1 }; });
  }
  aturUang(n, uang) {
    const T = this.uangTepi[n], isi = uang > 0 ? Math.min(24, Math.max(1, Math.round(uang / 2200))) : 0; if (!T || T.isi === isi) return; T.isi = isi; if (T.m) { this.adegan.remove(T.m); T.m.geometry.dispose(); T.m = null; } if (!isi) return;
    const k = []; for (let i = 0; i < isi; i++) for (const g of gepok(this.warna[n])) k.push(g.rotateY(Math.PI / 2 + (acak(i, 3) - 0.5) * 0.22).translate(((i % 4) - 1.5) * 0.66, 0.066 + Math.floor(i / 4) * 0.142, (acak(i, n) - 0.5) * 0.12));
    T.m = new Mesh(gabung(k), this.bahan); T.m.receiveShadow = true; T.m.position.set(T.x, -0.07, T.z); T.m.rotation.y = T.putar; this.adegan.add(T.m);
  }

  rumahBelajar({ p, lantai }, gelap) {
    const n = lantai === MARKAZ ? 3 : lantai - 1, nama = RUMAH[n], g = this.bangunan(nama, 0, 0, [1.75, 2.2, 2.65, 2.5][n], this.rupaRumah[p][+gelap]); g.children[0].geometry = this.potongan(2, 2, n % 2, n >> 1); return g;
  }

  // Nomor langkah di pinggir petak, tampil saat pemain mau melempar. `langkah`: { petak: nomor }.
  aturLangkah(langkah) {
    const kunci = JSON.stringify(langkah); if (kunci === this.kunciLangkah) return; this.kunciLangkah = kunci; this.angka ||= {}; Object.values(this.angka).forEach(b => { b.visible = false; });
    for (const [i, n] of Object.entries(langkah)) {
      const b = (this.angka[n] ||= this.tulisan(String(n), { polos: true, huruf: '#ffd95c', tepi: TUA }, 1.55)), q = letak3d(+i), [x, z] = dalamPetak(+i, 0, q.depan ? 1.9 : -1.9);
      b.visible = true; b.position.set(q.pojok ? q.x + Math.sign(q.x) * 1.7 : x, 0.2, q.pojok ? q.z + Math.sign(q.z) * 1.7 : z);
    }
  }

  /* Keadaan permainan → dunia. `awal`: tanpa animasi. */
  atur({ s, posisi, tuju = {}, pilih = -1, tanda = {}, langkah = {}, fokus = [], sisa, seluruh }) {
    this.aturLangkah(langkah);
    const awal = !this.keadaan, lemparan = s.dadu ? `${s.ronde}-${s.giliran}-${s.ekstra}-${s.dadu}` : ''; if (lemparan && lemparan !== this.lemparan && !awal && !s.jalan?.tramco) this.lemparDadu(s.dadu); this.lemparan = lemparan; this.keadaan = { s, posisi, fokus, sisa: { atas: 0, bawah: 0, kiri: 0, kanan: 0, ...sisa }, seluruh };
    this.aturPohon(s, awal);
    // Rumah belajar.
    for (let i = 0; i < 24; i++) {
      const m = s.milik[i], gelap = m && padam(s, i), biaya = m ? biayaMampir(s, i) : 0, kunci = m ? `${m.p}-${m.lantai}-${gelap}-${biaya}` : '', ada = this.rumah[i];
      if ((ada?.kunci || '') === kunci) continue;
      if (ada) { this.adegan.remove(ada.m); this.lepas(ada.lapis); this.lepas(ada.papan); delete this.rumah[i]; }
      if (m) {
        const q = letak3d(i), tinggi = m.lantai === MARKAZ, [x, z] = dalamPetak(i, 0, -0.86), g = this.rumahBelajar(m, gelap);
        g.position.set(x, 0.01, z); this.adegan.add(g); this.pantulan.basi = true; if (!awal && ada?.kunci.slice(0, 3) !== kunci.slice(0, 3)) { this.efek.bangun(x, z, this.warna[m.p]); if (tinggi) this.efek.kembangApi(0.5, [x, z]); }
        const teks = gambarBiaya(le(biaya), gelap ? '#4a5a66' : gelapkan(this.warna[m.p], 0.82)), papan = new Mesh(this.geoPetak, new MeshBasicMaterial({ map: teks, transparent: true, depthWrite: false, toneMapped: false })), [px, pz] = dalamPetak(i, 0, q.depan ? 0.98 : 1.04);
        papan.scale.set(1.5, 1, 0.375); papan.position.set(px, 0.034, pz); papan.rotation.y = q.samping ? Math.PI / 2 : 0; papan.renderOrder = 2; papan.userData.map = teks; this.adegan.add(papan);
        this.rumah[i] = { kunci, m: g, papan, lapis: this.lapisPetak(i, gelap ? '#14202c' : this.warna[m.p], 0.02, gelap ? null : this.teksBingkai, gelap ? 0.62 : 1), mulai: awal || ada?.kunci.slice(0, 3) === kunci.slice(0, 3) ? -9 : this.waktu };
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
        const b = this.tulisan(teks, { latar: n ? '#fbcd55' : '#ffffff' }, n ? 1.75 : 1.25); b.position.set(q.x, n ? 2.35 : 1.35, q.z); b.userData.y = b.position.y; b.userData.pilih = n; this.label.push(b);
      }
      this.sorot.panah.visible = pilih >= 0; if (pilih >= 0) { const q = letak3d(pilih); this.sorot.panah.position.set(q.x, 0.9, q.z); }
    }
    // Tanda yang menetap di atas petak: tinggal satu lagi menang, daurah, atau numpang gratis.
    const kunciTanda = JSON.stringify(tanda);
    if (kunciTanda !== this.kunciTanda) {
      this.kunciTanda = kunciTanda; (this.tanda || []).forEach(b => this.lepas(b));
      this.tanda = Object.entries(tanda).map(([i, x]) => { const q = letak3d(+i), b = this.tulisan(x.teks, { latar: x.latar, huruf: x.huruf, garis: '#ffffff' }, 1.5); b.position.set(q.x, 0, q.z); b.userData.y = s.milik[i] ? 2.1 + s.milik[i].lantai * 0.4 : 1.35; if (x.naik) b.userData.y += 0.75; b.userData.awas = x.awas; return b; });
    }
    // Pion. Uang yang berubah baru diperlihatkan setelah tokohnya sampai.
    const berjalan = posisi[s.giliran] !== s.pemain[s.giliran].pos, ubah = [], baruUndi = this.undi && !s.undi; this.undi = s.undi;   // tambahan bekal karena urutan jalan tidak perlu koin
    this.angkot = berjalan && s.jalan?.tramco ? this.pion[s.giliran] : null;
    this.pion.forEach((p, n) => {
      p.g.visible = !s.pemain[n].keluar; if (!p.g.visible) return;
      const serumah = s.pemain.map((_, j) => j).filter(j => !s.pemain[j].keluar && posisi[j] === posisi[n]), [a, b] = SELA[serumah.length][serumah.indexOf(n)];
      const maju = posisi[n] % 6 ? 0 : 0.36, [x, z] = dalamPetak(posisi[n], a, b).map(u => u + maju), giliran = n === s.giliran;   // di petak pojok berdiri di depan bendanya
      if (!p.ke) { p.ke = [x, z]; p.g.position.set(x, 0, z); } else if (p.ke[0] !== x || p.ke[1] !== z) {
        const pindah = p.petak !== posisi[n];
        Object.assign(p, { dari: [p.g.position.x, p.g.position.z], ke: [x, z], mulai: this.waktu, lompat: pindah ? 0.75 : 0.15 });
        if (pindah) { p.melangkah = true; p.kanan = x - z > p.dari[0] - p.dari[1]; p.arah = Math.atan2(x - p.dari[0], z - p.dari[1]); p.jalan = this.waktu; }
      }
      p.petak = posisi[n]; p.giliran = giliran;
      const { uang, jawab, benar } = s.pemain[n];
      if (p.jawab != null && jawab > p.jawab && benar === p.benar) { p.salah = this.waktu; this.efek.salah(...this.kepala(n)); }
      if (p.benar != null && benar > p.benar) p.senang = this.waktu;
      p.jawab = jawab; p.benar = benar; if (!berjalan) this.aturUang(n, s.pemain[n].keluar ? 0 : uang);
      if (!berjalan) { if (p.uang != null && uang !== p.uang && !baruUndi) ubah.push([n, uang - p.uang]); p.uang = uang; }
    });
    // Kekuatan yang baru aktif: tiang cahaya di kaki pemiliknya, sesudah tokohnya sampai.
    this.pion.forEach((p, n) => { p.siap = !s.pemain[n].keluar && (s.pemain[n].daya || 0) >= DAYA_PENUH; });
    if (!berjalan) { for (const x of awal ? [] : (s.aktif || []).filter(q => q.n > (this.nAktif || 0))) this.efek.kekuatan(...this.kepala(x.siapa), this.warna[x.siapa]); this.nAktif = s.nAktif || 0; }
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
    const titik = seluruh ? [[-8.7, 1.1, -8.7], [8.7, 0, -8.7], [8.7, -0.5, 8.7], [-8.7, 0, 8.7]].map(x => new Vector3(...x)) : fokus.flatMap(i => { const q = letak3d(i); return [new Vector3(q.x, 0, q.z), new Vector3(q.x, 2.7, q.z)]; });
    const tv = Math.tan(this.kamera.fov * Math.PI / 360), tx = tv * (w - sisa.kiri - sisa.kanan) / h, ty = tv * bebas / h, lega = seluruh ? 0.35 : 1.75, atas = seluruh ? 0.1 : 0.9;
    const cukup = (pusat, d) => { for (const p of titik) { const v = p.clone().sub(pusat), maju = v.dot(this.arah); d = Math.max(d, (Math.abs(v.dot(this.kanan)) + lega) / tx + maju, (Math.abs(v.dot(this.naik)) + atas) / ty + maju); } return d; };
    const tengah = new Vector3(); let d;
    if (seluruh) {
      // Sisi dekat tampak lebih besar daripada sisi jauh, jadi dicari titik tengah yang membuat papannya paling besar.
      const kunci = `${tx}|${ty}`; if (this.pas?.kunci !== kunci) { this.pas = { kunci, d: Infinity, c: 0 }; for (let c = -1; c <= 4; c += 0.25) { const x = cukup(new Vector3(c, 0, c), 10); if (x < this.pas.d) Object.assign(this.pas, { d: x, c }); } }
      d = this.pas.d; tengah.set(this.pas.c, 0, this.pas.c);
      if (this.zum > 1 && fokus.length) { const q = letak3d(fokus[0]); tengah.lerp(new Vector3(q.x, 0, q.z), Math.min(1, (this.zum - 1) / 0.7)); }
    } else { titik.forEach(p => tengah.add(p)); tengah.divideScalar(titik.length).lerp(new Vector3(), w > 760 ? 0.3 : 0.2); d = cukup(tengah, w > 760 ? 17 : 14.5); }   // sedikit condong ke tengah papan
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
    if (this.adegan.fog) { const [, dekat, jauh] = this.P.kabut; this.adegan.fog.near = this.jarakKini + dekat; this.adegan.fog.far = this.jarakKini + jauh; }   // papannya sendiri tidak pernah berkabut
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
      const lompat = t < 1 ? Math.sin(t * Math.PI) * p.lompat * (p.model ? 0.3 : 1) : 0, darat = t >= 1 && p.mulai != null ? Math.max(0, 1 - (w - p.mulai - 0.25) / 0.16) : 0;
      const napas = p.giliran && t >= 1 && !d && !p.model ? Math.abs(Math.sin(w * 3.2)) * 0.09 : 0, gepeng = d ? 0 : Math.sin(darat * Math.PI) * 0.14 - lompat * 0.09;
      p.badan.position.y = p.dasar + lompat + napas; if (p.model) p.badan.scale.set(1 + gepeng, 1 - gepeng, 1 + gepeng); else p.badan.scale.set(p.besar * (1 + gepeng), p.besar * TEGAK * (1 - gepeng), 1);
      if (p.model) p.model.gerak(dt, { melangkah: p !== this.angkot && p.jalan != null && w - p.jalan < 0.36, ke: p.arah, sorak: p.senang == null ? null : w - p.senang });
      else { const miring = p.jalan != null && w - p.jalan < 0.36 ? (p.kanan ? -0.13 : 0.13) : p.giliran && !d ? Math.sin(w * 1.6) * 0.025 : 0; p.badan.rotation.z += d ? 0 : (miring - p.badan.rotation.z) * (1 - Math.exp(-14 * dt)); }
      p.bayang.scale.setScalar(p.jari * (1 + lompat * 0.25)); p.bayang.position.set(this.siluet.arah.x * lompat * this.siluet.condong, 0.026, this.siluet.arah.z * lompat * this.siluet.condong);
      const geleng = p.salah != null && w - p.salah < 0.5 && !d ? Math.sin((w - p.salah) * 38) * (0.5 - w + p.salah) * 0.26 : 0; p.badan.position.x = geleng; p.badan.position.z = -geleng;
      p.cahaya?.gerak(dt, { giliran: p.giliran, sorak: p.senang == null ? null : w - p.senang });
      p.aura.visible = !!p.siap && t >= 1; if (p.aura.visible) { p.aura.rotation.y = d ? 0 : w * 0.7; p.aura.scale.setScalar(d ? 1 : 1 + Math.sin(w * 3.4) * 0.07); p.aura.material.opacity = d ? 0.85 : 0.7 + Math.sin(w * 3.4) * 0.25; }
    });
    Object.values(this.rumah).forEach(r => { const t = d ? 1 : Math.min(1, (w - r.mulai) / 0.5), k = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1; r.m.scale.set(1, Math.max(0.02, k), 1); if (t < 1) r.bangun = true; else if (r.bangun) { r.bangun = false; this.r.shadowMap.needsUpdate = true; this.pantulan.basi = true; } });
    if (this.tahapBaru && w >= this.tahapBaru.saat) { this.tumbuhkan(this.tahapBaru.tahap); this.tahapBaru = null; }
    if (this.pohon) { const t = d ? 1 : Math.min(1, (w - this.pohon.mulai) / 0.7), k = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1; this.pohon.m.scale.set(2.35 * (0.9 + 0.1 * k), 2.35 * TEGAK * (0.55 + 0.45 * k), 1); if (t < 1) this.pohon.gerak = true; else if (this.pohon.gerak) { this.pohon.gerak = false; this.pantulan.basi = true; } }
    this.gerakSerbuk(d ? 2.4 : w); this.efek.gerak(w); this.gerakDadu(w);
    if (this.duktur) { const lompat = this.pohon && w - this.pohon.mulai < 1.1 && !d ? Math.abs(Math.sin((w - this.pohon.mulai) * 5.7)) * 0.22 : 0; this.duktur.badan.position.y = lompat + (d ? 0 : Math.abs(Math.sin(w * 1.6)) * 0.02); this.duktur.badan.rotation.z = d ? 0 : Math.sin(w * 0.9) * 0.035; }
    const denyut = d ? 1 : 0.72 + 0.28 * Math.sin(w * 5);
    this.sorot.petak.forEach(m => { if (m.userData.pilih) m.material.opacity = denyut; });
    this.label.forEach(b => { b.position.y = b.userData.y + (b.userData.pilih && !d ? Math.sin(w * 5) * 0.1 : 0); }); (this.tanda || []).forEach(b => { b.position.y = b.userData.y + (d ? 0 : Math.sin(w * (b.userData.awas ? 7 : 2.4)) * (b.userData.awas ? 0.13 : 0.05)); });
    if (this.angkot || this.tramco) { if (!this.tramco) this.adegan.add(this.tramco = this.gambarDiri('kota', 'tramco', 2)); const p = this.angkot; this.tramco.visible = !!p; if (p) { this.tramco.position.set(p.g.position.x + 0.12, 0.05, p.g.position.z + 0.12); this.tramco.scale.x = p.kanan ? -2 : 2; p.badan.position.y = p.dasar + 1.1; } }
    this.sorot.panah.position.y = 0.72 + (d ? 0 : Math.sin(w * 5) * 0.12);
    this.apungan = this.apungan.filter(({ b, n, mulai, besar }) => { const t = (w - mulai) / 1.5; if (t >= 1) { this.lepas(b); return false; } b.visible = t >= 0; if (t < 0) return true; const u = Math.min(1, t * 7) - 1, k = this.diam ? besar : besar * (1 + 2.7 * u ** 3 + 1.7 * u ** 2); b.scale.set(k, k / 2, 1); const p = this.pion[n].g.position; b.position.set(p.x, 2.75 + t * 1.3, p.z); b.material.opacity = Math.min(1, (1 - t) * 3); return true; });
    // Benda di petak: mengambang pelan, dan berputar gembira saat disinggahi.
    this.benda.forEach(({ m, y, besar, fase, girang }) => { if (d) return; const u = girang == null ? 1 : Math.min(1, (w - girang) / 0.9), k = 1 + Math.sin(u * Math.PI) * 0.22; m.position.y = y + Math.sin(w * 1.8 + fase) * 0.06 + Math.sin(u * Math.PI) * 0.75; m.scale.set(besar * k * Math.cos(u * Math.PI * 2 + Math.PI * 0) || 0.01, besar * TEGAK * k, 1); });
    this.warga.forEach(({ badan, fase }) => { badan.position.y = d ? 0 : Math.max(0, Math.sin(w * 2.2 + fase)) * 0.05; badan.rotation.z = d ? 0 : Math.sin(w * 1.1 + fase) * 0.05; });
    this.perahu.forEach(({ m, x, z, lama, fase }) => { const t = (d ? 0 : w) / lama + fase; m.position.set(x + Math.sin(t) * 1.6, -1.9 + Math.sin(t * 5) * 0.05, z - Math.sin(t) * 1.6); m.rotation.z = Math.sin(t * 5) * 0.05; m.scale.x = Math.cos(t) > 0 ? -3.6 : 3.6; });
    this.balon.forEach(({ m, x, y, fase }) => { const t = (d ? 0 : w) * 0.35 + fase; m.position.x = x + Math.sin(t) * 0.7; m.position.y = y + Math.sin(t * 1.7) * 0.35; });
    this.burung.forEach(({ g, s, i }) => { const t = (d ? 0 : w) * 0.16 + (i < 4 ? i * 0.09 : 3 + i * 0.11), r = 6.2 + (i % 3) * 0.7; g.position.set(Math.cos(t) * r - 6.5, 4.6 + (i % 4) * 0.35 + Math.sin(t * 3 + i) * 0.3, Math.sin(t) * r - 6.5); g.rotation.y = -t - Math.PI; const k = d ? 0.2 : Math.sin(w * 9 + i * 1.3) * 0.55; s[0].rotation.z = k; s[1].rotation.z = -k; });
    if (this.sinar) this.sinar.rotation.y = d ? 0.8 : w * 0.55;
    if (this.P.lampu) { const p = this.pion.find(q => q.giliran); if (p) this.u.uLampu.value[0].set(p.g.position.x, 1.5, p.g.position.z, 1.1); }
  }

  // Tokoh menapak di petak baru.
  mendarat(p) {
    const [x, z] = p.ke, benda = this.benda.find(q => q.petak === p.petak); this.efek.jejak(x, z, this.warna[this.pion.indexOf(p)]);
    if (benda) benda.girang = this.waktu; if (p.petak === 0) this.efek.mulai(benda.m.position.x, benda.m.position.z);
  }
  gambar() {
    const basi = this.pantulan.basi && !Object.values(this.rumah).some(r => r.bangun) && !this.pohon?.gerak;
    this.bayangBidak?.gambar(this.r); this.r.render(this.adegan, this.kamera); if (basi) { this.pantulan.gambar(this.r, this.adegan, this.u, this.arah); return true; }
  }

  jalankan() {
    let lalu = performance.now(), hitung = 0, rangka = 0;
    const putar = (kini) => {
      this.rangka = requestAnimationFrame(putar);
      const gerakCepat = this.pion.some(p => p.mulai != null && this.waktu - p.mulai < 0.6) || this.efek.sibuk || (this.dadu && this.waktu - this.dadu.mulai < 2.2) || this.ditarik || this.dizum || this.tujuKini?.distanceTo(this.tuju) > 0.02;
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
  pulang(zum) { this.geser.set(0, 0, 0); if (zum) this.zum = 1; }
  perbesar(kali) { this.zum = Math.min(2.4, Math.max(0.4, this.zum * kali)); return this.zum; }
  // Tokoh di titik layar itu: nomor pemain, 'duktur', atau -1.
  tokohDi(px, py) {
    const ke = (q, y) => { const v = new Vector3(q.x, y, q.z).project(this.kamera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; };
    let hasil = -1, dekat = Infinity;
    [...this.pion, this.duktur].forEach((p, n) => {
      if (!p?.g.visible) return; const [x, bawah] = ke(p.g.position, 0), [, atas] = ke(p.g.position, p.tinggi), t = bawah - atas, r = Math.max(t * 0.4, 18), jauh = Math.abs(px - x);
      if (jauh < r && py < bawah + t * 0.1 && py > atas - 6 && jauh < dekat) { dekat = jauh; hasil = p === this.duktur ? 'duktur' : n; }
    });
    return hasil;
  }

  tutup() {
    this.ditutup = true;
    cancelAnimationFrame(this.rangka); this.buang.forEach(x => x.dispose()); this.adegan.traverse(o => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
    this.r.dispose(); this.r.forceContextLoss();
  }
}
