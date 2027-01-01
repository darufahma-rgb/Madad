/* Jawaban JSON dari AI: ruang untuk model yang wajib berpikir, jawaban terpotong, dan token yang hanya dipotong bila berhasil. */
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.OPENROUTER_API_KEY = 'sk-or-test';
process.env.SUPABASE_URL = 'https://contoh.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
process.env.SUPABASE_SERVICE_KEY = 'uji';
const { callAIJson, requestAI } = await import('../api/_lib/ai.js');
const { withAiContext, chargeOnSuccess } = await import('../api/_lib/ai-cost.js');
const { cleanQuiz, cleanTrueFalse, listOf } = await import('../api/_lib/ai-partner/sanitize.js');

const GEMINI = 'google/gemini-3.7-flash', HAIKU = 'anthropic/claude-haiku-4.5', SONNET = 'anthropic/claude-sonnet-5';
const MODELS = { data: [
  { id: GEMINI, supported_parameters: ['max_tokens', 'reasoning', 'temperature'], reasoning: { mandatory: true, default_effort: 'medium', supported_efforts: ['high', 'medium', 'low'] } },
  { id: HAIKU, supported_parameters: ['max_tokens', 'reasoning', 'temperature'], reasoning: { mandatory: false } },
  { id: SONNET, supported_parameters: ['max_tokens', 'reasoning'], reasoning: { mandatory: false } },
] };

// Jalankan fn dengan AI tiruan. replies: teks, { text, cut } atau { text: '', cut: true } (jatah habis untuk berpikir).
const run = async (replies, fn, ctx = { code: 'T1', kind: 'generate', metered: true }) => {
  const asks = [], charges = [], logs = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), body = init.body ? JSON.parse(init.body) : null;
    if (u.includes('/api/v1/models')) return new Response(JSON.stringify(MODELS));
    if (u.includes('/chat/completions')) {
      asks.push(body);
      const r = replies[asks.length - 1];
      if (r === undefined) throw new Error('panggilan AI berlebih');
      const { text, cut = false, finish = cut ? 'length' : 'stop', native } = typeof r === 'string' ? { text: r } : r;
      return new Response(JSON.stringify({ model: body.model, choices: [{ message: { content: text }, finish_reason: finish, ...(native ? { native_finish_reason: native } : {}) }], usage: { cost: 0.01, prompt_tokens: 10, completion_tokens: 10 } }));
    }
    if (u.includes('/rpc/charge_ai_tokens')) { charges.push(body); return new Response('[{"balance":1,"granted":1}]'); }
    if (u.includes('/ai_cost_log')) { logs.push(body); return new Response('', { status: 201 }); }
    return new Response('[]');
  };
  let out, err;
  try { out = await withAiContext(ctx, fn); } catch (e) { err = e; } finally { globalThis.fetch = orig; }
  return { out, err, asks, charges, logs };
};
const ask = (extra = {}) => callAIJson({ system: 's', messages: [{ role: 'user', content: 'materi' }], maxTokens: 4000, model: GEMINI, ...extra });
const items = (n) => Array.from({ length: n }, (_, i) => ({ q: `soal ${i}`, a: 'jawab' }));
const potong = (n) => JSON.stringify(items(n)).slice(0, -1) + ',{"q":"soal yang terpot';

test('model yang wajib berpikir diberi ruang tambahan; model lain tidak berubah', async () => {
  const minta = (model, extra = {}) => run(['ok'], () => requestAI({ messages: [{ role: 'user', content: 'x' }], maxTokens: 4000, model, ...extra }));
  const g = (await minta(GEMINI)).asks[0];
  assert.equal(g.max_tokens, 4000 + 8192);
  assert.equal(g.reasoning, undefined, 'cara berpikirnya tidak diubah supaya model cadangan tetap menjawab');
  assert.equal(g.temperature, 0.3);
  assert.equal((await minta(GEMINI, { thinking: 2048 })).asks[0].max_tokens, 4000 + 8192);
  assert.equal((await minta(HAIKU)).asks[0].max_tokens, 4000);
  assert.equal((await minta(SONNET)).asks[0].max_tokens, 5000);
  const s = (await minta(SONNET, { thinking: 2048 })).asks[0];
  assert.equal(s.max_tokens, 4000 + 8192);
  assert.deepEqual(s.reasoning, { effort: 'medium', exclude: true }, 'Sonnet 5 tidak menaati jatah berpikir berupa angka');
});

