// Talqeeh Boardgame (src/monopoli.js): aturan main, soal yang diulang, dan simpanan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../src/monopoli.js';
import { PRESETS } from '../src/arena-paket.js';
import * as P from '../src/monopoli-papan.js';
import { GAMBAR, WARNA } from '../src/monopoli-gambar.js';
import * as V from '../src/monopoli-voxel.js';
import * as B from '../src/monopoli-bangunan.js';
import * as L from '../src/monopoli-bangunan-lain.js';
import * as PT from '../src/monopoli-peta.js';
import { LEMBAR, potong } from '../src/monopoli-lembar.js';
import * as K from '../src/monopoli-merek.js';
import { le, rupiah, KURS } from '../src/monopoli-uang.js';

const orang = (n, jenis = 'bot') => Array.from({ length: n }, (_, i) => ({ nama: `P${i}`, rupa: { kode: 'kpj' }, jenis: i ? jenis : 'aku' }));
const baru = (n = 2, x = {}) => ({ ...M.mulai({ materi: 'm', pemain: orang(n), rondeMaks: 12 }), ...x });
const cari = (jenis) => M.PETAK.findIndex(p => p.jenis === jenis);
const taruh = (s, siapa, pos) => { const p = s.pemain.map(x => ({ ...x })); p[siapa].pos = (pos + 24) % 24; return { ...s, pemain: p }; };
const ke = (s, tujuan, benar = true) => M.jawab(taruh(s, s.giliran, tujuan - (benar ? 2 : 1)), { tingkat: 1, langkah: 2 }, benar);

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

