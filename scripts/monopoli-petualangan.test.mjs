// Mode petualangan Talqeeh Boardgame: urutan tahap, misi, bintang, dan bekalnya.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/monopoli.js';
import * as P from '../src/monopoli-petualangan.js';
import { PETA } from '../src/monopoli-peta.js';
import { IKON } from '../src/monopoli-ikon.js';
import { t, _setLangForTest } from '../src/i18n.js';
import '../src/i18n/monopoli.js';

const orang = (x, lv = 1, barang = 'ransel') => [{ nama: 'a', jenis: 'aku', rupa: { kode: 'kpj' }, keahlian: 'maba', lv, barang }, ...x.lawan.map((k, i) => ({ nama: `b${i}`, jenis: 'bot', rupa: { kode: 'kmb' }, keahlian: k, lv: x.lv, barang: M.BARANG_BIASA[i] }))];
const main = (id, barang) => { const x = P.tahapDari(id); return P.mulaiTahap(M.mulai({ materi: 'm', peta: x.peta, pemain: orang(x, 1, barang), rondeMaks: x.ronde }), id); };
const lulusSampai = (n) => ({ rihlah: Object.fromEntries(P.TAHAP.slice(0, n).map(x => [x.id, [true, false, false]])) });

test('dua puluh tahap di empat map, masing-masing tiga misi yang dikenal', () => {
  assert.equal(P.TAHAP.length, 20); assert.equal(new Set(P.TAHAP.map(x => x.id)).size, 20);
  for (const x of P.TAHAP) {
    assert.ok(PETA[x.peta], x.id); assert.equal(x.misi.length, 3); assert.ok(x.lawan.length >= 1 && x.lawan.length <= 3 && x.lawan.every(k => M.KEAHLIAN[k]));
    assert.equal(new Set(x.misi.map(m => m[0])).size, 3, `${x.id}: misinya kembar`); assert.equal(!!x.hadiah.barang, !x.hadiah.poin);
    assert.equal(P.misiKini(main(x.id)).length, 3); assert.ok(P.misiKini(main(x.id)).every(m => !m.selesai && Number.isFinite(m.n)));
  }
});

test('bekal petualangan tepat delapan, punya ikon, dan semuanya bisa didapat', () => {
  const rihlah = Object.keys(M.BARANG).filter(k => M.BARANG[k].rihlah);
  assert.equal(P.BEKAL_RIHLAH.length, 8); assert.deepEqual([...P.BEKAL_RIHLAH.map(x => x.kode)].sort(), [...rihlah].sort()); assert.equal(M.BARANG_BIASA.length, 4);
  for (const k of rihlah) { assert.ok(IKON[M.BARANG[k].gambar], k); for (const s of Object.keys(M.BARANG[k].stat || {})) assert.ok(M.STAT[s], s); }
});

test('tahap terbuka berurutan, dan hanya misi pertama yang membukanya', () => {
  assert.ok(P.terbuka({}, 'kairo-1')); assert.ok(!P.terbuka({}, 'kairo-2')); assert.ok(!P.terbuka({}, 'entah'));
  assert.ok(!P.terbuka({ rihlah: { 'kairo-1': [false, true, true] } }, 'kairo-2')); assert.ok(P.terbuka({ rihlah: { 'kairo-1': [true, false, false] } }, 'kairo-2'));
  assert.ok(P.terbuka(lulusSampai(5), 'malam-1')); assert.equal(P.berikutnya(lulusSampai(5)).id, 'malam-1'); assert.equal(P.berikutnya({}).id, 'kairo-1');
  assert.ok(P.tamat(lulusSampai(20))); assert.equal(P.bekalTerkumpul(lulusSampai(20)), 8);
  for (const rusak of [null, {}, { rihlah: null }, { rihlah: { 'kairo-1': 'ya' } }, { rihlah: { 'kairo-1': [1] } }]) assert.equal(P.jumlahBintang(rusak), 0);
});

