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
/* Jam tes dikunci: 30 Des 2026, Promo Akhir Tahun masih berjalan dan Harga Spesial H-3 sudah selesai. Hasilnya tidak ikut berubah
   dengan tanggal komputer. Tes H-3 memakai H3. */
const SEKARANG = Date.parse('2026-12-30T10:00:00Z'), H3 = Date.parse('2026-12-27T10:00:00Z');
const jam = (t, now = SEKARANG) => { t.mock.timers.reset(); t.mock.timers.enable({ apis: ['Date'], now }); };

const buy = async (t, body, member = {}, { affiliate = null, action = 'checkout', paid = [], settings = [], now = SEKARANG, noMember = false } = {}) => {
  jam(t, now);
  const id = `user-${++n}`;
  const row = { code: `MSR-TEST-${n}`, name: 'Tes', email: 'tes@contoh.test', status: 'active', tier: 'free', member_type: null, auth_user_id: id, ...member };
  const sent = { checkout: null, mayar: null, memberPatches: [] };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const u = String(url), method = init.method || 'GET';
    if (u.includes('/auth/v1/user')) return json({ id, email: row.email });
    if (u.includes('/payments/create')) { sent.mayar = JSON.parse(init.body); return json({ statusCode: 200, data: { id: 'inv', link: 'https://bayar.test/inv', transactionId: 'trx' } }); }
    if (u.includes('/app_settings')) return json([{ key: 'aiTokensStart', value: '2026-11-01T00:00:00Z' }, ...settings]);
    if (u.includes('/affiliates?')) return json(affiliate ? [affiliate] : []);
    if (u.includes('/members?')) { if (method === 'PATCH') { const patch = JSON.parse(init.body); sent.memberPatches.push(patch); Object.assign(row, patch); } if (method === 'POST') { noMember = false; Object.assign(row, JSON.parse(init.body)); } return json(noMember ? [] : [row]); }
    if (u.includes('/payment_checkouts')) {
      if (method === 'POST') { sent.checkout = { id: '00000000-0000-4000-8000-000000000001', status: 'pending', ...JSON.parse(init.body) }; return json([sent.checkout]); }
      if (method === 'PATCH') { Object.assign(sent.checkout, JSON.parse(init.body)); return json([sent.checkout]); }
      return json(paid);
    }
    return json([]);
  });
  const out = {};
  const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(v) { out.body = v; return this; }, end() {} };
  const req = Object.assign(Readable.from([JSON.stringify(body)]), { method: 'POST', query: { action }, headers: { authorization: 'Bearer tes', host: 'localhost' } });
  await handler(req, res);
  return { ...out.body, sent };
};

const ago = (hours) => new Date(SEKARANG - hours * 3600e3).toISOString();
const coupon = { offer_coupon_at: ago(1), offer_coupon_code: 'TQ-7K3M9P' };

test('kupon aktif + paket besar dari toko token → ditagih Rp149.000 sebagai Paket Imtihan', async t => {
  const r = await buy(t, { plan: 'token', pack: 't199' }, coupon);
  assert.equal(r.ok, true);
  assert.equal(r.checkout.plan, 'imtihan');
  assert.equal(r.checkout.amount, 149000);
  assert.equal(r.sent.mayar.amount, 149000);
  assert.deepEqual([r.sent.checkout.tokens, r.sent.checkout.token_months, r.sent.checkout.token_refill], [100000, 2, 35000]);
  assert.deepEqual([r.checkout.tokens, r.checkout.months, r.checkout.refill], [100000, 2, 35000]);   // layar checkout
});

test('halaman Paket Imtihan dengan kode kupon → Rp149.000; tanpa kode tetap harga normal', async t => {
  const pakai = await buy(t, { plan: 'imtihan', coupon: 'TQ-7K3M9P' }, coupon), tanpa = await buy(t, { plan: 'imtihan' }, coupon);
  assert.deepEqual([pakai.checkout.amount, pakai.sent.checkout.tokens], [149000, 100000]);
  assert.deepEqual([tanpa.checkout.amount, tanpa.sent.checkout.tokens], [199000, 75000]);
});

