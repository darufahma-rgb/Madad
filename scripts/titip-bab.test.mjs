import test from 'node:test';
import assert from 'node:assert/strict';
import { titipBab, lihatBab, lupakanBab } from '../src/titip-bab.js';

test('bab yang dititipkan tetap ada saat dilihat, hilang setelah dilupakan', () => {
  assert.equal(lihatBab(), null);
  titipBab({ maddah: 'Adab', judul: 'الإسلام والشعر', teks: ' نص الباب \n' });
  assert.deepEqual(lihatBab(), { title: 'Adab · الإسلام والشعر', content: 'نص الباب' });
  assert.deepEqual(lihatBab(), { title: 'Adab · الإسلام والشعر', content: 'نص الباب' });
  lupakanBab();
  assert.equal(lihatBab(), null);
});

test('judul dibatasi 120 karakter; bab kosong tidak dititipkan', () => {
  assert.equal(titipBab({ maddah: 'x'.repeat(200), judul: '', teks: 'isi' }).title.length, 120);
  assert.equal(titipBab({ maddah: 'Adab', judul: 'a', teks: '  ' }), null);
  assert.equal(lihatBab(), null);
});
