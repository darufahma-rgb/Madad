/* Panggung 3D di lobi dan layar juara Talqeeh Boardgame: karakternya berdiri di atas alas sewarna keluarganya, di tengah kota map yang
   dipilih, dengan jalan, warga, dan kendaraan yang sama dengan di papan (monopoli-dunia.js). Dimuat hanya saat lobinya dibuka;
   sebelum siap yang tampil fotonya. Langitnya dari CSS (--u1, --u2). */
import { CylinderGeometry, Fog, Group, Mesh, PerspectiveCamera, Scene, PlaneGeometry, WebGLRenderer } from 'three';
import { nyalaLampu, pasangCahaya } from './monopoli-3d.js';
import { Bidak, muatModel } from './monopoli-tokoh3d.js';
import { SanggarAura } from './monopoli-aura.js';
import { Kehidupan } from './monopoli-dunia.js';
import { muatBangunan, pasangBangunan } from './monopoli-bangunan.js';
import { lapis } from './monopoli-kilau.js';
import { PenjagaMutu, waktunya } from './monopoli-mutu.js';
import { PETA } from './monopoli-peta.js';
import { RUPA } from './monopoli-tekstur.js';
import { ALUN, TANAH_ALUN } from './monopoli-kairo.js';

const TAU = Math.PI * 2, LANTAI = -0.46, SAPA = [['lambai', 'senang'], ['tengok'], ['mikir', 'mikir'], ['lompat', 'berbinar'], ['garuk', 'mikir'], ['tunjuk', 'senang']], RAYA = [['lompat', 'berbinar'], ['tepuk', 'senang'], ['kepal', 'berbinar'], ['syukur', 'senang']];

/* `nama`: karakternya, atau null kalau hanya kotanya. `rapat`: piksel gambar tiap piksel CSS. `geser`: letak karakternya dari tengah,
   dalam bagian lebar layar; `naik`: diangkat, dalam bagian tingginya. `rayakan`: terus bersorak, untuk layar juara. `ringan`: untuk HP. Hasilnya { sapa, putar, lepas, tutup }: `putar(sudut)`
   memutar karakternya selama ditarik, `lepas(laju)` membiarkannya berputar sendiri lalu pelan-pelan kembali menghadap depan. */
