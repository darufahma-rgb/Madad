import test from 'node:test';
import assert from 'node:assert/strict';
import { labelJurusan, labelTingkat } from '../src/talkhis-jenjang.js';
import { dataSampul } from '../src/talkhis-cetak.js';
import { validateEntry } from '../api/_lib/talkhis-bank.js';

test("talkhis ma'had berlabel kelas ma'had, bukan jurusan dan tingkat kuliah", () => {
  assert.deepEqual([1, 3, 4, 6].map(tingkat => labelTingkat({ fakultas: 'mahad', tingkat })), ["I'dadi 1", "I'dadi 3", 'Tsanawi 1', 'Tsanawi 3']);
  assert.equal(labelJurusan({ fakultas: 'mahad' }), "Ma'had");
  assert.equal(labelJurusan({ fakultas: 'syariah' }), 'Jurusan Syariah');
  assert.equal(labelJurusan({ fakultas: 'aneh' }), 'Jurusan Umum');
  assert.equal(labelTingkat({ fakultas: 'syariah', tingkat: 4 }), 'Tingkat 4');
  assert.equal(labelTingkat({ fakultas: 'mahad', tingkat: null }), '');
});

test("kategori ma'had tersimpan dan sampulnya memakai kelas ma'had", () => {
  const v = validateEntry({ title: 'Lengkap', maddah: 'Mantiq', body_md: '## باب\n### بحث\n' + 'x'.repeat(300), fakultas: 'mahad', tingkat: '4' }).value;
  assert.deepEqual([v.fakultas, v.tingkat], ['mahad', 4]);
  for (const slug of ['mantiq-tsanawi-1', 'belum-ada']) assert.equal(dataSampul({ slug, fakultas: 'mahad', tingkat: 4 }).tingkat, 'الْأَوَّلُ الثَّانَوِيُّ');
});
