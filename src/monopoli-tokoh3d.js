/* Bidak 3D Talqeeh Boardgame: karakter yang sudah punya model bergerak (dibuat di Meshy, dikecilkan dengan
   scripts/aset-monopoli/kecilkan-glb.py). Dimuat hanya saat bermain. Karakter yang belum punya model, atau yang modelnya
   gagal dimuat, tetap memakai gambarnya. */
import { AnimationMixer, Box3, Group, LoopOnce, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { VERSI, MODEL } from './monopoli-lembar.js';
import { cuaca } from './monopoli-cahaya.js';

const TINGGI = 3.05;   // tinggi bidaknya di papan
/* Kameranya melihat dari atas, jadi badannya direbahkan sedikit menjauhi kamera dan wajahnya diangkat supaya tidak tertutup peci
   atau kerudung. */
const REBAH = 0.4, DONGAK = 0.2;
/* Yang berjubah panjang memakai langkah jalan yang dipercepat; kalau berlari, ujung jubahnya terangkat ikut kaki belakang.
   Kepala karakter dewasa dibesarkan sedikit supaya wajahnya terbaca dari jauh. */
const BERJUBAH = /^(mulazim|bahits|azhariy|syaikh)/, KEPALA = (nama) => (nama.startsWith('maba') ? 1 : 1.18);
// Tekstur diterangkan di bagian gelapnya, dengan kilap lembut dan garis terang di tepi badan supaya bentuknya terbaca.
const bahanBidak = (map, terang) => {
  const m = new MeshLambertMaterial({ map, toneMapped: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTerang = { value: terang };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTerang;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.84)) + 0.008;')
      .replace('#include <lights_fragment_begin>', `float tepiB = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0), kilapB = pow(clamp(dot(normal, normalize(vec3(-0.42, 0.72, 0.55))), 0.0, 1.0), 9.0);
      totalEmissiveRadiance += diffuseColor.rgb * uTerang + vec3(1.0, 0.95, 0.84) * (tepiB * 0.1 + kilapB * 0.045);
      #include <lights_fragment_begin>`);
  };
  return m;
};
const siap = {};
export const muatModel = (nama) => (MODEL.includes(nama) ? (siap[nama] ||= new GLTFLoader().loadAsync(`/assets/monopoli/tokoh3d/${nama}.glb?v=${VERSI}`).catch(e => { delete siap[nama]; throw e; })) : Promise.resolve(null));

export class Bidak {
  constructor({ scene, animations }, u, { nama, titik, tajam, diam, terang }) {
    this.g = new Group(); this.diam = diam; this.arah = this.tuju = Math.PI / 4; this.buang = [];
    const m = this.badan = clone(scene), hadap = this.hadap = new Group(); hadap.rotation.y = this.arah; hadap.add(m); this.g.add(hadap);
    this.kepala = m.getObjectByName('mixamorigHead') || m.getObjectByName('mixamorig:Head'); this.sikap = this.kepala?.quaternion.clone();
    this.kepala?.scale.setScalar(KEPALA(nama));
    m.traverse(o => {
      if (!o.isMesh) return; const map = o.material.map; map.anisotropy = tajam;
      o.material = cuaca(bahanBidak(map, terang), u, 'bidak', { titik }); o.frustumCulled = false; o.receiveShadow = true;
      this.buang.push(o.material, o.skeleton);
    });
    this.putar = new AnimationMixer(m); this.aksi = Object.fromEntries(animations.map(a => [a.name, this.putar.clipAction(a)]));
    if (this.aksi.sorak) { this.aksi.sorak.setLoop(LoopOnce); this.aksi.sorak.clampWhenFinished = true; }
    this.langkah = this.aksi.lari && !BERJUBAH.test(nama) ? 'lari' : 'jalan'; if (this.langkah === 'jalan') this.aksi.jalan.timeScale = 1.9;
    this.main(this.aksi.diam ? 'diam' : 'jalan', 0); this.putar.update(0);
    // Kaki di lantai dan tingginya sama untuk semua karakter, diukur dari badannya yang sedang berdiri.
    m.updateMatrixWorld(true); const b = new Box3(), v = new Vector3();
    m.traverse(o => { if (o.isSkinnedMesh) for (let i = 0, n = o.geometry.attributes.position.count; i < n; i += 3) b.expandByPoint(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)); });
    const k = TINGGI / (b.max.y - b.min.y); m.scale.multiplyScalar(k); m.position.y -= b.min.y * k; this.tinggi = TINGGI;
    this.g.quaternion.copy(new Quaternion().setFromAxisAngle(new Vector3(1, 0, -1).normalize(), -REBAH)); this.putarKe(0);
  }
  main(nama, lebur = 0.14) {
    const a = this.aksi[nama]; if (!a || nama === this.kini) return; const lama = this.aksi[this.kini]; this.kini = nama;
    a.reset().play(); if (lama && lebur) a.crossFadeFrom(lama, lebur, false); else lama?.stop();
  }
  // Majukan gerakannya, lalu angkat wajahnya sedikit dari sikap di gerakan itu.
  putarKe(dt) { const k = this.kepala; if (k) k.quaternion.copy(this.sikap); this.putar.update(dt); if (k) { this.sikap.copy(k.quaternion); k.rotateX(-DONGAK); } }
  // `melangkah`: sedang jalan. `sorak`: detik sejak jawabannya benar, atau null. `ke`: arah jalannya.
  gerak(dt, { melangkah, sorak, ke }) {
    const a = this.aksi, bersorak = sorak != null && a.sorak && sorak < Math.min(2.4, a.sorak.getClip().duration);
    this.tuju = melangkah && ke != null ? ke : Math.PI / 4;
    const beda = Math.atan2(Math.sin(this.tuju - this.arah), Math.cos(this.tuju - this.arah)); this.arah += this.diam ? beda : beda * (1 - Math.exp(-13 * dt)); this.hadap.rotation.y = this.arah;
    if (this.diam) return;
    this.main(melangkah ? this.langkah : bersorak ? 'sorak' : a.diam ? 'diam' : 'jalan'); this.putarKe(dt);
  }
  dispose() { this.putar.stopAllAction(); this.buang.forEach(x => x?.dispose()); }
}
