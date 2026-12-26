import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameSave, MAKS_BYTE } from '../api/_lib/game-save.js';
import { KUNCI, KUNCI_AWAN, KUNCI_TITIP, isiAwan, jejak, totalExp, gabungBeda, tentukan, buatAwan } from '../src/game-progres.js';

/* ---------- Tiruan database (PostgREST, tabel game_saves) ---------- */
const acakKunci = (v) => (Array.isArray(v) ? v.map(acakKunci) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? 1 : -1)).map(k => [k, acakKunci(v[k])])) : v);
const db = { baris: new Map(), ada: true, rusak: false, panggilan: [] };
process.env.SUPABASE_URL = 'http://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const jawab = (status, isi) => new Response(JSON.stringify(isi), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const url = new URL(String(u)), metode = o.method || 'GET', q = (k) => url.searchParams.get(k)?.replace('eq.', '');
  db.panggilan.push(`${metode} ${url.pathname}${url.search}`);
  assert.equal(url.pathname, '/rest/v1/game_saves');
  if (db.rusak) return jawab(500, { message: 'rusak' });
  if (!db.ada) return jawab(404, { code: 'PGRST205' });
  const keluar = (r) => ({ rev: r.rev, data: acakKunci(r.data), updated_at: r.updated_at });
  if (metode === 'GET') { const r = db.baris.get(q('member_code')); return jawab(200, r ? [keluar(r)] : []); }
  const isi = JSON.parse(o.body);
  if (metode === 'POST') {
    if (db.baris.has(isi.member_code)) return jawab(409, { code: '23505' });
    db.baris.set(isi.member_code, isi);
    return jawab(201, [keluar(isi)]);
  }
  const r = db.baris.get(q('member_code'));
  if (!r || r.rev !== Number(q('rev'))) return jawab(200, []);
  Object.assign(r, isi);
  return jawab(200, [keluar(r)]);
};
const kosongkan = () => { db.baris.clear(); db.ada = true; db.rusak = false; db.panggilan = []; };
const anggota = (code) => ({ code, status: 'active' });

/* ---------- Tiruan perangkat: localStorage sendiri, game yang membaca sekali lalu terus menimpa ---------- */
const perangkat = (kode, opsi = {}) => {
  const isi = new Map(), P = { kode, daring: true, terpasang: false, status: null, isi };
  P.gudang = { getItem: (k) => (isi.has(k) ? isi.get(k) : null), setItem: (k, v) => { isi.set(k, String(v)); }, removeItem: (k) => { isi.delete(k); } };
  P.masuk = (k) => { P.kode = k; P.awan = buatAwan({ kode: k, gudang: P.gudang, boleh: () => !P.terpasang, kabar: (s) => { P.status = s; }, panggil: async (body) => {
    if (!P.daring) return null;
    const r = JSON.parse(JSON.stringify(await gameSave(anggota(P.kode), JSON.parse(JSON.stringify(body)))));
    if (P.putusSesudah) { P.putusSesudah = false; P.daring = false; return null; }   // terkirim, tapi jawabannya tidak sampai
    return r;
  } }); };
  P.baca = () => JSON.parse(isi.get(KUNCI) || 'null');
  P.tulis = (v) => isi.set(KUNCI, JSON.stringify(v));
  P.main = (ubah) => { P.terpasang = true; P.memori = P.baca() || awal(); ubah?.(P.memori); P.tulis(P.memori); };
  P.lanjut = (ubah) => { ubah(P.memori); P.tulis(P.memori); };
  P.tutup = async () => { P.terpasang = false; return P.awan.simpan(); };
  if (kode) P.masuk(kode);
  return Object.assign(P, opsi);
};
const awal = () => ({ coins: 0, sem: 1, bestN: 0, run: null, who: 'ikhwan', nama: { ikhwan: '', akhwat: '' }, wear: 'baru', own: ['baru'], tas: {}, aks: {}, pasang: [], garasi: {}, oleh: {}, up: { hp: 0, dmg: 0, sandal: 0 }, mute: 0, musik: 1, zum: 1, seen2: 0, akhir: {}, buku: {}, sosok: { l: 1, x: 0, p: 0, j: '', k: [], tk: {}, st: {}, m: {}, lc: {}, hr: null } });
const bikin = (l, x, lain = {}) => { const d = awal(); d.sosok.l = l; d.sosok.x = x; return { ...d, ...lain }; };

