import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenPrice, valueStack, guaranteeStatus } from '../src/offer-value.js';

const addons = [{ name: 'Isi Ulang Ringan', price: 60000, tokens: 35000 }, { name: 'Isi Ulang Sedang', price: 115000, tokens: 75000 }, { name: 'Isi Ulang Besar', price: 199000, tokens: 140000 }];

test('harga token memakai paket isi ulang yang benar-benar dijual', () => {
  assert.deepEqual(tokenPrice(75000, addons), { price: 115000, via: 'Isi Ulang Sedang' });
  assert.deepEqual(tokenPrice(35000, addons), { price: 60000, via: 'Isi Ulang Ringan' });
  assert.equal(tokenPrice(100000, addons).via, 'Isi Ulang Sedang');
  assert.equal(tokenPrice(100000, []), null);
});

test('tumpukan nilai Paket Imtihan: total terpisah dari harga asli', () => {
  const v = valueStack({ pack: { tokens: 75000, refill: 35000, months: 2 }, addons, libraryPrice: 63000, price: 199000 });
  assert.equal(v.separate, 238000);
  assert.equal(v.saving, 39000);
  assert.equal(v.rows.length, 3);
  // tanpa katalog isi ulang: tidak ada total (tidak mengarang harga)
  assert.equal(valueStack({ pack: { tokens: 75000 }, addons: [], libraryPrice: 63000, price: 199000 }).separate, null);
});

test('garansi: ≥80% tugas sampai imtihan terakhir, klaim maksimal 7 hari sesudahnya', () => {
  const tasks = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, date: `2027-01-${String(i + 1).padStart(2, '0')}` }));
  const m = { exams: [{ date: '2027-01-15' }], tasks, done: Object.fromEntries(tasks.slice(0, 8).map(t => [t.id, true])) };
  assert.deepEqual(guaranteeStatus(m, '2027-01-10'), { pct: 80, met: true, ended: false, deadline: '2027-01-22', canClaim: false, expired: false });
  assert.equal(guaranteeStatus(m, '2027-01-16').canClaim, true);
  assert.equal(guaranteeStatus(m, '2027-01-23').canClaim, false);
  assert.equal(guaranteeStatus({ ...m, done: { t0: true } }, '2027-01-16').canClaim, false);
});
