/* Papan 3D Talqeeh Boardgame. Dimuat hanya saat bermain (import() di monopoli-art.jsx), jadi three.js tidak membebani halaman
   lain. Papannya seperti satu set mainan di tengah kota yang hidup (monopoli-dunia.js): petak, rumah, dan bangunannya benda padat berwarna
   polos dari monopoli-mainan.js, karakternya bidak 3D (monopoli-tokoh3d.js). Kameranya tidak pernah berputar: selalu melihat dari
   pojok Mulai (+x, +z). Letak petaknya di monopoli-letak.js, warna dan cahaya tiap map di monopoli-peta.js, aura dan bayangan
   tokohnya di monopoli-aura.js, efek geraknya di monopoli-efek.js, bahan, bayangan, pantulan, dan pijarnya di monopoli-kilau.js. Satuan: satu petak lebarnya 2. Permukaan papannya di y = 0. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, BufferGeometry, Float32BufferAttribute, Mesh, Group,
  MeshBasicMaterial, PlaneGeometry, CylinderGeometry, CanvasTexture, Texture, Sprite, SpriteMaterial, Vector3,
  SRGBColorSpace, LinearMipmapLinearFilter, PCFShadowMap, DoubleSide, Raycaster, Plane, Vector2,
  LineSegments, ShaderMaterial, ConeGeometry, IcosahedronGeometry, NoToneMapping, InstancedMesh, Matrix4, Quaternion, Euler, PMREMGenerator, TorusGeometry,
} from 'three';
import { PenjagaMutu, rapatAwal, waktunya } from './monopoli-mutu.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { acak, letak3d, dalamPetak, petakDi3d, SISI, SUDUT_PEMAIN } from './monopoli-letak.js';
import { PETA, WARNA_KAWASAN, petaAda, petakPeta } from './monopoli-peta.js';
import { LEMBAR } from './monopoli-lembar.js';
import { BANGUN, Rakit, TINGGI_POHON, berupa, berwarna, gabung, gepok, lantaiRumah, pohonTalqeeh, rumahBelajar, TINGGI_LANTAI } from './monopoli-mainan.js';
import { rakitDadu } from './monopoli-muka-dadu.js';
import { daduDari } from './monopoli-isi-dadu.js';
import { tahapPohon, TAHAP_BUAH, DAYA_PENUH, padam, MARKAZ, biayaMampir } from './monopoli.js';
import { Efek } from './monopoli-efek.js';
import { Kilau, lapis } from './monopoli-kilau.js';
import { BayangBidak, SanggarAura, bayangGambar, bayangTokoh } from './monopoli-aura.js';
import { Kehidupan, LAMPU } from './monopoli-dunia.js';
import { RUPA } from './monopoli-tekstur.js';
import { GerakDadu, SISI_DADU, TITIK_HENTI, kakiDadu } from './monopoli-dadu.js';
import { alasPetak, BendaPetak, tumpukanKartu } from './monopoli-mini.js';
import { TINGGI_ALAS } from './monopoli-tempat.js';
import { bahanBangunan, pasangBangunan } from './monopoli-bangunan.js';
import { le } from './monopoli-uang.js';
import { Bioskop } from './monopoli-bioskop.js';

const HURUF = '"Rubik", system-ui, sans-serif', TEBAL = '"Lilita One", "Rubik", sans-serif';
const TINTA = '#07382a', KREM = '#fff6df', EMAS = '#ffc531';
const JEDA = Math.PI / 4;   // menghadap kamera
// Arah kamera tetap. Gambar yang berdiri tegak dipanjangkan `TEGAK` kali supaya dari arah itu terlihat seperti aslinya.
const ARAH = new Vector3(1, 1.3, 1).normalize(), TEGAK = 1 / Math.hypot(ARAH.x, ARAH.z);
const TEGAK_LURUS = new Vector3(0, 1, 0);
const PANDANG = 21, JAUH = Math.tan(Math.PI / 12) / Math.tan(PANDANG * Math.PI / 360);   // sudut pandang sempit supaya papannya tampak seperti mainan; JAUH: jaraknya dibanding sudut 30 derajat
const LANTAI = -1.15;

/* Cahaya satu set mainan, dipakai papan ini dan panggung di lobi (monopoli-pentas.js). `P`: satu map di PETA. `tingkat`: lihat Kilau. */
export const pasangCahaya = (r, adegan, P, jangkau, px, tingkat) => {
  const pm = new PMREMGenerator(r), ruang = new RoomEnvironment(), lingkung = pm.fromScene(ruang, 0.05); adegan.environment = lingkung.texture; adegan.environmentIntensity = P.lingkungan; pm.dispose(); ruang.dispose();
  const langit = new HemisphereLight(...P.langit), m = new DirectionalLight(...P.matahari); m.position.set(...MATAHARI); m.castShadow = true; m.shadow.mapSize.setScalar(px);
  Object.assign(m.shadow.camera, { left: -jangkau, right: jangkau, top: jangkau, bottom: -jangkau, near: 1, far: 60 }); m.shadow.radius = 5; m.shadow.bias = -0.0004; m.shadow.normalBias = 0.03; adegan.add(langit, m); [langit, m].forEach(x => x.layers.enableAll());   // semua lapis disinari sama, jadi shadernya cukup satu
  Object.assign(r, { toneMapping: NoToneMapping }); r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
  const kilau = new Kilau(r, { matahari: m, jangkau, tingkat, tepi: P.tepi, pijar: P.lampu ? 1.6 : 0.8, kartun: P.kartun }); return { m, lingkung, kilau };
};
const MATAHARI = [-9, 19, 10];
export const nyalaLampu = (P, kaki) => P.cahaya.lampu && { titik: LAMPU, kaki, warna: P.cahaya.lampu[0], kuat: P.cahaya.lampu[1], bola: 1.94 };

/* ── Gambar datar ── */
const kanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tekstur = (c) => { const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; x.minFilter = LinearMipmapLinearFilter; return x; };
const POJOK = ['#17a06b', '#2f86d1', '#e0527f', '#ef7a35'], KERTAS = '#fff9ec', KHUSUS = '#ffe3a1', ISTIMEWA = { kejutan: '#ffc9a0', kartu: '#b9ecc9', kitab: '#bfe0f7' };
const POHON = [-3.62, 3.62];   // pojok kiri tengah papan

