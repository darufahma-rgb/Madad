/* Bangunan 3D Talqeeh Boardgame dari Tripo: masjid, menara, flat, rumah belajar, dan kawan-kawannya. Modelnya diringankan dengan
   scripts/aset-monopoli/bangunan-glb.mjs. Hanya bangunan di map yang dimainkan yang dimuat. Ukuran dan arahnya disamakan dengan
   BANGUN di monopoli-mainan.js, jadi bangunan yang gagal atau terlambat dimuat digantikan bentuk sederhananya di tempat yang sama. */
import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VERSI } from './monopoli-lembar.js';
import { lapis } from './monopoli-kilau.js';
import { RUPA } from './monopoli-tekstur.js';

// Tinggi tiap bangunan, dan putarannya supaya mukanya ke +z (kendaraan dan sphinx ke +x), seperti di BANGUN.
export const UKURAN = {
  masjid: [6.4, 0], menara: [8.2, 0], flat: [4.2, 0], piramida: [4.3, 0], kuil: [3.3, 0], sphinx: [3.2, Math.PI / 2], qaitbay: [4.6, 0], perpusalex: [2.4, 0],
  tramco: [2.05, Math.PI / 2], gapura: [2.5, 0], rumah: [1.5, 0], markaz: [2.5, 0],
};
const UMUM = ['rumah', 'markaz', 'gapura', 'tramco', 'flat'];
export const BANGUNAN_PETA = { kairo: [...UMUM, 'masjid', 'menara', 'piramida'], gurun: [...UMUM, 'piramida', 'sphinx', 'kuil', 'masjid'], iskandariyah: [...UMUM, 'masjid', 'qaitbay', 'perpusalex'] }; BANGUNAN_PETA.malam = BANGUNAN_PETA.kairo;

// Angkanya dikembalikan dari bilangan bulat kecil ke bentuk biasa, sekaligus dipasang ke ukuran dan arahnya.
const biasa = (o, m) => {
  const g = new BufferGeometry(), a = o.geometry.attributes; o.updateMatrixWorld(true);
  for (const [n, c] of [['position', 3], ['normal', 3], ['uv', 2]]) { const x = a[n], d = new Float32Array(x.count * c); for (let i = 0; i < x.count; i++) { d[i * c] = x.getX(i); d[i * c + 1] = x.getY(i); if (c > 2) d[i * c + 2] = x.getZ(i); } g.setAttribute(n, new Float32BufferAttribute(d, c)); }
  g.setIndex(o.geometry.index); return g.applyMatrix4(new Matrix4().multiplyMatrices(m, o.matrixWorld));
};
const siap = {};
const muat = (nama) => (siap[nama] ||= new GLTFLoader().loadAsync(`/assets/monopoli/bangunan/${nama}.glb?v=${VERSI}`).then(({ scene }) => {
  const [t, putar] = UKURAN[nama], m = new Matrix4().makeRotationY(putar).scale({ x: t, y: t, z: t }), b = scene.getObjectByName('besar'), k = scene.getObjectByName('kecil');
  return { nama, besar: biasa(b, m), kecil: biasa(k, m), map: b.material.map };
}).catch(e => { delete siap[nama]; throw e; }));

/* Semua bangunan map itu: { nama: { besar, kecil, map } }. Yang belum selesai dalam `tunggu` milidetik dilewati, supaya permainannya
   tetap mulai di internet yang lambat. `lapor(0..1)`: seberapa banyak yang sudah selesai. */
export const muatBangunan = async (peta, tunggu = 9000, lapor = () => {}) => {
  const nama = BANGUNAN_PETA[peta] || []; let beres = 0;
  const lewat = new Promise(r => setTimeout(r, tunggu)), daftar = await Promise.all(nama.map(n => Promise.race([muat(n).catch(() => null), lewat]).then(x => { lapor(++beres / nama.length); return x; })));
  return Object.fromEntries(daftar.filter(Boolean).map(x => [x.nama, x]));
};

/* Bahan satu bangunan. `cat`: bagian yang berwarna magenta di gambarnya (atap, lis) diganti warna pemiliknya. `gelap`: rumah yang
   lagi mati listrik. Di malam hari jendelanya menyala. */
export const bahanBangunan = (kilau, { map, nama }, { tajam = 4, malam, cat, gelap, garis, awal, kunci = '' } = {}) => {
  map.anisotropy = tajam; const uCat = { value: new Color(cat || '#ffffff') }, nyala = malam && !gelap && NYALA[nama];
  return kilau.bahan({
    map, roughness: 0.6, tepi: 0.9, garis, rupa: TEKSTUR[nama] ?? RUPA.PLESTER, kuatRupa: 0.7, kunci: `bangunan-${!!cat}-${!!gelap}-${nyala || ''}${kunci}`, awal: (s) => {
      awal?.(s); if (cat) s.uniforms.uCat = uCat;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${cat ? 'uniform vec3 uCat;' : ''}`).replace('#include <map_fragment>', `#include <map_fragment>
        vec3 asli = sqrt(max(diffuseColor.rgb, 0.0)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 1.14));
        ${cat ? 'float mC = smoothstep(0.1, 0.26, min(asli.r, asli.b * 1.5) - asli.g); diffuseColor.rgb = mix(diffuseColor.rgb, uCat * (0.5 + 0.75 * asli.r), mC);' : ''}
        ${gelap ? 'diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, 0.3) * vec3(0.5, 0.58, 0.56);' : ''}`);
      if (nyala) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float tN = max(asli.r, max(asli.g, asli.b)); totalEmissiveRadiance += vec3(1.0, 0.66, 0.22) * smoothstep(${nyala}, ${nyala} - 0.1, tN) * 1.1; }`);
    },
  });
};
// Tekstur di atas gambar modelnya; yang tidak disebut plester.
const TEKSTUR = { masjid: RUPA.BALOK, piramida: RUPA.BALOK, kuil: RUPA.BALOK, qaitbay: RUPA.BALOK, gapura: RUPA.BALOK, sphinx: RUPA.ALAM, perpusalex: RUPA.ALAM, tramco: RUPA.LOGAM };
// Seterang apa warna jendela di gambarnya; yang lebih gelap dari ini menyala di malam hari.
const NYALA = { flat: '0.34', masjid: '0.36', rumah: '0.36', markaz: '0.36' };

/* Pasang bangunan yang dicatat Rakit (`foto`: [{ jenis, m, warna }]) ke adegannya: satu InstancedMesh tiap jenis. Hasilnya daftar
   yang perlu dibuang. */
export const pasangBangunan = (adegan, kilau, foto, model, { malam, tajam, bayang = true, kecil } = {}) => {
  const buang = [];
  for (const jenis of new Set(foto.map(x => x.jenis))) {
    const d = foto.filter(x => x.jenis === jenis), b = bahanBangunan(kilau, model[jenis], { malam, tajam }), o = new InstancedMesh(kecil ? model[jenis].kecil : model[jenis].besar, b, d.length);
    d.forEach((x, i) => { o.setMatrixAt(i, x.m); o.setColorAt(i, new Color(x.warna || '#ffffff')); }); o.castShadow = o.receiveShadow = bayang; o.frustumCulled = false; adegan.add(lapis(o)); buang.push(b, o);
  }
  return buang;
};
