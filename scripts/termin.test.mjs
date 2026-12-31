/* Paket Termin (src/termin.js, belum dijadwalkan): sebelum TERMIN_MULAI tidak ada yang berubah; sesudahnya harga, isi token, perpanjangan, potongan
   teman, dan akses Bank Talkhis mengikuti paket baru, sementara pembelian lama tetap mendapat haknya. Checkout memakai handler asli
   (api/login.js) dengan Supabase & Mayar tiruan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
process.env.SUPABASE_URL = 'https://db.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
process.env.MAYAR_API_KEY = 'test-only';
const T = await import('../src/termin.js');
const { parseTokenConfig, grantsDue, legacySchedule, terminUntilOf, purchasesSince, saleMargin, packTotal, packIsImtihan, clearTokenCache, DEFAULT_TOKENS } = await import('../api/_lib/tokens.js');
const { planTitle, imtihanPrice, matchWebhookCheckout } = await import('../api/_lib/payments.js');
const { offerEndsAt, offerFromRow, claimBonus } = await import('../api/_lib/offer.js');
const { validateImtihanEvent, clearSalesEventsCache } = await import('../api/_lib/events.js');
const { clearTerminCache } = await import('../api/_lib/termin.js');
const { clearRowCache } = await import('../api/_lib/talkhis-bank.js');
const { default: login } = await import('../api/login.js');
const { default: config } = await import('../api/config.js');

const DAY = 86400000, MULAI = T.TERMIN_MULAI;
const SEBELUM = MULAI - DAY, SESUDAH = MULAI + 2 * DAY;
const START = Date.parse('2026-11-19T01:55:13Z');
const iso = (t) => new Date(t).toISOString();
const jam = (t, now) => { t.mock.timers.reset(); t.mock.timers.enable({ apis: ['Date'], now }); };
const cfg = parseTokenConfig('', SESUDAH);

test('Paket Termin belum dijadwalkan: harga Rp199.000 tetap sampai 30 Juni 2027 dan tidak berganti sendiri sesudahnya', () => {
  for (const hari of ['2027-02-01T05:00:00Z', '2027-06-30T20:59:00Z', '2027-07-01T05:00:00Z', '2028-01-01T00:00:00Z']) {
    const now = Date.parse(hari);
    assert.deepEqual([T.terminOn(now), T.hargaUtama(now), T.namaUtama(now), parseTokenConfig('', now).grants.imtihan], [false, 199000, 'Paket Belajar 2027', 100000], hari);
  }
  assert.equal(new Date(T.HARGA_TETAP_SAMPAI).toLocaleString('sv', { timeZone: 'Africa/Cairo' }), '2027-07-01 00:00:00');
  assert.deepEqual([T.LANGSUNG_MULAI - 1, T.LANGSUNG_MULAI, T.HARGA_TETAP_SAMPAI - 1, T.HARGA_TETAP_SAMPAI].map(x => T.hargaTetap(x)), [false, true, true, false]);
  assert.deepEqual([T.hargaUtama(MULAI - 1), T.hargaUtama(MULAI)], [199000, 149000]);
});

test('setting token: Desember sama persis dengan yang lama, Januari Paket Imtihan 100.000 langsung, Februari katalog termin', () => {
  assert.deepEqual(parseTokenConfig('', T.LANGSUNG_MULAI - 1), DEFAULT_TOKENS);
  const jan = parseTokenConfig('', SEBELUM).grants;
  assert.deepEqual([jan.imtihan, jan.imtihanMonths, jan.imtihanRefill], [100000, 1, 0]);
  // Setting yang tersimpan di Admin hari ini (paket lama) diganti otomatis.
  const lama = { packs: DEFAULT_TOKENS.packs, addons: DEFAULT_TOKENS.addons, grants: { imtihan: 75000, imtihanMonths: 2, imtihanRefill: 35000, free: 2500 }, limits: { dailySpend: 0 } };
  const c = parseTokenConfig(JSON.stringify(lama), SESUDAH);
  assert.deepEqual(c.packs, [T.PAKET_TERMIN]);
  assert.deepEqual(c.addons, [T.ISI_ULANG_TERMIN]);
  assert.deepEqual(c.termin, { dua: T.PAKET_DUA_TERMIN, perpanjang: T.PERPANJANG_TERMIN });
  assert.deepEqual(c.grantsAwal, { imtihan: 75000, imtihanMonths: 2, imtihanRefill: 35000 });
  assert.deepEqual(c.grantsLama, { imtihan: 100000, imtihanMonths: 1, imtihanRefill: 0 });
  assert.deepEqual([c.grants.imtihan, c.grants.imtihanMonths, c.grants.imtihanRefill, c.grants.free, c.limits.dailySpend], [100000, 5, 0, 2500, 0]);
  assert.equal(packIsImtihan(c.packs[0], c, 149000), true);
});

test('setting token yang disimpan admin sesudah tanggal mulai dipakai apa adanya dan tidak berubah saat dibaca ulang', () => {
  assert.deepEqual(parseTokenConfig(JSON.stringify(cfg), SESUDAH), cfg);
  assert.ok(JSON.stringify(cfg).length < 2000, 'muat di kolom setting');
  const ubah = parseTokenConfig({ ...cfg, packs: [{ ...T.PAKET_TERMIN, tokens: 45000 }], termin: { ...cfg.termin, perpanjang: { ...T.PERPANJANG_TERMIN, price: 89000 } } }, SESUDAH);
  assert.deepEqual([ubah.grants.imtihan, ubah.termin.perpanjang.price, ubah.termin.dua.price], [45000, 89000, 249000]);
  assert.deepEqual(ubah.grantsLama, cfg.grantsLama);
});

test('semua paket tetap untung walau seluruh tokennya terpakai', () => {
  assert.deepEqual([T.PAKET_TERMIN, T.PAKET_DUA_TERMIN, T.PERPANJANG_TERMIN].map(packTotal), [100000, 200000, 80000]);
  for (const p of [T.PAKET_TERMIN, T.PAKET_DUA_TERMIN, T.PERPANJANG_TERMIN, T.ISI_ULANG_TERMIN]) assert.ok(saleMargin({ price: p.price, tokens: packTotal(p) }, cfg).safe, p.id);
  // Harga teman dikurangi komisi mitra Rp20.000.
  assert.ok(saleMargin({ price: T.HARGA_TEMAN - 20000, tokens: 100000 }, cfg).safe);
});

const paket = (ref, p, paid, plan = 'token', lain = {}) => ({ ref, plan, paidAt: iso(paid), createdAt: iso(paid), tokens: p.tokens, months: p.months, refill: p.refill, ...lain });
// Jalankan hari demi hari seperti ensureGrants: yang sudah diberikan tidak diberikan lagi.
const jalankan = (rows, dari, hari, langkah = 1) => {
  const have = new Set(), out = [];
  for (let d = 0; d <= hari; d += langkah) for (const g of grantsDue(rows.filter(r => Date.parse(r.paidAt) <= dari + d * DAY), { start: START, now: dari + d * DAY, have, cfg })) { have.add(g.ref); out.push([d, g.amount, g.topup ? 'isi' : 'tambah']); }
  return out;
};

test('Paket Termin: semua token masuk sekaligus saat lunas, sekali saja', () => {
  const rows = [paket('a', T.PAKET_TERMIN, SESUDAH, 'imtihan')];
  assert.deepEqual(jalankan(rows, SESUDAH, 400), [[0, 100000, 'tambah']]);
  assert.equal(legacySchedule(rows, { start: START, cfg, now: SESUDAH + 40 * DAY }), null, 'tidak ada jadwal isi ulang');
});

test('isi ulang bulanan tetap jalan kalau admin mengaturnya', () => {
  const p = { ...T.PAKET_TERMIN, tokens: 40000, refill: 15000 };
  assert.deepEqual(jalankan([paket('a', p, SESUDAH, 'imtihan')], SESUDAH, 400), [
    [0, 40000, 'tambah'], [30, 15000, 'isi'], [60, 15000, 'isi'], [90, 15000, 'isi'], [120, 15000, 'isi'],
  ]);
});

test('Paket 2 Termin: 200.000 langsung, dan tidak hilang walau akunnya baru dibuka berbulan-bulan kemudian', () => {
  const rows = [paket('b', T.PAKET_DUA_TERMIN, SESUDAH)];
  assert.deepEqual(jalankan(rows, SESUDAH, 400), [[0, 200000, 'tambah']]);
  assert.equal(terminUntilOf(rows, { start: START, cfg }), SESUDAH + 310 * DAY);
  const telat = grantsDue(rows, { start: START, now: SESUDAH + 330 * DAY, cfg });
  assert.deepEqual(telat.map(g => [g.ref, g.amount, !!g.topup]), [['month:b:1', 200000, false]]);
});

test('perpanjang sebelum habis: tokennya langsung masuk, masanya disambung di belakang', () => {
  const beli = SESUDAH, lanjut = SESUDAH + 100 * DAY;
  const rows = [paket('a', T.PAKET_TERMIN, beli, 'imtihan'), paket('p', T.PERPANJANG_TERMIN, lanjut)];
  assert.equal(terminUntilOf(rows, { start: START, cfg }), beli + 2 * 155 * DAY);
  assert.deepEqual(jalankan(rows, SESUDAH, 400), [
    [0, 100000, 'tambah'], [100, 80000, 'tambah'],
  ]);
  // Diperpanjang setelah habis: dihitung dari hari bayar.
  const jeda = [rows[0], paket('p', T.PERPANJANG_TERMIN, beli + 200 * DAY)];
  assert.equal(terminUntilOf(jeda, { start: START, cfg }), beli + 355 * DAY);
});

test('pembeli lama: isi dan isi ulangnya tidak berubah, dan tidak dihitung sebagai termin', () => {
  const paid = T.LANGSUNG_MULAI - 5 * DAY;
  const kosong = { ref: 'l', plan: 'imtihan', paidAt: iso(paid), createdAt: iso(paid), tokens: 0, months: null, refill: null };
  const promo = { ...kosong, ref: 'm', tokens: 100000, months: 2, refill: 35000 };
  const at = (row, d, have) => grantsDue([row], { start: START, now: paid + d * DAY, cfg, have: new Set(have) });
  assert.deepEqual(at(kosong, 11).map(g => [g.ref, g.amount]), [['month:l:1', 75000]]);
  assert.deepEqual(at(kosong, 35, ['month:l:1']).map(g => [g.amount, g.topup]), [[35000, true]]);
  assert.deepEqual(at(promo, 35, ['month:m:1']).map(g => g.amount), [35000]);
  assert.equal(terminUntilOf([kosong, promo], { start: START, cfg }), 0);
  // Tagihan dibuat sebelum tanggal mulai, dibayar sesudahnya: tetap paket yang dilihat saat membeli.
  const lewat = { ...kosong, paidAt: iso(SESUDAH) };
  assert.deepEqual(grantsDue([lewat], { start: START, now: SESUDAH, cfg }).map(g => g.amount), [75000]);
  // Kode rombongan lama tetap paket lama; kode yang dibuat sesudahnya Paket Termin.
  const kode = (dibuat) => ({ ref: 'g', plan: 'group', paidAt: iso(SESUDAH), createdAt: iso(dibuat), tokens: 0 });
  assert.equal(grantsDue([kode(paid)], { start: START, now: SESUDAH, cfg })[0].amount, 75000);
  assert.equal(grantsDue([kode(SESUDAH)], { start: START, now: SESUDAH, cfg })[0].amount, 100000);
  assert.ok(terminUntilOf([kode(SESUDAH)], { start: START, cfg }) > SESUDAH + 150 * DAY);
});

test('jangkauan pembelian yang dibaca: 130 hari seperti dulu, sesudahnya cukup untuk paket yang disambung', () => {
  assert.equal(purchasesSince(START, SEBELUM), iso(SEBELUM - 130 * DAY));
  const awal = MULAI - 74 * DAY;
  assert.equal(purchasesSince(awal, SESUDAH), iso(awal - 130 * DAY));
  assert.equal(purchasesSince(awal, awal + 1000 * DAY), iso(awal + 200 * DAY));
});

test('kupon: yang lama berakhir paling lambat saat harga baru mulai, sesudahnya hanya kupon admin Rp129.000', async t => {
  assert.equal(offerEndsAt(iso(MULAI - 3 * DAY)), MULAI - 2 * DAY);
  assert.equal(offerEndsAt(iso(MULAI - 3600e3)), MULAI);
  assert.equal(offerEndsAt(iso(SESUDAH)), SESUDAH + DAY);
  const baris = (at, code) => ({ offer_coupon_at: at && iso(at), offer_coupon_code: code, offer_started_at: null });
  assert.equal(offerFromRow(baris(MULAI - 3600e3, 'TG-AAAAAA'), MULAI + 60e3).offer, null);
  assert.equal(offerFromRow(baris(SESUDAH, 'TQ-AAAAAA'), SESUDAH + 3600e3).offer.price, 129000);
  jam(t, SESUDAH);
  assert.equal((await claimBonus({ code: 'A', status: 'active', tier: 'free' }, 'game')).status, 'closed');
});

test('harga event dan judul tagihan mengikuti harga normal yang berlaku', async t => {
  const event = { enabled: true, name: 'Promo Uji', price: 159000, startsAt: iso(SEBELUM - DAY), endsAt: iso(SESUDAH + DAY) };
  jam(t, SEBELUM); assert.equal(validateImtihanEvent(event).value.price, 159000);
  jam(t, SESUDAH); assert.match(validateImtihanEvent(event).error, /148\.000/);
  assert.equal(planTitle('imtihan', null, null, { tokens: 100000, months: 5, refill: 0 }), 'Talqeeh Paket Termin (Library + 100.000 token AI)');
  assert.equal(planTitle('token', null, T.PAKET_DUA_TERMIN), 'Talqeeh Paket 2 Termin (200.000 token AI)');
  assert.equal(planTitle('imtihan', null, null, { tokens: 75000, months: 2, refill: 35000 }), 'Talqeeh Paket Imtihan (Library + 75.000 token AI + bulan depan diisi sampai 35.000)');
});

/* ── Dari tombol bayar sampai tagihan ── */
const json = (v, status = 200) => new Response(JSON.stringify(v), { status });
const TALKHIS = { id: '11111111-1111-4111-8111-111111111111', slug: 'nahwu-1', title: 'Lengkap', maddah: 'Nahwu', fakultas: 'lughah', price: 20000, updated_at: 'x', body_md: `## Bab\n\n${['satu', 'dua', 'tiga', 'empat', 'lima'].map(x => `### ${x}\n\n${'isi '.repeat(200)}`).join('\n\n')}` };
let n = 0;
const panggil = async (t, action, body, { now = SESUDAH, member = {}, affiliate = null, paid = [], tanpaLogin = false } = {}) => {
  jam(t, now); clearTokenCache(); clearSalesEventsCache(); clearTerminCache(); clearRowCache();
  const id = `u-termin-${++n}`;
  const row = { code: `MSR-TERM-${n}`, name: 'Tes', email: 'tes@contoh.test', status: 'active', tier: 'free', member_type: null, auth_user_id: id, ...member };
  const sent = { checkout: null, mayar: null, cari: [] };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const u = decodeURIComponent(String(url)), method = init.method || 'GET';
    if (u.includes('/auth/v1/user')) return json({ id, email: row.email });
    if (u.includes('/payments/create')) { sent.mayar = JSON.parse(init.body); return json({ statusCode: 200, data: { id: 'inv', link: 'https://bayar.test/inv', transactionId: 'trx' } }); }
    if (u.includes('/app_settings')) return json([{ key: 'aiTokensStart', value: iso(START) }, { key: 'affiliateProgram', value: JSON.stringify({ open: true, amount: 20000, discount: 54000 }) }]);
    if (u.includes('/affiliates?')) return json(affiliate ? [affiliate] : []);
    if (u.includes('/talkhis_bank')) return json([TALKHIS]);
    if (u.includes('/members?')) { if (method === 'PATCH') Object.assign(row, JSON.parse(init.body)); return json([row]); }
    if (u.includes('/payment_checkouts')) {
      if (method === 'POST') { sent.checkout = { id: '00000000-0000-4000-8000-000000000001', status: 'pending', ...JSON.parse(init.body) }; return json([sent.checkout]); }
      if (method === 'PATCH') { Object.assign(sent.checkout, JSON.parse(init.body)); return json([sent.checkout]); }
      if (u.includes('status=eq.pending')) { sent.cari.push(u); return json([]); }
      return json(u.includes('plan=in.(imtihan,rombongan,token)') ? paid : []);
    }
    return json([]);
  });
  const out = {};
  const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(v) { out.body = v; return this; }, end() {} };
  const req = Object.assign(Readable.from([JSON.stringify(body)]), { method: 'POST', query: { action }, headers: { ...(tanpaLogin ? {} : { authorization: 'Bearer tes' }), host: 'localhost' } });
  await login(req, res);
  return { ...out.body, sent };
};
const isi = (r) => [r.checkout?.plan, r.checkout?.amount, r.sent.checkout?.tokens, r.sent.checkout?.token_months, r.sent.checkout?.token_refill];
const library = { tier: 'library' };

