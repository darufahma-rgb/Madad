import test from 'node:test';
import assert from 'node:assert/strict';
import { previewOf, tocOf, topicCount, validateEntry, slugify, getPublished, adminTalkhisBank } from '../api/_lib/talkhis-bank.js';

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
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (u, init = {}) => { seen.push([String(u), init.method || 'GET']); return new Response(JSON.stringify(rows)); });
  return seen;
};

test('pengunjung mendapat cuplikan, akun yang masuk mendapat isi lengkap; draf tidak bisa dibaca', async t => {
  const seen = mockDb(t, [{ slug: 'tafsir-1', title: 'Bagian 1', maddah: 'Tafsir', topics: 3, body_md: MD }]);
  const guest = await getPublished('tafsir-1');
  assert.equal(guest.locked, true);
  assert.ok(!guest.md.includes('مسألة ثالثة'));
  assert.equal(guest.toc.filter(h => h.level === 3).length, 3);
  const member = await getPublished('tafsir-1', { full: true });
  assert.equal(member.locked, false);
  assert.equal(member.md, MD);
  assert.ok(seen.every(([u]) => u.includes('status=eq.published')));
});

test('tabel belum dibuat: halaman publik kosong, admin diberi tahu', async t => {
  process.env.SUPABASE_URL = 'https://db.invalid';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
  t.mock.method(globalThis, 'fetch', async () => new Response('{"code":"PGRST205"}', { status: 404 }));
  assert.equal((await getPublished('apa-saja')).status, 'not_found');
  assert.equal((await adminTalkhisBank({ op: 'list' })).available, false);
});
