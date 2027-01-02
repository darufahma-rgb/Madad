/* Dua bonus diskon Paket Imtihan: selesai main 1 ronde coba (Rp169.000) dan story Instagram yang menandai @talqeeh (Rp134.000).
   Menjalankan: node --test scripts/bonus-diskon.test.mjs */
import test, { mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BONUS, bonusKind, bonusOpen, claimBonus, claimStoryBonus, cleanInstagram, gameTicket, gameTicketValid, getOfferState, getWelcomeOffer, newCouponCode, offerFromRow, revokeStoryBonus, storyChecks, storyVerdict } from '../api/_lib/offer.js';
import { HARGA_MAIN, HARGA_STORY, TOKEN_STORY, asalPotongan } from '../src/bonus-harga.js';
import { WORLD_TERKUNCI, worldTerbuka } from '../src/seribu-menara.js';
import * as M from '../src/monopoli.js';
import * as B from '../src/monopoli-bab.js';

process.env.SUPABASE_URL = 'https://db.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
const KINI = '2027-01-05T10:00:00.000Z', lalu = (jam) => new Date(Date.parse(KINI) - jam * 3600e3).toISOString();
beforeEach(() => mock.timers.enable({ apis: ['Date'], now: Date.parse(KINI) }));
afterEach(() => mock.timers.reset());

const gratis = { code: 'MSR-AAAA-BBBB', status: 'active', tier: 'free' };
const gambar = { image: 'aGVsbG8=', mime: 'image/png', username: '@Nama.Ku' };
const cocok = { instagram_story: true, own_story: true, mentions_talqeeh: true, shows_talqeeh: true };

// Satu baris members tiruan yang berubah saat di-PATCH, dengan syarat yang sama seperti PostgREST.
const db = (t, { row = {}, dibayar = [], hashTerpakai = false } = {}) => {
  const m = { offer_started_at: null, offer_coupon_at: null, offer_coupon_code: null, ...row }, patch = [];
  t.mock.method(globalThis, 'fetch', async (alamat, init = {}) => {
    const u = new URL(String(alamat)), q = u.searchParams, jawab = (x) => new Response(JSON.stringify(x));
    if (u.pathname.includes('rpc/consume_ai_quota')) return jawab(true);
    if (u.pathname.includes('payment_checkouts')) return jawab(dibayar);
    if (q.get('offer_coupon_hash')) return jawab(hashTerpakai ? [{ code: 'X' }] : []);
    if (init.method === 'PATCH') {
      const s = q.get('offer_coupon_at');
      if (s && s !== (m.offer_coupon_at ? `eq.${m.offer_coupon_at}` : 'is.null')) return jawab([]);
      if (q.get('offer_coupon_code') === 'like.TS-*' && bonusKind(m.offer_coupon_code) !== 'story') return jawab([]);
      patch.push(JSON.parse(init.body)); Object.assign(m, JSON.parse(init.body)); return jawab([{ code: gratis.code, ...m }]);
    }
    return jawab(u.pathname.includes('/members') ? [m] : []);
  });
  return { m, patch };
};

test('potongannya Rp30.000 untuk main dan Rp65.000 untuk story, sama dengan yang tertulis di layar', () => {
  assert.deepEqual([199000 - BONUS.game.price, 199000 - BONUS.story.price], [30000, 65000]);
  assert.deepEqual([HARGA_MAIN, HARGA_STORY, TOKEN_STORY], [BONUS.game.price, BONUS.story.price, BONUS.story.tokens]);
});

test('jenis kupon dikenali dari awalan kodenya; kode kupon follow tidak berubah', () => {
  assert.match(newCouponCode(), /^TQ-/); assert.match(newCouponCode('TS'), /^TS-[2-9A-Z]{6}$/);
  assert.deepEqual(['TG-7K3M9P', 'TS-7K3M9P', 'TQ-7K3M9P', null].map(bonusKind), ['game', 'story', null, null]);
  const harga = (c) => offerFromRow({ offer_coupon_at: lalu(1), offer_coupon_code: c }).offer.price;
  assert.deepEqual(['TG-7K3M9P', 'TS-7K3M9P', 'TQ-7K3M9P', undefined].map(harga), [169000, 134000, 149000, 149000]);
});

