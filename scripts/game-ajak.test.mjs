import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameAjak, kodeBaru, KODE_AJAK, BARU_MS } from '../api/_lib/game-ajak.js';
import { KUNCI_TEMAN, tautanAjak, kodeDariAlamat, simpanAjakan, bacaAjakan, kirimAjakan, kabarAjak } from '../src/game-ajak.js';

process.env.SUPABASE_URL = 'http://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';

/* Tiga tabel tiruan. Aturan kunci unik dan umur akun meniru database aslinya. */
const KINI = new Date('2027-01-10T10:00:00Z');
const db = { ada: true, rusak: false, ajak: [], teman: [], umur: {} };
const kosongkan = () => { Object.assign(db, { ada: true, rusak: false, ajak: [], teman: [], umur: {} }); };
const balas = (status, isi) => ({ ok: status < 300, status, json: async () => isi, text: async () => JSON.stringify(isi) });
globalThis.fetch = async (u, o = {}) => {
  const url = new URL(u), tabel = url.pathname.split('/').pop(), q = (k) => url.searchParams.get(k)?.replace(/^eq\./, '');
  if (db.rusak) return balas(500, { message: 'rusak' });
  if (tabel === 'members') return balas(200, db.umur[q('code')] === undefined ? [] : [{ created_at: new Date(KINI - db.umur[q('code')]).toISOString() }]);
  if (!db.ada) return balas(404, { code: 'PGRST205' });
  const isi = tabel === 'game_ajak' ? db.ajak : db.teman;
  if (o.method === 'POST') {
    const b = JSON.parse(o.body);
    if (isi.some(r => r.member_code === b.member_code || (b.kode && r.kode === b.kode))) return balas(409, { code: '23505' });
    isi.push(b);
    return balas(201, [b]);
  }
  return balas(200, isi.filter(r => ['member_code', 'kode', 'pengajak'].every(k => !url.searchParams.has(k) || r[k] === q(k))));
};
const anggota = (code, status = 'active') => ({ code, status });
const saya = (code) => gameAjak(anggota(code), { op: 'saya' }, KINI);
const datang = (code, ajakan) => gameAjak(anggota(code), { op: 'datang', ajakan }, KINI);
const gudang = (isi = {}) => ({ getItem: (k) => isi[k] ?? null, setItem: (k, v) => { isi[k] = v; }, removeItem: (k) => { delete isi[k]; }, isi });

test('server: tautannya dibuat sekali, acak, dan bukan kode member', async () => {
  kosongkan();
  const a = await saya('MSR-AAAA-BBBB'), b = await saya('MSR-AAAA-BBBB');
  assert.equal(a.ok, true);
  assert.match(a.kode, KODE_AJAK);
  assert.deepEqual([a.kode, b.jumlah], [b.kode, 0]);
  assert.equal(db.ajak.length, 1);
  assert.ok(!'msr-aaaa-bbbb'.includes(a.kode));
  assert.equal(new Set(Array.from({ length: 200 }, kodeBaru)).size, 200);
});

test('server: teman baru dihitung sekali, untuk pengajak pertamanya', async () => {
  kosongkan();
  const a = await saya('A'), b = await saya('B');
  db.umur = { T1: 60e3, T2: BARU_MS - 1000 };
  assert.deepEqual(await datang('T1', a.kode), { ok: true, status: 'tercatat' });
  assert.equal((await datang('T1', a.kode)).status, 'sudah');
  assert.equal((await datang('T1', b.kode)).status, 'sudah');
  assert.equal((await datang('T2', a.kode)).status, 'tercatat');
  assert.deepEqual([(await saya('A')).jumlah, (await saya('B')).jumlah], [2, 0]);
});

test('server: diri sendiri, akun lama, dan kode ngawur tidak dihitung', async () => {
  kosongkan();
  const a = await saya('A');
  db.umur = { A: 1000, LAMA: BARU_MS + 1000 };
  assert.equal((await datang('A', a.kode)).status, 'sendiri');
  assert.equal((await datang('LAMA', a.kode)).status, 'lama');
  assert.equal((await datang('TANPA', a.kode)).status, 'lama');           // umur akunnya tidak terbaca
  assert.equal((await datang('A', 'zzzzzzzz')).status, 'tidak_ada');
  for (const x of ['', null, 5, 'ABCDEFGH', 'abc', 'a&select=*', { a: 1 }]) assert.equal((await datang('A', x)).status, 'tidak_sah');
  assert.equal(db.teman.length, 0);
});

