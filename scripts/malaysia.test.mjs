import './jam-lama.mjs';
// Jalur pelajar Malaysia: tautan talqeeh.id/my, bahasa dari tautan, perkiraan Ringgit, dan caption mitra berbahasa Melayu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { langFromSearch, withoutLang } from '../src/i18n.js';
import { kursWajar, ringgit, bacaKurs } from '../src/kurs.js';
import { myPage } from '../api/_lib/my-page.js';
import { mitraUrl, mitraCaptions, buyerCaption } from '../src/mitra-messages.js';

test('?lang= hanya menerima bahasa yang ada, dan parameter lain tidak hilang', () => {
  assert.equal(langFromSearch('?lang=ms'), 'ms');
  assert.equal(langFromSearch('?kupon=ABC.1&lang=en'), 'en');
  assert.equal(langFromSearch('?lang=zz'), null);
  assert.equal(langFromSearch(''), null);
  assert.equal(withoutLang('?lang=ms'), '');
  assert.equal(withoutLang('?kupon=ABC.1&lang=ms'), '?kupon=ABC.1');
});

test('Ringgit: dibulatkan ke atas, sen hanya untuk harga kecil, kurs aneh ditolak', () => {
  assert.equal(ringgit(20000, 4440.69), 'RM4.60');
  assert.equal(ringgit(199000, 4440.69), 'RM45');
  assert.equal(ringgit(20000, 4000), 'RM5.00');
  assert.equal(ringgit(0, 4000), null);
  assert.equal(ringgit(20000, null), null);
  for (const r of [0, -1, 'x', NaN, 44, 99999]) assert.equal(kursWajar(r), null);
});

test('kurs tersimpan dipakai sehari, sesudahnya dimuat lagi', () => {
  const now = 1_800_000_000_000;
  assert.equal(bacaKurs(JSON.stringify({ rate: 4440, at: now - 3600e3 }), now), 4440);
  assert.equal(bacaKurs(JSON.stringify({ rate: 4440, at: now - 25 * 3600e3 }), now), null);
  assert.equal(bacaKurs('rusak', now), null);
  assert.equal(bacaKurs(null, now), null);
});

test('talqeeh.id/my: tanpa kode ke halaman depan Melayu, dengan kode membawa ref dan harga mitra', () => {
  assert.equal(myPage().target, '/?lang=ms');
  const m = myPage({ affiliate: { slug: 'aina', name: 'Aina' }, base: 199000, discount: 54000 });
  assert.equal(m.target, '/?lang=ms#/gabung?ref=aina');
  assert.match(m.title, /daripada Aina/);
  assert.match(m.title, /Rp145\.000/);
  assert.match(m.desc, /Jimat Rp54\.000/);
  const c = myPage({ affiliate: { slug: 'kpmjb-ali', name: 'Ali' }, discount: 54000, coba: true });
  assert.equal(c.target, '/?lang=ms#/mulai?ref=kpmjb-ali');
  assert.doesNotMatch(c.title + c.desc, /Rp/);
  assert.ok(fs.existsSync(new URL('../public/assets/og-my.jpg', import.meta.url)), 'gambar pratinjau ada');
});

test('vercel.json: /my dilayani sebelum rute umum', () => {
  const { rewrites } = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const i = rewrites.findIndex(r => r.source === '/my'), j = rewrites.findIndex(r => r.source === '/my/:s'), umum = rewrites.findIndex(r => r.source === '/(.*)');
  assert.ok(i >= 0 && j >= 0 && i < umum && j < umum);
});

test('caption mitra Melayu: tautan /my di baris sendiri, harga jelas, tanpa kata khas Indonesia', () => {
  const url = mitraUrl('https://talqeeh.id', 'aina', 'ms');
  assert.equal(url, 'https://talqeeh.id/my/aina');
  assert.equal(mitraUrl('https://talqeeh.id', 'aina'), 'https://talqeeh.id/ajak/aina');
  const semua = [...mitraCaptions({ url, discount: 54000, lang: 'ms' }).map(c => c.text), buyerCaption({ url, discount: 54000, lang: 'ms' })];
  assert.equal(semua.length, 4);
  for (const x of semua) {
    assert.ok(x.split('\n').includes(url));
    assert.match(x, /Rp145\.000 \(harga biasa Rp199\.000\)/);
    assert.doesNotMatch(x, /\b(gratis|diktat|kita sendiri|unduh|bisa|Masisir)\b/i);
  }
  assert.doesNotMatch(mitraCaptions({ url, lang: 'ms' })[0].text, /Rp/);
});

test('halaman beli versi Melayu tidak lagi menyebut Masisir', () => {
  const s = fs.readFileSync(new URL('../src/i18n/gabung.js', import.meta.url), 'utf8');
  const ms = s.slice(s.indexOf("addDict('ms'"), s.indexOf("addDict('en'"));
  for (const [, , v] of ms.matchAll(/"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) assert.doesNotMatch(v, /Masisir/);
});