test('barang yang belum didapat tidak bisa dibawa', () => {
  assert.equal(P.barangKu({}, 'termos'), M.BARANG_AWAL); assert.equal(P.barangKu(lulusSampai(1), 'termos'), 'termos'); assert.equal(P.barangKu({}, 'kompas'), 'kompas');
  assert.equal(P.barangKu({}, 'toString'), M.BARANG_AWAL); assert.equal(P.barangKu({}, undefined), M.BARANG_AWAL);
  assert.deepEqual(P.barangTerbuka({}), M.BARANG_BIASA); assert.equal(P.barangTerbuka(lulusSampai(20)).length, 12);
});

test('bekalnya mengisi modal awal dan menambah angka karakter', () => {
  const p = (barang) => main('kairo-1', barang).pemain[0], a = p('ransel');
  assert.equal(p('fanus').daya, M.DAYA_PENUH); assert.equal(a.daya, 0); assert.equal(p('stempel').izin, 2); assert.equal(p('kunciwisma').uang, M.MODAL + 2000); assert.equal(p('suar').pihak, 4);
  assert.equal(M.nilaiStat(p('kunciwisma'), 'sewa'), M.nilaiStat(a, 'sewa') + 10); assert.equal(M.nilaiStat(p('kunciwisma'), 'dadu'), M.nilaiStat(a, 'dadu'));
  const s = main('kairo-1', 'pelana'); assert.ok(M.kiriman(s, 0) > M.kiriman(main('kairo-1'), 0));
});

test('hitungan misi mengikuti permainan dan hanya milik pemain pertama', () => {
  let s = main('kairo-3'); s = { ...s, pemain: s.pemain.map(p => ({ ...p })) };
  const jawab = (a, i, benar) => ({ ...a, pemain: a.pemain.map((p, k) => (k === i ? { ...p, jawab: p.jawab + 1, benar: p.benar + (benar ? 1 : 0) } : p)) });
  const maju = (b) => { s = P.catat(s, b); };
  maju(jawab(s, 0, true)); maju(jawab(s, 1, true)); maju(jawab(s, 0, true)); assert.equal(s.rihlah.h.deret, 2); maju(jawab(s, 0, false)); maju(jawab(s, 0, true)); assert.equal(s.rihlah.h.deret, 2); assert.equal(s.rihlah.h.kini, 1);
  maju({ ...s, milik: { 1: { p: 0, lantai: 2 }, 2: { p: 0, lantai: 1 }, 4: { p: 1, lantai: 3 } } }); assert.equal(s.rihlah.h.tempat, 2); assert.equal(s.rihlah.h.tinggi, 2);
  maju({ ...s, milik: { 4: { p: 1, lantai: 3 } } }); assert.equal(s.rihlah.h.tempat, 2, 'yang tertinggi disimpan'); assert.equal(s.rihlah.h.rebut, 0);
  maju({ ...s, milik: { 4: { p: 0, lantai: 3 } } }); assert.equal(s.rihlah.h.rebut, 1); assert.equal(s.rihlah.h.tinggi, 3);
  const biasa = M.mulai({ materi: 'm', pemain: orang(P.TAHAP[0]) }); assert.equal(P.catat(biasa, { ...biasa }).rihlah, undefined); assert.deepEqual(P.misiKini(biasa), []); assert.equal(P.tutupTahap({}, biasa), null);
});