test('checkout sebelum tanggal mulai: tetap Rp199.000, paket termin belum bisa dibeli', async t => {
  assert.deepEqual(isi(await panggil(t, 'checkout', { plan: 'imtihan' }, { now: T.LANGSUNG_MULAI - DAY })), ['imtihan', 199000, 75000, 2, 35000]);
  const jan = await panggil(t, 'checkout', { plan: 'imtihan' }, { now: T.LANGSUNG_MULAI + 3600e3 });
  assert.deepEqual(isi(jan), ['imtihan', 199000, 100000, 1, 0]);
  assert.match(jan.sent.mayar.name, /^Talqeeh Paket Belajar 2027 \(Library \+ 100\.000 token AI\)/);
  assert.ok(jan.sent.cari.length && jan.sent.cari.every(u => u.includes(`created_at=gte.${iso(T.LANGSUNG_MULAI)}`)), 'tagihan berisi paket lama tidak dipakai ulang');
  assert.deepEqual(isi(await panggil(t, 'checkout', { plan: 'token', pack: 't199' }, { now: SEBELUM, member: library })), ['token', 199000, 100000, 1, 0]);
  for (const pack of ['termin1', 'termin2', 'perpanjang']) assert.equal((await panggil(t, 'checkout', { plan: 'token', pack }, { now: SEBELUM, member: library })).status, 'invalid_pack');
});

