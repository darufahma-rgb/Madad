// Rating kepuasan dan aspirasi pengguna (api/_lib/ratings.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ratingStatus, submitRating, ringkasRating, adminRatings, ASPIRASI_MAX, KIRIM_MAKS } from '../api/_lib/ratings.js';

process.env.SUPABASE_URL = 'http://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const aktif = { code: 'TQ1', status: 'active' };
const pakai = async (jawab, fn) => {
  const real = globalThis.fetch, calls = [];
  globalThis.fetch = async (u, o = {}) => { calls.push([decodeURIComponent(String(u)), o]); const [status, body] = jawab(String(u), o); return { ok: status < 400, status, json: async () => body }; };
  try { return await fn(calls); } finally { globalThis.fetch = real; }
};
const NOW = Date.parse('2026-12-20T00:00:00Z');

test('pop-up hanya untuk akun aktif berumur minimal 2 hari yang belum mengisi', async () => {
  const status = (isi, dibuat) => pakai(u => [200, u.includes('/members?') ? [{ created_at: dibuat }] : isi], () => ratingStatus(aktif, NOW));
  assert.equal((await status([], '2026-12-10T00:00:00Z')).show, true);
  assert.equal((await status([], '2026-12-19T00:00:00Z')).show, false);
  assert.deepEqual(await status([{ id: 1 }], '2026-12-10T00:00:00Z'), { ok: true, show: false, done: true });
  assert.equal((await ratingStatus({ code: 'TQ1', status: 'inactive' }, NOW)).show, false);
});

test('tabel belum dibuat: pop-up diam, pengiriman memberi pesan, admin diberi petunjuk', async () => {
  await pakai(() => [404, {}], async () => {
    assert.equal((await ratingStatus(aktif, NOW)).show, false);
    assert.match((await submitRating(aktif, { rating: 5 })).error, /belum dibuka/);
    assert.deepEqual(await adminRatings(), { ready: false });
  });
});

test('gangguan server tidak dianggap sebagai tabel yang belum dibuat', async () => {
  await pakai(() => [503, {}], () => assert.rejects(adminRatings(), /503/));
});

test('kirim: bintang wajib 1-5 bulat, aspirasi boleh kosong dan dipotong', async () => {
  await pakai(() => [201, null], async (calls) => {
    for (const rating of [0, 6, 2.5, null, undefined, 'x']) assert.equal((await submitRating(aktif, { rating })).ok, false);
    assert.equal((await submitRating(null, { rating: 5 })).ok, false);
    assert.equal(calls.length, 0);
    assert.equal((await submitRating(aktif, { rating: 4, aspirasi: '   ' })).ok, true);
    assert.equal((await submitRating(aktif, { rating: 5, aspirasi: 'a'.repeat(ASPIRASI_MAX + 50) })).ok, true);
    const kirim = calls.filter(([, o]) => o.method === 'POST');
    assert.deepEqual(JSON.parse(kirim[0][1].body), { member_code: 'TQ1', rating: 4, aspirasi: null });
    assert.equal(JSON.parse(kirim[1][1].body).aspirasi.length, ASPIRASI_MAX);
  });
});

test('satu akun dibatasi per hari, dan gangguan saat menghitung tidak menghalangi', async () => {
  const coba = (status, jumlah) => pakai((u, o) => (o.method === 'POST' ? [201, null] : [status, Array.from({ length: jumlah }, (_, id) => ({ id }))]), async (calls) => {
    const r = await submitRating(aktif, { rating: 5 }, NOW);
    return [r.ok, calls.some(([, o]) => o.method === 'POST'), calls[0][0]];
  });
  const penuh = await coba(200, KIRIM_MAKS);
  assert.deepEqual(penuh.slice(0, 2), [false, false]);
  assert.match(penuh[2], /member_code=eq\.TQ1&created_at=gte\.2026-12-19T00:00:00/);
  assert.deepEqual((await coba(200, KIRIM_MAKS - 1)).slice(0, 2), [true, true]);
  assert.deepEqual((await coba(503, 0)).slice(0, 2), [true, true]);
});

test('ringkasan memakai jawaban terbaru tiap orang', () => {
  const r = ringkasRating([{ member_code: 'A', rating: 5 }, { member_code: 'B', rating: 2 }, { member_code: 'A', rating: 1 }]);
  assert.deepEqual(r, { orang: 2, rata: 3.5, puas: 0.5, sebaran: { 1: 0, 2: 1, 3: 0, 4: 0, 5: 1 } });
  assert.equal(ringkasRating([]).rata, null);
});

test('admin: melewati batas 1000 baris, saringan diteruskan, nama digabung', async () => {
  await pakai((u) => {
    if (u.includes('/members?')) return [200, [{ code: 'A', name: 'Ali', email: 'a@x.id' }]];
    if (u.includes('select=id,')) return [200, [{ id: 9, created_at: 'x', member_code: 'A', rating: 2, aspirasi: 'Tambah kitab' }]];
    return [200, u.includes('offset=0') ? Array.from({ length: 1000 }, (_, i) => ({ member_code: `M${i}`, rating: 5 })) : [{ member_code: 'Z', rating: 5 }]];
  }, async (calls) => {
    const d = await adminRatings({ bintang: 2, aspirasi: true });
    assert.equal(d.ringkas.orang, 1001);
    assert.deepEqual([d.list[0].name, d.list[0].aspirasi], ['Ali', 'Tambah kitab']);
    assert.ok(calls.some(([u]) => u.includes('&rating=eq.2&aspirasi=not.is.null')));
  });
});
