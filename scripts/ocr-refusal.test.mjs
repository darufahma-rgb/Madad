import test from 'node:test';
import assert from 'node:assert/strict';
import { isOcrRefusal } from '../api/_lib/ai-partner/quality.js';

test('penolakan model terdeteksi', () => {
  assert.equal(isOcrRefusal('I appreciate your request, but I need to respectfully decline. This appears to be a page from an academic or religious text, and reproducing the entire content verbatim would constitute copying substantial copyrighted material.'), true);
  assert.equal(isOcrRefusal("I'm sorry, but I can't transcribe this page."), true);
  assert.equal(isOcrRefusal('Maaf, saya tidak dapat menyalin halaman ini karena hak cipta.'), true);
});
test('halaman asli tidak ikut terdeteksi', () => {
  const ar = 'وجهه: أنه أو أراد الجمع بين ثنتين لم يضع لم بين الأعداد الثلاثة لا الجمع، بموجبه: أنه لو أراد الجمع بين ثنتين لم يبدل عن ذلك اللفظ المختصر غير المؤدي، وهو مثنى. وثلاث ثلاث، ورباع رباع، فإن التغيير كثيره: {أُولِي أَجْنِحَةٍ مَّثْنَىٰ وَثُلَاثَ وَرُبَاعَ}'.repeat(3);
  assert.equal(isOcrRefusal(ar), false);
  assert.equal(isOcrRefusal('Bab ini membahas hukum jual beli dan syarat-syaratnya menurut empat madzhab.'), false);
  assert.equal(isOcrRefusal(''), false);
});
