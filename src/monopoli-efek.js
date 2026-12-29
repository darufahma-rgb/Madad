/* Efek gerak di papan 3D Talqeeh Boardgame: lingkar di kaki tiap langkah, koin yang berpindah tangan, debu saat rumah belajar
   berdiri, semburan emas di petak Mulai, tiang cahaya saat kekuatan karakter aktif, dan kembang api saat Pohon Talqeeh berbuah.
   Dipakai monopoli-3d.js.
   Semua butirnya digambar dalam tiga kali gambar saja (butir, koin, bintang), dan letaknya dihitung dari waktu. */
import { BoxGeometry, InstancedMesh, IcosahedronGeometry, CylinderGeometry, PlaneGeometry, MeshBasicMaterial, Mesh, CanvasTexture, SRGBColorSpace, Float32BufferAttribute, AdditiveBlending, DoubleSide, Matrix4, Vector3, Quaternion, Euler, Color } from 'three';
import { acak } from './monopoli-letak.js';

const BUTIR = 320, KOIN = 40, BINTANG = 10, KERTAS = 120;
const EMAS = ['#ffc531', '#ffd76b', '#ffb21a'], PESTA = ['#ffc531', '#2fc98a', '#fff6df', '#ef7a35', '#e0527f', '#4aa8ea'], DEBU = ['#fff6df', '#f8e2b4', '#ffffff'];
/* Efek mendarat tiap dadu (monopoli-isi-dadu.js), `e` = Efek. `tapak`: warna debu waktu menyentuh papan. `lingkar`: warna lingkarnya. */
const LANGIT = ['#ffe27a', '#fff6df', '#ffd24a'];
const DARAT = {
  talqeeh: { lingkar: '#ffc531', gaya: (e, x, z) => e.sembur(x, 1.2, z, { n: 26, warna: ['#ffc531', '#2fc98a', '#ffd76b'], laju: 8.5, atas: 3.6, besar: 2.5, umur: 0.9 }) },
  kayu: { tapak: ['#c0803f', '#e2a55a', '#f8e2b4'], lingkar: '#e2a55a', gaya: (e, x, z) => e.tebar(x, 0.9, z, 34, ['#8d5427', '#c0803f', '#e2a55a', '#6b3b18'], { laju: 9, atas: 5.4, besar: 1.9 }) },
  syai: { tapak: ['#ffd9a8', '#ffffff'], lingkar: '#f7a548', gaya: (e, x, z) => { for (let i = 0; i < 14; i++) e.nanti(i * 0.06, () => { const a = i * 2.4, r = 1.4 + (i % 3) * 0.7; e.sembur(x + Math.cos(a) * r, 1.9 + (i % 4) * 0.3, z + Math.sin(a) * r, { n: 4, warna: ['#ffffff', '#fff1de', '#f7e8d6'], laju: 0.5, atas: 2.1, berat: 0.6, besar: 4.4, umur: 1.25 }); }); } },
  kertas: { lingkar: '#7db4f2', gaya: (e, x, z) => e.tebar(x, 1.1, z, 26, ['#ffffff', '#fbfaf3', '#dcebfb', '#ffe680'], { laju: 8, atas: 6, besar: 3.6 }) },
  batu: { tapak: ['#eec06a', '#d7a262', '#f8e2b4'], lingkar: '#eec06a', gaya: (e, x, z) => { e.sembur(x, 0.2, z, { n: 60, warna: ['#eec06a', '#d7a262', '#f8e2b4', '#c58f3d'], laju: 11, atas: 2.2, berat: -3.4, besar: 3, umur: 1.05 }); e.getar = e.w; } },
  marmer: { tapak: ['#ffffff', '#dff3e6'], lingkar: '#17a06b', gaya: (e, x, z) => { [['#ffc531', 3.4], ['#2fc98a', 4.6], ['#ffffff', 5.8]].forEach(([w, ke], i) => e.nanti(0.1 * i, () => e.cincin(x, z, w, { dari: 1, ke, lama: 0.95, kuat: 1, y: 0.05 + i * 0.01 }))); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; e.nanti(0.16, () => e.sembur(x + Math.cos(a) * 3.3, 0.2, z + Math.sin(a) * 3.3, { n: 5, warna: ['#ffffff', '#ffc531', '#2fc98a'], laju: 0.7, atas: 3.6, besar: 2.2, umur: 0.85 })); } } },
  lampu: { lingkar: '#ffd24a', cahaya: '#ffb347', gaya: (e, x, z) => { e.sembur(x, 1.6, z, { n: 52, warna: ['#ee6a5a', '#54cf9b', '#ffd65a', '#58b4ee'], laju: 8.5, atas: 1.6, berat: -1.2, besar: 3.3, umur: 1.25, bulat: true }); e.nanti(0.18, () => e.cincin(x, z, '#ee6a5a', { dari: 1, ke: 5, lama: 0.75 })); e.nanti(0.32, () => e.cincin(x, z, '#58b4ee', { dari: 1, ke: 5.6, lama: 0.75 })); } },
  kristal: { tapak: ['#8fdcf5', '#ffffff'], lingkar: '#58c6f0', gaya: (e, x, z) => { e.sembur(x, 0.3, z, { n: 56, warna: ['#58c6f0', '#8fdcf5', '#ffffff', '#2f9fd0'], laju: 8, atas: 7, berat: -13, besar: 2.7, umur: 1.05 }); [0.12, 0.28].forEach((j, i) => e.nanti(j, () => e.cincin(x, z, '#8fdcf5', { dari: 1, ke: 4.4 + i * 1.2, lama: 0.85 }))); } },
  kuningan: { lingkar: '#ffc531', cahaya: '#ffc93a', gaya: (e, x, z) => { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 3.6 + (i % 3) * 0.8; e.koin([x, 1.3, z], [x + Math.cos(a) * r, 0.12, z + Math.sin(a) * r], 1, i * 0.018); } } },
  langit: { tapak: ['#9db8ff', '#ffffff'], lingkar: '#7f9bff', cahaya: '#8aa6ff', gaya: (e, x, z) => { for (let k = 0; k < 5; k++) for (let i = 0; i < 10; i++) e.nanti(k * 0.15 + i * 0.026, () => { const u = i / 9, a = k * 1.26 + 0.6; e.sembur(x + Math.cos(a) * (3.2 - u) - (1 - u) * 1.6, 5.4 - u * 5.2, z + Math.sin(a) * (3.2 - u) - (1 - u) * 1.6, { n: u === 1 ? 14 : 3, warna: LANGIT, laju: u === 1 ? 3.6 : 0.2, atas: u === 1 ? 2.4 : 0.1, berat: -0.8, besar: u === 1 ? 2.4 : 1.4 + u * 1.9, umur: 0.6 }); }); } },
};
export const DADU_BEREFEK = Object.keys(DARAT);

