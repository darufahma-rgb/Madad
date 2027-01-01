import { NOT_COUPON } from './talkhis-bank.js';
import { businessHealth } from './business-health.js';
import { fetchAnalyticsRows } from './analytics-rows.js';
import { tokensOn } from './tokens.js';
import { computeActivation } from './activation.js';
import { gameFunnel } from './game-funnel.js';
import { dariTabel } from './funnel-simpan.js';
import { asalFunnel } from './asal-funnel.js';
// Agregasi analitik admin: dihitung di server supaya browser admin tidak menerima baris mentah.
import { sbConfig, sbHeaders } from './member.js';
import { readSettings } from './settings.js';
import { resolveModels } from './models.js';
import { CLASS_TRIAL_PRODUCT } from './events.js';

const DAY_MS = 86400000;
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);

/* Perkiraan biaya AI per pemakaian (USD) = ukuran rata-rata permintaan × harga model yang sedang dipakai
   untuk tugas itu (harga diambil dari OpenRouter). Ukuran token masih taksiran — cocokkan dengan
   OpenRouter → Activity setelah ada pemakaian nyata. */
const TOKEN_PROFILE = {
  // Teks Arab ±1 token per karakter (dari log OpenRouter): materi 60rb karakter ≈ 57rb token.
  generate: { in: 42000, out: 2500, tasks: ['default', 'study'] }, // separuh ringkasan/peta/tahriri (±57rb), separuh kartu/kuis/mufradat (±28rb)
  chat:     { in: 12000, out: 900,  tasks: ['chat'] },    // tutor & syafawi — materi di-cache (±10% harga) sebagian besar pesan
  prompt:   { in: 5000,  out: 900,  tasks: ['prompt'] },  // Tanya AI — jawaban ±600 kata
  ocr:      { in: 2000,  out: 1000, tasks: ['vision'] },  // satu foto/halaman
  analyze:  { in: 1500,  out: 500,  tasks: ['arabic'] },  // terjemah & i'rab / harakat
  grade:    { in: 2000,  out: 1000, tasks: ['grade'] },   // nilai satu jawaban tahriri
  talkhis:  { in: 300000, out: 60000, tasks: ['arabic'] }, // satu muqarrar ±100 halaman: peta + ±25 judul + cek
  ilmi:     { in: 320000, out: 90000, tasks: ['ilmi'] },   // Ilmi Index: muqarrar ±100 halaman dibaca per ±3 halaman + JSON
};
const TRANSCRIBE_PER_MINUTE_USD = 0.004; // input audio dihargai berbeda dari teks — taksiran tetap per menit
// Live Caption (diukur Okt 2026, usage.cost OpenRouter): dengar + terjemah Gemini 3.1 Flash-Lite per 2 potongan
// ≈ $0,0064 per menit jatah (mode Akurat ±$0,0275/menit kuliah, dihitung 4 menit jatah).
const LIVE_PER_MINUTE_USD = 0.0064;
const FALLBACK_PRICE = { in: 3, out: 15 }; // $ per 1 juta token (Sonnet 4.6) bila harga model tidak ditemukan

let priceCache = { at: 0, map: null };
const PRICE_CACHE_MS = 6 * 3600 * 1000;
export const modelPrices = async () => {
  if (priceCache.map && Date.now() - priceCache.at < PRICE_CACHE_MS) return priceCache.map;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const r = await fetch('https://openrouter.ai/api/v1/models', { signal: controller.signal });
    clearTimeout(timer);
    const list = (await r.json())?.data || [];
    const map = {};
    for (const m of list) {
      const pin = Number(m?.pricing?.prompt) * 1e6, pout = Number(m?.pricing?.completion) * 1e6;
      if (m?.id && Number.isFinite(pin) && Number.isFinite(pout)) map[m.id] = { in: pin, out: pout };
    }
    if (Object.keys(map).length) priceCache = { at: Date.now(), map };
  } catch {}
  return priceCache.map || {};
};
// OpenRouter menerima "claude-sonnet-4-6" maupun "claude-sonnet-4.6"; daftar harganya memakai titik.
export const priceOf = (prices, id) => prices[id] || prices[String(id).replace(/(\d)-(\d)/g, '$1.$2')] || null;

