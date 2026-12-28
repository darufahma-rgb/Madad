/* Gerak dua dadu Talqeeh Boardgame di tengah papan: dikocok selama tombolnya ditahan, dilempar, memantul dua kali, lalu berhenti
   dengan mata yang benar di atas. Isinya hitungan letak dan putaran saja; gambarnya di monopoli-3d.js.
   Letaknya memakai satuan papan: tengah papan (0, 0, 0), permukaannya y = 0. */
import { Euler, Quaternion, Vector3 } from 'three';
import { HADAP_DADU } from './monopoli-mainan.js';

export const SISI_DADU = 2.35, LAMA_LEMPAR = 0.95, LAMA_DIAM = 1.25;   // lama jatuh sampai berhenti, lalu lama diam sebelum hilang (detik)
const KANAN = new Vector3(1, 0, -1).normalize(), DEPAN = new Vector3(1, 0, 1).normalize(), ATAS = new Vector3(0, 1, 0);   // kanan dan bawah di layar
// Digeser sedikit ke arah kamera, karena benda yang tinggi tampak naik dari kakinya. KOCOK: tempat dikocok, HENTI: tempat berhenti.
const KOCOK = 1.9, HENTI = 1.05;
export const TITIK_HENTI = DEPAN.clone().multiplyScalar(HENTI);
const SUDUT = 0.17, PANTUL = [0.42, 0.7, 0.88], TELAT = 0.05;   // SUDUT: bulatnya rusuk dadu. PANTUL: detik menyentuh papan. TELAT: dadu kedua menyusul
const POROS = [[0.6, 0.5, -0.62], [-0.42, 0.7, 0.57]].map(p => new Vector3(...p).normalize()), POROS2 = [[0.2, -0.3, 0.93], [0.9, 0.2, -0.38]].map(p => new Vector3(...p).normalize());

// Jarak pusat dadu ke titik terbawahnya pada putaran `q`, supaya dadunya tidak pernah menembus papan.
export const kakiDadu = (q) => ((0.5 - SUDUT) * (Math.abs(2 * (q.x * q.y + q.z * q.w)) + Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) + Math.abs(2 * (q.y * q.z - q.x * q.w))) + SUDUT) * SISI_DADU;
// Tinggi pantulan `t` detik sesudah dilepas dari ketinggian `awal`.
const pantulan = (t, awal) => {
  const [a, b, c] = PANTUL; if (t < a) { const x = t / a; return awal * (1 - x) + 5 * x * (1 - x); }
  if (t < b) { const x = (t - a) / (b - a); return 4.4 * x * (1 - x); } if (t < c) { const x = (t - b) / (c - b); return 1.2 * x * (1 - x); } return 0;
};
const halus = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

export class GerakDadu {
  constructor() { this.dadu = [0, 1].map(() => ({ p: new Vector3(), q: new Quaternion(), tinggi: 0, dari: new Vector3(), qDari: new Quaternion(), ke: new Vector3(), qKe: new Quaternion(), poros: new Vector3(), awal: 0, pantul: 0 })); this.q = new Quaternion(); this.selesai(); }
  selesai() { this.mulai = this.lepas = this.batal = this.hasil = null; this.terbang = false; }
  get aktif() { return this.mulai != null; }

  // Mulai dikocok. `berhenti` tanpa lemparan membatalkannya.
  kocok(w) { this.selesai(); this.mulai = w; }
  berhenti(w) { if (this.aktif && this.lepas == null) this.batal = w; }
  // Dadu yang belum dikocok dikocok sendiri dulu selama `tunda` detik.
  lempar(w, hasil, tunda = 0.3) { if (!this.aktif || this.lepas != null) { this.kocok(w); this.lepas = w + tunda; } else this.lepas = w; this.batal = null; this.hasil = hasil; }

  goncang(t) {
    this.dadu.forEach((d, i) => {
      const a = t * 8.5 + i * Math.PI; d.q.setFromAxisAngle(POROS[i], t * 11 + i).multiply(this.q.setFromAxisAngle(POROS2[i], t * 7));
      d.p.set(0, 2.9 + Math.sin(t * 23 + i * 2.1) * 0.3, 0).addScaledVector(KANAN, Math.cos(a) * 1.8).addScaledVector(DEPAN, KOCOK + Math.sin(a) * 1.8); d.tinggi = d.p.y - kakiDadu(d.q);
    });
  }
  // Dari letaknya sekarang ke tempat berhentinya. Yang sedang di kanan jatuh di kanan, jadi keduanya tidak bersilangan.
  lontar() {
    const [a, b] = this.dadu, tukar = a.p.dot(KANAN) > b.p.dot(KANAN) ? 1 : -1; this.terbang = true;
    this.dadu.forEach((d, i) => {
      const sisi = i ? -tukar : tukar, [x, z] = HADAP_DADU[this.hasil[i]]; d.dari.copy(d.p); d.qDari.copy(d.q); d.awal = Math.max(0, d.tinggi); d.pantul = 0;
      d.ke.copy(TITIK_HENTI).addScaledVector(KANAN, sisi * 1.78).addScaledVector(DEPAN, sisi * 0.24); d.qKe.setFromAxisAngle(ATAS, Math.PI / 4 + (sisi > 0 ? -0.36 : 0.3)).multiply(this.q.setFromEuler(new Euler(x, 0, z)));
      d.poros.set(0, 0.25, 0).addScaledVector(DEPAN, -0.8 * sisi).addScaledVector(KANAN, 0.6).normalize();
    });
  }
  /* Letak pada waktu `w`. Hasilnya null kalau tidak ada dadu, atau { besar, tapak, berhenti }: `tapak` nomor dadu yang baru saja
     menyentuh papan, `berhenti` benar satu kali saat keduanya diam. `diam`: tanpa gerakan, langsung hasilnya. */
  hitung(w, diam) {
    if (!this.aktif) return null;
    if (this.batal != null && w - this.batal > 0.25) { this.selesai(); return null; }
    if (this.lepas == null || w < this.lepas) { if (diam) return null; this.goncang(w - this.mulai); return { besar: halus((w - this.mulai) / 0.16) * (this.batal == null ? 1 : 1 - halus((w - this.batal) / 0.25)), tapak: [], berhenti: false }; }
    const t = diam ? LAMA_LEMPAR + w - this.lepas : w - this.lepas, sisa = LAMA_LEMPAR + LAMA_DIAM - t; if (sisa <= 0) { this.selesai(); return null; }
    if (!this.terbang) { this.goncang(this.lepas - this.mulai); this.lontar(); this.usai = false; }
    const tapak = [];
    this.dadu.forEach((d, i) => {
      const u = Math.max(0, t - i * TELAT), e = 1 - (1 - Math.min(1, u / PANTUL[2])) ** 2; d.q.setFromAxisAngle(d.poros, (1 - e) * (10 + i * 2)).multiply(d.qKe); if (u < 0.25) { this.q.copy(d.q); d.q.copy(d.qDari).slerp(this.q, halus(u / 0.25)); }
      d.tinggi = pantulan(u, d.awal); d.p.lerpVectors(d.dari, d.ke, e); d.p.y = d.tinggi + kakiDadu(d.q);
      const n = PANTUL.filter(x => u >= x).length; if (n > d.pantul) { if (n < 3) tapak.push(i); d.pantul = n; }
    });
    const berhenti = !this.usai && t >= LAMA_LEMPAR; if (berhenti) this.usai = true;
    return { besar: halus(sisa / 0.2), tapak, berhenti, umur: t - LAMA_LEMPAR };
  }
}
