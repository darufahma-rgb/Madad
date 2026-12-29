/* Benda padat Talqeeh Boardgame: bangunan khas tiap map, rumah belajar, Pohon Talqeeh, tramco, dadu, dan uang. Semuanya bentuk
   sederhana berwarna polos seperti mainan kayu, digabung jadi satu benda supaya ringan. Dipakai monopoli-3d.js.
   Satuannya sama dengan papannya: satu petak lebarnya 2. Kaki semua benda di y = 0. */
import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RUPA } from './monopoli-tekstur.js';

// Tekstur permukaan menurut warnanya (nomornya di monopoli-tekstur.js). Yang lain plester, kecuali sedang di dalam Rakit.pakai.
const UKIR = { '#f2c46d': 1, '#e6ad4e': 1, '#f8e2b4': 1, '#a8703c': 2, '#bb8149': 2, '#8a5a30': 2, '#22b378': 3, '#17996a': 3, '#2c7f8f': 4, '#1d4450': 4, '#ffc531': 5,
  '#b0743c': 2, '#8a5a31': 2, '#1f9e63': 3, '#2fb873': 3, '#178a56': 3, '#4fc46a': 3, '#34a856': 3, '#7ccf5b': 3, '#58b548': 3, '#e2a55a': 8, '#eebb74': 8, '#c98f4e': 10, '#d7a262': 10, '#b97c3e': 10, '#c97f3c': 10, '#b86d2f': 10, '#dcb27c': 10,
  '#d99868': 9, '#d8a071': 9, '#f6dfb0': 1, '#dfa06c': 1, '#d9ae74': 1, '#4f93b8': 7, '#e9a873': -1 };
// Beri satu tekstur ke seluruh bentuk itu.
export const berupa = (geo, nomor) => { geo.attributes.aUkir.array.fill(nomor); return geo; };
export const berwarna = (geo, warna) => { const g = geo.index ? geo.toNonIndexed() : geo, c = new Color(warna), n = g.attributes.position.count, w = new Float32Array(n * 3); for (let i = 0; i < n; i++) w.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new Float32BufferAttribute(w, 3)); g.setAttribute('aUkir', new Float32BufferAttribute(new Float32Array(n).fill(UKIR[warna] || 0), 1)); g.deleteAttribute('uv'); return g; };
export const gabung = (daftar) => { const g = mergeGeometries(daftar); daftar.forEach(x => x.dispose()); return g; };
/* Kotak bersudut tumpul yang hemat: 44 segitiga, bukan 300. Muka datarnya tetap datar, dan pinggirnya kelihatan melengkung karena arah
   cahayanya yang berganti pelan dari satu muka ke muka sebelahnya. */
const TUMPUL = (() => {
  const S = [-1, 1], sudut = S.flatMap(x => S.flatMap(y => S.map(z => [x, y, z]))), no = (c, k) => sudut.indexOf(c) * 3 + k, cari = (...c) => sudut.find(s => s.every((v, i) => v === c[i])), tiga = [];
  for (let k = 0; k < 3; k++) for (const s of S) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const c = []; c[k] = s; c[(k + 1) % 3] = a; c[(k + 2) % 3] = b; return no(cari(...c), k); }); tiga.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); }
  for (let k = 0; k < 3; k++) for (const a of S) for (const b of S) { const i = (k + 1) % 3, j = (k + 2) % 3, ujung = S.map(s => { const c = []; c[k] = s; c[i] = a; c[j] = b; return cari(...c); }), q = [no(ujung[0], i), no(ujung[1], i), no(ujung[1], j), no(ujung[0], j)]; tiga.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); }
  sudut.forEach(c => tiga.push([no(c, 0), no(c, 1), no(c, 2)])); return { sudut, tiga };
})();
export const kotakTumpul = (w, h, d, r) => {
  const u = [w / 2, h / 2, d / 2], P = TUMPUL.sudut.flatMap(c => [0, 1, 2].map(k => c.map((s, i) => s * (i === k ? u[i] : u[i] - r)))), N = TUMPUL.sudut.flatMap(c => [0, 1, 2].map(k => c.map((s, i) => (i === k ? s : 0)))), pos = [], arah = [];
  for (let [a, b, c] of TUMPUL.tiga) {
    const A = P[a], B = P[b], C = P[c], e = B.map((v, i) => v - A[i]), f = C.map((v, i) => v - A[i]), luar = (e[1] * f[2] - e[2] * f[1]) * (A[0] + B[0] + C[0]) / u[0] + (e[2] * f[0] - e[0] * f[2]) * (A[1] + B[1] + C[1]) / u[1] + (e[0] * f[1] - e[1] * f[0]) * (A[2] + B[2] + C[2]) / u[2];
    if (luar < 0) [b, c] = [c, b]; for (const i of [a, b, c]) { pos.push(...P[i]); arah.push(...N[i]); }
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pos, 3)).setAttribute('normal', new Float32BufferAttribute(arah, 3));
};
// Sehalus yang masih kelihatan bedanya: benda kecil cukup beberapa sisi.
const sisi = (r) => (r < 0.05 ? 7 : r < 0.12 ? 10 : r < 0.3 ? 16 : 24), bolaPas = (r) => (r < 0.05 ? [7, 5] : r < 0.11 ? [9, 7] : r < 0.3 ? [13, 9] : [16, 12]);
export const kotakBulat = (w, h, d, r, warna, x = 0, y = 0, z = 0) => berwarna(new RoundedBoxGeometry(w, h, d, 2, r), warna).translate(x, y, z);

