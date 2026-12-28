// Kartu Kejutan Talqeeh Boardgame: isi, pilihan, dan keseimbangannya.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/monopoli.js';
import { PETA } from '../src/monopoli-peta.js';
import { IKON, IKON_KARTU } from '../src/monopoli-ikon.js';
import { keadaanSah } from '../src/monopoli-ruang.js';
import { _setLangForTest, t } from '../src/i18n.js';
import '../src/i18n/monopoli.js';

const PETAK = M.PETAK.findIndex(x => x.jenis === 'kejutan');
const orang = (nama, jenis) => ({ nama, jenis, rupa: { kode: 'kpj' }, keahlian: 'maba', barang: 'celengan' });
const papan = (nomor, x = {}, peta) => {
  const p = peta || M.KEJUTAN[nomor].peta?.[0] || 'kairo';
  return { ...M.mulai({ materi: 'm', peta: p, pemain: [orang('A', 'aku'), orang('B', 'bot')], kejutan: M.kejutanPeta(p).indexOf(nomor) }), ...x };
};
// Singgah lewat jalan yang sama dengan permainannya: naik tramco langsung ke petak Kejutan.
const singgah = (s) => { const tramco = M.PETAK.findIndex(x => x.jenis === 'tramco'); return M.pilihPetak({ ...s, fase: 'tiba', pemain: s.pemain.map((p, i) => (i === s.giliran ? { ...p, pos: tramco } : p)), tiba: { jenis: 'tramco', petak: tramco, pilih: { aksi: 'tramco', petak: [PETAK] } } }, PETAK); };
const dua = M.KEJUTAN.map((k, i) => i).filter(i => M.KEJUTAN[i].pilihan);

test('sebelas kartu pertama tidak bergeser, supaya permainan yang tersimpan tetap cocok', () => {
  assert.deepEqual(M.KEJUTAN.slice(0, 11).map(k => k.gambar), ['beasiswa', 'padam', 'karneh', 'iuran', 'catatan', 'bongkar', 'macet', 'menang', 'izin', 'rendang', 'laptop']);
});

test('tiap kartu punya ikon, map yang ada, dan terjemahan Melayu dan Inggris', () => {
  const teks = M.KEJUTAN.flatMap(k => [k.teks, ...(k.pilihan || []).flatMap(o => [o.teks, o.hasil])]);
  for (const k of M.KEJUTAN) { assert.ok(IKON[IKON_KARTU[k.gambar] || k.gambar], k.teks); for (const p of k.peta || []) assert.ok(PETA[p], p); assert.ok(k.teks.length <= 95, k.teks); }
  assert.equal(new Set(M.KEJUTAN.map(k => k.teks)).size, M.KEJUTAN.length);
  // Yang ejaannya memang sama di bahasa Melayu.
  const sama = ['Temani mereka', 'Borong', 'Duduk di lantai depan', 'Mudzakarah', 'Makan bekal sendiri', 'Perpustakaan', 'Naik unta di Giza, penuntunnya minta tambahan.', 'Ikut mendaki', 'Tidur di penginapan', 'Semalam lagi di Dahab, atau pulang mengejar kuliah?', 'Semalam lagi', 'Pulang'];
  for (const l of ['ms', 'en']) { _setLangForTest(l); const belum = teks.filter(x => t(x) === x && !(l === 'ms' && sama.includes(x))); _setLangForTest('id'); assert.deepEqual(belum, [], l); }
});

test('tiap map punya cukup banyak kartu, dan kartu khasnya tidak bocor ke map lain', () => {
  for (const p of Object.keys(PETA)) { const d = M.kejutanPeta(p); assert.ok(d.length >= 25, `${p} ${d.length}`); assert.ok(d.some(i => M.KEJUTAN[i].peta), p); }
  assert.ok(!M.kejutanPeta('kairo').some(i => /Dahab|Giza|Qaitbay|Siwa/.test(JSON.stringify(M.KEJUTAN[i]))));
});

