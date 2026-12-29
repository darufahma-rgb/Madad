// Jawaban AI dengan markdown yang meleset tetap tampil rapi (src/components/aiMarkdown.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marked } from 'marked';
import { tidyAiMarkdown, inlineParts, inlineGroups, plainAi } from '../src/components/aiMarkdown.js';

const html = (md) => marked.parse(tidyAiMarkdown(md), { gfm: true, breaks: true });
const flat = (raw) => inlineParts(raw).map(p => (p.br ? '\n' : p.bold ? `[${p.text}]` : p.text)).join('');

test('tebal yang menempel ke huruf atau berspasi tidak menyisakan bintang', () => {
  for (const md of ['**الإجماع:**هو اتفاق المجتهدين', '**"qath\'i"**nya jelas', 'Ini ** penting ** sekali', '***Kuat*** dan **biasa**', '- **Intinya:** satu kalimat', '**belum ditutup']) {
    assert.ok(!html(md).includes('*'), md);
  }
  assert.match(html('**الإجماع:**هو'), /<strong>الإجماع:<\/strong> هو/);
  assert.match(html('pakai `a ** b` di sini'), /<code>a \*\* b<\/code>/);
});

test('judul tanpa spasi, butir bulat, dan "\\n" yang tertulis sebagai huruf dirapikan', () => {
  assert.match(html('##Ta\'rif\nisi'), /<h2[^>]*>Ta/);
  assert.equal((html('• satu\n● dua\n-tiga').match(/<li>/g) || []).length, 3);
  assert.ok(!html('> نص\\n↳ arti\\n\\n> نص ثان').includes('\\n'));
  assert.match(html('Umur -5 derajat'), /-5/);
  assert.match(html('teks\n\n---\n\nteks'), /<hr>/);
});

test('tabel tanpa garis pemisah, terputus baris kosong, atau menempel ke teks tetap jadi tabel', () => {
  const a = html('Bandingkan:\n| Aspek | Hanafi |\n| Hukum | wajib |\n| Dalil | nash |\nKesimpulannya jelas.');
  assert.equal((a.match(/<tr>/g) || []).length, 3);
  assert.ok(!a.includes('|'));
  assert.match(a, /<p>Kesimpulannya jelas\.<\/p>/);
  const b = html('| A | B | C |\n|---|---|\n\n| 1 | 2 | 3 |');
  assert.equal((b.match(/<td>/g) || []).length, 3);
  assert.ok(!html('Rumus | biasa saja').includes('<table'));
  assert.equal((html('| A | B |\n|---|---|\n| 1 | 2 |\n\n| C | D |\n|---|---|\n| 3 | 4 |').match(/<table>/g) || []).length, 2);
});

test('kalimat biasa di bawah kutipan tidak ikut masuk kotak; terjemah "↳" tetap di dalam', () => {
  const out = tidyAiMarkdown('> اتفاق المجتهدين\n↳ kesepakatan para mujtahid\nJadi intinya sepakat.');
  assert.equal(out, '> اتفاق المجتهدين\n> ↳ kesepakatan para mujtahid\n\nJadi intinya sepakat.');
});

test('rumus LaTeX jadi tanda biasa, uang dan blok kode tidak disentuh', () => {
  assert.equal(tidyAiMarkdown('sebab $\\rightarrow$ akibat'), 'sebab → akibat');
  assert.equal(tidyAiMarkdown('bagian $\\frac{1}{2}$'), 'bagian 1/2');
  assert.equal(tidyAiMarkdown('harga $5 sampai $10'), 'harga $5 sampai $10');
  const code = '```grafik\n{"a":"**x**"}\n```';
  assert.equal(tidyAiMarkdown(code), code);
  assert.equal(tidyAiMarkdown('```markdown\n## Judul\nisi\n```'), '## Judul\nisi');
});

test('teks yang sudah rapi tidak berubah', () => {
  const md = "## Poin Inti\n- satu → dua\n- tiga\n\n> نص عربي\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n1. pertama\n2. kedua";
  assert.equal(tidyAiMarkdown(md), md);
  assert.equal(tidyAiMarkdown(''), '');
  assert.equal(tidyAiMarkdown(null), '');
});

test('teks pendek: tebal jadi tebal, tanda lain hilang, baris baru tetap', () => {
  assert.equal(flat('**Kurang:** dalilnya `nash` belum ada'), '[Kurang:] dalilnya nash belum ada');
  assert.equal(flat('- satu\n- dua'), 'satu\ndua');
  assert.equal(flat('baris<br>kedua'), 'baris\nkedua');
  assert.equal(flat('sebut *ta\'rif* dulu'), "sebut ta'rif dulu");
  assert.equal(flat('2*3*4'), '2*3*4');
  assert.equal(flat('**sisa'), 'sisa');
  assert.deepEqual(inlineParts(null), []);
});

test('ungkapan Arab yang terpotong tebal tetap satu kelompok, istilah Arab yang terpisah kata Latin tidak', () => {
  const show = (raw) => inlineGroups(raw).map(g => (g.br ? '|' : `${g.ar ? 'ar' : 'id'}(${g.items.map(p => p.text).join('')})`)).join('');
  assert.equal(show('Belum menyebut **الإجماع:**حجة di awal'), 'id(Belum menyebut )ar(الإجماع: حجة)id( di awal)');
  assert.equal(show('beda الواجب dan الفرض'), 'id(beda )ar(الواجب)id( dan )ar(الفرض)');
  assert.equal(show('**الركن:** النية.\nartinya niat'), 'ar(الركن: النية.)|id(artinya niat)');
});

test('teks polos: tanda markdown hilang, teks tanpa tanda (termasuk ayat) tidak berubah sama sekali', () => {
  assert.equal(plainAi('**الواجب** هو `ما`'), 'الواجب هو ما');
  assert.equal(plainAi('awal **tebal** '), 'awal tebal ');
  assert.equal(plainAi('satu\\ndua'), 'satu\ndua');
  for (const s of [' ﴿ ٱلْحَمْدُ لِلَّهِ ﴾ ', '- butir', '2 * 3 * 4', '', 'a\u200fb']) assert.equal(plainAi(s), s);
  assert.equal(plainAi(null), '');
});
