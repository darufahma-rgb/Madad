// Baca halaman scan paralel (src/ocr-pool.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPagesParallel, ocrEstimateSeconds, ocrEstimateText, isTransientOcrError } from '../src/ocr-pool.js';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ok = (n) => ({ ok: true, teks: `teks ${n}` });

test('beberapa halaman dibaca bersamaan, hasil tetap lengkap dan urut menurut nomor halaman', async () => {
  let inflight = 0, peak = 0;
  const r = await readPagesParallel({
    pages: [1, 2, 3, 4, 5, 6, 7, 8], concurrency: 3,
    readPage: async (n) => { inflight++; peak = Math.max(peak, inflight); await sleep(n % 2 ? 15 : 5); inflight--; return ok(n); },
  });
  assert.equal(peak, 3);
  assert.deepEqual(Object.keys(r.texts).map(Number).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(r.pending, []);
  assert.equal(r.failed, null);
});

test('lebih cepat daripada satu per satu (±3x dengan 3 sekaligus)', async () => {
  const run = async (concurrency) => {
    const t = Date.now();
    await readPagesParallel({ pages: Array.from({ length: 9 }, (_, i) => i + 1), concurrency, readPage: async (n) => { await sleep(30); return ok(n); } });
    return Date.now() - t;
  };
  const one = await run(1), three = await run(3);
  assert.ok(three < one * 0.6, `1: ${one}ms, 3: ${three}ms`);
});

test('jatah habis menghentikan halaman berikutnya; yang sudah terbaca tetap dipakai, sisanya pending', async () => {
  const r = await readPagesParallel({
    pages: [1, 2, 3, 4, 5, 6], concurrency: 2,
    readPage: async (n) => { await sleep(5); return n === 3 ? { ok: false, error: 'Jatah baca habis', upgrade: true } : ok(n); },
  });
  assert.ok(r.failed && r.failed.n === 3 && r.failed.upgrade);
  assert.ok(r.texts[1] && r.texts[2]);
  assert.ok(r.pending.includes(3) && r.pending.includes(6));
  assert.ok(!r.pending.includes(1));
});

test('halaman kosong dilewati tanpa menghentikan yang lain', async () => {
  const r = await readPagesParallel({ pages: [1, 2, 3, 4], readPage: async (n) => (n === 2 ? { ok: false, empty: true } : ok(n)) });
  assert.deepEqual(r.blank, [2]);
  assert.deepEqual(r.pending, []);
  assert.deepEqual(Object.keys(r.texts).map(Number).sort(), [1, 3, 4]);
});

test('kegagalan sesaat diulang otomatis, lalu berhasil', async () => {
  const tries = {};
  const r = await readPagesParallel({
    pages: [1, 2], retryDelay: 1,
    readPage: async (n) => { tries[n] = (tries[n] || 0) + 1; return n === 2 && tries[n] < 3 ? { ok: false, error: 'AI sedang sibuk. Coba lagi sebentar.' } : ok(n); },
  });
  assert.equal(tries[2], 3);
  assert.deepEqual(r.pending, []);
});

test('gagal biasa yang tidak menghentikan (shouldStop false) masuk skipped dan pending', async () => {
  const r = await readPagesParallel({
    pages: [1, 2, 3], retries: 0,
    shouldStop: (d) => !!d.upgrade,
    readPage: async (n) => (n === 2 ? { ok: false, error: 'Halaman rusak' } : ok(n)),
  });
  assert.equal(r.failed, null);
  assert.deepEqual(r.skipped.map(s => s.n), [2]);
  assert.deepEqual(r.pending, [2]);
});

test('dibatalkan: tidak memulai halaman baru, yang sudah terbaca tetap', async () => {
  let cancel = false;
  const r = await readPagesParallel({
    pages: [1, 2, 3, 4, 5, 6], concurrency: 2, shouldCancel: () => cancel,
    readPage: async (n) => { await sleep(5); if (n === 2) cancel = true; return ok(n); },
  });
  assert.equal(r.cancelled, true);
  assert.ok(r.pending.length > 0 && r.texts[1]);
});

test('perkiraan waktu dan deteksi kegagalan sesaat', () => {
  assert.equal(ocrEstimateSeconds(9, 3), 60);
  assert.equal(ocrEstimateText(3), '±20 detik');
  assert.equal(ocrEstimateText(100), '±11 menit');
  assert.ok(isTransientOcrError({ ok: false, error: 'AI sedang sibuk. Coba lagi sebentar.' }));
  assert.ok(!isTransientOcrError({ ok: false, error: 'Jatah habis', upgrade: true }));
  assert.ok(!isTransientOcrError({ ok: false, empty: true, error: 'kosong' }));
});
