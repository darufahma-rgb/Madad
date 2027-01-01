import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sambungJawaban, jumlahKabur, fotoJawabanOn, TANDA_KABUR, FOTO_JAWABAN_TERBUKA } from '../src/foto-jawaban.js';
import { JAWABAN_OCR_PROMPT, OCR_PROMPT } from '../api/_lib/ai-partner/prompts.js';

test('salinan foto disambung di bawah jawaban lama dan dipotong di batas huruf', () => {
  assert.deepEqual(sambungJawaban('', ' نص ', 100), { teks: 'نص', terpotong: false });
  assert.deepEqual(sambungJawaban('satu\n', 'dua', 100), { teks: 'satu\n\ndua', terpotong: false });
  assert.deepEqual(sambungJawaban('satu', 'dua', 7), { teks: 'satu\n\nd', terpotong: true });
  assert.deepEqual(sambungJawaban(undefined, undefined, 10), { teks: '', terpotong: false });
});

test('bagian yang tidak terbaca dihitung, dan tandanya sama dengan yang diminta ke AI', () => {
  assert.equal(jumlahKabur('قال [؟] في [؟]'), 2);
  assert.equal(jumlahKabur(''), 0);
  assert.ok(JAWABAN_OCR_PROMPT.includes(TANDA_KABUR));
});

test('tulisan tangan memakai aturan sendiri: tidak membetulkan, dan tetap mengenali foto kosong', () => {
  assert.notEqual(JAWABAN_OCR_PROMPT, OCR_PROMPT);
  assert.match(JAWABAN_OCR_PROMPT, /JANGAN membetulkan/);
  assert.match(JAWABAN_OCR_PROMPT, /FOTO_TIDAK_TERBACA/);
  const s = readFileSync(new URL('../api/ai-partner.js', import.meta.url), 'utf8');
  assert.match(s, /const cacheKey = !jawaban &&/, 'foto jawaban tidak boleh masuk cache halaman bersama');
  assert.match(s, /jawaban \? JAWABAN_OCR_PROMPT : OCR_PROMPT/);
});

test('tahap uji: hanya perangkat yang membuka link uji', () => {
  const simpan = new Map();
  globalThis.localStorage = { getItem: k => simpan.get(k) ?? null, setItem: (k, v) => simpan.set(k, v) };
  globalThis.window = { location: { search: '' } };
  assert.equal(fotoJawabanOn(), FOTO_JAWABAN_TERBUKA);
  globalThis.window.location.search = '?uji=foto-jawaban';
  assert.equal(fotoJawabanOn(), true);
  globalThis.window.location.search = '';
  assert.equal(fotoJawabanOn(), true, 'tetap menyala di kunjungan berikutnya');
});
