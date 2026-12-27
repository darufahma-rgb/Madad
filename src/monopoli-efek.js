/* Efek gerak di papan 3D Talqeeh Boardgame: jejak bintang tiap langkah, koin yang berpindah tangan, debu saat rumah belajar
   berdiri, semburan emas di petak Mulai, dan kembang api saat Pohon Talqeeh berbuah. Dipakai monopoli-3d.js.
   Semua butirnya digambar dalam tiga kali gambar saja (butir, koin, bintang), dan letaknya dihitung dari waktu. */
import { InstancedMesh, BoxGeometry, CylinderGeometry, PlaneGeometry, MeshBasicMaterial, Mesh, CanvasTexture, SRGBColorSpace, Float32BufferAttribute, Matrix4, Vector3, Quaternion, Euler, Color } from 'three';
import { acak } from './monopoli-voxel.js';

const BUTIR = 260, KOIN = 40, BINTANG = 8;
const EMAS = ['#ffc322', '#ffe27a', '#f7a81a'], PESTA = ['#ffc322', '#1c9f6c', '#fff6df', '#7fe0a8', '#ffe27a'], DEBU = ['#fff1cf', '#ecd6a4', '#ffffff'];

// Sisi atas paling terang supaya butirnya tetap kelihatan sebagai balok kecil.
const berteduh = (g) => { const n = g.attributes.normal, w = []; for (let i = 0; i < n.count; i++) { const t = n.getY(i) > 0.5 ? 1 : n.getX(i) > 0.5 ? 0.72 : 0.86; w.push(t, t, t); } g.setAttribute('color', new Float32BufferAttribute(w, 3)); return g; };
const gambarBintang = () => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
  for (const [r, tebal, a] of [[104, 26, 0.28], [104, 12, 1], [80, 4, 0.6]]) { g.beginPath(); for (let i = 0; i < 16; i++) { const s = i * Math.PI / 8, q = i % 2 ? r * 0.8 : r; g[i ? 'lineTo' : 'moveTo'](128 + Math.cos(s) * q, 128 + Math.sin(s) * q); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = tebal; g.strokeStyle = `rgba(255,255,255,${a})`; g.stroke(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
};

export class Efek {
  constructor(adegan, diam) {
    this.diam = diam; this.w = 0; this.no = 0; this.butir = []; this.koinan = []; this.antre = []; this.getar = 0;
    this.m = new Matrix4(); this.p = new Vector3(); this.q = new Quaternion(); this.k = new Vector3(); this.e = new Euler();
    const tex = gambarBintang(), geo = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.buang = [tex, geo];
    const banyak = (g, n, w) => { const b = new MeshBasicMaterial({ vertexColors: true, color: w }), m = new InstancedMesh(berteduh(g), b, n); m.frustumCulled = false; m.count = 0; m.visible = false; adegan.add(m); this.buang.push(g, b, m); return m; };
    this.mB = banyak(new BoxGeometry(0.1, 0.1, 0.1), BUTIR, '#ffffff'); this.mK = banyak(new CylinderGeometry(0.17, 0.17, 0.06, 14), KOIN, '#ffc93a');
    for (let i = 0; i < BUTIR; i++) this.mB.setColorAt(i, new Color('#ffffff'));
    this.bintang = Array.from({ length: BINTANG }, () => { const b = new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), m = new Mesh(geo, b); m.visible = false; m.renderOrder = 2; adegan.add(m); this.buang.push(b); return { m, mulai: -9, lama: 1, dari: 0, ke: 1, kuat: 1 }; });
  }
  get sibuk() { return this.butir.length > 0 || this.koinan.length > 0 || this.antre.length > 0; }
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

  /* ── Kejadian ── */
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
    this.nanti(0.3, () => { this.getar = this.w; this.cincin(x, z, warna, { dari: 0.8, ke: 2.9, lama: 0.7 }); this.sembur(x, 1.0, z, { n: 24, warna: [warna, ...EMAS], laju: 1.5, atas: 3.4, besar: 1, umur: 1.1 }); });
  }
  mulai(x, z) { this.cincin(x, z, '#ffc322', { dari: 0.6, ke: 3, lama: 0.8 }); this.sembur(x, 1.2, z, { n: 34, warna: EMAS, laju: 1.3, atas: 4.4, besar: 1.05, umur: 1.2 }); }
  kembangApi(jeda, [px, pz]) {
    [[0.7, 2.6, -0.5], [-0.9, 2.9, 0.7], [1.3, 2.3, -1.1], [-0.2, 3.1, 0.2], [0.6, 2.5, 0.8]].forEach(([x, y, z], i) => this.nanti(jeda + i * 0.34, () => this.sembur(px + x, y, pz + z, { n: 40, warna: i % 2 ? PESTA : EMAS, laju: 2.5, atas: 0.5, berat: -2.3, besar: 1.35, umur: 1.35, bulat: true })));
  }
  get goyang() { const t = this.w - this.getar; return this.getar && t < 0.32 ? Math.sin(t * 62) * (1 - t / 0.32) * 0.07 : 0; }

  gerak(w) {
    this.w = w; if (this.diam) return;
    const { m, p, q, k, e } = this;
    if (this.antre.length) { const siap = this.antre.filter(a => a.saat <= w); if (siap.length) { this.antre = this.antre.filter(a => a.saat > w); siap.forEach(a => a.kerja()); } }
    if (this.butir.length) this.butir = this.butir.filter(b => w - b.mulai < b.umur);
    this.butir.forEach((b, i) => {
      const t = w - b.mulai, u = t / b.umur, lambat = (1 - Math.exp(-2.2 * t)) / 2.2, y = b.p[1] + b.v[1] * t + b.berat * t * t / 2, s = b.besar * Math.min(1, (1 - u) * 2.6), a = b.putar + t * 7;
      this.mB.setMatrixAt(i, m.compose(p.set(b.p[0] + b.v[0] * lambat, Math.max(0.05, y), b.p[2] + b.v[2] * lambat), q.setFromEuler(e.set(a, a * 0.7, 0)), k.setScalar(s))); this.mB.setColorAt(i, b.warna);
    });
    this.mB.count = this.butir.length; this.mB.visible = this.butir.length > 0; if (this.mB.visible) { this.mB.instanceMatrix.needsUpdate = true; this.mB.instanceColor.needsUpdate = true; }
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
