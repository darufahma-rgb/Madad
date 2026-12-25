// Materi dengan karakter yang ditolak Postgres tetap tersimpan (api/_lib/db-text.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dbText, dbJson, dbReason } from '../api/_lib/db-text.js';

test('karakter NUL dan kontrol dibuang, pindah halaman jadi baris baru', () => {
  assert.equal(dbText('ال\u0000حكم \u0001الشرعي'), 'الحكم الشرعي');
  assert.equal(dbText('hal 1\fhal 2'), 'hal 1\nhal 2');
});

test('emoji yang terpotong dibuang, emoji utuh dan harakat tetap', () => {
  assert.equal(dbText('catatan 😀'.slice(0, -1)), 'catatan ');
  assert.equal(dbText('\uDE00 catatan'), ' catatan');
  const utuh = 'الحُكْمُ الشَّرْعِيُّ\n\tbaris 😀👨‍👩‍👧 selesai\r\n';
  assert.equal(dbText(utuh), utuh);
});

test('dbJson membersihkan teks di semua tingkat dan tidak mengubah nilai lain', () => {
  const s = dbJson({ title: 'a\u0000', content: 'x😀'.slice(0, 2), kartu: [{ q: 'b\u0000?', box: 1, due: null }], ada: true });
  assert.deepEqual(JSON.parse(s), { title: 'a', content: 'x', kartu: [{ q: 'b?', box: 1, due: null }], ada: true });
  assert.doesNotMatch(s, /\\u0000|\\ud[89a-f]/i);
});

test('alasan penolakan dicatat tanpa isi materi', async () => {
  const r = new Response(JSON.stringify({ code: '22P05', message: 'unsupported Unicode escape sequence', details: 'ISI MATERI' }), { status: 400 });
  assert.equal(await dbReason(r), '400 22P05 unsupported Unicode escape sequence');
  assert.equal(await dbReason(new Response('<html>', { status: 502 })), '502');
});

test('semua penulisan materi di api/ai-partner.js memakai dbJson', () => {
  const src = readFileSync(new URL('../api/ai-partner.js', import.meta.url), 'utf8');
  const tulis = [...src.matchAll(/rest\/v1\/study_sets[^`]*`,\s*\{\s*method: '(?:POST|PATCH)'[\s\S]*?body: (\w+(?:\.\w+)?)\(/g)].map(m => m[1]);
  assert.ok(tulis.length >= 3, `ditemukan ${tulis.length}`);
  assert.deepEqual([...new Set(tulis)], ['dbJson']);
});
