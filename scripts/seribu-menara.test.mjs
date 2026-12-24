import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DATA_GAME, GAME_URL, SAMPUL_URL, RUTE, RUTE_MAIN, sedangMain, jalurLatihan, pesanGame, titipTalkhis, ambilTalkhis, mauLangsungMain } from '../src/seribu-menara.js';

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
  assert.equal(jalurLatihan('/bank-talkhis'), '/bank-talkhis');
  for (const p of ['/admin', 'https://lain.id', '//lain.id', 'javascript:alert(1)', '', null, ['/mantiq']]) assert.equal(jalurLatihan(p), null);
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
