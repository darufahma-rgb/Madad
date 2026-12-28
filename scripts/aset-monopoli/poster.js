/* Gambar sampul Talqeeh Boardgame: pasar malam di dekat Al-Azhar, dan gerobak kusyari yang isinya dadu dikerubungi pemainnya.
   Karakter, rumah, dan dadunya sama dengan di permainan. Cahaya hangatnya dari gerobak, sisanya biru malam.
   Dibuka lewat poster.html selagi cetak.mjs jalan: menyimpan sampul-lebar.webp dan sampul-tegak.webp. ?lihat  hanya melihat. */
import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, Fog, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { pasangCahaya } from '/src/monopoli-3d.js';
import { Rakit, dadu3d } from '/src/monopoli-mainan.js';
import '/src/monopoli-kairo.js';
import { Bidak, muatModel } from '/src/monopoli-tokoh3d.js';
import { MUKA } from '/src/monopoli-wajah.js';
import { lapis } from '/src/monopoli-kilau.js';
import { RUPA } from '/src/monopoli-tekstur.js';

const { PI, sin, cos } = Math, kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const acak = (i, k = 0) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const alfa = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
const muat = async (alamat) => { const x = new Image(); x.src = alamat; await x.decode(); return x; };
const teks3d = (c) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; return t; };

const HIJAU = '#0f8a5f', TUA = '#0b4a38', EMAS = '#ffc531', KRIM = '#fff1d6', KAYU = '#8a5a30', KAYU2 = '#b0743c', LAMPU = '#ffd45e', HANGAT = '#ff9a3c';
// Udara malamnya. Lantainya diterangi `kartun` waktu kena bulan dan waktu teduh.
const P = { lampu: true, kartun: { terang: '#7fb6c4', teduh: '#2d6a80', kuat: 0.78 }, matahari: ['#cfe8f2', 1.1], langit: ['#9fd3d8', '#17403f', 0.8], lingkungan: 0.2, tepi: ['#8fe6e0', 0.6] };

