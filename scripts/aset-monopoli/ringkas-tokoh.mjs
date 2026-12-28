/* Kurangi segitiga bidak karakter yang sudah dikecilkan (keluaran kecilkan-glb.py) tanpa mengubah rangka, gerakan, dan gambarnya.

     node scripts/aset-monopoli/ringkas-tokoh.mjs masuk.glb keluar.glb [segitiga=9000]

   Titiknya hanya dipilih, tidak dihitung ulang, jadi bobot tulang dan letak gambarnya persis sama dengan aslinya. */
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const [masuk, keluar, banyak = '9000'] = process.argv.slice(2), isi = readFileSync(masuk), nj = isi.readUInt32LE(12), J = JSON.parse(isi.toString('utf8', 20, 20 + nj)), B = isi.subarray(28 + nj);
const JENIS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, LEBAR = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, BAGI = { 5120: 127, 5122: 32767, 5123: 65535 };
const P = J.meshes[0].primitives[0], potong = J.bufferViews.map(v => Buffer.from(B.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)));
const angka = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = JENIS[a.componentType], c = LEBAR[a.type], l = v.byteStride || c * T.BYTES_PER_ELEMENT, b = potong[a.bufferView], x = new Float32Array(a.count * c); for (let n = 0; n < a.count; n++) { const s = new T(Uint8Array.prototype.slice.call(b, n * l, n * l + c * T.BYTES_PER_ELEMENT).buffer); for (let k = 0; k < c; k++) x[n * c + k] = s[k] / (a.normalized ? BAGI[a.componentType] || 1 : 1); } return x; };
const letak = angka(P.attributes.POSITION), arah = angka(P.attributes.NORMAL), uv = angka(P.attributes.TEXCOORD_0), N = letak.length / 3, sudut = Uint32Array.from(angka(P.indices)), sifat = new Float32Array(N * 5);
for (let i = 0; i < N; i++) sifat.set([arah[i * 3], arah[i * 3 + 1], arah[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5);

await MeshoptSimplifier.ready;
let [s, galat] = MeshoptSimplifier.simplifyWithAttributes(sudut, letak, 3, sifat, 5, [0.5, 0.5, 0.5, 4, 4], null, banyak * 3, 0.02, []);
if (s.length > banyak * 3 * 1.2) [s, galat] = MeshoptSimplifier.simplifyWithAttributes(s, letak, 3, sifat, 5, [0.35, 0.35, 0.35, 2, 2], null, banyak * 3, 0.03, ['Permissive']);
const baru = new Map(), urut = []; const tunjuk = Uint32Array.from(s, i => { if (!baru.has(i)) { baru.set(i, urut.length); urut.push(i); } return baru.get(i); });
for (const i of new Set(Object.values(P.attributes))) { const a = J.accessors[i], v = J.bufferViews[a.bufferView], l = v.byteStride || LEBAR[a.type] * JENIS[a.componentType].BYTES_PER_ELEMENT, b = potong[a.bufferView]; potong[a.bufferView] = Buffer.concat(urut.map(n => b.subarray(n * l, n * l + l))); a.count = urut.length; }
{ const a = J.accessors[P.indices], T = urut.length < 65536 ? Uint16Array : Uint32Array; a.componentType = T === Uint16Array ? 5123 : 5125; a.count = tunjuk.length; delete a.min; delete a.max; potong[a.bufferView] = Buffer.from(new T(tunjuk).buffer); }
{ const a = J.accessors[P.attributes.POSITION]; if (a.min) for (let k = 0; k < 3; k++) { let lo = Infinity, hi = -Infinity; for (const n of urut) { const x = Math.round(letak[n * 3 + k] * 32767); lo = Math.min(lo, x); hi = Math.max(hi, x); } a.min[k] = lo; a.max[k] = hi; } }

let p = 0; const data = []; potong.forEach((b, i) => { const isian = -p & 3; if (isian) { data.push(Buffer.alloc(isian)); p += isian; } J.bufferViews[i].byteOffset = p; J.bufferViews[i].byteLength = b.length; data.push(b); p += b.length; }); if (p & 3) { data.push(Buffer.alloc(-p & 3)); p += -p & 3; }
J.buffers = [{ byteLength: p }]; let j = Buffer.from(JSON.stringify(J)); j = Buffer.concat([j, Buffer.alloc(-j.length & 3, 32)]); const a = Buffer.alloc(20), t = Buffer.alloc(8), total = 28 + j.length + p;
a.write('glTF', 0, 'latin1'); a.writeUInt32LE(2, 4); a.writeUInt32LE(total, 8); a.writeUInt32LE(j.length, 12); a.write('JSON', 16, 'latin1'); t.writeUInt32LE(p, 0); t.write('BIN\0', 4, 'latin1'); writeFileSync(keluar, Buffer.concat([a, j, t, ...data]));
console.log(`${masuk.split(/[\\/]/).pop()}: ${sudut.length / 3} -> ${s.length / 3} segitiga, ${N} -> ${urut.length} titik, galat ${galat.toFixed(4)}, ${Math.round(isi.length / 1024)} -> ${Math.round(total / 1024)} KB`);