test('langkah berasal dari soal, tidak ada dadu', () => {
  const src = fs.readFileSync(new URL('../src/monopoli.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src.slice(0, src.indexOf('Soal: yang pernah salah')), /Math\.random/);
  for (let r = 1; r < 9; r++) {
    const k = M.kartuSoal(baru(2, { ronde: r }));
    assert.deepEqual(k.map(x => x.tingkat), [1, 2, 3]);
    assert.ok(k[0].langkah < k[1].langkah && k[1].langkah < k[2].langkah);
  }
});

test('benar: maju sejauh kartu dan boleh buka; salah: satu petak dan belum boleh', () => {
  const b = M.jawab(baru(), { tingkat: 1, langkah: 2 }, true);
  assert.equal(b.pemain[0].pos, 2); assert.equal(b.tiba.boleh, true); assert.equal(b.pemain[0].benar, 1);
  const s = M.jawab(baru(), { tingkat: 3, langkah: 6 }, false);
  assert.equal(s.pemain[0].pos, 1); assert.equal(s.tiba.boleh, false); assert.equal(s.tiba.sebab, 'salah');
  assert.equal(M.ambil(s), s);
  const punya = M.ambil(b);
  assert.deepEqual(punya.milik[2], { p: 0, lantai: 1 }); assert.equal(punya.pemain[0].uang, M.MODAL - M.PETAK[2].harga);
  assert.equal(M.ambil(punya), punya, 'ketukan ganda tidak membayar dua kali');
  assert.equal(M.jawab(b, { tingkat: 1, langkah: 2 }, true), b, 'tidak bisa menjawab dua kali dalam satu giliran');
});

test('biaya mampir pindah ke pemilik, dua kali lipat kalau satu kawasan lengkap', () => {
  const s = baru(2, { giliran: 1, milik: { 1: { p: 0, lantai: 1 } } });
  const biaya = M.biayaMampir(s, 1), h = ke(s, 1, false);
  assert.equal(h.pemain[1].uang, M.MODAL - biaya); assert.equal(h.pemain[0].uang, M.MODAL + biaya);
  const penuh = { ...s, milik: { 1: { p: 0, lantai: 1 }, 2: { p: 0, lantai: 1 }, 4: { p: 0, lantai: 1 } } };
  assert.equal(M.biayaMampir(penuh, 1), Math.round(M.PETAK[1].harga * 0.3 * 2 / 50) * 50);
  assert.ok(M.biayaMampir({ ...s, milik: { 1: { p: 0, lantai: 3 } } }, 1) > biaya);
});

test('uang kurang: rumah belajar ditutup dulu, baru keluar kalau tetap kurang', () => {
  const s = baru(3, { giliran: 1, milik: { 23: { p: 0, lantai: 3 }, 1: { p: 1, lantai: 1 }, 19: { p: 1, lantai: 3 } } });
  s.pemain[1].uang = 500;
  const h = ke(s, 23);
  assert.deepEqual(h.tiba.tutup, [1, 19]); assert.equal(h.pemain[1].keluar, false); assert.ok(h.pemain[1].uang >= 0);
  const m = baru(3, { giliran: 1, milik: { 23: { p: 0, lantai: 3 } } });
  m.pemain[1].uang = 500;
  const k = ke(m, 23);
  assert.equal(k.pemain[1].keluar, true); assert.equal(k.pemain[1].uang, 0); assert.equal(k.pemain[0].uang, M.MODAL + 500);
  assert.equal(M.lanjut(k).giliran, 2);
});

test("Syu'un: harus jawab benar dulu baru jalan", () => {
  const s = ke(baru(), cari('syuun'));
  assert.equal(s.pemain[0].antre, true);
  const giliranku = { ...M.lanjut(s), giliran: 0 };
  const salah = M.jawab(giliranku, { tingkat: 1, langkah: 2 }, false);
  assert.equal(salah.pemain[0].pos, cari('syuun')); assert.equal(salah.pemain[0].antre, true); assert.equal(salah.tiba.jenis, 'antre');
  const benar = M.jawab(giliranku, { tingkat: 1, langkah: 2 }, true);
  assert.equal(benar.pemain[0].antre, false); assert.equal(benar.pemain[0].pos, cari('syuun') + 2);
});

test('lewat Mulai dapat kiriman; petak lain memberi hasilnya', () => {
  const s = M.jawab(taruh(baru(), 0, 23), { tingkat: 1, langkah: 2 }, true);
  assert.equal(s.pemain[0].pos, 1); assert.equal(s.pemain[0].uang, M.MODAL + M.BONUS_PUTARAN);
  assert.equal(ke(baru(), cari('kartu')).pemain[0].uang, M.MODAL + M.HADIAH_KARTU);
  assert.equal(ke(baru(), cari('ahwah')).pemain[0].bantuan, 2);
  const kitab = M.ambil(ke(baru(), cari('kitab')));
  assert.equal(kitab.pemain[0].bantuan, 2); assert.equal(kitab.pemain[0].uang, M.MODAL - M.PETAK[cari('kitab')].harga);
  let k = baru();
  for (const x of M.KEJUTAN) { const h = ke(k, cari('kejutan')); assert.equal(h.pemain[0].uang, M.MODAL + (x.uang || 0)); k = { ...baru(), kejutan: h.kejutan }; }
});

test('permainan penuh selalu selesai, uang tidak pernah minus, dan keadaan lama tidak berubah', () => {
  let benih = 7; const acak = () => { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
  let menang = 0, keluar = 0;
  for (let g = 0; g < 300; g++) {
    let s = M.mulai({ materi: 'm', pemain: orang(2 + (g % 3)), rondeMaks: 12 }), n = 0;
    while (s.fase !== 'selesai') {
      assert.ok(++n < 200);
      const beku = JSON.stringify(s), k = M.pilihBot(s);
      let b = M.jawab(s, k, acak() < M.PELUANG_BOT[k.tingkat - 1]);
      assert.equal(JSON.stringify(s), beku);
      if (M.botAmbil(b)) b = M.ambil(b);
      for (const p of b.pemain) assert.ok(p.uang >= 0 && Number.isInteger(p.uang));
      assert.ok(M.bacaSimpanan(JSON.stringify(b)));
      s = M.lanjut(b);
    }
    if (M.peringkat(s)[0] === 0) menang++;
    keluar += s.pemain.filter(p => p.keluar).length;
  }
  assert.ok(menang > 60 && menang < 200, `giliran pertama tidak boleh terlalu untung: ${menang}/300`);
  assert.ok(keluar < 120, `kebanyakan pemain bangkrut: ${keluar}`);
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

test('gambar petak: tiap petak punya gambar, barisnya sama panjang, semua warnanya dikenal', () => {
  for (const p of M.PETAK) assert.ok(P.gambarPixel(p.gambar), p.nama);
  for (const [nama, baris] of Object.entries(GAMBAR)) for (const b of baris) assert.ok(b.length === baris[0].length && [...b].every(x => x === '.' || WARNA[x]), `${nama}: ${b} (${b.length})`);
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

test('model balok: hanya permukaan luar yang digambar, luasnya utuh, dan sudut dalam lebih gelap', () => {
  const luas = (v) => V.jala(v).reduce((n, f) => { const [a, b, , d] = f.titik; return n + Math.hypot(...b.map((x, i) => x - a[i])) * Math.hypot(...d.map((x, i) => x - a[i])); }, 0);
  const kubus = new V.Voxel(4, 4, 4).kotak(0, 0, 0, 4, 4, 4, '#ffffff');
  assert.equal(luas(kubus), 16 * 5); assert.ok(V.jala(kubus).every(f => f.nor[1] >= 0), 'alas tidak digambar');
  assert.equal(luas(kubus.halus()), 64 * 5);
  const siku = V.jala(new V.Voxel(4, 4, 4).kotak(0, 0, 0, 4, 1, 4, '#ffffff').kotak(0, 1, 0, 1, 3, 4, '#ffffff'));
  assert.ok(siku.some(f => f.ao.some(n => n < 3))); assert.ok(siku.some(f => f.ao.every(n => n === 3)));
});

test('semua bangunan dan benda 3D bisa dibuat dan cukup ringan untuk HP', () => {
  const semua = { masjid: B.masjidAzhar(), piramida: B.piramida(44), sphinx: B.sphinx(), unta: B.unta(), tower: B.menaraKairo(), benteng: B.benteng(), museum: B.museum(), kampus: B.kampus(), lapak: B.lapak('#ff0000'), kurma: B.kurma(14), pohon: B.pohon(true), semak: B.semak('#ff0000'), lampu: B.lampu(), taksi: B.taksi(), felucca: B.felucca() };
  B.FLAT.forEach((f, i) => { semua[`flat${i}`] = B.flat(...f); }); for (const n of [1, 2, 3]) semua[`rumah${n}`] = B.rumahBelajar(n, '#1f8a4c', '#0f4a26');
  for (const [n, f] of [...Object.entries(B.BENDA), ...Object.entries(B.IKON)]) semua[n] ||= f();
  for (const [n, v] of Object.entries(semua)) { const j = V.jala(v); assert.ok(j.length > 20 && j.length < 14000, `${n}: ${j.length} permukaan`); assert.ok(v.warna.length < 256 && j.every(f => /^#[0-9a-f]{6}$/i.test(f.warna)), n); }
  for (const p of M.PETAK) assert.ok(p.kawasan ? p.gambar === 'flat' || p.gambar === 'kampus' || B.IKON[p.gambar] || L.IKON[p.gambar] : B.BENDA[p.jenis], p.nama);
});

test('lawan dipilih yang warnanya beda jelas, tanpa tokoh kembar', () => {
  const calon = [['a', '#4a9be0', '#ecd94a'], ['b', '#3f7fe0', '#f0a52c'], ['c', '#e3d62c', '#b0282a'], ['d', '#d8302a', '#2f9a4e'], ['e', '#1f8a4c', '#e9c46a']].map(([kode, ...warna]) => ({ kode, warna }));
  const p = M.pilihBeda(calon, ['#f07f1e', '#1a1a1a'], 3); assert.equal(new Set(p).size, 3); assert.ok(!(p.includes('a') && p.includes('b')), 'dua biru sekaligus');
  assert.equal(M.pilihBeda(calon, ['#f07f1e', '#1a1a1a'], 9).length, 5);
});

test('semua map: petaknya sama harga dan kawasannya, tiap tempat punya nama, gambar 3D, gambar lembar, dan gambar pixel', () => {
  assert.deepEqual(Object.keys(PT.PETA), ['kairo', 'malam', 'gurun', 'iskandariyah']);
  for (const [id, peta] of Object.entries(PT.PETA)) {
    if (peta.lahan) assert.equal(peta.lahan.length, M.PETAK.filter(p => p.kawasan).length, id);
    const petak = PT.petakPeta(id); assert.equal(petak.length, 24);
    petak.forEach((p, i) => {
      const a = M.PETAK[i]; assert.deepEqual([p.jenis, p.harga, p.kawasan], [a.jenis, a.harga, a.kawasan], `${id} ${i}`);
      assert.ok(LEMBAR.ikon.isi.includes(p.gambar), `${id}: ${p.gambar} belum dicetak`); assert.ok(P.gambarPixel(p.gambar), `${id}: ${p.gambar} tanpa gambar pixel`);
      if (p.kawasan) assert.ok(['flat', 'kampus'].includes(p.gambar) || B.IKON[p.gambar] || L.IKON[p.gambar], `${id}: ${p.gambar} tanpa model`);
    });
    assert.equal(new Set(petak.filter(p => p.kawasan).map(p => p.nama)).size, 15, `${id}: nama tempat kembar`);
    for (const k of Object.keys(M.KAWASAN)) assert.ok(PT.namaKawasan(id, k));
    for (const b of [`sampul-${id}`, `sampul-${id}-lebar`, `peta-${id}`]) assert.ok(fs.existsSync(new URL(`../public/assets/monopoli/${b}.webp`, import.meta.url)), b);
  }
  assert.equal(PT.petaAda(undefined), 'kairo'); assert.equal(PT.petaAda('toString'), 'kairo');
});

test('map ikut tersimpan, simpanan lama tanpa map tetap bisa dilanjutkan di Kairo', () => {
  const s = M.mulai({ materi: 'x', peta: 'gurun', pemain: [{ nama: 'A', jenis: 'aku' }, { nama: 'B', jenis: 'bot' }] });
  assert.equal(M.bacaSimpanan(JSON.stringify(M.lanjut(M.jawab(s, M.kartuSoal(s)[0], true)))).peta, 'gurun');
  const { peta, ...lama } = s; assert.equal(PT.petaAda(M.bacaSimpanan(JSON.stringify(lama)).peta), 'kairo');
});

test('tiap Kejutan punya gambar kartu, dan potongan lembar tidak meleset', () => {
  for (const k of M.KEJUTAN) assert.ok(LEMBAR.kartu.isi.includes(k.gambar), k.teks);
  assert.equal(potong('kartu', 'ilmu').backgroundPosition, '100% 100%'); assert.equal(potong('ikon', 'mulai').backgroundPosition, '0% 0%');
  for (const l of Object.values(LEMBAR)) assert.equal(new Set(l.isi).size, l.isi.length);
});

test('bangunan map lain bisa dibuat dan cukup ringan untuk HP', () => {
  const semua = { kuil: L.kuil(), obelisk: L.obelisk(), gunung: L.gunung(40, 26), balon: L.balon('#ff0000', '#ffffff'), tenda: L.tenda('#ff0000'), nubia: L.nubia('#ff0000', '#00ff00'), mercusuar: L.mercusuar(), qaitbay: L.qaitbay(), abbas: L.abbas(), perpusalex: L.perpusalex(), jembatan: L.jembatan(), fanus: L.fanus(1), cemara: L.cemara(), perahu: L.perahuIkan('#ff0000'), payung: L.payung('#ff0000') };
  for (const [n, f] of Object.entries(L.IKON)) semua[n] ||= f();
  for (const [n, v] of Object.entries(semua)) { const j = V.jala(v); assert.ok(j.length > 20 && j.length < 14000, `${n}: ${j.length} permukaan`); assert.ok(v.warna.length < 256 && j.every(f => /^#[0-9a-f]{6}$/i.test(f.warna)), n); }
});

test('Pohon Talqeeh: tumbuh tiap jawaban benar siapa pun, yang membuatnya berbuah memanen, lalu mulai lagi', () => {
  let s = baru(2); assert.equal(M.tahapPohon(s), 0);
  const tahap = [], panen = [];
  for (let i = 0; i < 11; i++) {   // di Ahwah uangnya hanya berubah karena panen
    const siapa = s.giliran, awal = s.pemain[siapa].uang, h = ke(s, cari('ahwah'));
    tahap.push(M.tahapPohon(h)); if (h.jalan.panen) panen.push(i);
    assert.equal(h.pemain[siapa].uang - awal, h.jalan.panen ? M.PANEN : 0);
    s = M.lanjut(h);
  }
  assert.deepEqual(tahap, [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1]); assert.deepEqual(panen, [4, 9]);
  const empat = baru(2); empat.pemain.forEach(p => { p.benar = 2; });
  const salah = ke(empat, cari('ahwah'), false);
  assert.equal(M.tahapPohon(salah), 4); assert.equal(salah.jalan.panen, false);
});

test('ciri khas Talqeeh: logo, pohon tiap tahap, dan panen ringan untuk HP dan ada di lembar cetak', () => {
  const semua = { lambang: K.lambang(), panen: K.panen() }; for (let n = 0; n <= K.TAHAP_POHON; n++) semua[`pohon${n}`] = K.pohon(n);
  assert.equal(K.TAHAP_POHON, M.TAHAP_BUAH);
  for (const [n, v] of Object.entries(semua)) { const j = V.jala(v); assert.ok(j.length > 20 && j.length < 14000, `${n}: ${j.length} permukaan`); assert.ok(j.every(f => /^#[0-9a-f]{6}$/i.test(f.warna)), n); assert.ok(LEMBAR.merek.isi.includes(n), n); }
  assert.ok(LEMBAR.merek.isi.includes('duktur')); assert.ok(fs.existsSync(new URL('../public/assets/monopoli/merek.webp', import.meta.url)));
  for (let a = -6; a <= 6; a++) for (let b = -4; b <= 4; b++) assert.equal(K.khatam(a, b), K.khatam(-a, -b), 'bintang pinggir papan setangkup');
});

test('simpanan lama (harga mainan) dinaikkan ke harga Kairo dan tetap bisa dilanjutkan', () => {
  const s = M.jawab(baru(), { tingkat: 1, langkah: 2 }, true);
  const lama = { ...s, v: 1, pemain: s.pemain.map(p => ({ ...p, uang: 500 })), tiba: { ...s.tiba, harga: 60 } };
  const b = M.bacaSimpanan(JSON.stringify(lama));
  assert.equal(b.v, 2); assert.equal(b.pemain[0].uang, M.MODAL); assert.equal(b.tiba.harga, M.PETAK[2].harga); assert.equal(b.pemain[0].pos, 2);
  assert.equal(M.ambil(b).milik[2].lantai, 1); assert.deepEqual(M.bacaSimpanan(JSON.stringify(b)), b, 'tidak dinaikkan dua kali');
});

test('angka uang: titik ribuan, minus di depan, dan padanan rupiahnya', () => {
  assert.equal(le(25000), '25.000'); assert.equal(le(-1500), '-1.500'); assert.equal(le(500), '500'); assert.equal(le(1234567), '1.234.567');
  assert.equal(rupiah(1000), '±Rp340 ribu'); assert.equal(rupiah(25000), '±Rp8,5 juta'); assert.equal(rupiah(1e6 / KURS), '±Rp1 juta');
  for (const p of M.PETAK) if (p.kawasan) assert.ok(p.harga >= 3000 && p.harga <= 12000 && p.harga % 50 === 0, p.nama);
});
