/* Adegan (cutscene) di papan 3D Talqeeh Boardgame: panggung kecil bangkit dari tengah papan seperti buku pop-up, kameranya turun
   mendekat, karakter pemainnya masuk, lalu naskahnya (monopoli-adegan.js) dimainkan. Dipakai monopoli-3d.js: memakai dunia, cahaya, dan
   bahan yang sama, jadi tidak ada kanvas kedua. Bendanya dirakit saat adegannya mulai, beberapa tiap gambar supaya HP tidak
   tersendat, dan dibuang sesudahnya. */
import { Group, Mesh, Vector3 } from 'three';
import { Rakit } from './monopoli-mainan.js';
import { lapis } from './monopoli-kilau.js';
import { pasangBangunan } from './monopoli-bangunan.js';
import { LATAR, rakitAlat } from './monopoli-alat.js';
import { TEMPAT } from './monopoli-tempat.js';
import { adeganUntuk } from './monopoli-adegan.js';

const JEDA = Math.PI / 4, TINGGI_LANTAI = 0.36, BADAN = 0.7, BESAR_ORANG = 0.96, PITA = [0.08, 0.23], MASUK = [3.1, 1.6];
const PESTA = ['#ffc531', '#e0527f', '#2f86d1', '#17a06b', '#ef7a35', '#ffffff'], ASAP = ['#ffffff', '#eef3f0', '#dfe8e4'], DEBU = ['#e8d3a2', '#d8bd84', '#fff6df'], AIR = ['#8fdcf5', '#d8f4fc', '#5cc4e6'];
const { min, max, sin, cos, PI } = Math, jepit = (x) => min(1, max(0, x)), lembut = (x) => { const u = jepit(x); return u * u * (3 - 2 * u); };
const meletup = (x) => { const u = jepit(x) - 1; return 1 + 2.7 * u ** 3 + 1.7 * u ** 2; };
// Yang bergerak tidak ikut peta bayangan, tapi punya bayangan lembut sendiri di kakinya.
const BERGERAK = ['ke', 'jalan', 'lompat', 'muncul', 'hilang', 'putar'];

export class Bioskop {
  constructor(dunia) { this.d = dunia; this.k = 0; this.kini = null; this.lihat = new Vector3(); this.arah = new Vector3(); this.v = new Vector3(); this.sudut = { a: 0, e: 0.46, r: 16 }; }
  get main() { return !!this.kini && this.kini.tutup == null; }