test('server: bukan member aktif ditolak; tabel belum ada = unavailable; database rusak = galat', async () => {
  kosongkan();
  assert.equal((await gameAjak(null, { op: 'saya' })).status, 'no_member');
  assert.equal((await gameAjak(anggota('A', 'suspended'), { op: 'saya' })).status, 'no_member');
  assert.equal((await gameAjak(anggota('A'), { op: 'hapus' })).status, 'tidak_sah');
  db.ada = false;
  assert.equal((await saya('A')).status, 'unavailable');
  assert.equal((await datang('A', 'abcdefgh')).status, 'unavailable');
  db.ada = true; db.rusak = true;
  await assert.rejects(saya('A'), /game_ajak/);
});

test('tautan: kodenya terbaca di depan maupun di belakang tanda pagar, selain itu diabaikan', () => {
  const l = tautanAjak('https://www.talqeeh.id', 'abcd2345');
  assert.equal(l, 'https://www.talqeeh.id/?teman=abcd2345#/seribu-menara');
  assert.equal(kodeDariAlamat(l), 'abcd2345');
  assert.equal(kodeDariAlamat('https://www.talqeeh.id/#/seribu-menara?teman=abcd2345'), 'abcd2345');
  for (const x of ['https://www.talqeeh.id/#/seribu-menara', 'https://www.talqeeh.id/?teman=ABCD', 'bukan alamat']) assert.equal(kodeDariAlamat(x), '');
});

test('browser: kode disimpan 30 hari, dikirim sesudah masuk, dan dihapus begitu jawabannya pasti', async () => {
  const g = gudang(), l = tautanAjak('https://t.test', 'abcd2345');
  simpanAjakan(g, 'https://t.test/#/beranda'); assert.equal(g.isi[KUNCI_TEMAN], undefined);
  simpanAjakan(g, l, 1000); simpanAjakan(g, l, 2000);
  assert.equal(JSON.parse(g.isi[KUNCI_TEMAN]).at, 1000);                  // pindah halaman tidak memperpanjang
  assert.equal(bacaAjakan(g, 1000 + 29 * 86400e3), 'abcd2345');
  assert.equal(bacaAjakan(g, 1000 + 31 * 86400e3), '');
  simpanAjakan(g, l, Date.now() - 31 * 86400e3); g.isi = undefined;
  const h = gudang(); simpanAjakan(h, l);
  const kiriman = [];
  await kirimAjakan(h, async (b) => { kiriman.push(b); return null; });    // jaringan putus: disimpan
  await kirimAjakan(h, async () => ({ ok: false, status: 'unavailable' }));
  assert.equal(bacaAjakan(h), 'abcd2345');
  assert.deepEqual(kiriman, [{ op: 'datang', ajakan: 'abcd2345' }]);
  await kirimAjakan(h, async () => ({ ok: true, status: 'tercatat' }));
  assert.equal(bacaAjakan(h), '');
  assert.equal(await kirimAjakan(h, async () => assert.fail('tidak ada yang perlu dikirim')), null);
});

test('browser: isi penyimpanan yang rusak atau dilarang tidak membuat galat', () => {
  assert.equal(bacaAjakan(gudang({ [KUNCI_TEMAN]: '{' })), '');
  assert.equal(bacaAjakan(gudang({ [KUNCI_TEMAN]: '{"kode":"<b>","at":9e15}' })), '');
  assert.doesNotThrow(() => simpanAjakan({ getItem: () => null, setItem: () => { throw new Error('penuh'); } }, tautanAjak('https://t.test', 'abcd2345')));
});

test('jawaban untuk game: tautan hanya dikirim kalau kodenya sah', () => {
  assert.deepEqual(kabarAjak({ ok: true, kode: 'abcd2345', jumlah: 4 }, 'https://t.test'), { status: 'ok', link: 'https://t.test/?teman=abcd2345#/seribu-menara', jumlah: 4 });
  for (const r of [null, { ok: false, status: 'unavailable' }, { ok: true, kode: 'x' }]) assert.deepEqual(kabarAjak(r, 'https://t.test'), { status: 'gagal' });
});

test('halaman, server, dan migrasi memakai nama yang sama', () => {
  const baca = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(baca('api/login.js'), /action === 'game-ajak'/);
  assert.match(baca('src/game-ajak.js'), /action=game-ajak/);
  assert.match(baca('src/app.jsx'), /simpanAjakan\(window\.localStorage/);
  assert.match(baca('api/admin-members.js'), /'game_ajak_teman', 'game_ajak'/);
  const sql = baca('migrations/game_saves.sql');
  for (const s of ['game_ajak', 'game_ajak_teman']) for (const x of [`create table if not exists public.${s} (`, `alter table public.${s} enable row level security`, `revoke all on public.${s} from anon, authenticated`]) assert.ok(sql.includes(x), x);
});