test('hadiah diberikan sekali, dan bintang dari permainan lain tetap tersimpan', () => {
  const usai = (benar, deret) => { const s = main('kairo-1'); return { ...s, fase: 'selesai', pemain: s.pemain.map((p, i) => (i ? { ...p, uang: 90000 } : { ...p, benar, jawab: benar + 1 })), rihlah: { ...s.rihlah, h: { ...s.rihlah.h, deret } } }; };
  const gagal = P.tutupTahap({ poin: 5 }, usai(2, 2)); assert.equal(gagal.lolos, false); assert.equal(gagal.barang, null); assert.equal(gagal.lanjut, null); assert.equal(gagal.bintangBaru, 1); assert.equal(gagal.tabungan.poin, 5 + P.POIN_BINTANG); assert.ok(!P.lolos(gagal.tabungan, 'kairo-1'));
  const lolos = P.tutupTahap(gagal.tabungan, usai(3, 1)); assert.ok(lolos.lolos && lolos.pertama); assert.equal(lolos.barang, 'termos'); assert.equal(lolos.lanjut, 'kairo-2'); assert.equal(lolos.bintang, 2); assert.ok(P.punyaBarang(lolos.tabungan, 'termos'));
  const lagi = P.tutupTahap(lolos.tabungan, usai(5, 5)); assert.equal(lagi.pertama, false); assert.equal(lagi.barang, null); assert.equal(lagi.poin, 0); assert.equal(lagi.tabungan.poin, lolos.tabungan.poin);
  assert.equal(P.tutupTahap({}, { ...usai(3, 3), fase: 'lempar' }), null, 'belum selesai belum dihitung');
});

test('tahap terakhir menutup petualangannya', () => {
  const s = main('gurun-5'), akhir = { ...s, fase: 'selesai', pemain: s.pemain.map((p, i) => (i ? p : { ...p, uang: 900000, benar: 9, jawab: 10 })) }, h = P.tutupTahap(lulusSampai(19), akhir);
  assert.ok(h.tamat); assert.equal(h.barang, 'petarihlah'); assert.equal(h.lanjut, null); assert.deepEqual(h.misi.map(m => m.selesai), [true, false, true]);
});

test('kemajuannya bertahan di simpanan dan lewat pencatatan main', () => {
  let s = main('malam-3'); s = P.catat(s, M.lempar(s, 0.5)); const b = M.bacaSimpanan(JSON.stringify(s)); assert.equal(b.rihlah.id, 'malam-3'); assert.deepEqual(b.rihlah.h, s.rihlah.h);
  const x = lulusSampai(3); assert.deepEqual(M.catatMain(M.rapikanTabungan(x), { benar: 1, jawab: 1, juara: false }).rihlah, x.rihlah);
});

test('misi wajib tiap tahap masuk akal untuk pemain yang benar tiga dari empat soal', () => {
  let benih = 7; const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
  const langkah = (s) => { if (s.giliran) return M.langkahBot(s, acak); const p = s.pemain[0], x = s.tiba, tahu = () => acak() < 0.75;
    if (s.fase === 'lempar') return p.antre ? M.jawab(s, tahu()) : M.lempar(s, M.tenagaAcak(s, M.tenagaBot(s), acak));
    if (x.pilih && !x.selesai) { const i = M.botPilih(s); if (i >= 0) return M.pilihPetak(s, i); } if (M.botRebut(s)) return M.rebut(s);
    if (x.tanya?.pilihan) { const l = M.botAmbil(s); if (l) return M.jawab(s, tahu(), l); } else if (x.tanya) return M.jawab(s, tahu()); return M.lanjut(s); };
  for (const x of P.TAHAP) {
    let n = 0; for (let g = 0; g < 80; g++) { let s = main(x.id), k = 0; while (s.fase !== 'selesai' && k++ < 4000) s = P.catat(s, langkah(s)); assert.equal(s.fase, 'selesai'); if (P.misiKini(s)[0].selesai) n++; }
    assert.ok(n >= 9, `${x.id} terlalu sulit: ${n} dari 80`);
  }
});

test('nama, cerita, dan barangnya diterjemahkan', () => {
  const teks = [...P.WILAYAH.map(w => w.nama), ...P.TAHAP.flatMap(x => [x.nama, x.cerita]), ...P.BEKAL_RIHLAH.flatMap(b => [M.BARANG[b.kode].nama, M.BARANG[b.kode].ket])];
  _setLangForTest('en'); const tetap = teks.filter(x => t(x) === x); _setLangForTest('id'); assert.deepEqual(tetap, ['Kafilah Sinai', 'Oasis Siwa'].filter(x => tetap.includes(x)));
  for (const x of P.TAHAP) assert.ok(x.cerita.length <= 72, `${x.id}: ceritanya ${x.cerita.length} huruf`);
});