/* ---------- Server ---------- */
test('server: simpan pertama, lanjut, dan kiriman yang tertinggal ditolak dengan isi terbaru', async () => {
  kosongkan();
  const m = anggota('TQ-1');
  assert.deepEqual(await gameSave(m, { op: 'get', kode: 'TQ-1' }), { ok: true, kode: 'TQ-1', rev: 0, data: null, at: null });
  assert.equal((await gameSave(m, { op: 'put', kode: 'TQ-1', rev: 0, data: { a: 1 } })).rev, 1);
  assert.equal((await gameSave(m, { op: 'put', kode: 'TQ-1', rev: 1, data: { a: 2 } })).rev, 2);
  for (const rev of [0, 1, 9]) {
    const r = await gameSave(m, { op: 'put', kode: 'TQ-1', rev, data: { a: 99 } });
    assert.deepEqual([r.ok, r.status, r.rev, r.data], [false, 'beda', 2, { a: 2 }]);
  }
  assert.equal((await gameSave(anggota('TQ-2'), { op: 'get', kode: 'TQ-2' })).rev, 0);   // akun lain tidak melihat apa pun
});

test('server: yang tidak berhak atau tidak masuk akal ditolak sebelum menyentuh database', async () => {
  kosongkan();
  const m = anggota('TQ-1'), put = (x) => gameSave(m, { op: 'put', kode: 'TQ-1', rev: 0, data: { a: 1 }, ...x });
  assert.equal((await gameSave(null, { op: 'get' })).status, 'no_member');
  assert.equal((await gameSave({ code: 'TQ-1', status: 'disabled' }, { op: 'get', kode: 'TQ-1' })).status, 'no_member');
  assert.equal((await gameSave(m, { op: 'get', kode: 'TQ-2' })).status, 'akun_lain');
  assert.equal((await gameSave(m, { op: 'get' })).status, 'akun_lain');
  assert.equal((await gameSave(m, { op: 'hapus', kode: 'TQ-1' })).status, 'tidak_sah');
  for (const x of [{ rev: -1 }, { rev: '0' }, { rev: 1.5 }, { rev: undefined }, { data: null }, { data: [1] }, { data: 'x' }, { data: { a: 'x'.repeat(MAKS_BYTE) } }]) assert.equal((await put(x)).status, 'tidak_sah', JSON.stringify(x).slice(0, 40));
  assert.equal(db.panggilan.length, 0);
});

test('server: tabel belum dibuat = unavailable; database rusak = galat, bukan dianggap kosong', async () => {
  kosongkan(); db.ada = false;
  const m = anggota('TQ-1');
  assert.equal((await gameSave(m, { op: 'get', kode: 'TQ-1' })).status, 'unavailable');
  assert.equal((await gameSave(m, { op: 'put', kode: 'TQ-1', rev: 0, data: { a: 1 } })).status, 'unavailable');
  assert.equal((await gameSave(m, { op: 'put', kode: 'TQ-1', rev: 3, data: { a: 1 } })).status, 'unavailable');
  db.ada = true; db.rusak = true;
  await assert.rejects(gameSave(m, { op: 'get', kode: 'TQ-1' }));
  await assert.rejects(gameSave(m, { op: 'put', kode: 'TQ-1', rev: 0, data: { a: 1 } }));
});