test('permainan bisa mulai dari kartu mana saja, dan kartunya tidak berulang sebelum habis', () => {
  const awal = M.mulai({ materi: 'm', peta: 'gurun', kejutan: 40, pemain: [orang('A', 'aku'), orang('B', 'bot')] }), n = M.kejutanPeta('gurun').length, keluar = [];
  let s = awal; for (let i = 0; i < n; i++) { const b = singgah({ ...awal, kejutan: s.kejutan }); keluar.push(b.tiba.nomor); s = b; }
  assert.equal(new Set(keluar).size, n);
});

test('kartu pilihan: dua pilihan, salah satunya tidak memakan uang', () => {
  assert.ok(dua.length >= 10);
  for (const i of dua) { const o = M.KEJUTAN[i].pilihan; assert.equal(o.length, 2); assert.ok(o.some(x => (x.uang || 0) >= 0), M.KEJUTAN[i].teks); for (const x of o) assert.ok(x.hasil, x.teks); }
});

test('memilih memberi tepat yang tertulis, dan hanya sekali', () => {
  for (const i of dua) for (const n of [0, 1]) {
    const a = singgah(papan(i)), o = M.KEJUTAN[i].pilihan[n]; assert.equal(a.tiba.nomor, i); assert.equal(a.tiba.dua, true);
    const b = M.pilihKabar(a, n);
    for (const k of ['uang', 'bantuan', 'karneh', 'izin', 'pihak']) assert.equal(b.pemain[0][k] - a.pemain[0][k], o[k] || 0, `${o.teks} ${k}`);
    assert.equal(b.tiba.selesai, true); assert.equal(M.pilihKabar(b, 1 - n), b);
    assert.equal(a.tiba.selesai, undefined, 'keadaan lama tidak ikut berubah');
  }
});

test('pilihan yang tidak terbayar tidak bisa diambil, dan melewatkannya tidak mengubah apa pun', () => {
  const i = dua.find(x => M.KEJUTAN[x].pilihan[0].uang < 0), a = singgah(papan(i)), s = { ...a, pemain: a.pemain.map((p, k) => (k ? p : { ...p, uang: 100 })) };
  assert.equal(M.bisaKabar(s, 0), false); assert.equal(M.pilihKabar(s, 0), s); assert.equal(M.bisaKabar(s, 1), true);
  const b = M.lanjut(s); assert.equal(b.pemain[0].uang, 100); assert.equal(b.fase, 'lempar');
});

test('komputer selalu memilih yang bisa dibayarnya', () => {
  for (const i of dua) for (const uang of [0, 30000]) {
    const a = singgah(papan(i)), s = { ...a, pemain: a.pemain.map((p, k) => (k ? p : { ...p, uang })) }, b = M.langkahBot(s, () => 0.5);
    assert.equal(b.tiba.selesai, true, M.KEJUTAN[i].teks); assert.ok(b.pemain[0].uang >= 0); assert.equal(b.pemain[0].talang, undefined);
  }
});

test('rata-rata hasil kartunya tidak jauh dari yang dulu, di semua map', () => {
  const nilai = (k) => (k.pilihan ? Math.max(...k.pilihan.map(o => o.uang || 0)) : k.uang || 0), rata = (d) => d.reduce((a, i) => a + nilai(M.KEJUTAN[i]), 0) / d.length;
  const dulu = rata([...Array(11).keys()]); for (const p of Object.keys(PETA)) assert.ok(Math.abs(rata(M.kejutanPeta(p)) - dulu) < 200, `${p} ${rata(M.kejutanPeta(p))} vs ${dulu}`);
});

test('keadaan online dengan nomor kartu yang tidak dikenal ditolak', () => {
  const s = singgah(papan(dua[0])), b = { ...s, pemain: s.pemain.map(p => ({ ...p, jenis: 'orang' })) };
  assert.equal(keadaanSah(b, 2), true); assert.equal(keadaanSah({ ...b, tiba: { ...b.tiba, nomor: 999 } }, 2), false);
});
