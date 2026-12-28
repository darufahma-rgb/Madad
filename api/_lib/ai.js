import { AsyncLocalStorage } from 'node:async_hooks';
import { recordAiCost, answerLangNote } from './ai-cost.js';

// Sonnet 5: lebih baru dan lebih murah dari Sonnet 4.6 di OpenRouter ($2/$10 vs $3/$15 per 1 juta token).
const DEFAULT_MODEL = 'anthropic/claude-sonnet-5';
/* Transkripsi audio butuh model yang menerima input audio. Gemini 2.5 Flash dihentikan OpenRouter (Des 2026);
   Gemini 3.1 Flash-Lite paling teliti mendengar Arab di benchmark Live Caption (salah dengar 0,9%) dan murah. */
const DEFAULT_TRANSCRIBE_MODEL = 'google/gemini-3.1-flash-lite';
// Cadangan untuk permintaan berisi audio: harus model yang juga bisa mendengar.
const AUDIO_FALLBACK = 'google/gemini-3.7-flash';
const AUDIO_FALLBACK_2 = 'google/gemini-3.1-flash-lite';

// Env Vercel yang masih menunjuk model yang sudah dihentikan (Gemini 2.5 dst.) diabaikan.
const liveEnv = (v) => (v && !/^google\/gemini-(1\.|2\.0|2\.5)/i.test(v.trim()) ? v.trim() : '');
export const transcribeModel = () => liveEnv(process.env.AI_TRANSCRIBE_MODEL) || DEFAULT_TRANSCRIBE_MODEL;
export const activeModel = () => liveEnv(process.env.AI_PARTNER_MODEL) || DEFAULT_MODEL;

/* Cadangan otomatis bila model pilihan gagal di OpenRouter (model mati, ditolak, kehabisan kapasitas), dari vendor
   lain dan di kelas harga yang sama. Dulu semua tugas jatuh ke Sonnet 4.6 ($3/$15 per 1 juta token): ringkasan
   materi panjang (±57rb token) yang biasanya di Gemini Flash jadi ±10× lebih mahal tanpa ketahuan.
   - Claude Sonnet/Opus (i'rab, penilaian) → Sonnet 4.6: ketelitian tetap diutamakan, inputnya pendek.
   - Model hemat (Gemini, dll.) → Haiku 4.5; Haiku sendiri → Gemini 3.7 Flash. */
const PREMIUM_FALLBACK = 'anthropic/claude-sonnet-4.6';
const ECONOMY_FALLBACK = 'anthropic/claude-haiku-4.5';
const sameModel = (a, b) => String(a).replace(/(\d)-(\d)/g, '$1.$2') === String(b).replace(/(\d)-(\d)/g, '$1.$2');
export const fallbackFor = (modelId) => {
  const id = String(modelId || '');
  if (/^anthropic\/claude-(sonnet|opus|fable)/.test(id)) return sameModel(id, PREMIUM_FALLBACK) ? ECONOMY_FALLBACK : PREMIUM_FALLBACK;
  if (/^anthropic\/claude-haiku/.test(id)) return 'google/gemini-3.7-flash';
  return ECONOMY_FALLBACK;
};

/* Sebagian model baru (mis. Claude Sonnet 5, GPT-5) menolak parameter `temperature`. Daftar parameter yang
   diterima tiap model dibaca dari OpenRouter (disimpan 6 jam); kalau gagal dibaca, pakai daftar cadangan. */
const NO_TEMPERATURE_FALLBACK = /^(anthropic\/claude-(sonnet-5|fable|opus-4[.-]7)|openai\/gpt-5)/;
let paramCache = { at: 0, map: null };
const modelParams = async () => {
  if (paramCache.map && Date.now() - paramCache.at < 6 * 3600 * 1000) return paramCache.map;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const r = await fetch('https://openrouter.ai/api/v1/models', { signal: controller.signal });
    clearTimeout(timer);
    const list = (await r.json())?.data || [];
    const map = {};
    for (const m of list) if (m?.id && Array.isArray(m.supported_parameters)) map[m.id] = m.supported_parameters;
    if (Object.keys(map).length) paramCache = { at: Date.now(), map };
  } catch {}
  return paramCache.map || {};
};
// OpenRouter menerima "claude-sonnet-4-6" maupun "claude-sonnet-4.6"; daftarnya memakai titik.
const paramsOf = async (modelId) => {
  const map = await modelParams();
  return map[modelId] || map[String(modelId).replace(/(\d)-(\d)/g, '$1.$2')] || null;
};
export const acceptsTemperature = async (modelId) => {
  const params = await paramsOf(modelId);
  return params ? params.includes('temperature') : !NO_TEMPERATURE_FALLBACK.test(modelId);
};
// Model yang "berpikir" dulu secara bawaan (mis. Sonnet 5): tidak menerima temperature tapi menerima reasoning.
// Token berpikir memakai jatah max_tokens, jadi jawabannya bisa kosong/terpotong kalau jatahnya pas-pasan.
const isReasoningModel = async (modelId) => {
  const params = await paramsOf(modelId);
  return params ? !params.includes('temperature') && params.includes('reasoning') : NO_TEMPERATURE_FALLBACK.test(modelId);
};