test('server: karakter yang ditolak Postgres dibersihkan, dan kode aneh tidak lolos ke alamat', async () => {
  kosongkan();
  await gameSave(anggota('A&rev=eq.1'), { op: 'put', kode: 'A&rev=eq.1', rev: 0, data: { nama: 'a\u0000b' } });
  assert.equal(db.baris.get('A&rev=eq.1').data.nama.includes('\u0000'), false);
  await gameSave(anggota('A&rev=eq.1'), { op: 'get', kode: 'A&rev=eq.1' });
  assert.match(db.panggilan.at(-1), /member_code=eq\.A%26rev%3Deq\.1&/);
});

/* ---------- Aturan gabung ---------- */
test('jejak tidak terpengaruh urutan kunci, tapi berubah kalau isinya berubah', () => {
  const d = bikin(4, 20, { buku: { 'nahwu:1': [2, 1], 'f:x': 1 }, run: { sem: 1, c: { a: [1, { z: 1, b: 2 }] } } });
  assert.equal(jejak(acakKunci(d)), jejak(d));
  assert.notEqual(jejak({ ...d, coins: 1 }), jejak(d));
  assert.notEqual(jejak({ a: [1, 2] }), jejak({ a: [2, 1] }));
  assert.equal(jejak({ a: undefined, b: 1 }), jejak({ b: 1 }));
});

test('total EXP naik terus lewat pergantian level, sama dengan rumus di game', () => {
  assert.equal(totalExp(null), 0);
  assert.equal(totalExp(bikin(1, 40)), 40);
  assert.equal(totalExp(bikin(2, 0)), 100);           // butuh(1) = 100
  assert.equal(totalExp(bikin(3, 5)), 100 + 135 + 5);  // butuh(2) = 135
  let total = 0; for (let l = 1; l < 20; l++) { assert.equal(totalExp(bikin(l, 0)), total); total += 100 + 35 * (l - 1); }
});

test('gabung: yang mainnya lebih jauh menentukan uang dan pekan, yang sudah didapat tidak hilang', () => {
  const hp = bikin(5, 10, { coins: 120, sem: 2, bestN: 70, own: ['baru', 'jersey'], tas: { teh: 2 }, run: { sem: 2, hari: 3 }, aks: { syal: 1 }, garasi: { sepeda: 1 }, buku: { a: [3, 1], b: [1, 0] }, akhir: { x: 1 }, nama: { ikhwan: 'Rafi', akhwat: '' }, sanad: { 'fiqh:0': { t: 5 }, 'fiqh:1': { t: 9 } }, seen2: 2 });
  hp.sosok.lc = { kasus: 1 }; hp.sosok.st = { kasus: 7 };
  const laptop = bikin(3, 50, { coins: 900, sem: 3, bestN: 88, own: ['baru', 'gamis'], tas: { teh: 9 }, run: { sem: 3, hari: 1 }, aks: { peci: 1 }, buku: { a: [1, 4], c: [2, 2] }, akhir: { y: 1 }, nama: { ikhwan: 'Budi', akhwat: 'Salma' }, sanad: { 'fiqh:0': { t: 2, c: 'contohku' } }, seen2: 1, latihan: 1 });
  laptop.sosok.lc = { rapi: 1 }; laptop.sosok.st = { kasus: 2, rapi: 5 };
  for (const [l, a] of [[hp, laptop], [laptop, hp]]) {
    const { hasil: h, lokalMenang } = gabungBeda(l, a);
    assert.equal(lokalMenang, l === hp);
    assert.deepEqual([h.coins, h.tas, h.run, h.sosok.l, h.sosok.x], [120, { teh: 2 }, { sem: 2, hari: 3 }, 5, 10]);
    assert.deepEqual([h.sem, h.bestN, h.seen2, h.latihan], [3, 88, 2, 1]);
    assert.deepEqual([...h.own].sort(), ['baru', 'gamis', 'jersey']);
    assert.deepEqual([h.aks, h.garasi, h.akhir], [{ syal: 1, peci: 1 }, { sepeda: 1 }, { x: 1, y: 1 }]);
    assert.deepEqual(h.buku, { a: [3, 4], b: [1, 0], c: [2, 2] });
    assert.deepEqual(h.nama, { ikhwan: 'Rafi', akhwat: 'Salma' });
    assert.deepEqual(h.sanad, { 'fiqh:0': { t: 2, c: 'contohku' }, 'fiqh:1': { t: 9 } });
    assert.deepEqual([h.sosok.lc, h.sosok.st], [{ kasus: 1, rapi: 1 }, { kasus: 7, rapi: 5 }]);
    assert.equal(jejak(gabungBeda(h, a).hasil), jejak(h));   // digabung lagi tidak mengubah apa-apa
  }
});

