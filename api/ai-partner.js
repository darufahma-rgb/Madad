import { terminUntil } from './_lib/termin.js';
import crypto from 'crypto';
import { verifyToken } from './admin-auth.js';
import { sbConfig, sbHeaders, normalizeCode, requireAiTier, requireMember, consumeQuota, isActiveMember } from './_lib/member.js';
import { dbText, dbJson, dbReason } from './_lib/db-text.js';
import { withAiDeadline, AI_PARTNER_DEADLINE_MS, callAI, callAIJson, requestAI, streamAI, friendlyAiError, aiErrorDetail, requestSpeech, parseJsonReply, salvageJson } from './_lib/ai.js';
import { resolveModels, isValidModelId, clearModelCache, TASK_THINKING, TASK_DEFAULTS } from './_lib/models.js';
import {
  PROMPTS, FLASHCARDS_AR, contohLembarNote, FLASHCARDS_AR_NOTE, SUMMARY_LANGS, summaryPrompt, weakPointsNote, GRADE_PROMPT, IRAB_PROMPT, TASYKIL_PROMPT, TERJEMAH_PROMPT,
  OCR_PROMPT, transcribePrompt, transcribeAnswerPrompt, TRANSCRIBE_DIALECTS,
  lectureTalkhisPrompt, lectureTalkhisInput, LECTURE_TALKHIS_CONTINUE, tutorSystem, GURU_RULES, syafawiSystem, SYAFAWI_REPORT_PROMPT, TAHRIRI_REPORT_PROMPT, gradeSoalUserPrompt, learnerContext,
  isHighStakesFiqh, FIQH_REMINDER,
  SUMMARY_MAP_NOTE, SUMMARY_REDUCE_NOTE, gradeUserPrompt, promptChatSystem,
} from './_lib/ai-partner/prompts.js';
import { imtihanDaysFor, IMTIHAN_LEGACY_DAYS, talkhisAddonCredits } from './_lib/payments.js';
import { CLASS_TRIAL_PRODUCT } from './_lib/events.js';
import { talkhisTitles } from './_lib/talkhis-bank.js';
import { makeRunContinued, isContinueAfterCut, chatTimeLeft, withinBudget, LIBRARY_BUDGET_MS, libraryFits } from './_lib/ai-partner/continue.js';
import { handleEvalAdmin } from './_lib/ai-partner/eval.js';
import { handleTalkhis } from './_lib/ai-partner/talkhis.js';
import { handleLiveBagan } from './_lib/ai-partner/talkhis-bagan.js';
import { runLiveCaption, liveHear, liveTranslate } from './_lib/ai-partner/live-caption.js';
import { parseAudio } from './_lib/audio.js';
import { handleBattleStory, handleBattleHalaqah } from './_lib/ai-partner/battle-story.js';
import { handleBattleQuiz, pickBankReferences } from './_lib/ai-partner/battle-quiz.js';
import { handleUlang } from './_lib/ai-partner/ulang.js';
import { tasykilIntegrity, terjemahCheck, cleanOcrText, isOcrRefusal } from './_lib/ai-partner/quality.js';
import { ocrCacheKey, lookupOcrPages, storeOcrPage, handleOcrCache } from './_lib/ai-partner/ocr-cache.js';
import { withAiContext, recordAiFailure, chargeOnSuccess } from './_lib/ai-cost.js';
import { recordFailure, classifyFailure } from './_lib/ai-failures.js';
import { tokensOn, getTokenConfig, tokenState, chargeTokens, grantTokens, ensureGrants, tokenNews, tokenGuide, legacySchedules, hasPaidTokens, dailyLeft as tokensLeftToday } from './_lib/tokens.js';
import { handleIlmi, handleIlmiView } from './_lib/ai-partner/ilmi-index.js';
import { handleSoalPattern } from './_lib/ai-partner/soal-pattern.js';
import { handleImtihanParse } from './_lib/ai-partner/imtihan-mode.js';
import { answerFromLibrary, manageReferenceBook, readReferencePage, LIBRARY_OWNER } from './_lib/ai-partner/reference-library.js';
import { handleReferenceDonation, manageSubmissions } from './_lib/ai-partner/reference-donation.js';
import { handleMaterialDonation, manageMaterialSubmissions, findSharedTalkhis } from './_lib/ai-partner/material-donation.js';

// Kategori biaya AI per action (cocok dengan kolom "Fitur" di analitik admin).
const COST_KIND = {
  ocr: 'ocr', transcribe: 'transcribe', speak: 'transcribe', 'live-caption': 'live', 'live-hear': 'live', 'live-translate': 'live', 'live-talkhis': 'generate', generate: 'generate', analyze: 'analyze', grade: 'grade',
  chat: 'chat', 'syafawi-report': 'chat', 'tahriri-report': 'grade', 'grade-soal': 'grade', 'prompt-chat': 'prompt', talkhis: 'talkhis', 'battle-story': 'battle_story', 'battle-quiz': 'battle_quiz', 'battle-halaqah': 'battle_halaqah',
  ilmi: 'ilmi', 'soal-pattern': 'generate', 'imtihan-parse': 'ocr', 'mantiq-case': 'grade', 'muqaranah-ai': 'chat', 'ulang-arab': 'generate',
};
import { handleMantiqCase } from './_lib/ai-partner/mantiq-case.js';
import { handleMuqaranahAi } from './_lib/ai-partner/muqaranah-ai.js';
import { handlePromptFeedback, handlePromptQualityAdmin } from './_lib/prompt-quality.js';
import { getMonthlyLimits, cachedMonthlyLimits, getQuotaOverride, getLiveDailyLimit, cachedLiveDailyLimit, DEFAULT_LIVE_DAILY } from './_lib/ai-partner/limits.js';
import { addHarakat } from './_lib/ai-partner/flashcard-harakat.js';
import { splitChunks, spreadSample, stickyExcerpt, normalizeText } from './_lib/ai-partner/chunks.js';
import { appendEssays, avoidEssaysNote, kabarSoal, keepAttempts } from './_lib/ai-partner/essays.js';
import { handleUlangArab } from './_lib/ai-partner/hafalan.js';
import { MAX_ESSAYS } from '../src/tahriri-utils.js';
import { jawabanResmi } from './_lib/jawaban-soal.js';
import {
  isStr, cleanFlashcards, isArabicCard, cleanQuiz, cleanTrueFalse, shuffleQuizOptions, cleanGlossary, cleanMindmap, cleanEssays,
  cleanGrade, cleanIrab, cleanProgressPatch, cleanSyafawiReport, cleanTahririReport, tahririTaqdir,
} from './_lib/ai-partner/sanitize.js';

// Kuota harian pelanggan. Pengguna coba gratis dibatasi per materi (lihat TRIAL_*), bukan per hari.
// talkhis = jumlah muqarrar yang dipetakan per hari (tiap muqarrar berisi puluhan pemanggilan AI).
// ilmi = muqarrar yang dianalisis Ilmi Index per hari (±$0,2–0,4 per muqarrar 100 halaman).
// live (Live Caption, menit): bawaannya diatur admin lewat aiLiveDailyLimit (lihat getLiveDailyLimit); angka di sini cadangan.
const LIMITS = { create: 10, ocr: 20, transcribe: 60, live: DEFAULT_LIVE_DAILY, generate: 25, analyze: 30, grade: 20, chat: 40, prompt: 40, talkhis: 1, ilmi: 3 };
const TRIAL_OCR_LIMIT  = 3;  // per hari untuk member Library tanpa langganan; akun gratis: 3 seumur akun
const FREE_OCR_LIFETIME = 3;
const FREE_TOKEN_OCR_PAGES = 30; // akun yang tokennya hanya dari pemberian gratis
/* Member bertipe "Trial — akses sementara" (Admin → Members, kolom member_type) yang diberi akses AI: semua fitur tetap
   terbuka, tapi jatahnya lebih kecil daripada pelanggan berbayar. Tidak berlaku kalau mereka membeli Paket Imtihan,
   dan "Limit khusus per email" di Settings tetap menang. */
const TRIAL_MEMBER_DAILY = { create: 3, ocr: 5, transcribe: 15, live: 15, generate: 8, analyze: 10, grade: 5, chat: 15, prompt: 15, talkhis: 1, ilmi: 1 };
const TRIAL_MEMBER_MONTHLY = { prompt: 60, chat: 60, generate: 15, create: 5, analyze: 60, grade: 20, ocr: 20, transcribe: 60, live: 30, talkhis: 1, ilmi: 2 };
// Pengaman biaya: total pemanggilan AI oleh SEMUA pengguna coba gratis per hari. Akun gratis bisa dibuat siapa saja
// yang punya akun Google, jadi tanpa batas bersama ini satu orang dengan banyak akun bisa menguras saldo AI.
// ±200 × ±$0.03 ≈ $6/hari paling banyak. Atur lewat env TRIAL_DAILY_LIMIT.
const TRIAL_DAILY_LIMIT = Math.max(0, parseInt(process.env.TRIAL_DAILY_LIMIT || '200', 10) || 0);
const trialGateOpen = () => consumeQuota('TRIAL-GLOBAL', 'trial_all', TRIAL_DAILY_LIMIT);
const trialGateClosed = (res) => upgradeRequired(res, 'trial_busy',
  'Kuota coba gratis untuk hari ini sudah penuh. Coba lagi besok, atau berlangganan AI Partner untuk memakai AI kapan saja.');
const TRIAL_KINDS      = ['summary', 'flashcards', 'quiz', 'tf', 'glossary'];
// analyze & chat dibuka sedikit untuk coba gratis (lihat TRIAL_TASTE); sisanya khusus pelanggan.
// 'ilmi-view' (membuka hasil Ilmi Index yang sudah tersimpan) sengaja tidak di sini: hasil milik member tetap bisa dibuka
// walau langganannya habis; analisis baru & Tanya Muqarrar ('ilmi') khusus pelanggan.
const PRO_ONLY_ACTIONS = ['transcribe', 'speak', 'tahriri-report', 'grade-soal', 'live-caption', 'live-hear', 'live-translate', 'live-talkhis', 'live-quota', 'grade', 'create-batch', 'talkhis', 'ilmi', 'mantiq-case', 'muqaranah-ai', 'ulang-arab'];
const PRO_ONLY_MESSAGES = {
  'ulang-arab': 'Jawaban Arab siap hafal khusus pelanggan AI Partner. Berlangganan untuk membuatnya dari materimu.',
  'muqaranah-ai': 'Diskusi muqaranah dengan AI khusus pelanggan AI Partner. Berlangganan untuk berlatih dan bertanya langsung tentang khilaf ini.',
  'mantiq-case': 'Analisis kasus mantiq dengan AI khusus pelanggan AI Partner. Berlangganan untuk memeriksa qiyas dan qadhiyyah buatanmu sendiri.',
  ilmi: 'Talqeeh Ilmi Index khusus pelanggan AI Partner. Berlangganan untuk memetakan pembahasan dan menelusuri kutipan muqarrarmu per halaman.',
  'live-caption': 'Live Caption khusus pelanggan AI Partner. Berlangganan untuk mendengar terjemahan kuliah duktur secara langsung.',
  talkhis: 'Talkhis otomatis khusus pelanggan AI Partner. Berlangganan untuk men-talkhis seluruh muqarrarmu dalam bahasa Arab, lengkap dengan cek kelengkapan dan PDF siap cetak.',
};
// Tanya AI untuk pengguna coba gratis: satu percakapan, maksimal sekian pesan seumur akun.
const TRIAL_PROMPT_LIMITS = { free: 1, library: 2 };
const promptTrialLimit = (memberTier) => TRIAL_PROMPT_LIMITS[memberTier === 'free' ? 'free' : 'library'];
/* Cicip fitur andalan di materi coba gratis: tanpa ini pengguna gratis tidak pernah merasakan i'rab dan tutor —
   nilai jual utama AI Partner. Jatah seumur akun, dihitung di ai_usage (seperti prompt_trial). Biaya ±$0,02 per
   i'rab (Sonnet) dan ±$0,01 per pesan tutor (Haiku); tetap dibatasi gerbang harian trialGateOpen.
   Member Library (sudah membayar) mendapat jatah lebih besar daripada akun gratis. */
const TRIAL_TASTE = {
  irab:  { kind: 'irab_trial',  limits: { free: 2, library: 10 }, label: "i'rab" },
  tutor: { kind: 'tutor_trial', limits: { free: 3, library: 15 }, label: 'pesan tutor' },
};
const tasteLimit = (which, memberTier) => TRIAL_TASTE[which].limits[memberTier === 'free' ? 'free' : 'library'];

// Jatah cicip untuk akun coba gratis. null = boleh lanjut (left = sisa sesudah ini), selain itu respons sudah dikirim.
const takeTrialTaste = async (ctx, res, setId, which) => {
  const t = { ...TRIAL_TASTE[which], limit: tasteLimit(which, ctx.memberTier) };
  const trial = await getTrialSetId(ctx.code);
  if (trial.setId !== setId) {
    upgradeRequired(res, 'trial_set', 'Coba gratis hanya berlaku untuk materi pertamamu. Berlangganan untuk memakai AI di materi ini.');
    return { done: true };
  }
  const used = await lifetimeUsage(ctx.code, t.kind);
  const out = () => upgradeRequired(res, `${which}_trial_used`,
    `Jatah coba ${t.label} gratis (${t.limit}x) sudah terpakai. Berlangganan AI Partner untuk ${which === 'irab' ? "i'rab, harakat, dan terjemah" : 'tanya tutor'} tanpa batas di semua materimu.`);
  if (used >= t.limit) { out(); return { done: true }; }
  if (!(await trialGateOpen())) { trialGateClosed(res); return { done: true }; }
  if (!(await consumeQuota(ctx.code, t.kind, t.limit))) { out(); return { done: true }; }
  return { done: false, left: t.limit - used - 1 };
};

// Materi panjang (±100 halaman) disimpan utuh; tiap permintaan AI hanya menerima potongan yang muat.
const MAX_CONTENT       = 200000;
// Panjang materi coba gratis: akun gratis ±25 ribu karakter (±10–15 halaman), member Library tanpa langganan 60 ribu.
const TRIAL_MAX_CONTENT = { free: 25000, library: 60000 };
const SINGLE_PASS_CHARS = 60000;   // muat dalam satu permintaan
const STUDY_SAMPLE_CHARS = 30000;  // flashcard/kuis/mufradat: contoh materi secukupnya
const MAP_CHUNK_CHARS   = 40000;   // ringkasan materi panjang: dibaca per bagian sebesar ini
const MAP_PART_TOKENS   = 2400;
const MIN_CONTENT     = 50;
const CHAT_HISTORY    = 12;
// Ringkasan dibuat bertahap supaya tiap request selesai di bawah batas 60 detik Vercel.
const SUMMARY_PART_TOKENS = 3000;
const MAX_SUMMARY_PARTS   = 5;
const MINDMAP_TOKENS      = 10000; // peta konsep rinci (40–65 kotak) + penjelasan tiap kotak
const CHAT_MAX_STORED = 60;
const MAX_ANALYSES    = 200; // i'rab + harakat + terjemah per paragraf; 40 terlalu sedikit untuk 'Harakatin/Terjemahkan semua'
const MAX_ATTEMPTS    = 30;
const MAX_CARDS       = 80;
const MAX_AUDIO_B64   = 2_800_000; // ±60 detik WAV 16kHz mono (MP3 dari klien baru jauh lebih kecil)
const TRANSCRIBE_MAX_SECONDS = 66; // potongan 60 detik + kelonggaran; WAV sebesar MAX_AUDIO_B64 ±65 detik
const SOURCE_TYPES = ['pdf', 'foto', 'teks', 'docx', 'pptx', 'xlsx', 'txt', 'audio', 'video', 'campuran'];
const GENERATE_KINDS = ['summary', 'flashcards', 'quiz', 'tf', 'glossary', 'mindmap', 'essays'];
// Memakai setelan "model belajar" (aiModelStudy); jenis lain memakai model utama.
const STUDY_KINDS = ['flashcards', 'quiz', 'tf', 'glossary'];

const statusAttempts = new Map();
// Banyak Masisir berbagi alamat IP yang sama (jaringan seluler/wifi asrama), jadi batasnya longgar: status dipanggil
// setiap membuka halaman AI. Akun tetap harus login (requireAiTier) untuk mendapat isi status apa pun.
const checkStatusRateLimit = (ip) => {
  const now = Date.now();
  const recent = (statusAttempts.get(ip) || []).filter(t => now - t < 15 * 60 * 1000);
  if (recent.length >= 600) return false;
  recent.push(now);
  statusAttempts.set(ip, recent);
  return true;
};

const parseBody = (req) => new Promise((resolve) => {
  let body = '';
  req.setEncoding('utf8'); req.on('data', chunk => body += chunk);
  req.on('end', () => {
    try { resolve(JSON.parse(body || '{}')); }
    catch { resolve(null); }
  });
});

/* ── Supabase helpers ── */

const getOwnedSet = async (code, setId, select = '*') => {
  if (!setId || typeof setId !== 'string') return null;
  const { url, key } = sbConfig();
  const r = await fetch(
    `${url}/rest/v1/study_sets?id=eq.${encodeURIComponent(setId)}&member_code=eq.${encodeURIComponent(code)}&select=${select}&limit=1`,
    { headers: sbHeaders(key) }
  );
  const rows = await r.json();
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
};

const updateSet = async (code, setId, patch) => {
  const { url, key } = sbConfig();
  const r = await fetch(
    `${url}/rest/v1/study_sets?id=eq.${encodeURIComponent(setId)}&member_code=eq.${encodeURIComponent(code)}`,
    {
      method: 'PATCH',
      headers: sbHeaders(key, { Prefer: 'return=minimal' }),
      body: dbJson({ ...patch, updated_at: new Date().toISOString() }),
    }
  );
  if (!r.ok) throw new Error(`Gagal menyimpan (${await dbReason(r)})`);
};

// null = kolom belum ada (migrasi v2 belum dijalankan) atau jatah belum dipakai.
const getTrialSetId = async (code) => {
  const { url, key } = sbConfig();
  const r = await fetch(
    `${url}/rest/v1/members?code=eq.${encodeURIComponent(code)}&select=ai_trial_set_id&limit=1`,
    { headers: sbHeaders(key) }
  );
  if (!r.ok) return { available: false, setId: null };
  const rows = await r.json();
  return { available: true, setId: Array.isArray(rows) && rows[0] ? rows[0].ai_trial_set_id : null };
};

// Total pemakaian sepanjang masa untuk satu jenis kuota (ai_usage menyimpan per hari).
const lifetimeUsage = async (code, kind) => {
  const { url, key } = sbConfig();
  const r = await fetch(
    `${url}/rest/v1/ai_usage?member_code=eq.${encodeURIComponent(code)}&kind=eq.${encodeURIComponent(kind)}&select=count`,
    { headers: sbHeaders(key) }
  );
  if (!r.ok) return Infinity; // gagal membaca → anggap habis (fail closed)
  const rows = await r.json();
  return (Array.isArray(rows) ? rows : []).reduce((n, row) => n + (Number(row.count) || 0), 0);
};

// Klaim jatah coba gratis secara atomik; false kalau sudah terpakai.
const claimTrial = async (code, setId) => {
  const { url, key } = sbConfig();
  const r = await fetch(
    `${url}/rest/v1/members?code=eq.${encodeURIComponent(code)}&ai_trial_set_id=is.null&select=code`,
    {
      method: 'PATCH',
      headers: sbHeaders(key, { Prefer: 'return=representation' }),
      body: JSON.stringify({ ai_trial_set_id: setId }),
    }
  );
  if (!r.ok) return false;
  const rows = await r.json();
  return Array.isArray(rows) && rows.length > 0;
};

