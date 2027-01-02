import { useState, useEffect } from 'react';
import { tokensTermin, KATALOG_AWAL } from './termin.js';
import { createClient } from '@supabase/supabase-js';
/* Talqeeh — Supabase Client & Member API (Fase 1)
   Member management via Supabase. Data user pribadi tetap localStorage.
*/

let _supabase = null;
let _supabaseReady = false;
let _supabaseReadyCallbacks = [];
let _resolveReady, _rejectReady;
const _readyPromise = new Promise((resolve, reject) => { _resolveReady = resolve; _rejectReady = reject; });
_readyPromise.catch(() => {});

const _onSupabaseReady = (fn) => {
  if (_supabaseReady) { fn(); return; }
  _supabaseReadyCallbacks.push(fn);
};

const whenSupabaseReady = () => _readyPromise;

/* ── Pengaturan publik dari admin (URL Mayar, harga AI, WA admin) ── */
// Katalog paket sudah ada sejak awal, jadi halaman tidak pernah menampilkan paket lama selama harga dari server belum datang.
let _appSettings = { tokens: tokensTermin(KATALOG_AWAL) };
const getAppSettings = () => _appSettings;
const useAppSettings = () => {
  const [settings, setSettings] = useState(_appSettings);
  useEffect(() => {
    const onLoad = () => setSettings(_appSettings);
    window.addEventListener('talqeeh:settings', onLoad);
    onLoad();
    return () => window.removeEventListener('talqeeh:settings', onLoad);
  }, []);
  return settings;
};
// Hanya buka link https (nilai berasal dari pengaturan admin).
const safeHttpsUrl = (url) => (typeof url === 'string' && /^https:\/\//i.test(url.trim()) ? url.trim() : null);

// Load config from server (keeps credentials out of source code)
fetch('/api/config')
  .then(r => r.json())
  .then(({ supabaseUrl, supabaseAnonKey, settings }) => {
    _appSettings = { ...settings, tokens: tokensTermin(settings?.tokens || KATALOG_AWAL) };
    window.dispatchEvent(new Event('talqeeh:settings'));
    // PKCE: Google redirects back to /?code=… (query string), which doesn't clash with the hash router.
    _supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
    });
    _supabaseReady = true;
    _resolveReady(_supabase);
    _supabaseReadyCallbacks.forEach(fn => fn());
    _supabaseReadyCallbacks = [];
  })
  .catch(err => {
    console.error('Failed to load app config:', err);
    _rejectReady(err);
  });

const _getClient = () => _supabase;

const getAccessToken = async () => {
  try {
    const client = await whenSupabaseReady();
    const { data } = await client.auth.getSession();
    return data?.session?.access_token || null;
  } catch { return null; }
};

// fetch() to our own /api/* with the logged-in user's Supabase token attached.
const authFetch = async (url, opts = {}, token) => {
  const accessToken = token || await getAccessToken();
  return fetch(url, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });
};

/* ── Status check ── */
const checkSupabase = async () => {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    return data.supabase === true;
  } catch { return false; }
};

/* ── Offline fallback ── */
const sbGetAllMembersFallback = () => {
  try {
    const raw = localStorage.getItem("madad_members");
    if (raw) return JSON.parse(raw);
    return typeof DEFAULT_MEMBERS !== "undefined" ? DEFAULT_MEMBERS : [];
  } catch { return []; }
};

Object.assign(window, {
  _onSupabaseReady,
  whenSupabaseReady,
  authFetch,
  getAppSettings, useAppSettings, safeHttpsUrl,
  checkSupabase,
  sbGetAllMembersFallback,
});

/* ============================================================
   USER DATA API (Fase 2) — Sync data pribadi user ke Supabase
   Pola: localStorage dulu (instant), Supabase background (sync)
   ============================================================ */

const getMemberCode = () => {
  try {
    const s = JSON.parse(localStorage.getItem("madad_session") || "{}");
    return s.code || null;
  } catch { return null; }
};

// Member yang sudah bayar Library (bukan akun gratis). Dipakai untuk membuka bank soal penuh & reward member.
const isPaidMember = () => {
  try {
    const s = JSON.parse(localStorage.getItem("madad_session") || "{}");
    return !!s.code && s.tier !== "free";
  } catch { return false; }
};

