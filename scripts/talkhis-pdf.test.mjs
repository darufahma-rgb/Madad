import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
process.env.SUPABASE_URL = 'https://uji.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'kunci-uji';
const { pdfPath, pdfName, pdfLink, PDF_BUCKET } = await import('../api/_lib/talkhis-pdf.js');
const { dokTalkhis } = await import('../src/talkhis-unduh.js');
const { default: login } = await import('../api/login.js');
const { clearRowCache } = await import('../api/_lib/talkhis-bank.js');

const ROW = { id: '11111111-1111-4111-8111-111111111111', slug: 'nahwu-uji', title: 'Talkhis lengkap', maddah: 'Nahwu: 1/2', fakultas: 'lughah', tingkat: 1, kitab: null, tahun: null, fashl: null, halaman: null, topics: 1, price: 0, updated_at: 'a', body_md: '## ﴿ باب ﴾\n### مبحث\nنص', bagan_md: '## باب\nنص' };
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

test('nama berkas berganti kalau isi atau judul berubah, tidak kalau hanya harganya', () => {
  const p = pdfPath(ROW);
  assert.match(p, /^nahwu-uji\/lengkap-[0-9a-f]{16}\.pdf$/);
  assert.equal(pdfPath({ ...ROW, price: 20000, updated_at: 'b' }), p);
  assert.notEqual(pdfPath({ ...ROW, body_md: `${ROW.body_md}!` }), p);
  assert.notEqual(pdfPath({ ...ROW, maddah: 'Sharaf' }), p);
  assert.match(pdfPath(ROW, true), /^nahwu-uji\/bagan-/);
  assert.equal(pdfPath({ ...ROW, tahun: undefined }), p);
  assert.equal(pdfName(ROW), 'Talkhis Nahwu 1 2 - Talqeeh.pdf');
  assert.equal(pdfName(ROW, true), 'Talkhis Nahwu 1 2 (bagan) - Talqeeh.pdf');
});

test('tautan unduh: bertanda tangan & sebagai lampiran; null kalau PDF belum ada', async t => {
  const minta = [];
  t.mock.method(globalThis, 'fetch', async (u, o) => { minta.push([u, JSON.parse(o.body)]); return json({ signedURL: `/object/sign/${PDF_BUCKET}/x.pdf?token=abc` }); });
  const url = new URL(await pdfLink(ROW));
  assert.equal(url.searchParams.get('download'), 'Talkhis Nahwu 1 2 - Talqeeh.pdf');
  assert.equal(url.searchParams.get('token'), 'abc');
  assert.deepEqual(minta, [[`https://uji.supabase.co/storage/v1/object/sign/${PDF_BUCKET}/${pdfPath(ROW)}`, { expiresIn: 300 }]]);
  assert.equal(await pdfLink({ ...ROW, bagan_md: null }, true), null);
  assert.equal(minta.length, 1);
  t.mock.method(globalThis, 'fetch', async () => json({ error: 'not_found' }, 400));
  assert.equal(await pdfLink(ROW), null);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('mati'); });
  assert.equal(await pdfLink(ROW), null);
});

test('yang belum masuk atau belum membeli tidak mendapat tautan PDF', async t => {
  let tanda = 0;
  const panggil = async (row, headers) => {
    clearRowCache();
    t.mock.method(globalThis, 'fetch', async (u) => {
      u = String(u);
      if (u.includes('/storage/v1/object/sign/')) { tanda++; return json({ signedURL: '/object/sign/x?token=abc' }); }
      if (u.includes('/auth/v1/user')) return json({ id: '22222222-2222-4222-8222-222222222222', email: 'uji@contoh.test', user_metadata: {} });
      return json(u.includes('talkhis_bank?') ? [row] : []);
    });
    let status, isi;
    const res = { setHeader() {}, status(s) { status = s; return res; }, json(b) { isi = b; return res; }, end() {} };
    await login(Object.assign(Readable.from([JSON.stringify({ op: 'pdf', slug: row.slug })]), { method: 'POST', query: { action: 'talkhis-bank' }, headers }), res);
    return [status, isi];
  };
  const masuk = { authorization: 'Bearer uji' };
  assert.deepEqual(await panggil(ROW, {}), [403, { ok: false, status: 'login' }]);
  assert.deepEqual(await panggil({ ...ROW, price: 20000 }, masuk), [403, { ok: false, status: 'buy' }]);
  assert.equal(tanda, 0);
  const [status, isi] = await panggil(ROW, masuk);
  assert.equal(status, 200);
  assert.match(isi.url, /token=abc&download=/);
});

test('halaman untuk PDF: tanpa kotak cetak otomatis, isinya sama dengan halaman cetak', () => {
  for (const [md, bagan] of [[ROW.body_md, false], [ROW.bagan_md, true]]) {
    const cetak = dokTalkhis(ROW, md, { bagan }), pdf = dokTalkhis(ROW, md, { bagan, cetak: false });
    assert.match(cetak, /print\(\)/);
    assert.doesNotMatch(pdf, /print\(\)/);
    assert.equal(pdf.match(/<body[\s\S]*?<script|<body[\s\S]*/)[0].slice(0, 400), cetak.match(/<body[\s\S]*?<script|<body[\s\S]*/)[0].slice(0, 400));
  }
});

test('halaman Bank Talkhis tidak lagi mengaku sudah diunduh', () => {
  const s = readFileSync(new URL('../src/pages/bank-talkhis.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(s, /Sudah diunduh/);
  assert.match(s, /op: 'pdf'/);
});
