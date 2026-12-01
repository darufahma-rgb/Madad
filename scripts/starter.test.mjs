import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_SAMPLES, pickStarter, starterPlainText } from '../src/starter-content.js';

test('materi contoh: soal, kunci jawaban, dan ringkasan konsisten', () => {
  assert.ok(STARTER_SAMPLES.length >= 1);
  for (const s of STARTER_SAMPLES) {
    assert.ok(s.id && s.title && s.source, s.id);
    assert.ok(s.arabic.length >= 1 && s.summary.length >= 1 && s.quiz.length >= 3, s.id);
    for (const q of s.quiz) {
      assert.ok(q.q && q.why && q.options.length >= 2, q.q);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `kunci jawaban: ${q.q}`);
      assert.equal(new Set(q.options).size, q.options.length, `pilihan kembar: ${q.q}`);
    }
    // Materi yang dikirim ke AI cukup panjang untuk diterima (minimal 50 karakter) dan memuat teks matan.
    const plain = starterPlainText(s);
    assert.ok(plain.length >= 50 && plain.includes(s.arabic[0]));
  }
});

test('materi contoh: matan Al-Ajurrumiyyah memuat tanda isim, fi\'il, dan harf yang ditanyakan', () => {
  const s = pickStarter({});
  const teks = s.arabic.join(' ');
  for (const frasa of ['الكَلامُ', 'اسْمٌ', 'وَفِعْلٌ', 'حَرْفٌ جَاءَ لِمَعْنًى', 'بِقَدْ', 'وَسَوْفَ', 'وَاللامِ', 'دَلِيلُ الاسْمِ']) assert.ok(teks.includes(frasa), frasa);
  assert.equal(pickStarter({ faculty: 'ushuluddin' }).id, s.id);
});
