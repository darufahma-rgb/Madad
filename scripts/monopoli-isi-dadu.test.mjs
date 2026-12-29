/* Sepuluh dadu Talqeeh Boardgame: isi, harga, bonus, dan lempar ulangnya (src/monopoli-isi-dadu.js, src/monopoli.js).
   Jalankan: node --test scripts/monopoli-isi-dadu.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/monopoli.js';
import * as D from '../src/monopoli-isi-dadu.js';
import { HARGA, kunciToko } from '../src/monopoli-harga.js';
import { KARTU, LIONTIN } from '../src/monopoli-liontin.js';
import { LEMBAR } from '../src/monopoli-lembar.js';
import { DADU_BEREFEK } from '../src/monopoli-efek.js';
import { rakitDadu } from '../src/monopoli-muka-dadu.js';
import { gameToko } from '../api/_lib/game-toko.js';
import { classifyLedger } from '../api/_lib/member-history.js';
import { rapikanOrang, susunKursi } from '../src/monopoli-ruang.js';
import { t, _setLangForTest } from '../src/i18n.js';
import '../src/i18n/monopoli.js';

const KODE = Object.keys(D.DADU);
const mulai = (dadu, x = {}) => ({ ...M.mulai({ materi: 'x', bibit: 5, rondeMaks: 12, pemain: [0, 1, 2].map(i => ({ nama: `P${i}`, jenis: i ? 'bot' : 'aku', keahlian: 'maba', barang: 'ransel', dadu: i ? undefined : dadu, rupa: { kode: 'kpj' } })) }), ...x });
const ubah = (s, i, x) => ({ ...s, pemain: s.pemain.map((p, n) => (n === i ? { ...p, ...x } : p)) });
const petak = (jenis) => M.PETAK.findIndex(p => p.jenis === jenis), sisa = (s, i = 0) => Object.values(s.pemain[i].dadu)[0];
// Tenaga lemparan yang menghasilkan syarat itu.
const lemparan = (syarat) => { const s = mulai('talqeeh'); for (let i = 0; i < 2000; i++) { const u = i / 2000, d = M.lempar(s, u).dadu; if (syarat(d[0] + d[1], d[0] === d[1])) return u; } throw new Error('tidak ada'); };
const acakan = (b) => () => { b = (Math.imul(b, 1664525) + 1013904223) >>> 0; return b / 2 ** 32; };

test('sepuluh dadu: satu gratis, sisanya berharga tetap dan bisa terbuka dari belajar', () => {
  assert.equal(KODE.length, 10); assert.deepEqual(Object.keys(HARGA.dadu).sort(), KODE.filter(k => D.DADU[k].syarat).sort()); assert.deepEqual(LEMBAR.dadu.isi, KODE); assert.deepEqual([...DADU_BEREFEK].sort(), [...KODE].sort());
  for (const k of KODE) { assert.ok(!Object.hasOwn(LIONTIN, k) && !Object.hasOwn(KARTU, k), k); assert.match(kunciToko('dadu', k), /^(karakter|kekuatan|barang):[a-z]{2,20}$/); }   // pola buy_game_item
  assert.equal(D.daduKu({}, 'kayu'), 'talqeeh'); assert.equal(D.daduKu({ main: 3 }, 'kayu'), 'kayu'); assert.equal(D.daduKu({ beli: ['barang:dadulangit'] }, 'langit'), 'langit'); assert.equal(D.daduKu({}, '__proto__'), 'talqeeh');
  assert.ok(fs.existsSync(new URL('../public/assets/monopoli/dadu.webp', import.meta.url)));
});

test('nama dan keterangannya diterjemahkan', () => {
  for (const l of ['ms', 'en']) { _setLangForTest(l); for (const k of KODE) assert.notEqual(t(D.DADU[k].ket), D.DADU[k].ket, `${l}/${k}`); if (l === 'en') for (const k of KODE) assert.notEqual(t(D.DADU[k].nama), D.DADU[k].nama, k); } _setLangForTest('id');
});

test('toko menjualnya sebagai barang, dan riwayat admin menulis namanya', async () => {
  const beli = []; const deps = { buka: async () => true, siapkan: async () => {}, saldo: async () => ({ balance: 9000 }), punya: async () => [], beli: async (...x) => { beli.push(x); return { hasil: 'ok', saldo: 5500 }; } };
  assert.equal((await gameToko({ code: 'A', status: 'active' }, { op: 'beli', jenis: 'dadu', kode: 'kuningan', harga: 3500 }, deps)).barang, 'barang:dadukuningan'); assert.deepEqual(beli[0], ['A', 'barang:dadukuningan', 3500]);
  assert.equal((await gameToko({ code: 'A', status: 'active' }, { op: 'beli', jenis: 'dadu', kode: 'talqeeh', harga: 0 }, deps)).status, 'tidak_sah');
  assert.match(classifyLedger('spend:boardgame', -3500, 'game:barang:dadukuningan').label, /dadu Oleh-oleh Khan Khalili/);
});

test('angkanya sama untuk semua dadu', () => {
  for (let i = 0; i < 200; i++) { const u = i / 200, d = M.lempar(mulai('talqeeh'), u).dadu; for (const k of KODE) assert.deepEqual(M.lempar(mulai(k), u).dadu, d, k); }
});

test('bonus waktu melempar: Pintu Ruwaq, Syai Ahwah, Muqarrar, Fanus Ramadhan', () => {
  const beda = (k, u, x) => { const a = ubah(mulai(k), 0, x || {}), b = M.lempar(a, u), c = M.lempar(ubah(mulai('talqeeh'), 0, x || {}), u); return { b, uang: b.pemain[0].uang - c.pemain[0].uang, p: b.pemain[0], q: c.pemain[0], sisa: sisa(b) }; };
  const kecil = beda('kayu', lemparan(n => n <= 5)); assert.equal(kecil.uang, 1000); assert.equal(kecil.sisa, D.DADU.kayu.kali - 1); assert.deepEqual(kecil.b.nyala.at(-1), { n: 1, siapa: 0, kode: 'kayu', dadu: true, uang: 1000 }); assert.equal(beda('kayu', lemparan(n => n === 6)).uang, 0);
  const kembar = lemparan((n, k) => k); assert.equal(beda('syai', kembar).p.pihak, beda('syai', kembar).q.pihak + 1);
  const tujuh = beda('kertas', lemparan(n => n === 7)); assert.equal(tujuh.p.bantuan, tujuh.q.bantuan + 1);
  assert.equal(beda('lampu', kembar).p.daya || 0, 1); const penuh = beda('lampu', kembar, { daya: M.DAYA_PENUH }); assert.equal(penuh.p.daya, M.DAYA_PENUH); assert.equal(penuh.sisa, 3);   // yang sudah penuh tidak memakai jatahnya
  const habis = ubah(mulai('kayu'), 0, { dadu: { kayu: 0 } }); assert.equal(M.lempar(habis, lemparan(n => n <= 5)).pemain[0].dadu.kayu, 0);
});

test('Tembok Syu\'un: menebus Syu\'un separuh harga, sebanyak jatahnya', () => {
  const s = ubah(mulai('batu'), 0, { antre: true, pos: petak('syuun') }), b = M.tebus(s); assert.equal(M.biayaTebus(s), M.TEBUS / 2); assert.equal(s.pemain[0].uang - b.pemain[0].uang, M.TEBUS / 2); assert.equal(sisa(b), 2);
  assert.equal(M.biayaTebus(ubah(s, 0, { dadu: { batu: 0 } })), M.TEBUS); assert.equal(M.bisaTebus(ubah(s, 0, { uang: M.TEBUS / 2 })), true);
});

test('Pelataran Azhar, Kornisy Nil, dan Oleh-oleh Khan Khalili: harga dan uang di petaknya', () => {
  const lahan = M.PETAK.findIndex((p, i) => p.kawasan && i >= 12), dari = (n) => (lahan - n + M.PETAK.length) % M.PETAK.length;
  const di = (k, n, milik) => M.lempar({ ...ubah(mulai(k), 0, { pos: dari(n) }), milik }, lemparan((x, kembar) => x === n && !kembar));
  const lawan = { [lahan]: { p: 1, lantai: 3 } }, a = di('talqeeh', 9, lawan), b = di('marmer', 9, lawan); assert.equal(b.tiba.jenis, 'mampir'); assert.ok(Math.abs(b.tiba.harga - a.tiba.harga * 0.7) <= 100, `${b.tiba.harga} dari ${a.tiba.harga}`); assert.equal(b.tiba.marmer, true); assert.equal(sisa(b), 2);
  assert.equal(di('marmer', 7, lawan).tiba.harga, a.tiba.harga);
  const karneh = M.bayarSaja(ubah(b, 0, { karneh: 1 }), true); assert.equal(karneh.tiba.karneh, true); assert.equal(sisa(karneh), 3);   // gratis dengan karneh, jatah Pelatarannya kembali
  const c = di('kristal', 8, {}), d = di('talqeeh', 8, {}); assert.equal(c.tiba.jenis, 'kosong'); assert.equal(c.tiba.kristal, true); c.tiba.pilihan.forEach((q, i) => assert.ok(Math.abs(q.harga - d.tiba.pilihan[i].harga * 0.9) <= 100)); assert.equal(sisa(c), 3);
  const jadi = M.jawab(c, true, 1); assert.equal(sisa(jadi), 2); assert.equal(c.pemain[0].uang - jadi.pemain[0].uang, c.tiba.pilihan[0].harga); assert.equal(sisa(M.jawab(c, false, 1)), 3);
  assert.equal(di('kristal', 7, {}).tiba.kristal, undefined);
  const punyaku = { [lahan]: { p: 0, lantai: 1 } }; assert.equal(di('kuningan', 7, punyaku).pemain[0].uang - di('talqeeh', 7, punyaku).pemain[0].uang, 2000);
});

test('Malam Sinai: melihat dulu, lalu maju atau melempar ulang sekali di paruh pertama', () => {
  const s = mulai('langit'), u = lemparan(n => n === 4), a = M.lempar(s, u); assert.equal(a.tiba.jenis, 'timbang'); assert.equal(a.pemain[0].pos, s.pemain[0].pos); assert.equal(a.pemain[0].uang, s.pemain[0].uang);
  const maju = M.terimaDadu(a), biasa = M.lempar(mulai('talqeeh'), u); assert.equal(maju.pemain[0].pos, biasa.pemain[0].pos); assert.deepEqual(maju.tiba, biasa.tiba); assert.equal(sisa(maju), 1); assert.deepEqual(M.lanjut(a).pemain[0].pos, maju.pemain[0].pos);
  const v = lemparan(n => n === 9), ulang = M.ulangDadu(a, v); assert.equal(ulang.pemain[0].pos, 9); assert.equal(sisa(ulang), 0); assert.equal(ulang.ulang, 1); assert.notEqual(ulang.tiba.jenis, 'timbang');
  assert.equal(M.ulangDadu(ulang, u), ulang); assert.equal(M.terimaDadu(ulang), ulang);
  assert.notEqual(M.lempar({ ...s, ronde: 7 }, u).tiba.jenis, 'timbang'); assert.notEqual(M.lempar(ubah(s, 0, { dadu: { langit: 0 } }), u).tiba.jenis, 'timbang');
  assert.deepEqual(M.lempar(ubah(s, 0, { antre: true }), u).tiba, { jenis: 'antre' });   // di Syu'un tidak ditanya
  const pihak = M.ulangDadu(M.lempar(ubah(s, 0, { pihak: 1 }), 0.3, 'ganjil'), 0.8); assert.equal((pihak.dadu[0] + pihak.dadu[1]) % 2, 1); assert.equal(pihak.pemain[0].pihak, 0);
});

test('permainan lama tanpa dadu dan data dari HP lain tetap aman', () => {
  const s = mulai('kayu'), lama = { ...s, pemain: s.pemain.map(({ dadu, ...p }) => p) }; let x = lama; const a = acakan(7); for (let i = 0; i < 60 && x.fase !== 'selesai'; i++) x = M.langkahBot(x, a); assert.equal(D.daduDari(x.pemain[0]), 'talqeeh');
  const orang = (dadu) => rapikanOrang({ id: 'A1B2C3D4', nama: 'A', saat: 1, dadu }); assert.equal(orang('langit').dadu, 'langit'); assert.equal(orang('__proto__').dadu, 'talqeeh'); assert.equal(orang({}).dadu, 'talqeeh');
  assert.equal(susunKursi([orang('batu')], 1, () => '#112233', () => 0.4).pemain[0].dadu, 'batu');
});

test('komputer menyelesaikan permainan dengan dadu apa pun, dan jatahnya tidak pernah minus', () => {
  for (const [n, k] of KODE.entries()) { let s = M.tentukanGiliran(mulai(k, { undi: true }), 0), i = 0; const a = acakan(n * 97 + 3); while (s.fase !== 'selesai' && i++ < 3000) { s = M.langkahBot(JSON.parse(JSON.stringify(s)), a); assert.ok(sisa(s) >= 0); } assert.equal(s.fase, 'selesai', k); }
});

test('modelnya: mata enam muka lengkap dan ukurannya sama', () => {
  for (const k of KODE) { const { padat, nyala } = rakitDadu(k); padat.computeBoundingBox(); const b = padat.boundingBox; for (const s of ['x', 'y', 'z']) { assert.ok(b.max[s] < 0.51 && b.min[s] > -0.51, k); } assert.ok(padat.attributes.position.count / 3 < 3000, k); assert.equal(!!nyala, k === 'langit'); padat.dispose(); nyala?.dispose(); }
});
