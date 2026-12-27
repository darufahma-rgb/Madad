/* Talqeeh — service worker PWA.
   - Halaman: network-first (selalu versi terbaru), fallback ke index.html tersimpan saat offline.
   - JS/CSS hasil build (nama ber-hash): cache-first, isinya tidak pernah berubah.
   - Gambar & font: stale-while-revalidate.
   - /api, Supabase, dan domain lain di luar font: tidak disentuh (selalu langsung ke jaringan). */

const VERSION = 'v1';
const SHELL_CACHE = `talqeeh-shell-${VERSION}`;
const ASSET_CACHE = `talqeeh-assets-${VERSION}`;
const SHELL_URLS = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/assets/talqeeh-logo.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const ASSET_LIMIT = 180; // kode situs terbagi per halaman (±70 berkas), sisanya gambar dan font

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [SHELL_CACHE, ASSET_CACHE];
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('talqeeh-') && !keep.includes(n)).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

const isHashedBuildAsset = (url) => /\/assets\/.+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(url.pathname);
const isStaticFile = (url) => /\.(png|jpe?g|webp|svg|gif|ico|woff2?|ttf|webmanifest)$/.test(url.pathname);

const trimCache = async (name, limit) => {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length > limit) await Promise.all(keys.slice(0, keys.length - limit).map(k => cache.delete(k)));
};

/* Cache hanya pelengkap: penyimpanan browser bisa penuh atau rusak, dan itu tidak boleh menggagalkan jawaban yang sudah
   diterima dari jaringan (dulu gambar dan font ikut hilang). */
const readCache = (key) => caches.match(key).catch(() => undefined);
const saveCache = async (name, key, res, limit) => {
  try {
    const cache = await caches.open(name);
    await cache.put(key, res);
    if (limit) await trimCache(name, limit);
  } catch { /* tetap jalan tanpa cache */ }
};

const networkFirstPage = async (request) => {
  try {
    const res = await fetch(request);
    if (res.ok) saveCache(SHELL_CACHE, '/', res.clone());
    return res;
  } catch {
    const cached = await readCache('/');
    return cached || new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Talqeeh — Offline</title>' +
      '<body style="background:#0c0c0c;color:#ededed;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;padding:24px">' +
      '<div><h1 style="font-size:20px">Kamu sedang offline</h1><p style="color:#9a9a9a">Sambungkan internet lalu buka Talqeeh lagi.</p></div></body>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
};

/* File build yang tidak ada dijawab server dengan index.html berstatus 200 (rewrite di vercel.json). Jawaban itu jangan
   disimpan sebagai JS/CSS, dan yang terlanjur tersimpan diabaikan; kalau tidak, layar tetap kosong walau dimuat ulang. */
const isHtml = (res) => /text\/html/i.test(res.headers.get('content-type') || '');

const cacheFirst = async (request) => {
  const cached = await readCache(request);
  if (cached && !isHtml(cached)) return cached;
  let res = await fetch(request);
  // Bisa jadi HTML itu datang dari simpanan browser sendiri (max-age sehari), jadi minta sekali lagi langsung ke server.
  if (isHtml(res)) res = await fetch(request.url, { cache: 'reload' });
  if (res.ok && !isHtml(res)) saveCache(ASSET_CACHE, request, res.clone(), ASSET_LIMIT);
  return res;
};

const staleWhileRevalidate = async (request, event) => {
  const cached = await readCache(request);
  let saved;
  const refresh = fetch(request).then(res => {
    if (res.ok || res.type === 'opaque') saved = saveCache(ASSET_CACHE, request, res.clone(), ASSET_LIMIT);
    return res;
  });
  event.waitUntil(refresh.then(() => saved).catch(() => {}));
  return cached || refresh;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/')) return;
    // Game di iframe juga berstatus 'navigate'. Tanpa ini file 11 MB-nya tersimpan sebagai halaman offline Talqeeh.
    if (url.pathname.startsWith('/permainan/')) return;
    if (request.mode === 'navigate') { event.respondWith(networkFirstPage(request)); return; }
    if (isHashedBuildAsset(url)) { event.respondWith(cacheFirst(request)); return; }
    if (isStaticFile(url)) { event.respondWith(staleWhileRevalidate(request, event)); return; }
    return;
  }

  if (FONT_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(request, event));
});