const TEMBOK = '#fff1d6', GADING = '#f8e2b4', TUA = '#0b4a38', HIJAU = '#0f8a5f', EMAS = '#ffc531', JINGGA = '#ef7a35', BATU = '#f2c46d', BATU2 = '#e6ad4e', KACA = '#2c7f8f', NYALA = ['#ffd45e', '#ffe39a', '#ffb84a'];
const ATAS = new Vector3(0, 1, 0);

/* Tempat menyusun satu benda dari beberapa bentuk. `padat`: yang kena cahaya. `nyala`: jendela yang menyala di map malam. */
export class Rakit {
  constructor(malam = false, model = {}) { this.padat = []; this.nyala = []; this.foto = []; this.model = model; this.m = new Matrix4(); this.malam = malam; this.no = 0; this.rupa = null; }
  // Selama `kerja`, bentuk yang warnanya tidak punya tekstur sendiri memakai tekstur `nomor`.
  pakai(nomor, kerja) { const lama = this.rupa; this.rupa = nomor; kerja(this); this.rupa = lama; return this; }
  // Bangunan `jenis`: dicatat di `foto` kalau modelnya sudah dimuat (monopoli-bangunan.js), kalau belum dirakit dari BANGUN.
  bangun(jenis, ...isi) { if (!this.model[jenis]) { BANGUN[jenis](this, ...isi); return this; } const b = jenis === 'flat' ? 0.72 + (isi[2] || 3.2) * 0.085 : 1; return this.di(0, 0, 0, 0, b, () => this.foto.push({ jenis, m: this.m.clone(), warna: jenis === 'flat' ? isi[0] : null })); }
  // Pindah ke (x, y, z), hadap `putar`, sebesar `besar`, lalu kerjakan `kerja`.
  di(x, y, z, putar, besar, kerja) { const lama = this.m.clone(); this.m.multiply(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(ATAS, putar), new Vector3(besar, besar, besar))); kerja(this); this.m = lama; return this; }
  pasang(geo, warna, x = 0, y = 0, z = 0, daftar = this.padat) { const g = berwarna(geo, warna); if (this.rupa != null && UKIR[warna] == null) berupa(g, this.rupa); daftar.push(g.translate(x, y, z).applyMatrix4(this.m)); return this; }
  kotak(w, h, d, warna, x = 0, y = 0, z = 0, r = 0.08) { const j = Math.min(r, w / 2.1, h / 2.1, d / 2.1); return this.pasang(!r ? new BoxGeometry(w, h, d) : j <= 0.1 ? kotakTumpul(w, h, d, j) : new RoundedBoxGeometry(w, h, d, j > 0.2 ? 2 : 1, j), warna, x, y + h / 2, z); }
  tabung(r0, r1, h, warna, x = 0, y = 0, z = 0, n = sisi(Math.max(r0, r1))) { return this.pasang(new CylinderGeometry(r0, r1, h, n), warna, x, y + h / 2, z); }
  bola(r, warna, x = 0, y = 0, z = 0) { return this.pasang(new SphereGeometry(r, ...bolaPas(r)), warna, x, y, z); }
  kubah(r, warna, x = 0, y = 0, z = 0) { return this.pasang(new SphereGeometry(r, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.12, 1), warna, x, y, z).pasang(new ConeGeometry(r * 0.16, r * 0.62, 12), EMAS, x, y + r * 1.36, z); }
  // Kain dan daun: ujungnya ikut angin. `lancip`: bendera segitiga.
  lentur(geo, nomor = RUPA.DAUN) { berupa(geo, nomor); return this; }
  kain(w, h, d, warna, x, y, z, lancip) { const g = lancip ? new CylinderGeometry(w * 0.58, 0.012, h, 3).rotateY(Math.PI / 6).scale(1, 1, 0.12) : new BoxGeometry(w, h, d); this.pasang(g, warna, x, y + h / 2, z); return this.lentur(this.padat.at(-1), RUPA.KAIN); }
  daunan(r, warna, x, y, z) { this.pasang(new SphereGeometry(r, 12, 9), warna, x, y, z); return this.lentur(this.padat.at(-1)); }
  // Jendela di dua sisi yang kelihatan dari kamera. Di map malam sebagian besar menyala.
  jendela(w, h, d, kolom, baris, warna = KACA) {
    for (let i = 0; i < kolom; i++) for (let j = 0; j < baris; j++) {
      const u = (i - (kolom - 1) / 2) / (kolom + 0.2), t = h / baris * 0.46, y = h * (j + 0.55) / baris;
      for (const [a, b, x, z] of [[w * 0.13, 0.05, u * w, d / 2], [0.05, d * 0.13, w / 2, u * d]]) { const hidup = this.malam && ++this.no * 7 % 10 < 7; this.pasang(new BoxGeometry(a, t, b), hidup ? NYALA[this.no % 3] : warna, x, y, z, hidup ? this.nyala : this.padat); }
    }
    return this;
  }
  // Pintu lengkung di dua sisi yang sama.
  pintu(lebar, tinggi, jarak, sisi, banyak = 1) {
    for (let i = 0; i < banyak; i++) { const u = (i - (banyak - 1) / 2) * jarak, l = this.malam ? this.nyala : this.padat, w = this.malam ? NYALA[0] : TUA; this.pasang(new BoxGeometry(lebar, tinggi, 0.08), w, u, tinggi / 2 + 0.1, sisi, l).pasang(new BoxGeometry(0.08, tinggi, lebar), w, sisi, tinggi / 2 + 0.1, u, l); }
    return this;
  }
  jadi() { return gabung(this.padat); }
  jadiNyala() { return this.nyala.length ? gabung(this.nyala) : null; }
}

