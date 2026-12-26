import test from 'node:test';
import assert from 'node:assert/strict';
import { FLASH_OFFER, flashCampaignOn, publicFlashPromo, offerEndsAt, offerFromRow, couponVerdict, claimInstagramCoupon, getWelcomeOffer, newCouponCode, couponMatches, WELCOME_OFFER, COMEBACK_OFFER, comebackFromRow } from '../api/_lib/offer.js';
import { DEFAULT_TOKENS, packIsImtihan } from '../api/_lib/tokens.js';
import { mock, beforeEach, afterEach } from 'node:test';
import { H3_OFFER, h3Name } from '../api/_lib/offer.js';

// Jam tes dikunci di luar masa Harga Spesial H-3, supaya hasilnya tidak ikut berubah dengan tanggal komputer.
beforeEach(() => mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-30T10:00:00Z') }));
afterEach(() => mock.timers.reset());

const hoursOf = (iso) => (offerEndsAt(iso) - Date.parse(iso)) / 3600e3;
const NOW = Date.parse('2026-11-12T10:00:00Z');

test('kupon berlaku 24 jam', () => {
  assert.equal(hoursOf('2026-12-01T10:00:00Z'), 24);
});

test('akun baru belum punya harga khusus, tapi berhak promo kilat & kupon', () => {
  assert.deepEqual(offerFromRow({ offer_started_at: null, offer_coupon_at: null }, NOW), { offer: null, couponEligible: true, flashEligible: true });
});

test('promo kilat: 15 menit sejak dimulai, harga & token khusus, sekali per akun per kampanye', () => {
  const NOW = Date.parse('2026-12-20T10:00:00Z');
  const live = offerFromRow({ offer_started_at: '2026-12-20T09:50:00Z' }, NOW);
  assert.equal(live.offer.price, FLASH_OFFER.price);
  assert.equal(live.offer.flash, true);
  assert.equal(live.offer.tokens, 100000);
  assert.equal(live.offer.refill, 20000);
  assert.equal(live.offer.endsAt, '2026-12-20T10:05:00.000Z');
  assert.equal(live.flashEligible, false);
  const done = offerFromRow({ offer_started_at: '2026-12-20T09:44:59Z' }, NOW);
  assert.deepEqual(done, { offer: null, couponEligible: true, flashEligible: false });
  // sisa penawaran otomatis lama (sebelum kampanye) tidak menghalangi promo ini
  assert.deepEqual(offerFromRow({ offer_started_at: '2026-11-01T01:00:00Z' }, NOW), { offer: null, couponEligible: true, flashEligible: true });
  // kupon IG yang pernah diklaim tidak menghalangi; kupon yang sedang berjalan didahulukan
  assert.equal(offerFromRow({ offer_coupon_at: '2026-12-01T08:00:00Z' }, NOW).flashEligible, true);
  assert.equal(offerFromRow({ offer_coupon_at: '2026-12-20T08:00:00Z' }, NOW).flashEligible, false);
});

test('kupon hanya sekali per akun', () => {
  const live = offerFromRow({ offer_coupon_at: '2026-11-12T08:00:00Z' }, NOW);
  assert.equal(live.offer.endsAt, '2026-11-13T08:00:00.000Z');
  assert.deepEqual(offerFromRow({ offer_coupon_at: '2026-11-10T08:00:00Z' }, NOW), { offer: null, couponEligible: false, flashEligible: true });
});

test('kode kupon acak per klaim, mudah diketik, cocok tanpa peduli huruf besar/tanda hubung', () => {
  const codes = new Set(Array.from({ length: 200 }, newCouponCode));
  assert.ok(codes.size > 195);
  for (const c of codes) assert.match(c, /^TQ-[2-9A-HJKMNP-Z]{6}$/);
  assert.equal(couponMatches('tq 7k3m9p', 'TQ-7K3M9P'), true);
  assert.equal(couponMatches('TQ-7K3M9Q', 'TQ-7K3M9P'), false);
  assert.equal(couponMatches('', 'TQ-7K3M9P'), false);
  assert.equal(couponMatches('TQ-7K3M9P', null), false);
});

test('harga kupon hanya berlaku saat bayar kalau kode akun ini dimasukkan', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const at = new Date(Date.now() - 3600e3).toISOString();
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify([{ offer_coupon_at: at, offer_coupon_code: 'TQ-7K3M9P' }])));
  assert.equal(await getWelcomeOffer(free), null);
  assert.equal(await getWelcomeOffer(free, { coupon: 'TQ-AAAAAA' }), null);
  assert.equal((await getWelcomeOffer(free, { coupon: 'tq-7k3m9p' })).price, 149000);
  assert.equal((await getWelcomeOffer(free, { coupon: 'TQ-7K3M9P' })).code, undefined);
});

