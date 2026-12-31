// Pembayaran lewat Mayar Headless API V2 — tagihan dibuat per pembeli, tanpa produk di dashboard Mayar.
// Alur: createCheckout → pembeli bayar di link Mayar → webhook payment.received (atau cek status dari
// halaman Gabung) → fulfillCheckout mengaktifkan Library dan/atau menambah 30 hari AI Partner.
import crypto from 'crypto';
import { sbConfig, sbHeaders, newMemberCode } from './member.js';
import { readSettings } from './settings.js';
import { getLiveEvents, CLASS_TRIAL_PRODUCT, CLASS_TRIAL_HOURS, CLASS_TRIAL_DEFAULT_MAX } from './events.js';
import { ensureGrants, tokensOn, getTokenConfig } from './tokens.js';
import { LANGSUNG_MULAI, NAMA_LANGSUNG, langsungOn, TERMIN_MULAI, TERMIN_BULAN, HARGA_LAMA, PAKET_TERMIN, hargaUtama, namaUtama } from '../../src/termin.js';

// Samakan dengan LIBRARY_PRICE di src/layout.jsx.
export const LIBRARY_PRICE_IDR = 63000;
export const AI_PERIOD_DAYS = 30;
export const AI_PRODUCT_ID = 'talqeeh-ai-30hari';
/* Perpanjang AI Partner (paket 'ai') untuk member yang sudah punya Library, termasuk pemegang Paket Imtihan yang
   masanya habis: harga tetap per 30 hari, tidak ikut harga AI bulanan di Settings (yang hanya untuk paket Library + AI).
   Samakan dengan AI_RENEW_PRICE_IDR di src/layout.jsx. */
export const AI_RENEW_PRICE_IDR = 75000;
export const CHECKOUT_PLANS = ['library', 'library_ai', 'ai', 'imtihan', 'rombongan', 'talkhis_1', 'talkhis_3', 'token', 'talkhis_bank'];
/* 'talkhis_bank' = membeli satu talkhis di Bank Talkhis (api/_lib/talkhis-bank.js). Tidak mengaktifkan Library atau token;
   aksesnya dibaca langsung dari tagihan lunas ini (boughtTalkhis). Harga & talkhis-nya ditentukan server (api/login.js). */
/* 'token' = paket token AI (api/_lib/tokens.js): menambah saldo token dan membuka Library selamanya bagi yang belum punya.
   Sejak model token berlaku, 'library_ai', 'ai', dan tambahan talkhis tidak dijual lagi (ditolak di api/login.js);
   'imtihan' & 'rombongan' tetap ada sebagai paket token besar supaya kupon, mitra, dan tautan kekeluargaan tetap jalan. */
export const TOKEN_MODE_CLOSED_PLANS = ['library_ai', 'ai', 'talkhis_1', 'talkhis_3'];
/* Tambahan talkhis untuk pemegang Paket Imtihan yang jatah talkhisnya habis (migrations/talkhis_addon.sql).
   Samakan dengan TALKHIS_ADDONS di src/pages/ai-partner-talkhis.jsx. Biaya AI terburuk ±$2,7 per muqarrar 40 judul. */
export const TALKHIS_ADDONS = {
  talkhis_1: { credits: 1, price: 39000 },
  talkhis_3: { credits: 3, price: 99000 },
};
export const isTalkhisAddon = (plan) => Object.prototype.hasOwnProperty.call(TALKHIS_ADDONS, plan);
// Paket Imtihan: Library selamanya + AI Partner 2 bulan dengan satu harga.
// Samakan dengan IMTIHAN_PRICE_IDR dan IMTIHAN_AI_DAYS di src/layout.jsx.
// Kalau Paket Termin dijadwalkan, harganya mengikuti paket itu (hargaUtama, src/termin.js).
export const IMTIHAN_PRICE_IDR = HARGA_LAMA;
export const IMTIHAN_AI_DAYS = 60;
// Tagihan & kode rombongan yang dibuat sebelum paket dipersingkat tetap mendapat masa yang dijanjikan saat dibeli.
export const IMTIHAN_LEGACY_DAYS = 120;
export const IMTIHAN_SHORTENED_AT = '2026-11-05T00:00:00Z';
export const imtihanDaysFor = (createdAt) => {
  const t = Date.parse(createdAt || '');
  return Number.isFinite(t) && t < Date.parse(IMTIHAN_SHORTENED_AT) ? IMTIHAN_LEGACY_DAYS : IMTIHAN_AI_DAYS;
};
/* Event promo Paket Imtihan & Paket Rombongan diatur di Admin → Settings (api/_lib/events.js). Di luar event,
   harga normal berlaku otomatis. */
export const imtihanPrice = async (now = Date.now()) => Math.min((await getLiveEvents(now)).imtihan?.price || Infinity, hargaUtama(now));

const LIFETIME_EXPIRY = '2099-12-31';
const CHECKOUT_TTL_MS = 24 * 3600 * 1000;
const REUSE_WINDOW_MS = 20 * 3600 * 1000;   // tagihan yang masih pending dipakai ulang, tidak dibuat baru
const STATUS_CHECK_GAP_MS = 8000;           // cek status ke Mayar paling cepat tiap 8 detik per tagihan
const AI_PRICE_MIN = 5000;
const AI_PRICE_MAX = 2000000;

const PLAN_TITLES = {
  library:    'Talqeeh Library',
  library_ai: `Talqeeh Library + AI Partner ${AI_PERIOD_DAYS} hari`,
  ai:         `Talqeeh AI Partner ${AI_PERIOD_DAYS} hari`,
  imtihan:    `Talqeeh Paket Imtihan (Library + AI Partner ${IMTIHAN_AI_DAYS} hari)`,
  talkhis_1:  'Talqeeh Tambahan Talkhis 1 muqarrar',
  talkhis_3:  'Talqeeh Tambahan Talkhis 3 muqarrar',
};
const talkhisTitle = (t) => `Talqeeh Talkhis ${String(t?.maddah || '').trim()}${t?.title ? ` — ${String(t.title).trim()}` : ''}`.slice(0, 150);
const rombonganTitle = (seats) => `Talqeeh Paket Rombongan ${seats} orang (${namaUtama()})`;
/* Judul tagihan di Mayar (tampil di email "Pembayaran Diterima") memakai nama paket yang sama dengan toko token di aplikasi,
   plus isi tokennya: "Talqeeh Paket Muraja'ah (35.000 token AI)", "Talqeeh Isi Ulang Ringan (35.000 token AI)",
   "Talqeeh Paket Imtihan (Library + 75.000 token AI + bulan depan diisi sampai 35.000)". Sebelum model token berlaku,
   Paket Imtihan tetap memakai judul masa hari (PLAN_TITLES.imtihan). */
