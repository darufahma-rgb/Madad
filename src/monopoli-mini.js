/* Benda kecil di atas tiap petak Talqeeh Boardgame: diorama tempatnya (monopoli-tempat.js), hadiah, kitab, jam pasir, dan kawan-kawannya.
   Bentuk tempat di MINI yang lebih sederhana dipakai untuk ikonnya (scripts/aset-monopoli/benda.js). Semuanya
   satu benda saja di kartu grafis, tapi tiap petak punya pegas sendiri: memantul waktu diinjak, menciut waktu rumah belajar berdiri di
   situ, dan bergantian melonjak pelan supaya papannya tidak pernah diam. Dipakai monopoli-3d.js. */
import { BoxGeometry, ConeGeometry, CylinderGeometry, Float32BufferAttribute, MeshDepthMaterial, Mesh, SphereGeometry, Vector4 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BANGUN, Rakit, gabung } from './monopoli-mainan.js';
import { dalamPetak, letak3d } from './monopoli-letak.js';
import { lapis } from './monopoli-kilau.js';
import { bahanBangunan } from './monopoli-bangunan.js';
import { alasTempat, TEMPAT, TINGGI_ALAS } from './monopoli-tempat.js';
import { WARNA_KAWASAN } from './monopoli-peta.js';

const KREM = '#fff1d6', PUTIH = '#ffffff', TUA = '#0b4a38', EMAS = '#ffc531', KACA = '#2c7f8f', KAYU = '#a8703c', JINGGA = '#ef7a35', MERAH = '#e2483a', BIRU = '#2f86d1', HIJAU = '#17a06b', MUDA = '#e0527f';
const tiru = (jenis, besar, ...isi) => (r) => r.di(0, 0, 0, 0, besar, () => r.bangun(jenis, ...isi));
const pagar = (r, w, h, d, warna, atap, kolom = 2) => { r.kotak(w, h, d, warna, 0, 0, 0, 0.06).kotak(w + 0.08, 0.08, d + 0.08, atap, 0, h, 0, 0.03); for (let i = 0; i < kolom; i++) { const u = (i - (kolom - 1) / 2) / kolom; for (const [a, b, x, z] of [[w * 0.2, 0.03, u * w, d / 2], [0.03, d * 0.2, w / 2, u * d]]) r.kotak(a, h * 0.3, b, KACA, x, h * 0.5, z, 0); } };
const buku = (r, y, warna, putar = 0, w = 0.86, d = 0.6) => r.di(0, y, 0, putar, 1, () => r.kotak(w, 0.15, d, warna, 0, 0, 0, 0.03).kotak(w - 0.06, 0.09, d, PUTIH, 0.05, 0.03, 0.02, 0));

