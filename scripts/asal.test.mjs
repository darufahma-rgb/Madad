/* Asal pengunjung (?dari=): kodenya rapi, ikut lewat halaman bagikan, diterima server, dan dihitung benar untuk Admin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { denganAsal, rapiAsal, tebakAsal } from '../src/asal.js';
import { asalFunnel } from '../api/_lib/asal-funnel.js';

const baca = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const resTiruan = () => ({ statusCode: 200, kepala: {}, setHeader(k, v) { this.kepala[k] = v; }, status(s) { this.statusCode = s; return this; }, json(d) { this.isi = d; return this; }, send(d) { this.isi = d; return this; }, redirect(s, u) { this.statusCode = s; this.ke = u; return this; }, end() { return this; } });

test('kode asal dirapikan dan ditempel sebelum tanda #', () => {
  for (const [a, b] of [['WA', 'wa'], ['wa syariah 1', 'wa_syariah_1'], ['  IG!! ', 'ig'], ['a__b', 'a_b'], ['<script>', 'script'], ['x'.repeat(50), 'x'.repeat(20)], ['', ''], [null, ''], ['___', '']]) assert.equal(rapiAsal(a), b);
  for (const v of ['wa syariah 1', 'aaaaaaaaaaaaaaaaaaa bb', '9_9']) { const k = rapiAsal(v); assert.match(k, /^[a-z0-9_]{1,20}$/); assert.equal(rapiAsal(k), k); }
  assert.equal(denganAsal('/#/piala', 'wa'), '/?dari=wa#/piala');
  assert.equal(denganAsal('/?kupon=A.b#/x', 'ig'), '/?kupon=A.b&dari=ig#/x');
  assert.equal(denganAsal('https://talqeeh.id/main', 'WA Flat'), 'https://talqeeh.id/main?dari=wa_flat');
  assert.equal(denganAsal('/#/piala', undefined), '/#/piala');
});

test('tanpa link berkode, asal ditebak dari situs sebelumnya; login dan halaman bayar bukan asal', () => {
  const t = (rujukan, ua = '') => tebakAsal({ rujukan, ua });
  assert.deepEqual(['https://l.instagram.com/?u=x', 'https://www.tiktok.com/', 'https://www.google.com/', 'https://www.google.co.id/search', 'android-app://com.whatsapp/', 'https://web.whatsapp.com/'].map(u => t(u)), ['ig', 'tiktok', 'pencarian', 'pencarian', 'wa', 'wa']);
  for (const u of ['https://accounts.google.com/', 'https://accounts.google.co.id/', 'https://talqeeh.id/', 'https://www.talqeeh.id/', 'https://x.supabase.co/auth', 'https://talqeeh.myr.id/', 'https://evilinstagram.com/', 'ngawur', '']) assert.equal(t(u), '', u);
  assert.equal(t('', 'Mozilla/5.0 (iPhone) Instagram 300.0'), 'ig');
  assert.equal(t('', 'Mozilla/5.0 (Linux; Android 14) Chrome/130'), '');
});

test('hitungan Admin: pengunjung, pendaftar baru, dan pembeli per asal', () => {
  const e = (day, event, detail, visitor, member_code = null) => ({ day, event, detail, visitor, member_code });
  const rows = [
    e('2027-01-02', 'visit', '', 'v1'), e('2027-01-02', 'asal', 'wa', 'v1'), e('2027-01-02', 'asal_akun', 'wa', 'v1', 'A'),
    e('2027-01-02', 'visit', '', 'v2'), e('2027-01-02', 'asal', 'wa', 'v2'), e('2027-01-03', 'visit', '', 'v3'), e('2027-01-03', 'visit', 'bank_talkhis', 'v3'),
    e('2027-01-04', 'asal', 'ig', 'v1'), e('2027-01-04', 'asal_akun', 'ig', 'v1', 'A'), e('2027-01-04', 'asal_akun', 'ig', 'v4', 'LAMA'), e('2027-01-04', 'asal_akun', 'ig', 'v5', null),
  ];
  const signups = [{ code: 'A', created_at: '2027-01-02T10:00:00Z' }, { code: 'B', created_at: '2027-01-02T10:00:00Z' }];
  const bayar = [
    { member_code: 'A', amount: 20000, paid_at: '2027-01-03T01:00:00Z' }, { member_code: 'A', amount: 199000, paid_at: '2027-01-05T01:00:00Z' },
    { member_code: 'LAMA', amount: 60000, paid_at: '2027-01-01T01:00:00Z' }, { member_code: 'LAMA', amount: 0, paid_at: '2027-01-05T01:00:00Z' }, { member_code: 'B', amount: 199000, paid_at: '2027-01-05T01:00:00Z' },
    { member_code: 'A', amount: 199000, paid_at: '2027-02-05T01:00:00Z' },
  ];
  assert.deepEqual(asalFunnel(rows, signups, bayar, '2027-01-01', '2027-01-07'), {
    daftar: [{ kode: 'wa', orang: 2, daftar: 1, beli: 1, total: 20000 }, { kode: 'ig', orang: 1, daftar: 0, beli: 1, total: 199000 }], tanpa: 1,
  });
  // Akun yang sudah ada sebelum link-nya dibuka bukan pendaftar dari link itu.
  assert.equal(asalFunnel([e('2027-01-06', 'asal_akun', 'wa', 'v9', 'B')], signups, [], '2027-01-01', '2027-01-07').daftar.length, 0);
  assert.deepEqual(asalFunnel([], [], [], '2027-01-01', '2027-01-07'), { daftar: [], tanpa: 0 });
});

test('server: kode dicatat, halaman bagikan meneruskannya, dan link talkhis menyebut maddahnya', async () => {
  const asli = globalThis.fetch, lama = [process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY], kiriman = [];
  process.env.SUPABASE_URL = 'https://tiruan.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'tiruan';
  const talkhis = { id: 't1', slug: 'ulum-uji', title: 'Talkhis lengkap', maddah: 'Ulum <Hadis>', fakultas: 'syariah', tingkat: 1, topics: 66, price: 20000, body_md: '### a\nx', updated_at: 'x', status: 'published' };
  let mati = false;
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (url.includes('funnel_events')) { kiriman.push(JSON.parse(o.body)[0]); return new Response('', { status: 201 }); }
    if (url.includes('talkhis_bank')) { if (mati) throw new TypeError('fetch failed'); return Response.json(url.includes('ulum-uji') ? [talkhis] : []); }
    return Response.json([]);
  };
  try {
    const { default: handler } = await import('../api/login.js');
    const buka = async (query) => { const res = resTiruan(); await handler({ method: 'GET', query, url: '/api/login', headers: {} }, res); return res; };
    const catat = async (event, detail) => { const res = resTiruan(); await handler({ method: 'POST', query: { action: 'track' }, url: '/api/login?action=track', headers: { 'x-forwarded-for': '10.9.0.1' }, body: { event, detail, visitor: 'abcdefghijkl1234' } }, res); return res.statusCode; };
    assert.equal(await catat('asal', 'wa_syariah1'), 200);
    assert.deepEqual([kiriman[0].event, kiriman[0].detail], ['visit', 'asal__wa_syariah1']);
    for (const buruk of ['', 'a__b', 'x'.repeat(21), 'A', 'a-b']) assert.equal(await catat('asal', buruk), 400, buruk);
    assert.equal(await catat('visit', 'angka1'), 400, 'catatan lain tetap tanpa angka');

    for (const [q, tuju] of [[{ action: 'bonus-page', k: 'main' }, '/?dari=wa#/battle?coba=1'], [{ action: 'bonus-page', k: 'story' }, '/?dari=wa#/gabung?plan=imtihan&story=1'], [{ action: 'piala-page' }, '/?dari=wa#/piala'], [{ action: 'kompetisi-page' }, '/?dari=wa#/kompetisi'], [{ action: 'talkhis-page', s: 'ulum-uji' }, '/?dari=wa#/bank-talkhis/ulum-uji']]) {
      const isi = (await buka({ ...q, dari: 'wa' })).isi;
      assert.ok(isi.includes(`location.replace(${JSON.stringify(tuju)})`), `${q.action} → ${tuju}`);
      assert.ok(isi.includes("sessionStorage.setItem('talqeeh_rujukan'"));
      assert.ok(!(await buka(q)).isi.includes('dari='));
    }
    const h = (await buka({ action: 'talkhis-page', s: 'ulum-uji', dari: '"><script>alert(1)</script>' })).isi;
    assert.ok(h.includes('og:title" content="Talkhis Ulum &lt;Hadis&gt;, Syariah tingkat 1"'));
    assert.ok(h.includes('66 pembahasan, urut sesuai muqarrar.')); assert.ok(!h.includes('alert(1)'));
    for (const s of ['tidak-ada', '"><img>', '']) { const r = await buka({ action: 'talkhis-page', s }); assert.equal(r.statusCode, 200); assert.ok(r.isi.includes('Bank Talkhis Talqeeh') && !r.isi.includes('<img>')); }
    mati = true;
    assert.ok((await buka({ action: 'talkhis-page', s: 'ulum-mati' })).isi.includes('/#/bank-talkhis/ulum-mati'), 'database mati: tetap sampai ke halamannya');
  } finally {
    globalThis.fetch = asli;
    ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].forEach((k, i) => { if (lama[i] === undefined) delete process.env[k]; else process.env[k] = lama[i]; });
  }
});

test('link talkhis lewat server, sebelum penampung umum', () => {
  const r = JSON.parse(baca('vercel.json')).rewrites.map(x => x.source);
  assert.ok(r.indexOf('/bank-talkhis/:s') > -1 && r.indexOf('/bank-talkhis/:s') < r.indexOf('/(.*)'));
  for (const g of ['og-talkhis.jpg', 'og-main.jpg', 'og-story.jpg']) assert.ok(fs.existsSync(new URL(`../public/assets/${g}`, import.meta.url)), g);
});
