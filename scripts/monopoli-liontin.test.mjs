/* Liontin, Kartu Khusus dari petak Kejutan, dan Syu'un sebagai penjara (src/monopoli-liontin.js, src/monopoli.js).
   Jalankan: node --test scripts/monopoli-liontin.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/monopoli.js';
import * as L from '../src/monopoli-liontin.js';
import { HARGA, kunciToko } from '../src/monopoli-harga.js';
import { IKON3D } from '../src/monopoli-lembar.js';
import { t, _setLangForTest } from '../src/i18n.js';
import '../src/i18n/monopoli.js';
import { rapikanOrang } from '../src/monopoli-ruang.js';

const mulai = (liontin = [[], [], []], x = {}) => ({ ...M.mulai({ materi: 'x', bibit: 5, pemain: liontin.map((l, i) => ({ nama: `P${i}`, jenis: i ? 'bot' : 'aku', keahlian: 'maba', barang: 'ransel', liontin: l, rupa: { kode: 'kpj' } })) }), ...x });
const petak = (jenis) => M.PETAK.findIndex(p => p.jenis === jenis), salin = (x) => JSON.parse(JSON.stringify(x));
const ubah = (s, i, x) => ({ ...s, pemain: s.pemain.map((p, n) => (n === i ? { ...p, ...x } : p)) });
// Pemain pertama baru berhenti di Kejutan dengan tiga kartu yang sama.
const diKejutan = (s, kode) => ({ ...ubah(s, 0, { pos: petak('kejutan') }), fase: 'tiba', tiba: { jenis: 'kejutan', petak: petak('kejutan'), nomor: 0, uang: 0, tumpuk: [kode, kode, kode] } });
const acakan = (b) => () => { b = (Math.imul(b, 1664525) + 1013904223) >>> 0; return b / 2 ** 32; };

test('sepuluh barang andalan: tiga dari awal, sisanya dijual dengan harga tetap dan bisa didapat gratis', () => {
  assert.equal(Object.keys(L.LIONTIN).length, 10); assert.equal(L.LIONTIN_AWAL.length, 3);
  assert.deepEqual(Object.keys(HARGA.liontin).sort(), Object.keys(L.LIONTIN).filter(k => L.LIONTIN[k].syarat).sort());
  assert.equal(kunciToko('liontin', 'kubah'), 'barang:liontinkubah');
  const seni = fs.readFileSync(new URL('../src/monopoli-liontin-art.jsx', import.meta.url), 'utf8'); for (const k of Object.keys(L.LIONTIN)) assert.match(seni, new RegExp(`^  ${k}: <>`, 'm'), `${k} belum digambar`);
  for (const [k, x] of Object.entries(L.KARTU)) assert.ok(IKON3D.includes(x.gambar), `${k}: ikon ${x.gambar} tidak ada`);
  assert.deepEqual(L.liontinKu({}, undefined), ['sabit', 'pena']); assert.deepEqual(L.liontinKu({}, ['kubah', 'nil']), ['nil']); assert.deepEqual(L.liontinKu({}, []), []);
  assert.deepEqual(L.liontinKu({ beli: ['barang:liontinkubah'] }, ['kubah', 'nil']), ['kubah', 'nil']);
  assert.equal(L.koleksiLiontin({ benar: 80 }).find(x => x.kode === 'gerbang').buka, true);
});

test('nama dan keterangannya diterjemahkan', () => {
  for (const l of ['ms', 'en']) { _setLangForTest(l); for (const d of [L.LIONTIN, L.KARTU]) for (const [k, x] of Object.entries(d)) assert.ok(t(x.ket) !== x.ket || (l === 'ms' && k === 'kitab'), `${l}/${k}`); }   // kalimat Kitab Turats memang sama dalam bahasa Melayu _setLangForTest('id');
});

test('dipilih sebelum main, paling banyak dua, dan yang tidak dikenal dibuang', () => {
  const s = M.pasangLiontin(mulai(), 0, ['nil', 'ngawur', 'pena', 'sabit']); assert.deepEqual(s.pemain[0].liontin, { nil: 3, pena: 3 });
  assert.deepEqual(rapikanOrang({ id: 'A1B2C3D4', nama: 'A', saat: 1, liontin: ['nil', 'nil', '__proto__', 'pena', 'sabit'] }).liontin, ['nil', 'pena']);
});

test('tiap liontin memberi yang tertulis, lalu habis', () => {
  const s = mulai([['nil', 'pena'], ['gerbang'], []], { milik: { 1: { p: 1, lantai: 2 } } }), naik = (x) => M.pilihPetak(M.ambilKartu(diKejutan(x, 'terbang'), 0), 1), polos = naik(ubah(ubah(s, 0, { liontin: {} }), 1, { liontin: {} })).tiba.harga;
  // Lempar sampai berhenti di petak 1 lewat tramco gratis: biayanya kena gerbang pemiliknya dan nil penumpangnya.
  const b = naik(s); assert.equal(b.tiba.jenis, 'mampir'); assert.ok(b.tiba.nil && b.tiba.gerbang);
  assert.ok(Math.abs(b.tiba.harga - polos * L.LIONTIN.gerbang.nilai * L.LIONTIN.nil.nilai) <= 100); assert.equal(b.pemain[0].liontin.nil, 2); assert.equal(b.pemain[1].liontin.gerbang, 2);
  assert.deepEqual(M.nyalaBaru(s, b).map(x => x.kode).sort(), ['gerbang', 'nil']);
  const k = M.bayarSaja(ubah(b, 0, { karneh: 1 }), true); assert.equal(k.pemain[0].liontin.nil, 3); assert.equal(k.pemain[1].liontin.gerbang, 3);   // karneh membatalkan biayanya
  const c = M.ambilKartu(diKejutan(s, 'tantang'), 0), d = M.jawab(c, true); assert.equal(d.pemain[0].uang - c.pemain[0].uang, L.TANTANGAN + L.LIONTIN.pena.nilai); assert.equal(d.pemain[0].liontin.pena, 2);
  assert.equal(M.jawab(c, false).pemain[0].uang, c.pemain[0].uang);
});

test('kartu tertutup: dua khusus yang berbeda dan satu kabar, isinya tetap untuk bibit yang sama', () => {
  let ada = 0; for (let b = 1; b < 60; b++) {
    const jalan = () => { let s = { ...mulai(), bibit: b * 7919 }; const a = acakan(b); for (let n = 0; n < 60 && !s.tiba?.tumpuk; n++) s = s.fase === 'lempar' ? M.lempar(s, a()) : M.lanjut(s); return s; };
    const s = jalan(), x = s.tiba?.tumpuk; if (!x) continue; ada++; assert.deepEqual(jalan().tiba.tumpuk, x);
    assert.equal(x.length, 3); assert.equal(x.filter(k => k == null).length, 1); assert.equal(new Set(x).size, 3);
    for (const k of x) if (k) assert.ok(M.kartuBerguna(s, s.giliran).includes(k));
  }
  assert.ok(ada > 30);
});

test('kartu simpanan: bebas dari Syu\'un, gembok menahan penukaran, kupon memotong separuh', () => {
  const s = mulai(undefined, { milik: { 1: { p: 0, lantai: 1 }, 14: { p: 1, lantai: 3 } } }), b = M.ambilKartu(diKejutan(s, 'bebas'), 1); assert.equal(b.pemain[0].simpan.bebas, 1); assert.ok(b.tiba.selesai);
  const j = M.ambilKartu(diKejutan(ubah(ubah(s, 1, { simpan: { bebas: 1 }, uang: 90000 }), 2, { uang: 100 }), 'jemput'), 0); assert.equal(j.tiba.ditolak, 'bebas'); assert.equal(j.pemain[1].antre, false);
  const g = M.pilihPetak(M.ambilKartu(diKejutan(ubah(s, 1, { simpan: { perisai: 1 } }), 'tukar'), 0), 14); assert.equal(g.tiba.ditolak, 'perisai'); assert.equal(g.milik[14].p, 1); assert.equal(g.pemain[1].simpan.perisai, 0);
  assert.equal(M.hargaBangun(ubah(s, 0, { simpan: { kupon: 1 } }), 4, 0, 0, 1) * 2 - M.hargaBangun(s, 4, 0, 0, 1) <= 100, true);
});

test('tukar kunci menukar dua rumah dan diumumkan sekali, bukan sebagai ambil alih', () => {
  const s = mulai(undefined, { milik: { 1: { p: 0, lantai: 1 }, 14: { p: 1, lantai: 3 } } }), a = M.ambilKartu(diKejutan(s, 'tukar'), 0); assert.equal(a.tiba.milikku, 1);
  const b = M.pilihPetak(a, 14); assert.equal(b.milik[14].p, 0); assert.equal(b.milik[1].p, 1); assert.deepEqual(M.kejadian(a, b).filter(x => ['tukar', 'rebut'].includes(x.jenis)).map(x => [x.jenis, x.siapa, x.dari, x.petak]), [['tukar', 0, 1, 14]]);
});

test("panggilan Syu'un menahan lawan terkaya; surat izin menolaknya", () => {
  const s = ubah(mulai(), 2, { uang: 90000 }), a = diKejutan(s, 'jemput'), b = M.ambilKartu(a, 2); assert.equal(b.tiba.sasaran, 2); assert.ok(b.pemain[2].antre); assert.equal(b.pemain[2].pos, petak('syuun')); assert.deepEqual(M.kejadian(a, b).map(x => x.jenis), ['jemput']);
  const c = M.ambilKartu(diKejutan(ubah(s, 2, { izin: 1 }), 'jemput'), 0); assert.equal(c.tiba.ditolak, 'izin'); assert.equal(c.pemain[2].izin, 0); assert.equal(c.pemain[2].antre, false);
});

test("keluar dari Syu'un dengan membayar, lalu melempar seperti biasa", () => {
  const s = ubah(mulai(), 0, { antre: true, pos: petak('syuun') }), b = M.tebus(s); assert.equal(b.pemain[0].uang, s.pemain[0].uang - M.TEBUS); assert.equal(b.pemain[0].antre, false); assert.equal(b.fase, 'lempar'); assert.equal(M.lempar(b, 0.5).jalan.dari, petak('syuun'));
  const miskin = ubah(s, 0, { uang: M.TEBUS - 1 }); assert.equal(M.bisaTebus(miskin), false); assert.equal(M.tebus(miskin), miskin); assert.equal(M.tebus(b), b);
});

test('permainan penuh dengan liontin dan kartu selalu selesai, tanpa uang minus, dan keadaan lamanya tidak berubah', () => {
  const kode = Object.keys(L.LIONTIN), kartu = new Set(); for (let n = 0; n < 120; n++) {
    const a = acakan(n * 31 + 9); let s = { ...mulai([0, 1, 2].map(i => [kode[(n + i) % 10], kode[(n + i + 3) % 10]])), bibit: n * 104729 }, k = 0;
    while (s.fase !== 'selesai') { const lama = n % 20 ? null : salin(s), b = M.langkahBot(s, a); if (lama) assert.deepEqual(salin(s), lama); if (b.tiba?.sakti) kartu.add(b.tiba.sakti); assert.ok(b.pemain.every(p => p.uang >= 0 && Object.values({ ...p.liontin, ...p.simpan }).every(x => x >= 0))); s = b; assert.ok(++k < 2500, 'macet'); }
  }
  assert.deepEqual([...kartu].sort(), Object.keys(L.KARTU).sort());
});