test('promo kilat yang berjalan juga berlaku dari toko token, berikut token promonya', async t => {
  const r = await buy(t, { plan: 'token', pack: 't199' }, { offer_started_at: new Date(SEKARANG - 10 * 60e3).toISOString() });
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
  assert.equal(imtihan.sent.mayar.name, 'Talqeeh Paket Imtihan (Library + 100.000 token AI + bulan depan diisi sampai 35.000)');
  assert.ok(!/hari/.test(imtihan.sent.mayar.name));
  assert.equal(imtihan.sent.mayar.description, `${imtihan.sent.mayar.name} untuk tes@contoh.test`);
  const page = await buy(t, { plan: 'imtihan' });
  assert.equal(page.sent.mayar.name, 'Talqeeh Paket Imtihan (Library + 75.000 token AI + bulan depan diisi sampai 35.000)');
  const small = await buy(t, { plan: 'token', pack: 't100' });
  assert.equal(small.sent.mayar.name, "Talqeeh Paket Muraja'ah (35.000 token AI)");
  const big = await buy(t, { plan: 'token', pack: 't199' }, { tier: 'library' });
  assert.equal(big.sent.mayar.name, 'Talqeeh Paket Imtihan (75.000 token AI + bulan depan diisi sampai 35.000)');
  const addon = await buy(t, { plan: 'token', pack: 'r60' }, { tier: 'library' });
  assert.equal(addon.sent.mayar.name, 'Talqeeh Isi Ulang Ringan (35.000 token AI)');
  const library = await buy(t, { plan: 'library' });
  assert.equal(library.sent.mayar.name, 'Talqeeh Library');
});