  /* `apa`: lihat adeganUntuk. `siapa`: nomor pemainnya. `selesai`: dipanggil sekali, waktu panggungnya mulai turun atau dilewati. */
  putar(apa, siapa, selesai, bunyi) {
    this.buang(); const d = this.d, A = adeganUntuk(apa); if (!A) return selesai?.();
    const akar = new Group(), isi = new Group(), malam = !!A.malam || d.malam; akar.rotation.y = JEDA; isi.position.y = TINGGI_LANTAI; akar.add(isi); d.adegan.add(akar);
    const x = this.kini = { A, akar, isi, siapa, selesai, bunyi, t: 0, no: 0, sampah: [], rakitan: [], benda: {}, kerja: [], alur: [...A.alur].sort((a, b) => a[0] - b[0]), malam };
    const [tanah, latar] = LATAR[A.latar], warna = A.tanah || (A.tempat ? TEMPAT[A.tempat][0] : tanah);
    akar.add(this.rakit(x, r => { r.kotak(7.5, 0.34, 6.1, '#0b4a38', 0, -0.04, -0.1, 0.16).kotak(7.32, 0.08, 5.92, '#ffc531', 0, 0.24, -0.1, 0.03).kotak(7.1, 0.06, 5.7, warna, 0, 0.3, -0.1, 0.02); }, true));
    const hias = this.rakit(x, latar, true); x.latar = hias; isi.add(hias);
    const bergerak = new Set(A.alur.filter(a => BERGERAK.includes(a[2])).map(a => a[1])), nanti = new Set(A.alur.filter(a => a[2] === 'muncul').map(a => a[1])); let urut = 0;
    const susun = (id, ...lain) => x.rakitan.push(() => pasang(id, ...lain)), pasang = (id, bentuk, px, pz, putar = 0, besar = 1, y = 0, jari = 0) => {
      const diam = !bergerak.has(id), m = this.rakit(x, bentuk, diam), g = new Group(); g.add(m); g.position.set(px, y, pz); m.rotation.y = putar; isi.add(g);
      const b = !diam || jari ? this.bayang(x, jari || 0.75 * besar) : null, o = x.benda[id] = { g, m, b, besar, muncul: nanti.has(id) ? null : 0.12 + urut++ * 0.045, goyang: null, lompat: null, orang: !!jari, fase: urut * 1.7, skala: 0 };
      if (b) isi.add(b); m.scale.setScalar(0.001); return o;
    };
    for (const [id, [alat, px, pz, putar, besar, y]] of Object.entries(A.benda || {})) { const [nama, ...lain] = [].concat(alat); susun(id, r => rakitAlat(r, nama, ...lain), px, pz, putar, besar, y); }
    for (const [id, [jenis, px, pz, putar]] of Object.entries(A.orang || {})) { bergerak.add(id); susun(id, r => rakitAlat(r, 'orang', jenis), px, pz, putar, BESAR_ORANG, 0, 0.62); }
    x.rakitan.unshift(() => this.tokoh(x));
    akar.scale.set(1, 0.001, 1); this.efek('cincin', 0, 0.4); bunyi?.('muncul');
  }
  // Satu benda dari Rakit; `diam`: ikut membayangi panggungnya.
  rakit(x, bentuk, diam) {
    const d = this.d, r = new Rakit(x.malam, d.model), g = new Group(); bentuk(r);
    const jaring = (geo, bahan, bayang) => { const m = new Mesh(geo, bahan); m.castShadow = bayang; m.receiveShadow = true; x.sampah.push(geo); g.add(lapis(m)); return m; };
    if (r.padat.length) jaring(r.jadi(), d.bahan, diam); const n = r.jadiNyala(); if (n) g.userData.nyala = jaring(n, d.nyala, false);
    if (r.foto.length) x.sampah.push(...pasangBangunan(g, d.kilau, r.foto, d.model, { malam: x.malam, tajam: d.r.capabilities.getMaxAnisotropy(), bayang: diam }));
    return g;
  }
  bayang(x, r) { const b = this.d.bayangan(r); b.rotation.y = -JEDA; b.position.y = 0.02; b.userData.r = r; return b; }
  // Karakter pemainnya: bidak 3D-nya sendiri, atau gambarnya kalau modelnya tidak ada.
  tokoh(x) {
    const d = this.d, p = d.pion[x.siapa], A = x.A, g = new Group(), [px, pz] = A.diam ? A.aku : MASUK; let bidak = null;
    // Pemerannya dibuat sekali tiap pemain, lalu dipakai lagi di adegan berikutnya.
    if (p.isi) { if (!p.pemeran) { p.pemeran = new p.Bidak(p.isi, { tajam: d.r.capabilities.getMaxAnisotropy(), diam: d.diam, tegak: true, kilau: d.kilau, cahaya: p.cahaya?.cahaya }); p.pemeran.g.traverse(o => { o.castShadow = false; }); d.buang.push(p.pemeran); } bidak = p.pemeran; bidak.hadapDiam = bidak.arah = bidak.tuju = 0; bidak.sisa = 0; bidak.muka('biasa'); bidak.main('diam', 0); g.add(bidak.g); }
    else { const m = new Mesh(p.badan.geometry, p.badan.material); m.scale.set(p.besar, p.besar, 1); m.renderOrder = 3; g.add(m); }
    g.scale.setScalar(0.001); g.position.set(px, A.y || 0, pz); x.isi.add(g); const b = this.bayang(x, 0.75); x.isi.add(b);
    x.aku = { g, b, bidak, jalan: null, ke: 0, lompat: null }; if (!A.diam) x.kerja.push({ mulai: 0.38, lama: 0.62, awal: () => this.langkah(...A.aku, 0.62) });
  }
  langkah(kx, kz, lama) { const a = this.kini.aku; a.jalan = { dari: [a.g.position.x, a.g.position.z], ke: [kx, kz], mulai: this.kini.t, lama }; a.ke = Math.atan2(kx - a.g.position.x, kz - a.g.position.z); }