test('asal potongan disebut: story, main game, kupon admin, atau siapa yang mengajak', () => {
  const asal = (c) => asalPotongan(offerFromRow({ offer_coupon_at: lalu(1), offer_coupon_code: c }).offer)[0];
  assert.deepEqual(['TS-7K3M9P', 'TG-7K3M9P', 'TQ-7K3M9P'].map(asal), ['Potongan story kamu', 'Hadiah main Boardgame', 'Kupon khusus dari Talqeeh']);
  assert.deepEqual(asalPotongan({ dari: 'Ahmad', affiliate: true }), ['Diajak {name}', { name: 'Ahmad' }]);
  assert.ok(asalPotongan({ dari: 'Persatuan Pelajar yang Namanya Panjang' })[1].name.length <= 24);
  assert.deepEqual([asalPotongan({ name: 'Promo Akhir Tahun', flash: true }), asalPotongan({ comeback: true })], [['Promo Akhir Tahun'], ['Hadiah khusus']]);
});

test('boleh naik ke potongan yang lebih besar, tidak bisa mengulang atau turun', () => {
  const baris = (c) => (c ? { offer_coupon_at: lalu(48), offer_coupon_code: `${c}-7K3M9P` } : { offer_coupon_at: null });
  const buka = (c) => ['game', 'follow', 'story'].map(k => bonusOpen(baris(c), k));
  assert.deepEqual(buka(null), [true, true, true]);
  assert.deepEqual(buka('TG'), [false, true, true]);
  assert.deepEqual(buka('TQ'), [false, false, true]);
  assert.deepEqual(buka('TS'), [false, false, false]);
});

test('tiket main: ditolak kalau terlalu cepat, kedaluwarsa, atau dipalsukan', () => {
  const kini = Date.now(), tiket = gameTicket(kini - 5 * 60e3);
  assert.equal(gameTicketValid(tiket), true);
  assert.equal(gameTicketValid(gameTicket(kini - 10e3)), false);
  assert.equal(gameTicketValid(gameTicket(kini - 4 * 86400e3)), false);
  assert.equal(gameTicketValid(`${kini - 6 * 60e3}.${tiket.split('.')[1]}`), false);
  for (const x of ['', null, 'abc', `${kini}.`]) assert.equal(gameTicketValid(x), false);
});

test('selesai main: 169rb selama 24 jam, 100rb token, dan ditagih segitu', async t => {
  const { m, patch } = db(t);
  const r = await claimBonus(gratis, 'game');
  assert.deepEqual([r.ok, r.offer.price, r.offer.kind, r.offer.tokens], [true, 169000, 'game', 100000]);
  assert.equal(r.offer.endsAt, '2027-01-06T10:00:00.000Z');
  assert.match(m.offer_coupon_code, /^TG-/);
  assert.equal((await getWelcomeOffer(gratis, { coupon: m.offer_coupon_code })).price, 169000);
  assert.equal((await claimBonus(gratis, 'game')).offer.endsAt, r.offer.endsAt);   // diklaim lagi: waktunya tidak diperpanjang
  assert.equal(patch.length, 1);
});

test('main lagi sesudah kuponnya hangus tidak memberi potongan kedua', async t => {
  db(t, { row: { offer_coupon_at: lalu(30), offer_coupon_code: 'TG-7K3M9P' } });
  assert.deepEqual(await claimBonus(gratis, 'game'), { ok: false, status: 'coupon_used' });
});

test('yang harganya sudah lebih murah tidak dinaikkan jadi 169rb', async t => {
  const { patch } = db(t, { row: { offer_coupon_at: lalu(2), offer_coupon_code: 'TQ-7K3M9P' } });
  assert.equal((await claimBonus(gratis, 'game')).offer.price, 149000);
  assert.equal(patch.length, 0);
});

test('selama Promo Akhir Tahun, yang selesai main mendapat promo yang lebih murah itu', async t => {
  mock.timers.setTime(Date.parse('2026-12-30T10:00:00Z'));
  const { m } = db(t);
  const r = await claimBonus(gratis, 'game');
  assert.deepEqual([r.ok, r.offer.price, r.offer.flash], [true, 149000, true]);
  assert.equal(m.offer_coupon_at, null);   // kupon mainnya belum terpakai
});