// Cadangan webhook: kalau id tagihannya tidak dikenal, pembayaran lunas dicocokkan lewat email + judul tagihan.
test('pembayaran lunas dikenali dari judulnya, dengan nama paket mana pun', async t => {
  const dicari = async (now, judul) => {
    jam(t, now);
    const productName = judul || planTitle('imtihan', null, null, now < T.LANGSUNG_MULAI ? { tokens: 75000, months: 2, refill: 35000 } : { tokens: 100000, months: now < MULAI ? 1 : 5, refill: 0 });
    t.mock.method(globalThis, 'fetch', async (url) => (String(url).includes('/payment_checkouts') ? json([{ id: 'c1', mayar_id: 'inv', plan: 'imtihan', status: 'pending' }]) : json({ statusCode: 200, data: { id: 'inv', status: 'paid' } })));
    return [productName.split(' (')[0], (await matchWebhookCheckout({ customerEmail: 'tes@contoh.test', productName }))?.checkout?.id];
  };
  assert.deepEqual(await dicari(T.LANGSUNG_MULAI - DAY), ['Talqeeh Paket Imtihan', 'c1']);
  assert.deepEqual(await dicari(T.LANGSUNG_MULAI + DAY), ['Talqeeh Paket Belajar 2027', 'c1']);
  assert.deepEqual(await dicari(SESUDAH), ['Talqeeh Paket Termin', 'c1']);
  assert.equal((await dicari(SESUDAH, 'Buku Tulis (Library)'))[1], undefined);
});

