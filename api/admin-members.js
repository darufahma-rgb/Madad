import https from 'https';
import { verifyToken } from './admin-auth.js';
import { ADMIN_SETTING_KEYS, readSettings } from './_lib/settings.js';
import { listChallenge, reviewChallenge } from './_lib/challenge.js';
import { listRegistrations, setRegistrationStatus, setAttendance, listTestimonials } from './_lib/workshop.js';
import { validateImtihanEvent, validateRombonganEvent, validatePartnerLinks, readPartnerLinks, clearSalesEventsCache, CLASS_TRIAL_PRODUCT } from './_lib/events.js';
import { MODEL_SETTING_KEYS, isValidModelId } from './_lib/models.js';
import { newActivationPin, PIN_TTL_DAYS } from './_lib/pin.js';
import { buildAdminAnalytics } from './_lib/analytics.js';
import { marketMap } from './_lib/market-map.js';
import { buildAiUsage } from './_lib/ai-usage.js';
import { recentCouponAttempts, revokeStoryBonus, grantCouponManually, couponLinkUsed, couponLinkToken } from './_lib/offer.js';
import { buildMemberHistory, buildTracking, recordPayments, MANUAL_PLANS } from './_lib/member-history.js';
import { buildTalkhisCost } from './_lib/talkhis-cost.js';
import { buildFinance, buildBuyers, buildCohorts, buildChannels, buildLoyal, LOYAL_REF, buildUnpaid } from './_lib/admin-reports.js';
import { buildFailureReport } from './_lib/ai-failures.js';
import { buildIssues, addIssue, updateIssue } from './_lib/issues.js';
import { adminRatings } from './_lib/ratings.js';
import { parseAiPrice, extendAi, probeMayarQris, imtihanPrice } from './_lib/payments.js';
import { newMemberCode } from './_lib/member.js';
import { tolakHapusPembeli } from './_lib/hapus-member.js';
import { fotoMember } from './_lib/foto-member.js';
import { refundPreview, refundCheckout } from './_lib/refund.js';
import { parseTokenConfig, clearTokenCache, tokensOn, grantTokens, getTokenConfig, rateFor } from './_lib/tokens.js';
import { QUOTA_KINDS, parseQuotaOverrides, MAX_LIVE_DAILY } from './_lib/ai-partner/limits.js';
import { handleEmailAdmin } from './_lib/email.js';
import { previewReminders, sendReminders } from './_lib/checkout-reminder.js';
import { adminTalkhisBank } from './_lib/talkhis-bank.js';
import { hargaUtama } from '../src/termin.js';
import { validateAffiliateProgram, readAffiliateProgram, slugAllowed, cleanSlug, summarizeSales, AFFILIATE_FIELDS, AFFILIATE_FIELDS_BASE, commissionLabel, affiliateDiscount, commissionAmount, hitungKlik } from './_lib/affiliates.js';
import { keTabel } from './_lib/funnel-simpan.js';
import { listMisi, reviewMisi } from './_lib/kompetisi.js';
import { pialaAdmin, pialaUbah, pialaSahkan } from './_lib/piala.js';
import { linkGrup, pialaGrupSimpan } from './_lib/piala-grup.js';

const AFFILIATE_STATUSES = ['pending', 'approved', 'rejected', 'suspended'];
const AFFILIATE_MIGRATION_ERROR = 'Program Mitra belum siap. Jalankan migrations/mitra.sql di Supabase SQL Editor.';

/* Supabase memotong satu permintaan di 1000 baris (max-rows), berapa pun limit yang diminta.
   sbAll mengambil per halaman 1000 baris sampai habis. `order` harus unik (mis. diakhiri kolom kunci)
   supaya tidak ada baris yang terlewat/ganda antarhalaman. Gagal di halaman pertama → status error diteruskan. */
const PAGE = 1000;
const sbAll = async (supabaseUrl, serviceKey, path, order, max = 50000) => {
  const rows = [];
  for (let offset = 0; offset < max; offset += PAGE) {
    const sep = path.includes('?') ? '&' : '?';
    const r = await sbRequest(supabaseUrl, serviceKey, 'GET', `${path}${sep}order=${order}&limit=${PAGE}&offset=${offset}`, null);
    if (r.status >= 400 || !Array.isArray(r.data)) return offset ? { status: 200, data: rows, partial: true } : r;
    rows.push(...r.data);
    if (r.data.length < PAGE) break;
  }
  return { status: 200, data: rows };
};

const sbRequest = (supabaseUrl, serviceKey, method, path, body, prefer = 'return=representation') => {
  const url = new URL(`${supabaseUrl}/rest/v1/${path}`);
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const hreq = https.request({
      hostname: url.hostname,
      path: url.pathname + url.search,
      method,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        Prefer: prefer,
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    }, res => {
      let d = '';
      res.setEncoding('utf8'); res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(d || 'null') }); }
        catch { resolve({ status: res.statusCode, data: d }); }
      });
    });
    hreq.on('error', reject);
    if (data) hreq.write(data);
    hreq.end();
  });
};

// Data belajar milik member (kolom member_code). Kalau database menolak menghapus member karena masih
// dirujuk salah satu tabel ini (foreign key), barisnya dihapus dulu. Data pembayaran & bank soal tidak
// pernah ikut dihapus — kalau itu yang merujuk, penghapusan dibatalkan dengan pesan yang jelas.
const MEMBER_DATA_TABLES = new Set([
  'user_notes', 'user_progress', 'user_intentions', 'user_presence', 'user_muqaranah', 'user_profiles',
  'user_maddah_activity', 'user_soal_progress', 'study_sets', 'ai_usage', 'ai_feedback', 'ai_subscriptions', 'parse_usage',
]);

const pgErrorText = (data) => (data && typeof data === 'object'
  ? [data.message, data.details, data.hint].filter(Boolean).join(' — ')
  : String(data || 'Gagal'));