export const bukaPentas = async (el, { nama, warna, tingkat, peta, geser = 0, naik = 0, rapat = 2, rayakan, ringan, batal }) => {
  const [isi, model] = await Promise.all([nama && muatModel(nama), muatBangunan(peta)]); if ((nama && !isi) || batal?.()) return null;
  const asal = PETA[peta], alun = ALUN[peta], P = { ...asal, bayang: TANAH_ALUN[peta].bayang || asal.bayang, tanah: { ...asal.tanah, air: null, perahu: [], ...TANAH_ALUN[peta], jauh: [44, 74], kabut: asal.udara[1] } };
  const r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true }), adegan = new Scene(), kamera = new PerspectiveCamera(30, 1, 5, 90), buang = [];
  const { lingkung, m, kilau } = pasangCahaya(r, adegan, P, 22, ringan ? 2048 : 3072, ringan ? 1 : 2), muka = kilau.buatBidang({ y: LANTAI, jangkau: 22, px: ringan ? 768 : 1024, licin: 0.3 }); buang.push(lingkung, m.shadow, kilau); 
  // Letak matahari dan bulan di langitnya: .surya dan .bulan di monopoli-gaya.js.
  kilau.terangi({ ...P.cahaya, lampu: nyalaLampu(P, LANTAI), sinar: [P.cahaya.sinar[0], P.lampu ? 2.8 : 3.6], surya: P.lampu ? (rasio) => [0.68 + 0.105 / rasio, 0.82] : () => [0.66, 0.83] }); adegan.fog = new Fog(P.udara[1], 24, 66);
  const bahan = kilau.bahan({ ukir: true, vertexColors: true, roughness: 0.72 }), nyala = kilau.bahanNyala({ vertexColors: true }); buang.push(bahan, nyala);
  const taruh = (geo, b, bayang) => { const x = lapis(new Mesh(geo, b)); x.castShadow = x.receiveShadow = bayang; adegan.add(x); buang.push(geo); return x; };
  const tajam = r.capabilities.getMaxAnisotropy(), kota = Kehidupan.kota(peta, !!P.lampu, LANTAI, model, alun.kota), jendela = kota.jadiNyala(); buang.push(...pasangBangunan(adegan, kilau, kota.foto, model, { malam: !!P.lampu, tajam })); taruh(kota.jadi(), bahan, true); if (jendela) taruh(jendela, nyala, false);
  const hidup = new Kehidupan({ adegan, kilau, bahan, nyala, peta, P, lantai: LANTAI, ramai: ringan ? 0.6 : 0.85, model, tajam, alun }); buang.push(hidup);
  const lantai = new Mesh(new PlaneGeometry(150, 150).rotateX(-Math.PI / 2), kilau.bahanLantai(muka, { warna: P.bayang, pekat: Math.min(0.74, P.pekat + 0.14) })); lantai.position.y = LANTAI; adegan.add(lantai); buang.push(lantai.geometry, lantai.material);
  let b = null, aura = null; const putar = new Group(), uPx = { value: 1000 }; adegan.add(putar);
  if (isi) {
    for (const [r0, r1, h, w, y] of [[1.32, 1.38, 0.26, warna, -0.13], [1.62, 1.68, 0.2, '#fff6df', -0.36]]) { const g = new CylinderGeometry(r0, r1, h, 72).translate(0, y, 0), k = kilau.bahan({ color: w, roughness: 0.42, rupa: RUPA.ALAM, kuatRupa: 0.6 }); taruh(g, k, true); buang.push(k); }
    const sanggar = new SanggarAura(uPx, false, { uCara: kilau.u.uCara, pantul: true }); aura = sanggar.buat(tingkat); adegan.add(lapis(aura.g, true)); buang.push(sanggar);
    b = new Bidak(isi, { tajam: r.capabilities.getMaxAnisotropy(), tegak: true, kilau, cahaya: aura.cahaya }); putar.add(b.g); buang.push(b); aura.peluk(b.g);
  }
  kamera.position.set(7.3, 2.35, 7.3); kamera.lookAt(0, 1.98, 0);
  const daftar = rayakan ? RAYA : SAPA;
  let id, lalu = performance.now(), umur = 0, saat = 0, jeda = 0.9, ke = 0, sudut = rayakan ? 0 : -2.4, laju = 0, pegang = false, dilepas = -9, ayun = 1, w = 0, h = 0, k = rapat, urut = 0; const jaga = new PenjagaMutu({ tingkat: kilau.tingkat, rapat, dasar: ringan ? 1.75 : 1.25, halus: false });
  const ukur = () => { r.setPixelRatio(k); r.setSize(w, h, false); kamera.aspect = w / h; kamera.setViewOffset(w, h, -geser * w, naik * h, w, h); uPx.value = h * k / (2 * Math.tan(kamera.fov * Math.PI / 360)); };
  const maju = (kini) => {
    id = requestAnimationFrame(maju); if (document.hidden || !waktunya(kini - lalu)) return;
    const dt = Math.min(0.1, (kini - lalu) / 1000), cw = el.clientWidth, ch = el.clientHeight; lalu = kini; if (!cw || !ch) return; if (cw !== w || ch !== h) { w = cw; h = ch; ukur(); }
    umur += dt; kilau.u.uJam.value = umur; hidup.gerak(umur + 20, [0, 0]);
    if (b) {
      if (umur - saat > jeda) { saat = umur; const [g, x] = daftar[ke++ % daftar.length]; jeda = b.laku(g, x) + (rayakan ? 0.35 : 2.6); }
      b.gerak(dt, {}); aura.gerak(dt, { giliran: true, sorak: rayakan ? umur - saat : null }); 
      if (!pegang) { sudut += laju * dt; laju *= Math.exp(-2.2 * dt); if (umur - dilepas > 5) sudut += (Math.round(sudut / TAU) * TAU - sudut) * (1 - Math.exp(-3.2 * dt)); }
      ayun += ((pegang || umur - dilepas < 5 ? 0 : 1) - ayun) * (1 - Math.exp(-4 * dt)); putar.rotation.y = sudut + Math.sin(umur * 0.6) * 0.2 * ayun; kilau.sinari(0, { x: 0, y: 0.7, z: 0 }, 5.2, aura.cahaya.uA1.value, (P.lampu ? 0.9 : 0.45) * (0.88 + 0.12 * Math.sin(umur * 2.6)));
    }
    kilau.gambar(adegan, kamera, 24, urut++);
    // HP yang tersendat: lihat monopoli-mutu.js.
    if (umur > 1 && jaga.catat(dt)) { kilau.tingkat = jaga.tingkat; if (jaga.rapat !== k) { k = jaga.rapat; ukur(); } }
  };
  id = requestAnimationFrame(maju);
  return { putar: (n) => { pegang = true; sudut += n; }, lepas: (n = 0) => { pegang = false; laju = Math.max(-14, Math.min(14, n)); dilepas = umur; }, sapa: () => { if (b) { dilepas = -9; laju = 0; saat = umur; jeda = b.laku(...(Math.random() < 0.5 ? ['lompat', 'berbinar'] : ['lambai', 'senang'])) + 2.4; } }, tutup: () => { cancelAnimationFrame(id); buang.forEach(x => x.dispose()); r.dispose(); r.forceContextLoss(); } };
};