export const MINI = {
  // Tempat
  flat: (r) => tiru('flat', r.model.flat ? 0.35 : 0.4, KREM, JINGGA, 2.4)(r), wisma: (r) => { pagar(r, 1, 0.86, 0.8, PUTIH, MERAH, 3); r.kotak(0.3, 0.46, 0.06, TUA, 0, 0, 0.42, 0.02).tabung(0.02, 0.02, 0.5, TUA, 0.3, 0.92, 0, 6).kain(0.3, 0.1, 0.02, MERAH, 0.46, 1.3, 0).kain(0.3, 0.1, 0.02, PUTIH, 0.46, 1.2, 0); },
  kampus: (r) => { r.kotak(1.24, 0.1, 0.86, KREM, 0, 0).kotak(1.1, 0.56, 0.56, PUTIH, 0, 0.1, -0.1, 0.04); for (let i = 0; i < 4; i++) r.tabung(0.05, 0.06, 0.54, KREM, -0.42 + i * 0.28, 0.1, 0.3, 10); r.kotak(1.2, 0.1, 0.86, HIJAU, 0, 0.64, 0, 0.03).pasang(new CylinderGeometry(0.02, 0.62, 0.3, 4).rotateY(Math.PI / 4).scale(1.2, 1, 0.8), HIJAU, 0, 0.88, 0); },
  menara: (r) => { if (r.model.menara && r.model.masjid) { r.di(0.2, 0, -0.08, 0, 0.165, () => r.bangun('masjid')).di(-0.44, 0, 0.26, 0, 0.17, () => r.bangun('menara')); return; } r.kotak(0.86, 0.5, 0.76, KREM, 0.08, 0, 0, 0.05).kubah(0.28, HIJAU, 0.16, 0.5).tabung(0.1, 0.13, 1.1, KREM, -0.42, 0, 0.12, 14).tabung(0.16, 0.12, 0.08, EMAS, -0.42, 0.86, 0.12, 14).pasang(new ConeGeometry(0.11, 0.3, 12), HIJAU, -0.42, 1.24, 0.12); },
  kubah: (r) => { if (r.model.masjid) { r.di(0, 0, 0, 0, 0.23, () => r.bangun('masjid')); return; } r.kotak(1.16, 0.46, 0.96, KREM, 0, 0, 0, 0.05).kubah(0.36, HIJAU, 0, 0.46).pintu(0.2, 0.26, 0.32, 0.5, 2); for (const x of [-0.5, 0.5]) r.tabung(0.07, 0.09, 1.05, KREM, x, 0, x > 0 ? -0.4 : 0.4, 12).pasang(new ConeGeometry(0.1, 0.22, 12), EMAS, x, 1.14, x > 0 ? -0.4 : 0.4); },
  pasar: tiru('toko', 0.5, MUDA), nil: (r) => { r.tabung(0.62, 0.66, 0.08, '#45c4e0', 0, 0, 0, 28).di(0, 0.05, 0, Math.PI / 4, 0.42, () => BANGUN.felucca(r)); },
  kbri: (r) => { pagar(r, 1.1, 0.62, 0.8, PUTIH, MERAH, 3); r.pasang(new CylinderGeometry(0.02, 0.66, 0.34, 4).rotateY(Math.PI / 4).scale(1.1, 1, 0.84), JINGGA, 0, 0.86, 0).tabung(0.02, 0.02, 1.15, TUA, 0.56, 0, 0.46, 6).kain(0.34, 0.12, 0.02, MERAH, 0.36, 1.04, 0.46).kain(0.34, 0.12, 0.02, PUTIH, 0.36, 0.92, 0.46); },
  piramida: tiru('piramida', 0.25), sphinx: tiru('sphinx', 0.32), tenda: tiru('tenda', 0.42), kuil: tiru('kuil', 0.25), obelisk: tiru('obelisk', 0.26), balon: tiru('balon', 0.34, MERAH), unta: tiru('unta', 0.5), qaitbay: tiru('qaitbay', 0.26), mercusuar: tiru('mercusuar', 0.23), payung: (r) => { r.tabung(0.62, 0.66, 0.07, '#f4dca6', 0, 0, 0, 24).di(-0.1, 0.06, 0, 0, 0.6, () => BANGUN.payung(r, JINGGA)); },
  perpusalex: tiru('perpusalex', 0.24), abbas: tiru('masjid', 0.22, KREM, BIRU), museum: (r) => MINI.kampus(r), gunung: (r) => { r.pasang(new ConeGeometry(0.56, 0.9, 6), '#c97f3c', -0.1, 0.45, 0).pasang(new ConeGeometry(0.38, 0.56, 5), '#b86d2f', 0.36, 0.28, 0.16).pasang(new ConeGeometry(0.2, 0.32, 6), KREM, -0.1, 0.77, 0); },
  oasis: (r) => { r.tabung(0.6, 0.64, 0.08, '#4fd0cf', 0, 0, 0, 26).di(-0.2, 0.05, 0, 0.3, 0.4, () => BANGUN.kurma(r)).di(0.3, 0.05, 0.14, 1.2, 0.28, () => BANGUN.kurma(r)); }, taman: (r) => { r.kotak(1.2, 0.07, 0.9, '#74d07c', 0, 0, 0, 0.03).di(-0.26, 0.05, 0, 0, 0.44, () => BANGUN.pohon(r, 1)).di(0.3, 0.05, 0.12, 1, 0.34, () => BANGUN.pohon(r, 2)); },
  nubia: (r) => { r.kotak(0.62, 0.46, 0.62, '#4cb6e0', -0.24, 0, 0, 0.05).kubah(0.26, PUTIH, -0.24, 0.46).kotak(0.5, 0.36, 0.56, '#ffcf5a', 0.36, 0, 0.06, 0.05).kotak(0.16, 0.26, 0.04, MERAH, 0.36, 0, 0.35, 0).kotak(0.18, 0.3, 0.04, JINGGA, -0.24, 0, 0.32, 0); },
  bendungan: (r) => { for (let i = 0; i < 4; i++) r.kotak(0.2, 0.62, 0.5, '#d9dfdb', -0.45 + i * 0.3, 0, 0, 0.03).kotak(0.12, 0.4, 0.1, '#45c4e0', -0.3 + i * 0.3, 0, 0.24, 0.02); r.kotak(1.28, 0.1, 0.56, '#aab8b2', 0, 0.6, 0, 0.03).kotak(1.28, 0.06, 0.4, '#45c4e0', 0, 0, 0.42, 0.02); },
  jembatan: (r) => { r.kotak(1.3, 0.09, 0.42, KREM, 0, 0.42, 0, 0.03); for (const x of [-0.42, 0.42]) r.kotak(0.2, 0.96, 0.5, '#f8e2b4', x, 0, 0, 0.04).pasang(new ConeGeometry(0.16, 0.24, 4).rotateY(Math.PI / 4), BIRU, x, 1.08, 0); r.kotak(1.3, 0.05, 0.86, '#45c4e0', 0, 0, 0, 0.02); },
  // Petak istimewa
  mulai: (r) => { if (r.model.gapura) { r.di(0, 0, 0, 0, 1.06, () => r.bangun('gapura')); return; } for (const x of [-0.8, 0.8]) r.kotak(0.26, 1.5, 0.26, KREM, x, 0, 0, 0.05).bola(0.15, EMAS, x, 1.62); r.kotak(1.96, 0.34, 0.3, EMAS, 0, 1.16, 0, 0.08); for (let i = 0; i < 5; i++) r.kain(0.24, 0.28, 0.03, [MERAH, BIRU, PUTIH, JINGGA, MUDA][i], -0.52 + i * 0.26, 0.86, 0.02, true); },
  tramco: (r) => { r.kotak(2, 0.08, 0.9, '#5d6f78', 0, 0, 0, 0.03).di(0, 0.06, 0, 0, 0.5, () => r.bangun('tramco')); }, daurah: (r) => { r.kotak(1.5, 0.94, 0.09, HIJAU, 0, 0.42, 0, 0.04).kotak(1.62, 0.08, 0.13, KAYU, 0, 0.38, 0, 0.02).kotak(1.62, 0.08, 0.13, KAYU, 0, 1.34, 0, 0.02).kotak(0.8, 0.07, 0.02, PUTIH, -0.2, 1.08, 0.05, 0).kotak(1.1, 0.07, 0.02, PUTIH, -0.05, 0.88, 0.05, 0).kotak(0.5, 0.07, 0.02, EMAS, -0.35, 0.68, 0.05, 0); for (const x of [-0.6, 0.6]) r.kotak(0.08, 0.5, 0.3, KAYU, x, 0, 0, 0.02); },
  syuun: (r) => { for (const y of [0, 1.3]) r.tabung(0.5, 0.5, 0.14, KAYU, 0, y, 0, 26); for (let i = 0; i < 3; i++) r.tabung(0.045, 0.045, 1.2, EMAS, Math.cos(i * 2.1) * 0.4, 0.12, Math.sin(i * 2.1) * 0.4, 8); r.pasang(new CylinderGeometry(0.34, 0.05, 0.56, 22), '#cdeef2', 0, 1, 0).pasang(new CylinderGeometry(0.05, 0.34, 0.56, 22), '#cdeef2', 0, 0.44, 0).pasang(new CylinderGeometry(0.02, 0.3, 0.26, 18), EMAS, 0, 0.29, 0).pasang(new CylinderGeometry(0.24, 0.12, 0.16, 18), EMAS, 0, 0.94, 0); },
  kejutan: (r) => { r.kotak(0.82, 0.62, 0.82, MERAH, 0, 0, 0, 0.07).kotak(0.92, 0.18, 0.92, JINGGA, 0, 0.6, 0, 0.05).kotak(0.18, 0.8, 0.94, EMAS, 0, 0, 0, 0.03).kotak(0.94, 0.8, 0.18, EMAS, 0, 0, 0, 0.03); for (const s of [-1, 1]) r.pasang(new SphereGeometry(0.18, 14, 10).scale(1.25, 0.72, 0.6).rotateZ(s * 0.5), EMAS, s * 0.2, 0.9, 0); r.bola(0.09, EMAS, 0, 0.86); },
  kitab: (r) => { buku(r, 0, HIJAU, 0.12); buku(r, 0.16, MERAH, -0.16, 0.8, 0.56); buku(r, 0.32, BIRU, 0.3, 0.74, 0.52); r.di(0, 0.5, 0, Math.PI / 4, 1, () => { for (const s of [-1, 1]) r.pasang(new RoundedBoxGeometry(0.4, 0.05, 0.5, 2, 0.02).rotateZ(s * 0.3), PUTIH, s * 0.19, 0.06, 0); }); },
  kartu: (r) => r.di(0, 0, 0, Math.PI / 4, 1, () => { for (const s of [-1, 1]) r.pasang(new RoundedBoxGeometry(0.08, 0.72, 0.5, 2, 0.02).rotateZ(s * 0.5), KAYU, s * 0.02, 0.28, 0).pasang(new RoundedBoxGeometry(0.46, 0.06, 0.62, 2, 0.02).rotateZ(s * 0.42), HIJAU, s * 0.22, 0.6, 0).pasang(new RoundedBoxGeometry(0.42, 0.07, 0.56, 2, 0.02).rotateZ(s * 0.42), PUTIH, s * 0.21, 0.65, 0); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) r.pasang(new BoxGeometry(0.26, 0.012, 0.035).rotateZ(s * 0.42), TUA, s * 0.2, 0.69, -0.16 + i * 0.15); }),
};

