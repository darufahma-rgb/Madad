/* Karakter 3D yang berdiri di lobi dan layar juara Talqeeh Boardgame: bidak yang sama dengan di papan (monopoli-tokoh3d.js), di atas
   alas sewarna keluarganya, dengan aura tingkatnya. Dimuat hanya saat lobinya dibuka; sebelum siap yang tampil fotonya. */
import { Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, ShadowMaterial, PlaneGeometry, WebGLRenderer } from 'three';
import { pasangCahaya } from './monopoli-3d.js';
import { Bidak, muatModel } from './monopoli-tokoh3d.js';
import { SanggarAura } from './monopoli-aura.js';
import { PETA } from './monopoli-peta.js';

// `rapat`: piksel gambar tiap piksel CSS. `rayakan`: terus bersorak, untuk layar juara. Hasilnya { tutup }.
export const bukaPentas = async (el, { nama, warna, tingkat, rapat = 2, rayakan, batal }) => {
  const isi = await muatModel(nama); if (!isi || batal?.()) return null;
  const r = new WebGLRenderer({ canvas: el, antialias: true, alpha: true }), adegan = new Scene(), kamera = new PerspectiveCamera(19, 1, 1, 60), buang = [];
  const { lingkung, m } = pasangCahaya(r, adegan, { ...PETA.kairo, lingkungan: 0.5 }, 8, 2048); buang.push(lingkung, m.shadow);
  const alas = (r0, r1, h, w, y) => { const g = new CylinderGeometry(r0, r1, h, 72), b = new MeshStandardMaterial({ color: new Color(w), roughness: 0.6 }), k = new Mesh(g, b); k.position.y = y; k.castShadow = k.receiveShadow = true; adegan.add(k); buang.push(g, b); };
  alas(1.32, 1.38, 0.26, warna, -0.13); alas(1.62, 1.68, 0.2, '#fff6df', -0.36);
  const lantai = new Mesh(new PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#033323', opacity: 0.34 })); lantai.position.y = -0.46; lantai.receiveShadow = true; adegan.add(lantai); buang.push(lantai.geometry, lantai.material);
  const b = new Bidak(isi, { tajam: r.capabilities.getMaxAnisotropy(), tegak: true }), putar = new Group(); putar.add(b.g); adegan.add(putar); buang.push(b);
  const uPx = { value: 1000 }, sanggar = new SanggarAura(uPx, false), aura = sanggar.buat(tingkat); adegan.add(aura.g); buang.push(sanggar);
  kamera.position.set(11.6, 3.5, 11.6); kamera.lookAt(0, 1.72, 0);
  let id, lalu = performance.now(), umur = 0, saat = 0, w = 0, h = 0, hitung = 0;
  const maju = (kini) => {
    id = requestAnimationFrame(maju); if (++hitung % 2) return;
    const dt = Math.min(0.1, (kini - lalu) / 1000), cw = el.clientWidth, ch = el.clientHeight; lalu = kini; if (!cw || !ch) return;
    if (cw !== w || ch !== h) { w = cw; h = ch; r.setPixelRatio(rapat); r.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); uPx.value = h * rapat / (2 * Math.tan(kamera.fov * Math.PI / 360)); }
    umur += dt; if (umur - saat > (rayakan ? 3.4 : 9)) saat = umur;
    const sorak = umur - saat; b.gerak(dt, { sorak }); aura.gerak(dt, { giliran: true, sorak: rayakan ? sorak : null }); putar.rotation.y = Math.sin(umur * 0.6) * 0.22; r.render(adegan, kamera);
  };
  id = requestAnimationFrame(maju);
  return { tutup: () => { cancelAnimationFrame(id); buang.forEach(x => x.dispose()); r.dispose(); r.forceContextLoss(); } };
};
