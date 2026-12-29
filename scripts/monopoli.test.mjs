// Talqeeh Boardgame (src/monopoli.js): aturan main, soal yang diulang, dan simpanan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/monopoli.js';
import { PRESETS } from '../src/arena-paket.js';
import * as P from '../src/monopoli-papan.js';
import * as V from '../src/monopoli-letak.js';
import * as PT from '../src/monopoli-peta.js';
import { DADA, LEMBAR, POSE, SETELAN, alamatDada, alamatKartu, alamatWajah, letakSel, namaSetelan, namaTokoh, pisahNama, potong, setelanKe } from '../src/monopoli-lembar.js';
import { IKON, IKON_KARTU } from '../src/monopoli-ikon.js';
import { PILIHAN, KULIT, WARNA, rapikanRupa } from '../src/monopoli-rupa.js';
import { tokohSendiri, KOTAK_BADAN } from '../src/monopoli-gambar/tokoh.js';
import { svg } from '../src/monopoli-gambar/alat.js';
import { le, rupiah, KURS } from '../src/monopoli-uang.js';
import * as UC from '../src/monopoli-ucap.js';
import { POTONGAN } from '../src/monopoli-ucap-potongan.js';
import { CERITA } from '../src/monopoli-cerita.js';

const orang = (n, jenis = 'bot') => Array.from({ length: n }, (_, i) => ({ nama: `P${i}`, rupa: { kode: 'kpj' }, jenis: i ? jenis : 'aku' }));
const baru = (n = 2, x = {}) => ({ ...M.mulai({ materi: 'm', pemain: orang(n), rondeMaks: 12 }), ...x });
const cari = (jenis) => M.PETAK.findIndex(p => p.jenis === jenis);
const taruh = (s, siapa, pos) => { const p = s.pemain.map(x => ({ ...x })); p[siapa].pos = (pos + 24) % 24; return { ...s, pemain: p }; };
const tenaga = (jumlah, kembar) => { const r = M.RUAS[jumlah - 2]; return kembar ? (r.dari + r.sampai) / 2 : r.dari + 0.002; };
const singgah = (s, tujuan) => M.lempar(taruh(s, s.giliran, tujuan - 3), tenaga(3));   // 3 tidak pernah kembar
const ke = (s, tujuan, benar = true, lantai = 1) => { const h = singgah(s, tujuan); return M.jawab(h, benar, h.tiba.tanya?.pilihan ? lantai : undefined); };

test('papan miring: 24 petak menutup tepi papan tanpa tumpang tindih, bersambung searah jarum jam', () => {
  assert.equal(M.PETAK.length, 24);
  const luas = M.PETAK.reduce((n, _, i) => { const k = P.kotak(i); return n + k.w * k.h; }, 0);
  assert.equal(luas, P.S ** 2 - (P.S - 2 * P.D) ** 2);
  M.PETAK.forEach((_, i) => {
    const a = P.kotak(i), b = P.kotak((i + 1) % 24), [u, v] = P.diPetak(i);
    assert.equal(P.petakDi(u, v), i);
    assert.ok(a.u <= b.u + b.w && b.u <= a.u + a.w && a.v <= b.v + b.h && b.v <= a.v + a.h, `${i} bersisian`);
  });
  for (const k of Object.keys(M.KAWASAN)) assert.equal(M.PETAK.filter(p => p.kawasan === k).length, 3);
});

test('kamera: titik fokus selalu terlihat di antara panel atas dan bawah', () => {
  for (const [w, h] of [[360, 640], [375, 812], [1280, 760]]) for (let i = 0; i < 24; i++) {
    const ruang = { w, h, atas: 130, bawah: 230 }, f = [P.diPetak(i), P.diPetak((i + 6) % 24)], k = P.kamera(f, ruang, { min: 0.3 });
    for (const q of f) { const [x, y] = P.titik(...q); const sx = x * P.SKALA * k.z + k.x, sy = y * P.SKALA * k.z + k.y; assert.ok(sx > 0 && sx < w && sy > 130 && sy < h - 230, `${w}x${h} petak ${i}`); }
  }
});

