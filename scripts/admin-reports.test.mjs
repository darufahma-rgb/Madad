import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFinance, summarizeBuyers, summarizeLoyal, summarizeUnpaid, computeCohorts, computeChannels, classifyChannel, mondayOf } from '../api/_lib/admin-reports.js';
import { classifyFailure, summarizeFailures } from '../api/_lib/ai-failures.js';
import { summarizeDaily, cairoDay } from '../api/_lib/ai-usage.js';
import { summarizeIssues } from '../api/_lib/issues.js';

test('keuangan: pemasukan, biaya AI, laba kotor, dan per paket (rentang yang sama)', () => {
  const r = computeFinance({
    from: '2026-12-01', to: '2026-12-07', usdRate: 16000, minRateValue: 2,
    payments: [
      { member_code: 'A', plan: 'imtihan', amount: 199000, paid_at: '2026-12-02T10:00:00Z' },
      { member_code: 'B', plan: 'token', amount: 100000, paid_at: '2026-12-03T10:00:00Z' },
      { member_code: 'C', plan: 'imtihan', amount: 149000, paid_at: '2026-11-20T10:00:00Z' },   // di luar rentang
      { member_code: 'D', plan: 'imtihan', amount: 0, paid_at: '2026-12-02T10:00:00Z' },        // nol tidak dihitung
    ],
    costs: [{ member_code: 'A', day: '2026-12-02', cost_usd: 1 }, { member_code: 'B', day: '2026-12-05', cost_usd: 0.5 }, { member_code: 'A', day: '2026-11-01', cost_usd: 9 }],
    members: [{ code: 'A', tier: 'library', ai_tokens: 50000, ai_tokens_granted: 75000 }, { code: 'B', tier: 'library', ai_tokens: 10000, ai_tokens_granted: 35000 }, { code: 'F', tier: 'free', ai_tokens: 1500, ai_tokens_granted: 2000 }, { code: 'G', tier: 'library', ai_tokens: -300, ai_tokens_granted: 1000 }],
  });
  assert.deepEqual([r.revenue, r.transactions, r.aiIdr, r.gross], [299000, 2, 24000, 275000]);        // biaya $1,5 × 16.000
  assert.equal(r.byPlan.find(p => p.plan === 'imtihan').aiIdr, 16000);                                  // hanya biaya A di rentang
  assert.equal(r.byPlan.find(p => p.plan === 'token').revenue, 100000);
  assert.equal(r.liability.tokens, 61500);                                                              // saldo minus tidak ikut
  assert.equal(r.liability.worstIdr, Math.round((61500 * 0.0001 * 16000) / 2));
  assert.deepEqual([r.liability.paid.holders, r.liability.free.holders], [2, 1]);
  assert.ok(r.liability.utilization > 0 && r.liability.utilization < 1);
});

test('pembeli imtihan: penanda belum dipakai, hampir habis, minus, diam, tidak puas', () => {
  const now = Date.parse('2026-12-10T00:00:00Z');
  const members = { A: { name: 'A', ai_tokens: 70000, ai_tokens_granted: 75000 }, B: { name: 'B', ai_tokens: 5000, ai_tokens_granted: 75000 }, C: { name: 'C', ai_tokens: -100, ai_tokens_granted: 75000 }, D: { name: 'D', ai_tokens: 40000, ai_tokens_granted: 75000 } };
  const rows = summarizeBuyers({
    now, members,
    buyers: ['A', 'B', 'C', 'D'].map(code => ({ code, plan: 'imtihan', amount: 199000, paid_at: '2026-12-01T00:00:00Z' })),
    costs: [{ member_code: 'B', day: '2026-12-09', kind: 'talkhis', cost_usd: 1 }, { member_code: 'C', day: '2026-12-09', kind: 'chat', cost_usd: 1 }, { member_code: 'D', day: '2026-12-01', kind: 'chat', cost_usd: 0.1 }],
    feedback: [{ member_code: 'D', rating: -1 }, { member_code: 'D', rating: -1 }, { member_code: 'D', rating: 1 }],
  });
  const by = Object.fromEntries(rows.map(r => [r.code, r]));
  assert.deepEqual(by.A.flags, ['belum_dipakai']);
  assert.deepEqual(by.B.flags, ['hampir_habis']);
  assert.deepEqual(by.C.flags, ['minus']);
  assert.deepEqual(by.D.flags, ['diam', 'tidak_puas']);
  assert.equal(by.B.usedPct > 0.9, true);
  assert.equal(by.B.topKinds[0], 'talkhis');
});