test('gabung: bab cerita yang sudah tamat tidak hilang, tipe yang sedang dimainkan ikut yang lebih jauh', () => {
  const hp = { sosok: { l: 5, x: 0, hd: { t: 'gamer', b: { gamer: 2, talaqqi: 1 }, lewat: 0 } } }, laptop = { sosok: { l: 3, x: 9, hd: { t: 'talkhis', b: { talaqqi: 4 }, lewat: 1 } } };
  assert.deepEqual(gabungBeda(hp, laptop).hasil.sosok.hd, { t: 'gamer', b: { gamer: 2, talaqqi: 4 }, lewat: 0 });
  assert.deepEqual(gabungBeda({ sosok: { l: 9 } }, laptop).hasil.sosok.hd, laptop.sosok.hd);   // simpanan dari versi sebelum ada cerita
  assert.equal('hd' in gabungBeda({ sosok: { l: 9 } }, { sosok: { l: 2 } }).hasil.sosok, false);
  const a = { sosok: { l: 5, x: 0, pp: { futsal: 2 }, tf: { dimas: { a: 3, c: 1, b: 20261226 } } } }, b = { sosok: { l: 3, x: 9, pp: { futsal: 1, baksos: 1 }, tf: { dimas: { a: 5, c: 2, b: 20261220 }, musa: { a: 1, c: 0, b: 1 } } } };
  assert.deepEqual(gabungBeda(a, b).hasil.sosok.pp, { futsal: 2, baksos: 1 });   // stempel PPMI dan teman flat dari dua perangkat
  assert.deepEqual(gabungBeda(a, b).hasil.sosok.tf, { dimas: { a: 5, c: 2, b: 20261226 }, musa: { a: 1, c: 0, b: 1 } });
  assert.deepEqual(['pp' in gabungBeda({ sosok: { l: 9 } }, { sosok: { l: 2 } }).hasil.sosok, gabungBeda({ sosok: { l: 9, tf: 5, pp: null } }, b).hasil.sosok.tf], [false, b.sosok.tf]);
});

test('gabung tahan isi yang rusak atau kosong', () => {
  for (const x of [{}, { own: null, buku: [], sosok: null, up: 'x', nama: 1, sanad: null }, { sosok: { l: 'x', x: NaN } }]) {
    const h = gabungBeda(bikin(2, 5, { own: ['baru', 'jersey'] }), x).hasil;
    assert.deepEqual([h.own, h.sosok.l], [['baru', 'jersey'], 2]);
    assert.doesNotThrow(() => gabungBeda(x, x));
  }
});

test('simpanan yang EXP-nya mundur tidak menimpa akun walau nomornya cocok', () => {
  const awan = { rev: 4, data: bikin(6, 0, { coins: 50 }) };
  assert.equal(tentukan(bikin(1, 0), awan, { rev: 4, jejak: 'x' }).hasil.sosok.l, 6);
  assert.equal(tentukan(bikin(6, 0, { coins: 10 }), awan, { rev: 4, jejak: 'x' }).hasil.coins, 10);   // belanja: EXP tetap, uang turun, tetap diterima
});

