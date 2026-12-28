// Soal benar/salah di Arena Imtihan: dibersihkan jadi dua pilihan tetap (✓ صواب, ✗ خطأ), tidak ikut diacak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBattleQuiz, TF_OPTIONS } from '../api/_lib/ai-partner/battle-quiz.js';

const mcq = (i) => ({
  level: 1 + (i % 4),
  question: `ما تعريف المصطلح رقم ${i}؟`,
  options: [{ ar: `جواب أ ${i}`, id: 'a' }, { ar: `جواب ب ${i}`, id: 'b' }, { ar: `جواب ج ${i}`, id: 'c' }, { ar: `جواب د ${i}`, id: 'd' }],
  answer: 2,
  explanation: 'x',
});

test('soal tf jadi dua pilihan tetap dengan kunci yang benar', () => {
  const raw = {
    maddah: 'Fiqh',
    quiz: [
      ...Array.from({ length: 6 }, (_, i) => mcq(i)),
      { type: 'tf', level: 2, statement: '١- اتفق الفقهاء على نجاسة جلد الميتة بعد الدباغ ( )', answer: false, examTip: 'اتفق الفقهاء على نجاسته قبل الدباغ' },
      { type: 'tf', level: 1, statement: 'النية شرط لصحة الوضوء عند الجمهور', answer: true, examTip: 'لأنها عبادة' },
      { type: 'tf', level: 3, statement: 'kosong', answer: 'false' },
    ],
  };
  const out = cleanBattleQuiz(raw);
  const tf = out.quiz.filter(q => q.type === 'tf');
  assert.equal(tf.length, 2);
  assert.deepEqual(tf[0].options, TF_OPTIONS);
  assert.equal(tf[0].answer, 1);
  assert.equal(tf[0].question, 'اتفق الفقهاء على نجاسة جلد الميتة بعد الدباغ');
  assert.match(tf[0].examTip, /^Tashwib: /);
  assert.equal(tf[1].answer, 0);
  assert.match(tf[1].examTip, /^Alasan benar: /);
  // Urutan soal tetap; soal pilihan ganda tetap 4 opsi dan kuncinya ikut opsi yang sama setelah diacak.
  assert.equal(out.quiz[6].type, 'tf');
  for (const q of out.quiz.filter(x => x.type !== 'tf')) {
    assert.equal(q.options.length, 4);
    assert.match(q.options[q.answer], /^جواب ج/);
  }
});

test('nomor bab ikut ringkasan yang tersisa, dan yang tidak cocok dikosongkan', () => {
  const quiz = Array.from({ length: 8 }, (_, i) => ({ ...mcq(i), bab: [1, 2, 3, 9, undefined, '3', 1, 3][i] }));
  const out = cleanBattleQuiz({ summary: [{ heading: 'A', body: 'a' }, { heading: '', body: 'rusak' }, { heading: 'C', body: 'c' }], quiz });
  assert.equal(out.summary.length, 2); assert.ok(!('asal' in out.summary[0]));
  assert.deepEqual(out.quiz.map(q => q.bab), [1, undefined, 2, undefined, undefined, 2, 1, 2]);
});
