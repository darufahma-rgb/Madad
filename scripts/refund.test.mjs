/* Refund dari Admin: paket dicabut, sisa token pembelian itu ditarik, uangnya keluar dari omzet. Database tiruan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.SUPABASE_URL = 'https://db.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
const { refundPreview, refundCheckout, tokensToPull, libraryAfter } = await import('../api/_lib/refund.js');
const { buildMemberHistory, classifyLedger } = await import('../api/_lib/member-history.js');
const { pickUnpaid } = await import('../api/_lib/unpaid-notice.js');

const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
const json = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
const cocok = (row, k, f) => {
  const v = row[k] ?? null, [, op, isi] = f.match(/^(eq|neq|gt|in|is)\.(.*)$/) || [];
  if (op === 'eq') return String(v) === isi;
  if (op === 'neq') return String(v) !== isi;
  if (op === 'gt') return v > Number(isi);
  if (op === 'is') return v === null;
  if (op === 'in') return isi.slice(1, -1).split(',').includes(String(v));
  throw new Error(`filter belum ditiru: ${k}=${f}`);
};
const dunia = (t, ubah = {}, gagal = () => false) => {
  const db = {
    payment_checkouts: [{ id: A, mayar_id: 'inv-a', plan: 'imtihan', amount: 149000, status: 'paid', paid_via: 'webhook', paid_at: '2026-12-19T05:54:13Z', created_at: '2026-12-19T05:52:13Z', member_code: 'MSR-1' }],
    members: [{ code: 'MSR-1', name: 'Uji', tier: 'library', notes: 'Upgrade dari akun gratis · Mayar API · inv-a', ai_tokens: 90590 }],
    ai_token_ledger: [
      { member_code: 'MSR-1', delta: 5000, reason: 'free', ref: 'community:join', created_at: '2026-12-19T05:49:15Z' },
      { member_code: 'MSR-1', delta: 100000, reason: 'buy', ref: `month:checkout:${A}:1`, created_at: '2026-12-19T05:54:18Z' },
      { member_code: 'MSR-1', delta: -14410, reason: 'spend:talkhis', ref: null, created_at: '2026-12-19T06:14:00Z' },
    ],
    group_codes: [], app_settings: [{ key: 'aiTokensStart', value: '2026-11-15T00:00:00Z' }], ...ubah,
  };
  t.mock.method(console, 'error', () => {}); t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (url, o = {}) => {
    const u = new URL(String(url)), method = o.method || 'GET', isi = o.body ? JSON.parse(o.body) : null, nama = u.pathname.split('/').pop();
    if (gagal({ nama, method, isi })) return json({ message: 'gangguan' }, 500);
    if (nama === 'charge_ai_tokens') {
      const m = db.members.find(x => x.code === isi.p_code);
      m.ai_tokens -= isi.p_amount; db.ai_token_ledger.push({ member_code: m.code, delta: -isi.p_amount, reason: isi.p_reason, ref: null, created_at: new Date().toISOString() });
      return json([{ balance: m.ai_tokens, granted: 0 }]);
    }
    if (!db[nama]) return json({ code: 'PGRST205' }, 404);
    const kena = db[nama].filter(r => [...u.searchParams].filter(([k]) => !['select', 'limit', 'order', 'offset', 'or'].includes(k)).every(([k, f]) => cocok(r, k, f)));
    if (method === 'PATCH') { kena.forEach(r => Object.assign(r, isi)); return json(kena); }
    if (method === 'DELETE') { db[nama] = db[nama].filter(r => !kena.includes(r)); return new Response(null, { status: 204 }); }
    return json(kena);
  });
  return db;
};

test('refund penuh: jadi akun gratis, hanya sisa token pembelian itu yang ditarik, tagihan tidak lunas lagi', async t => {
  const db = dunia(t);
  const p = await refundPreview(A);
  assert.deepEqual([p.library, p.tokens], ['cabut', { given: 100000, used: 14410, pull: 85590 }]);
  const r = await refundCheckout({ id: A });
  assert.deepEqual([r.ok, r.pulled, r.libraryRevoked], [true, 85590, true]);
  assert.deepEqual([db.members[0].tier, db.members[0].ai_tokens], ['free', 5000], 'token gratis dari komunitas tetap miliknya');
  assert.deepEqual([db.payment_checkouts[0].status, db.payment_checkouts[0].paid_via, db.payment_checkouts[0].amount], ['expired', 'refund', 149000]);
  assert.match((await refundCheckout({ id: A })).error, /sudah pernah/);
  assert.equal(db.members[0].ai_tokens, 5000);
});

test('dua klik bersamaan hanya menarik token sekali', async t => {
  const db = dunia(t);
  const hasil = await Promise.all([refundCheckout({ id: A }), refundCheckout({ id: A })]);
  assert.equal(hasil.filter(r => r.ok).length, 1);
  assert.equal(db.members[0].ai_tokens, 5000);
});

test('punya pembelian lain → tetap member, token pembelian lain tidak disentuh', async t => {
  const db = dunia(t);
  db.payment_checkouts.push({ id: B, plan: 'token', amount: 60000, status: 'paid', paid_via: 'webhook', member_code: 'MSR-1', created_at: '2026-12-21T00:00:00Z' });
  db.ai_token_ledger.push({ member_code: 'MSR-1', delta: 35000, reason: 'buy', ref: `checkout:${B}`, created_at: '2026-12-21T00:00:00Z' });
  db.members[0].ai_tokens += 35000;
  assert.equal((await refundPreview(A)).library, 'punya_lain');
  const r = await refundCheckout({ id: B, revokeLibrary: true });
  assert.deepEqual([r.ok, r.pulled, r.libraryRevoked, db.members[0].tier], [true, 35000, false, 'library']);
  assert.equal((await refundPreview(A)).library, 'cabut', 'sesudah yang lain di-refund, tinggal pembelian ini');
});

test('penjualan manual: token ketemu dari waktunya, akses dicabut hanya kalau admin memilihnya', async t => {
  const db = dunia(t, {
    payment_checkouts: [{ id: A, plan: 'imtihan', amount: 145000, status: 'paid', paid_via: 'admin', member_code: 'MSR-1', created_at: '2026-12-20T10:00:03Z' }],
    members: [{ code: 'MSR-1', tier: 'library', notes: 'dari admin', ai_tokens: 100000 }],
    ai_token_ledger: [{ member_code: 'MSR-1', delta: 25000, reason: 'admin:hadiah:lomba', ref: null, created_at: '2026-12-20T10:00:01Z' }, { member_code: 'MSR-1', delta: 75000, reason: 'admin:jual:wa', ref: null, created_at: '2026-12-20T10:00:01Z' }],
  });
  const p = await refundPreview(A);
  assert.deepEqual([p.library, p.tokens.pull], ['pilih', 75000]);
  assert.equal((await refundCheckout({ id: A })).libraryRevoked, false);
  assert.deepEqual([db.members[0].tier, db.members[0].ai_tokens], ['library', 25000]);
});

test('tokennya gagal ditarik → semuanya kembali seperti semula', async t => {
  const db = dunia(t, {}, ({ nama }) => nama === 'charge_ai_tokens');
  const awal = JSON.stringify(db);
  assert.match((await refundCheckout({ id: A })).error, /tidak ada yang berubah/);
  assert.equal(JSON.stringify(db), awal);
});

test('rombongan: kode yang belum dipakai hangus, yang sudah dipakai teman menahan refund', async t => {
  const db = dunia(t, { group_codes: [{ code: 'RMB-1', checkout_id: A, redeemed_at: null }, { code: 'RMB-2', checkout_id: A, redeemed_at: null }] });
  db.payment_checkouts[0].plan = 'rombongan';
  db.group_codes[0].redeemed_at = '2026-12-20T00:00:00Z';
  assert.match((await refundCheckout({ id: A })).error, /1 teman sudah menukar/);
  assert.equal(db.payment_checkouts[0].status, 'paid');
  db.group_codes[0].redeemed_at = null;
  assert.equal((await refundCheckout({ id: A })).codesRemoved, 2);
  assert.equal(db.group_codes.length, 0);
});

test('pembelian sebelum model token ditolak, supaya langganan lamanya tidak memicu isi ulang', async t => {
  const db = dunia(t);
  db.payment_checkouts[0].paid_at = '2026-10-04T00:00:00Z';
  assert.match((await refundCheckout({ id: A })).error, /sebelum sistem token/);
  assert.equal(db.payment_checkouts[0].status, 'paid');
});

test('panel Admin mengikuti Aturan Pembelian: final, hanya dua pengecualian', () => {
  const baca = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(baca('src/pages/aturan-pembelian.jsx'), /tidak dapat dikembalikan[\s\S]*terbayar dua kali[\s\S]*3 hari kerja/);
  assert.match(baca('src/pages/admin.jsx'), /data-refund-rule>[\s\S]{0,260}bersifat final\. Refund hanya kalau dia terbayar dua kali, atau aksesnya tidak bisa diaktifkan dalam 3 hari kerja/);
  assert.doesNotMatch(baca('api/_lib/hapus-member.js'), /batal beli/);
});

test('talkhis, akun yang sudah terhapus, dan tagihan yang tidak lunas', async t => {
  const db = dunia(t);
  db.payment_checkouts.push({ id: B, plan: 'talkhis_bank', amount: 20000, status: 'paid', paid_via: 'webhook', member_code: 'MSR-1', created_at: '2026-12-26T00:00:00Z' });
  const r = await refundCheckout({ id: B });
  assert.deepEqual([r.ok, r.pulled, r.libraryRevoked, db.members[0].tier], [true, 0, false, 'library']);
  db.members = [];
  const hilang = await refundCheckout({ id: A });
  assert.deepEqual([hilang.ok, hilang.pulled, db.payment_checkouts[0].status], [true, 0, 'expired']);
  db.payment_checkouts[0] = { id: A, plan: 'imtihan', amount: 149000, status: 'pending', paid_via: null, member_code: 'MSR-1' };
  assert.match((await refundPreview(A)).error, /sudah lunas/);
  assert.match((await refundPreview("x' or 1=1")).error, /tidak dikenal/);
});

test('hitungan token tidak pernah lebih dari saldo atau dari sisa pembeliannya', () => {
  const checkout = { id: A, paid_via: 'webhook', created_at: '2026-12-19T00:00:00Z' };
  const g = (delta, ref, hari, reason = 'buy') => ({ delta, ref, reason, created_at: `2026-12-${hari}T00:00:00Z` });
  assert.equal(tokensToPull({ checkout, balance: 300, ledger: [g(1000, `checkout:${A}`, 19)] }).pull, 300);
  assert.equal(tokensToPull({ checkout, balance: -20, ledger: [g(1000, `checkout:${A}`, 19)] }).pull, 0);
  assert.equal(tokensToPull({ checkout, balance: 5000, ledger: [g(1000, `checkout:${A}`, 19), g(-4000, null, 20, 'spend:chat'), g(8000, 'x', 21)] }).pull, 0);
  assert.equal(tokensToPull({ checkout, balance: 900, ledger: [g(1000, `checkout:${B}`, 19)] }).pull, 0);
  assert.equal(libraryAfter({ checkout: { plan: 'ai' }, member: { tier: 'library', notes: '' } }), 'tetap');
});

test('setelah refund: riwayat menandainya, omzetnya nol, dan orangnya tidak ditagih lagi', async t => {
  dunia(t);
  await refundCheckout({ id: A });
  const h = await buildMemberHistory('MSR-1');
  assert.deepEqual([h.paidTotal, h.payments[0].refunded, h.payments[0].refundable], [0, true, false]);
  assert.equal(classifyLedger('admin:refund', -5).group, 'refund');
  const baru = new Date(Date.now() - 2 * 86400e3).toISOString();
  const row = { id: A, plan: 'imtihan', amount: 149000, status: 'expired', created_at: baru, member_code: 'MSR-1' };
  assert.ok(pickUnpaid([row], { tier: 'free', status: 'active' }));
  assert.equal(pickUnpaid([{ ...row, paid_via: 'refund' }], { tier: 'free', status: 'active' }), null);
  const baca = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(baca('api/_lib/admin-reports.js'), /status=in\.\(pending,expired\)&paid_via=is\.null/);
  assert.match(baca('api/_lib/offer.js'), /status=in\.\(pending,expired\)&paid_via=is\.null/);
});