/* ── Gerobaknya ── Mukanya ke +z, kakinya di y = 0. */
const MEJA = 1.72;
const gerobak = (r) => {
  r.kotak(5, MEJA - 0.4, 1.7, HIJAU, 0, 0.32, 0.5, 0.12).kotak(5.4, 0.16, 2.1, '#ffe2a8', 0, MEJA - 0.14, 0.5, 0.05).kotak(5.1, 0.14, 1.8, EMAS, 0, 0.32, 0.5, 0.05);
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.96; r.kotak(0.82, 0.86, 0.08, TUA, x, 0.58, 1.34, 0.06); for (const a of [0, PI / 4]) r.pasang(new BoxGeometry(0.4, 0.4, 0.07).rotateZ(a), EMAS, x, 1.01, 1.4); r.pasang(new CylinderGeometry(0.1, 0.1, 0.1, 16).rotateX(PI / 2), '#e2483a', x, 1.01, 1.42); }
  for (const x of [-1.75, 1.75]) { r.pasang(new CylinderGeometry(0.66, 0.66, 0.2, 32).rotateX(PI / 2), '#e2483a', x, 0.66, 1.56).pasang(new CylinderGeometry(0.5, 0.5, 0.22, 32).rotateX(PI / 2), KRIM, x, 0.66, 1.56); for (let i = 0; i < 4; i++) r.pasang(new BoxGeometry(1.06, 0.1, 0.24).rotateZ(i * PI / 4), '#e2483a', x, 0.66, 1.56); r.pasang(new CylinderGeometry(0.15, 0.15, 0.32, 16).rotateX(PI / 2), EMAS, x, 0.66, 1.56); }
  for (const x of [-2.4, 2.4]) for (const z of [1.3, -0.95]) r.tabung(0.07, 0.08, 3.5, KAYU2, x, MEJA, z, 12).bola(0.13, EMAS, x, MEJA + 0.1, z);
  // Dinding belakangnya menyala dari dalam, dengan rak toples.
  r.kotak(4.9, 3.5, 0.14, '#e2843a', 0, MEJA - 0.1, -1.05, 0.04); for (const y of [2.05, 2.95]) { r.kotak(4.5, 0.1, 0.42, KAYU, 0, MEJA + y, -0.8, 0.02); for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.5, w = ['#e2483a', '#ffd04a', '#22b378', '#fff1d6', '#2f86d1'][(i * 2 + (y > 2.5 ? 1 : 0)) % 5]; r.tabung(0.15, 0.17, 0.4, w, x, MEJA + y + 0.1, -0.78, 14).tabung(0.12, 0.12, 0.08, KAYU2, x, MEJA + y + 0.5, -0.78, 12); } }
  // Tenda belang dengan rumbai bundar, dan lampu kecil di pinggirnya.
  r.pakai(RUPA.TENDA, () => { for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.54, w = i % 2 ? KRIM : '#e2483a'; r.pasang(new RoundedBoxGeometry(0.545, 0.1, 3.3, 2, 0.04).rotateX(0.24), w, x, 5.42, 0.55).pasang(new CylinderGeometry(0.27, 0.27, 0.08, 20, 1, false, PI / 2, PI).rotateX(-PI / 2).scale(1, 1.25, 1), w, x, 5.0, 2.16); } });
  for (let i = 0; i < 12; i++) r.pasang(new SphereGeometry(0.1, 14, 10), LAMPU, (i - 5.5) * 0.52, 4.6 - 0.1 * sin(i * PI / 2.2) ** 2, 2.24, r.nyala);
  for (const x of [-2.55, 2.55]) { r.tabung(0.015, 0.015, 0.4, TUA, x, 4.3, 2, 5).pasang(new CylinderGeometry(0.24, 0.15, 0.5, 6), '#ffb84a', x, 4.02, 2, r.nyala).tabung(0.05, 0.27, 0.22, EMAS, x, 4.26, 2, 6).tabung(0.17, 0.12, 0.1, EMAS, x, 3.7, 2, 6); }
  // Panci kuningan besar, tumpukan mangkuk, dan toples di meja.
  r.tabung(0.8, 0.56, 0.86, EMAS, -0.95, MEJA + 0.02, 0.72, 36).tabung(0.86, 0.86, 0.09, '#ffe08a', -0.95, MEJA + 0.86, 0.72, 36).tabung(0.76, 0.76, 0.02, '#ffb84a', -0.95, MEJA + 0.9, 0.72, 36); for (let i = 0; i < 5; i++) r.tabung(0.34, 0.2, 0.15, i % 2 ? KRIM : '#22b378', 1.95, MEJA + 0.02 + i * 0.1, 0.95, 24); r.tabung(0.18, 0.2, 0.52, '#e2483a', 1.35, MEJA + 0.02, 1.1, 16).tabung(0.08, 0.15, 0.16, KRIM, 1.35, MEJA + 0.54, 1.1, 12);
  r.kotak(4.3, 1.02, 0.2, TUA, 0, 5.72, 1.0, 0.1).kotak(4.5, 1.2, 0.12, '#e9a63a', 0, 5.63, 0.95, 0.12);
};
const papanNama = () => { const c = kanvas(1290, 300), g = c.getContext('2d'); g.fillStyle = TUA; g.fillRect(0, 0, 1290, 300); g.fillStyle = '#ffe9b0'; g.font = '700 176px "Lalezar", "Rubik"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText('كشري الزهر', 645, 158); for (const x of [120, 1170]) for (const a of [0, PI / 4]) { g.save(); g.translate(x, 150); g.rotate(a); g.fillStyle = EMAS; g.fillRect(-38, -38, 76, 76); g.restore(); } return c; };
// Batu paving pasar tua: baris berselang, nadanya tidak sama.
const paving = () => { const c = kanvas(1024, 1024), g = c.getContext('2d'); g.fillStyle = '#80664c'; g.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const n = acak(i & 3, j), x = (i + (j % 2) * 0.5) * 256; g.fillStyle = `hsl(${30 + n * 8} ${34 + n * 12}% ${58 + n * 13}%)`; g.beginPath(); g.roundRect(x + 5, j * 128 + 5, 246, 118, 14); g.fill(); g.globalAlpha = 0.16; g.fillStyle = '#fff3d8'; g.fillRect(x + 16, j * 128 + 9, 220, 6); g.globalAlpha = 1; } const t = teks3d(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(26, 26); return t; };
const bulatan = () => { const c = kanvas(128, 128), g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.5, 'rgba(255,255,255,.6)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); return new CanvasTexture(c); };

// Kota di belakangnya: [bangunan, x, z, putar, besar, ...isian].
const KOTA = [
  ['azhar', -2.5, -30, 0.12, 0.8], ['rumahTua', -10.6, -9, 0.7, 1, 3.4, 2, '#e8b878', '#e0527f', 0], ['rumahTua', -15.4, -13.5, 0.5, 1, 3.6, 3, '#d99868', '#2f86d1', 1], ['rumahTua', -20, -8, 0.8, 1.05, 3.4, 3, '#f0cf95', '#17a06b', 2], ['rumahTua', 9.6, -9.5, -0.5, 1, 3.6, 2, '#e8b878', '#17a06b', 1], ['rumahTua', 13.6, -5, -0.9, 1.05, 3.4, 3, '#d99868', '#f0a81c', 2], ['rumahTua', 17, -12, -0.5, 1.1, 3.4, 3, '#f0cf95', '#e0527f', 0],
  ['gerobak', -7.2, -6.6, 0.5, 1.25, '#2f86d1'], ['ahwah', -2.6, -9.5, 0.2, 1], ['ahwah', -11.4, -3.6, 0.4, 1, '#d9432f'], ['roti', 7.6, -4.4, -0.5, 1.1], ['kurmaRimbun', -5.4, -14, 0.4, 1.2, 1], ['kurmaRimbun', 5.8, -12, 1.3, 1.25, 2], ['untaian', -5.5, -3.4, 0.1, 1, 11, 6.2], ['untaian', -4, -10, -0.1, 1, 12, 6.2], ['lampu', -4.4, -5, 0, 1.6], ['lampu', -13, -6, 0, 1.6], ['lampu', 7, -1.6, 0, 1.6],
];
const GERAI = { x: 2.35, z: -0.6, putar: -0.34 };

/* ── Pemainnya ── `arah`: 0 menghadap kamera, positif menghadap ke kanan. `gelap`: yang di depan dan jauh dari lampunya. */
const RAMAI = [
  { nama: 'maba-putra', x: -1.0, z: 3.5, arah: 0.95, laku: 'syukur', saat: 1, muka: 'berbinar', besar: 0.92, condong: -0.1 },
  { nama: 'thalib-putri', x: -3.15, z: 1.7, arah: 0.95, laku: 'tepuk', saat: 0.65, muka: 'senang' }, { nama: 'azhariy-putra', x: -4.55, z: 0.1, arah: 0.9, laku: 'mikir', saat: 1.2, muka: 'mikir', besar: 1.12 },
  { nama: 'bahits-putri', x: -2.5, z: -1.5, arah: 1.0, laku: 'lambai', saat: 0.7, muka: 'senang', besar: 1.02 }, { nama: 'syaikh-putra', x: -4.1, z: -3.2, arah: 0.7, laku: 'diam', saat: 0.5, muka: 'senang', besar: 1.1 },
];
const PENJUAL = [{ nama: 'mulazim-putra', x: -0.15, z: -0.35, y: 0.72, arah: -0.35, laku: 'tunjuk', saat: 0.8, muka: 'senang' }, { nama: 'azhariy-putri', x: 1.5, z: -0.45, y: 0.66, arah: -0.25, laku: 'kepal', saat: 0.42, muka: 'berbinar', besar: 0.95 }];
export const BENTUK = {
  tegak: { w: 1080, h: 1350, kam: { fov: 38, dari: [-0.6, 5.1, 20.2], ke: [-0.45, 4.05, 0] }, judul: { x: 528, y: 250, lebar: [880, 760], miring: -0.075 }, kaki: { x: 60, y: 1290, px: 30 },
    depan: [{ nama: 'maba-putri', x: 1.35, z: 6.9, arah: -0.15, laku: 'kaget', saat: 0.55, muka: 'kaget', gelap: 0.95 }, { nama: 'bahits-putra', x: -4.0, z: 6.6, arah: 1.25, laku: 'tunjuk', saat: 0.8, muka: 'senang', gelap: 0.55 }, { nama: 'mulazim-putri', x: 3.35, z: 4.9, arah: -1.2, laku: 'lambai', saat: 0.8, muka: 'senang', gelap: 0.7 }, { nama: 'thalib-putra', x: -2.15, z: 8.1, arah: 0.75, laku: 'tepuk', saat: 0.65, muka: 'senang', gelap: 0.7 }] },
  lebar: { w: 1600, h: 900, kam: { fov: 31, dari: [-3.2, 4.9, 20.5], ke: [-3.0, 3.35, 0] }, judul: { x: 520, y: 205, lebar: [760, 700], miring: -0.06 }, kaki: { x: 46, y: 850, px: 25 },
    depan: [{ nama: 'maba-putri', x: 1.95, z: 5.9, arah: -0.1, laku: 'kaget', saat: 0.55, muka: 'kaget', gelap: 0.8 }, { nama: 'bahits-putra', x: -5.4, z: 4.9, arah: 1.2, laku: 'tunjuk', saat: 0.8, muka: 'senang', gelap: 0.7 }, { nama: 'mulazim-putri', x: 4.25, z: 3.9, arah: -1.2, laku: 'lambai', saat: 0.8, muka: 'senang', gelap: 0.6 }, { nama: 'thalib-putra', x: -2.9, z: 5.2, arah: 0.9, laku: 'kepal', saat: 0.6, muka: 'berbinar', gelap: 0.85 }, { nama: 'syaikh-putri', x: -7.0, z: 2.2, arah: 0.9, laku: 'tepuk', saat: 0.7, muka: 'senang', gelap: 0.9 }] },
};
// Dadu yang melompat dari pancinya ke tangan pemain di depan: [x, y, z, besar, putaran].
const DADU = [[1.0, 4.0, 0.9, 0.44, [0.5, 0.3, 0.4]], [0.35, 4.75, 1.25, 0.5, [0.9, 0.5, 0.2]], [-0.45, 4.75, 1.8, 0.56, [0.3, 0.9, 0.5]], [0.05, 2.95, 4.15, 0.74, [0.42, 0.5, 0.22]], [1.75, 4.55, 0.7, 0.36, [1.2, 0.2, 0.7]]], ISI_PANCI = [[-1.25, 0.6], [-0.75, 0.5], [-0.95, 0.95], [-0.6, 0.95], [-1.3, 1]];

export const adegan = async (bentuk) => {
  const B = BENTUK[bentuk], { w: lebar, h: tinggi, kam } = B, w = lebar * 2, h = tinggi * 2;   // dua kali ukurannya, lalu dikecilkan supaya garisnya halus
  const el = kanvas(w, h), r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(w, h, false); const ad = new Scene(), c = new PerspectiveCamera(kam.fov, w / h, 1, 120), tajam = 16;
  const { m, kilau } = pasangCahaya(r, ad, P, 22, 4096, 2); m.position.set(-11, 17, -7); kilau.u.uSurya.value.copy(m.position).normalize(); kilau.cetakan = 0.024;
  const muka = kilau.buatBidang({ y: 0, jangkau: 22, px: 1024, licin: 0.22 }); kilau.terangi({ langit: '#bfe9ee', tanah: '#ffcf9a', nada: { gelap: [0.86, 1, 1.12], terang: [1.08, 1, 0.9], kontras: 0.24, jenuh: 0.24, sudut: 0, tinta: '#03202a' } }); ad.fog = new Fog('#5fb3a6', 23, 60);
  const bahan = kilau.bahan({ ukir: true, vertexColors: true, roughness: 0.7 }), nyala = kilau.bahanNyala({ vertexColors: true }), taruh = (g, b, bayang = true) => { const x = lapis(new Mesh(g, b)); x.castShadow = x.receiveShadow = bayang; ad.add(x); return x; };
  const tanah = lapis(new Mesh(new PlaneGeometry(150, 150).rotateX(-PI / 2), kilau.bahan({ map: paving(), roughness: 0.9 }))); tanah.position.y = -0.02; ad.add(tanah);
  const lantai = new Mesh(new PlaneGeometry(150, 150).rotateX(-PI / 2), kilau.bahanLantai(muka, { warna: '#04202e', pekat: 0.5 })); ad.add(lantai);
  const kota = new Rakit(true); for (const [jenis, x, z, putar, besar, ...isi] of KOTA) kota.di(x, 0, z, putar, besar, () => kota.bangun(jenis, ...isi)); taruh(kota.jadi(), bahan); taruh(kota.jadiNyala(), nyala, false);
  const G = new Group(); G.position.set(GERAI.x, 0, GERAI.z); G.rotation.y = GERAI.putar; ad.add(G); const gr = new Rakit(true); gerobak(gr); G.add(taruh(gr.jadi(), bahan), taruh(gr.jadiNyala(), nyala, false));
  const nama = lapis(new Mesh(new PlaneGeometry(4.1, 0.94), kilau.bahan({ map: teks3d(papanNama()), roughness: 0.6 }))); nama.position.set(0, 6.23, 1.112); G.add(nama);
  const gd = dadu3d(), panas = kilau.bahan({ ukir: true, vertexColors: true, roughness: 0.4, emissive: '#ff8a1e', emissiveIntensity: 0.3 }), titik = [];
  for (const [x, y, z, b, p] of DADU) { const q = taruh(gd, panas); q.position.set(x, y, z); q.rotation.set(...p); q.scale.setScalar(b); titik.push([q.position.clone(), b]); }
  ISI_PANCI.forEach(([x, z], i) => { const q = taruh(gd, panas); q.position.set(x, MEJA + 1.02, z); q.rotation.set(i, i * 0.7, i * 1.3); q.scale.setScalar(0.42); G.add(q); });
  const tx = bulatan();
  const orang = async (q, induk) => {
    const isi = await muatModel(q.nama), b = new Bidak(isi, { tajam, tegak: true, kilau }); b.g.position.set(q.x, q.y || 0, q.z); b.g.scale.setScalar(q.besar || 1); induk.add(b.g); b.main('diam', 0); if (q.laku !== 'diam') b.laku(q.laku, q.muka); for (let t = 0; t < q.saat; t += 1 / 60) b.gerak(1 / 60, {});
    b.hadap.rotation.y = q.arah; if (b.wajah) b.wajah.uWajah.value.set(MUKA[q.muka] || 0, 0, 0.5, 0); if (q.toleh) b.kepala.rotateY(q.toleh); if (q.condong) b.kepala.rotateX(q.condong); if (q.gelap) b.badan.traverse(o => { if (o.isMesh) o.material.color.set('#7fb0cc').lerp(new Color('#ffffff'), q.gelap).multiplyScalar(0.45 + q.gelap * 0.5); });
    // Bayangannya memanjang menjauhi gerobak.
    if (induk === ad) { const s = new Mesh(new PlaneGeometry(1, 1).rotateX(-PI / 2), new MeshBasicMaterial({ map: tx, color: '#04161f', transparent: true, opacity: 0.62, depthWrite: false })), dx = q.x - 1.9, dz = q.z - 0.9, a = Math.atan2(dx, dz); s.scale.set(1.7, 1, 3); s.rotation.y = a; s.position.set(q.x + sin(a) * 0.8, 0.02, q.z + cos(a) * 0.8); s.renderOrder = 1; ad.add(s); }
  };
  for (const q of [...RAMAI, ...B.depan]) await orang(q, ad); for (const q of PENJUAL) await orang(q, G);
  // Lampu gerobaknya, dan cahaya dadu di tangan pemain yang di depan.
  kilau.sinari(0, { x: 1.35, y: 3.5, z: 1.5 }, 15, new Color('#ff9440'), 2.6); kilau.sinari(1, { x: 0.05, y: 3, z: 4.3 }, 3.6, new Color('#ffc04a'), 2.4);
  c.position.set(...kam.dari); c.lookAt(...kam.ke); c.updateMatrixWorld(); kilau.u.uJam.value = 2; for (let i = 0; i < 2; i++) { r.shadowMap.needsUpdate = true; kilau.gambar(ad, c, 48); }
  const k = kanvas(lebar, tinggi), g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(el, 0, 0, lebar, tinggi); const layar = (v) => { const p = v.clone().project(c); return [(p.x + 1) / 2 * lebar, (1 - p.y) / 2 * tinggi]; }, satu = tinggi / (2 * Math.tan(kam.fov * PI / 360) * c.position.length());
  const hasil = { gambar: k, dadu: titik.map(([v, b]) => [...layar(v), b * satu]), gerai: layar(new Vector3(1.6, 3.4, 1)), cakrawala: layar(new Vector3(0, 0, -60))[1], satu }; r.dispose(); r.forceContextLoss(); return hasil;
};

/* ── Lukisan di atas dan di belakangnya ── */
const LANGIT = ['#06415c', '#0a6d80', '#2f9c98', '#8fc4a4'];
const langit = (g, w, h, y0) => {
  const u = g.createLinearGradient(0, 0, 0, y0 * 1.05); LANGIT.forEach((x, i) => u.addColorStop([0, 0.45, 0.82, 1][i], x)); g.fillStyle = u; g.fillRect(0, 0, w, h);
  // Awan besar yang samar, seperti sapuan kuas.
  for (const [x, y, b, a] of [[0.02, 0.62, 0.3, 0.16], [0.2, 0.8, 0.26, 0.14], [0.93, 0.5, 0.24, 0.13], [0.74, 0.74, 0.2, 0.1]]) { g.fillStyle = alfa('#5fc0bb', a); g.beginPath(); for (const [dx, dy, r] of [[-0.9, 0.2, 0.6], [-0.2, -0.15, 0.8], [0.6, 0.1, 0.65], [1.2, 0.35, 0.45]]) { g.moveTo(w * x + (dx + r) * b * h * 0.6, y0 * y + dy * b * h * 0.6); g.arc(w * x + dx * b * h * 0.6, y0 * y + dy * b * h * 0.6, r * b * h * 0.6, 0, 7); } g.fill(); }
  for (let i = 0; i < 120; i++) { g.globalAlpha = 0.25 + acak(i, 3) * 0.7; g.fillStyle = '#eafff8'; g.beginPath(); g.arc(acak(i) * w, acak(i, 1) * y0 * 0.85, 0.8 + acak(i, 2) ** 3 * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
};
const bintang = (g, x, y, r, putar) => { g.save(); g.translate(x, y); g.rotate(putar); g.fillStyle = '#fffdf2'; g.shadowColor = '#bff8ea'; g.shadowBlur = r; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, d = i % 2 ? r * 0.42 : r; g.lineTo(sin(a) * d, -cos(a) * d); } g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#fffdf2'; g.lineWidth = r * 0.3; g.stroke(); g.fill(); g.restore(); };

/* Judulnya: huruf putih gemuk yang tidak seragam, seperti digunting tangan, dan berpendar. Hurufnya digembungkan dengan garis bulat. */
const GEMUK = 0.085;
const susun = (g, teks, lebar) => { let px = 400, l; do { px -= 2; g.font = `400 ${px}px "Lilita One"`; l = [...teks].map(c => (c === '◆' ? px * 0.62 : g.measureText(c).width) + px * (GEMUK + 0.035)); } while (l.reduce((a, b) => a + b) > lebar); return { px, l, teks: [...teks], total: l.reduce((a, b) => a + b) }; };
const judul = (g, { x, y, lebar, miring }) => {
  const a = susun(g, 'TALQEEH', lebar[0]), b = susun(g, 'BOARD◆GAME', lebar[1]), warna = '#fffef6';
  const lukis = (B, y0, benih) => { let u = -B.total / 2; B.teks.forEach((c, i) => {
    const n = acak(i, benih), t = u + B.l[i] / 2; u += B.l[i]; g.save(); g.translate(t, y0 + (n - 0.5) * B.px * 0.07); g.rotate((acak(i, benih + 1) - 0.5) * 0.13); const s = 0.97 + acak(i, benih + 2) * 0.1; g.scale(s, s * (0.98 + n * 0.08));
    if (c === '◆') { g.translate(0, -B.px * 0.34); g.rotate(0.62); g.beginPath(); g.roundRect(-B.px * 0.23, -B.px * 0.23, B.px * 0.46, B.px * 0.46, B.px * 0.11); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const [p, q] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(p * B.px * 0.115, q * B.px * 0.115, B.px * 0.042, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    else { g.font = `400 ${B.px}px "Lilita One"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = B.px * GEMUK; g.strokeText(c, 0, 0); g.fillText(c, 0, 0); } g.restore();
  }); };
  const k = kanvas(g.canvas.width, g.canvas.height), q = k.getContext('2d'); g = q; q.translate(x, y); q.rotate(miring); q.fillStyle = q.strokeStyle = warna; lukis(a, 0, 11); lukis(b, b.px * 1.2, 23); return k;
};

// `polos`: tanpa logo dan kalimatnya, untuk halaman loading yang bawahnya berisi batang kemajuan.
export const poster = async (bentuk, polos) => {
  await Promise.all(['400 40px "Lilita One"', '800 40px "Rubik"', '700 40px "Lalezar"'].map(x => document.fonts.load(x, 'كشري Talqeeh'))); const B = BENTUK[bentuk], { w, h } = B, isi = await adegan(bentuk), k = kanvas(w, h), g = k.getContext('2d'); g.imageSmoothingQuality = 'high';
  const lingkar = (x, y, r, isian, cara) => { g.save(); g.globalCompositeOperation = cara; const s = g.createRadialGradient(x, y, 0, x, y, r); isian.forEach(([u, c]) => s.addColorStop(u, c)); g.fillStyle = s; g.fillRect(0, 0, w, h); g.restore(); };
  langit(g, w, h, isi.cakrawala); g.drawImage(isi.gambar, 0, 0); const [gx, gy] = isi.gerai;
  // Udara di sekitar gerobak ikut hangat; pinggir dan bagian depan tenggelam di biru malam.
  lingkar(gx, gy, h * 0.5, [[0, alfa('#ffb052', 0.42)], [0.35, alfa('#ff7f2e', 0.2)], [1, alfa('#ff7f2e', 0)]], 'screen');
  lingkar(gx - w * 0.04, gy + h * 0.02, Math.hypot(w, h) * 0.66, [[0, '#ffffff'], [0.42, '#ffffff'], [0.72, '#8fb6c4'], [1, '#2a5668']], 'multiply'); { const u = g.createLinearGradient(0, h * 0.74, 0, h); u.addColorStop(0, alfa('#03202e', 0)); u.addColorStop(1, alfa('#03202e', 0.86)); g.fillStyle = u; g.fillRect(0, 0, w, h); }
  for (const [x, y, s] of isi.dadu) lingkar(x, y, s * 2.1, [[0, alfa('#ffd76a', 0.5)], [0.4, alfa('#ff9c30', 0.22)], [1, alfa('#ff9c30', 0)]], 'screen');
  // Percikan yang naik dari pancinya.
  g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 46; i++) { const a = acak(i, 7) * 2 * PI, d = acak(i, 8) ** 0.7 * h * 0.3, r = 1.2 + acak(i, 9) ** 3 * 5; g.fillStyle = alfa(i % 3 ? '#ffd46a' : '#ff9a4a', 0.35 + acak(i, 10) * 0.6); g.beginPath(); g.arc(gx - w * 0.08 + cos(a) * d * 1.1, gy - h * 0.02 + sin(a) * d * 0.8, r, 0, 7); g.fill(); } g.restore();
  for (const [x, y, r, p] of [[0.065, 0.075, 17, 0.2], [0.94, 0.05, 12, -0.3], [0.885, 0.2, 8, 0.4], [0.04, 0.27, 8, -0.2]]) bintang(g, w * x, h * y, r * h / 1350 * (bentuk === 'lebar' ? 1.3 : 1), p);
  const j = judul(g, B.judul); g.save(); g.shadowColor = alfa('#7ff5dc', 0.9); g.shadowBlur = h * 0.03; g.drawImage(j, 0, 0); g.shadowColor = alfa('#d8fff4', 0.8); g.shadowBlur = h * 0.008; g.drawImage(j, 0, 0); g.restore();
  if (polos) return k;
  // Logonya polos, dan satu kalimat di sampingnya.
  const logo = await muat('/public/assets/talqeeh-logo.png'), H = B.kaki, t = H.px * 2.5, l = t * logo.width / logo.height; const lk = kanvas(logo.width, logo.height), lg = lk.getContext('2d'); lg.drawImage(logo, 0, 0); lg.globalCompositeOperation = 'source-in'; lg.fillStyle = '#fffef6'; lg.fillRect(0, 0, lk.width, lk.height); g.drawImage(lk, H.x, H.y - t * 0.62, l, t);
  g.fillStyle = '#fffef6'; g.font = `800 ${H.px}px "Rubik"`; g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillText('Lempar dadu, jawab soal, keliling Kairo', w - H.x, H.y); return k;
};

// Simpan ke public/assets/monopoli lewat cetak.mjs.
window.simpan = async (nama) => { const muat = nama === 'muat', bentuk = nama, c = await poster(muat ? 'lebar' : nama, muat), b = await new Promise(r => c.toBlob(r, 'image/webp', muat ? 0.8 : 0.86)), j = await fetch(`/__simpan?n=sampul-${bentuk}`, { method: 'POST', body: b }); if (!j.ok) throw new Error(`sampul-${bentuk}: ${j.status}`); return b.size; };
window.tunjuk = async (bentuk) => { const c = await poster(bentuk), i = new Image(); i.src = c.toDataURL('image/png'); await i.decode(); i.id = 'uji'; i.style.cssText = `position:fixed;left:0;top:0;margin:0;max-width:none;width:${c.width}px;height:${c.height}px;z-index:9`; document.getElementById('uji')?.remove(); document.body.append(i); };
Object.assign(window, { adegan, poster, BENTUK });
const kabar = document.getElementById('kabar'); if (!new URLSearchParams(location.search).has('lihat')) for (const b of [...Object.keys(BENTUK), 'muat']) { kabar.textContent = `Mencetak sampul-${b}`; await window.simpan(b); }
kabar.textContent = 'Siap';
