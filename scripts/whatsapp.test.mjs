import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeWa } from '../api/_lib/whatsapp.js';

test('nomor Indonesia dinormalkan ke 62…', () => {
  assert.equal(normalizeWa('0812 3456 7890'), '6281234567890');
  assert.equal(normalizeWa('812-3456-7890'), '6281234567890');
  assert.equal(normalizeWa('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeWa('6281234567890'), '6281234567890');
});

test('nomor luar negeri dengan + dipakai apa adanya', () => {
  assert.equal(normalizeWa('+20 100 123 4567'), '201001234567');
  assert.equal(normalizeWa('0020 100 123 4567'), '201001234567');
});

test('nomor yang tidak masuk akal ditolak', () => {
  for (const v of ['', 'abc', '12345', '0812', '+1234567890123456', null, undefined]) assert.equal(normalizeWa(v), '');
});