// Isi permintaan OpenRouter: temperature hanya untuk model yang menerimanya, plus model cadangan
// (kecuali input audio — model cadangan tidak bisa mendengar).
// thinking: jatah token berpikir untuk tugas yang butuh pengecekan (kunci kuis, i'rab, penilaian tahriri).
// Gemini 2.5 Flash: bawaannya dimatikan, diaktifkan dengan jatah ini. Model berpikir (Sonnet 5): jatah tetap
// menggantikan effort "low". Jatahnya ditambahkan ke max_tokens supaya jawaban tetap utuh, dan sengaja berupa
// angka (bukan effort bebas) supaya waktu respons tetap di bawah batas 60 detik Vercel.
/* thinking: 'off' = jawab secepat mungkin tanpa berpikir dulu (Live Caption: tiap detik terasa). Model yang menerima
   parameter reasoning diberi effort "minimal"; Gemini 2.5 Flash dimatikan berpikirnya seperti bawaan di bawah.
   thinking: 'low' = berpikir singkat (effort "low") — talkhisan kuliah: menyusun ulang transkrip panjang. */
const buildBody = async ({ modelId, maxTokens, temperature, messages, stream, thinking = 0 }) => {
  const hasAudio = messages.some(m => Array.isArray(m.content) && m.content.some(p => p?.type === 'input_audio'));
  // Audio: cadangannya model Gemini lain yang juga bisa mendengar (model teks biasa tidak bisa).
  const backup = hasAudio ? (sameModel(modelId, AUDIO_FALLBACK) ? AUDIO_FALLBACK_2 : AUDIO_FALLBACK) : fallbackFor(modelId);
  const fallback = !sameModel(modelId, backup);
  const reasoning = await isReasoningModel(modelId);
  // Gemini 2.5 Flash berpikir secara bawaan (dan tetap menerima temperature): matikan supaya jatah token
  // dipakai untuk jawaban. Kalau ditolak, model cadangan tetap menjawab.
  const gemini = /^google\/gemini-2\.5-flash(?!-lite)/.test(modelId);
  const geminiThinking = gemini && thinking > 0;
  if ((thinking === 'off' || thinking === 'low') && !gemini) {
    const params = await paramsOf(modelId);
    const canReason = params ? params.includes('reasoning') : reasoning;
    return {
      model: modelId,
      ...(fallback ? { models: [modelId, backup] } : {}),
      // Berpikir singkat tetap memakai jatah max_tokens: beri ruang tambahan supaya jawabannya tidak terpotong.
      max_tokens: thinking === 'low' && canReason ? maxTokens + 2048 : maxTokens,
      ...(canReason ? { reasoning: { effort: thinking === 'low' ? 'low' : 'minimal', exclude: true } } : {}),
      ...((await acceptsTemperature(modelId)) ? { temperature } : {}),
      ...(stream ? { stream: true } : {}),
      usage: { include: true },
      messages,
    };
  }
  return {
    model: modelId,
    ...(fallback ? { models: [modelId, backup] } : {}),
    // Model berpikir: berpikir singkat saja (hemat & cepat), jatah token ditambah supaya jawabannya tetap utuh,
    // dan teks berpikirnya tidak dikirim balik.
    max_tokens: reasoning && thinking > 0 ? maxTokens + thinking
      : reasoning ? Math.ceil(maxTokens * 1.25)
      : geminiThinking ? maxTokens + thinking : maxTokens,
    ...(reasoning ? { reasoning: thinking > 0 ? { max_tokens: thinking, exclude: true } : { effort: 'low', exclude: true } } : {}),
    ...(gemini ? { reasoning: geminiThinking ? { max_tokens: thinking, exclude: true } : { enabled: false } } : {}),
    // Gemini yang sedang berpikir: temperature tidak dikirim (Claude cadangan menolak temperature bersama mode berpikir).
    ...(!geminiThinking && (await acceptsTemperature(modelId)) ? { temperature } : {}),
    ...(stream ? { stream: true } : {}),
    // Biaya pasti (USD) & jumlah token ikut dikirim balik di respons → dicatat per pemakai (lihat ai-cost.js).
    usage: { include: true },
    messages,
  };
};

