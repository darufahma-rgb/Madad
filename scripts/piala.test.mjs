import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GELOMBANG, JURUSAN, MADDAH, PIALA, babakPiala, finalTerbuka, idFinal, jurusanFinal, maddahJurusan, nilaiFinal, sudahBuka, totalHadiah, urutkanPiala } from '../src/piala-config.js';
import * as M from '../src/monopoli.js';

process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'kunci-uji';
const S = await import('../api/_lib/piala.js');

const SOAL = Array.from({ length: 20 }, (_, i) => ({ question: `س ${i}`, questionTranslation: `Soal ${i}`, options: ['أ (benar)', 'ب (dua)', 'ج (tiga)', 'د (empat)'], answer: 0, level: i % 3 + 1, bab: i % 4 + 1, explanation: `Penjelasan ${i}`, quick: `Kalimat ${i} [[tepat|meleset|keliru]] di sini.` }));
const ISI = { judul: 'Uji', maddah: 'Uji', ringkas: [], soal: SOAL };
const ORANG = { member_code: 'MSR-1', name: 'Ahmad Fauzi', code: 'MSR-1' };
const MAIN = Date.parse('2027-01-06T10:00:00Z'), FINAL = Date.parse(JURUSAN[0].finalAt) + 60e3;

/* Database tiruan. piala_catat ditiru seperti di migrations/piala_boardgame.sql. */
const pasang = (peserta) => {
  const db = { peserta, jawaban: [], kirim: [] };
  globalThis.fetch = async (url, o = {}) => {
    const u = String(url), isi = o.body ? JSON.parse(o.body) : null; let out = [];
    if (u.includes('/rpc/piala_catat')) {
      db.kirim.push(isi); const p = db.peserta.find(x => x.member_code === isi.p_kode), pakai = db.jawaban.filter(x => x.member_code === isi.p_kode && x.babak === isi.p_babak && x.hari === isi.p_hari).length, lama = db.jawaban.find(x => x.member_code === isi.p_kode && x.babak === isi.p_babak && x.soal === isi.p_soal);
      let status, poin = 0;
      if (lama && (lama.benar || lama.hari >= isi.p_hari || isi.p_ulang <= 0)) status = 'sudah'; else if (pakai >= isi.p_maks) status = lama ? 'sudah' : 'jatah_habis';
      else { status = lama ? 'ulang' : 'baru'; poin = !isi.p_benar ? 0 : lama ? isi.p_ulang : isi.p_pertama; if (lama) Object.assign(lama, { benar: isi.p_benar, hari: isi.p_hari }); else db.jawaban.push({ member_code: isi.p_kode, babak: isi.p_babak, soal: isi.p_soal, benar: isi.p_benar, hari: isi.p_hari }); p[isi.p_babak === 'final' ? 'final_poin' : 'poin'] += poin; }
      out = { status, poin, sisa: Math.max(0, isi.p_maks - db.jawaban.filter(x => x.hari === isi.p_hari && x.babak === isi.p_babak).length), total: isi.p_babak === 'final' ? p.final_poin : p.poin };
    } else if (u.includes('/piala_materi')) out = [{ isi: ISI }];
    else if (u.includes('/piala_jawaban')) out = db.jawaban.filter(x => u.includes(`babak=eq.${x.babak}`));
    else if (u.includes('/piala_peserta')) { const kode = (u.match(/member_code=eq\.([^&]+)/) || [])[1]; out = db.peserta.filter(x => !kode || x.member_code === decodeURIComponent(kode)); if (o.method === 'PATCH') { db.kirim.push(isi); out = null; } }
    return new Response(out == null ? '' : JSON.stringify(out), { status: 200 });
  };
  return db;
};
const orang = (n, x = {}) => ({ member_code: `MSR-${n}`, nama: `Orang ${n}`, jurusan: 'syariah', tingkat: 1, poin: 0, benar: 0, jawab: 0, poin_at: null, gugur: false, final_poin: 0, final_urutan: null, juara: null, ...x });

