// Misi harian Talqeeh Boardgame: misinya per tanggal, hitungannya, istiqamah, dan soal yang dulu salah.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/monopoli.js';
import * as H from '../src/monopoli-harian.js';
import { IKON } from '../src/monopoli-ikon.js';
import { t, _setLangForTest } from '../src/i18n.js';
import '../src/i18n/monopoli.js';

const HARI = Array.from({ length: 40 }, (_, i) => H.hariIni(new Date(2026, 11, 20 + i)));
const orang = ['aku', 'bot'].map((jenis, i) => ({ nama: jenis, jenis, rupa: { kode: 'kpj' }, keahlian: i ? 'thalib' : 'maba', lv: 1, barang: 'ransel' }));
const papan = () => M.mulai({ materi: 'm', peta: 'kairo', pemain: orang, rondeMaks: 8 });
const jawab = (s, benar, n = 1) => ({ ...s, pemain: s.pemain.map((p, i) => (i ? p : { ...p, jawab: p.jawab + n, benar: p.benar + (benar ? n : 0) })) });
// Menyelesaikan misi soal di hari itu.
const satuMisi = (tab, hari) => { const s = papan(); return H.catatLangkah(tab, s, jawab(s, true, 8), hari); };

test('tanggal mengikuti jam perangkat, dan selisihnya benar lewat ganti bulan dan tahun', () => {
  assert.equal(H.hariIni(new Date(2027, 0, 5, 23, 59)), '2027-01-05'); assert.equal(H.hariIni(new Date(2027, 0, 6, 0, 1)), '2027-01-06');
  assert.equal(H.selisih('2026-12-31', '2027-01-01'), 1); assert.equal(H.selisih('2027-02-28', '2027-03-01'), 1); assert.ok(Number.isNaN(H.selisih(null, '2027-01-01')));
});

test('tiga misi yang berbeda tiap hari, tetap untuk tanggal yang sama', () => {
  for (const h of HARI) for (const n of [0, 1, 9]) {
    const m = H.misiUntuk(h, n); assert.deepEqual(m, H.misiUntuk(h, n)); assert.equal(new Set(m.map(x => x[0])).size, 3, `${h}: misinya kembar`);
    assert.equal(m[2][0] === 'utang', n > 0); if (n) assert.equal(m[2][1], Math.min(3, n));
  }
  assert.ok(new Set(HARI.map(h => JSON.stringify(H.misiUntuk(h)))).size > 5);
});

test('misi selesai sekali saja, dan hadiahnya langsung masuk', () => {
  const hari = HARI[0], a = satuMisi({ poin: 7 }, hari); assert.deepEqual(a.kabar.slice(0, 2).map(k => k.jenis), H.misiUntuk(hari)[1][0] === 'deret' ? ['misi', 'misi'] : ['misi', 'istiqamah']);
  assert.equal(a.t.poin, 7 + a.kabar.reduce((n, k) => n + k.poin, 0)); assert.equal(a.t.harian.deret, 1);
  const s = papan(), b = H.catatLangkah(a.t, s, jawab(s, true, 5), hari); assert.ok(!b.kabar.some(k => k.jenis === 'misi' && k.misi.jenis === 'benar')); assert.ok(!b.kabar.some(k => k.jenis === 'istiqamah'));
  assert.deepEqual(H.catatLangkah(a.t, s, s, hari), { t: a.t, kabar: [] });
});

