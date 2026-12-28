// Toko Talqeeh Boardgame: harga, kepemilikan, dan pembelian dengan token Talqeeh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../src/monopoli.js';
import * as P from '../src/monopoli-petualangan.js';
import { HARGA, dibeli, hargaToko, kunciToko } from '../src/monopoli-harga.js';
import { gameToko } from '../api/_lib/game-toko.js';
import { classifyLedger } from '../api/_lib/member-history.js';

const baca = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const member = { code: 'MSR-TES', status: 'active' };
// Meniru buy_game_item: saldo dan buku token di memori.
const palsu = (saldo = 10000, punya = []) => {
  const x = { saldo, punya: [...punya], panggil: 0 };
  x.deps = {
    buka: async () => true, siapkan: async () => {}, saldo: async () => ({ balance: x.saldo }), punya: async () => x.punya,
    beli: async (kode, barang, harga) => {
      x.panggil++;
      if (x.punya.includes(barang)) return { hasil: 'owned', saldo: x.saldo };
      if (x.saldo < harga) return { hasil: 'no_tokens', saldo: x.saldo };
      x.saldo -= harga; x.punya.push(barang); return { hasil: 'ok', saldo: x.saldo };
    },
  };
  return x;
};

test('yang dijual persis yang terkunci: karakter, kekuatan, dan bekal petualangan', () => {
  assert.deepEqual(Object.keys(HARGA.karakter).sort(), Object.keys(M.KEAHLIAN).filter(k => !M.bukaKarakter({}, k).buka).sort());
  assert.deepEqual(Object.keys(HARGA.kekuatan).sort(), M.koleksi({}).filter(x => !x.buka).map(x => x.kode).sort());
  assert.deepEqual(Object.keys(HARGA.barang).sort(), Object.keys(M.BARANG).filter(k => M.BARANG[k].rihlah).sort());
  for (const [jenis, isi] of Object.entries(HARGA)) for (const [kode, n] of Object.entries(isi)) {
    assert.ok(Number.isInteger(n) && n > 0, kode);
    assert.match(kunciToko(jenis, kode), /^(karakter|kekuatan|barang):[a-z]{2,20}$/);   // pola yang diterima buy_game_item
  }
});

test('barang yang tidak dijual tidak punya harga', () => {
  for (const [a, b] of [['karakter', 'maba'], ['karakter', 'constructor'], ['__proto__', 'toString'], ['poin', '100'], [null, null], ['karakter', ['thalib']]]) assert.equal(hargaToko(a, b), null);
  assert.equal(dibeli({ beli: ['karakter:maba'] }, 'karakter', 'maba'), false);
  assert.equal(dibeli({ beli: 'karakter:thalib' }, 'karakter', 'thalib'), false);
});

test('yang dibeli langsung terbuka, yang lain tetap terkunci', () => {
  const t = { beli: ['karakter:syaikh', 'kekuatan:tameng', 'barang:jaket'] };
  assert.equal(M.bukaKarakter(t, 'syaikh').buka, true); assert.equal(M.bukaKarakter(t, 'thalib').buka, false);
  assert.equal(M.koleksi(t).find(x => x.kode === 'tameng').buka, true); assert.equal(M.koleksi(t).find(x => x.kode === 'lobi').buka, false);
  assert.equal(P.punyaBarang(t, 'jaket'), true); assert.equal(P.punyaBarang(t, 'suar'), false);
});

test('daftar beli tidak hilang saat hasil main dicatat', () => {
  const t = { ...M.rapikanTabungan({}), beli: ['karakter:thalib'] };
  const x = M.catatMain(t, { benar: 3, jawab: 4, juara: true });
  assert.deepEqual((x.tabungan || x).beli, ['karakter:thalib']);
});

test('bekal yang dibeli tidak dihitung untuk gelar Rahhalah', () => {
  const semua = { beli: Object.keys(HARGA.barang).map(k => kunciToko('barang', k)) };
  assert.equal(P.bekalTerkumpul(semua), 0);
  assert.equal(P.tamat(semua), false);
});

