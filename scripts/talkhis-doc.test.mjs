// Markdown talkhis → HTML, halaman PDF, dan teks biasa (src/talkhis-doc.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { talkhisHtml, talkhisDocHtml, plainText, bacaKiri } from '../src/talkhis-doc.js';
import { baganDocHtml } from '../src/bagan-doc.js';
import { modelKitab } from '../src/talkhis-cetak.js';

// Semua tag yang dibuka harus ditutup dengan urutan yang benar.
const balanced = (html) => {
  const stack = [];
  for (const [, close, tag] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/g)) {
    if (tag === 'br') continue;
    if (!close) stack.push(tag);
    else assert.equal(stack.pop(), tag, html);
  }
  assert.equal(stack.length, 0, html);
};

test('poin bertingkat sampai tiga tingkat', () => {
  const html = talkhisHtml('1. **أ:** x\n   - ب\n      - ج\n      - د\n   - هـ\n2. و');
  balanced(html);
  assert.equal(html, '<ol class="tk-list"><li><b>أ:</b> x<ul class="tk-sub"><li>ب<ul class="tk-sub tk-sub2"><li>ج</li><li>د</li></ul></li><li>هـ</li></ul></li><li>و</li></ol>');
});

test('khilaf gaya lama (nomor lalu poin rajih, indentasi 2 spasi) tetap dua tingkat', () => {
  const html = talkhisHtml('- **اختلفوا:**\n  1. الحنفية\n  2. الجمهور\n  - **الراجح:** كذا\n- بعده');
  balanced(html);
  assert.equal(html, '<ul class="tk-list"><li><b>اختلفوا:</b><ol class="tk-sub"><li>الحنفية</li><li>الجمهور</li></ol><ul class="tk-sub"><li><b>الراجح:</b> كذا</li></ul></li><li>بعده</li></ul>');
});

test('nomor berlanjut walau terpotong nash atau paragraf', () => {
  const html = talkhisHtml('1. أ\n\nفقرة\n\n٢. ب');
  balanced(html);
  assert.match(html, /<ol class="tk-list" start="2"><li>ب/);
});

test('tabel: judul kolom, kolom pertama tebal, sel kurang/lebih dirapikan, isi di-escape', () => {
  const html = talkhisHtml('1. قبل\n| وجه | القاعدة | الضابط |\n|---|:--|--:|\n| **الشمول** | عام<br>كلي | <script> |\n| ناقص | واحد |\nبعد');
  balanced(html);
  assert.equal((html.match(/<tr>/g) || []).length, 3);
  assert.match(html, /<thead><tr><th class="tk-th">وجه<\/th>/);
  assert.match(html, /عام<br>كلي/);
  assert.ok(!html.includes('<script>'));
  assert.match(html, /<td class="tk-td">واحد<\/td><td class="tk-td"><\/td><\/tr>/);
  assert.match(html, /<\/table><\/div><p>بعد<\/p>/);
  // Sedang mengalir: baris tabel yang belum utuh tidak merusak halaman.
  balanced(talkhisHtml('#### أولا\n| وجه | القا'));
});

test('teks biasa: tabel tanpa baris pemisah', () => {
  assert.equal(plainText('| أ | ب |\n|---|---|\n| **ج** | د |'), 'أ | ب\nج | د');
});

test('PDF ringkas tanpa halaman sampul dan bernomor halaman; klasik tidak berubah', () => {
  const md = '## ﴿ باب ﴾\n\n### عنوان\n\n#### أولا: التعريف\n\n- نقطة';
  const compact = talkhisDocHtml('مادة', md, { layout: 'ringkas' });
  const classic = talkhisDocHtml('مادة', md, {});
  assert.match(compact, /counter\(page\)/);
  assert.ok(!compact.includes('page-break-after: always'));
  assert.match(classic, /page-break-after: always/);
  assert.match(classic, /class="orn"/);
});

test('talkhis berbahasa Inggris dicetak dari kiri ke kanan, talkhis Arab tetap kanan ke kiri', () => {
  const en = '## Grammar\n### Articles\n#### The (p. 48–50)\n- **the:** أداة التعريف\n| Word | المعنى |\n|---|---|\n| book | كتاب |\n#### What to expect in the exam\n1. a → b';
  const ar = '## ﴿ بَابٌ ﴾\n### عُنْوَانٌ\n#### أَوَّلًا (ص ٢)\n- English';
  assert.equal(bacaKiri(en), true); assert.equal(bacaKiri(ar), false); assert.equal(bacaKiri(''), false);
  const item = { slug: 'bahasa-inggris-syariah', maddah: 'Bahasa Inggris', tingkat: 1 };
  const a = talkhisDocHtml('x', en, { layout: 'ringkas', color: false, ...modelKitab(item, en) });
  assert.match(a, /<html lang="en" dir="ltr">/); assert.match(a, /<h2 class="tk-bab">Grammar<\/h2>/); assert.match(a, /Contents/); assert.match(a, /tk-sec-exam/);
  const b = talkhisDocHtml('x', ar, { layout: 'ringkas', color: false, ...modelKitab(item, ar) });
  assert.match(b, /<html lang="ar" dir="rtl">/); assert.match(b, /﴿ بَابٌ ﴾/); assert.doesNotMatch(b, /direction: ltr; font-family: D, "Noto/);
  assert.match(baganDocHtml('x', '', '# Grammar\n## 1) Articles\n:::boxes The\n- a | b\n:::'), /dir="ltr"/);
});
