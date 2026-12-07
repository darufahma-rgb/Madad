import test from 'node:test';
import assert from 'node:assert/strict';
import { planReservation, unpaidTopics } from '../api/_lib/ai-partner/talkhis-fee.js';
import { DEFAULT_TOKENS, parseTokenConfig } from '../api/_lib/tokens.js';

const topics = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: `t${i + 1}`, ...extra }));

test('judul yang perlu dibayar: bukan yang dilewati, sudah ditulis, atau sudah dibayar', () => {
  const t = { topics: [{ id: 'a' }, { id: 'b', skip: true }, { id: 'c', text: 'x' }, { id: 'd', paid: true }, { id: 'e' }] };
  assert.deepEqual(unpaidTopics(t).map(x => x.id), ['a', 'e']);
});

test('pemesanan penuh: saldo cukup → semua judul, biaya = judul × harga', () => {
  const r = planReservation({ topics: topics(14) }, { per: 1500, balance: 40000 });
  assert.deepEqual([r.ok, r.count, r.fee], [true, 14, 21000]);
});

test('pemesanan penuh ditolak bila saldo kurang, dengan rincian kebutuhan', () => {
  const r = planReservation({ topics: topics(14) }, { per: 1500, balance: 9000 });
  assert.deepEqual([r.ok, r.status, r.need, r.affordable, r.balance], [false, 'no_tokens', 21000, 6, 9000]);
});

test('pemesanan sebagian: sebanyak saldo mampu, dari judul pertama; saldo nol → ditolak', () => {
  const r = planReservation({ topics: topics(14) }, { per: 1500, balance: 9000, partial: true });
  assert.deepEqual([r.ok, r.count, r.fee, r.ids.join(',')], [true, 6, 9000, 't1,t2,t3,t4,t5,t6']);
  assert.equal(planReservation({ topics: topics(3) }, { per: 1500, balance: 1000, partial: true }).ok, false);
});

test('tanpa harga (coba gratis/model lama) atau tanpa judul: tidak ada yang dipesan', () => {
  assert.deepEqual(planReservation({ topics: topics(3) }, { per: 0, balance: 0 }), { ok: true, ids: [], count: 0, fee: 0 });
  assert.equal(planReservation({ topics: [] }, { per: 1500, balance: 0 }).count, 0);
});

test('harga talkhis per judul: bawaan 1.200, bisa diatur admin, nilai rusak memakai bawaan', () => {
  assert.equal(DEFAULT_TOKENS.fixed.talkhisTopic, 1200);
  assert.equal(parseTokenConfig({ fixed: { talkhisTopic: 2200 } }).fixed.talkhisTopic, 2200);
  assert.equal(parseTokenConfig({ fixed: { talkhisTopic: 'abc' } }).fixed.talkhisTopic, 1200);
});

test('limit: hanya N judul pertama yang dipesan', () => {
  const r = planReservation({ topics: topics(14) }, { per: 1500, balance: 40000, limit: 5 });
  assert.equal(r.ok, true);
  assert.equal(r.count, 5);
  assert.equal(r.fee, 7500);
});
test('limit: saldo cukup untuk limit walau kurang untuk semua', () => {
  const r = planReservation({ topics: topics(14) }, { per: 1500, balance: 9000, limit: 5 });
  assert.equal(r.ok, true);
  assert.equal(r.count, 5);
});

test('ids: hanya judul satu bab yang dipesan', () => {
  const t = { topics: topics(14) };
  const ids = t.topics.slice(3, 6).map(x => x.id);
  const r = planReservation(t, { per: 1200, balance: 40000, ids });
  assert.equal(r.ok, true);
  assert.deepEqual(r.ids, ids);
  assert.equal(r.fee, 3600);
});
