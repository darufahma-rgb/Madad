// Flashcard: kartu kosong dibuang, harakat dilengkapi, dan tab-nya tidak macet setelah kartu dibuat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanFlashcards, isArabicCard } from '../api/_lib/ai-partner/sanitize.js';
import { needsHarakat, addHarakat } from '../api/_lib/ai-partner/flashcard-harakat.js';

test('kartu tanpa isi yang bisa dibaca dibuang', () => {
  const kosong = [{ q: '...', a: 'jawaban' }, { q: '\u200b\u200f', a: 'jawaban' }, { q: 'soal?', a: ' — ' }, { q: '', a: 'x' }, { q: 'soal?' }, null];
  assert.deepEqual(cleanFlashcards(kosong), []);
  assert.equal(cleanFlashcards([...kosong, { q: 'Apa makna الوَاجِب?', a: 'Yang wajib' }]).length, 1);
  assert.equal(cleanFlashcards([{ q: '٥', a: '5' }]).length, 1, 'angka tetap isi');
});

test('balasan berbentuk { flashcards: [...] } tetap terbaca', () => {
  assert.equal(cleanFlashcards({ flashcards: [{ q: 'a?', a: 'b' }] }).length, 1);
  assert.deepEqual(cleanFlashcards({ lain: 1 }), []);
});

test('teks gundul dikenali; teks berharakat dan teks Indonesia tidak', () => {
  assert.equal(needsHarakat('الحكم الشرعي'), true);
  assert.equal(needsHarakat('Apa makna الواجب?'), true);
  assert.equal(needsHarakat('الحُكْمُ الشَّرْعِيُّ'), false);
  assert.equal(needsHarakat('Hukum syar\'i'), false);
  assert.equal(needsHarakat('huruf من dan في'), false, 'huruf pendek saja tidak perlu panggilan AI');
  assert.equal(needsHarakat(undefined), false);
});

const kartu = [{ q: 'Apa makna الواجب?', a: 'Yang dituntut secara tegas', box: 1 }, { q: 'مَا الْمَنْدُوبُ؟', a: 'ما يثاب فاعله ولا يعاقب تاركه', box: 1 }];

test('hanya sisi yang gundul yang dikirim, dan hasilnya dipasang di sisi yang sama', async () => {
  let kirim;
  const out = await addHarakat(kartu, 'm', async (o) => { kirim = JSON.parse(o.messages[0].content); return ['Apa makna الوَاجِبُ?', 'مَا يُثَابُ فَاعِلُهُ وَلَا يُعَاقَبُ تَارِكُهُ']; });
  assert.deepEqual(kirim, [kartu[0].q, kartu[1].a]);
  assert.equal(out[0].q, 'Apa makna الوَاجِبُ?');
  assert.equal(out[0].a, kartu[0].a);
  assert.equal(out[1].a, 'مَا يُثَابُ فَاعِلُهُ وَلَا يُعَاقَبُ تَارِكُهُ');
  assert.equal(kartu[0].q, 'Apa makna الواجب?', 'kartu asal tidak diubah');
});

test('hasil yang mengubah kata, terpotong, atau gagal tidak dipakai', async () => {
  const pakai = (jawab) => addHarakat(kartu, 'm', async () => jawab);
  assert.equal((await pakai(['Apa makna المَنْدُوبُ?', 'مَا يُثَابُ']))[0].q, kartu[0].q);
  const satu = await pakai(['Apa makna الوَاجِبُ?']);
  assert.deepEqual([satu[0].q, satu[1].a], ['Apa makna الوَاجِبُ?', kartu[1].a]);
  assert.deepEqual(await pakai({ salah: 1 }), kartu);
  assert.deepEqual(await addHarakat(kartu, 'm', async () => { throw new Error('AI sibuk'); }), kartu);
});

test('kartu yang sudah berharakat tidak memanggil AI', async () => {
  await addHarakat([{ q: 'مَا الْمَنْدُوبُ؟', a: 'Yang dianjurkan' }], 'm', async () => assert.fail('tidak perlu'));
});

test('kartu Arab penuh dibedakan dari kartu mufradat dan kartu Indonesia', () => {
  assert.equal(isArabicCard({ q: 'مَا الْمَنْدُوبُ؟', a: 'مَا يُثَابُ فَاعِلُهُ' }), true);
  assert.equal(isArabicCard({ q: 'الْمَنْدُوبُ', a: 'Yang dianjurkan' }), false);
  assert.equal(isArabicCard({ q: "Apa pengertian dari الْمَنْدُوبُ?", a: 'مَا يُثَابُ فَاعِلُهُ' }), false);
  assert.equal(isArabicCard(null), false);
});

test('server: kartu Arab memakai prompt Arab, disaring, dan tidak kena catatan bahasa Melayu/Inggris', () => {
  const src = readFileSync(new URL('../api/ai-partner.js', import.meta.url), 'utf8');
  assert.match(src, /FLASHCARDS_AR \+ learner \+ FLASHCARDS_AR_NOTE/);
  assert.match(src, /if \(arabic\) data = data\.filter\(isArabicCard\)/);
  assert.match(src, /body\.kind === 'flashcards' && body\.lang === 'ar'\) && /);
  assert.equal(/\.slice\(0, MAX_CARDS\)/.test(src), false, 'kartu lama tidak boleh terpotong');
});

// Hook di bawah return membuat React berhenti (#310) tepat setelah kartu pertama selesai dibuat.
test('FlashcardTab: semua hook dipanggil sebelum return pertama', () => {
  const src = readFileSync(new URL('../src/pages/ai-partner-study.jsx', import.meta.url), 'utf8');
  const isi = src.slice(src.indexOf('const FlashcardTab ='), src.indexOf('const GlossaryTab ='));
  const ret = isi.indexOf('if (upgrade) return');
  assert.ok(ret > 0);
  assert.equal(/\buse(State|Ref|Effect|Memo|Callback)\(/.test(isi.slice(ret)), false);
});