/* ── AI ADD-ON SUBSCRIPTION (Mayar) ── */

const checkAiSubscription = async () => {
  const code = getMemberCode();
  if (!code) return { active: false };
  try {
    const res = await authFetch('/api/ai-partner?action=status', { method: 'POST', body: '{}' });
    const data = await res.json();
    return { active: !!data.active, tier: data.tier || (data.active ? 'pro' : 'none'), trial: data.trial || null, expiresAt: data.expires_at || null };
  } catch {
    return { active: false, tier: 'none', trial: null };
  }
};

/* ── PEMBAYARAN (Mayar API) ── */

/* Nomor WhatsApp sebelum bayar. Akun yang belum punya nomor diminta mengisinya sekali (Indonesia +62 / Mesir +20), supaya
   admin bisa membantu kalau pembayarannya tersendat (Admin → Belum selesai bayar). Hasil "sudah ada" diingat per akun di
   browser. Mengembalikan true bila boleh lanjut bayar, false bila pembeli menutup jendelanya. Gagal cek/jaringan → tetap lanjut. */
const WA_OK_KEY = 'talqeeh_wa_ok';
const tr = (s) => (window.t ? window.t(s) : s);
const waPrompt = () => new Promise((resolve) => {
  const wrap = document.createElement('div');
  wrap.className = 'fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3';
  wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.dataset.waPrompt = '1';
  wrap.innerHTML = `
    <form class="w-full max-w-sm rounded-2xl border border-white/10 bg-[#15181c] p-5 shadow-2xl text-left">
      <div class="font-display text-lg font-semibold text-ink">${tr('Nomor WhatsApp kamu')}</div>
      <p class="text-sm text-ink-muted mt-1 leading-relaxed">${tr('Biar admin bisa langsung bantu kalau ada kendala waktu bayar. Nomornya tidak ditampilkan ke siapa pun.')}</p>
      <div class="mt-4 flex gap-2" data-cc>
        <button type="button" data-cc-v="62" class="flex-1 rounded-xl border px-3 py-2 text-sm">🇮🇩 +62</button>
        <button type="button" data-cc-v="20" class="flex-1 rounded-xl border px-3 py-2 text-sm">🇪🇬 +20</button>
      </div>
      <input name="wa" inputmode="tel" autocomplete="tel" required placeholder="812 3456 7890" class="mt-2 w-full rounded-xl bg-white/5 border border-white/15 px-3 py-2.5 text-base text-ink placeholder:text-ink-soft"/>
      <p data-err class="hidden text-xs text-rose-300 mt-1.5"></p>
      <button type="submit" class="btn btn-primary w-full mt-4">${tr('Lanjut ke pembayaran')}</button>
      <button type="button" data-cancel class="w-full mt-2 py-2 text-sm text-ink-muted">${tr('Batal')}</button>
    </form>`;
  document.body.appendChild(wrap);
  let cc = '62';
  const paint = () => wrap.querySelectorAll('[data-cc-v]').forEach(b => {
    const on = b.dataset.ccV === cc;
    b.className = `flex-1 rounded-xl border px-3 py-2 text-sm ${on ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-ink-muted'}`;
  });
  paint();
  const input = wrap.querySelector('input'); const err = wrap.querySelector('[data-err]'); const form = wrap.querySelector('form');
  wrap.querySelectorAll('[data-cc-v]').forEach(b => b.addEventListener('click', () => { cc = b.dataset.ccV; paint(); input.focus(); }));
  const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
  const onKey = (e) => { if (e.key === 'Escape') done(false); };
  document.addEventListener('keydown', onKey);
  wrap.querySelector('[data-cancel]').addEventListener('click', () => done(false));
  wrap.addEventListener('click', (e) => { if (e.target === wrap) done(false); });
  setTimeout(() => input.focus(), 50);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let d = input.value.replace(/[^\d+]/g, '');
    // Sudah ditulis lengkap dengan kode negara (+62…, 62…, +20…, 20…) → pakai apa adanya; selain itu tempel kode negara terpilih.
    // Nomor Mesir lokal (01x, 11 digit) dikenali walau tombol +62 yang terpilih.
    const egLocal = /^01[0125]\d{8}$/.test(d);
    const full = d.startsWith('+') ? d : egLocal ? `+20${d.slice(1)}` : (d.startsWith(cc) && d.length > 10) ? `+${d}` : `+${cc}${d.replace(/^0+/, '')}`;
    const btn = form.querySelector('[type=submit]'); btn.disabled = true;
    try {
      const r = await authFetch('/api/login?action=whatsapp', { method: 'POST', body: JSON.stringify({ whatsapp: full }) }).then(x => x.json()).catch(() => null);
      if (r?.ok) { try { localStorage.setItem(WA_OK_KEY, getMemberCode() || '1'); } catch {} done(true); return; }
      if (r?.status === 'invalid') { err.textContent = tr('Nomornya belum benar. Contoh: 812 3456 7890 (Indonesia) atau 10 1234 5678 (Mesir).'); err.classList.remove('hidden'); btn.disabled = false; return; }
      done(true); // server bermasalah: jangan halangi pembayaran
    } catch { done(true); }
  });
});
const checkWhatsapp = async () => {
  const code = getMemberCode();
  if (!code) return true;
  try { if (localStorage.getItem(WA_OK_KEY) === code) return true; } catch {}
  try {
    const r = await authFetch('/api/login?action=whatsapp', { method: 'POST', body: '{}' }).then(x => x.json());
    if (!r?.ok || r.has) { if (r?.has) { try { localStorage.setItem(WA_OK_KEY, code); } catch {} } return true; }
  } catch { return true; }
  window.logFunnel?.('wa_prompt', 'checkout');
  return waPrompt();
};
// Panggilan yang sama selagi yang pertama belum selesai ikut hasil yang pertama: tombol bayar yang tertekan berkali-kali
// tidak membuka jendela WhatsApp dobel dan tidak membuat tagihan kembar (ditolak Mayar, 25 Des 2026).
const inFlight = new Map();
const once = (key, run) => {
  if (!inFlight.has(key)) inFlight.set(key, run().finally(() => inFlight.delete(key)));
  return inFlight.get(key);
};
const ensureWhatsapp = () => once('whatsapp', checkWhatsapp);

