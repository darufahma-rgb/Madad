/* Paket Imtihan sejak 1 Januari 2027 05.00 WIB: 100.000 token langsung, sama di semua harga; pembeli lama tetap dapat isi ulangnya. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { namaUtama, LANGSUNG_MULAI, TERMIN_MULAI, ISI_LAMA, ISI_LANGSUNG, tokensTermin, katalogLangsung, KATALOG_AWAL } from '../src/termin.js';
import { parseTokenConfig, grantsDue, packIsImtihan, legacySchedule, tokenGuide } from '../api/_lib/tokens.js';
import { promoTerms, withTerms, publicFlashPromo, FLASH_OFFER, WELCOME_OFFER } from '../api/_lib/offer.js';
import { t as terjemah, _setLangForTest } from '../src/i18n.js';
import { valueStack, priceAngles, jangkauanToken } from '../src/offer-value.js';

const DAY = 86400000, SEBELUM = LANGSUNG_MULAI - DAY, SESUDAH = LANGSUNG_MULAI + DAY;
const LIVE = JSON.stringify({
  packs: [{ id: 't100', name: "Paket Muraja'ah", price: 100000, tokens: 35000, months: 1, refill: 0 }, { id: 't199', name: 'Paket Imtihan', price: 199000, tokens: 75000, months: 2, refill: 35000 }],
  grants: { imtihan: 75000, imtihanMonths: 2, imtihanRefill: 35000, free: 2000, gift: 6000 },
});
const isi = (g) => [g.imtihan, g.imtihanMonths, g.imtihanRefill];
const START = Date.parse('2026-11-20T00:00:00Z');

test('isi paket berganti tepat di waktunya, Paket Muraja\'ah tidak ikut berubah', () => {
  assert.equal(new Date(LANGSUNG_MULAI).toISOString(), new Date(FLASH_OFFER.until).toISOString());   // pas Promo Akhir Tahun selesai
  assert.deepEqual(isi(parseTokenConfig(LIVE, LANGSUNG_MULAI - 1).grants), [75000, 2, 35000]);
  for (const raw of [LIVE, '']) {
    const c = parseTokenConfig(raw, LANGSUNG_MULAI);
    assert.deepEqual(isi(c.grants), [100000, 1, 0]);
    assert.deepEqual(c.packs.map(p => [p.id, p.price, p.tokens, p.months, p.refill]), [['t100', 100000, 35000, 1, 0], ['t199', 199000, 100000, 1, 0]]);
    assert.ok(packIsImtihan(c.packs[1], c, 199000));
  }
});

test('angka lain yang diatur admin dipakai apa adanya', () => {
  const o = JSON.parse(LIVE); o.grants.imtihan = 90000; o.grants.imtihanMonths = 1; o.grants.imtihanRefill = 0; Object.assign(o.packs[1], { tokens: 90000, months: 1, refill: 0 });
  const c = parseTokenConfig(JSON.stringify(o), SESUDAH);
  assert.deepEqual([c.grants.imtihan, c.packs[1].tokens], [90000, 90000]);
});

test('pembeli lama tetap mendapat isi ulang bulan keduanya, walau tagihannya tidak mencatat isinya', () => {
  const paid = LANGSUNG_MULAI - 10 * DAY, iso = new Date(paid).toISOString();
  const kosong = { ref: 'a', plan: 'imtihan', paidAt: iso, createdAt: iso }, tercatat = { ...kosong, ref: 'b', tokens: 100000, months: 2, refill: 35000 };
  for (const now of [paid + 31 * DAY, paid + 31 * DAY + 1000]) {
    const cfg = parseTokenConfig(LIVE, now);
    const due = grantsDue([kosong, tercatat], { start: START, now, cfg, have: new Set(['month:a:1', 'month:b:1']) });
    assert.deepEqual(due.map(g => [g.ref, g.amount, g.topup]), [['month:a:2', 35000, true], ['month:b:2', 35000, true]]);
  }
  // Pembeli hari terakhir promo: bulan keduanya jatuh di akhir Januari, waktu isi paketnya sudah lama berganti.
  const telat = new Date(LANGSUNG_MULAI - DAY).toISOString(), now = LANGSUNG_MULAI + 32 * DAY;
  assert.deepEqual(grantsDue([{ ...kosong, paidAt: telat, createdAt: telat }], { start: START, now, cfg: parseTokenConfig(LIVE, now), have: new Set(['month:a:1']) }).map(g => g.amount), [35000]);
});

test('pembeli baru: 100.000 sekali saat lunas, tetap masuk walau akunnya baru dibuka lama kemudian', () => {
  const iso = new Date(SESUDAH).toISOString(), baru = { ref: 'c', plan: 'imtihan', paidAt: iso, createdAt: iso, tokens: 100000, months: 1, refill: 0 };
  const cfg = parseTokenConfig(LIVE, SESUDAH);
  for (const hari of [0, 25]) assert.deepEqual(grantsDue([baru], { start: START, now: SESUDAH + hari * DAY, cfg }), [{ ref: 'c', amount: 100000, reason: 'buy' }]);
  const feb = SESUDAH + 40 * DAY, cfgFeb = parseTokenConfig(LIVE, feb);
  assert.deepEqual(grantsDue([baru], { start: START, now: feb, cfg: cfgFeb, have: new Set(['c']) }), []);
  assert.deepEqual(grantsDue([{ ...baru, tokens: null, months: null, refill: null }], { start: START, now: feb, cfg: cfgFeb }).map(g => g.amount), [100000]);
  assert.equal(legacySchedule([baru], { start: START, now: SESUDAH + DAY, cfg }), null);
});

test('semua harga khusus isinya sama; tawaran yang sudah berjalan tetap memberi janjinya', async t => {
  const baru = promoTerms(ISI_LANGSUNG, SESUDAH), lama = promoTerms(ISI_LAMA, SEBELUM);
  assert.deepEqual([baru.tokens, baru.refill, baru.months, baru.normalTokens], [100000, 0, 1, 100000]);
  assert.deepEqual([lama.tokens, lama.refill, lama.months], [100000, 35000, 2]);
  assert.equal(publicFlashPromo(ISI_LANGSUNG, SESUDAH), null);
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => [{ key: 'aiTokens', value: LIVE }], text: async () => '' }));
  t.mock.timers.enable({ apis: ['Date'], now: SESUDAH - DAY / 2 });
  const akhir = (mulai) => new Date(mulai + WELCOME_OFFER.hours * 3600e3).toISOString();
  const janji = await withTerms({ price: 134000, kind: 'story', endsAt: akhir(LANGSUNG_MULAI - 3600e3) });
  assert.deepEqual([janji.tokens, janji.refill, janji.months], [80000, 35000, 2]);
  assert.equal((await withTerms({ price: 149000, endsAt: akhir(LANGSUNG_MULAI - 3600e3) })).refill, 35000);
  for (const o of [{ price: 134000, kind: 'story' }, { price: 169000, kind: 'game' }, { price: 149000 }]) {
    const x = await withTerms({ ...o, endsAt: akhir(LANGSUNG_MULAI + 3600e3) });
    assert.deepEqual([x.tokens, x.refill, x.months], [100000, 0, 1]);
  }
});

test('halaman: jawaban CDN yang masih lama ikut diganti, dan kartu harga tidak menjanjikan isi ulang', () => {
  const tk = { packs: JSON.parse(LIVE).packs, imtihan: 75000, imtihanMonths: 2, imtihanRefill: 35000 };
  assert.equal(tokensTermin(tk, SEBELUM), tk);
  const baru = tokensTermin(tk, SESUDAH);
  assert.deepEqual([isi(baru), baru.packs[1].tokens, baru.packs[1].refill], [[100000, 1, 0], 100000, 0]);
  const pack = { tokens: 100000, months: 1, refill: 0 }, addons = [{ name: 'a', price: 60000, tokens: 35000 }, { name: 'b', price: 115000, tokens: 75000 }];
  const v = valueStack({ pack, addons, libraryPrice: 63000, price: 199000 });
  assert.deepEqual(v.rows.map(r => r.id), ['library', 'tokens']);
  assert.equal(priceAngles({ pack, small: { tokens: 35000, price: 100000 }, price: 199000 }).times, 2);
  assert.equal(katalogLangsung(tk, SEBELUM), tk);
});

test('namanya Paket Belajar 2027 di tiga bahasa, dan tidak pernah dobel', async t => {
  assert.deepEqual([SEBELUM, SESUDAH, TERMIN_MULAI].map(x => namaUtama(x)), ['Paket Imtihan', 'Paket Belajar 2027', 'Paket Termin']);
  assert.deepEqual([SEBELUM, SESUDAH].map(x => parseTokenConfig(LIVE, x).packs[1].name), ['Paket Imtihan', 'Paket Belajar 2027']);
  const o = JSON.parse(LIVE); o.packs[1].name = 'Paket Juara';
  assert.equal(parseTokenConfig(JSON.stringify(o), SESUDAH).packs[1].name, 'Paket Juara');   // nama buatan admin tidak diganti
  t.mock.timers.enable({ apis: ['Date'], now: SESUDAH });
  t.after(() => _setLangForTest('id'));
  for (const [lang, nama] of [['id', 'Paket Belajar 2027'], ['ms', 'Pakej Belajar 2027'], ['en', 'Study Pack 2027']]) {
    _setLangForTest(lang);
    assert.equal(terjemah('Uji Paket Imtihan · {price}', { price: 'Rp 1' }), `Uji ${nama} · Rp 1`);
    assert.equal(terjemah(terjemah(namaUtama())), nama);
    assert.equal(terjemah('Uji {pack}:', { pack: namaUtama() }), `Uji ${nama}:`);
  }
  _setLangForTest('id');
  assert.equal(terjemah('Paket Imtihan-mu aktif'), 'Paket Belajar-mu aktif');
  t.mock.timers.setTime(SEBELUM);
  assert.equal(terjemah('Ambil Paket Imtihan'), 'Ambil Paket Imtihan');
});

test('katalog cadangan di halaman sama persis dengan yang dikirim /api/config, dan tabel tidak punya isi paket lama', async () => {
  const c = parseTokenConfig(LIVE, SESUDAH), g = c.grants;
  assert.deepEqual(KATALOG_AWAL, {
    packs: c.packs, addons: c.addons, freeName: c.freeName, imtihan: g.imtihan, imtihanMonths: g.imtihanMonths, imtihanRefill: g.imtihanRefill,
    free: g.free, gift: g.gift, legacy: c.legacy, guide: tokenGuide(c), mawaris: c.fixed.mawaris, talkhisTopic: c.fixed.talkhisTopic,
  });
  const { readFileSync } = await import('node:fs');
  const baca = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.match(baca('supabase.jsx'), /let _appSettings = \{ tokens: tokensTermin\(KATALOG_AWAL\) \};/);
  const tabel = baca('components/tabel-paket.jsx');
  assert.doesNotMatch(baca('pages/gabung.jsx') + tabel, /materi\/hari|Sepuasnya|8 jam\/30/);
  assert.match(tabel, /Simulasi ujian syafawi'\), false, false, true/);
  // Angka di tabel: dibulatkan ke bawah, dan token gratis memang belum cukup untuk satu talkhis.
  assert.deepEqual(jangkauanToken(KATALOG_AWAL.imtihan, KATALOG_AWAL.guide), { tutor: 550, buat: 95, menit: 830, talkhis: 3 });
  assert.deepEqual(jangkauanToken(KATALOG_AWAL.free, KATALOG_AWAL.guide), { tutor: 11, buat: 1, menit: 16, talkhis: 0 });
});
