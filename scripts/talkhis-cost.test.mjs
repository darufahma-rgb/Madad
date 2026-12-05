import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeTalkhisCost } from '../api/_lib/talkhis-cost.js';

const row = (member_code, detail, cost_usd, estimated = false) => ({ member_code, detail, cost_usd, estimated });
// Anggota A: 4 judul, biaya inti $0,16 total ($0,04 per judul) + pemetaan $0,02 + latihan $0,05 (tidak masuk harga per judul)
const A = [...Array(4).fill(0).flatMap(() => [row('A', 'new', 0.01), row('A', 'check', 0.01), row('A', 'complete', 0.015), row('A', 'check', 0.005)]), row('A', 'map', 0.02), row('A', 'exercise', 0.05)];
// Anggota B: 5 judul berat ($0,10 per judul)
const B = Array(5).fill(0).flatMap(() => [row('B', 'new', 0.03), row('B', 'check', 0.02), row('B', 'complete', 0.03), row('B', 'continue', 0.02)]);
// Anggota C: hanya 1 judul (terlalu sedikit untuk dijadikan dasar harga)
const C = [row('C', 'new', 0.5), row('C', 'check', 0.5)];

test('biaya inti per judul memakai tulis+lengkapi+lanjutan+cek, tanpa pemetaan dan latihan', () => {
  const r = summarizeTalkhisCost([...A, ...B, ...C], { rate: 2, price: 1500 });
  const a = r.members.find(m => m.code === 'A');
  assert.equal(a.topics, 4);
  assert.ok(Math.abs(a.coreUsd - 0.16) < 1e-9 && Math.abs(a.perTopicUsd - 0.04) < 1e-9);
  assert.equal(a.perTopicTokens, 800);                  // $0,04 → 400 token × tarif 200%
  assert.ok(Math.abs(a.mapUsd - 0.02) < 1e-9 && Math.abs(a.extraUsd - 0.05) < 1e-9);
  assert.equal(r.members.find(m => m.code === 'B').perTopicTokens, 2000);
});

test('usulan harga: 1,3 × persentil 90 dari anggota dengan cukup judul; anggota 1 judul tidak ikut', () => {
  const r = summarizeTalkhisCost([...A, ...B, ...C], { rate: 2, price: 1500 });
  assert.equal(r.sample, 2);                            // A dan B saja
  assert.deepEqual([r.perTopicTokens.p50, r.perTopicTokens.p90, r.perTopicTokens.max], [800, 2000, 2000]);
  assert.equal(r.suggestedPrice, 2600);                 // 2000 × 1,3
  assert.equal(r.coveredPct, 50);                       // A tertutup harga 1.500, B tidak
});

test('data kosong, admin/system diabaikan, biaya tak diketahui dihitung sebagai ditaksir', () => {
  assert.equal(summarizeTalkhisCost([], {}).topicsTotal, 0);
  const r = summarizeTalkhisCost([row('ADMIN', 'new', 1), row('X', 'new', null, true), row('X', 'check', 0.01)], { rate: 1 });
  assert.equal(r.members.length, 1);
  assert.equal(r.members[0].estimated, 1);
});