// Pesan untuk pengguna dari error OpenRouter. Detail teknis singkat ikut dikirim (field `detail`, tidak
// ditampilkan) supaya penyebabnya terlihat di DevTools tanpa membuka log server — isinya pesan OpenRouter,
// bukan kunci API.
/* Batas waktu satu permintaan API. Vercel mematikan fungsi di batas maxDuration (vercel.json); kalau itu terjadi,
   browser menerima halaman error dan pengguna hanya melihat "Server sedang bermasalah". Handler membungkus kerjanya
   dengan withAiDeadline(), lalu setiap panggilan AI (biasa maupun bertahap) dihentikan sendiri sebelum batas itu dan
   pengguna mendapat pesan "AI terlalu lama merespons". Panggilan tanpa pembungkus tetap seperti dulu. */
const deadlineStore = new AsyncLocalStorage();
/* Batas fungsi /api/ai-partner di vercel.json: 300 dtk (paket Pro; dulu 60 dtk di Hobby). Soal Arena Imtihan
   (±22–26 soal + intisari) dan kuis/soal tahriri dengan jatah berpikir sering butuh 60–120 dtk, jadi batas 60 dtk
   membuatnya gagal "AI terlalu lama" (log Vercel 15–16 Des 2026). Panggilan AI dihentikan sendiri 10 dtk sebelum
   batas fungsi. Ubah keduanya bersamaan (dicek scripts/ai-deadline.test.mjs). */
export const AI_PARTNER_DEADLINE_MS = 290000;
export const withAiDeadline = (ms, fn) => deadlineStore.run({ until: Date.now() + ms }, fn);
const AI_MIN_MS = 4000;   // sisa waktu lebih kecil dari ini: jangan mulai panggilan baru
export const aiTimeLeft = () => { const d = deadlineStore.getStore(); return d ? d.until - Date.now() : Infinity; };
const clampLimit = (timeLimitMs) => {
  const left = aiTimeLeft();
  if (left === Infinity) return timeLimitMs;
  if (left < AI_MIN_MS) throw new Error('AI terlalu lama merespons');
  return timeLimitMs > 0 ? Math.min(timeLimitMs, left) : left;
};
const isAbort = (err) => err?.name === 'TimeoutError' || err?.name === 'AbortError';

export const aiErrorDetail = (err) => String(err?.message || '').replace(/sk-or-[\w-]+/g, '[key]').slice(0, 240);

export const friendlyAiError = (err) => {
  const m = String(err?.message || '');
  if (/credit|insufficient|payment required|402/i.test(m)) return 'Layanan AI sedang tidak tersedia (saldo AI habis). Kabari admin Talqeeh, ya.';
  if (/key limit|total limit|403/i.test(m)) return 'Layanan AI sedang tidak tersedia (batas kunci API tercapai). Kabari admin Talqeeh, ya.';
  if (/401|no auth|unauthori[sz]ed|user not found|invalid.*(key|token)|OPENROUTER_API_KEY/i.test(m)) return 'Layanan AI sedang tidak tersedia (kunci API tidak valid). Kabari admin Talqeeh, ya.';
  if (/rate.?limit|429|overloaded|capacity/i.test(m)) return 'AI sedang sibuk. Coba lagi sebentar.';
  if (/terlalu lama/i.test(m)) return 'AI terlalu lama merespons. Coba lagi, atau persingkat pertanyaannya.';
  if (/timeout|aborted/i.test(m)) return 'Pencarian rujukan terlalu lama. Coba lagi sebentar.';
  if (/Pustaka rujukan tidak tersedia/i.test(m)) return 'Pustaka rujukan belum tersedia. Hubungi admin Talqeeh.';
  return 'AI sedang bermasalah. Coba lagi sebentar.';
};

