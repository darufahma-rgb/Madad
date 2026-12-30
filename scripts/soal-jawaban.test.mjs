import test from 'node:test';
import assert from 'node:assert/strict';
import { pecahPenjelasan, barisJawaban } from '../src/soal-jawaban.js';

const LENGKAP = `Terjemah:
Pertama, thaharah: bersih.
1. air langit

Kata kunci:
- المَاءُ المُطْلَقُ — air yang suci dan menyucikan
- الفَرْكُ — mengerik

Cara hafal: Dikerik berarti suci.

Catatan: Hadits ditulis ringkas. Rujukan: muqarrar Fiqh hlm. 5–7.`;

test('penjelasan dipecah jadi terjemah, kata kunci, cara hafal, catatan, rujukan', () => {
  const p = pecahPenjelasan(LENGKAP);
  assert.equal(p.terjemah, 'Pertama, thaharah: bersih.\n1. air langit');
  assert.deepEqual(p.kunci, [
    { ar: 'المَاءُ المُطْلَقُ', arti: 'air yang suci dan menyucikan' },
    { ar: 'الفَرْكُ', arti: 'mengerik' },
  ]);
  assert.equal(p.hafal, 'Dikerik berarti suci.');
  assert.equal(p.catatan, 'Hadits ditulis ringkas.');
  assert.equal(p.rujukan, 'muqarrar Fiqh hlm. 5–7.');
});

test('format admin lama tanpa cara hafal tetap terbaca, kata kunci yang aneh tidak hilang', () => {
  const p = pecahPenjelasan('**Terjemah:**\nIsi.\n\nKata kunci:\n- الزكاة = tumbuh\n- hafalkan urutannya\n\nCatatan: Sebut dalil.');
  assert.equal(p.terjemah, 'Isi.');
  assert.deepEqual(p.kunci, [{ ar: 'الزكاة', arti: 'tumbuh' }]);
  assert.equal(p.hafal, '');
  assert.equal(p.catatan, 'hafalkan urutannya\nSebut dalil.');
  assert.equal(p.rujukan, '');
});

test('catatan yang hanya berisi rujukan tidak meninggalkan catatan kosong', () => {
  const p = pecahPenjelasan('Terjemah:\nIsi.\n\nCatatan: Rujukan: hlm. 2.');
  assert.equal(p.catatan, '');
  assert.equal(p.rujukan, 'hlm. 2.');
});

test('teks yang tidak bersusun dikembalikan null supaya tampil apa adanya', () => {
  assert.equal(pecahPenjelasan('Jawaban ini membahas thaharah.\nTerjemah: isi'), null);
  assert.equal(pecahPenjelasan(''), null);
  assert.equal(pecahPenjelasan(null), null);
});

test('butir pendek berurutan jadi satu deret, butir panjang tetap sendiri', () => {
  const b = barisJawaban('أ- الصواب والخطأ:\n١- (✗) والصواب: أن الكلب نجس العين عند الشافعية، وطاهر عند المالكية.\n٢- (✓)\n٣- (✓)\nب- الاختيار:\n١- (جـ) محرم.');
  assert.deepEqual(b.map((l) => l.type), ['item', 'item', 'deret', 'item', 'deret']);
  assert.deepEqual(b[2].butir.map((x) => x.marker + x.text), ['٢-(✓)', '٣-(✓)']);
});

test('urutan bagian selalu satu gaya, pendek maupun panjang', () => {
  const b = barisJawaban('أولًا: آراء الفقهاء.\nثانيًا: الماء المطلق هو الباقي على أصل خلقته فلم يتغير أحد أوصافه اللون أو الطعم أو الرائحة\nPertama, thaharah');
  assert.deepEqual(b.map((l) => [l.type, l.marker]), [['urut', 'أولًا:'], ['urut', 'ثانيًا:'], ['text', undefined]]);
  assert.equal(b[0].text, 'آراء الفقهاء.');
});
