// Tracker progres AI: perkiraan waktu & kemajuan (src/ai-progress.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AI_PROGRESS, etaSeconds, estimatePct } from '../src/ai-progress.js';

test('perkiraan detik dibaca dari teks "20–40 detik" (batas atas) atau angka', () => {
  assert.equal(etaSeconds('20–40 detik', 30), 40);
  assert.equal(etaSeconds('10–30 detik', 30), 30);
  assert.equal(etaSeconds(25, 30), 25);
  assert.equal(etaSeconds(undefined, 30), 30);
});

test('kemajuan melambat, naik terus, dan tidak pernah 100 sebelum hasil datang', () => {
  const eta = 40;
  let prev = -1;
  for (const s of [0, 5, 10, 20, 40, 80, 200, 3600]) {
    const p = estimatePct(s, eta);
    assert.ok(p >= prev, `naik di ${s} dtk`);
    assert.ok(p <= 95, `tidak melewati 95 di ${s} dtk`);
    prev = p;
  }
  assert.equal(estimatePct(0, eta), 0);
  assert.ok(estimatePct(eta, eta) > 70 && estimatePct(eta, eta) < 90);
});

test('setiap jenis punya perkiraan & minimal dua tahap', () => {
  for (const [k, v] of Object.entries(AI_PROGRESS)) {
    assert.ok(v.eta > 0, k);
    assert.ok(v.stages.length >= 2, k);
  }
  for (const k of ['summary', 'mindmap', 'flashcards', 'glossary', 'quiz', 'essays', 'grade', 'irab', 'terjemah', 'tasykil', 'chat', 'duktur', 'transcribe', 'report', 'generic']) {
    assert.ok(AI_PROGRESS[k], k);
  }
});
