import test from 'node:test';
import assert from 'node:assert/strict';
import { proofLines, roundDown } from '../src/social-proof.js';

test('angka dibulatkan ke bawah, tidak dilebih-lebihkan', () => {
  assert.equal(roundDown(1234), 1200);
  assert.equal(roundDown(156), 150);
  assert.equal(roundDown(42), 42);
});

test('angka satu fakultas & tingkat diutamakan, angka kecil tidak ditampilkan', () => {
  const a = proofLines({ members: 1234, buyers30: 87, cohort: 156, facultyLabel: 'Syariah wal Qanun', level: '2' });
  assert.deepEqual(a.map(x => x.text), ['150+ mahasiswa Syariah wal Qanun Tingkat 2 sudah pakai Talqeeh', '87 orang ambil paket dalam 30 hari terakhir']);
  const b = proofLines({ members: 1234, buyers30: 4, cohort: 7, facultyLabel: 'Dakwah', level: '1' });
  assert.deepEqual(b.map(x => x.text), ['1.200+ Masisir sudah pakai Talqeeh']);
  assert.deepEqual(proofLines({ members: 40, buyers30: 2 }), []);
  assert.deepEqual(proofLines({}), []);
});