export const aiCostTable = async () => {
  const [models, prices] = await Promise.all([resolveModels(), modelPrices()]);
  let estimated = false;
  const table = {};
  for (const [kind, p] of Object.entries(TOKEN_PROFILE)) {
    const costs = p.tasks.map(t => {
      const price = priceOf(prices, models[t]);
      if (!price) estimated = true;
      const { in: pin, out: pout } = price || FALLBACK_PRICE;
      return (p.in * pin + p.out * pout) / 1e6;
    });
    table[kind] = +(costs.reduce((a, b) => a + b, 0) / costs.length).toFixed(4);
  }
  table.transcribe = TRANSCRIBE_PER_MINUTE_USD;
  table.live = LIVE_PER_MINUTE_USD;
  table.create = 0;
  return { table, models, prices, pricesMissing: estimated || !Object.keys(prices).length };
};

const fetchAll = async (path) => {
  const { url, key } = sbConfig();
  const result = await fetchAnalyticsRows(path, async pagePath => {
    const r = await fetch(`${url}/rest/v1/${pagePath}`, { headers: sbHeaders(key) });
    return r.ok ? r.json() : null;
  });
  if (result.incomplete) throw new Error('Pengambilan data analitik terputus. Muat ulang; angka sebagian tidak ditampilkan.');
  return result;
};

// Hari pertama biaya AI real tercatat (tabel ai_cost_log). null = belum ada / tabel belum dibuat.
const firstCostDay = async () => {
  const { url, key } = sbConfig();
  try {
    const r = await fetch(`${url}/rest/v1/ai_cost_log?select=day&order=day.asc&limit=1`, { headers: sbHeaders(key) });
    if (!r.ok) return null;
    return (await r.json())?.[0]?.day || null;
  } catch { return null; }
};