test('yang dihitung hanya langkah pemilik akun, dan rumah hasil tukar bukan membangun', () => {
  const s = papan(), hari = HARI[0], h = (b, a = s) => H.catatLangkah({}, a, b, hari).t.harian.h;
  assert.equal(h({ ...s, pemain: s.pemain.map((p, i) => (i ? { ...p, benar: 4, jawab: 4 } : p)) }).benar, 0);
  const punya = (p, lantai) => ({ ...s, milik: { 1: { p, lantai } } });
  assert.equal(h(punya(0, 1)).bangun, 1); assert.equal(h(punya(1, 1)).bangun, 0); assert.equal(h(punya(0, 2), punya(0, 1)).bangun, 1);
  assert.equal(h(punya(0, 2), punya(1, 2)).bangun, 0); assert.equal(h(punya(0, 1), punya(0, 2)).bangun, 0);
  assert.equal(h({ ...s, fase: 'selesai' }).selesai, 1);
  const x = jawab(s, true), y = jawab(x, false), z = jawab(y, true); let tab = {}; for (const [a, b] of [[s, x], [x, y], [y, z]]) tab = H.catatLangkah(tab, a, b, hari).t;
  assert.deepEqual([tab.harian.h.benar, tab.harian.h.deret, tab.harian.h.kini], [2, 1, 1]);
});

test('istiqamah: naik tiap hari, bolong sehari dimaafkan, lebih dari itu mulai lagi tanpa kehilangan poin', () => {
  let tab = {}; for (let i = 0; i < 8; i++) { const r = satuMisi(tab, HARI[i]), k = r.kabar.find(x => x.jenis === 'istiqamah'); assert.equal(k.hari, i + 1); assert.equal(k.poin, H.HADIAH_HARI[i % 7]); tab = r.t; }
  assert.equal(H.deretKini(tab, HARI[8]), 8); assert.ok(!H.dimaafkan(tab, HARI[8]));
  assert.ok(H.dimaafkan(tab, HARI[9])); assert.equal(satuMisi(tab, HARI[9]).t.harian.deret, 9);
  assert.equal(H.deretKini(tab, HARI[10]), 0); const lagi = satuMisi(tab, HARI[10]).t; assert.equal(lagi.harian.deret, 1); assert.equal(lagi.harian.terbaik, 8); assert.ok(lagi.poin > tab.poin);
  for (let i = 1; i < 7; i++) assert.ok(H.HADIAH_HARI[i] > H.HADIAH_HARI[i - 1]);
});

test('tujuh lampu mengikuti hitungannya', () => {
  const l = (tab, h) => H.lampu(tab, h), nyala = (x) => x.filter(y => y.nyala).length;
  assert.equal(nyala(l({}, HARI[0])), 0); assert.equal(l({}, HARI[0]).findIndex(x => x.kini), 0);
  let tab = {}; for (let i = 0; i < 9; i++) {
    const sebelum = l(tab, HARI[i]), k = sebelum.find(x => x.kini); tab = satuMisi(tab, HARI[i]).t; const x = l(tab, HARI[i]);
    assert.equal(k.hari, i + 1); assert.equal(nyala(x), i % 7 + 1); assert.ok(!x.some(y => y.kini)); assert.equal(x[i % 7].hari, i + 1);
  }
});

test('ketiganya selesai: bonus sekali', () => {
  const hari = HARI.find(h => H.misiUntuk(h)[1][0] === 'bangun' && H.misiUntuk(h, 2)[1][1] === 2), s = papan(); let r = H.catatLangkah({}, s, jawab(s, true, 8), hari, 2), semua = [...r.kabar];
  assert.deepEqual(r.t.harian.misi[2], ['utang', 2]);
  r = H.catatLangkah(r.t, s, { ...s, milik: { 1: { p: 0, lantai: 1 }, 2: { p: 0, lantai: 1 } } }, hari, 2); semua.push(...r.kabar);
  r = H.catatLunas(r.t, hari, 1); assert.deepEqual(r.kabar.map(k => k.jenis), ['lunas']); r = H.catatLunas(r.t, hari, 0); assert.deepEqual(r.kabar.map(k => k.jenis), ['lunas', 'misi', 'lengkap']); semua.push(...r.kabar);
  assert.equal(semua.filter(k => k.jenis === 'lengkap').length, 1); assert.ok(H.misiKini(r.t).every(m => m.selesai && m.n === m.target));
  assert.deepEqual(H.catatLunas(r.t, hari, 0).kabar.map(k => k.jenis), ['lunas']);
});