test('promo kilat: judul memakai token promonya', async t => {
  const r = await buy(t, { plan: 'token', pack: 't199' }, { offer_started_at: new Date(SEKARANG - 10 * 60e3).toISOString() });
  assert.match(r.sent.mayar.name, /^Talqeeh Paket Imtihan \(Library \+ 100\.000 token AI/);
});

/* ── Tautan mitra Rp145.000 dan Promo Akhir Tahun ── */
const mitra = { affiliate: { slug: 'ahmad-kmm', name: 'Ahmad', member_code: 'MSR-LAIN', status: 'approved' } };
const flashNow = { offer_started_at: new Date(SEKARANG - 10 * 60e3).toISOString() };

test('akun undangan mitra ditagih Rp145.000, komisi Rp20.000, walau promo kilatnya sedang berjalan', async t => {
  for (const m of [{}, flashNow]) {
    const r = await buy(t, { plan: 'imtihan' }, { affiliate_slug: 'ahmad-kmm', ...m }, mitra);
    assert.deepEqual([r.checkout.amount, r.sent.checkout.affiliate_commission, r.sent.checkout.tokens], [145000, 20000, 100000]);
  }
});

test('Promo Akhir Tahun tidak ditawarkan ke akun mitra yang harganya lebih murah, tapi tetap kalau potongan mitranya kecil', async t => {
  const tagged = { affiliate_slug: 'ahmad-kmm' };
  assert.equal((await buy(t, {}, { ...tagged, ...flashNow }, { ...mitra, action: 'offer' })).offer, null);
  assert.equal((await buy(t, {}, tagged, { ...mitra, action: 'offer-flash-start' })).status, 'mitra');
  const kecil = { ...mitra, settings: [{ key: 'affiliateProgram', value: JSON.stringify({ open: true, amount: 20000, discount: 10000 }) }] };
  assert.equal((await buy(t, {}, { ...tagged, ...flashNow }, { ...kecil, action: 'offer' })).offer.price, 149000);
  assert.equal((await buy(t, {}, flashNow, { action: 'offer' })).offer.tokens, 100000);
});

/* ── Yang sudah pernah membeli mengambil harga mitra / kupon admin lagi (26 Des 2026) ── */
const lama = { tier: 'library' };

test('info tautan mitra menyebut 100.000 token, sama dengan yang ditagih; tanpa mitra tetap 75.000', async t => {
  const info = await buy(t, { slug: 'ahmad-kmm' }, {}, { ...mitra, action: 'affiliate-info' });
  assert.deepEqual(info.affiliate, { slug: 'ahmad-kmm', name: 'Ahmad', discount: 54000, pack: { tokens: 100000, refill: 35000, months: 2 } });
  const biasa = await buy(t, { plan: 'imtihan' });
  assert.deepEqual([biasa.checkout.amount, biasa.sent.checkout.tokens, 'tokens' in biasa.checkout], [199000, 75000, false]);
});

test('potongan khusus mitra yang lebih kecil dari program tetap menjadi Rp145.000', async t => {
  const r = await buy(t, { plan: 'imtihan', ref: 'ahmad-kmm' }, lama, { affiliate: { ...mitra.affiliate, buyer_discount: 30000 } });
  assert.deepEqual([r.checkout.amount, r.sent.checkout.affiliate_commission], [145000, 20000]);
});

test('pembeli lama lewat link mitra: Rp145.000, komisi tercatat, akunnya tidak ditandai ke mitra itu', async t => {
  for (const body of [{ plan: 'imtihan', ref: 'ahmad-kmm' }, { plan: 'token', pack: 't199', ref: 'ahmad-kmm' }]) {
    const r = await buy(t, body, lama, mitra);
    assert.deepEqual([r.checkout.plan, r.checkout.amount, r.sent.mayar.amount], ['imtihan', 145000, 145000]);
    assert.deepEqual([r.sent.checkout.affiliate_slug, r.sent.checkout.affiliate_commission], ['ahmad-kmm', 20000]);
    assert.deepEqual([r.sent.checkout.tokens, r.sent.checkout.token_months, r.sent.checkout.token_refill], [100000, 2, 35000]);
    assert.deepEqual([r.checkout.tokens, r.checkout.months, r.checkout.refill], [100000, 2, 35000]);   // layar checkout
    assert.ok(!r.sent.memberPatches.some(p => 'affiliate_slug' in p));
  }
});

test('pembeli lama tanpa link mitra atau kupon tetap membeli paket token harga normal, tanpa komisi', async t => {
  for (const [body, m] of [[{ plan: 'imtihan' }, lama], [{ plan: 'imtihan' }, { ...lama, affiliate_slug: 'ahmad-kmm' }], [{ plan: 'token', pack: 't199' }, lama]]) {
    const r = await buy(t, body, m, mitra);
    assert.deepEqual([r.checkout.plan, r.checkout.amount, r.sent.checkout.affiliate_slug || null], ['token', 199000, null]);
  }
});

test('mitra tidak bisa memakai link-nya sendiri untuk membeli lagi', async t => {
  const r = await buy(t, { plan: 'imtihan', ref: 'ahmad-kmm' }, { ...lama, code: 'MSR-LAIN' }, mitra);
  assert.deepEqual([r.checkout.plan, r.checkout.amount], ['token', 199000]);
});

test('kupon admin untuk pembeli lama aktif tanpa kode, lalu habis setelah dipakai atau lewat 24 jam', async t => {
  const aktif = { ...lama, ...coupon };
  const r = await buy(t, { plan: 'imtihan' }, aktif);
  assert.deepEqual([r.checkout.plan, r.checkout.amount], ['imtihan', 149000]);
  assert.deepEqual([r.sent.checkout.tokens, r.sent.checkout.token_months, r.sent.checkout.token_refill], [100000, 2, 35000]);
  const tampil = await buy(t, {}, aktif, { action: 'offer' });
  assert.deepEqual([tampil.offer.price, tampil.offer.tokens, tampil.offer.refill], [149000, 100000, 35000]);
  assert.equal(tampil.offer.code, undefined);
  assert.equal(tampil.flash, null);   // promo untuk yang belum pernah membeli tidak ikut terbuka
  const paid = [{ id: 'x' }];
  assert.equal((await buy(t, {}, aktif, { action: 'offer', paid })).offer, null);
  assert.equal((await buy(t, { plan: 'imtihan' }, aktif, { paid })).checkout.amount, 199000);
  assert.equal((await buy(t, { plan: 'imtihan' }, { ...aktif, offer_coupon_at: ago(25) })).checkout.amount, 199000);
});

test('pembeli lama yang punya link mitra dan kupon membayar yang termurah; Library tetap tidak dijual dua kali', async t => {
  assert.equal((await buy(t, { plan: 'imtihan', ref: 'ahmad-kmm' }, { ...lama, ...coupon }, mitra)).checkout.amount, 145000);
  assert.equal((await buy(t, { plan: 'library' }, lama)).status, 'already_library');
});

test('admin boleh memberi kupon lagi; tautan yang dibuka pengguna tetap sekali per akun', async t => {
  const { grantCouponManually, claimCouponByLink, couponLinkToken, couponLinkUsed } = await import('../api/_lib/offer.js');
  jam(t);
  const row = { code: 'MSR-LAMA', status: 'active', tier: 'library', offer_coupon_at: null, offer_coupon_code: null };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    if (String(url).includes('payment_checkouts')) return json([]);
    if (init.method === 'PATCH') { if (String(url).includes('offer_coupon_at=is.null') && row.offer_coupon_at) return json([]); Object.assign(row, JSON.parse(init.body)); }
    return json([row]);
  });
  const token = couponLinkToken(row.code);
  assert.equal(await couponLinkUsed(row.code), false);
  const lewatLink = await claimCouponByLink(row, token);
  assert.deepEqual([lewatLink.ok, lewatLink.offer.price, lewatLink.offer.tokens, lewatLink.offer.code], [true, 149000, 100000, undefined]);
  row.offer_coupon_at = ago(30);
  assert.equal(await couponLinkUsed(row.code), true);
  assert.equal((await claimCouponByLink(row, token)).status, 'coupon_used');
  assert.equal((await grantCouponManually(row.code)).ok, false);
  const lagi = await grantCouponManually(row.code, { renew: true });
  assert.deepEqual([lagi.ok, lagi.free], [true, false]);
  assert.ok(Date.now() - Date.parse(row.offer_coupon_at) < 5000);
  row.status = 'disabled';
  assert.equal((await grantCouponManually(row.code, { renew: true })).ok, false);
});

