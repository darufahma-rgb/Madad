/* Cloudflare Pages Functions: teruskan /api/* dan link /ajak, /kupon, /jadwal ke server API di Render.
   Env di Cloudflare Pages:
   - API_ORIGIN   alamat Render, misalnya https://talqeeh-api.onrender.com (tanpa / di akhir)
   - PROXY_SECRET sama persis dengan PROXY_SECRET di Render
   Body dan respons diteruskan sebagai stream, jadi jawaban AI yang mengalir (NDJSON) tetap jalan. */

const STRIP = ['host', 'x-proxy-secret', 'x-talqeeh-client-ip', 'x-talqeeh-host'];

export async function proxyToApi({ request, env }) {
  const origin = String(env.API_ORIGIN || '').replace(/\/+$/, '');
  if (!/^https:\/\//.test(origin)) {
    return new Response(JSON.stringify({ ok: false, error: 'API_ORIGIN belum di-set' }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  STRIP.forEach((h) => headers.delete(h));
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers.set('x-talqeeh-client-ip', ip);
  headers.set('x-talqeeh-host', url.host);
  if (env.PROXY_SECRET) headers.set('x-proxy-secret', env.PROXY_SECRET);

  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
    init.duplex = 'half'; // body dikirim sebagai stream
  }
  return fetch(origin + url.pathname + url.search, init);
}
