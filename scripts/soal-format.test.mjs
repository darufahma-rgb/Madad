import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSoalLines, countSoalBlocks, kartuLembar } from '../src/soal-format.js';

test('judul soal Arab tebal, nilai dipisah jadi label', () => {
  const [h] = parseSoalLines('**السؤال الأول: [٣٠ درجة]**');
  assert.equal(h.type, 'heading');
  assert.equal(h.text, 'السؤال الأول:');
  assert.deepEqual(h.marks, ['٣٠ درجة']);
});

test('macam-macam penanda butir dikenali', () => {
  const lines = parseSoalLines('(أ) عرفي التشبيه.\nب- اذكري.\nهـ- قسم العلماء.\n١. قال تعالى\n٢- الصوم\n(1) Sebutkan\na. Bedakan\n- butir');
  assert.deepEqual(lines.map((l) => [l.type, l.marker]), [
    ['item', '(أ)'], ['item', 'ب-'], ['item', 'هـ-'], ['item', '١.'], ['item', '٢-'],
    ['item', '(1)'], ['item', 'a.'], ['item', '•'],
  ]);
  assert.equal(lines[0].text, 'عرفي التشبيه.');
});

test('penanda bertatwil (أـ ١ـ هـ) dikenali sebagai butir', () => {
  const lines = parseSoalLines('أـ عرف\nبـ اذكر\nهـ تتكون\n١ ـ اللفظ\n٢ـ الجنس\nهـذا نص\nبـسم الله');
  assert.deepEqual(lines.map((l) => [l.type, l.marker]), [
    ['item', 'أ-'], ['item', 'ب-'], ['item', 'هـ-'], ['item', '١-'], ['item', '٢-'], ['text', undefined], ['text', undefined],
  ]);
});

test('urutan bagian: pendek jadi judul, panjang jadi butir', () => {
  const [a, b] = parseSoalLines('ثانيًا: الأدب (٥٠ درجة)\nأولًا: بيني دور الشعر المعاصر في التعبير عن معاناة الشعب الفلسطيني وصمودهم مع ذكر أبرز الموضوعات');
  assert.equal(a.type, 'heading');
  assert.deepEqual(a.marks, ['٥٠ درجة']);
  assert.equal(b.type, 'item');
  assert.equal(b.marker, 'أولًا:');
});

test('judul terjemahan dan bahasa Inggris, baris biasa, CRLF, pemisah', () => {
  const lines = parseSoalLines('Soal pertama (30 nilai)\r\nI- Comprehension: (30 marks)\r\n---\r\n( )\r\nDefinisikan mutaba\'ah.');
  assert.deepEqual(lines.map((l) => l.type), ['heading', 'heading', 'text']);
  assert.deepEqual(lines[0].marks, ['30 nilai']);
  assert.deepEqual(lines[1].marks, ['30 marks']);
});

test('jumlah soal dihitung per blok', () => {
  assert.equal(countSoalBlocks('[SOAL_ARAB]\na\n[ARTI]\nb\n\n[SOAL_ARAB]\nc'), 2);
  assert.equal(countSoalBlocks('soal lama tanpa penanda'), 1);
  assert.equal(countSoalBlocks(''), 0);
});

test('kartu lembar: fakultas atau tingkat lain tidak digabung, tiap lembar bisa dibuka', () => {
  const b = (id, fakultas, tingkat, soal = '[SOAL_ARAB]\nس\n[SOAL_ARAB]\nص') => ({ id, fakultas, tingkat, maddah_nama: 'Nahwu', tahun: '2024/2025', fashl: 'awwal', soal });
  const k = kartuLembar([b('a', 'syariah', '1'), b('b', 'dirasat', '1'), b('c', 'dirasat', '2'), b('d', 'dirasat', '2', 'س')]);
  assert.deepEqual(k.map((x) => x.id), ['a', 'b', 'c', 'd']);
  assert.deepEqual(k.map((x) => x.jumlahSoal), [2, 2, 2, 1]);
  assert.deepEqual(k.map((x) => x.lembar), [0, 0, 1, 2]);
  assert.deepEqual(kartuLembar([]), []);
});
