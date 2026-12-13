const http = require('http');
const fs = require('fs');
const path = require('path');

const crypto = require('crypto');
// Render (dan host lain) memberi port lewat env PORT; Replit tetap 5000.
const PORT = Number(process.env.PORT) || 5000;
const API_DIR = path.join(__dirname, 'api');
// Rahasia bersama dengan proxy Cloudflare Pages. Bila di-set, /api hanya menerima permintaan dari proxy itu,
// dan IP/host asli pengunjung diambil dari header yang dipasang proxy (dipakai batas daftar per IP & link bayar).
const PROXY_SECRET = process.env.PROXY_SECRET || '';
const ROOT = path.join(__dirname, 'dist');

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.jsx': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.md': 'text/markdown',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};


const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // Mikrofon dipakai Live Caption & jawaban lisan syafawi (hanya dari situs ini sendiri).
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https:",
    "connect-src 'self' https://*.supabase.co https://api.fonnte.com",
    "frame-ancestors 'self'",
  ].join('; '),
};

// Aset statis (gambar, font) boleh di-cache lama
// File kode (html, jsx, js) JANGAN di-cache — supaya update langsung berlaku
const ASSET_EXTS = new Set(['.png','.jpg','.jpeg','.svg','.ico','.webp','.woff','.woff2','.ttf']);
const getCacheHeader = (ext) => {
  if (ASSET_EXTS.has(ext)) return 'public, max-age=31536000, immutable';
  if (ext === '.css')       return 'public, max-age=3600';
  return 'no-cache, no-store, must-revalidate'; // html, jsx, js — selalu fresh
};

const addSecurityHeaders = (res) => {
  Object.entries(SECURITY_HEADERS).forEach(([k, v]) => res.setHeader(k, v));
};

const json = (res, status, body) => {
  if (res.headersSent) { try { res.end(); } catch {} return; }
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(body));
};

const readBody = (req) => new Promise((resolve, reject) => {
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  req.on('error', reject);
});

const parseQuery = (url) => {
  const idx = url.indexOf('?');
  if (idx === -1) return {};
  return Object.fromEntries(new URLSearchParams(url.slice(idx + 1)));
};

// Semua file api/*.js otomatis jadi /api/<nama>, sama seperti di Vercel.
const API_ROUTES = new Set(
  fs.readdirSync(API_DIR).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3))
);

// Link khusus yang di Vercel di-rewrite ke /api/login (lihat vercel.json).
const PAGE_REWRITES = {
  ajak:   ['mitra-page', 's'],
  kupon:  ['kupon-page', 'k'],
  jadwal: ['jadwal-page', 'c'],
};
const rewritePageUrl = (url) => {
  const m = url.split('?')[0].match(/^\/(ajak|kupon|jadwal)\/([^/]+)\/?$/);
  if (!m) return null;
  const [action, key] = PAGE_REWRITES[m[1]];
  let value = m[2];
  try { value = decodeURIComponent(value); } catch {}
  return `/api/login?action=${action}&${key}=${encodeURIComponent(value)}`;
};

const sameSecret = (given) => {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(PROXY_SECRET);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Pengganti helper Vercel (res.status/json/send/redirect) di atas response Node asli,
// jadi streaming (res.write / flushHeaders) tetap jalan.
const enhanceRes = (res) => {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => {
    if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
    return res;
  };
  res.send = (body) => {
    if (body !== null && typeof body === 'object' && !Buffer.isBuffer(body)) return res.json(body);
    res.end(body == null ? '' : body);
    return res;
  };
  res.redirect = (a, b) => {
    const [code, location] = typeof a === 'number' ? [a, b] : [307, a];
    res.statusCode = code;
    res.setHeader('Location', location);
    res.end();
    return res;
  };
  return res;
};

const callApiHandler = async (name, req, res, rawBody) => {
  const mod = await import(`file://${path.join(API_DIR, name + '.js')}`);
  const handler = mod.default || mod;
  let parsedBody = {};
  try { parsedBody = JSON.parse(rawBody || '{}'); } catch {}
  // Body sudah dibaca; handler yang membaca req.on('data') mendapat isi yang sama.
  const wrappedReq = Object.assign(Object.create(req), {
    method: req.method, headers: req.headers, url: req.url, socket: req.socket, _rawBody: rawBody,
    body: parsedBody,
    query: parseQuery(req.url),
    on(event, cb) {
      if (event === 'data') { if (rawBody) cb(rawBody); return this; }
      if (event === 'end')  { cb();        return this; }
      return req.on(event, cb);
    },
  });
  await handler(wrappedReq, enhanceRes(res));
};

const handleApi = async (name, urlPath, req, res) => {
  if (PROXY_SECRET && urlPath !== '/api/health') {
    if (!sameSecret(req.headers['x-proxy-secret'])) { json(res, 403, { ok: false, error: 'Forbidden' }); return; }
    const clientIp = String(req.headers['x-talqeeh-client-ip'] || '').trim();
    if (clientIp) { req.headers['x-real-ip'] = clientIp; req.headers['x-forwarded-for'] = clientIp; }
    const host = String(req.headers['x-talqeeh-host'] || '').trim();
    if (host) req.headers['x-forwarded-host'] = host;
  }
  // Header proxy tidak boleh ikut ke handler (mayar-webhook meneruskan header ke URL lain).
  delete req.headers['x-proxy-secret'];
  delete req.headers['x-talqeeh-client-ip'];
  delete req.headers['x-talqeeh-host'];
  try {
    const rawBody = (req.method === 'GET' || req.method === 'HEAD') ? '' : await readBody(req);
    await callApiHandler(name, req, res, rawBody);
  } catch (err) {
    console.error(`[${name}] Error:`, err && err.message);
    json(res, 500, { ok: false, error: err && err.message });
  }
};

const server = http.createServer(async (req, res) => {
  const rewritten = rewritePageUrl(req.url);
  if (rewritten) req.url = rewritten;
  let urlPath = req.url.split('?')[0];

  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ── /api/<nama> → api/<nama>.js ───────────────────────────────────────
  const apiMatch = urlPath.match(/^\/api\/([a-z0-9-]+)(?:\.js)?\/?$/i);
  if (apiMatch && API_ROUTES.has(apiMatch[1])) {
    await handleApi(apiMatch[1], urlPath, req, res);
    return;
  }
  if (urlPath.startsWith('/api/')) {
    json(res, 404, { ok: false, error: 'Not found' });
    return;
  }

  // ── Static files (Replit; di Render & Cloudflare tampilan dilayani Cloudflare Pages) ──
  if (urlPath === '/') urlPath = '/index.html';

  const filePath = path.join(ROOT, urlPath);

  // Path traversal guard — pastikan resolved path masih di dalam ROOT/dist
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      const ext = path.extname(urlPath);
      if (!ext) {
        fs.readFile(path.join(ROOT, 'index.html'), (err2, html) => {
          if (err2) { res.writeHead(500); res.end('Server error'); return; }
          addSecurityHeaders(res);
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(html);
        });
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    addSecurityHeaders(res);
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': getCacheHeader(ext) });
    res.end(data);
  });
});

// Panggilan AI bisa lama (Vercel memberi sampai 60 detik); jangan diputus duluan oleh Node.
server.requestTimeout = 0;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Talqee server running on port ${PORT}`);
});