test('dadu: ruasnya sebanding dengan dua dadu sungguhan, pengacaknya hanya dari pemanggil', () => {
  const src = fs.readFileSync(new URL('../src/monopoli.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src.slice(0, src.indexOf('Soal: yang pernah salah')), /Math\.random/);
  assert.equal(M.RUAS[0].dari, 0); assert.equal(M.RUAS.at(-1).sampai, 1);
  const jumlah = {}; let lalu = 0;
  for (let i = 0; i < 3600; i++) {
    const u = (i + 0.5) / 3600, [a, b] = M.dadu(u); assert.deepEqual(M.dadu(u), [a, b]); assert.ok(a >= 1 && b <= 6 && a <= b); assert.ok(a + b >= lalu, 'makin kuat makin besar'); lalu = a + b;
    jumlah[a + b] = 1 + (jumlah[a + b] || 0); if (a === b) jumlah.kembar = 1 + (jumlah.kembar || 0);
    for (const pihak of ['ganjil', 'genap']) { const [c, d] = M.dadu(u, pihak); assert.equal((c + d) % 2 === 0, pihak === 'genap'); assert.ok(c >= 1 && d <= 6 && c + d >= 2); }
  }
  assert.equal(jumlah[7], 600); assert.equal(jumlah[2], 100); assert.equal(jumlah[12], 100); assert.equal(jumlah.kembar, 600);
  for (let n = 2; n <= 12; n++) assert.equal(M.dadu(tenaga(n)).reduce((a, b) => a + b), n);
  for (const n of [2, 4, 6, 8, 10, 12]) assert.deepEqual(M.dadu(tenaga(n, true)), [n / 2, n / 2]);
});

test('lemparan acak: peluangnya seperti dua dadu, dan kendali dadu menariknya ke tenaga yang dipakai', () => {
  let benih = 11; const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
  const hitung = (s, tenaga) => { const j = {}; for (let i = 0; i < 36000; i++) { const [a, b] = M.dadu(M.tenagaAcak(s, tenaga, acak)); j[a + b] = 1 + (j[a + b] || 0); if (a === b) j.kembar = 1 + (j.kembar || 0); } return j; };
  const polos = hitung(baru(), 0.9); for (let n = 2; n <= 12; n++) assert.ok(Math.abs(polos[n] - M.LEBAR_RUAS[n - 2] * 1000) < M.LEBAR_RUAS[n - 2] * 60 + 90, `${n}: ${polos[n]}`); assert.ok(Math.abs(polos.kembar - 6000) < 330);
  const s = baru(); s.pemain[0] = { ...s.pemain[0], keahlian: 'bahits', lv: 1 }; const k = M.nilaiStat(s.pemain[0], 'dadu') / 100, atas = (j) => (j[9] + j[10] + j[11] + j[12]) / 36000, duga = k + (1 - k) * 10 / 36;
  assert.ok(Math.abs(atas(hitung(s, 1)) - duga) < 0.015); assert.ok(atas(hitung(s, 0)) < 0.24);
  for (const x of [0, 0.4, 1]) for (const a of [() => 0, () => 0.999999]) { const u = M.tenagaAcak(s, x, a); assert.ok(u >= 0 && u <= 1); }
});

test('lempar, lalu soal menentukan rumahnya: lantai yang dipilih menentukan tingkat soalnya', () => {
  const h = singgah(baru(), 1);
  assert.equal(h.fase, 'tiba'); assert.equal(h.pemain[0].pos, 1); assert.deepEqual(h.tiba.pilihan.map(x => [x.lantai, x.tingkat]), [[1, 1], [2, 2], [3, 3]]);
  assert.equal(M.lempar(h, 0.5), h, 'tidak bisa melempar dua kali'); assert.equal(M.jawab(h, true), h, 'lantainya harus dipilih dulu');
  const b = M.jawab(h, true, 1); assert.deepEqual(b.milik[1], { p: 0, lantai: 1 }); assert.equal(b.pemain[0].benar, 1); assert.equal(h.pemain[0].uang - b.pemain[0].uang, M.PETAK[1].harga);
  assert.equal(M.jawab(b, true, 1), b, 'ketukan ganda tidak membayar dua kali');
  const tiga = M.jawab(h, true, 3); assert.equal(tiga.milik[1].lantai, 3); assert.equal(h.pemain[0].uang - tiga.pemain[0].uang, M.PETAK[1].harga + 2 * M.biayaLantai(1));
  const s = M.jawab(h, false, 3); assert.equal(s.milik[1], undefined); assert.equal(s.tiba.sebab, 'salah'); assert.equal(s.pemain[0].uang, h.pemain[0].uang); assert.equal(M.lanjut(s).giliran, 1);
  const miskin = baru(); miskin.pemain[0].uang = 100 - M.BONUS_PUTARAN; assert.equal(singgah(miskin, 1).tiba.sebab, 'uang');
});

test('dadu kembar melempar lagi, tiga kali berturut-turut ditahan di Syu\'un; ganjil atau genap memakai jatah', () => {
  const a = M.lempar(taruh(baru(), 0, 20), tenaga(4, true)); assert.equal(a.lagi, true); const b = M.lanjut(a); assert.equal(b.giliran, 0); assert.equal(b.ekstra, 1); assert.ok(M.kejadian(a, b).some(x => x.jenis === 'lagi'));
  const c = M.lempar({ ...b, kembar: 2 }, tenaga(4, true)); assert.equal(c.pemain[0].pos, cari('syuun')); assert.equal(c.pemain[0].antre, true); assert.equal(c.tiba.ngebut, true); assert.equal(M.lanjut(c).giliran, 1); assert.ok(M.kejadian(b, c).some(x => x.jenis === 'ngebut'));
  const g = M.lempar(baru(), tenaga(7), 'genap'); assert.equal((g.dadu[0] + g.dadu[1]) % 2, 0); assert.equal(g.pemain[0].pihak, 0);
  assert.deepEqual(M.lempar({ ...baru(), pemain: baru().pemain.map(p => ({ ...p, pihak: 0 })) }, tenaga(7), 'genap').dadu, [3, 4], 'jatah habis tidak berpengaruh');
});

test('biaya mampir: jawaban benar cukup separuh, dan dua kali lipat kalau satu kawasan lengkap', () => {
  const s = baru(2, { giliran: 1, milik: { 5: { p: 0, lantai: 1 } } }), biaya = M.biayaMampir(s, 5), uang = s.pemain[1].uang, separuh = Math.round(biaya / 100) * 50;
  const h = singgah(s, 5); assert.equal(h.tiba.lunas, false); assert.equal(h.pemain[1].uang, uang, 'belum dibayar sebelum memilih');
  const salah = M.jawab(h, false); assert.equal(salah.pemain[1].uang, uang - biaya); assert.equal(salah.pemain[0].uang, M.MODAL + biaya); assert.equal(salah.tiba.rebut, null);
  const benar = M.jawab(h, true); assert.equal(benar.tiba.dibayar, separuh); assert.equal(benar.pemain[0].uang, M.MODAL + separuh); assert.ok(benar.tiba.rebut);
  assert.equal(M.bayarSaja(h).pemain[1].uang, uang - biaya); assert.equal(M.bayarSaja(M.bayarSaja(h)).pemain[1].uang, uang - biaya); assert.equal(M.lanjut(h).pemain[1].uang, uang - biaya, 'melewati giliran tetap membayar');
  const penuh = { ...s, milik: { 5: { p: 0, lantai: 1 }, 7: { p: 0, lantai: 1 }, 9: { p: 0, lantai: 1 } } };
  assert.equal(M.biayaMampir(penuh, 5), Math.round(M.PETAK[5].harga * 0.38 * 2 / 50) * 50);
  assert.ok(M.biayaMampir({ ...s, milik: { 5: { p: 0, lantai: 3 } } }, 5) > biaya);
});

test('uang kurang: rumah belajar ditutup dulu, lalu sekali ditalangi, baru keluar kalau tetap kurang', () => {
  const s = baru(3, { giliran: 1, milik: { 23: { p: 0, lantai: 3 }, 1: { p: 1, lantai: 1 }, 19: { p: 1, lantai: 3 } } });
  s.pemain[1].uang = 500;
  const h = ke(s, 23, false);
  assert.ok(h.tiba.tutup.length); assert.equal(h.tiba.tutup[0], 1, 'yang paling murah ditutup dulu'); assert.equal(h.pemain[1].keluar, false); assert.ok(h.pemain[1].uang >= 0);
  const m = baru(3, { giliran: 1, milik: { 23: { p: 0, lantai: 3 } } });
  m.pemain[1].uang = 500;
  const t = ke(m, 23, false); assert.equal(t.pemain[1].keluar, false); assert.equal(t.pemain[1].uang, M.TALANGAN); assert.equal(t.tiba.rebut, null, 'uang talangan bukan buat mengambil alih');
  m.pemain[1].talang = true; const k = ke(m, 23, false);
  assert.equal(k.pemain[1].keluar, true); assert.equal(k.pemain[1].uang, 0); assert.equal(k.pemain[0].uang, M.MODAL + 500);
  assert.equal(M.lanjut(k).giliran, 2);
});

test("Syu'un: keluar dengan jawaban benar atau dadu kembar, paling lama tiga giliran", () => {
  const s = singgah(baru(), cari('syuun')); assert.equal(s.pemain[0].antre, true);
  const aku = { ...M.lanjut(s), giliran: 0 }; assert.equal(M.tingkatSoal(aku), 1);
  const benar = M.jawab(aku, true); assert.equal(benar.fase, 'lempar'); assert.equal(benar.pemain[0].antre, false); assert.equal(M.lempar(benar, tenaga(5)).pemain[0].pos, cari('syuun') + 5);
  const salah = M.jawab(aku, false); assert.equal(salah.pemain[0].pos, cari('syuun')); assert.equal(salah.pemain[0].antre, true); assert.equal(salah.tiba.jenis, 'antre');
  const kembar = M.lempar(aku, tenaga(4, true)); assert.equal(kembar.pemain[0].antre, false); assert.equal(kembar.pemain[0].pos, cari('syuun') + 4); assert.equal(kembar.lagi, false, 'keluar dengan kembar tidak menambah lemparan');
  let x = aku; for (let i = 1; i < M.ANTRE_MAKS; i++) { const h = M.lempar(x, tenaga(5)); assert.equal(h.tiba.jenis, 'antre'); x = { ...M.lanjut(h), giliran: 0 }; }
  assert.equal(M.lempar(x, tenaga(5)).pemain[0].antre, false);
});

test('lewat Mulai dapat kiriman; petak lain memberi hasilnya', () => {
  const s = singgah(baru(), 1);
  assert.equal(s.pemain[0].pos, 1); assert.equal(s.pemain[0].uang, M.MODAL + M.BONUS_PUTARAN);
  const kartu = ke(baru(), cari('kartu')); assert.equal(kartu.pemain[0].uang, M.MODAL + M.HADIAH_KARTU); assert.equal(kartu.tiba.hadiah, 'pihak'); assert.equal(kartu.pemain[0].pihak, 2); assert.equal(ke(baru(), cari('kartu'), false).tiba.hadiah, null);
  const kitab = M.ambil(singgah(baru(), cari('kitab')));
  assert.equal(kitab.pemain[0].bantuan, 2); assert.equal(kitab.pemain[0].uang, M.MODAL - M.PETAK[cari('kitab')].harga);
  let k = baru();
  for (const n of M.kejutanPeta('kairo')) { const x = M.KEJUTAN[n]; if (x.pilihan) { k = { ...baru(), kejutan: k.kejutan + 1 }; continue; } const h = ke(k, cari('kejutan')); assert.equal(h.pemain[0].uang, M.MODAL + (x.uang || 0)); assert.equal(h.pemain[0].karneh, x.karneh || 0); assert.equal(h.tiba.pilih ?? null, null, 'belum ada rumah lawan'); k = { ...baru(), kejutan: h.kejutan }; }
});

test('permainan penuh selalu selesai, seimbang, uang tidak pernah minus, dan keadaan lama tidak berubah', () => {
  let benih = 7; const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
  const ahli = Object.keys(M.KEAHLIAN), barang = Object.keys(M.BARANG), jaya = {}, ikut = {}; let pertama = 0, harap = 0, keluar = 0, mendadak = 0;
  for (let g = 0; g < 300; g++) {
    const n = 2 + (g % 3); let s = M.mulai({ materi: 'm', pemain: orang(n).map((p, i) => ({ ...p, lv: 1 + (g % 25), keahlian: ahli[(g + i * 2 + (i > 2 ? 1 : 0)) % 6], barang: barang[(g + i) % 4] })), rondeMaks: 12 }), langkah = 0;
    s.pemain.forEach(p => { ikut[p.keahlian] = (ikut[p.keahlian] || 0) + 1 / n; });
    while (s.fase !== 'selesai') {
      assert.ok(++langkah < 900, 'bot berputar-putar');
      const beku = langkah % 9 ? null : JSON.stringify(s), b = M.langkahBot(s, acak);
      assert.notEqual(b, s); if (beku) { assert.equal(JSON.stringify(s), beku); assert.ok(b.fase === 'selesai' || M.bacaSimpanan(JSON.stringify(b))); } assert.ok(M.kejadian(s, b));
      for (const p of b.pemain) for (const q of ['uang', 'bantuan', 'karneh', 'pihak', 'izin']) assert.ok(p[q] >= 0 && Number.isInteger(p[q]), q);
      s = b;
    }
    const j = M.peringkat(s)[0]; if (j === 0) pertama++; harap += 1 / n; if (s.menang) { mendadak++; assert.equal(j, s.menang.siapa); } jaya[s.pemain[j].keahlian] = 1 + (jaya[s.pemain[j].keahlian] || 0);
    keluar += s.pemain.filter(p => p.keluar).length;
  }
  assert.ok(pertama > harap * 0.7 && pertama < harap * 1.35, `giliran pertama: ${pertama} dari harapan ${harap.toFixed(0)}`);
  assert.ok(keluar < 30, `kebanyakan pemain bangkrut: ${keluar}`); assert.ok(mendadak > 9 && mendadak < 110, `menang mendadak: ${mendadak}/300`);
  for (const a of ahli) assert.ok(jaya[a] > ikut[a] * 0.5 && jaya[a] < ikut[a] * 1.6, `${a}: menang ${jaya[a]} dari harapan ${ikut[a].toFixed(0)}`);
});

test('karakter: kelas naik bersama level, poin ilmu cuma dari belajar, dan kekuatannya ikut naik', () => {
  assert.deepEqual([1, 4, 5, 9, 13, 18, 22, 25].map(lv => M.kelas({ keahlian: 'sendiri', lv })), ['B', 'B', 'A', 'A+', 'S', 'S+', 'SS', 'SS']);
  assert.deepEqual(Object.keys(M.KEAHLIAN).map(keahlian => M.kelas({ keahlian, lv: 9 })), ['B', 'A', 'A+', 'S', 'S+', 'SS'], 'tingkat karakter bawaan tetap');
  for (const x of Object.values(M.KEAHLIAN)) assert.deepEqual(Object.keys(x.stat), Object.keys(M.STAT));
  assert.equal(M.poinMain(6, true), 100); assert.equal(M.poinMain(6, false), 60);
  const t = { poin: 100, lv: {} }, n = M.naikLevel(t, 'thalib'); assert.deepEqual(n, { poin: 100 - M.biayaNaik(1), lv: { thalib: 2 } }); assert.deepEqual(t, { poin: 100, lv: {} });
  assert.equal(M.naikLevel({ poin: 5, lv: {} }, 'thalib').poin, 5); const mentok = { poin: 9999, lv: { thalib: M.LEVEL_MAKS } }; assert.equal(M.naikLevel(mentok, 'thalib'), mentok);
  for (const k of Object.keys(M.STAT)) for (const a of Object.keys(M.KEAHLIAN)) { const s = M.nilaiStat({ keahlian: a, lv: M.LEVEL_MAKS }, k); assert.ok(s >= M.nilaiStat({ keahlian: a, lv: 1 }, k) && s < 60, `${a} ${k} ${s}`); }
  assert.equal(M.nilaiStat({}, 'sewa'), 0);
  const r = M.catatMain({ poin: 5, lv: { thalib: 2 } }, { benar: 3, jawab: 4, juara: true }); assert.deepEqual(r, { poin: 75, lv: { thalib: 2 }, main: 1, menang: 1, benar: 3, jawab: 4 });
  assert.deepEqual(M.catatMain(r, { benar: 1, jawab: 2, juara: false }), { poin: 85, lv: { thalib: 2 }, main: 2, menang: 1, benar: 4, jawab: 6 }); assert.equal(M.naikLevel(r, 'thalib').main, 1, 'riwayatnya tidak hilang');
});

test('pilih giliran: urutannya lengkap, yang jalan belakangan dapat bekal lebih, dan putaran dihitung dari yang duluan', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < n; k++) {
    const u = M.urutanJalan(n, k); assert.equal(u[0], k); assert.deepEqual([...u].sort(), [...Array(n).keys()]);
    const awal = M.mulai({ materi: 'm', pemain: orang(n), undi: true }); assert.equal(awal.undi, true); let s = M.tentukanGiliran(awal, k);
    assert.ok(!s.undi); assert.equal(awal.undi, true, 'keadaan lama tidak berubah'); assert.equal(u[s.giliran], 0); assert.equal(s.ronde, 1);
    const uang = u.map((_, i) => s.pemain[i].uang), urut = [...uang.keys()].sort((x, y) => u[x] - u[y]).map(i => uang[i]); assert.deepEqual(urut, [...urut].sort((x, y) => x - y)); assert.equal(new Set(urut).size, n);
    const jalan = []; for (let i = 0; i < n; i++) { assert.equal(s.ronde, 1); jalan.push(s.giliran); s = M.lanjut({ ...s, fase: 'tiba', tiba: { jenis: 'mulai', selesai: true } }); }
    assert.equal(new Set(jalan).size, n); assert.equal(s.ronde, 2); assert.equal(u[s.giliran], 0);
  }
});

