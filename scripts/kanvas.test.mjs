import test from 'node:test';
import assert from 'node:assert/strict';
import { splitSections } from '../src/kanvas-doc.js';

test('kanvas: dokumen dipecah per judul, kunci stabil & judul kembar dibedakan', () => {
  const s = splitSections('Pembuka singkat.\n\n## Poin inti\n- a\n\n### Contoh\nisi\n\n## Poin inti\nlagi\n\n```\n## bukan judul\n```');
  assert.deepEqual(s.map(x => x.key), ['Pembuka#1', 'Poin inti#1', 'Contoh#1', 'Poin inti#2']);
  assert.equal(s[1].level, 2);
  assert.equal(s[2].level, 3);
  assert.ok(s[3].md.includes('## bukan judul'), 'judul di dalam blok kode tidak memecah bagian');
  assert.equal(splitSections('').length, 0);
});

test('kanvas: judul talkhis berhias ﴿ ﴾ jadi label bersih, bab tanpa isi ditandai', () => {
  const s = splitSections('## ﴿ الباب الأول ﴾\n\n### التعريف\nنص');
  assert.equal(s[0].label, 'الباب الأول');
  assert.equal(s[0].hasBody, false);
  assert.equal(s[1].hasBody, true);
});
