import assert from 'node:assert/strict';
import test from 'node:test';
import { daysUntil, materialStatus, readStudyProgress, recordTahriri, reviewQueue, tahririSeries } from '../src/study-progress.js';

test('a repeated Tahriri question updates the queue without losing its first score', () => {
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  } });
  globalThis.window = new EventTarget();
  const set = { id: 'chapter', progress: { tahriri_reports: [{ skor: 60 }] } };
  const first = '2026-12-01T11:00:00Z';
  const second = '2026-12-02T12:00:00Z';
  const question = { key: 'm:chapter:0', origin: 'materi', soal_ar: 'ما معنى المفقود؟', ref: 'تعريف' };
  const record = (at, skor, kurang) => recordTahriri('member-a', { at, title: 'Mafqud', setId: set.id,
    questions: [{ answered: true, key: question.key, q: question, skor, kurang }] });
  assert.equal(record(first, 6, ['Syarat']), true);
  record(first, 6, ['Syarat']);
  const initial = tahririSeries(readStudyProgress('member-a').attempts);
  assert.equal(initial[0].length, 1);
  assert.equal(reviewQueue(initial, [set], Date.parse('2026-12-02T10:00:00Z'))[0].ready, false);
  const due = reviewQueue(initial, [set], Date.parse(second));
  assert.equal(due[0].ready, true);
  assert.equal(materialStatus(set, {}, due), 'Perlu diulang');
  record(second, 9, []);
  const updated = tahririSeries(readStudyProgress('member-a').attempts);
  assert.deepEqual(updated[0].map(attempt => attempt.score), [6, 9]);
  assert.deepEqual(reviewQueue(updated, [set]), []);
  assert.equal(materialStatus(set, {}, []), 'Teruji');
  assert.deepEqual(readStudyProgress('member-b').attempts, []);
});

test('coverage uses attempt evidence and handles old materials', () => {
  assert.equal(materialStatus({ id: 'old' }, {}, []), 'Belum mulai');
  assert.equal(materialStatus({ id: 'old' }, { old: '2026-12-01' }, []), 'Dipelajari');
  assert.equal(materialStatus({ id: 'old', quiz_best_score: 0 }, {}, []), 'Teruji');
  assert.equal(materialStatus({ id: 'old', progress: { quiz_wrong: [0] } }, {}, []), 'Perlu diulang');
  assert.equal(daysUntil('2027-01-01', new Date(2026, 11, 31, 23)), 1);
});