const releaseTrial = async (code, setId) => {
  const { url, key } = sbConfig();
  await fetch(
    `${url}/rest/v1/members?code=eq.${encodeURIComponent(code)}&ai_trial_set_id=eq.${encodeURIComponent(setId)}`,
    { method: 'PATCH', headers: sbHeaders(key, { Prefer: 'return=minimal' }), body: JSON.stringify({ ai_trial_set_id: null }) }
  ).catch(() => {});
};

/* ── Respon umum ── */

/* Kuota "bulanan" berlaku per periode 30 hari langganan, dihitung mundur dari tanggal habis — jadi tiap
   pembeli dapat jatah yang sama berapa pun tanggal belinya, dan perpanjangan lebih awal tidak menggandakan
   jatah periode yang sedang berjalan. Akses tanpa tanggal habis (manual admin / Membership lama) memakai
   bulan kalender. */
const QUOTA_CYCLE_MS = 30 * 86400000;
const quotaPeriod = (expiresAt) => {
  const end = expiresAt ? Date.parse(expiresAt) : NaN;
  const now = Date.now();
  if (!Number.isFinite(end) || end <= now) {
    const d = new Date();
    return {
      start: `${d.toISOString().slice(0, 7)}-01`,
      resetAt: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString(),
    };
  }
  const startMs = end - Math.ceil((end - now) / QUOTA_CYCLE_MS) * QUOTA_CYCLE_MS;
  return { start: new Date(startMs).toISOString().slice(0, 10), resetAt: new Date(startMs + QUOTA_CYCLE_MS).toISOString() };
};
const formatQuotaDate = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' });

// Jatah harian (consume_ai_quota memakai current_date Supabase = UTC) dibuka lagi tengah malam UTC.
const nextDailyReset = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
const clockIn = (d, timeZone) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone });
const resetLabel = (d) => `${clockIn(d, 'Asia/Jakarta')} WIB (${clockIn(d, 'Africa/Cairo')} waktu Kairo)`;

const quotaExceeded = (res, kind, scope = 'daily', ctx = null) => {
  if (scope === 'unavailable') return res.status(503).json({ ok: false, error: 'Tidak bisa memeriksa kuota sekarang. Coba lagi sebentar.' });
  if (scope === 'tokens') {
    return res.status(429).json({
      ok: false, error: 'quota', scope, tokens: { balance: ctx?.tokens?.balance ?? 0 },
      message: 'Tokenmu habis. Beli token di halaman Paket untuk lanjut memakai AI — materi dan progresmu tetap tersimpan.',
    });
  }
  if (scope === 'package') {
    const cap = ctx?.talkhisCap ?? imtihanTalkhisCap(ctx);
    return res.status(429).json({
      ok: false, error: 'quota', scope, addon: 'talkhis', used: ctx?.talkhisUsed ?? cap, cap,
      message: `Jatah talkhis di paketmu (${cap} muqarrar) sudah terpakai semua. Talkhis dibatasi per paket karena satu muqarrar dibaca dan ditulis ulang judul demi judul oleh AI, jadi biayanya jauh lebih besar dari fitur lain. Kamu bisa menambah jatah talkhis, dan fitur AI lainnya tetap bisa dipakai seperti biasa.`,
    });
  }
  if (scope === 'monthly') {
    return res.status(429).json({
      ok: false, error: 'quota', scope,
      message: `Jatah ${monthlyLimitCache(ctx)[kind]}x untuk fitur ini di periode ${ctx?.trialMember ? 'trial' : 'langganan'}mu sudah habis. Jatah baru mulai ${formatQuotaDate(ctx?.quotaResetAt || quotaPeriod(null).resetAt)}.`,
    });
  }
  const resetAt = nextDailyReset();
  const limit = dailyLimitCache(ctx, kind);
  return res.status(429).json({
    ok: false, error: 'quota', scope, resetAt: resetAt.toISOString(),
    message: kind === 'talkhis'
      ? `Hari ini kamu sudah memetakan ${limit} muqarrar untuk talkhis, dan batasnya ${limit} muqarrar per hari supaya antrean AI tetap cepat untuk semua. Muqarrar berikutnya bisa dipetakan lagi mulai ${resetLabel(resetAt)}. Judul di muqarrar yang sudah dipetakan tetap bisa kamu tulis sekarang.`
      : `Batas harian (${limit}x) untuk fitur ini tercapai. Bisa dipakai lagi mulai ${resetLabel(resetAt)}.`,
  });
};

// Pemakaian sejak tanggal `since` per jenis: { chat: 12, … }. Gagal membaca → null (pemanggil memutuskan).
const monthlyUsage = async (code, since) => {
  const { url, key } = sbConfig();
  const r = await fetch(
    `${url}/rest/v1/ai_usage?member_code=eq.${encodeURIComponent(code)}&day=gte.${since}&select=kind,count`,
    { headers: sbHeaders(key) }
  );
  if (!r.ok) return null;
  const rows = await r.json();
  return (Array.isArray(rows) ? rows : []).reduce((m, row) => ({ ...m, [row.kind]: (m[row.kind] || 0) + (Number(row.count) || 0) }), {});
};

// Pakai satu jatah pelanggan: cek kuota bulanan dulu, lalu catat di kuota harian (atomik).
// Mengembalikan null kalau boleh, 'monthly' / 'daily' kalau habis, atau 'unavailable' kalau pemakaian
// tidak bisa dibaca (ditolak sementara — fail closed, tanpa mengaku kuota habis).
/* Pemegang Paket Imtihan (tagihan 'imtihan' lunas yang masa paketnya masih berjalan): tanpa kuota bulanan (kecuali Live
   Caption, lihat monthlyLimitFor), hanya batas wajar harian (LIMITS) sebagai pengaman biaya. Dihitung sekali per permintaan. */
const IMTIHAN_WINDOW_DAYS = IMTIHAN_LEGACY_DAYS;
/* Talkhis paling mahal (±$1,5 per muqarrar 40 judul setelah semua langkah memakai model hemat), jadi Paket Imtihan
   dibatasi total sekian muqarrar selama masa paketnya supaya biaya terburuknya tetap jauh di bawah harga paket.
   Berlaku untuk semua pemegang paket, termasuk yang membeli saat jatahnya masih 10 muqarrar. */
const IMTIHAN_TALKHIS_CAP = 3;
const imtihanTalkhisCap = () => IMTIHAN_TALKHIS_CAP;
const isImtihanHolder = async (ctx) => {
  if (ctx.imtihan !== undefined) return ctx.imtihan;
  ctx.imtihan = false;
  try {
    const { url, key } = sbConfig();
    const since = new Date(Date.now() - IMTIHAN_WINDOW_DAYS * 86400000).toISOString();
    const r = await fetch(`${url}/rest/v1/payment_checkouts?member_code=eq.${encodeURIComponent(ctx.code)}&plan=eq.imtihan&status=eq.paid&paid_at=gte.${since}&select=paid_at,created_at&order=paid_at.asc&limit=10`, { headers: sbHeaders(key) });
    const rows = r.ok ? (await r.json()) || [] : [];
    const running = rows.filter(row => Date.parse(row.paid_at) + imtihanDaysFor(row.created_at) * 86400000 > Date.now());
    ctx.imtihan = running.length > 0;
    if (ctx.imtihan) {
      ctx.imtihanSince = String(running[0].paid_at || '').slice(0, 10);
    }
  } catch {}
  return ctx.imtihan;
};

// Akun "Bebas kuota" (Admin → Settings → Akun khusus) selalu mendapat akses AI penuh, walau belum pernah membeli
// atau menerima token: tanpa ini centang bebas kuota tidak berlaku untuk akun yang belum berstatus pelanggan.
const elevateUnlimited = async (access) => {
  if (!access?.ok || access.tier === 'pro') return access;
  const o = await getQuotaOverride([access.member?.email, access.user?.email]).catch(() => null);
  return o?.noMonthly ? { ...access, tier: 'pro' } : access;
};

/* Limit khusus per email dari Admin → Settings: batas harian sendiri per fitur, dan/atau tanpa kuota bulanan.
   Dibaca sekali per permintaan. */
const quotaOverride = async (ctx) => {
  if (ctx.override === undefined) ctx.override = await getQuotaOverride(ctx.emails).catch(() => null);
  return ctx.override;
};
// Member bertipe trial (lihat TRIAL_MEMBER_*). Dibaca sekali per permintaan; gagal membaca → dianggap bukan trial.
const isTrialMember = async (ctx) => {
  if (ctx.trialMember !== undefined) return ctx.trialMember;
  ctx.trialMember = false;
  if (ctx.tier !== 'pro') return false;
  try {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/members?code=eq.${encodeURIComponent(ctx.code)}&select=member_type&limit=1`, { headers: sbHeaders(key) });
    const rows = r.ok ? await r.json() : [];
    ctx.trialMember = rows?.[0]?.member_type === 'trial' && !(await isImtihanHolder(ctx));
    // Trial kelas: selama itu satu-satunya langganan aktif, jatahnya jatah trial (pengaman biaya).
    if (!ctx.trialMember) {
      const s = await fetch(`${url}/rest/v1/ai_subscriptions?member_code=eq.${encodeURIComponent(ctx.code)}&status=eq.active&or=(expires_at.is.null,expires_at.gt.${new Date().toISOString()})&select=product_id`, { headers: sbHeaders(key) });
      const subs = s.ok ? await s.json() : [];
      ctx.trialMember = subs.length > 0 && subs.every(x => x.product_id === CLASS_TRIAL_PRODUCT);
    }
  } catch {}
  return ctx.trialMember;
};
/* Paket Imtihan: fitur yang murah per pemakaian dipakai sepuasnya. Batas harian yang terlihat tidak ada; yang tersisa
   hanya pengaman anti-bot yang jauh di atas pemakaian belajar normal. Fitur mahal (talkhis, Live Caption, Ilmi Index,
   transkripsi audio) tetap memakai batas harian biasa dan batas paketnya. */
const IMTIHAN_OPEN_KINDS = ['prompt', 'chat', 'generate', 'create', 'analyze', 'grade', 'ocr'];
const IMTIHAN_FAIR_DAILY = 300;
/* Model token (api/_lib/tokens.js): tiap panggilan AI memotong token sesuai biaya aslinya (ai-cost.js), jadi kuota
   harian/bulanan, jatah talkhis, dan batas Live Caption tidak dipakai lagi — pembatasnya saldo token itu sendiri.
   Tidak berlaku untuk member trial (jatah trial) dan email dengan limit khusus noMonthly (tim/admin: tanpa potongan). */
const tokenMode = async (ctx) => {
  if (ctx.tokenMode === undefined) ctx.tokenMode = (await tokensOn()) && !(await isTrialMember(ctx)) && !(await quotaOverride(ctx))?.noMonthly;
  return ctx.tokenMode;
};
const imtihanOpen = (ctx, kind) => ctx?.imtihan === true && !ctx?.trialMember && IMTIHAN_OPEN_KINDS.includes(kind);
// Live Caption pelanggan biasa: batas harian dari setting admin (aiLiveDailyLimit), bukan angka tetap di LIMITS.
const baseDaily = (ctx) => (ctx?.trialMember ? TRIAL_MEMBER_DAILY : { ...LIMITS, live: cachedLiveDailyLimit() });
const dailyLimit = async (ctx, kind) => {
  const own = (await quotaOverride(ctx))?.daily?.[kind];
  if (own != null) return own;
  if (await isTrialMember(ctx)) return TRIAL_MEMBER_DAILY[kind];
  if (IMTIHAN_OPEN_KINDS.includes(kind) && (await isImtihanHolder(ctx))) return IMTIHAN_FAIR_DAILY;
  return kind === 'live' ? await getLiveDailyLimit() : LIMITS[kind];
};
const dailyLimitCache = (ctx, kind) => ctx?.banked?.[kind] ?? ctx?.override?.daily?.[kind] ?? (imtihanOpen(ctx, kind) ? IMTIHAN_FAIR_DAILY : baseDaily(ctx)[kind]);
// Jatah per periode 30 hari: null = tanpa kuota bulanan (Paket Imtihan atau limit khusus noMonthly).
const monthlyLimitsFor = async (ctx) => {
  if ((await quotaOverride(ctx))?.noMonthly) return null;
  if (await isTrialMember(ctx)) return TRIAL_MEMBER_MONTHLY;
  if (await tokenMode(ctx)) return null;
  return (await isImtihanHolder(ctx)) ? null : await getMonthlyLimits();
};
const monthlyLimitCache = (ctx) => (ctx?.trialMember ? TRIAL_MEMBER_MONTHLY : cachedMonthlyLimits());
/* Jatah per 30 hari untuk satu jenis. Live Caption tetap dibatasi untuk pemegang Paket Imtihan: biayanya nyata per
   menit kuliah, jadi tanpa batas bulanan pemakai terberat bisa melampaui harga paket. Limit khusus noMonthly tetap bebas. */
const monthlyLimitFor = async (ctx, kind) => {
  const limits = await monthlyLimitsFor(ctx);
  if (limits) return limits[kind] ?? null;
  if (kind === 'live' && !(await quotaOverride(ctx))?.noMonthly) return (await getMonthlyLimits()).live;
  return null;
};

/* Jatah baca halaman scan bisa ditabung: jatah harian yang tidak terpakai menumpuk sampai OCR_BANK_DAYS hari
   (mis. 20/hari → sampai 60 sekali baca setelah dua hari tidak dipakai). Batas bulanan tetap berlaku. */
const OCR_BANK_DAYS = 3;
// Cache OCR bersama dan tabungan jatah baca hanya untuk pelanggan AI berbayar (langganan AI Partner atau
// Paket Imtihan) — bukan member trial, member Library tanpa AI, atau akun gratis.
const isPayingAi = async (ctx) => ctx.tier === 'pro' && !(await isTrialMember(ctx));
/* Simulasi syafawi khusus member AI Partner yang MEMBAYAR: akun bebas kuota (tim), pelanggan langganan lama, atau model token
   yang pernah membeli token/paket. Akun yang tokennya hanya dari pemberian gratis (coba gratis, workshop, challenge,
   testimoni) dan member trial tidak termasuk. */
const canSyafawi = async (ctx) => {
  if (ctx.tier !== 'pro') return false;
  if ((await quotaOverride(ctx))?.noMonthly) return true;
  if (await isTrialMember(ctx)) return false;
  if (!(await tokenMode(ctx))) return true;
  return hasPaidTokens(ctx.code);
};
const SYAFAWI_PAID_MSG = 'Simulasi syafawi khusus member AI Partner. Beli paket token untuk membukanya.';
const bankedDailyLimit = async (ctx, kind) => {
  const base = await dailyLimit(ctx, kind);
  if (kind !== 'ocr' || !(base > 0) || !(await isPayingAi(ctx))) return base;
  if (ctx.banked?.[kind] !== undefined) return ctx.banked[kind];
  let limit = base;
  try {
    const { url, key } = sbConfig();
    const today = new Date().toISOString().slice(0, 10);
    const since = new Date(Date.now() - (OCR_BANK_DAYS - 1) * 86400000).toISOString().slice(0, 10);
    const r = await fetch(`${url}/rest/v1/ai_usage?member_code=eq.${encodeURIComponent(ctx.code)}&kind=eq.${kind}&day=gte.${since}&day=lt.${today}&select=count`, { headers: sbHeaders(key) });
    if (r.ok) {
      const before = ((await r.json()) || []).reduce((n, row) => n + (Number(row.count) || 0), 0);
      limit = Math.max(base, base * OCR_BANK_DAYS - before);
    }
  } catch {}
  ctx.banked = { ...(ctx.banked || {}), [kind]: limit };
  return limit;
};

const takeQuota = async (ctx, kind) => {
  // Model token: tidak ada kuota. Saldo diperiksa sekali di pintu masuk (lihat handler), dipotong setelah AI selesai.
  if (await tokenMode(ctx)) {
    consumeQuota(ctx.code, kind, 1000000).catch(() => {}); // catat pemakaian untuk statistik (bukan pembatas)
    return null;
  }
  if (kind === 'talkhis' && !(await quotaOverride(ctx))?.noMonthly && !(await isTrialMember(ctx)) && (await isImtihanHolder(ctx)) && ctx.imtihanSince) {
    const used = await monthlyUsage(ctx.code, ctx.imtihanSince);
    if (!used) return 'unavailable';
    // Jatah paket + tambahan talkhis yang dibeli selama paket ini berjalan.
    ctx.talkhisCap = imtihanTalkhisCap(ctx) + (await talkhisAddonCredits(ctx.code, ctx.imtihanSince));
    ctx.talkhisUsed = used.talkhis || 0;
    if (ctx.talkhisUsed >= ctx.talkhisCap) return 'package';
  }
  const monthly = await monthlyLimitFor(ctx, kind);
  if (monthly != null) {
    const period = quotaPeriod(ctx.aiExpiresAt);
    ctx.quotaResetAt = period.resetAt;
    const used = await monthlyUsage(ctx.code, period.start);
    if (!used) return 'unavailable';
    if ((used[kind] || 0) >= monthly) return 'monthly';
  }
  return (await consumeQuota(ctx.code, kind, await bankedDailyLimit(ctx, kind))) ? null : 'daily';
};

const upgradeRequired = (res, feature, message) =>
  res.status(403).json({
    ok: false, error: 'upgrade', feature,
    message: message || 'Fitur ini khusus pelanggan AI Partner. Berlangganan untuk membuka semua fitur.',
  });

// Materi yang lebih panjang dari satu permintaan diwakili contoh merata dari seluruh bab.
// round: putaran "buat ulang" — materi panjang dicuplik dari bagian yang berbeda tiap putaran (lihat spreadSample).
const materialMessage = (set, limit = SINGLE_PASS_CHARS, round = 0) => {
  const long = set.content.length > limit;
  const body = long ? spreadSample(set.content, limit, undefined, round) : set.content;
  const note = long ? '\n(Materi panjang: berikut contoh merata dari seluruh materi; bagian yang dilewati ditandai […]. Sebarkan hasilmu ke semua bagian.)' : '';
  return [{ role: 'user', content: `Judul materi: ${set.title}${note}\n\nMATERI:\n${body}` }];
};

/* ── Balasan bertahap (streaming) ──
   Browser yang mengirim `stream: true` menerima NDJSON: {"t":"delta","d":"…"} per potongan teks, lalu
   {"t":"done",…hasil} atau {"t":"error","error":…}. Kalau platform menahan stream, browser tetap menerima
   semuanya di akhir — hasilnya sama, hanya tidak bertahap. */
const openStream = (res) => {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  const send = (obj) => res.write(JSON.stringify(obj) + '\n');
  return {
    delta: (d) => send({ t: 'delta', d }),
    maju: (x) => send({ t: 'maju', ...x }),   // hitungan kemajuan, tanpa teksnya
    done: (data) => { send({ t: 'done', ...data }); res.end(); },
    fail: (error, detail) => { send({ t: 'error', ok: false, error, ...(detail ? { detail } : {}) }); res.end(); },
  };
};

// Panggil AI biasa, atau bertahap kalau diminta. Kegagalan di tengah stream dilaporkan lewat stream itu sendiri.
const runAI = async (body, res, opts) => {
  if (body.stream !== true) return { out: await requestAI(opts), stream: null };
  const stream = openStream(res);
  try {
    return { out: await streamAI(opts, stream.delta), stream };
  } catch (err) {
    console.error('[ai-partner:stream]', err.message);
    recordAiFailure(err);
    stream.fail(friendlyAiError(err), aiErrorDetail(err));
    return { failed: true };
  }
};

const runAIContinued = makeRunContinued({ runAI, streamAI, requestAI });

const sendResult = (res, stream, data) => (stream ? stream.done({ ok: true, ...data }) : res.status(200).json({ ok: true, ...data }));

// Catat model yang membuat tiap hasil (untuk membandingkan kualitas antar model).
const withModel = (set, kind, model) => ({ ...(set.progress?.models && typeof set.progress.models === 'object' ? set.progress.models : {}), [kind]: model });

const saveTalkhis = (code, setId, talkhis) => updateSet(code, setId, { talkhis });

const mergeProgress = (set, patch) => ({ ...(set.progress && typeof set.progress === 'object' ? set.progress : {}), ...patch });

/* ── Member actions ── */

async function handleOcr(ctx, body, res) {
  const { foto_base64, mime_type } = body;
  if (!isStr(foto_base64) || !isStr(mime_type) || !mime_type.startsWith('image/')) {
    return res.status(400).json({ ok: false, error: 'Foto tidak valid' });
  }
  if (foto_base64.length > 3_500_000) return res.status(400).json({ ok: false, error: 'Foto terlalu besar' });
  // Halaman PDF yang sudah pernah dibaca (oleh member ini, atau terverifikasi dua member) tidak memakai jatah baca.
  const cacheKey = (ctx.library || (await isPayingAi(ctx))) ? ocrCacheKey(body) : null;
  if (cacheKey) {
    const hit = (await lookupOcrPages(ctx.code, cacheKey.hash, [cacheKey.page]))[cacheKey.page];
    if (hit) return res.status(200).json({ ok: true, teks: hit, truncated: false, cached: true });
  }
  // Kitab Pustaka Rujukan (hanya admin): satu jilid scan bisa ratusan halaman, jadi tidak memakai jatah member.
  if (ctx.library) {
    // tanpa jatah
  } else if (ctx.tier === 'pro') {
    // Token gratis saja (coba gratis, workshop, bonus, hadiah): baca halaman scan dibatasi FREE_TOKEN_OCR_PAGES seumur akun,
    // supaya kitab scan ratusan halaman tidak dibaca dengan token yang tidak dibayar.
    if ((await tokenMode(ctx)) && !(await hasPaidTokens(ctx.code))) {
      if ((await lifetimeUsage(ctx.code, 'ocr_free_tokens')) >= FREE_TOKEN_OCR_PAGES) {
        return upgradeRequired(res, 'ocr', `Token gratis bisa membaca ${FREE_TOKEN_OCR_PAGES} halaman scan. Beli paket token untuk membaca kitab scan lebih banyak, atau pakai PDF yang punya teks (tanpa batas ini).`);
      }
      await consumeQuota(ctx.code, 'ocr_free_tokens', 100000);
    }
    const over = await takeQuota(ctx, 'ocr');
    if (over) return quotaExceeded(res, 'ocr', over, ctx);
  } else if (ctx.memberTier === 'free' && (await lifetimeUsage(ctx.code, 'ocr')) >= FREE_OCR_LIFETIME) {
    return upgradeRequired(res, 'ocr', `Jatah baca foto akun gratis (${FREE_OCR_LIFETIME} foto) sudah terpakai. Berlangganan untuk membaca foto & PDF muqarrar tanpa repot.`);
  } else if (!(await consumeQuota(ctx.code, 'ocr', TRIAL_OCR_LIMIT))) {
    return upgradeRequired(res, 'ocr', `Coba gratis bisa membaca ${TRIAL_OCR_LIMIT} foto per hari. Berlangganan untuk membaca lebih banyak.`);
  } else if (!(await trialGateOpen())) {
    return trialGateClosed(res);
  }

  // Halaman kitab yang padat bisa >3000 karakter Arab (±1 token/karakter) → beri ruang, dan laporkan bila tetap terpotong.
  // Model yang menolak menyalin halaman ("saya menolak, hak cipta") tidak boleh menghasilkan isi halaman: coba model berikutnya,
  // dan kalau semuanya menolak, laporkan sebagai gagal baca, bukan menyimpan teks penolakan.
  const visionModels = [...new Set([(await resolveModels()).vision, TASK_DEFAULTS.vision, 'google/gemini-3.7-flash'])];
  let rawText = '', truncated = false, refused = true;
  for (const model of visionModels) {
    const out = await requestAI({
      model,
      maxTokens: 6000,
      temperature: 0,
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mime_type};base64,${foto_base64}` } },
          { type: 'text', text: OCR_PROMPT },
        ],
      }],
    });
    rawText = out.text; truncated = out.truncated;
    if (!isOcrRefusal(rawText)) { refused = false; break; }
    recordAiFailure(`OCR ditolak model ${model}`, 'ocr_ditolak');
  }
  if (refused) return res.status(200).json({ ok: false, error: 'Halaman ini tidak berhasil dibaca (model AI menolaknya). Coba foto yang lebih jelas atau ketik teksnya langsung.' });
  if (rawText.includes('FOTO_TIDAK_TERBACA')) {
    recordAiFailure('foto tidak terbaca', 'ocr_kosong');
    return res.status(200).json({ ok: false, empty: true, error: 'Foto tidak memuat teks yang terbaca. Coba foto lebih jelas.' });
  }
  // Buang kalimat pembuka/pagar kode dan potong pengulangan tanpa ujung (model macet); halaman yang macet ditandai "mungkin terpotong".
  const { text: teks, looped } = cleanOcrText(rawText);
  if (looped) recordAiFailure('OCR berulang tanpa ujung (dipotong)', 'ocr_berulang');
  if (!teks) return res.status(200).json({ ok: false, empty: true, error: 'Foto tidak memuat teks yang terbaca. Coba foto lebih jelas.' });
  const incomplete = !!truncated || looped;
  if (cacheKey && !incomplete) await storeOcrPage(ctx.code, cacheKey, teks, { trusted: !!ctx.library });
  return res.status(200).json({ ok: true, teks, truncated: incomplete });
}