async function deleteMembers(url, key, codes) {
  const tolak = await tolakHapusPembeli((path) => sbRequest(url, key, 'GET', path, null), codes);
  if (tolak) return tolak;
  const inList = `(${codes.map(c => `"${c}"`).join(',')})`;
  const cleaned = [];
  for (let attempt = 0; attempt < MEMBER_DATA_TABLES.size + 1; attempt++) {
    const r = await sbRequest(url, key, 'DELETE', `members?code=in.${inList}&select=code`, null);
    if (r.status < 400) {
      // Progres dan ajakan game tidak punya foreign key ke members, jadi dihapus sendiri. Tabelnya belum ada = tidak ada yang perlu dihapus.
      for (const tabel of ['game_saves', 'game_ajak_teman', 'game_ajak']) await sbRequest(url, key, 'DELETE', `${tabel}?member_code=in.${inList}`, null, 'return=minimal').catch(() => {});
      return { status: 200, data: Array.isArray(r.data) ? r.data : [], cleaned };
    }
    const table = r.data?.code === '23503' ? (pgErrorText(r.data).match(/(?:from|on) table "([a-z_]+)"/g) || [])
      .map(m => m.match(/"([a-z_]+)"/)[1]).find(t => t !== 'members') : null;
    if (!table) return { status: r.status, error: pgErrorText(r.data) };
    if (!MEMBER_DATA_TABLES.has(table) || cleaned.includes(table)) {
      return { status: 409, error: `Member tidak bisa dihapus karena masih tercatat di tabel "${table}" (mis. riwayat pembayaran). Nonaktifkan saja (Disable).` };
    }
    const d = await sbRequest(url, key, 'DELETE', `${table}?member_code=in.${inList}`, null, 'return=minimal');
    if (d.status >= 400) return { status: d.status, error: `Gagal membersihkan data di "${table}": ${pgErrorText(d.data)}` };
    cleaned.push(table);
  }
  return { status: 500, error: 'Gagal menghapus member' };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIBRARY_EXPIRY = '2099-12-31';
const MAX_GRANT_TARGETS = 200;

const normalizeGrantTargets = (input) => {
  const source = Array.isArray(input)
    ? input.flatMap(item => String(item || '').split(/[\s,;]+/))
    : String(input || '').split(/[\s,;]+/);
  const seen = new Set();
  const targets = [];
  for (const item of source) {
    const raw = String(item || '').trim();
    if (!raw) continue;
    const key = EMAIL_RE.test(raw.toLowerCase()) ? raw.toLowerCase() : raw.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push(raw);
    if (targets.length >= MAX_GRANT_TARGETS) break;
  }
  return targets;
};

/* Admin memberi akses: Library selamanya dan/atau AI.
   Model token (api/_lib/tokens.js): AI = token sebanyak `tokens` (tidak hangus, tercatat di buku token sebagai 'admin').
   Sebelum model token berlaku: AI Study Partner sekian hari (aiDays) atau tanpa batas.
   target = email Google atau kode member. Email yang belum terdaftar dibuatkan akun — aktif saat pemiliknya
   login Google dengan email itu (resolveMember menautkan lewat email). aiDays: angka hari, 0 = tanpa batas,
   null = tidak memberi AI. Perpanjangan AI dihitung dari tanggal habis kalau masih aktif. */
async function grantAccess(url, key, { target, library: libraryRaw, aiDays, tokens, note, kind, paid, plan }) {
  // Paket yang sudah termasuk Library (Imtihan, Library, Library + AI) selalu membuka Library, walau kotaknya lupa dicentang:
  // pembeli yang sudah bayar tapi tetap berstatus gratis adalah sumber komplain "sudah bayar tapi tidak bisa".
  const library = !!libraryRaw || (kind === 'jual' && ['imtihan', 'library', 'library_ai'].includes(plan));
  const raw = String(target || '').trim();
  const email = raw.toLowerCase();
  const byEmail = EMAIL_RE.test(email);
  const code = byEmail ? null : raw.toUpperCase();
  if (!byEmail && !/^[A-Z0-9-]{3,40}$/.test(code || '')) return { ok: false, error: 'Isi email Google atau kode member yang valid' };
  const tokenModel = await tokensOn();
  const giveTokens = tokenModel && tokens !== null && tokens !== undefined && tokens !== '';
  const amount = giveTokens ? Number(tokens) : null;
  if (giveTokens && !(Number.isInteger(amount) && amount >= 1 && amount <= 1000000)) return { ok: false, error: 'Jumlah token harus 1–1.000.000' };
  // Model token: durasi AI tidak dipakai lagi (akses AI = punya token).
  const giveAi = !tokenModel && aiDays !== null && aiDays !== undefined;
  const days = giveAi ? Number(aiDays) : null;
  if (giveAi && !(Number.isInteger(days) && days >= 0 && days <= 3650)) return { ok: false, error: 'Durasi AI tidak valid' };
  if (!library && !giveAi && !giveTokens) return { ok: false, error: tokenModel ? 'Pilih minimal satu: Library atau token AI' : 'Pilih minimal satu akses: Library atau AI Study Partner' };
  const why = String(note || '').trim().slice(0, 120);
  /* Jenis pemberian: 'jual' = penjualan manual (dibayar di luar sistem, dicatat sebagai tagihan lunas), selain itu hadiah/kompensasi.
     Keduanya ditandai di buku token supaya jelas mana token yang dibeli dan mana yang diberi. */
  const sale = kind === 'jual';
  const paidAmount = sale ? Number(paid) : 0;
  if (sale && !(Number.isInteger(paidAmount) && paidAmount >= 1000 && paidAmount <= 100000000)) return { ok: false, error: 'Isi jumlah yang dibayar (minimal Rp1.000) untuk penjualan manual' };
  if (sale && !MANUAL_PLANS.includes(plan)) return { ok: false, error: 'Pilih paket yang dibeli' };

  const fields = 'code,name,email,status,tier,auth_user_id';
  const found = await sbRequest(url, key, 'GET', `members?${byEmail ? `email=eq.${encodeURIComponent(email)}` : `code=eq.${encodeURIComponent(code)}`}&select=${fields}&limit=1`, null);
  let member = Array.isArray(found.data) ? found.data[0] : null;
  if (!member && !byEmail) return { ok: false, error: 'Kode member tidak ditemukan' };

  let created = false;
  if (!member) {
    const now = new Date().toISOString();
    for (let attempt = 0; attempt < 5 && !member; attempt++) {
      const r = await sbRequest(url, key, 'POST', `members?select=${fields}`, {
        code: newMemberCode(), name: email.split('@')[0].slice(0, 120), email, whatsapp: '', duration: 36500,
        status: 'active', tier: library ? 'library' : 'free', expires_at: LIBRARY_EXPIRY,
        ...(library ? {} : { free_started_at: now }),
        notes: `Diberi admin${why ? ` · ${why}` : ''}`.slice(0, 300),
      });
      if (r.status < 400) { member = r.data[0]; created = true; }
      else if (r.status !== 409) return { ok: false, error: `Gagal membuat akun (${r.status})` };
    }
    if (!member) return { ok: false, error: 'Gagal membuat kode member unik' };
  } else if (library || member.status !== 'active') {
    const patch = {
      status: 'active',
      ...(library ? { tier: 'library', expires_at: LIBRARY_EXPIRY } : {}),
      ...(library && member.tier === 'free' ? { notes: `Library diberi admin${why ? ` · ${why}` : ''}`.slice(0, 300) } : {}),
    };
    const r = await sbRequest(url, key, 'PATCH', `members?code=eq.${encodeURIComponent(member.code)}`, patch, 'return=minimal');
    if (r.status >= 400) return { ok: false, error: `Gagal mengaktifkan member (${r.status})` };
  }

  let aiUntil = null;
  if (giveAi) {
    if (days === 0) {
      const now = new Date().toISOString();
      const r = await sbRequest(url, key, 'POST', 'ai_subscriptions?on_conflict=member_code,product_id', {
        member_code: member.code, product_id: 'manual', status: 'active',
        last_event: `admin.grant${why ? `: ${why}` : ''}`.slice(0, 120), last_event_at: now, updated_at: now,
      }, 'resolution=merge-duplicates,return=minimal');
      if (r.status >= 400) return { ok: false, error: `Library tersimpan, tapi AI gagal diberikan (${r.status})`, code: member.code };
      aiUntil = 'unlimited';
    } else {
      try { aiUntil = await extendAi(member.code, { email: member.email, event: `admin.grant${why ? `: ${why}` : ''}`.slice(0, 120), days }); }
      catch (err) { return { ok: false, error: `Library tersimpan, tapi AI gagal diberikan: ${err.message}`, code: member.code }; }
    }
  }
  let tokenBalance = null;
  if (giveTokens) {
    const st = await grantTokens(member.code, amount, `admin:${sale ? 'jual' : 'hadiah'}${why ? `:${why}` : ''}`.slice(0, 60), null);
    if (!st || st.missing) return { ok: false, error: 'Library tersimpan, tapi token gagal ditambahkan', code: member.code };
    tokenBalance = st.balance;
  }
  let recorded = false;
  if (sale) {
    // Catat sebagai tagihan lunas supaya muncul di riwayat anggota dan pemasukan (paid_via 'admin' = dicatat manual).
    const r = await sbRequest(url, key, 'POST', 'payment_checkouts', {
      plan, amount: paidAmount, library_amount: plan === 'library' ? paidAmount : 0, ai_amount: plan === 'library' ? 0 : paidAmount,
      email: member.email || email || '', name: member.name || null, member_code: member.code, status: 'paid', paid_via: 'admin',
      paid_at: new Date().toISOString(),
    }, 'return=minimal');
    recorded = r.status < 400;
  }
  return {
    ok: true, code: member.code, name: member.name, email: member.email || email || null, kind: sale ? 'jual' : 'hadiah', paid: sale ? paidAmount : null, paymentRecorded: sale ? recorded : null,
    created, linked: !!member.auth_user_id, library: library || member.tier !== 'free', aiUntil,
    tokens: giveTokens ? amount : null, tokenBalance,
  };
}

// Admin memasukkan email Google member lama → member itu jadi Library selamanya dan langsung
// terhubung saat login Google (tanpa PIN). AI Partner tidak ikut: tetap dibayar terpisah.
// Kalau email itu sudah dipakai akun gratis (member lama sempat login lalu dibuatkan akun gratis),
// akun gratis dilepas dan akun Google-nya dipindah ke member lama — seperti tukar PIN.
async function linkLegacyEmail(url, key, rawCode, rawEmail) {
  const code = String(rawCode || '').trim().toUpperCase();
  const email = String(rawEmail || '').trim().toLowerCase();
  const out = { code, email };
  if (!code) return { ...out, ok: false, error: 'Kode kosong' };
  if (!EMAIL_RE.test(email)) return { ...out, ok: false, error: 'Format email tidak valid' };

  const fields = 'code,name,email,status,tier,auth_user_id';
  const get = (query) => sbRequest(url, key, 'GET', `members?${query}&select=${fields}`, null)
    .then(r => (Array.isArray(r.data) ? r.data : []));
  const [target] = await get(`code=eq.${encodeURIComponent(code)}&limit=1`);
  if (!target) return { ...out, ok: false, error: 'Kode member tidak ditemukan' };
  if (target.tier === 'free') return { ...out, ok: false, error: 'Ini akun gratis, bukan member lama' };

  const others = (await get(`email=eq.${encodeURIComponent(email)}`)).filter(m => m.code !== code);
  const other = others[0];
  if (other && other.tier !== 'free') return { ...out, ok: false, error: `Email sudah dipakai member ${other.code}` };
  const carryAuth = other?.auth_user_id || null;
  if (carryAuth && target.auth_user_id && target.auth_user_id !== carryAuth) {
    return { ...out, ok: false, error: 'Member ini sudah terhubung ke akun Google lain' };
  }

  if (other) {
    const detached = await sbRequest(url, key, 'PATCH', `members?code=eq.${encodeURIComponent(other.code)}`,
      { email: null, auth_user_id: null, status: 'disabled', notes: `Digabung ke member lama ${code}` }, 'return=minimal');
    if (detached.status >= 400) return { ...out, ok: false, error: 'Gagal melepas akun gratis' };
  }

  const patch = {
    email, status: 'active', tier: 'library', expires_at: LIBRARY_EXPIRY,
    ...(carryAuth && !target.auth_user_id ? { auth_user_id: carryAuth } : {}),
  };
  const r = await sbRequest(url, key, 'PATCH', `members?code=eq.${encodeURIComponent(code)}`, patch, 'return=minimal');
  if (r.status >= 400) {
    if (other) {
      await sbRequest(url, key, 'PATCH', `members?code=eq.${encodeURIComponent(other.code)}`,
        { email: other.email, auth_user_id: other.auth_user_id, status: other.status, notes: 'Akun gratis' }, 'return=minimal');
    }
    return { ...out, ok: false, error: `Gagal menyimpan (${r.status})` };
  }
  return { ...out, ok: true, name: target.name, mergedFree: other?.code || null, linkedNow: !!(carryAuth || target.auth_user_id) };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-token');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') { res.status(204).end(); return; }

  const token = (req.headers || {})['x-admin-token'];
  if (!verifyToken(token)) {
    res.status(401).json({ ok: false, error: 'Unauthorized — login ulang ke admin panel' });
    return;
  }

  let body = '';
  await new Promise(resolve => { req.setEncoding('utf8'); req.on('data', c => body += c); req.on('end', resolve); });

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !serviceKey) {
    res.status(500).json({ ok: false, error: 'Supabase belum dikonfigurasi' });
    return;
  }

  try {
    const { action, code, row, days, links, codes } = JSON.parse(body || '{}');
    let result;

    if (action === 'list') {
      result = await sbAll(supabaseUrl, serviceKey, 'members', 'created_at.desc,code.asc');
    } else if (action === 'add') {
      result = await sbRequest(supabaseUrl, serviceKey, 'POST', 'members', row);
    } else if (action === 'update') {
      result = await sbRequest(supabaseUrl, serviceKey, 'PATCH', `members?code=eq.${encodeURIComponent(code)}`, row);
    } else if (action === 'bulk-delete') {
      const list = [...new Set((Array.isArray(codes) ? codes : []).map(c => String(c || '').trim().toUpperCase()))]
        .filter(c => /^[A-Z0-9-]{3,40}$/.test(c)).slice(0, 500);
      if (!list.length) { res.status(400).json({ ok: false, error: 'Tidak ada kode member yang dipilih' }); return; }
      const del = await deleteMembers(supabaseUrl, serviceKey, list);
      if (del.error) { res.status(del.status).json({ ok: false, error: del.error }); return; }
      result = { status: 200, data: del.data };
    } else if (action === 'delete') {
      const one = String(code || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{3,40}$/.test(one)) { res.status(400).json({ ok: false, error: 'Kode member tidak valid' }); return; }
      const del = await deleteMembers(supabaseUrl, serviceKey, [one]);
      if (del.error) { res.status(del.status).json({ ok: false, error: del.error }); return; }
      result = { status: 200, data: del.data };
    } else if (action === 'aggregate-profiles') {
      result = await sbAll(supabaseUrl, serviceKey, 'user_profiles?select=member_code,profile', 'member_code.asc');
    } else if (action === 'aggregate-activity') {
      result = await sbAll(supabaseUrl, serviceKey, 'user_maddah_activity?select=*', 'member_code.asc,maddah_id.asc');
    } else if (action === 'generate-pin') {
      if (!code) { res.status(400).json({ ok: false, error: 'Kode member wajib' }); return; }
      const expiresAt = new Date(Date.now() + PIN_TTL_DAYS * 86400000).toISOString();
      result = { status: 409 };
      for (let attempt = 0; attempt < 5 && result.status === 409; attempt++) {
        const pin = newActivationPin();
        result = await sbRequest(supabaseUrl, serviceKey, 'PATCH', `members?code=eq.${encodeURIComponent(code)}`,
          { activation_pin: pin, activation_pin_expires_at: expiresAt });
        if (result.status < 400) {
          if (!Array.isArray(result.data) || !result.data[0]) { res.status(404).json({ ok: false, error: 'Member tidak ditemukan' }); return; }
          result = { status: 200, data: { pin, expiresAt } };
        }
      }
    } else if (action === 'grant-access') {
      const g = JSON.parse(body || '{}');
      const out = await grantAccess(supabaseUrl, serviceKey, { target: g.target, library: !!g.library, aiDays: g.aiDays, tokens: g.tokens, note: g.note, kind: g.kind, paid: g.paid, plan: g.plan });
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'grant-access-bulk') {
      const g = JSON.parse(body || '{}');
      const targets = normalizeGrantTargets(g.targets || g.target);
      if (!targets.length) { res.status(400).json({ ok: false, error: 'Isi minimal satu email atau kode member' }); return; }
      const results = [];
      for (const target of targets) {
        const out = await grantAccess(supabaseUrl, serviceKey, { target, library: !!g.library, aiDays: g.aiDays, tokens: g.tokens, note: g.note, kind: g.kind, paid: g.paid, plan: g.plan });
        results.push(out.ok ? { target, ok: true, ...out } : { target, ok: false, error: out.error });
      }
      result = { status: 200, data: { results, total: results.length, success: results.filter(r => r.ok).length } };
    } else if (action === 'link-emails') {
      const list = Array.isArray(links) ? links.slice(0, 200) : [];
      const results = [];
      for (const l of list) results.push(await linkLegacyEmail(supabaseUrl, serviceKey, l?.code, l?.email));
      result = { status: 200, data: results };
    } else if (action === 'email-reminder-preview' || action === 'email-reminder-send') {
      const out = action === 'email-reminder-preview' ? await previewReminders() : await sendReminders();
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out.data };
    } else if (typeof action === 'string' && action.startsWith('email-')) {
      const out = await handleEmailAdmin(action, JSON.parse(body || '{}'));
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out.data };
    } else if (action === 'report-finance') {
      result = { status: 200, data: await buildFinance({ days: [7, 30, 90].includes(Number(JSON.parse(body || '{}').days)) ? Number(JSON.parse(body || '{}').days) : 30 }) };
    } else if (action === 'report-buyers') {
      result = { status: 200, data: await buildBuyers() };
    } else if (action === 'report-unpaid') {
      result = { status: 200, data: await buildUnpaid({ days: [3, 7, 14, 30].includes(Number(days)) ? Number(days) : 7 }) };
    } else if (action === 'report-loyal') {
      result = { status: 200, data: await buildLoyal() };
    } else if (action === 'loyal-bonus') {
      /* Bonus token untuk pelanggan setia. nonce dari browser membuat ref unik per klik, jadi klik ganda tidak memberi dua kali
         (grantTokens idempoten per akun + ref). Alasan 'admin:hadiah:…' → muncul sebagai pemberitahuan token di akun penerima. */
      const p = JSON.parse(body || '{}');
      const c = String(p.code || '').trim();
      const tokens = Number(p.tokens);
      const nonce = String(p.nonce || '');
      if (!/^[A-Za-z0-9-]{3,40}$/.test(c)) { res.status(400).json({ ok: false, error: 'Kode member tidak valid' }); return; }
      if (!(Number.isInteger(tokens) && tokens >= 1000 && tokens <= 500000)) { res.status(400).json({ ok: false, error: 'Jumlah token antara 1.000 dan 500.000' }); return; }
      if (!/^[A-Za-z0-9-]{6,40}$/.test(nonce)) { res.status(400).json({ ok: false, error: 'Permintaan tidak valid, muat ulang halaman' }); return; }
      const note = String(p.note || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const st = await grantTokens(c, tokens, `admin:hadiah:bonus setia${note ? ` · ${note}` : ''}`.slice(0, 60), `${LOYAL_REF}:${nonce}`);
      if (!st || st.missing) { res.status(400).json({ ok: false, error: 'Token gagal ditambahkan' }); return; }
      result = { status: 200, data: { code: c, tokens, balance: st.balance } };
    } else if (action === 'report-cohorts') {
      result = { status: 200, data: await buildCohorts() };
    } else if (action === 'report-channels') {
      result = { status: 200, data: await buildChannels() };
    } else if (action === 'report-failures') {
      const d = Number(JSON.parse(body || '{}').days);
      result = { status: 200, data: await buildFailureReport({ days: [7, 14, 30].includes(d) ? d : 14 }) };
    } else if (action === 'rating-list') {
      result = { status: 200, data: await adminRatings(JSON.parse(body || '{}')) };
    } else if (action === 'issue-list') {
      result = { status: 200, data: await buildIssues() };
    } else if (action === 'issue-add') {
      const out = await addIssue(JSON.parse(body || '{}'));
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'issue-update') {
      const out = await updateIssue(JSON.parse(body || '{}'));
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'talkhis-bank') {
      const out = await adminTalkhisBank(JSON.parse(body || '{}'));
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'talkhis-cost') {
      const cfg = await getTokenConfig();
      result = { status: 200, data: await buildTalkhisCost({ days: 60, rate: rateFor('talkhis', cfg), price: cfg.fixed?.talkhisTopic || 0 }) };
    } else if (action === 'coupon-attempts') {
      result = { status: 200, data: await recentCouponAttempts() };
    } else if (action === 'coupon-story-revoke') {
      if (!(await revokeStoryBonus(code))) { res.status(400).json({ ok: false, error: 'Akun ini tidak punya kupon story.' }); return; }
      result = { status: 200, data: { ok: true } };
    } else if (action === 'coupon-grant') {
      const out = await grantCouponManually(code, { renew: true });
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'coupon-link') {
      const c = String(code || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{3,40}$/.test(c)) { res.status(400).json({ ok: false, error: 'Kode member tidak valid' }); return; }
      if (await couponLinkUsed(c)) { res.status(400).json({ ok: false, error: 'Akun ini sudah pernah mendapat kupon, jadi tautannya tidak berlaku lagi. Pakai "Beri kupon".' }); return; }
      result = { status: 200, data: { link: `https://talqeeh.id/kupon/${encodeURIComponent(c)}.${couponLinkToken(c)}` } };
    } else if (action === 'member-photos') {
      result = { status: 200, data: await fotoMember() };
    } else if (action === 'members-tracking') {
      result = { status: 200, data: await buildTracking() };
    } else if (action === 'record-payments') {
      const p = JSON.parse(body || '{}');
      result = { status: 200, data: await recordPayments(p.entries) };
    } else if (action === 'member-history') {
      const p = JSON.parse(body || '{}');
      if (!/^[A-Za-z0-9-]{3,40}$/.test(String(p.code || ''))) { res.status(400).json({ ok: false, error: 'Kode member tidak valid' }); return; }
      result = { status: 200, data: await buildMemberHistory(p.code) };
    } else if (action === 'refund-preview' || action === 'refund') {
      const p = JSON.parse(body || '{}');
      const out = action === 'refund' ? await refundCheckout({ id: p.id, revokeLibrary: p.revokeLibrary === true }) : await refundPreview(p.id);
      if (out.error) { res.status(400).json({ ok: false, error: out.error }); return; }
      const { was, ...aman } = out;
      result = { status: 200, data: aman };
    } else if (action === 'ai-usage') {
      const p = JSON.parse(body || '{}');
      const out = await buildAiUsage(p.range, p.code);
      if (out.error) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'event-list') {
      result = { status: 200, data: await listRegistrations() };
    } else if (action === 'event-set-status') {
      const p = JSON.parse(body || '{}');
      const out = await setRegistrationStatus(p.id, p.status, p.note, !!p.free);
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out.row };
    } else if (action === 'challenge-list') {
      const p = JSON.parse(body || '{}');
      result = { status: 200, data: await listChallenge(p.status) };
    } else if (action === 'challenge-review') {
      const p = JSON.parse(body || '{}');
      const out = await reviewChallenge(p.id, !!p.approve, p.reason);
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'event-testimonials') {
      const rows = await listTestimonials();
      result = { status: 200, data: { ready: rows !== null, rows: rows || [] } };
    } else if (action === 'event-attend') {
      const p = JSON.parse(body || '{}');
      const out = await setAttendance(p.id, !!p.attended);
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out.row };
    } else if (action === 'mayar-qris-probe') {
      result = { status: 200, data: await probeMayarQris() };
    } else if (action === 'market-map') {
      result = { status: 200, data: await marketMap() };
    } else if (action === 'analytics') {
      result = { status: 200, data: await buildAdminAnalytics(Number(days)) };
    } else if (action === 'partner-report') {
      // Penjualan lunas per tautan kerja sama. Kolom partner_slug belum ada → jalankan migrations/partner_links.sql.
      const sold = await sbAll(supabaseUrl, serviceKey, 'payment_checkouts?partner_slug=not.is.null&status=eq.paid&select=partner_slug,amount', 'id.asc');
      if (sold.status >= 400) { res.status(400).json({ ok: false, error: 'Laporan belum tersedia. Jalankan migrations/partner_links.sql di Supabase.' }); return; }
      const links = await readPartnerLinks();
      const trials = await sbAll(supabaseUrl, serviceKey, `ai_subscriptions?product_id=eq.${CLASS_TRIAL_PRODUCT}&select=last_event`, 'id.asc');
      const trialCount = {};
      for (const row of Array.isArray(trials.data) ? trials.data : []) {
        const slug = String(row.last_event || '').replace('kelas.trial:', '');
        trialCount[slug] = (trialCount[slug] || 0) + 1;
      }
      // Akun yang ditandai ke tiap kekeluargaan. Kolom belum ada → jumlahnya 0, laporan penjualan tetap tampil.
      const tagged = await sbAll(supabaseUrl, serviceKey, 'members?partner_slug=not.is.null&select=partner_slug', 'code.asc');
      const accountCount = {};
      for (const row of tagged.status < 400 && Array.isArray(tagged.data) ? tagged.data : []) {
        accountCount[row.partner_slug] = (accountCount[row.partner_slug] || 0) + 1;
      }
      const totals = {};
      for (const row of Array.isArray(sold.data) ? sold.data : []) {
        const t = totals[row.partner_slug] || (totals[row.partner_slug] = { sold: 0, gross: 0 });
        t.sold += 1;
        t.gross += Number(row.amount) || 0;
      }
      const slugs = [...new Set([...links.map(l => l.slug), ...Object.keys(totals)])];
      result = { status: 200, data: slugs.map(slug => {
        const link = links.find(l => l.slug === slug);
        const t = totals[slug] || { sold: 0, gross: 0 };
        return { slug, name: link?.name || slug, ...t, kas: Math.round(t.gross * (link?.kasPercent || 0) / 100), trials: trialCount[slug] || 0, accounts: accountCount[slug] || 0 };
      }) };
    } else if (action === 'affiliate-list') {
      // Semua mitra + ringkasan per mitra: akun yang diajak, penjualan lunas, komisi (sudah/belum dibayar).
      let list = await sbRequest(supabaseUrl, serviceKey, 'GET', `affiliates?select=${AFFILIATE_FIELDS}&order=created_at.desc&limit=1000`);
      // Kolom khusus per mitra (migrations/mitra_custom.sql) belum ada → tetap tampilkan dengan kolom lama.
      if (list.status === 400) list = await sbRequest(supabaseUrl, serviceKey, 'GET', `affiliates?select=${AFFILIATE_FIELDS_BASE}&order=created_at.desc&limit=1000`);
      if (list.status >= 400) { res.status(400).json({ ok: false, error: AFFILIATE_MIGRATION_ERROR }); return; }
      const [tagged, sold, program, base, klikRows] = await Promise.all([
        sbAll(supabaseUrl, serviceKey, 'members?affiliate_slug=not.is.null&select=affiliate_slug', 'code.asc'),
        sbAll(supabaseUrl, serviceKey, 'payment_checkouts?affiliate_slug=not.is.null&status=eq.paid&select=affiliate_slug,amount,affiliate_commission,affiliate_paid_at,paid_at', 'paid_at.desc,id.asc'),
        readAffiliateProgram(),
        imtihanPrice().catch(() => hargaUtama()),
        sbAll(supabaseUrl, serviceKey, `funnel_events?event=eq.visit&detail=like.${keTabel('mitra').detail}*&select=event,detail,visitor`, 'id.asc').catch(() => null),
      ]);
      const klik = Array.isArray(klikRows?.data) && klikRows.status < 400 ? hitungKlik(klikRows.data) : null;   // null = belum bisa dibaca
      const signups = {};
      for (const row of Array.isArray(tagged.data) ? tagged.data : []) signups[row.affiliate_slug] = (signups[row.affiliate_slug] || 0) + 1;
      const salesBySlug = {};
      for (const row of Array.isArray(sold.data) ? sold.data : []) (salesBySlug[row.affiliate_slug] ||= []).push(row);
      result = { status: 200, data: {
        program: { ...program, base },
        affiliates: (Array.isArray(list.data) ? list.data : []).map(a => {
          const s = summarizeSales(signups[a.slug] || 0, salesBySlug[a.slug] || []);
          return { ...a, amount: commissionAmount(a, program), commission: commissionLabel(a, program), discount: affiliateDiscount(a, program), klik: klik && (klik[a.slug] || 0), signups: s.signups, sold: s.sold, gross: (salesBySlug[a.slug] || []).reduce((n, r) => n + (Number(r.amount) || 0), 0), earned: s.earned, paid: s.paid, unpaid: s.unpaid };
        }),
      } };
    } else if (action === 'affiliate-update') {
      // Ubah status, persen komisi khusus, catatan, atau kode tautan satu mitra.
      const one = String(code || '').trim().toUpperCase();
      if (!/^[A-Z0-9-]{3,40}$/.test(one)) { res.status(400).json({ ok: false, error: 'Kode member tidak valid' }); return; }
      const patch = {};
      if (row?.status !== undefined) {
        if (!AFFILIATE_STATUSES.includes(row.status)) { res.status(400).json({ ok: false, error: 'Status mitra tidak valid' }); return; }
        patch.status = row.status;
        if (row.status === 'approved') patch.approved_at = new Date().toISOString();
      }
      // Komisi tetap (rupiah) & potongan khusus pembeli per mitra; kosong = ikut program (migrations/mitra_custom.sql).
      for (const [key, max, label] of [['commission_amount', 100000, 'Komisi'], ['buyer_discount', 100000, 'Potongan pembeli']]) {
        if (row?.[key] === undefined) continue;
        const v = row[key] === '' || row[key] == null ? null : Number(row[key]);
        if (v !== null && !(Number.isInteger(v) && v >= 0 && v <= max)) { res.status(400).json({ ok: false, error: `${label} harus 0–${max.toLocaleString('id-ID')} rupiah, atau kosong untuk bawaan` }); return; }
        patch[key] = v;
      }
      if (row?.admin_note !== undefined) patch.admin_note = String(row.admin_note || '').trim().slice(0, 300) || null;
      if (row?.slug !== undefined) {
        // Kode tautan yang sudah dibagikan sebaiknya tidak diubah: akun & komisi lama tetap tercatat di kode lama.
        const slug = cleanSlug(row.slug);
        if (!slugAllowed(slug)) { res.status(400).json({ ok: false, error: 'Kode tautan 3–24 huruf kecil, angka, atau strip' }); return; }
        patch.slug = slug;
      }
      if (!Object.keys(patch).length) { res.status(400).json({ ok: false, error: 'Tidak ada yang diubah' }); return; }
      const before = patch.slug ? await sbRequest(supabaseUrl, serviceKey, 'GET', `affiliates?member_code=eq.${encodeURIComponent(one)}&select=slug&limit=1`) : null;
      const oldSlug = Array.isArray(before?.data) ? before.data[0]?.slug : null;
      result = await sbRequest(supabaseUrl, serviceKey, 'PATCH', `affiliates?member_code=eq.${encodeURIComponent(one)}&select=${AFFILIATE_FIELDS_BASE}`, patch);
      if (result.status === 400 && ('commission_amount' in patch || 'buyer_discount' in patch)) { res.status(400).json({ ok: false, error: 'Kolom komisi tetap/potongan khusus belum ada. Jalankan migrations/mitra_custom.sql di Supabase.' }); return; }
      if (result.status === 409) { res.status(400).json({ ok: false, error: 'Kode tautan itu sudah dipakai mitra lain' }); return; }
      if (result.status < 400 && !(Array.isArray(result.data) && result.data[0])) { res.status(404).json({ ok: false, error: 'Mitra tidak ditemukan' }); return; }
      // Kode tautan diganti: akun yang diajak & komisinya ikut pindah ke kode baru (tautan lama berhenti berlaku).
      if (result.status < 400 && oldSlug && oldSlug !== patch.slug) {
        const moved = { affiliate_slug: patch.slug };
        await sbRequest(supabaseUrl, serviceKey, 'PATCH', `members?affiliate_slug=eq.${encodeURIComponent(oldSlug)}`, moved, 'return=minimal');
        await sbRequest(supabaseUrl, serviceKey, 'PATCH', `payment_checkouts?affiliate_slug=eq.${encodeURIComponent(oldSlug)}`, moved, 'return=minimal');
        await sbRequest(supabaseUrl, serviceKey, 'PATCH', `funnel_events?event=eq.visit&detail=eq.${encodeURIComponent(keTabel('mitra', oldSlug).detail)}`, { detail: keTabel('mitra', patch.slug).detail }, 'return=minimal');
      }
    } else if (action === 'kompetisi-misi-list') {
      result = { status: 200, data: await listMisi() };
    } else if (action === 'kompetisi-misi-review') {
      const p = JSON.parse(body || '{}');
      const out = await reviewMisi({ id: p.id, approve: !!p.approve, reason: p.reason, submittedAt: p.submittedAt });
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'piala-admin') {
      result = { status: 200, data: { ...(await pialaAdmin()), grup: await linkGrup(0).catch(() => null) } };
    } else if (action === 'piala-ubah' || action === 'piala-sahkan' || action === 'piala-grup') {
      const out = await { 'piala-ubah': pialaUbah, 'piala-sahkan': pialaSahkan, 'piala-grup': pialaGrupSimpan }[action](JSON.parse(body || '{}'));
      if (!out.ok) { res.status(400).json({ ok: false, error: out.error }); return; }
      result = { status: 200, data: out };
    } else if (action === 'affiliate-payout') {
      // Admin sudah mentransfer komisi → semua komisi lunas yang belum dibayar untuk mitra ini ditandai dibayar.
      const one = String(code || '').trim().toUpperCase();
      const aff = await sbRequest(supabaseUrl, serviceKey, 'GET', `affiliates?member_code=eq.${encodeURIComponent(one)}&select=slug&limit=1`);
      const slug = Array.isArray(aff.data) ? aff.data[0]?.slug : null;
      if (!slug) { res.status(404).json({ ok: false, error: 'Mitra tidak ditemukan' }); return; }
      const marked = await sbRequest(supabaseUrl, serviceKey, 'PATCH',
        `payment_checkouts?affiliate_slug=eq.${encodeURIComponent(slug)}&status=eq.paid&affiliate_paid_at=is.null&select=affiliate_commission`,
        { affiliate_paid_at: new Date().toISOString() });
      if (marked.status >= 400) { res.status(400).json({ ok: false, error: pgErrorText(marked.data) }); return; }
      const rows = Array.isArray(marked.data) ? marked.data : [];
      result = { status: 200, data: { count: rows.length, total: rows.reduce((n, r) => n + (Number(r.affiliate_commission) || 0), 0) } };
    } else if (action === 'get-settings') {
      result = { status: 200, data: await readSettings(ADMIN_SETTING_KEYS) };
    } else if (action === 'token-mode') {
      // Model token sudah berlaku? (migrations/ai_tokens.sql dijalankan) — panel admin menyesuaikan tampilan pemberian akses.
      result = { status: 200, data: { on: await tokensOn() } };
    } else if (action === 'save-settings') {
      const badModel = Object.values(MODEL_SETTING_KEYS)
        .find(k => typeof row?.[k] === 'string' && row[k].trim() && !isValidModelId(row[k]));
      if (badModel) { res.status(400).json({ ok: false, error: `ID model tidak valid: "${row[badModel].trim().slice(0, 60)}" (contoh: anthropic/claude-sonnet-4-6)` }); return; }
      if (typeof row?.aiPriceMonthly === 'string' && row.aiPriceMonthly.trim() && !parseAiPrice(row.aiPriceMonthly)) {
        res.status(400).json({ ok: false, error: 'Harga AI Partner harus angka rupiah antara 5.000 dan 2.000.000 (contoh: 49000)' });
        return;
      }
      if (typeof row?.aiPriceMonthly === 'string' && row.aiPriceMonthly.trim()) row.aiPriceMonthly = String(parseAiPrice(row.aiPriceMonthly));
      // Kuota bulanan AI: disimpan sebagai JSON angka bulat 0–5000 per jenis (0 = fitur ditutup).
      if (row && row.aiMonthlyLimits != null && typeof row.aiMonthlyLimits !== 'string') {
        const src = row.aiMonthlyLimits || {};
        const bad = QUOTA_KINDS.find(k => src[k] !== '' && src[k] != null && !(Number.isInteger(Number(src[k])) && Number(src[k]) >= 0 && Number(src[k]) <= 5000));
        if (bad) { res.status(400).json({ ok: false, error: `Kuota bulanan "${bad}" harus angka 0–5000` }); return; }
        row.aiMonthlyLimits = JSON.stringify(Object.fromEntries(QUOTA_KINDS.filter(k => src[k] !== '' && src[k] != null).map(k => [k, Number(src[k])])));
      }
      // Batas harian Live Caption (menit): kosong = bawaan, 0 = ditutup.
      if (typeof row?.aiLiveDailyLimit === 'string' && row.aiLiveDailyLimit.trim()) {
        const n = Number(row.aiLiveDailyLimit.trim());
        if (!Number.isInteger(n) || n < 0 || n > MAX_LIVE_DAILY) { res.status(400).json({ ok: false, error: `Batas harian Live Caption harus angka 0–${MAX_LIVE_DAILY} menit` }); return; }
        row.aiLiveDailyLimit = String(n);
      }
      // Event penjualan: objek dari form admin → divalidasi lalu disimpan sebagai JSON ("" = event dimatikan).
      for (const [key, validate] of [['imtihanEvent', validateImtihanEvent], ['rombonganEvent', validateRombonganEvent]]) {
        if (row && row[key] != null && typeof row[key] !== 'string') {
          const out = validate(row[key]);
          if (out.error) { res.status(400).json({ ok: false, error: out.error }); return; }
          row[key] = out.value ? JSON.stringify(out.value) : '';
        }
      }
      if (row && row.partnerLinks != null && typeof row.partnerLinks !== 'string') {
        const out = validatePartnerLinks(row.partnerLinks);
        if (out.error) { res.status(400).json({ ok: false, error: out.error }); return; }
        row.partnerLinks = out.value.length ? JSON.stringify(out.value) : '';
      }
      if (row && row.affiliateProgram != null && typeof row.affiliateProgram !== 'string') {
        const out = validateAffiliateProgram(row.affiliateProgram);
        if (out.error) { res.status(400).json({ ok: false, error: out.error }); return; }
        row.affiliateProgram = JSON.stringify(out.value);
      }
      // Model token: dirapikan di server (bagian yang tidak valid kembali ke bawaan), disimpan sebagai JSON.
      if (row && row.aiTokens != null && typeof row.aiTokens !== 'string') {
        row.aiTokens = JSON.stringify(parseTokenConfig(row.aiTokens));
        clearTokenCache();
      }
      clearSalesEventsCache();
      // Limit khusus per email: dirapikan & divalidasi di server, disimpan sebagai JSON (boleh lebih panjang dari 500).
      if (row && row.aiQuotaOverrides != null && typeof row.aiQuotaOverrides !== 'string') {
        row.aiQuotaOverrides = JSON.stringify(parseQuotaOverrides(row.aiQuotaOverrides));
      }
      const now = new Date().toISOString();
      const rows = ADMIN_SETTING_KEYS
        .filter(k => typeof row?.[k] === 'string')
        .map(k => ({ key: k, value: row[k].trim().slice(0, k === 'aiQuotaOverrides' || k === 'partnerLinks' ? 20000 : k === 'aiTokens' ? 2000 : 500), updated_at: now }));
      result = rows.length
        ? await sbRequest(supabaseUrl, serviceKey, 'POST', 'app_settings?on_conflict=key', rows, 'resolution=merge-duplicates,return=minimal')
        : { status: 200, data: null };
    } else {
      res.status(400).json({ ok: false, error: `Action tidak dikenal: ${action}` });
      return;
    }

    if (result.status >= 400) {
      res.status(result.status).json({ ok: false, error: pgErrorText(result.data) });
    } else {
      res.status(200).json({ ok: true, data: result.data });
    }
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}
