// Simulasi tahriri: pemilihan soal, paralel terbatas, dan pembersih laporan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickQuestions, runLimited, bankBlocks, bankQuestions, bankMaddahs, bankWeakness, isEssayLike, cleanSoalText } from '../src/tahriri-utils.js';
import { cleanTahririReport, tahririTaqdir } from '../api/_lib/ai-partner/sanitize.js';

const essays = Array.from({ length: 8 }, (_, i) => ({ soal_ar: `س${i}` }));

test('soal yang belum pernah dikerjakan dan nilainya rendah diutamakan, tanpa duplikat', () => {
  const pool = essays.map((e, i) => ({ ...e, index: i }));
  const attempts = [{ index: 0, skor: 9 }, { index: 1, skor: 4 }, { index: 2, skor: 8 }, { index: 3, skor: 6 }];
  const best = (q) => attempts.filter(a => a.index === q.index).reduce((m, a) => Math.max(m, a.skor), -1);
  for (let k = 0; k < 20; k++) {
    const picked = pickQuestions(pool, 3, best);
    assert.equal(new Set(picked.map(q => q.index)).size, 3);
    for (const q of picked) assert.ok(q.index >= 4, `soal ${q.index} sudah bernilai bagus padahal ada yang belum dikerjakan`);
  }
  const five = pickQuestions(pool, 5, best);
  assert.ok(five.some(q => q.index === 1), 'nilai terendah (4) ikut terpilih setelah yang belum dikerjakan habis');
  assert.equal(pickQuestions(pool.slice(0, 2), 5, best).length, 2);
});

test('runLimited: paling banyak 3 sekaligus, hasil sesuai urutan masukan', async () => {
  let inflight = 0, peak = 0;
  const out = await runLimited([1, 2, 3, 4, 5, 6, 7], 3, async (n) => { inflight++; peak = Math.max(peak, inflight); await new Promise(r => setTimeout(r, 10 * (8 - n))); inflight--; return n * 2; });
  assert.equal(peak, 3);
  assert.deepEqual(out, [2, 4, 6, 8, 10, 12, 14]);
});

test('predikat Azhar dari skor', () => {
  assert.equal(tahririTaqdir(90), 'ممتاز');
  assert.equal(tahririTaqdir(75), 'جيد جدا');
  assert.equal(tahririTaqdir(65), 'جيد');
  assert.equal(tahririTaqdir(50), 'مقبول');
  assert.equal(tahririTaqdir(49), 'ضعيف');
});

test('laporan tahriri: aspek dibatasi 0–10, daftar dipangkas, data rusak ditolak', () => {
  const r = cleanTahririReport({ aspek: { isi: 14, istilah: -2, dalil: '7', sistematika: 6.4 }, ringkasan: 'ok', kekuatan: ['a', 'b', 'c', 'd', 'e', 'f'], saran: ['x', 3] });
  assert.deepEqual(r.aspek, { isi: 10, istilah: 0, dalil: 7, sistematika: 6, bahasa_arab: 0 });
  assert.equal(r.kekuatan.length, 4);
  assert.deepEqual(r.saran, ['x']);
  assert.equal(r.pola, '');
  assert.equal(cleanTahririReport(null), null);
  assert.equal(cleanTahririReport([1]), null);
});

test('terjemah talkhis: prompt memuat aturan format yang menjaga keterbacaan, dan versi format tercatat', async () => {
  const { TRANSLATE_PROMPT, TRANSLATE_FMT } = await import('../api/_lib/ai-partner/talkhis.js');
  assert.equal(TRANSLATE_FMT, 2);
  for (const rule of ['JANGAN huruf kapital semua', 'HANYA terjemah Indonesia', 'Definisi, Masalah-masalah', '**Jumhur:**', 'tanpa pengantar']) {
    assert.ok(TRANSLATE_PROMPT.includes(rule), rule);
  }
});

const row = (over = {}) => ({
  id: 'r1', maddah_nama: 'Ushul Fiqh', fakultas: 'Syariah', tahun: '2024', fashl: 'awwal',
  soal: 'judul sisa\n[SOAL_ARAB]\n**عَرِّفِ** الْمُجْمَلَ اصْطِلَاحًا وَبَيِّنْ حُكْمَهُ\n[ARTI]\nDefinisikan al-mujmal dan jelaskan hukumnya.\n[SOAL_ARAB]\nاُذْكُرْ أَنْوَاعَ الْبَيَانِ مَعَ الدَّلِيلِ\n[SOAL_ARAB]\n1) أ\n',
  arti_soal: ['Definisikan al-mujmal.', 'Sebutkan jenis bayan.'], jawaban: ['الْمُجْمَلُ مَا لَمْ تَتَّضِحْ دَلَالَتُهُ', ''], ...over,
});

test('bank soal: blok soal diurai, jawaban resmi & terjemah per nomor dipasangkan, markdown dibuang', () => {
  const blocks = bankBlocks(row());
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].arab, 'عَرِّفِ الْمُجْمَلَ اصْطِلَاحًا وَبَيِّنْ حُكْمَهُ');
  assert.equal(blocks[0].arti, 'Definisikan al-mujmal.');
  assert.equal(blocks[0].jawaban, 'الْمُجْمَلُ مَا لَمْ تَتَّضِحْ دَلَالَتُهُ');
  assert.equal(blocks[1].jawaban, '');
  assert.deepEqual(bankBlocks({ soal: 'نص بلا علامة طويل بما يكفي' }).map(b => b.arab), ['نص بلا علامة طويل بما يكفي']);
  assert.deepEqual(bankBlocks({}), []);
  assert.equal(cleanSoalText('**a** [b]\n\n\n\nc'), 'a b\n\nc');
});

test('bank soal: hanya soal berteks Arab cukup yang jadi soal tahriri; kunci unik; pengelompokan mata kuliah', () => {
  const qs = bankQuestions([row(), row({ id: 'r2', maddah_nama: 'Nahwu', tahun: '2023' })]);
  assert.equal(qs.length, 4);               // blok "1) أ" (terlalu pendek) dibuang di tiap baris
  assert.equal(new Set(qs.map(q => q.key)).size, 4);
  assert.ok(!isEssayLike('1) أ'));
  assert.ok(isEssayLike('اُذْكُرْ أَنْوَاعَ الْبَيَانِ'));
  const groups = bankMaddahs(qs);
  assert.deepEqual(groups.map(g => [g.maddah, g.count]), [['Nahwu', 2], ['Ushul Fiqh', 2]]);
  assert.deepEqual(groups.find(g => g.maddah === 'Nahwu').years, ['2023']);
});

test('bank soal: yang ditandai "masih bingung" paling diutamakan, "paham" paling akhir', () => {
  const qs = bankQuestions([row()]);
  const weak = bankWeakness({ 'r1-0': 'paham', 'r1-1': 'belum' });
  const picked = pickQuestions(qs, 1, weak);
  assert.equal(picked[0].i, 1);
  assert.ok(weak(qs[0]) > weak(qs[1]));
});