// Sisa jatah baca foto/halaman scan, supaya wizard membaca PDF scan sebanyak jatahnya saja
// (sisanya ditandai "belum terbaca") — bukan berhenti di tengah dan membuang halaman yang sudah terbaca.
// Perkiraan token per halaman scan (sudah dikalikan tarif fitur), untuk ditampilkan sebelum membaca.
const ocrTokensPerPage = async () => { try { return tokenGuide(await getTokenConfig()).ocr || null; } catch { return null; } };

// Batas pemakaian token harian tercapai. Bukan "saldo habis", jadi layar beli token tidak dibuka.
const dailyCapReached = async (res) => {
  const cap = Number((await getTokenConfig())?.limits?.dailySpend) || 0;
  return res.status(429).json({ ok: false, error: `Batas pemakaian hari ini (${cap.toLocaleString('id-ID')} token) sudah tercapai. Tokenmu tetap aman dan bisa dipakai lagi besok (mulai pukul 00.00 waktu Kairo).`, scope: 'daily_tokens' });
};

async function handleOcrQuota(ctx, res) {
  if (ctx.library) return res.status(200).json({ ok: true, remaining: null, scope: 'library' });
  const { url, key } = sbConfig();
  const today = new Date().toISOString().slice(0, 10); // sama dengan current_date (UTC) di consume_ai_quota
  const r = await fetch(`${url}/rest/v1/ai_usage?member_code=eq.${encodeURIComponent(ctx.code)}&kind=eq.ocr&day=eq.${today}&select=count`, { headers: sbHeaders(key) });
  if (!r.ok) return res.status(200).json({ ok: true, remaining: null });
  const rows = await r.json();
  const usedToday = Number(rows?.[0]?.count) || 0;
  if (ctx.tier !== 'pro') {
    let left = TRIAL_OCR_LIMIT - usedToday;
    if (ctx.memberTier === 'free') left = Math.min(left, FREE_OCR_LIFETIME - (await lifetimeUsage(ctx.code, 'ocr')));
    return res.status(200).json({ ok: true, remaining: Math.max(0, left), scope: 'trial' });
  }
  if (await tokenMode(ctx)) {
    if (!(await hasPaidTokens(ctx.code))) {
      const left = Math.max(0, FREE_TOKEN_OCR_PAGES - (await lifetimeUsage(ctx.code, 'ocr_free_tokens')));
      return res.status(200).json({ ok: true, remaining: left, scope: 'free_tokens', per_page: await ocrTokensPerPage() });
    }
    return res.status(200).json({ ok: true, remaining: 500, scope: 'tokens', per_page: await ocrTokensPerPage() });
  }
  let remaining = Math.max(0, (await bankedDailyLimit(ctx, 'ocr')) - usedToday);
  let scope = 'daily';
  const monthly = (await monthlyLimitsFor(ctx))?.ocr ?? null;
  if (monthly != null) {
    const used = await monthlyUsage(ctx.code, quotaPeriod(ctx.aiExpiresAt).start);
    if (used) {
      const left = Math.max(0, monthly - (used.ocr || 0));
      if (left < remaining) { remaining = left; scope = 'monthly'; }
    }
  }
  return res.status(200).json({ ok: true, remaining, scope });
}

/* Suara duktur simulasi syafawi: pertanyaan (Arab, kadang bercampur) dibacakan model TTS lewat OpenRouter.
   Hanya untuk pemegang akses syafawi; teks dibatasi supaya biaya per panggilan kecil. */
const SPEAK_MAX_CHARS = 500;
async function handleSpeak(ctx, body, res) {
  if (!(await canSyafawi(ctx))) return upgradeRequired(res, 'syafawi', SYAFAWI_PAID_MSG);
  const text = String(body.text || '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim().slice(0, SPEAK_MAX_CHARS);
  if (!text) return res.status(400).json({ ok: false, error: 'Teks kosong' });
  try {
    const { audio, mime } = await requestSpeech({ text });
    return res.status(200).json({ ok: true, mime, audio_base64: audio.toString('base64') });
  } catch (err) {
    recordAiFailure(err);
    return res.status(200).json({ ok: false, error: 'speech', message: 'Suara duktur belum bisa diputar.', detail: aiErrorDetail(err) });
  }
}

async function handleTranscribe(ctx, body, res) {
  const audio = body.audio_base64;
  // MP3 (klien baru) atau WAV (klien lama); durasi dicek supaya satu potongan tetap ±1 menit jatah.
  const parsed = parseAudio(audio);
  if (!parsed) return res.status(400).json({ ok: false, error: 'Potongan audio tidak valid' });
  if (audio.length > MAX_AUDIO_B64) return res.status(400).json({ ok: false, error: 'Potongan audio terlalu besar' });
  if (parsed.seconds > TRANSCRIBE_MAX_SECONDS) return res.status(400).json({ ok: false, error: 'Potongan audio terlalu panjang' });
  if (body.purpose === 'syafawi' && !(await canSyafawi(ctx))) return upgradeRequired(res, 'syafawi', SYAFAWI_PAID_MSG);
  const overAudio = await takeQuota(ctx, 'transcribe');
  if (overAudio === 'daily') {
    return res.status(429).json({ ok: false, error: 'quota', message: `Batas transkripsi harian (${dailyLimitCache(ctx, 'transcribe')} menit) tercapai. Coba lagi besok.` });
  }
  if (overAudio === 'unavailable' || overAudio === 'credits') return quotaExceeded(res, 'transcribe', overAudio, ctx);
  if (overAudio) {
    return res.status(429).json({ ok: false, error: 'quota', message: `Jatah transkripsi ${monthlyLimitCache(ctx).transcribe} menit di periode langgananmu sudah habis. Jatah baru mulai ${formatQuotaDate(ctx.quotaResetAt || quotaPeriod(null).resetAt)}.` });
  }

  const dialect = TRANSCRIBE_DIALECTS.includes(body.dialect) ? body.dialect : 'campur';
  const text = await callAI({
    model: (await resolveModels()).transcribe,
    maxTokens: 2500,
    temperature: 0,
    messages: [{
      role: 'user',
      content: [
        { type: 'input_audio', input_audio: { data: audio, format: parsed.format } },
        // Simulasi syafawi mengirim jawaban lisan mahasiswa, bukan potongan kuliah.
        { type: 'text', text: body.purpose === 'syafawi'
          ? transcribeAnswerPrompt({ question: body.question })
          : transcribePrompt({ dialect, title: body.title, prevTail: body.prev_tail }) },
      ],
    }],
  });
  const teks = text.trim() === '[HENING]' ? '' : text.trim();
  return res.status(200).json({ ok: true, teks });
}

/* ── Live caption ──
   Potongan pendek dari mikrofon (±5–15 detik) ditranskrip + diterjemahkan sekaligus. Jatah Live Caption ("live",
   terpisah dari transkrip rekaman) dihitung per
   menit audio, bukan per potongan: tiap potong 1 menit jatah memberi "kredit" 60 detik yang dibawa browser sebagai
   token bertanda tangan (HMAC). Token yang hilang/diubah hanya membuat kredit mulai dari nol — pemakai yang
   membuang token membayar lebih, bukan kurang. */
const LIVE_MAX_SECONDS = 20;
// 1 menit mode Akurat = 4 menit jatah: Argon + 3.7 Flash ±$0,0275/menit vs Cepat ±$0,0064, jadi biaya per menit
// jatah hampir sama di kedua mode.
const LIVE_ACCURATE_WEIGHT = 4;
const LIVE_TOKEN_TTL_MS = 15 * 60 * 1000;
const liveSecret = () => process.env.LIVE_CAPTION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const liveSign = (payload) => crypto.createHmac('sha256', liveSecret()).update(payload).digest('base64url');
const liveToken = (code, creditMs) => {
  const payload = `${code}.${Math.max(0, Math.round(creditMs))}.${Date.now()}`;
  return `${payload}.${liveSign(payload)}`;
};
const liveCredit = (token, code) => {
  if (!isStr(token) || !liveSecret()) return 0;
  const at = token.lastIndexOf('.');
  const payload = token.slice(0, at), sig = token.slice(at + 1);
  const expected = liveSign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return 0;
  const [owner, credit, issued] = payload.split('.');
  if (owner !== code || Date.now() - Number(issued) > LIVE_TOKEN_TTL_MS) return 0;
  return Number(credit) || 0;
};

// 90 → "1 jam 30 menit", 45 → "45 menit".
const liveHours = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return [h ? `${h} jam` : '', m || !h ? `${m} menit` : ''].filter(Boolean).join(' ');
};

// Sisa jatah Live Caption (menit) untuk ditampilkan di halaman: hari ini dan, bila ada, periode langganan.
async function handleLiveQuota(ctx, res) {
  if (await tokenMode(ctx)) {
    const balance = Math.max(0, (await tokenState(ctx.code))?.balance ?? 0);
    const perMinute = tokenGuide(await getTokenConfig()).livePerMinute;
    const left = Math.floor(balance / perMinute);
    return res.status(200).json({ ok: true, daily: left, dailyLeft: left, monthly: null, monthlyLeft: null, left, tokens: { balance, perMinute } });
  }
  const daily = await dailyLimit(ctx, 'live');
  const { url, key } = sbConfig();
  const today = new Date().toISOString().slice(0, 10);
  const r = await fetch(`${url}/rest/v1/ai_usage?member_code=eq.${encodeURIComponent(ctx.code)}&kind=eq.live&day=eq.${today}&select=count`, { headers: sbHeaders(key) });
  const usedToday = r.ok ? ((await r.json()) || []).reduce((n, row) => n + (Number(row.count) || 0), 0) : 0;
  let monthlyLeft = null;
  const monthly = await monthlyLimitFor(ctx, 'live');
  if (monthly != null) {
    const used = await monthlyUsage(ctx.code, quotaPeriod(ctx.aiExpiresAt).start);
    if (used) monthlyLeft = Math.max(0, monthly - (used.live || 0));
  }
  const dailyLeft = Math.max(0, daily - usedToday);
  return res.status(200).json({
    ok: true, daily, dailyLeft, monthly, monthlyLeft,
    left: monthlyLeft == null ? dailyLeft : Math.min(dailyLeft, monthlyLeft),
  });
}

/* Periksa potongan audio + potong jatah menit. Mengembalikan { audio, credit } (credit = sisa kredit ms setelah
   potongan ini), atau null bila respons (error/kuota) sudah dikirim. */
async function chargeLive(ctx, body, res) {
  const audio = body.audio_base64;
  const parsed = parseAudio(audio);
  if (!parsed) { res.status(400).json({ ok: false, error: 'Potongan audio tidak valid' }); return null; }
  if (audio.length > MAX_AUDIO_B64) { res.status(400).json({ ok: false, error: 'Potongan audio terlalu besar' }); return null; }
  const seconds = parsed.seconds;
  if (seconds > LIVE_MAX_SECONDS + 1) { res.status(400).json({ ok: false, error: 'Potongan audio terlalu panjang' }); return null; }

  let credit = liveCredit(body.credit, ctx.code);
  // Mode Akurat menghabiskan kredit 4× lebih cepat; potongan Akurat yang panjang bisa butuh 2 menit jatah.
  const cost = seconds * 1000 * (body.mode === 'akurat' ? LIVE_ACCURATE_WEIGHT : 1);
  // Jatah Live Caption terpisah dari transkrip rekaman (jenis kuota "live", menit).
  while (credit < cost) {
    const over = await takeQuota(ctx, 'live');
    const closed = (over === 'daily' && dailyLimitCache(ctx, 'live') === 0) || (over === 'monthly' && monthlyLimitCache(ctx).live === 0);
    const fail = (message) => { res.status(429).json({ ok: false, error: 'quota', message }); return null; };
    if (closed) return fail('Live Caption sedang ditutup sementara. Kabari admin Talqeeh, ya.');
    // Mode Akurat menghabiskan jatah 4× lebih cepat: sebut setara rekamannya, karena itulah yang dirasakan pemakai.
    const akurat = (min) => (body.mode === 'akurat' ? ` Mode Akurat dihitung 4× jatah, jadi ${liveHours(min)} jatah setara ±${liveHours(Math.floor(min / LIVE_ACCURATE_WEIGHT))} rekaman Akurat. Mode Cepat dihitung 1×.` : '');
    if (over === 'daily') {
      const day = dailyLimitCache(ctx, 'live');
      return fail(`Jatah Live Caption hari ini (${liveHours(day)}) sudah habis.${akurat(day)} Jatah harian terisi lagi pukul ${resetLabel(nextDailyReset())}.`);
    }
    if (over === 'unavailable' || over === 'credits') { quotaExceeded(res, 'live', over, ctx); return null; }
    if (over) {
      const period = monthlyLimitCache(ctx).live;
      return fail(`Jatah Live Caption ${liveHours(period)} di periode langgananmu sudah habis.${akurat(period)} Jatah baru mulai ${formatQuotaDate(ctx.quotaResetAt || quotaPeriod(null).resetAt)}.`);
    }
    credit += 60_000;
  }
  return { audio, format: parsed.format, credit: Math.max(0, credit - cost) };
}

// Live caption hanya dua mode: Arab (fushah/'ammiyah dikenali otomatis) atau kuliah berbahasa Indonesia.
const liveDialect = (body) => (body.dialect === 'indonesia' ? 'indonesia' : 'campur');
const liveContext = (body) => ({
  title: body.title, prevTail: body.prev_tail, prevId: body.prev_id,
  terms: Array.isArray(body.terms) ? body.terms.filter(isStr).slice(-40) : [],
  learner: body.learner && typeof body.learner === 'object' ? body.learner : null,
  // Maddah pilihan pengguna (nama + kitab muqarrar) untuk membetulkan nama kitab/penulis yang salah dengar.
  maddah: body.maddah && typeof body.maddah === 'object' ? body.maddah : null,
});

/* Tanda bahwa teks memang hasil "live-hear" akun ini (berlaku 10 menit), supaya "live-translate" tidak bisa dipakai
   sebagai penerjemah gratis untuk teks sembarang — jatahnya sudah dipotong di tahap dengar. */