const daun = (r, p, x, y, miring, w) => r.pasang(kotakTumpul(p, 0.1, p * 0.38, 0.045).rotateZ(miring), w, x, y, 0);
export const BANGUN = {
  flat: (r, warna = TEMBOK, atap = HIJAU, tinggi = 3.2) => { r.kotak(2, tinggi, 2, warna, 0, 0, 0, 0.12).kotak(2.16, 0.24, 2.16, atap, 0, tinggi).jendela(2, tinggi - 0.1, 2, 3, Math.round(tinggi / 0.8)).tabung(0.22, 0.22, 0.5, JINGGA, 0.5, tinggi + 0.22, -0.4);
    // Balkon berjemuran, AC, dan parabola di atap, seperti flat di Kairo.
    const n = Math.round(tinggi / 0.8), KAIN = ['#e0527f', '#2f86d1', '#ffc531', '#ffffff', '#ef7a35'];
    for (let j = 1; j < n; j++) { const y = tinggi * j / n - 0.02, k = j % 2 ? 0.5 : -0.5; r.kotak(0.78, 0.09, 0.34, GADING, k, y, 1.12, 0.03).kotak(0.34, 0.09, 0.78, GADING, 1.12, y, -k, 0.03).kotak(0.78, 0.2, 0.05, atap, k, y + 0.06, 1.27, 0.02).kotak(0.05, 0.2, 0.78, atap, 1.27, y + 0.06, -k, 0.02).kotak(0.3, 0.2, 0.16, '#dfe8e4', -k, y + 0.08, 1.06, 0.03); for (let i = 0; i < 3; i++) r.kain(0.17, 0.24, 0.03, KAIN[(i + j * 2) % 5], k - 0.24 + i * 0.24, y - 0.22, 1.32); }
    r.di(-0.5, tinggi + 0.22, 0.45, 0.6, 1, () => r.tabung(0.03, 0.03, 0.34, TUA, 0, 0, 0, 8).pasang(new SphereGeometry(0.34, 16, 6, 0, Math.PI * 2, 0, 0.9).rotateX(-0.9), '#f4f7f5', 0, 0.26, -0.1)); },
  // Pohon rindang, semak, dan batu; `no` memilih warnanya.
  pohon: (r, no = 0) => { const [a, b] = [['#22b378', '#17996a'], ['#4fc46a', '#34a856'], ['#7ccf5b', '#58b548']][no]; r.tabung(0.13, 0.2, 0.9, '#8a5a30', 0, 0, 0, 10).daunan(0.72, b, 0, 1.35, 0).daunan(0.54, a, 0.42, 1.62, 0.3).daunan(0.5, a, -0.4, 1.7, 0.2).daunan(0.46, a, 0.02, 2.02, 0.05); },
  semak: (r, no = 0) => { const w = ['#22b378', '#4fc46a', '#34a856'][no]; r.daunan(0.36, w, 0, 0.24, 0).daunan(0.28, w, 0.36, 0.18, 0.1).daunan(0.26, w, -0.32, 0.16, 0.12); for (const [x, y, z] of [[0.12, 0.54, 0.2], [-0.24, 0.36, 0.28], [0.42, 0.4, 0.26]]) r.bola(0.06, ['#fff6df', '#e0527f', '#ffc531'][no], x, y, z); },
  batu: (r, no = 0) => { r.pasang(new SphereGeometry(0.5, 7, 5).scale(1.2, 0.8, 1), ['#c98f4e', '#d7a262', '#b97c3e'][no], 0, 0.2, 0).pasang(new SphereGeometry(0.3, 6, 4), '#d7a262', 0.6, 0.12, 0.3); },
  // Toko bertenda belang; `hadap`: sisi yang menghadap jalan.
  toko: (r, warna = '#e0527f', hadap = 'z') => r.di(0, 0, 0, hadap === 'x' ? Math.PI / 2 : 0, 1, () => {
    r.kotak(2.2, 1.7, 1.5, TEMBOK, 0, 0, 0, 0.1).kotak(2.34, 0.2, 1.64, warna, 0, 1.68).kotak(1.5, 0.36, 0.1, warna, 0, 1.9, 0.5, 0.05).kotak(0.5, 1.05, 0.08, TUA, 0.68, 0.06, 0.74, 0.03).pasang(new BoxGeometry(1.1, 0.72, 0.08), r.malam ? NYALA[0] : KACA, -0.36, 0.84, 0.74, r.malam ? r.nyala : r.padat);
    r.pakai(RUPA.TENDA, () => { for (let i = 0; i < 6; i++) r.pasang(kotakTumpul(0.37, 0.07, 0.72, 0.03).rotateX(0.5), i % 2 ? '#ffffff' : warna, -0.93 + i * 0.372, 1.4, 1.02); });
    for (let i = 0; i < 3; i++) { r.kotak(0.42, 0.24, 0.34, '#a8703c', -0.86 + i * 0.5, 0, 1.02, 0.04); for (const [x, z] of [[-0.1, -0.06], [0.1, -0.05], [0, 0.08]]) r.bola(0.095, ['#ef7a35', '#e2483a', '#ffd04a'][i], -0.86 + i * 0.5 + x, 0.28, 1.02 + z); }
  }),
  gerobak: (r, warna = JINGGA) => {
    r.kotak(1.5, 0.52, 0.8, warna, 0, 0.36, 0, 0.1).kotak(1.6, 0.08, 0.9, TEMBOK, 0, 0.88, 0, 0.03); for (const x of [-0.66, 0.66]) r.tabung(0.035, 0.035, 0.95, TUA, x, 0.9, -0.3, 8);
    r.pakai(RUPA.TENDA, () => { for (let i = 0; i < 5; i++) r.pasang(new RoundedBoxGeometry(0.36, 0.07, 1.15, 2, 0.03).rotateX(0.22), i % 2 ? '#ffffff' : warna, -0.72 + i * 0.36, 1.88, 0); });
    for (const x of [-0.5, 0.5]) r.pasang(new CylinderGeometry(0.28, 0.28, 0.1, 18).rotateX(Math.PI / 2), '#20302b', x, 0.28, 0.44); r.tabung(0.2, 0.15, 0.3, EMAS, -0.4, 0.95, 0.05, 16).tabung(0.13, 0.11, 0.2, '#e2483a', 0.1, 0.95, 0.12, 14).tabung(0.13, 0.11, 0.2, '#22b378', 0.42, 0.95, 0.02, 14);
  },
  bangku: (r) => { r.kotak(1.2, 0.09, 0.4, '#a8703c', 0, 0.32, 0, 0.03).kotak(1.2, 0.3, 0.07, '#a8703c', 0, 0.48, -0.2, 0.03); for (const x of [-0.45, 0.45]) r.kotak(0.09, 0.34, 0.36, TUA, x, 0, 0, 0.03); },
  airmancur: (r) => { r.tabung(1.5, 1.6, 0.36, GADING, 0, 0, 0, 32).tabung(1.3, 1.3, 0.06, '#4cc3e0', 0, 0.33, 0, 32).tabung(0.2, 0.3, 0.8, GADING, 0, 0.3, 0, 16).tabung(0.7, 0.34, 0.2, GADING, 0, 1, 0, 24).tabung(0.58, 0.58, 0.05, '#4cc3e0', 0, 1.18, 0, 24).bola(0.2, EMAS, 0, 1.42, 0); },
  // Kendaraan menghadap +x.
  roda: (r, jarak, lebar, jari = 0.32) => { for (const x of [-jarak, jarak]) for (const z of [-lebar, lebar]) r.pasang(new CylinderGeometry(jari, jari, 0.24, 18).rotateX(Math.PI / 2), '#20302b', x, jari, z).pasang(new CylinderGeometry(jari * 0.45, jari * 0.45, 0.27, 12).rotateX(Math.PI / 2), '#e8eeea', x, jari, z); },
  lampuDepan: (r, x, y, z) => { for (const s of [-z, z]) r.pasang(new BoxGeometry(0.09, 0.17, 0.26), '#ffe9a8', x, y, s, r.malam ? r.nyala : r.padat); },
  taksi: (r) => { r.kotak(2.8, 0.62, 1.42, '#ffffff', 0, 0.28, 0, 0.24).kotak(1.55, 0.6, 1.28, '#ffffff', -0.12, 0.82, 0, 0.24).kotak(1.6, 0.36, 1.32, '#1d4450', -0.12, 0.92, 0, 0.12).kotak(0.5, 0.22, 0.34, EMAS, -0.12, 1.4, 0, 0.06); for (let i = 0; i < 9; i++) for (const s of [-0.715, 0.715]) r.kotak(0.15, 0.15, 0.02, i % 2 ? '#20302b' : EMAS, -1.05 + i * 0.26, 0.56, s, 0); BANGUN.roda(r, 0.88, 0.66, 0.3); BANGUN.lampuDepan(r, 1.4, 0.62, 0.46); },
  tuktuk: (r) => { r.kotak(1.9, 0.62, 1.16, '#ffc93a', 0, 0.3, 0, 0.2).kotak(1.6, 0.14, 1.24, '#20302b', -0.12, 1.42, 0, 0.06).kotak(0.09, 0.62, 1.05, '#1d4450', 0.62, 0.86, 0, 0.03); for (const z of [-0.52, 0.52]) r.kotak(0.08, 0.6, 0.08, '#20302b', -0.8, 0.88, z, 0.02).kotak(0.6, 0.12, 0.03, '#e0527f', -0.2, 0.62, z * 1.13, 0.01); BANGUN.roda(r, 0.62, 0.52, 0.27); BANGUN.lampuDepan(r, 0.95, 0.66, 0.3); },
  bus: (r) => { r.kotak(4.3, 1.75, 1.6, '#e2483a', 0, 0.36, 0, 0.24).kotak(4.32, 0.3, 1.62, '#ffffff', 0, 0.86, 0, 0.1).kotak(3.7, 0.62, 1.64, '#1d4450', -0.1, 1.22, 0, 0.1).kotak(0.1, 0.72, 1.3, '#1d4450', 2.12, 1.14, 0, 0.04).kotak(1.4, 0.2, 1, '#ffffff', -0.6, 2.06, 0, 0.08); BANGUN.roda(r, 1.35, 0.74, 0.36); BANGUN.lampuDepan(r, 2.16, 0.66, 0.52); },
  jip: (r) => { r.kotak(2.5, 0.66, 1.4, '#e8d3a2', 0, 0.42, 0, 0.18).kotak(1.35, 0.66, 1.3, '#f6e7c2', -0.42, 1, 0, 0.14).kotak(1.4, 0.36, 1.34, '#1d4450', -0.42, 1.12, 0, 0.08).kotak(1.1, 0.24, 0.9, '#a8703c', -0.42, 1.68, 0, 0.08).kotak(0.5, 0.2, 0.7, '#2f86d1', -0.6, 1.88, 0, 0.08); BANGUN.roda(r, 0.82, 0.66, 0.38); BANGUN.lampuDepan(r, 1.27, 0.76, 0.42); },
  // Tali hias di atas jalan: bendera segitiga di siang hari, fanus menyala di malam hari.
  gantungan: (r, malam, no = 0) => {
    const W = ['#e0527f', '#ffc531', '#2f86d1', '#ffffff', '#ef7a35', '#22b378'], y = (u) => 2.55 - (1 - u * u) * 0.42; for (const s of [-1.42, 1.42]) r.tabung(0.05, 0.06, 2.7, TUA, s, 0, 0, 8).bola(0.09, EMAS, s, 2.72, 0);
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.4, x = u * 1.42; r.pasang(new BoxGeometry(0.34, 0.02, 0.02), TUA, x, y(u) + 0.02, 0); if (malam && i % 2) r.pasang(new CylinderGeometry(0.1, 0.07, 0.22, 6), NYALA[i % 3], x, y(u) - 0.16, 0, r.nyala).pasang(new ConeGeometry(0.11, 0.1, 6), W[(i + no) % 6], x, y(u), 0); else r.kain(0.25, 0.3, 0.03, W[(i + no) % 6], x, y(u) - 0.3, 0, true); }
  },
  masjid: (r, warna = TEMBOK, atap = HIJAU) => {
    r.kotak(4.6, 1.9, 4.6, warna, 0, 0, 0, 0.14).kotak(4.8, 0.26, 4.8, GADING, 0, 1.9).tabung(1.5, 1.6, 0.6, warna, 0, 2.1, 0, 36).kubah(1.55, atap, 0, 2.68).pintu(0.72, 1.1, 1.3, 2.3, 3);
    for (const [x, z] of [[-2, 2], [2, -2]]) r.tabung(0.36, 0.42, 4.4, warna, x, 0, z).tabung(0.56, 0.44, 0.24, GADING, x, 4.4, z).tabung(0.26, 0.28, 0.9, warna, x, 4.6, z).kubah(0.34, atap, x, 5.5, z);
  },
  piramida: (r) => { for (let i = 0; i < 9; i++) { const l = 5.4 * (1 - i / 9); r.kotak(l, 0.42, l, i % 2 ? BATU2 : BATU, 0, i * 0.42, 0, 0.05); } },
  menara: (r) => { r.tabung(0.7, 1, 0.7, GADING).tabung(0.34, 0.56, 5.4, TEMBOK, 0, 0.6, 0, 16); for (let i = 0; i < 7; i++) r.tabung(0.62 - i * 0.03, 0.62 - i * 0.03, 0.1, JINGGA, 0, 1.2 + i * 0.68, 0, 16); r.tabung(0.86, 0.4, 0.62, TEMBOK, 0, 5.9).tabung(0.7, 0.86, 0.3, JINGGA, 0, 6.5).tabung(0.05, 0.09, 1.1, TUA, 0, 6.8); },
  // `buah`: 0 tanpa, 1 berbunga, 2 berbuah.
  kurma: (r, buah = 0) => {
    for (let i = 0; i < 6; i++) r.tabung(0.15, 0.2, 0.46, i % 2 ? '#a8703c' : '#bb8149', Math.sin(i * 0.22) * 0.2, i * 0.42, 0, 12);
    for (let i = 0; i < 8; i++) r.di(0.2, 2.6, 0, i * Math.PI / 4, 1, () => { const w = i % 2 ? '#22b378' : '#17996a'; daun(r, 1, 0.5, 0.06, 0.22, w); daun(r, 0.8, 1.22, -0.06, -0.55, w); if (buah && i % 2) for (const [a, b] of [[0.34, -0.2], [0.42, -0.42], [0.28, -0.4]]) r.bola(buah > 1 ? 0.15 : 0.1, buah > 1 ? '#ef7a35' : '#fff1d6', a, b, 0); });
  },
  tramco: (r) => {
    r.kotak(3, 1.15, 1.5, '#ffffff', 0, 0.36, 0, 0.3).kotak(3.02, 0.42, 1.52, '#17a06b', 0, 0.4, 0, 0.16).kotak(2.5, 0.52, 1.54, '#1d4450', -0.1, 0.9).kotak(0.1, 0.52, 1.2, '#1d4450', 1.46, 0.9, 0, 0.04).kotak(1.5, 0.12, 1, '#a8703c', -0.3, 1.5, 0, 0.05).kotak(0.5, 0.26, 0.6, '#ef7a35', -0.6, 1.6, 0.1, 0.08).kotak(0.4, 0.2, 0.44, '#2f86d1', 0.05, 1.6, -0.12, 0.08); BANGUN.lampuDepan(r, 1.5, 0.66, 0.46);
    for (const x of [-0.95, 0.95]) for (const z of [-0.72, 0.72]) r.pasang(new CylinderGeometry(0.34, 0.34, 0.24, 20).rotateX(Math.PI / 2), '#20302b', x, 0.34, z);
  },
  // Rihlah Gurun
  sphinx: (r) => {
    r.kotak(4.4, 0.3, 1.9, BATU2, 0, 0).kotak(3.2, 1, 1.3, BATU, -0.5, 0.3, 0, 0.3); for (const z of [-0.44, 0.44]) r.kotak(1.7, 0.36, 0.4, BATU, 1.4, 0.3, z, 0.12);
    r.kotak(0.9, 1.3, 1, BATU, 0.75, 1, 0, 0.2).kotak(0.94, 1.02, 1.06, BATU, 0.8, 2, 0, 0.28).kotak(0.8, 1.35, 1.46, '#2f86d1', 0.56, 1.72, 0, 0.24).kotak(0.82, 0.2, 1.5, EMAS, 0.6, 2.72, 0, 0.09); for (const z of [-0.24, 0.24]) r.pasang(new BoxGeometry(0.05, 0.15, 0.15), TUA, 1.28, 2.6, z);
  },
  kuil: (r) => { r.kotak(5, 0.34, 2.8, BATU2).kotak(5.1, 0.66, 2.9, BATU2, 0, 2.94).kotak(5.3, 0.24, 3.1, JINGGA, 0, 3.6).kotak(4.2, 2.6, 1.5, BATU, 0, 0.34, -0.4); for (let i = 0; i < 5; i++) r.tabung(0.26, 0.32, 2.6, TEMBOK, -2 + i, 0.34, 1.05, 16).tabung(0.42, 0.26, 0.22, '#2f86d1', -2 + i, 2.72, 1.05, 16); },
  obelisk: (r) => { r.kotak(1.5, 0.5, 1.5, BATU2).pasang(new CylinderGeometry(0.34, 0.62, 5, 4).rotateY(Math.PI / 4), BATU, 0, 3, 0).pasang(new ConeGeometry(0.34, 0.6, 4).rotateY(Math.PI / 4), EMAS, 0, 5.8, 0); },
  tenda: (r, warna = '#e0527f') => { r.pasang(new ConeGeometry(1.8, 2.1, 6), TEMBOK, 0, 1.05, 0).pasang(new ConeGeometry(0.92, 1.08, 6), warna, 0, 1.6, 0).tabung(0.05, 0.05, 0.6, TUA, 0, 2, 0, 8); },
  unta: (r) => { const w = '#c98a4b'; r.kotak(1.7, 0.72, 0.72, w, 0, 0.95, 0, 0.28).bola(0.42, w, -0.05, 1.72).kotak(0.34, 1.05, 0.34, w, 0.95, 1.2, 0, 0.14).kotak(0.68, 0.36, 0.38, w, 1.2, 2.1, 0, 0.14).kotak(0.86, 0.16, 0.78, '#e0527f', -0.05, 1.5, 0, 0.06); for (const x of [-0.6, 0.6]) for (const z of [-0.22, 0.22]) r.kotak(0.2, 1.05, 0.2, '#b3773b', x, 0, z, 0.07); },
  gunung: (r) => { r.pasang(new ConeGeometry(4.4, 5.6, 7), '#c97f3c', 0, 2.8, 0).pasang(new ConeGeometry(2.8, 3.6, 6).rotateY(0.5), '#b86d2f', 3.2, 1.8, 1); },
  balon: (r, warna = '#e0527f') => { r.pasang(new SphereGeometry(1.25, 24, 18).scale(1, 1.14, 1), warna, 0, 3.1, 0).pasang(new CylinderGeometry(1.262, 1.262, 0.42, 28), TEMBOK, 0, 3.1, 0).tabung(0.62, 0.26, 0.6, warna, 0, 1.36).kotak(0.56, 0.42, 0.56, '#a8703c', 0, 0.55, 0, 0.08); for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) r.tabung(0.02, 0.02, 0.5, TUA, x * 0.22, 0.94, z * 0.22, 6); },
  // Rihlah Iskandariyah
  qaitbay: (r) => {
    r.kotak(4.6, 1.5, 4.6, GADING, 0, 0, 0, 0.1).kotak(2.7, 2.6, 2.7, TEMBOK, 0, 1.4, 0, 0.1).pintu(0.8, 1, 0, 2.31).jendela(2.7, 4.2, 2.7, 2, 3);
    const gigi = (l, y, n, w) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i / (n - 1) - 0.5) * l; r.pasang(new BoxGeometry(0.3, 0.32, 0.3), w, u, y, s * l / 2).pasang(new BoxGeometry(0.3, 0.32, 0.3), w, s * l / 2, y, u); } }; gigi(4.3, 1.64, 7, GADING); gigi(2.4, 4.14, 5, TEMBOK);
    for (const [x, z] of [[-2.2, 2.2], [2.2, 2.2], [2.2, -2.2]]) r.tabung(0.56, 0.62, 2, GADING, x, 0, z);
  },
  mercusuar: (r) => { r.kotak(2.2, 0.6, 2.2, GADING); for (let i = 0; i < 5; i++) r.tabung(0.72 - i * 0.07, 0.79 - i * 0.07, 0.92, i % 2 ? '#e2483a' : TEMBOK, 0, 0.6 + i * 0.92); r.tabung(0.72, 0.6, 0.16, TUA, 0, 5.2).pasang(new CylinderGeometry(0.34, 0.34, 0.6, 16), EMAS, 0, 5.66, 0, r.malam ? r.nyala : r.padat).pasang(new ConeGeometry(0.56, 0.6, 20), '#e2483a', 0, 6.26, 0); },
  perpusalex: (r) => { r.pasang(new CylinderGeometry(2.6, 2.6, 0.7, 44).rotateZ(-0.3), '#cfe6e4', 0, 1.35, 0).pasang(new CylinderGeometry(2.3, 2.3, 0.12, 44).translate(0, 0.38, 0).rotateZ(-0.3), KACA, 0, 1.35, 0).tabung(2.5, 2.6, 1.1, GADING, 0, 0, 0, 44); },
  payung: (r, warna = '#ef7a35') => { r.tabung(0.05, 0.05, 1.7, TUA, 0, 0, 0, 8).pasang(new ConeGeometry(1.05, 0.5, 8), warna, 0, 1.75, 0).kotak(0.9, 0.16, 0.42, TEMBOK, 0.7, 0.16, 0.7, 0.06); },
  felucca: (r) => { const layar = new BoxGeometry(1.5, 2.6, 0.06), p = layar.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, -0.62); layar.computeVertexNormals(); r.kotak(2.6, 0.42, 0.92, '#a8703c', 0, 0, 0, 0.2).kotak(2.7, 0.12, 1, TEMBOK, 0, 0.36, 0, 0.05).tabung(0.05, 0.06, 2.9, TUA, -0.2, 0.4, 0, 8).pasang(layar, '#fff6df', 0.55, 1.95, 0); },
  lampu: (r) => { r.tabung(0.16, 0.2, 0.14, TUA).tabung(0.05, 0.06, 2.1, TUA, 0, 0.1, 0, 10).kotak(0.5, 0.06, 0.06, TUA, 0, 2.02, 0, 0.02).pasang(new SphereGeometry(0.24, 16, 12), r.malam ? '#ffd45e' : '#fff3d0', 0, 2.36, 0, r.malam ? r.nyala : r.padat); },
};