/* ── Harga Spesial H-3: Rp135.000 + 80.000 token untuk semua akun, 27–29 Des 2026 ── */
test('Harga Spesial H-3 ditagih Rp135.000 dengan 80.000 token ke akun gratis, trial, dan pembeli lama', async t => {
  for (const m of [{}, { tier: 'library', member_type: 'trial' }, lama, { ...coupon }, flashNow]) {
    for (const body of [{ plan: 'imtihan' }, { plan: 'token', pack: 't199' }]) {
      const r = await buy(t, body, m, { now: H3 });
      assert.deepEqual([r.checkout.plan, r.checkout.amount, r.sent.mayar.amount], ['imtihan', 135000, 135000]);
      assert.deepEqual([r.sent.checkout.tokens, r.sent.checkout.token_months, r.sent.checkout.token_refill], [80000, 2, 35000]);
      assert.deepEqual([r.checkout.tokens, r.checkout.months, r.checkout.refill], [80000, 2, 35000]);   // layar checkout
    }
    const { offer, flash } = await buy(t, {}, m, { now: H3, action: 'offer' });
    assert.deepEqual([offer.h3, offer.name, offer.price, offer.tokens, offer.endsAt, flash], [true, 'Spesial H-3', 135000, 80000, '2026-12-29T21:59:00.000Z', null]);
  }
});

