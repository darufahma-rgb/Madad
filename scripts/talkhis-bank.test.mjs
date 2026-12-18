import test from 'node:test';
import assert from 'node:assert/strict';
import { previewOf, tocOf, topicCount, validateEntry, slugify, getPublishedRow, entryView, adminTalkhisBank, listPublished, DEFAULT_PRICE, clearRowCache } from '../api/_lib/talkhis-bank.js';
import { planTitle, boughtTalkhis, CHECKOUT_PLANS } from '../api/_lib/payments.js';

const MD = [
  '## ﴿ تمهيد ﴾', '### ترجمة الجصاص', '#### أولا', '1. **اسمه:** أبو بكر', '',
  '## ﴿ من سورة لقمان ﴾', '### وجوب طاعة الوالدين', '#### ثانيا', '- نص طويل '.repeat(30), '',
  '### مسألة ثالثة', 'نص',
].join('\n');

test('daftar isi & jumlah pembahasan dari judul ## dan ###', () => {
  assert.equal(topicCount(MD), 3);
  assert.deepEqual(tocOf(MD).slice(0, 2), [{ level: 2, text: 'تمهيد' }, { level: 3, text: 'ترجمة الجصاص' }]);
});

test('cuplikan pengunjung berhenti sebelum pembahasan kedua', () => {
  const p = previewOf(MD);
  assert.ok(p.includes('ترجمة الجصاص'));
  assert.ok(!p.includes('وجوب طاعة الوالدين'));
  assert.ok(!p.includes('من سورة لقمان'));   // judul bab tanpa isi di ujung cuplikan dibuang
});

test('cuplikan dibatasi 6000 huruf dan dipotong di akhir baris', () => {
  const long = ['### satu', ...Array.from({ length: 400 }, (_, i) => `- baris nomor ${i} yang cukup panjang`), '### dua', 'x'].join('\n');
  const p = previewOf(long);
  assert.ok(p.length <= 6000);
  assert.match(p, /panjang$/);
});

test('talkhis tanpa judul ### hanya memperlihatkan seperempatnya', () => {
  const plain = 'نص '.repeat(1000);
  assert.ok(previewOf(plain).length <= plain.length / 4 + 1);
});

test('validasi form admin', () => {
  assert.match(validateEntry({ title: 'ab' }).error, /Judul/);
  assert.match(validateEntry({ title: 'Bagian 1', maddah: 'Tafsir' }).error, /pendek/);
  const ok = validateEntry({ title: 'Bagian 1', maddah: 'Tafsir Ayat Ahkam', body_md: MD + 'x'.repeat(200), fakultas: 'aneh', tingkat: '4', fashl: 'awwal', status: 'published' }).value;
  assert.deepEqual([ok.slug, ok.fakultas, ok.tingkat, ok.fashl, ok.status, ok.topics], ['tafsir-ayat-ahkam-bagian-1', 'umum', 4, 'awwal', 'published', 3]);
  assert.equal(slugify("Ahkam al-Qur'an  Bagian 2!"), 'ahkam-al-qur-an-bagian-2');
});

const mockDb = (t, rows) => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  clearRowCache();
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (u, init = {}) => { seen.push([String(u), init.method || 'GET']); return new Response(JSON.stringify(rows)); });
  return seen;
};

test('cache: isi talkhis tidak ditarik ulang dari Supabase; berubah di admin → isi baru; browser yang sudah punya salinan tidak dikirimi ulang', async t => {
  const row = { slug: 'mawaris-1', title: 'Mawaris', maddah: 'Mawaris', topics: 3, body_md: MD, updated_at: '2026-12-15T10:00:00Z' };
  const seen = mockDb(t, [row]);
  await getPublishedRow('mawaris-1');
  await getPublishedRow('mawaris-1');
  assert.equal(seen.length, 1);                                  // kunjungan kedua dari memori
  // Lewat 60 detik: cukup cek updated_at; sama → isi tidak ditarik ulang.
  const now = Date.now();
  t.mock.method(Date, 'now', () => now + 61 * 1000);
  const again = await getPublishedRow('mawaris-1');
  assert.equal(seen.length, 2);
  assert.match(seen[1][0], /select=updated_at&/);
  assert.equal(again.body_md, MD);
  // Simpan di admin → cache dikosongkan.
  await adminTalkhisBank({ op: 'delete', id: '00000000-0000-0000-0000-000000000000' });
  await getPublishedRow('mawaris-1');
  assert.match(seen.at(-1)[0], /body_md/);
  // Browser yang sudah punya salinan versi ini: isi tidak dikirim; pengunjung tetap dapat cuplikan.
  const view = entryView(again, { full: true, have: row.updated_at });
  assert.deepEqual([view.cached, view.md, view.bagan], [true, null, null]);
  assert.equal(entryView(again, { full: true, have: '2026-01-01' }).md, MD);
  assert.equal(entryView(again, { have: row.updated_at }).cached, false);
});

