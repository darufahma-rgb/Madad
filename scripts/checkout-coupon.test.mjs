/* Checkout dari awal sampai tagihan Mayar, memakai handler asli (api/login.js) dengan Supabase & Mayar tiruan.
   Kasus nyata (14 Des 2026): akun gratis sudah punya kupon Rp149.000, membeli "Paket Imtihan" di toko token, ditagih Rp199.000. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
process.env.SUPABASE_URL = 'https://db.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
process.env.MAYAR_API_KEY = 'test-only';
const { default: handler } = await import('../api/login.js');

const json = (v, status = 200) => new Response(JSON.stringify(v), { status });
let n = 0;

const buy = async (t, body, member = {}) => {
  const id = `user-${++n}`;
  const row = { code: `MSR-TEST-${n}`, name: 'Tes', email: 'tes@contoh.test', status: 'active', tier: 'free', member_type: null, auth_user_id: id, ...member };
  const sent = { checkout: null, mayar: null };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const u = String(url), method = init.method || 'GET';
    if (u.includes('/auth/v1/user')) return json({ id, email: row.email });
    if (u.includes('/payments/create')) { sent.mayar = JSON.parse(init.body); return json({ statusCode: 200, data: { id: 'inv', link: 'https://bayar.test/inv', transactionId: 'trx' } }); }
    if (u.includes('/app_settings')) return json([{ key: 'aiTokensStart', value: '2026-11-01T00:00:00Z' }]);
    if (u.includes('/members?')) return json([row]);
    if (u.includes('/payment_checkouts')) {
      if (method === 'POST') { sent.checkout = { id: '00000000-0000-4000-8000-000000000001', status: 'pending', ...JSON.parse(init.body) }; return json([sent.checkout]); }
      if (method === 'PATCH') { Object.assign(sent.checkout, JSON.parse(init.body)); return json([sent.checkout]); }
      return json([]);
    }
    return json([]);
  });
  const out = {};
  const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(v) { out.body = v; return this; }, end() {} };
  const req = Object.assign(Readable.from([JSON.stringify(body)]), { method: 'POST', query: { action: 'checkout' }, headers: { authorization: 'Bearer tes', host: 'localhost' } });
  await handler(req, res);
  return { ...out.body, sent };
};

const ago = (hours) => new Date(Date.now() - hours * 3600e3).toISOString();
const coupon = { offer_coupon_at: ago(1), offer_coupon_code: 'TQ-7K3M9P' };

test('kupon aktif + paket besar dari toko token → ditagih Rp149.000 sebagai Paket Imtihan', async t => {
  const r = await buy(t, { plan: 'token', pack: 't199' }, coupon);
  assert.equal(r.ok, true);
  assert.equal(r.checkout.plan, 'imtihan');
  assert.equal(r.checkout.amount, 149000);
  assert.equal(r.sent.mayar.amount, 149000);
  assert.deepEqual([r.sent.checkout.tokens, r.sent.checkout.token_months, r.sent.checkout.token_refill], [75000, 2, 35000]);
});

test('halaman Paket Imtihan dengan kode kupon → Rp149.000; tanpa kode tetap harga normal', async t => {
  assert.equal((await buy(t, { plan: 'imtihan', coupon: 'TQ-7K3M9P' }, coupon)).checkout.amount, 149000);
  assert.equal((await buy(t, { plan: 'imtihan' }, coupon)).checkout.amount, 199000);
});

test('promo kilat yang berjalan juga berlaku dari toko token, berikut token promonya', async t => {
  const r = await buy(t, { plan: 'token', pack: 't199' }, { offer_started_at: new Date(Date.now() - 10 * 60e3).toISOString() });
  assert.equal(r.checkout.amount, 149000);
  assert.equal(r.sent.checkout.tokens, 100000);
});

test('kupon habis atau tidak ada → harga normal dengan isi yang sama', async t => {
  for (const m of [{}, { ...coupon, offer_coupon_at: ago(25) }]) {
    const r = await buy(t, { plan: 'token', pack: 't199' }, m);
    assert.equal(r.checkout.amount, 199000);
    assert.equal(r.sent.checkout.tokens, 75000);
  }
});

test('paket kecil dan pembelian member Library tidak berubah', async t => {
  const small = await buy(t, { plan: 'token', pack: 't100' }, coupon);
  assert.deepEqual([small.checkout.plan, small.checkout.amount], ['token', 100000]);
  const lib = await buy(t, { plan: 'token', pack: 't199' }, { tier: 'library' });
  assert.deepEqual([lib.checkout.plan, lib.checkout.amount], ['token', 199000]);
  const addon = await buy(t, { plan: 'token', pack: 'r60' }, { tier: 'library' });
  assert.deepEqual([addon.checkout.plan, addon.checkout.amount], ['token', 60000]);
  assert.equal((await buy(t, { plan: 'token', pack: 'r60' })).status, 'addon_needs_library');
});