  /* ── Perintah naskah ── */
  perintah([, id, apa, ...isi]) {
    const x = this.kini, w = x.t; if (id === '*') return this.efek(apa, ...isi);
    if (id === 'aku') {
      const a = x.aku; if (apa === 'jalan') return this.langkah(...isi);
      if (apa === 'laku') { if (a.bidak) a.bidak.laku(isi[0], isi[1]); else a.lompat = { mulai: w, kali: 1 }; return; }
      if (apa === 'bawa') { const m = this.rakit(x, r => rakitAlat(r, ...[].concat(isi[0])), false); m.position.set(0, 0.62, 0.62); m.scale.setScalar(0.9); a.g.add(m); m.scale.setScalar(0.9 / BADAN); m.position.multiplyScalar(1 / BADAN); a.bawa = m; a.bidak?.laku('angkat', 'senang'); a.angkat = true; return; }
      if (apa === 'lepas' && a.bawa) { const m = a.bawa; x.isi.attach(m); a.bawa = null; a.angkat = false; const y = m.position.y; x.kerja.push({ mulai: w, lama: 0.22, saat: u => { m.position.y = y * (1 - u * u); } }); }
      return;
    }
    const o = x.benda[id], p = o.g.position;
    if (apa === 'ke' || apa === 'jalan') {
      const [kx, ky, kz, lama, naik = 0] = apa === 'ke' ? isi : [isi[0], 0, isi[1], isi[2]], a = [p.x, p.y, p.z]; if (apa === 'jalan') o.lompat = { mulai: w, kali: Math.round(lama / 0.24), tinggi: 0.12, lama };
      x.kerja.push({ mulai: w, lama, saat: u => { const h = lembut(u); p.set(a[0] + (kx - a[0]) * h, a[1] + (ky - a[1]) * h + sin(u * PI) * naik, a[2] + (kz - a[2]) * h); } });
    } else if (apa === 'lompat') o.lompat = { mulai: w, kali: isi[0] || 1, tinggi: 0.42, lama: (isi[0] || 1) * 0.36 };
    else if (apa === 'goyang') o.goyang = { mulai: w, lama: isi[0] };
    else if (apa === 'putar') { const a = o.m.rotation.y; x.kerja.push({ mulai: w, lama: isi[1], saat: u => { o.m.rotation.y = a + isi[0] * lembut(u); } }); }
    else if (apa === 'besar') { const a = o.besar; x.kerja.push({ mulai: w, lama: isi[1], saat: u => { o.besar = a * (1 + (isi[0] - 1) * lembut(u)); } }); }
    else if (apa === 'padam') { if (o.m.userData.nyala) o.m.userData.nyala.visible = false; }
    else if (apa === 'muncul') { o.muncul = w; const [a, , b] = this.titik([p.x, p.y, p.z]); this.d.efek.sembur(a, TINGGI_LANTAI + p.y + 0.4, b, { n: 8, warna: DEBU, laju: 1.5, atas: 1.2, besar: 1, umur: 0.45 }); }
    else if (apa === 'hilang') o.hilang = w;
  }
  // Titik di panggung → titik di dunia.
  titik([x, y, z]) { this.v.set(x, 0, z).applyAxisAngle(new Vector3(0, 1, 0), JEDA); return [this.v.x, y + TINGGI_LANTAI, this.v.z]; }
  efek(apa, ...isi) {
    const e = this.d.efek, x = this.kini; if (apa === 'bunyi') return x.bunyi?.(isi[0]);
    if (apa === 'koin') return e.koin(this.titik(isi[0]), this.titik(isi[1]), isi[2]);
    if (apa === 'cincin') { const [a, , b] = this.titik([isi[0], 0, isi[1]]); return e.cincin(a, b, '#ffc531', { dari: 0.6, ke: x.t ? 2.2 : 4.6, lama: 0.6, y: x.t ? TINGGI_LANTAI + 0.05 : 0.06 }); }
    const [a, y, b] = this.titik(isi);
    if (apa === 'pesta') { e.kilat(a, y, b, '#ffd24a'); e.tebar(a, y, b, 26, PESTA, { atas: 3.6 }); }
    else if (apa === 'kilat') { e.kilat(a, y, b, '#ffe08a', { kuat: 1.3, lama: 0.8, jari: 7 }); e.sembur(a, y, b, { n: 12, warna: ['#ffc531', '#fff3c4'], laju: 1.4, atas: 1.4, besar: 0.9, umur: 0.7 }); }
    else if (apa === 'asap') e.sembur(a, y, b, { n: 9, warna: ASAP, laju: 0.28, atas: 1.5, berat: -0.2, besar: 2, umur: 1.1 });
    else if (apa === 'debu') e.sembur(a, y, b, { n: 18, warna: DEBU, laju: 2, atas: 1.3, besar: 1.5, umur: 0.6 });
    else if (apa === 'air') e.sembur(a, y, b, { n: 26, warna: AIR, laju: 3, atas: 1.1, berat: -5, besar: 0.95, umur: 1 });
    else if (apa === 'salju') e.sembur(a, y, b, { n: 34, warna: ['#ffffff', '#e6f3fb'], laju: 2.4, atas: 0.3, berat: -1.5, besar: 1.1, umur: 1.9 });
  }