test('pengunjung mendapat cuplikan, akun yang masuk mendapat isi lengkap; draf tidak bisa dibaca', async t => {
  const seen = mockDb(t, [{ slug: 'tafsir-1', title: 'Bagian 1', maddah: 'Tafsir', topics: 3, body_md: MD }]);
  const row = await getPublishedRow('tafsir-1');
  assert.equal(row.price, DEFAULT_PRICE);   // kolom harga kosong → harga bawaan
  const guest = entryView(row);
  assert.equal(guest.locked, true);
  assert.ok(!guest.md.includes('مسألة ثالثة'));
  assert.equal(guest.toc.filter(h => h.level === 3).length, 3);
  const member = entryView(row, { full: true });
  assert.equal(member.locked, false);
  assert.equal(member.md, MD);
  assert.ok(seen.every(([u]) => u.includes('status=eq.published')));
});

test('tabel belum dibuat: halaman publik kosong, admin diberi tahu', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  t.mock.method(globalThis, 'fetch', async () => new Response('{"code":"PGRST205"}', { status: 404 }));
  assert.equal(await getPublishedRow('apa-saja'), null);
  assert.equal((await adminTalkhisBank({ op: 'list' })).available, false);
});

test('harga talkhis di form admin: kosong = bawaan, 0 = gratis, di bawah Rp1.000 ditolak', () => {
  const base = { title: 'Bagian 1', maddah: 'Adab Jahili', body_md: MD + 'x'.repeat(200) };
  assert.equal(validateEntry(base).value.price, DEFAULT_PRICE);
  assert.equal(validateEntry({ ...base, price: '0' }).value.price, 0);
  assert.equal(validateEntry({ ...base, price: 'Rp25.000' }).value.price, 25000);
  assert.match(validateEntry({ ...base, price: '500' }).error, /minimal/);
  assert.match(validateEntry({ ...base, price: '5000000' }).error, /tidak valid/);
});

test('kolom harga belum ada: daftar tetap tampil dengan harga bawaan', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (u) => {
    seen.push(String(u));
    return String(u).includes(',price')
      ? new Response('{"code":"42703","message":"column talkhis_bank.price does not exist"}', { status: 400 })
      : new Response(JSON.stringify([{ slug: 'a-b-c', title: 'x', maddah: 'y' }]));
  });
  const out = await listPublished();
  assert.equal(out.items.length, 1);
  assert.equal(out.items[0].price, DEFAULT_PRICE);
});

test('tagihan beli talkhis: judul Mayar & cek pembelian per akun', async t => {
  assert.ok(CHECKOUT_PLANS.includes('talkhis_bank'));
  assert.equal(planTitle('talkhis_bank', null, { maddah: 'Adab Jahili', title: 'Lengkap' }), 'Talqeeh Talkhis Adab Jahili — Lengkap');
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (u) => { seen.push(String(u)); return new Response('[{"id":"x"}]'); });
  const id = '11111111-2222-3333-4444-555555555555';
  assert.equal(await boughtTalkhis('user-1', id), true);
  assert.match(seen[0], /plan=eq\.talkhis_bank/);
  assert.match(seen[0], new RegExp(`talkhis_id=eq\\.${id}`));
  assert.match(seen[0], /auth_user_id=eq\.user-1/);
  assert.match(seen[0], /status=eq\.paid/);
  assert.equal(await boughtTalkhis('user-1', 'bukan-uuid'), false);
  assert.equal(await boughtTalkhis(null, id), false);
});
import { baganHtml, isBagan, baganDocHtml } from '../src/bagan-doc.js';

const BAGAN = [
  '# الفصل الأول: العوامل', '## ١) كلمة «أدب» (ص ٥)', '**الجاهلية**: من الجهل ضد الحلم.',
  ':::tree معنى الأدب', '- العام | كل ما أنتج', '- الخاص | الكلام البليغ', '  - شعر', '  - نثر', ':::',
  ':::boxes أقسام الجزيرة', '- تهامة | السهل الساحلي', '- نجد', ':::',
  ':::side فوائده', '- فهم الكتاب <script>', ':::',
  '> قفا نبك من ذكرى حبيب ومنزل ... بسقط اللوى بين الدخول فحومل',
  '| المعلقة | صاحبها |', '|---|---|', '| الأولى | امرؤ القيس |',
].join('\n');