/* ---------- Dua perangkat ---------- */
test('main di HP, lanjut di laptop, balik lagi ke HP: progresnya sama persis', async () => {
  kosongkan();
  const hp = perangkat('TQ-1'), laptop = perangkat('TQ-1');
  await hp.awan.simpan();
  assert.equal(hp.status, 'tersimpan');
  hp.main(s => { s.coins = 75; s.sosok.l = 3; s.nama.ikhwan = 'Rafi'; s.latihan = 1; s.run = { sem: 1, hari: 2 }; });
  await hp.awan.simpan();
  hp.lanjut(s => { s.coins = 60; s.own.push('jersey'); });
  await hp.tutup();
  assert.equal(laptop.baca(), null);
  await laptop.awan.ambil();
  assert.deepEqual(isiAwan(laptop.baca()), isiAwan(acakKunci(hp.baca())));
  laptop.main(s => { s.coins = 10; s.sosok.x = 30; s.run.hari = 3; });
  await laptop.tutup();
  hp.awan.segarkan(); await hp.awan.ambil();
  assert.deepEqual([hp.baca().coins, hp.baca().run.hari, hp.baca().sosok.x], [10, 3, 30]);
  assert.equal(db.baris.get('TQ-1').rev, 3);
});

test('pilihan suara, kamera, dan sumber soal tetap punya masing-masing perangkat', async () => {
  kosongkan();
  const hp = perangkat('TQ-1'), laptop = perangkat('TQ-1');
  hp.main(s => { s.mute = 1; s.zum = 2; s.sumber = 'semua'; s.sosok.x = 20; }); await hp.tutup();
  for (const k of ['mute', 'zum', 'sumber']) assert.equal(k in db.baris.get('TQ-1').data, false, k);
  laptop.tulis({ ...awal(), mute: 0, zum: .5, musim: 'dingin' });
  await laptop.awan.simpan();
  assert.deepEqual([laptop.baca().mute, laptop.baca().zum, laptop.baca().musim, laptop.baca().sumber, laptop.baca().sosok.x], [0, .5, 'dingin', undefined, 20]);
});

test('tamu yang main dulu lalu masuk: progresnya naik ke akun; kalau akunnya sudah lebih jauh, akunnya yang dipakai', async () => {
  kosongkan();
  const hp = perangkat(null);
  hp.main(s => { s.sosok.l = 2; s.coins = 40; }); hp.terpasang = false;
  hp.masuk('TQ-1'); await hp.awan.simpan();
  assert.equal(db.baris.get('TQ-1').data.coins, 40);
  const lain = perangkat(null);
  lain.main(s => { s.sosok.x = 30; s.coins = 999; s.own.push('gamis'); }); lain.terpasang = false;
  lain.masuk('TQ-1'); await lain.awan.simpan();
  assert.deepEqual([lain.baca().coins, lain.baca().sosok.l, lain.baca().own], [40, 2, ['baru', 'gamis']]);
});

test('HP offline sementara laptop maju: digabung saat tersambung, dan game yang sedang jalan tidak ditimpa', async () => {
  kosongkan();
  const hp = perangkat('TQ-1'), laptop = perangkat('TQ-1');
  hp.main(s => { s.sosok.l = 2; s.coins = 50; }); await hp.awan.simpan();
  hp.daring = false;
  await laptop.awan.ambil(); laptop.main(s => { s.sosok.x = 20; s.coins = 80; s.own.push('gamis'); }); await laptop.tutup();
  hp.lanjut(s => { s.sosok.x = 60; s.coins = 5; s.own.push('jersey'); });
  assert.equal((await hp.awan.simpan()).ok, false);
  assert.equal(hp.status, 'tertunda');
  hp.daring = true;
  const r = await hp.awan.simpan();
  assert.equal(r.tertinggal, true); assert.equal(r.bersih, false);      // ada permainan baru: jangan dimuat ulang
  assert.deepEqual(hp.baca().own, ['baru', 'jersey']);                   // game yang jalan tetap memegang miliknya
  assert.deepEqual([db.baris.get('TQ-1').data.coins, [...db.baris.get('TQ-1').data.own].sort()], [5, ['baru', 'gamis', 'jersey']]);
  hp.lanjut(s => { s.coins = 1; });                                      // belanja lagi tanpa EXP: yang terbaru di HP yang dipakai
  await hp.awan.simpan();
  assert.equal(db.baris.get('TQ-1').data.coins, 1);
  await hp.tutup();
  assert.deepEqual([hp.baca().coins, [...hp.baca().own].sort()], [1, ['baru', 'gamis', 'jersey']]);
  laptop.awan.segarkan(); await laptop.awan.ambil();
  assert.equal(jejak(isiAwan(laptop.baca())), jejak(isiAwan(hp.baca())));
});

