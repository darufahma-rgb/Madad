import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanQuiz, cleanFlashcards } from '../api/_lib/ai-partner/sanitize.js';
import { PROMPTS } from '../api/_lib/ai-partner/prompts.js';

const base = { question: 'a', options: ['1', '2', '3', '4'], answer: 0, explanation: 'x' };

test('kuis & flashcard menyimpan kutipan sumber tanpa tanda kutip', () => {
  assert.equal(cleanQuiz([{ ...base, source: '“الكلام هو اللفظ المركب المفيد” bagian' }])[0].source, 'الكلام هو اللفظ المركب المفيد bagian');
  assert.equal(cleanFlashcards([{ q: 'a', a: 'b', source: 'kalimat dari "materi" yang cukup' }])[0].source, 'kalimat dari materi yang cukup');
});

test('sumber kosong, terlalu pendek, atau bukan teks diabaikan (soal tetap dipakai)', () => {
  for (const source of [undefined, '', 'pendek', 42, null]) {
    const [q] = cleanQuiz([{ ...base, source }]);
    assert.ok(q && !('source' in q));
  }
});

test('prompt kuis dan flashcard meminta kutipan persis dari materi', () => {
  assert.match(PROMPTS.quiz, /"source":"\.\.\."/);
  assert.match(PROMPTS.flashcards, /"source":"\.\.\."/);
  assert.match(PROMPTS.quiz, /DISALIN PERSIS/);
});