test('ajakan mitra ikut dikirim bersama harga akun, jadi semua layar menampilkan harga yang ditagih', async t => {
  const affiliate = { slug: 'kpj-1', name: 'Ahmad', status: 'approved', member_code: 'MSR-LAIN', commission_amount: null, buyer_discount: null };
  const now = T.LANGSUNG_MULAI + DAY, member = {};
  const baru = await panggil(t, 'offer', { slug: 'kpj-1' }, { now, member, affiliate });
  assert.deepEqual([baru.affiliate.name, baru.affiliate.discount, baru.affiliate.pack.tokens, baru.offer], ['Ahmad', 54000, 100000, null]);
  // Akun yang sudah ditandai dikenali juga di HP lain, tanpa tautannya; tanpa mitra tidak ada ajakan.
  assert.equal((await panggil(t, 'offer', {}, { now, member: { affiliate_slug: 'kpj-1' }, affiliate })).affiliate.slug, 'kpj-1');
  assert.equal((await panggil(t, 'offer', {}, { now })).affiliate, null);
  const bayar = await panggil(t, 'checkout', { plan: 'imtihan' }, { now, member: { affiliate_slug: 'kpj-1' }, affiliate });
  assert.equal(bayar.checkout.amount, 199000 - baru.affiliate.discount);
});

