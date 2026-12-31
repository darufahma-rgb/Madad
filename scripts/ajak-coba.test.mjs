/* Tautan /ajak/<kode>: peserta Piala membuka halaman coba gratis tanpa menyebut harga; mitra biasa tetap ke halaman Gabung
   dengan harga khususnya. Memakai handler asli (api/login.js) dengan Supabase tiruan. */
import './jam-lama.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
process.env.SUPABASE_URL = 'https://db.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
const { default: handler } = await import('../api/login.js');

const buka = async (t, slug) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const u = String(url);
    const rows = u.includes('/affiliates?') && u.includes(`slug=eq.${slug}`) ? [{ slug, name: 'Dwi', status: 'approved', member_code: 'MSR-X', buyer_discount: 54000 }] : [];
    return new Response(JSON.stringify(rows), { status: 200 });
  });
  let html = '';
  const res = { setHeader() {}, status() { return this; }, send(v) { html = v; return this; }, json(v) { html = JSON.stringify(v); return this; }, end() {} };
  await handler({ method: 'GET', query: { action: 'mitra-page', s: slug }, headers: { host: 'localhost' } }, res);
  return html;
};

test('tautan peserta Piala → halaman coba, pratinjau tanpa harga', async t => {
  const html = await buka(t, 'kpmjb-3');
  assert.match(html, /location\.replace\("\/#\/mulai\?ref=kpmjb-3"\)/);
  assert.match(html, /<title>Coba Talqeeh gratis, 1 menit\. Undangan dari Dwi<\/title>/);
  assert.doesNotMatch(html, /Rp\s?\d/);
  assert.match(html, /og-coba\.jpg/);
  assert.ok(existsSync('public/assets/og-coba.jpg'));
});

test('tautan mitra biasa tidak berubah', async t => {
  const html = await buka(t, 'tiara-sabilah');
  assert.match(html, /location\.replace\("\/#\/gabung\?ref=tiara-sabilah"\)/);
  assert.match(html, /Rp145\.000/);
});

test('penjaga rute: hanya tautan peserta yang membuka /mulai tanpa akun', () => {
  const app = readFileSync('src/app.jsx', 'utf8');
  assert.match(app, /guestTrial = path\.split\("\?"\)\[0\] === "\/mulai" && pesertaPiala\(/);
  assert.match(app, /isMemberRoute && !session && !guestTrial/);
});
