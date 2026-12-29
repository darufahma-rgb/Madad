/* Main bareng online di Talqeeh Boardgame (src/monopoli-ruang.js), dengan saluran tiruan yang bisa kehilangan pesan. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/monopoli.js';
import * as R from '../src/monopoli-ruang.js';
import { PRESETS } from '../src/arena-paket.js';

const BAWAAN = PRESETS.map(M.materiPaket), WARNA = { kpj: '#1f8a4c', kmm: '#f07f1e', kmb: '#c4242a', ksw: '#4a9be0', kks: '#17803a' }, warna = (k) => WARNA[k] || '#3fc0d2';
const acakTetap = (benih) => () => { benih = (benih * 1103515245 + 12345) % 2 ** 31; return benih / 2 ** 31; };
const orang = (nama, x = {}) => ({ nama, kode: 'kpj', putri: false, keahlian: 'maba', lv: 1, barang: 'ransel', saat: 1, ...x });

// Satu saluran untuk semua HP. Pesan lewat JSON, seperti di jaringan sungguhan. `hilang(jenis, dari, ke)` membuang pesannya.
const dunia = () => {
  const w = { jam: 0, hp: new Map(), hilang: () => false, terkirim: [] };
  const sebar = () => { const d = [...w.hp.values()].filter(x => x.diri && !x.mati).map(x => x.diri); for (const x of w.hp.values()) if (!x.mati) x.pada.hadir(JSON.parse(JSON.stringify(d))); };
  w.saluran = ({ id, pada }) => {
    const x = { id, pada, mati: false }; w.hp.set(id, x);
    return {
      kirim: (jenis, isi) => { if (x.mati) return false; w.terkirim.push(jenis); for (const y of [...w.hp.values()]) if (y !== x && !y.mati && !w.hilang(jenis, id, y.id)) y.pada.pesan(jenis, JSON.parse(JSON.stringify(isi))); return true; },
      tandai: (d) => { x.diri = d; w.nanti = true; }, segar() {}, tutup: () => { w.hp.delete(id); },
    };
  };
  w.sebar = sebar;
  w.buka = (id, diri, awal) => { const r = new R.Ruang({ kode: 'ABCDE', id, diri, saluran: w.saluran, bawaan: BAWAAN, kini: () => w.jam, otomatis: false, onAwal: awal }); sebar(); r.saatStatus('siap'); return r; };
  return w;
};
const tiga = (nBot = 0, materi = BAWAAN[0]) => {
  const w = dunia(), r = ['AAAAAAAA', 'BBBBBBBB', 'CCCCCCCC'].map((id, i) => w.buka(id, orang(['Ahmad', 'Zaid', 'Umar'][i], { buat: !i, saat: 10 + i, keahlian: ['maba', 'thalib', 'syaikh'][i] })));
  const k = R.susunKursi(r[0].siap, nBot, warna, acakTetap(3)), n = k.pemain.length;
  const s = R.kesaluran(M.tentukanGiliran(M.mulai({ materi: materi.id, pemain: k.pemain, rondeMaks: 8, undi: true }), 1), 0);
  r[0].mulai({ s: { ...s, pemain: s.pemain }, kursi: k.kursi, materi }); w.sebar(); r.forEach(x => x.kabari('main'));
  return { w, r, n };
};

// Memainkan satu langkah di HP yang berhak. Mengembalikan false kalau tidak ada yang bisa jalan.
const main1 = (r, acak) => {
  for (const x of r) {
    while (x.ambil());
    const s = x.lokal, siapa = x.jalankan(s); if (!siapa) continue;
    x.langkah(siapa === 'wakil' ? R.langkahWakil(s, acak) : M.langkahBot(s, acak)); return true;
  }
  return false;
};
const sama = (r) => { const a = JSON.stringify(r[0].game.s); r.forEach(x => assert.equal(JSON.stringify(x.game.s), a)); };

test('kode ruang: mudah dibaca, boleh ditempel sebagai tautan, dan yang salah ditolak', () => {
  for (let i = 0; i < 200; i++) { const k = R.buatKode(); assert.match(k, /^[A-HJKMNP-Z2-9]{5}$/); assert.equal(R.rapikanKode(k.toLowerCase()), k); assert.equal(R.rapikanKode(R.tautanRuang('https://www.talqeeh.id', k)), k); }
  assert.equal(R.rapikanKode(' ab-cde '), 'ABCDE');
  for (const x of ['', 'ABCD', 'ABCDEF', 'ABCD0', 'ABCDL', null, undefined, 'https://www.talqeeh.id/#/battle']) assert.equal(R.rapikanKode(x), null);
});

test('data pemain dari HP lain dirapikan, yang ngawur diganti bawaan', () => {
  const x = R.rapikanOrang({ id: 'AAAAAAAA', nama: '  Muhammad\u202e   Abdurrahman  ', kode: 'constructor', keahlian: '__proto__', lv: 999, barang: 'toString', buat: 'ya', saat: 'x', aturan: { peta: 'entah', ronde: 'constructor', bot: 9 } });
  assert.equal(x.nama, 'Muhammad Abdur'); assert.equal(x.kode, 'kpj'); assert.equal(x.keahlian, 'maba'); assert.equal(x.lv, M.LEVEL_MAKS); assert.equal(x.barang, 'ransel'); assert.equal(x.buat, false); assert.equal(x.aturan.ronde, 'sedang'); assert.equal(x.aturan.bot, 3);
  for (const id of [undefined, '', 'a', '<script>', 5]) assert.equal(R.rapikanOrang({ id, nama: 'x' }), null);
});

test('pemain satu kekeluargaan tetap beda warna, dan komputernya ditulis Komputer', () => {
  const o = ['Ahmad', 'ahmad', 'Zaid'].map((nama, i) => R.rapikanOrang(orang(nama, { id: `AAAAAAA${i + 2}`, saat: i })));
  const { kursi, pemain } = R.susunKursi(o, 3, warna, acakTetap(5));
  assert.equal(pemain.length, 4); assert.equal(kursi[3], null); assert.equal(pemain[3].nama, 'Komputer 1'); assert.equal(pemain[3].jenis, 'bot');
  assert.equal(new Set(pemain.map(p => p.nama.toLowerCase())).size, 4); assert.equal(new Set(pemain.map(p => p.rupa.kode)).size, 4);
  assert.equal(pemain[0].rupa.kode, 'kpj'); assert.match(pemain[1].rupa.kode, /^kpj~\d$/);
});

test('karakter yang sama di satu ruang beda baju, dan ruang tunggunya sama dengan di papan', () => {
  const o = ['Ahmad', 'Zaid', 'Umar'].map((nama, i) => R.rapikanOrang(orang(nama, { id: `AAAAAAA${i + 2}`, saat: i, keahlian: i === 1 ? 'thalib' : 'maba' })));
  const tunggu = R.tokohOrang(o).map(p => p.rupa.setelan || 0), papan = M.mulai({ materi: 'x', pemain: R.susunKursi(o, 1, warna, acakTetap(5)).pemain }).pemain.map(p => p.rupa.setelan || 0);
  assert.deepEqual(tunggu, [0, 0, 1]); assert.deepEqual(papan.slice(0, 3), tunggu);
});

test('memutar kursi lalu mengembalikannya tidak mengubah apa pun, dan pemilik HP selalu nomor 0', () => {
  const { w, r } = tiga(1), acak = acakTetap(11); assert.ok(w);
  for (let i = 0; i < 160 && main1(r, acak); i++) r.forEach((x, k) => {
    const s = x.game.s, l = R.kelokal(s, k); assert.deepEqual(R.kesaluran(l, k), s);
    assert.equal(l.pemain[0].jenis, 'aku'); assert.equal(l.pemain[0].nama, s.pemain[k].nama); assert.equal(l.pemain[l.giliran].nama, s.pemain[s.giliran].nama);
    for (const j of Object.keys(s.milik)) assert.equal(l.pemain[l.milik[j].p].nama, s.pemain[s.milik[j].p].nama);
    assert.equal(l.pemain[M.peringkat(l)[0]].nama, s.pemain[M.peringkat(s)[0]].nama);
  });
});

test('satu permainan penuh di tiga HP berakhir dengan papan yang sama, juga kalau sebagian pesannya hilang', () => {
  for (const [benih, rusak] of [[1, 0], [2, 0.12], [3, 0.3], [4, 0.3]]) {
    const { w, r } = tiga(benih % 2), acak = acakTetap(benih), buang = acakTetap(benih + 90); w.hilang = (j) => ['langkah', 'detak', 'awal', 'minta'].includes(j) && buang() < rusak;
    let macet = 0; for (let i = 0; i < 4000 && r.some(x => x.game.s.fase !== 'selesai'); i++) { w.jam += 900; if (!main1(r, acak)) macet++; if (i % 6 === 0) r.forEach(x => x.detak()); }
    r.forEach(x => assert.equal(x.game.s.fase, 'selesai', `benih ${benih}`)); sama(r); if (!rusak) assert.ok(macet < 3);
  }
});

test('kemajuan belajar tidak pernah ikut terkirim', () => {
  const { r } = tiga(), i = r.findIndex(x => x.jalankan(x.lokal) === 'aku'), s = { ...r[i].lokal, belajar: { bab: 1, paham: [0] }, salah: [3] };
  r[i].langkah(M.lempar(s, 0.4)); r.forEach(x => { assert.equal(x.game.s.belajar, undefined); assert.equal(x.game.s.salah, undefined); });
});

test('yang terputus diwakili sesudah tenggangnya tanpa dijawabkan soalnya, lalu bisa main lagi', () => {
  const { w, r } = tiga(), i = r.findIndex(x => x.jalankan(x.lokal) === 'aku'), putus = r[i], lain = r.filter(x => x !== putus), acak = acakTetap(21), siapa = putus.game.aku;
  w.hp.get(putus.id).mati = true; const jawab = putus.game.s.pemain[siapa].jawab;
  assert.equal(main1(lain, acak), false); w.jam += 10000; lain.forEach(x => x.detak()); assert.equal(main1(lain, acak), false);
  w.jam += 20000; lain.forEach(x => x.detak()); w.jam += 100; lain.forEach(x => x.detak()); assert.ok(lain[0].terputus(lain[0].layarDari(siapa)));
  for (let k = 0; k < 2; k++) assert.ok(main1(lain, acak)); assert.equal(lain[0].game.s.pemain[siapa].jawab, jawab); assert.notEqual(lain[0].game.n, putus.game.n);
  w.hp.get(putus.id).mati = false; putus.detak(); w.jam += 4000; lain.forEach(x => x.detak()); putus.detak(); while (putus.ambil()); sama(r); assert.equal(lain[0].terputus(lain[0].layarDari(siapa)), false);
});

test('HP yang jaringannya putus diam saja, lalu mengikuti papan teman-temannya walau nomornya sendiri lebih besar', () => {
  const { w, r } = tiga(1), acak = acakTetap(31), z = r[1], lain = [r[0], r[2]]; for (let i = 0; i < 12; i++) main1(r, acak);
  w.hp.get(z.id).mati = true; const jalan = (n) => { for (let i = 0; i < n; i++) { w.jam += 3000; lain.forEach(x => x.detak()); z.detak(); main1(lain, acak); } };
  jalan(12); assert.ok(z.terasing); assert.ok(z.beku); assert.equal(main1([z], acak), false); lain.forEach(x => assert.equal(x.beku, false)); assert.ok(lain[0].game.n > z.game.n);
  // Sempat jalan sendirian sebelum sadar jaringannya putus.
  z.game.n = lain[0].game.n + 20; const benar = JSON.stringify(lain[0].game.s), n = lain[0].game.n;
  z.saatStatus('putus'); assert.ok(z.beku); w.hp.get(z.id).mati = false; z.saatStatus('siap'); while (z.ambil());
  assert.equal(JSON.stringify(z.game.s), benar); assert.equal(z.game.n, n); assert.equal(z.beku, false); sama(r); jalan(3); sama(r);
});

test('tinggal berdua dan temannya benar-benar pergi: permainannya tetap bisa dilanjutkan', () => {
  const w = dunia(), a = w.buka('AAAAAAAA', orang('Ahmad', { buat: true })), b = w.buka('BBBBBBBB', orang('Zaid', { saat: 2 })), k = R.susunKursi(a.siap, 0, warna, acakTetap(1)), acak = acakTetap(9);
  a.mulai({ s: R.kesaluran(M.mulai({ materi: BAWAAN[0].id, pemain: k.pemain, rondeMaks: 8 }), 0), kursi: k.kursi, materi: BAWAAN[0] }); w.sebar(); [a, b].forEach(x => x.kabari('main'));
  w.hp.get(b.id).mati = true; for (let i = 0; i < 6; i++) { w.jam += 6000; a.detak(); } assert.ok(a.beku);   // belum pasti siapa yang putus
  w.sebar(); assert.equal(a.beku, false); for (let i = 0; i < 3000 && a.game.s.fase !== 'selesai'; i++) { w.jam += 900; assert.ok(main1([a], acak)); } assert.equal(a.game.s.fase, 'selesai');
});

test('yang kelamaan diam dilewatkan pemimpinnya, yang sedang membaca diberi waktu lebih panjang', () => {
  const { w, r } = tiga(), i = r.findIndex(x => x.jalankan(x.lokal) === 'aku'), diam = r[i], lain = r.filter(x => x !== diam), acak = acakTetap(8);
  const jalan = (ms) => { for (let t = 0; t < ms; t += 5000) { w.jam += 5000; r.forEach(x => x.detak()); } };
  diam.kabari('baca'); jalan(R.BATAS.main + R.TENGGANG + 5000); assert.equal(main1(lain, acak), false); assert.ok(diam.sisaWaktu > 0);
  diam.kabari('main'); assert.ok(diam.sisaWaktu < 0); assert.ok(main1(lain, acak));
});

test('pemimpin pergi: kursi berikutnya menjalankan komputernya', () => {
  const { w, r } = tiga(1), acak = acakTetap(4); assert.equal(r[1].pemimpin, 0);
  r[0].tutup(); w.sebar(); const lain = r.slice(1); assert.equal(r[1].pemimpin, 1); assert.ok(r[1].akuPemimpin); assert.equal(r[2].akuPemimpin, false);
  for (let i = 0; i < 3000 && lain.some(x => x.game.s.fase !== 'selesai'); i++) { w.jam += 900; main1(lain, acak); if (i % 6 === 0) lain.forEach(x => x.detak()); }
  sama(lain); assert.equal(r[1].game.s.fase, 'selesai');
});

test('halamannya dimuat ulang di tengah permainan: masuk lagi ke kursi yang sama', () => {
  const { w, r } = tiga(), acak = acakTetap(6); for (let i = 0; i < 20; i++) main1(r, acak);
  w.hp.get('BBBBBBBB').mati = true; w.jam += 5000; let awal = null; const baru = w.buka('BBBBBBBB', orang('Zaid', { saat: 11 }), g => { awal = g; });
  assert.ok(awal); assert.equal(awal.aku, 1); assert.equal(baru.game.n, r[0].game.n); assert.equal(baru.game.materi.soal.length, BAWAAN[0].soal.length); assert.equal(baru.lokal.pemain[0].nama, 'Zaid');
  // Orang lain yang membuka tautannya di tengah permainan tidak ikut masuk.
  const tamu = w.buka('DDDDDDDD', orang('Bilal', { saat: 99 })); for (let i = 0; i < 4; i++) { w.jam += 4000; tamu.detak(); } assert.equal(tamu.game, null); assert.ok(tamu.ketinggalan);
});

test('keadaan dan pesan yang rusak diabaikan', () => {
  const { r } = tiga(), g = r[1].game, awal = JSON.stringify(g.s), n = g.n, s = g.s;
  const rusak = [null, 5, {}, { ...s, v: 3 }, { ...s, giliran: 9 }, { ...s, pemain: s.pemain.slice(1) }, { ...s, fase: 'x' }, { ...s, fase: 'tiba', tiba: null }, { ...s, milik: { 0: { p: 0, lantai: 1 } } }, { ...s, milik: { 1: { p: 7, lantai: 1 } } }, { ...s, pemain: s.pemain.map(p => ({ ...p, pos: 99 })) }];
  for (const x of rusak) r[1].pesan('langkah', { g: g.g, dari: 'AAAAAAAA', n: n + 5, oleh: 0, s: x });
  for (const j of ['langkah', 'awal', 'detak', 'minta', 'diri', 'emot', 'chat', 'pergi_', 'entah']) for (const x of [null, 'x', {}, { dari: 'ZZZZZZZZ' }, { g: g.g, dari: 'AAAAAAAA' }]) r[1].pesan(j, x);
  assert.equal(JSON.stringify(r[1].game.s), awal); assert.equal(r[1].game.n, n);
  r[1].pesan('langkah', { g: 'LAINLAINLAIN', dari: 'AAAAAAAA', n: n + 1, oleh: 0, s }); assert.equal(r[1].game.n, n);
});

test('materi sendiri ikut terkirim, muat dalam satu pesan, dan isinya dibersihkan', () => {
  const soal = Array.from({ length: 40 }, (_, i) => ({ question: `Soal ${i} ` + 'ما '.repeat(900), options: ['a', 'b', 'c', 'd'], answer: 1, level: 2, explanation: 'x'.repeat(900), examTip: 'y'.repeat(3000), hint: { jahat: 1 } }));
  const m = M.materiAi({ id: 'pdf-1', judul: 'Fiqh', data: { quiz: soal, summary: [{ heading: 'Bab', body: 'isi', arabic: '' }], terms: [], flashcards: [] } }), x = R.kemasMateri(m);
  assert.ok(new TextEncoder().encode(JSON.stringify(x)).length < 200000); const y = R.bukaMateri(JSON.parse(JSON.stringify(x)), BAWAAN); assert.ok(y.soal.length >= 8); assert.equal(typeof y.soal[0].hint, 'string'); assert.ok(y.pinjam);
  assert.deepEqual(R.kemasMateri(BAWAAN[1]), { id: BAWAAN[1].id, bawaan: true }); assert.equal(R.bukaMateri({ id: BAWAAN[1].id, bawaan: true }, BAWAAN), BAWAAN[1]);
  for (const z of [null, {}, { id: 'x', soal: [] }, { id: 'tidakada', bawaan: true }]) assert.equal(R.bukaMateri(z, BAWAAN), null);
});

test('ruang tunggu: pembuatnya tuan ruang, orang kelima tahu ruangnya penuh, dan kalau tuannya pergi diganti yang berikutnya', () => {
  const w = dunia(), id = ['AAAAAAAA', 'BBBBBBBB', 'CCCCCCCC', 'DDDDDDDD', 'EEEEEEEE'], r = id.map((x, i) => w.buka(x, orang(`P${i}`, { buat: i === 2, saat: 50 - i })));
  assert.ok(r[2].akuTuan); assert.equal(r[0].orang.length, 5); assert.deepEqual(r.map(x => x.penuh), [true, false, false, false, false]);
  r[2].ubahDiri({ aturan: { peta: 'kairo', ronde: 'singkat', bot: 1, judul: 'Nahwu' } }); assert.equal(r[0].tuan.aturan.ronde, 'singkat');
  r[2].tutup(); w.sebar(); assert.equal(r[0].tuan.id, 'EEEEEEEE'); assert.equal(r[0].penuh, false);
  const sepi = dunia().buka('AAAAAAAA', orang('Tamu')); assert.equal(sepi.tuan, null);
});

test('main lagi di ruang yang sama: permainan baru menggantikan yang sudah selesai', () => {
  const { w, r } = tiga(), acak = acakTetap(2); for (let i = 0; i < 4000 && r.some(x => x.game.s.fase !== 'selesai'); i++) { w.jam += 900; main1(r, acak); }
  const lama = r[0].game.g; r[0].usai(); r[1].usai(); w.sebar(); assert.deepEqual(r[0].siap.map(o => o.nama), ['Ahmad', 'Zaid']);
  r[2].usai(); w.sebar(); const k = R.susunKursi(r[0].siap, 0, warna); r[0].mulai({ s: R.kesaluran(M.mulai({ materi: BAWAAN[0].id, pemain: k.pemain }), 0), kursi: k.kursi, materi: BAWAAN[0] });
  assert.notEqual(r[2].game.g, lama); assert.equal(r[2].game.s.fase, 'lempar'); sama(r);
});

test('chat: sampai ke semua orang di ruang, sebelum, selama, dan sesudah main', () => {
  const w = dunia(), a = w.buka('AAAAAAAA', orang('Ahmad', { buat: true })), b = w.buka('BBBBBBBB', orang('Zaid', { saat: 2 })); let bunyi = 0; b.onChat = () => { bunyi += 1; };
  assert.equal(a.kirimChat('  Ahlan   ya  Zaid '), 'terkirim');
  assert.deepEqual(b.chat.map(c => [c.nama, c.teks, c.aku]), [['Ahmad', 'Ahlan ya Zaid', false]]); assert.deepEqual(a.chat.map(c => [c.teks, c.aku]), [['Ahlan ya Zaid', true]]);
  assert.equal(b.chatBelum, 1); assert.equal(a.chatBelum, 0); assert.equal(bunyi, 1); b.bacaChat(); assert.equal(b.chatBelum, 0);
  const { r } = tiga(1), n = r[0].game.n; assert.equal(r[1].kirimChat('Yalla!'), 'terkirim'); for (const x of [r[0], r[2]]) assert.equal(x.chat.at(-1).nama, 'Zaid');
  assert.equal(r[0].game.n, n); sama(r); assert.deepEqual(r[0].temanChat.map(o => o.nama), ['Zaid', 'Umar']);
  r[0].usai(); assert.equal(r[0].chat.length, 1); assert.equal(r[0].kirimChat('Main lagi?'), 'terkirim'); assert.equal(r[2].chat.at(-1).teks, 'Main lagi?');
});

test('chat: isinya dibersihkan, orang luar dan yang membanjiri ditolak, dan teman bisa dibisukan', () => {
  assert.equal(R.rapikanChat('a\u202eb\nc\u0000'), 'a b c'); assert.equal([...R.rapikanChat('😀'.repeat(300))].length, R.PANJANG_CHAT); assert.equal(R.rapikanChat({}), ''); assert.equal(R.rapikanChat('السَّلَامُ عَلَيْكُم'), 'السَّلَامُ عَلَيْكُم');
  const w = dunia(), a = w.buka('AAAAAAAA', orang('Ahmad', { buat: true })), b = w.buka('BBBBBBBB', orang('Zaid', { saat: 2 }));
  b.pesan('chat', { dari: 'ZZZZZZZZ', teks: 'halo' }); b.pesan('chat', { dari: 'AAAAAAAA', teks: { x: 1 } }); assert.equal(b.chat.length, 0); assert.equal(a.kirimChat('   '), ''); w.jam += 9000;
  for (let i = 0; i < 5; i++) assert.equal(a.kirimChat(`p${i}`), 'terkirim'); assert.equal(a.kirimChat('p5'), 'cepat');
  for (let i = 0; i < 9; i++) b.pesan('chat', { dari: 'AAAAAAAA', teks: 'banjir' }); assert.equal(b.chat.length, 5);
  w.jam += 9000; b.bacaChat(); b.bisukanChat('AAAAAAAA'); a.kirimChat('diam'); assert.equal(b.chatBelum, 0); b.bisukanChat('AAAAAAAA'); a.kirimChat('lagi'); assert.equal(b.chatBelum, 1);
  a.saatStatus('putus'); assert.equal(a.kirimChat('hilang'), 'putus'); assert.equal(a.chat.at(-1).teks, 'lagi');
});
