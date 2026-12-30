import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLedger, PLAN_LABELS, MANUAL_PLANS } from '../api/_lib/member-history.js';

test('alasan buku token dikelompokkan dengan label yang jelas', () => {
  assert.equal(classifyLedger('buy', 35000).group, 'buy');
  assert.equal(classifyLedger('free', 2000, 'free:welcome').label, 'Gratis · token pendaftaran');
  assert.equal(classifyLedger('free', 5000, 'community:join').label, 'Gratis · gabung komunitas');
  assert.equal(classifyLedger('free', 5000, 'murajaah:imtihan-t1').label, "Hadiah · coba Muraja'ah");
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

import { buildTracking, recordPayments } from '../api/_lib/member-history.js';

const withFetch = async (handler, fn) => {
  process.env.SUPABASE_URL = 'http://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
  const real = globalThis.fetch; const posts = [];
  globalThis.fetch = async (u, o = {}) => {
    const url = String(u);
    if (o.method === 'POST') { posts.push(JSON.parse(o.body)); return { ok: true, status: 201, json: async () => [] }; }
    const body = handler(url);
    return { ok: body !== null, status: body === null ? 404 : 200, json: async () => body };
  };
  try { await fn(posts); } finally { globalThis.fetch = real; }
};

test('pelacakan: pembayaran online vs manual dan token per sumber, per anggota', async () => {
  await withFetch((url) => {
    if (url.includes('payment_checkouts')) return url.includes('offset=0') ? [
      { member_code: 'A', plan: 'imtihan', amount: 149000, paid_via: 'webhook', paid_at: '2026-11-20T00:00:00Z' },
      { member_code: 'A', plan: 'token', amount: 100000, paid_via: 'admin', paid_at: '2026-12-01T00:00:00Z' },
    ] : [];
    if (url.includes('ai_token_ledger')) return url.includes('offset=0') ? [
      { member_code: 'A', delta: 75000, reason: 'buy', ref: 'x' }, { member_code: 'B', delta: 5000, reason: 'admin:hadiah:ganti rugi', ref: null },
      { member_code: 'B', delta: 2000, reason: 'free', ref: 'free:welcome' },
    ] : [];
    return [];
  }, async () => {
    const { map } = await buildTracking();
    assert.deepEqual([map.A.paid, map.A.online, map.A.manual], [249000, 149000, 100000]);
    assert.deepEqual(map.A.plans, ['Paket Imtihan', 'Paket Token']);
    assert.equal(map.A.tok.buy, 75000);
    assert.equal(map.B.paid, 0);
    assert.deepEqual([map.B.tok.admin_gift, map.B.tok.free], [5000, 2000]);
  });
});

test('catat pembayaran: menolak input tidak valid, mencatat tanpa token, melewati duplikat', async () => {
  await withFetch((url) => {
    if (url.includes('members?')) return url.includes('nama%40x.id') || url.includes('TQ-1') ? [{ code: 'TQ-1', name: 'Nama', email: 'nama@x.id' }] : [];
    if (url.includes('payment_checkouts')) return url.includes('amount=eq.100000') ? [{ id: 1 }] : [];
    return [];
  }, async (posts) => {
    const r = await recordPayments([
      { target: 'nama@x.id', plan: 'imtihan', amount: 199000, date: '2026-11-25' },   // baru
      { target: 'TQ-1', plan: 'token', amount: 100000, date: '2026-11-25' },          // duplikat
      { target: 'tidak@ada.id', plan: 'imtihan', amount: 199000, date: '2026-11-25' }, // anggota tidak ada
      { target: 'TQ-1', plan: 'entah', amount: 199000 },                                // paket salah
      { target: 'TQ-1', plan: 'imtihan', amount: 50 },                                  // jumlah salah
      { target: 'TQ-1', plan: 'imtihan', amount: 199000, date: '2999-01-01' },          // tanggal salah
    ]);
    assert.deepEqual(r.results.map(x => x.ok), [true, true, false, false, false, false]);
    assert.equal(r.results[1].skipped, true);
    assert.equal(r.success, 2); assert.equal(r.skipped, 1);
    assert.equal(posts.length, 1);
    assert.deepEqual([posts[0].plan, posts[0].amount, posts[0].paid_via, posts[0].member_code, posts[0].status], ['imtihan', 199000, 'admin', 'TQ-1', 'paid']);
    assert.equal(posts[0].paid_at, '2026-11-25T12:00:00Z');
    assert.ok(!('tokens' in posts[0]));
  });
});

import { sourceOfMember, trackingFor } from '../api/_lib/member-history.js';
test('sumber akses anggota: online > manual > trial > admin > belum tercatat; akun gratis tersendiri', () => {
  assert.equal(sourceOfMember({ tier: 'free' }, { online: 1 }), 'free');
  assert.equal(sourceOfMember({ tier: 'library' }, { online: 100, manual: 50 }), 'online');
  assert.equal(sourceOfMember({ tier: 'library' }, { manual: 50 }), 'manual');
  assert.equal(sourceOfMember({ tier: 'library', member_type: 'trial' }, {}), 'trial');
  assert.equal(sourceOfMember({ tier: 'library' }, { tok: { admin_gift: 5 } }), 'admin');
  assert.equal(sourceOfMember({ tier: 'library', notes: 'Library diberi admin · reward' }, undefined), 'admin');
  assert.equal(sourceOfMember({ tier: 'library' }, undefined), 'legacy');
});

test('trackingFor: hanya anggota yang diminta, hasil disimpan sebentar', async () => {
  let calls = 0;
  await withFetch((url) => { calls++; if (url.includes('payment_checkouts')) return url.includes('offset=0') ? [{ member_code: 'A', plan: 'imtihan', amount: 199000, paid_via: 'webhook', paid_at: 'x' }] : []; return []; }, async () => {
    const m1 = await trackingFor(['A', 'B', 'A']);
    assert.equal(m1.A.paid, 199000);
    const before = calls;
    await trackingFor(['B', 'A']);          // daftar sama (urutan beda) → dari cache
    assert.equal(calls, before);
  });
});

test('pelacakan menandai pembayaran Paket Imtihan di harga kupon Instagram', async () => {
  const { WELCOME_OFFER } = await import('../api/_lib/offer.js');
  await withFetch((url) => {
    if (url.includes('payment_checkouts')) return url.includes('offset=0') ? [
      { member_code: 'K', plan: 'imtihan', amount: WELCOME_OFFER.price, paid_via: 'webhook', paid_at: 'x' },
      { member_code: 'N', plan: 'imtihan', amount: 199000, paid_via: 'webhook', paid_at: 'x' },
      { member_code: 'T', plan: 'token', amount: WELCOME_OFFER.price, paid_via: 'webhook', paid_at: 'x' },
    ] : [];
    return [];
  }, async () => {
    const { map } = await buildTracking();
    assert.equal(map.K.couponPaid, true);
    assert.equal(map.N.couponPaid, undefined);
    assert.equal(map.T.couponPaid, undefined);   // harga sama tapi bukan Paket Imtihan
  });
});

/* 18 Des 2026: talkhis Rp5.000 tampil di email Mayar sebagai "Paket Imtihan" (nama pelanggan Mayar terkunci dari tagihan
   pertamanya). Riwayat Admin sekarang menyebut talkhis yang dibeli. */
import { buildMemberHistory } from '../api/_lib/member-history.js';
const TID = '11111111-2222-4333-8444-555555555555';

test('riwayat Admin menyebut judul talkhis yang dibeli', async () => {
  await withFetch(url => {
    if (url.includes('ai_token_ledger')) return [];
    if (url.includes('payment_checkouts')) return [
      { id: 'a', plan: 'talkhis_bank', amount: 5000, paid_at: '2026-12-18T21:20:00Z', paid_via: 'webhook', talkhis_id: TID },
      { id: 'b', plan: 'imtihan', amount: 149000, paid_at: '2026-12-13T20:05:00Z', paid_via: 'webhook', talkhis_id: null },
    ];
    if (url.includes('talkhis_bank?id=in.')) return [{ id: TID, maddah: 'Ulum Hadis', title: 'Talkhis lengkap' }];
    return [];
  }, async () => {
    const h = await buildMemberHistory('MSR-1');
    assert.deepEqual(h.payments.map(p => p.label), ['Beli talkhis: Ulum Hadis — Talkhis lengkap', 'Paket Imtihan']);
  });
});

test('judul talkhis tidak terbaca → label umum, riwayat tetap tampil', async () => {
  await withFetch(url => {
    if (url.includes('ai_token_ledger')) return [];
    if (url.includes('talkhis_bank?id=in.')) return null;
    if (url.includes('payment_checkouts') && url.includes('talkhis_id')) return null; // kolom belum ada
    if (url.includes('payment_checkouts')) return [{ id: 'a', plan: 'talkhis_bank', amount: 5000, paid_at: '2026-12-18T21:20:00Z' }];
    return [];
  }, async () => {
    const h = await buildMemberHistory('MSR-1');
    assert.deepEqual(h.payments.map(p => p.label), ['Beli talkhis (Bank Talkhis)']);
  });
});