test('tahap yang bekalnya sudah dibeli memberi poin ilmu sebagai gantinya', () => {
  const b = P.BEKAL_RIHLAH[0], t = { beli: [kunciToko('barang', b.kode)] };
  assert.equal(P.bekalGanti({}, b.tahap), false);
  assert.equal(P.bekalGanti(t, b.tahap), true);
  assert.equal(P.mulaiTahap({}, b.tahap, t).rihlah.ganti, true);
  assert.equal(P.mulaiTahap({}, b.tahap, {}).rihlah.ganti, undefined);
});

test('membeli memotong sekali, dan mengulanginya tidak memotong lagi', async () => {
  const x = palsu(5000), minta = { op: 'beli', jenis: 'karakter', kode: 'thalib', harga: 2500 };
  assert.deepEqual(await gameToko(member, minta, x.deps), { ok: true, akun: 'MSR-TES', saldo: 2500, barang: 'karakter:thalib', sudah: false });
  assert.deepEqual(await gameToko(member, minta, x.deps), { ok: true, akun: 'MSR-TES', saldo: 2500, barang: 'karakter:thalib', sudah: true });
  assert.deepEqual((await gameToko(member, { op: 'lihat' }, x.deps)).punya, ['karakter:thalib']);
});

test('saldo kurang, harga beda, dan barang asing ditolak sebelum memotong', async () => {
  const x = palsu(1000);
  assert.deepEqual(await gameToko(member, { op: 'beli', jenis: 'karakter', kode: 'syaikh', harga: 15000 }, x.deps), { ok: false, status: 'no_tokens', saldo: 1000 });
  assert.equal(x.saldo, 1000); x.panggil = 0;
  assert.equal((await gameToko(member, { op: 'beli', jenis: 'karakter', kode: 'syaikh', harga: 1 }, x.deps)).status, 'harga_beda');
  assert.equal((await gameToko(member, { op: 'beli', jenis: 'karakter', kode: 'maba', harga: 0 }, x.deps)).status, 'tidak_sah');
  assert.equal((await gameToko(member, { op: 'hapus' }, x.deps)).status, 'tidak_sah');
  assert.equal((await gameToko(member, null, x.deps)).status, 'tidak_sah');
  assert.equal(x.panggil, 0);
});

test('tamu, member nonaktif, dan toko yang belum dibuka', async () => {
  const x = palsu();
  assert.equal((await gameToko(null, { op: 'lihat' }, x.deps)).status, 'no_member');
  assert.equal((await gameToko({ code: 'A', status: 'inactive' }, { op: 'lihat' }, x.deps)).status, 'no_member');
  assert.equal((await gameToko(member, { op: 'lihat' }, { ...x.deps, buka: async () => false })).status, 'unavailable');
  assert.equal((await gameToko(member, { op: 'lihat' }, { ...x.deps, punya: async () => null })).status, 'unavailable');   // daftar gagal dibaca jangan dianggap kosong
});

test('belanja game tidak memakan batas AI harian dan punya nama di riwayat', () => {
  assert.match(baca('api/_lib/tokens.js'), /delta=lt\.0&reason=neq\.\$\{GAME_SHOP_REASON\}/);
  const r = classifyLedger('spend:boardgame', -2500, 'game:karakter:thalib');
  assert.equal(r.group, 'spend'); assert.match(r.label, /Boardgame · karakter thalib/);
  assert.match(baca('api/login.js'), /action === 'game-toko'/);
});

test('fungsi databasenya mengunci saldo dan hanya untuk server', () => {
  const s = baca('migrations/boardgame_toko.sql');
  assert.match(s, /for update/); assert.match(s, /v_saldo < p_price/); assert.match(s, /set search_path = public/);
  assert.match(s, /revoke all on function public\.buy_game_item\(text, text, integer\) from public, anon, authenticated/);
  assert.match(s, /grant execute on function public\.buy_game_item\(text, text, integer\) to service_role/);
});
