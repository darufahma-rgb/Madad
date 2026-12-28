/* Ringankan model bangunan dari Tripo (GLB tanpa rangka) untuk kota dan petak Talqeeh Boardgame.

     node scripts/aset-monopoli/bangunan-glb.mjs masuk.glb public/assets/monopoli/bangunan/masjid.glb [segitiga=5000] [kecil=1100]

   Hasilnya dua tingkat ketelitian yang berbagi satu gambar warna: jaring "besar" untuk kotanya dan "kecil" untuk benda mungil di
   petak. Alasnya di y = 0, tengahnya di (0, 0), dan tingginya 1. Gambarnya dikecilkan jadi WebP oleh gambar-webp.py. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const [masuk, keluar, besar = '5000', kecil = '1100'] = process.argv.slice(2), isi = readFileSync(masuk);
if (isi.toString('latin1', 0, 4) !== 'glTF') throw new Error('bukan berkas GLB');
const nj = isi.readUInt32LE(12), J = JSON.parse(isi.toString('utf8', 20, 20 + nj)), B = isi.subarray(28 + nj);
const JENIS = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, LEBAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const ambil = (i) => {
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = JENIS[a.componentType], c = LEBAR[a.type], b = T.BYTES_PER_ELEMENT, awal = (v.byteOffset || 0) + (a.byteOffset || 0), langkah = v.byteStride || c * b, x = new T(a.count * c), d = new DataView(B.buffer, B.byteOffset);
  const baca = { 5121: (o) => d.getUint8(o), 5123: (o) => d.getUint16(o, true), 5125: (o) => d.getUint32(o, true), 5126: (o) => d.getFloat32(o, true) }[a.componentType];
  for (let n = 0; n < a.count; n++) for (let k = 0; k < c; k++) x[n * c + k] = baca(awal + n * langkah + k * b); return x;
};
const bentuk = J.meshes.flatMap(m => m.primitives); if (bentuk.length !== 1) throw new Error('modelnya lebih dari satu bagian');
const P = bentuk[0], letak = new Float32Array(ambil(P.attributes.POSITION)), uv = new Float32Array(ambil(P.attributes.TEXCOORD_0)), arah = new Float32Array(ambil(P.attributes.NORMAL)), sudut = new Uint32Array(ambil(P.indices)), N = letak.length / 3;
const simpul = J.nodes.find(x => x.mesh != null); if (simpul.rotation || simpul.matrix) console.warn('simpulnya berputar:', JSON.stringify(simpul));

// Alas di 0, tingginya 1.
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < N * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], letak[i]); hi[i % 3] = Math.max(hi[i % 3], letak[i]); }
const t = hi[1] - lo[1]; for (let i = 0; i < N; i++) { letak[i * 3] = (letak[i * 3] - (lo[0] + hi[0]) / 2) / t; letak[i * 3 + 1] = (letak[i * 3 + 1] - lo[1]) / t; letak[i * 3 + 2] = (letak[i * 3 + 2] - (lo[2] + hi[2]) / 2) / t; }
const ukuran = [(hi[0] - lo[0]) / t, 1, (hi[2] - lo[2]) / t], skala = Math.max(...ukuran, 1);

await MeshoptSimplifier.ready;
const sifat = new Float32Array(N * 5); for (let i = 0; i < N; i++) sifat.set([arah[i * 3], arah[i * 3 + 1], arah[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5);
const ringkas = (n) => {
  let [s, galat] = MeshoptSimplifier.simplifyWithAttributes(sudut, letak, 3, sifat, 5, [0.35, 0.35, 0.35, 6, 6], null, n * 3, 0.05, []);
  // Sambungan gambarnya menahan penyederhanaan; kalau masih jauh dari sasaran, sambungannya boleh ikut disatukan.
  if (s.length > n * 3 * 1.25) [s, galat] = MeshoptSimplifier.simplifyWithAttributes(s, letak, 3, sifat, 5, [0.2, 0.2, 0.2, 2, 2], null, n * 3, 0.12, ['Permissive']);
  const peta = new Map(), urut = []; const baru = Uint32Array.from(s, i => { if (!peta.has(i)) { peta.set(i, urut.length); urut.push(i); } return peta.get(i); });
  return { baru, urut, galat };
};
const data = [], pandang = [], larik = []; let panjang = 0;
const simpan = (b, lain) => { while (panjang % 4) { data.push(Buffer.alloc(1)); panjang++; } pandang.push({ buffer: 0, byteOffset: panjang, byteLength: b.length, ...lain }); data.push(b); panjang += b.length; return pandang.length - 1; };
const tambah = (x, jenis, tipe, banyak, normal, lain = {}, langkah) => larik.push({ bufferView: simpan(Buffer.from(x.buffer), langkah ? { target: 34962, byteStride: langkah } : { target: 34963 }), componentType: jenis, count: banyak, type: tipe, ...(normal && { normalized: true }), ...lain }) - 1;
const jaring = (n) => {
  const { baru, urut, galat } = ringkas(n), M = urut.length, p = new Int16Array(M * 4), a = new Int8Array(M * 4), u = new Uint16Array(M * 2), kecilnya = [1e9, 1e9, 1e9], besarnya = [-1e9, -1e9, -1e9];
  urut.forEach((i, k) => { for (let c = 0; c < 3; c++) { const v = Math.round(letak[i * 3 + c] / skala * 32767); p[k * 4 + c] = v; kecilnya[c] = Math.min(kecilnya[c], v); besarnya[c] = Math.max(besarnya[c], v); a[k * 4 + c] = Math.round(arah[i * 3 + c] * 127); } for (let c = 0; c < 2; c++) u[k * 2 + c] = Math.round(Math.min(1, Math.max(0, uv[i * 2 + c])) * 65535); });
  console.log(`  ${baru.length / 3} segitiga, ${M} titik, galat ${galat.toFixed(4)}`);
  return { attributes: { POSITION: tambah(p, 5122, 'VEC3', M, true, { min: kecilnya, max: besarnya }, 8), NORMAL: tambah(a, 5120, 'VEC3', M, true, {}, 4), TEXCOORD_0: tambah(u, 5123, 'VEC2', M, true, {}, 4) }, indices: M < 65536 ? tambah(new Uint16Array(baru), 5123, 'SCALAR', baru.length) : tambah(baru, 5125, 'SCALAR', baru.length), material: 0 };
};
console.log(masuk, '->', keluar, 'ukuran', ukuran.map(x => x.toFixed(2)).join(' x '));
const jala = [['besar', +besar], ['kecil', +kecil]].map(([name, n]) => ({ name, primitives: [jaring(n)] }));
const g = J.images[J.textures[J.materials[P.material].pbrMetallicRoughness.baseColorTexture.index].source], v = J.bufferViews[g.bufferView];
const foto = simpan(execFileSync('python', ['-I', new URL('./gambar-webp.py', import.meta.url).pathname.replace(/^\/(\w:)/, '$1').replace(/%20/g, ' '), '1024', '84'], { input: B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), maxBuffer: 1 << 26 }));
while (panjang % 4) { data.push(Buffer.alloc(1)); panjang++; }
const pakai = ['KHR_mesh_quantization', 'EXT_texture_webp'], hasil = {
  asset: { version: '2.0', generator: 'bangunan-glb.mjs' }, scene: 0, scenes: [{ nodes: [0, 1] }], nodes: jala.map((x, i) => ({ name: x.name, mesh: i, scale: [skala, skala, skala] })), extensionsUsed: pakai, extensionsRequired: pakai, meshes: jala,
  materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 } }], textures: [{ extensions: { EXT_texture_webp: { source: 0 } } }], images: [{ bufferView: foto, mimeType: 'image/webp' }], accessors: larik, bufferViews: pandang, buffers: [{ byteLength: panjang }],
};
let j = Buffer.from(JSON.stringify(hasil)); j = Buffer.concat([j, Buffer.alloc(-j.length & 3, 32)]); const kepala = Buffer.alloc(20), tengah = Buffer.alloc(8), total = 28 + j.length + panjang;
kepala.write('glTF', 0, 'latin1'); kepala.writeUInt32LE(2, 4); kepala.writeUInt32LE(total, 8); kepala.writeUInt32LE(j.length, 12); kepala.write('JSON', 16, 'latin1'); tengah.writeUInt32LE(panjang, 0); tengah.write('BIN\0', 4, 'latin1');
writeFileSync(keluar, Buffer.concat([kepala, j, tengah, ...data])); console.log(`  ${Math.round(total / 1024)} KB (tadinya ${Math.round(isi.length / 1024)} KB)`);
