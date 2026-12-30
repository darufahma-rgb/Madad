// Jawaban resmi Bank Soal khusus member: server tidak pernah mengirim isinya ke pengunjung atau akun gratis.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { bersihIds, susunJawaban, handleJawaban, jawabanResmi } from '../api/_lib/jawaban-soal.js';
import { statusJawaban, isiJawaban } from '../src/soal-jawaban.js';

process.env.SUPABASE_URL = 'https://db.contoh';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'kunci-tes';

const BARIS = [{ id: 'a1', jawaban: ['الجواب **الأول**', '', null], penjelasan: ['Terjemah: satu', '', ''] }];
const balas = (json, status = 200) => ({ ok: status < 400, status, json: async () => json });
const asli = globalThis.fetch;
let panggilan, anggota, statusDb;

beforeEach(() => {
  panggilan = []; statusDb = 200;
  anggota = { code: 'MSR-1', status: 'active', tier: 'library' };
  globalThis.fetch = async (url) => {
    const u = String(url); panggilan.push(u);
    if (u.includes('/auth/v1/user')) return balas({ id: 'u1', email: 'a@contoh.test' });
    if (u.includes('/members?')) return balas(anggota ? [anggota] : []);
    if (u.includes('/bank_soal?')) return balas(BARIS, statusDb);
    throw new Error(`tak dikenal ${u}`);
  };
});
afterEach(() => { globalThis.fetch = asli; });

const jalankan = async (body, token = 'tok') => {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.kode = c; return this; }, json(d) { this.isi = d; return this; } };
  await handleJawaban({ headers: token ? { authorization: `Bearer ${token}` } : {} }, res, body);
  return res;
};

test('member dapat isi jawaban dan penjelasannya', async () => {
  const r = await jalankan({ ids: ['a1'] });
  assert.equal(r.kode, 200);
  assert.equal(r.isi.member, true);
  assert.equal(r.isi.data.a1.jawaban[0], 'الجواب **الأول**');
  assert.equal(r.isi.data.a1.jawaban[2], '');
  assert.deepEqual(r.isi.ada.a1, [true, false, false]);
  assert.equal(r.headers['Cache-Control'], 'private, no-store');
  assert.ok(panggilan.some(u => u.includes('status=eq.approved')), 'soal yang belum disetujui tidak ikut');
});

test('pengunjung, akun gratis, akun nonaktif, dan akun tanpa member tidak pernah menerima teks jawaban', async () => {
  const kasus = [
    ['pengunjung', () => {}, null, false],
    ['gratis', () => { anggota.tier = 'free'; }, 'tok', true],
    ['nonaktif', () => { anggota.status = 'inactive'; }, 'tok', true],
    ['tanpa member', () => { anggota = null; }, 'tok', true],
  ];
  for (const [nama, siapkan, token, masuk] of kasus) {
    anggota = { code: 'MSR-1', status: 'active', tier: 'library' };
    siapkan();
    const r = await jalankan({ ids: ['a1'] }, token);
    assert.equal(r.kode, 200, nama);
    assert.equal(r.isi.member, false, nama);
    assert.equal(r.isi.masuk, masuk, nama);
    assert.equal('data' in r.isi, false, nama);
    assert.ok(!JSON.stringify(r.isi).includes('الجواب'), nama);
    assert.deepEqual(r.isi.ada.a1, [true, false, false], nama);
  }
});

test('id yang aneh ditolak, tidak masuk ke kueri', async () => {
  assert.deepEqual(bersihIds(['a1', 'a1', 'x),or=(id.gt.0', '', null, 7]), ['a1', '7']);
  assert.equal(bersihIds(Array.from({ length: 80 }, (_, i) => `s${i}`)).length, 30);
  assert.equal((await jalankan({ ids: ['a,b'] })).kode, 400);
  assert.equal((await jalankan({})).kode, 400);
  assert.equal(panggilan.length, 0);
});

test('database gagal: dibilang gagal, bukan "belum ada jawaban"', async () => {
  statusDb = 500;
  const r = await jalankan({ ids: ['a1'] });
  assert.equal(r.kode, 503);
  assert.equal(r.isi.ok, false);
  await assert.rejects(jawabanResmi('a1', 0));
});

test('acuan penilaian: teks bersih per nomor, kosong kalau memang belum ada', async () => {
  assert.equal(await jawabanResmi('a1', 0), 'الجواب الأول');
  assert.equal(await jawabanResmi('a1', 1), '');
  assert.equal(await jawabanResmi('a1', 9), '');
  assert.equal(await jawabanResmi('a1', '0'), '');
  assert.equal(await jawabanResmi('a,b', 0), '');
});

test('status di layar', () => {
  const member = { ok: true, member: true, ...susunJawaban(BARIS, true) };
  const tamu = { ok: true, member: false, ...susunJawaban(BARIS, false) };
  assert.equal(statusJawaban(null, 'a1', 0), 'muat');
  assert.equal(statusJawaban({ gagal: true }, 'a1', 0), 'gagal');
  assert.equal(statusJawaban(member, 'a1', 0), 'ada');
  assert.equal(statusJawaban(tamu, 'a1', 0), 'terkunci');
  assert.equal(statusJawaban(tamu, 'a1', 1), 'kosong');
  assert.equal(statusJawaban(member, 'lain', 0), 'kosong');
  assert.equal(isiJawaban(member, 'a1', 0).penjelasan, 'Terjemah: satu');
  assert.deepEqual(isiJawaban(tamu, 'a1', 0), { jawaban: '', penjelasan: '' });
});

test('halaman tidak lagi meminta kolom jawaban langsung ke database, dan SQL tidak memberikannya', () => {
  const berkas = [...readdirSync('src/pages').map(f => `src/pages/${f}`), ...readdirSync('src').filter(f => /\.jsx?$/.test(f)).map(f => `src/${f}`)].filter(f => /\.jsx?$/.test(f));
  for (const f of berkas) {
    for (const [, kolom] of readFileSync(f, 'utf8').matchAll(/rest\/v1\/bank_soal\?[^`]*?select=([a-z_,]+)/g)) {
      assert.ok(!/jawaban|penjelasan/.test(kolom), `${f}: ${kolom}`);
    }
  }
  for (const f of ['migrations/bank_soal_jawaban_terkunci.sql', 'migrations/security_bank_soal.sql']) {
    const [, kolom] = readFileSync(f, 'utf8').match(/grant select \(([^)]+)\)/);
    assert.ok(!/jawaban|penjelasan|submitter/.test(kolom), f);
  }
  assert.ok(!/ref: q\.ref/.test(readFileSync('api/_lib/ai-partner/soal-pattern.js', 'utf8')), 'Pola Soal tidak membawa jawaban');
});
