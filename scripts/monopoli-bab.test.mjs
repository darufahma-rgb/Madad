// Belajar sambil main: materinya dibagi per bab, dan soalnya cuma dari bab yang sudah dibaca (src/monopoli-bab.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/monopoli.js';
import * as B from '../src/monopoli-bab.js';
import { PRESETS } from '../src/arena-paket.js';

const satuKali = (bab, n) => assert.deepEqual(bab.flatMap(b => b.soal).sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i));
const main = () => M.mulai({ materi: 'm', pemain: [{ nama: 'a', jenis: 'aku' }, { nama: 'b', jenis: 'bot' }] });

test('paket bawaan: tiap soal ada di satu bab, dan tiap bab punya bacaan dan cukup soal', () => {
  for (const p of PRESETS) for (const ronde of Object.values(M.RONDE)) {
    const m = M.materiPaket(p), bab = B.daftarBab(m, ronde);
    satuKali(bab, m.soal.length); assert.equal(bab.length, 3, p.id);
    for (const b of bab) { assert.ok(b.soal.length >= B.SOAL_MIN); assert.ok(b.judul && b.bagian[0].isi.length > 300); }
  }
});

test('materi AI: nomor bab dari AI dipakai, bab yang soalnya sedikit digabung dengan tetangganya', () => {
  const soal = (bab) => ({ question: 'q', options: ['1', '2'], answer: 0, bab });
  const m = { id: 'x', ringkas: ['A', 'B', 'C', 'D'].map(h => ({ heading: h, body: `isi ${h}` })), istilah: [], kartu: [], soal: [1, 1, 1, 2, 3, 3, 3, 3, 4, 4, 4].map(soal) };
  const bab = B.daftarBab(m, 12); satuKali(bab, 11);
  assert.deepEqual(bab.map(b => b.bagian.map(x => x.judul).join('')), ['AB', 'C', 'D']);
  assert.ok(B.daftarBab({ ...m, soal: Array.from({ length: 24 }, (_, i) => soal(1 + (i % 4))) }, 8).length <= B.babMaks(8));
});

test('materi lama tanpa nomor bab dipasangkan dari kata-katanya', () => {
  const m = { id: 'lama', istilah: [{ term: 'Wudhu', def: 'bersuci dengan air' }], kartu: [],
    ringkas: [{ heading: 'Thaharah', arabic: 'الطَّهَارَةُ', body: 'Bersuci dengan wudhu, mandi, dan tayammum memakai debu.' }, { heading: 'Zakat', arabic: 'الزَّكَاةُ', body: 'Harta yang mencapai nishab dan haul wajib dikeluarkan untuk mustahiq.' }],
    soal: [['ما حكم التيمم؟', 'debu'], ['ما أركان الوضوء؟', 'wudhu'], ['ما الطهارة؟', 'bersuci'], ['ما النصاب؟', 'nishab harta'], ['متى تجب الزكاة؟', 'haul'], ['من يأخذ الزكاة؟', 'mustahiq']].map(([question, explanation]) => ({ question, explanation, options: ['a', 'b'], answer: 0 })) };
  const bab = B.daftarBab(m); satuKali(bab, 6);
  assert.deepEqual(bab.map(b => b.soal), [[0, 1, 2], [3, 4, 5]]); assert.equal(bab[0].istilah.length, 1);
  assert.deepEqual(B.daftarBab({ ...m, ringkas: [], istilah: [], kartu: [] }), [], 'tanpa bacaan: main seperti biasa');
  satuKali(B.daftarBab({ ...m, ringkas: [], kartu: [{ q: 'nishab', a: 'batas harta' }] }), 6);
});

test('soal yang keluar cuma dari bab yang sudah dibaca, dan bab barunya diutamakan', () => {
  const m = M.materiPaket(PRESETS[0]), bab = B.daftarBab(m); let s = B.mulaiBelajar(main(), bab.length), ingat = {};
  for (let n = 0; n < 40; n++) { const i = M.pilihSoal(m.soal, ingat, 1 + (n % 3), Math.random, B.soalBab(s, bab)); assert.ok(bab[0].soal.includes(i)); ingat = M.catatSoal(ingat, i, n % 4 > 0); }
  s = B.jawabPaham({ ...B.sudahBaca(s), ronde: 2 }, true, bab.length); assert.equal(s.belajar.bab, 1);
  let baru = 0; for (let n = 0; n < 40; n++) { const i = M.pilihSoal(m.soal, ingat, 1 + (n % 3), Math.random, B.soalBab(s, bab)); assert.ok(!bab[2].soal.includes(i)); if (bab[1].soal.includes(i)) baru++; ingat = M.catatSoal(ingat, i, true); }
  assert.ok(baru >= 15, `soal bab baru cuma ${baru}`);
  assert.equal(B.soalBab(main(), bab), null, 'permainan lama tanpa bab: semua soal boleh');
});

test('tiap putaran baru ditanya sekali: belum paham mengulang babnya, sudah paham membuka bab berikutnya', () => {
  let s = B.mulaiBelajar(main(), 2); assert.equal(B.harusBaca(s), true); assert.equal(B.harusTanya({ ...s, ronde: 2 }), false, 'dibaca dulu');
  s = B.sudahBaca(s); assert.equal(B.harusBaca(s), false); assert.equal(B.harusTanya(s), false, 'putaran pertama belum ditanya');
  s = B.catatBelajar(B.catatBelajar(s, 4, false), 5, true); assert.deepEqual([s.belajar.benar, s.belajar.jawab, s.belajar.keliru], [1, 2, [4]]);
  s = { ...s, ronde: 2 }; assert.equal(B.harusTanya(s), true); assert.equal(B.harusTanya({ ...s, fase: 'tiba' }), false);
  s = B.jawabPaham(s, false, 2); assert.deepEqual([s.belajar.bab, s.belajar.baca, s.belajar.ulang, s.belajar.jawab], [0, true, 1, 0]);
  s = B.sudahBaca(s); assert.equal(B.harusTanya(s), false, 'putaran ini sudah ditanya');
  s = B.sudahBaca(B.jawabPaham({ ...s, ronde: 3 }, true, 2)); assert.deepEqual([s.belajar.bab, s.belajar.paham], [1, [0]]);
  s = B.jawabPaham({ ...s, ronde: 4 }, true, 2); assert.equal(s.belajar.bab, null); assert.equal(B.harusBaca(s), false); assert.equal(B.harusTanya({ ...s, ronde: 9 }), false); assert.equal(B.soalBab(s, []), null);
  assert.deepEqual(M.bacaSimpanan(JSON.stringify(s)).belajar, s.belajar, 'ikut tersimpan');
  assert.equal(B.mulaiBelajar(main(), 0).belajar, undefined);
});