test('tanggal, maddah, dan hadiahnya cocok', () => {
  assert.equal(new Date(Date.parse(PIALA.startsAt) + 2 * 3600e3).toISOString().slice(0, 16), '2027-01-05T00:00');
  assert.equal(new Date(Date.parse(PIALA.endsAt) + 2 * 3600e3).toISOString().slice(0, 16), '2027-01-16T23:59');
  for (const j of JURUSAN) { assert.equal(new Date(Date.parse(j.finalAt) + 2 * 3600e3).toISOString().slice(0, 16), `2027-01-18T${j.jam.replace('.', ':')}`); assert.equal(maddahJurusan(j.kode).length, GELOMBANG.length); assert.equal(jurusanFinal(idFinal(j.kode)), j); }
  assert.equal(new Set(MADDAH.map(m => m.id)).size, 12); assert.equal(totalHadiah(), 600000);
  assert.deepEqual(['2027-01-01', '2027-01-05', '2027-01-17', '2027-01-18T18', '2027-01-20'].map(x => babakPiala(Date.parse(x.length > 10 ? `${x}:10:00Z` : `${x}T12:00:00Z`))), ['daftar', 'main', 'jeda', 'final', 'usai']);
  assert.ok(!sudahBuka(MADDAH[1], Date.parse('2027-01-07T21:59:00Z')) && sudahBuka(MADDAH[1], Date.parse('2027-01-07T22:01:00Z')), 'dibuka tengah malam Kairo');
  assert.ok(finalTerbuka('syariah', FINAL) && !finalTerbuka('lughah', FINAL - 3600e3));
});

test('urutan papan: poin, lalu yang lebih dulu; yang gugur hilang; finalis perlu poin minimal', () => {
  const u = urutkanPiala([orang(1, { poin: 200, poin_at: '2027-01-08T10:00:00Z' }), orang(2, { poin: 200, poin_at: '2027-01-07T10:00:00Z' }), orang(3, { poin: 900, gugur: true }), orang(4, { poin: 90 }), orang(5, { jurusan: 'lughah', poin: 500 })]);
  assert.deepEqual(u.syariah.map(b => [b.member_code, b.pos, b.finalis]), [['MSR-2', 1, true], ['MSR-1', 2, true], ['MSR-4', 3, false]]); assert.equal(u.lughah.length, 1);
});

test('nilai final: jawaban lebih menentukan daripada urutan papan, dan laporan yang bentrok ketahuan', () => {
  const f = (n, poin, urutan) => orang(n, { final_poin: poin, final_urutan: urutan });
  assert.deepEqual(nilaiFinal([f(1, 60, 1), f(2, 100, 3), f(3, 80, 2), f(4, 0, null)]).urut.map(b => [b.member_code, b.nilai]), [['MSR-2', 110], ['MSR-3', 100], ['MSR-1', 90]]);
  assert.ok(nilaiFinal([f(1, 10, 1), f(2, 10, 1)]).bentrok); assert.equal(nilaiFinal([f(1, 10, 1), f(2, 10, null)]).belum, 1);
});

test('soal dikirim tanpa kunci dan penjelasan, tetap sama sepanjang hari, dan beda tiap peserta', async () => {
  pasang([orang(1), orang(2)]);
  const a = await S.pialaMulai(ORANG, { materi: 'tarikh-tasyri' }, MAIN), b = await S.pialaMulai(ORANG, { materi: 'tarikh-tasyri' }, MAIN + 3600e3), c = await S.pialaMulai({ ...ORANG, code: 'MSR-2' }, { materi: 'tarikh-tasyri' }, MAIN);
  assert.ok(a.ok && a.sisa === PIALA.maksSehari); assert.deepEqual(a.materi, b.materi); assert.notDeepEqual(a.materi.soal, c.materi.soal);
  const teks = JSON.stringify(a); for (const x of ['answer', 'explanation', 'Penjelasan', 'quick', '[[', '"kunci"']) assert.ok(!teks.includes(x), `bocor: ${x}`);
  for (const q of a.materi.soal) { assert.equal(q.options.length, 4); assert.equal(q.cepat.options.length, 3); }
  // Letak jawaban yang benar tersebar, jadi tidak bisa ditebak dari nomornya.
  assert.ok(new Set(a.materi.soal.map(q => q.options.indexOf('أ (benar)'))).size >= 3); assert.ok(new Set(a.materi.soal.map(q => q.cepat.options.findIndex(o => o.teks === 'tepat'))).size === 3);
});

