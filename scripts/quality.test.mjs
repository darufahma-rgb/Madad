import test from 'node:test';
import assert from 'node:assert/strict';
import { tasykilIntegrity, terjemahCheck, cleanOcrText, similarity } from '../api/_lib/ai-partner/quality.js';

const BARE = 'الكلام هو اللفظ المركب المفيد بالوضع وأقسامه ثلاثة اسم وفعل وحرف جاء لمعنى';
const VOWELLED = 'الْكَلَامُ هُوَ اللَّفْظُ الْمُرَكَّبُ الْمُفِيدُ بِالْوَضْعِ وَأَقْسَامُهُ ثَلَاثَةٌ اسْمٌ وَفِعْلٌ وَحَرْفٌ جَاءَ لِمَعْنًى';

test('harakat: teks yang hanya bertambah harakat lolos', () => {
  assert.equal(tasykilIntegrity(BARE, VOWELLED).ok, true);
  assert.equal(similarity(BARE, VOWELLED) > 0.99, true);
});

test('harakat: kata hilang, diterjemahkan, atau diganti ditolak', () => {
  assert.equal(tasykilIntegrity(BARE, 'الْكَلَامُ هُوَ اللَّفْظُ الْمُرَكَّبُ').ok, false);                       // terpotong
  assert.equal(tasykilIntegrity(BARE, 'Kalam adalah lafaz yang tersusun dan berfaedah sesuai wadh').ok, false); // diterjemahkan
  assert.equal(tasykilIntegrity(BARE, VOWELLED.replace('اسْمٌ', 'فَاعِلٌ')).ok, false);                       // satu kata diganti
  assert.equal(tasykilIntegrity(BARE, '').ok, false);
});

test('harakat: perbedaan ejaan hamzah/ta marbuthah tidak dianggap mengubah isi', () => {
  assert.equal(tasykilIntegrity('اهل الكتاب', 'أَهْلُ الْكِتَابِ').ok, true);
});

test('terjemah: harus Indonesia dan wajar panjangnya', () => {
  assert.equal(terjemahCheck(BARE, 'Kalam ialah lafaz yang tersusun, memberi faedah, dan sesuai wadh\'. Bagiannya tiga: isim, fi\'il, dan harf yang datang untuk makna.').ok, true);
  assert.equal(terjemahCheck(BARE, VOWELLED).ok, false);          // salinan Arab
  assert.equal(terjemahCheck(BARE, 'Kalam itu lafaz.').ok, false); // terlalu pendek
  assert.equal(terjemahCheck(BARE, '').ok, false);
});

test('OCR: buang pembuka dan pagar kode, potong pengulangan tanpa ujung', () => {
  assert.equal(cleanOcrText('Berikut teks yang terbaca:\n' + BARE).text, BARE);
  assert.equal(cleanOcrText('```\n' + BARE + '\n```').text, BARE);
  const looped = cleanOcrText([BARE, ...Array(8).fill('بسم الله الرحمن الرحيم')].join('\n'));
  assert.equal(looped.looped, true);
  assert.ok(looped.text.split('\n').length <= 2, looped.text);
  const inline = cleanOcrText('وقال ' + 'الحمد لله رب العالمين '.repeat(9));
  assert.equal(inline.looped, true);
  assert.ok(inline.text.length < 100, inline.text.length);
  const toc = cleanOcrText('الفهرس ........................................................ ١٢\nالمقدمة ........................................................ ٣');
  assert.equal(toc.looped, false);                                  // titik-titik daftar isi bukan pengulangan
  const fine = cleanOcrText(BARE + '\n' + VOWELLED);
  assert.deepEqual([fine.looped, fine.text], [false, BARE + '\n' + VOWELLED]);
});