test('promo kilat yang berjalan berlaku tanpa kupon dan membawa token khususnya', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify([{ offer_started_at: new Date(Date.now() - 60e3).toISOString() }])));
  const o = await getWelcomeOffer(free);
  assert.equal(o.price, 149000);
  assert.equal(o.flash, true);
  assert.deepEqual([o.tokens, o.refill, o.months], [100000, 35000, 2]);   // isi ulang mengikuti paket normal (bawaan 35rb) supaya promo tidak kalah
});

test('promo kilat yang sudah lewat 15 menit tidak berlaku lagi', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify([{ offer_started_at: new Date(Date.now() - 16 * 60e3).toISOString() }])));
  assert.equal(await getWelcomeOffer(free), null);
});

test('putusan screenshot: harus profil @talqeeh dan tombolnya sudah mengikuti', () => {
  assert.equal(couponVerdict({ instagram_profile: true, username: '@Talqeeh', following: true }), 'ok');
  assert.equal(couponVerdict({ instagram_profile: true, username: 'talqeeh', following: false }), 'not_following');
  assert.equal(couponVerdict({ instagram_profile: true, username: 'talqeeh.id', following: true }), 'wrong_account');
  assert.equal(couponVerdict({ instagram_profile: false, username: 'talqeeh', following: true }), 'not_profile');
  assert.equal(couponVerdict(null), 'not_profile');
});

const free = { code: 'MSR-AAAA-BBBB', status: 'active', tier: 'free' };
const img = { image: 'aGVsbG8=', mime: 'image/png' };
const ok = { now: NOW, verify: async () => ({ instagram_profile: true, username: 'talqeeh', following: true }) };

const mockDb = (t, { row = { offer_started_at: null, offer_coupon_at: null }, hashTaken = false, quota = true, patch } = {}) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('rpc/consume_ai_quota')) return new Response(JSON.stringify(quota));
    if (init.method === 'PATCH') return patch ? patch(init) : new Response(JSON.stringify([{ offer_coupon_at: '2026-11-12T10:00:00.000Z', offer_coupon_code: JSON.parse(init.body).offer_coupon_code }]));
    if (String(url).includes('offer_coupon_hash=eq.')) return new Response(JSON.stringify(hashTaken ? [{ code: 'X' }] : []));
    return new Response(JSON.stringify([row]));
  });
  return calls;
};

test('klaim kupon: screenshot valid → harga 149rb 24 jam', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const calls = mockDb(t);
  const r = await claimInstagramCoupon(free, img, ok);
  const patch = calls.find(c => c.init.method === 'PATCH');
  const sent = JSON.parse(patch.init.body);
  const { price, endsAt, code, tokens, refill, months } = r.offer;
  assert.deepEqual([r.ok, price, endsAt, code], [true, WELCOME_OFFER.price, '2026-11-13T10:00:00.000Z', sent.offer_coupon_code]);
  assert.deepEqual([tokens, refill, months], [100000, 35000, 2]);   // sama dengan promo
  assert.match(sent.offer_coupon_code, /^TQ-/);
  assert.match(patch.url, /offer_coupon_at=is\.null/);
  assert.ok(sent.offer_coupon_hash);
});

test('klaim kupon ditolak: belum follow, screenshot sudah dipakai, akun bukan gratis, terlalu sering', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  let m = mockDb(t);
  assert.equal((await claimInstagramCoupon(free, img, { now: NOW, verify: async () => ({ instagram_profile: true, username: 'talqeeh', following: false }) })).status, 'not_following');
  t.mock.restoreAll();
  mockDb(t, { hashTaken: true });
  assert.equal((await claimInstagramCoupon(free, img, ok)).status, 'screenshot_used');
  t.mock.restoreAll();
  mockDb(t, { quota: false });
  assert.equal((await claimInstagramCoupon(free, img, ok)).status, 'rate_limited');
  t.mock.restoreAll();
  mockDb(t, { row: { offer_coupon_at: '2026-11-01T00:00:00Z' } });
  assert.equal((await claimInstagramCoupon(free, img, ok)).status, 'coupon_used');
  assert.equal((await claimInstagramCoupon({ ...free, tier: 'library' }, img, ok)).status, 'not_eligible');
  assert.equal((await claimInstagramCoupon(free, { image: 'x', mime: 'application/pdf' }, ok)).status, 'bad_image');
});