test('jawaban diperiksa server: penuh di percobaan pertama, sebagian di hari lain, tidak dobel', async () => {
  const db = pasang([orang(1)]), id = 'tarikh-tasyri', { materi, hari } = await S.pialaMulai(ORANG, { materi: id }, MAIN);
  const benar = (i, cepat) => (cepat ? materi.soal[i].cepat.options.findIndex(o => o.teks === 'tepat') : materi.soal[i].options.indexOf('أ (benar)'));
  const jawab = (i, pilih, cepat = false, now = MAIN, h = hari) => S.pialaJawab(ORANG, { materi: id, i, cepat, pilih, hari: h }, now);
  let r = await jawab(0, benar(0)); assert.ok(r.ok && r.benar); assert.equal(r.catatan.poin, 10); assert.equal(r.explanation, 'Penjelasan 0'); assert.equal(r.utuh.answer, 0);
  r = await jawab(0, benar(0)); assert.equal(r.catatan.status, 'sudah'); assert.equal(r.catatan.total, 10);
  r = await jawab(1, benar(1, true), true); assert.ok(r.benar); assert.equal(r.catatan.total, 20);
  r = await jawab(2, (benar(2) + 1) % 4); assert.ok(!r.benar); assert.equal(r.catatan.poin, 0); r = await jawab(2, benar(2)); assert.equal(r.catatan.poin, 0, 'hari yang sama tidak memberi poin lagi');
  const besok = MAIN + 86400e3, d2 = await S.pialaMulai(ORANG, { materi: id }, besok); assert.deepEqual([d2.riwayat[0], d2.riwayat[2]], [1, 0]);
  r = await S.pialaJawab(ORANG, { materi: id, i: 2, cepat: false, pilih: d2.materi.soal[2].options.indexOf('أ (benar)'), hari: d2.hari }, besok); assert.equal(r.catatan.poin, 4); assert.equal(db.peserta[0].poin, 24);
  assert.equal((await jawab(3, 0, false, MAIN, '2027-01-02')).status, 'kedaluwarsa'); assert.equal((await S.pialaJawab(ORANG, { materi: id, i: 99, pilih: 0, hari }, MAIN)).status, 'tidak_ada');
});

test('jatah harian: sesudah habis, kunci soal baru tidak ikut terkirim', async () => {
  const db = pasang([orang(1)]), { hari } = await S.pialaMulai(ORANG, { materi: 'tarikh-tasyri' }, MAIN);
  db.jawaban = Array.from({ length: 20 }, (_, i) => ({ member_code: 'MSR-1', babak: 'kualifikasi', soal: `lain:${i}`, benar: true, hari }));
  assert.deepEqual(await S.pialaJawab(ORANG, { materi: 'tarikh-tasyri', i: 5, pilih: 0, hari }, MAIN), { ok: false, status: 'jatah_habis' });
  assert.equal((await S.pialaMulai(ORANG, { materi: 'tarikh-tasyri' }, MAIN)).status, 'jatah_habis');
});

test('yang tidak berhak ditolak: belum daftar, gugur, jurusan lain, belum buka, sudah tutup', async () => {
  const coba = async (p, id, now) => { pasang(p); return (await S.pialaMulai(ORANG, { materi: id }, now)).status; };
  assert.equal(await coba([], 'tarikh-tasyri', MAIN), 'bukan_peserta'); assert.equal(await coba([orang(1, { gugur: true })], 'tarikh-tasyri', MAIN), 'gugur');
  assert.equal(await coba([orang(1)], 'ulum-quran', MAIN), 'jurusan_lain'); assert.equal(await coba([orang(1)], 'qadhaya-muamalat', MAIN), 'belum_buka');
  assert.equal(await coba([orang(1)], 'tarikh-tasyri', Date.parse('2027-01-03T10:00:00Z')), 'belum_buka'); assert.equal(await coba([orang(1)], 'tarikh-tasyri', Date.parse('2027-01-17T10:00:00Z')), 'tutup');
  assert.equal(await coba([orang(1)], 'tidak-ada', MAIN), 'tidak_ada');
});