test('thinking "off" pada model yang tidak menerima "minimal" memakai "low" dan tetap diberi ruang', async () => {
  const minta = async (model, thinking) => (await run(['ok'], () => requestAI({ messages: [{ role: 'user', content: 'x' }], maxTokens: 1200, model, thinking }))).asks[0];
  const g = await minta(GEMINI, 'off');
  assert.equal(g.reasoning.effort, 'low');
  assert.equal(g.max_tokens, 1200 + 8192);
  const h = await minta(HAIKU, 'off');
  assert.equal(h.reasoning.effort, 'minimal');
  assert.equal(h.max_tokens, 1200);
});

test('terpotong tapi item utuhnya cukup: dipakai tanpa memanggil AI lagi', async () => {
  const r = await run([{ text: potong(8), cut: true }], () => ask({ minItems: 5 }));
  assert.equal(r.out.length, 8);
  assert.equal(r.asks.length, 1);
  assert.equal(r.charges.length, 1);
});

test('terpotong dan itemnya terlalu sedikit: diulang dengan jatah dua kali lipat', async () => {
  const r = await run([{ text: potong(1), cut: true }, JSON.stringify(items(10))], () => ask({ minItems: 5 }));
  assert.equal(r.out.length, 10);
  assert.equal(r.asks[1].max_tokens, 8000 + 8192);
  assert.equal(r.asks[1].messages.length, r.asks[0].messages.length, 'potongan yang rusak tidak ikut dikirim');
});

test('ulangan yang terpotong lagi tetap diselamatkan (dulu: Unterminated string in JSON)', async () => {
  const r = await run([{ text: '[{"q":"terpot', cut: true }, { text: potong(7), cut: true }], () => ask({ minItems: 5 }));
  assert.equal(r.err, undefined);
  assert.equal(r.out.length, 7);
});

test('jatah habis untuk berpikir diulang, bukan langsung gagal', async () => {
  const r = await run([{ text: '', cut: true }, '{"skor":7}'], () => ask());
  assert.deepEqual(r.out, { skor: 7 });
  assert.equal(r.asks.length, 2);
});

test('dua kali gagal: pesan yang jelas, dan token tidak dipotong walau biayanya tetap tercatat', async () => {
  const r = await run([{ text: potong(1), cut: true }, { text: potong(2), cut: true }], () => ask({ minItems: 5 }));
  assert.match(r.err.message, /AI gagal membuat hasil yang valid/);
  assert.equal(r.charges.length, 0);
  assert.equal(r.logs.length, 2);
});

test('hasil yang ditolak pemeriksaan sesudah AI menjawab juga tidak dipotong', async () => {
  const r = await run(['[]'], () => chargeOnSuccess(async () => {
    const data = cleanQuiz(await ask());
    if (!data.length) throw new Error('AI gagal membuat hasil yang valid');
    return data;
  }));
  assert.ok(r.err);
  assert.equal(r.charges.length, 0);
});

test('berhasil: dipotong tepat satu kali sebesar semua panggilan di dalamnya', async () => {
  const satu = await run([JSON.stringify(items(6))], () => ask());
  const dua = await run([JSON.stringify(items(6)), JSON.stringify(items(6))], () => chargeOnSuccess(async () => { await ask(); return ask(); }));
  assert.equal(satu.charges.length, 1);
  assert.equal(satu.charges[0].p_reason, 'spend:generate');
  assert.ok(satu.charges[0].p_amount > 0);
  assert.equal(dua.charges.length, 1);
  assert.equal(dua.charges[0].p_amount, satu.charges[0].p_amount * 2);
});

test('di luar pembungkus, dan untuk akun tanpa token, perilakunya tetap', async () => {
  const biasa = await run(['halo'], () => requestAI({ messages: [{ role: 'user', content: 'x' }], model: GEMINI }));
  assert.equal(biasa.charges.length, 1);
  const tim = await run([JSON.stringify(items(6))], () => ask(), { code: 'T1', kind: 'generate', metered: false });
  assert.equal(tim.out.length, 6);
  assert.equal(tim.charges.length, 0);
});

test('daftar yang dibungkus objek tetap terbaca; yang ambigu ditolak', () => {
  const soal = { question: 'Apa?', options: ['a', 'b', 'c', 'd'], answer: 1, explanation: 'x' };
  assert.equal(cleanQuiz({ questions: [soal] }).length, 1);
  assert.equal(cleanQuiz([soal]).length, 1);
  assert.equal(cleanTrueFalse({ soal: [{ statement: 'الوضوء شرط لصحة الصلاة', answer: true }] }).length, 1);
  assert.deepEqual(listOf({ a: [soal], b: [soal] }), []);
  assert.deepEqual(listOf(null), []);
});