test('Harga Spesial H-3 lebih murah dari harga mitra; komisi mitranya tetap tercatat', async t => {
  const r = await buy(t, { plan: 'imtihan', ref: 'ahmad-kmm' }, lama, { ...mitra, now: H3 });
  assert.deepEqual([r.checkout.amount, r.sent.checkout.tokens, r.sent.checkout.affiliate_commission], [135000, 80000, 20000]);
});

test('selama H-3 isi 100.000 token tetap bisa dipilih semua akun: Rp149.000, atau harga mitra/tawaran balik yang lebih murah', async t => {
  const plus = { plan: 'imtihan', tokenPlus: true };
  for (const m of [{}, { tier: 'library', member_type: 'trial' }, lama, { ...coupon }, flashNow]) {
    const r = await buy(t, plus, m, { now: H3 });
    assert.deepEqual([r.checkout.amount, r.sent.mayar.amount, r.sent.checkout.tokens, r.sent.checkout.token_months, r.sent.checkout.token_refill, r.checkout.tokens], [149000, 149000, 100000, 2, 35000, 100000]);
    assert.deepEqual((await buy(t, {}, m, { now: H3, action: 'offer' })).offer.plus, { price: 149000, tokens: 100000, refill: 35000, months: 2 });
  }
  const m = await buy(t, { ...plus, ref: 'ahmad-kmm' }, lama, { ...mitra, now: H3 });
  assert.deepEqual([m.checkout.amount, m.sent.checkout.tokens, m.sent.checkout.affiliate_commission], [145000, 100000, 20000]);
  const balik = await buy(t, plus, { offer_comeback_at: new Date(H3 - 3600e3).toISOString() }, { now: H3 });
  assert.deepEqual([balik.checkout.amount, balik.sent.checkout.tokens], [139000, 100000]);
  // Membuka penawaran selama H-3 tidak memulai hitung mundur tawaran balik.
  assert.equal((await buy(t, plus, { offer_comeback_at: null }, { now: H3 })).sent.memberPatches.some(p => 'offer_comeback_at' in p), false);
});

test('pilihan 100.000 token hanya berlaku selama H-3 dan sekali per akun', async t => {
  const plus = { plan: 'imtihan', tokenPlus: true };
  assert.equal((await buy(t, plus, lama)).checkout.amount, 199000);
  assert.equal((await buy(t, plus, lama, { now: H3, paid: [{ id: 'x' }] })).checkout.amount, 199000);
});

test('Harga Spesial H-3 sekali per akun dan berhenti tepat waktu; paket lain tidak berubah', async t => {
  const paid = [{ id: 'x' }];
  assert.equal((await buy(t, {}, lama, { now: H3, action: 'offer', paid })).offer, null);
  assert.equal((await buy(t, { plan: 'imtihan' }, lama, { now: H3, paid })).checkout.amount, 199000);
  const habis = Date.parse('2026-12-29T21:59:00Z');
  assert.equal((await buy(t, { plan: 'imtihan' }, lama, { now: habis - 1000 })).checkout.amount, 135000);
  assert.equal((await buy(t, { plan: 'imtihan' }, lama, { now: habis })).checkout.amount, 199000);
  assert.equal((await buy(t, { plan: 'library' }, {}, { now: H3 })).checkout.amount, 63000);
  assert.equal((await buy(t, { plan: 'token', pack: 'r60' }, lama, { now: H3 })).checkout.amount, 60000);
});

test('tautan kupon yang dibuka selama Harga Spesial H-3 tidak menghabiskan kuponnya', async t => {
  const { couponLinkToken } = await import('../api/_lib/offer.js');
  const r = await buy(t, { link: couponLinkToken('MSR-LAMA') }, { ...lama, code: 'MSR-LAMA' }, { now: H3, action: 'offer-coupon' });
  assert.deepEqual([r.ok, r.offer.price, r.sent.memberPatches.some(p => 'offer_coupon_at' in p)], [true, 135000, false]);
});