const HEARD_TTL_MS = 10 * 60 * 1000;
const heardDigest = (text) => crypto.createHash('sha256').update(String(text)).digest('base64url').slice(0, 22);
// Token juga mencatat mode saat didengar ("a" = Akurat, sudah dibayar 4× jatah), supaya terjemah mode Akurat
// tidak bisa diminta untuk potongan yang dibayar sebagai mode Cepat.
const heardToken = (code, text, mode) => { const p = `${code}.${heardDigest(text)}.${Date.now()}.${mode === 'akurat' ? 'a' : 'c'}`; return `${p}.${liveSign(p)}`; };
// Mengembalikan mode potongan ('akurat' / 'cepat') bila tanda sah, atau null.
const heardMode = (token, code, text) => {
  if (!isStr(token) || !liveSecret()) return null;
  const at = token.lastIndexOf('.');
  const payload = token.slice(0, at), sig = token.slice(at + 1), expected = liveSign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const [owner, digest, issued, mode] = payload.split('.');
  if (owner !== code || digest !== heardDigest(text) || Date.now() - Number(issued) > HEARD_TTL_MS) return null;
  return mode === 'a' ? 'akurat' : 'cepat';
};

/* Mode "cepat" (bawaan, hemat) atau "akurat" untuk kelas ramai / hasil terbaik: dengar dengan model audio terkuat dan
   terjemah dengan model teks yang lebih teliti. Lebih lambat & ±4× biaya, jadi dihitung 4× jatah (LIVE_ACCURATE_WEIGHT). */
const liveHearModel = (models, body) => (body.mode === 'akurat' ? models.liveHearAccurate : models.liveHear);
const liveTranslateModel = (models, mode) => (mode === 'akurat' ? models.liveTranslateAccurate : models.liveTranslate);

// Tahap dengar saja: teks Arab langsung tampil di HP, terjemahnya diminta terpisah lewat "live-translate".
async function handleLiveHear(ctx, body, res) {
  const charged = await chargeLive(ctx, body, res);
  if (!charged) return;
  const ar = await liveHear({ audio: charged.audio, format: charged.format, dialect: liveDialect(body), model: liveHearModel(await resolveModels(), body) });
  return res.status(200).json({ ok: true, ar, heard: ar ? heardToken(ctx.code, ar, body.mode) : null, credit: liveToken(ctx.code, charged.credit) });
}

/* Halaman menerjemahkan 2–3 potongan dengar sekaligus (lebih hemat & kalimatnya utuh): parts = [{ ar, heard }],
   tiap bagian harus bertanda hasil "live-hear". Format lama { ar, heard } tetap diterima. */
const LIVE_MAX_PARTS = 3;
async function handleLiveTranslate(ctx, body, res) {
  const parts = Array.isArray(body.parts) ? body.parts.slice(0, LIVE_MAX_PARTS) : [{ ar: body.ar, heard: body.heard }];
  const texts = parts.map(p => (isStr(p?.ar) ? p.ar.trim().slice(0, 4000) : ''));
  const modes = texts.map((t, i) => (t ? heardMode(parts[i].heard, ctx.code, t) : null));
  if (!texts.length || modes.some(m => !m)) {
    return res.status(400).json({ ok: false, error: 'Teks ini tidak berasal dari Live Caption.' });
  }
  // Terjemah Akurat hanya bila semua potongan dibayar sebagai Akurat (saat pindah mode, satu gabungan memakai Cepat).
  const mode = modes.every(m => m === 'akurat') ? 'akurat' : 'cepat';
  const result = await liveTranslate({ heard: texts.join(' '), dialect: liveDialect(body), model: liveTranslateModel(await resolveModels(), mode), context: liveContext(body) });
  return res.status(200).json({ ok: true, ...result });
}

/* Talkhisan kuliah dari transkrip Live Caption (lihat lectureTalkhisPrompt). Memakai jatah "generate" seperti
   ringkasan materi. Kuliah panjang bisa melewati batas waktu fungsi (60 dtk): hasilnya dikirim sebagai sebagian
   (truncated) dan halaman meminta lanjutan dengan continue_from — lanjutan tidak memotong jatah lagi. */
const LIVE_TALKHIS_MAX_CHARS = 150000;
const LIVE_TALKHIS_TOKENS = 8000;
const LIVE_TALKHIS_TIME_MS = 50000;
const LIVE_TALKHIS_MAX_CONTINUE_CHARS = 80000;
async function handleLiveTalkhis(ctx, body, res) {
  if (body.op === 'bagan') return await handleLiveBagan(ctx, body, res, { consumeQuota, resolveModels, requestAI });
  const transcript = isStr(body.transcript) ? body.transcript.trim() : '';
  if (transcript.length < 80) return res.status(400).json({ ok: false, error: 'Transkrip kuliah masih terlalu pendek untuk dibuat talkhisan.' });
  if (transcript.length > LIVE_TALKHIS_MAX_CHARS) return res.status(400).json({ ok: false, error: 'Transkrip terlalu panjang (lebih dari ±3 jam kuliah). Buat talkhisan per sesi.' });
  const lang = SUMMARY_LANGS.includes(body.lang) ? body.lang : 'id';
  const before = isStr(body.continue_from) ? body.continue_from.slice(0, LIVE_TALKHIS_MAX_CONTINUE_CHARS) : '';
  if (!before) {
    const over = await takeQuota(ctx, 'generate');
    if (over) return quotaExceeded(res, 'generate', over, ctx);
  }
  const input = lectureTalkhisInput({ title: body.title, learner: body.learner, transcript, maddah: liveContext(body).maddah });
  const messages = before
    ? [{ role: 'user', content: input }, { role: 'assistant', content: before }, { role: 'user', content: LECTURE_TALKHIS_CONTINUE }]
    : [{ role: 'user', content: input }];
  const { out, stream, failed } = await runAI(body, res, {
    system: lectureTalkhisPrompt(lang), messages, model: (await resolveModels()).liveTalkhis,
    maxTokens: LIVE_TALKHIS_TOKENS, temperature: 0.2, thinking: 'low', timeLimitMs: LIVE_TALKHIS_TIME_MS,
  });
  if (failed) return;
  return sendResult(res, stream, { data: out.text, lang, truncated: !!out.truncated, model: out.model });
}

// Satu panggilan untuk kedua tahap (dipakai halaman versi lama yang masih terbuka di HP pengguna).
async function handleLiveCaption(ctx, body, res) {
  const charged = await chargeLive(ctx, body, res);
  if (!charged) return;
  const models = await resolveModels();
  const result = await runLiveCaption({
    audio: charged.audio, format: charged.format, dialect: liveDialect(body), model: liveHearModel(models, body), translateModel: liveTranslateModel(models, body.mode), context: liveContext(body),
  });
  return res.status(200).json({ ok: true, ...result, credit: liveToken(ctx.code, charged.credit) });
}

async function handleCreate(ctx, body, res) {
  const content = typeof body.content === 'string' ? dbText(body.content).trim() : '';
  if (content.length < MIN_CONTENT) {
    return res.status(400).json({ ok: false, error: `Materi terlalu pendek (min ${MIN_CONTENT} karakter)` });
  }
  const sourceType = SOURCE_TYPES.includes(body.source_type) ? body.source_type : 'teks';
  const limit = ctx.tier === 'trial' ? TRIAL_MAX_CONTENT[ctx.memberTier === 'free' ? 'free' : 'library'] : MAX_CONTENT;

  const id = crypto.randomUUID();
  if (ctx.tier === 'trial') {
    if (['audio', 'video'].includes(sourceType)) return upgradeRequired(res, 'audio');
    // PDF (muqarrar utuh) jadi alasan berlangganan: akun gratis & member Library tanpa langganan memakai foto/teks.
    if (sourceType === 'pdf') return upgradeRequired(res, 'pdf', 'Upload PDF khusus pelanggan AI Partner. Coba gratis tetap bisa pakai foto halaman, Word, atau tempel teks.');
    if (!(await claimTrial(ctx.code, id))) {
      return upgradeRequired(res, 'trial_used', 'Jatah coba gratis (1 materi) sudah terpakai. Berlangganan AI Partner untuk menambah materi baru.');
    }
  } else {
    const over = await takeQuota(ctx, 'create');
    if (over) return quotaExceeded(res, 'create', over, ctx);
  }

  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/study_sets`, {
    method: 'POST',
    headers: sbHeaders(key, { Prefer: 'return=minimal' }),
    body: dbJson({
      id,
      member_code: ctx.code,
      title:       (isStr(body.title) ? body.title.trim() : 'Materi tanpa judul').slice(0, 120),
      maddah_id:   isStr(body.maddah_id) ? body.maddah_id.slice(0, 80) : null,
      source_type: sourceType,
      content:     content.slice(0, limit),
      // Talkhisan kuliah dari Live Caption ikut disimpan sebagai ringkasan materi ini (tab Ringkasan langsung terisi).
      ...(isStr(body.summary) && body.summary.trim() ? {
        summary: body.summary.trim().slice(0, 120000),
        summary_lang: SUMMARY_LANGS.includes(body.summary_lang) ? body.summary_lang : 'id',
      } : {}),
    }),
  });
  if (!r.ok) {
    if (ctx.tier === 'trial') await releaseTrial(ctx.code, id);
    throw new Error(`Gagal menyimpan materi (${await dbReason(r)})`);
  }
  return res.status(200).json({ ok: true, id, truncated: content.length > limit, limit });
}

/* "Pecah per bab": satu kitab → beberapa materi sekaligus (satu per bab), memakai SATU kuota "buat materi".
   Membuat materi tidak memanggil AI; biaya AI tetap dibatasi kuota generate/chat masing-masing materi.
   Total isi dibatasi supaya permintaan tetap di bawah batas body Vercel (teks Arab ±2 byte per karakter). */
const BATCH_MIN = 2;
const BATCH_MAX = 12;
const BATCH_MAX_TOTAL = 1_200_000;

async function handleCreateBatch(ctx, body, res) {
  const raw = Array.isArray(body.items) ? body.items : [];
  if (raw.length < BATCH_MIN || raw.length > BATCH_MAX) {
    return res.status(400).json({ ok: false, error: `Pecah per bab butuh ${BATCH_MIN}–${BATCH_MAX} bab` });
  }
  const items = raw.map(it => ({
    title: (isStr(it?.title) ? it.title.trim() : 'Bab tanpa judul').slice(0, 120),
    content: typeof it?.content === 'string' ? dbText(it.content).trim() : '',
  }));
  const short = items.findIndex(it => it.content.length < MIN_CONTENT);
  if (short >= 0) return res.status(400).json({ ok: false, error: `Bab "${items[short].title}" terlalu pendek (min ${MIN_CONTENT} karakter)` });
  if (items.reduce((n, it) => n + it.content.length, 0) > BATCH_MAX_TOTAL) {
    return res.status(400).json({ ok: false, error: 'Isi semua bab terlalu panjang untuk sekali simpan. Pilih lebih sedikit bab.' });
  }

  const over = await takeQuota(ctx, 'create');
  if (over) return quotaExceeded(res, 'create', over, ctx);

  const sourceType = SOURCE_TYPES.includes(body.source_type) ? body.source_type : 'pdf';
  const maddahId = isStr(body.maddah_id) ? body.maddah_id.slice(0, 80) : null;
  const rows = items.map(it => ({
    id: crypto.randomUUID(), member_code: ctx.code, title: it.title, maddah_id: maddahId,
    source_type: sourceType, content: it.content.slice(0, MAX_CONTENT),
  }));
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/study_sets`, {
    method: 'POST',
    headers: sbHeaders(key, { Prefer: 'return=minimal' }),
    body: dbJson(rows),
  });
  if (!r.ok) throw new Error(`Gagal menyimpan materi (${await dbReason(r)})`);
  return res.status(200).json({
    ok: true, ids: rows.map(x => x.id),
    truncated: items.map((it, k) => (it.content.length > MAX_CONTENT ? k : -1)).filter(k => k >= 0),
  });
}

async function handleList(ctx, res) {
  const { url, key } = sbConfig();
  const r = await fetch(
    `${url}/rest/v1/study_sets?member_code=eq.${encodeURIComponent(ctx.code)}&select=id,title,maddah_id,source_type,quiz_best_score,flashcards,progress,created_at,updated_at&order=created_at.desc&limit=100`,
    { headers: sbHeaders(key) }
  );
  const rows = await r.json();
  // Hanya ringkasan kartu yang dikirim (jumlah & yang jatuh tempo), bukan isinya.
  const now = Date.now();
  const data = (Array.isArray(rows) ? rows : []).map(({ flashcards, ...s }) => {
    const cards = Array.isArray(flashcards) ? flashcards : [];
    return {
      ...s,
      card_count: cards.length,
      cards_due:  cards.filter(c => !c.due || Date.parse(c.due) <= now).length,
    };
  });
  return res.status(200).json({ ok: true, data });
}