  // Bidak di papannya disembunyikan selama adegannya kelihatan.
  bidak(tampak) { this.d.pion.forEach((p, i) => { p.g.visible = tampak && !this.d.keadaan?.s.pemain[i].keluar; }); }

  /* ── Tiap gambar ── */
  gerak(dt) {
    const x = this.kini, buka = this.main, sepi = buka || this.k > 0.3; if (sepi || this.sepi) this.bidak(!sepi); this.sepi = sepi; this.k += ((buka ? 1 : 0) - this.k) * (1 - Math.exp(-(buka ? 3.6 : 5.5) * dt)); if (!buka && this.k < 0.004) this.k = 0; if (!x) return;
    if (x.rakitan.length) { x.rakitan.splice(0, 2).forEach(f => f()); return; }
    const h = min(dt, 0.05), w = (x.t += h), d = this.d;
    if (x.tutup != null) { x.tutup += h; const u = x.tutup / 0.32; x.akar.scale.set(1 - 0.12 * lembut(u), max(0.001, 1 - lembut(u)), 1 - 0.12 * lembut(u)); if (u >= 1) this.buang(); return; }
    x.akar.scale.y = max(0.001, meletup(w / 0.42)); x.latar.scale.y = max(0.001, meletup((w - 0.1) / 0.5));
    while (x.alur[x.no] && x.alur[x.no][0] <= w) this.perintah(x.alur[x.no++]);
    x.kerja = x.kerja.filter(k => { if (w < k.mulai) return true; if (k.awal) { k.awal(); return false; } const u = min(1, (w - k.mulai) / k.lama); k.saat(u); return u < 1; });
    for (const o of Object.values(x.benda)) {
      const muncul = o.muncul == null ? 0 : meletup((w - o.muncul) / 0.34), hilang = o.hilang == null ? 1 : 1 - lembut((w - o.hilang) / 0.2); o.skala = max(0.001, muncul * hilang) * o.besar;
      let naik = 0, gepeng = o.orang ? sin(w * 3 + o.fase) * 0.018 : 0, miring = 0;
      if (o.lompat) { const u = (w - o.lompat.mulai) / o.lompat.lama; if (u >= 1) o.lompat = null; else { const s = Math.abs(sin(u * PI * o.lompat.kali)); naik = s * o.lompat.tinggi; gepeng += (0.3 - s) * 0.16; miring = sin(u * PI * o.lompat.kali * 2) * 0.05; } }
      if (o.goyang) { const u = (w - o.goyang.mulai) / o.goyang.lama; if (u >= 1) o.goyang = null; else miring += sin((w - o.goyang.mulai) * 34) * 0.075 * (1 - u); }
      o.m.scale.set(o.skala * (1 + gepeng), o.skala * (1 - gepeng), o.skala * (1 + gepeng)); o.m.position.y = naik; o.m.rotation.z = miring;
      if (o.b) { const y = o.g.position.y + naik; o.b.position.set(o.g.position.x, 0.02, o.g.position.z); o.b.scale.setScalar(o.b.userData.r * (o.skala / o.besar) * (1 + y * 0.12)); }
    }
    const a = x.aku, j = a.jalan; let melangkah = false;
    if (j) { const u = (w - j.mulai) / j.lama; a.g.position.x = j.dari[0] + (j.ke[0] - j.dari[0]) * jepit(u); a.g.position.z = j.dari[1] + (j.ke[1] - j.dari[1]) * jepit(u); melangkah = u < 1; if (!melangkah) { a.jalan = null; if (a.angkat) a.bidak?.laku('angkat', 'senang'); } }
    const s = meletup((w - 0.16) / 0.32), loncat = a.lompat && w - a.lompat.mulai < 0.5 ? sin((w - a.lompat.mulai) / 0.5 * PI) * 0.4 : 0; a.g.scale.setScalar(max(0.001, s) * BADAN); a.g.position.y = (x.A.y || 0) + loncat;
    a.bidak?.gerak(h, { melangkah, ke: a.ke, giliran: false, lihat: null }); a.b.position.set(a.g.position.x, (x.A.y || 0) + 0.02, a.g.position.z); a.b.scale.setScalar(0.75 * jepit(s));
    // Bayangannya dihitung sekali, sesudah semua bendanya berdiri.
    if (!x.bayang && w > 0.95) { x.bayang = true; d.r.shadowMap.needsUpdate = true; }
    if (w >= x.A.lama) this.akhiri();
  }
  akhiri() { const x = this.kini; if (!x || x.tutup != null) return; if (x.rakitan.length) return this.buang(); x.tutup = 0; const f = x.selesai; x.selesai = null; f?.(); }
  // Buang panggungnya sekarang juga.
  buang() {
    const x = this.kini; if (!x) return; this.kini = null; const d = this.d, f = x.selesai; if (x.aku?.bidak) x.aku.g.remove(x.aku.bidak.g); d.adegan.remove(x.akar); x.sampah.forEach(o => o.dispose()); d.r.shadowMap.needsUpdate = true; f?.();
  }
  /* Kamera: turun dari pandangan papan ke depan panggung, lalu bergeser pelan mengitarinya. Gambarnya ditaruh di antara dua pita gelap
     (PITA: bagian layar yang tertutup di atas dan bawah, sama dengan .mp-adegan). */
  kamera(kamera, tuju, w, h, gx, gy) {
    const k = lembut(this.k), x = this.kini, S = this.sudut; if (!k) return false;
    if (x && x.tutup == null) { const u = lembut(x.t / x.A.lama), tv = Math.tan(kamera.fov * PI / 360); S.a = 0.24 - 0.42 * u; S.e = 0.5 - 0.09 * u; S.r = max(2.15 / (tv * (1 - PITA[0] - PITA[1])), 4.3 / (tv * w / h)) * (1.12 - 0.12 * u); }
    this.arah.set(sin(JEDA + S.a) * cos(S.e), sin(S.e), cos(JEDA + S.a) * cos(S.e)); this.lihat.set(0, 1.5, 0);
    kamera.position.lerp(this.v.copy(this.lihat).addScaledVector(this.arah, S.r), k); this.v.copy(tuju).lerp(this.lihat, k); kamera.lookAt(this.v); kamera.setViewOffset(w, h, gx * (1 - k), gy * (1 - k) + (PITA[1] - PITA[0]) / 2 * h * k, w, h); return true;
  }
}