// Bahan benda yang warnanya bebas: kendaraan dari logam bercat, tenda dan layar dari kain.
for (const [nomor, daftar] of [[RUPA.LOGAM, ['taksi', 'tuktuk', 'bus', 'jip', 'tramco', 'gerobak', 'lampu', 'bangku']], [RUPA.TENDA, ['tenda', 'payung', 'balon', 'felucca']], [RUPA.BULU, ['unta']]]) for (const n of daftar) { const buat = BANGUN[n]; BANGUN[n] = (r, ...isi) => r.pakai(nomor, () => buat(r, ...isi)); }

// Rumah belajar: satu, dua, tiga lantai, lalu markaz berkubah. Atap dan lisnya warna pemiliknya; `gelap`: lagi mati listrik.
export const rumahBelajar = (warna, lantai, gelap, malam) => {
  const r = new Rakit(malam && !gelap), n = Math.min(3, lantai), w = gelap ? '#6d7f78' : warna, tembok = gelap ? '#a9b2a6' : TEMBOK;
  for (let i = 0; i < n; i++) { r.kotak(1.16, 0.56, 1.16, tembok, 0, i * 0.6, 0, 0.07); for (const [a, b, x, z] of [[0.26, 0.05, 0, 0.59], [0.05, 0.26, 0.59, 0]]) r.pasang(new BoxGeometry(a, 0.32, b), r.malam ? NYALA[i] : TUA, x, i * 0.6 + 0.26, z, r.malam ? r.nyala : r.padat); r.kotak(1.24, 0.1, 1.24, w, 0, i * 0.6 + 0.53, 0, 0.04); }
  if (lantai > 3) r.kubah(0.5, w, 0, n * 0.6 + 0.02); else r.kotak(0.86, 0.2, 0.86, w, 0, n * 0.6 + 0.02);
  return r;
};

