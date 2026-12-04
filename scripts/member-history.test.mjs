import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLedger, PLAN_LABELS, MANUAL_PLANS } from '../api/_lib/member-history.js';

test('alasan buku token dikelompokkan dengan label yang jelas', () => {
  assert.equal(classifyLedger('buy', 35000).group, 'buy');
  assert.equal(classifyLedger('free', 2000, 'free:welcome').label, 'Gratis · token pendaftaran');
  assert.equal(classifyLedger('free', 5000, 'community:join').label, 'Gratis · gabung komunitas');
  assert.equal(classifyLedger('reset:2/4', 60000).group, 'refill');
  assert.equal(classifyLedger('month:b:1', 75000).group, 'refill');
  assert.equal(classifyLedger('workshop', 10000).group, 'workshop');
  assert.equal(classifyLedger('spend:chat', -120).group, 'spend');
  assert.equal(classifyLedger('entah', 5).group, 'other');
});

test('token dari admin dibedakan: hadiah/kompensasi vs penjualan manual, dengan catatannya', () => {
  assert.deepEqual(classifyLedger('admin', 5000).group, 'admin_gift');          // catatan lama tanpa jenis = hadiah
  const g = classifyLedger('admin:hadiah:ganti rugi eror PDF', 5000);
  assert.deepEqual([g.group, g.note], ['admin_gift', 'ganti rugi eror PDF']);
  const s = classifyLedger('admin:jual:bayar via WA', 75000);
  assert.deepEqual([s.group, s.note], ['admin_sale', 'bayar via WA']);
});

test('paket penjualan manual hanya paket yang punya nama', () => {
  for (const p of MANUAL_PLANS) assert.ok(PLAN_LABELS[p], p);
});
