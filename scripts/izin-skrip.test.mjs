// Daftar skrip yang boleh jalan (scripts/izin-skrip.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { aturanSkrip, pasangIzin, SKRIP_LUAR } from './izin-skrip.mjs';
import { PRINT_SCRIPT } from '../src/talkhis-doc.js';
import { CETAK_SEGERA } from '../src/cetak-segera.js';

const akar = new URL('../', import.meta.url);
const index = fs.readFileSync(new URL('index.html', akar), 'utf8');
const sidik = (s) => `'sha256-${createHash('sha256').update(s.replace(/\r\n/g, '\n')).digest('base64')}'`;
const isi = (s) => s.match(/<script>([\s\S]*)<\/script>/)[1];
const berkas = fs.readdirSync(new URL('src/', akar), { recursive: true }).map(f => String(f).replace(/\\/g, '/')).filter(f => /\.(js|jsx)$/.test(f))
  .map(f => [f, fs.readFileSync(new URL('src/' + f, akar), 'utf8')]);

test('skrip sebaris umum dan eval ditolak, skrip milik sendiri terdaftar lewat sidiknya', () => {
  const a = aturanSkrip(index);
  assert.doesNotMatch(a, /unsafe-inline|unsafe-eval|unsafe-hashes|\shttps:\s|\*/);
  for (const s of [PRINT_SCRIPT, CETAK_SEGERA]) assert.ok(a.includes(sidik(isi(s))));
  const html = '<meta charset="UTF-8" /><script>satu()</script><script type="module" src="/x.js"></script>';
  assert.ok(aturanSkrip(html).includes(sidik('satu()')));
  assert.equal(aturanSkrip(html.replace('satu()', 'a\r\nb')), aturanSkrip(html.replace('satu()', 'a\nb')), 'CRLF dan LF sama');
});

test('aturan dipasang sebelum skrip pertama', () => {
  const h = pasangIzin(index);
  assert.ok(h.indexOf('Content-Security-Policy') > 0 && h.indexOf('Content-Security-Policy') < h.indexOf('<script'));
  assert.throws(() => pasangIzin('<html></html>'));
});

test('tidak ada atribut on…="" di HTML: browser akan menolaknya', () => {
  assert.doesNotMatch(index, /<[a-z][^>]*\son[a-z]+=/i);
  for (const [f, s] of berkas) assert.doesNotMatch(s, /<[a-z][^>{]*\son(?:load|error|click)=["']/, f);
});

test('skrip luar dan skrip jendela cetak hanya yang terdaftar', () => {
  for (const [f, s] of berkas) {
    for (const [, u] of s.matchAll(/(https:\/\/[^'"`\s]+\.js)\b(?!\/)/g)) assert.ok(SKRIP_LUAR.some(x => u.startsWith(x)), `${f}: ${u}`);
    if (!['talkhis-doc.js', 'cetak-segera.js'].includes(f)) assert.doesNotMatch(s, /[`>]\s*<script>/, f);
  }
  assert.match(berkas.find(([f]) => f === 'file-extract.jsx')[1], /PDFJS_BASE = 'https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/3\.11\.174'/);
});
