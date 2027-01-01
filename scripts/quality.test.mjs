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

test('syafawi suara: balasan duktur dipecah jadi penilaian, soal, terjemah, dan tanda selesai', async () => {
  const { parseDuktur } = await import('../src/syafawi-parse.js');
  const reply = '✅ **Tepat!** Ta\'rifmu sudah benar.\n- Kurang: syarat haul.\n\n**Pertanyaan 2/5**\n> مَا شُرُوطُ وُجُوبِ الزَّكَاةِ؟\n↳ Apa syarat wajib zakat?';
  const p = parseDuktur(reply);
  assert.equal(p.num, 2);
  assert.equal(p.q, 'مَا شُرُوطُ وُجُوبِ الزَّكَاةِ؟');
  assert.equal(p.tr, 'Apa syarat wajib zakat?');
  assert.match(p.feedback, /Tepat/);
  assert.equal(p.final, false);
  const end = parseDuktur('⚠️ **Kurang.** ...\n\n**Nilai akhir: 7/10**\n**Kekuatan**\n- ...');
  assert.equal(end.final, true);
  assert.equal(end.q, '');
});

test('laporan syafawi dirapikan: angka dijepit, predikat Azhar dari skor', async () => {
  const { cleanSyafawiReport } = await import('../api/_lib/ai-partner/sanitize.js');
  const r = cleanSyafawiReport({ skor: 130, aspek: { pemahaman: 12, istilah: -3 }, per_soal: [{ soal: 'ما الزكاة؟', skor: 8, catatan: 'baik' }], kekuatan: ['lancar'] });
  assert.equal(r.skor, 100);
  assert.equal(r.taqdir, 'ممتاز');
  assert.equal(r.aspek.pemahaman, 10);
  assert.equal(r.aspek.istilah, 0);
  assert.equal(r.aspek.kelancaran, 0);
  assert.equal(cleanSyafawiReport({ skor: 60, taqdir: 'x', per_soal: [{ soal: 'a' }] }).taqdir, 'مقبول');
  assert.equal(cleanSyafawiReport({ skor: 50, per_soal: [] }), null);
});

test('profil pelajar: non-Azhar tidak dianggap mahasiswa Azhar', async () => {
  const { learnerContext } = await import('../api/_lib/ai-partner/prompts.js');
  assert.match(learnerContext({ school: 'kampus_id' }), /bukan Al-Azhar/);
  assert.match(learnerContext({ school: 'pesantren' }), /pesantren/);
  assert.equal(learnerContext({ school: 'azhar' }), '');
});

/* 7 penolakan harakat 30–31 Des 2026: kop diktat dan penanda halaman ikut dihitung sebagai kata yang hilang. */
const HALAMAN = `[[PDF 7]]\nNama Bimbel\nBelajar Muqarrar Daring Pertama\n${BARE}\nwww.contoh.id 7\nIg : @contoh`;
test('harakat: penanda halaman dan kop yang tidak ikut disalin tidak dianggap mengubah isi', () => {
  assert.equal(tasykilIntegrity(HALAMAN, VOWELLED).ok, true);
  assert.equal(tasykilIntegrity(HALAMAN, HALAMAN.replace(BARE, VOWELLED)).ok, true);
  assert.equal(tasykilIntegrity(HALAMAN, HALAMAN.replace(BARE, 'الْكَلَامُ هُوَ اللَّفْظُ')).ok, false);   // kata Arab hilang tetap ditolak
  assert.equal(tasykilIntegrity(HALAMAN, HALAMAN.replace(BARE, 'Kalam adalah lafaz')).ok, false);   // diterjemahkan tetap ditolak
});