const idNum = (n) => String(Math.max(0, Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const tokenContents = ({ tokens, months, refill } = {}) => {
  const more = (Number(months) || 1) - 1;
  const monthly = more > 0 && Number(refill) > 0;
  return `${idNum(tokens)} token AI${monthly ? ` + ${more === 1 ? 'bulan depan' : `${more} bulan berikutnya`} diisi sampai ${idNum(refill)}` : ''}`;
};
const tokenTitle = (pack) => `Talqeeh ${String(pack?.name || 'Paket Token').trim()} (${tokenContents(pack)})`;
export const imtihanTokenTitle = (grant) => `Talqeeh ${Number(grant?.months) >= TERMIN_BULAN ? PAKET_TERMIN.name : langsungOn() && !(Number(grant?.refill) > 0) ? NAMA_LANGSUNG : 'Paket Imtihan'} (Library + ${tokenContents(grant)})`;
export const planTitle = (plan, seats, pack, tokenGrant) => {
  if (plan === 'rombongan') return rombonganTitle(seats);
  if (plan === 'token') return tokenTitle(pack);
  if (plan === 'talkhis_bank') return talkhisTitle(pack);
  if (plan === 'imtihan' && tokenGrant?.tokens) return imtihanTokenTitle(tokenGrant);
  return PLAN_TITLES[plan];
};

/* ── Mayar API ── */

export const mayarConfigured = () => !!(process.env.MAYAR_API_KEY || '').trim();

const mayarBase = () => (/^(1|true|yes)$/i.test(process.env.MAYAR_SANDBOX || '')
  ? 'https://api.mayar.io/hl/v2'
  : 'https://api.mayar.id/hl/v2');

export class MayarError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// Body `statusCode` yang menentukan hasil, walau status HTTP-nya berbeda (docs Mayar V2).
export async function mayarRequest(path, { method = 'GET', body, timeoutMs = 15000 } = {}) {
  const key = (process.env.MAYAR_API_KEY || '').trim();
  if (!key) throw new MayarError('MAYAR_API_KEY belum diisi', 0);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(`${mayarBase()}${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    // Waktu habis saat isi jawaban masih dikirim tetap dihitung waktu habis, bukan jawaban kosong.
    const json = await r.json().catch((err) => { if (err?.name === 'AbortError') throw err; return null; });
    const status = Number(json?.statusCode) || r.status;
    if (!r.ok || status >= 400) {
      const msg = json?.messages || json?.message || `HTTP ${r.status}`;
      throw new MayarError(`Mayar ${path}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`.slice(0, 300), status);
    }
    return json?.data ?? null;
  } finally {
    clearTimeout(timer);
  }
}

/* Gangguan sesaat di server Mayar: coba lagi otomatis sebelum menyerah, lalu beri tahu pembeli bahwa Mayar yang sedang gangguan.
   Kasus nyata 21 Des 2026, 09.04–09.21 Kairo: 13x HTTP 500 "Cannot read properties of null (reading 'incr')" dari server Mayar;
   17 Des 2026: HTTP 404/502. Waktu habis (AbortError) tidak diulang di sini: tagihannya mungkin sudah jadi di Mayar, jadi
   createCheckout mencarinya dulu (findMayarInvoice). "Duplicate request" tidak diulang karena Mayar minta tunggu 1 menit.
   401 ikut diulang: Mayar kadang menjawab "Unauthorized" sesaat walau kuncinya benar (3 pembeli, terakhir 29 Des 2026), dan
   permintaan yang ditolak begitu belum membuat tagihan. */
export const MAYAR_RETRY_DELAYS_MS = [800, 2000];
export function isTransientMayarError(err) {
  if (err instanceof MayarError) return (err.status >= 500 || err.status === 404 || err.status === 401) && !/duplicate/i.test(err.message);
  return err?.name === 'TypeError';   // fetch gagal tersambung
}
export function isMayarOutage(err) {
  return isTransientMayarError(err) || err?.name === 'AbortError';
}
/* Mayar menolak tagihan kembar dalam 1 menit (HTTP 429). Kasus nyata 25 Des 2026: tombol bayar tertekan 4x hampir bersamaan,
   satu tagihan jadi dan tiga ditolak. Ini bukan gangguan Mayar: pembeli diberi tagihan yang sudah jadi (createCheckout). */
export const isDuplicateMayarError = (err) => err instanceof MayarError && /duplicate/i.test(err.message);
const DUPLICATE_WAIT_TRIES = 8, DUPLICATE_WAIT_MS = 1000;
// budgetMs: coba ulang hanya kalau masih jauh dari batas 60 detik fungsi /api/login (vercel.json).
export async function withMayarRetry(fn, { delays = MAYAR_RETRY_DELAYS_MS, budgetMs = 10000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const start = Date.now();
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i >= delays.length || !isTransientMayarError(err) || Date.now() - start + delays[i] > budgetMs) throw err;
      await sleep(delays[i]);
    }
  }
}

/* Mayar lambat menjawab (kasus nyata 29–30 Des 2026: pembeli gagal dapat link karena Mayar diam 15 detik). Mayar tidak punya
   kunci anti-dobel, jadi urutannya: cari dulu tagihan yang mungkin sudah jadi, baru buat lagi. */
const CREATE_BUDGET_MS = 45000, FIRST_TRY_MS = 12000, SECOND_TRY_MS = 15000, LOOKUP_MS = 6000;
// Jawaban yang tidak memastikan tagihannya jadi atau tidak: waktu habis, atau sukses tapi tanpa link.
const isUnclearMayarError = (err) => err?.name === 'AbortError' || err?.name === 'MayarNoLink';

/* Cari tagihan yang sudah jadi di Mayar tapi link-nya tidak sampai ke Talqeeh. Dikenali dari nomor tagihan Talqeeh di redirectUrl
   (/?checkout=<id>); kalau tidak ada, dari keterangan (memuat email pembeli & isi paket) + harga + waktu dibuat.
   Mengembalikan { checkoutId, mayarId, link }, atau null. */
export async function findMayarInvoice({ checkoutId, description, amount, since, timeoutMs = LOOKUP_MS }) {
  const list = await mayarRequest('/payments?status=unpaid&limit=50', { timeoutMs });
  if (!Array.isArray(list)) return null;
  const ownerOf = (p) => /[?&]checkout=([0-9a-f-]{36})/i.exec(p?.redirectUrl || '')?.[1]
    || (Array.isArray(p?.transactions) ? p.transactions : []).map(x => x?.extraData?.checkoutId).find(v => typeof v === 'string') || null;
  const found = list.find(p => ownerOf(p) === checkoutId)
    || list.find(p => p?.description === description && Number(p.amount) === amount && Number(p.createdAt) >= since);
  if (!found?.id) return null;
  // Daftar hanya memuat potongan link; alamat lengkapnya ada di detail.
  const detail = await mayarRequest(`/payments/${encodeURIComponent(found.id)}`, { timeoutMs });
  const link = [detail?.linkUrl, detail?.linkPayment, detail?.link].find(v => /^https:\/\//i.test(v || ''));
  return link ? { checkoutId: ownerOf(found) || checkoutId, mayarId: found.id, link } : null;
}

/* Tes admin: apakah tagihan metode QRIS mengembalikan kode QRIS (untuk menampilkan QR langsung di Talqeeh)?
   Membuat SATU tagihan uji Rp1.000 yang kedaluwarsa 15 menit, lalu mengembalikan jawaban Mayar apa adanya
   (create + detail). Tidak menyentuh tabel Talqeeh. */
export async function probeMayarQris() {
  const key = (process.env.MAYAR_API_KEY || '').trim();
  if (!key) return { ok: false, error: 'MAYAR_API_KEY belum diisi' };
  const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' };
  const call = async (path, init = {}) => {
    const t0 = Date.now();
    try {
      const r = await fetch(`${mayarBase()}${path}`, { headers, ...init });
      return { path, http: r.status, ms: Date.now() - t0, body: await r.json().catch(() => null) };
    } catch (err) { return { path, error: err.message, ms: Date.now() - t0 }; }
  };
  const create = await call('/payments/create', { method: 'POST', body: JSON.stringify({
    name: 'Uji QRIS Talqeeh (abaikan)', amount: 1000, description: 'Tes integrasi QRIS dari admin Talqeeh. Tidak perlu dibayar.',
    paymentMethod: 'qris', expiredAt: new Date(Date.now() + 15 * 60e3).toISOString(),
  }) });
  const id = create.body?.data?.id;
  const details = id ? await Promise.all([`/payment/${id}`, `/payments/${id}`].map(p => call(p))) : [];
  return { ok: true, base: mayarBase(), create, details };
}

// Nilai status "lunas" belum terdokumentasi lengkap; contoh docs hanya "unpaid". Terima beberapa ejaan umum.
const PAID_WORDS = new Set(['paid', 'success', 'succeeded', 'settled', 'settlement', 'completed']);
const isPaidWord = (v) => v === true || PAID_WORDS.has(String(v || '').toLowerCase());
export const isPaidRequest = (d) =>
  !!d && (isPaidWord(d.status) || (Array.isArray(d.transactions) && d.transactions.some(t => isPaidWord(t?.status))));

/* ── Harga ── */

export const parseAiPrice = (v) => {
  const n = parseInt(String(v ?? '').replace(/\D/g, ''), 10);
  return Number.isFinite(n) && n >= AI_PRICE_MIN && n <= AI_PRICE_MAX ? n : null;
};

export async function getPrices() {
  const { aiPriceMonthly } = await readSettings(['aiPriceMonthly']);
  return { library: LIBRARY_PRICE_IDR, ai: parseAiPrice(aiPriceMonthly) };
}

// imtihanAmount: harga khusus Paket Imtihan (penawaran per akun, api/_lib/offer.js); dipakai hanya kalau lebih murah.
// rombongan: { seats, price } dari event Paket Rombongan yang sedang berlangsung.
const splitAmount = async (plan, prices, imtihanAmount, rombongan, pack, talkhis) => {
  if (plan === 'token') return { library_amount: 0, ai_amount: pack.price };
  if (plan === 'talkhis_bank') return { library_amount: 0, ai_amount: talkhis.price };
  if (plan === 'rombongan') return { library_amount: prices.library * rombongan.seats, ai_amount: rombongan.price - prices.library * rombongan.seats };
  if (isTalkhisAddon(plan)) return { library_amount: 0, ai_amount: TALKHIS_ADDONS[plan].price };
  if (plan === 'imtihan') return { library_amount: prices.library, ai_amount: Math.min(await imtihanPrice(), imtihanAmount || Infinity) - prices.library };
  if (plan === 'ai') return { library_amount: 0, ai_amount: AI_RENEW_PRICE_IDR };
  return {
    library_amount: prices.library,
    ai_amount: plan === 'library' ? 0 : prices.ai,
  };
};

// Ukuran rombongan yang dipilih pembeli, hanya selama event Paket Rombongan berlangsung.
export async function rombonganSize(seats) {
  const ev = (await getLiveEvents()).rombongan;
  return ev ? ev.sizes.find(s => s.seats === Number(seats)) || null : null;
}

/* ── Supabase ── */

const sb = () => {
  const { url, key } = sbConfig();
  return { url, h: (extra) => sbHeaders(key, extra) };
};

const CHECKOUT_FIELDS = 'id,mayar_id,transaction_id,link,plan,amount,email,name,auth_user_id,member_code,status,checked_at,created_at';

async function selectCheckouts(query) {
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/payment_checkouts?${query}&select=${CHECKOUT_FIELDS}`, { headers: h() });
  if (!r.ok) throw new Error(`payment_checkouts ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

async function patchCheckout(id, patch, extraFilter = '') {
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/payment_checkouts?id=eq.${encodeURIComponent(id)}${extraFilter}&select=${CHECKOUT_FIELDS}`, {
    method: 'PATCH',
    headers: h({ Prefer: 'return=representation' }),
    body: JSON.stringify(patch),
  });
  if (!r.ok) throw new Error(`payment_checkouts ${r.status}`);
  return r.json();
}

export async function getOwnedCheckout(id, authUserId) {
  if (!/^[0-9a-f-]{36}$/i.test(id || '')) return null;
  const rows = await selectCheckouts(`id=eq.${id}&auth_user_id=eq.${encodeURIComponent(authUserId)}&limit=1`);
  return rows[0] || null;
}

/* ── Buat tagihan ── */

// Member yang sudah Library tidak boleh beli Library lagi; AI saja hanya untuk member Library.
// Member bertipe 'trial' (akses sementara dari admin) belum membeli apa pun → boleh membeli seperti akun gratis.
export function checkoutBlockReason(plan, member) {
  // Rombongan: pembeli yang sudah Library tetap boleh (bagiannya menambah masa AI Partner).
  if (plan === 'rombongan') return null;
  // Tambahan talkhis: syarat Paket Imtihan yang masih berjalan diperiksa di api/login.js (runningImtihan).
  if (isTalkhisAddon(plan)) return null;
  // Paket token: boleh dibeli siapa saja yang sudah login, berapa kali pun (pembeli baru sekaligus mendapat Library).
  if (plan === 'token') return null;
  // Talkhis Bank: siapa yang perlu membeli diperiksa di api/login.js (member berbayar sudah bisa membaca).
  if (plan === 'talkhis_bank') return null;
  const paidLibrary = member && member.status === 'active' && member.tier !== 'free' && member.member_type !== 'trial';
  if (plan === 'ai') return paidLibrary ? null : 'needs_library';
  return paidLibrary ? 'already_library' : null;
}

// partnerSlug: tagihan dicatat ke tautan kerja sama itu (dasar hitungan kas kekeluargaan). imtihanAmount sudah harga tautannya.
// affiliate: { slug, amount } dari Program Mitra (api/_lib/affiliates.js); komisinya dihitung dari harga yang ditagih.
// talkhis: { id, price, maddah, title } untuk plan 'talkhis_bank' (sudah dibaca pemanggil dari tabel talkhis_bank).
export async function createCheckout({ user, member, plan, appOrigin, imtihanAmount, seats, partnerSlug, affiliate, pack, tokenGrant, talkhis }) {
  const [prices, rombongan] = await Promise.all([getPrices(), plan === 'rombongan' ? rombonganSize(seats) : null]);
  // pack: { id, tokens, price } untuk plan 'token' (sudah divalidasi pemanggil dari setting aiTokens).
  if (plan === 'token' && !pack) return { ok: false, status: 'invalid_pack' };
  if (plan === 'talkhis_bank' && !(talkhis?.id && talkhis.price > 0)) return { ok: false, status: 'talkhis_not_found' };
  // Paket Imtihan, Rombongan & perpanjang AI berharga tetap, jadi tidak bergantung pada harga AI bulanan di Settings.
  if (!['library', 'ai', 'imtihan', 'rombongan', 'token', 'talkhis_bank'].includes(plan) && !isTalkhisAddon(plan) && !prices.ai) return { ok: false, status: 'ai_price_unset' };
  if (plan === 'rombongan' && !rombongan) return { ok: false, status: 'rombongan_closed' };
  const parts = await splitAmount(plan, prices, imtihanAmount, rombongan, pack, talkhis);
  const amount = parts.library_amount + parts.ai_amount;

  // Pembeli yang menekan "Bayar" berkali-kali dapat link yang sama. Baris tanpa link (tagihannya gagal dibuat) dilewati.
  // Tagihan lama seharga sama tapi token janjinya berbeda tidak dipakai ulang.
  // Tagihan dari sebelum Paket Termin berlaku isinya paket lama, jadi tidak dipakai ulang sesudahnya walau harganya sama.
  // Begitu juga tagihan dari sebelum semua token Paket Imtihan masuk sekaligus.
  const since = new Date(Math.max(Date.now() - REUSE_WINDOW_MS, ...[LANGSUNG_MULAI, TERMIN_MULAI].filter(t => Date.now() >= t))).toISOString();
  const findPending = async () => (await selectCheckouts(
    `auth_user_id=eq.${encodeURIComponent(user.id)}&plan=eq.${plan}&amount=eq.${amount}&status=eq.pending&link=not.is.null&created_at=gte.${since}${plan === 'talkhis_bank' ? `&talkhis_id=eq.${encodeURIComponent(talkhis.id)}` : ''}${rombongan ? `&seats=eq.${rombongan.seats}` : ''}${partnerSlug ? `&partner_slug=eq.${encodeURIComponent(partnerSlug)}` : ''}${affiliate ? `&affiliate_slug=eq.${encodeURIComponent(affiliate.slug)}` : ''}${plan === 'imtihan' && tokenGrant?.tokens ? `&tokens=eq.${tokenGrant.tokens}` : ''}&order=created_at.desc&limit=1`
  )).find(c => c.link) || null;
  const pending = await findPending();
  if (pending) return { ok: true, checkout: pending, reused: true };
  const affiliateFields = affiliate
    // Komisi rupiah tetap per penjualan, tidak pernah melebihi harga yang ditagih.
    ? { affiliate_slug: affiliate.slug, affiliate_commission: Math.max(0, Math.min(amount, Number(affiliate.amount) || 0)) }
    : {};

  const { url, h } = sb();
  const name = (member?.name || user.name || user.email.split('@')[0]).slice(0, 120);
  /* Token yang dijanjikan saat membeli disimpan di tagihan, supaya mengubah paket di Admin tidak mengubah hak pembeli:
     tokens = token bulan pertama, token_months & token_refill = isi ulang bulanan (migrations/ai_tokens_monthly.sql). */
  let tokenFields = {};
  if (plan === 'talkhis_bank') tokenFields = { talkhis_id: talkhis.id };
  else if (plan === 'token') tokenFields = { tokens: pack.tokens, token_months: pack.months || 1, token_refill: pack.refill || 0 };
  else if (plan === 'imtihan' && (await tokensOn())) {
    const g = (await getTokenConfig()).grants;
    tokenFields = { tokens: g.imtihan, token_months: Math.max(1, g.imtihanMonths || 1), token_refill: g.imtihanRefill || 0 };
    // Promo kilat (api/_lib/offer.js FLASH_OFFER): token khusus promo menggantikan token Paket Imtihan biasa.
    if (tokenGrant) tokenFields = { tokens: tokenGrant.tokens, token_months: Math.max(1, tokenGrant.months || 1), token_refill: tokenGrant.refill || 0 };
  }
  const insert = (extra) => fetch(`${url}/rest/v1/payment_checkouts?select=${CHECKOUT_FIELDS}`, {
    method: 'POST',
    headers: h({ Prefer: 'return=representation' }),
    body: JSON.stringify({
      plan, amount, ...parts, ...(rombongan ? { seats: rombongan.seats } : {}), ...extra, ...(partnerSlug ? { partner_slug: partnerSlug } : {}), ...affiliateFields,
      email: user.email, name, auth_user_id: user.id, member_code: member?.code || null,
    }),
  });
  let created = await insert(tokenFields);
  // Kolom talkhis_id / plan 'talkhis_bank' belum ada di database: migrations/talkhis_bank.sql belum dijalankan.
  if (plan === 'talkhis_bank' && !created.ok) {
    console.error('[payments:talkhis_bank]', created.status, (await created.text()).slice(0, 200));
    return { ok: false, status: 'talkhis_not_ready' };
  }
  // Kolom isi ulang belum ada (migrasi belum dijalankan): simpan jumlah token saja, isi ulang memakai setting.
  if (created.status === 400 && (tokenFields.token_months || tokenFields.token_refill != null)) {
    created = await insert(plan === 'token' ? { tokens: pack.tokens } : {});
  }
  if (!created.ok) throw new Error(`payment_checkouts insert ${created.status}: ${(await created.text()).slice(0, 200)}`);
  const row = (await created.json())[0];

  const title = planTitle(plan, rombongan?.seats, plan === 'talkhis_bank' ? talkhis : pack, tokenFields.tokens
    ? { tokens: tokenFields.tokens, months: tokenFields.token_months, refill: tokenFields.token_refill } : null);
  const request = {
    name: title,
    amount,
    email: user.email,
    description: `${title} untuk ${user.email}`,
    expiredAt: new Date(Date.now() + CHECKOUT_TTL_MS).toISOString(),
    extraData: { checkoutId: row.id, plan },
  };
  const redirectUrl = appOrigin ? `${appOrigin}/?checkout=${row.id}` : null;

  const startedAt = Date.now();
  const timeLeft = () => CREATE_BUDGET_MS - (Date.now() - startedAt);
  const send = (body, timeoutMs) => withMayarRetry(() => mayarRequest('/payments/create', { method: 'POST', body, timeoutMs: Math.max(1000, Math.min(timeoutMs, timeLeft())) }));
  const createInvoice = async (timeoutMs) => {
    let made;
    try {
      made = await send(redirectUrl ? { ...request, redirectUrl } : request, timeoutMs);
    } catch (err) {
      // Docs: redirectUrl bisa ditolak kalau tidak didukung — coba sekali lagi tanpanya.
      if (!(redirectUrl && err instanceof MayarError && err.status === 400)) throw err;
      made = await send(request, timeoutMs);
    }
    if (!made?.id || !made?.link) throw Object.assign(new Error('Mayar tidak mengembalikan link pembayaran'), { name: 'MayarNoLink' });
    return made;
  };
  // Baris ini tidak dipakai karena pembeli memakai tagihan lain yang sama; dihapus supaya tidak muncul sebagai "Belum selesai bayar".
  const dropEmptyRow = () => fetch(`${url}/rest/v1/payment_checkouts?id=eq.${encodeURIComponent(row.id)}&status=eq.pending&link=is.null`, { method: 'DELETE', headers: h({ Prefer: 'return=minimal' }) }).catch(() => {});
  /* Tagihan yang terlanjur jadi di Mayar dipasangkan ke barisnya: baris ini, atau baris percobaan sebelumnya milik pembeli yang sama
     dengan paket & harga yang sama. Gagal mencari → null, dan alurnya berjalan seperti tagihannya belum ada. */
  const recover = async () => {
    if (timeLeft() < 2000) return null;
    try {
      const inv = await findMayarInvoice({ checkoutId: row.id, description: request.description, amount, since: startedAt - 120000, timeoutMs: Math.min(LOOKUP_MS, timeLeft()) });
      if (!inv || !/^[0-9a-f-]{36}$/i.test(inv.checkoutId)) return null;
      const owned = `&auth_user_id=eq.${encodeURIComponent(user.id)}&plan=eq.${plan}&amount=eq.${amount}&status=eq.pending`;
      const [saved] = await patchCheckout(inv.checkoutId, { mayar_id: inv.mayarId, link: inv.link }, owned);
      if (!saved?.link) return null;
      if (saved.id !== row.id) await dropEmptyRow();
      console.warn('[checkout:recovered]', saved.id);
      return { ok: true, checkout: saved, reused: true };
    } catch (err) {
      console.warn('[checkout:lookup]', err.message);
      return null;
    }
  };

  let data = null, failure = null, unclear = false;
  for (const timeoutMs of [FIRST_TRY_MS, SECOND_TRY_MS]) {
    if (failure && timeLeft() < 4000) break;
    try { data = await createInvoice(timeoutMs); break; } catch (err) {
      failure = err;
      if (!isUnclearMayarError(err)) break;
      unclear = true;
      console.warn('[checkout:mayar-slow]', err.message);
      const found = await recover();
      if (found) return found;
    }
  }
  if (data) {
    const [saved] = await patchCheckout(row.id, { mayar_id: data.id, transaction_id: data.transactionId || null, link: data.link });
    return { ok: true, checkout: saved };
  }
  if (isDuplicateMayarError(failure)) {
    // Ditolak karena percobaan pertama tadi ternyata sudah masuk: tagihannya milik baris ini, langsung dicari di Mayar.
    const own = unclear ? await recover() : null;
    if (own) return own;
    // Ketukan kembar: tunggu link dari permintaan yang berhasil (Mayar menjawab dalam beberapa detik), lalu pakai tagihan itu.
    for (let i = 0; i < DUPLICATE_WAIT_TRIES && timeLeft() > 0; i++) {
      const twin = await findPending().catch(() => null);
      if (twin) {
        await dropEmptyRow();
        return { ok: true, checkout: twin, reused: true };
      }
      await new Promise((r) => setTimeout(r, DUPLICATE_WAIT_MS));
    }
    const found = await recover();
    if (found) return found;
    console.warn('[checkout:duplicate]', failure.message);
    return { ok: false, status: 'payment_busy' };
  }
  if (!isMayarOutage(failure) && !isUnclearMayarError(failure)) throw failure;
  // Error server Mayar juga bisa terjadi sesudah tagihannya tersimpan. (Waktu habis sudah dicari di atas.)
  const found = isUnclearMayarError(failure) ? null : await recover();
  if (found) return found;
  console.error('[checkout:mayar-down]', failure.message);
  return { ok: false, status: 'payment_provider_down' };
}

/* ── Aktivasi ── */

async function findMember({ authUserId, email }) {
  const { url, h } = sb();
  const lookup = async (filter) => {
    for (const fields of ['code,status,tier,email,member_type', 'code,status,tier,email', 'code,status,email']) {
      const r = await fetch(`${url}/rest/v1/members?${filter}&select=${fields}&limit=1`, { headers: h() });
      if (r.status === 400) continue; // kolom tier belum ada (migrasi free_tier belum dijalankan)
      const rows = await r.json();
      return Array.isArray(rows) ? rows[0] || null : null;
    }
    return null;
  };
  if (authUserId) {
    const byId = await lookup(`auth_user_id=eq.${encodeURIComponent(authUserId)}`);
    if (byId) return byId;
  }
  return email ? lookup(`email=eq.${encodeURIComponent(email)}`) : null;
}

// Library selamanya untuk pembeli: akun gratis/nonaktif dinaikkan, atau dibuat baru kalau belum ada.
export async function activateLibrary({ authUserId, email, name, mobile, note }) {
  const { url, h } = sb();
  const existing = await findMember({ authUserId, email });
  if (existing) {
    const isFree = existing.tier === 'free';
    const isTrial = existing.member_type === 'trial';
    if (existing.status !== 'active' || isFree || isTrial) {
      const r = await fetch(`${url}/rest/v1/members?code=eq.${encodeURIComponent(existing.code)}`, {
        method: 'PATCH',
        headers: h({ Prefer: 'return=minimal' }),
        body: JSON.stringify({
          status: 'active', expires_at: LIFETIME_EXPIRY,
          ...(isFree ? { tier: 'library', notes: `Upgrade dari akun gratis · ${note}`.slice(0, 300) } : {}),
          // Trial yang membayar menjadi member berbayar biasa: akses selamanya, jatah trial tidak berlaku lagi.
          ...(isTrial ? { tier: 'library', member_type: 'berbayar', notes: `Upgrade dari trial · ${note}`.slice(0, 300) } : {}),
        }),
      });
      if (!r.ok) throw new Error(`Gagal mengaktifkan member (${r.status})`);
    }
    return existing.code;
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newMemberCode();
    const r = await fetch(`${url}/rest/v1/members`, {
      method: 'POST',
      headers: h({ Prefer: 'return=minimal' }),
      body: JSON.stringify({
        code,
        name:       (name || email.split('@')[0]).slice(0, 120),
        whatsapp:   mobile || '',
        duration:   36500,
        status:     'active',
        expires_at: LIFETIME_EXPIRY,
        email,
        ...(authUserId ? { auth_user_id: authUserId } : {}),
        notes:      note.slice(0, 300),
      }),
    });
    if (r.ok) return code;
    if (r.status !== 409) throw new Error(`Gagal membuat member (${r.status}): ${(await r.text()).slice(0, 200)}`);
    // 409 bisa berarti email/akun sudah dibuat permintaan paralel.
    const raced = await findMember({ authUserId, email });
    if (raced) return raced.code;
  }
  throw new Error('Gagal membuat kode member unik');
}

// +30 hari AI Partner, dihitung dari tanggal habis kalau masih aktif (perpanjangan tidak hangus).
export async function extendAi(memberCode, { email, event = 'checkout.paid', days = AI_PERIOD_DAYS } = {}) {
  const { url, h } = sb();
  const rows = await fetch(
    `${url}/rest/v1/ai_subscriptions?member_code=eq.${encodeURIComponent(memberCode)}&product_id=eq.${AI_PRODUCT_ID}&select=status,expires_at`,
    { headers: h() }
  ).then(r => (r.ok ? r.json() : [])).catch(() => []);
  const current = Array.isArray(rows) ? rows[0] : null;
  const currentEnd = current?.status === 'active' && current.expires_at ? Date.parse(current.expires_at) : 0;
  const start = Math.max(Date.now(), currentEnd || 0);
  const expiresAt = new Date(start + days * 86400000).toISOString();
  const now = new Date().toISOString();

  const r = await fetch(`${url}/rest/v1/ai_subscriptions?on_conflict=member_code,product_id`, {
    method: 'POST',
    headers: h({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify({
      member_code: memberCode, product_id: AI_PRODUCT_ID, status: 'active', expires_at: expiresAt,
      mayar_email: email || null, last_event: event, last_event_at: now, updated_at: now,
    }),
  });
  if (!r.ok) throw new Error(`Gagal menambah masa AI Partner (${r.status}): ${(await r.text()).slice(0, 200)}`);
  return expiresAt;
}

/* Akun trial peserta kelas (api/_lib/events.js). Satu kali per akun: baris (member_code, product_id) yang sudah ada tidak
   ditimpa. Kuota dihitung sebelum menulis, jadi bisa lewat sedikit kalau banyak yang menekan bersamaan. */
export async function claimClassTrial(member, link) {
  const { url, h } = sb();
  const event = `kelas.trial:${link.slug}`;
  const base = `${url}/rest/v1/ai_subscriptions`;
  const claimed = await fetch(`${base}?product_id=eq.${CLASS_TRIAL_PRODUCT}&last_event=eq.${encodeURIComponent(event)}&select=member_code`, { headers: h() })
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(`ai_subscriptions ${r.status}`))));
  if (claimed.some(row => row.member_code === member.code)) return { ok: false, status: 'trial_used' };
  if (claimed.length >= (link.trialMax ?? CLASS_TRIAL_DEFAULT_MAX)) return { ok: false, status: 'trial_full' };

  const now = new Date();
  const expiresAt = new Date(now.getTime() + CLASS_TRIAL_HOURS * 3600e3).toISOString();
  const r = await fetch(`${base}?on_conflict=member_code,product_id`, {
    method: 'POST',
    headers: h({ Prefer: 'resolution=ignore-duplicates,return=representation' }),
    body: JSON.stringify({
      member_code: member.code, product_id: CLASS_TRIAL_PRODUCT, status: 'active', expires_at: expiresAt,
      mayar_email: member.email || null, last_event: event, last_event_at: now.toISOString(), updated_at: now.toISOString(),
    }),
  });
  if (!r.ok) throw new Error(`Gagal mengaktifkan trial kelas (${r.status}): ${(await r.text()).slice(0, 200)}`);
  // Baris kosong = akun ini sudah pernah trial di kelas lain.
  if (!(await r.json())?.length) return { ok: false, status: 'trial_used' };
  return { ok: true, expiresAt };
}

// Idempoten: tagihan diklaim pending → paid dulu, jadi webhook + cek status bersamaan tidak memproses dua kali.
// Kalau aktivasi gagal, klaim dikembalikan ke pending supaya bisa dicoba lagi.
export async function fulfillCheckout(checkout, { via, mobile } = {}) {
  const claimed = await patchCheckout(checkout.id, { status: 'paid', paid_at: new Date().toISOString(), paid_via: via || null }, '&status=eq.pending');
  if (!claimed[0]) return { ok: true, already: true };

  try {
    const note = `Mayar API · ${checkout.mayar_id || checkout.id}`;
    let code = checkout.member_code;
    // Tambahan talkhis & Talkhis Bank tidak mengaktifkan apa pun: haknya dibaca langsung dari tagihan lunas ini
    // (talkhisAddonCredits, boughtTalkhis).
    if (checkout.plan !== 'ai' && checkout.plan !== 'talkhis_bank' && !isTalkhisAddon(checkout.plan)) {
      code = await activateLibrary({ authUserId: checkout.auth_user_id, email: checkout.email, name: checkout.name, mobile, note });
    }
    if (!code) {
      const m = await findMember({ authUserId: checkout.auth_user_id, email: checkout.email });
      code = m?.code || null;
    }
    if (!code) throw new Error('Member pembeli tidak ditemukan');
    let aiExpiresAt = null;
    // Model token: tidak ada masa AI Partner; pembelian menjadi saldo token (ensureGrants di bawah).
    const tokenModel = await tokensOn();
    if (!tokenModel && !['library', 'token', 'talkhis_bank'].includes(checkout.plan) && !isTalkhisAddon(checkout.plan)) {
      const longPlan = checkout.plan === 'imtihan' || checkout.plan === 'rombongan';
      aiExpiresAt = await extendAi(code, { email: checkout.email, days: longPlan ? imtihanDaysFor(checkout.created_at) : AI_PERIOD_DAYS });
    }
    if (checkout.plan === 'rombongan') await createGroupCodes(checkout);
    await patchCheckout(checkout.id, { member_code: code });
    // Token dari pembelian ini. Tidak menggagalkan aktivasi: kalau gagal, masuk saat saldo dibaca berikutnya.
    if (checkout.plan !== 'library' && checkout.plan !== 'talkhis_bank') await ensureGrants(code, { force: true }).catch(() => {});
    return { ok: true, memberCode: code, aiExpiresAt };
  } catch (err) {
    await patchCheckout(checkout.id, { status: 'pending', paid_at: null, paid_via: null }).catch(() => {});
    throw err;
  }
}

// Dipanggil halaman Gabung saat menunggu: tanya Mayar apakah tagihan sudah dibayar.
export async function refreshCheckout(checkout) {
  if (checkout.status !== 'pending' || !checkout.mayar_id) return checkout.status;
  if (Date.parse(checkout.created_at) < Date.now() - CHECKOUT_TTL_MS - 3600000) {
    await patchCheckout(checkout.id, { status: 'expired' }, '&status=eq.pending').catch(() => {});
    return 'expired';
  }
  if (checkout.checked_at && Date.now() - Date.parse(checkout.checked_at) < STATUS_CHECK_GAP_MS) return 'pending';
  await patchCheckout(checkout.id, { checked_at: new Date().toISOString() });
  const data = await mayarRequest(`/payments/${encodeURIComponent(checkout.mayar_id)}`);
  if (!isPaidRequest(data)) return 'pending';
  await fulfillCheckout(checkout, { via: 'status_check' });
  return 'paid';
}

/* ── Tambahan talkhis ── */

// Paket Imtihan yang masih berjalan milik member ini: { since, createdAt } dari tagihan pertamanya, atau null.
export async function runningImtihan(memberCode, now = Date.now()) {
  if (!memberCode) return null;
  const { url, h } = sb();
  const since = new Date(now - IMTIHAN_LEGACY_DAYS * 86400000).toISOString();
  const r = await fetch(`${url}/rest/v1/payment_checkouts?member_code=eq.${encodeURIComponent(memberCode)}&plan=eq.imtihan&status=eq.paid&paid_at=gte.${since}&select=paid_at,created_at&order=paid_at.asc&limit=10`, { headers: h() });
  const rows = r.ok ? (await r.json()) || [] : [];
  const running = rows.filter(row => Date.parse(row.paid_at) + imtihanDaysFor(row.created_at) * 86400000 > now);
  return running[0] ? { since: String(running[0].paid_at).slice(0, 10), createdAt: running[0].created_at } : null;
}

export const addonCredits = (rows) => (Array.isArray(rows) ? rows : [])
  .reduce((n, row) => n + (TALKHIS_ADDONS[row.plan]?.credits || 0), 0);

// Jumlah muqarrar tambahan yang sudah dibayar sejak `since` (awal Paket Imtihan yang berjalan). Gagal membaca → 0.
export async function talkhisAddonCredits(memberCode, since) {
  if (!memberCode || !since) return 0;
  const { url, h } = sb();
  const plans = Object.keys(TALKHIS_ADDONS).join(',');
  const r = await fetch(`${url}/rest/v1/payment_checkouts?member_code=eq.${encodeURIComponent(memberCode)}&plan=in.(${plans})&status=eq.paid&paid_at=gte.${since}&select=plan&limit=200`, { headers: h() })
    .catch(() => null);
  return r?.ok ? addonCredits(await r.json()) : 0;
}

/* ── Talkhis Bank ── */

// Akun ini sudah membayar talkhis itu? Kolom talkhis_id belum ada / gagal membaca → false.
/* Kupon Bank Talkhis (TALKHIS_COUPON di api/_lib/talkhis-bank.js): talkhis dibuka tanpa bayar dengan mencatat tagihan lunas Rp0,
   supaya aksesnya dibaca dari jalur yang sama dengan pembelian biasa (boughtTalkhis). paid_via menandai asalnya di laporan. */
export async function grantFreeTalkhis({ user, member, talkhisId, via }) {
  if (!user?.id || !/^[0-9a-f-]{36}$/i.test(talkhisId || '')) return false;
  const { url, h } = sb();
  const now = new Date().toISOString();
  const name = (member?.name || user.name || String(user.email || '').split('@')[0]).slice(0, 120);
  const r = await fetch(`${url}/rest/v1/payment_checkouts`, {
    method: 'POST',
    headers: h({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      plan: 'talkhis_bank', amount: 0, library_amount: 0, ai_amount: 0, talkhis_id: talkhisId,
      email: user.email, name, auth_user_id: user.id, member_code: member?.code || null,
      status: 'paid', paid_via: via, paid_at: now, checked_at: now,
    }),
  }).catch(() => null);
  if (!r?.ok) console.error('[payments:talkhis_free]', r?.status, r ? (await r.text().catch(() => '')).slice(0, 200) : 'network');
  return !!r?.ok;
}

export async function boughtTalkhis(authUserId, talkhisId) {
  if (!authUserId || !/^[0-9a-f-]{36}$/i.test(talkhisId || '')) return false;
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/payment_checkouts?plan=eq.talkhis_bank&talkhis_id=eq.${talkhisId}&auth_user_id=eq.${encodeURIComponent(authUserId)}&status=eq.paid&select=id&limit=1`, { headers: h() })
    .catch(() => null);
  return !!(r?.ok && (await r.json().catch(() => []))?.length);
}

/* ── Webhook ── */

const ID_PATTERN = /^[A-Za-z0-9_-]{6,80}$/;

// Cocokkan event payment.received dengan tagihan. Bentuk payload untuk payment request belum
// terdokumentasi, jadi coba semua kandidat id; kalau tidak ada yang cocok, pakai email pembeli
// + nama tagihan, lalu pastikan ke API Mayar bahwa tagihan itu memang sudah lunas.
export async function matchWebhookCheckout(data) {
  const ids = [...new Set([
    data.productId, data.paymentLinkId, data.paymentRequestId, data.paymentLinkTransactionId,
    data.transactionId, data.id, data.extraData?.checkoutId,
  ].filter(v => typeof v === 'string' && ID_PATTERN.test(v)))];

  if (ids.length) {
    const list = ids.map(v => `"${v}"`).join(',');
    const uuidIds = ids.filter(v => /^[0-9a-f-]{36}$/i.test(v)).map(v => `"${v}"`).join(',');
    const filter = [`mayar_id.in.(${list})`, `transaction_id.in.(${list})`, uuidIds && `id.in.(${uuidIds})`].filter(Boolean).join(',');
    const rows = await selectCheckouts(`or=(${filter})&limit=1`);
    if (rows[0]) return { checkout: rows[0], verified: false };
  }

  const email = (data.customerEmail || '').trim().toLowerCase();
  const product = (data.productName || '').trim();
  // Awalan, bukan judul persis: tagihan lama masih berjudul masa paket yang lama ("Paket Token 35000"), yang baru berisi token AI.
  const titled = Object.values(PLAN_TITLES).includes(product)
    || /^Talqeeh (Paket (Rombongan \d+ orang|(Imtihan|Belajar \d{4}|Termin) \()|Paket Token \d+$)/.test(product)
    || /^Talqeeh .+ \([\d.]+ token AI/.test(product)
    || /^Talqeeh Talkhis /.test(product);
  if (!email || !titled) return null;
  const since = new Date(Date.now() - 2 * CHECKOUT_TTL_MS).toISOString();
  const rows = await selectCheckouts(`email=eq.${encodeURIComponent(email)}&status=eq.pending&created_at=gte.${since}&order=created_at.desc&limit=5`);
  for (const row of rows) {
    if (!row.mayar_id) continue;
    const detail = await mayarRequest(`/payments/${encodeURIComponent(row.mayar_id)}`).catch(() => null);
    if (isPaidRequest(detail)) return { checkout: row, verified: true };
  }
  return null;
}

/* ── Paket Rombongan: kode untuk teman ──
   Pembeli memakai kursi pertama (langsung aktif). Kursi lain menjadi kode yang dibagikan pembeli; teman yang login
   Google lalu menukar kode mendapat Paket Imtihan (Library selamanya + masa AI Partner saat kode dibuat). Satu akun satu kode. */
const GROUP_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const groupSegment = (n) => Array.from(crypto.randomBytes(n), b => GROUP_CODE_CHARS[b % GROUP_CODE_CHARS.length]).join('');
export const normalizeGroupCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^RMB/, '');
const formatGroupCode = (raw) => `RMB-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;

async function checkoutSeats(checkoutId) {
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/payment_checkouts?id=eq.${encodeURIComponent(checkoutId)}&select=seats&limit=1`, { headers: h() });
  if (!r.ok) throw new Error(`payment_checkouts seats ${r.status} — jalankan migrations/paket_rombongan.sql`);
  return Number((await r.json())?.[0]?.seats) || 0;
}

// Idempoten: kursi yang sudah punya kode tidak dibuat ulang.
async function createGroupCodes(checkout) {
  const seats = await checkoutSeats(checkout.id);
  if (seats < 2) throw new Error('Jumlah kursi rombongan tidak ditemukan');
  const { url, h } = sb();
  const existing = await fetch(`${url}/rest/v1/group_codes?checkout_id=eq.${checkout.id}&select=seat_no`, { headers: h() })
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(`group_codes ${r.status}`))));
  const have = new Set((existing || []).map(r => r.seat_no));
  const rows = [];
  for (let seat = 2; seat <= seats; seat++) {
    if (!have.has(seat)) rows.push({ code: formatGroupCode(groupSegment(8)), checkout_id: checkout.id, seat_no: seat, buyer_email: checkout.email });
  }
  if (!rows.length) return;
  const r = await fetch(`${url}/rest/v1/group_codes`, { method: 'POST', headers: h({ Prefer: 'return=minimal' }), body: JSON.stringify(rows) });
  if (!r.ok) throw new Error(`Gagal membuat kode rombongan (${r.status}): ${(await r.text()).slice(0, 200)}`);
}

// Kode rombongan milik pembeli (semua tagihan rombongan yang sudah lunas).
export async function listGroupCodes(authUserId) {
  const { url, h } = sb();
  const checkouts = await selectCheckouts(`auth_user_id=eq.${encodeURIComponent(authUserId)}&plan=eq.rombongan&status=eq.paid&order=created_at.desc&limit=20`);
  if (!checkouts.length) return [];
  const ids = checkouts.map(c => c.id).join(',');
  const r = await fetch(`${url}/rest/v1/group_codes?checkout_id=in.(${ids})&select=code,checkout_id,seat_no,redeemed_email,redeemed_at&order=seat_no.asc`, { headers: h() });
  if (!r.ok) return [];
  const mask = (e) => (e ? e.replace(/^(.{2}).*(@.*)$/, '$1•••$2') : null);
  return (await r.json()).map(c => ({ code: c.code, seat: c.seat_no, checkoutId: c.checkout_id, redeemedBy: mask(c.redeemed_email), redeemedAt: c.redeemed_at }));
}

/* Tukar kode: klaim atomik (redeemed_at masih kosong), lalu aktifkan Library + masa AI Partner.
   Kalau aktivasi gagal, klaim dilepas supaya kode bisa dipakai lagi. */
export async function redeemGroupCode({ user, code }) {
  const raw = normalizeGroupCode(code);
  if (raw.length !== 8) return { ok: false, status: 'invalid_code' };
  const email = String(user.email || '').trim().toLowerCase();
  const { url, h } = sb();
  const found = await fetch(`${url}/rest/v1/group_codes?code=eq.${formatGroupCode(raw)}&select=code,buyer_email,redeemed_at,created_at&limit=1`, { headers: h() })
    .then(r => (r.ok ? r.json() : []));
  const row = found?.[0];
  if (!row) return { ok: false, status: 'invalid_code' };
  if (row.redeemed_at) return { ok: false, status: 'code_used' };
  if (row.buyer_email?.toLowerCase() === email) return { ok: false, status: 'own_code' };
  const already = await fetch(`${url}/rest/v1/group_codes?redeemed_email=eq.${encodeURIComponent(email)}&select=code&limit=1`, { headers: h() })
    .then(r => (r.ok ? r.json() : []));
  if (already?.length) return { ok: false, status: 'already_redeemed' };

  const claim = await fetch(`${url}/rest/v1/group_codes?code=eq.${row.code}&redeemed_at=is.null`, {
    method: 'PATCH',
    headers: h({ Prefer: 'return=representation' }),
    body: JSON.stringify({ redeemed_at: new Date().toISOString(), redeemed_email: email }),
  });
  const claimed = claim.ok ? await claim.json() : [];
  if (!claimed.length) return { ok: false, status: claim.status === 409 ? 'already_redeemed' : 'code_used' };
  try {
    const memberCode = await activateLibrary({ authUserId: user.id, email, name: user.name, note: `Paket Rombongan · ${row.code}` });
    const aiExpiresAt = (await tokensOn()) ? null : await extendAi(memberCode, { email, event: 'group.redeem', days: imtihanDaysFor(row.created_at) });
    // Token teman dihitung dari redeemed_by. Gagal menyimpannya = penukaran gagal, kodenya dilepas dan bisa dicoba lagi.
    const saved = await fetch(`${url}/rest/v1/group_codes?code=eq.${row.code}`, { method: 'PATCH', headers: h({ Prefer: 'return=minimal' }), body: JSON.stringify({ redeemed_by: memberCode }) });
    if (!saved.ok) throw new Error(`Gagal mencatat penukar kode rombongan (${saved.status})`);
    await ensureGrants(memberCode, { force: true }).catch(() => {});
    return { ok: true, memberCode, aiExpiresAt };
  } catch (err) {
    await fetch(`${url}/rest/v1/group_codes?code=eq.${row.code}`, {
      method: 'PATCH', headers: h({ Prefer: 'return=minimal' }), body: JSON.stringify({ redeemed_at: null, redeemed_email: null, redeemed_by: null }),
    }).catch(() => {});
    throw err;
  }
}