// Lantai tambahan di bawah model rumahnya, `n` tingkat.
export const TINGGI_LANTAI = 0.52;
export const lantaiRumah = (warna, n, gelap, malam) => {
  const r = new Rakit(malam && !gelap), w = gelap ? '#6d7f78' : warna, tembok = gelap ? '#a9b2a6' : TEMBOK;
  for (let i = 0; i < n; i++) {
    const y = i * TINGGI_LANTAI; r.kotak(1.24, TINGGI_LANTAI, 1.28, tembok, 0, y, 0, 0.06).kotak(1.34, 0.09, 1.38, w, 0, y + TINGGI_LANTAI - 0.09, 0, 0.04);
    for (const u of [-0.3, 0.3]) for (const [a, b, x, z] of [[0.24, 0.05, u, 0.645], [0.05, 0.24, 0.625, u]]) r.kotak(a + (a > b ? 0.08 : 0), 0.34, b + (b > a ? 0.08 : 0), w, x, y + 0.07, z, 0.02).pasang(new BoxGeometry(a > b ? a : 0.07, 0.25, b > a ? b : 0.07), r.malam ? NYALA[i % 3] : '#ffd76a', x, y + 0.24, z, r.malam ? r.nyala : r.padat);
  }
  return r;
};

// Pohon Talqeeh menurut tahapnya, 0 (tunas) sampai 5 (berbuah), di atas gundukan tanahnya.
export const TINGGI_POHON = [0.5, 0.95, 1.4, 1.9, 2.4, 2.4];
export const pohonTalqeeh = (tahap) => {
  const r = new Rakit(); r.tabung(0.62, 0.74, 0.16, '#8a5a30', 0, 0, 0, 28);
  if (!tahap) { r.di(0, 0.12, 0, 0, 1, () => { r.tabung(0.04, 0.05, 0.3, '#22b378', 0, 0, 0, 8); daun(r, 0.36, 0.17, 0.36, 0.5, '#22b378'); daun(r, 0.36, -0.17, 0.36, -0.5, '#17996a'); }); return r.jadi(); }
  r.di(-0.12 * TINGGI_POHON[tahap] / 2.4, 0.12, 0, 0, TINGGI_POHON[tahap] / 3, () => BANGUN.kurma(r, Math.max(0, tahap - 3))); return r.jadi();
};