test('kohort: aktif/kembali/beli dihitung per orang yang sama; kelompok muda ditandai null', () => {
  const now = Date.parse('2026-12-16T12:00:00Z');                       // Rabu
  assert.equal(mondayOf('2026-12-16'), '2026-12-14');
  const members = [
    { code: 'A', created_at: '2026-11-17T08:00:00Z' }, { code: 'B', created_at: '2026-11-18T08:00:00Z' }, { code: 'C', created_at: '2026-11-19T08:00:00Z' },   // minggu 16 Nov
    { code: 'N', created_at: '2026-12-15T08:00:00Z' },                                                                                                      // minggu ini
  ];
  const costs = [{ member_code: 'A', day: '2026-11-17' }, { member_code: 'A', day: '2026-11-20' }, { member_code: 'B', day: '2026-11-18' }];
  const payments = [{ member_code: 'A', amount: 199000, paid_at: '2026-11-25T00:00:00Z' }, { member_code: 'C', amount: 0, paid_at: '2026-11-25T00:00:00Z' }];
  const cohorts = computeCohorts({ members, costs, payments, now, weeks: 5 });
  const w = cohorts.find(c => c.start === '2026-11-16');
  assert.deepEqual([w.size, w.active7, w.back7, w.buy30, w.matured30], [3, 2, 1, 1, false]);   // A,B aktif; hanya A kembali; hanya A beli (belum final)
  const cur = cohorts.find(c => c.start === '2026-12-14');
  assert.deepEqual([cur.size, cur.active7, cur.buy30], [1, null, null]);
});

test('kanal: workshop > mitra > kerja sama > kupon IG > admin > organik; slug dirinci', () => {
  const ws = new Set(['W']);
  assert.equal(classifyChannel({ code: 'W', affiliate_slug: 'x' }, { workshopCodes: ws }).channel, 'workshop');
  assert.equal(classifyChannel({ code: 'M', affiliate_slug: 'budi' }).channel, 'mitra');
  assert.equal(classifyChannel({ code: 'K', partner_slug: 'kmm' }).channel, 'kerja_sama');
  assert.equal(classifyChannel({ code: 'I', offer_coupon_at: 'x' }).channel, 'kupon_ig');
  assert.equal(classifyChannel({ code: 'D', notes: 'Diberi admin' }).channel, 'admin');
  assert.equal(classifyChannel({ code: 'O' }).channel, 'organik');
  const r = computeChannels({ from: '2026-12-01', to: '2026-12-31', workshopCodes: ws,
    members: [{ code: 'M1', created_at: '2026-12-02', affiliate_slug: 'budi' }, { code: 'M2', created_at: '2026-12-03', affiliate_slug: 'budi' }, { code: 'O1', created_at: '2026-12-04' }, { code: 'OLD', created_at: '2026-10-01' }],
    payments: [{ member_code: 'M1', amount: 199000 }, { member_code: 'O1', amount: 100000 }] });
  assert.equal(r.total, 3);
  const m = r.channels.find(c => c.channel === 'mitra');
  assert.deepEqual([m.signups, m.buyers, m.revenue, m.buyRate], [2, 1, 199000, 0.5]);
  assert.deepEqual(r.slugs[0], { channel: 'mitra', slug: 'budi', signups: 2, buyers: 1, revenue: 199000 });
});

test('kegagalan AI: penggolongan alasan dan laju gagal per fitur', () => {
  assert.equal(classifyFailure('Request timed out'), 'timeout');
  assert.equal(classifyFailure(new Error('OpenRouter 402 insufficient credits')), 'kuota');
  assert.equal(classifyFailure('upstream 503 overloaded'), 'model');
  assert.equal(classifyFailure('sesuatu yang lain'), 'lainnya');
  const s = summarizeFailures(
    [{ at: '1', kind: 'ocr', reason: 'timeout' }, { at: '2', kind: 'ocr', reason: 'ocr_kosong' }, { at: '3', kind: 'talkhis', reason: 'model' }],
    [{ kind: 'ocr', n: 8 }, { kind: 'talkhis', n: 97 }, { kind: 'chat', n: 50 }]);
  assert.equal(s.total, 3);
  const ocr = s.kinds.find(k => k.kind === 'ocr');
  assert.deepEqual([ocr.failures, ocr.success, Math.round(ocr.rate * 100)], [2, 8, 20]);
  assert.equal(s.kinds[0].kind, 'ocr');                                  // gagal terbanyak di atas
  assert.equal(s.recent[0].kind, 'talkhis');                             // terbaru dulu
});

test('keluhan: ringkasan terbuka, per kategori 30 hari, dan nama anggota', () => {
  const now = Date.parse('2026-12-10T00:00:00Z');
  const s = summarizeIssues([
    { id: 3, created_at: '2026-12-09T00:00:00Z', category: 'talkhis', note: 'x', status: 'open', member_code: 'A' },
    { id: 2, created_at: '2026-12-01T00:00:00Z', category: 'talkhis', note: 'y', status: 'resolved', member_code: null, contact: '0812' },
    { id: 1, created_at: '2026-09-01T00:00:00Z', category: 'pdf_ocr', note: 'z', status: 'open' },
  ], { A: { name: 'Ani' } }, now);
  assert.equal(s.open, 2);
  assert.deepEqual(s.byCategory, [{ category: 'talkhis', label: 'Talkhis', n: 2 }]);   // yang sebelum 30 hari tidak ikut
  assert.equal(s.list[0].name, 'Ani');
  assert.equal(s.list[1].contact, '0812');
});