test('kiriman terakhir masuk tapi jawabannya hilang: dikenali sebagai miliknya sendiri, belanja sesudahnya tidak batal', async () => {
  kosongkan();
  const hp = perangkat('TQ-1');
  hp.main(s => { s.sosok.x = 50; s.coins = 100; }); await hp.awan.simpan();
  hp.lanjut(s => { s.coins = 90; }); hp.putusSesudah = true;
  assert.equal((await hp.awan.simpan()).ok, false);
  assert.equal(db.baris.get('TQ-1').rev, 2);
  hp.lanjut(s => { s.coins = 30; s.tas.teh = 1; }); hp.terpasang = false;
  hp.daring = true; hp.masuk('TQ-1');                                    // aplikasinya dibuka lagi dari awal
  await hp.awan.simpan();
  assert.deepEqual([hp.baca().coins, hp.baca().tas], [30, { teh: 1 }]);
  assert.deepEqual([db.baris.get('TQ-1').rev, db.baris.get('TQ-1').data.coins], [3, 30]);
});

test('kembali ke laptop sesudah main di HP: laptop yang tidak punya permainan baru boleh dimuat ulang', async () => {
  kosongkan();
  const hp = perangkat('TQ-1'), laptop = perangkat('TQ-1');
  laptop.main(s => { s.sosok.x = 10; }); await laptop.awan.simpan();
  await hp.awan.ambil(); hp.main(s => { s.sosok.x = 90; }); await hp.tutup();
  laptop.awan.segarkan();
  const r = await laptop.awan.simpan();
  assert.deepEqual([r.tertinggal, r.bersih], [true, true]);
  assert.equal(laptop.baca().sosok.x, 10);                               // belum disentuh selama game terpasang
  assert.equal(db.baris.get('TQ-1').data.sosok.x, 90);                   // dan akunnya tidak ditimpa yang lama
  laptop.terpasang = false; await laptop.awan.ambil();
  assert.equal(laptop.baca().sosok.x, 90);
});

test('ganti akun di laptop yang sama: progres tidak bercampur, yang belum naik dititipkan untuk pemiliknya', async () => {
  kosongkan();
  const P = perangkat('TQ-A');
  await P.awan.simpan(); P.main(s => { s.sosok.l = 4; s.coins = 200; }); await P.tutup();
  P.daring = false; P.main(s => { s.coins = 150; }); await P.tutup(); P.daring = true;   // terakhir main offline, lalu keluar akun
  P.masuk('TQ-B'); await P.awan.simpan();
  assert.equal(P.baca(), null);
  assert.equal(db.baris.has('TQ-B'), false);
  assert.equal(JSON.parse(P.gudang.getItem(KUNCI_TITIP)).kode, 'TQ-A');
  P.main(s => { s.sosok.x = 5; s.coins = 3; }); await P.tutup();
  assert.equal(db.baris.get('TQ-B').data.coins, 3);
  P.masuk('TQ-A'); await P.awan.simpan();
  assert.deepEqual([P.baca().coins, P.baca().sosok.l], [150, 4]);
  assert.equal(P.gudang.getItem(KUNCI_TITIP), null);
  assert.deepEqual([db.baris.get('TQ-A').data.coins, db.baris.get('TQ-B').data.coins], [150, 3]);
});