/* Panggil model lewat OpenRouter. Mengembalikan teks + apakah jawabannya terpotong batas token.
   cacheSystem: system prompt (mis. materi panjang untuk tutor) di-cache Anthropic ±5 menit, jadi pesan
   berikutnya dalam satu sesi chat jauh lebih murah dan cepat. Model non-Anthropic menerima teks biasa. */
export const requestAI = async ({ system: baseSystem, messages, maxTokens = 2000, temperature = 0.3, model, cacheSystem = false, thinking = 0, timeLimitMs: askedLimitMs = 0, plugins = null }) => {
  const system = baseSystem ? baseSystem + answerLangNote() : baseSystem;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY belum diset');
  const timeLimitMs = clampLimit(askedLimitMs);

  const modelId = model || activeModel();
  const systemMessage = !system ? null
    : cacheSystem && modelId.startsWith('anthropic/')
      ? { role: 'system', content: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }] }
      : { role: 'system', content: system };

  const signal = timeLimitMs > 0 ? AbortSignal.timeout(timeLimitMs) : undefined;
  let res, data;
  try {
  res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    ...(signal ? { signal } : {}),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://talqeeh.id',
      'X-Title': 'Talqeeh AI Partner',
    },
    // plugins: mis. [{ id: 'web', ... }] untuk pencarian web OpenRouter (dipakai Tanya kasus Muqaranah).
    body: JSON.stringify({ ...(await buildBody({
      modelId, maxTokens, temperature, thinking,
      messages: systemMessage ? [systemMessage, ...messages] : messages,
    })), ...(plugins ? { plugins } : {}) }),
  });

  data = await res.json().catch((err) => { if (isAbort(err)) throw err; return { error: { message: `OpenRouter error (${res.status})` } }; });
  } catch (err) {
    if (isAbort(err)) throw new Error('AI terlalu lama merespons');
    throw err;
  }
  if (data.error) throw new Error(data.error.message || `OpenRouter error (${res.status})`);
  const choice = data.choices?.[0] || {};
  const text = choice.message?.content || '';
  if (!text) {
    const cut = choice.finish_reason === 'length' || choice.native_finish_reason === 'max_tokens';
    throw new Error(cut ? 'AI tidak mengembalikan hasil (jatah token habis untuk berpikir)' : 'AI tidak mengembalikan hasil');
  }
  const truncated = choice.finish_reason === 'length' || choice.native_finish_reason === 'max_tokens';
  // data.model = model yang benar-benar menjawab (bisa model cadangan).
  logFallback(modelId, data.model);
  await recordAiCost(data.model || modelId, data.usage);
  return { text, truncated, model: data.model || modelId, usage: data.usage || null, annotations: choice.message?.annotations || [] };
};

// Catat di log Vercel bila model cadangan yang menjawab (OpenRouter bisa menambah akhiran versi pada nama model).
const logFallback = (asked, used) => {
  if (used && !String(used).startsWith(String(asked).replace(/(\d)-(\d)/g, '$1.$2')) && !String(used).startsWith(String(asked))) {
    console.warn('[ai] model cadangan dipakai:', asked, '→', used);
  }
};

export const callAI = async (opts) => (await requestAI(opts)).text;

/* Suara AI (text-to-speech) lewat OpenRouter /audio/speech (format OpenAI). Dipakai duktur simulasi syafawi supaya
   pertanyaan Arab tetap terdengar di perangkat yang tidak punya suara bahasa Arab bawaan (mis. Chrome di Windows).
   Respons berupa audio mentah. Biaya ditaksir dari panjang teks (±$0,015 per menit audio, ±13 huruf Arab per detik). */
export const SPEECH_MODEL = 'openai/gpt-4o-mini-tts';
export const requestSpeech = async ({ text, voice = 'onyx', model = SPEECH_MODEL, timeLimitMs = 15000 }) => {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY belum diset');
  const res = await fetch('https://openrouter.ai/api/v1/audio/speech', {
    method: 'POST',
    signal: AbortSignal.timeout(timeLimitMs),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://talqeeh.id',
      'X-Title': 'Talqeeh AI Partner',
    },
    body: JSON.stringify({ model, input: text, voice, response_format: 'mp3' }),
  });
  const type = res.headers.get('content-type') || '';
  if (!res.ok || /json|text\//i.test(type)) {
    const raw = await res.text().catch(() => '');
    let msg = `OpenRouter speech error (${res.status})`;
    try { msg = JSON.parse(raw)?.error?.message || msg; } catch { if (raw) msg += `: ${raw.slice(0, 160)}`; }
    throw new Error(msg);
  }
  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length < 200) throw new Error('Audio dari AI kosong');
  const seconds = Math.max(1, String(text).length / 13);
  await recordAiCost(model, { cost: (seconds / 60) * 0.015, prompt_tokens: Math.ceil(String(text).length / 3), completion_tokens: 0 });
  return { audio, mime: /wav/i.test(type) ? 'audio/wav' : 'audio/mpeg' };
};

