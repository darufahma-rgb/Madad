import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanTrueFalse } from '../api/_lib/ai-partner/sanitize.js';
import { PROMPTS } from '../api/_lib/ai-partner/prompts.js';

test('benar/salah: tanda "( )", nomor Arab, dan ✓/✗ yang ditulis AI dibuang', () => {
  const [a, b, c] = cleanTrueFalse([
    { statement: '١- يجوز على الرسل كتمان الرسالة ( ).', answer: false, tashwib: 'لا يجوز على الرسل كتمان الرسالة' },
    { statement: '3) السحر خارق من خوارق العادات (✓)', answer: true },
    { statement: 'الحال المتنقلة هي التي تلازم صاحبها ( ✗ )', answer: false },
  ]);
  assert.equal(a.statement, 'يجوز على الرسل كتمان الرسالة');
  assert.equal(b.statement, 'السحر خارق من خوارق العادات');
  assert.equal(c.statement, 'الحال المتنقلة هي التي تلازم صاحبها');
  assert.equal(a.tashwib, 'لا يجوز على الرسل كتمان الرسالة');
});

test('benar/salah: kunci harus boolean, pernyataan benar tidak membawa tashwib', () => {
  const out = cleanTrueFalse([
    { statement: 'اتفق الفقهاء على أن القتل بطريق المباشرة موجب للقصاص', answer: true, tashwib: 'tidak perlu' },
    { statement: 'يرى الجمهور أن تدليك الأعضاء في الوضوء واجب', answer: 'false' },
    { statement: 'pendek', answer: true },
    null,
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].tashwib, '');
  assert.equal(cleanTrueFalse('bukan array').length, 0);
});

test('prompt benar/salah mengikuti pola imtihan Al-Azhar', () => {
  const p = PROMPTS.tf;
  assert.match(p, /تصويب الخطأ/);
  assert.match(p, /SATU unsur/);
  for (const pola of ['يجوز ↔ لا يجوز', 'الجمهور ↔ الحنفية', 'ثلاثة أقسام', 'فقط']) assert.ok(p.includes(pola), pola);
  assert.match(p, /"statement".*"answer".*"tashwib"/);
});