test('lobi: riwayat main disimpan paling banyak lima, bintang capaian dihitung dari catatan sendiri', () => {
  let t = { poin: 0, lv: {} }; for (let i = 1; i <= 7; i++) t = M.catatMain(t, { benar: 10, jawab: 12, juara: i > 6, riwayat: { materi: `m${i}`, urutan: i > 6 ? 1 : 2 } });
  assert.equal(t.riwayat.length, M.RIWAYAT_MAKS); assert.deepEqual(t.riwayat[0], { materi: 'm7', urutan: 1, benar: 10, jawab: 12, juara: true });
  assert.deepEqual(M.capaian(t).map(x => [x.kode, x.n, x.bintang, x.target]), [['main', 7, 2, 20], ['menang', 1, 1, 5], ['benar', 70, 1, 100]]);
  assert.deepEqual(M.capaian({}).map(x => x.bintang), [0, 0, 0]); assert.equal(M.capaian({ main: 999 })[0].bintang, 3);
});

test('uang di papan: tiap jumlah pemain punya sisi sendiri-sendiri, pemilik HP selalu di kiri bawah, dekat kartunya', () => {
  for (const n of [1, 2, 3, 4]) { const x = V.SUDUT_PEMAIN[n]; assert.equal(x.length, n); assert.equal(new Set(x).size, n); assert.equal(x[0], 'kiri-bawah'); }
});

test('barang bawaan mengisi bekal awal, dan surat izin menolak satu gangguan', () => {
  const isi = (barang) => M.mulai({ materi: 'm', pemain: [{ nama: 'a', jenis: 'aku', barang }, { nama: 'b', jenis: 'bot' }] }).pemain[0];
  assert.equal(isi('ransel').bantuan, 3); assert.equal(isi('kompas').pihak, 3); assert.deepEqual([isi('berkas').karneh, isi('berkas').izin], [1, 1]); assert.equal(isi('celengan').uang, M.MODAL + 3000); assert.equal(isi(undefined).bantuan, 1);
  const nomor = M.KEJUTAN.findIndex(k => k.gambar === 'bongkar'), s = baru(2, { milik: { 5: { p: 1, lantai: 3 } }, kejutan: nomor }); s.pemain[1].izin = 1;
  const b = M.pilihPetak(singgah(s, cari('kejutan')), 5); assert.equal(b.tiba.ditolak, true); assert.equal(b.milik[5].lantai, 3); assert.equal(b.pemain[1].izin, 0);
});

test('soal: tingkatnya sesuai kartu, yang salah kembali setelah tiga soal lain, semua soal kebagian', () => {
  const soal = Array.from({ length: 15 }, (_, i) => ({ level: 1 + (i % 4) }));
  assert.equal(M.kelompokTingkat(soal[M.pilihSoal(soal, {}, 1)]), 1);
  assert.equal(M.kelompokTingkat(soal[M.pilihSoal(soal, {}, 3)]), 3);
  let ingat = M.catatSoal({}, 0, false);
  for (const i of [4, 8, 1]) { assert.notEqual(M.pilihSoal(soal, ingat, 1), 0); ingat = M.catatSoal(ingat, i, true); }
  assert.equal(M.pilihSoal(soal, ingat, 1), 0);
  assert.equal(ingat[4].k, 2); assert.equal(M.dikuasai(soal, ingat), 3);
  assert.equal(M.catatSoal(ingat, 0, true)[0].k, 1, 'yang pernah salah perlu benar dua kali');
  let semua = {}; const pernah = new Set();
  for (let n = 0; n < 60; n++) { const i = M.pilihSoal(soal, semua, 1 + (n % 3)); pernah.add(i); semua = M.catatSoal(semua, i, true); }
  assert.equal(pernah.size, 15);
});

test('acak pilihan dan bantuan tidak menghilangkan jawaban yang benar', () => {
  const q = { question: 'q', options: ['a', 'b', 'c', 'd'], answer: 2 };
  for (let n = 0; n < 40; n++) {
    const a = M.acakPilihan(q);
    assert.equal(a.options[a.answer], 'c');
    const buang = M.buangDua(a);
    assert.equal(buang.length, 2); assert.ok(!buang.includes(a.answer));
  }
  const tf = { type: 'tf', question: 'q', options: ['b', 's'], answer: 1 };
  assert.equal(M.acakPilihan(tf), tf); assert.deepEqual(M.buangDua(tf), []);
});

test('paket bawaan siap main dan soal rusak dari AI dibuang', () => {
  for (const p of PRESETS) {
    const m = M.materiPaket(p);
    assert.equal(m.soal.length, p.quiz.length); assert.ok(m.soal.length >= 12);
    assert.deepEqual([...new Set(m.soal.map(M.kelompokTingkat))].sort(), [1, 2, 3]);
    assert.ok(M.daftarKartu(m).length >= 6);
  }
  const data = { quiz: [{ question: 'a', options: ['1', '2'], answer: 1 }, { question: 'b', options: ['1', ''], answer: 0 }, { question: 'c', options: ['1', '2'], answer: 5 }, null] };
  assert.equal(M.materiAi({ id: 'x', judul: 'X', data }).soal.length, 1);
});

test('simpanan rusak diabaikan', () => {
  assert.equal(M.bacaSimpanan('{'), null); assert.equal(M.bacaSimpanan(null), null); assert.equal(M.bacaSimpanan('{"v":1}'), null);
  assert.ok(M.bacaSimpanan(JSON.stringify(baru())));
});