/* Versi streaming: onDelta(potongan) dipanggil tiap token datang; hasil akhirnya sama dengan requestAI. */
/* timeLimitMs: hentikan dengan rapi sebelum batas waktu fungsi (Vercel 60 dtk) — teks yang sudah ada
   dikembalikan dengan truncated = true, jadi pengguna bisa minta "lanjutkan". */
/* firstTokenMs: model yang belum mengirim satu huruf pun setelah sekian ms dianggap macet (OpenRouter/penyedia sesekali
   menahan permintaan sampai batas waktu habis — log Vercel: 48 dtk tanpa teks, padahal permintaan yang sama biasanya
   mulai menjawab dalam ±5 dtk). Permintaannya dihentikan lalu diulang sekali dengan model cadangan memakai sisa waktu.
   Fallback `models` OpenRouter hanya berlaku kalau model utama menolak, bukan kalau lambat. */
const STALL_RETRY_MIN_MS = 10000;
export const streamAI = async (opts, onDelta) => {
  const { firstTokenMs = 0, timeLimitMs = 0 } = opts;
  if (!(firstTokenMs > 0)) return streamOnce(opts, onDelta);
  const started = Date.now();
  try {
    return await streamOnce(opts, onDelta);
  } catch (err) {
    if (!err?.stalled) throw err;
    const left = timeLimitMs > 0 ? timeLimitMs - (Date.now() - started) : 0;
    if (timeLimitMs > 0 && left < STALL_RETRY_MIN_MS) throw new Error('AI terlalu lama merespons');
    const asked = opts.model || activeModel();
    const backup = fallbackFor(asked);
    console.warn('[ai] model macet tanpa jawaban, pindah ke cadangan:', asked, '→', backup);
    return streamOnce({ ...opts, model: backup, firstTokenMs: 0, thinking: 0, timeLimitMs: left }, onDelta);
  }
};

