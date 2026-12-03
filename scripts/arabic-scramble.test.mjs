import test from 'node:test';
import assert from 'node:assert/strict';
import { hasSpacedLetters } from '../src/arabic-scramble.js';

const GOOD = 'الْكَلَامُ هُوَ اللَّفْظُ الْمُرَكَّبُ الْمُفِيدُ بِالْوَضْعِ وَأَقْسَامُهُ ثَلَاثَةٌ اسْمٌ وَفِعْلٌ وَحَرْفٌ جَاءَ لِمَعْنًى فَالِاسْمُ يُعْرَفُ بِالْخَفْضِ وَالتَّنْوِينِ وَدُخُولِ الْأَلِفِ وَاللَّامِ وَحُرُوفِ الْخَفْضِ وَهِيَ مِنْ وَإِلَى وَعَنْ وَعَلَى وَفِي وَرُبَّ وَالْبَاءُ وَالْكَافُ وَاللَّامُ وَحُرُوفِ الْقَسَمِ وَهِيَ الْوَاوُ وَالْبَاءُ وَالتَّاءُ وَالْفِعْلُ يُعْرَفُ بِقَدْ وَالسِّينِ وَسَوْفَ وَتَاءِ التَّأْنِيثِ السَّاكِنَةِ';

test('teks Arab normal tidak dianggap huruf terpisah', () => {
  assert.equal(hasSpacedLetters(GOOD), false);
  assert.equal(hasSpacedLetters(GOOD.repeat(5)), false);
});

test('teks yang tiap hurufnya terpisah spasi terdeteksi', () => {
  const spaced = [...GOOD.replace(/\s+/g, '')].join(' ');
  assert.equal(hasSpacedLetters(spaced), true);
  // Campuran: banyak potongan satu-dua huruf seperti pada PDF yang rusak.
  assert.equal(hasSpacedLetters(GOOD.split(' ').map(w => [...w.replace(/[ً-ْ]/g, '')].join(' ')).join(' ')), true);
});

test('teks terlalu pendek atau bukan Arab diabaikan', () => {
  assert.equal(hasSpacedLetters('ا ب ت'), false);
  assert.equal(hasSpacedLetters('Hello world'), false);
  assert.equal(hasSpacedLetters(''), false);
});
