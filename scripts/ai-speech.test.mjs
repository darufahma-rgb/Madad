import test from 'node:test';
import assert from 'node:assert/strict';

process.env.OPENROUTER_API_KEY = 'sk-or-test';
process.env.SUPABASE_URL = 'https://db.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test';
const { requestSpeech, SPEECH_MODEL, SPEECH_BACKUP_MODEL, SPEECH_VOICE } = await import('../api/_lib/ai.js');

const SOAL = 'ما تعريف النحو لغةً واصطلاحًا؟';
const mp3 = () => new Response(Buffer.alloc(4000, 1), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
const fail = (status, message) => new Response(JSON.stringify({ error: { message, code: status } }), { status, headers: { 'Content-Type': 'application/json' } });

// answers: jawaban OpenRouter berurutan. Mengembalikan isi permintaan suara dan baris biaya yang dicatat.
const run = async (answers) => {
  const orig = globalThis.fetch;
  const speech = [], costs = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.endsWith('/audio/speech')) { speech.push(JSON.parse(init.body)); return answers[speech.length - 1](); }
    if (u.includes('/ai_cost_log')) costs.push(JSON.parse(init.body));
    return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const out = await requestSpeech({ text: SOAL }).catch((error) => ({ error }));
    return { out, speech, costs };
  } finally { globalThis.fetch = orig; }
};

test('model suara OpenAI yang sudah ditutup tidak dipakai lagi', () => {
  assert.doesNotMatch(SPEECH_MODEL, /^openai\//);
  assert.doesNotMatch(SPEECH_BACKUP_MODEL, /^openai\//);
  assert.notEqual(SPEECH_MODEL, SPEECH_BACKUP_MODEL);
});

test('pertanyaan Arab dikirim utuh dengan suara dan format yang didukung, biayanya dicatat per huruf', async () => {
  const { out, speech, costs } = await run([mp3]);
  assert.equal(out.mime, 'audio/mpeg');
  assert.equal(out.audio.length, 4000);
  assert.deepEqual(speech, [{ model: SPEECH_MODEL, input: SOAL, voice: SPEECH_VOICE, response_format: 'mp3' }]);
  assert.equal(costs.length, 1);
  assert.equal(costs[0].model, SPEECH_MODEL);
  assert.ok(Math.abs(costs[0].cost_usd - [...SOAL].length * 0.00004) < 1e-9);
});

test('model utama ditolak OpenRouter → model cadangan yang membacakan, dan itu yang dicatat', async () => {
  const { out, speech, costs } = await run([() => fail(400, 'Model x does not exist'), mp3]);
  assert.equal(out.mime, 'audio/mpeg');
  assert.deepEqual(speech.map(s => s.model), [SPEECH_MODEL, SPEECH_BACKUP_MODEL]);
  assert.deepEqual(costs.map(c => c.model), [SPEECH_BACKUP_MODEL]);
});

test('saldo OpenRouter habis → tidak mencoba dua kali, pesan aslinya diteruskan, tidak ada biaya', async () => {
  const { out, speech, costs } = await run([() => fail(402, 'Insufficient credits'), mp3]);
  assert.match(out.error.message, /Insufficient credits/);
  assert.equal(speech.length, 1);
  assert.equal(costs.length, 0);
});

test('kedua model gagal → galat cadangan diteruskan, tidak ada biaya', async () => {
  const { out, speech, costs } = await run([() => fail(404, 'hilang'), () => fail(500, 'rusak')]);
  assert.match(out.error.message, /rusak/);
  assert.equal(speech.length, 2);
  assert.equal(costs.length, 0);
});