test('bonus tidak untuk member berbayar atau yang pernah membeli Paket Imtihan', async t => {
  db(t, { dibayar: [{ id: 1 }] });
  assert.equal((await claimBonus(gratis, 'game')).status, 'not_eligible');
  assert.equal((await claimBonus({ ...gratis, tier: 'library' }, 'story')).status, 'not_eligible');
  assert.equal((await claimBonus(null, 'game')).status, 'not_eligible');
});

test('putusan story: sudah terbit, miliknya sendiri, menandai @talqeeh, dan memperlihatkan Talqeeh dipakai', () => {
  assert.equal(storyVerdict(cocok), 'ok');
  assert.equal(storyVerdict({ ...cocok, instagram_story: false }), 'not_story');
  assert.equal(storyVerdict({ ...cocok, own_story: false }), 'not_own_story');
  assert.equal(storyVerdict({ ...cocok, mentions_talqeeh: false }), 'no_mention');
  assert.equal(storyVerdict({ ...cocok, shows_talqeeh: false }), 'not_using');
  assert.equal(storyVerdict(null), 'not_story');
  assert.equal(storyVerdict({ ...cocok, mentions_talqeeh: 'true' }), 'no_mention');
});

test('nama Instagram dirapikan, dan akun @talqeeh sendiri ditolak', () => {
  assert.deepEqual(['@Nama.Ku ', 'https://www.instagram.com/nama_ku/?hl=id', 'nama ku', '', 'talqeeh', 'a"b'].map(cleanInstagram), ['nama.ku', 'nama_ku', null, null, null, null]);
});

test('story diterima: 134rb dengan 100rb token langsung, menggantikan kupon main yang masih berjalan', async t => {
  const { m } = db(t, { row: { offer_coupon_at: lalu(3), offer_coupon_code: 'TG-7K3M9P' } });
  assert.equal((await getOfferState(gratis)).story, true);
  const r = await claimStoryBonus(gratis, gambar, { verify: async () => cocok });
  assert.deepEqual([r.ok, r.offer.price, r.offer.kind, r.offer.tokens, r.offer.refill, r.offer.months], [true, 134000, 'story', 100000, 0, 1]);
  assert.match(m.offer_coupon_code, /^TS-/); assert.ok(m.offer_coupon_hash);
  assert.equal((await getOfferState(gratis)).story, false);
  assert.equal((await getWelcomeOffer(gratis, { coupon: m.offer_coupon_code })).tokens, 100000);
});

test('story ditolak tanpa menghabiskan bonusnya', async t => {
  const { patch } = db(t);
  let dipanggil = 0; const verify = async () => { dipanggil++; return { ...cocok, mentions_talqeeh: false }; };
  assert.equal((await claimStoryBonus(gratis, { ...gambar, username: 'ada spasi' }, { verify })).status, 'bad_username');
  assert.equal((await claimStoryBonus(gratis, { ...gambar, mime: 'application/pdf' }, { verify })).status, 'bad_image');
  assert.equal(dipanggil, 0);
  assert.equal((await claimStoryBonus(gratis, gambar, { verify })).status, 'no_mention');
  assert.equal(patch.length, 0);
  t.mock.restoreAll(); db(t, { hashTerpakai: true });
  assert.equal((await claimStoryBonus(gratis, gambar, { verify })).status, 'screenshot_used');
});

test('kupon story yang dibatalkan admin langsung hangus dan tidak bisa diambil lagi', async t => {
  db(t, { row: { offer_coupon_at: lalu(1), offer_coupon_code: 'TS-7K3M9P' } });
  assert.equal(await revokeStoryBonus(gratis.code), true);
  assert.equal((await getOfferState(gratis)).offer, null);
  assert.equal((await claimStoryBonus(gratis, gambar, { verify: async () => cocok })).status, 'coupon_used');
  t.mock.restoreAll(); db(t, { row: { offer_coupon_at: lalu(1), offer_coupon_code: 'TQ-7K3M9P' } });
  assert.equal(await revokeStoryBonus(gratis.code), false);   // kupon lain tidak tersentuh
});

test('halaman harga tahu bonus mana yang masih terbuka', async t => {
  db(t); let s = await getOfferState(gratis); assert.deepEqual([s.game, s.story], [true, true]);
  t.mock.restoreAll(); db(t, { row: { offer_coupon_at: lalu(30), offer_coupon_code: 'TG-7K3M9P' } });
  s = await getOfferState(gratis); assert.deepEqual([s.game, s.story], [false, true]);
});