test('papan 3D: 24 petak menutup tepi papan tanpa tumpang tindih, dan ketukan mengenai petak yang benar', () => {
  const isi = new Map();
  for (let i = 0; i < 24; i++) {
    const p = V.letak3d(i), w = p.pojok || p.samping ? 3 : 2, d = p.pojok || !p.samping ? 3 : 2;
    for (let x = p.x - w / 2 + 0.25; x < p.x + w / 2; x += 0.5) for (let z = p.z - d / 2 + 0.25; z < p.z + d / 2; z += 0.5) {
      const k = `${x.toFixed(2)},${z.toFixed(2)}`; assert.ok(!isi.has(k), `petak ${i} menimpa ${isi.get(k)}`); isi.set(k, i); assert.equal(V.petakDi3d(x, z), i);
    }
    assert.equal(V.petakDi3d(...V.dalamPetak(i, 0.6, -0.9)), i);
  }
  assert.equal(isi.size, (16 * 16 - 10 * 10) * 4); assert.equal(V.petakDi3d(0, 0), -1); assert.equal(V.petakDi3d(9, 0), -1);
});

test('lawan dipilih yang warnanya beda jelas, tanpa tokoh kembar', () => {
  const calon = [['a', '#4a9be0', '#ecd94a'], ['b', '#3f7fe0', '#f0a52c'], ['c', '#e3d62c', '#b0282a'], ['d', '#d8302a', '#2f9a4e'], ['e', '#1f8a4c', '#e9c46a']].map(([kode, ...warna]) => ({ kode, warna }));
  const p = M.pilihBeda(calon, ['#f07f1e', '#1a1a1a'], 3); assert.equal(new Set(p).size, 3); assert.ok(!(p.includes('a') && p.includes('b')), 'dua biru sekaligus');
  assert.equal(M.pilihBeda(calon, ['#f07f1e', '#1a1a1a'], 9).length, 5);
});

test('semua map: petaknya sama harga dan kawasannya, tiap tempat punya nama dan gambar', () => {
  assert.deepEqual(Object.keys(PT.PETA), ['kairo', 'malam', 'gurun', 'iskandariyah']);
  for (const [id, peta] of Object.entries(PT.PETA)) {
    if (peta.lahan) assert.equal(peta.lahan.length, M.PETAK.filter(p => p.kawasan).length, id);
    const petak = PT.petakPeta(id); assert.equal(petak.length, 24);
    petak.forEach((p, i) => {
      const a = M.PETAK[i]; assert.deepEqual([p.jenis, p.harga, p.kawasan], [a.jenis, a.harga, a.kawasan], `${id} ${i}`);
      assert.ok(IKON[p.gambar], `${id}: ikon ${p.gambar} belum ada`); 
    });
    assert.equal(new Set(petak.filter(p => p.kawasan).map(p => p.nama)).size, 15, `${id}: nama tempat kembar`);
    for (const k of Object.keys(M.KAWASAN)) assert.ok(PT.namaKawasan(id, k));
    assert.ok(fs.existsSync(new URL(`../public/assets/monopoli/peta-${id}.webp`, import.meta.url)), id);
  }
  for (const b of ['lebar', 'tegak', 'muat', 'dadu', 'jalur', 'lampu']) assert.ok(fs.existsSync(new URL(`../public/assets/monopoli/sampul-${b}.webp`, import.meta.url)), b);
  assert.equal(PT.petaAda(undefined), 'kairo'); assert.equal(PT.petaAda('toString'), 'kairo');
});

test('tiap tempat di semua map punya dioramanya sendiri dan muat di petaknya', async () => {
  const { TEMPAT } = await import('../src/monopoli-tempat.js'), { Rakit } = await import('../src/monopoli-mainan.js');
  const nama = new Set(Object.keys(PT.PETA).flatMap(id => PT.petakPeta(id).filter(p => p.kawasan).map(p => p.nama)));
  assert.deepEqual([...nama].filter(n => !TEMPAT[n]), []); assert.deepEqual(Object.keys(TEMPAT).filter(n => !nama.has(n)), []);
  for (const n of nama) for (const malam of [false, true]) {
    const r = new Rakit(malam); TEMPAT[n][1](r); const g = r.jadi(); g.computeBoundingBox(); const { min, max } = g.boundingBox;
    assert.ok(min.x > -1.25 && max.x < 1.25 && min.z > -0.95 && max.z < 0.95 && max.y < 2, `${n}: keluar dari petaknya`);
    assert.ok(g.attributes.position.count / 3 < 16000, `${n}: terlalu berat`);
  }
});

test('map ikut tersimpan, simpanan lama tanpa map tetap bisa dilanjutkan di Kairo', () => {
  const s = M.mulai({ materi: 'x', peta: 'gurun', pemain: [{ nama: 'A', jenis: 'aku' }, { nama: 'B', jenis: 'bot' }] });
  assert.equal(M.bacaSimpanan(JSON.stringify(M.lanjut(M.lempar(s, 0.3)))).peta, 'gurun');
  const { peta, ...lama } = s; assert.equal(PT.petaAda(M.bacaSimpanan(JSON.stringify(lama)).peta), 'kairo');
});

test('tiap Kejutan punya ikon kartu, dan potongan lembar tidak meleset', () => {
  for (const k of M.KEJUTAN) assert.ok(IKON[IKON_KARTU[k.gambar] || k.gambar], k.teks);
  assert.equal(potong('tokoh', LEMBAR.tokoh.isi.at(-1)).backgroundPosition, '100% 100%'); assert.equal(potong('tokoh', LEMBAR.tokoh.isi[0]).backgroundPosition, '0% 0%');
  for (const l of Object.values(LEMBAR)) assert.equal(new Set(l.isi).size, l.isi.length);
});

test('Pohon Talqeeh: tumbuh tiap jawaban benar siapa pun, yang membuatnya berbuah memanen, lalu mulai lagi', () => {
  let s = baru(2); assert.equal(M.tahapPohon(s), 0);
  const tahap = [], panen = [];
  for (let i = 0; i < 11; i++) {
    const h = singgah({ ...s, pemain: s.pemain.map(p => ({ ...p, runtun: 0 })) }, cari('kartu')), b = M.jawab(h, true), siapa = h.giliran;
    tahap.push(M.tahapPohon(b)); if (b.tiba.panen) panen.push(i); assert.equal(b.pemain[siapa].uang - h.pemain[siapa].uang, b.tiba.panen ? M.PANEN : 0); assert.equal(M.kejadian(h, b).some(x => x.jenis === 'panen'), !!b.tiba.panen);
    s = M.lanjut(b);
  }
  assert.deepEqual(tahap, [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1]); assert.deepEqual(panen, [4, 9]);
  const empat = baru(2); empat.pemain.forEach(p => { p.benar = 2; }); const salah = ke(empat, cari('kartu'), false); assert.equal(M.tahapPohon(salah), 4); assert.equal(salah.tiba.panen, false);
});

