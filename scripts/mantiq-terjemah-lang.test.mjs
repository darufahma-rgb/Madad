import test from 'node:test';
import assert from 'node:assert/strict';
import { _setLangForTest } from '../src/i18n.js';
import { terjemah, artiHad, CONTOH_ID } from '../src/mantiq-terjemah.js';

test('terjemah Lab Mantiq ikut bahasa tampilan: Melayu', () => {
  _setLangForTest('ms');
  try {
    assert.equal(terjemah('A', 'إنسان', 'حيوان'), 'Setiap manusia ialah haiwan.');
    assert.equal(terjemah('E', 'إنسان', 'حجر'), 'Tiada satu pun manusia yang merupakan batu.');
    assert.equal(terjemah('I', 'حيوان', 'أبيض'), 'Sebahagian haiwan putih.');
    assert.equal(terjemah('O', 'طالب', 'مجتهد'), 'Sebahagian pelajar tidak rajin.');
    assert.equal(terjemah('A', 'مسكر', 'حرام'), 'Setiap yang memabukkan itu haram.');
    assert.equal(artiHad('الحيوان'), 'haiwan');
    assert.equal(CONTOH_ID['الثلج'], 'salji');
  } finally { _setLangForTest('id'); }
});

test('terjemah Lab Mantiq ikut bahasa tampilan: Inggris', () => {
  _setLangForTest('en');
  try {
    assert.equal(terjemah('A', 'إنسان', 'حيوان'), 'Every human is an animal.');
    assert.equal(terjemah('E', 'إنسان', 'حجر'), 'No human is a stone.');
    assert.equal(terjemah('I', 'حيوان', 'أبيض'), 'Some animals are white.');
    assert.equal(terjemah('O', 'إنسان', 'كاتب'), 'Some humans are not writers.');
    assert.equal(terjemah('A', 'ذهب', 'معدن'), 'All gold is a metal.');
    assert.equal(terjemah('A', 'مسكر', 'حرام'), 'Everything intoxicating is haram.');
    assert.equal(terjemah('I', 'مسكر', 'نبيذ'), 'Some intoxicating things are nabidz.');
    assert.match(terjemah('A', 'زيد', 'كريم'), /«زيد»/);
    assert.equal(artiHad('الإنسان'), 'human');
    assert.equal(CONTOH_ID['الثلج'], 'snow');
  } finally { _setLangForTest('id'); }
});

test('terjemah Lab Mantiq: bahasa Indonesia tidak berubah', () => {
  assert.equal(terjemah('A', 'إنسان', 'حيوان'), 'Setiap manusia adalah hewan.');
  assert.equal(CONTOH_ID['الثلج'], 'salju');
  assert.equal(artiHad('الإنسان'), 'manusia');
});
