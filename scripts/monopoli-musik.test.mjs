// Musik latar Talqeeh Boardgame (src/monopoli-musik.js): hitungan birama, nada, kerasnya, dan sambungan putarannya.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAGU, LAJU, midi, susun, uraikan } from '../src/monopoli-musik.js';
import { PETA } from '../src/monopoli-peta.js';

test('tiap map dan lobi punya lagu, dan semua biramanya pas hitungannya', () => {
  assert.deepEqual(Object.keys(LAGU), [...Object.keys(PETA), 'lobi']);
  for (const [id, L] of Object.entries(LAGU)) {
    assert.equal(L.alat.length, L.urut.length, id);
    for (const f of new Set(L.urut)) {
      const b = uraikan(L[f][1]); assert.equal(b.length, 4, `${id} ${f}`); assert.equal(L[f][0].split(' ').length, 4, `${id} ${f}`);
      b.forEach((x, i) => { assert.equal(x.reduce((n, y) => n + y.panjang, 0), L.birama, `${id} ${f} birama ${i + 1}`); for (const y of x) assert.ok(y.nada == null || (y.nada >= 67 && y.nada <= 84), `${id} ${f}: nada di luar jangkauan`); });
    }
  }
});

test('nama nada terbaca benar, termasuk mol dan kres', () => {
  assert.deepEqual(['a4', 'c5', 'es5', 'fs5', 'bes4', 'gs4', 'e5'].map(midi), [69, 72, 75, 78, 70, 68, 76]);
  assert.throws(() => midi('h5'));
});

test('hasilnya tidak pecah, kerasnya seragam, dan putarannya menyambung tanpa klik', () => {
  for (const id of ['malam', 'iskandariyah', 'lobi']) for (const musim of [false, true]) {
    const { kiri, kanan, detik } = susun(id, musim); assert.equal(kiri.length, kanan.length); assert.ok(detik > 25 && detik < 75, `${id}: ${detik} detik`);
    let puncak = 0, r = 0; for (let i = 0; i < kiri.length; i++) { puncak = Math.max(puncak, Math.abs(kiri[i]), Math.abs(kanan[i])); r += kiri[i] ** 2; }
    assert.ok(puncak < 0.95 && puncak > 0.4, `${id} puncak ${puncak}`); r = Math.sqrt(r / kiri.length); assert.ok(r > 0.1 && r < 0.18, `${id} keras ${r}`);
    assert.ok(Math.abs(kiri[0] - kiri.at(-1)) < 0.15, `${id}: sambungannya berbunyi klik`);
  }
  assert.ok(susun('iskandariyah', true).kiri.length < susun('iskandariyah').kiri.length, 'Musim Imtihan lebih cepat');
  assert.equal(LAJU, 32000);
});