// Buat tagihan untuk paket 'library' | 'library_ai' | 'ai' | 'imtihan' | 'rombongan' (opts.seats). Harga ditentukan server.
// Kalau akun belum punya nomor WhatsApp, diminta dulu; ditutup → { ok: false, status: 'cancelled' } (pemanggil diam saja).
const createCheckout = (plan, opts = {}) => once(`checkout:${JSON.stringify([plan, opts])}`, () => requestCheckout(plan, opts));
const requestCheckout = async (plan, opts) => {
  const freeCoupon = plan === 'talkhis_bank' && opts.coupon;
  if (!freeCoupon && !(await ensureWhatsapp())) return { ok: false, status: 'cancelled' };
  try {
    const ref = readAffiliateRef();
    // Kode kupon follow Instagram yang sudah dimasukkan (layout.jsx); server mencocokkannya dengan kode akun.
    const coupon = opts.coupon || (plan === 'imtihan' || plan === 'token' ? window.readAppliedCoupon?.() : '');
    const res = await authFetch('/api/login?action=checkout', { method: 'POST', body: JSON.stringify({ plan, ...(opts.talkhis ? { talkhis: opts.talkhis } : {}), ...(opts.seats ? { seats: opts.seats } : {}), ...(opts.partner ? { partner: opts.partner } : {}), ...(opts.pack ? { pack: opts.pack } : {}), ...(opts.tokenPlus ? { tokenPlus: true } : {}), ...(ref ? { ref } : {}), ...(coupon ? { coupon } : {}) }) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) return { ok: false, status: 'rate_limited' };
    return data.ok ? data : { ok: false, status: data.status || 'error' };
  } catch {
    return { ok: false, status: 'network' };
  }
};

// Menandai akun ke kekeluargaan dari tautan kerja sama yang tersimpan di browser. Mengembalikan tanda akun ini, atau null.
const tagPartnerReferral = async (slug) => {
  try {
    let code = slug;
    if (code === undefined) { try { code = localStorage.getItem('talqeeh_partner_link') || ''; } catch { code = ''; } }
    const res = await authFetch('/api/login?action=partner-tag', { method: 'POST', body: JSON.stringify({ slug: code }) });
    return (await res.json().catch(() => ({})))?.slug || null;
  } catch {
    return null;
  }
};

/* ── PROGRAM MITRA (api/_lib/affiliates.js) ──
   Tautan ajakan: ?ref=<kode> di halaman mana pun. Kodenya disimpan 30 hari di browser karena pengunjung biasanya
   login dulu dan kembali lewat halaman lain; setelah login, akunnya ditandai ke mitra itu di server. */
const AFFILIATE_REF_KEY = 'talqeeh_ref';
const AFFILIATE_REF_DAYS = 30;
const captureAffiliateRef = () => {
  try {
    const q = new URLSearchParams(window.location.search);
    const hq = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const slug = String(hq.get('ref') || q.get('ref') || '').trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{2,23}$/.test(slug)) return;
    localStorage.setItem(AFFILIATE_REF_KEY, JSON.stringify({ slug, at: Date.now() }));
    window.logFunnel?.('mitra', slug);   // orang yang membuka link mitra ini, sekali per hari
  } catch {}
};
const readAffiliateRef = () => {
  try {
    const r = JSON.parse(localStorage.getItem(AFFILIATE_REF_KEY) || 'null');
    if (r?.slug && Date.now() - (r.at || 0) < AFFILIATE_REF_DAYS * 86400e3) return r.slug;
  } catch {}
  return '';
};
// Mitra yang berlaku untuk akun ini ({ slug, name, discount }) atau null. Menandai akun ke tautan tersimpan kalau belum bertanda.
const tagAffiliateRef = async () => {
  try {
    const res = await authFetch('/api/login?action=affiliate-tag', { method: 'POST', body: JSON.stringify({ slug: readAffiliateRef() }) });
    return (await res.json().catch(() => ({})))?.affiliate || null;
  } catch {
    return null;
  }
};
// Untuk pengunjung yang belum login.
const getAffiliateInfo = async (slug) => {
  if (!slug) return null;
  try {
    const res = await fetch('/api/login?action=affiliate-info', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug }) });
    return (await res.json().catch(() => ({})))?.affiliate || null;
  } catch {
    return null;
  }
};

