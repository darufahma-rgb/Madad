import test from 'node:test';
import assert from 'node:assert/strict';
import { summaryPrompt, lectureTalkhisPrompt } from '../api/_lib/ai-partner/prompts.js';

test('prompt dwibahasa mewajibkan baris terjemah "↳" di bawah tiap baris Arab, dengan contoh', () => {
  for (const p of [summaryPrompt('id+ar'), lectureTalkhisPrompt('id+ar')]) {
    assert.match(p, /ATURAN WAJIB: setiap baris Arab/);
    assert.match(p, /\n↳ Kalam ialah lafaz/);
    assert.match(p, /SALAH/);
  }
});

test('prompt Indonesia dan Arab tidak ikut memuat aturan dwibahasa', () => {
  assert.doesNotMatch(summaryPrompt('id'), /ATURAN WAJIB: setiap baris Arab/);
  assert.doesNotMatch(lectureTalkhisPrompt('ar'), /ATURAN WAJIB: setiap baris Arab/);
});

import { TERJEMAH_PROMPT } from '../api/_lib/ai-partner/prompts.js';
test('prompt terjemah: setia pada teks, tanpa tambahan, istilah Arab dalam kurung', () => {
  assert.match(TERJEMAH_PROMPT, /jangan menambah penjelasan/);
  assert.match(TERJEMAH_PROMPT, /\[tidak jelas\]/);
  assert.match(TERJEMAH_PROMPT, /Balas HANYA terjemahannya/);
});