test('versi bagan: pohon, kotak, kurung samping, bait & tabel; teks di-escape', () => {
  assert.ok(isBagan(BAGAN));
  assert.ok(!isBagan(MD));
  const h = baganHtml(BAGAN);
  assert.match(h, /class="bg-fasl bg-first"/);
  assert.equal((h.match(/class="bg-tn bg-d2"/g) || []).length, 2);   // شعر & نثر di tingkat kedua
  assert.equal((h.match(/class="bg-bx"/g) || []).length, 2);
  assert.match(h, /class="bg-side"/);
  assert.match(h, /bg-sep/);
  assert.match(h, /<th>المعلقة<\/th>/);
  assert.ok(!h.includes('<script>') && h.includes('&lt;script&gt;'));
  assert.match(baganDocHtml('Adab', 'Lengkap', BAGAN, { after: '<i>promo</i>' }, false), /تلخيص مُشجَّر[\s\S]*<i>promo<\/i>/);
});

test('versi bagan di Bank Talkhis: ikut terbuka bersama isi lengkap, pembaca lain hanya tahu ada', () => {
  const row = { slug: 'adab-1', title: 'Lengkap', maddah: 'Adab', topics: 3, body_md: MD, bagan_md: BAGAN };
  const guest = entryView(row);
  assert.deepEqual([guest.hasBagan, guest.bagan, 'bagan_md' in guest.item], [true, null, false]);
  assert.equal(entryView(row, { full: true }).bagan, BAGAN);
  assert.equal(entryView({ ...row, bagan_md: null }, { full: true }).hasBagan, false);
  const base = { title: 'Bagian 1', maddah: 'Adab Jahili', body_md: MD + 'x'.repeat(200) };
  assert.equal(validateEntry(base).value.bagan_md, null);
  assert.equal(validateEntry({ ...base, bagan_md: BAGAN + 'x'.repeat(200) }).value.bagan_md.startsWith('# الفصل'), true);
  assert.match(validateEntry({ ...base, bagan_md: 'pendek' }).error, /bagan terlalu pendek/);
});

test('kolom bagan belum ada: talkhis tetap terbaca & tersimpan tanpa versi bagan', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  const bodies = [];
  t.mock.method(globalThis, 'fetch', async (u, init = {}) => {
    const url = String(u);
    const body = init.body ? JSON.parse(init.body) : null;
    if (body) bodies.push(body);
    if (url.includes('bagan_md') || (body && 'bagan_md' in body)) return new Response('{"code":"PGRST204","message":"Could not find the \'bagan_md\' column of \'talkhis_bank\'"}', { status: 400 });
    return new Response(JSON.stringify([{ slug: 'adab-1', title: 'x', maddah: 'y', body_md: MD }]));
  });
  const row = await getPublishedRow('adab-1');
  assert.equal(entryView(row, { full: true }).hasBagan, false);
  const saved = await adminTalkhisBank({ op: 'save', row: { title: 'Bagian 1', maddah: 'Adab Jahili', body_md: MD + 'x'.repeat(200) } });
  assert.equal(saved.ok, true);
  assert.ok(!('bagan_md' in bodies[bodies.length - 1]));
  const withBagan = await adminTalkhisBank({ op: 'save', row: { title: 'Bagian 1', maddah: 'Adab Jahili', body_md: MD + 'x'.repeat(200), bagan_md: BAGAN + 'x'.repeat(200) } });
  assert.match(withBagan.error, /versi bagan belum ada/);
});

test('harga member berbayar Rp5rb, tidak lebih mahal dari harga biasa; talkhis gratis tetap gratis', async () => {
  const { priceFor, MEMBER_PRICE } = await import('../api/_lib/talkhis-bank.js');
  assert.equal(MEMBER_PRICE, 5000);
  assert.equal(priceFor({ price: 20000 }, false), 20000);
  assert.equal(priceFor({ price: 20000 }, true), 5000);
  assert.equal(priceFor({ price: 3000 }, true), 3000);
  assert.equal(priceFor({ price: 0 }, true), 0);
  assert.equal(priceFor({}, true), 5000);
});