test('galat AI tidak menghabiskan jatah percobaan; jatah dihitung setelah AI menjawab', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const kinds = [];
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    if (String(url).includes('rpc/consume_ai_quota')) { kinds.push(JSON.parse(init.body).p_kind); return new Response(JSON.stringify(true)); }
    if (String(url).includes('offer_coupon_hash=eq.')) return new Response(JSON.stringify([]));
    return new Response(JSON.stringify([{ offer_started_at: null, offer_coupon_at: null }]));
  });
  await assert.rejects(claimInstagramCoupon(free, img, { now: NOW, verify: async () => { throw new Error('model down'); } }), /model down/);
  assert.deepEqual(kinds, ['ig_coupon_guard']);          // hanya pagar kasar; jatah 'ig_coupon' belum disentuh
  const r = await claimInstagramCoupon(free, img, { now: NOW, verify: async () => ({ instagram_profile: true, username: 'talqeeh', following: false }) });
  assert.equal(r.status, 'not_following');
  assert.deepEqual(r.seen, { instagram_profile: true, username: 'talqeeh', following: false });  // untuk dicatat di log, bukan dikirim ke browser
  assert.ok(kinds.includes('ig_coupon'));
});

import { promoTerms } from '../api/_lib/offer.js';
test('promo akhir tahun tidak pernah kalah dari Paket Imtihan normal', () => {
  const a = promoTerms({ imtihan: 75000, imtihanRefill: 35000, imtihanMonths: 2 });
  assert.deepEqual([a.tokens, a.refill, a.months], [100000, 35000, 2]);
  const b = promoTerms({ imtihan: 110000, imtihanRefill: 50000, imtihanMonths: 3 });
  assert.ok(b.tokens > 110000 && b.refill >= 50000 && b.months >= 3);
  const c = promoTerms({});
  assert.deepEqual([c.tokens, c.refill], [100000, 20000]);
});

import { getOfferState, startFlashOffer } from '../api/_lib/offer.js';
test('promo kilat tidak ditawarkan ke akun gratis yang pernah membeli Paket Imtihan', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const IN = Date.parse('2026-12-20T10:00:00Z');
  const member = { code: 'TQ1', status: 'active', tier: 'free' };
  const mock = (paid) => t.mock.method(globalThis, 'fetch', async (u) => new Response(JSON.stringify(
    String(u).includes('payment_checkouts') ? (paid ? [{ id: 'x' }] : []) : [{ offer_started_at: null, offer_coupon_at: null }])));
  mock(true);
  assert.equal((await getOfferState(member, IN)).flashEligible, false);
  assert.equal((await startFlashOffer(member, IN)).ok, false);
  t.mock.restoreAll(); mock(false);
  assert.equal((await getOfferState(member, IN)).flashEligible, true);
  assert.equal((await getOfferState({ ...member, tier: 'library' })).flashEligible, false);
});

/* ── Checkout: kupon berlaku dari pintu mana pun Paket Imtihan dibeli ── */
test('paket token terbesar dikenali sebagai Paket Imtihan, dan hanya kalau pembeli tidak dirugikan', () => {
  const [small, big] = DEFAULT_TOKENS.packs;
  assert.equal(packIsImtihan(big, DEFAULT_TOKENS, 199000), true);
  assert.equal(packIsImtihan(small, DEFAULT_TOKENS, 199000), false);
  assert.equal(packIsImtihan(DEFAULT_TOKENS.addons[2], DEFAULT_TOKENS, 199000), false);
  assert.equal(packIsImtihan(undefined, DEFAULT_TOKENS, 199000), false);
  assert.equal(packIsImtihan(big, DEFAULT_TOKENS, 250000), false);
  const less = (grants) => ({ ...DEFAULT_TOKENS, grants: { ...DEFAULT_TOKENS.grants, ...grants } });
  assert.equal(packIsImtihan(big, less({ imtihan: 50000 }), 199000), false);
  assert.equal(packIsImtihan(big, less({ imtihanRefill: 1000 }), 199000), false);
  assert.equal(packIsImtihan(big, less({ imtihanMonths: 1 }), 199000), false);
});