test('kupon follow Instagram sudah ditutup: screenshot profil dan tautan /promo tidak lagi memberi harga khusus', async t => {
  for (const [body, status] of [[{ image: 'aGVsbG8=', mime: 'image/png' }, 'closed'], [{ promo: 'imtihan' }, 'coupon_used']]) {
    const member = {}, r = await panggil(t, 'offer-coupon', body, { now: T.LANGSUNG_MULAI + DAY, member });
    assert.deepEqual([r.ok, r.status, r.offer], [false, status, undefined]);
  }
  const { coupon, story, game } = await panggil(t, 'offer', {}, { now: T.LANGSUNG_MULAI + DAY });
  assert.deepEqual([coupon, story, game], [undefined, true, true]);   // bonus main dan story tetap ada
});

test('checkout sesudah tanggal mulai: Paket Termin, 2 Termin, dan Perpanjang', async t => {
  const satu = await panggil(t, 'checkout', { plan: 'imtihan' });
  assert.deepEqual(isi(satu), ['imtihan', 149000, 100000, 5, 0]);
  assert.match(satu.sent.mayar.name, /^Talqeeh Paket Termin \(Library \+ 100\.000 token AI\)/);
  const awal = await panggil(t, 'checkout', { plan: 'imtihan' }, { now: MULAI + 3600e3 });
  assert.ok(awal.sent.cari.length && awal.sent.cari.every(u => u.includes(`created_at=gte.${iso(MULAI)}`)), 'tagihan lama seharga sama tidak dipakai ulang');
  assert.deepEqual(isi(await panggil(t, 'checkout', { plan: 'token', pack: 'termin1' })), ['imtihan', 149000, 100000, 5, 0]);
  assert.deepEqual(isi(await panggil(t, 'checkout', { plan: 'token', pack: 'termin2' })), ['token', 249000, 200000, 10, 0]);
  assert.deepEqual(isi(await panggil(t, 'checkout', { plan: 'token', pack: 'perpanjang' }, { member: library })), ['token', 99000, 80000, 5, 0]);
  assert.deepEqual(isi(await panggil(t, 'checkout', { plan: 'token', pack: 'r60' }, { member: library })), ['token', 60000, 35000, 1, 0]);
  assert.equal((await panggil(t, 'checkout', { plan: 'token', pack: 'perpanjang' })).status, 'addon_needs_library');
  for (const pack of ['t100', 't199', 'r115', 'r199']) assert.equal((await panggil(t, 'checkout', { plan: 'token', pack }, { member: library })).status, 'invalid_pack');
});

