import test from 'node:test';
import assert from 'node:assert/strict';
import { computeActivation } from '../api/_lib/activation.js';

const signups = [
  { code: 'A', name: 'Ani', created_at: '2026-12-01T00:00:00Z', whatsapp: '62811' },
  { code: 'B', name: 'Budi', created_at: '2026-12-03T00:00:00Z', whatsapp: '' },
  { code: 'C', name: 'Cici', created_at: '2026-12-02T00:00:00Z', email: 'c@x.id' },
  { code: 'D', name: 'Dedi', created_at: '2026-11-30T00:00:00Z' },
];

test('aktivasi: yang sudah unggah materi, yang dapat hasil AI, dan daftar yang macet', () => {
  const r = computeActivation(signups, [{ member_code: 'B' }, { member_code: 'C' }], [{ member_code: 'C' }, { member_code: 'ADMIN' }, { member_code: 'system' }]);
  assert.equal(r.madeSet, 2);          // B dan C
  assert.equal(r.gotResult, 1);        // hanya C (ADMIN/system tidak dihitung)
  assert.equal(r.stuckTotal, 3);       // A, B, D belum dapat hasil
  assert.deepEqual(r.stuck.map(x => x.code), ['B', 'A', 'D']);   // paling baru dulu
  assert.equal(r.stuck[0].stage, 'sudah unggah materi, belum ada hasil AI');
  assert.equal(r.stuck[1].stage, 'belum mengunggah materi');
  assert.equal(r.stuck[1].wa, '62811');
});

test('aktivasi: daftar dibatasi, jumlah total tetap lengkap; data kosong aman', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ code: `X${i}`, created_at: `2026-12-01T00:00:${String(i).padStart(2, '0')}Z` }));
  const r = computeActivation(many, [], [], 40);
  assert.equal(r.stuck.length, 40); assert.equal(r.stuckTotal, 60);
  assert.deepEqual(computeActivation(undefined, undefined, undefined), { madeSet: 0, gotResult: 0, stuck: [], stuckTotal: 0 });
});