test('kupon akun ini dipakai otomatis dari toko token, dan tetap gugur setelah 24 jam', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  let at = new Date(Date.now() - 3600e3).toISOString();
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify([{ offer_coupon_at: at, offer_coupon_code: 'TQ-7K3M9P' }])));
  assert.equal((await getWelcomeOffer(free, { autoCoupon: true })).price, 149000);
  assert.equal(await getWelcomeOffer({ ...free, tier: 'library' }, { autoCoupon: true }), null);
  at = new Date(Date.now() - 25 * 3600e3).toISOString();
  assert.equal(await getWelcomeOffer(free, { autoCoupon: true }), null);
});
test('Promo Akhir Tahun jadi tawaran utama sampai 31 Desember; klaim kupon baru dijeda lalu terbuka lagi', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const IN = Date.parse('2026-12-20T10:00:00Z'), LAST = Date.parse('2026-12-31T21:59:59Z'), AFTER = Date.parse('2026-12-31T22:00:00Z');
  assert.deepEqual([IN, LAST, AFTER, NOW].map(flashCampaignOn), [true, true, false, false]);
  assert.equal(publicFlashPromo({ imtihan: 75000, imtihanRefill: 35000 }, IN).tokens, 100000);
  assert.equal(publicFlashPromo({}, AFTER), null);
  t.mock.method(globalThis, 'fetch', async (u) => new Response(JSON.stringify(String(u).includes('payment_checkouts') ? [] : [{ offer_started_at: null, offer_coupon_at: null }])));
  const on = await getOfferState(free, IN), off = await getOfferState(free, AFTER);
  assert.deepEqual([on.flashEligible, on.couponEligible], [true, false]);
  assert.deepEqual([off.flashEligible, off.couponEligible], [false, true]);
  assert.equal((await claimInstagramCoupon(free, img, { ...ok, now: IN })).status, 'paused');
  assert.equal((await startFlashOffer(free, AFTER)).ok, false);
  // Yang dimulai menjelang akhir kampanye tetap mendapat 15 menit penuh.
  assert.equal(offerFromRow({ offer_started_at: '2026-12-31T21:50:00Z' }, Date.parse('2026-12-31T22:04:00Z')).offer.flash, true);
});

test('tawaran balik: Rp139rb 24 jam, cuma untuk yang belum jadi bayar & belum pernah beli, sekali per akun', () => {
  const NOW = Date.parse('2026-12-23T10:00:00Z');
  assert.equal(COMEBACK_OFFER.price, 139000);
  assert.ok(COMEBACK_OFFER.price < FLASH_OFFER.price);
  // belum dimulai: berhak hanya kalau ada tagihan Imtihan yang tidak dibayar dan belum pernah membeli
  assert.deepEqual(comebackFromRow({ started: null, abandoned: true, bought: false }, NOW), { offer: null, canStart: true });
  assert.equal(comebackFromRow({ started: null, abandoned: false, bought: false }, NOW).canStart, false);
  assert.equal(comebackFromRow({ started: null, abandoned: true, bought: true }, NOW).canStart, false);
  // tidak bisa dimulai lagi setelah masa tawaran berakhir
  assert.equal(comebackFromRow({ started: null, abandoned: true }, Date.parse(COMEBACK_OFFER.until)).canStart, false);
  // sudah dimulai: berlaku 24 jam, lalu habis dan tidak bisa diulang
  const live = comebackFromRow({ started: '2026-12-23T09:00:00Z' }, NOW);
  assert.deepEqual(live, { offer: { price: 139000, endsAt: '2026-12-24T09:00:00.000Z', comeback: true }, canStart: false });
  assert.deepEqual(comebackFromRow({ started: '2026-12-22T09:00:00Z', abandoned: true }, NOW), { offer: null, canStart: false });
});

test('Harga Spesial H-3: info publik, nama ikut sisa hari, token di antara paket normal dan promo Rp149rb', () => {
  const at = (s) => Date.parse(s);
  const info = publicFlashPromo({ imtihan: 75000, imtihanRefill: 35000, imtihanMonths: 2 }, at('2026-12-27T10:00:00Z'));
  assert.deepEqual([info.h3, info.price, info.tokens, info.refill, info.endsAt], [true, 135000, 80000, 35000, H3_OFFER.until]);
  assert.deepEqual(info.plus, { price: 149000, tokens: 100000, refill: 35000, months: 2 });
  assert.ok(info.tokens < FLASH_OFFER.tokens);
  assert.equal(publicFlashPromo({ imtihan: 90000 }, at('2026-12-27T10:00:00Z')).tokens, 90000);   // tidak pernah di bawah paket normal
  assert.deepEqual(['2026-12-26T19:00:00Z', '2026-12-27T10:00:00Z', '2026-12-28T10:00:00Z', '2026-12-29T10:00:00Z'].map(s => h3Name(at(s))), ['Spesial H-3', 'Spesial H-3', 'Spesial H-2', 'Spesial H-1']);
  assert.equal(publicFlashPromo({}, at(H3_OFFER.until)).price, FLASH_OFFER.price);   // sesudahnya Promo Akhir Tahun kembali
});