const streamOnce = async ({ system: baseSystem, messages, maxTokens = 2000, temperature = 0.3, model, cacheSystem = false, timeLimitMs: askedLimitMs = 0, thinking = 0, firstTokenMs = 0 }, onDelta) => {
  const system = baseSystem ? baseSystem + answerLangNote() : baseSystem;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY belum diset');
  const timeLimitMs = clampLimit(askedLimitMs);
  const modelId = model || activeModel();
  const systemMessage = !system ? null
    : cacheSystem && modelId.startsWith('anthropic/')
      ? { role: 'system', content: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }] }
      : { role: 'system', content: system };

  const controller = new AbortController();
  let timedOut = false;
  const timer = timeLimitMs > 0 ? setTimeout(() => { timedOut = true; controller.abort(); }, timeLimitMs) : null;
  let stalled = false;
  let firstTimer = firstTokenMs > 0 ? setTimeout(() => { stalled = true; controller.abort(); }, firstTokenMs) : null;
  const stallError = () => Object.assign(new Error('AI belum menjawab (macet)'), { stalled: true });
  try {
    // Batas waktu habis sebelum token pertama datang (model masih berpikir) → pesan yang jelas, bukan AbortError mentah.
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://talqeeh.id',
        'X-Title': 'Talqeeh AI Partner',
      },
      body: JSON.stringify(await buildBody({
        modelId, maxTokens, temperature, stream: true, thinking,
        messages: systemMessage ? [systemMessage, ...messages] : messages,
      })),
    }).catch((err) => { throw stalled && !timedOut ? stallError() : timedOut ? new Error('AI terlalu lama merespons') : err; });
    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error?.message || `OpenRouter error (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '', text = '', truncated = false, usedModel = modelId, usage = null;
    const handleLine = (line) => {
      if (!line.startsWith('data:')) return; // baris komentar ": OPENROUTER PROCESSING"
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') return;
      let chunk;
      try { chunk = JSON.parse(payload); } catch { return; }
      if (chunk.error) throw new Error(chunk.error.message || 'OpenRouter error');
      if (chunk.model) usedModel = chunk.model;
      if (chunk.usage) usage = chunk.usage;
      const choice = chunk.choices?.[0];
      const piece = choice?.delta?.content || '';
      if (piece) {
        if (firstTimer) { clearTimeout(firstTimer); firstTimer = null; }
        text += piece; onDelta?.(piece);
      }
      if (choice?.finish_reason === 'length' || choice?.native_finish_reason === 'max_tokens') truncated = true;
    };
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl;
        while ((nl = buffer.indexOf('\n')) >= 0) {
          handleLine(buffer.slice(0, nl).trim());
          buffer = buffer.slice(nl + 1);
        }
      }
      if (buffer.trim()) handleLine(buffer.trim());
    } catch (err) {
      if (!timedOut && !stalled) throw err;
    }
    // Macet sebelum huruf pertama: tidak ada yang tampil di layar, jadi aman diulang dengan model lain.
    if (stalled && !text && !timedOut) throw stallError();
    // Stream yang dihentikan karena batas waktu tidak membawa usage: catat taksiran token (teks Arab ±1 token per karakter),
    // biayanya dihitung analitik dari harga model.
    await recordAiCost(usedModel, usage, usage ? null : {
      tokensIn: Math.round(((system || '').length + JSON.stringify(messages).length) / 2), tokensOut: text.length,
    });
    if (!text) throw new Error(timedOut ? 'AI terlalu lama merespons' : 'AI tidak mengembalikan hasil');
    logFallback(modelId, usedModel);
    return { text, truncated: truncated || timedOut, timedOut, model: usedModel, usage };
  } finally {
    if (timer) clearTimeout(timer);
    if (firstTimer) clearTimeout(firstTimer);
  }
};

export const parseJsonReply = (text) => {
  const cleaned = text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  const start = cleaned.search(/[[{]/);
  return JSON.parse(start > 0 ? cleaned.slice(start) : cleaned);
};

/* JSON yang terpotong batas token: ambil bagian yang sudah lengkap (kartu/soal/simpul terakhir yang utuh)
   lalu tutup kurung yang masih terbuka. Mengembalikan null kalau tidak ada yang bisa diselamatkan. */
export const salvageJson = (text) => {
  const cleaned = String(text || '').replace(/^\s*```(?:json)?\s*/i, '');
  const start = cleaned.search(/[[{]/);
  if (start < 0) return null;
  const src = cleaned.slice(start);
  // Posisi tiap '}' / ']' di luar string beserta tumpukan kurung yang masih terbuka setelahnya.
  const cuts = [];
  const stack = [];
  let inStr = false, esc = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') stack.push(c);
    else if (c === '}' || c === ']') { stack.pop(); cuts.push([i, stack.slice()]); }
  }
  for (let k = cuts.length - 1; k >= 0 && k >= cuts.length - 400; k--) {
    const [i, open] = cuts[k];
    const closers = open.slice().reverse().map(b => (b === '{' ? '}' : ']')).join('');
    try { return JSON.parse(src.slice(0, i + 1) + closers); } catch {}
  }
  return null;
};

// `onDelta(potongan)`: jawabannya dibaca bertahap, untuk layar yang menampilkan kemajuannya. Hasil akhirnya sama.
export const callAIJson = async (opts, onDelta) => {
  const first = onDelta ? await streamAI(opts, onDelta) : await requestAI(opts);
  try {
    return parseJsonReply(first.text);
  } catch {
    // Terpotong batas token: selamatkan item yang sudah lengkap — tanpa mengirim ulang materi (mahal).
    if (first.truncated) {
      const saved = salvageJson(first.text);
      if (saved && (Array.isArray(saved) ? saved.length : Object.keys(saved).length)) return saved;
    }
    // JSON yang terpotong batas token tidak akan valid kalau dikirim ulang sama panjangnya — minta versi lebih ringkas.
    const retryAsk = first.truncated
      ? 'Balasan tadi terpotong karena terlalu panjang. Kirim ulang versi yang LEBIH RINGKAS (kurangi jumlah item dan panjang teks tiap item) sebagai JSON valid saja, tanpa teks lain.'
      : 'Balasan tadi bukan JSON valid. Kirim ulang HANYA JSON valid, tanpa teks lain.';
    const retry = await callAI({
      ...opts,
      messages: [...opts.messages, { role: 'assistant', content: first.text }, { role: 'user', content: retryAsk }],
    });
    return parseJsonReply(retry);
  }
};