/* Balasan kosong tanpa sebab jatah token (soal & pola soal, 27-28 Des 2026) dan penilaian jawaban (Sonnet 5, 26 Des 2026). */
test('kosong bukan karena jatah token: diulang sekali dengan model cadangan, token dipotong sekali', async () => {
  const r = await run([{ text: '' }, JSON.stringify(items(6))], () => ask({ minItems: 5 }));
  assert.equal(r.out.length, 6);
  assert.deepEqual(r.asks.map(a => a.model), [GEMINI, HAIKU]);
  assert.equal(r.asks[1].messages.length, r.asks[0].messages.length);
  assert.equal(r.charges.length, 1);
});

test('dua kali kosong: berhenti dan token tidak dipotong', async () => {
  const r = await run([{ text: '' }, { text: '' }], () => ask());
  assert.match(r.err.message, /tidak mengembalikan hasil/);
  assert.equal(r.asks.length, 2);
  assert.equal(r.charges.length, 0);
});

test('dihentikan penyedia di tengah jawaban: model cadangan, tanpa menyertakan potongannya', async () => {
  const r = await run([{ text: potong(2), finish: 'content_filter', native: 'RECITATION' }, JSON.stringify(items(6))], () => ask({ minItems: 5 }));
  assert.equal(r.out.length, 6);
  assert.equal(r.asks[1].model, HAIKU);
  assert.equal(r.asks[1].messages.length, r.asks[0].messages.length);
});

test('Live Caption yang kosong tidak diulang', async () => {
  const r = await run([{ text: '' }], () => ask({ thinking: 'off' }));
  assert.match(r.err.message, /tidak mengembalikan hasil/);
  assert.equal(r.asks.length, 1);
});

const nilai = (extra = {}) => ask({ model: SONNET, maxTokens: 2000, thinking: 2048, minItems: Infinity, ...extra });
test('penilaian: jatah habis untuk berpikir diulang dengan berpikir singkat', async () => {
  const r = await run([{ text: '', cut: true }, '{"skor":8}'], () => nilai());
  assert.deepEqual(r.out, { skor: 8 });
  assert.deepEqual(r.asks.map(a => a.reasoning.effort), ['medium', 'low']);
  assert.ok(r.asks[0].max_tokens >= 10000);
});

test('penilaian yang terpotong tidak pernah dipakai sebagian', async () => {
  const half = { text: '{"skor":7,"sudah_benar":["a"],"kurang":["b', cut: true };
  const r = await run([half, half], () => nilai());
  assert.equal(r.out, undefined);
  assert.match(r.err.message, /JSON rusak/);
  assert.equal(r.charges.length, 0);
});

test('soal tahriri dengan jawaban Arab lengkap: jatah jawaban utuh di luar ruang berpikir, juga saat diulang', async () => {
  const r = await run([{ text: potong(1), cut: true }, JSON.stringify(items(5))], () => ask({ maxTokens: 15000, thinking: 2048, minItems: 3 }));
  assert.equal(r.out.length, 5);
  assert.deepEqual(r.asks.map(a => a.max_tokens), [15000 + 8192, 30000 + 8192]);
});

const { harakatTeks } = await import('../api/_lib/ai-partner/harakat-teks.js');
const harakat = (teks) => harakatTeks(teks, (extra) => requestAI({ messages: [{ role: 'user', content: teks + extra }], model: SONNET }).then(r => r.text));
test('harakat: yang ditolak dua kali tidak memotong token; yang berhasil dipotong sekali', async () => {
  const teks = 'الكلام هو اللفظ المركب', jadi = 'الْكَلَامُ هُوَ اللَّفْظُ الْمُرَكَّبُ', rusak = 'الْكَلَامُ هُوَ';
  const gagal = await run([rusak, rusak], () => harakat(teks), { code: 'T1', kind: 'analyze', metered: true });
  assert.equal(gagal.err, undefined);
  assert.equal(gagal.out, null);
  assert.equal(gagal.charges.length, 0);
  assert.equal(gagal.logs.length, 2, 'biaya AI-nya tetap tercatat');
  const ulang = await run([rusak, jadi], () => harakat(teks), { code: 'T1', kind: 'analyze', metered: true });
  assert.equal(ulang.out, jadi);
  assert.equal(ulang.charges.length, 1);
  assert.match(ulang.asks[1].messages.at(-1).content, /ditolak/);
});