test('lewat teman: Rp129.000 dengan isi yang sama dan komisi Rp20.000, walau potongan lama di setting lebih besar', async t => {
  const affiliate = { slug: 'ahmad', name: 'Ahmad', member_code: 'MSR-LAIN', status: 'approved', buyer_discount: 30000, commission_amount: null };
  const r = await panggil(t, 'checkout', { plan: 'imtihan', ref: 'ahmad' }, { affiliate });
  assert.deepEqual(isi(r), ['imtihan', 129000, 100000, 5, 0]);
  assert.deepEqual([r.sent.checkout.affiliate_slug, r.sent.checkout.affiliate_commission], ['ahmad', 20000]);
  const info = await panggil(t, 'affiliate-info', { slug: 'ahmad' }, { affiliate, tanpaLogin: true });
  assert.deepEqual([info.affiliate.discount, info.affiliate.pack], [20000, { tokens: 100000, refill: 0, months: 5 }]);
  const lama = await panggil(t, 'affiliate-info', { slug: 'ahmad' }, { affiliate, tanpaLogin: true, now: SEBELUM });
  assert.deepEqual([lama.affiliate.discount, lama.affiliate.pack], [54000, { tokens: 100000, refill: 0, months: 1 }]);
  assert.deepEqual(isi(await panggil(t, 'checkout', { plan: 'imtihan', ref: 'ahmad' }, { affiliate, now: SEBELUM })), ['imtihan', 145000, 100000, 1, 0]);
});

