/* Biaya AI yang sebenarnya, per panggilan.
   OpenRouter menyertakan biaya pasti (USD) dan jumlah token di setiap respons (usage accounting). Tiap panggilan dicatat
   ke tabel ai_cost_log bersama siapa pemakainya dan fiturnya, supaya analitik admin memakai angka nyata, bukan taksiran.
   "Siapa & fitur apa" dibawa lewat AsyncLocalStorage: handler API membungkus pekerjaannya dengan withAiContext(),
   lalu requestAI/streamAI di ai.js mencatat tanpa perlu meneruskan parameter ke semua pemanggil. */
import { AsyncLocalStorage } from 'node:async_hooks';
import { sbConfig, sbHeaders } from './member.js';
import { tokensFor, chargeTokens, getTokenConfig, rateFor } from './tokens.js';
import { recordFailure, classifyFailure } from './ai-failures.js';

const store = new AsyncLocalStorage();
export const withAiContext = (ctx, fn) => store.run(ctx, fn);

/* Token pemakai baru dipotong kalau `fn` benar-benar menghasilkan sesuatu. Selama fn berjalan, biaya tiap panggilan AI
   ditampung dulu (tetap dicatat di ai_cost_log); fn melempar error → tidak ada token yang dipotong. Dulu token dipotong per
   panggilan sebelum hasilnya diperiksa, jadi kuis yang JSON-nya terpotong tetap dibayar walau tidak ada hasilnya.
   Boleh bersarang: yang memotong hanya pembungkus terluar. Potongannya selesai sebelum fn dianggap selesai, jadi saldo
   yang dibaca setelah jawaban dikirim sudah benar. */
export const chargeOnSuccess = async (fn) => {
  const ctx = store.getStore();
  if (!ctx?.metered || !ctx.code) return fn();
  const held = { tokens: 0 };
  const result = await store.run({ ...ctx, held }, fn);
  if (held.tokens > 0) await takeTokens(ctx, held.tokens);
  return result;
};
const takeTokens = async (ctx, amount) => {
  if (ctx.held) { ctx.held.tokens += amount; return; }
  await chargeTokens(ctx.code, amount, `spend:${String(ctx.kind || 'other').slice(0, 30)}`);
};

/* Bahasa jawaban pilihan pengguna ('ms' Melayu, 'en' Inggris; selain itu bawaan Indonesia). Dipasang di konteks oleh
   handler, lalu requestAI/streamAI menempelkan catatan ini di akhir system prompt: satu tempat untuk semua fitur.
   Judul "## " yang ditetapkan format tidak diterjemahkan karena tampilan (ikon, Kanvas) membacanya. */
const LANG_NOTE = {
  ms: `\n\nBAHASA JAWABAN (WAJIB): Tulis semua penjelasan, terjemah, catatan, dan masukan dalam Bahasa Melayu Malaysia yang baku, bukan Bahasa Indonesia (contoh: "anda", "boleh", "peperiksaan", "kerana", "pensyarah"), dengan ayat pendek yang mudah difahami pelajar. Teks dan istilah Arab tetap ditulis dalam bahasa Arab berharakat. Judul "## " yang ditetapkan oleh format di atas ditulis persis seperti di format, jangan diterjemahkan. Bila diminta JSON, nama kunci JSON tetap sama.`,
  en: `\n\nANSWER LANGUAGE (REQUIRED): Write every explanation, translation, note and piece of feedback in clear, simple English that a student can follow (short sentences, natural phrasing), not Indonesian. Arabic text and terms stay in Arabic with harakat. Any "## " headings prescribed by the format above must be written exactly as given there, untranslated. When JSON is requested, keep the JSON key names unchanged.`,
};
export const answerLangNote = () => LANG_NOTE[store.getStore()?.lang] || '';

/* Catat kegagalan AI untuk pengguna/fitur yang sedang berjalan (konteks yang sama dengan recordAiCost). reason boleh diisi
   langsung (mutu_ditolak, ocr_kosong, ...); kalau tidak, ditebak dari pesan galatnya. Tidak pernah melempar error. */
export const recordAiFailure = (err, reason) => {
  const ctx = store.getStore() || {};
  return recordFailure({ code: ctx.code, kind: ctx.kind, detail: ctx.detail, reason: reason || classifyFailure(err), message: err });
};

let tableMissing = false; // migrasi ai_cost_log belum dijalankan → berhenti mencoba di instance ini

const int = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n)) : null);

/* usage: objek usage OpenRouter ({ prompt_tokens, completion_tokens, cost }), atau null bila respons terputus.
   estimate: { tokensIn, tokensOut } dipakai bila usage tidak ada (mis. stream dihentikan karena batas waktu) —
   biayanya nanti dihitung analitik dari harga model. Tidak pernah melempar error. */
export const recordAiCost = async (model, usage, estimate = null) => {
  const ctx = store.getStore() || {};
  const cost = Number(usage?.cost);
  // Model token: pemakai yang ditandai `metered` (lihat api/ai-partner.js) dipotong tokennya sebesar biaya panggilan ini.
  if (ctx.metered && ctx.code) {
    const est = { tokensIn: usage?.prompt_tokens ?? estimate?.tokensIn, tokensOut: usage?.completion_tokens ?? estimate?.tokensOut };
    const rate = rateFor(ctx.kind, await getTokenConfig().catch(() => undefined));
    await takeTokens(ctx, tokensFor(usage?.cost, est, rate));
  }
  if (tableMissing) return;
  const row = {
    member_code: String(ctx.code || 'system').slice(0, 40),
    kind: String(ctx.kind || 'other').slice(0, 30),
    detail: ctx.detail ? String(ctx.detail).slice(0, 40) : null,
    model: String(model || '').slice(0, 100),
    cost_usd: Number.isFinite(cost) ? cost : null,
    tokens_in: int(usage?.prompt_tokens ?? estimate?.tokensIn),
    tokens_out: int(usage?.completion_tokens ?? estimate?.tokensOut),
    estimated: !Number.isFinite(cost),
  };
  try {
    const { url, key } = sbConfig();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const r = await fetch(`${url}/rest/v1/ai_cost_log`, {
      method: 'POST',
      signal: controller.signal,
      headers: sbHeaders(key, { Prefer: 'return=minimal' }),
      body: JSON.stringify(row),
    });
    clearTimeout(timer);
    if (r.status === 404 || (r.status === 400 && /ai_cost_log|relation/i.test(await r.text().catch(() => '')))) tableMissing = true;
  } catch {}
};