// Status tagihan: 'pending' | 'paid' | 'expired' | 'not_found' | 'error'.
const checkCheckout = async (id) => {
  try {
    const res = await authFetch('/api/login?action=checkout-status', { method: 'POST', body: JSON.stringify({ id }) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) return { status: 'not_found' };
    return data.ok ? { status: data.status, plan: data.plan } : { status: 'error' };
  } catch {
    return { status: 'error' };
  }
};

/* ── PAKET ROMBONGAN ── */

// Kode untuk teman dari tagihan rombongan yang sudah lunas: [{ code, seat, redeemedBy, redeemedAt }].
const getGroupCodes = async () => {
  try {
    const res = await authFetch('/api/login?action=group-codes', { method: 'POST', body: '{}' });
    const data = await res.json().catch(() => ({}));
    return data.ok ? data.codes || [] : [];
  } catch {
    return [];
  }
};

// Tukar kode rombongan → { ok } atau { ok:false, status: invalid_code | code_used | own_code | already_redeemed | rate_limited | … }.
const redeemGroupCode = async (code) => {
  try {
    const res = await authFetch('/api/login?action=group-redeem', { method: 'POST', body: JSON.stringify({ code }) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) return { ok: false, status: 'rate_limited' };
    return data.ok ? data : { ok: false, status: data.status || 'error' };
  } catch {
    return { ok: false, status: 'network' };
  }
};

/* ── NOTES (Kurasah) ── */

const sbSaveNote = async (note) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  const { error } = await client.from("user_notes").upsert({
    member_code: code,
    note_id:    note.id,
    title:      note.title || "",
    body:       note.body  || "",
    tags:       note.tags  || [],
    source:     note.source || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "member_code,note_id" });
  if (error) throw error;
};

const sbDeleteNote = async (noteId) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  await client.from("user_notes")
    .delete().eq("member_code", code).eq("note_id", noteId);
};