const GERAK = `{ vec4 kP = uPetak[int(aPusat.z + 0.5)]; transformed.xz = aPusat.xy + (transformed.xz - aPusat.xy) * kP.x; transformed.y = transformed.y * kP.y + kP.z; transformed.x += transformed.y * kP.w; transformed.z -= transformed.y * kP.w; }`;

export class BendaPetak {
  // `petak`: 24 petak dari petakPeta(). `kilau`: Kilau. `model`: bangunan 3D yang sudah dimuat.
  constructor(petak, kilau, diam, { model = {}, malam, tajam } = {}) {
    this.diam = diam; this.nilai = Array.from({ length: 24 }, () => new Vector4(1, 1, 0, 0)); this.isi = petak.map(p => ({ kawasan: !!p.kawasan, b: 1, vb: 0, g: 0, vg: 0, ada: true }));
    const pusat = (g, x, z, i) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([x, z, i], k * 3); g.setAttribute('aPusat', new Float32BufferAttribute(a, 3)); return g; };
    const foto = {}, terang = [], u = { uPetak: { value: this.nilai } }, semua = petak.map((p, i) => {
      const r = new Rakit(malam, model), q = letak3d(i), [x, z] = q.pojok ? (p.gambar === 'mulai' ? [q.x - 1.02, q.z - 1.02] : [q.x - 0.56, q.z - 0.56]) : dalamPetak(i, 0, p.kawasan ? -0.76 : -0.42), jenis = MINI[p.gambar] || MINI.flat;
      if (p.kawasan && TEMPAT[p.nama]) r.di(x, TINGGI_ALAS, z, q.samping ? Math.PI / 2 : 0, 1, () => TEMPAT[p.nama][1](r)); else r.di(x, 0.01, z, q.pojok ? Math.PI / 4 : 0, q.pojok ? 0.82 : p.kawasan ? 0.94 : 1, () => jenis(r)); if (r.nyala.length) terang.push(pusat(r.jadiNyala(), x, z, i)); r.foto.forEach(q => (foto[q.jenis] ||= []).push(pusat(model[q.jenis].kecil.clone().applyMatrix4(q.m), x, z, i))); return r.padat.length ? pusat(r.jadi(), x, z, i) : null;
    }).filter(Boolean);
    const pasang = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPusat; uniform vec4 uPetak[24];').replace('#include <begin_vertex>', `#include <begin_vertex>\n${GERAK}`); };
    this.bahan = kilau.bahan({ ukir: true, vertexColors: true, roughness: 0.55, awal: pasang, kunci: 'mini' }); this.gelap = new MeshDepthMaterial(); this.gelap.onBeforeCompile = pasang; this.gelap.customProgramCacheKey = () => 'mini-bayang';
    const geo = gabung(semua); this.m = new Mesh(geo, this.bahan); this.m.customDepthMaterial = this.gelap; this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; lapis(this.m);
    // Jendela dan lampu yang menyala di map malam.
    this.terang = terang.length ? [new Mesh(gabung(terang), kilau.bahanNyala({ vertexColors: true, awal: pasang, kunci: '-mini' }))] : []; this.terang.forEach(m => { m.frustumCulled = false; this.m.add(lapis(m)); });
    // Yang bangunannya dari model: satu benda tiap jenis, ikut pegas yang sama.
    this.lain = Object.entries(foto).map(([jenis, d]) => { const m = new Mesh(mergeGeometries(d), bahanBangunan(kilau, model[jenis], { malam, tajam, awal: pasang, kunci: '-mini' })); m.customDepthMaterial = this.gelap; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; d.forEach(g => g.dispose()); this.m.add(lapis(m)); return m; });
  }
  // Petak yang sudah ada rumahnya: bendanya menciut. `awal`: tanpa gerakan.
  atur(i, ada, awal) { const x = this.isi[i]; if (x.ada === ada) return false; x.ada = ada; if (awal || this.diam) x.b = ada ? 1 : 0; this.gerakBayang = true; return true; }
  injak(i, kuat = 1) { const x = this.isi[i]; x.vg -= 7.5 * kuat; }
  // Mengembalikan true saat bayangannya perlu dihitung ulang.
  gerak(w, dt) {
    const h = Math.min(dt, 0.033); let selesai = true;
    this.isi.forEach((x, i) => {
      const ke = x.ada ? 1 : 0; x.vb += ((ke - x.b) * 170 - x.vb * 15) * h; x.b += x.vb * h; x.vg += (-x.g * 260 - x.vg * 11) * h; x.g += x.vg * h; if (Math.abs(ke - x.b) > 0.01) selesai = false;
      // Gelombang kecil yang berkeliling papan.
      const a = this.diam ? 0 : Math.max(0, Math.sin(w * 1.5 - i * (Math.PI / 6))) ** 14, b = Math.max(0, x.b), g = Math.max(-0.45, Math.min(0.5, x.g)) + a * 0.1 * (x.kawasan ? 0.7 : 1.4);
      this.nilai[i].set(b * (1 - g * 0.5), b * (1 + g), a * (x.kawasan ? 0.05 : 0.16), this.diam ? 0 : x.vg * 0.006 + (x.kawasan ? 0 : Math.sin(w * 1.9 + i) * 0.02));
    });
    if (this.gerakBayang && selesai) { this.gerakBayang = false; return true; } return false;
  }
  dispose() { [this.m, ...this.lain, ...this.terang].forEach(m => { m.geometry.dispose(); m.material.dispose(); }); this.gelap.dispose(); }
}