// Semua materi beserta latihannya, untuk Muraja'ah lintas materi (tanpa isi materinya yang panjang).
async function ambilSemuaSet(code, select) {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/study_sets?member_code=eq.${encodeURIComponent(code)}&select=${select}&order=created_at.desc&limit=100`, { headers: sbHeaders(key) });
  if (!r.ok) throw new Error(`Gagal memuat materi (${await dbReason(r)})`);
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

async function handleGet(ctx, body, res) {
  const set = await getOwnedSet(ctx.code, body.set_id);
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  return res.status(200).json({ ok: true, data: set });
}

async function handleDelete(ctx, body, res) {
  if (!isStr(body.set_id)) return res.status(400).json({ ok: false, error: 'set_id wajib' });
  const { url, key } = sbConfig();
  // Jatah coba gratis tidak dikembalikan: ai_trial_set_id tetap menunjuk materi yang dihapus.
  const r = await fetch(
    `${url}/rest/v1/study_sets?id=eq.${encodeURIComponent(body.set_id)}&member_code=eq.${encodeURIComponent(ctx.code)}&select=id`,
    { method: 'DELETE', headers: sbHeaders(key, { Prefer: 'return=representation' }) }
  );
  if (!r.ok) return res.status(500).json({ ok: false, error: 'Gagal menghapus materi. Coba lagi sebentar.' });
  const rows = await r.json().catch(() => []);
  if (!Array.isArray(rows) || rows.length === 0) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan atau sudah dihapus.' });
  return res.status(200).json({ ok: true });
}

const GENERATE_FIELD = {
  // Benar/salah disimpan di progress.tf_quiz (tanpa kolom baru di study_sets).
  summary: 'summary', flashcards: 'flashcards', quiz: 'quiz', tf: 'progress',
  glossary: 'glossary', mindmap: 'mindmap', essays: 'essays',
};

/* ── Ringkasan bertahap ──
   Satu request dibatasi SUMMARY_PART_TOKENS supaya selesai < 60 detik. Kalau AI terpotong, bagian yang sudah
   lengkap disimpan (progress.summary_partial) dan browser otomatis meminta lanjutan (generate + continue).
   Materi panjang (> SINGLE_PASS_CHARS): tiap bagian dicatat dulu (tahap "map"), lalu semua catatan digabung
   jadi satu ringkasan utuh. Tiap langkah = satu request, diminta otomatis oleh browser; kuota terpakai sekali. */
const SUMMARY_CONTINUE_ASK =
  'Ringkasanmu di atas terpotong. Lanjutkan tepat setelah baris terakhir: jangan ulangi judul atau poin yang sudah ditulis, ' +
  'langsung tulis baris berikutnya dengan format yang sama. Kalau semua bagian sudah lengkap, balas hanya: [SELESAI]';

// Buang baris terakhir yang terpotong di tengah supaya lanjutan mulai dari baris utuh.
const keepCompleteLines = (text) => {
  const t = text.trimEnd();
  const cut = t.lastIndexOf('\n');
  return cut > t.length * 0.5 ? t.slice(0, cut).trimEnd() : t;
};

// Sambungan: baris lanjutan tabel/daftar/kutipan harus menempel, sisanya dipisah paragraf.
const joinSummary = (done, next) => {
  const cont = next.replace(/^\s*\n/, '');
  return done + (/^\s*(\||[-*] |\d+\. |↳|>)/.test(cont) ? '\n' : '\n\n') + cont.trimStart();
};

// Tampilan sementara saat materi panjang masih dibaca: catatan tiap bagian di bawah judul "Bagian k dari n".
const demoteHeadings = (md) => md.replace(/^(#{2,5})\s/gm, (m, h) => `${h}# `);
const interimSummary = (notes, total) =>
  notes.map((t, i) => `## 📄 Bagian ${i + 1} dari ${total}\n${demoteHeadings(t)}`).join('\n\n');

// Sumber untuk menulis/melanjutkan ringkasan akhir: materinya sendiri, atau catatan per bagian kalau materinya panjang.
const summaryBaseMessages = (set) => {
  const notes = set.progress?.summary_notes;
  if (set.content.length > SINGLE_PASS_CHARS && Array.isArray(notes) && notes.length) {
    const joined = notes.map((t, i) => `=== Bagian ${i + 1} ===\n${t}`).join('\n\n');
    return [{ role: 'user', content: `Judul materi: ${set.title}\n\nCATATAN PER BAGIAN (dari materi yang panjang):\n\n${joined}` }];
  }
  return materialMessage(set);
};

const saveSummaryPart = async (ctx, set, lang, text, truncated, parts, model) => {
  const partial = truncated && parts < MAX_SUMMARY_PARTS;
  const summary = partial ? keepCompleteLines(text) : text.trimEnd();
  const progress = mergeProgress(set, {
    summary: true, summary_partial: partial, summary_parts: parts, summary_stage: partial ? 'final' : null,
    models: withModel(set, 'summary', model),
    // Catatan per bagian hanya dibutuhkan sampai ringkasan akhir selesai.
    ...(partial ? {} : { summary_notes: null, summary_step: null, summary_steps: null }),
  });
  await updateSet(ctx.code, set.id, { summary, summary_lang: lang, progress });
  return { summary, partial };
};

async function summaryMapStep(ctx, set, body, res, lang, step, model) {
  const chunks = splitChunks(set.content, MAP_CHUNK_CHARS);
  const total = chunks.length;
  const prev = Array.isArray(set.progress?.summary_notes) ? set.progress.summary_notes : [];
  const notes = step === 1 ? [] : prev.slice(0, step - 1);
  const { out, stream, failed } = await runAI(body, res, {
    system: summaryPrompt(lang) + learnerContext(body.learner) + SUMMARY_MAP_NOTE(step, total),
    messages: [{ role: 'user', content: `Judul materi: ${set.title}\n\nBAGIAN ${step} DARI ${total}:\n${chunks[step - 1]}` }],
    maxTokens: MAP_PART_TOKENS,
    model,
  });
  if (failed) return;
  notes.push(out.truncated ? keepCompleteLines(out.text) : out.text.trim());
  const summary = interimSummary(notes, total);
  const progress = mergeProgress(set, {
    summary: true, summary_partial: true, summary_stage: 'map', summary_step: step, summary_steps: total,
    summary_notes: notes, summary_parts: 0, models: withModel(set, 'summary', out.model),
  });
  await updateSet(ctx.code, set.id, { summary, summary_lang: lang, progress });
  return sendResult(res, stream, { data: summary, lang, partial: true, stage: 'map', step, steps: total, model: out.model });
}

async function summaryReduceStep(ctx, set, body, res, lang, model) {
  const { out, stream, failed } = await runAI(body, res, {
    system: summaryPrompt(lang) + learnerContext(body.learner) + SUMMARY_REDUCE_NOTE,
    messages: summaryBaseMessages(set),
    maxTokens: SUMMARY_PART_TOKENS,
    model,
  });
  if (failed) return;
  const saved = await saveSummaryPart(ctx, set, lang, out.text, out.truncated, 1, out.model);
  return sendResult(res, stream, { data: saved.summary, lang, partial: saved.partial, stage: saved.partial ? 'final' : null, model: out.model });
}

async function continueSummary(ctx, set, body, res) {
  const progress = set.progress || {};
  if (!progress.summary_partial || !set.summary) return res.status(400).json({ ok: false, error: 'Ringkasan ini sudah lengkap.' });
  if (ctx.tier === 'trial') {
    const trial = await getTrialSetId(ctx.code);
    if (trial.setId !== set.id) return upgradeRequired(res, 'trial_set');
  }
  // Lanjutan bagian dari satu kali "Buat ringkasan": tidak memotong kuota lagi, jumlah langkahnya dibatasi.
  const lang = SUMMARY_LANGS.includes(set.summary_lang) ? set.summary_lang : 'id';
  const model = (await resolveModels()).default;

  if (progress.summary_stage === 'map') {
    const step = Number(progress.summary_step) || 0;
    const total = Number(progress.summary_steps) || 0;
    if (step < total) return summaryMapStep(ctx, set, body, res, lang, step + 1, model);
    return summaryReduceStep(ctx, set, body, res, lang, model);
  }

  const parts = (Number(progress.summary_parts) || 1) + 1;
  const done = set.summary.trimEnd();
  const { out, stream, failed } = await runAI(body, res, {
    system: summaryPrompt(lang) + learnerContext(body.learner) + (set.content.length > SINGLE_PASS_CHARS ? SUMMARY_REDUCE_NOTE : ''),
    messages: [...summaryBaseMessages(set), { role: 'assistant', content: done }, { role: 'user', content: SUMMARY_CONTINUE_ASK }],
    maxTokens: SUMMARY_PART_TOKENS,
    model,
  });
  if (failed) return;
  const finished = /^\s*\[SELESAI\]\s*$/.test(out.text);
  const text = finished ? done : joinSummary(done, out.text.replace(/\[SELESAI\]\s*$/, ''));
  const saved = await saveSummaryPart(ctx, set, lang, text, !finished && out.truncated, parts, out.model);
  return sendResult(res, stream, { data: saved.summary, lang, partial: saved.partial, stage: saved.partial ? 'final' : null, model: out.model });
}

async function handleGenerate(ctx, body, res) {
  const kind = body.kind;
  if (!GENERATE_KINDS.includes(kind)) return res.status(400).json({ ok: false, error: 'Jenis tidak valid' });
  const field = GENERATE_FIELD[kind];
  // Kuis "fokus titik lemah" butuh data latihan (flashcard & tahriri) untuk menyusun daftarnya.
  const weakFocus = kind === 'quiz' && body.focus === 'weak';
  const set = await getOwnedSet(ctx.code, body.set_id, `id,title,content,progress${field === 'progress' ? '' : `,${field}`}${kind === 'summary' ? ',summary_lang' : ''}${weakFocus ? ',flashcards,essays,essay_attempts' : ''}`);
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  if (kind === 'summary' && body.continue === true) return continueSummary(ctx, set, body, res);

  // "Buat 5 soal baru" di Latihan Tahriri: menambah soal, bukan mengganti.
  const more = kind === 'essays' && body.more === true && Array.isArray(set.essays) && set.essays.length > 0;
  if (more && set.essays.length >= MAX_ESSAYS) {
    return res.status(400).json({ ok: false, error: `Materi ini sudah punya ${MAX_ESSAYS} soal tahriri. Ulangi yang nilainya masih rendah, atau ganti semuanya dengan soal baru.` });
  }

  // Kartu penuh diberi tahu sebelum AI dipanggil, supaya token tidak terpotong untuk kartu yang tidak bisa disimpan.
  const cardLang = kind === 'flashcards' && body.lang === 'ar' ? 'ar' : 'id';
  if (kind === 'flashcards' && cardRoom(set.flashcards, cardLang) <= 0) {
    return res.status(400).json({ ok: false, error: `Flashcard di materi ini sudah penuh (${MAX_CARDS} kartu).` });
  }

  if (ctx.tier === 'trial') {
    if (!TRIAL_KINDS.includes(kind)) return upgradeRequired(res, kind);
    const trial = await getTrialSetId(ctx.code);
    if (trial.setId !== set.id) {
      return upgradeRequired(res, 'trial_set', 'Coba gratis hanya berlaku untuk materi pertamamu. Berlangganan untuk memakai AI di materi ini.');
    }
    // Flashcard bisa berisi kartu tambahan manual (mufradat/i'rab), jadi pakai penanda progres.
    const existing = kind === 'tf' ? set.progress?.tf_quiz : set[field];
    const alreadyMade = set.progress?.[kind] ||
      (kind !== 'flashcards' && existing && (!Array.isArray(existing) || existing.length > 0));
    if (alreadyMade) {
      return upgradeRequired(res, 'regenerate', 'Coba gratis hanya bisa membuat tiap fitur sekali. Berlangganan untuk membuat ulang.');
    }
    if (!(await trialGateOpen())) return trialGateClosed(res);
  } else {
    const over = await takeQuota(ctx, 'generate');
    if (over) return quotaExceeded(res, 'generate', over, ctx);
  }

  // Flashcard, kuis, mufradat cukup membaca contoh merata ±30rb karakter — teks Arab ±1 token per karakter,
  // jadi ini memangkas biaya input kira-kira setengahnya. Ringkasan, peta konsep, dan soal tahriri membaca penuh.
  // Materi panjang: tiap "buat ulang" membaca cuplikan lain, supaya bab yang belum tersentuh ikut muncul.
  // Tambahan soal tahriri juga cukup membaca contoh: tiap putaran bagian lain, jadi lebih hemat dan soalnya menyebar.
  const limit = STUDY_KINDS.includes(kind) || more ? STUDY_SAMPLE_CHARS : SINGLE_PASS_CHARS;
  const rounds = set.progress?.sample_rounds && typeof set.progress.sample_rounds === 'object' ? set.progress.sample_rounds : {};
  const round = Math.max(0, parseInt(rounds[kind], 10) || 0);
  const messages = materialMessage(set, limit, round);
  const learner = learnerContext(body.learner);
  const models = await resolveModels();
  const model = STUDY_KINDS.includes(kind) ? models.study : models.default;
  const progressDari = (s) => mergeProgress(s, {
    [kind]: true, models: withModel(s, kind, model),
    ...(set.content.length > limit ? { sample_rounds: { ...rounds, [kind]: round + 1 } } : {}),
  });
  const progress = progressDari(set);

  if (kind === 'summary') {
    const lang = SUMMARY_LANGS.includes(body.lang) ? body.lang : 'id';
    if (set.content.length > SINGLE_PASS_CHARS) return summaryMapStep(ctx, set, body, res, lang, 1, model);
    const { out, stream, failed } = await runAI(body, res, { system: summaryPrompt(lang) + learner, messages, maxTokens: SUMMARY_PART_TOKENS, model });
    if (failed) return;
    const saved = await saveSummaryPart(ctx, set, lang, out.text, out.truncated, 1, out.model);
    return sendResult(res, stream, { data: saved.summary, lang, partial: saved.partial, model: out.model });
  }

  // Token baru dipotong setelah hasilnya lolos pemeriksaan dan tersimpan; gagal di langkah mana pun = tidak dipotong.
  // Soal tahriri butuh 1–2 menit: browser yang mengirim `stream: true` mendapat kabar soal ke berapa yang sedang ditulis AI,
  // lalu hasil yang sama. Kabar pertama dikirim sebelum AI dipanggil, tandanya permintaan sudah diterima.
  const stream = kind === 'essays' && body.stream === true ? openStream(res) : null;
  stream?.maju({ soal: 0 });
  const data = await chargeOnSuccess(() => generateStudy(ctx, set, { kind, field, messages, learner, model, progress, progressDari, weakFocus, cardLang, tambah: kind === 'essays' && body.more === true, onDelta: stream ? kabarSoal(stream.maju) : undefined }));
  const hasil = { ok: true, data, model };
  return stream ? stream.done(hasil) : res.status(200).json(hasil);
}

// Jumlah item paling sedikit yang masih layak dipakai bila jawaban AI terpotong; di bawah ini callAIJson mengulang.
const MIN_ITEMS = { flashcards: 6, quiz: 5, tf: 4, glossary: 6, essays: 3 };

// Sisa tempat kartu per bahasa: kartu Indonesia dan kartu Arab masing-masing maksimal MAX_CARDS.
const cardRoom = (cards, lang) => MAX_CARDS - (Array.isArray(cards) ? cards : []).filter(c => isArabicCard(c) === (lang === 'ar')).length;

async function generateStudy(ctx, set, { kind, field, messages, learner, model, progress, progressDari, weakFocus, cardLang, tambah, onDelta }) {
  if (kind === 'mindmap') {
    const data = cleanMindmap(await callAIJson({ system: PROMPTS.mindmap + learner, messages, maxTokens: MINDMAP_TOKENS, model }));
    if (!data) throw new Error('AI gagal membuat peta konsep yang valid');
    await updateSet(ctx.code, set.id, { mindmap: data, progress });
    return data;
  }

  if (kind === 'tf') {
    const data = cleanTrueFalse(await callAIJson({ system: PROMPTS.tf + learner, messages, maxTokens: 5000, model, thinking: 2048, minItems: MIN_ITEMS.tf }));
    if (data.length < MIN_ITEMS.tf) throw new Error(`AI gagal membuat hasil yang valid (tf: ${data.length} soal)`);
    // Soal baru: daftar yang salah & skor terbaik milik soal lama tidak berlaku lagi.
    await updateSet(ctx.code, set.id, { progress: { ...progress, tf_quiz: data, tf_wrong: [], tf_best: null } });
    return data;
  }

  const clean = { flashcards: cleanFlashcards, quiz: cleanQuiz, glossary: cleanGlossary, essays: (raw) => cleanEssays(raw, set.content) }[kind];
  const focus = weakFocus ? weakPointsNote(set, 'quiz') : kind === 'essays' ? contohLembarNote(await pickBankReferences(set.title, set.content)) + avoidEssaysNote(set.essays) : '';
  // Kuis & soal tahriri: model hemat diberi sedikit jatah berpikir supaya kunci jawabannya dicek dulu.
  const thinking = ['quiz', 'essays'].includes(kind) ? 2048 : 0;
  const arabic = kind === 'flashcards' && cardLang === 'ar';
  // Teks Arab berharakat memakan lebih banyak token keluaran, jadi jatahnya dilebihkan supaya kartunya tidak terpotong.
  // Soal tahriri sama: jawabannya Arab berharakat dan lengkap (8–14 kalimat per soal), jadi lima soal butuh belasan ribu token.
  const system = arabic ? FLASHCARDS_AR + learner + FLASHCARDS_AR_NOTE : PROMPTS[kind] + focus + learner;
  let data = clean(await callAIJson({ system, messages, maxTokens: kind === 'essays' ? 15000 : arabic ? 8000 : 4000, model, thinking, minItems: MIN_ITEMS[kind] }, onDelta));
  if (arabic) data = data.filter(isArabicCard);
  if (data.length === 0) throw new Error(`AI gagal membuat hasil yang valid (${kind}: kosong)`);
  if (kind === 'quiz') data = shuffleQuizOptions(data);
  if (kind === 'essays') {
    // Dibaca ulang sebelum disimpan: selama 1–2 menit AI menulis, soal lain bisa sudah tersimpan (halaman dimuat ulang lalu
    // tombolnya ditekan lagi) dan hafalan bisa sudah ditandai. Tanpa ini, yang selesai belakangan menimpa yang duluan.
    const kini = (await getOwnedSet(ctx.code, set.id, 'id,essays,progress')) || set;
    const lama = tambah && Array.isArray(kini.essays) ? kini.essays : [];
    if (lama.length) {
      data = appendEssays(lama, data);
      if (data.length === lama.length) throw new Error('AI gagal membuat soal tahriri yang belum pernah ada');
    }
    await updateSet(ctx.code, set.id, { essays: data, progress: progressDari(kini), ...(lama.length ? {} : { essay_attempts: [] }) });
    return data;
  }
  if (kind === 'flashcards') {
    // Kartu lama (termasuk progres hafalannya) dipertahankan; kartu AI yang sama tidak diduplikasi.
    const old = Array.isArray(set.flashcards) ? set.flashcards : [];
    const known = new Set(old.map(c => normalizeText(c.q)));
    const fresh = data.filter(c => !known.has(normalizeText(c.q))).slice(0, Math.max(0, cardRoom(old, cardLang)));
    data = [...old, ...await addHarakat(fresh, model)];
  }

  const patch = { [field]: data, progress };
  // Kuis baru: daftar soal yang salah milik kuis lama tidak berlaku lagi.
  if (kind === 'quiz') { patch.quiz_best_score = null; patch.progress = { ...progress, quiz_wrong: [] }; }
  await updateSet(ctx.code, set.id, patch);
  return data;
}

/* Laporan akhir simulasi syafawi mode panggilan. turns = tanya-jawab sesi itu (dari perangkat), fluency = angka yang diukur
   di perangkat (kata per menit, detik bicara). Disimpan 10 terakhir di progress.syafawi_reports untuk riwayat. */
async function handleSyafawiReport(ctx, body, res) {
  if (!(await canSyafawi(ctx))) return upgradeRequired(res, 'syafawi', SYAFAWI_PAID_MSG);
  const turns = (Array.isArray(body.turns) ? body.turns : []).slice(0, 8)
    .map(t => ({ q: String(t?.q || '').slice(0, 600), a: String(t?.a || '').slice(0, 2000), sec: Math.max(0, Math.min(600, Number(t?.sec) || 0)), words: Math.max(0, Math.min(2000, Number(t?.words) || 0)) }))
    .filter(t => t.q && t.a);
  if (!turns.length) return res.status(400).json({ ok: false, error: 'Belum ada jawaban untuk dinilai.' });
  const set = await getOwnedSet(ctx.code, body.set_id, 'id,title,content,progress');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const over = await takeQuota(ctx, 'chat');
  if (over) return quotaExceeded(res, 'chat', over, ctx);
  const totalSec = turns.reduce((n, t) => n + t.sec, 0), totalWords = turns.reduce((n, t) => n + t.words, 0);
  const wpm = totalSec > 0 ? Math.round(totalWords / (totalSec / 60)) : null;
  const long = set.content.length > SINGLE_PASS_CHARS;
  const material = long ? spreadSample(set.content, SINGLE_PASS_CHARS) : set.content;
  const transcript = turns.map((t, i) => `Pertanyaan ${i + 1}: ${t.q}\nJawaban lisan mahasiswa (${t.sec} detik, ${t.words} kata): ${t.a}`).join('\n\n');
  const models = await resolveModels();
  const raw = await callAIJson({
    system: SYAFAWI_REPORT_PROMPT,
    messages: [{ role: 'user', content: `MATERI (judul: ${set.title}):\n<<<\n${material}\n>>>\n\nKELANCARAN (diukur di perangkat): ${wpm != null ? `${wpm} kata per menit` : 'tidak terukur'}, total ${totalSec} detik bicara.\n\nTRANSKRIP SESI:\n${transcript}` }],
    maxTokens: 3000, model: models.grade || models.default, temperature: 0.2,
  });
  const report = cleanSyafawiReport(raw);
  if (!report) throw new Error('AI gagal membuat laporan syafawi yang valid');
  const full = { ...report, wpm, seconds: totalSec, questions: turns.length, at: new Date().toISOString() };
  const prev = Array.isArray(set.progress?.syafawi_reports) ? set.progress.syafawi_reports : [];
  const progress = mergeProgress(set, { syafawi_done: true, syafawi_reports: [{ skor: full.skor, taqdir: full.taqdir, wpm, at: full.at }, ...prev].slice(0, 10) });
  await updateSet(ctx.code, set.id, { progress });
  return res.status(200).json({ ok: true, report: full });
}

/* Laporan simulasi tahriri. Tiap soal sudah dinilai lewat action 'grade' (hasilnya tersimpan di essay_attempts); di sini
   skor total & predikat dihitung dari skor soal (tidak dari AI), lalu AI yang murah menyusun aspek, ringkasan, dan saran. */
async function handleTahririReport(ctx, body, res) {
  // Soal dari Bank Soal (bank: true): tidak ada materi; teks soal dibawa tiap hasil dan laporan tidak disimpan ke materi.
  const bank = body.bank === true;
  const set = bank ? null : await getOwnedSet(ctx.code, body.set_id, 'id,title,essays,progress');
  if (!bank && !set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const essays = Array.isArray(set?.essays) ? set.essays : [];
  const title = bank ? String(body.title || 'Bank Soal').slice(0, 120) : set.title;
  const num = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
  const list = (v, n) => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string').map(x => x.slice(0, 240)).slice(0, n);
  const items = (Array.isArray(body.results) ? body.results : []).slice(0, 8).map(r => {
    const essay = bank ? { soal_ar: String(r?.soal || '') } : essays[Number(r?.index)];
    if (!essay || !essay.soal_ar) return null;
    const answered = r.answered === true;
    return {
      soal: String(essay.soal_ar || '').slice(0, 300), answered,
      skor: answered ? Math.round(num(r.skor, 10) * 2) / 2 : 0,
      jawaban: answered ? String(r.answer || '').slice(0, 700) : '',
      benar: answered ? list(r.sudah_benar, 5) : [], kurang: answered ? list(r.kurang, 5) : [],
      bahasa: answered ? (Array.isArray(r.koreksi_bahasa) ? r.koreksi_bahasa : []).slice(0, 3).map(k => `${String(k?.salah || '').slice(0, 80)} → ${String(k?.benar || '').slice(0, 80)}`) : [],
    };
  }).filter(Boolean);
  if (!items.length || !items.some(i => i.answered)) return res.status(400).json({ ok: false, error: 'Belum ada jawaban yang dinilai.' });
  const skor = Math.round((items.reduce((n, i) => n + i.skor, 0) / items.length) * 10);
  const seconds = Math.round(num(body.seconds, 6 * 3600));
  const text = items.map((i, k) => i.answered
    ? `SOAL ${k + 1}: ${i.soal}\nSkor: ${i.skor}/10\nSudah benar: ${i.benar.join('; ') || '-'}\nKurang: ${i.kurang.join('; ') || '-'}\nKoreksi bahasa: ${i.bahasa.join('; ') || '-'}\nCuplikan jawaban: ${i.jawaban}`
    : `SOAL ${k + 1}: ${i.soal}\nTIDAK DIJAWAB (skor 0)`).join('\n\n');
  const models = await resolveModels();
  // Jatah 1.400 memotong 7 laporan (Des 2026): sarannya di ujung JSON, jadi yang hilang justru itu.
  const raw = await callAIJson({
    system: TAHRIRI_REPORT_PROMPT + learnerContext(body.learner),
    messages: [{ role: 'user', content: `${bank ? 'SUMBER' : 'MATERI'}: ${title}\nJumlah soal: ${items.length}, dijawab: ${items.filter(i => i.answered).length}. Skor total (dihitung sistem): ${skor}/100.\n\n${text}` }],
    maxTokens: 3000, temperature: 0.3, model: models.chat || models.default,
  });
  const narrative = cleanTahririReport(raw);
  if (!narrative) throw new Error('AI gagal membuat laporan tahriri yang valid');
  const report = { ...narrative, skor, taqdir: tahririTaqdir(skor), questions: items.length, answered: items.filter(i => i.answered).length, seconds, at: new Date().toISOString() };
  if (set) {
    const prev = Array.isArray(set.progress?.tahriri_reports) ? set.progress.tahriri_reports : [];
    await updateSet(ctx.code, set.id, { progress: mergeProgress(set, { tahriri_done: true, tahriri_reports: [{ skor, taqdir: report.taqdir, answered: report.answered, questions: report.questions, at: report.at }, ...prev].slice(0, 10) }) });
  }
  return res.status(200).json({ ok: true, report });
}

/* Nilai satu jawaban untuk soal dari Bank Soal (simulasi tahriri sumber Bank Soal). Soalnya dibawa klien, jawaban resminya
   dibaca server dari row_id + nomor (isinya khusus member, jadi tidak dikirim ke browser untuk dinilai); tidak ada materi,
   jadi hasilnya tidak disimpan ke riwayat latihan materi. */
async function handleGradeSoal(ctx, body, res) {
  const answer = typeof body.answer === 'string' ? body.answer.trim() : '';
  if (answer.length < 10) return res.status(400).json({ ok: false, error: 'Jawaban terlalu pendek' });
  if (answer.length > 4000) return res.status(400).json({ ok: false, error: 'Jawaban terlalu panjang (maks 4000 karakter)' });
  const soal_ar = String(body.soal_ar || '').trim().slice(0, 1200);
  if (soal_ar.length < 5) return res.status(400).json({ ok: false, error: 'Soal tidak valid' });
  let ref = String(body.ref || '');   // ujian yang dimulai sebelum versi ini masih membawa jawabannya sendiri
  if (body.row_id) {
    try { ref = await jawabanResmi(body.row_id, body.nomor); }
    catch (err) {
      console.error('[ai-partner] jawaban resmi:', err.message);
      return res.status(503).json({ ok: false, error: 'Jawaban resmi soal ini belum bisa dibaca. Coba lagi sebentar.' });
    }
  }
  const q = {
    soal_ar, soal_id: String(body.soal_id || '').trim().slice(0, 800), ref: ref.trim().slice(0, 3000),
    maddah: String(body.maddah || '').trim().slice(0, 120), tahun: String(body.tahun || '').trim().slice(0, 20),
  };
  const over = await takeQuota(ctx, 'grade');
  if (over) return quotaExceeded(res, 'grade', over, ctx);
  const model = (await resolveModels()).grade;
  const result = cleanGrade(await callAIJson({ system: GRADE_PROMPT + learnerContext(body.learner), messages: [{ role: 'user', content: gradeSoalUserPrompt(q, answer) }], maxTokens: 2000, temperature: 0.2, model, thinking: TASK_THINKING.grade, minItems: Infinity }));
  if (!result) throw new Error('AI gagal menilai jawaban');
  return res.status(200).json({ ok: true, data: { answer, ...result, model, at: new Date().toISOString() } });
}

async function handleSaveProgress(ctx, body, res) {
  const set = await getOwnedSet(ctx.code, body.set_id, 'id,flashcards,quiz,quiz_best_score,progress');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const patch = {};

  if (Array.isArray(body.card_states) && Array.isArray(set.flashcards)) {
    patch.flashcards = set.flashcards.map((card, i) => {
      const s = body.card_states[i];
      if (!s) return card;
      const box = Math.min(5, Math.max(1, parseInt(s.box, 10) || 1));
      const due = typeof s.due === 'string' && !isNaN(Date.parse(s.due)) ? s.due : null;
      return { ...card, box, due };
    });
  }

  if (Number.isInteger(body.quiz_best_score) && Array.isArray(set.quiz)) {
    const score = Math.min(set.quiz.length, Math.max(0, body.quiz_best_score));
    patch.quiz_best_score = Math.max(set.quiz_best_score ?? 0, score);
  }

  const progressPatch = cleanProgressPatch(body.progress);
  // Soal kuis yang salah di percobaan terakhir → dipakai tutor sebagai titik lemah.
  if (Array.isArray(body.quiz_wrong) && Array.isArray(set.quiz)) {
    progressPatch.quiz_wrong = [...new Set(body.quiz_wrong.filter(i => Number.isInteger(i) && i >= 0 && i < set.quiz.length))].slice(0, 20);
  }
  // Benar/salah: soal yang salah & skor terbaik (soalnya ada di progress.tf_quiz).
  const tfLen = Array.isArray(set.progress?.tf_quiz) ? set.progress.tf_quiz.length : 0;
  if (tfLen && Array.isArray(body.tf_wrong)) {
    progressPatch.tf_wrong = [...new Set(body.tf_wrong.filter(i => Number.isInteger(i) && i >= 0 && i < tfLen))].slice(0, 20);
  }
  if (tfLen && Number.isInteger(body.tf_best)) {
    progressPatch.tf_best = Math.max(Number(set.progress?.tf_best) || 0, Math.min(tfLen, Math.max(0, body.tf_best)));
  }
  if (Object.keys(progressPatch).length) patch.progress = mergeProgress(set, progressPatch);

  if (Object.keys(patch).length) await updateSet(ctx.code, set.id, patch);
  return res.status(200).json({ ok: true });
}

// Tambah kartu buatan sendiri (misal dari Mufradat). Tanpa AI, jadi boleh untuk semua tier.
async function handleAddCards(ctx, body, res) {
  const set = await getOwnedSet(ctx.code, body.set_id, 'id,flashcards');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const existing = Array.isArray(set.flashcards) ? set.flashcards : [];
  const known = new Set(existing.map(c => c.q));
  const incoming = cleanFlashcards(body.cards).filter(c => !known.has(c.q));
  if (incoming.length === 0) return res.status(200).json({ ok: true, data: existing, added: 0 });
  // Dibatasi per bahasa, dan kartu yang sudah ada tidak pernah ikut terpotong.
  const flashcards = incoming.reduce((all, c) => (cardRoom(all, isArabicCard(c) ? 'ar' : 'id') > 0 ? [...all, c] : all), existing);
  await updateSet(ctx.code, set.id, { flashcards });
  return res.status(200).json({ ok: true, data: flashcards, added: flashcards.length - existing.length });
}

async function handleAnalyze(ctx, body, res) {
  const mode = body.mode;
  if (!['irab', 'tasykil', 'terjemah'].includes(mode)) return res.status(400).json({ ok: false, error: 'Mode tidak valid' });
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const maxLen = mode === 'irab' ? 400 : mode === 'terjemah' ? 3000 : 6000;
  if (!text) return res.status(400).json({ ok: false, error: 'Pilih teks Arab dulu' });
  if (text.length > maxLen) return res.status(400).json({ ok: false, error: `Teks terlalu panjang (maks ${maxLen} karakter)` });
  if (!/[؀-ۿ]/.test(text)) return res.status(400).json({ ok: false, error: 'Teks yang dipilih bukan bahasa Arab' });

  const set = await getOwnedSet(ctx.code, body.set_id, 'id,analyses');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const analyses = Array.isArray(set.analyses) ? set.analyses : [];
  // refresh: pengguna minta analisis ulang (mis. hasil lama meragukan) — hasil lama diganti, bukan ditumpuk.
  const refresh = body.refresh === true;
  const cached = analyses.find(a => a.mode === mode && a.input === text);
  if (cached && !refresh) return res.status(200).json({ ok: true, data: cached.output, cached: true, model: cached.model || null });

  let trialLeft = null;
  if (ctx.tier === 'trial') {
    if (mode !== 'irab') return upgradeRequired(res, mode, mode === 'terjemah' ? 'Terjemah paragraf khusus pelanggan AI Partner.' : 'Harakat otomatis khusus pelanggan AI Partner.');
    const taste = await takeTrialTaste(ctx, res, set.id, 'irab');
    if (taste.done) return;
    trialLeft = taste.left;
  } else {
    const over = await takeQuota(ctx, 'analyze');
    if (over) return quotaExceeded(res, 'analyze', over, ctx);
  }

  const model = (await resolveModels()).arabic;
  let output;
  let stream = null;
  if (mode === 'irab') {
    /* Frasa pendek (≤ 8 kata, mis. judul) cukup berpikir singkat: jatah berpikir penuh membuat pengguna menunggu
       ±30–40 detik tanpa melihat apa pun. Teks lebih panjang tetap mendapat jatah penuh demi ketelitian 'amil. */
    const words = text.split(/\s+/).filter(Boolean).length;
    const opts = { system: IRAB_PROMPT, messages: [{ role: 'user', content: text }], maxTokens: Math.min(3000, 700 + words * 160), temperature: 0.1, model, thinking: words <= 8 ? 0 : TASK_THINKING.arabic };
    if (body.stream === true) {
      // Bertahap: browser menampilkan terjemah & i'rab per kata begitu datang (src/partial-json.js).
      const r = await runAI(body, res, { ...opts, timeLimitMs: 55000 });
      if (r.failed) return;
      stream = r.stream;
      try { output = cleanIrab(parseJsonReply(r.out.text)); }
      catch { output = cleanIrab(salvageJson(r.out.text)) || cleanIrab(await callAIJson({ ...opts, thinking: 0 }).catch(() => null)); }
    } else {
      output = cleanIrab(await callAIJson(opts));
    }
    if (!output) {
      if (stream) { stream.fail('AI gagal menganalisis teks. Coba lagi.'); return; }
      throw new Error('AI gagal menganalisis teks');
    }
    // Teks bertanda harakat di hasil harus teks yang sama dengan yang dipilih pengguna; bila berbeda, jangan diam-diam disajikan.
    const same = tasykilIntegrity(text, output.teks);
    if (!same.ok) output.catatan = `⚠ Teks pada hasil berbeda dari teks yang kamu pilih (${same.why}). Periksa dulu sebelum dipakai, atau tekan "Analisis ulang".${output.catatan ? `\n${output.catatan}` : ''}`;
  } else if (mode === 'terjemah') {
    const ask = (extra = '') => callAI({ system: TERJEMAH_PROMPT + extra, messages: [{ role: 'user', content: text }], maxTokens: 5000, temperature: 0.1, model }).then(s => s.trim());
    output = await ask();
    let check = terjemahCheck(text, output);
    if (!check.ok) { // sekali ulang dengan teguran; hasil yang tetap tidak wajar tidak disimpan
      output = await ask(`\nPERHATIAN: jawaban sebelumnya ditolak (${check.why}). Tulis terjemah Indonesia lengkap dari SELURUH teks, tanpa menyalin teks Arab dan tanpa menambah penjelasan.`);
      check = terjemahCheck(text, output);
    }
    if (!check.ok) { recordAiFailure(`terjemah ditolak: ${check.why}`, 'mutu_ditolak'); }
    if (!check.ok) return res.status(200).json({ ok: false, error: 'Terjemah otomatis belum memuaskan untuk teks ini, jadi tidak ditampilkan. Coba lagi, atau pecah paragraf jadi lebih pendek.' });
  } else {
    const ask = (extra = '') => callAI({ system: TASYKIL_PROMPT + extra, messages: [{ role: 'user', content: text }], maxTokens: 6000, temperature: 0, model }).then(s => s.trim());
    output = await ask();
    let check = tasykilIntegrity(text, output);
    if (!check.ok) { // harakat tidak boleh mengubah isi: ulangi sekali, lalu tolak daripada menampilkan teks yang berubah
      output = await ask(`\nPERHATIAN: jawaban sebelumnya ditolak (${check.why}). Salin SELURUH teks huruf demi huruf, tanpa menghilangkan, mengganti, atau menerjemahkan apa pun; yang boleh ditambahkan hanya harakat.`);
      check = tasykilIntegrity(text, output);
    }
    if (!check.ok) { recordAiFailure(`harakat ditolak: ${check.why}`, 'mutu_ditolak'); }
    if (!check.ok) return res.status(200).json({ ok: false, error: 'Harakat otomatis mengubah isi teks (kata hilang atau berganti), jadi hasilnya tidak ditampilkan. Coba paragraf yang lebih pendek.' });
  }

  const kept = refresh ? analyses.filter(a => !(a.mode === mode && a.input === text)) : analyses;
  const next = [...kept, { mode, input: text, output, model, at: new Date().toISOString() }].slice(-MAX_ANALYSES);
  await updateSet(ctx.code, set.id, { analyses: next });
  const payload = { ok: true, data: output, model, ...(trialLeft != null ? { trial_left: trialLeft } : {}) };
  if (stream) return stream.done(payload);
  return res.status(200).json(payload);
}

async function handleGrade(ctx, body, res) {
  const answer = typeof body.answer === 'string' ? body.answer.trim() : '';
  if (answer.length < 10) return res.status(400).json({ ok: false, error: 'Jawaban terlalu pendek' });
  if (answer.length > 4000) return res.status(400).json({ ok: false, error: 'Jawaban terlalu panjang (maks 4000 karakter)' });
  const set = await getOwnedSet(ctx.code, body.set_id, 'id,essays,essay_attempts,progress');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const index = Number(body.index);
  const essay = Array.isArray(set.essays) ? set.essays[index] : null;
  if (!essay) return res.status(400).json({ ok: false, error: 'Soal tidak ditemukan' });
  const over = await takeQuota(ctx, 'grade');
  if (over) return quotaExceeded(res, 'grade', over, ctx);

  const prompt = gradeUserPrompt(essay, answer);
  const model = (await resolveModels()).grade;
  const result = cleanGrade(await callAIJson({ system: GRADE_PROMPT + learnerContext(body.learner), messages: [{ role: 'user', content: prompt }], maxTokens: 2000, temperature: 0.2, model, thinking: TASK_THINKING.grade, minItems: Infinity }));
  if (!result) throw new Error('AI gagal menilai jawaban');

  const attempt = { index, answer, ...result, model, at: new Date().toISOString() };
  const attempts = keepAttempts([...(Array.isArray(set.essay_attempts) ? set.essay_attempts : []), attempt], MAX_ATTEMPTS);
  await updateSet(ctx.code, set.id, { essay_attempts: attempts, progress: mergeProgress(set, { essays_done: true }) });
  return res.status(200).json({ ok: true, data: attempt });
}

// Teks Arab memakai banyak token per kata; 1500 token sering habis di tengah ringkasan beberapa halaman.
const CHAT_MAX_TOKENS = 3200;
// Biasanya huruf pertama datang dalam ±4–6 dtk; lewat 15 dtk tanpa apa pun berarti macet (lihat streamAI).
const FIRST_TOKEN_MS = 15000;
// Model berpikir (pertanyaan hukum nyata, jatah berpikir 1024 token) baru menulis setelah selesai berpikir.
// 30 dtk masih menyisakan ≥18 dtk untuk model cadangan.
const FIRST_TOKEN_THINKING_MS = 30000;

async function handleChat(ctx, body, res) {
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 2000) return res.status(400).json({ ok: false, error: 'Pesan kosong atau terlalu panjang' });
  const mode = body.mode === 'syafawi' ? 'syafawi' : 'tutor';
  if (mode === 'syafawi' && !(await canSyafawi(ctx))) return upgradeRequired(res, 'syafawi', SYAFAWI_PAID_MSG);
  // Mode guru: tutor membimbing dulu, tidak langsung memberi jawaban (hanya untuk tanya tutor).
  const guru = mode === 'tutor' && body.guru === true;
  const set = await getOwnedSet(ctx.code, body.set_id, 'id,title,content,chat,quiz,flashcards,essays,essay_attempts,progress');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const all = Array.isArray(set.chat) ? set.chat : [];
  // Riwayat per mode supaya simulasi syafawi tidak tercampur tanya-jawab biasa.
  const history = all.filter(m => (m.mode || 'tutor') === mode).slice(-CHAT_HISTORY);
  // "lanjutkan" untuk jawaban yang terpotong tidak memakan jatah: itu kelanjutan pertanyaan yang sama.
  const continuing = isContinueAfterCut(message, history[history.length - 1]?.content);
  let trialLeft = null;
  if (continuing) {
    // Tanpa jatah baru.
  } else if (ctx.tier === 'trial') {
    if (mode === 'syafawi') return upgradeRequired(res, 'syafawi', 'Simulasi syafawi khusus pelanggan AI Partner.');
    const taste = await takeTrialTaste(ctx, res, set.id, 'tutor');
    if (taste.done) return;
    trialLeft = taste.left;
  } else {
    const over = await takeQuota(ctx, 'chat');
    if (over) return quotaExceeded(res, 'chat', over, ctx);
  }

  // Tutor memakai Pustaka Rujukan hanya bila ada kitab aktif yang benar-benar mendukung jawaban; selain itu tutor
  // biasa dari materi (di bawah) tetap berjalan seperti semula.
  // "lanjutkan" meneruskan jawaban yang terpotong, jadi tidak dicari di pustaka.
  const startedAt = Date.now();
  // Mode guru melewati Pustaka Rujukan: jawaban pustaka selalu langsung, tidak membimbing.
  const result = mode === 'tutor' && !continuing && !guru
    ? await tryReferenceLibrary({ question: message, history, modelTask: isHighStakesFiqh(message) ? 'grade' : 'chat', material: { id: set.id, title: set.title, text: set.content } })
    : null;
  if (result) {
    const reply = result.reply + (isHighStakesFiqh(message) ? FIQH_REMINDER : '');
    const at = new Date().toISOString();
    await updateSet(ctx.code, set.id, { chat: [...all, { role: 'user', content: message, at, mode },
      { role: 'assistant', content: reply, at, mode, model: result.model, refs: result.refs, grounded: result.grounded, needs_clarification: result.needs_clarification }].slice(-CHAT_MAX_STORED) });
    return res.status(200).json({ ok: true, ...result, reply, ...(trialLeft != null ? { trial_left: trialLeft } : {}) });
  }
  // Materi yang muat dikirim utuh (system prompt di-cache supaya pesan berikutnya murah). Materi panjang:
  // tutor menerima potongan yang relevan — dipakai ulang selama masih cocok supaya cache tetap kena —
  // syafawi menerima contoh merata dari semua bab (selalu sama, jadi cache juga kena).
  const long = set.content.length > SINGLE_PASS_CHARS;
  let tutorCtx = null;
  let excerpt = set.content;
  if (long && mode === 'syafawi') excerpt = spreadSample(set.content, SINGLE_PASS_CHARS);
  else if (long) {
    const prevCtx = [...history].reverse().find(m => m.role === 'assistant' && m.ctx)?.ctx || null;
    const sticky = stickyExcerpt(set.content, message, SINGLE_PASS_CHARS, prevCtx);
    excerpt = sticky.excerpt;
    tutorCtx = sticky.ctx;
  }
  const material = long
    ? `(Materi panjang — yang ditampilkan hanya potongan ${mode === 'syafawi' ? 'dari seluruh bab' : 'yang paling berkaitan dengan pertanyaan'}; bagian yang dilewati ditandai […]. Jika jawabannya tidak ada di potongan ini, katakan mungkin dibahas di bagian lain materi.)\n\n${excerpt}`
    : excerpt;
  // Pertanyaan hukum yang dipakai untuk keputusan nyata (waris, nikah, talak, zakat): model yang lebih teliti
  // dengan jatah berpikir, dan pengingat untuk memastikan ke duktur/mufti di akhir jawaban.
  const highStakes = mode !== 'syafawi' && isHighStakesFiqh(`${message}\n${history.filter(m => m.role === 'user').slice(-2).map(m => m.content).join('\n')}`);
  const models = await resolveModels();
  const { out, stream, failed } = await runAIContinued(body, res, {
    system: (mode === 'syafawi' ? syafawiSystem(set.title, material) + weakPointsNote(set, 'syafawi') : tutorSystem(set.title, material) + (guru ? GURU_RULES : '') + weakPointsNote(set)) + learnerContext(body.learner),
    messages: [...history.map(m => ({ role: m.role, content: m.content })), { role: 'user', content: message }],
    maxTokens: CHAT_MAX_TOKENS,
    timeLimitMs: chatTimeLeft(startedAt),
    cacheSystem: true,
    model: highStakes ? models.grade : models.chat,
    thinking: highStakes ? 1024 : 0,
    firstTokenMs: highStakes ? FIRST_TOKEN_THINKING_MS : FIRST_TOKEN_MS,
  });
  if (failed) return;
  const note = '\n\n_(Jawaban terpotong karena terlalu panjang — ketik **lanjutkan** untuk meneruskan.)_';
  if (out.truncated && stream) stream.delta(note);
  if (highStakes && stream) stream.delta(FIQH_REMINDER);
  const reply = `${out.truncated ? `${out.text.trimEnd()}${note}` : out.text}${highStakes ? FIQH_REMINDER : ''}`;

  const now = new Date().toISOString();
  const chat = [
    ...all,
    { role: 'user', content: message, at: now, mode },
    { role: 'assistant', content: reply, at: now, mode, model: out.model, ...(guru ? { guru: true } : {}), ...(tutorCtx ? { ctx: tutorCtx } : {}) },
  ].slice(-CHAT_MAX_STORED);
  await updateSet(ctx.code, set.id, { chat });
  return sendResult(res, stream, { reply, model: out.model, ...(trialLeft != null ? { trial_left: trialLeft } : {}) });
}

/* ── Jalankan prompt Talqeeh langsung (tanpa materi) ──
   Percakapan disimpan di perangkat pengguna; server hanya menerima riwayat terakhir dan tidak menyimpannya. */
const PROMPT_MAX_TURNS   = 16;
const PROMPT_MAX_MESSAGE = 12000;
const PROMPT_MAX_TOTAL   = 40000;

async function handlePromptChat(ctx, body, res) {
  const raw = Array.isArray(body.messages) ? body.messages.slice(-PROMPT_MAX_TURNS) : [];
  const messages = raw
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && isStr(m.content) && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, PROMPT_MAX_MESSAGE) }));
  const last = raw[raw.length - 1];
  if (!messages.length || messages[messages.length - 1].role !== 'user' || !isStr(last?.content)) {
    return res.status(400).json({ ok: false, error: 'Pesan kosong' });
  }
  if (last.content.trim().length > PROMPT_MAX_MESSAGE) return res.status(400).json({ ok: false, error: 'Pesan terlalu panjang' });
  // Buang giliran terlama sampai total muat; pesan pertama harus dari pengguna.
  while (messages.length > 1 && messages.reduce((n, m) => n + m.content.length, 0) > PROMPT_MAX_TOTAL) messages.shift();
  while (messages.length > 1 && messages[0].role !== 'user') messages.shift();
  let trialLeft = null;
  const continuing = isContinueAfterCut(messages[messages.length - 1].content, messages[messages.length - 2]?.content);
  if (continuing) {
    // "lanjutkan" untuk jawaban terpotong: tanpa jatah baru.
  } else if (ctx.tier === 'trial') {
    const used = await lifetimeUsage(ctx.code, 'prompt_trial');
    const outOfTrial = () => upgradeRequired(res, 'prompt_trial_used',
      `Percakapan gratismu (${promptTrialLimit(ctx.memberTier)} pesan) sudah terpakai. Berlangganan AI Partner untuk bertanya tanpa batas.`);
    if (used >= promptTrialLimit(ctx.memberTier)) return outOfTrial();
    if (!(await trialGateOpen())) return trialGateClosed(res);
    if (!(await consumeQuota(ctx.code, 'prompt_trial', promptTrialLimit(ctx.memberTier)))) return outOfTrial();
    trialLeft = promptTrialLimit(ctx.memberTier) - used - 1;
  } else {
    const over = await takeQuota(ctx, 'prompt');
    if (over) return quotaExceeded(res, 'prompt', over, ctx);
  }

  // 1) Ada kitab aktif yang mendukung jawaban → jawaban berbasis kitab (kutipan & dukungan penjelasan sudah diperiksa).
  const lastQuestion = messages[messages.length - 1].content;
  const startedAt = Date.now();
  const grounded = continuing ? null : await tryReferenceLibrary({ question: lastQuestion, history: messages.slice(0, -1), modelTask: isHighStakesFiqh(lastQuestion) ? 'grade' : 'prompt' });
  if (grounded) {
    return res.status(200).json({ ok: true, ...grounded,
      reply: grounded.reply + (isHighStakesFiqh(lastQuestion) ? FIQH_REMINDER : ''),
      ...(trialLeft != null ? { trial_left: trialLeft } : {}) });
  }

  // 2) Tidak ada dasar di pustaka (atau pustaka belum aktif) → jawaban umum seperti biasa, diberi label jujur.
  // Waris, nikah, talak, zakat, dll.: model yang lebih teliti (bukan model hemat) + pengingat di akhir jawaban.
  const highStakes = isHighStakesFiqh(messages.filter(m => m.role === 'user').slice(-3).map(m => m.content).join('\n'));
  const models = await resolveModels();
  const { out, stream, failed } = await runAIContinued(body, res, {
    system: promptChatSystem() + learnerContext(body.learner, { material: false }),
    messages,
    // Jawaban dijaga ringkas (±600 kata) supaya selesai jauh sebelum batas waktu.
    maxTokens: CHAT_MAX_TOKENS,
    // Sisakan waktu untuk menutup stream sebelum batas 60 detik Vercel.
    timeLimitMs: chatTimeLeft(startedAt),
    cacheSystem: true,
    model: highStakes ? models.grade : models.prompt,
    thinking: highStakes ? 1024 : 0,
    // Model yang macet tanpa satu huruf pun → ulang dengan model cadangan. Model berpikir diberi waktu lebih panjang.
    firstTokenMs: highStakes ? FIRST_TOKEN_THINKING_MS : FIRST_TOKEN_MS,
  });
  if (failed) return;
  const note = '\n\n_(Jawaban terpotong karena terlalu panjang — ketik **lanjutkan** untuk meneruskan.)_';
  if (out.truncated && stream) stream.delta(note);
  if (highStakes && stream) stream.delta(FIQH_REMINDER);
  const reply = `${out.truncated ? `${out.text.trimEnd()}${note}` : out.text}${highStakes ? FIQH_REMINDER : ''}`;
  return sendResult(res, stream, { reply, model: out.model, grounded: false, general: true, ...(trialLeft != null ? { trial_left: trialLeft } : {}) });
}

