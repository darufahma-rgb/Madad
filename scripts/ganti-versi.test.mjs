// Pengaman saat situs ganti versi: public/sw.js tidak menyimpan HTML sebagai JS, index.html memuat ulang paling banyak sekali.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ORIGIN = 'https://talqeeh.id';
const ASET = `${ORIGIN}/assets/index-ABCDEFGH.js`;

const pasangSw = (jawab) => {
  const isi = new Map(), on = {};
  const kunci = (r) => (typeof r === 'string' ? r : r.url);
  const cache = {
    match: async (r) => isi.get(kunci(r))?.clone(),
    put: async (r, res) => { isi.set(kunci(r), res); },
    keys: async () => [...isi.keys()],
    delete: async (r) => isi.delete(kunci(r)),
  };
  let jaringan = 0;
  vm.runInNewContext(fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), {
    self: { location: { origin: ORIGIN }, addEventListener: (n, f) => { on[n] = f; }, skipWaiting() {}, clients: {} },
    caches: { open: async () => cache, match: cache.match, keys: async () => [] },
    fetch: async (r, o) => { jaringan++; return jawab(r, o); },
    URL, Response,
  });
  const minta = async () => {
    let p;
    on.fetch({ request: { method: 'GET', url: ASET, mode: 'cors' }, respondWith: (x) => { p = x; }, waitUntil() {} });
    const out = await (await p).text();
    await new Promise(r => setImmediate(r));
    return out;
  };
  return { isi, minta, jaringan: () => jaringan };
};
const html = () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
const js = () => new Response('kode()', { headers: { 'content-type': 'application/javascript; charset=utf-8' } });

test('service worker: HTML tidak disimpan sebagai file build, JS asli disimpan', async () => {
  let ada = false;
  const sw = pasangSw(() => (ada ? js() : html()));
  await sw.minta();
  assert.equal(sw.isi.size, 0);
  ada = true;
  assert.equal(await sw.minta(), 'kode()');
  assert.equal(await sw.minta(), 'kode()');
  assert.equal(sw.jaringan(), 3, 'HTML ditanyakan sekali lagi, dan permintaan ketiga dari simpanan');
});

test('service worker: HTML yang terlanjur tersimpan diabaikan lalu diganti', async () => {
  const sw = pasangSw(js);
  sw.isi.set(ASET, html());
  assert.equal(await sw.minta(), 'kode()');
  assert.match(sw.isi.get(ASET).headers.get('content-type'), /javascript/);
});

const pasangHalaman = ({ onLine = true, simpanan = {} } = {}) => {
  const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const skrip = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('talqeeh_muat_ulang'));
  let gagal, ulang = 0; const segar = [];
  vm.runInNewContext(skrip, {
    window: { addEventListener: (n, f, capture) => { assert.equal(n, 'error'); assert.equal(capture, true); gagal = f; } },
    location: { origin: ORIGIN, reload: () => { ulang++; } }, navigator: { onLine },
    sessionStorage: { getItem: k => simpanan[k] ?? null, setItem: (k, v) => { simpanan[k] = v; } },
    setTimeout: (f) => f(), fetch: (url, o) => { segar.push([url, o.cache]); return { then: (f) => f() }; }, Date, Number, String,
  });
  return { gagal: (target) => gagal({ target }), ulang: () => ulang, simpanan, segar };
};
const skripAset = { tagName: 'SCRIPT', src: ASET };

test('index.html: file build gagal → muat ulang sekali, tidak berputar', () => {
  const a = pasangHalaman();
  a.gagal(skripAset); a.gagal(skripAset);
  assert.equal(a.ulang(), 1); assert.deepEqual(a.segar, [[ASET, 'reload']], 'simpanan browser diganti dulu');
  const b = pasangHalaman({ simpanan: a.simpanan });   // halaman sesudah dimuat ulang, masih gagal
  b.gagal(skripAset);
  assert.equal(b.ulang(), 0);
  const c = pasangHalaman({ simpanan: { talqeeh_muat_ulang: String(Date.now() - 11 * 60 * 1000) } });
  c.gagal({ tagName: 'LINK', rel: 'stylesheet', href: `${ORIGIN}/assets/index-ABCDEFGH.css` });
  assert.equal(c.ulang(), 1);
});

test('index.html: galat lain dan saat offline tidak memicu muat ulang', () => {
  const a = pasangHalaman();
  a.gagal({ tagName: 'IMG', src: `${ORIGIN}/assets/talqeeh-logo.png` });
  a.gagal({ tagName: 'LINK', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2' });
  a.gagal({ tagName: 'SCRIPT', src: 'https://contoh.com/assets/x.js' });
  a.gagal({});            // galat JavaScript biasa: target = window
  assert.equal(a.ulang(), 0);
  const b = pasangHalaman({ onLine: false });
  b.gagal(skripAset);
  assert.equal(b.ulang(), 0);
});

test('index.html: simpanan browser yang isinya HTML diambil ulang, yang lain dibiarkan', async () => {
  const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const skrip = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('talqeeh_muat_ulang'));
  const window = { addEventListener() {} }, minta = [], nama = [ASET, ASET, `${ORIGIN}/assets/style-ABCDEFGH.css`, `${ORIGIN}/assets/talqeeh-logo.png`, 'https://contoh.com/assets/x.js'];
  vm.runInNewContext(skrip, {
    window, location: { origin: ORIGIN }, performance: { getEntriesByType: () => nama.map(name => ({ name })) }, Promise,
    fetch: async (n, o) => { minta.push([n.split('/').pop(), o.cache].join(' ')); return n === ASET ? html() : js(); },
  });
  await window.segarkanBerkas();
  assert.deepEqual(minta.sort(), ['index-ABCDEFGH.js force-cache', 'index-ABCDEFGH.js reload', 'style-ABCDEFGH.css force-cache']);
});

test('service worker: HTML dari simpanan browser diganti dengan file asli dari server', async () => {
  const sw = pasangSw((r, o) => (o?.cache === 'reload' ? js() : html()));
  assert.equal(await sw.minta(), 'kode()'); assert.equal(sw.isi.size, 1);
});
