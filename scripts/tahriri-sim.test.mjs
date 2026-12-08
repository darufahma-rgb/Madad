// Simulasi tahriri: pemilihan soal, paralel terbatas, dan pembersih laporan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickQuestions, runLimited } from '../src/tahriri-utils.js';
import { cleanTahririReport, tahririTaqdir } from '../api/_lib/ai-partner/sanitize.js';

const essays = Array.from({ length: 8 }, (_, i) => ({ soal_ar: `س${i}` }));

test('soal yang belum pernah dikerjakan dan nilainya rendah diutamakan, tanpa duplikat', () => {
  const attempts = [{ index: 0, skor: 9 }, { index: 1, skor: 4 }, { index: 2, skor: 8 }, { index: 3, skor: 6 }];
  for (let k = 0; k < 20; k++) {
    const picked = pickQuestions(essays, attempts, 3);
    assert.equal(new Set(picked).size, 3);
    for (const i of picked) assert.ok(i >= 4, `soal ${i} sudah bernilai bagus padahal ada yang belum dikerjakan`);
  }
  const five = pickQuestions(essays, attempts, 5);
  assert.ok(five.includes(1), 'nilai terendah (4) ikut terpilih setelah yang belum dikerjakan habis');
  assert.equal(pickQuestions(essays.slice(0, 2), [], 5).length, 2);
});

test('runLimited: paling banyak 3 sekaligus, hasil sesuai urutan masukan', async () => {
  let inflight = 0, peak = 0;
  const out = await runLimited([1, 2, 3, 4, 5, 6, 7], 3, async (n) => { inflight++; peak = Math.max(peak, inflight); await new Promise(r => setTimeout(r, 10 * (8 - n))); inflight--; return n * 2; });
  assert.equal(peak, 3);
  assert.deepEqual(out, [2, 4, 6, 8, 10, 12, 14]);
});

test('predikat Azhar dari skor', () => {
  assert.equal(tahririTaqdir(90), 'ممتاز');
  assert.equal(tahririTaqdir(75), 'جيد جدا');
  assert.equal(tahririTaqdir(65), 'جيد');
  assert.equal(tahririTaqdir(50), 'مقبول');
  assert.equal(tahririTaqdir(49), 'ضعيف');
});

test('laporan tahriri: aspek dibatasi 0–10, daftar dipangkas, data rusak ditolak', () => {
  const r = cleanTahririReport({ aspek: { isi: 14, istilah: -2, dalil: '7', sistematika: 6.4 }, ringkasan: 'ok', kekuatan: ['a', 'b', 'c', 'd', 'e', 'f'], saran: ['x', 3] });
  assert.deepEqual(r.aspek, { isi: 10, istilah: 0, dalil: 7, sistematika: 6, bahasa_arab: 0 });
  assert.equal(r.kekuatan.length, 4);
  assert.deepEqual(r.saran, ['x']);
  assert.equal(r.pola, '');
  assert.equal(cleanTahririReport(null), null);
  assert.equal(cleanTahririReport([1]), null);
});

test('terjemah talkhis: prompt memuat aturan format yang menjaga keterbacaan, dan versi format tercatat', async () => {
  const { TRANSLATE_PROMPT, TRANSLATE_FMT } = await import('../api/_lib/ai-partner/talkhis.js');
  assert.equal(TRANSLATE_FMT, 2);
  for (const rule of ['JANGAN huruf kapital semua', 'HANYA terjemah Indonesia', 'Definisi, Masalah-masalah', '**Jumhur:**', 'tanpa pengantar']) {
    assert.ok(TRANSLATE_PROMPT.includes(rule), rule);
  }
});
