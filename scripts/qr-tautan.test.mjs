// QR halaman akhir PDF talkhis (src/qr-tautan.js) dan tombol lanjut belajar per bab.
import test from 'node:test';
import assert from 'node:assert/strict';
import { qrMatriks, qrSvg, MAKS_QR } from '../src/qr-tautan.js';
import { modelKitab, modelPengguna, babTalkhis, babDipelajari } from '../src/talkhis-cetak.js';
import { talkhisHtml } from '../src/talkhis-doc.js';
import { buangKopTalqeeh } from '../src/kop-talqeeh.js';

test('QR 33 × 33 dengan tiga sudut penanda; teks terlalu panjang tidak dibuat', () => {
  const m = qrMatriks('https://talqeeh.id/bank-talkhis/fiqh-syafii');
  assert.equal(m.length, 33);
  assert.ok(m.every(b => b.length === 33 && b.every(v => typeof v === 'boolean')));
  for (const [y, x] of [[0, 0], [0, 26], [26, 0]]) assert.deepEqual(m[y].slice(x, x + 7), Array(7).fill(true));
  assert.equal(qrMatriks('a'.repeat(MAKS_QR + 1)), null);
  assert.equal(qrSvg('a'.repeat(MAKS_QR + 1)), '');
});

test('halaman akhir PDF Bank Talkhis menuju talkhis yang sama; talkhis pengguna tetap ke beranda', () => {
  const md = '## باب\n### بحث\nنص', h = modelKitab({ slug: 'fiqh-syafii', tingkat: 1 }, md, { asal: '' }).after;
  assert.match(h, /href="https:\/\/talqeeh\.id\/bank-talkhis\/fiqh-syafii"/);
  assert.match(h, /viewBox="0 0 37 37"/);
  assert.equal(buangKopTalqeeh(h).ajakan, true);
  assert.match(modelPengguna('x', md, { asal: '' }).after, /href="https:\/\/talqeeh\.id"/);
});

test('tampilan per bab sama persis dengan talkhis utuh; kunci jawaban dan potongan pendek tanpa tombol lanjut', () => {
  const md = '# ملخص\n\n## ﴿ باب ﴾\n\n### بحث\n#### تعريف\n- نقطة\n\n| ا | ب |\n|---|---|\n| ج | د |\n\n## ﴿ باب ثان ﴾\n### بحث\n> نص';
  assert.equal(babTalkhis(md).map(b => talkhisHtml(b.teks)).join(''), talkhisHtml(md));
  const teks = 'ا'.repeat(700);
  assert.deepEqual([{ judul: 'باب', teks }, { judul: 'مِفْتَاحُ الْإِجَابَاتِ', teks }, { judul: 'باب', teks: 'ا' }].map(babDipelajari), [true, false, false]);
});
