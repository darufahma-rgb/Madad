import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLang, t, addDict, _setLangForTest } from '../src/i18n.js';

test('bahasa tampilan: pilihan tersimpan menang, browser Melayu jadi Melayu, Inggris tidak otomatis', () => {
  assert.equal(detectLang('en', ['ms-MY']), 'en');
  assert.equal(detectLang(null, ['ms-MY', 'en']), 'ms');
  assert.equal(detectLang(null, ['ms']), 'ms');
  assert.equal(detectLang(null, ['en-US']), 'id');
  assert.equal(detectLang('xx', ['id-ID']), 'id');
});

test('t(): kamus, cadangan ke teks Indonesia, dan isian {nama}', () => {
  addDict('ms', { 'Masuk': 'Log masuk', 'Halo {nama}': 'Hai {nama}' });
  _setLangForTest('ms');
  assert.equal(t('Masuk'), 'Log masuk');
  assert.equal(t('Belum ada terjemahan'), 'Belum ada terjemahan');
  assert.equal(t('Halo {nama}', { nama: 'Ali' }), 'Hai Ali');
  _setLangForTest('id');
  assert.equal(t('Masuk'), 'Masuk');
  assert.equal(t('Halo {nama}', { nama: 'Ali' }), 'Halo Ali');
});