test('misi soal lama tidak pernah mustahil walau materinya dihapus', () => {
  const hari = HARI[0], a = H.segar({}, hari, 5); assert.deepEqual(a.harian.misi[2], ['utang', 3]); assert.equal(H.segar(a, hari, 3), a);
  assert.deepEqual(H.segar(a, hari, 1).harian.misi[2], ['utang', 1]); assert.notEqual(H.segar(a, hari, 0).harian.misi[2][0], 'utang');
  const satu = H.catatLunas(a, hari, 4).t; assert.deepEqual(H.segar(satu, hari, 0).harian.misi[2], ['utang', 1]);
  // Yang sudah jadi target 1 dan sudah dibetulkan selesai di catatan berikutnya.
  const s = papan(); assert.ok(H.catatLangkah(satu, s, jawab(s, false), hari, 0).t.harian.sudah[2]);
});

test('simpanan rusak atau dari hari lain diganti misi hari ini, istiqamahnya tetap', () => {
  for (const harian of [undefined, null, {}, { tgl: HARI[0], misi: [['aneh', 1]] }, { tgl: HARI[0], misi: 'x', sudah: [] }]) assert.equal(H.misiKini(H.segar({ harian }, HARI[0])).length, 3);
  const tab = satuMisi({}, HARI[0]).t, b = H.segar(tab, HARI[1]); assert.equal(b.harian.deret, 1); assert.ok(b.harian.sudah.every(x => !x)); assert.equal(b.poin, tab.poin);
  assert.deepEqual(M.rapikanTabungan(tab).harian, tab.harian);
});

test('soal yang salah di hari sebelumnya didahulukan dan tanggalnya dijaga', () => {
  const [k, i] = HARI, soal = Array.from({ length: 12 }, () => ({ level: 2 }));
  let ingat = M.catatSoal({}, 5, false, k); assert.equal(ingat[5].s, k); assert.ok(!M.utang(ingat[5], k)); assert.ok(M.utang(ingat[5], i));
  assert.equal(M.catatSoal(ingat, 5, false, i)[5].s, k, 'salah lagi: tetap dari hari pertama'); assert.equal(M.catatSoal(ingat, 5, true, i)[5].s, undefined);
  assert.ok(M.utang(M.catatSoal({}, 1, false)[1], i), 'catatan lama tanpa tanggal'); assert.ok(!M.utang({ k: 1 }, i)); assert.ok(!M.utang(undefined, i));
  for (const n of [0, 1, 2, 3]) ingat = M.catatSoal(ingat, n, true, k);
  const bab = { utama: new Set([8, 9]), boleh: new Set(soal.keys()) }; for (let x = 0; x < 20; x++) { assert.equal(M.pilihSoal(soal, ingat, 2, Math.random, bab, i), 5); assert.notEqual(M.pilihSoal(soal, ingat, 2, Math.random, bab, k), 5); }
  const materi = [{ id: 'a', judul: 'A', soal }, { id: 'b', judul: 'B', soal: soal.slice(0, 3) }], semua = { a: ingat, b: { 0: { k: 0, t: 1 }, 1: { k: 0, t: 2 }, 9: { k: 0, t: 3 } } };
  assert.deepEqual(H.daftarUtang(semua, materi, i).map(x => [x.id, x.n]), [['b', 2], ['a', 1]]); assert.equal(H.jumlahUtang(H.daftarUtang(semua, materi, i)), 3); assert.deepEqual(H.daftarUtang({}, materi, i), []);
});

test('ikon lampunya ada dan kalimatnya diterjemahkan', () => {
  assert.ok(IKON.includes?.('fanus') ?? Object.hasOwn(IKON, 'fanus'));
  for (const l of ['ms', 'en']) { _setLangForTest(l); for (const k of ['Betulkan {n} soal yang dulu salah', 'Bangun atau tambah lantai {n} kali', 'Selesaikan satu permainan', 'Dulu salah, poin dobel', 'Bolong sehari dimaafkan. Poin yang sudah didapat tidak pernah hilang.']) assert.notEqual(t(k, { n: 2 }), k.replace('{n}', 2), `${l}: ${k}`); }
  _setLangForTest('id');
});