test('pelanggan setia: minimal 2 kali bayar, urut tersering, bonus & beli lagi sejak bonus', () => {
  const payments = [
    { member_code: 'A', plan: 'imtihan', amount: 149000, paid_at: '2026-11-01T10:00:00Z' },
    { member_code: 'A', plan: 'token', amount: 50000, paid_at: '2026-12-01T10:00:00Z' },
    { member_code: 'A', plan: 'token', amount: 50000, paid_at: '2026-12-20T10:00:00Z' },
    { member_code: 'B', plan: 'token', amount: 50000, paid_at: '2026-12-02T10:00:00Z' },
    { member_code: 'B', plan: 'talkhis_bank', amount: 5000, paid_at: '2026-12-03T10:00:00Z' },
    { member_code: 'C', plan: 'imtihan', amount: 199000, paid_at: '2026-12-05T10:00:00Z' },
    { member_code: 'C', plan: 'imtihan', amount: 0, paid_at: '2026-12-06T10:00:00Z' },
  ];
  const out = summarizeLoyal({ payments, members: { A: { name: 'Ahmad', ai_tokens: 1200 } }, bonuses: [{ member_code: 'A', delta: 25000, created_at: '2026-12-10T00:00:00Z' }] });
  assert.deepEqual(out.map(x => x.code), ['A', 'B']);                 // C cuma sekali bayar (yang Rp0 tidak dihitung)
  assert.equal(out[0].count, 3); assert.equal(out[0].total, 249000);
  assert.deepEqual(out[0].plans, { imtihan: 1, token: 2 });
  assert.equal(out[0].name, 'Ahmad'); assert.equal(out[0].balance, 1200);
  assert.deepEqual(out[0].bonus, { count: 1, tokens: 25000, last: '2026-12-10T00:00:00Z' });
  assert.equal(out[0].boughtSinceBonus, true);                        // beli lagi 20 Des, sesudah bonus 10 Des
  assert.equal(out[1].bonus.count, 0); assert.equal(out[1].balance, null);
});

test('belum selesai bayar: satu baris per orang, yang akhirnya bayar hilang, WA dari members', () => {
  const checkouts = [
    { id: 1, member_code: 'A', email: 'a@x', plan: 'imtihan', amount: 199000, status: 'expired', created_at: '2026-12-20T10:00:00Z' },
    { id: 2, member_code: 'A', email: 'a@x', plan: 'imtihan', amount: 149000, status: 'pending', created_at: '2026-12-21T10:00:00Z' },
    { id: 3, member_code: 'B', email: 'b@x', plan: 'token', amount: 50000, status: 'pending', created_at: '2026-12-21T09:00:00Z' },
    { id: 4, member_code: null, email: 'C@x', name: 'Cici', plan: 'imtihan', amount: 199000, status: 'pending', created_at: '2026-12-22T09:00:00Z' },
    { id: 5, member_code: 'D', email: 'd@x', plan: 'imtihan', amount: 0, status: 'pending', created_at: '2026-12-22T09:00:00Z' },
  ];
  const paid = [{ member_code: 'B', email: 'b@x', paid_at: '2026-12-21T09:30:00Z' }, { member_code: 'A', paid_at: '2026-12-19T00:00:00Z' }];
  const out = summarizeUnpaid({ checkouts, paid, members: { A: { name: 'Ahmad', whatsapp: '0812' } } });
  assert.deepEqual(out.map(x => x.key), ['email:c@x', 'A']);           // B bayar sesudahnya; D Rp0 diabaikan; bayar A sebelum tagihan tidak dihitung
  assert.equal(out[1].tries, 2); assert.equal(out[1].last.amount, 149000); assert.equal(out[1].wa, '0812'); assert.equal(out[1].name, 'Ahmad');
  assert.equal(out[0].name, 'Cici'); assert.equal(out[0].wa, '');
});

test('pemakaian AI per hari: hari Kairo, tanpa admin/sistem, rata-rata & biaya per orang dalam rupiah', () => {
  assert.equal(cairoDay('2026-12-22T21:30:00Z'), '2026-12-23');      // 00.30 Kairo sudah hari berikutnya
  const rows = [
    { at: '2026-12-22T08:00:00Z', member_code: 'A', _cost: 0.10 },
    { at: '2026-12-22T09:00:00Z', member_code: 'A', _cost: 0.05 },
    { at: '2026-12-22T10:00:00Z', member_code: 'B', _cost: 0.01 },
    { at: '2026-12-22T11:00:00Z', member_code: 'ADMIN', _cost: 5 },
    { at: '2026-12-22T22:00:00Z', member_code: 'B', _cost: 0.02 },
  ];
  const out = summarizeDaily(rows, 20000, { A: { name: 'Ahmad', tier: 'library', imtihan: true }, B: { tier: 'free' } });
  assert.deepEqual(out[1].people.map(p => p.type), ['berbayar', 'gratis']);
  assert.deepEqual(out.map(d => [d.day, d.users, d.calls, d.costIdr]), [['2026-12-23', 1, 1, 400], ['2026-12-22', 2, 3, 3200]]);
  assert.equal(out[1].avgIdr, 1600);
  assert.deepEqual(out[1].people.map(p => [p.code, p.name, p.calls, p.costIdr]), [['A', 'Ahmad', 2, 3000], ['B', '', 1, 200]]);
});