/* Pustaka Rujukan dipakai hanya bila ada kitab aktif. Mengembalikan jawaban berbasis kitab (minimal satu rujukan kitab,
   bukan hanya materi pribadi) atau permintaan klarifikasi; null bila tidak ada dasar, pustaka belum aktif, atau
   pustaka gagal (migrasi belum jalan, timeout) — pemanggil lalu memakai jawaban biasa, jadi Tanya AI & Tutor tidak
   pernah mati karena pustaka. Jumlah kitab aktif di-cache 60 detik supaya pertanyaan biasa tidak menunggu. */
let activeReferenceCache = { at: 0, n: null };
const activeReferenceBooks = async () => {
  if (activeReferenceCache.n != null && Date.now() - activeReferenceCache.at < 60_000) return activeReferenceCache.n;
  let n = 0;
  try {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/talqeeh_reference_books?active=eq.true&select=document_id&limit=1`, { headers: sbHeaders(key), signal: AbortSignal.timeout(4000) });
    n = r.ok ? ((await r.json()) || []).length : 0;
  } catch {}
  activeReferenceCache = { at: Date.now(), n };
  return n;
};
async function tryReferenceLibrary(args) {
  if (!libraryFits(args.question)) return null;
  if (!(await activeReferenceBooks())) return null;
  try {
    const r = await withinBudget(answerFromLibrary(args, { sbConfig, sbHeaders, resolveModels, requestAI }), LIBRARY_BUDGET_MS);
    if (r.needs_clarification) return r;
    return r.grounded && r.refs.some(x => x.source_type !== 'material') ? r : null;
  } catch (err) {
    console.warn('Pustaka rujukan gagal, memakai jawaban biasa:', err.message);
    return null;
  }
}

/* ── Masukan kualitas (👍/👎 + laporan kesalahan) ── */
const FEEDBACK_KINDS = ['summary', 'mindmap', 'flashcards', 'quiz', 'tf', 'glossary', 'essays', 'grade', 'irab', 'tasykil', 'tutor', 'syafawi'];
const FEEDBACK_TASK = {
  summary: 'default', mindmap: 'default', flashcards: 'study', quiz: 'study', tf: 'study', glossary: 'study', essays: 'default',
  irab: 'arabic', tasykil: 'arabic', grade: 'grade', tutor: 'chat', syafawi: 'chat',
};
const FEEDBACK_CATEGORIES = ['salah_fakta', 'salah_arab', 'salah_harakat', 'tidak_sesuai_materi', 'kurang_jelas', 'terpotong', 'lainnya'];
const feedbackAttempts = new Map();
const checkFeedbackRate = (code) => {
  const now = Date.now();
  const recent = (feedbackAttempts.get(code) || []).filter(t => now - t < 15 * 60 * 1000);
  if (recent.length >= 120) return false;
  recent.push(now);
  feedbackAttempts.set(code, recent);
  return true;
};
const clipText = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

async function handleFeedback(ctx, body, res) {
  const kind = body.kind;
  const rating = Number(body.rating);
  if (!FEEDBACK_KINDS.includes(kind) || ![1, -1].includes(rating)) return res.status(400).json({ ok: false, error: 'Masukan tidak valid' });
  if (!checkFeedbackRate(ctx.code)) return res.status(429).json({ ok: false, error: 'Terlalu banyak masukan. Coba lagi nanti.' });
  const set = await getOwnedSet(ctx.code, body.set_id, 'id');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });

  const row = {
    member_code: ctx.code,
    set_id: set.id,
    kind,
    ref: clipText(body.ref, 40).replace(/[^\w:.-]/g, ''),
    rating,
    category: rating < 0 && FEEDBACK_CATEGORIES.includes(body.category) ? body.category : null,
    note: rating < 0 ? clipText(body.note, 1000) || null : null,
    snippet: clipText(body.snippet, 1500) || null,
    // Browser mengirim model yang membuat hasil itu (tersimpan bersama hasilnya); cadangannya model tugas saat ini.
    model: isValidModelId(body.model) ? body.model.trim() : (await resolveModels())[FEEDBACK_TASK[kind]],
    updated_at: new Date().toISOString(),
  };
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/ai_feedback?on_conflict=member_code,set_id,kind,ref`, {
    method: 'POST',
    headers: sbHeaders(key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify(row),
  });
  if (!r.ok) {
    // Tabel belum dibuat (migrasi ai_feedback.sql) → jangan ganggu pengguna, cukup catat.
    console.warn('[ai-partner:feedback]', r.status, (await r.text().catch(() => '')).slice(0, 200));
    return res.status(503).json({ ok: false, error: 'Masukan belum bisa disimpan. Coba lagi nanti.' });
  }
  return res.status(200).json({ ok: true });
}

// Statistik belajar AI Partner milik member sendiri (halaman "Statistik Belajarku").
// Saldo + paket + perkiraan pemakaian, untuk ditampilkan di halaman.
const tokenInfo = async (code, state = null) => {
  // terminUntil: Paket Termin aktif sampai kapan (untuk tawaran Perpanjang); null kalau tidak punya atau gagal dibaca.
  const [st, cfg, news, until] = await Promise.all([state || tokenState(code), getTokenConfig(), tokenNews(code), terminUntil(code).catch(() => null)]);
  return { balance: st?.balance ?? 0, packs: cfg.packs, addons: cfg.addons, guide: tokenGuide(cfg), news,
    ...(cfg.termin ? { termin: cfg.termin, terminUntil: until ? new Date(until).toISOString() : null } : {}) };
};

async function handleStats(ctx, res) {
  const { url, key } = sbConfig();
  const today = new Date().toISOString().slice(0, 10);
  // Ambil 30 hari terakhir, atau sejak awal periode kuota kalau lebih awal.
  const last30 = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const period = quotaPeriod(ctx.aiExpiresAt);
  const month = period.start;
  const since = month < last30 ? month : last30;
  const [setsRes, usageRes] = await Promise.all([
    fetch(`${url}/rest/v1/study_sets?member_code=eq.${encodeURIComponent(ctx.code)}&select=id,title,source_type,flashcards,quiz,quiz_best_score,essay_attempts,created_at&order=created_at.desc&limit=200`, { headers: sbHeaders(key) }),
    fetch(`${url}/rest/v1/ai_usage?member_code=eq.${encodeURIComponent(ctx.code)}&day=gte.${since}&select=day,kind,count`, { headers: sbHeaders(key) }),
  ]);
  const sets = setsRes.ok ? await setsRes.json() : [];
  const usage = usageRes.ok ? await usageRes.json() : [];
  const now = Date.now();

  let cards = 0, mastered = 0, due = 0;
  const quizzes = [];
  const essays = [];
  for (const s of sets) {
    for (const c of Array.isArray(s.flashcards) ? s.flashcards : []) {
      cards++;
      if ((c.box || 1) >= 4) mastered++;
      if (!c.due || Date.parse(c.due) <= now) due++;
    }
    const qLen = Array.isArray(s.quiz) ? s.quiz.length : 0;
    if (qLen && s.quiz_best_score != null) quizzes.push({ title: s.title, pct: Math.round((s.quiz_best_score / qLen) * 100) });
    for (const a of Array.isArray(s.essay_attempts) ? s.essay_attempts : []) essays.push({ title: s.title, skor: a.skor, at: a.at });
  }
  essays.sort((a, b) => (a.at || '').localeCompare(b.at || ''));

  const usageToday = {};
  const usage30 = {};
  const usageMonth = {};
  for (const u of usage) {
    if (u.day >= last30) usage30[u.kind] = (usage30[u.kind] || 0) + u.count;
    if (u.day >= month) usageMonth[u.kind] = (usageMonth[u.kind] || 0) + u.count;
    if (u.day === today) usageToday[u.kind] = u.count;
  }

  const onTokens = ctx.tier === 'pro' && (await tokenMode(ctx));
  const imtihanHolder = onTokens || (ctx.tier === 'pro' && !(await isTrialMember(ctx)) && (await isImtihanHolder(ctx)));
  return res.status(200).json({
    ok: true,
    data: {
      tier: ctx.tier,
      sets: sets.length,
      bySource: sets.reduce((m, s) => ({ ...m, [s.source_type]: (m[s.source_type] || 0) + 1 }), {}),
      cards, mastered, due,
      quizzes: quizzes.slice(0, 20),
      quizAvg: quizzes.length ? Math.round(quizzes.reduce((a, q) => a + q.pct, 0) / quizzes.length) : null,
      essays: essays.slice(-30),
      essayAvg: essays.length ? Math.round((essays.reduce((a, e) => a + e.skor, 0) / essays.length) * 10) / 10 : null,
      usage30,
      usageToday,
      usageMonth,
      // Paket Imtihan: fitur yang sepuasnya tidak ditampilkan di kotak jatah harian.
      limits: ctx.tier === 'pro' ? ((await isTrialMember(ctx)) ? TRIAL_MEMBER_DAILY
        : Object.fromEntries(Object.entries({ ...LIMITS, live: await getLiveDailyLimit() })
          .filter(([k]) => !onTokens && !(imtihanHolder && IMTIHAN_OPEN_KINDS.includes(k))))) : null,
      // Paket Imtihan: tanpa kuota bulanan (hanya batas harian), jadi kotak jatah bulanan tidak ditampilkan.
      monthlyLimits: ctx.tier === 'pro' ? await monthlyLimitsFor(ctx) : null,
      unlimitedMonthly: imtihanHolder,
      tokens: onTokens ? await tokenInfo(ctx.code) : null,
      trialMember: ctx.tier === 'pro' && (await isTrialMember(ctx)),
      quotaPeriodStart: ctx.tier === 'pro' ? period.start : null,
      quotaResetAt: ctx.tier === 'pro' ? period.resetAt : null,
      quotaPerSubscription: !!ctx.aiExpiresAt,
    },
  });
}

async function handleClearChat(ctx, body, res) {
  const mode = body.mode === 'syafawi' ? 'syafawi' : 'tutor';
  const set = await getOwnedSet(ctx.code, body.set_id, 'id,chat');
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const chat = (Array.isArray(set.chat) ? set.chat : []).filter(m => (m.mode || 'tutor') !== mode);
  await updateSet(ctx.code, set.id, { chat });
  return res.status(200).json({ ok: true });
}

/* ── Admin actions ── */

async function handleAdmin(action, req, res, body) {
  if (!verifyToken((req.headers || {})['x-admin-token'])) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }
  const { url, key } = sbConfig();
  const libraryCtx = { code: LIBRARY_OWNER, tier: 'pro', library: true };
  const libraryDeps = { sbConfig, sbHeaders, takeQuota: async () => null, quotaExceeded, consumeQuota, resolveModels, streamAI, requestAI, allowTextOnly: true };
  if (action === 'admin-reference') return manageReferenceBook(body, res, libraryDeps);
  if (action === 'admin-reference-submissions') return manageSubmissions(body, res, libraryDeps);
  if (action === 'admin-material-submissions') return manageMaterialSubmissions(body, res, libraryDeps);
  if (action === 'admin-reference-ilmi') {
    if (!['create','pages','edition','start','chunk','finalize','retry-failed','finish-text'].includes(body.op)) return res.status(400).json({ ok: false, error: 'Perintah pustaka tidak diizinkan.' });
    return handleIlmi(libraryCtx, body, res, libraryDeps);
  }
  if (action === 'admin-reference-view') return handleIlmiView(libraryCtx, body, res, libraryDeps);
  if (action === 'admin-reference-ocr-cache') return handleOcrCache(libraryCtx, body, res);
  if (action === 'admin-reference-ocr-quota') return handleOcrQuota(libraryCtx, res);
  if (action === 'admin-reference-ocr') return handleOcr(libraryCtx, body, res);

  if (action === 'admin-list') {
    const list = (extra) => fetch(
      `${url}/rest/v1/ai_subscriptions?select=id,member_code,product_id,status,mayar_email,mayar_mobile,last_event,last_event_at,updated_at${extra}&order=updated_at.desc&limit=500`,
      { headers: sbHeaders(key) }
    );
    let r = await list(',expires_at');
    if (r.status === 400) r = await list(''); // migrasi mayar_api.sql belum dijalankan
    const data = await r.json();
    return res.status(200).json({ ok: true, data: Array.isArray(data) ? data : [] });
  }

  if (action === 'admin-payments') {
    const r = await fetch(
      `${url}/rest/v1/payment_events?select=created_at,event,product_id,product_name,customer_email,customer_name,amount,handled_as,member_code&order=created_at.desc&limit=100`,
      { headers: sbHeaders(key) }
    );
    const data = await r.json();
    return res.status(200).json({ ok: true, data: Array.isArray(data) ? data : [] });
  }

  if (action === 'admin-checkouts') {
    // tokens: jumlah token paket token (kolom dari migrations/ai_tokens.sql; tanpa kolom itu ambil tanpa tokens).
    const base = 'id,created_at,plan,amount,email,name,member_code,status,paid_via,paid_at,link';
    // talkhis_id: talkhis yang dibeli (plan 'talkhis_bank'); kolom yang belum ada dilewati satu per satu.
    let r = await fetch(`${url}/rest/v1/payment_checkouts?select=${base},tokens,talkhis_id&order=created_at.desc&limit=100`, { headers: sbHeaders(key) });
    if (r.status === 400) r = await fetch(`${url}/rest/v1/payment_checkouts?select=${base},tokens&order=created_at.desc&limit=100`, { headers: sbHeaders(key) });
    if (r.status === 400) r = await fetch(`${url}/rest/v1/payment_checkouts?select=${base}&order=created_at.desc&limit=100`, { headers: sbHeaders(key) });
    let data = r.ok ? await r.json() : [];
    if (!Array.isArray(data)) data = [];
    const titles = await talkhisTitles(data.filter(c => c.plan === 'talkhis_bank').map(c => c.talkhis_id));
    data = data.map(c => (titles[c.talkhis_id] ? { ...c, talkhis_title: titles[c.talkhis_id] } : c));
    return res.status(200).json({ ok: true, data, missing: !r.ok });
  }

  if (action === 'admin-grant') {
    // Model token: akses AI tanpa batas tidak diberikan lagi — admin menambah token (admin-tokens), atau untuk akun tim
    // memakai "Limit khusus per email" dengan bebas kuota (tanpa potongan token).
    if (await tokensOn()) return res.status(400).json({ ok: false, error: 'Model token sudah berlaku: beri token, bukan akses AI tanpa batas. Untuk akun tim, pakai Limit khusus per email → Bebas kuota.' });
    const code = normalizeCode(body.member_code);
    if (!code || !(await isActiveMember(code))) {
      return res.status(400).json({ ok: false, error: 'Kode member tidak ditemukan atau tidak aktif' });
    }
    const now = new Date().toISOString();
    const r = await fetch(`${url}/rest/v1/ai_subscriptions?on_conflict=member_code,product_id`, {
      method: 'POST',
      headers: sbHeaders(key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({
        member_code: code, product_id: 'manual', status: 'active',
        last_event: 'admin.grant', last_event_at: now, updated_at: now,
      }),
    });
    if (!r.ok) throw new Error('Gagal memberi akses');
    return res.status(200).json({ ok: true });
  }

  // Tambah token AI manual (bonus, ganti rugi, akses untuk tim). Dicatat di buku token sebagai 'admin'.
  if (action === 'admin-tokens') {
    const code = normalizeCode(body.member_code);
    const amount = Number(body.amount);
    if (!code || !(await isActiveMember(code))) return res.status(400).json({ ok: false, error: 'Kode member tidak ditemukan atau tidak aktif' });
    if (!Number.isInteger(amount) || amount < 1 || amount > 1000000) return res.status(400).json({ ok: false, error: 'Jumlah token harus angka 1–1.000.000' });
    if (!(await tokensOn())) return res.status(400).json({ ok: false, error: 'Model token belum aktif — jalankan migrations/ai_tokens.sql di Supabase.' });
    const st = await grantTokens(code, amount, 'admin', null);
    if (!st || st.missing) return res.status(500).json({ ok: false, error: 'Gagal menambah token' });
    return res.status(200).json({ ok: true, balance: st.balance });
  }

  // Jadwal isi ulang token bulanan member lama, untuk kolom Paket di Admin → Members.
  if (action === 'admin-token-schedules') {
    if (!(await tokensOn())) return res.status(200).json({ ok: true, on: false, data: {} });
    return res.status(200).json({ ok: true, on: true, data: await legacySchedules() });
  }

  /* Isi token sekarang untuk daftar member (paling banyak 25 per panggilan): jatah bulanan member lama, hadiah Library,
     dan pembelian yang belum masuk. Tanpa ini token baru terisi saat member membuka Talqeeh. Aman diulang (ref unik). */
  if (action === 'admin-token-sync') {
    if (!(await tokensOn())) return res.status(400).json({ ok: false, error: 'Model token belum aktif — jalankan migrations/ai_tokens.sql.' });
    const codes = [...new Set((Array.isArray(body.codes) ? body.codes : []).map(normalizeCode).filter(Boolean))].slice(0, 25);
    const out = {};
    for (const code of codes) {
      await ensureGrants(code, { force: true });
      const st = await tokenState(code);
      if (st && !st.missing) out[code] = st;
    }
    return res.status(200).json({ ok: true, data: out });
  }

  if (action === 'admin-revoke') {
    if (!isStr(body.id)) return res.status(400).json({ ok: false, error: 'id wajib' });
    const now = new Date().toISOString();
    await fetch(`${url}/rest/v1/ai_subscriptions?id=eq.${encodeURIComponent(body.id)}`, {
      method: 'PATCH',
      headers: sbHeaders(key, { Prefer: 'return=minimal' }),
      body: JSON.stringify({ status: 'unsubscribed', last_event: 'admin.revoke', last_event_at: now, updated_at: now }),
    });
    return res.status(200).json({ ok: true });
  }

  // Uji apakah ID model OpenRouter valid & menjawab, sebelum dipakai di Settings.
  if (action === 'admin-test-model') {
    const model = typeof body.model === 'string' ? body.model.trim() : '';
    if (!isValidModelId(model)) return res.status(400).json({ ok: false, error: 'Format ID model tidak valid (contoh: anthropic/claude-sonnet-4-6)' });
    const started = Date.now();
    try {
      const reply = await callAI({
        model, maxTokens: 300, temperature: 0,
        messages: [{ role: 'user', content: 'Terjemahkan ke bahasa Indonesia dalam 1-3 kata saja: الطَّهَارَةُ' }],
      });
      clearModelCache();
      return res.status(200).json({ ok: true, reply: reply.trim().slice(0, 80), ms: Date.now() - started });
    } catch (err) {
      return res.status(200).json({ ok: false, error: `Model tidak bisa dipakai: ${err.message}`.slice(0, 200) });
    }
  }

  if (action === 'admin-models') {
    return res.status(200).json({ ok: true, data: await resolveModels() });
  }

  // Golden set & evaluasi AI (lihat api/_lib/ai-partner/eval.js).
  if (action.startsWith('admin-golden-') || action.startsWith('admin-eval-')) {
    const handled = await handleEvalAdmin(action, body, res);
    if (handled !== null) return handled;
  }

  // Mutu prompt library: masukan pengguna & tinjauan asatidz (lihat api/_lib/prompt-quality.js).
  if (action.startsWith('admin-prompt-')) {
    const handled = await handlePromptQualityAdmin(action, body, res);
    if (handled !== null) return handled;
  }

  return res.status(400).json({ ok: false, error: 'Action tidak valid' });
}

/* Batas fungsi 300 dtk (vercel.json): panggilan AI dihentikan sendiri 10 dtk sebelumnya supaya pengguna mendapat pesan
   yang jelas dan kegagalannya tercatat, bukan fungsi yang dimatikan Vercel. */
export default function handler(req, res) {
  return withAiDeadline(AI_PARTNER_DEADLINE_MS, () => handleAiPartner(req, res));
}

async function handleAiPartner(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-token');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'Method not allowed' }); return; }

  const action = req.query?.action || '';
  const body = await parseBody(req);
  if (!body) { res.status(400).json({ ok: false, error: 'Invalid JSON' }); return; }

  let whoCode = null; // diisi setelah akun dikenali; dipakai pencatatan kegagalan di catch
  try {
    if (action.startsWith('admin-')) return await withAiContext({ code: 'ADMIN', kind: 'admin', detail: action }, () => handleAdmin(action, req, res, body));

    if (action === 'status') {
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.headers['x-real-ip'] || 'unknown';
      if (ip !== 'unknown' && !checkStatusRateLimit(ip)) {
        return res.status(429).json({ ok: false, error: 'Terlalu banyak percobaan.', retry: true });
      }
      let access = await elevateUnlimited(await requireAiTier(req));
      // reason: 'login' = sesi login habis/tidak terbaca (halaman meminta masuk lagi), 'not_member' = belum punya akun aktif.
      const noAccess = (a) => res.status(200).json({ ok: true, active: false, tier: 'none', reason: a.status === 401 ? 'login' : 'not_member' });
      if (!access.ok) return noAccess(access);
      // Model token: akun yang belum punya token mendapat token gratis sekali saat membuka AI Partner (body.welcome).
      if (access.tier === 'trial' && body.welcome === true && (await tokensOn())
        && (await ensureGrants(access.code, { welcome: true }))) {
        access = await elevateUnlimited(await requireAiTier(req));
        if (!access.ok) return noAccess(access);
      }
      if (access.tier === 'pro') {
        const sctx = { code: access.code, tier: 'pro', emails: [access.member?.email, access.user?.email] };
        return res.status(200).json({
          ok: true, active: true, tier: 'pro', expires_at: access.aiExpiresAt || null,
          tokens: (await tokenMode(sctx)) ? await tokenInfo(access.code, access.tokens) : null,
          // Akun "Bebas kuota" (Admin → Settings → Akun khusus): tidak dipotong token, ditampilkan sebagai ∞.
          unlimited: !!(await quotaOverride(sctx))?.noMonthly,
          syafawi: await canSyafawi(sctx),
        });
      }
      const [trial, promptUsed, irabUsed, tutorUsed] = await Promise.all([
        getTrialSetId(access.code), lifetimeUsage(access.code, 'prompt_trial'),
        lifetimeUsage(access.code, TRIAL_TASTE.irab.kind), lifetimeUsage(access.code, TRIAL_TASTE.tutor.kind),
      ]);
      const left = (limit, used) => Math.max(0, limit - (Number.isFinite(used) ? used : limit));
      return res.status(200).json({
        ok: true, active: false, tier: 'trial',
        trial: {
          available: trial.available, used: !!trial.setId, set_id: trial.setId,
          prompt_left: left(promptTrialLimit(access.member?.tier), promptUsed),
          prompt_limit: promptTrialLimit(access.member?.tier),
          member_tier: access.member?.tier || 'library',
          irab_left: left(tasteLimit('irab', access.member?.tier), irabUsed), irab_limit: tasteLimit('irab', access.member?.tier),
          tutor_left: left(tasteLimit('tutor', access.member?.tier), tutorUsed), tutor_limit: tasteLimit('tutor', access.member?.tier),
        },
      });
    }

    // "Prompt ini membantu?" dipakai semua member prompt library, termasuk yang tanpa AI Partner.
    if (action === 'prompt-feedback') {
      const member = await requireMember(req);
      if (!member.ok) return res.status(member.status).json({ ok: false, error: member.reason });
      return await handlePromptFeedback(member.code, body, res);
    }

    const access = await elevateUnlimited(await requireAiTier(req));
    if (!access.ok) return res.status(access.status).json({ ok: false, error: access.reason });
    const ctx = {
      code: access.code, tier: access.tier, aiExpiresAt: access.aiExpiresAt || null, memberTier: access.member?.tier || 'library',
      emails: [access.member?.email, access.user?.email],
    };
    whoCode = ctx.code;
    if (ctx.code === LIBRARY_OWNER) return res.status(403).json({ ok: false, error: 'Pemilik pustaka hanya dapat digunakan melalui panel admin.' });

    if (ctx.tier === 'trial' && PRO_ONLY_ACTIONS.includes(action)) {
      return upgradeRequired(res, action, PRO_ONLY_MESSAGES[action]);
    }

    /* Model token: pemakaian AI pelanggan dipotong dari saldonya setelah tiap panggilan (ai-cost.js). Saldo habis →
       pemakaian baru ditolak di sini. Langkah yang tidak memanggil AI (membuka, mengedit, menghapus) tetap bisa. */
    /* Talkhis (model token): langkah tulis & cek tidak memotong token per panggilan; yang dipotong adalah harga tetap per judul,
       dibayar di muka (op 'reserve' atau saat satu judul pertama kali ditulis), lihat talkhis-fee.js. Pemetaan, latihan, terjemah, dan bagan
       tetap dipotong per panggilan seperti biasa. Biaya tiap panggilan tetap tercatat di ai_cost_log untuk dipantau. */
    const talkhisPrepaid = action === 'talkhis' && ['write', 'check', 'reserve'].includes(String(body.op || ''));
    const metered = ctx.tier === 'pro' && !talkhisPrepaid && (await tokenMode(ctx));
    // Arena AI (kuis dari muqarrar, cerita, halaqah) memakai token: akun Library tanpa token tidak lagi dapat jatah harian gratis.
    if (ctx.tier !== 'pro' && /^battle-(story|quiz|halaqah)$/.test(action) && (await tokensOn())) {
      return upgradeRequired(res, 'battle_tokens', 'Fitur AI di Arena Imtihan memakai token. Isi token dulu di paket Talqeeh, lalu coba lagi.');
    }
    const aiOps = { talkhis: ['map', 'write', 'exercise', 'translate', 'bagan', 'check'], ilmi: ['start', 'chunk', 'finalize', 'ask'], 'soal-pattern': ['match'] }[action];
    if (metered && COST_KIND[action] && (!aiOps || aiOps.includes(String(body.op || '')))) {
      ctx.tokens = access.tokens || await tokenState(ctx.code);
      if (!ctx.tokens) return quotaExceeded(res, COST_KIND[action], 'unavailable', ctx);
      if (ctx.tokens.balance <= 0) return quotaExceeded(res, COST_KIND[action], 'tokens', ctx);
      // Batas pemakaian harian (Admin → token → limits.dailySpend): saldo tidak bisa dihabiskan dalam satu hari.
      if ((await tokensLeftToday(ctx.code)) <= 0) return dailyCapReached(res);
    }

    // Bahasa jawaban pilihan pengguna. Tidak dipakai untuk menyalin teks (OCR, transkripsi) dan hasil yang dipakai bersama
    // banyak pengguna (pola soal per maddah, indeks Ilmi), supaya cache bersamanya tetap berbahasa Indonesia.
    const NO_LANG = ['ocr', 'ocr-quota', 'ocr-cache', 'transcribe', 'soal-pattern'];
    const lang = ['ms', 'en'].includes(body.answerLang) && !NO_LANG.includes(action) && !(action === 'ilmi' && body.op !== 'ask') && !(action === 'generate' && body.kind === 'flashcards' && body.lang === 'ar') && !(['talkhis', 'live-talkhis'].includes(action) && body.op === 'bagan') ? body.answerLang : null;
    const costCtx = { code: ctx.code, kind: COST_KIND[action] || 'other', detail: body.kind || body.mode || body.op || null, metered, lang };
    return await withAiContext(costCtx, async () => { switch (action) {
      case 'ocr':           return await handleOcr(ctx, body, res);
      case 'ocr-quota':     return await handleOcrQuota(ctx, res);
      case 'ocr-cache':     return (await isPayingAi(ctx)) ? await handleOcrCache(ctx, body, res) : res.status(200).json({ ok: true, texts: {} });
      case 'transcribe':    return await handleTranscribe(ctx, body, res);
      case 'live-caption':  return await handleLiveCaption(ctx, body, res);
      case 'live-hear':     return await handleLiveHear(ctx, body, res);
      case 'live-translate': return await handleLiveTranslate(ctx, body, res);
      case 'live-talkhis':  return await handleLiveTalkhis(ctx, body, res);
      case 'live-quota':    return await handleLiveQuota(ctx, res);
      case 'create':        return await handleCreate(ctx, body, res);
      case 'create-batch':  return await handleCreateBatch(ctx, body, res);
      case 'list':          return await handleList(ctx, res);
      case 'get':           return await handleGet(ctx, body, res);
      case 'delete':        return await handleDelete(ctx, body, res);
      case 'generate':      return await handleGenerate(ctx, body, res);
      case 'save-progress': return await handleSaveProgress(ctx, body, res);
      case 'ulang':         return await handleUlang(ctx, body, res, { ambilSemua: ambilSemuaSet, getOwnedSet, updateSet });
      case 'ulang-arab':    return await handleUlangArab(ctx, body, res, { getOwnedSet, updateSet, takeQuota, quotaExceeded, resolveModels, callAIJson, chargeOnSuccess, lembarAsli: pickBankReferences });
      case 'add-cards':     return await handleAddCards(ctx, body, res);
      case 'analyze':       return await handleAnalyze(ctx, body, res);
      case 'grade':         return await handleGrade(ctx, body, res);
      case 'reference-page': return await readReferencePage(body, res, { sbConfig, sbHeaders });
      case 'reference-donate': return await handleReferenceDonation(ctx, body, res, { sbConfig, sbHeaders });
      case 'material-donate': return await handleMaterialDonation(ctx, body, res, { sbConfig, sbHeaders });
      case 'chat':          return await handleChat(ctx, body, res);
      case 'syafawi-report': return await handleSyafawiReport(ctx, body, res);
      case 'tahriri-report': return await handleTahririReport(ctx, body, res);
      case 'grade-soal':    return await handleGradeSoal(ctx, body, res);
      case 'mantiq-case':   return await handleMantiqCase(ctx, body, res, { takeQuota, quotaExceeded });
      case 'muqaranah-ai':  return await handleMuqaranahAi(ctx, body, res, { takeQuota, quotaExceeded, library: { activeBooks: activeReferenceBooks, imtihan: async () => (await isImtihanHolder(ctx)) || !!(await quotaOverride(ctx)), deps: { sbConfig, sbHeaders, resolveModels, requestAI, fetch: (...a) => fetch(...a) } } });
      case 'imtihan-parse': return await handleImtihanParse(ctx, body, res);
      case 'soal-pattern':  return await handleSoalPattern(ctx, body, res, { getOwnedSet, updateSet, sample: (t) => (t.length > SINGLE_PASS_CHARS ? spreadSample(t, SINGLE_PASS_CHARS) : t) });
      case 'speak':         return await handleSpeak(ctx, body, res);
      case 'clear-chat':    return await handleClearChat(ctx, body, res);
      case 'prompt-chat':   return await handlePromptChat(ctx, body, res);
      case 'stats':         return await handleStats(ctx, res);
      case 'feedback':      return await handleFeedback(ctx, body, res);
      case 'battle-story':  return await handleBattleStory(ctx, body, res, { upgradeRequired });
      case 'battle-halaqah': return await handleBattleHalaqah(ctx, body, res, { upgradeRequired });
      case 'battle-quiz':   return await handleBattleQuiz(ctx, body, res, { upgradeRequired, openStream });
      case 'talkhis':       return await handleTalkhis(ctx, body, res, {
        getOwnedSet, saveTalkhis, takeQuota, quotaExceeded, upgradeRequired, getTrialSetId, trialGateOpen, trialGateClosed,
        consumeQuota, resolveModels, requestAI, callAIJson, runAI, sendResult,
        findSharedTalkhis: (content) => findSharedTalkhis(content, { sbConfig, sbHeaders }),
        talkhisFee: {
          // Harga per judul bila akun ini memakai token; 0 = tidak dipotong (coba gratis, akun tim, model lama).
          per: async () => (ctx.tier === 'pro' && (await tokenMode(ctx)) ? ((await getTokenConfig()).fixed?.talkhisTopic || 0) : 0),
          // Yang bisa dipakai = saldo, dibatasi sisa batas harian (judul sisanya bisa dibayar besok).
          balance: async () => { const b = (await tokenState(ctx.code))?.balance; return b == null ? null : Math.min(b, await tokensLeftToday(ctx.code)); },
          charge: async (amount) => (await chargeTokens(ctx.code, amount, 'spend:talkhis_topic')),
        },
      });
      case 'ilmi':          return await handleIlmi(ctx, body, res, {
        sbConfig, sbHeaders, takeQuota, quotaExceeded, consumeQuota, resolveModels, streamAI, requestAI,
      });
      case 'ilmi-view':     return await handleIlmiView(ctx, body, res, { sbConfig, sbHeaders });
      default:              return res.status(400).json({ ok: false, error: 'Action tidak valid' });
    } });
  } catch (err) {
    console.error(`[ai-partner:${action}]`, err.message);
    if (!action.startsWith('admin-')) recordFailure({ code: whoCode, kind: COST_KIND[action] || action, detail: body.op || body.mode || body.kind || null, reason: classifyFailure(err), message: err.message });
    const message = /openrouter|credit|limit|auth|AI /i.test(err.message) ? friendlyAiError(err) : 'Terjadi kesalahan. Coba lagi sebentar.';
    // Kalau balasan bertahap sudah dimulai, header tidak bisa diganti — laporkan lewat stream.
    if (res.headersSent) {
      try { res.write(JSON.stringify({ t: 'error', ok: false, error: message, detail: aiErrorDetail(err) }) + '\n'); res.end(); } catch {}
      return;
    }
    return res.status(500).json({ ok: false, error: message, detail: aiErrorDetail(err) });
  }
}