const sbLoadNotes = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data, error } = await client.from("user_notes")
    .select("*").eq("member_code", code).order("updated_at", { ascending: false });
  if (error) throw error;
  return data.map(r => ({
    id: r.note_id, title: r.title, body: r.body,
    tags: r.tags || [], source: r.source,
    createdAt: r.created_at, updatedAt: r.updated_at,
  }));
};

/* ── PROGRESS ── */

const sbSaveProgress = async (progress) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  await client.from("user_progress").upsert({
    member_code: code, progress,
    updated_at: new Date().toISOString(),
  }, { onConflict: "member_code" });
};

const sbLoadProgress = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data } = await client.from("user_progress")
    .select("progress").eq("member_code", code).single();
  return data?.progress || null;
};

/* ── INTENTIONS (Niat) ── */

const sbSaveIntention = async (intentionData) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  const today = new Date().toISOString().slice(0, 10);
  await client.from("user_intentions").upsert({
    member_code: code, today_date: today,
    intention:  intentionData,
    updated_at: new Date().toISOString(),
  }, { onConflict: "member_code,today_date" });
};

const sbLoadIntentions = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data } = await client.from("user_intentions")
    .select("today_date,intention").eq("member_code", code)
    .order("today_date", { ascending: false }).limit(60);
  if (!data) return null;
  const result = { daysWithIntention: [] };
  data.forEach(r => {
    if (r.today_date === new Date().toISOString().slice(0, 10)) {
      Object.assign(result, r.intention || {}, { todayDate: r.today_date });
    }
    result.daysWithIntention.push(r.today_date);
  });
  return result;
};

/* ── PRESENCE (Ritme) ── */

const sbSavePresence = async (presence) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  await client.from("user_presence").upsert({
    member_code: code, days_present: presence.daysPresent || [],
    updated_at: new Date().toISOString(),
  }, { onConflict: "member_code" });
};

const sbLoadPresence = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data } = await client.from("user_presence")
    .select("days_present").eq("member_code", code).single();
  return data ? { daysPresent: data.days_present || [] } : null;
};

/* ── PROFILES ── */

const sbSaveProfile = async (profile) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  const { error } = await client.from("user_profiles").upsert({
    member_code: code,
    profile,
    updated_at: new Date().toISOString(),
  }, { onConflict: "member_code" });
  if (error) throw error;
};

const sbLoadProfile = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data } = await client.from("user_profiles")
    .select("profile").eq("member_code", code).single();
  return data?.profile || null;
};

/* ── MADDAH ACTIVITY ── */

const sbSaveMaddahActivity = async (activity) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  const rows = Object.entries(activity).map(([maddah_id, act]) => ({
    member_code:    code,
    maddah_id,
    opens:          act.opens || 0,
    prompts_copied: act.promptsCopied || 0,
    last_open:      act.lastOpen || null,
    updated_at:     new Date().toISOString(),
  }));
  if (rows.length === 0) return;
  const { error } = await client.from("user_maddah_activity").upsert(rows, {
    onConflict: "member_code,maddah_id",
  });
  if (error) throw error;
};

const sbLoadMaddahActivity = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data } = await client.from("user_maddah_activity")
    .select("*").eq("member_code", code);
  if (!data) return null;
  const activity = {};
  data.forEach(r => {
    activity[r.maddah_id] = {
      opens:          r.opens || 0,
      promptsCopied:  r.prompts_copied || 0,
      lastOpen:       r.last_open,
    };
  });
  return activity;
};

/* ── MUQARANAH CUSTOM ── */

const sbSaveMuqaranah = async (entry) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  await client.from("user_muqaranah").upsert({
    member_code: code, entry_id: entry.id, data: entry,
    updated_at: new Date().toISOString(),
  }, { onConflict: "member_code,entry_id" });
};

const sbDeleteMuqaranah = async (entryId) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  await client.from("user_muqaranah")
    .delete().eq("member_code", code).eq("entry_id", entryId);
};

