/* Catatan aktivitas yang dulu ditolak database (Mode Imtihan, video tutorial, kupon grup, ...) dan waktu masuk terakhir. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SEBAGAI_VISIT, dariTabel, keTabel } from '../api/_lib/funnel-simpan.js';

const izinTabel = () => {
  const sql = fs.readFileSync(new URL('../migrations/funnel_starter.sql', import.meta.url), 'utf8');
  return [...sql.match(/check \(event in \(([^)]*)\)/)[1].matchAll(/'([a-z_]+)'/g)].map(m => m[1]);
};

test('yang disimpan selalu diterima tabel, dan dibaca kembali dengan nama aslinya', () => {
  const izin = izinTabel();
  for (const event of SEBAGAI_VISIT) {
    assert.ok(!izin.includes(event), `${event} sudah diterima tabel, tidak perlu disamarkan`);
    for (const detail of ['', 'view', 'bank_talkhis_grupwa']) {
      const row = keTabel(event, detail);
      assert.ok(izin.includes(row.event));
      const balik = dariTabel({ ...row, visitor: 'v' });
      assert.deepEqual([balik.event, balik.detail, balik.visitor], [event, detail, 'v']);
    }
  }
  assert.deepEqual(keTabel('paywall', 'irab'), { event: 'paywall', detail: 'irab' });
  for (const row of [{ event: 'visit', detail: 'bank_talkhis' }, { event: 'visit', detail: '' }, { event: 'arena', detail: 'play' }]) assert.equal(dariTabel(row), row);
});

test('semua event yang dikirim halaman dikenal server', () => {
  const login = fs.readFileSync(new URL('../api/login.js', import.meta.url), 'utf8');
  const kenal = new Set([...[...login.match(/const FUNNEL_EVENTS = \[([^\]]*)\]/)[1].matchAll(/'([a-z_]+)'/g)].map(m => m[1]), ...SEBAGAI_VISIT]);
  const buka = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => (d.isDirectory() ? buka(new URL(`${d.name}/`, dir)) : /\.jsx?$/.test(d.name) ? [new URL(d.name, dir)] : []));
  const dikirim = new Set(buka(new URL('../src/', import.meta.url)).flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/logFunnel(?:\?\.)?\('([a-z_]+)'/g)].map(m => m[1])));
  assert.ok(dikirim.size > 10);
  assert.deepEqual([...dikirim].filter(e => !kenal.has(e)), []);
  assert.deepEqual([...kenal].filter(e => !SEBAGAI_VISIT.includes(e)).filter(e => !izinTabel().includes(e)), [], 'sisanya harus diterima tabel');
});

test('server menyimpan Mode Imtihan sebagai visit, dan waktu masuk selesai dicatat sebelum menjawab', async () => {
  const asli = globalThis.fetch, lama = [process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY], kiriman = [];
  process.env.SUPABASE_URL = 'https://tiruan.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'tiruan';
  const member = { code: 'MSR-UJI', name: 'Uji', email: 'uji@x.test', status: 'active', auth_user_id: 'u1', tier: 'library' };
  let dicatat = false, mati = false;
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (url.includes('/auth/v1/user')) return Response.json({ id: 'u1', email: 'uji@x.test', user_metadata: {} });
    if (o.method === 'PATCH' && String(o.body).includes('last_login')) { await new Promise(r => setTimeout(r, 40)); if (mati) throw new TypeError('fetch failed'); dicatat = true; return new Response(null, { status: 204 }); }
    if (url.includes('funnel_events')) { kiriman.push(JSON.parse(o.body)); return new Response('', { status: 201 }); }
    return Response.json([member]);
  };
  try {
    const { default: handler } = await import('../api/login.js');
    const panggil = async (action, body, headers = {}) => {
      const res = { statusCode: 200, setHeader() {}, status(s) { this.statusCode = s; return this; }, json(d) { this.isi = d; this.saat = dicatat; return this; }, end() { return this; } };
      await handler({ method: 'POST', query: { action }, url: `/api/login?action=${action}`, headers: { 'x-forwarded-for': '10.1.0.1', ...headers }, body }, res);
      return res;
    };
    assert.equal((await panggil('track', { event: 'imtihan', detail: 'plan', visitor: 'abcdefghijkl1234' })).statusCode, 200);
    assert.deepEqual([kiriman[0][0].event, kiriman[0][0].detail], ['visit', 'imtihan__plan']);
    assert.equal((await panggil('track', { event: 'ngawur', detail: '', visitor: 'abcdefghijkl1234' })).statusCode, 400);
    const masuk = await panggil('session', {}, { authorization: 'Bearer uji' });
    assert.deepEqual([masuk.isi.ok, masuk.saat], [true, true]);
    mati = true;
    assert.equal((await panggil('session', {}, { authorization: 'Bearer uji' })).isi.ok, true, 'gagal mencatat tidak menggagalkan masuk');
  } finally {
    globalThis.fetch = asli;
    ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].forEach((k, i) => { if (lama[i] === undefined) delete process.env[k]; else process.env[k] = lama[i]; });
  }
});
