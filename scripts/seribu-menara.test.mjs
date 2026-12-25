import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DATA_GAME, GAME_URL, SAMPUL_URL, RUTE, RUTE_MAIN, sedangMain, jalurLatihan, JURUS, pesanGame, titipTalkhis, ambilTalkhis, mauLangsungMain, amanGame, caraPenuh, sudahLega } from '../src/seribu-menara.js';

const asal = 'https://talqeeh.id', jendela = {}, data = { source: 'haromi', type: 'ready' };

test('pesan hanya diterima dari iframe game di asal yang sama', () => {
  assert.deepEqual(pesanGame({ origin: asal, source: jendela, data }, { origin: asal, jendela }), data);
  assert.equal(pesanGame({ origin: 'https://lain.id', source: jendela, data }, { origin: asal, jendela }), null);
  assert.equal(pesanGame({ origin: asal, source: {}, data }, { origin: asal, jendela }), null);
  assert.equal(pesanGame({ origin: asal, source: undefined, data }, { origin: asal, jendela: undefined }), null);
  assert.equal(pesanGame({ origin: 'null', source: jendela, data }, { origin: 'null', jendela }), null);
  for (const d of [null, 'ready', { type: 'ready' }, { source: 'haromi' }]) assert.equal(pesanGame({ origin: asal, source: jendela, data: d }, { origin: asal, jendela }), null);
});

test('game hanya boleh membuka halaman latihan yang terdaftar', () => {
  assert.equal(jalurLatihan('/mantiq?mode=nisab'), '/mantiq?mode=nisab');
  for (const p of JURUS) assert.equal(jalurLatihan(p), p);
  for (const p of ['/ai-partner', '/ai-partner/live', '/bank-soal', '/bank-talkhis', '/tahriri', '/syafawi', '/mantiq', '/arudh', '/mawaris', '/paths/muqaranah']) assert.ok(jalurLatihan(p), p);
  for (const p of ['/admin', '/ai-partner/prompt', '/ai-partner?x=1', 'https://lain.id', '//lain.id', 'javascript:alert(1)', '', null, ['/mantiq']]) assert.equal(jalurLatihan(p), null);
});

test('alamat saat main dibedakan dari halaman pembukanya', () => {
  assert.equal(sedangMain(RUTE), false);
  assert.equal(sedangMain(RUTE_MAIN), true);
  assert.equal(sedangMain('/seribu-menara?main=10'), false);
  assert.equal(sedangMain('/battle?main=1'), false);
});

test('talkhis titipan diambil sekali; judul di depan supaya tiap bagian tetap beda nama', () => {
  titipTalkhis({ maddah: 'الفقه', judul: 'الجزء الأول', md: ' ## باب \n' });
  assert.equal(mauLangsungMain(), true);
  assert.equal(mauLangsungMain(), false);
  assert.deepEqual(ambilTalkhis(), { nama: 'الجزء الأول · الفقه', md: '## باب' });
  assert.equal(ambilTalkhis(), null);
  assert.equal(titipTalkhis({ maddah: 'x', judul: 'y', md: '  ' }), null);
  assert.equal(mauLangsungMain(), false);
});

test('file game dan sampulnya ada, dan service worker tidak menyimpan game sebagai beranda offline', () => {
  const publik = (u) => new URL(`../public${u.split('?')[0]}`, import.meta.url);
  assert.ok(existsSync(publik(GAME_URL)) && existsSync(publik(SAMPUL_URL)));
  // Kunci penyimpanan harus sama dengan yang dipakai game, kalau tidak data pemain lama tertinggal saat ganti akun.
  const game = readFileSync(publik(GAME_URL), 'utf8');
  for (const k of DATA_GAME) assert.ok(game.includes(k), k);
  const auth = readFileSync(new URL('../src/auth.jsx', import.meta.url), 'utf8');
  assert.match(auth, /import \{ DATA_GAME \} from '\.\/seribu-menara\.js'/);
  assert.match(auth, /USER_DATA_KEYS = \[[^\]]*\.\.\.DATA_GAME/);
  const sw = readFileSync(publik('/sw.js'), 'utf8');
  const lewat = sw.indexOf("startsWith('/permainan/')");
  assert.ok(lewat > 0 && lewat < sw.indexOf("request.mode === 'navigate'"));
});

test('jarak aman ikut berputar bersama layar game', () => {
  const hp = { atas: 59, kanan: 1, bawah: 34, kiri: 2 };
  assert.deepEqual(amanGame(hp, false), { l: 2, r: 1, t: 59, b: 34 });
  assert.deepEqual(amanGame(hp, true), { l: 59, r: 34, t: 1, b: 2 });
});

test('layar penuh: iPhone pakai geser, yang lain pakai tombol browser', () => {
  assert.equal(caraPenuh({ api: true, ios: false, ikon: false }), 'api');
  assert.equal(caraPenuh({ api: true, ios: true, ikon: false }), 'api');    // iPad
  assert.equal(caraPenuh({ api: false, ios: true, ikon: false }), 'geser');
  assert.equal(caraPenuh({ api: false, ios: true, ikon: true }), '');       // sudah dibuka dari Layar Utama
  assert.equal(caraPenuh({ api: false, ios: false, ikon: false }), '');
  assert.equal(sudahLega({ lebar: 844, tinggi: 285, layar: [390, 844] }), false);
  assert.equal(sudahLega({ lebar: 844, tinggi: 375, layar: [390, 844] }), true);
  assert.equal(sudahLega({ lebar: 390, tinggi: 750, layar: [390, 844] }), false);
});

test('pesan antara halaman ini dan game sama-sama dikenal', () => {
  const game = readFileSync(new URL(`../public${GAME_URL.split('?')[0]}`, import.meta.url), 'utf8');
  const hal = readFileSync(new URL('../src/pages/seribu-menara.jsx', import.meta.url), 'utf8');
  for (const k of ['aman', 'layar', 'jeda', 'kembali', 'talkhis']) { assert.ok(hal.includes(`type: '${k}'`), k); assert.ok(game.includes(`==="${k}"`) || game.includes(`!=="${k}"`), k); }
  for (const k of ['muat', 'ready', 'keluar', 'buka', 'layar', 'ketik']) assert.ok(hal.includes(`d.type === '${k}'`), k);
});
