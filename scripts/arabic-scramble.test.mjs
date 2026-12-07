import test from 'node:test';
import assert from 'node:assert/strict';
import { hasSpacedLetters, looksSubstitutedArabic } from '../src/arabic-scramble.js';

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

// Contoh asli dari PDF muqarrar (Ahkam al-Qur'an) yang fontnya menukar huruf: و→ك، ه→و/ى، ك→ن، ن→ف.
const SWAPPED = 'خليفنا لمالنا. فإنو منع مف بة البكر الصدائ لزكجيا، كجعىن ذلن لمكلي مع أف ذلن لبا كذلن في غاية البعد. كقكلو: سمع صنط هسجى، كالمراد منو الاستباحة بأم طريق كاف. كعبر بالأكن عف أنكاع التصرفات، فميس الأكن مرادا بعينو كنظائر ىذا كثيرة مف الكتاب كالسنة. أحكام القرآن لابن الفرس تدريبات استرشادية س ما المراد بالنحمة في قكلو تعالى';
const PROSE = [
  'الزكاة في اللغة النماء والتطهير وفي الشرع اسم لقدر مخصوص من مال مخصوص يجب صرفه لأصناف مخصوصة بشرائط وهي ركن من أركان الإسلام فرضت في السنة الثانية من الهجرة والأصل في وجوبها قبل الإجماع قوله تعالى وآتوا الزكاة وقوله صلى الله عليه وسلم بني الإسلام على خمس ولا تجب إلا على مسلم حر تام الملك وقد اختلف العلماء في وجوبها في مال الصبي والمجنون',
  'قوله تعالى وآتوا اليتامى أموالهم ولا تتبدلوا الخبيث بالطيب الخطاب للأولياء والأوصياء والمعنى أعطوا اليتامى أموالهم إذا بلغوا ورشدوا ولا تأخذوا الحرام من أموالهم بدلا من الحلال من أموالكم وقيل كانوا يأخذون الجيد من مال اليتيم ويجعلون مكانه الرديء من مالهم فنهوا عن ذلك',
  'كلامنا لفظ مفيد كاستقم واسم وفعل ثم حرف الكلم واحده كلمة والقول عم وكلمة بها كلام قد يؤم بالجر والتنوين والندا وال ومسند للاسم تمييز حصل بتا فعلت وأتت ويا افعلي ونون أقبلن فعل ينجلي سواهما الحرف كهل وفي ولم فعل مضارع يلي لم كيشم',
];

test('huruf tertukar (font salah peta) terdeteksi', () => {
  assert.equal(looksSubstitutedArabic(SWAPPED), true);
});

test('prosa, tafsir, dan nazham Arab asli tidak dianggap huruf tertukar', () => {
  for (const t of [GOOD, ...PROSE]) assert.equal(looksSubstitutedArabic(t), false, t.slice(0, 30));
  assert.equal(looksSubstitutedArabic('Hello world'), false);
});