test('final: hanya finalis, hanya di jamnya, dan ruangnya sama', async () => {
  const semua = [1, 2, 3, 4, 5].map(n => orang(n, { poin: 600 - n * 50, poin_at: '2027-01-10T10:00:00Z' })); const mulai = (n, now = FINAL) => S.pialaMulai({ ...ORANG, code: `MSR-${n}` }, { materi: 'final-syariah' }, now);
  // Papan skornya disimpan sebentar; ditimpa lewat perubahan panitia.
  pasang(semua); await S.pialaUbah({ code: 'MSR-1', gugur: false });
  const a = await mulai(1), b = await mulai(4); assert.ok(a.ok && b.ok); assert.equal(a.babak, 'final'); assert.equal(a.ruang, b.ruang); assert.match(a.ruang, /^[A-HJKMNP-Z2-9]{5}$/); assert.equal(a.sisa, null);
  assert.equal((await mulai(5)).status, 'bukan_finalis'); assert.equal((await mulai(1, FINAL - 3600e3)).status, 'belum_buka');
  const r = await S.pialaJawab({ ...ORANG, code: 'MSR-1' }, { materi: 'final-syariah', i: 0, pilih: a.materi.soal[0].options.indexOf('أ (benar)'), hari: a.hari }, FINAL); assert.equal(r.catatan.total, 10); assert.equal(r.catatan.sisa, null);
});

test('papan umum memakai nama singkat dan tidak membawa kode akun', () => {
  const x = S.papanUmum(urutkanPiala([orang(1, { nama: 'Ahmad Fauzi Rahman', poin: 50 })]), 'MSR-1'); assert.deepEqual(x.syariah.baris[0], { pos: 1, nama: 'Ahmad F.', tingkat: 1, poin: 50, benar: 0, finalis: false, aku: true }); assert.ok(!JSON.stringify(x).includes('MSR-'));
});

test('di final semua karakter setara', () => {
  const p = (k, x = {}) => ({ nama: k, jenis: 'orang', keahlian: k, lv: 20, rupa: { kode: 'kpj' }, barang: M.BARANG_AWAL, ...x }), a = M.mulai({ materi: 'x', pemain: [p('syaikh', { setara: true, kekuatan: [] }), p('maba', { setara: true, kekuatan: [] })] });
  for (const k of Object.keys(M.STAT)) assert.equal(M.nilaiStat(a.pemain[0], k), M.nilaiStat(a.pemain[1], k)); assert.deepEqual(M.kekuatanDari(a.pemain[0]), []);
  assert.notEqual(M.nilaiStat(p('syaikh'), 'mampir'), M.nilaiStat(p('maba'), 'mampir'));
});

test('talqeeh.id/piala dilayani sebelum rute umum, dan bank soalnya tidak ikut ke repo', () => {
  const { rewrites } = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')), n = rewrites.findIndex(r => r.source === '/piala'); assert.ok(n >= 0 && n < rewrites.findIndex(r => r.source === '/(.*)'));
  assert.match(fs.readFileSync(new URL('../.gitignore', import.meta.url), 'utf8'), /^docs\/piala-boardgame\/$/m);
});

test('penentuan juara di halaman Piala memakai angka dari aturan, bukan angka yang ditulis tangan', () => {
  const isi = fs.readFileSync(new URL('../src/pages/piala.jsx', import.meta.url), 'utf8'), bagian = isi.slice(isi.indexOf('const JUARA = ['), isi.indexOf('const PialaPage'));
  for (const x of ['PIALA.poin.pertama', 'PIALA.poin.ulang', 'PIALA.poinFinalis', 'PIALA.finalis', 'PIALA.poin.final', 'PIALA.poin.papan']) assert.ok(bagian.includes(x), x);
  // Contoh di halaman (9 benar, urutan 2) sama dengan hitungan server.
  assert.equal(nilaiFinal([orang(1, { final_poin: 9 * PIALA.poin.final, final_urutan: 2 })]).urut[0].nilai, 110);
});

test('lobi game punya pintu ke Piala, dan pintunya hilang sesudah finalnya lewat', () => {
  const baca = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.match(baca('monopoli-lobi.jsx'), /<TombolPiala onBuka=\{onPiala\}\/>/); assert.match(baca('pages/monopoli.jsx'), /onPiala=\{\(\) => \{[^}]*tutupPiala\(\); \}\}/);
  assert.match(baca('monopoli-piala.jsx'), /const TombolPiala[^\n]*\n[^\n]*babak === 'usai'\) return null/);
});