test('Bank Talkhis: Paket Termin aktif membuka semua talkhis; yang habis atau paket lama tetap harga member', async t => {
  const beli = { id: 'x', plan: 'imtihan', paid_at: iso(SESUDAH), created_at: iso(SESUDAH), tokens: 100000, token_months: 5, token_refill: 0 };
  const baca = (o) => panggil(t, 'talkhis-bank', { op: 'get', slug: 'nahwu-1' }, o);
  const aktif = await baca({ member: library, paid: [beli], now: SESUDAH + 100 * DAY });
  assert.deepEqual([aktif.access, aktif.locked, aktif.gate], ['termin', false, null]);
  assert.equal(aktif.md, TALKHIS.body_md);
  const habis = await baca({ member: library, paid: [beli], now: SESUDAH + 156 * DAY });
  assert.deepEqual([habis.access, habis.gate, habis.price], [null, 'buy', 5000]);
  const lama = await baca({ member: library, paid: [{ ...beli, paid_at: iso(SEBELUM), created_at: iso(SEBELUM), tokens: 75000, token_months: 2, token_refill: 35000 }] });
  assert.deepEqual([lama.access, lama.price], [null, 5000]);
  assert.deepEqual([(await baca({})).price, (await baca({ tanpaLogin: true })).gate], [20000, 'login']);
  // Tidak bisa terbayar untuk talkhis yang sudah terbuka.
  assert.equal((await panggil(t, 'checkout', { plan: 'talkhis_bank', talkhis: 'nahwu-1' }, { member: library, paid: [beli] })).status, 'already_owned');
});

test('/api/config: katalog termin baru muncul setelah tanggal mulai', async t => {
  const buka = async (now) => {
    jam(t, now); clearTokenCache(); clearSalesEventsCache();
    t.mock.method(globalThis, 'fetch', async (url) => json(String(url).includes('app_settings') ? [{ key: 'aiTokensStart', value: iso(START) }] : []));
    let isi; const res = { setHeader() {}, status() { return res; }, json(b) { isi = b; } };
    await config({ method: 'GET' }, res);
    return isi.settings.tokens;
  };
  const lama = await buka(SEBELUM), baru = await buka(SESUDAH);
  assert.deepEqual([lama.termin, lama.packs.map(p => p.id), lama.imtihan], [undefined, ['t100', 't199'], 100000]);
  assert.deepEqual([baru.termin.dua.price, baru.packs.map(p => p.id), baru.imtihan, baru.imtihanMonths], [249000, ['termin1'], 100000, 5]);
  assert.equal(await imtihanPrice(SESUDAH), 149000);
});