// Ukuran gambar dari kepala berkas WebP (VP8X).
const ukuranWebp = (b) => { assert.equal(b.toString('latin1', 12, 16), 'VP8X'); return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
test('lembar gambar: berkasnya ada, ukurannya pas dengan isinya, dan cukup ringan untuk HP', () => {
  let berat = 0;
  for (const [n, l] of Object.entries(LEMBAR)) {
    const b = fs.readFileSync(new URL(`../public/assets/monopoli/${n}.webp`, import.meta.url)); berat += b.length;
    assert.deepEqual(ukuranWebp(b), [l.kolom * l.sel, Math.ceil(l.isi.length / l.kolom) * l.sel], n);
  }
  assert.ok(berat < 1.6e6, `${Math.round(berat / 1024)} KB`);
  assert.deepEqual(letakSel('tokoh', 'maba-putra'), [0, 0, LEMBAR.tokoh.sel]); assert.deepEqual(letakSel('tokoh', 'mulazim-putra'), [0, LEMBAR.tokoh.sel, LEMBAR.tokoh.sel]);
});

test('karakter: enam keahlian, masing-masing putra dan putri, punya gambar badan dan kepala', () => {
  assert.equal(LEMBAR.tokoh.isi.length, 12);
  for (const k of Object.keys(M.KEAHLIAN)) for (const putri of [false, true]) { const n = namaTokoh(k, putri); assert.equal(n, `${k}-${putri ? 'putri' : 'putra'}`); assert.ok(LEMBAR.tokoh.isi.includes(n), n); assert.ok(fs.existsSync(new URL(`../public/assets/monopoli/wajah/${n}.webp`, import.meta.url)), `wajah ${n}`); }
  assert.equal(namaTokoh(undefined, true), 'maba-putri', 'simpanan lama tanpa keahlian');
});

test('keahlian, barang, dan kekuatan semuanya punya ikon', () => {
  for (const x of [...Object.values(M.KEAHLIAN), M.SENDIRI, ...Object.values(M.BARANG), ...Object.values(M.KEKUATAN)]) assert.ok(IKON[x.gambar], x.nama);
});

test('simpanan versi lama dinaikkan ke aturan dadu dan tetap bisa dilanjutkan', () => {
  const pemain = [0, 1].map(i => ({ nama: `P${i}`, rupa: { kode: 'kpj' }, jenis: i ? 'bot' : 'aku', uang: 500, pos: 2, antre: false, bantuan: 1, karneh: 0, runtun: 0, keluar: false, benar: 1, jawab: 1, keahlian: 'thalib' }));
  for (const v of [1, 2, 3]) for (const fase of ['pilih', 'tiba']) {
    const b = M.bacaSimpanan(JSON.stringify({ v, materi: 'm', peta: 'kairo', ronde: 2, rondeMaks: 12, giliran: 0, ekstra: 0, fase, milik: { 1: { p: 0, lantai: 1 } }, kejutan: 1, kartu: 0, jalan: null, tiba: fase === 'tiba' ? { jenis: 'kosong', petak: 2, harga: 60, boleh: true } : null, pemain }));
    assert.equal(b.v, 4); assert.equal(b.fase, 'lempar'); assert.equal(b.pemain[0].pos, 2); assert.equal(b.pemain[0].uang, v === 1 ? M.MODAL : 500); assert.deepEqual(b.milik[1], { p: 0, lantai: 1 });
    assert.equal(M.lempar(b, tenaga(5)).fase, 'tiba'); assert.deepEqual(M.bacaSimpanan(JSON.stringify(b)), b, 'tidak dinaikkan dua kali');
  }
});

test('angka uang: titik ribuan, minus di depan, dan padanan rupiahnya', () => {
  assert.equal(le(25000), '25.000'); assert.equal(le(-1500), '-1.500'); assert.equal(le(500), '500'); assert.equal(le(1234567), '1.234.567');
  assert.equal(rupiah(1000), '±Rp340 ribu'); assert.equal(rupiah(25000), '±Rp8,5 juta'); assert.equal(rupiah(1e6 / KURS), '±Rp1 juta');
  for (const p of M.PETAK) if (p.kawasan) assert.ok(p.harga >= 3000 && p.harga <= 12000 && p.harga % 50 === 0, p.nama);
});

test('ambil alih: bayar mampir dulu, lalu dua kali nilainya ke pemilik; markaz tidak bisa', () => {
  const s = baru(2, { milik: { 5: { p: 1, lantai: 2 } } }); s.pemain[0].uang = 60000;
  const h = ke(s, 5), harga = (M.PETAK[5].harga + M.biayaLantai(5)) * 2, biaya = h.tiba.dibayar;
  assert.deepEqual(h.tiba.rebut, { harga, boleh: true });
  const r = M.rebut(h); assert.deepEqual(r.milik[5], { p: 0, lantai: 2 }); assert.equal(r.pemain[0].uang, 60000 - biaya - harga); assert.equal(r.pemain[1].uang, s.pemain[1].uang + biaya + harga);
  assert.equal(M.rebut(r), r); assert.equal(ke(s, 5, false).tiba.rebut, null, 'jawaban salah tidak boleh mengambil alih');
  assert.equal(ke({ ...s, milik: { 5: { p: 1, lantai: M.MARKAZ } } }, 5).tiba.rebut, null, 'markaz aman');
  assert.ok(M.kejadian(h, r).some(x => x.jenis === 'rebut' && x.dari === 1));
});

test('markaz: singgah lagi di rumah 3 lantai, lalu penuh', () => {
  const s = baru(2, { milik: { 1: { p: 0, lantai: 3 } } }), h = singgah(s, 1);
  assert.deepEqual(h.tiba.pilihan, [{ lantai: M.MARKAZ, harga: M.PETAK[1].harga, tingkat: 3 }]);
  const m = M.jawab(h, true, M.MARKAZ); assert.equal(m.milik[1].lantai, M.MARKAZ); assert.ok(M.kejadian(h, m).some(x => x.jenis === 'markaz'));
  assert.equal(ke({ ...s, milik: m.milik }, 1).tiba.sebab, 'penuh');
});

test('menang mendadak: satu sisi papan, kelima warna, dua warna penuh, atau tiga markaz, didahului peringatan', () => {
  assert.equal(M.SISI_PAPAN.flat().length, 15);
  const [baris] = M.SISI_PAPAN, isi = (petak, p = 0) => Object.fromEntries(petak.map(i => [i, { p, lantai: 1 }])), akhir = baris.at(-1);
  const s = baru(2, { milik: isi(baris.slice(0, -1)) });
  assert.deepEqual(M.ancaman(s), [{ siapa: 0, petak: akhir, jenis: 'baris' }]); assert.equal(M.cekMenang(s), null);
  assert.deepEqual(M.ancaman({ ...s, milik: { ...s.milik, [akhir]: { p: 1, lantai: M.MARKAZ } } }), [], 'markaz lawan menutup jalan');
  const a = ke(s, akhir); assert.equal(a.menang.jenis, 'baris'); const z = M.lanjut(a); assert.equal(z.fase, 'selesai'); assert.equal(M.peringkat(z)[0], 0);
  const dua = M.PETAK.map((_, i) => i).filter(i => ['azhar', 'kampus'].includes(M.PETAK[i].kawasan));
  assert.equal(M.cekMenang(baru(2, { milik: isi(dua, 1) }))?.jenis, 'kawasan'); assert.ok(M.ancaman(baru(2, { milik: isi(dua.slice(0, -1), 1) })).some(x => x.jenis === 'kawasan' && x.petak === 23));
  // Satu tempat di tiap warna: 1 azhar, 5 asyir, 11 nasr, 16 nil, 21 kampus.
  const empat = baru(2, { milik: isi([1, 5, 11, 16]) }); assert.equal(M.cekMenang(empat), null); assert.deepEqual(M.jalanMenang(empat, 0), { warna: 4, penuh: 0, markaz: 0 });
  assert.deepEqual(M.ancaman(empat), [21, 22, 23].map(petak => ({ siapa: 0, petak, jenis: 'warna', kawasan: 'kampus' })));
  assert.deepEqual(M.ancaman({ ...empat, milik: { ...empat.milik, 22: { p: 1, lantai: M.MARKAZ } } }).map(x => x.petak), [21, 23], 'markaz lawan tidak bisa diambil');
  assert.equal(M.kejadian(baru(2, { milik: isi([1, 5, 11]) }), empat).filter(x => x.jenis === 'awas').length, 1, 'tiga tempat pilihan cukup sekali diumumkan');
  const lima = ke(empat, 21); assert.equal(lima.menang.jenis, 'warna'); assert.equal(lima.menang.petak.length, 5); assert.equal(M.lanjut(lima).fase, 'selesai');
  // Markaz ketiga, lewat petak rumah sendiri atau hadiah berhenti di Mulai.
  const m = baru(2, { milik: { 1: { p: 0, lantai: M.MARKAZ }, 7: { p: 0, lantai: M.MARKAZ }, 13: { p: 0, lantai: 3 } } }); m.pemain[0].uang = 90000; assert.equal(M.cekMenang(m), null); assert.deepEqual(M.ancaman(m), [{ siapa: 0, petak: 13, jenis: 'markaz' }]);
  assert.equal(ke(m, 13, true, M.MARKAZ).menang.jenis, 'markaz'); assert.equal(M.pilihPetak(ke(m, 0), 13).menang.jenis, 'markaz');
});

test('keistimewaan warna: aktif dari dua tempat, hilang kalau lepas, dan cuma untuk pemiliknya', () => {
  const punya = (k, n, p = 0, lantai = 1) => Object.fromEntries(M.PETAK.map((_, i) => i).filter(i => M.PETAK[i].kawasan === k).slice(0, n).map(i => [i, { p, lantai }])), s = (k, n, p) => baru(2, { milik: punya(k, n, p) });
  assert.deepEqual(Object.keys(M.ISTIMEWA), Object.keys(M.KAWASAN));
  for (const k of Object.keys(M.KAWASAN)) { assert.equal(M.punyaIstimewa(s(k, 1), k, 0), false); assert.equal(M.punyaIstimewa(s(k, 2), k, 0), true); assert.equal(M.punyaIstimewa(s(k, 2), k, 1), false); }
  assert.equal(M.kiriman(s('azhar', 1), 0), M.BONUS_PUTARAN); assert.equal(M.kiriman(s('azhar', 2), 0), M.BONUS_PUTARAN * 1.5); assert.equal(M.kiriman(s('azhar', 2), 1), M.BONUS_PUTARAN);
  const penuh = M.hargaBangun(s('asyir', 1), 21, 0, 0, 3); assert.ok(Math.abs(M.hargaBangun(s('asyir', 2), 21, 0, 0, 3) - penuh * 0.75) <= 25); assert.equal(M.hargaBangun(s('asyir', 2), 21, 1, 0, 3), penuh);
  const rumah = (n) => ({ ...s('nasr', n), milik: { ...punya('nasr', n), 1: { p: 0, lantai: 2 } } }); assert.ok(Math.abs(M.hargaRebut(rumah(2), 1, 1) - M.hargaRebut(rumah(1), 1, 1) * 1.5) <= 25, 'berlaku untuk semua rumahnya');
  const [w] = Object.keys(punya('nil', 1)).map(Number); assert.ok(Math.abs(M.biayaMampir(s('nil', 2), w) - M.biayaMampir(s('nil', 1), w) * 1.25) <= 50); assert.ok(Math.abs(M.biayaMampir(s('nil', 3), w) - M.biayaMampir(s('nil', 1), w) * 2.5) <= 100);
  assert.equal(ke(s('kampus', 1), 5).pemain[0].daya, 1); assert.equal(ke(s('kampus', 2), 5).pemain[0].daya, M.DAYA_PENUH);
  const jadi = (a, b) => M.kejadian(s('nasr', a), s('nasr', b)).map(x => x.jenis); assert.deepEqual(jadi(1, 2), ['istimewa']); assert.deepEqual(jadi(2, 3), ['kawasan']); assert.deepEqual(jadi(3, 2), []);
});

test('benar beruntun memberi satu bekal bergiliran, salah mengulang dari nol', () => {
  const s = baru(2); s.pemain[0].runtun = 2;
  const h = ke(s, 1); assert.equal(h.tiba.hadiah, M.HADIAH[0]); assert.equal(h.pemain[0][M.HADIAH[0]], s.pemain[0][M.HADIAH[0]] + 1); assert.equal(h.pemain[0].runtun, 0); assert.equal(h.hadiah, 1);
  assert.equal(ke({ ...s, hadiah: 1 }, 1).tiba.hadiah, M.HADIAH[1]); assert.equal(ke(s, 1, false).pemain[0].runtun, 0);
  s.pemain[0] = { ...s.pemain[0], runtun: 1, keahlian: 'bahits' }; assert.ok(ke(s, 1).tiba.hadiah);
});

test('tramco, daurah, dan garis Mulai: pemain memilih tempatnya sendiri', () => {
  const milik = { 1: { p: 0, lantai: 1 }, 5: { p: 1, lantai: 2 } }, s = baru(2, { milik });
  const t = ke(s, cari('tramco')); assert.equal(t.tiba.pilih.petak.length, 23); assert.equal(ke(s, cari('tramco'), false).tiba.pilih ?? null, null);
  const n = M.pilihPetak(t, 1); assert.equal(n.pemain[0].pos, 1); assert.equal(n.tiba.jenis, 'punyaku'); assert.equal(n.pemain[0].uang, M.MODAL - M.ONGKOS_TRAMCO + M.BONUS_PUTARAN, 'lewat Mulai tetap dapat kiriman'); assert.equal(n.jalan.tramco, true);
  assert.equal(M.pilihPetak(t, cari('tramco')), t);
  const d = M.pilihPetak(ke(s, cari('daurah')), 1); assert.deepEqual(d.daurah, { petak: 1, kali: 2 }); assert.equal(M.biayaMampir(d, 1), M.biayaMampir(s, 1) * 2); assert.equal(M.kaliDaurah(d), 3); assert.equal(M.kaliDaurah({ daurah: { kali: 5 } }), 5);
  const u = ke(s, 0); assert.deepEqual(u.tiba.pilih, { aksi: 'bangun', petak: [1] }); assert.equal(M.pilihPetak(u, 1).milik[1].lantai, 2); assert.equal(singgah(baru(), cari('daurah')).tiba.tanya, null, 'belum punya rumah');
});

test('kartu kejutan: karneh, mati listrik, dan bongkar lantai', () => {
  const nomor = (g) => M.KEJUTAN.findIndex(k => k.gambar === g), milik = { 5: { p: 1, lantai: 3 }, 7: { p: 1, lantai: M.MARKAZ } }, s = baru(2, { milik });
  const k = M.bayarSaja(singgah({ ...s, pemain: s.pemain.map(p => ({ ...p, karneh: 1 })) }, 5), true); assert.equal(k.tiba.karneh, true); assert.equal(k.pemain[0].karneh, 0); assert.equal(k.pemain[0].uang, M.MODAL);
  const b = singgah({ ...s, kejutan: nomor('bongkar') }, cari('kejutan')); assert.deepEqual(b.tiba.pilih.petak, [5], 'markaz tidak bisa dibongkar'); assert.equal(M.pilihPetak(b, 5).milik[5].lantai, 2);
  const p = M.pilihPetak(singgah({ ...s, kejutan: nomor('padam') }, cari('kejutan')), 7); assert.equal(M.biayaMampir(p, 7), 0); assert.equal(M.biayaMampir({ ...p, ronde: p.ronde + 2 }, 7), M.biayaMampir(s, 7));
});

test('Musim Imtihan dan keahlian mengubah biayanya', () => {
  const s = baru(2, { milik: { 5: { p: 1, lantai: 1 } } }), biaya = M.biayaMampir(s, 5), pakai = (i, keahlian) => ({ ...s, pemain: s.pemain.map((p, j) => (j === i ? { ...p, keahlian } : p)) });
  assert.equal(M.musimImtihan({ ronde: 9, rondeMaks: 12 }), false); assert.equal(M.biayaMampir({ ...s, ronde: 10 }, 5), biaya * 2);
  assert.ok(M.biayaMampir(pakai(1, 'mulazim'), 5) > biaya); assert.ok(M.bayarSaja(singgah(pakai(0, 'syaikh'), 5)).tiba.dibayar < biaya); assert.ok(M.hargaBangun(pakai(0, 'thalib'), 5, 0, 0, 1) < M.PETAK[5].harga);
});

test('panggung mendatar: HP tegak diputar, dan letak jarinya tetap pas', () => {
  assert.deepEqual(V.susunPanggung(390, 664, true), { w: 664, h: 390, putar: true }); assert.deepEqual(V.susunPanggung(812, 375, true), { w: 812, h: 375, putar: false });
  assert.deepEqual(V.susunPanggung(1366, 768, false), { w: 1366, h: 768, putar: false }); assert.equal(V.susunPanggung(900, 1200, false).putar, false); assert.ok(V.susunPanggung(900, 1200, false).h < 900);
  // Gaya panggungnya: translateX(W) rotate(90deg), jadi titik (x, y) di panggung tampil di (W - y, x).
  const W = 390, r = { left: 0, top: 0, right: W, bottom: 664 }; for (const [x, y] of [[0, 0], [664, 390], [100, 40]]) assert.deepEqual(V.titikDiPanggung(W - y, x, r, true), [x, y]);
  assert.deepEqual(V.titikDiPanggung(50, 60, { left: 10, top: 20 }, false), [40, 40]);
  for (const [w, h] of [[640, 360], [664, 390], [844, 390], [1366, 768], [1920, 1080]]) { const k = V.besarLobi(w, h); assert.ok(w / k >= 739.9 && h / k >= 359.9 && k > 0.8, `${w}x${h}`); }
});

/* ── Kekuatan karakter ── */
const LAHAN = M.PETAK.map((p, i) => i).filter(i => M.PETAK[i].kawasan);
// Dua pemain dengan kekuatan `a` dan `b`; daya pemain yang disebut di `penuh` sudah terisi.
const adu = (a, b, penuh = [0]) => { const s = M.mulai({ materi: 'm', rondeMaks: 12, pemain: orang(2).map((p, i) => ({ ...p, keahlian: 'sendiri', kekuatan: [i ? b : a] })) }); penuh.forEach(i => { s.pemain[i].daya = M.DAYA_PENUH; }); return s; };
const dipakai = (s) => (s.aktif || []).map(x => `${x.siapa}:${x.kode}`);

test('daya: terisi tiap jawaban benar, tidak terisi kalau salah, dan tidak lewat dari penuh', () => {
  let s = adu('tameng', 'tameng', []);
  for (const [benar, n] of [[true, 1], [false, 1], [true, 2], [true, 2]]) { const h = ke({ ...s, giliran: 0, fase: 'lempar', tiba: null }, cari('kartu'), benar); assert.equal(h.pemain[0].daya, n); s = h; }
  assert.deepEqual(dipakai(s), []);
  const lama = ke(baru(2), cari('kartu')); assert.equal(lama.pemain[0].daya, 1, 'karakter tanpa kekuatan tetap jalan');
});

test('tiap kekuatan: aktif di kesempatannya, dayanya habis, dan tidak aktif sebelum penuh', () => {
  const a = LAHAN.find(i => i > 6), milikB = { [a]: { p: 1, lantai: 1 } }, milikA = { [a]: { p: 0, lantai: 1 } };
  const uji = (nama, siapa, h) => { assert.deepEqual(dipakai(h), [`${siapa}:${nama}`], nama); assert.equal(h.pemain[siapa].daya, 0, `${nama}: daya habis`); assert.deepEqual(M.dayaAktif({}, h).map(x => x.kode), [nama]); };
  // Uang tambahan untuk jawaban benar.
  const b0 = ke(adu('saku', 'tameng', []), cari('kartu')), b1 = ke(adu('saku', 'tameng'), cari('kartu')); uji('saku', 0, b1); assert.equal(b1.pemain[0].uang - b0.pemain[0].uang, M.UANG_SAKU); assert.deepEqual(dipakai(b0), []);
  // Melempar sekali lagi.
  const l = ke(adu('lagi', 'tameng'), cari('kartu')); uji('lagi', 0, l); const lj = M.lanjut(l); assert.equal(lj.giliran, 0); assert.equal(lj.lagiDaya, true); assert.equal(M.lanjut(ke(adu('lagi', 'tameng', []), cari('kartu'))).giliran, 1);
  // Kiriman saat lewat Mulai.
  const k0 = M.lempar(taruh(adu('kiriman', 'tameng', []), 0, 22), tenaga(3)), k1 = M.lempar(taruh(adu('kiriman', 'tameng'), 0, 22), tenaga(3)); uji('kiriman', 0, k1); assert.equal(k1.jalan.dikirim, 2 * k0.jalan.dikirim); assert.ok(k0.jalan.dikirim > 0);
  // Antre di Syu'un.
  const y = singgah(adu('kenal', 'tameng'), cari('syuun')); uji('kenal', 0, y); assert.equal(y.pemain[0].antre, false); assert.equal(singgah(adu('kenal', 'tameng', []), cari('syuun')).pemain[0].antre, true);
  // Sewa setengah harga.
  const n0 = M.hargaBangun(adu('nego', 'tameng', []), a, 0, 0, 1), n1 = M.hargaBangun(adu('nego', 'tameng'), a, 0, 0, 1); assert.ok(Math.abs(n1 - n0 / 2) <= 50, `${n0} ${n1}`); uji('nego', 0, ke(adu('nego', 'tameng'), a));
  // Numpang gratis, dan rumah ramai.
  const t0 = singgah({ ...adu('tamu', 'tameng', []), milik: milikB }, a), t1 = singgah({ ...adu('tamu', 'tameng'), milik: milikB }, a); assert.ok(t0.tiba.harga > 0); uji('tamu', 0, t1); assert.equal(t1.tiba.tamu, true); assert.equal(t1.pemain[0].uang, adu('tamu', 'tameng').pemain[0].uang);
  const r1 = singgah({ ...adu('tameng', 'ramai', [1]), milik: milikB }, a); uji('ramai', 1, r1); assert.equal(r1.tiba.harga, 2 * t0.tiba.harga);
  // Ambil alih setengah harga, dan rumah yang dikunci ganda.
  const h0 = M.hargaRebut({ ...adu('lobi', 'saku', []), milik: milikB }, a, 0), h1 = M.hargaRebut({ ...adu('lobi', 'saku'), milik: milikB }, a, 0); assert.ok(Math.abs(h1 - h0 / 2) <= 50, `${h0} ${h1}`);
  const m0 = ke({ ...adu('saku', 'tameng', []), milik: milikB }, a), m1 = ke({ ...adu('saku', 'tameng', [1]), milik: milikB }, a); assert.ok(m0.tiba.rebut?.boleh); uji('tameng', 1, m1); assert.equal(m1.tiba.rebut, null); assert.equal(m1.tiba.tameng, true);
  // Di rumah sendiri tidak ada yang terpakai percuma.
  assert.deepEqual(dipakai(singgah({ ...adu('tamu', 'ramai', [0, 1]), milik: milikA }, a)), []);
});

test('koleksi kekuatan: terbuka dari catatan belajar, yang terkunci tidak bisa dipasang', () => {
  const buka = (t) => M.koleksi(t).filter(x => x.buka).map(x => x.kode);
  assert.deepEqual(buka({}), ['saku', 'kiriman']); assert.deepEqual(M.pasangan({}), ['saku', 'kiriman']);
  assert.equal(buka({ benar: 200, main: 3, menang: 5 }).length, Object.keys(M.KEKUATAN).length);
  assert.deepEqual(M.pasangan({}, ['tameng', 'kiriman']), ['kiriman']); assert.deepEqual(M.pasangan({ benar: 20 }, ['kenal', 'kenal', 'saku']), ['kenal', 'saku']); assert.equal(M.pasangan({ benar: 200, main: 9, menang: 9 }, Object.keys(M.KEKUATAN)).length, M.SLOT);
  for (const x of Object.values(M.KEAHLIAN)) assert.ok(M.KEKUATAN[x.daya], x.nama);
  assert.equal(new Set(Object.values(M.KEAHLIAN).map(x => x.daya)).size, 6, 'tiap karakter beda kekuatannya');
});

test('karakter sendiri: semua pilihan bisa digambar, dan simpanan yang aneh dirapikan', () => {
  const awal = rapikanRupa(); assert.deepEqual(rapikanRupa(awal), awal); assert.deepEqual(rapikanRupa({ kulit: 'toString', baju: '<b>', bawa: 7 }), awal);
  for (const k of PILIHAN.kulit) assert.ok(KULIT[k], k); for (const k of [...PILIHAN.warnaBaju, ...PILIHAN.warnaKepala]) assert.ok(WARNA[k], k);
  for (const putri of [false, true]) for (const [k, isi] of Object.entries(PILIHAN)) for (const v of isi) { const x = svg(() => tokohSendiri({ ...awal, [k]: v, putri }), KOTAK_BADAN); assert.ok(x.length > 2000 && !/undefined|NaN/.test(x), `${k} ${v}`); }
});

test('ikon: semuanya garis di kotak 24, tanpa isian warna', () => {
  for (const [n, d] of Object.entries(IKON)) { assert.match(d, /^[MmLlHhVvCcSsQqTtAaZz0-9 .,\-]+$/, n); assert.ok(d.length > 5, n); }
});

test('tingkat karakter: terbuka dari jawaban benar, dan simpanan bernama lama tetap dikenal', () => {
  const buka = (t) => Object.keys(M.KEAHLIAN).filter(k => M.bukaKarakter(t, k).buka), syarat = Object.values(M.KEAHLIAN).map(x => x.syarat || 0);
  assert.deepEqual(buka({}), ['maba']); assert.deepEqual(buka(undefined), ['maba']); assert.deepEqual(buka({ benar: syarat[2] }), ['maba', 'thalib', 'mulazim']); assert.equal(buka({ benar: syarat.at(-1) }).length, 6);
  assert.deepEqual(syarat, [...syarat].sort((a, b) => a - b)); assert.equal(M.bukaKarakter({}, 'sendiri').buka, true); assert.deepEqual(M.bukaKarakter({ benar: 7 }, 'thalib'), { n: 7, target: 20, apa: 'benar', buka: false });
  const lama = M.rapikanTabungan({ poin: 9, benar: 3, lv: { ramah: 4, sendiri: 2 } }); assert.deepEqual(lama, { poin: 9, benar: 3, lv: { syaikh: 4, sendiri: 2 } }); assert.deepEqual(buka(lama), ['maba', 'syaikh'], 'yang pernah dinaikkan tidak terkunci lagi');
  assert.deepEqual(M.rapikanTabungan({}), { poin: 0, lv: {} }); assert.equal(M.namaBaru('toString'), 'toString'); assert.equal(M.namaBaru(undefined), undefined);
  const s = baru(2); s.pemain[0] = { ...s.pemain[0], keahlian: 'juragan' }; assert.equal(M.bacaSimpanan(JSON.stringify(s)).pemain[0].keahlian, 'mulazim');
});

test('kartu karakter: tiap karakter punya tiga pose, putra dan putri', () => {
  for (const [k, v] of Object.entries(M.KEAHLIAN)) { assert.equal(M.namaKarakter(k), v.nama); assert.equal(M.namaKarakter(k, true), v.putri); assert.ok(v.putri && v.putri !== v.nama); }
  assert.equal(M.namaKarakter('sendiri', true), M.SENDIRI.nama);
  for (const n of LEMBAR.tokoh.isi) for (const pose of POSE) assert.ok(fs.existsSync(new URL(`../public${alamatKartu(n, pose).split('?')[0]}`, import.meta.url)), `${n} ${pose}`);
});

test('karakter kembar: yang kedua dan seterusnya beda baju, dan gambarnya lengkap', () => {
  const p = (keahlian, putri, x = {}) => ({ nama: 'A', keahlian, rupa: { kode: 'kpj', putri, ...x } }), baju = (d) => M.setelkan(d).map(setelanKe);
  assert.deepEqual(baju([p('maba', false), p('maba', false), p('maba', false), p('maba', false)]), [0, 1, 2, 3], 'empat orang sama, empat baju');
  assert.deepEqual(baju([p('maba', false), p('maba', true), p('thalib', false), p('maba', true)]), [0, 0, 0, 1], 'putra dan putri bukan kembar');
  assert.deepEqual(baju([p('sendiri', false, { sendiri: { baju: 'koko' } }), p('sendiri', false, { sendiri: { baju: 'jubah' } }), p('sendiri', false, { sendiri: { baju: 'koko' } })]), [0, 0, 1]);
  const d = M.setelkan([p('syaikh', true), p('syaikh', true)]); assert.deepEqual(M.setelkan(d), d, 'mengulang tidak mengubah apa pun'); assert.ok(!('setelan' in d[0].rupa));
  assert.deepEqual(M.mulai({ materi: 'x', pemain: [p('maba', false), p('maba', false)].map(x => ({ ...x, jenis: 'orang' })) }).pemain.map(setelanKe), [0, 1]);
  for (const x of [undefined, 0, 4, '1', '../x', -1]) assert.equal(setelanKe({ rupa: { setelan: x } }), 0, String(x));
  for (const n of LEMBAR.tokoh.isi) for (const k of SETELAN) {
    const nama = namaSetelan(n, k); assert.deepEqual(pisahNama(nama), [n, k]); assert.deepEqual(letakSel('tokoh', nama), letakSel('tokoh', n));
    for (const a of [alamatWajah(nama), alamatDada(nama), ...POSE.map(x => alamatKartu(nama, x)), `/assets/monopoli/tokoh3d/${nama}.webp`]) assert.ok(fs.existsSync(new URL(`../public${a.split('?')[0]}`, import.meta.url)), a);
  }
  assert.deepEqual(pisahNama('maba-putra'), ['maba-putra', 0]);
});

test('lobi: menunya tidak membesar penuh di layar lebar, dan alun-alunnya tidak menutup jalan', async () => {
  for (const [w, h] of [[640, 360], [844, 390], [1000, 565], [1366, 768], [1920, 1080]]) { const k = V.besarRumah(w, h); assert.ok(k <= V.besarLobi(w, h) && k <= 1.5 && w / k >= 739.9 && h / k >= 359.9, `${w}x${h}`); }
  const { ALUN } = await import('../src/monopoli-kairo.js'), { BANGUN } = await import('../src/monopoli-mainan.js'), { PETA } = await import('../src/monopoli-peta.js');
  for (const peta of Object.keys(PETA)) for (const [jenis, x, z] of ALUN[peta].kota) {
    assert.ok(BANGUN[jenis], `${peta}: ${jenis}`); if (jenis === 'untaian') continue;
    const j = Math.max(Math.abs(x), Math.abs(z)); assert.ok(j < 9.4 || j > 12.4, `${peta}: ${jenis} di jalan (${j.toFixed(1)})`);
  }
});

test('tekstur prosedural: tiap bahan punya lembar sendiri, dan warnanya rata-rata tidak bergeser', async () => {
  const { RUPA, lembarRupa } = await import('../src/monopoli-tekstur.js'), { Rakit, BANGUN } = await import('../src/monopoli-mainan.js'), t = lembarRupa(), { data, width: n, depth } = t.image;
  assert.equal(depth, Math.max(...Object.values(RUPA)) + 1);
  for (let l = 0; l < depth; l++) { let a = 0, lo = 255, hi = 0; for (let i = 0; i < n * n; i++) { const w = data[(l * n * n + i) * 4 + 3]; a += w; lo = Math.min(lo, w); hi = Math.max(hi, w); } a /= n * n * 255; assert.ok(a > 0.6 && a < 0.92, `lembar ${l}: ${a.toFixed(2)}`); assert.ok(hi - lo > ([RUPA.HALUS, RUPA.EMAS].includes(l) ? 12 : 40), `lembar ${l} polos`); }
  const nomor = (jenis) => { const r = new Rakit(); BANGUN[jenis](r); return new Set([...r.jadi().attributes.aUkir.array].map(Math.round)); };
  assert.ok(nomor('taksi').has(RUPA.LOGAM) && !nomor('taksi').has(RUPA.PLESTER)); assert.ok(nomor('kurma').has(RUPA.KAYU) && nomor('kurma').has(RUPA.DAUN)); assert.deepEqual([...nomor('unta')].filter(x => x === RUPA.PLESTER), []);
});

test('dadu dikocok lalu berhenti di tengah papan dengan mata yang benar, tanpa menembus papan atau saling menembus', async () => {
  const { GerakDadu, SISI_DADU, LAMA_LEMPAR, LAMA_DIAM, kakiDadu } = await import('../src/monopoli-dadu.js'), { HADAP_DADU } = await import('../src/monopoli-mainan.js'), { Vector3, Euler, Matrix4 } = await import('three');
  const muka = Object.entries(HADAP_DADU).map(([n, [x, z]]) => [Number(n), new Vector3(0, 1, 0).applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(x, 0, z)).invert())]);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (const lama of [0.02, 0.31, 0.77, 1.4]) {
    const D = new GerakDadu(); let berhenti = 0, tapak = 0, x; D.kocok(0); D.hitung(lama); D.lempar(lama, [a, b]);
    for (let w = lama; w < lama + LAMA_LEMPAR + 0.1; w += 1 / 60) {
      x = D.hitung(w); berhenti += x.berhenti; tapak += x.tapak.length;
      for (const d of D.dadu) { assert.ok(d.p.y >= kakiDadu(d.q) - 1e-6); assert.ok(Math.hypot(d.p.x, d.p.z) < 4.2); }
      assert.ok(D.dadu[0].p.distanceTo(D.dadu[1].p) > SISI_DADU, `${a}-${b} ${w - lama}`);
    }
    assert.equal(berhenti, 1); assert.equal(tapak, 4);
    [a, b].forEach((n, i) => assert.equal(muka.map(([m, v]) => [m, v.clone().applyQuaternion(D.dadu[i].q).y]).sort((p, q) => q[1] - p[1])[0][0], n));
    assert.equal(D.hitung(lama + LAMA_LEMPAR + LAMA_DIAM + 0.1), null); assert.equal(D.aktif, false);
  }
  // Lawan komputer: dikocok sendiri dulu. Tombol yang dilepas tanpa melempar membatalkannya.
  const L = new GerakDadu(); L.lempar(5, [3, 3], 0.55); L.hitung(5.4); assert.equal(L.terbang, false); L.hitung(5.6); assert.equal(L.terbang, true);
  const B = new GerakDadu(); B.kocok(0); B.berhenti(1); assert.ok(B.hitung(1.1)); assert.equal(B.hitung(1.3), null);
  // Gerakan dikurangi: langsung hasilnya.
  const H = new GerakDadu(); H.lempar(0, [6, 2], 0); assert.ok(H.hitung(0.01, true)); assert.ok(H.dadu.every(d => d.tinggi === 0));
});

