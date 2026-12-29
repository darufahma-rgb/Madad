// "Buat 5 soal baru" di Latihan Tahriri: soal menambah, tidak mengulang, dan nilai lama tidak hilang.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sameQuestion, freshEssays, appendEssays, avoidEssaysNote, keepAttempts } from '../api/_lib/ai-partner/essays.js';
import { MAX_ESSAYS } from '../src/tahriri-utils.js';

const q = (soal_ar) => ({ soal_ar, poin: ['x'] });

test('soal yang sama dengan harakat atau tanda baca berbeda dikenali; istilah berbeda tetap soal lain', () => {
  assert.ok(sameQuestion('عَرِّفْ الإِجْمَاعَ لُغَةً وَاصْطِلَاحًا', 'عرف الاجماع لغة واصطلاحا؟'));
  assert.ok(!sameQuestion('عرف الإجماع لغة واصطلاحا', 'عرف القياس لغة واصطلاحا'));
  assert.ok(!sameQuestion('اذكر شروط المفتي مع الدليل', 'اذكر شروط المجتهد مع الدليل'));
  assert.ok(!sameQuestion('', ''));
});

test('soal baru ditambahkan di belakang tanpa mengubah nomor soal lama, dan duplikatnya dibuang', () => {
  const old = [q('عَرِّفْ الإِجْمَاعَ لُغَةً وَاصْطِلَاحًا'), q('بيّن أركان القياس')];
  const add = [q('عرف الإجماع لغة واصطلاحا'), q('قارن بين القياس والاستحسان'), q('قَارِنْ بَيْنَ القِيَاسِ وَالاِسْتِحْسَانِ'), q('علل حجية الإجماع')];
  assert.equal(freshEssays(old, add).length, 2);
  const all = appendEssays(old, add);
  assert.deepEqual(all.slice(0, 2), old);
  assert.equal(all.length, 4);
  assert.equal(appendEssays(old, [q('بَيِّنْ أَرْكَانَ القِيَاسِ')]).length, 2);
});

test('jumlah soal berhenti di batas', () => {
  const old = Array.from({ length: MAX_ESSAYS - 1 }, (_, i) => q(`سؤال رقم ${i}`));
  assert.equal(appendEssays(old, [q('عرف الإجماع'), q('بين أركان القياس')]).length, MAX_ESSAYS);
});

test('daftar soal lama masuk ke prompt; tanpa soal lama prompt tidak berubah', () => {
  assert.equal(avoidEssaysNote([]), '');
  assert.equal(avoidEssaysNote(null), '');
  const note = avoidEssaysNote([q('عرف الإجماع'), q('بين\nأركان القياس')]);
  assert.match(note, /1\. عرف الإجماع\n2\. بين أركان القياس/);
  assert.match(note, /jangan diulang/);
});

test('nilai: yang terbaru utuh, soal lama tetap punya nilai terbaik dan terakhirnya', () => {
  const list = [
    { index: 0, skor: 9, answer: 'a' }, { index: 0, skor: 5, answer: 'b' }, { index: 0, skor: 6, answer: 'c' },
    ...Array.from({ length: 30 }, (_, i) => ({ index: i + 1, skor: 7, answer: 'd' })),
  ];
  const kept = keepAttempts(list, 30);
  const zero = kept.filter(a => a.index === 0);
  assert.deepEqual(zero.map(a => a.skor), [9, 6]);
  assert.ok(zero.every(a => a.answer === ''));
  assert.equal(kept.filter(a => a.answer === 'd').length, 30);
  assert.deepEqual(keepAttempts(list.slice(0, 3), 30), list.slice(0, 3));
  assert.deepEqual(keepAttempts(null, 30), []);
});
