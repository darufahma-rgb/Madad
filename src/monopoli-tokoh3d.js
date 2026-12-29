/* Bidak 3D Talqeeh Boardgame. Modelnya dibuat di Tripo dan Meshy dari gambar karakternya, diberi rangka dengan
   scripts/aset-monopoli/rangkai-glb.py, lalu dikecilkan dengan kecilkan-glb.py. Gerakannya di monopoli-gerak.js, wajahnya di
   monopoli-wajah.js. Dimuat hanya saat bermain. Karakter yang modelnya
   gagal dimuat, dan karakter buatan sendiri, tetap memakai gambarnya. */
import { AnimationMixer, Box3, Group, MeshStandardMaterial, Quaternion, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { VERSI, MODEL, pisahNama } from './monopoli-lembar.js';
import { lapis } from './monopoli-kilau.js';
import { CAHAYA_BADAN } from './monopoli-aura.js';
import { MUKA, pasangWajah, siapkanWajah } from './monopoli-wajah.js';
import { RUPA } from './monopoli-tekstur.js';
import { SEKALI, buatGerakan } from './monopoli-gerak.js';

const TINGGI = 3.6, KEPALA = 1.32;   // tinggi bidaknya di papan, dan kepalanya dibesarkan supaya wajahnya terbaca dari jauh
/* Kameranya melihat dari atas, jadi badannya direbahkan sedikit menjauhi kamera dan wajahnya diangkat supaya tidak tertutup peci
   atau kerudung. */
const REBAH = 0.4, DONGAK = 0.2;
// Teksturnya sedikit diterangkan dan dijenuhkan supaya sewarna dengan mainan di sekitarnya.
// `cahaya`: cahaya auranya (Aura.cahaya di monopoli-aura.js) yang jatuh ke badannya.
// Tenunan bajunya. Kulit (jingga muda), rambut, dan mukanya dibiarkan polos.
const TENUN = (wajah) => `0.5 * (1.0 - smoothstep(0.1, 0.2, diffuseColor.r - diffuseColor.b) * smoothstep(0.42, 0.55, diffuseColor.r)) * smoothstep(0.03, 0.09, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)))${wajah ? ' * (1.0 - rataMuka)' : ''}`;
export const bahanBidak = (map, kilau, wajah, cahaya) => {
  const awal = (s) => { if (wajah) pasangWajah(s, wajah); if (kilau && cahaya) { Object.assign(s.uniforms, cahaya); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CAHAYA_BADAN.kepala}`); } s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.8)); diffuseColor.rgb = clamp(mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 1.0), 0.0, 1.0);'); };
  // Gaya kartun: garis tepinya paling tegas supaya karakternya yang paling dulu kelihatan, dan mukanya jarang masuk teduh.
  if (kilau) return kilau.bahan({ map, normalMap: kilau.timbul(map, 1024, 1.1), roughness: 0.62, rupa: RUPA.TENDA, kuatRupa: TENUN(wajah), tepi: 1.2, garis: 1, batas: -0.16, awal, cerah: wajah ? 'rataMuka' : '', akhir: cahaya ? CAHAYA_BADAN.isi : '', kunci: `bidak-${!!wajah}-${!!cahaya}` });
  const m = new MeshStandardMaterial({ map, roughness: 0.7 }); m.onBeforeCompile = awal; m.customProgramCacheKey = () => `bidak-${!!wajah}`; return m;
};
const siap = {};
const muatDasar = (nama) => (MODEL.includes(nama) ? (siap[nama] ||= new GLTFLoader().loadAsync(`/assets/monopoli/tokoh3d/${nama}.glb?v=${VERSI}`).then(g => Object.assign(g, { nama })).catch(e => { delete siap[nama]; throw e; })) : Promise.resolve(null));
/* Karakter kembar memakai model yang sama dengan gambar kulit lain (`kain`). Kalau gambarnya gagal dimuat, dipakai baju aslinya. */
const muatKain = (nama) => (siap[nama] ||= new TextureLoader().loadAsync(`/assets/monopoli/tokoh3d/${nama}.webp?v=${VERSI}`).then(x => { x.flipY = false; x.colorSpace = SRGBColorSpace; return x; }).catch(() => { delete siap[nama]; return null; }));
export const muatModel = async (nama) => {
  const [dasar, n] = typeof nama === 'string' ? pisahNama(nama) : [nama, 0], [isi, kain] = await Promise.all([muatDasar(dasar), n ? muatKain(nama) : null]);
  return isi && kain ? { ...isi, kain } : isi;
};

const acakAntara = (a, b) => a + Math.random() * (b - a), pilih = (d) => d[Math.floor(Math.random() * d.length)];
// Kelakuan waktu menunggu: [gerakan, ekspresi].
const MENUNGGU = [['tengok'], ['tengok'], ['garuk', 'mikir'], ['mikir', 'mikir'], ['lambai', 'senang']], TAK_SABAR = [['lambai', 'senang'], ['tunjuk', 'senang'], ['tengok'], ['kepal', 'kesal']];

export class Bidak {
  // `tegak`: badannya tidak direbahkan, untuk panggung di lobi yang kameranya setinggi mata. `kilau`: monopoli-kilau.js.
  constructor({ scene, nama, kain }, { tajam, diam, tegak, kilau, cahaya }) {
    this.g = new Group(); this.diam = diam; this.dongak = tegak ? 0 : DONGAK; this.arah = this.tuju = Math.PI / 4; this.buang = [];
    const m = this.badan = clone(scene), hadap = this.hadap = new Group(); hadap.rotation.y = this.arah; hadap.add(m); this.g.add(hadap);
    this.kepala = m.getObjectByName('Head'); this.sikap = this.kepala?.quaternion.clone(); this.kepala?.scale.setScalar(tegak ? 1.24 : KEPALA); m.updateMatrixWorld(true);
    m.traverse(o => {
      if (!o.isMesh) return; const map = kain || o.material.map; if (kain) { kain.wrapS = o.material.map.wrapS; kain.wrapT = o.material.map.wrapT; } map.anisotropy = tajam; this.wajah = siapkanWajah(nama, o);
      o.material = bahanBidak(map, kilau, this.wajah, cahaya); if (kilau) lapis(o); o.frustumCulled = false; o.receiveShadow = false; o.castShadow = !!tegak;   // tidak dibayangi badannya sendiri, supaya mukanya bersih
      this.buang.push(o.material, o.skeleton);
    });
    this.putar = new AnimationMixer(m); this.klip = buatGerakan(m.getObjectByName('Hips').position); this.aksi = {};
    this.jam = Math.random() * 9; this.ekspresi = 0; this.kedip = null; this.kedipNanti = acakAntara(0.6, 3); this.bosan = acakAntara(2.5, 7); this.toleh = 0;
    this.main('diam', 0); this.putar.update(0);
    // Kaki di lantai dan tingginya sama untuk semua karakter, diukur dari badannya yang sedang berdiri.
    m.updateMatrixWorld(true); const b = new Box3(), v = new Vector3();
    m.traverse(o => { if (o.isSkinnedMesh) for (let i = 0, n = o.geometry.attributes.position.count; i < n; i += 3) b.expandByPoint(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)); });
    const k = TINGGI / (b.max.y - b.min.y); m.scale.multiplyScalar(k); m.position.y -= b.min.y * k; this.tinggi = TINGGI;
    if (!tegak) this.g.quaternion.copy(new Quaternion().setFromAxisAngle(new Vector3(1, 0, -1).normalize(), -REBAH)); this.putarKe(this.diam ? 0 : Math.random() * 2);
  }
  main(nama, lebur = 0.14) {
    if (nama === this.kini && !SEKALI.includes(nama)) return; const a = (this.aksi[nama] ||= this.putar.clipAction(this.klip[nama])), lama = this.aksi[this.kini]; this.kini = nama;
    a.reset().play(); if (lama && lama !== a && lebur) a.crossFadeFrom(lama, lebur, false); else if (lama !== a) lama?.stop();
  }
  // Satu gerakan dari monopoli-gerak.js, lalu kembali berdiri. `muka`: ekspresinya selama itu.
  laku(nama, muka, lama) {
    const l = this.klip[nama].duration; if (muka) this.muka(muka, lama ?? l + 0.5); if (this.diam) return l;
    this.main(nama, 0.1); this.sisa = l; this.bosan = l + acakAntara(3, 8); return l;
  }
  // Ganti ekspresi selama `lama` detik. Bergantinya di balik kedipan.
  muka(nama, lama = 2.4) { this.ekspresi = MUKA[nama] || 0; this.lamaMuka = this.ekspresi ? lama : null; if (this.wajah && this.wajah.uWajah.value.x !== this.ekspresi) { if (this.diam) this.wajah.uWajah.value.x = this.ekspresi; else this.kedip = Math.max(this.kedip ?? 0, 0.2); } }
  gerakWajah(dt) {
    if (this.lamaMuka != null && (this.lamaMuka -= dt) <= 0) this.muka('biasa'); if (!this.wajah || this.diam) return; const w = this.wajah.uWajah.value; w.z = this.jam;
    if ((this.kedipNanti -= dt) <= 0) { this.kedipNanti = Math.random() < 0.22 ? 0.28 : acakAntara(1.8, 5); if ([0, 3, 4].includes(w.x)) this.kedip ??= 0; }
    if (this.kedip == null) return; this.kedip += dt / 0.19; if (this.kedip >= 0.5) w.x = this.ekspresi; w.y = Math.sin(Math.min(1, this.kedip) * Math.PI); if (this.kedip >= 1) { this.kedip = null; w.y = 0; }
  }
  // Majukan gerakannya, lalu angkat wajahnya sedikit dari sikap di gerakan itu dan tolehkan ke arah yang dilihat.
  putarKe(dt) { const k = this.kepala; if (k) k.quaternion.copy(this.sikap); this.putar.update(dt); if (k) { this.sikap.copy(k.quaternion); k.rotateX(-this.dongak); k.rotateY(this.toleh); } }
  // `melangkah`: sedang jalan. `ke`: arah jalannya. `giliran`: sedang gilirannya. `lihat`: arah yang dilihatnya (radian), atau null.
  gerak(dt, { melangkah, ke, giliran, lihat }) {
    this.jam += dt; this.tuju = melangkah && ke != null ? ke : this.hadapDiam ?? Math.PI / 4;   // `hadapDiam`: arahnya waktu berdiri, untuk adegan
    const beda = Math.atan2(Math.sin(this.tuju - this.arah), Math.cos(this.tuju - this.arah)); this.arah += this.diam ? beda : beda * (1 - Math.exp(-13 * dt)); this.hadap.rotation.y = this.arah;
    this.gerakWajah(dt); if (this.diam) return;
    if (melangkah) { this.sisa = 0; this.main('jalan', 0.08); } else {
      if (this.sisa > 0) this.sisa -= dt; else if ((this.bosan -= dt) <= 0) this.laku(...pilih(giliran ? TAK_SABAR : MENUNGGU));
      if (!(this.sisa > 0.1)) { this.sisa = 0; this.main(giliran ? 'siap' : 'diam', 0.2); }
    }
    let t = lihat == null || melangkah || this.sisa > 0 ? 0 : Math.atan2(Math.sin(lihat - this.arah), Math.cos(lihat - this.arah)); t = Math.abs(t) > 2.3 ? 0 : Math.max(-0.8, Math.min(0.8, t)); this.toleh += (t - this.toleh) * (1 - Math.exp(-6 * dt)); this.putarKe(dt);
  }
  dispose() { this.putar.stopAllAction(); this.buang.forEach(x => x?.dispose()); }
}