test('pratinjau calon pembeli: awal yang cukup panjang, satu pembahasan utuh dari tengah, dan awal versi bagan tanpa blok terbelah', async () => {
  const { sampleOf, baganPreviewOf } = await import('../api/_lib/talkhis-bank.js');
  const topic = (n, len) => [`### مسألة ${n}`, ...Array.from({ length: len }, (_, i) => `- سطر ${n}-${i} فيه كلام كثير للتجربة`)].join('\n');
  const md = ['## الباب الأول', topic(1, 2), topic(2, 300), '## الباب الثاني', topic(3, 20), topic(4, 90), topic(5, 20), topic(6, 20)].join('\n\n');
  // Pembahasan pertama terlalu pendek → cuplikan lanjut ke pembahasan kedua.
  assert.ok(previewOf(md).includes('سطر 2-0'));
  const s = sampleOf(md);
  assert.equal(s.chapter, 'الباب الثاني');
  assert.equal(s.no, 4);                                // pembahasan tengah yang cukup berisi
  assert.ok(s.md.startsWith('### مسألة 4') && !s.md.includes('مسألة 5'));
  assert.equal(sampleOf('### a\nx\n### b\ny'), null);  // kurang dari 4 pembahasan
  const block = (n) => `## قسم ${n}\n\n:::tree شجرة ${n}\n${Array.from({ length: 30 }, (_, i) => `- فرع ${i} | شرح طويل للفرع رقم ${i}`).join('\n')}\n:::`;
  const bagan = ['# الباب', block(1), block(2), block(3), block(4), '# باب آخر'].join('\n\n');
  const p = baganPreviewOf(bagan);
  assert.ok(p.length >= 2500 && p.length <= 6000);
  assert.equal((p.match(/^:::/gm) || []).length % 2, 0);
  assert.ok(!p.includes('باب آخر'));
  // entryView: pengunjung dapat contoh & cuplikan bagan, pembaca lengkap tidak.
  const row = { slug: 'x-1', title: 't', maddah: 'm', body_md: md, bagan_md: bagan };
  const guest = entryView(row);
  assert.equal(guest.sample.no, 4);
  assert.equal(guest.baganPreview, p);
  assert.equal(guest.bagan, null);
  const full = entryView(row, { full: true });
  assert.deepEqual([full.sample, full.baganPreview], [null, null]);
});

test('kupon Bank Talkhis GRUPWA cocok tanpa peduli huruf besar & spasi', async () => {
  const { TALKHIS_COUPON } = await import('../api/_lib/talkhis-bank.js');
  const { normalizeCoupon } = await import('../api/_lib/offer.js');
  assert.equal(TALKHIS_COUPON, 'GRUPWA');
  for (const s of ['GRUPWA', 'grupwa', ' Grup WA ', 'grup-wa']) assert.equal(normalizeCoupon(s), TALKHIS_COUPON);
  assert.notEqual(normalizeCoupon('GRUPW'), TALKHIS_COUPON);
});

test('kupon GRUPWA hanya untuk 50 akun pertama; satu akun dihitung sekali', async t => {
  const { couponHolders, couponAllows, COUPON_LIMIT } = await import('../api/_lib/talkhis-bank.js');
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  assert.equal(COUPON_LIMIT, 50);
  // 1.029 klaim (lebih dari satu halaman Supabase) dari 49 akun.
  const klaim = Array.from({ length: 1029 }, (_, i) => ({ auth_user_id: `u${i % 49}` }));
  t.mock.method(globalThis, 'fetch', async (u) => {
    const q = new URL(u).searchParams, dari = Number(q.get('offset'));
    assert.equal(q.get('paid_via'), 'eq.kupon_grupwa');
    return new Response(JSON.stringify(klaim.slice(dari, dari + Number(q.get('limit')))));
  });
  const h = await couponHolders();
  assert.equal(h.length, 49);
  assert.equal(couponAllows(h, 'baru'), true);
  const penuh = [...h, 'ke50'];
  assert.equal(couponAllows(penuh, 'baru'), false);   // orang ke-51 harus membeli
  assert.equal(couponAllows(penuh, 'ke50'), true);    // yang sudah masuk kuota tetap bisa membuka talkhis lain
  assert.equal(couponAllows([...penuh, 'ke51'], 'ke51'), false);
});

test('kupon GRUPWA mencatat talkhis terbuka Rp0 untuk akun gratis', async t => {
  const { grantFreeTalkhis } = await import('../api/_lib/payments.js');
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  let sent = null, status = 201;
  t.mock.method(globalThis, 'fetch', async (u, o) => { sent = JSON.parse(o.body); return new Response(null, { status }); });
  t.mock.method(console, 'error', () => {});
  const id = '00000000-0000-4000-8000-000000000001';
  const claim = { user: { id: 'user-1', email: 'a@b.c' }, member: { code: 'TLQ-1', tier: 'free', name: 'A' }, talkhisId: id, via: 'kupon_grupwa' };
  assert.equal(await grantFreeTalkhis(claim), true);
  assert.deepEqual([sent.plan, sent.amount, sent.status, sent.talkhis_id, sent.auth_user_id, sent.paid_via], ['talkhis_bank', 0, 'paid', id, 'user-1', 'kupon_grupwa']);
  status = 400;
  assert.equal(await grantFreeTalkhis(claim), false);
  assert.equal(await grantFreeTalkhis({ ...claim, talkhisId: 'x' }), false);
});