// Jumlah baris tanpa mengunduhnya (Content-Range: 0-0/123).
const countRows = async (path) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}&limit=1`, { headers: sbHeaders(key, { Prefer: 'count=exact' }) });
  const total = (r.headers.get('content-range') || '').split('/')[1];
  return r.ok && total && total !== '*' ? parseInt(total, 10) : 0;
};

// Kolom tambahan datang dari migrasi terpisah (ai_partner_v2, free_tier); pakai yang tersedia saja.
const fetchMembers = async () => {
  const base = 'members?select=code,name,email,whatsapp,status,created_at,last_login,auth_user_id';
  for (const extra of [',ai_trial_set_id,tier,free_started_at,ai_tokens,ai_tokens_granted', ',ai_trial_set_id,tier,free_started_at', ',ai_trial_set_id', '']) {
    const result = await fetchAll(base + extra);
    if (!result.missing) return result;
  }
  return { rows: [], missing: true };
};

// expires_at datang dari migrasi mayar_api.sql.
const fetchSubs = async () => {
  const withExpiry = await fetchAll('ai_subscriptions?select=member_code,status,product_id,created_at,expires_at');
  return withExpiry.missing ? fetchAll('ai_subscriptions?select=member_code,status,product_id,created_at') : withExpiry;
};

const inRange = (iso, from, to) => { const d = dayKey(iso); return d >= from && d <= to; };

export async function buildAdminAnalytics(days) {
  const span = [7, 30, 90].includes(days) ? days : 30;
  const today = new Date();
  const to = dayKey(today);
  const from = dayKey(today.getTime() - (span - 1) * DAY_MS);
  const prevTo = dayKey(today.getTime() - span * DAY_MS);
  const prevFrom = dayKey(today.getTime() - (2 * span - 1) * DAY_MS);
  const dayList = Array.from({ length: span }, (_, i) => dayKey(today.getTime() - (span - 1 - i) * DAY_MS));
  const since = `${prevFrom}T00:00:00Z`;

  const [
    members, payments, subs, usage, sets, presence, activity, profiles, settings,
    notesCount, muqaranahCount, soalPaham, soalBelum, feedback, checkouts, costInfo, costLog, realFrom, tokenModel, buyers,
  ] = await Promise.all([
    fetchMembers(),
    fetchAll(`payment_events?select=created_at,event,product_id,product_name,amount,handled_as&created_at=gte.${since}&order=created_at.asc`),
    fetchSubs(),
    fetchAll(`ai_usage?select=member_code,day,kind,count&day=gte.${prevFrom}`),
    fetchAll('study_sets?select=member_code,source_type,created_at'),
    fetchAll('user_presence?select=member_code,days_present'),
    fetchAll('user_maddah_activity?select=maddah_id,opens,prompts_copied'),
    fetchAll('user_profiles?select=profile'),
    readSettings(['mayarLibraryProductId', 'mayarAiProductId']),
    countRows('user_notes?select=member_code'),
    countRows('user_muqaranah?select=member_code'),
    countRows('user_soal_progress?select=member_code&status=eq.paham'),
    countRows('user_soal_progress?select=member_code&status=eq.belum'),
    fetchAll(`ai_feedback?select=member_code,kind,rating,category,note,snippet,model,updated_at&updated_at=gte.${since}&order=updated_at.desc`),
    fetchAll(`payment_checkouts?select=paid_at,library_amount,ai_amount&status=eq.paid&paid_at=gte.${since}&order=paid_at.asc`),
    aiCostTable(),
    fetchAll(`ai_cost_log?select=member_code,day,kind,model,cost_usd,tokens_in,tokens_out&day=gte.${prevFrom}&day=lte.${to}&order=at.asc,id.asc`),
    firstCostDay(),
    tokensOn().catch(() => false),
    // Pembeli AI sepanjang masa (model token: paket token, Paket Imtihan/Rombongan, dan paket AI lama).
    fetchAll('payment_checkouts?select=member_code&status=eq.paid&plan=in.(token,imtihan,rombongan,library_ai,ai)'),
  ]);
  const AI_COST_USD = costInfo.table;

  /* ── Pemasukan ── */
  const libraryId = (settings.mayarLibraryProductId || '').trim();
  const aiId = (settings.mayarAiProductId || '').trim();
  const classify = (p) => {
    if (p.event !== 'payment.received' || !Number.isFinite(p.amount)) return null;
    if (p.handled_as === 'checkout') return null; // dihitung dari payment_checkouts di bawah
    if (p.handled_as === 'library' || (libraryId && p.product_id === libraryId)) return 'library';
    if (aiId && p.product_id === aiId) return 'ai';
    return 'other';
  };
  const revenueByDay = Object.fromEntries(dayList.map(d => [d, { day: d, library: 0, ai: 0 }]));
  const revenue = { library: 0, ai: 0, transactions: 0, prevTotal: 0, otherCount: 0, otherAmount: 0 };
  for (const p of payments.rows) {
    const kind = classify(p);
    if (!kind) continue;
    if (inRange(p.created_at, prevFrom, prevTo)) { if (kind !== 'other') revenue.prevTotal += p.amount; continue; }
    if (!inRange(p.created_at, from, to)) continue;
    if (kind === 'other') { revenue.otherCount++; revenue.otherAmount += p.amount; continue; }
    revenue[kind] += p.amount;
    revenue.transactions++;
    revenueByDay[dayKey(p.created_at)][kind] += p.amount;
  }
  // Tagihan Mayar API: satu pembayaran bisa berisi Library + AI sekaligus.
  for (const c of checkouts.rows) {
    const lib = c.library_amount || 0;
    const ai = c.ai_amount || 0;
    if (inRange(c.paid_at, prevFrom, prevTo)) { revenue.prevTotal += lib + ai; continue; }
    if (!inRange(c.paid_at, from, to)) continue;
    revenue.library += lib;
    revenue.ai += ai;
    revenue.transactions++;
    revenueByDay[dayKey(c.paid_at)].library += lib;
    revenueByDay[dayKey(c.paid_at)].ai += ai;
  }
  revenue.total = revenue.library + revenue.ai;
  revenue.byDay = Object.values(revenueByDay);
  revenue.checkoutsReady = !checkouts.missing;

  /* ── Member ── */
  const m = members.rows;
  const nameOf = Object.fromEntries(m.map(x => [x.code, x.name || x.email || x.code]));
  const newByDay = Object.fromEntries(dayList.map(d => [d, 0]));
  let newPrev = 0;
  for (const x of m) {
    if (!x.created_at) continue;
    const d = dayKey(x.created_at);
    if (d in newByDay) newByDay[d]++;
    else if (d >= prevFrom && d <= prevTo) newPrev++;
  }
  const loginWithin = (n) => m.filter(x => x.last_login && Date.now() - Date.parse(x.last_login) <= n * DAY_MS).length;
  const presentByDay = Object.fromEntries(dayList.map(d => [d, 0]));
  const activeInWindow = new Set();
  for (const p of presence.rows) {
    for (const d of (Array.isArray(p.days_present) ? p.days_present : [])) {
      if (d in presentByDay) { presentByDay[d]++; activeInWindow.add(p.member_code); }
    }
  }
  const faculty = {};
  const level = {};
  for (const { profile } of profiles.rows) {
    if (!profile?.onboarded) continue;
    const f = profile.faculty || (profile.level?.startsWith?.('s2') ? 's2' : 'lainnya');
    faculty[f] = (faculty[f] || 0) + 1;
    if (profile.level) level[profile.level] = (level[profile.level] || 0) + 1;
  }
  const isFree = (x) => x.tier === 'free';
  const freeStarted = m.filter(x => x.free_started_at);
  const freeConverted = freeStarted.filter(x => !isFree(x) && x.status === 'active').length;
  const membersOut = {
    total: m.length,
    active: m.filter(x => x.status === 'active').length,
    paid: m.filter(x => x.status === 'active' && !isFree(x)).length,
    free: m.filter(x => x.status === 'active' && isFree(x)).length,
    freeStarted: freeStarted.length,
    freeConverted,
    freeConversionRate: freeStarted.length ? freeConverted / freeStarted.length : null,
    freeNewInRange: freeStarted.filter(x => inRange(x.free_started_at, from, to)).length,
    googleLinked: m.filter(x => x.auth_user_id).length,
    pinPending: m.filter(x => x.status === 'active' && !x.auth_user_id).length,
    newInRange: Object.values(newByDay).reduce((a, b) => a + b, 0),
    newPrev,
    newByDay: dayList.map(d => ({ day: d, count: newByDay[d] })),
    login7: loginWithin(7),
    login30: loginWithin(30),
    presentByDay: dayList.map(d => ({ day: d, count: presentByDay[d] })),
    activeInRange: activeInWindow.size,
    faculty, level,
  };

  /* ── AI Partner ── */
  const nowIso = new Date().toISOString();
  // Trial kelas gratis, jadi tidak dihitung sebagai pelanggan maupun pembeli.
  const paidOrManual = subs.rows.filter(s => s.product_id !== CLASS_TRIAL_PRODUCT);
  const activeSubs = new Set(paidOrManual.filter(s => s.status === 'active' && (!s.expires_at || s.expires_at > nowIso)).map(s => s.member_code));
  const everPaid = new Set(paidOrManual.filter(s => s.product_id !== 'manual').map(s => s.member_code));
  const trialMembers = m.filter(x => x.ai_trial_set_id);
  const trialConverted = trialMembers.filter(x => everPaid.has(x.code)).length;

  const kinds = Object.keys(AI_COST_USD).filter(k => k !== 'create');
  const usageByDay = Object.fromEntries(dayList.map(d => [d, Object.fromEntries(kinds.map(k => [k, 0]))]));
  const usageByKind = Object.fromEntries([...kinds, 'create'].map(k => [k, 0]));
  /* Biaya: hari sejak ai_cost_log mulai mencatat memakai biaya real per panggilan dari OpenRouter; hari sebelumnya
     memakai perkiraan (jumlah pemakaian × rata-rata biaya per fitur). Jumlah pemakaian ("x") selalu dari ai_usage. */
  const realDay = (day) => !!realFrom && day >= realFrom;
  const perMember = {};
  const member = (code) => (perMember[code] ||= { code, count: 0, cost: 0 });
  const costAcc = Object.fromEntries(kinds.map(k => [k, 0]));
  let costPrev = 0;
  for (const raw of usage.rows) {
    // Tanya AI akun coba gratis tercatat terpisah, tapi biayanya sama dengan Tanya AI biasa.
    const u = raw.kind === 'prompt_trial' ? { ...raw, kind: 'prompt' } : raw;
    if (!(u.kind in AI_COST_USD)) continue; // hanya pemakaian model AI
    const cost = realDay(u.day) ? 0 : AI_COST_USD[u.kind] * u.count;
    if (u.day >= prevFrom && u.day <= prevTo) { costPrev += cost; continue; }
    if (!(u.day in usageByDay)) continue;
    if (u.kind in usageByKind) usageByKind[u.kind] += u.count;
    if (u.kind in usageByDay[u.day]) usageByDay[u.day][u.kind] += u.count;
    if (u.kind in costAcc) costAcc[u.kind] += cost;
    const pm = member(u.member_code);
    pm.count += u.count;
    pm.cost += cost;
  }
  // Baris yang biayanya tidak terkirim (stream terputus) dihitung dari token × harga model.
  const rowCost = (r) => {
    if (r.cost_usd != null && Number.isFinite(Number(r.cost_usd))) return Number(r.cost_usd);
    const p = priceOf(costInfo.prices || {}, r.model) || FALLBACK_PRICE;
    return ((Number(r.tokens_in) || 0) * p.in + (Number(r.tokens_out) || 0) * p.out) / 1e6;
  };
  let realCost = 0;
  for (const r of costLog.missing ? [] : costLog.rows) {
    const cost = rowCost(r);
    if (r.day >= prevFrom && r.day <= prevTo) { costPrev += cost; continue; }
    if (r.day < from || r.day > to) continue;
    realCost += cost;
    costAcc[r.kind] = (costAcc[r.kind] || 0) + cost;
    // ADMIN/system bukan member: masuk total & per fitur, tidak masuk daftar pengguna.
    if (r.member_code !== 'ADMIN' && r.member_code !== 'system') member(r.member_code).cost += cost;
  }
  const costByKind = Object.fromEntries(Object.entries(costAcc).map(([k, v]) => [k, +v.toFixed(2)]));
  const setsInRange = sets.rows.filter(s => inRange(s.created_at, from, to));
  const bySource = {};
  for (const s of setsInRange) bySource[s.source_type] = (bySource[s.source_type] || 0) + 1;

  /* Model token: "pelanggan aktif" = member yang saldo tokennya masih ada; "berlangganan" = pernah membeli AI (token,
     Paket Imtihan/Rombongan, atau paket AI lama). Token beredar = sisa token semua member = biaya AI paling besar
     yang masih bisa terpakai. */
  const buyerCodes = new Set((buyers.rows || []).map(r => r.member_code).filter(Boolean));
  const tokenBalances = m.map(x => Number(x.ai_tokens) || 0);
  const tokenHolders = tokenBalances.filter(b => b > 0).length;
  const tokensOutstanding = tokenBalances.reduce((a, b) => a + (b > 0 ? b : 0), 0);
  const tokenTrialConverted = trialMembers.filter(x => buyerCodes.has(x.code) || everPaid.has(x.code)).length;
  const aiOut = {
    tokenModel: !!tokenModel,
    tokenHolders,
    tokensOutstanding,
    tokenBuyers: buyerCodes.size,
    activeSubscribers: tokenModel ? tokenHolders : activeSubs.size,
    trialsStarted: trialMembers.length,
    trialConverted: tokenModel ? tokenTrialConverted : trialConverted,
    conversionRate: trialMembers.length ? (tokenModel ? tokenTrialConverted : trialConverted) / trialMembers.length : null,
    usageByKind,
    usageByDay: dayList.map(d => ({ day: d, ...usageByDay[d] })),
    costByKind,
    estCostUsd: +Object.values(costByKind).reduce((a, b) => a + b, 0).toFixed(2),
    estCostPrevUsd: +costPrev.toFixed(2),
    // 'real' = seluruh periode memakai biaya real; 'partial' = sebagian; 'estimate' = belum ada catatan real.
    costSource: !realFrom ? 'estimate' : realFrom <= from ? 'real' : 'partial',
    costRealFrom: realFrom,
    costRealUsd: +realCost.toFixed(2),
    costModels: costInfo.models,
    costPricesMissing: costInfo.pricesMissing,
    transcribeMinutes: usageByKind.transcribe,
    setsCreated: setsInRange.length,
    setsTotal: sets.rows.length,
    bySource,
    topUsers: Object.values(perMember).sort((a, b) => b.cost - a.cost).slice(0, 8)
      .map(u => ({ ...u, name: nameOf[u.code] || u.code, cost: +u.cost.toFixed(2), subscribed: activeSubs.has(u.code) })),
    migrated: !members.missing && !sets.missing,
  };

  /* ── Library ── */
  const maddah = {};
  for (const a of activity.rows) {
    const x = maddah[a.maddah_id] ||= { id: a.maddah_id, opens: 0, prompts: 0 };
    x.opens += a.opens || 0;
    x.prompts += a.prompts_copied || 0;
  }
  const maddahList = Object.values(maddah);
  const libraryOut = {
    totalOpens: maddahList.reduce((a, x) => a + x.opens, 0),
    totalPrompts: maddahList.reduce((a, x) => a + x.prompts, 0),
    topMaddah: maddahList.sort((a, b) => b.opens - a.opens).slice(0, 10),
    notes: notesCount,
    muqaranah: muqaranahCount,
    soal: { paham: soalPaham, belum: soalBelum },
  };

  /* ── Kualitas AI (masukan 👍/👎 dari member) ── */
  const fbNow = feedback.rows.filter(f => inRange(f.updated_at, from, to));
  const fbPrev = feedback.rows.filter(f => inRange(f.updated_at, prevFrom, prevTo));
  const positiveRate = (rows) => (rows.length ? rows.filter(f => f.rating > 0).length / rows.length : null);
  const byKind = {};
  for (const f of fbNow) {
    const k = byKind[f.kind] ||= { kind: f.kind, up: 0, down: 0 };
    if (f.rating > 0) k.up++; else k.down++;
  }
  const byModel = {};
  for (const f of fbNow) {
    const k = byModel[f.model || 'tidak diketahui'] ||= { model: f.model || 'tidak diketahui', up: 0, down: 0 };
    if (f.rating > 0) k.up++; else k.down++;
  }
  const categories = {};
  for (const f of fbNow) if (f.rating < 0 && f.category) categories[f.category] = (categories[f.category] || 0) + 1;
  const qualityOut = {
    migrated: !feedback.missing,
    total: fbNow.length,
    up: fbNow.filter(f => f.rating > 0).length,
    down: fbNow.filter(f => f.rating < 0).length,
    positiveRate: positiveRate(fbNow),
    positiveRatePrev: positiveRate(fbPrev),
    byKind: Object.values(byKind).sort((a, b) => (b.up + b.down) - (a.up + a.down)),
    byModel: Object.values(byModel).sort((a, b) => (b.up + b.down) - (a.up + a.down)),
    categories,
    reports: fbNow.filter(f => f.rating < 0).slice(0, 25).map(f => ({
      kind: f.kind, category: f.category, note: f.note, snippet: f.snippet, model: f.model,
      at: f.updated_at, name: nameOf[f.member_code] || f.member_code,
    })),
  };

  /* Mode Imtihan sebagai pintu masuk gratis: berapa orang membuka, mengisi jadwal, membuat rencana (sendiri atau dari
     jadwal angkatan), membagikan jadwal, mulai tugas, kena kunci paket, dan akhirnya membayar. "Bayar" = akun pembuat
     rencana (yang sudah login saat tercatat) yang punya pembayaran lunas di periode ini. */
  const imtihanFunnel = (rows, checkouts) => {
    const im = rows.filter(r => r.event === 'imtihan');
    const uniq = (d) => new Set(im.filter(r => r.detail === d).map(r => r.visitor)).size;
    const planners = new Set(im.filter(r => (r.detail === 'plan' || r.detail === 'import') && r.member_code).map(r => r.member_code));
    const paid = new Set(checkouts.filter(c => c.status === 'paid' && c.member_code).map(c => c.member_code));
    return {
      ...Object.fromEntries(['view', 'schedule', 'lib_use', 'lib_save', 'plan', 'import', 'share', 'task', 'paywall', 'buy_click', 'score_share', 'landing_cta'].map(d => [d, uniq(d)])),
      plannersLoggedIn: planners.size,
      paid: [...planners].filter(c => paid.has(c)).length,
    };
  };

  /* ── Corong konversi ──
     Jumlah orang unik per tahap dalam periode ini. Kunjungan, buka Gabung, dan kena batas gratis dari funnel_events
     (ID pengunjung acak); daftar, profil, coba AI dari members & user_profiles (pendaftar periode ini); mulai bayar &
     bayar dari payment_checkouts. Tiap tahap bisa berasal dari sumber berbeda, jadi ini corong per periode, bukan
     kohort yang dilacak orang per orang. */
  // Langkah Talqeeh World diambil terpisah: barisnya banyak, dan kalau gagal analitik yang lain tetap harus tampil.
  const [fev, gev, chk, prof, paidHistory] = await Promise.all([
    fetchAll(`funnel_events?select=day,event,detail,visitor,member_code&detail=not.like.game_*&day=gte.${from}&day=lte.${to}&order=id.asc`),
    fetchAll(`funnel_events?select=day,event,detail,visitor&event=eq.visit&detail=like.game_*&day=gte.${from}&day=lte.${to}&order=id.asc`).catch(() => null),
    fetchAll(`payment_checkouts?select=created_at,email,member_code,status&created_at=gte.${from}T00:00:00Z${NOT_COUPON}`),
    fetchAll('user_profiles?select=member_code,profile'),
    fetchAll(`payment_checkouts?select=id,member_code,amount,paid_at&status=eq.paid&order=paid_at.asc,id.asc${NOT_COUPON}`),
  ]);
  fev.rows = fev.rows.map(dariTabel);
  const uniqVisitors = (events) => new Set(fev.rows.filter(r => events.includes(r.event)).map(r => r.visitor)).size;
  const signups = m.filter(x => x.created_at && inRange(x.created_at, from, to));
  const onboardedCodes = new Set(prof.rows.filter(p => p.profile?.onboarded).map(p => p.member_code));
  const buyerKey = (c) => c.member_code || String(c.email || '').toLowerCase();
  const chkRows = chk.rows.filter(c => inRange(c.created_at, from, to));
  const paywallBy = {};
  for (const r of fev.rows) {
    if (r.event !== 'paywall') continue;
    (paywallBy[r.detail || 'lainnya'] ||= new Set()).add(r.visitor);
  }
  /* Aktivasi: dari akun baru di periode ini, siapa yang benar-benar sampai ke hasil pertama? Daftar yang macet dilengkapi
     kontak supaya bisa disapa langsung (dengan WA yang sudah dikumpulkan lewat pop-up komunitas). */
  const act = computeActivation(signups, sets.rows, costLog.rows);
  const health = businessHealth({signups, costs: costLog.rows, payments: paidHistory.rows, from, to});
  health.available = !costLog.missing && !paidHistory.missing;
  const funnel = {
    ready: !fev.missing,
    steps: [
      { id: 'visit',     label: 'Pengunjung',            n: uniqVisitors(['visit']),                         src: 'events' },
      { id: 'signup',    label: 'Daftar akun',           n: signups.length,                                 src: 'members' },
      { id: 'onboarded', label: 'Isi profil belajar',    n: signups.filter(x => onboardedCodes.has(x.code)).length, src: 'members' },
      { id: 'tried_ai',  label: 'Coba AI Partner',       n: signups.filter(x => x.ai_trial_set_id).length,  src: 'members' },
      { id: 'made_set',  label: 'Mengunggah materi',     n: act.madeSet, src: 'members' },
      { id: 'ai_result', label: 'Mendapat hasil AI',     n: act.gotResult, src: 'members' },
      { id: 'paywall',   label: 'Kena batas gratis',     n: uniqVisitors(['paywall']),                       src: 'events' },
      { id: 'view_join', label: 'Lihat paket',           n: uniqVisitors(['view_gabung', 'view_join']),      src: 'events' },
      { id: 'checkout',  label: 'Mulai bayar',           n: new Set(chkRows.map(buyerKey)).size,             src: 'checkouts' },
      { id: 'paid',      label: 'Bayar',                 n: new Set(chkRows.filter(c => c.status === 'paid').map(buyerKey)).size, src: 'checkouts' },
    ],
    stuck: act.stuck, stuckTotal: act.stuckTotal,
    clickPay: uniqVisitors(['click_pay']),
    // Arena Imtihan sebagai corong: pemain, yang membagikan ke WA, dan yang membuka paket dari layar lulus.
    arena: Object.fromEntries(['play', 'share', 'cta', 'ai_partner'].map(d => [d, new Set(fev.rows.filter(r => r.event === 'arena' && r.detail === d).map(r => r.visitor)).size])),
    // "Coba dalam 1 menit" (/mulai): berapa orang yang membuka, menyelesaikan latihan, lalu memilih AI atau unggah materi sendiri.
    starter: Object.fromEntries(['view', 'quiz_done', 'ai_click', 'ai_created', 'no_token', 'upload_click', 'offer_view', 'offer_click'].map(d => [d, new Set(fev.rows.filter(r => r.event === 'starter' && r.detail === d).map(r => r.visitor)).size])),
    paywallBy: Object.fromEntries(Object.entries(paywallBy).map(([k, v]) => [k, v.size])),
    imtihan: imtihanFunnel(fev.rows, chkRows),
    // Fitur dan tombol lain yang hanya dihitung orangnya.
    lain: Object.fromEntries(['view_live_caption', 'view_ilmi_index', 'tutorial_video', 'kanvas_open', 'selftest', 'coupon', 'wa_prompt'].map(e => [e, uniqVisitors([e])])),
    asal: asalFunnel(fev.rows, signups, paidHistory.rows, from, to),
    game: gev && !gev.missing ? gameFunnel(gev.rows, to) : null,
  };

  return { range: { days: span, from, to }, revenue, members: membersOut, ai: aiOut, library: libraryOut, quality: qualityOut, costTable: AI_COST_USD, funnel, health };
}
