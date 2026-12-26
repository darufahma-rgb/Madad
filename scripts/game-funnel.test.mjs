/* Catatan "pemain berhenti di mana" di Talqeeh World: dari pesan game, dikirim gabungan, sampai jadi angka di admin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { gameDetails, gameFunnel, bocorTerbesar, KEGIATAN, CUKUP } from '../api/_lib/game-funnel.js';
import { tahapGame, alatGame } from '../src/seribu-menara.js';

const n = (jalur) => jalur.map(l => l.n);
const baris = (visitor, details, day = '2026-12-20') => details.map(detail => ({ day, event: 'visit', detail, visitor }));
const HARI_PERTAMA = ['lari', 'ngobrol', 'pukul', 'soal', 'paspor', 'sekre', 'ppmi'];
const LATIHAN = [...HARI_PERTAMA, 'selesai'].map(x => `game_latihan_${x}`);

test('pesan game diterjemahkan ke langkah dari daftar tetap', () => {
  assert.deepEqual(tahapGame({ type: 'latihan', langkah: 'ngobrol', detik: 5 }), ['game_latihan_ngobrol']);
  assert.deepEqual(tahapGame({ type: 'latihan', langkah: 'lewati', di: 'pukul' }), ['game_lewat_pukul']);
  assert.deepEqual(tahapGame({ type: 'latihan', langkah: 'selesai', di: 'soal' }), ['game_latihan_selesai']);
  assert.deepEqual(tahapGame({ type: 'latihan', langkah: 'lari', ulang: 1 }), []);  // pemain lama mengulang latihan
  assert.deepEqual(tahapGame({ type: 'start', mode: 'bebas' }), ['game_mulai', 'game_mulai_bebas']);
  assert.deepEqual(tahapGame({ type: 'start', mode: 'utama' }), ['game_mulai', 'game_mulai_utama']);
  assert.deepEqual(tahapGame({ type: 'hari', hari: 1 }), []);
  assert.deepEqual(tahapGame({ type: 'hari', hari: 3 }), ['game_hari_kedua']);
  for (const k of Object.keys(KEGIATAN)) assert.deepEqual(tahapGame({ type: 'beres', apa: k }), ['game_beres', `game_beres_${k}`]);
  for (const d of [{ type: 'beres', apa: 'x y' }, { type: 'latihan', langkah: 'constructor' }, { type: 'latihan', langkah: 'lewati', di: '<b>' }, { type: 'ngobrol' }, { type: 'answer' }]) assert.deepEqual(tahapGame(d), []);
});

test('semua langkah lolos saringan server', () => {
  const semua = [
    ...[...HARI_PERTAMA, 'selesai'].flatMap(langkah => tahapGame({ type: 'latihan', langkah })),
    ...['utama', 'bebas'].flatMap(mode => tahapGame({ type: 'start', mode })),
    ...Object.keys(KEGIATAN).flatMap(apa => tahapGame({ type: 'beres', apa })),
    ...[{ type: 'hari', hari: 2 }, { type: 'rapor' }, { type: 'akhir' }, { type: 'kabur' }].flatMap(tahapGame),
    alatGame({ ios: true }), alatGame({ sentuh: true }), alatGame({}), 'game_klik', 'game_siap', 'game_lima_menit', 'game_lima_belas_menit',
  ];
  // Satu pemain paling banyak melewati di satu langkah
  for (const di of HARI_PERTAMA) {
    const satu = [...semua, ...tahapGame({ type: 'latihan', langkah: 'lewati', di })], beda = [...new Set(satu)];
    assert.ok(beda.includes(`game_lewat_${di}`) && beda.length <= 36, `${beda.length} langkah harus muat dalam satu kiriman`);
    assert.deepEqual(gameDetails({ event: 'visit', details: satu }), beda);
  }
});

test('kiriman gabungan yang isinya aneh ditolak seluruhnya', () => {
  assert.equal(gameDetails({ event: 'visit', detail: 'bank_talkhis' }), null);
  assert.deepEqual(gameDetails({ event: 'visit', details: ['game_klik', 'game_klik'] }), ['game_klik']);
  for (const details of [[], ['bank_talkhis'], ['game_'], ['game_Klik'], ['game_klik', 5], ['game_klik', null], [['game_klik']], Array.from({ length: 37 }, (_, i) => 'game_' + 'a'.repeat(i % 25 + 1) + (i > 24 ? 'b' : ''))]) {
    const isi = gameDetails({ event: 'visit', details });
    assert.deepEqual(isi, []);
  }
  assert.deepEqual(gameDetails({ event: 'paywall', details: ['game_klik'] }), []);
});

test('tiap jalur menghitung orang yang sama, dan kiriman yang hilang tidak terbaca berhenti', () => {
  const g = gameFunnel([
    ...baris('a', ['game_klik', 'game_alat_hp', 'game_siap', ...LATIHAN, 'game_mulai', 'game_mulai_utama', 'game_beres', 'game_beres_kasus', 'game_lima_menit']),
    ...baris('b', ['game_klik', 'game_alat_hp', 'game_siap', 'game_latihan_lari', 'game_latihan_ngobrol']),       // berhenti waktu ngobrol
    ...baris('c', ['game_klik', 'game_alat_iphone']),                                                            // tidak sampai termuat
    ...baris('d', ['game_klik', 'game_alat_laptop', 'game_mulai', 'game_mulai_bebas']),                           // 'game_siap' hilang di jalan
    ...baris('e', ['game_klik', 'game_alat_laptop', 'game_siap', 'game_latihan_lari', 'game_lewat_lari', 'game_mulai', 'game_mulai_bebas']),
    ...baris('a', ['game_klik', 'game_siap', 'game_hari_kedua'], '2026-12-21'),
    ...baris('z', ['', 'bank_talkhis', 'seribu_menara_main']), { day: '2026-12-20', event: 'imtihan', detail: 'game_klik', visitor: 'y' },
  ], '2026-12-22');
  assert.equal(g.semua.pemain, 5);
  assert.deepEqual(n(g.semua.jalur), [5, 4, 4, 3, 1]);
  assert.deepEqual(n(g.semua.latihan), [3, 2, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(g.semua.latihan.map(l => l.lewat), [1, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(n(g.semua.utama), [1, 1, 0]);
  assert.deepEqual(n(g.iphone.jalur), [1, 0, 0, 0, 0]);
  assert.deepEqual([g.hp.pemain, g.iphone.pemain, g.laptop.pemain], [2, 1, 2]);
  assert.deepEqual(g.semua.balik, { n: 1, dari: 3 });
  assert.equal(g.semua.lima, 1);
  assert.deepEqual(g.semua.kegiatan.find(k => k.id === 'kasus'), { id: 'kasus', label: 'Kasus pelajaran', n: 1 });
  for (const j of [g.semua.jalur, g.semua.latihan, g.semua.utama]) for (let i = 1; i < j.length; i++) assert.ok(j[i].n <= j[i - 1].n);
});

test('yang baru datang di hari terakhir tidak dihitung "tidak balik lagi"', () => {
  const g = gameFunnel([...baris('a', ['game_siap'], '2026-12-22'), ...baris('b', ['game_siap'], '2026-12-21')], '2026-12-22');
  assert.deepEqual(g.semua.balik, { n: 0, dari: 1 });
});

test('langkah terbocor dinilai dari bagiannya, tanpa yang melewati latihan, dan tidak dari segelintir orang', () => {
  const l = (id, k, lewat) => ({ id, label: id, n: k, lewat });
  assert.equal(bocorTerbesar([l('a', CUKUP - 1), l('b', 1)]), null);
  assert.equal(bocorTerbesar([l('a', 100, 40), l('b', 60)]), null);
  const b = bocorTerbesar([l('a', 200), l('b', 150), l('c', 60), l('d', 20)]);
  assert.deepEqual([b.dari, b.ke, b.hilang, b.dariN], ['c', 'd', 40, 60]);
});

test('tanpa data tidak error', () => {
  const g = gameFunnel([], '2026-12-22');
  assert.equal(g.semua.pemain, 0);
  assert.equal(g.semua.bocor.jalur, null);
  assert.deepEqual(g.semua.balik, { n: 0, dari: 0 });
});

test('server menyimpan satu baris per langkah, dan jatah game terpisah dari jatah lain', async () => {
  const kiriman = [], asli = globalThis.fetch, lama = [process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY];
  process.env.SUPABASE_URL = 'https://tiruan.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'tiruan';
  globalThis.fetch = async (url, o) => { kiriman.push({ url: String(url), isi: JSON.parse(o.body) }); return new Response('', { status: 201 }); };
  try {
    const { default: handler } = await import('../api/login.js');
    const kirim = async (body, ip = '10.0.0.1') => {
      const res = { statusCode: 200, setHeader() {}, status(s) { this.statusCode = s; return this; }, json(d) { this.isi = d; return this; }, end() { return this; } };
      await handler({ method: 'POST', query: { action: 'track' }, url: '/api/login?action=track', headers: { 'x-forwarded-for': ip }, body }, res);
      return res;
    };
    const visitor = 'abcdefghijkl1234';
    assert.equal((await kirim({ event: 'visit', details: ['game_klik', 'game_siap'], visitor })).statusCode, 200);
    assert.deepEqual(kiriman[0].isi.map(b => [b.event, b.detail, b.visitor, b.member_code]), [['visit', 'game_klik', visitor, null], ['visit', 'game_siap', visitor, null]]);
    assert.match(kiriman[0].url, /funnel_events\?on_conflict=day,event,detail,visitor/);
    assert.equal((await kirim({ event: 'visit', detail: 'bank_talkhis', visitor })).statusCode, 200);
    assert.deepEqual(kiriman[1].isi.map(b => b.detail), ['bank_talkhis']);
    for (const body of [{ event: 'visit', details: [], visitor }, { event: 'visit', details: ['<b>'], visitor }, { event: 'visit', details: ['game_klik'], visitor: 'x' }]) assert.equal((await kirim(body)).statusCode, 400);
    assert.equal(kiriman.length, 2);
    let tolak = 0;
    for (let i = 0; i < 61; i++) if ((await kirim({ event: 'visit', details: ['game_klik'], visitor }, '10.0.0.2')).statusCode === 429) tolak++;
    assert.equal(tolak, 1);
    assert.equal((await kirim({ event: 'visit', visitor }, '10.0.0.2')).statusCode, 200);
  } finally {
    globalThis.fetch = asli;
    ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].forEach((k, i) => { if (lama[i] === undefined) delete process.env[k]; else process.env[k] = lama[i]; });
  }
});