const sbLoadMuqaranah = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data } = await client.from("user_muqaranah")
    .select("data").eq("member_code", code).order("updated_at", { ascending: false });
  return data ? data.map(r => r.data) : null;
};

/* ── BANK SOAL PROGRESS (self-check "Paham" / "Belum") ── */

const sbSaveSoalProgress = async (soalKey, status) => {
  const client = _getClient();
  if (!client) return;
  const code = getMemberCode();
  if (!code) return;
  const { error } = await client.from("user_soal_progress").upsert({
    member_code: code,
    soal_key:    soalKey,
    status,
    updated_at:  new Date().toISOString(),
  }, { onConflict: "member_code,soal_key" });
  if (error) throw error;
};

const sbLoadSoalProgress = async () => {
  const client = _getClient();
  if (!client) return null;
  const code = getMemberCode();
  if (!code) return null;
  const { data, error } = await client.from("user_soal_progress")
    .select("soal_key,status").eq("member_code", code);
  if (error) return null;
  const map = {};
  (data || []).forEach(r => { map[r.soal_key] = r.status; });
  return map;
};

/* ── SYNC ENGINE ── */

// Pull semua data dari Supabase ke localStorage (saat login / app load)
const sbPullAllUserData = async () => {
  const results = await Promise.allSettled([
    sbLoadNotes().then(d => d && d.length > 0 && localStorage.setItem("madad_notes", JSON.stringify(d))),
    sbLoadProgress().then(d => d && localStorage.setItem("madad_progress", JSON.stringify(d))),
    sbLoadIntentions().then(d => d && localStorage.setItem("madad_intentions", JSON.stringify(d))),
    sbLoadPresence().then(d => d && localStorage.setItem("madad_presence", JSON.stringify(d))),
    sbLoadMuqaranah().then(d => d && d.length > 0 && localStorage.setItem("madad_muqaranah_custom", JSON.stringify(d))),
    sbLoadProfile().then(d => d && localStorage.setItem("madad_profile", JSON.stringify(d))),
    sbLoadMaddahActivity().then(d => d && Object.keys(d).length > 0 && localStorage.setItem("talqee_maddah_activity", JSON.stringify(d))),
  ]);
  const failed = results.filter(r => r.status === "rejected").length;
  return { success: results.length - failed, failed };
};

// Push data dari localStorage ke Supabase (background, saat login pertama kali)
const sbPushAllUserData = async () => {
  const get = (key, fb) => { try { return JSON.parse(localStorage.getItem(key)) || fb; } catch { return fb; } };
  const notes          = get("madad_notes", []);
  const progress       = get("madad_progress", {});
  const intentions     = get("madad_intentions", {});
  const presence       = get("madad_presence", { daysPresent: [] });
  const muqaranah      = get("madad_muqaranah_custom", []);
  const profile        = get("madad_profile", null);
  const maddahActivity = get("talqee_maddah_activity", {});
  await Promise.allSettled([
    ...notes.map(n => sbSaveNote(n)),
    sbSaveProgress(progress),
    sbSaveIntention(intentions),
    sbSavePresence(presence),
    ...muqaranah.map(m => sbSaveMuqaranah(m)),
    profile && sbSaveProfile(profile),
    Object.keys(maddahActivity).length > 0 && sbSaveMaddahActivity(maddahActivity),
  ].filter(Boolean));
};

Object.assign(window, {
  getMemberCode, isPaidMember,
  checkAiSubscription, createCheckout, ensureWhatsapp, checkCheckout, tagPartnerReferral, getGroupCodes, redeemGroupCode,
  captureAffiliateRef, readAffiliateRef, tagAffiliateRef, getAffiliateInfo,
  sbLoadNotes, sbSaveNote, sbDeleteNote,
  sbLoadProgress, sbSaveProgress,
  sbLoadIntentions, sbSaveIntention,
  sbLoadPresence, sbSavePresence,
  sbLoadMuqaranah, sbSaveMuqaranah, sbDeleteMuqaranah,
  sbSaveProfile, sbLoadProfile,
  sbSaveMaddahActivity, sbLoadMaddahActivity,
  sbSaveSoalProgress, sbLoadSoalProgress,
  sbPullAllUserData,
  sbPushAllUserData,
});