// Alas timbul di petak yang bisa dimiliki, tetap ada waktu tempatnya diganti rumah belajar.
export const alasPetak = (petak) => {
  const r = new Rakit(); petak.forEach((p, i) => { if (!p.kawasan) return; const [x, z] = dalamPetak(i, 0, -0.76); r.di(x, 0, z, letak3d(i).samping ? Math.PI / 2 : 0, 1, () => alasTempat(r, p, WARNA_KAWASAN[p.kawasan])); });
  return r;
};

// Dua tumpuk kartu di tengah papan, dan pinggiran emasnya.
export const tumpukanKartu = () => {
  const r = new Rakit(); for (const [x, z, a, b, isi] of [[3.35, -3.35, HIJAU, PUTIH, 'kartu'], [-3.35, -3.35, JINGGA, KREM, 'kejutan']]) r.di(x, 0.01, z, Math.PI / 4, 1, () => { for (let i = 0; i < 7; i++) r.di(0, i * 0.055, 0, Math.sin(i * 2.3) * 0.07, 1, () => r.kotak(1.5, 0.05, 1.04, i === 6 ? a : i % 2 ? b : '#f3ead0', 0, 0, 0, 0.02)); r.kotak(1.28, 0.02, 0.84, b, 0, 0.375, 0, 0.01).di(0, 0.38, 0, -Math.PI / 4, 0.7, () => MINI[isi](r)); });
  return r;
};
