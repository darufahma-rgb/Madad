// Tips cara menjawab & menghafal di Muraja'ah: jenis perintah soal, kata yang diganti, dan pemilihan tipsnya.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bedaKata, jenisPerintah, TIPS, tipsSoal } from '../src/tips-jawab.js';
import { cleanEssays } from '../api/_lib/ai-partner/sanitize.js';

test('jenis perintah dibaca dari kata perintahnya, bukan dari potongan kata lain', () => {
  const uji = {
    'عَرِّفِ الطَّهَارَةَ لُغَةً وَاصْطِلَاحًا مَعَ ذِكْرِ أَقْسَامِهَا': 'definisi',
    'اُذْكُرْ شُرُوطَ الصَّلَاةِ': 'sebut',
    'اذكر حكم الوضوء مع الدليل': 'dalil',
    'عرّف الزكاة واذكر دليلها': 'definisi',
    'اذكر الفرق بين الركن والشرط': 'banding',
    'قَارِنْ بَيْنَ المَذْهَبَيْنِ': 'banding',
    'عَلِّلْ: لَا يَجُوزُ بَيْعُ الغَرَرِ': 'alasan',
    'وضّح حقوق المرأة على زوجها': 'jelas',
    'بيّن أهمية معرفة أسباب النزول': 'jelas',
    'Sebutkan pembagian air': 'sebut',
    'Apa yang dimaksud dengan qiyas?': 'definisi',
    'Mengapa khamr diharamkan?': 'alasan',
  };
  for (const [soal, jenis] of Object.entries(uji)) assert.equal(jenisPerintah(soal), jenis, soal);
  assert.equal(jenisPerintah('الطهارة'), null);
  assert.equal(jenisPerintah(''), null);
});

test('pernyataan keliru: kata yang diganti jadi kuncinya', () => {
  assert.deepEqual(bedaKata('الماءُ المستعملُ نجسٌ عند الشافعية', 'الماءُ المستعملُ طاهرٌ عند الشافعية'), { salah: 'نجسٌ', benar: 'طاهرٌ' });
  assert.equal(bedaKata('الخبر منصوب', 'المبتدأ والخبر مرفوعان دائما عند جمهور النحاة'), null, 'berubah banyak');
  assert.equal(bedaKata('الخبر مرفوع', 'الخبر مرفوع'), null);
  assert.equal(bedaKata('', 'x'), null);
});

test('tiap jenis bahan mendapat tips yang pas', () => {
  const t = tipsSoal({ k: 'tb', jenis: 'tahriri', soal_ar: 'اذكر أركان الصلاة', poin: ['a', 'b', 'c'] });
  assert.equal(t.jawab, TIPS.sebut.jawab);
  assert.ok(t.pembuka);
  assert.equal(t.nilai.n, 3);
  assert.equal(tipsSoal({ k: 't', jenis: 'tahriri', soal_ar: 'حقوق الجار', poin: ['a'] }).jawab, TIPS.jelas.jawab, 'tanpa kata perintah');
  assert.ok(!tipsSoal({ k: 'tb', jenis: 'tahriri', soal_ar: 'اذكر', poin: ['a'] }).hafal.includes('{n}'), 'satu poin tidak dihitung');
  const ai = tipsSoal({ k: 't', jenis: 'tahriri', soal_ar: 'عرف', poin: ['a'], tips: 'Ingat kata نظافة.' });
  assert.deepEqual([ai.hafal, ai.khusus], ['Ingat kata نظافة.', true]);
  assert.equal(tipsSoal({ k: 'b', jenis: 'bs', answer: false, statement: 'الخبر منصوب', tashwib: 'الخبر مرفوع' }).nilai.benar, 'مرفوع');
  assert.equal(tipsSoal({ k: 'b', jenis: 'bs', answer: true, statement: 'الخبر مرفوع' }).jawab, TIPS.benar.jawab);
  assert.equal(tipsSoal({ k: 'k', jenis: 'kuis' }).pembuka, undefined);
  assert.equal(tipsSoal({ k: 'k', jenis: 'kartu', q: 'النجاسة' }), null);
  assert.equal(tipsSoal({ k: 'm', jenis: 'mufradat', ar: 'النجاسة' }), null);
});

test('semua tips punya terjemahan Melayu dan Inggris', () => {
  const kamus = readFileSync(new URL('../src/i18n/murajaah.js', import.meta.url), 'utf8');
  for (const x of Object.values(TIPS)) for (const s of [x.jawab, ...x.hafal, x.hafalN, x.hafalBeda].filter(Boolean)) {
    assert.equal(kamus.split(`${JSON.stringify(s)}: `).length - 1, 2, s);
  }
});

test('tips menghafal dari AI disimpan bersama soalnya, soal lama tetap sah', () => {
  const [a, b] = cleanEssays([{ soal_ar: 'عرف الطهارة', poin: ['x'], tips: ' Ingat dua kata. ' }, { soal_ar: 'اذكر الشروط', poin: ['x'] }]);
  assert.equal(a.tips, 'Ingat dua kata.');
  assert.ok(!('tips' in b));
});