test('seruan amiyah: tiap kata punya potongan yang tidak bertumpuk, dan tiap kejadian besar punya seruannya', () => {
  for (const [jenis, isi] of Object.entries(POTONGAN)) {
    const berat = fs.statSync(new URL(`../public/assets/monopoli/suara/${jenis}.mp3`, import.meta.url)).size, lama = berat * 8 / 64000;
    assert.ok(berat < 200000, `${jenis}.mp3 terlalu berat`);
    let akhir = 0;
    for (const [kata, [mulai, panjang]] of Object.entries(isi)) {
      assert.ok(UC.SERUAN[kata], `${kata} tidak ada tulisannya`); assert.ok(mulai > akhir, `${jenis}/${kata} bertumpuk`); assert.ok(panjang > 0.35 && panjang < 1.4, `${jenis}/${kata} panjangnya ${panjang}`);
      akhir = mulai + panjang;
    }
    assert.ok(akhir <= lama + 0.1, `${jenis}: potongan terakhir melewati ujung berkas`);
  }
  for (const kata of Object.keys(UC.SERUAN)) for (const j of ['putra', 'putri']) assert.ok(UC.cariPotongan(kata, j), `${kata} tidak punya suara`);
  assert.equal(UC.cariPotongan('yalla', 'putri').jenis, 'putri');
  assert.equal(UC.cariPotongan('imtihan', 'putri').jenis, 'putra');   // cuma ada suara putranya
  const semarak = fs.readFileSync(new URL('../src/monopoli-semarak.jsx', import.meta.url), 'utf8'), ragam = [...semarak.matchAll(/^  (\w+): \{ warna: /gm)].map(m => m[1]);
  assert.ok(ragam.length >= 12);
  for (const jenis of ragam) assert.ok(UC.SERUAN[UC.seruanSemarak({ jenis, siapa: 0, dari: 1 })?.kata], `${jenis} belum punya seruan`);
  assert.equal(UC.seruanSemarak({ jenis: 'rebut', siapa: 0, dari: 2 }).siapa, 2);
  assert.equal(UC.jenisSuara({ rupa: { putri: true } }), 'putri'); assert.equal(UC.jenisSuara({ rupa: { kode: 'kpj' } }), 'putra'); assert.equal(UC.jenisSuara(null), 'putra');
  assert.deepEqual(UC.seruanTiba({ giliran: 1, tiba: { dibayar: 900, pemilik: 0 } }), { kata: 'nawwartuna', siapa: 0 });
  assert.deepEqual(UC.seruanTiba({ giliran: 1, tiba: { dibayar: UC.MAHAL, pemilik: 0 } }), { kata: 'ghali', siapa: 1 });
  assert.equal(UC.seruanTiba({ giliran: 1, tiba: {} }), null); assert.equal(UC.seruanTiba({ tiba: null }), null);
});

test('potret dekat: tiap karakter punya, ukurannya pas, dan ringan', () => {
  for (const n of LEMBAR.tokoh.isi) {
    const b = fs.readFileSync(new URL(`../public/assets/monopoli/dada/${n}.webp`, import.meta.url));
    assert.deepEqual(ukuranWebp(b), [DADA.kolom * DADA.sel, Math.ceil(DADA.isi.length / DADA.kolom) * DADA.sel], n); assert.ok(b.length < 170 * 1024, `${n} ${Math.round(b.length / 1024)} KB`);
  }
});

test('cerita: semua petak di semua map punya, singkat, dan dalam tiga bahasa', () => {
  const nama = new Set(Object.keys(PT.PETA).flatMap(p => PT.petakPeta(p).map(x => x.nama)));
  for (const n of nama) { assert.equal(CERITA[n]?.length, 3, n); for (const x of CERITA[n]) assert.ok(x.length > 20 && x.length < 175, `${n}: ${x.length} huruf`); }
  assert.deepEqual(Object.keys(CERITA).filter(n => !nama.has(n)), [], 'cerita tanpa petak');
});

test('daftar harga: sama dengan yang dibayar di permainan', () => {
  const i = M.PETAK.findIndex(p => p.kawasan), s = baru(2), kosong = M.daftarHarga(s, i, 0);
  assert.deepEqual(kosong.map(x => x.lantai), [1, 2, 3, M.MARKAZ]);
  for (const [n, x] of kosong.entries()) { assert.equal(x.harga, M.hargaBangun(s, i, 0, 0, x.lantai)); assert.equal(x.tambah, null); if (n) { assert.ok(x.harga > kosong[n - 1].harga); assert.ok(x.mampir > kosong[n - 1].mampir); } }
  const punya = { ...s, milik: { [i]: { p: 0, lantai: 2 } } }, d = M.daftarHarga(punya, i, 0);
  assert.equal(d[1].mampir, M.biayaMampir(punya, i)); assert.deepEqual(d.map(x => x.tambah), [null, null, M.hargaBangun(punya, i, 0, 2, 3), M.hargaBangun(punya, i, 0, 2, M.MARKAZ)]);
  assert.ok(M.daftarHarga(punya, i, 1).every(x => x.tambah === null), 'bukan pemiliknya'); assert.deepEqual(Object.keys(s.milik), [], 'simpanannya tidak berubah');
});