// Sisi atas paling terang supaya butirnya kelihatan bulat.
const berteduh = (g) => { const n = g.attributes.normal, w = []; for (let i = 0; i < n.count; i++) { const t = 0.86 + n.getY(i) * 0.14; w.push(t, t, t); } g.setAttribute('color', new Float32BufferAttribute(w, 3)); return g; };
const gambarCincin = () => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
  g.lineWidth = 20; g.strokeStyle = '#fff'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
};

export class Efek {
  constructor(adegan, diam) {
    this.diam = diam; this.w = 0; this.no = 0; this.butir = []; this.kertas = []; this.koinan = []; this.antre = []; this.getar = 0;
    this.m = new Matrix4(); this.p = new Vector3(); this.q = new Quaternion(); this.k = new Vector3(); this.e = new Euler();
    const tex = gambarCincin(), geo = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.buang = [tex, geo]; this.tex = tex;
    const banyak = (g, n, w) => { const b = new MeshBasicMaterial({ vertexColors: true, color: w }), m = new InstancedMesh(berteduh(g), b, n); m.frustumCulled = false; m.count = 0; m.visible = false; adegan.add(m); this.buang.push(g, b, m); return m; };
    this.mB = banyak(new IcosahedronGeometry(0.062, 1), BUTIR, '#ffffff'); this.mK = banyak(new CylinderGeometry(0.17, 0.17, 0.05, 24), KOIN, '#ffc93a');
    this.mP = banyak(new BoxGeometry(0.17, 0.012, 0.11), KERTAS, '#ffffff'); for (let i = 0; i < KERTAS; i++) this.mP.setColorAt(i, new Color('#ffffff'));
    for (let i = 0; i < BUTIR; i++) this.mB.setColorAt(i, new Color('#ffffff'));
    this.bintang = Array.from({ length: BINTANG }, () => { const b = new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), m = new Mesh(geo, b); m.visible = false; m.renderOrder = 2; adegan.add(m); this.buang.push(b); return { m, mulai: -9, lama: 1, dari: 0, ke: 1, kuat: 1 }; });
    // Tiang cahaya: terang di kaki, habis di atas.
    const tiang = new CylinderGeometry(0.8, 0.95, 4.2, 40, 6, true).translate(0, 2.1, 0), y = tiang.attributes.position, w = []; for (let i = 0; i < y.count; i++) { const k = (1 - y.getY(i) / 4.2) ** 2.4; w.push(k, k, k); }
    tiang.setAttribute('color', new Float32BufferAttribute(w, 3)); const bahan = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false, fog: false });
    this.tiang = new Mesh(tiang, bahan); this.tiang.visible = false; this.tiang.renderOrder = 4; this.tiangMulai = -9; adegan.add(this.tiang); this.buang.push(tiang, bahan);
  }
  get pijar() { return [this.mK, this.tiang, ...this.bintang.map(b => b.m)]; }   // yang ikut berpijar
  get sibuk() { return this.tiang.visible || this.butir.length > 0 || this.kertas.length > 0 || this.koinan.length > 0 || this.antre.length > 0; }
  r() { return acak(++this.no, 11); }
  nanti(jeda, kerja) { if (!this.diam) this.antre.push({ saat: this.w + jeda, kerja }); }

  sembur(x, y, z, { n, warna, laju = 1.6, atas = 1.8, berat = -5.2, besar = 1, umur = 0.8, bulat }) {
    if (this.diam) return;
    for (let i = 0; i < n; i++) {
      const s = this.r() * Math.PI * 2, t = bulat ? Math.acos(2 * this.r() - 1) : 0, u = laju * (0.55 + this.r() * 0.65);
      this.butir.push({ mulai: this.w, umur: umur * (0.7 + this.r() * 0.5), p: [x, y, z], v: bulat ? [Math.sin(t) * Math.cos(s) * u, Math.cos(t) * u + atas, Math.sin(t) * Math.sin(s) * u] : [Math.cos(s) * u, atas * (0.5 + this.r() * 0.7), Math.sin(s) * u], berat, besar: besar * (0.6 + this.r() * 0.7), putar: this.r() * 9, warna: new Color(warna[Math.floor(this.r() * warna.length)]) });
    }
    if (this.butir.length > BUTIR) this.butir.splice(0, this.butir.length - BUTIR);
  }
  cincin(x, z, warna, { dari = 0.4, ke = 1.6, lama = 0.5, kuat = 0.9, y = 0.045 } = {}) {
    if (this.diam) return;
    const b = this.bintang.reduce((a, c) => (c.mulai < a.mulai ? c : a)); Object.assign(b, { mulai: this.w, lama, dari, ke, kuat }); b.m.position.set(x, y, z); b.m.material.color.set(warna);
  }

  // Cahaya sekejap yang menerangi sekitarnya (Dunia.gerakCahaya).
  kilat(x, y, z, warna, { kuat = 0.9, lama = 0.7, jari = 6.5 } = {}) { if (!this.diam) this.kilatan = { x, y, z, warna: new Color(warna), kuat, lama, jari, mulai: this.w }; }

  // Kertas warna-warni: melesat ke atas, lalu turun pelan sambil berputar.
  tebar(x, y, z, n, warna, { laju = 1.7, atas = 5.2, besar = 1 } = {}) {
    if (this.diam) return;
    for (let i = 0; i < n; i++) { const s = this.r() * Math.PI * 2, u = laju * (0.3 + this.r()); this.kertas.push({ mulai: this.w + this.r() * 0.08, umur: 1.9 + this.r() * 0.9, p: [x, y, z], v: [Math.cos(s) * u, atas * (0.65 + this.r() * 0.55), Math.sin(s) * u], besar: besar * (0.75 + this.r() * 0.6), putar: this.r() * 9, warna: new Color(warna[Math.floor(this.r() * warna.length)]) }); }
    if (this.kertas.length > KERTAS) this.kertas.splice(0, this.kertas.length - KERTAS);
  }

  /* ── Kejadian ── */
  // Jawaban benar.
  pesta(x, z, warna, n = 26) { this.kilat(x, 1.8, z, '#ffd24a'); this.tebar(x, 1.6, z, n, PESTA); this.cincin(x, z, '#ffc531', { dari: 0.6, ke: 2.7, lama: 0.6 }); this.nanti(0.12, () => this.cincin(x, z, warna, { dari: 0.6, ke: 3.4, lama: 0.75 })); this.sembur(x, 1.5, z, { n: 14, warna: EMAS, laju: 1.9, atas: 2.2, besar: 1, umur: 0.8 }); }
  // Dadu menyentuh papan, `keras` di pantulan pertama; lalu keduanya berhenti di tengah papan.
  tapakDadu(x, z, keras, kode) { this.cincin(x, z, '#fff6df', keras ? { dari: 0.9, ke: 2.5, lama: 0.42, kuat: 0.85 } : { dari: 0.8, ke: 1.7, lama: 0.3, kuat: 0.5 }); this.sembur(x, 0.12, z, { n: keras ? 16 : 6, warna: DARAT[kode]?.tapak || DEBU, laju: keras ? 3 : 1.8, atas: keras ? 1.5 : 0.8, besar: keras ? 1.3 : 0.9, umur: 0.5 }); if (keras && !this.diam) this.getar = this.w; }
  dadu(x, z, kembar, kode) { const D = DARAT[kode] || DARAT.talqeeh; this.kilat(x, 2, z, D.cahaya || '#ffd76b', kembar ? { kuat: 1.3, lama: 1.1, jari: 10 } : { kuat: 0.7, lama: 0.6, jari: 7 }); this.cincin(x, z, D.lingkar, { dari: 1.6, ke: kembar ? 5.2 : 3.8, lama: kembar ? 0.75 : 0.5 }); if (!this.diam) D.gaya(this, x, z); if (kembar) { this.sembur(x, 1.4, z, { n: 24, warna: PESTA, laju: 3.6, atas: 2.8, besar: 1.6, umur: 0.7 }); this.tebar(x, 1.6, z, 24, PESTA); } }
  jejak(x, z, warna) { this.cincin(x, z, warna, { dari: 0.55, ke: 1.35, lama: 0.42, kuat: 0.75 }); this.sembur(x, 0.08, z, { n: 6, warna: DEBU, laju: 1.3, atas: 0.9, besar: 0.7, umur: 0.45 }); }
  salah(x, z) { this.sembur(x, 1.5, z, { n: 9, warna: ['#aeb8c4', '#8693a3', '#d3dae1'], laju: 0.9, atas: 1.1, berat: -3.4, besar: 0.85, umur: 0.7 }); }
  // `dari` dan `ke`: titik [x, y, z] atau fungsi yang mengembalikannya, untuk tokoh yang mungkin masih bergerak.
  koin(dari, ke, n, jeda = 0) {
    if (this.diam) return;
    this.nanti(jeda, () => {
      for (let i = 0; i < n && this.koinan.length < KOIN; i++) this.koinan.push({ mulai: this.w + i * 0.055, lama: 0.62, dari, ke, naik: 1.1 + this.r() * 0.7, geser: [(this.r() - 0.5) * 0.7, (this.r() - 0.5) * 0.7], putar: this.r() * 6, akhir: i === n - 1 });
    });
  }
  bangun(x, z, warna) {
    this.sembur(x, 0.1, z, { n: 26, warna: DEBU, laju: 2.6, atas: 0.9, besar: 1.15, umur: 0.7 }); this.cincin(x, z, '#fff6df', { dari: 0.6, ke: 2.1, lama: 0.5 });
    this.nanti(0.3, () => { this.getar = this.w; this.kilat(x, 1.6, z, warna, { kuat: 1.1, lama: 0.9 }); this.cincin(x, z, warna, { dari: 0.8, ke: 2.9, lama: 0.7 }); this.sembur(x, 1.0, z, { n: 24, warna: [warna, ...EMAS], laju: 1.5, atas: 3.4, besar: 1, umur: 1.1 }); this.tebar(x, 1, z, 18, [warna, ...PESTA], { atas: 4.4 }); });
  }
  mulai(x, z) { this.kilat(x, 1.6, z, '#ffc531', { kuat: 1.1, lama: 0.9 }); this.cincin(x, z, '#ffc531', { dari: 0.6, ke: 3, lama: 0.8 }); this.sembur(x, 1.2, z, { n: 34, warna: EMAS, laju: 1.3, atas: 4.4, besar: 1.05, umur: 1.2 }); }
  // Kekuatan karakter aktif: tiang cahaya, tiga lingkar susul-menyusul, dan butir emas yang naik berputar.
  kekuatan(x, z, warna) {
    if (this.diam) return; this.kilat(x, 2, z, '#ffdf7a', { kuat: 1.5, lama: 1.5, jari: 9 }); this.tiangMulai = this.w; this.tiang.position.set(x, 0.05, z); this.tiang.material.color.set('#ffdf7a'); this.tiang.visible = true;
    [0, 0.16, 0.34].forEach((j, i) => this.nanti(j, () => this.cincin(x, z, i === 1 ? warna : '#ffd24a', { dari: 0.5, ke: 2.6 + i * 0.7, lama: 0.85, kuat: 1, y: 0.05 + i * 0.01 })));
    for (let i = 0; i < 14; i++) this.nanti(i * 0.05, () => { const a = i * 0.9; this.sembur(x + Math.cos(a) * 0.85, 0.15 + i * 0.09, z + Math.sin(a) * 0.85, { n: 4, warna: [warna, ...EMAS, '#ffffff'], laju: 0.35, atas: 3.2, berat: -1.6, besar: 1.15, umur: 1 }); });
  }
  kembangApi(jeda, [px, pz]) {
    [[0.7, 2.6, -0.5], [-0.9, 2.9, 0.7], [1.3, 2.3, -1.1], [-0.2, 3.1, 0.2], [0.6, 2.5, 0.8]].forEach(([x, y, z], i) => this.nanti(jeda + i * 0.34, () => { this.kilat(px + x, y, pz + z, i % 2 ? '#ff9a5c' : '#ffd24a', { kuat: 1, lama: 0.6, jari: 8 }); this.sembur(px + x, y, pz + z, { n: 40, warna: i % 2 ? PESTA : EMAS, laju: 2.5, atas: 0.5, berat: -2.3, besar: 1.35, umur: 1.35, bulat: true }); }));
  }
  get goyang() { const t = this.w - this.getar; return this.getar && t < 0.32 ? Math.sin(t * 62) * (1 - t / 0.32) * 0.07 : 0; }

  gerak(w) {
    this.w = w; if (this.diam) return;
    if (this.tiang.visible) { const u = (w - this.tiangMulai) / 1.35; this.tiang.visible = u < 1; const l = 0.35 + 0.65 * (1 - (1 - Math.min(1, u * 2.4)) ** 3); this.tiang.scale.set(l, 0.4 + 0.6 * Math.min(1, u * 3), l); this.tiang.rotation.y = u * 2; this.tiang.material.opacity = 0.85 * Math.min(1, (1 - u) * 2.2); }
    const { m, p, q, k, e } = this;
    if (this.antre.length) { const siap = this.antre.filter(a => a.saat <= w); if (siap.length) { this.antre = this.antre.filter(a => a.saat > w); siap.forEach(a => a.kerja()); } }
    if (this.butir.length) this.butir = this.butir.filter(b => w - b.mulai < b.umur);
    this.butir.forEach((b, i) => {
      const t = w - b.mulai, u = t / b.umur, lambat = (1 - Math.exp(-2.2 * t)) / 2.2, y = b.p[1] + b.v[1] * t + b.berat * t * t / 2, s = b.besar * Math.min(1, (1 - u) * 2.6), a = b.putar + t * 7;
      this.mB.setMatrixAt(i, m.compose(p.set(b.p[0] + b.v[0] * lambat, Math.max(0.05, y), b.p[2] + b.v[2] * lambat), q.setFromEuler(e.set(a, a * 0.7, 0)), k.setScalar(s))); this.mB.setColorAt(i, b.warna);
    });
    this.mB.count = this.butir.length; this.mB.visible = this.butir.length > 0; if (this.mB.visible) { this.mB.instanceMatrix.needsUpdate = true; this.mB.instanceColor.needsUpdate = true; }
    if (this.kertas.length) this.kertas = this.kertas.filter(b => w - b.mulai < b.umur);
    this.kertas.forEach((b, i) => {
      const t = Math.max(0, w - b.mulai), h = (1 - Math.exp(-2.6 * t)) / 2.6, y = Math.max(0.03, b.p[1] + (b.v[1] + 1.5) * h - 1.5 * t), a = b.putar + t * 5.5, s = b.besar * Math.min(1, t * 9, (b.umur - t) * 3);
      this.mP.setMatrixAt(i, m.compose(p.set(b.p[0] + b.v[0] * h + Math.sin(a * 0.7) * 0.12, y, b.p[2] + b.v[2] * h + Math.cos(a * 0.6) * 0.12), q.setFromEuler(e.set(a, a * 0.6, a * 0.8)), k.setScalar(s))); this.mP.setColorAt(i, b.warna);
    });
    this.mP.count = this.kertas.length; this.mP.visible = this.kertas.length > 0; if (this.mP.visible) { this.mP.instanceMatrix.needsUpdate = true; this.mP.instanceColor.needsUpdate = true; }
    if (this.koinan.length) this.koinan = this.koinan.filter(c => { if (w - c.mulai < c.lama) return true; if (c.akhir) { const [x, y, z] = titik(c.ke); this.sembur(x, y, z, { n: 10, warna: EMAS, laju: 1.2, atas: 1.6, besar: 0.65, umur: 0.5 }); } return false; });
    let n = 0;
    for (const c of this.koinan) {
      const u = (w - c.mulai) / c.lama; if (u <= 0) continue;
      const a = titik(c.dari), b = titik(c.ke), h = u * u * (3 - 2 * u), s = Math.sin(u * Math.PI);
      this.mK.setMatrixAt(n++, m.compose(p.set(a[0] + (b[0] - a[0]) * h + c.geser[0] * s, a[1] + (b[1] - a[1]) * h + s * c.naik, a[2] + (b[2] - a[2]) * h + c.geser[1] * s), q.setFromEuler(e.set(Math.PI / 2, 0, c.putar + u * 13)), k.setScalar(Math.min(1, u * 6, (1 - u) * 5 + 0.35))));
    }
    this.mK.count = n; this.mK.visible = n > 0; if (n) this.mK.instanceMatrix.needsUpdate = true;
    for (const b of this.bintang) { const u = (w - b.mulai) / b.lama; b.m.visible = u >= 0 && u < 1; if (!b.m.visible) continue; const h = 1 - (1 - u) ** 3; b.m.scale.setScalar(b.dari + (b.ke - b.dari) * h); b.m.rotation.y = h * 0.5; b.m.material.opacity = b.kuat * (1 - u) ** 1.4; }
  }
  dispose() { this.buang.forEach(x => x.dispose()); }
}
const titik = (x) => (typeof x === 'function' ? x() : x);
