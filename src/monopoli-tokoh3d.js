/* Bidak 3D Talqeeh Boardgame. Modelnya dibuat di Tripo dan Meshy dari gambar karakternya, diberi rangka dan gerakan dengan
   scripts/aset-monopoli/rangkai-glb.py, lalu dikecilkan dengan kecilkan-glb.py. Dimuat hanya saat bermain. Karakter yang modelnya
   gagal dimuat, dan karakter buatan sendiri, tetap memakai gambarnya. */
import { AnimationMixer, Box3, Group, LoopOnce, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { VERSI, MODEL } from './monopoli-lembar.js';

const TINGGI = 3.6, KEPALA = 1.32;   // tinggi bidaknya di papan, dan kepalanya dibesarkan supaya wajahnya terbaca dari jauh
/* Kameranya melihat dari atas, jadi badannya direbahkan sedikit menjauhi kamera dan wajahnya diangkat supaya tidak tertutup peci
   atau kerudung. */
const REBAH = 0.4, DONGAK = 0.2;
// Teksturnya sedikit diterangkan dan dijenuhkan supaya sewarna dengan mainan di sekitarnya.
const bahanBidak = (map) => {
  const m = new MeshStandardMaterial({ map, roughness: 0.7 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.86)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 1.2));'); };
  return m;
};
const siap = {};
export const muatModel = (nama) => (MODEL.includes(nama) ? (siap[nama] ||= new GLTFLoader().loadAsync(`/assets/monopoli/tokoh3d/${nama}.glb?v=${VERSI}`).catch(e => { delete siap[nama]; throw e; })) : Promise.resolve(null));

export class Bidak {
  // `tegak`: badannya tidak direbahkan, untuk panggung di lobi yang kameranya setinggi mata.
  constructor({ scene, animations }, { tajam, diam, tegak }) {
    this.g = new Group(); this.diam = diam; this.dongak = tegak ? 0 : DONGAK; this.arah = this.tuju = Math.PI / 4; this.buang = [];
    const m = this.badan = clone(scene), hadap = this.hadap = new Group(); hadap.rotation.y = this.arah; hadap.add(m); this.g.add(hadap);
    this.kepala = m.getObjectByName('Head'); this.sikap = this.kepala?.quaternion.clone(); this.kepala?.scale.setScalar(tegak ? 1.24 : KEPALA);
    m.traverse(o => {
      if (!o.isMesh) return; const map = o.material.map; map.anisotropy = tajam;
      o.material = bahanBidak(map); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = !!tegak;
      this.buang.push(o.material, o.skeleton);
    });
    this.putar = new AnimationMixer(m); this.aksi = Object.fromEntries(animations.map(a => [a.name, this.putar.clipAction(a)]));
    if (this.aksi.sorak) { this.aksi.sorak.setLoop(LoopOnce); this.aksi.sorak.clampWhenFinished = true; }
    this.aksi.jalan.timeScale = 1.9;
    this.main(this.aksi.diam ? 'diam' : 'jalan', 0); this.putar.update(0);
    // Kaki di lantai dan tingginya sama untuk semua karakter, diukur dari badannya yang sedang berdiri.
    m.updateMatrixWorld(true); const b = new Box3(), v = new Vector3();
    m.traverse(o => { if (o.isSkinnedMesh) for (let i = 0, n = o.geometry.attributes.position.count; i < n; i += 3) b.expandByPoint(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)); });
    const k = TINGGI / (b.max.y - b.min.y); m.scale.multiplyScalar(k); m.position.y -= b.min.y * k; this.tinggi = TINGGI;
    if (!tegak) this.g.quaternion.copy(new Quaternion().setFromAxisAngle(new Vector3(1, 0, -1).normalize(), -REBAH)); this.putarKe(0);
  }
  main(nama, lebur = 0.14) {
    const a = this.aksi[nama]; if (!a || nama === this.kini) return; const lama = this.aksi[this.kini]; this.kini = nama;
    a.reset().play(); if (lama && lebur) a.crossFadeFrom(lama, lebur, false); else lama?.stop();
  }
  // Majukan gerakannya, lalu angkat wajahnya sedikit dari sikap di gerakan itu.
  putarKe(dt) { const k = this.kepala; if (k) k.quaternion.copy(this.sikap); this.putar.update(dt); if (k) { this.sikap.copy(k.quaternion); k.rotateX(-this.dongak); } }
  // `melangkah`: sedang jalan. `sorak`: detik sejak jawabannya benar, atau null. `ke`: arah jalannya.
  gerak(dt, { melangkah, sorak, ke }) {
    const a = this.aksi, bersorak = sorak != null && a.sorak && sorak < Math.min(2.4, a.sorak.getClip().duration);
    this.tuju = melangkah && ke != null ? ke : Math.PI / 4;
    const beda = Math.atan2(Math.sin(this.tuju - this.arah), Math.cos(this.tuju - this.arah)); this.arah += this.diam ? beda : beda * (1 - Math.exp(-13 * dt)); this.hadap.rotation.y = this.arah;
    if (this.diam) return;
    this.main(melangkah ? 'jalan' : bersorak ? 'sorak' : a.diam ? 'diam' : 'jalan'); this.putarKe(dt);
  }
  dispose() { this.putar.stopAllAction(); this.buang.forEach(x => x?.dispose()); }
}