test('Talqeeh World terkunci: tidak ada di menu, dan hanya admin yang bisa membukanya', () => {
  assert.equal(WORLD_TERKUNCI, true);
  assert.equal(worldTerbuka(), false);
  for (const f of ['layout.jsx', 'app-shell.jsx']) for (const b of readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n').filter(x => x.includes('/seribu-menara"') || x.includes("/seribu-menara'"))) assert.match(b, /WORLD_TERKUNCI \? \[\]/, b);
});

test('ronde coba 3 putaran selalu selesai, dan tandanya bertahan sampai akhir', () => {
  const pemain = [{ nama: 'Aku', jenis: 'aku', rupa: { kode: 'kpj' } }, { nama: 'Ahmad', jenis: 'bot', rupa: { kode: 'kmb' } }];
  const s = { ...B.mulaiBelajar(M.mulai({ materi: 'x', pemain, rondeMaks: 3, bibit: 7 }), 2), coba: true };
  assert.equal(M.bacaSimpanan(JSON.parse(JSON.stringify(s)))?.coba, true);
  let a = { ...s, belajar: null, fase: 'lempar' };
  for (let i = 0; i < 40 && a.fase !== 'selesai'; i++) a = M.lanjut({ ...a, fase: 'tiba', tiba: null, lagi: false });
  assert.equal(a.fase, 'selesai'); assert.equal(a.coba, true);
});

test('akhir ronde Piala: potongan main hanya ditawarkan kalau membuat harga akun ini turun', async () => {
  // Berkas .jsx tidak bisa diimpor Node, jadi fungsinya diambil dari sumbernya.
  const isi = readFileSync(new URL('../src/monopoli-tawaran.jsx', import.meta.url), 'utf8'), fungsi = isi.match(/export const hargaTawaran = ([\s\S]*?\n\});/)[1];
  const hargaTawaran = new Function('HARGA_MAIN', 'HARGA_LAMA', `return ${fungsi}`)(HARGA_MAIN, 199000);
  assert.deepEqual(hargaTawaran({ buka: true }), { klaim: true, harga: 169000, normal: 199000 });
  assert.deepEqual(hargaTawaran({ buka: false }), { klaim: false, harga: 199000, normal: 199000 });            // potongannya sudah pernah dipakai
  assert.deepEqual(hargaTawaran({ berlaku: { price: 145000 }, buka: true }), { klaim: false, harga: 145000, normal: 199000 });   // diajak mitra
  assert.deepEqual(hargaTawaran({ berlaku: { price: 169000 }, buka: false }).harga, 169000);
  assert.deepEqual(hargaTawaran({ berlaku: { price: 189000 }, buka: true }), { klaim: true, harga: 169000, normal: 199000 });
});
test('tawaran Piala tidak muncul di final dan tidak untuk yang sudah berlangganan', () => {
  const isi = readFileSync(new URL('../src/pages/monopoli.jsx', import.meta.url), 'utf8');
  assert.match(isi, /tawaran = hasil\?\.materi\.piala && !hasil\.materi\.piala\.final && !member && !terminOn\(\)/);
  assert.match(isi, /if \(!m\.piala\.final && !member\) mintaTiket\(\);/);
});

test('hasil cek story dikirim per syarat, dan hanya nilai true yang dianggap sesuai', () => {
  assert.deepEqual(storyChecks({ ...cocok, mentions_talqeeh: false, shows_talqeeh: 'true', reason: 'x' }), { terbit: true, milik: true, tag: false, talqeeh: false });
  assert.deepEqual(storyChecks(null), { terbit: false, milik: false, tag: false, talqeeh: false });
});

test('diskon otomatis: ronde coba yang selesai dipasang sendiri, dan yang diterima selalu melihat langkah bayarnya', () => {
  const isi = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.match(isi('monopoli-coba.jsx'), /v\?\.tiket && !v\.klaim\) ambil\(true\)/);               // tidak diminta dua kali sesudah masuk
  assert.match(isi('pages/monopoli.jsx'), /selesai: !!hasil\?\.s\.coba && !member && !terminOn\(\)/);
  assert.match(isi('pages/gabung.jsx'), /diskonAktif && <DiskonAktif offer=\{diskonAktif\} onBayar=/);
  assert.match(isi('pages/gabung.jsx'), /!storyLink \|\| !noAccount \|\| authInfo\?\.likelyLegacyMember/);   // akun Google baru tidak buntu
});