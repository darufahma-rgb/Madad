// Model kitab untuk PDF talkhis: sampul, kop, halaman ajakan + QR (src/talkhis-cetak.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { talkhisDocHtml, talkhisHtml } from '../src/talkhis-doc.js';
import { baganDocHtml } from '../src/bagan-doc.js';
import { modelKitab, modelPengguna, judulMateri, dataSampul, halamanPdf } from '../src/talkhis-cetak.js';

const MD = '## ﴿ باب ﴾\n\n### عنوان (ص ٥)\n\n- نقطة\n\n### ثان\n\n- نقطة\n\n## ﴿ مِفْتَاحُ الْإِجَابَاتِ ﴾\n\n### عنوان\n\n- نعم';
const asal = 'https://contoh.test';

test('Bank Talkhis: sampul dari data kitab, kop, satu halaman ajakan, tanpa sampul & kaki lama', () => {
  const item = { slug: 'mawaris-washaya', maddah: 'Mawaris', tingkat: 3, fakultas: 'syariah' };
  const h = talkhisDocHtml('Mawaris', MD, { layout: 'ringkas', color: false, ...modelKitab(item, MD, { asal }) });
  assert.match(h, /الْمَوَارِيثُ وَالْوَصَايَا/);
  assert.match(h, /الْفِرْقَةُ الثَّالِثَةُ/);
  assert.match(h, /contoh\.test\/assets\/talqeeh-hitam\.png/);
  assert.equal((h.match(/<section class="ck-hal/g) || []).length, 2);
  assert.ok(!h.includes('class="foot"') && !h.includes('class="cover"'));
  assert.ok(!/<li>عنوان \(ص/.test(h));   // daftar isi tanpa nomor halaman kitab asli
  const b = baganDocHtml('Mawaris', 'x', '# باب\n## قسم\nنص', modelKitab(item, '', { asal, bagan: true }), false);
  assert.match(b, /مُشَجَّرٌ لِمَادَّةِ/);
  assert.ok(!b.includes('class="cover"'));
});

test('model kitab berwarna sejak awal, hitam putih hanya kalau diminta; inti pembahasan jadi kotak', () => {
  const item = { slug: 'mawaris-washaya', tingkat: 3 }, md = '## باب\n### بحث\n#### عنوان\n**مُهِمٌّ:** خلاصة\n\nفقرة', buat = (o) => talkhisDocHtml('x', md, { layout: 'ringkas', color: false, ...modelKitab(item, md, { asal: '', ...o }) });
  const polos = buat({ warna: false }), warna = buat({});
  assert.ok(!polos.includes('#0f4c3a'), 'tanpa warna = hitam putih');
  assert.ok(warna.includes('#0f4c3a') && !warna.slice(warna.indexOf('<section class="ck-hal ck-sampul">')).includes('#111'), 'sampul & ajakan ikut warna');
  assert.match(warna, /<p class="tk-penting"><b>مُهِمٌّ:<\/b> خلاصة<\/p>\s*<p>فقرة<\/p>/);
});

test('talkhis baru di bank tanpa data sampul memakai kolom kitab, tingkat, dan fakultas', () => {
  const d = dataSampul({ slug: 'baru', maddah: 'Fiqh', kitab: 'الإقناع', tingkat: 2, fakultas: 'syariah', tahun: '2025/2026' });
  assert.deepEqual([d.maddah, d.kuliah, d.tingkat, d.tahun], ['الإقناع', 'كلية الشريعة', 'الْفِرْقَةُ الثَّانِيَةُ', '٢٠٢٥–٢٠٢٦م']);
});

test('jumlah halaman PDF: ada untuk talkhis yang sudah dihitung, kosong untuk yang belum', () => {
  assert.deepEqual(halamanPdf('ulum-quran'), [54, 28]);
  assert.equal(halamanPdf('baru'), null);
  assert.equal(halamanPdf('constructor'), null);
});

test('talkhis buatan pengguna: judul dirapikan & di-escape, kunci jawaban tidak dihitung, kertas A5', () => {
  assert.equal(judulMateri('Talkhis — Ushul_Fiqh  1.pdf'), 'Ushul Fiqh 1');
  assert.equal(judulMateri(''), 'تلخيص');
  assert.ok(judulMateri('a'.repeat(200)).length <= 90);
  const judul = 'x"}</style><script>1</script>';
  const m = modelPengguna(judul, MD, { asal, paper: 'A5' });
  const h = talkhisDocHtml(judul, MD, { paper: 'A5', ...m }, false);
  assert.ok(!h.includes('<script>') && (h.match(/<\/style>/g) || []).length === 1);
  assert.match(h, /عَدَدُ الْمَبَاحِثِ: ٢</);
  assert.match(m.css, /size: A5/);
});

test('sampul ma\'had memakai kelas Tsanawi, bukan "الفرقة" kuliah', () => {
  const d = dataSampul({ slug: 'mantiq-tsanawi-1', tingkat: 1, fakultas: 'umum', tahun: '2026/2027' });
  assert.equal(d.tingkat, 'الْأَوَّلُ الثَّانَوِيُّ');
  assert.equal(d.tahun, '٢٠٢٦–٢٠٢٧م');
  const t = dataSampul({ slug: 'tauhid-tsanawi-1', tingkat: 1, fakultas: 'umum', tahun: '2026/2027' });
  assert.equal(t.tingkat, 'الْأَوَّلُ الثَّانَوِيُّ');
  assert.equal(t.maddah, 'عِلْمُ التَّوْحِيدِ');
  const n = dataSampul({ slug: 'nahwu-tsanawi-1', tingkat: 1, fakultas: 'umum', tahun: '2026/2027' });
  assert.equal(n.tingkat, 'الْأَوَّلُ الثَّانَوِيُّ');
  assert.equal(n.maddah, 'عِلْمُ النَّحْوِ');
});

test('sampul Lughah tingkat 1: nama maddah, kuliah, dan jumlah halaman terisi', () => {
  for (const [slug, maddah] of [['qaah-bahts', 'قَاعَةُ الْبَحْثِ'], ['fan-maqal', 'فَنُّ الْمَقَالِ']]) {
    const d = dataSampul({ slug, tingkat: 1, fakultas: 'lughah', tahun: '2024/2025' });
    assert.equal(d.maddah, maddah);
    assert.equal(d.tingkat, 'الْفِرْقَةُ الْأُولَى');
    assert.equal(d.kuliah, 'كلية اللغة العربية · بنات');
    assert.match(d.kop, /\(بنات\)$/);
    assert.equal(halamanPdf(slug).length, 2);
  }
});

test('sampul Adab Syariah tingkat 4 banat: nama maddah, kuliah, dan jumlah halaman terisi', () => {
  const d = dataSampul({ slug: 'adab-syariah-4', tingkat: 4, fakultas: 'syariah', tahun: '2023/2024' });
  assert.equal(d.maddah, 'الْأَدَبُ');
  assert.equal(d.tingkat, 'الْفِرْقَةُ الرَّابِعَةُ');
  assert.equal(d.kuliah, 'الشريعة · بنات');
  assert.match(d.kop, /\(بنات\)$/);
  assert.deepEqual(halamanPdf('adab-syariah-4'), [46, 19]);
  assert.ok(modelKitab({ slug: 'adab-syariah-4', tingkat: 4 }, MD, { asal }).css.includes('#0f4c3a'), 'talkhis ini dicetak berwarna');
});

test('sampul Balaghah dan Qawaid Fiqhiyah Syariah tingkat 4 banat: terisi dan berwarna', () => {
  for (const [slug, maddah, halaman] of [['balaghah-syariah-4', 'الْبَلَاغَةُ', [40, 18]], ['qawaid-fiqhiyah-syariah-4', 'الْقَوَاعِدُ الْفِقْهِيَّةُ', [59, 22]]]) {
    const d = dataSampul({ slug, tingkat: 4, fakultas: 'syariah' });
    assert.equal(d.maddah, maddah);
    assert.equal(d.tingkat, 'الْفِرْقَةُ الرَّابِعَةُ');
    assert.equal(d.kuliah, 'الشريعة · بنات');
    assert.match(d.kop, /\(بنات\)$/);
    assert.deepEqual(halamanPdf(slug), halaman);
    assert.ok(modelKitab({ slug, tingkat: 4 }, MD, { asal }).css.includes('#0f4c3a'), 'talkhis ini dicetak berwarna');
  }
});

test('sampul Ilmu Lughah dan Arudh Lughah tingkat 1: terisi dan berwarna', () => {
  for (const [slug, maddah, kop, halaman] of [['ilmu-lughah-1', 'عِلْمُ اللُّغَةِ', 'علم اللغة', [44, 14]], ['arudh-qafiyah-1', 'الْعَرُوضُ وَالْقَافِيَةُ', 'العروض والقافية', [60, 14]]]) {
    const d = dataSampul({ slug, tingkat: 1, fakultas: 'lughah', tahun: '2025/2026' });
    assert.equal(d.maddah, maddah);
    assert.equal(d.tingkat, 'الْفِرْقَةُ الْأُولَى');
    assert.equal(d.kuliah, 'كلية اللغة العربية');
    assert.equal(d.kop, kop);
    assert.deepEqual(halamanPdf(slug), halaman);
    assert.ok(modelKitab({ slug, tingkat: 1 }, MD, { asal }).css.includes('#0f4c3a'), 'talkhis ini dicetak berwarna');
  }
});

test('sampul Qawaid Kulliyah Dirasat banat: terisi, menyebut penyusun mulazzamah, dan berwarna', () => {
  const item = { slug: 'qawaid-kulliyah-dirasat', fakultas: 'dirasat', tahun: '2026/2027' }, d = dataSampul(item);
  assert.equal(d.maddah, 'قَوَاعِدُ الْفِقْهِ الْكُلِّيَّةُ');
  assert.equal(d.tingkat, '');
  assert.match(d.kop, /\(بنات\)$/);
  assert.deepEqual(halamanPdf(item.slug), [85, 42]);
  const m = modelKitab(item, MD, { asal });
  assert.ok(m.css.includes('#0f4c3a'), 'talkhis ini dicetak berwarna');
  assert.ok(JSON.stringify(m).includes('بسملة محمد'), 'penyusun mulazzamah disebut di sampul');
});

test('sampul Dakhil fi Tafsir Ushuluddin tingkat 3: terisi, menyebut ujian tahun lalu, dan berwarna', () => {
  const item = { slug: 'dakhil-tafsir-3', tingkat: 3, fakultas: 'ushuluddin' }, d = dataSampul(item);
  assert.equal(d.maddah, 'الدَّخِيلُ فِي التَّفْسِيرِ');
  assert.equal(d.tingkat, 'الْفِرْقَةُ الثَّالِثَةُ');
  assert.equal(d.kop, 'الدخيل في التفسير');
  assert.deepEqual(halamanPdf(item.slug), [97, 49]);
  const m = modelKitab(item, MD, { asal });
  assert.ok(m.css.includes('#0f4c3a'), 'talkhis ini dicetak berwarna');
  assert.ok(JSON.stringify(m).includes('امتحان يناير'), 'sampul menyebut ujian tahun lalu');
});

test('sampul tiga maddah Adab Lughah tingkat 3: terisi, menyebut penyusun kitab, dan berwarna', () => {
  for (const [slug, kop, penyusun, halaman] of [['tarikh-adab-abbasi-3', 'تاريخ الأدب في العصر العباسي', 'الريدي', [113, 47]], ['adab-andalusi-3', 'الأدب الأندلسي ونصوصه', 'الدد', [129, 54]], ['nusus-abbasi-3', 'في النص الأدبي: العباسي والمملوكي', 'النوتي', [122, 47]]]) {
    const item = { slug, tingkat: 3, fakultas: 'lughah', tahun: '2025/2026' }, d = dataSampul(item), m = modelKitab(item, MD, { asal });
    assert.equal(d.kop, kop);
    assert.equal(d.tingkat, 'الْفِرْقَةُ الثَّالِثَةُ');
    assert.deepEqual(halamanPdf(slug), halaman);
    assert.ok(m.css.includes('#0f4c3a'), 'talkhis ini dicetak berwarna');
    assert.ok(JSON.stringify(m).includes(penyusun), 'penyusun kitab disebut di sampul');
  }
});

test('sampul Nahwu Sharaf Syariah tingkat 1: nama maddah, kuliah, dan jumlah halaman terisi', () => {
  const d = dataSampul({ slug: 'nahwu-sharaf-syariah', tingkat: 1, fakultas: 'syariah', tahun: '2025/2026' });
  assert.equal(d.maddah, 'النَّحْوُ وَالتَّصْرِيفُ');
  assert.equal(d.tingkat, 'الْفِرْقَةُ الْأُولَى');
  assert.equal(d.kuliah, 'قسم الشريعة الإسلامية');
  assert.deepEqual(halamanPdf('nahwu-sharaf-syariah'), [66, 26]);
});

test('tanpa sampul: tampilan klasik hanya judul di atas, tidak ada halaman sampul atau ajakan', () => {
  const h = talkhisDocHtml('أصول', MD, { cover: false }, false);
  assert.ok(!h.includes('class="cover"') && !h.includes('ck-hal'));
  assert.match(h, /<h1[^>]*>تلخيص أصول<\/h1>/);
});

test('dua tabel yang dipisah baris kosong tidak menyatu; satu tabel berbaris kosong tetap satu', () => {
  const n = (md) => (talkhisHtml(md).match(/<table/g) || []).length;
  assert.equal(n('| أ | ب |\n|---|---|\n| ١ | ٢ |\n\n| ج | د |\n|---|---|\n| ٣ | ٤ |'), 2);
  assert.equal(n('| أ | ب |\n|---|---|\n| ١ | ٢ |\n\n| ٣ | ٤ |'), 1);
});

test('babTalkhis: satu entri per bab; bab panjang dipecah di batas pembahasan tanpa kehilangan isi', async () => {
  const { babTalkhis } = await import('../src/talkhis-cetak.js');
  const topik = (n) => `### مسألة ${n}\n\n${'نص '.repeat(40)}\n\n`;
  const md = `## ﴿ الباب الأول ﴾\n\n${topik(1)}## الباب الثاني\n\n${topik(2)}${topik(3)}${topik(4)}`;
  assert.deepEqual(babTalkhis(md).map(b => b.judul), ['الباب الأول', 'الباب الثاني']);
  const kecil = babTalkhis(md, 300);
  assert.ok(kecil.length > 2 && kecil.every(b => b.teks.length <= 300));
  assert.match(kecil[1].judul, /^الباب الثاني \(1\/\d\)$/);
  const rapat = (s) => s.replace(/\s+/g, '');
  assert.equal(rapat(kecil.map(b => b.teks).join('')), rapat(md));
  assert.deepEqual(babTalkhis(''), []);
});
