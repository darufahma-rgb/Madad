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

const buy = async (t, body, member = {}, { affiliate = null, action = 'checkout' } = {}) => {
  const id = `user-${++n}`;
  const row = { code: `MSR-TEST-${n}`, name: 'Tes', email: 'tes@contoh.test', status: 'active', tier: 'free', member_type: null, auth_user_id: id, ...member };
  const sent = { checkout: null, mayar: null };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const u = String(url), method = init.method || 'GET';
    if (u.includes('/auth/v1/user')) return json({ id, email: row.email });
    if (u.includes('/payments/create')) { sent.mayar = JSON.parse(init.body); return json({ statusCode: 200, data: { id: 'inv', link: 'https://bayar.test/inv', transactionId: 'trx' } }); }
    if (u.includes('/app_settings')) return json([{ key: 'aiTokensStart', value: '2026-11-01T00:00:00Z' }]);
    if (u.includes('/affiliates?')) return json(affiliate ? [affiliate] : []);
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
  const req = Object.assign(Readable.from([JSON.stringify(body)]), { method: 'POST', query: { action }, headers: { authorization: 'Bearer tes', host: 'localhost' } });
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
/* Judul tagihan di Mayar (email "Pembayaran Diterima") mengikuti nama paket di toko token, bukan masa hari paket lama.
   Kasus nyata (14 Des 2026): Paket Imtihan model token masuk Mayar sebagai "Paket Imtihan (Library + AI Partner 60 hari)". */
test('judul tagihan Mayar memakai nama paket token dan isi tokennya', async t => {
  const imtihan = await buy(t, { plan: 'token', pack: 't199' }, coupon);
  assert.equal(imtihan.sent.mayar.name, 'Talqeeh Paket Imtihan (Library + 75.000 token AI + isi ulang 35.000 bulan depan)');
  assert.ok(!/hari/.test(imtihan.sent.mayar.name));
  assert.equal(imtihan.sent.mayar.description, `${imtihan.sent.mayar.name} untuk tes@contoh.test`);
  const page = await buy(t, { plan: 'imtihan' });
  assert.equal(page.sent.mayar.name, 'Talqeeh Paket Imtihan (Library + 75.000 token AI + isi ulang 35.000 bulan depan)');
  const small = await buy(t, { plan: 'token', pack: 't100' });
  assert.equal(small.sent.mayar.name, "Talqeeh Paket Muraja'ah (35.000 token AI)");
  const big = await buy(t, { plan: 'token', pack: 't199' }, { tier: 'library' });
  assert.equal(big.sent.mayar.name, 'Talqeeh Paket Imtihan (75.000 token AI + isi ulang 35.000 bulan depan)');
  const addon = await buy(t, { plan: 'token', pack: 'r60' }, { tier: 'library' });
  assert.equal(addon.sent.mayar.name, 'Talqeeh Isi Ulang Ringan (35.000 token AI)');
  const library = await buy(t, { plan: 'library' });
  assert.equal(library.sent.mayar.name, 'Talqeeh Library');
});

test('promo kilat: judul memakai token promonya', async t => {
  const r = await buy(t, { plan: 'token', pack: 't199' }, { offer_started_at: new Date(Date.now() - 10 * 60e3).toISOString() });
  assert.match(r.sent.mayar.name, /^Talqeeh Paket Imtihan \(Library \+ 100\.000 token AI/);
});

/* ── Tautan mitra Rp145.000 dan Promo Akhir Tahun ── */
const mitra = { affiliate: { slug: 'ahmad-kmm', name: 'Ahmad', member_code: 'MSR-LAIN', status: 'approved' } };
const flashNow = { offer_started_at: new Date(Date.now() - 10 * 60e3).toISOString() };

test('akun undangan mitra ditagih Rp145.000, komisi Rp20.000, walau promo kilatnya sedang berjalan', async t => {
  for (const m of [{}, flashNow]) {
    const r = await buy(t, { plan: 'imtihan' }, { affiliate_slug: 'ahmad-kmm', ...m }, mitra);
    assert.deepEqual([r.checkout.amount, r.sent.checkout.affiliate_commission, r.sent.checkout.tokens], [145000, 20000, 75000]);
  }
});

test('Promo Akhir Tahun tidak ditawarkan ke akun mitra yang harganya lebih murah, tapi tetap kalau potongan mitranya kecil', async t => {
  const tagged = { affiliate_slug: 'ahmad-kmm' };
  assert.equal((await buy(t, {}, { ...tagged, ...flashNow }, { ...mitra, action: 'offer' })).offer, null);
  assert.equal((await buy(t, {}, tagged, { ...mitra, action: 'offer-flash-start' })).status, 'mitra');
  const kecil = { affiliate: { ...mitra.affiliate, buyer_discount: 10000 } };
  assert.equal((await buy(t, {}, { ...tagged, ...flashNow }, { ...kecil, action: 'offer' })).offer.price, 149000);
  assert.equal((await buy(t, {}, flashNow, { action: 'offer' })).offer.tokens, 100000);
});

test('Supabase sesaat tidak terjangkau saat membuat tagihan → gagal & bisa dicoba lagi, tidak ada tagihan judul lama', async t => {
  const { clearTokenCache } = await import('../api/_lib/tokens.js');
  clearTokenCache();
  const sent = { mayar: null, insert: false };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) return json({ id: 'user-down', email: 'tes@contoh.test' });
    if (u.includes('/app_settings')) throw new TypeError('fetch failed');
    if (u.includes('/payments/create')) { sent.mayar = JSON.parse(init.body); return json({ statusCode: 200, data: { id: 'inv', link: 'https://bayar.test/inv' } }); }
    if (u.includes('/members?')) return json([{ code: 'MSR-DOWN', name: 'Tes', email: 'tes@contoh.test', status: 'active', tier: 'free', member_type: null, auth_user_id: 'user-down' }]);
    if (u.includes('/payment_checkouts') && (init.method || 'GET') === 'POST') sent.insert = true;
    return json([]);
  });
  const out = {};
  const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(v) { out.body = v; return this; }, end() {} };
  const req = Object.assign(Readable.from([JSON.stringify({ plan: 'imtihan' })]), { method: 'POST', query: { action: 'checkout' }, headers: { authorization: 'Bearer tes', host: 'localhost' } });
  await handler(req, res);
  assert.equal(out.body.ok, false);
  assert.equal(sent.mayar, null);
  assert.equal(sent.insert, false);
  clearTokenCache();
});