/* Angka uang dengan LE kecil di belakangnya, sejajar di garis dasar dan bersama-sama di tengah `x`. Ukurannya turun sampai muat. */
const tulisUang = (g, angka, x, y, besar, lebar, isi) => {
  let z = besar, a, b; const huruf = (p) => { g.font = `800 ${p}px ${HURUF}`; };
  do { huruf(z); a = g.measureText(angka).width; huruf(z * 0.6); b = g.measureText('LE').width; z *= 0.96; } while (a + b + z * 0.17 > lebar); z /= 0.96;
  const kiri = x - (a + b + z * 0.16) / 2; g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = isi;
  huruf(z); g.fillText(angka, kiri, y + z * 0.35); huruf(z * 0.6); g.fillText('LE', kiri + a + z * 0.16, y + z * 0.35); g.restore();
};
// Muka papannya: nama permainan di tengah, dan 24 petak yang dibaca dari sisi masing-masing.
const gambarPapan = (N, t, peta, logo) => {
  const P = PETA[peta].papan, k = N / SISI, [c, g] = kanvas(N), m = (u) => (u + SISI / 2) * k;
  const bulat = (x, y, w, h, r, warna) => { g.fillStyle = warna; g.beginPath(); g.roundRect(x * k, y * k, w * k, h * k, Array.isArray(r) ? r.map(q => q * k) : r * k); g.fill(); };
  // Alas tengahnya berpola bintang segi delapan yang samar, dibingkai dua garis emas.
  g.save(); g.beginPath(); g.roundRect(m(-4.72), m(-4.72), 9.44 * k, 9.44 * k, 0.12 * k); g.clip(); g.strokeStyle = P.tulisan; g.lineWidth = 0.035 * k; g.globalAlpha = 0.13;
  for (let x = -5; x <= 5; x += 1.18) for (let y = -5; y <= 5; y += 1.18) for (const a of [0, Math.PI / 4]) { g.save(); g.translate(m(x + 0.28), m(y + 0.28)); g.rotate(a); g.strokeRect(-0.36 * k, -0.36 * k, 0.72 * k, 0.72 * k); g.restore(); }
  g.restore(); g.strokeStyle = EMAS; for (const [s, l] of [[4.7, 0.07], [4.5, 0.028]]) { g.lineWidth = l * k; g.beginPath(); g.roundRect(m(-s), m(-s), s * 2 * k, s * 2 * k, 0.16 * k); g.stroke(); }
  // Logo Talqeeh apa adanya, sewarna dan tanpa bingkai.
  if (logo) { const h = 6.5 * k, w = h * logo.width / logo.height, [l, x] = kanvas(Math.round(w), Math.round(h)); x.imageSmoothingQuality = 'high'; x.drawImage(logo, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = P.tulisan; x.fillRect(0, 0, w, h); g.save(); g.translate(m(0), m(0)); g.rotate(-JEDA); g.drawImage(l, -w / 2, -h * 0.58); g.restore(); }
  petakPeta(peta).forEach((p, i) => {
    const q = letak3d(i), W = (q.pojok ? 3 : 2) - 0.12, warna = WARNA_KAWASAN[p.kawasan], nama = t(p.nama), kata = nama.split(' ');
    g.save(); g.translate(m(q.x), m(q.z)); if (!q.pojok && q.samping) g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
    // Ukurannya diturunkan sampai muat di `lebar`.
    const tulis = (teks, y, besar, lebar, isi = TINTA, huruf = `800 # ${HURUF}`) => { let z = besar; do { g.font = huruf.replace('#', `${z * k}px`); z *= 0.96; } while (g.measureText(teks).width > lebar * k); g.fillStyle = isi; g.fillText(teks, 0, y * k); };
    if (q.pojok) { bulat(-W / 2 + 0.03, -W / 2 + 0.03, W - 0.06, W - 0.06, 0.16, POJOK[i / 6]); g.rotate(-JEDA); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(0, -0.55 * k, 1.02 * k, 0, 7); g.fill(); tulis(nama, 1.02, 0.54, 2, '#ffffff', `400 # ${TEBAL}`); }
    else if (warna) {
      bulat(-W / 2 + 0.03, -1.41, W - 0.06, 1.3, [0.13, 0.13, 0.05, 0.05], warna); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(0, -0.72 * k, 0.74 * k, 0.5 * k, 0, 0, 7); g.fill();
      if (kata.length > 1) { tulis(kata[0], 0.12, 0.35, 1.54); tulis(kata.slice(1).join(' '), 0.48, 0.35, 1.54); } else tulis(nama, 0.32, 0.41, 1.54);
      tulisUang(g, le(p.harga), 0, 1.05 * k, 0.48 * k, 1.68 * k, TINTA);
    } else { bulat(-W / 2 + 0.03, -1.41, W - 0.06, 2.82, 0.13, ISTIMEWA[p.jenis] || KHUSUS); g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.ellipse(0, -0.42 * k, 0.76 * k, 0.72 * k, 0, 0, 7); g.fill(); tulis(nama, 0.98, 0.44, 1.6); }
    g.restore();
  });
  return tekstur(c);
};

const gambarLabel = (teks, { latar = KREM, huruf = TINTA, polos, tepi = KREM } = {}) => {
  const [c, g] = kanvas(512, 256); g.scale(2, 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let z = 74; do { g.font = `400 ${z}px ${TEBAL}`; z -= 4; } while (g.measureText(teks).width > 200);
  if (!polos) { const w = Math.max(104, g.measureText(teks).width + 48); g.fillStyle = latar; g.beginPath(); g.roundRect(128 - w / 2, 14, w, 98, 49); g.fill(); } else { g.lineWidth = 16; g.strokeStyle = tepi; g.strokeText(teks, 128, 66); }
  g.fillStyle = huruf; g.fillText(teks, 128, 66); return tekstur(c);
};
// Biaya mampir di petak yang sudah ada rumahnya, menutup harga sewanya.
const gambarBiaya = (teks, warna) => { const [c, g] = kanvas(256, 72); g.fillStyle = warna; g.beginPath(); g.roundRect(0, 0, 256, 72, 26); g.fill(); tulisUang(g, teks, 128, 37, 58, 226, '#ffffff'); return tekstur(c); };
// Uang tiap pemain ditumpuk di sisi papan yang sejajar dengan panelnya: [x, z, putar].
const TEPI_UANG = { 'kiri-bawah': [0, 9.3, 0], 'kiri-atas': [-10, 0, Math.PI / 2], 'kanan-atas': [0, -10, 0], 'kanan-bawah': [9.3, 0, Math.PI / 2] };

const luwes = (a, b, laju, dt) => a + (b - a) * (1 - Math.exp(-laju * dt));
const gelapkan = (w, n = 0.5) => `#${new Color(w).multiplyScalar(n).getHexString()}`;
// Warna pemain sebagai alas tulisan putih: yang terang (putih, kuning) digelapkan sampai kontrasnya 4,5 banding 1.
const alasPutih = (w) => { const { r, g, b } = new Color(w); return gelapkan(w, Math.min(0.8, 0.18 / (0.2126 * r + 0.7152 * g + 0.0722 * b))); };
const SENANG = [['lompat', 'berbinar'], ['kepal', 'senang'], ['syukur', 'senang'], ['lompat', 'senang'], ['tepuk', 'berbinar']];   // gerakan pemain yang jawabannya benar
const SELA = { 1: [[0, 0.32]], 2: [[-0.46, 0.32], [0.46, 0.32]], 3: [[-0.52, 0], [0, 0.6], [0.52, 0]], 4: [[-0.5, -0.1], [0.5, -0.1], [-0.5, 0.7], [0.5, 0.7]] };

// Balon udara di sekeliling papan: [x, y, z, besar, warna].
const BALON = { gurun: [[-16.5, 4.6, -4.5, 0.86, '#e0527f'], [-19, 3.2, 13, 0.7, '#17a06b'], [11, 3.8, -18, 0.8, '#2f86d1']], kairo: [[-19.5, 3.4, 9.5, 0.72, '#ffbd1c'], [16.5, 3.6, -15.5, 0.72, '#e0527f']] };

// Besar bidak karakter di papan; auranya, alasnya, dan bayangannya ikut.
const BIDAK = 0.76;
export class Dunia {
  /* `gambar`: { tokoh: lembarnya, logo }. `tokoh`: nama gambar tiap pemain di lembar tokoh, atau kanvasnya untuk karakter buatan
     sendiri. `model`: bangunan 3D map itu (monopoli-bangunan.js). */
  constructor(el, { gambar, tokoh, warna, t = x => x, diam = false, peta, model = {} }) {
    this.peta = petaAda(peta); const P = this.P = PETA[this.peta]; this.malam = !!P.lampu;
    this.el = el; this.model = model; this.bahanRumah = {}; this.diam = diam; this.zum = 1; this.warna = warna; this.buang = []; this.waktu = 0;
    const r = this.r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: 'high-performance' }), besar = Math.min(window.innerWidth, window.innerHeight) > 600, kuat = besar || (navigator.deviceMemory || 8) >= 8;
    this.mutu = rapatAwal(window.devicePixelRatio, !besar, kuat); this.jaga = new PenjagaMutu({ tingkat: kuat ? 2 : 1, rapat: this.mutu, dasar: besar ? 1.25 : 1.75 });
    this.adegan = new Scene(); this.kamera = new PerspectiveCamera(PANDANG, 1, 5, 260);
    // HP mulai dari yang lebih ringan, kecuali memorinya besar (atau tidak disebut, seperti di iPhone).
    const { m, lingkung, kilau } = pasangCahaya(r, this.adegan, P, 24, besar ? 3072 : 2048, kuat ? 2 : 1); this.kilau = kilau; this.titik = besar ? 48 : 28; r.shadowMap.autoUpdate = false; this.buang.push(lingkung, m.shadow, kilau);
    kilau.terangi({ ...P.cahaya, lampu: nyalaLampu(P, LANTAI), lantai: LANTAI, atas: 7, papan: SISI / 2 + 0.38 });
    this.lantai = kilau.buatBidang({ y: LANTAI, jangkau: 24, px: besar ? 2048 : 1024, licin: P.licin[0], perlu: 2 }); this.muka = kilau.buatBidang({ y: 0, jangkau: 9, px: 1024, licin: P.licin[1] });
    this.bahan = kilau.bahan({ ukir: true, vertexColors: true, roughness: 0.72 }); this.nyala = kilau.bahanNyala({ vertexColors: true }); this.buang.push(this.bahan, this.nyala);
    const tajam = r.capabilities.getMaxAnisotropy(), keTekstur = (x) => { const q = x instanceof HTMLCanvasElement ? new CanvasTexture(x) : new Texture(x); q.colorSpace = SRGBColorSpace; q.minFilter = LinearMipmapLinearFilter; q.anisotropy = tajam; q.needsUpdate = true; this.buang.push(q); return q; }; this.keTekstur = keTekstur;
    this.rupa = { tokoh: this.bahanGambar(keTekstur(gambar.tokoh)) };
    this.efek = new Efek(this.adegan, diam); this.buang.push(this.efek); this.siluet = bayangTokoh(MATAHARI); this.bahanBayang = new MeshBasicMaterial({ map: this.siluet.map, color: P.bayang, transparent: true, opacity: 0.62, depthWrite: false }); this.buang.push(this.siluet.map, this.siluet.geo, this.bahanBayang);
    this.bangunKota(t, gambar.logo, Math.min(r.capabilities.maxTextureSize, besar ? 4096 : kuat ? 3072 : 2048));
    this.sorot = this.buatSorot(); this.uPx = { value: 1000 };
    this.rumah = {}; this.label = []; this.apungan = [];
    this.pion = tokoh.map((n, i) => this.buatTokoh('tokoh', n, 2.6, warna[i]));
    this.siapkanSerbuk(); this.siapkanUang(tokoh.length); [this.serbuk, this.sorot.panah, ...this.efek.pijar].forEach(x => lapis(x, true));
    this.tuju = new Vector3(); this.tujuKini = null; this.geser = new Vector3(); this.jarakKini = 0;
    this.arah = ARAH.clone();
    this.kanan = new Vector3(1, 0, -1).normalize(); this.naik = new Vector3().crossVectors(this.arah, this.kanan).normalize();
    r.shadowMap.needsUpdate = true;
  }

  jejaring(geo, bahan = this.bahan, bayang = true) { const m = new Mesh(geo, bahan); m.castShadow = m.receiveShadow = bayang; this.buang.push(geo); return lapis(m); }
  // Benda dari satu Rakit: badannya, dan jendela yang menyala.
  benda(rakit, bayang = true) { const g = new Group(), n = rakit.jadiNyala(); g.add(this.jejaring(rakit.jadi(), this.bahan, bayang)); if (n) g.add(this.jejaring(n, this.nyala, false)); return g; }
  // Bayangan lembut untuk benda yang bergerak; `r`: jari-jari bendanya.
  bayangan(r, x = 0, z = 0) { const m = new Mesh(this.siluet.geo, this.bahanBayang); m.scale.setScalar(r); m.position.set(x, 0.026, z); return m; }

  /* ── Gambar yang berdiri ── Untuk karakter buatan sendiri, dan karakter yang modelnya belum selesai dimuat. */
  bahanGambar(map) { const m = new MeshBasicMaterial({ map, color: this.malam ? '#c4d8cc' : '#ffffff', transparent: true, alphaTest: 0.25, side: DoubleSide }); this.buang.push(m); return m; }
  // Selembar persegi berkaki di titik (0, 0) dengan potongan gambar `kolom`, `baris` dari lembar `K` × `B`.
  potongan(K, B, kolom, baris) {
    const k = `${K}-${B}-${kolom}-${baris}`; this.potong ||= {}; if (this.potong[k]) return this.potong[k];
    const g = new PlaneGeometry(1, 1).translate(0, 0.5, 0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (kolom + uv.getX(i)) / K, 1 - (baris + 1 - uv.getY(i)) / B); this.buang.push(g); return (this.potong[k] = g);
  }
  gambarDiri(lembar, nama, besar, x = 0, y = 0, z = 0) {
    const { kolom, isi } = LEMBAR[lembar], n = Math.max(0, isi.indexOf(nama)), m = new Mesh(this.potongan(kolom, Math.ceil(isi.length / kolom), n % kolom, Math.floor(n / kolom)), this.rupa[lembar]);
    m.scale.set(besar, besar * TEGAK, 1); m.rotation.y = JEDA; m.position.set(x, y, z); m.renderOrder = 3; return m;
  }

  bangunKota(t, logo, N) {
    const a = this.adegan, P = this.P, W = P.papan;
    // Lantai cuma menerima bayangan dan pantulan; warnanya dari halamannya, jadi papannya menyatu dengan tampilannya.
    const lantai = this.jejaring(new PlaneGeometry(220, 220).rotateX(-Math.PI / 2), this.kilau.bahanLantai(this.lantai, { warna: P.bayang, pekat: P.pekat }), false); lantai.position.y = LANTAI; a.add(lantai);
    // Papan, alas tengah, dan petak yang timbul sedikit.
    const S = SISI + 0.76, kotak = (w, h, d, r, warna, x, y, z) => berwarna(new RoundedBoxGeometry(w, h, d, 3, r), warna).translate(x, y, z);
    const badan = this.jejaring(gabung([berupa(kotak(S, 1.05, S, 0.32, W.badan, 0, -0.625, 0), RUPA.KAYU), kotak(S + 0.07, 0.1, S + 0.07, 0.05, EMAS, 0, -0.36, 0), kotak(S + 0.05, 0.05, S + 0.05, 0.02, EMAS, 0, -0.92, 0), berupa(kotak(9.78, 0.3, 9.78, 0.12, W.tengah, 0, -0.15, 0), RUPA.TENDA), ...Array.from({ length: 24 }, (_, i) => { const q = letak3d(i), l = q.pojok ? 2.88 : 1.88; return kotak(q.samping && !q.pojok ? 2.88 : l, 0.3, q.samping && !q.pojok ? l : 2.88, 0.11, KERTAS, q.x, -0.15, q.z); })]), this.kilau.bahan({ ukir: true, teduh: this.muka, alas: true, tepi: 0.3, vertexColors: true, roughness: 0.6 })); badan.receiveShadow = false; this.buang.push(badan.material); a.add(badan);
    const map = gambarPapan(N, t, this.peta, logo); map.anisotropy = this.r.capabilities.getMaxAnisotropy(); const muka = this.jejaring(new PlaneGeometry(SISI, SISI).rotateX(-Math.PI / 2), this.kilau.bahan({ cetak: this.muka, teduh: this.muka, map, normalMap: this.kilau.timbul(map, Math.min(N, 2048), 1.1), transparent: true, depthWrite: false, roughness: 0.5 }), false); muka.position.y = 0.006; this.buang.push(map, muka.material); a.add(muka);
    a.add(this.benda(tumpukanKartu()), this.benda(alasPetak(petakPeta(this.peta)))); this.mini = new BendaPetak(petakPeta(this.peta), this.kilau, this.diam, { model: this.model, malam: this.malam, tajam: this.r.capabilities.getMaxAnisotropy() }); a.add(this.mini.m); this.buang.push(this.mini); this.kilasan = [];
    const kota = Kehidupan.kota(this.peta, this.malam, LANTAI, this.model), tajam = this.r.capabilities.getMaxAnisotropy(); a.add(this.benda(kota)); this.buang.push(...pasangBangunan(a, this.kilau, kota.foto, this.model, { malam: this.malam, tajam })); this.hidup = new Kehidupan({ adegan: a, kilau: this.kilau, bahan: this.bahan, nyala: this.nyala, peta: this.peta, P, lantai: LANTAI, diam: this.diam, ramai: this.titik > 40 ? 1 : 0.7, model: this.model, tajam }); this.buang.push(this.hidup);
    this.balon = (BALON[this.peta] || []).map(([x, y, z, b, w], i) => { const r = new Rakit(this.malam); BANGUN.balon(r, w); const m = this.benda(r, false); m.scale.setScalar(b); a.add(m); return { m, x, y, z, fase: i * 1.7 }; });
    if (P.hujan) this.turunkanHujan();
  }
  turunkanHujan() {
    const pos = [], ujung = []; for (let i = 0; i < 420; i++) { const q = [(acak(i, 5) - 0.5) * 40, acak(i, 6) * 15, (acak(i, 7) - 0.5) * 40]; pos.push(...q, ...q); ujung.push(0, 1); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('ujung', new Float32BufferAttribute(ujung, 1)); this.uJam = { value: 3 };
    const m = new LineSegments(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uJam: this.uJam }, vertexShader: 'attribute float ujung; varying float vU; uniform float uJam; void main() { float y = mod(position.y - uJam * 13.0, 15.0) - 1.0; vU = ujung; gl_Position = projectionMatrix * viewMatrix * vec4(position.x + y * 0.09 + ujung * 0.06, y + ujung * 0.7, position.z, 1.0); }', fragmentShader: 'varying float vU; void main() { gl_FragColor = vec4(0.9, 0.98, 1.0, 0.4 * (1.0 - vU)); }' }));
    m.frustumCulled = false; m.renderOrder = 3; this.buang.push(g, m.material); this.adegan.add(m);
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
    if (this.pohon) { this.adegan.remove(this.pohon.m); this.pohon.m.geometry.dispose(); }
    const m = new Mesh(pohonTalqeeh(tahap), this.bahan); m.castShadow = m.receiveShadow = true; m.position.set(POHON[0], 0, POHON[1]); m.rotation.y = -JEDA; this.adegan.add(lapis(m)); this.r.shadowMap.needsUpdate = true;
    this.pohon = { m, mulai: this.pohon ? this.waktu : -9 }; this.tinggiPohon = TINGGI_POHON[tahap];
  }
  siapkanSerbuk() {
    const g = new IcosahedronGeometry(0.05, 1), b = new MeshBasicMaterial({ color: '#ffc531' }); this.buang.push(g, b);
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
      const alas = new Mesh(this.geoAlas ||= new CylinderGeometry(0.72, 0.77, 0.18, 48), this.kilau.bahan({ color: warna, roughness: 0.4, rupa: RUPA.ALAM, kuatRupa: 0.6 })); alas.receiveShadow = true; lapis(alas);
      alas.position.y = 0.09; g.add(alas); badan.position.y = 0.18; this.buang.push(this.geoAlas, alas.material);
      // Lingkar di kaki tokoh yang kekuatannya siap dipakai.
      aura = new Mesh(this.geoAura ||= new PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: this.efek.tex, color: '#ffc531', transparent: true, depthWrite: false, toneMapped: false })); aura.position.y = 0.05; aura.renderOrder = 2; aura.visible = false; g.add(lapis(aura, true)); this.buang.push(this.geoAura, aura.material);
    }
    if (warna) g.scale.setScalar(BIDAK); this.adegan.add(g); return { g, badan, besar, tinggi: besar * TEGAK, dasar: badan.position.y, bayang, jari, aura, warna };
  }
  // Aura karakter pemain ke-`n` menurut tingkatnya ('B' sampai 'SS'), dan bayangan yang mengikuti gambarnya.
  pasangAura(n, tingkat) {
    if (!this.sanggar) { this.sanggar = new SanggarAura(this.uPx, this.diam, { uCara: this.kilau.u.uCara }); this.buang.push(this.sanggar); }
    const p = this.pion[n]; p.cahaya = this.sanggar.buat(tingkat); p.g.add(lapis(p.cahaya.g, true));
    const uv = p.badan.geometry.attributes.uv, x = [0, 1, 2, 3].map(i => uv.getX(i)), y = [0, 1, 2, 3].map(i => uv.getY(i)), kiri = Math.min(...x), bawah = Math.min(...y);
    p.g.remove(p.bayang); p.bayang = bayangGambar(MATAHARI, this.P.bayang, p.badan.material.map, [kiri, bawah, Math.max(...x) - kiri, Math.max(...y) - bawah], p.besar, p.tinggi); p.jari = 1; p.g.add(p.bayang); this.buang.push(p.bayang.geometry, p.bayang.material);
  }
  // Ganti gambar pemain ke-`n` dengan bidak 3D-nya (monopoli-tokoh3d.js) begitu modelnya selesai dimuat.
  pasangModel(n, Bidak, isi) {
    const p = this.pion[n], b = new Bidak(isi, { tajam: this.r.capabilities.getMaxAnisotropy(), diam: this.diam, kilau: this.kilau, cahaya: p.cahaya?.cahaya });
    p.g.remove(p.badan); b.g.position.y = p.dasar; p.g.add(b.g); this.buang.push(b); Object.assign(p, { model: b, badan: b.g, tinggi: b.tinggi, Bidak, isi });
    if (!this.bayangBidak) { this.bayangBidak = new BayangBidak(MATAHARI, this.P.bayang, this.mutu > 1 ? 256 : 192); this.buang.push(this.bayangBidak); }
    p.g.remove(p.bayang); p.g.add(...this.bayangBidak.tambah(p, b.g, 0.185, 0.71)); p.cahaya?.rebah(0.4); p.cahaya?.peluk(b.g);
  }

  buatSorot() {
    const g = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), [c, x] = kanvas(256);
    x.fillStyle = 'rgba(255,255,255,.34)'; x.beginPath(); x.roundRect(10, 10, 236, 236, 26); x.fill(); x.lineWidth = 18; x.strokeStyle = '#fff'; x.stroke();
    this.teksSorot = tekstur(c); this.geoPetak = g; const [e, b] = kanvas(256); b.lineWidth = 15; b.strokeStyle = '#fff'; b.beginPath(); b.roundRect(12, 12, 232, 232, 18); b.stroke(); this.teksBingkai = tekstur(e); this.buang.push(g, this.teksSorot, this.teksBingkai);
    const panah = this.jejaring(gabung([berwarna(new ConeGeometry(0.3, 0.42, 32).rotateX(Math.PI), EMAS).translate(0, 0.21, 0), berwarna(new CylinderGeometry(0.12, 0.12, 0.34, 24), EMAS).translate(0, 0.58, 0)]), this.bahan, false); panah.visible = false; this.adegan.add(panah);
    return { panah, petak: [] };
  }
  lapisPetak(i, warna, y, map, opacity = 1) {
    const q = letak3d(i), m = new Mesh(this.geoPetak, new MeshBasicMaterial({ color: warna, map, transparent: true, opacity, depthWrite: false }));
    m.scale.set(q.pojok || q.samping ? 2.96 : 1.96, 1, q.pojok || !q.samping ? 2.96 : 1.96); m.position.set(q.x, y, q.z); m.renderOrder = 1; this.adegan.add(m); return m;
  }
  lepas(m) { this.adegan.remove(m); m.material.dispose(); if (m.userData.map) m.userData.map.dispose(); }

  /* ── Dadu ── Dikocok dan jatuh di tengah papan (monopoli-dadu.js). Selama itu kameranya kembali ke seluruh papan. */
  // `kode`: dadu milik pemain yang melempar. Bentuknya dirakit sekali, waktu pertama kali dipakai.
  siapkanDadu(kode) {
    if (!this.dadu) { const pekat = this.bahanBayang.clone(); pekat.opacity = 0.9; this.buang.push(pekat); const buat = () => { const m = lapis(new Mesh(undefined, this.bahan)), n = lapis(new Mesh(undefined, this.nyala)), b = this.bayangan(1); b.material = pekat; m.add(n); m.visible = b.visible = false; this.adegan.add(m, b); return { m, n, b }; }; this.dadu = Object.assign(new GerakDadu(), { gambar: [buat(), buat()], bentuk: {} }); }
    const D = this.dadu; if (D.kode === kode) return D; D.kode = kode;
    const x = (D.bentuk[kode] ||= (() => { const x = rakitDadu(kode); this.buang.push(x.padat); if (x.nyala) this.buang.push(x.nyala); return x; })()); D.gambar.forEach(({ m, n }) => { m.geometry = x.padat; n.visible = !!x.nyala; if (x.nyala) n.geometry = x.nyala; }); return D;
  }
  kocok(mulai) { if (this.diam) return; const D = this.siapkanDadu(daduDari(this.keadaan?.s.pemain[this.keadaan.s.giliran])); if (mulai) { D.kocok(this.waktu); this.pion[this.keadaan?.s.giliran]?.model?.laku('tunjuk', 'senang'); } else D.berhenti(this.waktu); }
  lemparDadu(hasil, tunda, kode) { const D = this.siapkanDadu(kode); if (!D.aktif || D.lepas != null) this.pion[this.keadaan?.s.giliran]?.model?.laku('tunjuk', 'senang'); D.lempar(this.waktu, hasil, tunda); }
  gerakDadu(w) {
    const D = this.dadu; if (!D) return; const x = D.hitung(w, this.diam); D.gambar.forEach(({ m, b }) => { m.visible = b.visible = !!x; }); if (!x) return;
    const kembar = !!D.hasil && D.hasil[0] === D.hasil[1], gembira = kembar && x.umur > 0 && !this.diam ? 1 + Math.max(0, Math.sin(x.umur * 11)) * 0.13 * Math.max(0, 1 - x.umur) : 1, k = Math.max(0.001, x.besar * gembira), { arah, condong } = this.siluet;
    D.dadu.forEach(({ p, q, tinggi }, i) => {
      const { m, b } = D.gambar[i]; m.position.copy(p); m.position.y += kakiDadu(q) * (k - 1); m.quaternion.copy(q); m.scale.setScalar(SISI_DADU * k);
      b.scale.setScalar(1.95 * k * (1 + tinggi * 0.06)); b.position.set(p.x + arah.x * tinggi * condong * 0.6, 0.03, p.z + arah.z * tinggi * condong * 0.6);
    });
    x.tapak.forEach(i => { const d = D.dadu[i]; this.efek.tapakDadu(d.p.x, d.p.z, d.pantul === 1, D.kode); }); if (x.berhenti) this.efek.dadu(TITIK_HENTI.x, TITIK_HENTI.z, kembar, D.kode);
  }

  /* ── Tumpukan uang di pinggir papan ── */
  siapkanUang(n) { this.uangTepi = (SUDUT_PEMAIN[n] || []).map((p) => { const [x, z, putar] = TEPI_UANG[p]; return { x, z, putar, isi: -1 }; }); }
  aturUang(n, uang) {
    const T = this.uangTepi[n], isi = uang > 0 ? Math.min(24, Math.max(1, Math.round(uang / 2200))) : 0; if (!T || T.isi === isi) return; T.isi = isi; if (T.m) { this.adegan.remove(T.m); T.m.geometry.dispose(); T.m = null; } if (!isi) return;
    const k = []; for (let i = 0; i < isi; i++) for (const g of gepok(this.warna[n])) k.push(g.rotateY(Math.PI / 2 + (acak(i, 3) - 0.5) * 0.22).translate(((i % 4) - 1.5) * 0.66, 0.066 + Math.floor(i / 4) * 0.142, (acak(i, n) - 0.5) * 0.12));
    T.m = new Mesh(gabung(k), this.bahan); T.m.castShadow = T.m.receiveShadow = true; T.m.position.set(T.x, LANTAI, T.z); T.m.rotation.y = T.putar; this.adegan.add(lapis(T.m)); this.r.shadowMap.needsUpdate = true;
  }

  // Rumah belajar milik pemain ke-`p`. Bentuknya dibuang sendiri waktu rumahnya berubah.
  // Dengan modelnya: rumah di atas lantai-lantai tambahannya, dan markaz untuk tingkat terakhir.
  modelRumah(jenis, p, gelap) {
    const b = this.bahanRumah[`${jenis}-${p}-${gelap}`] ||= bahanBangunan(this.kilau, this.model[jenis], { malam: this.malam, cat: gelap ? '#7d8f88' : this.warna[p], gelap, tajam: this.r.capabilities.getMaxAnisotropy() }); if (!this.buang.includes(b)) this.buang.push(b);
    const m = new Mesh(this.model[jenis].besar, b); m.castShadow = m.receiveShadow = true; return m;
  }
  rumahBelajar({ p, lantai }, gelap) {
    const jenis = lantai === MARKAZ ? 'markaz' : 'rumah'; if (this.model[jenis]) { const g = new Group(), m = this.modelRumah(jenis, p, gelap), n = jenis === 'rumah' ? lantai - 1 : 0; if (n) { const r = lantaiRumah(this.warna[p], n, gelap, this.malam), x = r.jadiNyala(), d = new Mesh(r.jadi(), this.bahan); d.castShadow = d.receiveShadow = true; g.add(d); if (x) g.add(new Mesh(x, this.nyala)); m.position.y = n * TINGGI_LANTAI * 0.9; } g.add(m); return lapis(g); }
    const r = rumahBelajar(this.warna[p], lantai, gelap, this.malam), g = new Group(), n = r.jadiNyala(), m = new Mesh(r.jadi(), this.bahan); m.castShadow = m.receiveShadow = true; g.add(m); if (n) g.add(new Mesh(n, this.nyala)); return lapis(g);
  }

  // Nomor langkah di pinggir petak, tampil saat pemain mau melempar. `langkah`: { petak: nomor }.
  aturLangkah(langkah) {
    const kunci = JSON.stringify(langkah); if (kunci === this.kunciLangkah) return; this.kunciLangkah = kunci; this.angka ||= {}; Object.values(this.angka).forEach(b => { b.visible = false; });
    for (const [i, n] of Object.entries(langkah)) {
      const b = (this.angka[n] ||= this.tulisan(String(n), { polos: true, huruf: EMAS, tepi: TINTA }, 1.45)), q = letak3d(+i), [x, z] = dalamPetak(+i, 0, q.depan ? 1.96 : -1.96);
      b.visible = true; b.position.set(q.pojok ? q.x + Math.sign(q.x) * 1.7 : x, 0.2, q.pojok ? q.z + Math.sign(q.z) * 1.7 : z);
    }
  }

  /* Keadaan permainan → dunia. `awal`: tanpa animasi. */
  atur({ s, posisi, tuju = {}, pilih = -1, tanda = {}, langkah = {}, fokus = [], sisa, seluruh, kocokan, nonton }) {
    this.aturLangkah(langkah);
    const awal = !this.keadaan, lemparan = s.dadu ? `${s.ronde}-${s.giliran}-${s.ekstra}-${s.ulang || 0}-${s.dadu}` : ''; if (lemparan && lemparan !== this.lemparan && !awal && !s.jalan?.tramco) this.lemparDadu(s.dadu, kocokan, daduDari(s.pemain[s.giliran])); this.lemparan = lemparan; this.keadaan = { s, posisi, fokus, sisa: { atas: 0, bawah: 0, kiri: 0, kanan: 0, ...sisa }, seluruh };
    this.aturPohon(s, awal);
    // Rumah belajar.
    for (let i = 0; i < 24; i++) {
      const m = s.milik[i], gelap = m && padam(s, i), biaya = m ? biayaMampir(s, i) : 0, kunci = m ? `${m.p}-${m.lantai}-${gelap}-${biaya}` : '', ada = this.rumah[i]; if (petakPeta(this.peta)[i].kawasan && this.mini.atur(i, !m, awal)) this.r.shadowMap.needsUpdate = true;
      if ((ada?.kunci || '') === kunci) continue;
      if (ada) { this.adegan.remove(ada.m); ada.m.traverse(o => { if (o.geometry && !Object.values(this.model).some(x => x.besar === o.geometry)) o.geometry.dispose(); }); this.lepas(ada.lapis); this.lepas(ada.papan); delete this.rumah[i]; }
      if (m) {
        const q = letak3d(i), tinggi = m.lantai === MARKAZ, [x, z] = dalamPetak(i, 0, -0.76), g = this.rumahBelajar(m, gelap); g.children.forEach(o => o.scale.setScalar(0.9));
        g.position.set(x, TINGGI_ALAS, z); this.adegan.add(g); if (!awal && ada?.kunci.slice(0, 3) !== kunci.slice(0, 3)) { this.efek.bangun(x, z, this.warna[m.p]); this.pion[m.p].model?.laku(tinggi ? 'lompat' : 'kepal', tinggi ? 'berbinar' : 'senang'); if (tinggi) { this.efek.kembangApi(0.5, [x, z]); this.semua(m.p, 'kaget', 'kaget', 1); } this.hidup.sorak(tinggi ? 3.4 : 1.6); }
        const teks = gambarBiaya(le(biaya), gelap ? '#4f615a' : alasPutih(this.warna[m.p])), papan = new Mesh(this.geoPetak, new MeshBasicMaterial({ map: teks, transparent: true, depthWrite: false, toneMapped: false })), [px, pz] = dalamPetak(i, 0, 1.06);
        papan.scale.set(1.66, 1, 0.467); papan.position.set(px, 0.034, pz); papan.rotation.y = q.samping ? Math.PI / 2 : 0; papan.renderOrder = 2; papan.userData.map = teks; this.adegan.add(papan);
        this.rumah[i] = { kunci, m: g, papan, lapis: this.lapisPetak(i, gelap ? '#0b2a20' : this.warna[m.p], 0.02, gelap ? null : this.teksBingkai, gelap ? 0.5 : 1), mulai: awal || ada?.kunci.slice(0, 3) === kunci.slice(0, 3) ? -9 : this.waktu };
      }
      this.r.shadowMap.needsUpdate = true;
    }
    // Petak tujuan.
    const kunciTuju = JSON.stringify([tuju, pilih]);
    if (kunciTuju !== this.kunciTuju) {
      this.kunciTuju = kunciTuju; [...this.sorot.petak, ...this.label].forEach(m => this.lepas(m)); this.sorot.petak = []; this.label = [];
      for (const [i, teks] of Object.entries(tuju)) {
        const n = +i === pilih, q = letak3d(+i);
        const l = this.lapisPetak(+i, n ? EMAS : '#ffffff', 0.03, this.teksSorot, n ? 1 : 0.8); l.userData.pilih = n; if (n) lapis(l, true); this.sorot.petak.push(l);
        if (!teks) continue;
        const b = this.tulisan(teks, { latar: n ? EMAS : KREM }, (n ? 1.75 : 1.25) * (String(teks).endsWith(' LE') ? 1.2 : 1)); b.position.set(q.x, n ? 2.35 : 1.35, q.z); b.userData.y = b.position.y; b.userData.pilih = n; this.label.push(b);
      }
      this.sorot.panah.visible = pilih >= 0; if (pilih >= 0) { const q = letak3d(pilih); this.sorot.panah.position.set(q.x, 0.9, q.z); }
    }
    // Tanda yang menetap di atas petak: tinggal satu lagi menang, daurah, atau numpang gratis.
    const kunciTanda = JSON.stringify(tanda);
    if (kunciTanda !== this.kunciTanda) {
      this.kunciTanda = kunciTanda; (this.tanda || []).forEach(b => this.lepas(b));
      this.tanda = Object.entries(tanda).map(([i, x]) => { const q = letak3d(+i), b = this.tulisan(x.teks, { latar: x.latar, huruf: x.huruf }, 1.5); b.position.set(q.x, 0, q.z); b.userData.y = s.milik[i] ? 2.1 + s.milik[i].lantai * 0.4 : 1.35; if (x.naik) b.userData.y += 0.75; b.userData.awas = x.awas; return b; });
    }
    // Pion. Uang yang berubah baru diperlihatkan setelah tokohnya sampai.
    const berjalan = posisi[s.giliran] !== s.pemain[s.giliran].pos, tunda = berjalan || !!nonton, ubah = [], baruUndi = this.undi && !s.undi; this.undi = s.undi;   // tambahan bekal karena urutan jalan tidak perlu koin
    this.angkot = berjalan && s.jalan?.tramco ? this.pion[s.giliran] : null;
    this.pion.forEach((p, n) => {
      p.g.visible = !s.pemain[n].keluar; if (!p.g.visible) return;
      // Yang berbagi petak: yang sedang jalan berdiri paling depan, jadi tidak tertutup pemain lain. Di petak pojok semuanya di depan bendanya.
      const serumah = s.pemain.map((_, j) => j).filter(j => !s.pemain[j].keluar && posisi[j] === posisi[n]).sort((i, j) => (j === s.giliran) - (i === s.giliran)), tempat = SELA[serumah.length].map(([a, b]) => dalamPetak(posisi[n], a, b)).sort((i, j) => j[0] + j[1] - i[0] - i[1]);
      const maju = posisi[n] % 6 ? 0 : 0.36, [x, z] = tempat[serumah.indexOf(n)].map(u => u + maju), giliran = n === s.giliran;
      if (!p.ke) { p.ke = [x, z]; p.g.position.set(x, 0, z); } else if (p.ke[0] !== x || p.ke[1] !== z) {
        const pindah = p.petak !== posisi[n];
        Object.assign(p, { dari: [p.g.position.x, p.g.position.z], ke: [x, z], mulai: this.waktu, lompat: pindah ? 0.75 : 0.15 });
        if (pindah) { p.melangkah = true; p.kanan = x - z > p.dari[0] - p.dari[1]; p.arah = Math.atan2(x - p.dari[0], z - p.dari[1]); p.jalan = this.waktu; }
      }
      p.petak = posisi[n]; p.giliran = giliran;
      const { uang, jawab, benar } = s.pemain[n];
      if (p.jawab != null && jawab > p.jawab && benar === p.benar) { p.salah = this.waktu; this.efek.salah(...this.kepala(n)); p.model?.laku('sedih', 'sedih'); this.semua(n, 'garuk', 'mikir', 0.5); }
      if (p.benar != null && benar > p.benar) { p.senang = this.waktu; p.model?.laku(...SENANG[benar % SENANG.length]); this.semua(n, 'tepuk', 'senang', 0.6); this.hidup.sorak(1.8); const [hx, hz] = this.kepala(n); this.efek.pesta(hx, hz, this.warna[n], benar % 3 === 0 ? 46 : 26); }
      p.jawab = jawab; p.benar = benar; if (!tunda) this.aturUang(n, s.pemain[n].keluar ? 0 : uang);
      if (!tunda) { if (p.uang != null && uang !== p.uang && !baruUndi) ubah.push([n, uang - p.uang]); p.uang = uang; }
    });
    // Kekuatan yang baru aktif: tiang cahaya di kaki pemiliknya, sesudah tokohnya sampai.
    this.pion.forEach((p, n) => { p.siap = !s.pemain[n].keluar && (s.pemain[n].daya || 0) >= DAYA_PENUH; });
    if (!tunda) { for (const x of awal ? [] : (s.aktif || []).filter(q => q.n > (this.nAktif || 0))) this.efek.kekuatan(...this.kepala(x.siapa), this.warna[x.siapa]), this.pion[x.siapa].model?.laku('kepal', 'berbinar'); this.nAktif = s.nAktif || 0; }
    if (!tunda) { for (const x of awal ? [] : (s.nyala || []).filter(q => q.n > (this.nNyala || 0))) { const [x0, z0] = this.kepala(x.siapa); this.efek.pesta(x0, z0, '#b8f36b', 12); } this.nNyala = s.nNyala || 0; }   // liontin atau kartu simpanan yang terpakai
    this.aturKurung(s, awal, berjalan);
    // Koin terbang dari yang membayar ke yang menerima; kalau hanya satu pihak, dari langit atau ke petaknya.
    const keluar = ubah.find(u => u[1] < 0), masuk = ubah.find(u => u[1] > 0), jeda = 0.3;
    for (const [n, beda] of ubah) {
      const terima = beda > 0, banyak = Math.min(12, Math.max(3, Math.round(Math.abs(beda) / 700))), tangan = () => { const [x, z] = this.kepala(n); return [x, 1.35, z]; };
      this.apung(n, beda, jeda + (terima ? 0.6 : 0)); const o = this.pion[n].model; if (o && !awal && !(o.sisa > 0.4)) { if (terima) o.laku(beda >= 3000 ? 'syukur' : 'tepuk', 'senang'); else if (beda <= -2500 && masuk) o.laku('kaget', 'kaget'); else o.muka('kesal', 1.8); }
      if (terima && keluar) this.efek.koin(() => { const [x, z] = this.kepala(keluar[0]); return [x, 1.35, z]; }, tangan, banyak, jeda);
      else if (terima) this.efek.koin(() => { const [x, , z] = tangan(); return [x - 0.6, 4.6, z - 0.6]; }, tangan, banyak, jeda);
      else if (!masuk) { const q = letak3d(posisi[n]); this.efek.koin(tangan, [q.x, 0.15, q.z], banyak, jeda - 0.25); }
    }
  }
  /* Kurungan Syu'un: jatuh dari atas menutup pemain yang tertahan, dan terangkat waktu ia bebas. Ikut `p.g`, jadi besarnya sama dengan
     bidaknya. Tingginya sampai dada, jadi wajahnya tetap kelihatan, dan auranya padam selama ia tertahan. */
  aturKurung(s, awal, berjalan) {
    this.pion.forEach((p, n) => {
      const x = s.pemain[n], tahan = x.antre && !x.keluar && !(berjalan && n === s.giliran), k = p.kurung; if (tahan === !!k?.turun) return;
      if (!tahan) { k.turun = false; k.mulai = this.waktu; return; }
      if (k) this.lepasKurung(p); const t = p.tinggi * 0.56, r = new Rakit(), jeruji = '#2f5547';
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.436; r.tabung(0.055, 0.055, t, jeruji, Math.cos(a) * 0.84, 0, Math.sin(a) * 0.84, 7); }
      for (const [y, tebal, w] of [[0.05, 0.075, '#23463a'], [t * 0.52, 0.045, '#23463a'], [t, 0.085, EMAS]]) r.pasang(new TorusGeometry(0.84, tebal, 8, 34).rotateX(Math.PI / 2), w, 0, y, 0);
      r.di(0.6, t * 0.3, 0.6, Math.PI / 4, 1, () => r.kotak(0.3, 0.26, 0.12, EMAS, 0, 0, 0.05, 0.05).pasang(new TorusGeometry(0.09, 0.028, 6, 14, Math.PI), '#dfe8e4', 0, 0.26, 0.05).kotak(0.06, 0.1, 0.03, '#06231a', 0, 0.08, 0.12, 0.01));
      const g = new Group(), m = new Mesh(r.jadi(), this.bahan); m.castShadow = m.receiveShadow = true; g.add(m); lapis(g); g.position.y = awal || this.diam ? 0.18 : 6; p.g.add(g);
      p.kurung = { g, m, turun: true, mulai: awal || this.diam ? -9 : this.waktu + (n === s.giliran ? 0.1 : 0.45), mendarat: awal || this.diam };
    });
  }
  lepasKurung(p) { p.g.remove(p.kurung.g); p.kurung.m.geometry.dispose(); p.kurung = null; }
  gerakKurung(w) {
    for (const p of this.pion) {
      const k = p.kurung; if (!k) continue; const u = this.diam ? 1 : Math.max(0, Math.min(1, (w - k.mulai) / (k.turun ? 0.62 : 0.5)));
      if (!k.turun) { k.g.position.y = 0.18 + u * u * 5; if (u >= 1) this.lepasKurung(p); this.r.shadowMap.needsUpdate = true; continue; }
      k.g.visible = u > 0 || w >= k.mulai; const a = Math.min(1, u / 0.62), b = Math.max(0, (u - 0.62) / 0.38); k.g.position.y = 0.18 + (1 - a * a) * 4.6 + Math.sin(b * Math.PI) * 0.2;
      if (a >= 1 && !k.mendarat) { k.mendarat = true; this.efek.tapakDadu(p.g.position.x, p.g.position.z, true); p.model?.laku('kaget', 'kaget'); }
      if (u < 1 || !k.diam) { this.r.shadowMap.needsUpdate = true; k.diam = u >= 1; }
    }
  }
  // Pemain lain ikut bereaksi; `n` yang punya kejadian, `peluang` 0 sampai 1.
  semua(n, gerak, muka, peluang) { this.pion.forEach((p, i) => { if (i !== n && p.g.visible && p.model && !(p.model.sisa > 0) && acak(i, Math.round(this.waktu * 9)) < peluang) p.model.laku(gerak, muka); }); }
  tulisan(teks, gaya, besar) {
    const map = gambarLabel(teks, gaya), b = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false, fog: false })); b.scale.set(besar, besar / 2, 1); b.renderOrder = 5; b.userData.map = map; this.adegan.add(b); return b;
  }
  kepala(n) { const p = this.pion[n]; return p.ke || [p.g.position.x, p.g.position.z]; }
  apung(n, beda, jeda = 0) { const b = this.tulisan(`${beda > 0 ? '+' : '−'}${le(Math.abs(beda))} LE`, { polos: true, huruf: beda > 0 ? '#0c8a58' : '#d8402f' }, 2.9); b.visible = false; this.apungan.push({ b, n, mulai: this.waktu + (this.diam ? 0 : jeda), besar: b.scale.x }); }

  /* Adegan di tengah papan (monopoli-bioskop.js). `apa`: { tempat } atau { kejutan, pilih }. */
  adegkan(apa, siapa, selesai, bunyi) { (this.bioskop ||= new Bioskop(this)).putar(apa, siapa, selesai, bunyi); }
  lewatiAdegan() { this.bioskop?.akhiri(); }

  /* Emotikon: balon berisi wajah pemain ke-`n` di atas kepalanya, dan badannya ikut bergerak. `gambar`: kanvas wajahnya. */
  emot(n, gambar, muka, gerak) {
    const p = this.pion[n]; if (!p?.g.visible || this.ditutup) return; if (gerak) p.model?.laku(gerak, muka, 2.6); else p.model?.muka(muka, 2.6); this.apungan.forEach(x => { if (x.balon && x.n === n) x.mulai = -9; });
    const [c, g] = kanvas(256, 280); g.lineJoin = 'round'; for (const [isi, tebal] of [['rgba(3,40,29,.28)', 0], [this.warna[n], 20], ['#fffaf0', 0]]) { const y = tebal || isi === '#fffaf0' ? 0 : 7; g.beginPath(); g.arc(128, 122 + y, 100, 0.62 * Math.PI, 0.38 * Math.PI); g.lineTo(128, 256 + y); g.closePath(); g.fillStyle = isi; g.strokeStyle = isi; if (tebal) { g.lineWidth = tebal; g.stroke(); } g.fill(); }
    g.save(); g.beginPath(); g.arc(128, 122, 96, 0, 7); g.clip(); g.drawImage(gambar, 26, 24, 204, 204); g.restore();
    const map = tekstur(c), b = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false, fog: false })); b.center.set(0.5, 0.08); b.renderOrder = 7; b.visible = false; b.userData.map = map; this.adegan.add(b); this.apungan.push({ b, n, mulai: this.waktu, besar: 2.5, balon: true });
  }

  /* Kamera: jarak terkecil yang memuat semua titik fokus di ruang yang tidak tertutup panel. `ayun`: sejauh apa kameranya berayun
     pelan ke kiri dan kanan (radian), untuk latar pilihan map. */
  aturKamera(dt) {
    if (this.ayun) { const a = Math.sin(this.waktu * 0.24) * this.ayun; this.arah.copy(ARAH).applyAxisAngle(TEGAK_LURUS, a); this.kanan.set(1, 0, -1).normalize().applyAxisAngle(TEGAK_LURUS, a); this.naik.crossVectors(this.arah, this.kanan).normalize(); }
    const { fokus, sisa, seluruh } = this.keadaan, zum = this.dadu?.aktif ? 1 : this.zum, w = this.w, h = this.h, bebas = Math.max(140, h - sisa.atas - sisa.bawah);
    const titik = seluruh ? [[-8.7, 2.7, -8.7], [8.7, 0, -8.7], [8.7, -0.5, 8.7], [-8.7, 0, 8.7]].map(x => new Vector3(...x)) : fokus.flatMap(i => { const q = letak3d(i); return [new Vector3(q.x, 0, q.z), new Vector3(q.x, 2.7, q.z)]; });
    const tv = Math.tan(this.kamera.fov * Math.PI / 360), tx = tv * (w - sisa.kiri - sisa.kanan) / h, ty = tv * bebas / h, lega = seluruh ? 0.35 : 1.75, atas = seluruh ? 0.1 : 0.9;
    const cukup = (pusat, d) => { for (const p of titik) { const v = p.clone().sub(pusat), maju = v.dot(this.arah); d = Math.max(d, (Math.abs(v.dot(this.kanan)) + lega) / tx + maju, (Math.abs(v.dot(this.naik)) + atas) / ty + maju); } return d; };
    const tengah = new Vector3(); let d;
    if (seluruh) {
      // Sisi dekat tampak lebih besar daripada sisi jauh, jadi dicari titik tengah yang membuat papannya paling besar.
      const kunci = `${tx}|${ty}`; if (this.pas?.kunci !== kunci) { this.pas = { kunci, d: Infinity, c: 0 }; for (let c = -1; c <= 4; c += 0.25) { const x = cukup(new Vector3(c, 0, c), 10 * JAUH); if (x < this.pas.d) Object.assign(this.pas, { d: x, c }); } }
      d = this.pas.d; tengah.set(this.pas.c, 0, this.pas.c);
      if (zum > 1 && fokus.length) { const q = letak3d(fokus[0]); tengah.lerp(new Vector3(q.x, 0, q.z), Math.min(1, (zum - 1) / 0.7)); }
    } else { titik.forEach(p => tengah.add(p)); tengah.divideScalar(titik.length).lerp(new Vector3(), w > 760 ? 0.3 : 0.2); d = cukup(tengah, (w > 760 ? 17 : 14.5) * JAUH); }   // sedikit condong ke tengah papan
    // Zoom dari pemain. Makin jauh, makin ke tengah papan, jadi seluruh kotanya kelihatan.
    d = Math.min(Math.max(d, 58 * JAUH), Math.max(7 * JAUH, d / zum)); if (zum < 1) tengah.multiplyScalar(Math.max(0, 1 - (1 - zum) * 2));
    this.tuju.copy(tengah); if (!this.dadu?.aktif) this.tuju.add(this.geser);
    const geserY = (sisa.bawah - sisa.atas) / 2;
    if (!this.tujuKini || dt == null) { this.tujuKini = this.tuju.clone(); this.jarakKini = d; this.geserY = geserY; if (dt != null && !this.diam) { this.tujuKini.multiplyScalar(0.2); this.jarakKini = d * 1.9; this.masuk = this.waktu; } }
    // Papan dibuka dari jauh, lalu kameranya mendekat pelan.
    const pembuka = this.masuk != null && this.waktu - this.masuk < 2.2, laju = this.ditarik ? 30 : pembuka ? 2.1 : 4.2;
    for (const s of ['x', 'y', 'z']) this.tujuKini[s] = luwes(this.tujuKini[s], this.tuju[s], laju, dt || 0);
    this.jarakKini = luwes(this.jarakKini, d, pembuka ? 2.1 : this.ditarik ? 24 : 7, dt || 0); this.dizum = Math.abs(this.jarakKini - d) > 0.05; this.geserY = luwes(this.geserY, geserY, 6, dt || 0);
    this.kamera.position.copy(this.tujuKini).addScaledVector(this.arah, this.jarakKini); this.kamera.lookAt(this.tujuKini); this.kamera.position.addScaledVector(this.naik, this.efek.goyang);
    const geserX = (sisa.kanan - sisa.kiri) / 2; if (!this.bioskop?.kamera(this.kamera, this.tujuKini, w, h, geserX, this.geserY)) this.kamera.setViewOffset(w, h, geserX, this.geserY, w, h);
  }

  ukur(w, h, dpr = this.mutu) {
    if (!w || !h) return; this.w = w; this.h = h; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.kamera.aspect = w / h; this.kamera.updateProjectionMatrix(); this.uPx.value = h * dpr / (2 * Math.tan(this.kamera.fov * Math.PI / 360));
  }

  gerak(dt) {
    const w = (this.waktu += dt), d = this.diam; if (!d && this.uJam) this.uJam.value += dt;
    this.pion.forEach(p => {
      if (!p.ke) return;
      const t = p.mulai == null || d ? 1 : Math.min(1, (w - p.mulai) / 0.25);
      if (t >= 1 && p.melangkah) { p.melangkah = false; this.mendarat(p); }
      if (p.dari) p.g.position.set(p.dari[0] + (p.ke[0] - p.dari[0]) * t, 0, p.dari[1] + (p.ke[1] - p.dari[1]) * t);
      const lompat = t < 1 ? Math.sin(t * Math.PI) * p.lompat * (p.model ? 0.42 : 1) : 0, darat = t >= 1 && p.mulai != null ? Math.max(0, 1 - (w - p.mulai - 0.25) / 0.16) : 0;
      const napas = p.giliran && t >= 1 && !d && !p.model ? Math.abs(Math.sin(w * 3.2)) * 0.09 : 0, gepeng = d ? 0 : Math.sin(darat * Math.PI) * 0.14 - lompat * 0.09;
      p.badan.position.y = p.dasar + lompat + napas; if (p.model) p.badan.scale.set(1 + gepeng, 1 - gepeng, 1 + gepeng); else p.badan.scale.set(p.besar * (1 + gepeng), p.besar * TEGAK * (1 - gepeng), 1);
      if (p.model) { const melangkah = p !== this.angkot && p.jalan != null && w - p.jalan < 0.36, a = this.pion[this.keadaan.s.giliran]; p.model.gerak(dt, { melangkah, ke: p.arah, giliran: p.giliran && this.keadaan.s.fase === 'lempar', lihat: a === p || !a?.g.visible ? null : Math.atan2(a.g.position.x - p.g.position.x, a.g.position.z - p.g.position.z) }); }
      else { const miring = p.jalan != null && w - p.jalan < 0.36 ? (p.kanan ? -0.13 : 0.13) : p.giliran && !d ? Math.sin(w * 1.6) * 0.025 : 0; p.badan.rotation.z += d ? 0 : (miring - p.badan.rotation.z) * (1 - Math.exp(-14 * dt)); }
      p.bayang.scale.setScalar(p.jari * (1 + lompat * 0.25)); p.bayang.position.set(this.siluet.arah.x * lompat * this.siluet.condong, 0.026, this.siluet.arah.z * lompat * this.siluet.condong);
      const geleng = p.salah != null && w - p.salah < 0.5 && !d ? Math.sin((w - p.salah) * 38) * (0.5 - w + p.salah) * 0.26 : 0; p.badan.position.x = geleng; p.badan.position.z = -geleng;
      if (p.cahaya) p.cahaya.g.visible = !p.kurung?.turun; p.cahaya?.gerak(dt, { giliran: p.giliran, sorak: p.senang == null ? null : w - p.senang });
      p.aura.visible = !!p.siap && t >= 1; if (p.aura.visible) { p.aura.rotation.y = d ? 0 : w * 0.7; p.aura.scale.setScalar(d ? 1 : 1 + Math.sin(w * 3.4) * 0.07); p.aura.material.opacity = d ? 0.85 : 0.7 + Math.sin(w * 3.4) * 0.25; }
    });
    Object.values(this.rumah).forEach(r => { const t = d ? 1 : Math.min(1, (w - r.mulai) / 0.5), k = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1; r.m.scale.set(1, Math.max(0.02, k), 1); if (t < 1) r.bangun = true; else if (r.bangun) { r.bangun = false; this.r.shadowMap.needsUpdate = true; } });
    if (this.tahapBaru && w >= this.tahapBaru.saat) { this.tumbuhkan(this.tahapBaru.tahap); this.tahapBaru = null; }
    if (this.pohon) { const t = d ? 1 : Math.min(1, (w - this.pohon.mulai) / 0.7), k = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1; this.pohon.m.scale.set(0.9 + 0.1 * k, 0.5 + 0.5 * k, 0.9 + 0.1 * k); if (t < 1) this.pohon.gerak = true; else if (this.pohon.gerak) { this.pohon.gerak = false; this.r.shadowMap.needsUpdate = true; } }
    if (this.mini.gerak(w, dt)) this.r.shadowMap.needsUpdate = true;
    this.kilasan = this.kilasan.filter(x => { const u = (w - x.mulai) / 0.6; if (u >= 1) { this.lepas(x.m); return false; } x.m.material.opacity = 0.85 * (1 - u) ** 1.5; return true; });
    this.gerakSerbuk(d ? 2.4 : w); this.efek.gerak(w); this.gerakDadu(w); this.gerakKurung(w); this.gerakCahaya(w);
    const denyut = d ? 1 : 0.72 + 0.28 * Math.sin(w * 5);
    this.sorot.petak.forEach(m => { if (m.userData.pilih) m.material.opacity = denyut; });
    this.label.forEach(b => { b.position.y = b.userData.y + (b.userData.pilih && !d ? Math.sin(w * 5) * 0.1 : 0); }); (this.tanda || []).forEach(b => { b.position.y = b.userData.y + (d ? 0 : Math.sin(w * (b.userData.awas ? 7 : 2.4)) * (b.userData.awas ? 0.13 : 0.05)); });
    // Tramco yang mengantar pemain; tokohnya duduk di atapnya.
    if (this.angkot || this.tramco) { if (!this.tramco) { if (this.model.tramco) { this.tramco = lapis(new Mesh(this.model.tramco.besar, bahanBangunan(this.kilau, this.model.tramco))); this.buang.push(this.tramco.material); this.tramco.scale.setScalar(0.56); } else { const r = new Rakit(); BANGUN.tramco(r); this.tramco = this.benda(r, false); this.tramco.scale.setScalar(0.62); } this.adegan.add(this.tramco); } const p = this.angkot; this.tramco.visible = !!p; if (p) { this.tramco.position.set(p.g.position.x, 0.02, p.g.position.z); this.tramco.rotation.y = (p.arah ?? 0) - Math.PI / 2; p.badan.position.y = p.dasar + 0.9; } }
    this.sorot.panah.position.y = 0.72 + (d ? 0 : Math.sin(w * 5) * 0.12);
    this.apungan = this.apungan.filter(({ b, n, mulai, besar, balon }) => { const t = (w - mulai) / (balon ? 2.6 : 1.5); if (t >= 1) { this.lepas(b); return false; } b.visible = t >= 0; if (t < 0) return true; const u = Math.min(1, t * 7) - 1, k = this.diam ? besar : besar * (1 + 2.7 * u ** 3 + 1.7 * u ** 2); const p = this.pion[n].g.position;
      if (balon) { const g = d ? 0 : Math.sin(w * 9) * 0.05 * (1 - t), tutup = Math.min(1, (1 - t) * 9); b.scale.set(k * tutup * (1 + g), k * tutup * 1.094 * (1 - g), 1); b.position.set(p.x, 2.95 + (d ? 0 : Math.sin(w * 4.5) * 0.08), p.z); return true; }
      b.scale.set(k, k / 2, 1); b.position.set(p.x, 2.35 + t * 1.3, p.z); b.material.opacity = Math.min(1, (1 - t) * 3); return true; });
    this.bioskop?.gerak(dt); if (this.bioskop?.k > 0.25) { [...this.label, ...(this.tanda || []), ...this.apungan.map(x => x.b)].forEach(b => { b.visible = false; }); this.dadu?.gambar.forEach(({ m, b }) => { m.visible = b.visible = false; }); this.ditutupi = true; } else if (this.ditutupi) { this.ditutupi = false; [...this.label, ...(this.tanda || [])].forEach(b => { b.visible = true; }); }
    const pelaku = this.pion[this.keadaan.s.giliran]; this.hidup.gerak(w, [pelaku.g.position.x, pelaku.g.position.z]); if (!d) this.kilau.u.uJam.value = w;
    this.balon?.forEach(({ m, x, y, z, fase }) => { const t = (d ? 0 : w) * 0.35 + fase; m.position.set(x + Math.sin(t) * 0.7, y + Math.sin(t * 1.7) * 0.4, z); });
  }

  // Aura pemain yang jalan menerangi petak dan orang di sekitarnya; kejadian besar menyala sebentar.
  gerakCahaya(w) {
    const n = this.keadaan.s.giliran, p = this.pion[n], c = this.warnaSinar ||= this.warna.map(x => new Color(x)), k = this.efek.kilatan, letak = this.letakSinar ||= new Vector3();
    this.kilau.sinari(0, letak.copy(p.g.position).setY(0.9), 4.6, p.cahaya?.cahaya.uA1.value || c[n], (this.malam ? 0.85 : 0.42) * (this.diam ? 1 : 0.88 + 0.12 * Math.sin(w * 2.6)));
    const u = k ? (w - k.mulai) / k.lama : 1; this.kilau.sinari(1, k || letak, k?.jari || 1, k?.warna || c[n], u < 1 ? k.kuat * Math.min(1, u * 9) * (1 - u) ** 1.6 : 0);
  }

  // Tokoh menapak di petak baru.
  mendarat(p) {
    const [x, z] = p.ke, i = p.petak; this.mini.injak(i, p === this.angkot ? 0.4 : 1); if (!this.diam) { const m = this.lapisPetak(i, this.warna[this.pion.indexOf(p)], 0.028, this.teksSorot, 0.85); this.kilasan.push({ m, mulai: this.waktu }); }
    this.efek.jejak(x, z, this.warna[this.pion.indexOf(p)]); if (p.petak === 0) { this.efek.mulai(x, z); p.model?.muka('senang', 1.6); }
  }
  gambar(urut) { this.bayangBidak?.gambar(this.r); this.kilau.gambar(this.adegan, this.kamera, this.titik, urut); }

  // `tampil`: dipanggil sekali sesudah papannya benar-benar tergambar. Gambar pertamanya lama karena shadernya baru disusun.
  jalankan(tampil) {
    let lalu = performance.now();
    const putar = (kini) => {
      this.rangka = requestAnimationFrame(putar);
      const gerakCepat = this.pion.some(p => p.mulai != null && this.waktu - p.mulai < 0.6) || this.efek.sibuk || this.dadu?.aktif || this.bioskop?.kini || this.bioskop?.k > 0 || this.ditarik || this.dizum || this.tujuKini?.distanceTo(this.tuju) > 0.02;
      if (document.hidden || !waktunya(kini - lalu, gerakCepat)) return;   // saat tenang cukup 30 gambar per detik, hemat baterai
      const dt = Math.min(1, (kini - lalu) / 1000); lalu = kini;
      if (!this.keadaan || !this.w) return;
      this.gerak(dt); this.aturKamera(dt); this.gambar(this.urut = (this.urut || 0) + 1);
      if (tampil && this.urut > 1) { tampil(); tampil = null; }
      // Perangkat yang tersendat: lihat monopoli-mutu.js.
      if (gerakCepat && this.jaga.catat(dt)) { this.kilau.tingkat = this.jaga.tingkat; if (this.jaga.rapat !== this.mutu) { this.mutu = this.jaga.rapat; this.ukur(this.w, this.h); } }
    };
    this.rangka = requestAnimationFrame(putar);
  }
  // Gambar diam, dipakai untuk gambar pembuka halaman.
  potret(w, h) { this.ukur(w, h, 1); this.gerak(0.016); this.aturKamera(null); this.r.shadowMap.needsUpdate = true; this.gambar(); return this.el; }

  // Titik layar → titik di permukaan papan.
  keLantai(px, py) { const s = new Raycaster(), p = new Vector3(); s.setFromCamera(new Vector2(px / this.w * 2 - 1, 1 - py / this.h * 2), this.kamera); return s.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), p); }
  petakDi(px, py) { const p = this.keLantai(px, py); return p ? petakDi3d(p.x, p.z) : -1; }
  tarik(x0, y0, x1, y1) { const a = this.keLantai(x0, y0), b = this.keLantai(x1, y1); if (a && b) { this.geser.add(a.sub(b)); this.geser.clampLength(0, 12); } }
  pulang(zum) { this.geser.set(0, 0, 0); if (zum) this.zum = 1; }
  perbesar(kali) { this.zum = Math.min(2.4, Math.max(0.4, this.zum * kali)); return this.zum; }
  // Tokoh di titik layar itu: nomor pemain, atau -1.
  tokohDi(px, py) {
    const ke = (q, y) => { const v = new Vector3(q.x, y, q.z).project(this.kamera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; };
    let hasil = -1, dekat = Infinity;
    this.pion.forEach((p, n) => {
      if (!p?.g.visible) return; const [x, bawah] = ke(p.g.position, 0), [, atas] = ke(p.g.position, p.tinggi * BIDAK), t = bawah - atas, r = Math.max(t * 0.4, 18), jauh = Math.abs(px - x);
      if (jauh < r && py < bawah + t * 0.1 && py > atas - 6 && jauh < dekat) { dekat = jauh; hasil = n; }
    });
    return hasil;
  }

  tutup() {
    this.ditutup = true; if (this.bioskop?.kini) { this.bioskop.kini.selesai = null; this.bioskop.buang(); }
    cancelAnimationFrame(this.rangka); this.buang.forEach(x => x.dispose()); this.adegan.traverse(o => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
    this.r.dispose(); this.r.forceContextLoss();
  }
}