/* ── Dadu dan uang ── */
// Dadu bergambar ikon; yang dilempar di papan dirakit monopoli-muka-dadu.js. Atas 1, depan 2, kanan 3, kiri 4, belakang 5, bawah 6. Sisinya 1, titik tengahnya di pusat dadu.
export const TITIK_DADU = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, -1], [-1, 1], [1, -1], [1, 1]], 5: [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
export const HADAP_DADU = { 1: [0, 0], 6: [Math.PI, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2] };   // putaran [x, z] supaya mata itu di atas
export const dadu3d = () => gabung([berupa(kotakBulat(1, 1, 1, 0.17, '#fffaf0'), RUPA.HALUS), ...Object.entries(HADAP_DADU).flatMap(([mata, [x, z]]) => {
  const balik = new Matrix4().makeRotationFromEuler(new Euler(x, 0, z)).invert();
  return TITIK_DADU[mata].map(([a, b]) => berwarna(new CylinderGeometry(mata === '1' ? 0.17 : 0.095, mata === '1' ? 0.17 : 0.095, 0.014, 24), mata === '1' || mata === '6' ? '#e2483a' : TUA).translate(a * 0.25, 0.497, b * 0.25).applyMatrix4(balik));
})]);
// Segepok uang berpita warna pemiliknya.
export const gepok = (pita) => [kotakBulat(0.62, 0.13, 0.35, 0.02, '#8fdcb0'), kotakBulat(0.17, 0.138, 0.36, 0.012, pita)].map(g => berupa(g, RUPA.HALUS));
