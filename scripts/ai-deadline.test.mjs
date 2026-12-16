import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withAiDeadline, aiTimeLeft, requestAI, friendlyAiError, AI_PARTNER_DEADLINE_MS } from '../api/_lib/ai.js';

process.env.OPENROUTER_API_KEY = 'test-only';

// fetch tiruan yang baru menjawab setelah sinyal dibatalkan (atau tidak pernah), seperti model yang macet.
// Permintaan lain (daftar model, pencatatan biaya) langsung dijawab kosong.
const hangingFetch = (t) => t.mock.method(globalThis, 'fetch', (url, init = {}) => {
  if (!String(url).includes('/chat/completions')) return Promise.resolve(new Response('{"data":[]}'));
  return new Promise((_, reject) => { init.signal?.addEventListener('abort', () => reject(init.signal.reason)); });
});
const chatCalls = (f) => f.mock.calls.filter(c => String(c.arguments[0]).includes('/chat/completions')).length;

test('batas AI Partner mengikuti maxDuration di vercel.json (berhenti sendiri 5–15 dtk sebelumnya)', () => {
  const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const max = cfg.functions['api/ai-partner.js'].maxDuration * 1000;
  const gap = max - AI_PARTNER_DEADLINE_MS;
  assert.ok(gap >= 5000 && gap <= 15000, `selisih ${gap} ms`);
  // Soal Arena Imtihan & kuis berpikir butuh lebih dari 60 dtk; jangan turun lagi ke batas paket Hobby.
  assert.ok(AI_PARTNER_DEADLINE_MS > 120000);
});

test('tanpa pembungkus: tidak ada batas tambahan', () => {
  assert.equal(aiTimeLeft(), Infinity);
});

test('panggilan AI dihentikan sendiri sebelum batas fungsi, dengan pesan yang jelas', async t => {
  hangingFetch(t);
  const started = Date.now();
  await assert.rejects(
    withAiDeadline(4300, () => requestAI({ messages: [{ role: 'user', content: 'x' }] })),
    /AI terlalu lama merespons/,
  );
  const took = Date.now() - started;
  assert.ok(took >= 4000 && took < 6000, `berhenti setelah ${took} ms`);
  assert.match(friendlyAiError(new Error('AI terlalu lama merespons')), /terlalu lama/);
});

test('sisa waktu terlalu sedikit: panggilan baru tidak dimulai', async t => {
  const f = hangingFetch(t);
  await assert.rejects(withAiDeadline(1000, () => requestAI({ messages: [] })), /AI terlalu lama/);
  assert.equal(chatCalls(f), 0);
});

test('batas yang diminta pemanggil tetap dipakai kalau lebih pendek', async t => {
  hangingFetch(t);
  const started = Date.now();
  await assert.rejects(withAiDeadline(54000, () => requestAI({ messages: [], timeLimitMs: 300 })), /AI terlalu lama/);
  assert.ok(Date.now() - started < 2000);
});

test('deadline tiap permintaan terpisah (permintaan serentak tidak saling mengganggu)', async () => {
  const [a, b] = await Promise.all([
    withAiDeadline(50000, async () => { await new Promise(r => setTimeout(r, 20)); return aiTimeLeft(); }),
    withAiDeadline(10000, async () => aiTimeLeft()),
  ]);
  assert.ok(a > 40000 && b <= 10000);
});