test('sudah naik semua lalu ganti akun: tidak ada yang dititipkan', async () => {
  kosongkan();
  const P = perangkat('TQ-A');
  P.main(s => { s.sosok.x = 9; }); await P.tutup();
  P.masuk('TQ-B'); await P.awan.simpan();
  assert.deepEqual([P.baca(), P.gudang.getItem(KUNCI_TITIP)], [null, null]);
});

test('tabel belum dibuat: game tetap tersimpan di perangkat, dan berhenti bertanya ke server', async () => {
  kosongkan(); db.ada = false;
  const hp = perangkat('TQ-1');
  hp.main(s => { s.coins = 7; });
  await hp.tutup();
  assert.equal(hp.status, 'lokal');
  const n = db.panggilan.length;
  await hp.awan.simpan(); await hp.awan.ambil();
  assert.equal(db.panggilan.length, n);
  assert.equal(hp.baca().coins, 7);
  db.ada = true; hp.masuk('TQ-1'); await hp.awan.simpan();                // sesudah tabelnya dibuat, progres lama ikut naik
  assert.equal(db.baris.get('TQ-1').data.coins, 7);
});

test('kiriman pertama berangkat langsung tanpa menunggu, dan permintaan yang bertumpuk digabung', async () => {
  kosongkan();
  const hp = perangkat('TQ-1');
  await hp.awan.simpan(); hp.main(s => { s.coins = 1; });
  let berangkat = 0;

  const b = buatAwan({ kode: 'TQ-1', gudang: hp.gudang, boleh: () => true, panggil: (x) => { berangkat++; return gameSave(anggota('TQ-1'), x); } });
  await b.simpan(); hp.lanjut(s => { s.coins = 2; });
  berangkat = 0; const j = b.simpan();
  assert.equal(berangkat, 1);                                             // sudah berangkat sebelum ada await
  const semua = [b.simpan(), b.simpan(), b.ambil()];
  await Promise.all([j, ...semua]);
  assert.equal(berangkat, 1);                                             // isinya tidak berubah: tidak dikirim lagi
});

test('masuk akun saat game sudah terbuka: tetap tersimpan, tapi simpanan milik akun lain tidak disentuh', async () => {
  kosongkan();
  const tamu = perangkat(null);
  tamu.main(s => { s.coins = 12; });
  tamu.masuk('TQ-1'); await tamu.awan.simpan();
  assert.equal(db.baris.get('TQ-1').data.coins, 12);
  tamu.masuk('TQ-2');                                                      // game-nya masih memegang progres TQ-1
  assert.equal((await tamu.awan.simpan()).ok, false);
  assert.equal(db.baris.has('TQ-2'), false);
  await tamu.tutup();
  assert.deepEqual([tamu.baca(), db.baris.has('TQ-2')], [null, false]);
});

test('localStorage penuh atau dilarang tidak membuat galat', async () => {
  kosongkan();
  db.baris.set('TQ-1', { member_code: 'TQ-1', rev: 5, data: bikin(3, 0), updated_at: 'x' });
  const hp = perangkat('TQ-1');
  hp.gudang.setItem = () => { throw new Error('penuh'); };
  const r = await hp.awan.simpan();
  assert.equal(r.ok, true);
  assert.equal(db.baris.get('TQ-1').rev, 5);
});

test('halaman, auth, dan migrasi memakai nama yang sama', () => {
  const baca = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(baca('api/login.js'), /action === 'game-save'/);
  assert.match(baca('src/progres-akun.jsx'), /action=game-save/);
  assert.match(baca('api/admin-members.js'), /\['game_saves'[^\]]*\]\) await sbRequest\(url, key, 'DELETE', `\$\{tabel\}\?member_code=in\./);
  const sql = baca('migrations/game_saves.sql');
  for (const s of ['create table if not exists public.game_saves', 'enable row level security', 'revoke all on public.game_saves from anon, authenticated', "notify pgrst, 'reload schema'"]) assert.ok(sql.includes(s), s);
  assert.equal(KUNCI_AWAN, 'haromi-awan');
});
