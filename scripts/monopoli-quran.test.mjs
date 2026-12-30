// Materi Sambung Ayat: teksnya utuh, lanjutannya benar, pengecohnya pasti salah, dan tingkatnya berbeda.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as M from '../src/monopoli.js';
import * as B from '../src/monopoli-bab.js';
import { SURAH } from '../src/quran-juz.js';
import { POLOS, SAMBUNG, babMurajaah, pengecoh, soalAyat } from '../src/monopoli-quran.js';
import { bukaMateri, kemasMateri } from '../src/monopoli-ruang.js';

const JUMLAH = [7, 141, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
const semua = SURAH.flatMap(s => s.ayat.map((teks, i) => ({ s: s.no, n: i + 1, teks }))), bersih = (o) => o.replace(/^… | …$/g, '');

test('juz 1 dan 30 lengkap, dan teksnya tidak berubah dari berkas Tanzil', () => {
  assert.deepEqual(SURAH.map(s => s.no), [1, 2, ...Array.from({ length: 37 }, (_, i) => i + 78)]); assert.deepEqual(SURAH.map(s => s.ayat.length), JUMLAH); assert.equal(semua.length, 712);
  const isi = readFileSync(new URL('../src/quran-juz.js', import.meta.url), 'utf8'); assert.match(isi, /Copyright \(C\) 2007-\d+ Tanzil Project/); assert.match(isi, /CHANGING IT IS NOT ALLOWED/);
  assert.equal(createHash('sha256').update(JSON.stringify(SURAH.map(s => [s.no, s.basmalah, s.ayat]))).digest('hex'), '0b427b7967ddcdc34251a0acaf0f758aa0e9ebf9fc244d53a760be3b3bffc41e');
});

test('tiap soal: lanjutannya memang ayat berikutnya, dan potongannya utuh dari teks aslinya', () => {
  assert.equal(SAMBUNG.length, 2);
  for (const m of SAMBUNG) {
    assert.equal(M.soalSah(m.soal).length, m.soal.length); assert.ok(m.soal.length > (m.sambung === 1 ? 105 : 520)); assert.equal(new Set(m.soal.map(q => q.ayat)).size, m.soal.length);
    for (const q of m.soal) {
      const x = semua[q.ayat], y = semua[q.ayat + 1]; assert.equal(x.s, y.s); assert.equal(x.s < 3, m.sambung === 1);
      assert.ok(x.teks.endsWith(bersih(q.question))); assert.ok(y.teks.startsWith(bersih(q.options[0]))); assert.equal(q.question.startsWith('… '), x.teks !== bersih(q.question));
      // Yang dipotong berhenti di tanda waqaf, tidak pernah di tengah kalimat.
      if (q.options[0].endsWith(' …')) { assert.match(y.teks.slice(bersih(q.options[0]).length), /^\s*[\u06D6\u06D7\u06D8\u06DA]/); assert.ok(q.explanation.endsWith(y.teks)); }
      if (q.question.startsWith('… ')) assert.match(x.teks.slice(0, -bersih(q.question).length), /[\u06D6\u06D7\u06D8\u06DA]\s*$/);
    }
  }
});

test('pilihannya cuma satu yang benar, termasuk untuk ayat yang bunyinya kembar', () => {
  const lanjutan = new Map(); semua.forEach((x, i) => { if (semua[i + 1]?.s === x.s) { const k = POLOS(x.teks); lanjutan.set(k, [...(lanjutan.get(k) || []), POLOS(semua[i + 1].teks)]); } });
  assert.ok([...lanjutan.values()].some(x => x.length > 1));
  for (const m of SAMBUNG) for (const q of m.soal) for (const tingkat of [1, 2, 3]) {
    const x = soalAyat(q, tingkat); assert.equal(x.options.length, 4); assert.equal(new Set(x.options.map(POLOS)).size, 4); assert.equal(x.options[x.answer], q.options[0]);
    const benar = lanjutan.get(POLOS(semua[q.ayat].teks)); x.options.forEach((o, i) => { if (i !== x.answer) assert.ok(!benar.some(b => b.startsWith(POLOS(o))), `${q.questionTranslation}: ${o}`); });
  }
});

test('pengecoh tidak pernah berbunyi sama dengan lanjutan sah dari ayat kembarannya (Al-Infithar 13 dan Al-Muthaffifin 35)', () => {
  const q = SAMBUNG[0].soal.find(x => x.questionTranslation === 'QS Al-Infithar 13'), i = q.ayat, larangan = POLOS(semua.find(x => x.s === 83 && x.n === 35).teks);
  assert.equal(POLOS(semua[i].teks), POLOS(semua.find(x => x.s === 83 && x.n === 22).teks));
  const x = { ...semua[i], i, s: SURAH.findIndex(s => s.no === 82), akhir: q.question };
  // Diminta sebanyak mungkin, jadi semua calon yang boleh dipakai ikut keluar.
  for (const g of [1, 2, 3]) for (let u = 0; u < 60; u++) assert.ok(!pengecoh(x, 160, g).some(o => POLOS(o) === larangan));
});

test('soal bangun: benar/salah, dua pilihan, tiga pilihan; nama surah disembunyikan di tingkat sulit', () => {
  const q = SAMBUNG[0].soal[100], nama = q.questionTranslation.replace(/^QS | \d+$/g, ''), lihat = new Set();
  for (let i = 0; i < 40; i++) { const x = soalAyat(q, 1, true); assert.equal(x.cepat, 'bs'); assert.equal(x.answer, x.isi.teks === x.kunci.teks ? 0 : 1); lihat.add(x.answer); assert.ok(x.tanya.includes(nama)); }
  assert.equal(lihat.size, 2);
  for (const [g, n] of [[2, 2], [3, 3]]) { const x = soalAyat(q, g, true); assert.equal(x.options.length, n); assert.equal(x.options[x.answer].teks, x.kunci.teks); assert.equal(x.tanya.includes(nama), g === 2); assert.equal(!!x.hint, g === 3); }
});

test('makin sulit, pengecohnya makin dekat; dan soalnya diacak dari seluruh juz', () => {
  const m = SAMBUNG[0], surah = (teks) => semua.find(z => z.teks.startsWith(bersih(teks))).s, dekat = (g) => m.soal.slice(0, 200).flatMap(q => soalAyat(q, g).options.filter(o => o !== q.options[0]).map(o => surah(o) === semua[q.ayat].s)).filter(Boolean).length;
  assert.ok(dekat(1) < dekat(2)); assert.ok(dekat(3) > dekat(1));
  const keluar = new Set(); let ingat = {}; for (let i = 0; i < 60; i++) { const n = M.pilihSoal(m.soal, ingat, 1 + (i % 3)); keluar.add(semua[m.soal[n].ayat].s); ingat = M.catatSoal(ingat, n, true); }
  assert.ok(keluar.size > 12, `${keluar.size} surah`); assert.equal(Object.keys(ingat).length, 60);
});

test('murajaahnya memuat semua ayat sekali dan berurutan, dan permainannya tanpa bab', () => {
  const dibaca = []; for (const m of [SAMBUNG[1], SAMBUNG[0]]) {
    const bab = babMurajaah(m); assert.deepEqual(B.daftarBab(m), []);
    for (const b of bab) for (const h of B.halamanBab(b)) { assert.equal(h.basmalah ? h.ayat[0][0] : 1, 1); dibaca.push(...h.ayat.map(a => a[1])); }
    assert.ok(M.daftarKartu(m).length > 30); assert.equal(bukaMateri(kemasMateri(m), SAMBUNG), m);
  }
  assert.deepEqual(dibaca, semua.map(x => x.teks));
});
