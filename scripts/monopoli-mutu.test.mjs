/* Penjaga mutu gambar 3D dan pemuat Talqeeh Boardgame. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PenjagaMutu, rapatAwal, waktunya } from '../src/monopoli-mutu.js';
import { muatSemua, sudahMuat, tandaiMuat } from '../src/monopoli-muat.js';

const jalan = (p, n, dt) => { for (let i = 0; i < n; i++) p.catat(typeof dt === 'function' ? dt(p) : dt); return p; };

test('iPhone Mode Daya Rendah (30 gambar per detik) tetap tajam penuh', () => {
  const p = jalan(new PenjagaMutu({ tingkat: 2, rapat: 2.5, dasar: 1.75 }), 3000, 1 / 30);
  assert.equal(p.rapat, 2.5); assert.equal(p.tingkat, 2);
});
test('HP lancar tidak diturunkan', () => {
  const p = jalan(new PenjagaMutu({ tingkat: 2, rapat: 2.5, dasar: 1.75 }), 3000, 1 / 60);
  assert.deepEqual([p.tingkat, p.rapat], [2, 2.5]);
});
test('HP yang seret turun, tetapi tidak di bawah kerapatan dasarnya', () => {
  const p = jalan(new PenjagaMutu({ tingkat: 2, rapat: 2.5, dasar: 1.75 }), 6000, 0.05);
  assert.equal(p.tingkat, 0); assert.equal(p.rapat, 1.75);
});
test('hanya HP yang sangat kewalahan yang boleh lebih rendah lagi, paling rendah 1', () => {
  const p = jalan(new PenjagaMutu({ tingkat: 2, rapat: 2.5, dasar: 1.75 }), 12000, 0.09);
  assert.equal(p.rapat, 1);
});
test('percobaan yang memang membuatnya lebih mulus dipertahankan', () => {
  const p = jalan(new PenjagaMutu({ tingkat: 2, rapat: 2 }), 3000, (x) => (x.tingkat === 2 ? 0.03 : 0.017));
  assert.equal(p.tingkat, 1); assert.equal(p.rapat, 2);
});
test('jeda panjang, misalnya pindah aplikasi, tidak dihitung', () => {
  const p = jalan(new PenjagaMutu({ tingkat: 2, rapat: 2 }), 3000, 3);
  assert.deepEqual([p.tingkat, p.rapat], [2, 2]);
});
test('kerapatan awal mengikuti layarnya dan waktu tenang cukup 30 gambar per detik', () => {
  assert.equal(rapatAwal(3, true, true), 2.5); assert.equal(rapatAwal(3, true, false), 2); assert.equal(rapatAwal(1, false, true), 1);
  assert.equal(waktunya(16, false), false); assert.equal(waktunya(33, false), true); assert.equal(waktunya(8, true), true);
});

test('halaman loading: kemajuannya naik terus, dan yang gagal dilewati', async () => {
  const n = [], asli = console.warn; console.warn = () => {};
  try { await muatSemua([[300, async (l) => { l(0.5); l(0.2); l(1); }], [100, async () => { throw new Error('putus'); }], [100, () => 1]], (x) => n.push(x)); } finally { console.warn = asli; }
  assert.ok(n.every((x, i) => !i || x >= n[i - 1])); assert.equal(n.at(-1), 1);
});
test('yang sudah dimuat tidak ditunggu lagi', () => {
  assert.equal(sudahMuat('kairo-a'), false); tandaiMuat('kairo-a'); assert.equal(sudahMuat('kairo-a'), true); assert.equal(sudahMuat('malam-a'), false);
});
