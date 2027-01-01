import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { terminOn, langsungOn, namaUtama, katalogTermin, katalogLangsung, totalTermin } from '../termin.js';
import { createPortal } from 'react-dom';
import { marked } from 'marked';
import { FotoAkun } from '../components/foto-akun.jsx';
import { fotoPenuh } from '../foto-google.js';
import { AsalSection } from '../admin-asal.jsx';
/* Talqih, Admin Panel
   /admin, PIN gate, then tabbed control center
*/

const sbToMember = (row) => {
  if (!row) return null;
  return {
    code:        row.code,
    name:        row.name,
    whatsapp:    row.whatsapp    || "",
    duration:    row.duration    || 30,
    status:      row.status      || "active",
    createdAt:   row.created_at  ? row.created_at.slice(0, 10) : "",
    expiresAt:   row.expires_at  || "",
    device:      row.device      || null,
    deviceId:    row.device_id   || null,
    lastLogin:   row.last_login  || null,
    notes:       row.notes       || "",
    couponAt:    row.offer_coupon_at || null,   // kapan klaim kupon follow Instagram (screenshot) disetujui
    couponCode:  row.offer_coupon_code || null,
    member_type: row.member_type || "berbayar",
    tier:        row.tier        || "library",
    email:       row.email       || "",
    googleLinked: !!row.auth_user_id,
    authId:      row.auth_user_id || null,
    pinExpiresAt: row.activation_pin_expires_at || null,
    tokens:      row.ai_tokens ?? null, // saldo token AI (model token); null = kolom belum ada
    tokensGranted: row.ai_tokens_granted ?? null, // total token yang pernah didapat; 0 = belum pernah diisi
    _id:         row.id,
  };
};

const memberToSb = (member) => {
  const row = {};
  if (member.code        !== undefined) row.code        = member.code;
  if (member.name        !== undefined) row.name        = member.name;
  if (member.whatsapp    !== undefined) row.whatsapp    = member.whatsapp;
  if (member.duration    !== undefined) row.duration    = member.duration;
  if (member.status      !== undefined) row.status      = member.status;
  if (member.expiresAt   !== undefined) row.expires_at  = member.expiresAt;
  if (member.device      !== undefined) row.device      = member.device;
  if (member.deviceId    !== undefined) row.device_id   = member.deviceId;
  if (member.lastLogin   !== undefined) row.last_login  = member.lastLogin;
  if (member.notes       !== undefined) row.notes       = member.notes;
  if (member.member_type !== undefined) row.member_type = member.member_type;
  if (member.tier        !== undefined) row.tier        = member.tier;
  if (member.email       !== undefined) row.email       = member.email ? member.email.trim().toLowerCase() : null;
  if (member.free_started_at !== undefined) row.free_started_at = member.free_started_at;
  if (member.unlinkGoogle)               row.auth_user_id = null;
  return row;
};

/* ── Admin API Helpers (SEC-1, SEC-2) ── */
const adminToken = () => sessionStorage.getItem('talqee_admin_token') || '';

/* Token admin disimpan per tab (sessionStorage), jadi tautan admin yang dibuka di tab baru tidak membawanya.
   Salinan dengan masa berlakunya disimpan di perangkat supaya tab baru tidak perlu PIN lagi selama token masih
   berlaku. Kalau salinan yang dipulihkan ternyata ditolak server, salinan itu dibuang dan admin diminta login. */
const ADMIN_TOKEN_COPY = 'talqee_admin_token_copy';
const clearAdminSession = () => {
  try { sessionStorage.removeItem('talqee_admin_token'); sessionStorage.removeItem('talqee_admin_restored'); localStorage.removeItem(ADMIN_TOKEN_COPY); } catch {}
  setAdminLoggedIn(false);
};
const adminSessionReady = () => {
  if (!isAdminLoggedIn()) return false;
  if (adminToken()) return true;
  try {
    // Token tab ini sudah dihapus setelah dipulihkan = server menolaknya. Jangan dipulihkan lagi (bisa memuat ulang terus).
    const rejected = sessionStorage.getItem('talqee_admin_restored') === '1';
    const copy = JSON.parse(localStorage.getItem(ADMIN_TOKEN_COPY) || 'null');
    if (!rejected && copy && copy.token && Date.parse(copy.expiresAt) > Date.now()) {
      sessionStorage.setItem('talqee_admin_token', copy.token);
      sessionStorage.setItem('talqee_admin_restored', '1');
      return true;
    }
  } catch {}
  clearAdminSession();
  return false;
};

/* Tes sekali: apakah Mayar mengembalikan kode QRIS untuk tagihan metode QRIS (supaya QR bisa tampil langsung di Talqeeh).
   Membuat 1 tagihan uji Rp1.000 yang hangus 15 menit; hasilnya (jawaban mentah Mayar) bisa disalin untuk developer. */
const MayarQrisProbe = () => {
  const [state, setState] = useState({ busy: false, out: null, error: '' });
  const run = async () => {
    if (!confirm('Buat 1 tagihan uji Rp1.000 (QRIS, hangus 15 menit) di Mayar? Tidak perlu dibayar.')) return;
    setState({ busy: true, out: null, error: '' });
    try { setState({ busy: false, out: await adminMembersAPI('mayar-qris-probe'), error: '' }); }
    catch (e) { setState({ busy: false, out: null, error: e.message }); }
  };
  const text = state.out ? JSON.stringify(state.out, null, 1) : '';
  return (
    <div className="border-t border-white/8 pt-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm text-ink-muted">Tes QRIS Mayar <span className="text-[11px] text-ink-soft">(untuk QRIS langsung di Talqeeh)</span></div>
        <button onClick={run} disabled={state.busy} className="btn btn-ghost text-xs px-3 py-1.5">{state.busy ? 'Mengetes…' : 'Jalankan tes'}</button>
      </div>
      {state.error && <p className="text-xs text-rose-300 mt-2">{state.error}</p>}
      {text && (
        <div className="mt-2">
          <textarea readOnly value={text} rows={10} className="w-full rounded-lg bg-black/30 border border-white/10 p-2 font-mono text-[11px] text-ink-muted"/>
          <button onClick={() => navigator.clipboard?.writeText(text)} className="btn btn-ghost text-xs px-3 py-1.5 mt-1">Salin hasil</button>
        </div>
      )}
    </div>
  );
};

const adminMembersAPI = async (action, code, row, extra = {}) => {
  const r = await fetch('/api/admin-members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
    body: JSON.stringify({ action, code, row, ...extra }),
  });
  if (r.status === 401) {
    clearAdminSession();
    window.location.reload();
    throw new Error('Sesi expired, silakan login ulang');
  }
  const j = await r.json();
  if (!j.ok) {
    const e = j.error;
    throw new Error(typeof e === 'string' ? e : (e && (e.message || e.details)) || JSON.stringify(e) || 'API error');
  }
  return j.data;
};

const adminGetAllMembers  = async ()            => { const rows = await adminMembersAPI('list'); return Array.isArray(rows) ? rows.map(sbToMember) : []; };
const adminAddMember      = async (member)       => { const rows = await adminMembersAPI('add', null, memberToSb(member)); return sbToMember(Array.isArray(rows) ? rows[0] : rows); };
const adminUpdateMember   = async (code, patch)  => { const rows = await adminMembersAPI('update', code, memberToSb(patch)); return sbToMember(Array.isArray(rows) ? rows[0] : rows); };
const adminDeleteMember   = async (code)         => adminMembersAPI('delete', code);
const adminBulkDelete     = async (codes)        => adminMembersAPI('bulk-delete', null, null, { codes });
const adminGeneratePin    = async (code)         => adminMembersAPI('generate-pin', code);
// Hubungkan email Google ke member lama → Library selamanya (akun gratis dengan email sama digabung).
const adminLinkEmails     = async (links)        => adminMembersAPI('link-emails', null, null, { links });

// Kirim via Fonnte; kalau gagal, buka WhatsApp manual dengan pesan yang sama.
const sendAdminWa = async (to, message, toast) => {
  const openManual = () => window.open(`https://wa.me/${String(to || "").replace(/\D/g, "")}?text=${encodeURIComponent(message)}`, "_blank");
  try {
    const r = await fetch('/api/send-wa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
      body: JSON.stringify({ to, message }),
    });
    const j = await r.json();
    if (j.ok) toast.push('✓ WA berhasil dikirim via Fonnte');
    else { toast.push('Fonnte gagal, buka WA manual...'); openManual(); }
  } catch { openManual(); }
};

const formatPinExpiry = (iso) => iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";

const pinSteps = (pin, expiresAt) =>
  "Cara masuk (cukup sekali):\n" +
  "1️⃣ Buka https://talqeeh.id → tombol *Masuk* (pojok kanan atas) → *Masuk dengan Google*\n" +
  "2️⃣ Pilih *Punya PIN aktivasi dari admin?*\n" +
  "3️⃣ Masukkan PIN aktivasi kamu:\n\n```" + pin + "```\n\n" +
  "PIN berlaku sampai " + formatPinExpiry(expiresAt) + " dan hanya bisa dipakai sekali. Jangan bagikan PIN ini ke siapa pun.";

const WA_FOOTER = "\n\n📞 Ada kendala? WhatsApp: wa.me/6281311506025\nInstagram: @ai.gypt\n\n— Tim Talqeeh 🌿";

// Pesan untuk member lama yang pindah dari login kode ke login Google.
const legacyPinMessage = (name, pin, expiresAt) =>
  "Assalamu'alaikum, " + name + "! 👋\n\n" +
  "Talqeeh sekarang pakai *login Google* — lebih aman, dan bisa dipakai di HP & laptop sekaligus. " +
  "Kode member lama tidak dipakai lagi untuk login.\n\n" +
  pinSteps(pin, expiresAt) +
  "\n\nKeanggotaan, catatan, dan progress belajarmu tetap aman." + WA_FOOTER;

const PinModal = ({ member, onClose, onGenerated }) => {
  const toast = useToast();
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    adminGeneratePin(member.code)
      .then(r => { setResult(r); onGenerated && onGenerated(r); })
      .catch(err => setError(err.message));
  }, []);

  const message = result ? legacyPinMessage(member.name, result.pin, result.expiresAt) : "";

  return (
    <Modal open onClose={onClose} size="md">
      <div className="p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-semibold text-ink">PIN aktivasi</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5"><Icon name="x" className="w-4 h-4 mx-auto"/></button>
        </div>
        {error ? (
          <div className="text-sm text-rose-400">Gagal membuat PIN: {error}</div>
        ) : !result ? (
          <div className="text-sm text-ink-muted">Membuat PIN…</div>
        ) : (
          <div className="text-center">
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-2">PIN untuk {member.name} · {member.code}</div>
            <div className="card-glass-strong p-6 mb-2">
              <div className="font-mono text-3xl text-gold-300 tracking-widest">{result.pin}</div>
            </div>
            <div className="text-[11px] text-ink-soft mb-5">
              Berlaku sampai {formatPinExpiry(result.expiresAt)} · sekali pakai · PIN lama (kalau ada) otomatis tidak berlaku
            </div>
            <div className="grid grid-cols-2 gap-2 mb-3">
              <button onClick={() => { navigator.clipboard.writeText(message); toast.push("Pesan tersalin"); }} className="btn btn-ghost text-sm py-2.5">
                <Icon name="copy" className="w-4 h-4"/> Salin pesan
              </button>
              <button onClick={() => sendAdminWa(member.whatsapp, message, toast)} disabled={!member.whatsapp} className="btn btn-gold text-sm py-2.5">
                <Icon name="messageSquare" className="w-4 h-4"/> Kirim WhatsApp
              </button>
            </div>
            {!member.whatsapp && <div className="text-[11px] text-amber-300">Nomor WA member kosong — salin pesan lalu kirim manual.</div>}
          </div>
        )}
      </div>
    </Modal>
  );
};

const ADMIN_TABS = [
  { id: "dashboard",  label: "Overview",          icon: "grid" },
  { id: "analytics",  label: "Analitik",          icon: "target" },
  { id: "market",     label: "Peta Pasar",        icon: "compass" },
  { id: "ai-usage",   label: "Pemakaian AI",      icon: "brain" },
  { id: "finance",    label: "Keuangan & Pembeli", icon: "target" },
  { id: "issues",     label: "Kendala & Keluhan", icon: "alert" },
  { id: "ratings",    label: "Kepuasan & Aspirasi", icon: "messageSquare" },
  { id: "members",    label: "Members",           icon: "users" },
  { id: "ai-subs",    label: "Langganan & Bayar", icon: "sparkles" },
  { id: "mitra",      label: "Mitra",             icon: "users" },
  { id: "email",      label: "Email & Event",     icon: "messageSquare" },
  { id: "bank-soal",  label: "Bank Soal",         icon: "clipboard" },
  { id: "bank-talkhis", label: "Bank Talkhis",    icon: "bookOpen" },
  { id: "seminar",    label: "Akses Seminar",     icon: "book" },
  { id: "workshop",   label: "Peserta Workshop",  icon: "users" },
  { id: "challenge",  label: "Challenge",         icon: "sparkles" },
  { id: "maddah",     label: "Maddah Analytics",  icon: "layers" },
  { id: "muqaranah",  label: "Muqaranah",         icon: "scale" },
  { id: "onboarding", label: "Onboarding Data",   icon: "list" },
  { id: "guides",     label: "Guide Manager",     icon: "sparkles" },
  { id: "ai-eval",    label: "Evaluasi AI",       icon: "target" },
  { id: "prompt-quality", label: "Mutu Prompt",   icon: "check" },
  { id: "reference-library", label: "Pustaka Rujukan", icon: "list" },
  { id: "settings",   label: "Settings",          icon: "shield" },
];
// Menu admin gaya ERP: modul dikelompokkan di sidebar.
const ADMIN_GROUPS = [
  ['Ringkasan', ['dashboard', 'analytics', 'market']],
  ['Penjualan', ['finance', 'ai-subs', 'mitra']],
  ['Pengguna', ['members', 'onboarding', 'ratings', 'issues']],
  ['AI', ['ai-usage', 'ai-eval', 'prompt-quality', 'reference-library']],
  ['Konten', ['bank-soal', 'bank-talkhis', 'maddah', 'muqaranah', 'guides']],
  ['Event & Marketing', ['email', 'seminar', 'workshop', 'challenge']],
  ['Sistem', ['settings']],
];
const groupOf = (id) => ADMIN_GROUPS.find(([, ids]) => ids.includes(id))?.[0] || '';

const AdminNav = ({ tab, setTab, onPick, subs = [], activeSub, jump }) => {
  const [q, setQ] = useState('');
  const byId = Object.fromEntries(ADMIN_TABS.map(t => [t.id, t]));
  const match = (t) => !q.trim() || t.label.toLowerCase().includes(q.trim().toLowerCase());
  return (
    <>
      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Icon name="search" className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ stroke: '#6b7280' }}/>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari menu…" className="w-full rounded-md bg-white/[0.04] border border-white/10 pl-8 pr-2 py-1.5 text-[12.5px] text-ink placeholder:text-ink-soft focus:outline-none focus:border-emerald-400/40" data-erp-search/>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 pb-4" aria-label="Menu admin">
        {ADMIN_GROUPS.map(([g, ids]) => {
          const items = ids.map(id => byId[id]).filter(Boolean).filter(match);
          if (!items.length) return null;
          return (
            <div key={g} className="mt-3">
              <div className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">{g}</div>
              {items.map(t => (
                <button key={t.id} data-tab={t.id} onClick={() => { setTab(t.id); onPick?.(); }} aria-current={tab === t.id ? 'page' : undefined}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-md text-[13px] text-left transition ${tab === t.id ? 'bg-emerald-500/[0.14] text-emerald-100 font-medium shadow-[inset_2px_0_0_#3ecf8e]' : 'text-ink-muted hover:text-ink hover:bg-white/[0.04]'}`}>
                  <Icon name={t.icon} className="w-4 h-4 shrink-0" style={{ stroke: tab === t.id ? 'var(--a-green, #6ee7b7)' : 'currentColor' }}/>
                  <span className="truncate">{t.label}</span>
                </button>
              )).flatMap((el, i) => {
                const t = items[i];
                if (t.id !== tab || subs.length < 2) return [el];
                // Sub-bagian halaman yang sedang dibuka: klik langsung lompat ke bagiannya.
                return [el, (
                  <div key={`${t.id}-subs`} className="ml-[18px] pl-3 border-l border-white/10 my-1 space-y-0.5" data-erp-subnav>
                    {subs.map(x => (
                      <button key={x.id} onClick={() => { jump(x.id); onPick?.(); }} title={x.text}
                        className={`w-full text-left text-[12px] px-2 py-1 rounded truncate transition ${activeSub === x.id ? 'text-emerald-200 bg-white/[0.04]' : 'text-ink-soft hover:text-ink'}`}>{x.text}</button>
                    ))}
                  </div>
                )];
              })}
            </div>
          );
        })}
      </nav>
    </>
  );
};

const AdminPage = () => {
  const [loggedIn, setLoggedIn] = useState(adminSessionReady);
  // Tab bisa dibuka langsung lewat alamat, mis. /admin/workshop. Alamat ikut berubah saat tab diganti.
  const tabFromUrl = () => {
    const seg = (window.location.hash || '').replace(/^#/, '').split('?')[0].split('/')[2] || '';
    return ADMIN_TABS.some(t => t.id === seg) ? seg : 'dashboard';
  };
  const [tab, setTabState] = useState(tabFromUrl);
  const setTab = (id) => {
    setTabState(id);
    try { window.history.replaceState(null, '', id === 'dashboard' ? '/admin#/admin' : `/admin/${id}#/admin/${id}`); } catch {}
  };
  useEffect(() => {
    const onHash = () => setTabState(tabFromUrl());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [sbStatus, setSbStatus] = useState("checking");
  const [navOpen, setNavOpen] = useState(false);
  const [subs, setSubs] = useState([]);          // sub-bagian halaman aktif: [{ id, text }]
  const [activeSub, setActiveSub] = useState('');
  const contentRef = useRef(null);
  /* Sub-bagian dipindai dari isi halaman: judul Section/Panel (data-admin-sub) dan h2/h3 di luar jendela pop-up & tabel.
     Tiap judul diberi id supaya bisa dilompati dari bar "Di halaman ini" dan sidebar. */
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return undefined;
    let raf = 0, last = null;   // null: hasil pindaian pertama halaman baru selalu dipasang (termasuk daftar kosong)
    const scan = () => {
      raf = 0;
      const seen = new Set();
      const found = [];
      root.querySelectorAll('[data-admin-sub], h2, h3').forEach(el => {
        if (el.closest('[role="dialog"], table, .fixed') || !el.offsetParent) return;
        const text = (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 48);
        const pageLabel = (ADMIN_TABS.find(t => t.id === tab)?.label || '').toLowerCase();
        if (!text || text.length < 3 || seen.has(text.toLowerCase()) || text.toLowerCase() === pageLabel) return;
        seen.add(text.toLowerCase());
        if (!el.id || !el.id.startsWith('sub-')) el.id = `sub-${found.length}-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`;
        found.push({ id: el.id, text });
      });
      const list = found.slice(0, 24);
      const sig = list.map(x => x.id).join('|');
      if (sig !== last) { last = sig; setSubs(list); }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(scan); };
    scan();
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [loggedIn, tab]);
  // Sub-bagian yang sedang terlihat (untuk menandai bar & sidebar).
  useEffect(() => {
    if (subs.length < 2) { setActiveSub(''); return undefined; }
    const onScroll = () => {
      let cur = subs[0].id;
      for (const x of subs) { const el = document.getElementById(x.id); if (el && el.getBoundingClientRect().top < 150) cur = x.id; }
      setActiveSub(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [subs]);
  const jump = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    // Sub-bagian berupa tombol tab di dalam halaman (mis. Settings): buka tabnya, lalu ke atas konten.
    const btn = el.closest('button');
    if (btn && contentRef.current?.contains(btn)) { btn.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); setActiveSub(id); return; }
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 118, behavior: 'smooth' });
    setActiveSub(id);
  };
  const stripRef = useRef(null);
  useEffect(() => { stripRef.current?.querySelector(`[data-sub="${activeSub}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [activeSub]);
  // Ganti modul → kembali ke atas halaman.
  useEffect(() => { window.scrollTo?.({ top: 0 }); }, [tab]);


  useEffect(() => {
    if (loggedIn) {
      checkSupabase().then(ok => setSbStatus(ok ? "online" : "offline"));
    }
  }, [loggedIn]);

  /* Tabel admin di HP tampil sebagai kartu (lihat .admin-cards di index.css): tiap sel diberi data-label dari judul
     kolomnya. Diperbarui setiap isi tabel berubah (memuat data, filter, ganti tab). */
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    let raf = 0;
    const label = () => {
      raf = 0;
      root.querySelectorAll('table').forEach(table => {
        const heads = [];
        table.querySelectorAll('thead tr:last-child th, thead tr:last-child td').forEach(th => {
          const text = (th.innerText || '').replace(/\s+/g, ' ').trim();
          for (let k = 0; k < (th.colSpan || 1); k++) heads.push(text);
        });
        if (!heads.length) return;
        table.querySelectorAll('tbody tr, tfoot tr').forEach(tr => {
          let col = 0;
          for (const td of tr.children) {
            const text = heads[col] || '';
            if (td.getAttribute('data-label') !== text) td.setAttribute('data-label', text);
            col += td.colSpan || 1;
          }
        });
      });
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(label); };
    label();
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true });
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [loggedIn]);

  if (!loggedIn) {
    return <AdminLogin onLogin={() => setLoggedIn(true)}/>;
  }

  const current = ADMIN_TABS.find(t => t.id === tab);
  const today = new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const status = (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft">
      <span className={`w-2 h-2 rounded-full ${sbStatus === "online" ? "bg-emerald-400" : sbStatus === "offline" ? "bg-rose-500" : "bg-ink-soft animate-pulse"}`}/>
      {sbStatus === "online" ? "Supabase terhubung" : sbStatus === "offline" ? "Supabase offline" : "Mengecek…"}
    </span>
  );
  const logout = () => { clearAdminSession(); setLoggedIn(false); };
  return (
    <div className="erp min-h-screen" data-erp>
      {/* Sidebar modul (desktop) */}
      <aside className="erp-side hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col z-30">
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-white/[0.07] shrink-0">
          <span className="w-7 h-7 rounded-md bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-[11px] font-bold text-emerald-200">TQ</span>
          <div className="min-w-0 leading-tight"><div className="text-[13.5px] font-semibold text-ink truncate">Talqeeh</div><div className="text-[10.5px] text-ink-soft uppercase tracking-wider">Control Center</div></div>
        </div>
        <AdminNav tab={tab} setTab={setTab} subs={subs} activeSub={activeSub} jump={jump}/>
        <div className="border-t border-white/[0.07] px-4 py-3 flex items-center justify-between shrink-0">
          {status}
          <button onClick={logout} className="text-[12px] text-ink-muted hover:text-rose-400">Keluar</button>
        </div>
      </aside>

      {/* Menu di layar sempit */}
      {navOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex" onClick={() => setNavOpen(false)}>
          <div className="erp-side w-72 max-w-[85vw] h-full flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.07]">
              <span className="text-[14px] font-semibold text-ink">Talqeeh Control Center</span>
              <button onClick={() => setNavOpen(false)} className="text-ink-muted px-2" aria-label="Tutup menu">✕</button>
            </div>
            <AdminNav tab={tab} setTab={setTab} onPick={() => setNavOpen(false)} subs={subs} activeSub={activeSub} jump={jump}/>
            <div className="border-t border-white/[0.07] px-4 py-3 flex items-center justify-between">{status}<button onClick={logout} className="text-[12px] text-ink-muted hover:text-rose-400">Keluar</button></div>
          </div>
          <div className="flex-1 bg-black/60"/>
        </div>
      )}

      <div className="lg:pl-60 min-w-0">
        {/* Bar atas: breadcrumb modul › halaman */}
        <header className="erp-top sticky top-0 z-20 h-14 flex items-center gap-3 px-4 md:px-6">
          <button onClick={() => setNavOpen(true)} className="lg:hidden w-9 h-9 -ml-1 rounded-md border border-white/10 flex items-center justify-center" aria-label="Buka menu" data-erp-menu>
            <Icon name="menu" className="w-4 h-4"/>
          </button>
          <div className="min-w-0 flex items-center gap-1.5 text-[13px]">
            <span className="text-ink-soft hidden sm:inline">Admin</span>
            <span className="text-ink-soft hidden sm:inline">/</span>
            <span className="text-ink-soft truncate">{groupOf(tab)}</span>
            <span className="text-ink-soft">/</span>
            <span className="text-ink font-semibold truncate" data-erp-crumb>{current?.label}</span>
          </div>
          <div className="ml-auto flex items-center gap-4 shrink-0">
            <span className="hidden md:inline">{status}</span>
            <span className="hidden md:inline text-[12px] text-ink-soft tabular-nums">{today}</span>
            <ThemeToggle compact className="w-9 h-9 border border-white/10"/>
            <span className="text-[10.5px] font-semibold uppercase tracking-wider rounded px-2 py-1 border border-gold-500/40 text-gold-300 bg-gold-500/10">Admin</span>
          </div>
        </header>
        {subs.length >= 2 && (
          <div className="erp-subbar sticky top-14 z-[19] px-4 md:px-6 py-2 flex items-center gap-2" data-erp-subbar>
            <span className="text-[10.5px] uppercase tracking-wider text-ink-soft shrink-0 hidden sm:inline">Di halaman ini</span>
            <div ref={stripRef} className="flex gap-1.5 overflow-x-auto no-scrollbar min-w-0" style={{ scrollbarWidth: 'none' }}>
              {subs.map(x => (
                <button key={x.id} data-sub={x.id} onClick={() => jump(x.id)}
                  className={`shrink-0 text-[12px] px-2.5 py-1 rounded-md border whitespace-nowrap transition ${activeSub === x.id ? 'border-emerald-400/40 bg-emerald-500/[0.12] text-emerald-100' : 'border-white/10 text-ink-muted hover:text-ink hover:bg-white/[0.04]'}`}>{x.text}</button>
              ))}
            </div>
          </div>
        )}

      <main ref={contentRef} className="erp-main px-4 md:px-6 pt-5 pb-10 admin-cards max-w-[1600px]">
        {tab === "dashboard"  && <AdminDashboard/>}
        {tab === "analytics"  && <AdminAnalytics/>}
        {tab === "market"     && <AdminMarketMap/>}
        {tab === "ai-usage"   && <AdminAiUsage/>}
        {tab === "finance"    && <AdminFinance/>}
        {tab === "issues"     && <AdminIssues/>}
        {tab === "ratings"    && window.AdminRatings && <window.AdminRatings/>}
        {tab === "members"    && <AdminMembers/>}
        {tab === "maddah"     && <AdminMaddahAnalytics/>}
        {tab === "muqaranah"  && <AdminMuqaranahPanel/>}
        {tab === "onboarding" && <AdminOnboarding/>}
        {tab === "guides"     && <AdminGuides/>}
        {tab === "bank-soal"  && <AdminBankSoal/>}
        {tab === "bank-talkhis" && window.AdminTalkhisBank && <window.AdminTalkhisBank/>}
        {tab === "ai-subs"    && <AdminSubscriptions/>}
        {tab === "mitra"      && <AdminMitra/>}
        {tab === "seminar"    && <AdminSeminar/>}
        {tab === "workshop"   && <AdminWorkshop/>}
        {tab === "challenge"  && window.AdminChallenge && <window.AdminChallenge/>}
        {tab === "email"      && <AdminEmail/>}
        {tab === "ai-eval"    && <AdminEval/>}
        {tab === "prompt-quality" && <AdminPromptQuality/>}
        {tab === "settings"   && <AdminSettings/>}
        {tab === "reference-library" && <AdminReferenceLibrary/>}
      </main>
      </div>
    </div>
  );
};

/* ============== ADMIN LOGIN ============== */
const AdminLogin = ({ onLogin }) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 200); }, []);

  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!pin.trim() || loading) return;
    setLoading(true);
    try {
      const r = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const j = await r.json().catch(() => ({}));
      if (j.ok) {
        sessionStorage.setItem('talqee_admin_token', j.token);
        sessionStorage.removeItem('talqee_admin_restored');
        try { localStorage.setItem(ADMIN_TOKEN_COPY, JSON.stringify({ token: j.token, expiresAt: j.expiresAt })); } catch {}
        setAdminLoggedIn(true);
        onLogin();
      } else {
        // Alasan sebenarnya: PIN salah (401) berbeda dengan terkunci karena terlalu banyak percobaan (429) atau
        // server bermasalah — dulu semuanya tampil sebagai "PIN salah".
        setError(r.status === 401 ? 'PIN salah.' : (j.error || `Gagal masuk (status ${r.status}).`));
      }
    } catch {
      setError('Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="page-enter min-h-screen flex items-center justify-center px-4">
      <div className="card-glass-strong p-10 max-w-md w-full relative overflow-hidden">
        <GlowBlob color="rgba(62,207,142,0.35)" size={300} top={-100} right={-100}/>
        <div className="relative">
          <span className="chip chip-gold text-[10px] mb-3 inline-flex">ADMIN ACCESS</span>
          <h2 className="font-display text-3xl font-semibold text-ink mb-1">Talqeeh Control Center</h2>
          <p className="text-sm text-ink-muted mb-6">Masukkan PIN admin untuk lanjut.</p>
          <form onSubmit={submit}>
            <input
              ref={inputRef}
              type="password"
              value={pin}
              onChange={(e) => { setPin(e.target.value); setError(false); }}
              placeholder="PIN"
              className={`code-input w-full bg-white/5 border rounded-xl px-5 py-4 text-2xl text-ink outline-none ${error ? "border-rose-600 ring-2 ring-rose-600/30" : "border-white/10"}`}
              onFocus={e => { if (!error) e.target.style.borderColor="rgba(62,207,142,0.50)"; }}
              onBlur={e => e.target.style.borderColor= error ? "" : "rgba(var(--fg, 255,255,255),0.10)"}
            />
            {error && <div className="mt-3 text-sm text-rose-600" role="alert">{error}</div>}
            <button type="submit" disabled={loading} className="btn btn-primary w-full mt-5">
              {loading ? "Memverifikasi..." : "Masuk"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

/* ============== DASHBOARD ============== */
const AdminDashboard = () => {
  const [members, setMembers] = useState([]);
  const [totalPromptsUsed, setTotalPromptsUsed] = useState(0);
  const [totalMaddahOpens, setTotalMaddahOpens] = useState(0);
  const [topMaddah, setTopMaddah] = useState([]);

  useEffect(() => {
    adminGetAllMembers()
      .then(setMembers)
      .catch(() => setMembers(sbGetAllMembersFallback()));
    adminMembersAPI('aggregate-activity')
      .then(data => {
        if (Array.isArray(data)) {
          setTotalPromptsUsed(data.reduce((s, r) => s + (r.prompts_copied || 0), 0));
          setTotalMaddahOpens(data.reduce((s, r) => s + (r.opens || 0), 0));
          const top = data
            .map(r => [r.maddah_id, { opens: r.opens || 0, promptsCopied: r.prompts_copied || 0 }])
            .sort((a, b) => b[1].opens - a[1].opens)
            .slice(0, 5);
          setTopMaddah(top);
        }
      })
      .catch(() => {});
  }, []);

  const active   = members.filter(m => m.status === "active").length;
  const expired  = members.filter(m => m.status === "expired").length;
  const disabled = members.filter(m => m.status === "disabled").length;
  const bound    = members.filter(m => m.googleLinked).length;

  return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-2">Overview</h1>
      <p className="text-ink-muted mb-8">Ringkasan platform Talqeeh.</p>

      <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">Member</div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Member"  value={members.length}       icon="users"  color="violet"/>
        <StatCard label="Active"        value={active}               icon="check"  color="mint"/>
        <StatCard label="Akun Google"   value={bound}                icon="user"   color="gold"/>
        <StatCard label="Expired/Off"   value={expired + disabled}   icon="alert"  color="rose"/>
      </div>

      <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">Engagement (semua member)</div>
      <div className="grid grid-cols-2 gap-4 mb-8">
        <StatCard label="Prompt Disalin" value={totalPromptsUsed} icon="copy"   color="violet"/>
        <StatCard label="Maddah Dibuka"  value={totalMaddahOpens} icon="layers" color="gold"/>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card-glass p-6">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">Login Terakhir</div>
          <div className="space-y-2">
            {members
              .filter(m => m.lastLogin)
              .sort((a,b) => (b.lastLogin||"").localeCompare(a.lastLogin||""))
              .slice(0, 5)
              .map(m => (
                <div key={m.code} className="flex items-center justify-between text-sm p-2.5 rounded-lg bg-white/3">
                  <div>
                    <div className="text-ink font-medium">{m.name}</div>
                    <div className="text-xs text-ink-soft">{m.email || "—"}</div>
                  </div>
                  <div className="text-xs text-ink-muted">{new Date(m.lastLogin).toLocaleDateString("id-ID")}</div>
                </div>
              ))}
            {members.filter(m => m.lastLogin).length === 0 && (
              <div className="text-sm text-ink-muted py-4 text-center">Belum ada login.</div>
            )}
          </div>
        </div>

        <div className="card-glass p-6">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">Maddah Terpopuler</div>
          {topMaddah.length === 0 ? (
            <div className="text-sm text-ink-muted py-4 text-center">Belum ada data aktivitas.</div>
          ) : (
            <div className="space-y-2">
              {topMaddah.map(([id, act]) => {
                const maddah = typeof getMaddahById !== "undefined" ? getMaddahById(id) : null;
                return (
                  <div key={id} className="flex items-center justify-between text-sm p-2.5 rounded-lg bg-white/3">
                    <div>
                      <div className="text-ink font-medium">{maddah?.name || id}</div>
                      <div className="text-xs text-ink-soft">{act.promptsCopied || 0} prompt disalin</div>
                    </div>
                    <div className="text-xs text-emerald-300 font-medium">{act.opens} buka</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, icon, color }) => {
  const tone = {
    violet: "bg-emerald-500/15 text-emerald-300",
    gold:   "bg-gold-500/15 text-gold-300",
    mint:   "bg-mint-500/15 text-mint-500",
    rose:   "bg-rose-600/15 text-rose-600",
  }[color] || "bg-white/5 text-ink-muted";
  return (
    <div className="card-glass p-5">
      <div className={`w-10 h-10 rounded-lg ${tone} flex items-center justify-center mb-3`}>
        <Icon name={icon} className="w-5 h-5"/>
      </div>
      <div className="font-display text-3xl font-semibold text-ink num">{value}</div>
      <div className="text-xs uppercase tracking-wider text-ink-muted mt-0.5">{label}</div>
    </div>
  );
};

/* ============== ANALITIK ============== */
const rupiah = (n) => 'Rp ' + Math.round(n || 0).toLocaleString('id-ID');
const usd = (n) => '$' + (n || 0).toFixed(2);
const AI_KIND_LABELS = {
  prompt:     { label: 'Tanya AI',         sub: 'pesan', color: 'var(--a-green, #2dd4bf)' },
  generate:   { label: 'Pembuatan AI',     sub: 'ringkasan, kartu, kuis, mufradat, peta, tahriri', color: 'var(--a-green, #3ecf8e)' },
  chat:       { label: 'Tutor & syafawi',  sub: 'pesan', color: 'var(--a-blue, #60a5fa)' },
  analyze:    { label: "I'rab & harakat",  sub: 'analisis', color: 'var(--a-gold, #c9a86a)' },
  grade:      { label: 'Nilai tahriri',    sub: 'jawaban', color: 'var(--a-amber, #f97316)' },
  ocr:        { label: 'Baca foto/scan',   sub: 'halaman', color: 'var(--a-violet, #a78bfa)' },
  transcribe: { label: 'Transkrip',        sub: 'menit', color: 'var(--a-pink, #f472b6)' },
  live:       { label: 'Live Caption',     sub: 'menit', color: 'var(--a-blue, #38bdf8)' },
  talkhis:    { label: 'Talkhis',          sub: 'muqarrar', color: 'var(--a-amber, #f59e0b)' },
  ilmi:       { label: 'Ilmi Index',       sub: 'muqarrar dianalisis', color: 'var(--a-gold, #c9a86a)' },
  admin:      { label: 'Admin & uji',      sub: 'tes model, evaluasi, draf bank soal', color: 'var(--t-3, #9ca3af)', costOnly: true },
  other:      { label: 'Lainnya',          sub: 'tanpa kategori', color: '#6b7280', costOnly: true },
};
window.AI_KIND_LABELS = AI_KIND_LABELS; // dipakai juga oleh tab Pemakaian AI (admin-ai-usage.jsx)
// Keterangan asal angka biaya AI (lihat costSource di api/_lib/analytics.js).
const costNote = (ai) => ai.costSource === 'real'
  ? 'Biaya per panggilan: biaya OpenRouter bila tersedia, atau taksiran token bila belum tersedia. Rentang kalender UTC.'
  : ai.costSource === 'partial'
    ? `Biaya real dari OpenRouter sejak ${new Date(ai.costRealFrom).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}; hari sebelumnya masih perkiraan.`
    : 'Biaya masih perkiraan kasar (rata-rata ukuran permintaan × harga model). Biaya real mulai tercatat setelah tabel ai_cost_log dibuat.';
const costLabel = (ai) => (ai.costSource === 'real' ? 'Biaya AI (log panggilan)' : ai.costSource === 'partial' ? 'Biaya AI (sebagian real)' : 'Biaya AI (perkiraan)');
const SOURCE_LABELS = { pdf: 'PDF', foto: 'Foto', teks: 'Teks', docx: 'Word', pptx: 'PowerPoint', xlsx: 'Excel', txt: 'TXT', audio: 'Audio', video: 'Video', campuran: 'Campuran' };

const KpiCard = ({ label, value, sub, delta }) => (
  <div className="card-glass p-5">
    <div className="text-[11px] uppercase tracking-wider text-ink-muted mb-2">{label}</div>
    <div className="font-display text-2xl md:text-3xl font-semibold text-ink num leading-none">{value}</div>
    <div className="mt-2 min-h-[16px]">{delta}{sub && <div className="text-[11px] text-ink-soft">{sub}</div>}</div>
  </div>
);

const Section = ({ title, children, right }) => (
  <div className="mb-10">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
      <div className="text-xs uppercase tracking-[0.2em] text-gold-400" data-admin-sub>{title}</div>
      {right}
    </div>
    {children}
  </div>
);

const Panel = ({ title, children, className = '' }) => (
  <div className={`card-glass p-5 md:p-6 ${className}`}>
    {title && <div className="text-sm text-ink font-medium mb-4" data-admin-sub>{title}</div>}
    {children}
  </div>
);

const FEEDBACK_KIND_LABELS = {
  summary: 'Ringkasan', mindmap: 'Peta konsep', flashcards: 'Flashcard', quiz: 'Kuis', glossary: 'Mufradat',
  essays: 'Soal tahriri', grade: 'Penilaian tahriri', irab: "Terjemah & i'rab", tasykil: 'Harakat',
  tutor: 'Tutor', syafawi: 'Simulasi syafawi',
};
const FEEDBACK_CATEGORY_LABELS = {
  salah_fakta: 'Isi/fakta keliru', salah_arab: "Bahasa Arab / i'rab keliru", salah_harakat: 'Harakat keliru',
  tidak_sesuai_materi: 'Tidak sesuai materi', kurang_jelas: 'Kurang jelas', terpotong: 'Terpotong', lainnya: 'Lainnya',
};

// Masukan 👍/👎 member atas hasil AI Partner — dasar untuk menilai & memperbaiki prompt/model.
const AiQualitySection = ({ quality }) => {
  const [openReport, setOpenReport] = useState(null);
  if (!quality) return null;
  const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
  return (
    <Section title="Kualitas AI (masukan member)">
      {!quality.migrated && (
        <div className="card-glass p-4 mb-4 text-sm text-amber-300">
          Tabel masukan belum ada — jalankan <span className="font-mono">migrations/ai_feedback.sql</span> di Supabase SQL Editor.
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <KpiCard label="Masukan" value={quality.total}/>
        <KpiCard label="Dinilai membantu" value={pct(quality.positiveRate)}
          delta={quality.positiveRate != null && quality.positiveRatePrev != null
            ? <Delta now={quality.positiveRate * 100} prev={quality.positiveRatePrev * 100}/> : null}/>
        <KpiCard label="👍 Membantu" value={quality.up}/>
        <KpiCard label="👎 Ada yang salah" value={quality.down}/>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Panel title="Per fitur">
          {quality.byKind.length === 0
            ? <div className="text-sm text-ink-muted">Belum ada masukan di periode ini.</div>
            : (
              <div className="space-y-3">
                {quality.byKind.map(k => {
                  const total = k.up + k.down;
                  return (
                    <div key={k.kind}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-ink-muted">{FEEDBACK_KIND_LABELS[k.kind] || k.kind}</span>
                        <span className="text-ink">{Math.round((k.up / total) * 100)}% <span className="text-[11px] text-ink-soft">({k.up}👍 {k.down}👎)</span></span>
                      </div>
                      <div className="h-2 rounded-full bg-rose-500/40 overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${(k.up / total) * 100}%` }}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          {(quality.byModel || []).length > 0 && (
            <div className="mt-5 pt-4 border-t border-white/8">
              <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">Per model</div>
              <div className="space-y-2">
                {quality.byModel.map(m => {
                  const total = m.up + m.down;
                  return (
                    <div key={m.model} className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-mono text-ink-muted truncate" title={m.model}>{m.model}</span>
                      <span className="text-ink flex-shrink-0">{Math.round((m.up / total) * 100)}% <span className="text-ink-soft">dari {total}</span></span>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-ink-soft mt-2">Bandingkan hanya kalau jumlah masukannya sudah cukup (±30+ per model).</p>
            </div>
          )}
          {Object.keys(quality.categories).length > 0 && (
            <div className="mt-5 pt-4 border-t border-white/8">
              <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">Jenis kesalahan</div>
              <HBarList color="#f43f5e" items={Object.entries(quality.categories).sort((a, b) => b[1] - a[1])
                .map(([id, n]) => ({ label: FEEDBACK_CATEGORY_LABELS[id] || id, value: n }))}/>
            </div>
          )}
        </Panel>
        <Panel title="Laporan kesalahan terbaru" className="lg:col-span-2">
          {quality.reports.length === 0
            ? <div className="text-sm text-ink-muted">Belum ada laporan. Bagus — atau belum banyak yang memberi masukan.</div>
            : (
              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                {quality.reports.map((r, i) => (
                  <div key={i} className="rounded-lg bg-white/3 border border-white/6 p-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-white/6 text-ink">{FEEDBACK_KIND_LABELS[r.kind] || r.kind}</span>
                        {r.category && <span className="px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-300">{FEEDBACK_CATEGORY_LABELS[r.category] || r.category}</span>}
                        <span className="text-ink-soft">{r.name} · {new Date(r.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                      </div>
                      {r.snippet && (
                        <button onClick={() => setOpenReport(openReport === i ? null : i)} className="text-[11px] text-emerald-300 hover:text-emerald-200">
                          {openReport === i ? 'Tutup' : 'Lihat hasil AI'}
                        </button>
                      )}
                    </div>
                    {r.note && <p className="text-sm text-ink mt-2 leading-relaxed" dir="auto">"{r.note}"</p>}
                    {openReport === i && (
                      <pre className="mt-2 text-xs text-ink-muted whitespace-pre-wrap bg-black/30 rounded-lg p-3 max-h-60 overflow-y-auto" dir="auto">{r.snippet}</pre>
                    )}
                    {r.model && <div className="text-[10px] text-ink-soft font-mono mt-1.5">{r.model}</div>}
                  </div>
                ))}
              </div>
            )}
        </Panel>
      </div>
    </Section>
  );
};

/* Corong konversi: orang unik per tahap dalam periode ini, dari pengunjung sampai bayar. Kebocoran terbesar =
   tahap dengan persentase lanjut terendah (dari tahap sebelumnya yang tidak nol). */
const PAYWALL_LABELS = { irab: "I'rab", tutor: 'Tutor', tutor_banner: 'Banner tutor', syafawi: 'Syafawi', arena_upload: 'Upload muqarrar di Arena' };
const FunnelSection = ({ funnel }) => {
  if (!funnel) return null;
  const steps = funnel.steps;
  const max = Math.max(1, ...steps.map(s => s.n));
  // Different identities/cohorts: these counts are not sequential conversion rates.
  const rates = steps.map(() => null);
  const worst = -1;
  return (
    <Section title="Aktivitas akuisisi & aktivasi">
      {!funnel.ready && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-3 text-xs text-amber-200 leading-relaxed">
          Tahap pengunjung, kena batas gratis, dan lihat paket belum tercatat. Jalankan <code>migrations/funnel_events.sql</code> di Supabase; angkanya mulai terisi sejak itu.
        </div>
      )}
      <div className="grid lg:grid-cols-3 gap-4">
        <Panel title="Jumlah per tahap (kelompok berbeda)" className="lg:col-span-2">
          <div className="space-y-2.5">
            {steps.map((s, i) => (
              <div key={s.id} className="grid grid-cols-[minmax(110px,9rem)_1fr_auto] items-center gap-3">
                <span className="text-xs text-ink-muted">{s.label}</span>
                <div className="h-6 rounded-md bg-white/4 overflow-hidden" title={`${s.label}: ${s.n}`}>
                  <div className="h-full rounded-md" style={{ width: `${Math.max(s.n ? 2 : 0, (s.n / max) * 100)}%`, background: i === worst ? '#f59e0b' : '#3ecf8e' }}/>
                </div>
                <span className="text-xs text-right min-w-[5.5rem]">
                  <span className="text-ink font-semibold">{s.n.toLocaleString('id-ID')}</span>
                  {rates[i] != null && <span className={i === worst ? 'text-amber-300' : 'text-ink-soft'}> · {Math.round(rates[i] * 100)}%</span>}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-ink-soft mt-3 leading-relaxed">
            Angka tahap berasal dari kelompok berbeda dan tidak menunjukkan perjalanan orang yang sama. Persentase antartahap sengaja tidak dihitung. Daftar, profil, unggah, dan hasil AI memakai akun baru pada periode ini.
          </p>
        </Panel>
        <Panel title="Bacaan">
          <div className="space-y-3 text-sm">
            {worst >= 0 ? (
              <div className="rounded-lg bg-amber-500/8 border border-amber-500/25 p-3 text-xs text-ink leading-relaxed">
                <span className="text-amber-300 font-medium">Kebocoran terbesar: </span>
                {steps[worst - 1]?.label} → {steps[worst].label} ({Math.round(rates[worst] * 100)}% lanjut).
              </div>
            ) : <div className="text-xs text-ink-muted">Belum ada corong satu kelompok pengguna yang terlacak berurutan. Jangan menyimpulkan titik kebocoran dari perbandingan jumlah tahap ini.</div>}
            <div className="flex justify-between text-xs"><span className="text-ink-muted">Klik tombol bayar</span><span className="text-ink">{funnel.clickPay}</span></div>
            {funnel.arena && (
              <div className="pt-3 border-t border-white/8">
                <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">Talqeeh Boardgame (corong promosi)</div>
                {[['play', 'Main ujian'], ['ai_partner', 'Masuk dari AI Partner'], ['share', 'Bagikan ke WA'], ['cta', 'Buka Paket Imtihan dari layar lulus']].map(([k, label]) => (
                  <div key={k} className="flex justify-between text-xs py-0.5"><span className="text-ink-muted">{label}</span><span className="text-ink">{funnel.arena[k] || 0}</span></div>
                ))}
              </div>
            )}
            {funnel.starter && (
              <div className="pt-3 border-t border-white/8">
                <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">Coba dalam 1 menit (/mulai)</div>
                {[['view', 'Membuka'], ['quiz_done', 'Selesai mengerjakan 4 soal'], ['ai_click', 'Menekan "Uji aku dengan AI"'], ['ai_created', 'Materi contoh dibuat di AI Partner'], ['no_token', 'Mentok: token gratis habis dibagikan'], ['upload_click', 'Memilih unggah materi sendiri'], ['offer_view', 'Melihat tawaran Paket Imtihan (dari tautan ajakan)'], ['offer_click', 'Menekan "Ambil Paket Imtihan"']].map(([k, label]) => (
                  <div key={k} className="flex justify-between text-xs py-0.5"><span className="text-ink-muted">{label}</span><span className="text-ink">{funnel.starter[k] || 0}</span></div>
                ))}
              </div>
            )}
            {funnel.imtihan && (
              <div className="pt-3 border-t border-white/8" data-admin-imtihan>
                <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">Mode Imtihan (pintu masuk gratis)</div>
                {[['view', 'Membuka Mode Imtihan'], ['schedule', 'Mengisi jadwal'], ['lib_use', 'Memakai jadwal dari pustaka'], ['lib_save', 'Mengunggah jadwal ke pustaka'], ['plan', 'Membuat rencana'], ['import', 'Memakai jadwal angkatan'], ['share', 'Membagikan jadwal angkatan'], ['task', 'Mulai tugas'], ['paywall', 'Kena kunci Paket Imtihan'], ['buy_click', 'Klik beli dari rencana'], ['score_share', 'Membagikan kartu nilai'], ['landing_cta', 'Klik "Susun rencana" di landing']].map(([k, label]) => (
                  <div key={k} className="flex justify-between text-xs py-0.5"><span className="text-ink-muted">{label}</span><span className="text-ink">{funnel.imtihan[k] || 0}</span></div>
                ))}
                <div className="flex justify-between text-xs py-0.5 font-semibold"><span className="text-emerald-300">Pembuat rencana yang bayar</span><span className="text-emerald-300">{funnel.imtihan.paid || 0} dari {funnel.imtihan.plannersLoggedIn || 0}{funnel.imtihan.plannersLoggedIn ? ` (${Math.round((funnel.imtihan.paid / funnel.imtihan.plannersLoggedIn) * 100)}%)` : ''}</span></div>
              </div>
            )}
            {funnel.lain && (
              <div className="pt-3 border-t border-white/8" data-admin-lain>
                <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">Fitur lain (orang yang membuka)</div>
                {[['view_live_caption', 'Live Caption'], ['view_ilmi_index', 'Ilmi Index'], ['tutorial_video', 'Memutar video tutorial'], ['kanvas_open', 'Membuka kanvas'], ['selftest', 'Uji diri setelah membaca ringkasan'], ['coupon', 'Memakai kupon grup WhatsApp'], ['wa_prompt', 'Diminta nomor WhatsApp sebelum bayar']].map(([k, label]) => (
                  <div key={k} className="flex justify-between text-xs py-0.5"><span className="text-ink-muted">{label}</span><span className="text-ink">{funnel.lain[k] || 0}</span></div>
                ))}
                <p className="text-[10px] text-ink-soft mt-2 leading-relaxed">Bagian ini dan Mode Imtihan baru tercatat sejak 31 Desember 2026. Sebelumnya kosong karena ditolak database, bukan karena tidak ada yang memakai.</p>
              </div>
            )}
            {Object.keys(funnel.paywallBy || {}).length > 0 && (
              <div className="pt-3 border-t border-white/8">
                <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-2">Batas gratis yang dikenai</div>
                {Object.entries(funnel.paywallBy).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
                  <div key={k} className="flex justify-between text-xs py-0.5"><span className="text-ink-muted">{PAYWALL_LABELS[k] || k}</span><span className="text-ink">{n}</span></div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>
      <div className="mt-4">
        {(funnel.stuck || []).length > 0 && (
          <Panel title={`Akun baru yang belum sampai hasil pertama (${funnel.stuckTotal})`} >
            <p className="text-[11px] text-ink-soft mb-2">Daftar di periode ini tetapi belum ada panggilan AI yang tercatat pada data analitik. Verifikasi aktivitas member sebelum menghubungi. Sapa mereka lewat WhatsApp: tanya apa yang bikin bingung, lalu tawarkan bantuan.</p>
            <div className="divide-y divide-white/5 max-h-80 overflow-y-auto">
              {funnel.stuck.map(u => {
                const wa = String(u.wa || "").replace(/\D/g, "");
                const msg = `Assalamu'alaikum ${String(u.name || "").split(" ")[0]}, saya dari Talqeeh. Lihat kamu sudah daftar tapi belum sempat coba. Ada yang bikin bingung atau kendala waktu unggah materi? Kalau mau, saya bantu langsung ya.`;
                return (
                  <div key={u.code} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="text-ink truncate">{u.name || u.email || u.code}</div>
                      <div className="text-ink-soft truncate">{u.stage} · daftar {new Date(u.at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}{u.email ? ` · ${u.email}` : ""}</div>
                    </div>
                    {wa
                      ? <a href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-xs px-3 py-1.5 flex-shrink-0">Sapa via WA</a>
                      : <span className="text-ink-soft flex-shrink-0">belum ada WA</span>}
                  </div>
                );
              })}
            </div>
          </Panel>
        )}
      </div>
    </Section>
  );
};

/* Talqeeh World: di langkah mana pemain berhenti (api/_lib/game-funnel.js). Tiap jalur menghitung orang yang sama dari
   langkah ke langkah, jadi selisih antarlangkah boleh dibaca sebagai orang yang berhenti. */
const JalurGame = ({ jalur, bocor, sempit, kata = 'berhenti di sini' }) => (
  <ol className="space-y-1">
    {jalur.map((l, i) => {
      const awal = jalur[0].n, sesudah = jalur[i + 1], hilang = sesudah ? l.n - sesudah.n - (l.lewat || 0) : 0;
      const parah = !!bocor && sesudah?.id === bocor.id;
      return (
        <li key={l.id}>
          <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 ${sempit ? '' : 'sm:grid-cols-[minmax(0,13rem)_1fr_auto]'}`}>
            <span className="text-xs text-ink">{l.label}</span>
            <div className={`h-4 rounded bg-white/4 overflow-hidden col-span-2 row-start-2 ${sempit ? '' : 'sm:col-span-1 sm:row-start-auto'}`} aria-hidden="true">
              <div className="h-full rounded" style={{ width: `${awal && l.n ? Math.max(1, (l.n / awal) * 100) : 0}%`, background: 'var(--a-green, #3ecf8e)' }}/>
            </div>
            <span className="text-xs text-right sm:min-w-[5.5rem] text-ink-muted"><span className="text-ink font-semibold">{l.n.toLocaleString('id-ID')}</span>{awal > 0 && i > 0 && ` · ${Math.round((l.n / awal) * 100)}%`}</span>
          </div>
          {sesudah && (hilang > 0 || l.lewat > 0) && (
            <p className={`text-[11px] py-1 ${parah ? 'text-amber-300 font-medium' : 'text-ink-muted'}`}>
              ↳ {[hilang > 0 && `${hilang.toLocaleString('id-ID')} ${kata} (${Math.round((hilang / l.n) * 100)}%)`, l.lewat > 0 && `${l.lewat.toLocaleString('id-ID')} melewati latihan`].filter(Boolean).join(' · ')}{parah && ', paling besar'}
            </p>
          )}
        </li>
      );
    })}
  </ol>
);
const ALAT_GAME = [['semua', 'Semua'], ['hp', 'Android'], ['iphone', 'iPhone'], ['laptop', 'Laptop']];
const GameSection = ({ game }) => {
  const [alat, setAlat] = useState('semua');
  if (!game) return <Section title="Talqeeh World: di mana pemain berhenti"><p className="text-sm text-ink-muted">Catatan game belum bisa dihitung.</p></Section>;
  const g = game[alat], b = g.bocor.jalur, bl = g.bocor.latihan;
  const dari = (n, d) => (d ? `${n} dari ${d} (${Math.round((n / d) * 100)}%)` : '—');
  const siap = g.jalur.find(l => l.id === 'siap').n;
  const angka = [['Main 5 menit atau lebih', dari(g.lima, siap)], ['Main 15 menit atau lebih', dari(g.limaBelas, siap)], ['Main lagi di hari lain', dari(g.balik.n, g.balik.dari)], ['Pernah kabur dari misi', g.kabur], ['Menamatkan ceritanya', g.tamat]];
  return (
    <Section title="Talqeeh World: di mana pemain berhenti" right={
      <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1" role="group" aria-label="Alat pemain">
        {ALAT_GAME.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={alat === id} onClick={() => setAlat(id)}
            className={`text-xs px-3 py-1.5 rounded-lg ${alat === id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>{label}</button>
        ))}
      </div>
    }>
      {!g.pemain ? (
        <Panel><p className="text-sm text-ink-muted">Belum ada yang tercatat di periode ini. Angkanya terisi dari siapa pun yang menekan "Main sekarang" sejak pencatatan ini naik.</p></Panel>
      ) : (
        <div className="grid lg:grid-cols-3 gap-4" data-admin-game={alat}>
          <Panel title="Dari tombol Main" className="lg:col-span-2"><JalurGame jalur={g.jalur} bocor={b}/></Panel>
          <Panel title="Bacaan">
            {b ? (
              <p className="text-xs text-ink leading-relaxed">Paling banyak berhenti sesudah <b>{b.dari.toLowerCase()}</b> dan sebelum <b>{b.ke.toLowerCase()}</b>: {dari(b.hilang, b.dariN)}.{bl && <> Di hari pertama, paling banyak berhenti sesudah <b>{bl.dari.toLowerCase()}</b>: {dari(bl.hilang, bl.dariN)}.</>}</p>
            ) : (
              <p className="text-xs text-ink-muted leading-relaxed">{g.pemain < game.cukup ? `Baru ${g.pemain} orang. Di bawah ${game.cukup} orang, satu dua pemain sudah menggeser persentasenya jauh, jadi jangan disimpulkan dulu. Lebih cepat ketahuan kalau kamu duduk di sebelah teman yang baru pertama main.` : 'Belum ada langkah yang ditinggal cukup banyak orang.'}</p>
            )}
            <dl className="mt-4 pt-3 border-t border-white/8">
              {angka.map(([k, v]) => <div key={k} className="flex justify-between gap-3 text-xs py-0.5"><dt className="text-ink-muted">{k}</dt><dd className="text-ink text-right">{v}</dd></div>)}
            </dl>
          </Panel>
          <Panel title="Hari pertama (pemain baru)" className="lg:col-span-2">
            {g.latihan[0].n ? <JalurGame jalur={g.latihan} bocor={bl}/> : <p className="text-xs text-ink-muted">Belum ada pemain baru.</p>}
          </Panel>
          <Panel title="Sesudah mulai main">
            {g.utama[0].n ? <JalurGame jalur={g.utama} sempit kata="belum lanjut"/> : <p className="text-xs text-ink-muted">Belum ada yang masuk misi utama.</p>}
            <dl className="mt-4 pt-3 border-t border-white/8">
              <div className="text-[11px] text-ink-muted mb-1">Orang yang menyelesaikan minimal satu:</div>
              {[...g.kegiatan].sort((a, z) => z.n - a.n).map(k => <div key={k.id} className="flex justify-between gap-3 text-xs py-0.5"><dt className="text-ink-muted">{k.label}</dt><dd className="text-ink">{k.n.toLocaleString('id-ID')}</dd></div>)}
            </dl>
          </Panel>
          <p className="lg:col-span-3 text-[11px] text-ink-muted leading-relaxed">Dihitung per browser dengan ID acak, bukan per akun: orang yang sama di HP dan laptop terhitung dua. Kalau sebuah angka tiba-tiba berubah, cek dulu apa yang dinaikkan hari itu.</p>
        </div>
      )}
    </Section>
  );
};

/* Peta Pasar ("Crossing the Chasm"): pilih satu angkatan untuk dikuasai dulu (api/_lib/market-map.js). */
const AdminMarketMap = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [sort, setSort] = useState('score');
  useEffect(() => { adminMembersAPI('market-map').then(setData).catch(e => setError(e.message || 'Gagal memuat peta pasar')); }, []);
  const facLabel = (id) => (window.FACULTIES || []).find(f => f.id === id)?.label || id;
  const rows = data ? [...data.rows].sort((a, b) => (b[sort] ?? 0) - (a[sort] ?? 0)) : [];
  const top = data?.rows?.find(r => r.candidate === 1);
  const th = (k, l) => <th className="text-left px-3 py-2"><button onClick={() => setSort(k)} className={sort === k ? 'text-emerald-200' : ''}>{l}{sort === k ? ' ↓' : ''}</button></th>;
  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-4xl font-semibold text-ink mb-1">Peta Pasar</h1>
        <p className="text-ink-muted">Kuasai satu angkatan dulu sampai mayoritas memakai Talqeeh, baru pindah ke angkatan sebelahnya. Data dari profil belajar, pembayaran lunas, Bank Soal, dan pustaka jadwal.</p>
      </div>
      {error && <div className="card-glass p-4 text-sm text-rose-300">{error}</div>}
      {!data && !error && <div className="card-glass p-4 text-sm text-ink-muted">Memuat peta pasar…</div>}
      {data && (
        <>
          <Section title="Kandidat pasar pertama">
            {top ? (
              <div className="card-glass p-5 border border-emerald-500/30" data-market-top>
                <div className="text-[11px] uppercase tracking-wider text-emerald-300">Skor tertinggi</div>
                <div className="text-2xl font-semibold text-ink mt-1">{facLabel(top.faculty)} · Tingkat {top.level}{top.gender ? ` · ${top.gender === 'banin' ? 'Banin' : 'Banat'}` : ''}</div>
                <div className="text-sm text-ink-muted mt-2">{top.users} akun · {top.paid} sudah bayar ({top.conv}%) · Bank Soal {top.bankSheets} lembar dari {top.bankYears} tahun · jadwal imtihan {top.hasJadwal ? 'sudah ada' : 'belum ada'} di pustaka</div>
                <ul className="text-[13px] text-ink mt-3 space-y-1 list-disc pl-5">
                  {top.bankYears < 3 && <li>Lengkapi Bank Soal maddah tingkat ini sampai minimal 3 tahun supaya Pola Soal-nya bermakna.</li>}
                  {!top.hasJadwal && <li>Unggah jadwal imtihan angkatan ini ke Mode Imtihan (pustaka jadwal), lalu bagikan tautannya ke grup angkatan.</li>}
                  <li>Rekrut 2–3 mitra di angkatan ini (ketua angkatan / pengurus kekeluargaan) dan pakai paket rombongan.</li>
                  <li>Target: lebih dari 40% angkatan ini memakai Talqeeh sebelum pindah ke angkatan berikutnya.</li>
                </ul>
              </div>
            ) : <div className="card-glass p-4 text-sm text-ink-muted">Belum ada angkatan dengan minimal 5 akun yang profilnya lengkap.</div>}
          </Section>
          <Section title={`Semua angkatan (${data.rows.length}) · ${data.total} akun terpetakan, ${data.unmapped} tanpa fakultas/tingkat`}>
            <div className="card-glass p-0 overflow-x-auto" data-market-table>
              <table className="w-full text-sm">
                <thead><tr className="text-[11px] uppercase text-ink-soft">
                  <th className="text-left px-3 py-2">#</th><th className="text-left px-3 py-2">Angkatan</th>
                  {th('users', 'Akun')}{th('paid', 'Bayar')}{th('conv', 'Konversi')}{th('bankYears', 'Bank soal')}<th className="text-left px-3 py-2">Jadwal</th>{th('score', 'Skor')}
                </tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={`${r.faculty}|${r.level}|${r.gender}`} className="border-t border-white/[0.06]">
                      <td className="px-3 py-2 text-ink-soft">{r.candidate ? <span className="text-emerald-300 font-semibold">★{r.candidate}</span> : i + 1}</td>
                      <td className="px-3 py-2 text-ink">{facLabel(r.faculty)} · Tk {r.level}{r.gender ? ` · ${r.gender === 'banin' ? 'Banin' : 'Banat'}` : ''}</td>
                      <td className="px-3 py-2 tabular-nums">{r.users}</td>
                      <td className="px-3 py-2 tabular-nums">{r.paid}</td>
                      <td className="px-3 py-2 tabular-nums">{r.conv}%</td>
                      <td className="px-3 py-2 tabular-nums">{r.bankYears} thn · {r.bankSheets} lbr</td>
                      <td className="px-3 py-2">{r.hasJadwal ? '✓' : '–'}</td>
                      <td className="px-3 py-2 tabular-nums text-ink-soft">{r.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[12px] text-ink-soft mt-2">Skor = jumlah akun × (0,3 + konversi) × kesiapan produk (Bank Soal ≥3 tahun penuh, ada sebagian 0,75, belum ada 0,5; +10% kalau jadwal sudah di pustaka). Akun dihitung dari profil belajar yang mengisi fakultas & tingkat.</p>
          </Section>
        </>
      )}
    </div>
  );
};

const AdminAnalytics = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError('');
    adminMembersAPI('analytics', null, null, { days })
      .then(setData)
      .catch(e => setError(e.message || 'Gagal memuat analitik'))
      .finally(() => setLoading(false));
  }, [days]);

  const header = (
    <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
      <div>
        <h1 className="font-display text-4xl font-semibold text-ink mb-1">Analitik</h1>
        <p className="text-ink-muted">Pemasukan, pertumbuhan member, AI Partner, dan pemakaian Library.</p>
      </div>
      <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1">
        {[7, 30, 90].map(d => (
          <button key={d} onClick={() => setDays(d)}
            className={`text-xs px-3 py-1.5 rounded-lg ${days === d ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>
            {d} hari
          </button>
        ))}
      </div>
    </div>
  );

  if (error) return <div>{header}<div className="card-glass p-6 text-sm text-rose-400">{String(error)}</div></div>;
  if (loading || !data) return <div>{header}<div className="card-glass p-8 text-center text-ink-muted text-sm animate-pulse">Menghitung analitik…</div></div>;

  const { revenue, members, ai, library } = data;
  const facultyLabel = (id) => (typeof FACULTIES !== 'undefined' && FACULTIES.find(f => f.id === id)?.label) || { s2: 'S2', lainnya: 'Lainnya', mahad: "Ma'had" }[id] || id;
  const levelLabel = (id) => (typeof LEVELS !== 'undefined' && (LEVELS.find(l => l.id === id)?.short || LEVELS.find(l => l.id === id)?.label)) || id;
  const avgActive = members.presentByDay.length ? Math.round(members.presentByDay.reduce((s, d) => s + d.count, 0) / members.presentByDay.length) : 0;

  return (
    <div>
      {header}

      {/* Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-10">
        <KpiCard label="Pemasukan" value={rupiah(revenue.total)} delta={<Delta now={revenue.total} prev={revenue.prevTotal}/>}/>
        <KpiCard label="Akun baru" value={members.newInRange} delta={<Delta now={members.newInRange} prev={members.newPrev}/>}
          sub={members.freeNewInRange ? `${members.freeNewInRange} di antaranya akun gratis` : null}/>
        <KpiCard label="Aktif belajar" value={members.activeInRange} sub={`rata-rata ${avgActive}/hari`}/>
        <KpiCard label="Gratis → Library" value={members.freeConversionRate == null ? '—' : `${Math.round(members.freeConversionRate * 100)}%`}
          sub={`${members.freeConverted} dari ${members.freeStarted} akun gratis`}/>
        <KpiCard label={ai.tokenModel ? "Punya token" : "Pelanggan AI aktif"} value={ai.activeSubscribers}
          sub={ai.conversionRate == null ? null : `${Math.round(ai.conversionRate * 100)}% pencoba AI ${ai.tokenModel ? 'membeli token' : 'berlangganan'}`}/>
        <KpiCard label={costLabel(ai)} value={usd(ai.estCostUsd)} delta={<Delta now={ai.estCostUsd} prev={ai.estCostPrevUsd} invert/>}/>
      </div>

      <Section title="Pengguna kembali & pembelian ulang">
        {data.health?.available ? <div className="grid md:grid-cols-2 gap-4">
          <KpiCard label="Kembali memakai AI dalam 7 hari" value={`${data.health.returned} / ${data.health.eligible}`} sub="Akun baru yang sudah berumur 7 hari; ada panggilan AI pada hari ke-1 sampai ke-7 setelah daftar. Bukan sekadar login, belum membuktikan hasil belajar."/>
          <KpiCard label="Pembeli ulang di periode ini" value={`${data.health.repeat} / ${data.health.buyers}`} sub="Pembeli dengan transaksi lunas bernominal positif sebelumnya, termasuk sebelum periode ini. Hanya checkout yang tercatat dan terhubung ke kode member; pembayaran lama di luar sistem belum tercakup."/>
        </div> : <p className="text-sm text-ink-muted">Data belum lengkap; ukuran kembali dan pembelian ulang belum tersedia.</p>}
      </Section>
      <AsalSection asal={data.funnel?.asal}/>
      <FunnelSection funnel={data.funnel}/>
      <GameSection game={data.funnel?.game}/>

      {/* Pemasukan */}
      <Section title="Pemasukan & penjualan">
        <div className="grid lg:grid-cols-3 gap-4">
          <Panel title="Pemasukan per hari" className="lg:col-span-2">
            <BarChart data={revenue.byDay} format={rupiah}
              series={[{ key: 'library', label: 'Library', color: 'var(--a-gold, #c9a86a)' }, { key: 'ai', label: ai.tokenModel ? 'Token AI' : 'AI Partner', color: 'var(--a-green, #3ecf8e)' }]}/>
          </Panel>
          <Panel title="Rincian">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-ink-muted">Library</span><span className="text-ink">{rupiah(revenue.library)}</span></div>
              <div className="flex justify-between"><span className="text-ink-muted">{ai.tokenModel ? 'Token AI' : 'AI Partner'}</span><span className="text-ink">{rupiah(revenue.ai)}</span></div>
              <div className="flex justify-between border-t border-white/8 pt-3"><span className="text-ink-muted">Transaksi Talqeeh</span><span className="text-ink">{revenue.transactions}</span></div>
              <div className="flex justify-between"><span className="text-ink-muted">Rata-rata transaksi</span><span className="text-ink">{rupiah(revenue.transactions ? revenue.total / revenue.transactions : 0)}</span></div>
              {revenue.otherCount > 0 && (
                <div className="text-[11px] text-ink-soft border-t border-white/8 pt-3 leading-relaxed">
                  {revenue.otherCount} transaksi produk lain di akun Mayar ({rupiah(revenue.otherAmount)}) tidak dihitung — misalnya penjualan Nemsyi.
                </div>
              )}
              {revenue.checkoutsReady === false && (
                <div className="text-[11px] text-amber-300 leading-relaxed">
                  Jalankan migrations/mayar_api.sql di Supabase supaya pembayaran lewat Mayar API ikut terhitung.
                </div>
              )}
            </div>
          </Panel>
        </div>
      </Section>

      {/* Member */}
      <Section title="Pertumbuhan member">
        <div className="grid lg:grid-cols-2 gap-4 mb-4">
          <Panel title={`Member baru per hari · total ${members.total}`}>
            <BarChart data={members.newByDay} series={[{ key: 'count', label: 'Member baru', color: 'var(--a-gold, #c9a86a)' }]} height={140}/>
          </Panel>
          <Panel title="Member yang belajar per hari">
            <LineChart data={members.presentByDay.map(d => ({ day: d.day, value: d.count }))} format={v => `${v} member`}/>
            <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <div className="rounded-xl bg-white/3 p-3"><div className="text-ink font-semibold">{members.login7}</div><div className="text-[11px] text-ink-soft">login 7 hari terakhir</div></div>
              <div className="rounded-xl bg-white/3 p-3"><div className="text-ink font-semibold">{members.login30}</div><div className="text-[11px] text-ink-soft">login 30 hari terakhir</div></div>
            </div>
          </Panel>
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          <Panel title="Status akun">
            <ProportionBar parts={[
              { label: 'Member Library', value: members.paid ?? members.active, color: 'var(--a-gold, #c9a86a)' },
              { label: 'Akun gratis', value: members.free || 0, color: 'var(--a-blue, #60a5fa)' },
              { label: 'Nonaktif/expired', value: Math.max(0, members.total - members.active), color: '#f43f5e' },
            ]}/>
            <div className="text-[11px] text-ink-soft mt-3">
              {members.googleLinked} akun sudah login Google · {members.pinPending} member lama belum menautkan (butuh PIN)
            </div>
          </Panel>
          <Panel title="Sebaran fakultas">
            <HBarList color="#c9a86a" items={Object.entries(members.faculty).sort((a, b) => b[1] - a[1]).slice(0, 8)
              .map(([id, n]) => ({ label: facultyLabel(id), value: n }))}/>
          </Panel>
        </div>
      </Section>

      {/* AI Partner */}
      <Section title={ai.tokenModel ? "AI Partner, token & biaya" : "AI Partner & biaya"}>
        {!ai.migrated && <div className="card-glass p-4 mb-4 text-sm text-amber-300">Sebagian data AI Partner belum tersedia — pastikan migrasi AI Partner sudah dijalankan.</div>}
        <div className="grid lg:grid-cols-3 gap-4 mb-4">
          <Panel title="Pemakaian AI per hari" className="lg:col-span-2">
            <BarChart data={ai.usageByDay} height={160}
              series={Object.entries(AI_KIND_LABELS).filter(([, v]) => !v.costOnly).map(([key, v]) => ({ key, label: v.label, color: v.color }))}/>
          </Panel>
          <Panel title={ai.tokenModel ? "Coba gratis → beli token" : "Coba gratis → berlangganan"}>
            <div className="space-y-3">
              {[
                ['Semua akun aktif', members.active, '#6b7280'],
                ['Mencoba AI Partner', ai.trialsStarted, '#c9a86a'],
                [ai.tokenModel ? 'Membeli token' : 'Berlangganan', ai.trialConverted, '#3ecf8e'],
              ].map(([label, value, color], i, arr) => (
                <div key={label}>
                  <div className="flex justify-between text-sm mb-1"><span className="text-ink-muted">{label}</span><span className="text-ink">{value}</span></div>
                  <div className="h-3 rounded-full bg-white/6 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${arr[0][1] ? (value / arr[0][1]) * 100 : 0}%`, background: color }}/>
                  </div>
                </div>
              ))}
              {ai.tokenModel ? (
                <div className="text-[11px] text-ink-soft pt-1 leading-relaxed">
                  Punya token sekarang: {ai.tokenHolders} · pernah membeli AI: {ai.tokenBuyers}<br/>
                  Token beredar: {Number(ai.tokensOutstanding || 0).toLocaleString('id-ID')} (biaya AI paling besar ±{rupiah((ai.tokensOutstanding || 0) * 0.0001 * 16500)} kalau semuanya terpakai)
                </div>
              ) : <div className="text-[11px] text-ink-soft pt-1">Pelanggan aktif sekarang: {ai.activeSubscribers}</div>}
            </div>
          </Panel>
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <Panel title={ai.costSource === 'real' ? 'Pemakaian & biaya per fitur' : 'Pemakaian & perkiraan biaya per fitur'} className="lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-[11px] uppercase tracking-wider text-ink-soft text-left">
                  <th className="pb-2 font-medium">Fitur</th><th className="pb-2 font-medium text-right">Jumlah</th><th className="pb-2 font-medium text-right">Biaya</th>
                </tr></thead>
                <tbody>
                  {Object.entries(AI_KIND_LABELS).filter(([k, v]) => !v.costOnly || ai.costByKind[k] > 0).map(([k, v]) => (
                    <tr key={k} className="border-t border-white/6">
                      <td className="py-2"><span className="inline-block w-2 h-2 rounded-sm mr-2" style={{ background: v.color }}/>{v.label} <span className="text-[11px] text-ink-soft">({v.sub})</span></td>
                      <td className="py-2 text-right text-ink">{v.costOnly ? '—' : (ai.usageByKind[k] || 0).toLocaleString('id-ID')}</td>
                      <td className="py-2 text-right text-ink-muted">{usd(ai.costByKind[k])}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-white/12">
                    <td className="py-2 text-ink font-medium">Total</td>
                    <td className="py-2 text-right text-ink-soft">{ai.setsCreated} materi baru</td>
                    <td className="py-2 text-right text-ink font-medium">{usd(ai.estCostUsd)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-ink-soft mt-3 leading-relaxed">
              {costNote(ai)}
            </p>
          </Panel>
          <Panel title="Format materi">
            <HBarList items={Object.entries(ai.bySource).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ label: SOURCE_LABELS[k] || k, value: n }))}
              empty="Belum ada materi di periode ini."/>
            <div className="text-[11px] text-ink-soft mt-3">Total materi sepanjang waktu: {ai.setsTotal}</div>
          </Panel>
        </div>
        {ai.topUsers.length > 0 && (
          <Panel title="Pengguna AI terbanyak (periode ini)" className="mt-4">
            <p className="text-[11px] text-ink-soft -mt-1 mb-3">Urut dari biaya terbesar. "x" = jumlah pemakaian fitur. {costNote(ai)}</p>
            <div className="space-y-2">
              {ai.topUsers.map(u => (
                <div key={u.code} className="flex items-center justify-between gap-3 text-sm p-2.5 rounded-lg bg-white/3">
                  <div className="min-w-0">
                    <div className="text-ink truncate">{u.name}</div>
                    <div className="text-[11px] text-ink-soft font-mono">{u.code} · {u.subscribed ? 'pelanggan' : 'coba gratis/nonaktif'}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-ink">{u.count.toLocaleString('id-ID')}x</div>
                    <div className="text-[11px] text-ink-soft">{usd(u.cost)}</div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        )}
      </Section>

      {/* Kualitas AI */}
      <AiQualitySection quality={data.quality}/>

      {/* Library */}
      <Section title="Engagement Library (sepanjang waktu)">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <KpiCard label="Maddah dibuka" value={library.totalOpens.toLocaleString('id-ID')}/>
          <KpiCard label="Prompt disalin" value={library.totalPrompts.toLocaleString('id-ID')}/>
          <KpiCard label="Catatan Kurasah" value={library.notes.toLocaleString('id-ID')}/>
          <KpiCard label="Muqaranah dibuat" value={library.muqaranah.toLocaleString('id-ID')}/>
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <Panel title="Maddah terpopuler" className="lg:col-span-2">
            <HBarList items={library.topMaddah.map(x => {
              const md = (typeof getMaddahById !== 'undefined' && getMaddahById(x.id)) || (typeof getMahadMaddahById !== 'undefined' && getMahadMaddahById(x.id));
              return { label: md?.name || x.id, sub: `${x.prompts} prompt disalin`, value: x.opens };
            })} format={v => `${v} buka`}/>
          </Panel>
          <Panel title="Bank soal (cek diri)">
            <ProportionBar parts={[
              { label: 'Paham', value: library.soal.paham, color: 'var(--a-green, #3ecf8e)' },
              { label: 'Belum', value: library.soal.belum, color: 'var(--a-amber, #f59e0b)' },
            ]}/>
            <p className="text-[11px] text-ink-soft mt-3">Jumlah tanda "Paham/Belum" yang diberi member di Bank Soal.</p>
          </Panel>
        </div>
      </Section>
    </div>
  );
};

/* ============== MEMBERS ============== */
const MEMBER_TYPE_CONFIG = {
  berbayar: { label: 'Berbayar', color: 'var(--a-green, #3ecf8e)', bg: 'rgba(62,207,142,0.1)',  icon: '💳' },
  gratis:   { label: 'Gratis (akses penuh)', color: 'var(--a-violet, #a78bfa)', bg: 'rgba(167,139,250,0.1)', icon: '🎁' },
  trial:    { label: 'Trial',    color: 'var(--a-amber, #fbbf24)', bg: 'rgba(251,191,36,0.1)',  icon: '⏳' },
  reward:   { label: 'Reward',   color: 'var(--a-amber, #f97316)', bg: 'rgba(249,115,22,0.1)',  icon: '🏆' },
};
// Warna tulisan untuk label berwarna tetap: di tema terang memakai versi yang lebih gelap supaya terbaca.
const INK = {
  '#3ecf8e': 'var(--a-green, #3ecf8e)', '#c9a86a': 'var(--a-gold, #c9a86a)', '#60a5fa': 'var(--a-blue, #60a5fa)',
  '#f59e0b': 'var(--a-amber, #f59e0b)', '#f97316': 'var(--a-amber, #f97316)', '#9497a9': 'var(--t-3, #9497a9)', '#888888': 'var(--t-3, #a3a3a3)',
};

// Member berbayar yang belum punya email Google dan belum login → perlu diisi admin.
const needsEmail = (m) => m.tier !== "free" && !m.googleLinked && !m.email;

// Paket per member: Library dari tabel members, AI Partner dari ai_subscriptions (aturan sama dengan getAiAccess).
const isLibraryMember = (m) => m.tier !== "free" && m.status === "active";
const buildAiIndex = (rows) => {
  const now = new Date();
  const idx = {};
  for (const r of rows || []) {
    if (!r.member_code) continue;
    const cur = idx[r.member_code] || { active: false, expiresAt: null, unlimited: false, lastExpired: null };
    const live = r.status === "active" && (!r.expires_at || new Date(r.expires_at) > now);
    if (live) {
      cur.active = true;
      if (!r.expires_at) cur.unlimited = true;
      else if (!cur.expiresAt || r.expires_at > cur.expiresAt) cur.expiresAt = r.expires_at;
    } else if (r.expires_at && (!cur.lastExpired || r.expires_at > cur.lastExpired)) {
      cur.lastExpired = r.expires_at;
    }
    idx[r.member_code] = cur;
  }
  return idx;
};
const formatShortDate = (iso) => iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "";

const PLAN_FILTERS = [
  { value: 'library',      label: 'Member Library',      color: 'var(--a-gold, #c9a86a)', test: (m, ai) => isLibraryMember(m) },
  { value: 'ai_aktif',     label: 'AI Partner aktif',    color: 'var(--a-green, #3ecf8e)', test: (m, ai) => !!ai[m.code]?.active },
  { value: 'library_ai',   label: 'Library + AI',        color: 'var(--a-violet, #a78bfa)', test: (m, ai) => isLibraryMember(m) && !!ai[m.code]?.active },
  { value: 'library_only', label: 'Library tanpa AI',    color: 'var(--a-amber, #f59e0b)', test: (m, ai) => isLibraryMember(m) && !ai[m.code]?.active },
  { value: 'ai_habis',     label: 'AI Partner habis',    color: 'var(--a-amber, #f97316)', test: (m, ai) => !ai[m.code]?.active && !!ai[m.code]?.lastExpired },
];
/* Model token: filter berdasarkan saldo token dan jadwal isi ulang (ai.__sch = jadwal member lama per kode). */
const TOKEN_FILTERS = [
  { value: 'library',      label: 'Member Library',      color: 'var(--a-gold, #c9a86a)', test: (m) => isLibraryMember(m) },
  { value: 'punya_token',  label: 'Punya token',         color: 'var(--a-green, #3ecf8e)', test: (m) => (m.tokens || 0) > 0 },
  { value: 'token_habis',  label: 'Token habis',         color: 'var(--a-amber, #f97316)', test: (m) => m.tokens !== null && m.tokens <= 0 && m.tier !== 'free' },
  { value: 'isi_ulang',    label: 'Member lama (isi ulang bulanan)', color: 'var(--a-violet, #a78bfa)', test: (m, ai) => !!ai?.__sch?.[m.code] },
];
/* Dari mana akses anggota ini? Dihitung dari tagihan lunas dan buku token (members-tracking) + catatan akun.
   online = ada pembayaran Mayar; manual = pembayaran dicatat admin; admin = diberi admin tanpa nominal; legacy = member lama
   yang pembayarannya belum tercatat sama sekali; trial = akses trial; free = akun gratis. */
const sourceOf = (m, map) => {
  if (m.tier === 'free') return 'free';
  const t = map?.[m.code];
  if (t?.online > 0) return 'online';
  if (t?.manual > 0) return 'manual';
  if (m.member_type === 'trial') return 'trial';
  if (t?.tok?.admin_gift || t?.tok?.admin_sale || /admin/i.test(m.notes || '')) return 'admin';
  return 'legacy';
};
const matchesMemberFilter = (m, value, ai) => {
  if (value === 'semua') return true;
  if (value === 'trk_coupon') return !!m.couponAt;
  if (String(value).startsWith('trk_')) return !!ai?.__trk && sourceOf(m, ai.__trk) === value.slice(4);
  if (value === 'belum_email') return needsEmail(m);
  if (value === 'akun_gratis') return m.tier === 'free';
  const plan = (ai?.__sch ? TOKEN_FILTERS : PLAN_FILTERS).find(p => p.value === value);
  if (plan) return plan.test(m, ai);
  return m.tier !== 'free' && m.member_type === value;
};

// Isi email langsung di baris tabel member: Enter untuk menyimpan (Library selamanya, tanpa PIN).
const InlineEmail = ({ member, onLinked }) => {
  const toast = useToast();
  const [editing, setEditing] = useState(!member.email);
  const [value, setValue] = useState(member.email || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const email = value.trim().toLowerCase();
    if (!email || busy) return;
    if (email === (member.email || "").toLowerCase()) { setEditing(false); return; }
    setBusy(true);
    setError("");
    try {
      const [r] = await adminLinkEmails([{ code: member.code, email }]);
      if (!r?.ok) { setError(r?.error || "Gagal menyimpan"); return; }
      toast.push(`${member.name}: email tersimpan${r.mergedFree ? " · akun gratisnya digabung" : ""}.`);
      setEditing(false);
      onLinked(r);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!editing) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-ink">{member.email}</span>
        <button onClick={() => setEditing(true)} className="text-[11px] text-emerald-300 hover:text-emerald-200">ubah</button>
      </div>
    );
  }
  return (
    <div className="min-w-[220px]">
      <div className="flex items-center gap-1.5">
        <input type="email" value={value} disabled={busy} placeholder="email Google…"
          onChange={e => { setValue(e.target.value); setError(""); }}
          onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape" && member.email) { setValue(member.email); setEditing(false); } }}
          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-ink outline-none font-mono focus:border-emerald-500/50"/>
        <button onClick={save} disabled={busy || !value.trim()} title="Simpan (Enter)"
          className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 border ${value.trim() ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200" : "border-white/10 text-ink-soft"}`}>
          {busy ? <span className="w-3 h-3 border-2 border-emerald-400/30 border-t-emerald-300 rounded-full animate-spin"/> : <Icon name="check" className="w-3.5 h-3.5"/>}
        </button>
      </div>
      {error && <div className="text-[11px] text-rose-400 mt-1">{error}</div>}
    </div>
  );
};

/* ── Member lama: admin memasukkan email Google → Library selamanya, login tanpa PIN ── */
const LegacyLinkPanel = ({ members, onDone, onClose }) => {
  const toast = useToast();
  const legacy = members
    .filter(m => m.tier !== "free" && !m.googleLinked)
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const [emails, setEmails] = useState(() => Object.fromEntries(legacy.map(m => [m.code, m.email || ""])));
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");

  const shown = legacy.filter(m => !query || `${m.name} ${m.code} ${m.whatsapp}`.toLowerCase().includes(query.toLowerCase()));
  const pending = legacy.filter(m => (emails[m.code] || "").trim() && (emails[m.code] || "").trim().toLowerCase() !== (m.email || "").toLowerCase() || ((emails[m.code] || "").trim() && m.status !== "active"));

  const run = async (list) => {
    if (!list.length) return;
    setBusy(true);
    try {
      const data = await adminLinkEmails(list.map(m => ({ code: m.code, email: emails[m.code] })));
      const next = { ...results };
      for (const r of (Array.isArray(data) ? data : [])) next[r.code] = r;
      setResults(next);
      const ok = (data || []).filter(r => r.ok).length;
      const fail = (data || []).length - ok;
      toast.push(`${ok} member terhubung${fail ? `, ${fail} gagal — lihat keterangan merah` : ""}.`);
      if (ok) onDone();
    } catch (err) {
      toast.push("Gagal: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card-glass p-5 mb-4" style={{ border: "1px solid rgba(201,168,106,0.3)" }}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="font-display text-lg font-semibold text-ink">Hubungkan email member lama</div>
          <p className="text-xs text-ink-muted leading-relaxed mt-1 max-w-2xl">
            Isi email Google tiap member lama. Setelah disimpan, member itu jadi <span className="text-ink">Library selamanya</span> dan
            cukup login Google dengan email tersebut — tanpa PIN. {tokenModeCache ? 'Token AI tidak ikut; mereka mendapat hadiah token member Library otomatis, atau beri lewat "Beri akses".' : 'AI Partner tidak termasuk (tetap bayar sendiri).'}
            Kalau member sudah telanjur punya akun gratis dengan email itu, akun gratisnya otomatis digabung ke keanggotaan lama.
          </p>
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center flex-shrink-0">
          <Icon name="x" className="w-4 h-4"/>
        </button>
      </div>

      {legacy.length === 0 ? (
        <div className="text-sm text-ink-muted py-4">Semua member lama sudah terhubung ke akun Google. 🎉</div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama / kode / WA…"
              className="flex-1 min-w-[180px] bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none"/>
            <span className="text-xs text-ink-soft">{legacy.length} belum terhubung</span>
            <button onClick={() => run(pending)} disabled={busy || !pending.length} className="btn btn-gold text-sm px-4 py-2">
              {busy ? "Menyimpan…" : `Simpan ${pending.length || ""} yang diisi`}
            </button>
          </div>
          <div className="max-h-[480px] overflow-y-auto rounded-xl border border-white/8">
            {shown.map(m => {
              const r = results[m.code];
              const expired = m.status !== "active";
              return (
                <div key={m.code} className="flex flex-col md:flex-row md:items-center gap-2 px-3 py-2.5 border-b border-white/5 last:border-0">
                  <div className="md:w-64 min-w-0">
                    <div className="text-sm text-ink truncate">{m.name}</div>
                    <div className="text-[11px] text-ink-soft font-mono truncate">
                      {m.code}{m.whatsapp ? ` · ${m.whatsapp}` : ""}
                      {expired && <span className="text-amber-300 font-sans"> · {m.status}</span>}
                    </div>
                  </div>
                  <input type="email" value={emails[m.code] || ""} placeholder="email@gmail.com"
                    onChange={e => { setEmails(v => ({ ...v, [m.code]: e.target.value })); setResults(v => ({ ...v, [m.code]: undefined })); }}
                    onKeyDown={e => { if (e.key === "Enter" && (emails[m.code] || "").trim()) run([m]); }}
                    className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-ink outline-none font-mono"/>
                  <div className="flex items-center gap-2 md:w-56 justify-between md:justify-end">
                    {r && (r.ok
                      ? <span className="text-[11px] text-emerald-300">✓ Library aktif{r.mergedFree ? " · akun gratis digabung" : ""}</span>
                      : <span className="text-[11px] text-rose-400">{r.error}</span>)}
                    <button onClick={() => run([m])} disabled={busy || !(emails[m.code] || "").trim()}
                      className="btn btn-ghost text-xs px-3 py-1.5 flex-shrink-0">Simpan</button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-ink-soft mt-3">
            Kirim ke member: "Buka talqeeh.id → Masuk dengan Google pakai email yang kamu daftarkan. Akses Library langsung aktif."
            Catatan & progres dari akun gratis mereka (kalau ada) tidak ikut pindah.
          </p>
        </>
      )}
    </div>
  );
};

const AdminMembers = () => {
  const [members,    setMembers]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [genOpen,    setGenOpen]    = useState(false);
  const [search,     setSearch]     = useState("");
  const [filterType, setFilterType] = useState("semua");
  const [linkOpen,   setLinkOpen]   = useState(false);
  const [grantOpen,  setGrantOpen]  = useState(false);
  const [picked,     setPicked]     = useState(() => new Set());
  const [deleting,   setDeleting]   = useState(false);
  const [aiIndex,    setAiIndex]    = useState({});
  const [aiError,    setAiError]    = useState(null);
  const [trk,        setTrk]        = useState(null);   // pelacakan pembayaran & token per anggota (members-tracking)
  const [bulkPayOpen, setBulkPayOpen] = useState(false);
  const [couponLogOpen, setCouponLogOpen] = useState(false);
  const toast = useToast();
  const loadTracking = () => adminMembersAPI('members-tracking').then(d => setTrk(d?.map ? d : null)).catch(() => setTrk(null));

  // Foto profil Google, { [authId]: alamat }. Dimuat terpisah: daftar member tetap tampil kalau fotonya gagal.
  const [foto, setFoto] = useState({});
  const loadFoto = () => adminMembersAPI('member-photos').then(d => setFoto(d || {})).catch(() => {});

  // Model token: jadwal isi ulang bulanan member lama ({ [kode]: { target, cycle, cycles, nextResetAt, endsAt } }).
  const tokenMode = useTokenMode();
  const [schedules, setSchedules] = useState({});
  /* Isi token sekarang untuk member berbayar yang saldonya belum pernah diisi (member lama & member Library), tanpa
     menunggu mereka membuka Talqeeh. Diproses 25 per panggilan. */
  const [syncing, setSyncing] = useState(null);
  const syncTokens = async () => {
    const codes = members.filter(m => m.tier !== 'free' && m.status === 'active' && m.tokens !== null && !m.tokensGranted).map(m => m.code);
    if (!codes.length) { toast.push('Semua member berbayar sudah punya token.'); return; }
    if (!confirm(`Isi token untuk ${codes.length} member berbayar yang belum pernah diisi? (jatah bulanan member lama + hadiah Library)`)) return;
    const done = {};
    for (let i = 0; i < codes.length; i += 25) {
      setSyncing(`${Math.min(i + 25, codes.length)}/${codes.length}`);
      const r = await aiPartnerAdmin('admin-token-sync', { codes: codes.slice(i, i + 25) }).catch(() => null);
      if (!r?.ok) { toast.push(r?.error || 'Gagal mengisi token. Coba lagi.'); break; }
      Object.assign(done, r.data || {});
    }
    setMembers(prev => prev.map(m => (done[m.code] ? { ...m, tokens: done[m.code].balance, tokensGranted: done[m.code].granted } : m)));
    setSyncing(null);
    const filled = Object.values(done).filter(x => x.granted > 0).length;
    toast.push(`${filled} member sekarang punya token.`);
  };
  const loadAiSubs = async () => {
    try {
      const [r, sch] = await Promise.all([aiPartnerAdmin('admin-list'), aiPartnerAdmin('admin-token-schedules').catch(() => null)]);
      if (!r.ok) throw new Error(r.error || 'gagal');
      setAiIndex(buildAiIndex(r.data));
      if (sch?.ok) setSchedules(sch.data || {});
      setAiError(null);
    } catch (err) {
      setAiError(err.message);
    }
  };

  const loadFromSupabase = async () => {
    setLoading(true);
    setError(null);
    loadAiSubs();
    loadTracking();
    loadFoto();
    try {
      const data = await adminGetAllMembers();
      setMembers(data);
    } catch (err) {
      setError("Tidak bisa memuat data: " + err.message);
      setMembers(sbGetAllMembersFallback());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadFromSupabase(); }, []);

  const updateMember = async (code, patch) => {
    try {
      const current = members.find(m => m.code === code);
      const newEmail = (patch.email || "").trim().toLowerCase();
      // Email baru untuk member berbayar → lewat alur "hubungkan" (Library selamanya, gabung akun gratis).
      if (newEmail && current && current.tier !== "free" && newEmail !== (current.email || "").toLowerCase()) {
        const [r] = await adminLinkEmails([{ code, email: newEmail }]);
        if (!r?.ok) throw new Error(r?.error || "Gagal menghubungkan email");
        const { email, ...rest } = patch;
        patch = rest;
        if (r.mergedFree) toast.push(`Akun gratis ${r.mergedFree} digabung ke member ini.`);
      }
      const updated = await adminUpdateMember(code, patch);
      setMembers(prev => prev.map(m => m.code === code ? updated : m));
      return true;
    } catch (err) {
      toast.push("Gagal update: " + err.message);
      return false;
    }
  };

  const deleteMember = async (code, name) => {
    try {
      await adminDeleteMember(code);
      setMembers(prev => prev.filter(m => m.code !== code));
      toast.push(`Member "${name}" dihapus.`);
    } catch (err) {
      toast.push("Gagal hapus: " + err.message);
    }
  };

  // Hapus banyak member sekaligus. Permanen — konfirmasi menyebut jumlah dan contoh nama.
  const bulkDelete = async () => {
    const chosen = members.filter(m => picked.has(m.code));
    if (!chosen.length || deleting) return;
    const names = chosen.slice(0, 8).map(m => `• ${m.name} (${m.code})`).join("\n");
    const more = chosen.length > 8 ? `\n…dan ${chosen.length - 8} lainnya` : "";
    const linked = chosen.filter(m => m.googleLinked).length;
    const warn = linked ? `\n\n⚠️ ${linked} di antaranya sudah login Google — mereka kehilangan akses.` : "";
    if (!confirm(`Hapus ${chosen.length} member secara permanen?\n\n${names}${more}${warn}\n\nData belajar mereka (catatan, progres, profil, materi AI) ikut terhapus. Tindakan ini tidak bisa dibatalkan.`)) return;
    setDeleting(true);
    try {
      const rows = await adminBulkDelete(chosen.map(m => m.code));
      const gone = new Set((Array.isArray(rows) ? rows : []).map(r => r.code));
      setMembers(prev => prev.filter(m => !gone.has(m.code)));
      setPicked(new Set());
      toast.push(`${gone.size} member dihapus.${gone.size < chosen.length ? ` ${chosen.length - gone.size} gagal — coba Refresh.` : ""}`);
    } catch (err) {
      toast.push("Gagal hapus: " + err.message);
    } finally {
      setDeleting(false);
    }
  };
  const togglePick = (code) => setPicked(prev => { const n = new Set(prev); n.has(code) ? n.delete(code) : n.add(code); return n; });

  const handleAdd = (newMember) => {
    setMembers(prev => [newMember, ...prev]);
  };

  // Model token: filter memakai saldo token & jadwal isi ulang, bukan langganan AI per hari.
  const filterCtx = { ...(tokenMode ? { ...aiIndex, __sch: schedules } : aiIndex), __trk: trk?.map || null };
  const filtered = members.filter(m => {
    const q = search.toLowerCase();
    const matchSearch = !search ||
      m.name.toLowerCase().includes(q) ||
      m.code.toLowerCase().includes(q) ||
      (m.email || "").toLowerCase().includes(q) ||
      (m.whatsapp || "").replace(/\D/g, "").includes(q.replace(/\D/g, "") || "~");
    return matchSearch && matchesMemberFilter(m, filterType, filterCtx);
  });

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.push("Kode tersalin");
  };

  return (
    <div>
      <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl font-semibold text-ink mb-1">Member Access</h1>
          <p className="text-ink-muted">Kelola member, akun Google yang terhubung, PIN aktivasi, dan status.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={loadFromSupabase} className="btn btn-ghost text-xs px-3 py-2 flex items-center gap-1.5">
            <Icon name="refresh" className="w-3.5 h-3.5"/> Refresh
          </button>
          <button onClick={() => setLinkOpen(o => !o)} className="btn btn-ghost text-xs px-3 py-2 flex items-center gap-1.5">
            <Icon name="users" className="w-3.5 h-3.5"/> Member lama ({members.filter(m => m.tier !== "free" && !m.googleLinked).length})
          </button>
          <button onClick={() => setGrantOpen(true)} className="btn btn-ghost text-sm">
            <Icon name="crown" className="w-4 h-4"/> Beri akses
          </button>
          {tokenMode && (() => {
            const pending = members.filter(m => m.tier !== 'free' && m.status === 'active' && m.tokens !== null && !m.tokensGranted).length;
            return pending > 0 && (
              <button onClick={syncTokens} disabled={!!syncing} className="btn btn-gold text-sm" title="Isi jatah bulanan member lama dan hadiah member Library sekarang, tanpa menunggu mereka membuka Talqeeh">
                <Icon name="refresh" className="w-4 h-4"/> {syncing ? `Mengisi token… ${syncing}` : `Isi token sekarang (${pending})`}
              </button>
            );
          })()}
          <button onClick={() => setGenOpen(true)} className="btn btn-primary">
            <Icon name="sparkles" className="w-4 h-4"/> Tambah Member
          </button>
        </div>
      </div>
      {error && (
        <div className="card-glass p-4 border border-rose-600/30 mb-4 flex items-center gap-3">
          <Icon name="alert" className="w-4 h-4 text-rose-600 flex-shrink-0"/>
          <div className="flex-1">
            <div className="text-rose-600 text-sm">{error}</div>
            <div className="text-ink-soft text-xs">Menampilkan data cache lokal.</div>
          </div>
          <button onClick={loadFromSupabase} className="text-xs text-emerald-300 hover:text-emerald-200 underline">Coba lagi</button>
        </div>
      )}

      {linkOpen && <LegacyLinkPanel members={members} onDone={loadFromSupabase} onClose={() => setLinkOpen(false)}/>}

      {/* Ringkasan paket: klik untuk memfilter tabel */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
        {(tokenMode ? [
          { value: 'library',      label: 'Member Library',   hint: 'akun berbayar aktif',          color: 'var(--a-gold, #c9a86a)' },
          { value: 'punya_token',  label: 'Punya token',      hint: 'saldo token masih ada',        color: 'var(--a-green, #3ecf8e)' },
          { value: 'isi_ulang',    label: 'Isi ulang bulanan', hint: 'member lama, paket berjalan', color: 'var(--a-violet, #a78bfa)' },
          { value: 'akun_gratis',  label: 'Akun gratis',      hint: 'login Google, belum bayar',    color: 'var(--a-blue, #60a5fa)' },
        ] : [
          { value: 'library',      label: 'Member Library',   hint: 'akun berbayar aktif',          color: 'var(--a-gold, #c9a86a)' },
          { value: 'ai_aktif',     label: 'AI Partner aktif', hint: 'langganan belum habis',        color: 'var(--a-green, #3ecf8e)' },
          { value: 'library_ai',   label: 'Library + AI',     hint: 'punya keduanya',               color: 'var(--a-violet, #a78bfa)' },
          { value: 'akun_gratis',  label: 'Akun gratis',      hint: 'login Google, belum bayar',    color: 'var(--a-blue, #60a5fa)' },
        ]).map(s => {
          const count = members.filter(m => matchesMemberFilter(m, s.value, filterCtx)).length;
          const on = filterType === s.value;
          return (
            <button key={s.value} onClick={() => setFilterType(on ? 'semua' : s.value)}
              className="text-left rounded-xl px-4 py-3 transition-colors"
              style={{ background: on ? `${s.color}18` : 'rgba(var(--fg, 255,255,255),0.03)', border: `1px solid ${on ? s.color : s.color + '33'}` }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1 }}>
                {!tokenMode && s.value !== 'library' && s.value !== 'akun_gratis' && aiError ? '–' : count}
              </div>
              <div className="text-xs text-ink mt-1 font-medium">{s.label}</div>
              <div className="text-[10px] text-ink-soft">{s.hint}</div>
            </button>
          );
        })}
      </div>
      {/* Pelacakan: dari mana akses & pembayaran tiap anggota */}
      <div className="mb-3" data-tracking>
        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
          <div className="text-xs text-ink-soft">Pelacakan pembayaran{trk?.paymentsMissing ? " · tabel pembayaran belum terbaca" : ""}</div>
          <div className="flex gap-4">
            <button onClick={() => setCouponLogOpen(o => !o)} className="text-xs text-emerald-300 hover:text-emerald-200 underline" data-open-coupon-log>Percobaan kupon IG</button>
            <button onClick={() => setBulkPayOpen(o => !o)} className="text-xs text-emerald-300 hover:text-emerald-200 underline">Catat pembayaran massal</button>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { value: 'trk_online', label: '💳 Bayar online', hint: 'tercatat di Mayar', color: '#3ecf8e' },
            { value: 'trk_manual', label: '🛒 Dicatat manual', hint: 'bayar WA/transfer, ada nominal', color: '#60a5fa' },
            { value: 'trk_admin',  label: '🎁 Diberi admin', hint: 'belum ada nominal', color: '#f59e0b' },
            { value: 'trk_legacy', label: '❓ Belum tercatat', hint: 'member lama / bayar di luar sistem', color: '#f97316' },
            { value: 'trk_coupon', label: '🎟️ Kupon IG', hint: 'sudah follow & klaim kupon', color: '#c9a86a' },
          ].map(s => {
            const count = (trk || s.value === 'trk_coupon') ? members.filter(m => matchesMemberFilter(m, s.value, filterCtx)).length : "–";
            const on = filterType === s.value;
            return (
              <button key={s.value} onClick={() => setFilterType(on ? 'semua' : s.value)} data-trk={s.value}
                className="text-left rounded-xl px-4 py-3 transition-colors"
                style={{ background: on ? `${s.color}18` : 'rgba(var(--fg, 255,255,255),0.03)', border: `1px solid ${on ? s.color : s.color + '33'}` }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: INK[s.color], lineHeight: 1 }}>{count}</div>
                <div className="text-xs text-ink mt-1 font-medium">{s.label}</div>
                <div className="text-[10px] text-ink-soft">{s.hint}</div>
              </button>
            );
          })}
        </div>
        {couponLogOpen && <div className="mt-3"><CouponAttemptsPanel onClose={() => setCouponLogOpen(false)}/></div>}
        {bulkPayOpen && <BulkPaymentPanel onClose={() => setBulkPayOpen(false)} onDone={() => { loadTracking(); }}/>}
      </div>
      {aiError && (
        <div className="text-xs text-rose-400 mb-3">Data AI Partner gagal dimuat ({aiError}). Kolom AI Partner mungkin tidak lengkap — coba Refresh.</div>
      )}

      {/* Summary stats member type */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        {Object.entries(MEMBER_TYPE_CONFIG).map(([value, t]) => (
          <div key={value} style={{
            padding: '10px 16px', borderRadius: 10,
            background: 'rgba(var(--fg, 255,255,255),0.03)',
            border: `1px solid ${t.color}33`,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 14 }}>{t.icon}</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: t.color, lineHeight: 1 }}>
                {members.filter(m => m.tier !== 'free' && m.member_type === value).length}
              </div>
              <div style={{ fontSize: 10, color: 'var(--t-4, #666)', marginTop: 1 }}>{t.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card-glass p-4 mb-4">
        <div className="relative mb-3">
          <Icon name="search" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft"/>
          <input value={search} onChange={(e)=>setSearch(e.target.value)}
            placeholder="Cari nama, kode, email, atau nomor WA..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-ink placeholder:text-ink-soft outline-none transition-colors"
            onFocus={e => e.target.style.borderColor="rgba(62,207,142,0.45)"}
            onBlur={e => e.target.style.borderColor="rgba(var(--fg, 255,255,255),0.10)"}/>
        </div>
        {/* Filter member type */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { value: 'semua',       label: 'Semua',                 color: 'var(--t-3, #888)' },
            { value: 'belum_email', label: 'Belum ada email',       color: 'var(--a-gold, #c9a86a)' },
            { value: 'berbayar',    label: 'Berbayar',              color: 'var(--a-green, #3ecf8e)' },
            { value: 'gratis',      label: 'Gratis (akses penuh)',  color: 'var(--a-violet, #a78bfa)' },
            { value: 'trial',       label: 'Trial',                 color: 'var(--a-amber, #fbbf24)' },
            { value: 'reward',      label: 'Reward Bank Soal',      color: 'var(--a-amber, #f97316)' },
            { value: 'akun_gratis', label: 'Akun gratis (belum bayar)', color: 'var(--a-blue, #60a5fa)' },
            ...(tokenMode ? TOKEN_FILTERS : PLAN_FILTERS),
          ].map(t => (
            <button
              key={t.value}
              onClick={() => setFilterType(t.value)}
              style={{
                padding: '5px 12px', borderRadius: 99, fontSize: 12,
                fontWeight: filterType === t.value ? 700 : 400,
                cursor: 'pointer', transition: 'all 0.15s',
                border: filterType === t.value
                  ? `1px solid ${t.color}`
                  : '1px solid rgba(var(--fg, 255,255,255),0.08)',
                background: filterType === t.value ? `${t.color}18` : 'transparent',
                color: filterType === t.value ? t.color : 'var(--t-4, #666)',
              }}
            >
              {t.label}
              {t.value !== 'semua' && (
                <span style={{ marginLeft: 5 }}>
                  ({members.filter(m => matchesMemberFilter(m, t.value, filterCtx)).length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {picked.size > 0 && (
        <div className="sticky top-[calc(var(--app-header-h,0px)+8px)] z-30 mb-3 flex items-center gap-3 flex-wrap rounded-xl px-4 py-3 border border-rose-500/30 shadow-xl shadow-black/40"
          style={{ background: "var(--bg-2, #1a1414)" }}>
          <span className="text-sm text-ink"><span className="font-semibold">{picked.size}</span> member dipilih</span>
          <button onClick={() => setPicked(new Set(filtered.map(m => m.code)))} className="text-xs text-emerald-300 hover:text-emerald-200">
            Pilih semua yang tampil ({filtered.length})
          </button>
          <button onClick={() => setPicked(new Set())} className="text-xs text-ink-soft hover:text-ink">Batal pilih</button>
          <button onClick={bulkDelete} disabled={deleting}
            className="ms-auto text-sm font-semibold px-4 py-2 rounded-lg text-black bg-rose-600 hover:bg-rose-500 disabled:opacity-60 inline-flex items-center gap-2">
            <Icon name="trash" className="w-4 h-4" style={{ stroke: "currentColor" }}/>
            {deleting ? "Menghapus…" : `Hapus ${picked.size} member`}
          </button>
        </div>
      )}

      <div className="card-glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-white/3 text-left">
                <th className="pl-4 pr-1 py-3 w-8">
                  <input type="checkbox" aria-label="Pilih semua yang tampil" className="accent-rose-500 w-4 h-4 cursor-pointer"
                    checked={filtered.length > 0 && filtered.every(m => picked.has(m.code))}
                    ref={el => { if (el) el.indeterminate = filtered.some(m => picked.has(m.code)) && !filtered.every(m => picked.has(m.code)); }}
                    onChange={e => setPicked(prev => {
                      const n = new Set(prev);
                      filtered.forEach(m => (e.target.checked ? n.add(m.code) : n.delete(m.code)));
                      return n;
                    })}/>
                </th>
                <th className="px-4 py-3 font-medium text-ink-muted text-xs uppercase tracking-wider">Member</th>
                <th className="px-4 py-3 font-medium text-ink-muted text-xs uppercase tracking-wider">Kode</th>
                <th className="px-4 py-3 font-medium text-ink-muted text-xs uppercase tracking-wider">Akun Google</th>
                <th className="px-4 py-3 font-medium text-ink-muted text-xs uppercase tracking-wider">Paket</th>
                <th className="px-4 py-3 font-medium text-ink-muted text-xs uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 font-medium text-ink-muted text-xs uppercase tracking-wider">Expires</th>
                <th className="px-4 py-3 text-right font-medium text-ink-muted text-xs uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(m => (
                <tr key={m.code} className={`border-t border-line ${picked.has(m.code) ? "bg-rose-500/[0.06]" : ""}`}>
                  <td className="pl-4 pr-1 py-3.5 w-8">
                    <input type="checkbox" aria-label={`Pilih ${m.name}`} className="accent-rose-500 w-4 h-4 cursor-pointer"
                      checked={picked.has(m.code)} onChange={() => togglePick(m.code)}/>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3" style={{ flexWrap: "nowrap" }}>
                    <FotoMember name={m.name} foto={foto[m.authId]} size={36}/>
                    <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1">
                      <span className="text-ink font-medium">{m.name}</span>
                      {m.tier === 'free' ? (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: 'rgba(96,165,250,0.12)', color: 'var(--a-blue, #60a5fa)', border: '1px solid #60a5fa44' }}>
                          🆓 Akun gratis
                        </span>
                      ) : (() => {
                        const cfg = MEMBER_TYPE_CONFIG[m.member_type] || MEMBER_TYPE_CONFIG.berbayar;
                        return (
                          <span style={{
                            fontSize: 10, fontWeight: 700,
                            padding: '2px 8px', borderRadius: 99,
                            background: cfg.bg, color: cfg.color,
                            border: `1px solid ${cfg.color}44`,
                            verticalAlign: 'middle',
                          }}>
                            {cfg.icon} {cfg.label}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="text-[11px] text-ink-soft">{m.whatsapp}</div>
                    </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-gold-300">{m.code}</span>
                      <button onClick={() => copyCode(m.code)} className="text-ink-soft hover:text-ink"><Icon name="copy" className="w-3.5 h-3.5"/></button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    {m.tier !== "free" && !m.googleLinked ? (
                      <InlineEmail member={m} onLinked={(r) => setMembers(prev => prev.map(x => x.code === m.code
                        ? { ...x, email: r.email, status: "active", tier: "library", expiresAt: "2099-12-31", googleLinked: x.googleLinked || !!r.linkedNow }
                        : r.mergedFree && x.code === r.mergedFree ? { ...x, email: "", status: "disabled", googleLinked: false } : x))}/>
                    ) : m.email && <div className="text-xs text-ink">{m.email}</div>}
                    {m.googleLinked
                      ? <span className="text-[11px] text-emerald-300">✓ terhubung</span>
                      : m.email && m.tier !== "free"
                        ? <span className="text-[11px] text-ink-soft">menunggu login Google</span>
                      : m.pinExpiresAt
                        ? <span className={`text-[11px] ${new Date(m.pinExpiresAt) < new Date() ? "text-rose-400" : "text-gold-300"}`}>
                            PIN {new Date(m.pinExpiresAt) < new Date() ? "kedaluwarsa" : `aktif s/d ${formatPinExpiry(m.pinExpiresAt)}`}
                          </span>
                        : <span className="text-[11px] text-ink-soft italic">belum aktivasi</span>}
                  </td>
                  <td className="px-4 py-3.5">
                    <PlanBadges member={m} ai={aiIndex[m.code]} tokenMode={tokenMode} schedule={schedules[m.code]} trk={trk}/>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusPill status={m.status}/>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-muted num">{m.expiresAt}</td>
                  <td className="px-4 py-3.5 text-right">
                    <MemberActions member={m} foto={foto[m.authId]} updateMember={updateMember} onDelete={() => deleteMember(m.code, m.name)} onReload={loadFromSupabase} members={members}/>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="8" className="px-4 py-10 text-center text-ink-muted">Tidak ada member yang cocok.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <GenerateModal open={genOpen} onClose={() => setGenOpen(false)} members={members} onAdd={handleAdd}/>
      <GrantAccessModal open={grantOpen} onClose={() => setGrantOpen(false)} members={members} onDone={loadFromSupabase}/>
    </div>
  );
};

const shortDay = (iso) => iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "";
const daysUntil = (iso) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 86400000));

/* Model token: saldo token + (member lama) jatah per bulan, bulan ke berapa, dan kapan isi ulang berikutnya. */
const TokenBadges = ({ member, schedule, pill }) => {
  const bal = member.tokens;
  const fmt = (n) => Number(n || 0).toLocaleString("id-ID");
  return (
    <>
      {bal === null
        ? <span className="text-[11px] text-ink-soft">token: —</span>
        : bal <= 0 && !member.tokensGranted
          ? pill('#9497a9', member.tier === 'free' ? '🪙 belum ambil token gratis' : '🪙 belum diisi',
              member.tier === 'free' ? 'Token gratis masuk saat dia pertama membuka AI Partner' : 'Token masuk otomatis saat member membuka Talqeeh, atau tekan "Isi token sekarang"')
        : bal > 0
          ? pill('#3ecf8e', `🪙 ${fmt(bal)} token`, 'Sisa token sekarang')
          : pill('#f97316', bal < 0 ? `🪙 ${fmt(bal)} (habis)` : '🪙 token habis', 'Saldo token habis')}
      {schedule && (
        <div className="text-[11px] leading-snug text-ink-muted" title={`Paket lama berakhir ${formatShortDate(schedule.endsAt)}`}>
          <span className="text-emerald-300">🔄 isi ulang {fmt(schedule.target)}/bulan</span> · bulan {schedule.cycle}/{schedule.cycles}{schedule.legacy ? ' · member lama' : ''}
          <span className="block text-ink-soft">
            {schedule.nextResetAt
              ? `isi ulang ${shortDay(schedule.nextResetAt)} (${daysUntil(schedule.nextResetAt)} hari lagi)`
              : `bulan terakhir · selesai ${shortDay(schedule.endsAt)}`}
          </span>
        </div>
      )}
    </>
  );
};

const PlanBadges = ({ member, ai, tokenMode, schedule, trk }) => {
  const pill = (color, text, title) => (
    <span title={title} style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: `${color}1f`, color: INK[color], border: `1px solid ${color}44`, whiteSpace: 'nowrap' }}>{text}</span>
  );
  return (
    <div className="flex flex-col items-start gap-1">
      {isLibraryMember(member)
        ? pill('#c9a86a', '📚 Library')
        : member.tier === 'free'
          ? pill('#60a5fa', 'Gratis')
          : pill('#888888', 'Library nonaktif')}
      {member.couponAt && (() => {
        const paid = !!trk?.map?.[member.code]?.couponPaid;
        const day = new Date(member.couponAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        return paid
          ? pill('#c9a86a', '🎟️ kupon IG · dipakai bayar', `Klaim kupon follow Instagram ${day}, lalu membeli Paket Imtihan di harga kupon.`)
          : pill('#c9a86a', '🎟️ kupon IG', `Klaim kupon follow Instagram ${day}${member.couponCode ? ` (kode ${member.couponCode})` : ""}. Belum terlihat membeli di harga kupon.`);
      })()}
      {trk?.map && (() => {
        const src = sourceOf(member, trk.map), t = trk.map[member.code] || {};
        const rp = (n) => `Rp${Number(n || 0).toLocaleString("id-ID")}`;
        if (src === 'online') return pill('#3ecf8e', `💳 ${rp(t.online)} online`, `Pembayaran online (Mayar): ${(t.plans || []).join(', ')}`);
        if (src === 'manual') return pill('#3ecf8e', `🛒 ${rp(t.manual)} manual`, `Pembayaran dicatat admin: ${(t.plans || []).join(', ')}`);
        if (src === 'admin') return pill('#f59e0b', '🎁 diberi admin · tanpa nominal', 'Akses/token diberi admin dan belum ada nominal pembayaran. Buka menu ⋮ → Riwayat bayar & token untuk mencatatnya.');
        if (src === 'trial') return pill('#9497a9', 'trial', 'Akses trial');
        if (src === 'legacy') return pill('#f59e0b', '❓ pembayaran belum tercatat', 'Member berbayar tanpa catatan pembayaran (kemungkinan member lama / dibayar di luar sistem). Catat lewat menu ⋮ → Riwayat bayar & token.');
        return null;
      })()}
      {tokenMode ? <TokenBadges member={member} schedule={schedule} pill={pill}/> : ai?.active
        ? pill('#3ecf8e', `✨ AI ${ai.unlimited ? 'tanpa batas' : `s/d ${formatShortDate(ai.expiresAt)}`}`)
        : ai?.lastExpired
          ? pill('#f97316', `AI habis ${formatShortDate(ai.lastExpired)}`)
          : <span className="text-[11px] text-ink-soft">tanpa AI</span>}
    </div>
  );
};

const StatusPill = ({ status }) => {
  const map = {
    active:   { c: "bg-mint-500/15 text-mint-500 border-mint-500/30", l: "Active" },
    expired:  { c: "bg-gold-500/15 text-gold-400 border-gold-500/30", l: "Expired" },
    disabled: { c: "bg-rose-600/15 text-rose-600 border-rose-600/30", l: "Disabled" },
  };
  const s = map[status] || map.active;
  return <span className={`chip text-[10px] border ${s.c}`}>{s.l}</span>;
};

const getMemberProfile = (code) => {
  try { return JSON.parse(localStorage.getItem("madad_profile_" + code) || "null"); }
  catch { return null; }
};

/* Foto member di Admin: diklik → foto utuhnya. Tanpa foto, cuma huruf awal dan tidak bisa diklik. */
const FotoMember = ({ name, foto, size }) => {
  const [buka, setBuka] = useState(false);
  const [gagal, setGagal] = useState(false);
  if (!foto) return <FotoAkun name={name} size={size}/>;
  return (
    <>
      <button type="button" onClick={() => { setGagal(false); setBuka(true); }} aria-label={`Lihat foto ${name}`} title="Lihat foto"
        className="flex-shrink-0 rounded-full cursor-zoom-in hover:opacity-80 transition-opacity"><FotoAkun name={name} foto={foto} size={size}/></button>
      {buka && (
        <Modal open onClose={() => setBuka(false)} size="md">
          <div className="p-5" data-foto-penuh>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-lg font-semibold text-ink min-w-0 break-words text-left">{name}</h2>
              <button onClick={() => setBuka(false)} aria-label="Tutup" className="w-8 h-8 flex-shrink-0 rounded-lg text-ink-muted hover:bg-white/5"><Icon name="x" className="w-4 h-4 mx-auto"/></button>
            </div>
            {gagal
              ? <div className="py-12 text-center text-sm text-ink-muted">Fotonya tidak bisa dimuat. Mungkin sudah diganti pemiliknya.</div>
              : <img src={fotoPenuh(foto)} alt={`Foto ${name}`} referrerPolicy="no-referrer" onError={() => setGagal(true)}
                  className="block w-full rounded-xl object-contain" style={{ maxHeight: "68vh" }}/>}
          </div>
        </Modal>
      )}
    </>
  );
};

const MemberProfileModal = ({ member, foto, onClose }) => {
  const profile = getMemberProfile(member.code);
  return (
    <Modal open onClose={onClose} size="md">
      <div className="p-7">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-4 min-w-0">
            <FotoMember name={member.name} foto={foto} size={64}/>
            <h2 className="font-display text-2xl font-semibold text-ink min-w-0 break-words">{member.name}</h2>
          </div>
          <button onClick={onClose} aria-label="Tutup" className="w-8 h-8 flex-shrink-0 rounded-lg text-ink-muted hover:bg-white/5"><Icon name="x" className="w-4 h-4 mx-auto"/></button>
        </div>
        <div className="space-y-3 text-sm mb-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-white/3">
            <span className="text-ink-soft">Kode</span>
            <span className="font-mono text-gold-300">{member.code}</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-white/3">
            <span className="text-ink-soft">Status</span>
            <StatusPill status={member.status}/>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-white/3">
            <span className="text-ink-soft">Akun Google</span>
            <span className="text-ink text-xs">{member.email || "—"}{member.googleLinked ? " ✓" : " (belum aktivasi)"}</span>
          </div>
          {member.lastLogin && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/3">
              <span className="text-ink-soft">Login terakhir</span>
              <span className="text-ink">{new Date(member.lastLogin).toLocaleDateString("id-ID")}</span>
            </div>
          )}
        </div>
        {profile ? (
          <div className="p-4 rounded-xl" style={{background:"rgba(var(--fg, 255,255,255),0.03)",border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">Profil Onboarding</div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-ink-soft mb-0.5">Fakultas</div>
                <div className="text-ink">{profile.faculty || "—"}</div>
              </div>
              <div>
                <div className="text-xs text-ink-soft mb-0.5">Tingkat</div>
                <div className="text-ink">{profile.level || "—"}</div>
              </div>
              {profile.major && (
                <div>
                  <div className="text-xs text-ink-soft mb-0.5">Jurusan</div>
                  <div className="text-ink">{profile.major}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-ink-soft mb-0.5">Gaya Belajar</div>
                <div className="text-ink">{(profile.learningStyle || []).join(", ") || "—"}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl text-sm text-ink-muted text-center" style={{background:"rgba(var(--fg, 255,255,255),0.03)",border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
            Member belum menyelesaikan onboarding.
          </div>
        )}
      </div>
    </Modal>
  );
};

const EditMemberModal = ({ member, onClose, onSave }) => {
  const [form, setForm] = useState({
    code:        member.code        || "",
    name:        member.name        || "",
    whatsapp:    member.whatsapp    || "",
    email:       member.email       || "",
    expiresAt:   member.expiresAt   || "",
    notes:       member.notes       || "",
    member_type: member.member_type || "berbayar",
    tier:        member.tier        || "library",
  });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;
    setSaving(true);
    try {
      const saved = await onSave(member.code, {
        code:        form.code.trim().toUpperCase(),
        name:        form.name.trim(),
        whatsapp:    form.whatsapp.trim(),
        email:       form.email.trim(),
        expiresAt:   form.expiresAt,
        notes:       form.notes,
        member_type: form.member_type,
        // Kirim tier hanya kalau diubah (kolomnya baru ada setelah migrasi free_tier.sql).
        ...(form.tier !== (member.tier || "library") ? { tier: form.tier } : {}),
      });
      if (saved === false) return;
      toast.push("Member diperbarui");
      onClose();
    } catch (err) {
      toast.push("Gagal simpan: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const field = (label, key, opts = {}) => (
    <div>
      <label className="text-xs text-ink-soft mb-1 block">{label}</label>
      <input
        type={opts.type || "text"}
        value={form[key]}
        onChange={e => set(key, opts.upper ? e.target.value.toUpperCase() : e.target.value)}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-ink outline-none transition-colors font-mono placeholder:font-sans"
        onFocus={e => e.target.style.borderColor = "rgba(62,207,142,0.45)"}
        onBlur={e => e.target.style.borderColor = "rgba(var(--fg, 255,255,255),0.10)"}
        placeholder={opts.placeholder || ""}
      />
    </div>
  );

  return (
    <Modal open onClose={onClose} size="md">
      <form onSubmit={submit} className="p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-semibold text-ink">Edit Member</h2>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center">
            <Icon name="x" className="w-4 h-4"/>
          </button>
        </div>
        <div className="space-y-4 mb-6">
          {field("ID Member", "code", { upper: true, placeholder: "MSR-XXXX-XXXX" })}
          {field("Nama", "name", { placeholder: "Nama lengkap" })}
          {field("WhatsApp", "whatsapp", { placeholder: "+62..." })}
          {field("Email Google", "email", { type: "email", placeholder: "nama@gmail.com (member login Google tanpa kode)" })}
          {field("Expires At", "expiresAt", { type: "date" })}
          {/* Dropdown member type */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: 'var(--t-3, #888)', fontWeight: 700, letterSpacing: 0.5, display: 'block', marginBottom: 6 }}>
              TIPE MEMBER
            </label>
            <select
              value={form.member_type}
              onChange={e => set("member_type", e.target.value)}
              style={{
                width: '100%', padding: '9px 12px', borderRadius: 9,
                border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                background: 'var(--bg-3, #1a1a1a)', color: 'var(--t-1, #fff)', fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <option value="berbayar">💳 Berbayar — member resmi</option>
              <option value="gratis">🎁 Gratis — akses cuma-cuma</option>
              <option value="trial">⏳ Trial — akses sementara</option>
              <option value="reward">🏆 Reward — dari bank soal</option>
            </select>
            <div style={{ fontSize: 11, color: 'var(--t-4, #555)', marginTop: 5 }}>
              Tipe ini menentukan kategori member untuk laporan dan filter.
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: 'var(--t-3, #888)', fontWeight: 700, letterSpacing: 0.5, display: 'block', marginBottom: 6 }}>
              PAKET AKSES
            </label>
            <select value={form.tier} onChange={e => set("tier", e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1px solid rgba(var(--fg, 255,255,255),0.1)', background: 'var(--bg-3, #1a1a1a)', color: 'var(--t-1, #fff)', fontSize: 13, cursor: 'pointer' }}>
              <option value="library">📚 Library — akses penuh</option>
              <option value="free">🆓 Akun gratis — akses terbatas (belum bayar)</option>
            </select>
            <div style={{ fontSize: 11, color: 'var(--t-4, #555)', marginTop: 5 }}>
              Ubah ke Library untuk meng-upgrade akun gratis yang bayar manual (misal lewat WhatsApp).
            </div>
          </div>
          <div>
            <label className="text-xs text-ink-soft mb-1 block">Catatan</label>
            <textarea
              value={form.notes}
              onChange={e => set("notes", e.target.value)}
              rows={2}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-ink outline-none resize-none transition-colors"
              onFocus={e => e.target.style.borderColor = "rgba(62,207,142,0.45)"}
              onBlur={e => e.target.style.borderColor = "rgba(var(--fg, 255,255,255),0.10)"}
              placeholder="Opsional"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-ghost flex-1">Batal</button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

/* ── Beri akses: Library selamanya dan/atau AI Study Partner, lewat email Google atau kode member ── */
/* Model token berlaku? (migrations/ai_tokens.sql sudah dijalankan). null = sedang dicek. Disimpan sekali per halaman admin. */
let tokenModeCache = null;
const useTokenMode = () => {
  const [on, setOn] = useState(tokenModeCache);
  useEffect(() => {
    if (tokenModeCache !== null) return;
    adminMembersAPI('token-mode').then(d => { tokenModeCache = !!d?.on; setOn(tokenModeCache); }).catch(() => setOn(false));
  }, []);
  return on;
};
// Pilihan cepat jumlah token di "Beri akses" (bisa juga diketik sendiri).
const TOKEN_GRANT_PRESETS = [[1500, "1.500"], [5000, "5.000"], [35000, "35.000"], [75000, "75.000"], [100000, "100.000"]];

const AI_GRANT_DURATIONS = [[30, "30 hari"], [60, "60 hari"], [90, "90 hari"], [180, "6 bulan"], [365, "1 tahun"], [0, "Tanpa batas"]];
const GRANT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const parseGrantTargets = (value) => {
  const seen = new Set();
  return String(value || "")
    .split(/[\s,;]+/)
    .map(v => v.trim())
    .filter(Boolean)
    .filter(v => {
      const key = GRANT_EMAIL_RE.test(v.toLowerCase()) ? v.toLowerCase() : v.toUpperCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 200);
};

const GrantAccessModal = ({ open, onClose, members = [], initialTarget = "", onDone }) => {
  const toast = useToast();
  const [target, setTarget] = useState(initialTarget);
  const [library, setLibrary] = useState(true);
  const [ai, setAi] = useState(true);
  const [days, setDays] = useState(30);
  const tokenMode = useTokenMode();
  const [tokens, setTokens] = useState(5000);
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("hadiah");   // hadiah (tidak bayar) | jual (penjualan manual, dicatat sebagai pembayaran)
  const [plan, setPlan] = useState("imtihan");
  const [paid, setPaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setTarget(initialTarget); setLibrary(true); setAi(true); setDays(30); setTokens(5000); setNote(""); setKind("hadiah"); setPlan("imtihan"); setPaid(""); setError(""); setResult(null);
  }, [open, initialTarget]);

  const targets = useMemo(() => parseGrantTargets(target), [target]);
  const singleTarget = targets.length === 1 ? targets[0] : "";
  const match = singleTarget
    ? members.find(m => m.code === singleTarget.toUpperCase() || (m.email && m.email.toLowerCase() === singleTarget.toLowerCase()))
    : null;
  const isEmail = GRANT_EMAIL_RE.test(singleTarget);

  const submit = async (e) => {
    e?.preventDefault();
    if (!targets.length || busy) return;
    setBusy(true); setError("");
    try {
      const payload = {
        ...(tokenMode
          ? { library, tokens: ai && Number(tokens) > 0 ? Number(tokens) : null, note }
          : { library, aiDays: ai ? days : null, note }),
        kind, ...(kind === "jual" ? { plan, paid: Number(paid) } : {}),
      };
      const data = targets.length === 1
        ? await adminMembersAPI("grant-access", null, null, { ...payload, target: targets[0] })
        : await adminMembersAPI("grant-access-bulk", null, null, { ...payload, targets });
      const rows = (data.results || [data]).map(r => {
        const member = members.find(m => m.code === r.code || (r.email && m.email && m.email.toLowerCase() === r.email.toLowerCase()));
        return { ...r, whatsapp: member?.whatsapp || "" };
      });
      setResult({ rows });
      const ok = rows.filter(r => r.ok !== false).length;
      toast.push(targets.length === 1 ? `Akses diberikan ke ${rows[0].name || rows[0].email || rows[0].code}.` : `${ok}/${rows.length} akses berhasil diberikan.`);
      onDone && onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const fmtTok = (n) => Number(n || 0).toLocaleString("id-ID");
  const aiText = (r) => r.tokens ? `${fmtTok(r.tokens)} token AI (saldo sekarang ${fmtTok(r.tokenBalance)})`
    : !r.aiUntil ? null : r.aiUntil === "unlimited" ? "AI Study Partner tanpa batas waktu"
    : `AI Study Partner sampai ${new Date(r.aiUntil).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`;
  const waText = (r) => {
    const parts = [r.library && "Library selamanya", aiText(r)].filter(Boolean).join(" + ");
    return `Assalamu'alaikum ${r.name || ""}, akses Talqeeh kamu sudah aktif: ${parts}.\n\nMasuk di https://talqeeh.id dengan akun Google *${r.email || "-"}*, langsung aktif tanpa kode. Selamat belajar! 🌙`;
  };

  return (
    <Modal open={open} onClose={onClose} size="md">
      <div className="p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-semibold text-ink">Beri akses</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center"><Icon name="x" className="w-4 h-4"/></button>
        </div>

        {result ? (
          <div>
            <div className="card-glass p-4 mb-4" style={{ border: "1px solid rgba(62,207,142,0.3)" }}>
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <div className="text-sm text-ink font-medium">Hasil pemberian akses</div>
                  <div className="text-[11px] text-ink-soft">{result.rows.filter(r => r.ok !== false).length} berhasil dari {result.rows.length} target</div>
                </div>
                {result.rows.some(r => r.ok !== false) && (
                  <button onClick={() => {
                    navigator.clipboard.writeText(result.rows.filter(r => r.ok !== false).map(waText).join("\n\n---\n\n"));
                    toast.push("Semua pesan sukses tersalin");
                  }} className="btn btn-ghost text-xs px-3 py-1.5">Salin semua pesan</button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2">
                {result.rows.map((r, idx) => (
                  <div key={`${r.target || r.code || idx}`} className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm text-ink truncate">
                          {r.ok === false ? (r.target || "Target") : (r.name || r.email || r.code)}
                          {r.ok !== false && <span className="font-mono text-xs text-gold-300 ml-1">{r.code}</span>}
                        </div>
                        {r.ok === false ? (
                          <div className="text-xs text-rose-400 mt-1">{r.error}</div>
                        ) : (
                          <ul className="text-xs text-ink-muted mt-1 space-y-0.5">
                            {r.library && <li>✓ Library selamanya</li>}
                            {aiText(r) && <li>✓ {aiText(r)}</li>}
                            {r.created && <li className="text-amber-300">Akun baru dibuat, aktif saat login Google dengan {r.email}.</li>}
                          </ul>
                        )}
                      </div>
                      {r.ok !== false && result.rows.length === 1 && r.whatsapp && (
                        <button onClick={() => sendAdminWa(r.whatsapp, waText(r), toast)} className="btn btn-primary text-xs px-3 py-1.5 flex-shrink-0">Kirim WA</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {result.rows.length === 1 && result.rows[0].ok !== false && (
              <>
                <label className="text-xs text-ink-soft block mb-1">Pesan untuk dikirim</label>
                <textarea readOnly value={waText(result.rows[0])} rows={5} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-ink outline-none"/>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => { navigator.clipboard.writeText(waText(result.rows[0])); toast.push("Pesan tersalin"); }} className="btn btn-ghost flex-1 text-sm">Salin pesan</button>
                </div>
              </>
            )}
            <button onClick={onClose} className="w-full text-center text-xs text-ink-soft hover:text-ink mt-4">Selesai</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs text-ink-muted block mb-1">Email Google atau kode member</label>
              <textarea value={target} onChange={e => { setTarget(e.target.value); setError(""); }} autoFocus rows={targets.length > 1 ? 5 : 3}
                placeholder={"satu atau banyak target, pisahkan dengan baris baru\nnama@gmail.com\nsantri@email.com\nMSR-XXXX-XXXX"}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-ink outline-none font-mono resize-y focus:border-emerald-500/45"/>
              <datalist id="grant-targets">
                {members.slice(0, 400).map(m => <option key={m.code} value={m.email || m.code} label={`${m.name} · ${m.code}`}/>)}
              </datalist>
              <div className="text-[11px] mt-1.5 min-h-[16px]">
                {targets.length > 1 ? (
                  <span className="text-emerald-300">{targets.length} target akan diproses. Maksimal 200 target per submit.</span>
                ) : match ? (
                  <span className="text-ink-muted">
                    <span className="text-ink">{match.name}</span> · {match.tier === "free" ? "Akun gratis" : "Member Library"} · {match.googleLinked ? "sudah login Google" : "belum login Google"}
                  </span>
                ) : isEmail ? (
                  <span className="text-amber-300">Belum terdaftar, akun dibuat dan aktif saat dia login Google dengan email ini.</span>
                ) : singleTarget ? (
                  <span className="text-ink-soft">Ketik email lengkap atau kode member yang ada.</span>
                ) : <span className="text-ink-soft">Isi satu email/kode, atau banyak email/kode sekaligus.</span>}
              </div>
            </div>

            <label className="flex items-start gap-3 card-glass p-3.5 cursor-pointer">
              <input type="checkbox" checked={library} onChange={e => setLibrary(e.target.checked)} className="accent-emerald-500 w-4 h-4 mt-0.5"/>
              <span><span className="text-sm text-ink">Library selamanya</span><span className="block text-[11px] text-ink-soft">Semua maddah, bank soal, Siap Imtihan.</span></span>
            </label>

            {tokenMode ? (
            <div className="card-glass p-3.5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={ai} onChange={e => setAi(e.target.checked)} className="accent-emerald-500 w-4 h-4 mt-0.5"/>
                <span><span className="text-sm text-ink">Token AI</span><span className="block text-[11px] text-ink-soft">Ditambahkan ke saldo, tidak hangus. Semua fitur AI terbuka selama token masih ada.</span></span>
              </label>
              {ai && (
                <div className="mt-3 pl-7 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {TOKEN_GRANT_PRESETS.map(([n, label]) => (
                      <button type="button" key={n} onClick={() => setTokens(n)}
                        className={`text-xs px-3 py-1.5 rounded-lg border ${Number(tokens) === n ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200" : "border-white/10 text-ink-muted hover:text-ink"}`}>{label}</button>
                    ))}
                  </div>
                  <input inputMode="numeric" value={tokens} onChange={e => setTokens(e.target.value.replace(/[^\d]/g, "").slice(0, 7))} placeholder="jumlah token"
                    className="w-40 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none font-mono focus:border-emerald-500/45"/>
                  <p className="text-[11px] text-ink-soft">{terminOn() ? 'Paket Termin = 100.000 token.' : `Paket Rp100rb = 35.000 token, Rp199rb = ${langsungOn() ? '100.000' : '75.000'} token.`} Akun tim yang tidak dipotong token: pakai Settings → Limit khusus per email → Bebas kuota.</p>
                </div>
              )}
            </div>
            ) : (
            <div className="card-glass p-3.5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={ai} onChange={e => setAi(e.target.checked)} className="accent-emerald-500 w-4 h-4 mt-0.5"/>
                <span><span className="text-sm text-ink">AI Study Partner</span><span className="block text-[11px] text-ink-soft">Kalau masih aktif, durasinya ditambahkan dari tanggal habis.</span></span>
              </label>
              {ai && (
                <div className="flex flex-wrap gap-1.5 mt-3 pl-7">
                  {AI_GRANT_DURATIONS.map(([d, label]) => (
                    <button type="button" key={d} onClick={() => setDays(d)}
                      className={`text-xs px-3 py-1.5 rounded-lg border ${days === d ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200" : "border-white/10 text-ink-muted hover:text-ink"}`}>{label}</button>
                  ))}
                </div>
              )}
            </div>
            )}

            <div className="card-glass p-3.5" data-grant-kind>
              <div className="text-xs text-ink-muted mb-2">Ini pemberian apa?</div>
              <div className="grid grid-cols-2 gap-2">
                {[["hadiah", "🎁 Hadiah / kompensasi", "Tidak bayar: reward, ganti rugi, tim"], ["jual", "🛒 Penjualan manual", "Dibayar lewat WA / transfer"]].map(([id, label, hint]) => (
                  <button type="button" key={id} onClick={() => setKind(id)} data-kind={id}
                    className={`text-left rounded-xl border px-3 py-2.5 ${kind === id ? "border-emerald-500/50 bg-emerald-500/12" : "border-white/10 hover:border-white/25"}`}>
                    <div className="text-sm text-ink">{label}</div><div className="text-[11px] text-ink-muted">{hint}</div>
                  </button>
                ))}
              </div>
              {kind === "jual" && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-ink-soft block mb-1">Paket yang dibeli</label>
                    <select value={plan} onChange={e => setPlan(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none">
                      <option value="imtihan">Paket Imtihan</option><option value="token">Paket Token</option><option value="library">Library saja</option><option value="library_ai">Library + AI Partner</option><option value="ai">AI Partner</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-ink-soft block mb-1">Dibayar (Rp){targets.length > 1 ? " per orang" : ""}</label>
                    <input inputMode="numeric" value={paid} onChange={e => setPaid(e.target.value.replace(/[^\d]/g, "").slice(0, 9))} placeholder="mis. 199000" data-paid
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none font-mono focus:border-emerald-500/45"/>
                  </div>
                  <p className="col-span-2 text-[11px] text-ink-soft">Dicatat sebagai pembayaran lunas (masuk ke riwayat anggota dan laporan pemasukan). Token dan Library tetap diatur di atas.</p>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs text-ink-muted block mb-1">Catatan (opsional)</label>
              <input value={note} onChange={e => setNote(e.target.value)} placeholder="mis. bayar via WA, reward, kolaborasi"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-ink outline-none focus:border-emerald-500/45"/>
            </div>

            {error && <div className="text-xs text-rose-400">{error}</div>}
            <button type="submit" disabled={busy || !targets.length || (!library && !ai) || (tokenMode && ai && !library && !(Number(tokens) > 0)) || (kind === "jual" && !(Number(paid) >= 1000))} className="btn btn-primary w-full text-sm py-3">
              {busy ? "Memproses…" : targets.length > 1 ? `Beri akses ke ${targets.length} target` : "Beri akses"}
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
};

/* Percobaan klaim kupon follow Instagram dan alasan hasilnya: jawaban untuk keluhan "sudah follow tapi screenshot ditolak". */
const COUPON_STATUS = {
  ok: ['✅ berhasil', 'text-emerald-300'], not_profile: ['bukan halaman profil Instagram', 'text-amber-300'], wrong_account: ['akun yang difoto bukan @talqeeh', 'text-amber-300'],
  not_following: ['tombol belum "Mengikuti"', 'text-amber-300'], screenshot_used: ['screenshot sudah dipakai akun lain', 'text-orange-300'],
  game_ok: ['🎲 main 1 ronde, potongan Rp30.000', 'text-emerald-300'], game_not_eligible: ['main 1 ronde, tapi sudah pernah membeli', 'text-amber-300'], game_bad_ticket: ['main 1 ronde, tiketnya tidak berlaku', 'text-amber-300'], game_coupon_used: ['main 1 ronde, kuponnya sudah pernah dipakai', 'text-amber-300'],
  story_ok: ['📸 story diterima, potongan Rp65.000', 'text-emerald-300'], story_not_story: ['bukan story yang sudah terbit', 'text-amber-300'], story_not_own_story: ['story milik orang lain', 'text-amber-300'], story_no_mention: ['storynya tidak menandai @talqeeh', 'text-amber-300'], story_not_using: ['story tidak jelas memperlihatkan belajar atau main Talqeeh', 'text-amber-300'], story_screenshot_used: ['screenshot story sudah dipakai akun lain', 'text-orange-300'], story_coupon_used: ['bonus story sudah pernah dipakai', 'text-orange-300'],
  rate_limited: ['kena batas percobaan', 'text-orange-300'], ai_failed: ['AI pemeriksa gagal (bukan salah pengguna)', 'text-rose-300'], error: ['galat server', 'text-rose-300'],
};
const CouponAttemptsPanel = ({ onClose }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { adminMembersAPI("coupon-attempts").then(setData).catch(e => setError(e.message)); }, []);
  // Bonus story: akun private atau storynya tidak ada → kuponnya dihanguskan dan tidak bisa diambil lagi.
  const [batal, setBatal] = useState({});
  const batalkan = async (r) => {
    if (!confirm(`Batalkan kupon story ${r.name || r.member_code}? Potongan Rp65.000-nya langsung hangus dan tidak bisa diambil lagi.`)) return;
    try { await adminMembersAPI("coupon-story-revoke", r.member_code); setBatal(b => ({ ...b, [r.member_code]: true })); } catch (e) { setError(e.message); }
  };
  const counts = {};
  (data?.rows || []).forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1; });
  return (
    <div className="card-glass p-4 mb-4" data-coupon-attempts>
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm text-ink font-medium">Percobaan kupon: follow, story, dan main game (100 terbaru)</div>
        <button onClick={onClose} className="text-xs text-ink-soft hover:text-ink">Tutup</button>
      </div>
      {error && <div className="text-xs text-rose-300">{error}</div>}
      {data?.missing && <p className="text-xs text-amber-300">Pencatatan belum aktif. Jalankan <code>migrations/coupon_attempts.sql</code> di Supabase; percobaan berikutnya baru tercatat.</p>}
      {data && !data.missing && !data.rows.length && <p className="text-xs text-ink-muted">Belum ada percobaan tercatat.</p>}
      {data && data.rows.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 mb-3">
            {Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([s, n]) => (
              <span key={s} className={`text-[11px] px-2 py-1 rounded-lg border border-white/10 ${(COUPON_STATUS[s] || [s, "text-ink-muted"])[1]}`}>{(COUPON_STATUS[s] || [s])[0]}: {n}</span>
            ))}
          </div>
          <div className="divide-y divide-white/5 max-h-80 overflow-y-auto">
            {data.rows.map((r, i) => (
              <div key={i} className="py-2 text-xs flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-ink truncate">{r.name || r.member_code} <span className="text-ink-soft">· {r.email || r.member_code}</span></div>
                  <div className={(COUPON_STATUS[r.status] || [r.status, "text-ink-muted"])[1]}>{(COUPON_STATUS[r.status] || [r.status])[0]}</div>
                  {r.seen && <div className="text-ink-soft">AI melihat: {r.seen}</div>}
                  {r.detail && !/^story_/.test(r.status) && <div className="text-ink-soft break-words">{r.detail}</div>}
                  {/^story_/.test(r.status) && /^@[a-z0-9._]+$/.test(r.detail || "") && (
                    <div className="flex flex-wrap gap-x-3 mt-0.5">
                      <a href={`https://www.instagram.com/${r.detail.slice(1)}/`} target="_blank" rel="noopener noreferrer" className="text-gold-200 underline underline-offset-2">{r.detail}</a>
                      {r.status === "story_ok" && (batal[r.member_code] ? <span className="text-rose-300">dibatalkan</span> : <button onClick={() => batalkan(r)} className="text-rose-300 underline underline-offset-2" data-batal-story>Batalkan kupon</button>)}
                    </div>
                  )}
                </div>
                <span className="text-ink-soft whitespace-nowrap flex-shrink-0">{new Date(r.created_at).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

/* Catat pembayaran yang sudah terjadi tanpa menambah token: satu baris per pembayaran, "email atau kode, paket, jumlah, tanggal".
   Bisa ditempel langsung dari spreadsheet (pemisah koma, titik koma, atau tab). Paket: imtihan, token, library, library_ai, ai. */
const PLAN_ALIASES = { imtihan: 'imtihan', 'paket imtihan': 'imtihan', token: 'token', 'paket token': 'token', library: 'library', lib: 'library', library_ai: 'library_ai', 'library+ai': 'library_ai', 'library + ai': 'library_ai', ai: 'ai', 'ai partner': 'ai' };
const parsePaymentLines = (text) => String(text || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
  const [target, planRaw, amountRaw, date] = line.split(/[\t;,]/).map(s => s.trim());
  return { target, plan: PLAN_ALIASES[String(planRaw || "").toLowerCase()] || planRaw, amount: Number(String(amountRaw || "").replace(/[^\d]/g, "")), ...(date ? { date } : {}) };
});
const BulkPaymentPanel = ({ onClose, onDone }) => {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(null);
  const [error, setError] = useState("");
  const entries = useMemo(() => parsePaymentLines(text), [text]);
  const submit = async () => {
    if (!entries.length || busy) return;
    setBusy(true); setError("");
    try { const d = await adminMembersAPI("record-payments", null, null, { entries }); setOut(d); onDone && onDone(); }
    catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <div className="card-glass p-4 mt-3" data-bulk-pay>
      <div className="flex items-center justify-between mb-1">
        <div className="text-sm text-ink font-medium">Catat pembayaran massal</div>
        <button onClick={onClose} className="text-xs text-ink-soft hover:text-ink">Tutup</button>
      </div>
      <p className="text-[11px] text-ink-soft mb-2">Satu baris per pembayaran: <span className="font-mono text-ink-muted">email atau kode, paket, jumlah, tanggal</span>. Tanggal boleh dikosongkan (hari ini), format 2026-11-25. Paket: imtihan, token, library, library_ai, ai. Ini hanya mencatat pembayaran, <b>token tidak ditambah</b>. Baris yang sama tidak tercatat dua kali.</p>
      <textarea value={text} onChange={e => { setText(e.target.value); setOut(null); }} rows={5} data-bulk-text
        placeholder={"abghy013@gmail.com, imtihan, 199000, 2026-12-02\nMSR-AB12-CD34, library, 100000"}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-ink outline-none font-mono resize-y focus:border-emerald-500/45"/>
      <div className="flex items-center gap-3 mt-2">
        <button onClick={submit} disabled={busy || !entries.length} className="btn btn-primary text-xs px-4 py-2 disabled:opacity-50" data-bulk-submit>{busy ? "Mencatat…" : `Catat ${entries.length} pembayaran`}</button>
        {error && <span className="text-xs text-rose-400">{error}</span>}
      </div>
      {out && (
        <div className="mt-3 text-xs" data-bulk-result>
          <div className="text-emerald-300 mb-1">{out.success} dari {out.total} tercatat{out.skipped ? ` (${out.skipped} sudah ada sebelumnya)` : ""}.</div>
          {out.results.filter(r => !r.ok).map((r, i) => <div key={i} className="text-rose-300">{r.target || "(kosong)"}: {r.error}</div>)}
        </div>
      )}
    </div>
  );
};

/* Riwayat anggota: apa yang sudah dibayar dan dari mana tokennya (dibeli / hadiah admin / penjualan manual / gratis). */
const HISTORY_GROUPS = [
  ["buy", "🛒 Dibeli online", "text-emerald-300"], ["admin_sale", "🛒 Penjualan manual (admin)", "text-emerald-300"],
  ["admin_gift", "🎁 Hadiah / kompensasi admin", "text-gold-300"], ["free", "🆓 Gratis & komunitas", "text-sky-300"],
  ["gift", "🎁 Hadiah Library", "text-gold-300"], ["workshop", "🎓 Token workshop", "text-sky-300"],
  ["refill", "🔄 Isi ulang bulanan", "text-ink"], ["convert", "♻️ Konversi paket lama", "text-ink"], ["spend", "➖ Sudah dipakai", "text-rose-300"],
  ["refund", "↩️ Ditarik karena refund", "text-rose-300"],
];
/* Refund, hanya untuk pengecualian di Aturan Pembelian: tampilkan dulu apa saja yang dicabut, baru dicatat (api/_lib/refund.js). Uangnya dikembalikan admin sendiri. */
const RefundPanel = ({ payment, onClose, onDone }) => {
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [revoke, setRevoke] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = (x) => Number(x || 0).toLocaleString("id-ID");
  useEffect(() => { adminMembersAPI("refund-preview", null, null, { id: payment.id }).then(setPlan).catch(e => setError(e.message)); }, [payment.id]);
  const save = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try { onDone(await adminMembersAPI("refund", null, null, { id: payment.id, revokeLibrary: revoke })); }
    catch (e) { setError(e.message); setBusy(false); }
  };
  const lines = plan ? [
    `Rp${n(plan.amount)} keluar dari omzet dan jumlah pembeli.`,
    plan.tokens.given > 0 ? (plan.tokens.pull > 0
      ? `${n(plan.tokens.pull)} token ditarik (dapat ${n(plan.tokens.given)}, sudah dipakai ${n(plan.tokens.used)}).`
      : `Tidak ada token yang ditarik: ${n(plan.tokens.given)} token dari pembelian ini sudah habis dipakai.`) : null,
    plan.library === "cabut" ? "Akunnya kembali jadi akun gratis." : plan.library === "punya_lain" ? "Tetap jadi member, karena masih punya pembelian lain." : null,
    plan.plan === "talkhis_bank" ? "Talkhis ini tidak lagi jadi miliknya." : null,
    plan.unusedCodes ? `${plan.unusedCodes} kode rombongan yang belum dipakai jadi hangus.` : null,
    plan.commission ? (plan.commission.paid ? `Komisi mitra ${plan.commission.slug} Rp${n(plan.commission.amount)} sudah terlanjur dibayar.` : `Komisi mitra ${plan.commission.slug} Rp${n(plan.commission.amount)} batal.`) : null,
  ].filter(Boolean) : [];
  return (
    <div className="mb-3 rounded-xl border border-rose-400/30 bg-rose-500/8 p-3" data-refund-panel>
      <div className="text-sm font-semibold text-ink mb-1">Refund {payment.label}</div>
      {!plan && !error && <p className="text-xs text-ink-muted">Menghitung…</p>}
      {plan && (
        <>
          <p className="text-xs text-ink leading-relaxed mb-2" data-refund-rule>Menurut <a href="#/aturan-pembelian" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Aturan Pembelian</a>, pembelian bersifat final. Refund hanya kalau dia terbayar dua kali, atau aksesnya tidak bisa diaktifkan dalam 3 hari kerja.</p>
          <ul className="list-disc pl-4 space-y-1 text-xs text-ink-muted leading-relaxed">{lines.map(l => <li key={l}>{l}</li>)}</ul>
          {plan.library === "pilih" && (
            <label className="flex items-start gap-2 mt-2 text-xs text-ink leading-relaxed cursor-pointer">
              <input type="checkbox" checked={revoke} onChange={e => setRevoke(e.target.checked)} className="mt-0.5" data-refund-revoke/>
              <span>Cabut juga akses member-nya. Centang kalau dia jadi member karena pembelian ini.</span>
            </label>
          )}
          <p className="text-[11px] text-amber-300 mt-2 leading-relaxed">Uangnya tidak terkirim otomatis. Kembalikan dulu ke pembelinya, baru catat di sini.</p>
        </>
      )}
      {error && <p className="text-xs text-rose-300 mt-1" role="alert">{error}</p>}
      <div className="flex gap-2 mt-3">
        {plan && <button onClick={save} disabled={busy} className="btn btn-primary text-xs px-3 py-1.5 disabled:opacity-50" data-refund-submit>{busy ? "Mencatat…" : "Uang sudah kembali, catat"}</button>}
        <button onClick={onClose} disabled={busy} className="btn btn-ghost text-xs px-3 py-1.5">Batal</button>
      </div>
    </div>
  );
};
const MemberHistoryModal = ({ member, onClose, onReload }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ plan: "imtihan", amount: "", date: new Date().toISOString().slice(0, 10) });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [refundId, setRefundId] = useState(null);
  const [refunded, setRefunded] = useState("");
  const afterRefund = async (r) => {
    setRefundId(null);
    setRefunded([`Refund tercatat.`, r.pulled ? `${r.pulled.toLocaleString("id-ID")} token ditarik.` : "", r.libraryRevoked ? "Akunnya kembali gratis." : "", r.warning || ""].filter(Boolean).join(" "));
    await load(); onReload && onReload();
  };
  const load = () => adminMembersAPI("member-history", member.code).then(setData).catch(e => setError(e.message));
  useEffect(() => { load(); }, [member.code]);
  const record = async () => {
    if (saving) return;
    setSaving(true); setSaved(""); setError("");
    try {
      const d = await adminMembersAPI("record-payments", null, null, { entries: [{ target: member.code, plan: form.plan, amount: Number(form.amount), date: form.date }] });
      const r = d.results[0];
      if (!r.ok) setError(r.error); else { setSaved(r.skipped ? "Pembayaran ini sudah tercatat sebelumnya." : "Pembayaran tercatat."); setForm(f => ({ ...f, amount: "" })); await load(); onReload && onReload(); }
    } catch (e) { setError(e.message); }
    setSaving(false);
  };
  const fmtN = (n) => Number(n || 0).toLocaleString("id-ID");
  const rp = (n) => `Rp${fmtN(n)}`;
  const day = (iso) => iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "";
  return (
    <Modal open onClose={onClose} size="md">
      <div className="p-6" data-member-history>
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-display text-xl font-semibold text-ink">Riwayat {member.name || member.code}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center"><Icon name="x" className="w-4 h-4"/></button>
        </div>
        <div className="text-xs text-ink-soft mb-4">{member.email || member.code} · saldo token {member.tokens == null ? "—" : fmtN(member.tokens)}</div>
        {error && <div className="text-sm text-rose-300">{error}</div>}
        {!data && !error && <div className="text-sm text-ink-muted">Memuat…</div>}
        {data && (
          <div className="space-y-5">
            <section>
              <div className="flex items-baseline justify-between mb-2">
                <h3 className="text-sm font-semibold text-ink">Pembayaran</h3>
                <span className="text-sm text-emerald-300 num" data-paid-total>Total {rp(data.paidTotal)}</span>
              </div>
              {data.paymentsMissing && <p className="text-xs text-amber-300">Tabel pembayaran belum bisa dibaca.</p>}
              {!data.payments.length && !data.paymentsMissing && <p className="text-xs text-ink-muted">Belum ada pembayaran tercatat. Kalau dia sudah bayar lewat WA/transfer, catat lewat Beri akses → Penjualan manual.</p>}
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 mb-3" data-record-payment>
                <div className="text-[11px] text-ink-soft mb-2">Catat pembayaran (tanpa menambah token)</div>
                <div className="grid grid-cols-3 gap-2">
                  <select value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-ink outline-none">
                    <option value="imtihan">Paket Imtihan</option><option value="token">Paket Token</option><option value="library">Library</option><option value="library_ai">Library + AI</option><option value="ai">AI Partner</option>
                  </select>
                  <input inputMode="numeric" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value.replace(/[^\d]/g, "").slice(0, 9) }))} placeholder="Rp dibayar" data-record-amount
                    className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-ink outline-none font-mono"/>
                  <input type="date" value={form.date} max={new Date().toISOString().slice(0, 10)} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-ink outline-none"/>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <button onClick={record} disabled={saving || !(Number(form.amount) >= 1000)} className="btn btn-primary text-xs px-3 py-1.5 disabled:opacity-50" data-record-submit>{saving ? "Mencatat…" : "Catat"}</button>
                  {saved && <span className="text-xs text-emerald-300">{saved}</span>}
                </div>
              </div>
              <div className="divide-y divide-white/5">
                {refunded && <p className="pb-2 text-xs text-emerald-300" role="status">{refunded}</p>}
                {data.payments.map(p => (
                  <div key={p.id}>
                    <div className="py-2 flex items-start justify-between gap-3 text-sm">
                      <div><div className={p.refunded ? "text-ink-muted" : "text-ink"}>{p.label}</div><div className="text-[11px] text-ink-soft">{day(p.at)} · {p.via}</div></div>
                      <div className="flex-shrink-0 text-right">
                        <div className={`num ${p.refunded ? "text-ink-soft line-through" : "text-ink"}`}>{rp(p.amount)}</div>
                        {p.refundable && refundId !== p.id && <button onClick={() => { setRefunded(""); setRefundId(p.id); }} className="text-[11px] text-rose-300 underline underline-offset-2 py-1" data-refund={p.id}>Refund</button>}
                      </div>
                    </div>
                    {refundId === p.id && <RefundPanel payment={p} onClose={() => setRefundId(null)} onDone={afterRefund}/>}
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-ink mb-2">Asal token</h3>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {HISTORY_GROUPS.filter(([g]) => data.totals[g]).map(([g, label, tone]) => (
                  <div key={g} className="rounded-xl bg-white/[0.04] border border-white/8 px-3 py-2">
                    <div className="text-[11px] text-ink-soft">{label}</div>
                    <div className={`text-sm font-semibold num ${tone}`}>{data.totals[g] > 0 ? "+" : ""}{fmtN(data.totals[g])}</div>
                  </div>
                ))}
              </div>
              {!data.tokens.length && <p className="text-xs text-ink-muted">Belum ada catatan token.</p>}
              <div className="divide-y divide-white/5 max-h-72 overflow-y-auto">
                {data.tokens.filter(t => t.group !== "spend" && t.group !== "refund").map(t => (
                  <div key={t.id} className="py-2 flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0"><div className="text-ink">{t.label}</div><div className="text-[11px] text-ink-soft">{day(t.at)}{t.note ? ` · ${t.note}` : ""}</div></div>
                    <div className="text-emerald-300 num flex-shrink-0">+{fmtN(t.delta)}</div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-ink-soft mt-2">Pemakaian harian tidak dirinci di sini; totalnya ada di kotak "Sudah dipakai". Detail per panggilan ada di Pemakaian AI.</p>
            </section>
          </div>
        )}
      </div>
    </Modal>
  );
};

const MemberActions = ({ member, foto, updateMember, onDelete, onReload, members }) => {
  const [open, setOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [showGrant, setShowGrant] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const toast = useToast();
  const btnRef = useRef(null);
  const [pos, setPos] = useState(null);
  const close = () => setOpen(false);
  /* Menu digambar di luar tabel (portal) supaya tidak terpotong pembungkus tabel/kartu. HP: panel dari bawah layar
     dengan tombol besar. Desktop: melayang di bawah tombol (naik ke atas kalau dekat tepi bawah). */
  const toggle = () => {
    if (open) { close(); return; }
    const r = btnRef.current?.getBoundingClientRect();
    const mobile = window.innerWidth < 768;
    setPos(mobile || !r ? { mobile: true } : (r.bottom + 360 > window.innerHeight
      ? { bottom: window.innerHeight - r.top + 4, right: document.documentElement.clientWidth - r.right }
      : { top: r.bottom + 4, right: document.documentElement.clientWidth - r.right }));
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const onScroll = () => { if (!pos?.mobile) close(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll, true); };
  }, [open, pos]);
  const item = pos?.mobile ? "w-full text-left px-5 py-3.5 text-[15px] flex items-center gap-3 hover:bg-white/5" : "w-full text-left px-4 py-2 flex items-center gap-2 hover:bg-white/5";
  return (
    <div className="relative inline-block">
      <button ref={btnRef} onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={`Menu ${member.name || member.code}`}
        className="w-9 h-9 rounded-lg hover:bg-white/8 flex items-center justify-center text-ink-muted border border-white/10 md:border-transparent">
        <Icon name="list" className="w-4 h-4"/>
      </button>
      {open && createPortal(
        <>
          <div className={`fixed inset-0 z-[95] ${pos?.mobile ? "bg-black/60" : ""}`} onClick={close}/>
          <div role="menu" className={`fixed z-[96] border border-white/10 shadow-2xl shadow-black/60 text-sm text-left ${pos?.mobile
              ? "left-0 right-0 bottom-0 rounded-t-2xl pt-2 pb-[calc(12px+env(safe-area-inset-bottom))] max-h-[80vh] overflow-y-auto"
              : "rounded-xl w-52 py-1.5"}`}
            style={{ background: "var(--bg-2, #161616)", ...(pos?.mobile ? {} : { top: pos?.top, bottom: pos?.bottom, right: pos?.right }) }}>
            {pos?.mobile && (
              <div className="px-5 pt-1 pb-3 border-b border-white/8 mb-1">
                <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-3"/>
                <div className="text-ink font-medium truncate">{member.name || member.code}</div>
                <div className="text-xs text-ink-soft truncate">{member.email || member.code}</div>
              </div>
            )}
            <button onClick={() => { setShowProfile(true); close(); }} className={`${item} text-ink`}>
              <Icon name="user" className="w-3.5 h-3.5 text-ink-soft"/> Lihat Profil
            </button>
            <button onClick={() => { setShowEdit(true); close(); }} className={`${item} text-ink`}>
              <Icon name="edit" className="w-3.5 h-3.5 text-ink-soft"/> Edit Member
            </button>
            <button onClick={() => { setShowGrant(true); close(); }} className={`${item} text-emerald-300`}>
              <Icon name="crown" className="w-3.5 h-3.5"/> Beri akses…
            </button>
            {/* Kupon Paket Imtihan: akun gratis maupun yang sudah pernah membeli, dan boleh diberikan lagi. */}
            <button onClick={async () => {
              close();
              const lama = member.tier !== "free";
              if (terminOn() && lama) { toast.push('Member ini sudah punya Library: cukup Perpanjang Termin di halaman Paket, lebih murah dari kupon.'); return; }
                      if (!confirm(`Beri kupon ${namaUtama()} ${formatRupiah(OFFER_COUPON_PRICE)}${terminOn() ? '' : ' (100.000 token)'} ke ${member.name || member.code}? Berlaku 24 jam sejak sekarang.${lama ? " Akun ini sudah punya Library, jadi tokennya ditambahkan ke saldonya." : ""}`)) return;
              try {
                const d = await adminMembersAPI("coupon-grant", member.code); onReload && onReload();
                if (d.free) window.prompt("Kupon diberikan. Kirim kode ini ke pengguna lewat WA (berlaku 24 jam):", d.code);
                else window.prompt("Kupon sudah aktif di akunnya, tanpa kode. Kirim link ini lewat WA (berlaku 24 jam):", "https://talqeeh.id/#/gabung?plan=imtihan");
              } catch (e) { toast.push(e.message); }
            }} className={`${item} text-gold-300`} data-grant-coupon>
              <Icon name="crown" className="w-3.5 h-3.5"/> Beri kupon {namaUtama()}…
            </button>
            <button onClick={async () => {
              close();
              try { const d = await adminMembersAPI("coupon-link", member.code); try { await navigator.clipboard.writeText(d.link); toast.push("Tautan kupon disalin"); } catch { window.prompt("Kirim tautan ini ke pengguna (kupon 24 jam mulai saat tautan dibuka):", d.link); } }
              catch (e) { toast.push(e.message); }
            }} className={`${item} text-gold-300`} data-coupon-link>
              <Icon name="copy" className="w-3.5 h-3.5"/> Salin tautan kupon
            </button>
            <button onClick={() => { setShowHistory(true); close(); }} className={`${item} text-ink`} data-open-history>
              <Icon name="list" className="w-3.5 h-3.5 text-ink-soft"/> Riwayat bayar & token
            </button>
            <div className="my-1 h-px bg-line"/>
            {member.status !== "disabled" && (
              <button onClick={() => { updateMember(member.code, { status: "disabled" }); toast.push("Member disabled"); close(); }} className={`${item} text-ink`}>Disable</button>
            )}
            {member.status === "disabled" && (
              <button onClick={() => { updateMember(member.code, { status: "active" }); toast.push("Re-enabled"); close(); }} className={`${item} text-ink`}>Re-enable</button>
            )}
            {member.status === "expired" && (
              <button onClick={() => { const d = new Date(); d.setDate(d.getDate() + 30); updateMember(member.code, { status: "active", expiresAt: d.toISOString().split("T")[0] }); toast.push("Renewed 30 days"); close(); }} className={`${item} text-ink`}>Renew 30 hari</button>
            )}
            {!member.googleLinked && (
              <button onClick={() => { setShowPin(true); close(); }} className={`${item} text-emerald-300`}>
                {member.pinExpiresAt ? "Buat PIN baru" : "Buat PIN aktivasi"}
              </button>
            )}
            {member.googleLinked && (
              <button onClick={() => {
                if (!confirm(`Lepas akun Google dari ${member.code}? Member harus aktivasi ulang pakai PIN baru.`)) return;
                updateMember(member.code, { unlinkGoogle: true }); toast.push("Akun Google dilepas"); close();
              }} className={`${item} text-ink`}>Lepas akun Google</button>
            )}
            <div className="my-1 h-px bg-line"/>
            <button onClick={() => { if (confirm("Hapus member ini? Data belajarnya (catatan, progres, profil, materi AI) ikut terhapus.")) { onDelete(); close(); } }} className={`${item} text-rose-600`}>Delete</button>
          </div>
        </>,
        document.body
      )}
      {/* Jendela dari menu juga di luar tabel: di HP tabel jadi kartu, dan jendela di dalamnya ikut terkurung/terpotong. */}
      {createPortal(
        <>
          {showProfile && <MemberProfileModal member={member} foto={foto} onClose={() => setShowProfile(false)}/>}
          {showEdit && <EditMemberModal member={member} onClose={() => setShowEdit(false)} onSave={updateMember}/>}
          {showPin && <PinModal member={member} onClose={() => setShowPin(false)}/>}
          {showHistory && <MemberHistoryModal member={member} onClose={() => setShowHistory(false)} onReload={onReload}/>}
          <GrantAccessModal open={showGrant} onClose={() => setShowGrant(false)} members={members || []}
            initialTarget={member.email || member.code} onDone={onReload}/>
        </>,
        document.body
      )}
    </div>
  );
};

const GenerateModal = ({ open, onClose, members, onAdd }) => {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("+20");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState('free');   // free = akun gratis (untuk kupon diskon) | member = Library dan/atau token dari admin
  const [tokens, setTokens] = useState(35000);
  const [library, setLibrary] = useState(true);
  const [couponLink, setCouponLink] = useState('');
  const [created, setCreated] = useState(null); // { code, pin?, pinExpiresAt? }
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (open) { setName(""); setWhatsapp("+20"); setEmail(""); setKind("free"); setTokens(35000); setLibrary(true); setCouponLink(""); setCreated(null); setSubmitting(false); }
  }, [open]);

  const submit = async (e) => {
    e?.preventDefault();
    if (!name.trim() || submitting) return;
    if (kind === 'free' && !/^\S+@\S+\.\S+$/.test(email.trim())) { toast.push('Akun gratis butuh email Google supaya bisa masuk dan menerima kupon.'); return; }
    setSubmitting(true);
    try {
      const existing = (members || []).map(m => m.code);
      const code = generateCode(existing);
      const newMember = {
        code, name: name.trim(), whatsapp, duration: 36500,
        status: "active",
        expiresAt: "2099-12-31",
        email: email.trim(),
        ...(kind === 'free' ? { tier: "free", free_started_at: new Date().toISOString() } : {}),
      };
      const added = await adminAddMember(newMember);
      // Tidak ada masa berlaku lagi: akses = Library (selamanya) dan/atau saldo token yang diberikan di sini.
      if (kind === 'member' && (library || tokens > 0)) {
        try { await adminMembersAPI('grant-access', null, null, { target: added.code, library, tokens: tokens > 0 ? tokens : null, kind: 'hadiah', note: 'member baru dari admin' }); }
        catch (err) { toast.push("Member dibuat, tapi pemberian akses gagal: " + err.message); }
      }
      // Tanpa email Google, member perlu PIN aktivasi untuk menghubungkan akunnya.
      const pinResult = email.trim() ? null : await adminGeneratePin(added.code);
      // Akun gratis: tautan kupon langsung disiapkan supaya bisa dikirim bersama pesan masuk.
      if (kind === 'free') { try { setCouponLink((await adminMembersAPI('coupon-link', added.code)).link); } catch {} }
      setCreated({ code: added.code, pin: pinResult?.pin, pinExpiresAt: pinResult?.expiresAt });
      onAdd && onAdd(added);
    } catch (err) {
      toast.push("Gagal tambah member: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const buildMessage = () => {
    const loginSteps = created.pin
      ? pinSteps(created.pin, created.pinExpiresAt)
      : "Cara masuk:\n1️⃣ Buka https://talqeeh.id → tombol *Masuk* (pojok kanan atas) → *Masuk dengan Google*\n2️⃣ Pilih akun Google *" + email.trim().toLowerCase() + "* — akses langsung aktif, tanpa PIN.";
    if (kind === 'free') {
      return "Assalamu'alaikum, " + name + "! 👋\n\nAkun Talqeeh kamu sudah disiapkan dan ada harga khusus " + namaUtama() + " " + formatRupiah(OFFER_COUPON_PRICE) + " (normalnya " + formatRupiah(IMTIHAN_PRICE_IDR) + ").\n\nCara pakai:\n1️⃣ Buka tautan ini di Chrome atau Safari:\n" + (couponLink || "https://talqeeh.id") + "\n2️⃣ Masuk dengan Google memakai email *" + email.trim().toLowerCase() + "*\n3️⃣ Kuponnya terpasang otomatis dan kamu dibawa ke halaman bayar.\n\n⏰ Kupon berlaku 24 jam sejak tautan dibuka, jadi buka saat siap bayar." + WA_FOOTER;
    }
    return "Assalamu'alaikum, " + name + "! 👋\n\nSelamat datang di Talqeeh — Panduan belajar efektif Materi Al-Azhar dengan AI.\n\nKeanggotaan kamu sudah aktif.\n\n" +
      loginSteps +
      "\n\n📖 Panduan Lengkap\nhttps://app.notion.com/p/Talqeeh-Guide-36fb668bda20804294c9d29c6c4ca050" +
      "\n\n📋 Ketentuan: keanggotaan terikat ke 1 akun Google dan bersifat pribadi. Jika disalahgunakan, akses dapat dicabut." +
      WA_FOOTER;
  };

  const copyMessage = () => { navigator.clipboard.writeText(buildMessage()); toast.push("Pesan tersalin"); };
  const sendWA = () => sendAdminWa(whatsapp, buildMessage(), toast);

  return (
    <Modal open={open} onClose={onClose} size="md">
      <div className="p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-semibold text-ink">{created ? "Member berhasil dibuat" : "Tambah member"}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5"><Icon name="x" className="w-4 h-4 mx-auto"/></button>
        </div>
        {!created ? (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wider text-ink-muted mb-1.5 block">Nama Member</label>
              <input value={name} onChange={(e)=>setName(e.target.value)} placeholder="Ahmad Fauzi" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink outline-none transition-colors"
                onFocus={e => e.target.style.borderColor="rgba(62,207,142,0.45)"}
                onBlur={e => e.target.style.borderColor="rgba(var(--fg, 255,255,255),0.10)"}/>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-ink-muted mb-1.5 block">WhatsApp</label>
              <input value={whatsapp} onChange={(e)=>setWhatsapp(e.target.value)} placeholder="+20xxxxxxxxxx" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink font-mono outline-none transition-colors"
                onFocus={e => e.target.style.borderColor="rgba(62,207,142,0.45)"}
                onBlur={e => e.target.style.borderColor="rgba(var(--fg, 255,255,255),0.10)"}/>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-ink-muted mb-1.5 block">Email Google (opsional)</label>
              <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="nama@gmail.com" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink outline-none transition-colors"
                onFocus={e => e.target.style.borderColor="rgba(62,207,142,0.45)"}
                onBlur={e => e.target.style.borderColor="rgba(var(--fg, 255,255,255),0.10)"}/>
              <div className="text-[11px] text-ink-soft mt-1">Kalau diisi, member cukup login Google dengan email ini. Kalau kosong, sistem membuat PIN aktivasi untuk dikirim via WA.</div>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-ink-muted mb-1.5 block">Jenis akun</label>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {[['free', 'Akun gratis', 'untuk kupon diskon Rp149.000'], ['member', 'Member dari admin', 'Library dan/atau token gratis']].map(([id, label, sub]) => (
                  <button key={id} type="button" onClick={() => setKind(id)} data-kind={id}
                    className={`text-left rounded-xl border px-3 py-2.5 ${kind === id ? "text-black border-transparent" : "bg-white/5 text-ink-muted border-white/8 hover:bg-white/10"}`}
                    style={kind === id ? {background:"rgba(62,207,142,0.85)"} : {}}>
                    <span className="block text-sm font-semibold">{label}</span><span className="block text-[11px]">{sub}</span>
                  </button>
                ))}
              </div>
              {kind === 'free' ? (
                <div className="text-[11px] text-ink-soft">Tanpa Library dan tanpa token. Email Google wajib. Setelah dibuat, pesan WA berisi tautan kupon yang langsung memasang harga Rp149.000 (berlaku 24 jam sejak tautan dibuka).</div>
              ) : (
                <>
                  <label className="text-xs uppercase tracking-wider text-ink-muted mb-1.5 block">Token awal</label>
                  <div className="flex gap-2">
                    {[0, 35000, 75000, 100000].map(d => (
                      <button key={d} type="button" onClick={() => setTokens(d)}
                        className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${tokens === d ? "text-black border-transparent" : "bg-white/5 text-ink-muted border-white/8 hover:bg-white/10"}`}
                        style={tokens === d ? {background:"rgba(62,207,142,0.85)"} : {}}>
                        {d ? d.toLocaleString("id-ID") : "Tanpa"}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-sm text-ink-muted mt-3"><input type="checkbox" checked={library} onChange={e => setLibrary(e.target.checked)} className="accent-emerald-500"/> Buka Library (selamanya)</label>
                  <div className="text-[11px] text-ink-soft mt-1">Tidak ada masa berlaku; token tidak hangus.</div>
                </>
              )}
            </div>
            <button type="submit" disabled={!name.trim() || submitting} className={`btn btn-primary w-full ${!name.trim() || submitting ? "opacity-50 cursor-not-allowed" : ""}`}>
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                  Menyimpan...
                </span>
              ) : <><Icon name="sparkles" className="w-4 h-4"/> Generate</>}
            </button>
          </form>
        ) : (
          <div className="text-center">
            {created.pin ? (
              <>
                <div className="text-xs uppercase tracking-wider text-gold-400 mb-2">PIN aktivasi untuk {name}</div>
                <div className="card-glass-strong p-6 mb-2">
                  <div className="font-mono text-3xl text-gold-300 tracking-widest">{created.pin}</div>
                </div>
                <div className="text-[11px] text-ink-soft mb-5">Berlaku sampai {formatPinExpiry(created.pinExpiresAt)} · sekali pakai · kode internal {created.code}</div>
              </>
            ) : (
              <div className="card-glass-strong p-5 mb-5 text-sm text-ink-muted">
                {kind === 'free' ? (
                  <>
                    Akun gratis untuk <span className="text-ink">{email.trim().toLowerCase()}</span> sudah dibuat, tanpa Library dan tanpa token.
                    <div className="text-xs text-ink-muted mt-2 break-all select-all" data-coupon-link-text>{couponLink || 'Tautan kupon gagal dibuat. Buka titik tiga akun ini lalu pilih Salin tautan kupon.'}</div>
                    <div className="text-[11px] text-ink-soft mt-1">Pesan WA di bawah sudah memuat tautan kupon ini. Kupon 24 jam baru mulai saat tautan dibuka.</div>
                  </>
                ) : (
                  <>Member bisa langsung login Google dengan <span className="text-ink">{email.trim().toLowerCase()}</span> — tanpa PIN.</>
                )}
                <div className="text-[11px] text-ink-soft mt-1">Kode internal {created.code}</div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <button onClick={copyMessage} className="btn btn-ghost text-sm py-2.5">
                <Icon name="copy" className="w-4 h-4"/> Salin pesan
              </button>
              <button onClick={sendWA} className="btn btn-gold text-sm py-2.5">
                <Icon name="messageSquare" className="w-4 h-4"/> Kirim WhatsApp
              </button>
            </div>
            <button onClick={onClose} className="text-sm text-ink-muted hover:text-ink mt-3">Tutup</button>
          </div>
        )}
      </div>
    </Modal>
  );
};

/* ============== ONBOARDING DATA ============== */
const AdminOnboarding = () => {
  const [profiles, setProfiles] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    adminMembersAPI('aggregate-profiles')
      .then(data => {
        if (Array.isArray(data)) setProfiles(data.map(r => r.profile).filter(Boolean));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const total = profiles.length;

  const toCount = (arr, key) => {
    const count = {};
    arr.forEach(p => (Array.isArray(p[key]) ? p[key] : [p[key]]).filter(Boolean).forEach(v => {
      count[v] = (count[v] || 0) + 1;
    }));
    return count;
  };

  const toItems = (obj, labelMap) =>
    Object.entries(obj)
      .sort((a,b) => b[1] - a[1])
      .map(([id, n]) => ({ label: labelMap?.[id] || id, n }))
      .filter(it => it.label);

  const facultyLabels  = Object.fromEntries((typeof FACULTIES       !== "undefined" ? FACULTIES       : []).map(f => [f.id, f.label]));
  const levelLabels    = Object.fromEntries((typeof LEVELS          !== "undefined" ? LEVELS          : []).map(l => [l.id, l.label || l.short]));
  const struggleLabels = Object.fromEntries((typeof STRUGGLES       !== "undefined" ? STRUGGLES       : []).map(s => [s.id, s.label]));
  const styleLabels    = Object.fromEntries((typeof LEARNING_STYLES !== "undefined" ? LEARNING_STYLES : []).map(s => [s.id, s.label]));

  const facultyItems  = toItems(toCount(profiles, "faculty"),      facultyLabels);
  const levelItems    = toItems(toCount(profiles, "level"),        levelLabels);
  const struggleItems = toItems(toCount(profiles, "struggle"),     struggleLabels);
  const styleItems    = toItems(toCount(profiles, "learningStyle"), styleLabels);
  // Tempat belajar & negara (pertanyaan baru di onboarding; profil lama tanpa isian dihitung "Belum diisi").
  const withDefault = (key) => profiles.map(p => ({ ...p, [key]: p[key] || '_none' }));
  const schoolLabels  = { ...Object.fromEntries((window.SCHOOLS || []).map(x => [x.id, x.label])), _none: 'Belum diisi (pengguna lama)' };
  const countryLabels = { ...Object.fromEntries((window.COUNTRIES || []).map(x => [x.id, x.label])), _none: 'Belum diisi (pengguna lama)' };
  const schoolItems  = toItems(toCount(withDefault('school'), 'school'), schoolLabels);
  const countryItems = toItems(toCount(withDefault('country'), 'country'), countryLabels);
  // Pertanyaan lanjutan per tempat belajar: hanya dihitung dari yang memilih tempat belajar itu.
  const labelsOf = (arr) => ({ ...Object.fromEntries((arr || []).map(x => [x.id, x.label])), _none: 'Belum diisi' });
  const subItems = (school, key, arr) => toItems(toCount(profiles.filter(p => p.school === school).map(p => ({ [key]: p[key] || '_none' })), key), labelsOf(arr));
  const studyCountryItems = subItems('kampus_luar', 'studyCountry', window.STUDY_COUNTRIES);
  const pesantrenItems    = subItems('pesantren', 'pesantrenLevel', window.PESANTREN_LEVELS);
  const activityItems     = subItems('umum', 'activity', window.ACTIVITIES);

  if (loading) return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Onboarding Data</h1>
      <div className="card-glass p-8 text-center text-ink-muted text-sm animate-pulse mt-8">Memuat data...</div>
    </div>
  );

  if (total === 0) return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Onboarding Data</h1>
      <p className="text-ink-muted mb-8">Belum ada data onboarding dari member.</p>
      <div className="card-glass p-8 text-center text-ink-muted text-sm">
        Data akan muncul setelah member menyelesaikan onboarding.<br/>
        <span className="text-xs mt-2 block opacity-60">Pastikan sudah menjalankan SQL migration di Supabase.</span>
      </div>
    </div>
  );

  return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Onboarding Data</h1>
      <p className="text-ink-muted mb-8">
        Data real dari <span className="text-ink font-medium">{total}</span> member yang sudah onboarding.
      </p>

      <div className="grid lg:grid-cols-2 gap-5 mb-5" data-onb-school>
        {schoolItems.length > 0 && <AggCard title="Tempat belajar" items={schoolItems}/>}
        {countryItems.length > 0 && <AggCard title="Negara asal" items={countryItems}/>}
      </div>
      {(studyCountryItems.length + pesantrenItems.length + activityItems.length) > 0 && (
        <div className="grid lg:grid-cols-3 gap-5 mb-5" data-onb-non-azhar>
          {studyCountryItems.length > 0 && <AggCard title="Kampus luar negeri: negaranya" items={studyCountryItems}/>}
          {pesantrenItems.length > 0 && <AggCard title="Pesantren: jenjangnya" items={pesantrenItems}/>}
          {activityItems.length > 0 && <AggCard title="Belajar mandiri: kegiatannya" items={activityItems}/>}
        </div>
      )}
      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        {facultyItems.length > 0 && <AggCard title="Fakultas" items={facultyItems}/>}
        {levelItems.length > 0 && <AggCard title="Tingkat" items={levelItems}/>}
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        {struggleItems.length > 0 && <AggCard title="Struggles Utama" items={struggleItems}/>}
        {styleItems.length > 0 && <AggCard title="Gaya Belajar" items={styleItems}/>}
      </div>

      {total > 0 && (
        <div className="mt-6 card-glass p-6">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-2">Insight</div>
          <p className="text-ink leading-relaxed text-sm">
            {facultyItems[0] && <>Mayoritas member dari <span className="text-gold-300 font-medium">{facultyItems[0].label}</span>. </>}
            {struggleItems[0] && <>Struggle terbanyak: <span className="text-gold-300 font-medium">{struggleItems[0].label}</span>. </>}
            {styleItems[0] && <>Gaya belajar dominan: <span className="text-gold-300 font-medium">{styleItems[0].label}</span>. </>}
            Prioritaskan konten untuk kombinasi ini.
          </p>
        </div>
      )}
    </div>
  );
};

const AggCard = ({ title, items }) => {
  const max = Math.max(...items.map(i => i.n));
  return (
    <div className="card-glass p-6">
      <div className="text-xs uppercase tracking-wider text-gold-400 mb-4">{title}</div>
      <div className="space-y-3">
        {items.map((it, i) => (
          <div key={i}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-ink">{it.label}</span>
              <span className="font-mono text-xs text-ink-muted num">{it.n}</span>
            </div>
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-gold-400 transition-all" style={{width: `${(it.n/max)*100}%`}}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============== MADDAH ANALYTICS ============== */
const AdminMaddahAnalytics = () => {
  const [rawActivity, setRawActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminMembersAPI('aggregate-activity')
      .then(data => { if (Array.isArray(data)) setRawActivity(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const agg = {};
  rawActivity.forEach(r => {
    if (!agg[r.maddah_id]) agg[r.maddah_id] = { opens: 0, promptsCopied: 0, lastOpen: null };
    agg[r.maddah_id].opens += r.opens || 0;
    agg[r.maddah_id].promptsCopied += r.prompts_copied || 0;
    if (r.last_open && (!agg[r.maddah_id].lastOpen || r.last_open > agg[r.maddah_id].lastOpen)) {
      agg[r.maddah_id].lastOpen = r.last_open;
    }
  });

  const entries = Object.entries(agg)
    .map(([id, act]) => {
      const maddah = typeof getMaddahById !== "undefined" ? getMaddahById(id) : null;
      return { id, name: maddah?.name || id, arabic: maddah?.nameArabic, category: maddah?.category, ...act };
    })
    .sort((a,b) => (b.opens || 0) - (a.opens || 0));

  const totalOpens   = entries.reduce((s, e) => s + (e.opens || 0), 0);
  const totalPrompts = entries.reduce((s, e) => s + (e.promptsCopied || 0), 0);

  const byCategory = {};
  entries.forEach(e => {
    const cat = e.category || "lainnya";
    if (!byCategory[cat]) byCategory[cat] = { opens: 0, prompts: 0 };
    byCategory[cat].opens   += e.opens || 0;
    byCategory[cat].prompts += e.promptsCopied || 0;
  });

  if (loading) return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Maddah Analytics</h1>
      <div className="card-glass p-8 text-center text-ink-muted text-sm animate-pulse mt-8">Memuat data...</div>
    </div>
  );

  if (entries.length === 0) return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Maddah Analytics</h1>
      <p className="text-ink-muted mb-8">Belum ada aktivitas Maddah tercatat.</p>
      <div className="card-glass p-8 text-center text-ink-muted text-sm">
        Data akan muncul setelah member membuka halaman Maddah.<br/>
        <span className="text-xs mt-2 block opacity-60">Pastikan sudah menjalankan SQL migration di Supabase.</span>
      </div>
    </div>
  );

  return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Maddah Analytics</h1>
      <p className="text-ink-muted mb-8">Aktivitas penggunaan Maddah oleh user.</p>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <StatCard label="Total Buka"     value={totalOpens}     icon="layers" color="violet"/>
        <StatCard label="Prompt Disalin" value={totalPrompts}   icon="copy"   color="gold"/>
        <StatCard label="Maddah Aktif"   value={entries.length} icon="check"  color="violet"/>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card-glass p-6">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-4">Top Maddah — Paling Sering Dibuka</div>
          <div className="space-y-2">
            {entries.slice(0, 8).map((e, i) => (
              <div key={e.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/3">
                <div className="w-6 text-center font-display text-base text-ink-soft">{i+1}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-ink font-medium truncate">{e.name}</div>
                  {e.arabic && <div className="text-[11px] text-gold-300 arabic-display" style={{direction:"rtl"}}>{e.arabic}</div>}
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-sm text-emerald-300 font-medium">{e.opens} buka</div>
                  <div className="text-[11px] text-ink-soft">{e.promptsCopied || 0} prompt</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-glass p-6">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-4">Aktivitas per Kategori</div>
          {Object.entries(byCategory).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(byCategory)
                .sort((a,b) => b[1].opens - a[1].opens)
                .map(([cat, data]) => {
                  const catLabel = (typeof MADDAH_CATEGORIES !== "undefined"
                    ? MADDAH_CATEGORIES.find(c => c.id === cat)?.label
                    : null) || cat;
                  const maxOpens = Math.max(...Object.values(byCategory).map(d => d.opens), 1);
                  return (
                    <div key={cat}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-ink capitalize">{catLabel}</span>
                        <span className="text-xs text-ink-muted">{data.opens} buka · {data.prompts} prompt</span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-emerald-500 to-gold-400" style={{width:`${(data.opens/maxOpens)*100}%`}}/>
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : <div className="text-sm text-ink-muted text-center py-4">Belum ada data kategori.</div>}

          {entries.filter(e => (e.promptsCopied || 0) > 0).length > 0 && (
            <div className="mt-5 pt-4 border-t border-line">
              <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">Prompt Paling Banyak Disalin</div>
              {entries
                .filter(e => (e.promptsCopied || 0) > 0)
                .sort((a,b) => (b.promptsCopied || 0) - (a.promptsCopied || 0))
                .slice(0, 3)
                .map(e => (
                  <div key={e.id} className="flex items-center justify-between text-sm py-1.5">
                    <span className="text-ink truncate">{e.name}</span>
                    <span className="text-gold-300 font-medium ml-2">{e.promptsCopied}×</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============== MUQARANAH PANEL ============== */
const AdminMuqaranahPanel = () => {
  const library = (typeof MUQARANAH_LIBRARY !== "undefined" ? MUQARANAH_LIBRARY : null)
    || (typeof window !== "undefined" && window.MUQARANAH_LIBRARY ? window.MUQARANAH_LIBRARY : null)
    || (typeof MADDAHS_LIBRARY !== "undefined" ? MADDAHS_LIBRARY : null)
    || [];

  const custom = (() => {
    try { return JSON.parse(localStorage.getItem("madad_muqaranah_custom") || "[]"); }
    catch { return []; }
  })();

  const catLabels = { fiqh: "Fiqh", ushul: "Ushul", aqidah: "Aqidah", hadits: "Hadits", lughah: "Lughah" };
  const totalUlama = library.reduce((s,e) => s + (e.views?.length || 0), 0);
  const uniqueCats = [...new Set(library.map(e => e.category).filter(Boolean))].length;

  return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Muqaranah</h1>
      <p className="text-ink-muted mb-8">
        Library: <span className="text-ink font-medium">{library.length}</span> entri ·
        Buatan user: <span className="text-ink font-medium">{custom.length}</span> entri
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Library"      value={library.length} icon="layers"   color="violet"/>
        <StatCard label="Buatan User"  value={custom.length}  icon="pen"      color="gold"/>
        <StatCard label="Total Ulama"  value={totalUlama}     icon="users"    color="violet"/>
        <StatCard label="Kategori"     value={uniqueCats}     icon="list"     color="gold"/>
      </div>

      <div className="card-glass p-6 mb-5">
        <div className="text-xs uppercase tracking-wider text-gold-400 mb-4">
          Library Muqaranah ({library.length})
        </div>
        {library.length === 0 ? (
          <div className="text-sm text-ink-muted text-center py-4">
            Library kosong — pastikan muqaranah-data.jsx sudah dimuat.
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {library.map((entry, i) => (
              <div key={entry.id || i} className="flex items-start justify-between gap-3 p-3 rounded-lg bg-white/3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-ink font-medium truncate">{entry.title}</div>
                  <div className="text-xs text-ink-soft mt-0.5 line-clamp-1">{entry.question}</div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {entry.category && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
                      {catLabels[entry.category] || entry.category}
                    </span>
                  )}
                  <span className="text-xs text-ink-soft">{entry.views?.length || 0} qoul</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {custom.length > 0 && (
        <div className="card-glass p-6">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-4">Buatan User ({custom.length})</div>
          <div className="space-y-2">
            {custom.map((entry, i) => (
              <div key={i} className="flex items-start justify-between gap-3 p-3 rounded-lg bg-white/3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-ink font-medium truncate">{entry.title || "(Tanpa judul)"}</div>
                  <div className="text-xs text-ink-soft mt-0.5">{entry.views?.length || 0} qoul ulama</div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-gold-500/10 text-gold-300 border border-gold-500/20 flex-shrink-0">User</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============== AI GUIDE MANAGER ============== */
const AdminGuides = () => {
  const [selectedTool, setSelectedTool] = useState(AI_TOOLS[0].id);
  const [selectedStyle, setSelectedStyle] = useState("discussion");
  const tool = AI_TOOLS.find(t => t.id === selectedTool);
  const guide = tool.guides[selectedStyle];

  const [editedGuide, setEditedGuide] = useState(null);
  const [saved, setSaved] = useState(false);
  const toast = useToast();

  const loadGuide = (toolId, styleId) => {
    try {
      const overrides = JSON.parse(localStorage.getItem("talqee_guide_overrides") || "{}");
      return overrides[`${toolId}_${styleId}`] || AI_TOOLS.find(t => t.id === toolId)?.guides?.[styleId];
    } catch { return AI_TOOLS.find(t => t.id === toolId)?.guides?.[styleId]; }
  };

  useEffect(() => {
    const g = loadGuide(selectedTool, selectedStyle);
    setEditedGuide(g ? JSON.parse(JSON.stringify(g)) : {});
    setSaved(false);
  }, [selectedTool, selectedStyle]);

  const handleSave = () => {
    try {
      const overrides = JSON.parse(localStorage.getItem("talqee_guide_overrides") || "{}");
      overrides[`${selectedTool}_${selectedStyle}`] = editedGuide;
      localStorage.setItem("talqee_guide_overrides", JSON.stringify(overrides));
      setSaved(true);
      toast.push("Guide tersimpan.");
      setTimeout(() => setSaved(false), 3000);
    } catch { toast.push("Gagal menyimpan."); }
  };

  const handleReset = () => {
    if (!confirm("Reset guide ini ke default?")) return;
    try {
      const overrides = JSON.parse(localStorage.getItem("talqee_guide_overrides") || "{}");
      delete overrides[`${selectedTool}_${selectedStyle}`];
      localStorage.setItem("talqee_guide_overrides", JSON.stringify(overrides));
      const g = AI_TOOLS.find(t => t.id === selectedTool)?.guides?.[selectedStyle];
      setEditedGuide(g ? JSON.parse(JSON.stringify(g)) : {});
      toast.push("Guide direset ke default.");
    } catch { toast.push("Gagal reset."); }
  };

  if (!editedGuide) return <div className="text-ink-muted py-10 text-center">Memuat guide...</div>;

  return (
    <div>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Guide Manager</h1>
      <p className="text-ink-muted mb-8">Edit adaptive guide per AI × gaya belajar. Perubahan tersimpan ke localStorage.</p>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-3 space-y-4">
          <div className="card-glass p-4">
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">AI Tool</div>
            <div className="space-y-1">
              {AI_TOOLS.map(t => {
                const hasOverride = (() => {
                  try { const o = JSON.parse(localStorage.getItem("talqee_guide_overrides") || "{}"); return !!o[`${t.id}_${selectedStyle}`]; }
                  catch { return false; }
                })();
                return (
                  <button key={t.id} onClick={() => setSelectedTool(t.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm flex items-center gap-2.5 transition ${selectedTool === t.id ? "bg-emerald-500/15 text-ink border border-emerald-400/30" : "text-ink-muted hover:bg-white/5 hover:text-ink"}`}>
                    <ToolIcon tool={t} size="w-7 h-7"/>
                    <span className="font-medium flex-1">{t.name}</span>
                    {hasOverride && <span className="w-1.5 h-1.5 rounded-full bg-gold-400"/>}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="card-glass p-4">
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-3">Gaya Belajar</div>
            <div className="space-y-1">
              {(typeof LEARNING_STYLES !== "undefined" ? LEARNING_STYLES : []).map(s => (
                <button key={s.id} onClick={() => setSelectedStyle(s.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition ${selectedStyle === s.id ? "bg-emerald-500/15 text-ink" : "text-ink-muted hover:bg-white/5 hover:text-ink"}`}>
                  <span className="text-base">{s.emoji}</span>
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-9 space-y-4">
          <div className="card-glass p-5 flex items-center gap-3">
            <ToolIcon tool={tool} size="w-12 h-12"/>
            <div className="flex-1">
              <div className="text-xs uppercase tracking-wider text-gold-400">
                {(typeof LEARNING_STYLES !== "undefined" ? LEARNING_STYLES : []).find(s => s.id === selectedStyle)?.label} guide
              </div>
              <div className="font-display text-2xl text-ink font-semibold">{tool.name}</div>
            </div>
            {saved && <span className="chip chip-gold text-xs">✓ Tersimpan</span>}
          </div>

          <div className="card-glass p-5">
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-2">Kapan dipakai</div>
            <textarea
              value={editedGuide.when || ""}
              onChange={e => setEditedGuide({...editedGuide, when: e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-ink text-sm outline-none transition-colors min-h-[80px] resize-y"
              onFocus={e => e.target.style.borderColor="rgba(62,207,142,0.45)"}
              onBlur={e => e.target.style.borderColor="rgba(var(--fg, 255,255,255),0.10)"}
            />
          </div>

          <div className="card-glass p-5">
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-2">Starter Prompt</div>
            <textarea
              value={editedGuide.starterPrompt || ""}
              onChange={e => setEditedGuide({...editedGuide, starterPrompt: e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-ink font-mono text-xs outline-none transition-colors min-h-[200px] resize-y"
              onFocus={e => e.target.style.borderColor="rgba(62,207,142,0.45)"}
              onBlur={e => e.target.style.borderColor="rgba(var(--fg, 255,255,255),0.10)"}
            />
          </div>

          <div className="flex gap-3 justify-between">
            <button onClick={handleReset} className="btn btn-ghost text-sm px-4 py-2 text-rose-600 border border-rose-600/20 hover:bg-rose-600/10">
              Reset ke default
            </button>
            <button onClick={handleSave} className="btn btn-primary text-sm px-6 py-2">
              Simpan Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============== SETTINGS ============== */
const SettingsField = ({ label, value, onChange, mono = false, hint }) => (
  <div>
    <label className="text-xs text-ink-muted block mb-1">{label}</label>
    <input
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink text-sm outline-none transition-colors ${mono ? "font-mono" : ""}`}
      onFocus={e => e.target.style.borderColor="rgba(62,207,142,0.45)"}
      onBlur={e => e.target.style.borderColor="rgba(var(--fg, 255,255,255),0.10)"}
    />
    {hint && <div className="text-[11px] text-ink-soft mt-1">{hint}</div>}
  </div>
);

/* ── Event penjualan (api/_lib/events.js) ──
   Tanggal diisi dalam waktu perangkat admin (datetime-local) lalu dikirim sebagai ISO; server memvalidasi harga & rentang. */
const toLocalInput = (iso) => {
  const t = Date.parse(iso || '');
  if (!Number.isFinite(t)) return '';
  const d = new Date(t - new Date(t).getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
};
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : '');
const parseEventSetting = (raw) => { try { const v = JSON.parse(raw || 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; } };
const eventStatus = (ev) => {
  if (!ev?.enabled) return ['Mati', 'text-ink-muted border-white/15'];
  const now = Date.now(), a = Date.parse(ev.startsAt), b = Date.parse(ev.endsAt);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return ['Belum lengkap', 'text-amber-300 border-amber-500/30'];
  if (now < a) return ['Terjadwal', 'text-sky-300 border-sky-500/30'];
  if (now > b) return ['Sudah lewat', 'text-ink-muted border-white/15'];
  return ['Berlangsung', 'text-emerald-300 border-emerald-500/30'];
};
const DateField = ({ label, value, onChange }) => (
  <label className="block">
    <span className="text-xs text-ink-muted block mb-1">{label}</span>
    <input type="datetime-local" value={toLocalInput(value)} onChange={e => onChange(fromLocalInput(e.target.value))}
      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink text-sm outline-none [color-scheme:dark]"/>
  </label>
);
const SalesEventsCard = ({ imtihan, setImtihan, rombongan, setRombongan }) => {
  const [iLabel, iTone] = eventStatus(imtihan);
  const [rLabel, rTone] = eventStatus(rombongan);
  const sizes = rombongan.sizes || [];
  const setSize = (k, patch) => setRombongan({ ...rombongan, sizes: sizes.map((s, j) => (j === k ? { ...s, ...patch } : s)) });
  const toggle = (ev, set) => (
    <button type="button" onClick={() => set({ ...ev, enabled: !ev.enabled })} aria-pressed={!!ev.enabled}
      className={`text-xs px-3 py-1.5 rounded-lg border ${ev.enabled ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'border-white/15 text-ink-muted'}`}>
      {ev.enabled ? 'Aktif' : 'Nonaktif'}
    </button>
  );
  return (
    <div className="card-glass p-6 space-y-5">
      <div>
        <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Event penjualan</div>
        <p className="text-[11px] text-ink-soft leading-relaxed">
          Atur promo tanpa deploy. Banner, harga di landing/Gabung, dan harga tagihan Mayar berubah otomatis selama
          rentang waktu event (±30 detik setelah disimpan). Di luar rentang, harga normal berlaku sendiri. Waktu memakai jam perangkatmu.
        </p>
      </div>

      <div className="rounded-xl border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-sm text-ink font-medium">Promo Paket Imtihan</div>
          <div className="flex items-center gap-2">
            <span className={`text-[11px] px-2 py-0.5 rounded-full border ${iTone}`}>{iLabel}</span>
            {toggle(imtihan, setImtihan)}
          </div>
        </div>
        <SettingsField label="Nama event (tampil di banner)" value={imtihan.name || ''} onChange={v => setImtihan({ ...imtihan, name: v })}/>
        <SettingsField label="Harga Paket Imtihan selama event (Rp)" value={String(imtihan.price || '')} mono
          onChange={v => setImtihan({ ...imtihan, price: v.replace(/[^\d]/g, '') })}
          hint={`Normal ${formatRupiah(IMTIHAN_PRICE_IDR)}. Harus di bawah harga normal dan minimal Rp 70.000.`}/>
        <div className="grid sm:grid-cols-2 gap-3">
          <DateField label="Mulai" value={imtihan.startsAt} onChange={v => setImtihan({ ...imtihan, startsAt: v })}/>
          <DateField label="Selesai" value={imtihan.endsAt} onChange={v => setImtihan({ ...imtihan, endsAt: v })}/>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-sm text-ink font-medium">Paket Rombongan</div>
          <div className="flex items-center gap-2">
            <span className={`text-[11px] px-2 py-0.5 rounded-full border ${rTone}`}>{rLabel}</span>
            {toggle(rombongan, setRombongan)}
          </div>
        </div>
        <p className="text-[11px] text-ink-soft leading-relaxed">
          Satu pembeli membayar Paket Imtihan untuk beberapa orang: pembeli langsung aktif, sisanya jadi kode untuk teman
          (halaman <span className="font-mono">#/rombongan</span>). Jalankan <span className="font-mono">migrations/paket_rombongan.sql</span> sekali sebelum mengaktifkan.
        </p>
        <SettingsField label="Nama event" value={rombongan.name || ''} onChange={v => setRombongan({ ...rombongan, name: v })}/>
        <div className="space-y-2">
          <div className="text-xs text-ink-muted">Ukuran rombongan (harga TOTAL untuk semua orang)</div>
          {sizes.map((s, k) => {
            const seats = Number(s.seats) || 0, price = Number(s.price) || 0;
            return (
              <div key={k} className="flex items-center gap-2 flex-wrap">
                <select value={seats || ''} onChange={e => setSize(k, { seats: Number(e.target.value) })}
                  className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-ink text-sm [color-scheme:dark]" aria-label="Jumlah orang">
                  {[2, 3, 4, 5, 6, 8, 10].map(n => <option key={n} value={n}>{n} orang</option>)}
                </select>
                <input value={String(s.price || '')} onChange={e => setSize(k, { price: e.target.value.replace(/[^\d]/g, '') })}
                  placeholder="Harga total" inputMode="numeric" aria-label="Harga total"
                  className="w-36 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-ink text-sm font-mono outline-none"/>
                <span className="text-[11px] text-ink-soft flex-1 min-w-[120px]">
                  {seats && price ? `${formatRupiah(Math.round(price / seats))}/orang · hemat ${formatRupiah(seats * IMTIHAN_PRICE_IDR - price)}` : ''}
                </span>
                <button type="button" onClick={() => setRombongan({ ...rombongan, sizes: sizes.filter((_, j) => j !== k) })}
                  className="text-xs text-rose-300 hover:text-rose-200 px-2">Hapus</button>
              </div>
            );
          })}
          {sizes.length < 3 && (
            <button type="button" onClick={() => setRombongan({ ...rombongan, sizes: [...sizes, { seats: sizes.length ? 5 : 3, price: '' }] })}
              className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2">+ Tambah ukuran</button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <DateField label="Mulai" value={rombongan.startsAt} onChange={v => setRombongan({ ...rombongan, startsAt: v })}/>
          <DateField label="Selesai" value={rombongan.endsAt} onChange={v => setRombongan({ ...rombongan, endsAt: v })}/>
        </div>
      </div>
    </div>
  );
};

/* Tautan kerja sama: harga khusus Paket Imtihan untuk peserta kelas bersama kekeluargaan, plus laporan bagian kas. */
const PartnerLinksCard = ({ links, setLinks }) => {
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState('');
  const toast = useToast();
  useEffect(() => {
    adminMembersAPI('partner-report').then(d => setReport(Array.isArray(d) ? d : [])).catch(e => setReportError(e.message));
  }, []);
  const setLink = (k, patch) => setLinks(links.map((l, j) => (j === k ? { ...l, ...patch } : l)));
  const urlFor = (slug) => `${window.location.origin}/#/gabung?plan=imtihan&kelas=${slug}`;
  const copy = (slug) => navigator.clipboard?.writeText(urlFor(slug)).then(() => toast.push('Tautan disalin.')).catch(() => {});
  return (
    <div className="card-glass p-6 space-y-4">
      <div>
        <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Tautan kerja sama</div>
        <p className="text-[11px] text-ink-soft leading-relaxed">
          Tiap kekeluargaan punya tautan sendiri. Akun gratis yang mendaftar lewatnya ditandai ke kekeluargaan itu sampai tanggal Selesai, sedangkan harga khusus
          hanya berlaku antara Mulai dan Selesai, jadi isi Mulai di hari kelas. Jalankan <span className="font-mono">migrations/partner_links.sql</span> dan{' '}
          <span className="font-mono">migrations/member_referral.sql</span> sekali sebelum membagikan tautan. Klik Simpan setelah mengubah.
        </p>
      </div>
      {links.map((l, k) => {
        const [label, tone] = eventStatus({ ...l, enabled: true });
        return (
          <div key={k} className="rounded-xl border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className={`text-[11px] px-2 py-0.5 rounded-full border ${tone}`}>{label}</span>
              <div className="flex items-center gap-3">
                {l.slug && <button type="button" onClick={() => copy(l.slug)} className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2">Salin tautan</button>}
                <button type="button" onClick={() => setLinks(links.filter((_, j) => j !== k))} className="text-xs text-rose-300 hover:text-rose-200">Hapus</button>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <SettingsField label="Nama kekeluargaan" value={l.name || ''} onChange={v => setLink(k, { name: v })}/>
              <SettingsField label="Kode tautan (contoh: kelas-kmm)" value={l.slug || ''} mono onChange={v => setLink(k, { slug: v.toLowerCase().replace(/[^a-z0-9-]/g, '') })}/>
              <SettingsField label="Harga peserta (Rp)" value={String(l.price || '')} mono onChange={v => setLink(k, { price: v.replace(/[^\d]/g, '') })}/>
              <SettingsField label="Bagian kas (%)" value={String(l.kasPercent ?? '')} mono onChange={v => setLink(k, { kasPercent: v.replace(/[^\d]/g, '') })}/>
              <DateField label="Mulai" value={l.startsAt} onChange={v => setLink(k, { startsAt: v })}/>
              <DateField label="Selesai" value={l.endsAt} onChange={v => setLink(k, { endsAt: v })}/>
              <DateField label="Jam mulai kelas (untuk akun trial)" value={l.classStartsAt} onChange={v => setLink(k, { classStartsAt: v })}/>
              <SettingsField label="Kuota akun trial" value={String(l.trialMax ?? '')} mono onChange={v => setLink(k, { trialMax: v.replace(/[^\d]/g, '') })}
                hint="Peserta bisa mengaktifkan trial 4 jam dari 30 menit sebelum kelas sampai 2 jam setelah mulai. Kosongkan jam kelas kalau tanpa trial."/>
            </div>
          </div>
        );
      })}
      <button type="button" onClick={() => setLinks([...links, { name: '', slug: '', price: 123000, kasPercent: 10, startsAt: '', endsAt: '', classStartsAt: '', trialMax: 50 }])}
        className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2">+ Tambah tautan</button>
      <div className="border-t border-white/10 pt-4">
        <div className="text-sm text-ink font-medium mb-2">Laporan penjualan</div>
        {reportError && <p className="text-xs text-amber-300">{reportError}</p>}
        {!reportError && report && !report.length && <p className="text-xs text-ink-muted">Belum ada tautan atau penjualan.</p>}
        {!!report?.length && (
          <table className="w-full text-xs">
            <thead><tr className="text-left text-ink-muted"><th className="pb-2 font-normal">Kekeluargaan</th><th className="pb-2 font-normal">Akun</th><th className="pb-2 font-normal">Trial</th><th className="pb-2 font-normal">Terjual</th><th className="pb-2 font-normal">Omzet</th><th className="pb-2 font-normal">Bagian kas</th></tr></thead>
            <tbody>{report.map(r => (
              <tr key={r.slug} className="border-t border-white/10 text-ink">
                <td className="py-2">{r.name}</td><td className="py-2">{r.accounts}</td><td className="py-2">{r.trials}</td><td className="py-2">{r.sold}</td><td className="py-2">{formatRupiah(r.gross)}</td><td className="py-2 text-emerald-300">{formatRupiah(r.kas)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// Satu pilihan model AI + tombol uji (memanggil model sungguhan dengan pertanyaan kecil).
const ModelField = ({ label, hint, value, active, onChange }) => {
  const [test, setTest] = useState(null);
  const run = async () => {
    const model = (value || active || '').trim();
    if (!model) return;
    setTest({ busy: true });
    try {
      const d = await aiPartnerAdmin('admin-test-model', { model });
      setTest(d.ok ? { ok: true, text: `Berhasil (${(d.ms / 1000).toFixed(1)} dtk): "${d.reply}"` } : { ok: false, text: d.error || 'Gagal' });
    } catch (e) {
      setTest({ ok: false, text: e.message });
    }
  };
  return (
    <div>
      <label className="text-xs text-ink-muted block mb-1">{label}</label>
      <div className="flex gap-2">
        <input value={value} onChange={e => { onChange(e.target.value); setTest(null); }} list="ai-model-suggestions"
          placeholder={active ? `Sekarang: ${active}` : 'vendor/nama-model'}
          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink text-sm outline-none font-mono focus:border-emerald-500/45"/>
        <button onClick={run} disabled={test?.busy || !(value || active)} className="btn btn-ghost text-xs px-4 flex-shrink-0">
          {test?.busy ? 'Menguji…' : 'Tes'}
        </button>
      </div>
      {test && !test.busy && <div className={`text-[11px] mt-1 ${test.ok ? 'text-emerald-300' : 'text-rose-400'}`}>{test.text}</div>}
      {hint && <div className="text-[11px] text-ink-soft mt-1">{hint}</div>}
    </div>
  );
};

/* ── Token AI ──
   Samakan bawaan dengan DEFAULT_TOKENS di api/_lib/tokens.js. 1 token = $0,0001 biaya AI (dipotong sesuai biaya asli). */
const TOKEN_DEFAULTS = {
  usdRate: 16500,
  packs: [
    { id: 't100', name: "Paket Muraja'ah", price: 100000, tokens: 35000, months: 1, refill: 0 },
    { id: 't199', name: 'Paket Imtihan', price: 199000, tokens: 75000, months: 2, refill: 35000 },
  ],
  addons: [{ id: 'r60', name: 'Isi Ulang Ringan', price: 60000, tokens: 35000 }, { id: 'r115', name: 'Isi Ulang Sedang', price: 115000, tokens: 75000 }, { id: 'r199', name: 'Isi Ulang Besar', price: 199000, tokens: 140000 }],
  freeName: 'Coba Gratis',
  grants: { imtihan: 75000, imtihanMonths: 2, imtihanRefill: 35000, free: 2000, gift: 6000 },
  limits: { freeDaily: 30, dailySpend: 25000 },
  legacy: { imtihan: 60000, monthly: 60000 },
  convert: { monthly: 70000, talkhis_1: 24000, talkhis_3: 60000 },
  rates: { chat: 175, prompt: 175, analyze: 175, generate: 175, grade: 175, ocr: 175, live: 175, transcribe: 175, talkhis: 175, ilmi: 175, game: 175 },
  fixed: { mawaris: 300, talkhisTopic: 1200 },
};
const tokenInputClass = "w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none font-mono focus:border-emerald-500/45";

const TokenSettingsCard = ({ tokens, setTokens, eventPrice }) => {
  const num = (v) => { const t = String(v).replace(/[^\d]/g, "").slice(0, 8); return t === "" ? "" : Number(t); };
  const setIn = (group, k, v) => setTokens(c => ({ ...c, [group]: { ...c[group], [k]: num(v) } }));
  const setPack = (i, k, v) => setTokens(c => ({ ...c, packs: c.packs.map((p, j) => (j === i ? { ...p, [k]: num(v) } : p)) }));
  const setAddon = (i, k, v) => setTokens(c => ({ ...c, addons: (c.addons || []).map((p, j) => (j === i ? { ...p, [k]: num(v) } : p)) }));
  const addAddon = () => setTokens(c => ({ ...c, addons: [...(c.addons || []), { id: `a${Date.now().toString(36).slice(-6)}`, price: '', tokens: '' }].slice(0, 4) }));
  const removeAddon = (i) => setTokens(c => ({ ...c, addons: (c.addons || []).filter((_, j) => j !== i) }));
  // Kasus terburuk: semua token dipakai di fitur dengan tarif terendah.
  const lowRate = Math.min(...Object.values(tokens.rates || {}).map(v => (Number(v) >= 10 ? Number(v) : 100))) / 100;
  const costOf = (n) => Math.round(((Number(n) || 0) * 0.0001 * (Number(tokens.usdRate) || TOKEN_DEFAULTS.usdRate)) / lowRate);
  const fmt = (n) => Number(n || 0).toLocaleString("id-ID");
  // Untung per penjualan bila SEMUA token terpakai (kasus terburuk). Belum dipotong biaya Mayar dan komisi mitra.
  // Token paling banyak dari satu pembelian: bulan pertama + isi ulang di bulan-bulan berikutnya (kasus terburuk).
  const total = (t, months, refill) => totalTermin({ tokens: t, months: tokens.skema ? months : Math.min(5, Number(months) || 1), refill });
  const setTermin = (id, k, v) => setTokens(c => ({ ...c, termin: { ...c.termin, [id]: { ...c.termin[id], [k]: k === 'name' ? v.slice(0, 40) : num(v) } } }));
  const termin = tokens.termin ? ['dua', 'perpanjang'].filter(id => tokens.termin[id]).map(id => ({ kunci: id, ...tokens.termin[id] })) : [];
  const imtihanTotal = total(tokens.grants.imtihan, tokens.grants.imtihanMonths, tokens.grants.imtihanRefill);
  const sales = [
    ...tokens.packs.map(p => [`${p.name || 'Paket'} (${fmt(total(p.tokens, p.months, p.refill))} token maks.)`, Number(p.price) || 0, total(p.tokens, p.months, p.refill)]),
    ...(tokens.addons || []).filter(a => a.price && a.tokens).map(a => [`${a.name || 'Isi ulang'} (${fmt(a.tokens)} token)`, Number(a.price) || 0, a.tokens]),
    ...termin.map(p => [`${p.name} (${fmt(total(p.tokens, p.months, p.refill))} token maks.)`, Number(p.price) || 0, total(p.tokens, p.months, p.refill)]),
    tokens.skema ? null : ['Paket Imtihan · harga normal', IMTIHAN_PRICE_IDR, imtihanTotal],
    [tokens.skema ? 'Paket Termin · lewat teman atau kupon' : 'Paket utama · kupon admin', OFFER_COUPON_PRICE, imtihanTotal],
    eventPrice ? [`${namaUtama()} · harga event`, eventPrice, imtihanTotal] : null,
  ].filter(Boolean);
  return (
    <div className="card-glass p-6 space-y-5">
      <div>
        <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Token AI</div>
        <p className="text-[11px] text-ink-soft leading-relaxed">
          Semua fitur AI memotong token tiap akun <span className="text-ink">sebesar biaya aslinya × tarif fitur</span> (1 token = $0,0001), jadi
          dengan tarif 100 token yang habis terpakai nilainya persis sebesar biaya AI-nya. Tidak ada masa aktif, kuota harian, atau jatah talkhis: pembatasnya saldo token.
          Paket token sekaligus membuka Library. Berlaku sejak <code>migrations/ai_tokens.sql</code> dijalankan; sebelum itu paket lama tetap dipakai.
        </p>
      </div>

      <div>
        <div id="set-token-paket" className="scroll-mt-28 text-[11px] text-ink-muted mb-2">Paket token yang dijual</div>
        <div className="space-y-2">
          {tokens.packs.map((p, i) => (
            <div key={i} className="rounded-xl border border-white/[0.06] p-3 space-y-2">
              <input value={p.name ?? ""} onChange={e => setTokens(c => ({ ...c, packs: c.packs.map((x, j) => (j === i ? { ...x, name: e.target.value.slice(0, 40) } : x)) }))}
                placeholder="Nama paket" className={tokenInputClass + " max-w-[260px] font-sans"}/>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-ink-soft">Rp</span>
                <input inputMode="numeric" value={p.price ?? ""} onChange={e => setPack(i, 'price', e.target.value)} className={tokenInputClass + " max-w-[110px]"}/>
                <span className="text-xs text-ink-soft">→</span>
                <input inputMode="numeric" value={p.tokens ?? ""} onChange={e => setPack(i, 'tokens', e.target.value)} className={tokenInputClass + " max-w-[110px]"}/>
                <span className="text-xs text-ink-soft">token, selama</span>
                <input inputMode="numeric" value={p.months ?? ""} onChange={e => setPack(i, 'months', e.target.value)} className={tokenInputClass + " max-w-[60px]"}/>
                <span className="text-xs text-ink-soft">bulan; tiap bulan berikutnya diisi ulang jadi</span>
                <input inputMode="numeric" value={p.refill ?? ""} onChange={e => setPack(i, 'refill', e.target.value)} disabled={!(Number(p.months) > 1)} className={tokenInputClass + " max-w-[110px] disabled:opacity-40"}/>
              </div>
            </div>
          ))}
          {termin.map(p => (
            <div key={p.kunci} className="rounded-xl border border-white/[0.06] p-3 space-y-2" data-set-termin={p.kunci}>
              <div className="flex flex-wrap items-center gap-2">
                <input value={p.name ?? ""} onChange={e => setTermin(p.kunci, 'name', e.target.value)} aria-label="Nama paket" className={tokenInputClass + " max-w-[260px] font-sans"}/>
                <span className="text-[11px] text-ink-soft">{p.kunci === 'dua' ? 'untuk pembeli baru, dua termin sekaligus' : 'khusus yang sudah punya Library'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[['price', 'Rp', 110], ['tokens', '→', 110], ['months', 'token, selama', 60], ['refill', 'bulan; tiap bulan berikutnya diisi ulang jadi', 110]].map(([k, label, w]) => (
                  <React.Fragment key={k}><span className="text-xs text-ink-soft">{label}</span><input inputMode="numeric" value={p[k] ?? ""} onChange={e => setTermin(p.kunci, k, e.target.value)} className={tokenInputClass} style={{ maxWidth: w }}/></React.Fragment>
                ))}
              </div>
            </div>
          ))}
          <p className="text-[11px] text-ink-soft">1 bulan, atau isi ulang 0 = semua token masuk sekaligus. Lebih dari 1 bulan dengan isi ulang = token bulan pertama ditambahkan, lalu tiap 30 hari saldo dinaikkan sampai angka isi ulang (tidak menumpuk; token yang dibeli sendiri tidak terhapus).</p>
        </div>
        <div className="text-[11px] text-ink-muted mt-4 mb-2">Isi ulang token (add-on) <span className="text-ink-soft">· khusus member yang sudah punya Library, tanpa Library di dalamnya; maksimal 4 tingkat</span></div>
        <div className="space-y-2">
          {(tokens.addons || []).map((p, i) => (
            <div key={p.id || i} className="flex flex-wrap items-center gap-2">
              <input value={p.name ?? ""} onChange={e => setTokens(c => ({ ...c, addons: (c.addons || []).map((x, j) => (j === i ? { ...x, name: e.target.value.slice(0, 40) } : x)) }))}
                placeholder="Nama" className={tokenInputClass + " max-w-[160px] font-sans"}/>
              <input inputMode="numeric" value={p.tokens ?? ""} onChange={e => setAddon(i, 'tokens', e.target.value)} className={tokenInputClass + " max-w-[130px]"}/>
              <span className="text-xs text-ink-soft">token seharga Rp</span>
              <input inputMode="numeric" value={p.price ?? ""} onChange={e => setAddon(i, 'price', e.target.value)} className={tokenInputClass + " max-w-[130px]"}/>
              <button type="button" onClick={() => removeAddon(i)} className="text-xs text-ink-soft hover:text-rose-400 px-2">Hapus</button>
            </div>
          ))}
          {(tokens.addons || []).length < 4 && (
            <button type="button" onClick={addAddon} className="text-xs text-emerald-300 hover:text-emerald-200">+ Tambah add-on</button>
          )}
        </div>
        <p className="text-[11px] text-ink-soft mt-1.5">Harga minimal Rp5.000. Hapus semua add-on untuk mematikannya. Sebaiknya per token sedikit lebih mahal daripada paket besar.</p>
        {!tokens.skema && <div className="mt-4">
          <div className="text-[11px] text-ink-muted mb-2">Paket Imtihan lewat halaman Paket untuk pembeli baru <span className="text-ink-soft">(harga kupon/mitra/event/Rombongan berlaku)</span></div>
          <div className="flex flex-wrap items-center gap-2">
            <input inputMode="numeric" value={tokens.grants.imtihan ?? ""} onChange={e => setIn('grants', 'imtihan', e.target.value)} className={tokenInputClass + " max-w-[110px]"}/>
            <span className="text-xs text-ink-soft">token, selama</span>
            <input inputMode="numeric" value={tokens.grants.imtihanMonths ?? ""} onChange={e => setIn('grants', 'imtihanMonths', e.target.value)} className={tokenInputClass + " max-w-[60px]"}/>
            <span className="text-xs text-ink-soft">bulan; tiap bulan berikutnya diisi ulang jadi</span>
            <input inputMode="numeric" value={tokens.grants.imtihanRefill ?? ""} onChange={e => setIn('grants', 'imtihanRefill', e.target.value)} className={tokenInputClass + " max-w-[110px]"}/>
          </div>
          <p className="text-[11px] text-ink-soft mt-1.5">Samakan dengan paket besar di atas. Mengubah angka ini tidak mengubah hak pembeli yang sudah membayar.</p>
        </div>}
        <div className="mt-4 max-w-[260px]">
          <label className="text-[11px] text-ink-soft block mb-1">Nama penawaran gratis</label>
          <input value={tokens.freeName ?? ""} onChange={e => setTokens(c => ({ ...c, freeName: e.target.value.slice(0, 40) }))} className={tokenInputClass + " font-sans"}/>
        </div>
      </div>

      <div>
        <div id="set-token-harian" className="scroll-mt-28 text-[11px] text-ink-muted mb-2">Batas pemakaian per akun per hari <span className="text-ink-soft">(hari Kairo, mulai 00.00)</span></div>
        <div className="max-w-[200px]">
          <input inputMode="numeric" value={tokens.limits.dailySpend ?? ""} onChange={e => setIn('limits', 'dailySpend', e.target.value)} className={tokenInputClass} data-daily-spend/>
        </div>
        <p className="text-[11px] text-ink-soft mt-2">Token yang bisa dipakai satu akun dalam sehari, termasuk harga talkhis per judul. Sisanya tetap di saldo dan bisa dipakai besok. 0 = tanpa batas.</p>
      </div>

      <div>
        <div id="set-token-gratis" className="scroll-mt-28 text-[11px] text-ink-muted mb-2">Token gratis untuk mencoba <span className="text-ink-soft">(sekali per akun, saat pertama membuka AI Partner)</span></div>
        <div className="grid grid-cols-2 gap-3 max-w-[420px]">
          <div>
            <label className="text-[11px] text-ink-soft block mb-1">Token per akun</label>
            <input inputMode="numeric" value={tokens.grants.free ?? ""} onChange={e => setIn('grants', 'free', e.target.value)} className={tokenInputClass}/>
          </div>
          <div>
            <label className="text-[11px] text-ink-soft block mb-1">Akun per hari (maks.)</label>
            <input inputMode="numeric" value={tokens.limits.freeDaily ?? ""} onChange={e => setIn('limits', 'freeDaily', e.target.value)} className={tokenInputClass}/>
          </div>
        </div>
        <p className="text-[11px] text-ink-soft mt-2">
          Biaya paling besar: {formatRupiah(costOf(tokens.grants.free))} per akun, {formatRupiah(costOf(tokens.grants.free) * (Number(tokens.limits.freeDaily) || 0))} per hari,
          ±{formatRupiah(costOf(tokens.grants.free) * (Number(tokens.limits.freeDaily) || 0) * 30)} per bulan kalau batas harian selalu penuh dan semua tokennya dipakai.
          Kalau batas hari itu penuh, akun baru memakai jatah coba gratis lama dan mendapat tokennya besok. 0 = token gratis dimatikan.
        </p>
      </div>

      <div>
        <div className="text-[11px] text-ink-muted mb-2">Member lama <span className="text-ink-soft">(membayar sebelum model token berlaku)</span></div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[['legacy', 'imtihan', 'Paket Imtihan lama, per bulan'], ['legacy', 'monthly', 'AI 30 hari lama, per bulan'], ['grants', 'gift', 'Hadiah member Library (sekali)'],
            ['convert', 'talkhis_1', 'Tambahan talkhis 1 (sekali)'], ['convert', 'talkhis_3', 'Tambahan talkhis 3 (sekali)']].map(([group, k, label]) => (
            <div key={group + k}>
              <label className="text-[11px] text-ink-soft block mb-1">{label}</label>
              <input inputMode="numeric" value={tokens[group]?.[k] ?? ""} onChange={e => setIn(group, k, e.target.value)} className={tokenInputClass}/>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-ink-soft mt-2 leading-relaxed">
          Jatah bulanan diisi ulang tiap 30 hari selama masa paket lamanya (Paket Imtihan sebelum 5 Nov 2026 = 4 bulan, sesudahnya 2 bulan;
          AI 30 hari = 1 bulan). Isi ulang = saldo dinaikkan sampai angka ini, tidak menumpuk, dan token yang dibeli sendiri tidak terhapus.
          Biaya paling besar per member lama Paket Imtihan 4 bulan: {formatRupiah(costOf((Number(tokens.legacy?.imtihan) || 0) * 4))}.
        </p>
      </div>

      <div>
        <div id="set-token-tarif" className="scroll-mt-28 text-[11px] text-ink-muted mb-2">Tarif per fitur <span className="text-ink-soft">(% dari biaya asli; 100 = sesuai biaya asli)</span></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[['chat', 'Tutor & syafawi'], ['prompt', 'Tanya AI'], ['analyze', "Terjemah & i'rab"], ['generate', 'Ringkasan, kuis, dll.'],
            ['grade', 'Nilai tahriri'], ['ocr', 'Baca foto/scan'], ['live', 'Live Caption'], ['transcribe', 'Transkrip rekaman'],
            ['talkhis', 'Talkhis'], ['ilmi', 'Ilmi Index'], ['game', 'Talqeeh Boardgame']].map(([k, label]) => (
            <div key={k}>
              <label className="text-[11px] text-ink-soft block mb-1">{label}</label>
              <input inputMode="numeric" value={tokens.rates?.[k] ?? ""} onChange={e => setIn('rates', k, e.target.value)} className={tokenInputClass}/>
            </div>
          ))}
        </div>
        <div className="mt-4 max-w-xs">
          <label className="text-[11px] text-ink-soft block mb-1">Majelis Waris: token per hitungan <span className="text-ink-soft">(tidak memanggil AI, harga tetap)</span></label>
          <input inputMode="numeric" value={tokens.fixed?.mawaris ?? ""} onChange={e => setIn('fixed', 'mawaris', e.target.value)} className={tokenInputClass} data-mawaris-price/>
        </div>
        <div className="mt-3 max-w-xs">
          <label className="text-[11px] text-ink-soft block mb-1">Talkhis: token per judul <span className="text-ink-soft">(harga tetap, dibayar di muka; sudah termasuk tulis, cek, dan lengkapi otomatis)</span></label>
          <input inputMode="numeric" value={tokens.fixed?.talkhisTopic ?? ""} onChange={e => setIn('fixed', 'talkhisTopic', e.target.value)} className={tokenInputClass} data-talkhis-price/>
        </div>
        <p className="text-[11px] text-ink-soft mt-2 leading-relaxed">
          Di bawah 100 = fitur itu lebih hemat token buat pengguna, tapi Talqeeh ikut menanggung sisa biayanya (tabel untung di bawah langsung
          memakai tarif terendah sebagai kasus terburuk). Di atas 100 = lebih boros token. Rentang 10–500. Perkiraan token per fitur di
          halaman Paket ikut menyesuaikan.
        </p>
      </div>

      <div className="pt-4 border-t border-white/[0.06]">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="text-[11px] text-ink-muted">Untung per penjualan <span className="text-ink-soft">(kalau semua tokennya terpakai)</span></div>
          <label className="text-[11px] text-ink-soft flex items-center gap-2">Kurs $1 = Rp
            <input inputMode="numeric" value={tokens.usdRate ?? ""} onChange={e => setTokens(c => ({ ...c, usdRate: num(e.target.value) }))} className={tokenInputClass + " w-24"}/>
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="text-left text-ink-soft"><th className="py-1.5 pr-3 font-normal">Penjualan</th><th className="py-1.5 pr-3 font-normal text-right">Uang masuk</th><th className="py-1.5 pr-3 font-normal text-right">Biaya AI maks.</th><th className="py-1.5 font-normal text-right">Sisa</th></tr></thead>
            <tbody>
              {sales.map(([label, price, n]) => {
                const cost = costOf(n), left = price - cost;
                return (
                  <tr key={label} className="border-t border-white/[0.05]">
                    <td className="py-1.5 pr-3 text-ink">{label}</td>
                    <td className="py-1.5 pr-3 text-right text-ink-muted">{formatRupiah(price)}</td>
                    <td className="py-1.5 pr-3 text-right text-ink-muted">{formatRupiah(cost)} <span className="text-ink-soft">({fmt(n)} token)</span></td>
                    <td className={"py-1.5 text-right font-medium " + (left > price * 0.3 ? "text-emerald-300" : left > 0 ? "text-amber-300" : "text-rose-400")}>
                      {formatRupiah(left)} {price > 0 && <span className="text-ink-soft font-normal">({Math.round((left / price) * 100)}%)</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-ink-soft mt-2 leading-relaxed">
          Hijau = sisa di atas 30%. Kuning = tipis. Merah = rugi — naikkan harga atau kurangi tokennya. "Sisa" belum dipotong biaya Mayar
          dan komisi mitra. Coba gratis (akun tanpa token) tidak memakai token dan tetap dibatasi jatah cicip harian.
        </p>
      </div>
    </div>
  );
};

// Bagian-bagian Settings, urut dari yang paling sering diubah. Menu kiri (laptop) / chip atas (HP) melompat ke tiap bagian.
const SETTINGS_SECTIONS = [
  ['set-token', 'Token & harga', 'Paket, tarif per fitur, batas harian, token gratis'],
  ['set-akun', 'Akun khusus', 'Akun tanpa batas / tanpa potong token'],
  ['set-jual', 'Pembayaran & promo', 'Mayar, event penjualan, tautan mitra'],
  ['set-model', 'Model AI', 'Model OpenRouter per tugas'],
  ['set-umum', 'Umum', 'Nama, tagline, WhatsApp admin'],
  ['set-kuota', 'Kuota lama', 'Hanya untuk member trial & akun lama'],
  ['set-bahaya', 'Danger zone', 'Hapus data lokal'],
];
const SettingsSection = ({ id, title, desc, children }) => (
  <section id={id} className="scroll-mt-24 space-y-4" data-settings-section>
    <div className="flex items-end justify-between gap-3 border-b border-white/8 pb-2">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
        {desc && <p className="text-[12px] text-ink-soft mt-0.5">{desc}</p>}
      </div>
    </div>
    {children}
  </section>
);

const AdminSettings = () => {
  const toast = useToast();

  // Nilai lama yang dulu cuma tersimpan di browser admin; dipakai sebagai awal sampai data server termuat.
  const loadLocalSettings = () => {
    try { return JSON.parse(localStorage.getItem("talqee_admin_settings") || "{}"); }
    catch { return {}; }
  };

  const [settings, setSettings] = useState(() => ({
    platformName: "Talqeeh",
    tagline:      "Panduan Belajar Al-Azhar dengan AI",
    whatsapp:     "",
    aiPriceMonthly: "",
    aiModelDefault: "",
    aiModelStudy:   "",
    aiModelVision:  "",
    aiModelArabic:  "",
    aiModelGrade:   "",
    aiModelChat:    "",
    aiModelPrompt:  "",
    aiModelTranscribe: "",
    ...loadLocalSettings(),
  }));
  // Kuota bulanan AI per pelanggan; kosong = bawaan server (DEFAULT_MONTHLY_LIMITS).
  const [limits, setLimits] = useState({});
  const tokenMode = useTokenMode();
  // Limit khusus per email: [{ email, daily: { talkhis: 5, … }, noMonthly }] — lihat parseQuotaOverrides di server.
  const [overrides, setOverrides] = useState([]);
  const [newOverrideEmail, setNewOverrideEmail] = useState("");
  // Token AI (api/_lib/tokens.js): paket token, token Paket Imtihan, konversi pembelian lama.
  const [tokens, setTokens] = useState(TOKEN_DEFAULTS);
  // Event penjualan; contoh awal Paket Rombongan: 3 orang Rp 447.000 (Rp 149rb/orang), 5 orang Rp 695.000 (Rp 139rb/orang).
  const [imtihanEvent, setImtihanEvent] = useState({ enabled: false, name: '', price: '', startsAt: '', endsAt: '' });
  const [rombonganEvent, setRombonganEvent] = useState({ enabled: false, name: 'Paket Rombongan', startsAt: '', endsAt: '', sizes: [{ seats: 3, price: 447000 }, { seats: 5, price: 695000 }] });
  const [partnerLinks, setPartnerLinks] = useState([]);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeModels, setActiveModels] = useState(null);
  const payOnline = !!useAppSettings().payOnline;

  useEffect(() => {
    adminMembersAPI('get-settings')
      .then(server => {
        if (!server || typeof server !== 'object') return;
        setSettings(s => ({ ...s, ...server }));
        try { setLimits(JSON.parse(server.aiMonthlyLimits || '{}') || {}); } catch { setLimits({}); }
        try { const o = JSON.parse(server.aiQuotaOverrides || '[]'); setOverrides(Array.isArray(o) ? o : []); } catch { setOverrides([]); }
        try {
          const asal = JSON.parse(server.aiTokens || '{}') || {};
          // Sejak Paket Termin, pengaturan lama ditampilkan sebagai katalog termin (sama dengan yang dipakai server) sampai disimpan ulang.
          const paket = (Array.isArray(asal.packs) && asal.packs.length ? asal.packs : TOKEN_DEFAULTS.packs).map(p => ({ ...(TOKEN_DEFAULTS.packs.find(d => d.id === p.id) || {}), ...p }));
          const isi = asal.skema === 'termin' ? asal : katalogLangsung({ ...asal, packs: paket, grants: { ...TOKEN_DEFAULTS.grants, ...(asal.grants || {}) } });
          const c = terminOn() && asal.skema !== 'termin' ? katalogTermin(isi) : isi;
          setTokens({
            usdRate: c.usdRate || TOKEN_DEFAULTS.usdRate,
            // Paket yang tersimpan sebelum ada nama/bulan/isi ulang dilengkapi dari bawaan (per id).
            packs: (Array.isArray(c.packs) && c.packs.length ? c.packs : TOKEN_DEFAULTS.packs).map(p => ({ ...(TOKEN_DEFAULTS.packs.find(d => d.id === p.id) || { months: 1, refill: 0 }), ...p })),
            addons: (Array.isArray(c.addons) ? c.addons : TOKEN_DEFAULTS.addons).map(p => ({ ...(TOKEN_DEFAULTS.addons.find(d => d.id === p.id) || {}), ...p })),
            freeName: c.freeName || TOKEN_DEFAULTS.freeName,
            grants: { ...TOKEN_DEFAULTS.grants, ...(c.grants || {}) },
            limits: { ...TOKEN_DEFAULTS.limits, ...(c.limits || {}) },
            legacy: { ...TOKEN_DEFAULTS.legacy, ...(c.legacy || {}) },
            rates: { ...TOKEN_DEFAULTS.rates, ...(c.rates || {}) },
            fixed: { ...TOKEN_DEFAULTS.fixed, ...(c.fixed || {}) },
            convert: { ...TOKEN_DEFAULTS.convert, ...(c.convert || {}) },
            ...(c.skema === 'termin' ? { skema: c.skema, termin: c.termin, grantsLama: c.grantsLama } : {}),
          });
        } catch {}
        const ie = parseEventSetting(server.imtihanEvent);
        if (ie) setImtihanEvent({ ...ie, enabled: true });
        const re = parseEventSetting(server.rombonganEvent);
        if (re) setRombonganEvent({ ...re, enabled: true });
        const pl = parseEventSetting(server.partnerLinks);
        if (Array.isArray(pl)) setPartnerLinks(pl);
      })
      .catch(err => toast.push("Gagal memuat settings: " + err.message));
    aiPartnerAdmin('admin-models').then(d => { if (d.ok) setActiveModels(d.data); }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminMembersAPI('save-settings', null, {
        ...settings, aiMonthlyLimits: limits, aiQuotaOverrides: overrides, aiTokens: tokens,
        imtihanEvent: imtihanEvent.enabled ? imtihanEvent : { enabled: false },
        rombonganEvent: rombonganEvent.enabled ? rombonganEvent : { enabled: false },
        partnerLinks,
        affiliateProgram: undefined, // diatur di tab Mitra; jangan ditimpa nilai lama dari tab ini
      });
      localStorage.removeItem("talqee_admin_settings");
      setSaved(true);
      toast.push("Settings tersimpan & langsung berlaku untuk semua pengunjung.");
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast.push("Gagal menyimpan: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const go = (id) => { const el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); setActiveSec(id); } };
  const [activeSec, setActiveSec] = useState('set-token');
  // Tandai bagian yang sedang terlihat saat halaman digulir.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setActiveSec(vis.target.id);
    }, { rootMargin: '-80px 0px -60% 0px' });
    SETTINGS_SECTIONS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  const SECTIONS = SETTINGS_SECTIONS;
  const Section = SettingsSection;

  return (
    <div className="max-w-6xl pb-28" data-admin-settings>
      <h1 className="font-display text-4xl font-semibold text-ink mb-1">Settings</h1>
      <p className="text-ink-muted mb-5">Konfigurasi platform Talqeeh. Pilih bagian di menu untuk langsung ke pengaturannya.</p>

      {/* Jalan pintas untuk tugas yang paling sering */}
      <div className="grid sm:grid-cols-3 gap-3 mb-8" data-settings-shortcuts>
        {[
          ['set-akun', 'Jadikan akun tanpa batas', 'Tambah email, centang "Bebas kuota", isi batas harian 1000'],
          ['set-token-tarif', 'Ubah tarif & batas harian', 'Tarif per fitur (%), harga talkhis, batas token per hari'],
          ['set-model', 'Ganti model AI', 'Kalau hasil kurang bagus atau biaya terlalu besar'],
        ].map(([id, t, d]) => (
          <button key={id} onClick={() => go(id)} className="text-left rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] hover:bg-emerald-500/[0.12] px-4 py-3">
            <div className="text-sm font-semibold text-emerald-200">{t} →</div>
            <div className="text-[11px] text-ink-soft mt-0.5 leading-snug">{d}</div>
          </button>
        ))}
      </div>

      {/* HP: chip bagian yang menempel di atas */}
      <div className="lg:hidden sticky top-14 z-20 -mx-4 px-4 py-2 mb-4 flex gap-2 overflow-x-auto backdrop-blur" style={{ background: 'var(--bg-0, rgba(12,12,12,0.92))' }}>
        {SECTIONS.map(([id, t]) => (
          <button key={id} onClick={() => go(id)} className={`flex-shrink-0 text-xs font-semibold rounded-full px-3 py-1.5 border ${activeSec === id ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' : 'border-white/12 text-ink-muted'}`}>{t}</button>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:items-start">
        {/* Laptop: menu kiri yang menempel */}
        <nav className="hidden lg:block sticky top-24 space-y-1" aria-label="Bagian Settings" data-settings-nav>
          {SECTIONS.map(([id, t, d]) => (
            <button key={id} onClick={() => go(id)} aria-current={activeSec === id ? 'true' : undefined}
              className={`w-full text-left rounded-xl px-3.5 py-2.5 border ${activeSec === id ? 'bg-emerald-500/15 border-emerald-400/40' : 'border-transparent hover:bg-white/[0.04]'}`}>
              <div className={`text-sm font-semibold ${activeSec === id ? 'text-emerald-200' : 'text-ink'}`}>{t}</div>
              <div className="text-[11px] text-ink-soft leading-snug">{d}</div>
            </button>
          ))}
        </nav>

        <div className="space-y-12 min-w-0">
          <Section id="set-token" title="Token & harga" desc="Semua yang menentukan berapa token terpotong dan berapa yang dijual.">
            <div className="flex flex-wrap gap-2" data-token-jumps>
              {[['set-token-tarif', 'Tarif per fitur (%) & harga talkhis'], ['set-token-harian', 'Batas pemakaian harian'], ['set-token-paket', 'Paket & isi ulang'], ['set-token-gratis', 'Token gratis']].map(([id, t]) => (
                <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="text-xs font-semibold rounded-full px-3 py-1.5 border border-white/12 text-ink-muted hover:text-ink hover:border-emerald-400/40">{t} ↓</button>
              ))}
            </div>
        <TokenSettingsCard tokens={tokens} setTokens={setTokens} eventPrice={imtihanEvent.enabled ? Number(imtihanEvent.price) || 0 : 0}/>

          </Section>

          <Section id="set-akun" title="Akun khusus" desc="Akun tim, penguji, atau mitra yang batasnya berbeda dari pengguna biasa.">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3 text-[12px] text-ink-muted leading-relaxed">
              <b className="text-emerald-200">Akun tanpa batas:</b> ketik email login Google → <b>+ Tambah email</b> → centang <b>"Bebas kuota bulanan · tanpa potong token"</b> →
              isi kolom per fitur dengan <b>1000</b> (maksimal) → <b>Simpan</b>. Akun itu tidak dipotong token dan tidak kena batas 25.000 token per hari;
              biayanya ditanggung Talqeeh.
            </div>
        <div className="card-glass p-6 space-y-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Limit khusus per email</div>
            <p className="text-[11px] text-ink-soft leading-relaxed">
              Untuk akun tertentu (misalnya akun admin, penguji, atau mitra): batas harian sendiri per fitur, dan bisa bebas dari kuota
              bulanan. Kolom kosong = batas harian bawaan. Email lain tidak terpengaruh. Klik "Simpan Settings" setelah mengubah.
              {tokenMode && <> <span className="text-emerald-300">Model token: centang "Bebas kuota" = akun ini memakai AI tanpa dipotong token
              (untuk tim/penguji saja, biayanya ditanggung Talqeeh).</span></>}
            </p>
          </div>
          {overrides.map((o, idx) => {
            const setO = (patchO) => setOverrides(list => list.map((x, i) => (i === idx ? { ...x, ...patchO } : x)));
            const setDaily = (k, v) => setO({ daily: (() => { const d = { ...(o.daily || {}) }; if (v === "") delete d[k]; else d[k] = Number(v); return d; })() });
            return (
              <div key={o.email + idx} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                  <div className="font-mono text-sm text-ink break-all">{o.email}</div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
                      <input type="checkbox" checked={!!o.noMonthly} onChange={e => setO({ noMonthly: e.target.checked })} className="accent-emerald-500"/>
                      Bebas kuota bulanan · tanpa potong token
                    </label>
                    <button onClick={() => setOverrides(list => list.filter((_, i) => i !== idx))} className="text-xs text-ink-soft hover:text-rose-500 px-2 py-1">Hapus</button>
                  </div>
                </div>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-2.5">
                  {[
                    ['talkhis', 'Talkhis', 1], ['generate', 'Pembuatan AI', 25], ['analyze', "I'rab", 30], ['chat', 'Tutor', 40], ['prompt', 'Tanya AI', 40],
                    ['create', 'Materi baru', 10], ['grade', 'Nilai tahriri', 20], ['ocr', 'Baca foto', 20], ['transcribe', 'Transkrip', 60],
                    ['live', 'Live Caption', Number(settings.aiLiveDailyLimit) || 180],
                  ].map(([k, label, def]) => (
                    <div key={k}>
                      <label className="text-[10px] text-ink-muted block mb-1">{label} / hari</label>
                      <input inputMode="numeric" value={o.daily?.[k] ?? ""} placeholder={String(def)}
                        onChange={e => setDaily(k, e.target.value.replace(/[^\d]/g, "").slice(0, 4))}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-sm text-ink outline-none font-mono focus:border-emerald-500/45"/>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <form className="flex gap-2" onSubmit={e => {
            e.preventDefault();
            const email = newOverrideEmail.trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.push("Email tidak valid."); return; }
            if (overrides.some(o => o.email === email)) { toast.push("Email ini sudah ada di daftar."); return; }
            setOverrides(list => [...list, { email, daily: {}, noMonthly: false }]);
            setNewOverrideEmail("");
          }}>
            <input value={newOverrideEmail} onChange={e => setNewOverrideEmail(e.target.value)} placeholder="email@gmail.com (email login Google)"
              className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none focus:border-emerald-500/45"/>
            <button className="btn btn-ghost text-sm px-4">+ Tambah email</button>
          </form>
        </div>

          </Section>

          <Section id="set-jual" title="Pembayaran & promo" desc="Tagihan Mayar, event penjualan, dan tautan mitra.">
        <div className="card-glass p-6 space-y-3">
          <div className="flex items-center justify-between gap-3 mb-1">
            <div className="text-xs uppercase tracking-wider text-gold-400">Pembayaran (Mayar API)</div>
            <span className={`text-[11px] px-2 py-0.5 rounded-full border ${payOnline ? "text-emerald-300 border-emerald-500/30 bg-emerald-500/10" : "text-amber-300 border-amber-500/30 bg-amber-500/10"}`}>
              {payOnline ? "API key terpasang" : "API key belum diisi"}
            </span>
          </div>
          <p className="text-[11px] text-ink-soft leading-relaxed">
            Tagihan dibuat otomatis per pembeli — tidak perlu produk di dashboard Mayar. API key diisi di Vercel
            (<span className="font-mono">MAYAR_API_KEY</span>), bukan di sini. Selama belum diisi, tombol bayar diganti arahan hubungi admin.
          </p>
          <div className="flex items-center justify-between text-sm border-t border-white/8 pt-3">
            <span className="text-ink-muted">Harga Library</span>
            <span className="text-ink">{LIBRARY_PRICE} · sekali bayar</span>
          </div>
          {tokenMode ? (
            <div className="flex items-center justify-between text-sm border-t border-white/8 pt-3">
              <span className="text-ink-muted">AI Partner</span>
              <span className="text-ink text-right">dijual sebagai paket token · atur di kartu Token AI</span>
            </div>
          ) : (
          <SettingsField label="Harga AI Partner 30 hari pertama di paket Library + AI (Rp) · perpanjang tetap Rp75.000" value={settings.aiPriceMonthly} mono
            onChange={v => setSettings({...settings, aiPriceMonthly: v.replace(/[^\d]/g, "")})}
            hint="Angka saja, misal 49000. Harga ini yang ditampilkan dan ditagihkan. Kosongkan untuk menutup penjualan AI Partner (akses manual dari tab Langganan & Bayar tetap bisa)."/>
          )}
          <MayarQrisProbe/>
        </div>

        <SalesEventsCard imtihan={imtihanEvent} setImtihan={setImtihanEvent} rombongan={rombonganEvent} setRombongan={setRombonganEvent}/>
        <PartnerLinksCard links={partnerLinks} setLinks={setPartnerLinks}/>

          </Section>

          <Section id="set-model" title="Model AI" desc="Model OpenRouter yang dipakai tiap tugas.">
        <div className="card-glass p-6 space-y-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Model AI per tugas</div>
            <p className="text-[11px] text-ink-soft leading-relaxed">
              Pakai ID model dari <a href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline">openrouter.ai/models</a>.
              Kosongkan untuk memakai bawaan (terlihat di kolom sebagai "Sekarang: …") — bawaannya sudah dipilih supaya
              biaya per pelanggan di bawah harga langganan: Gemini 2.5 Flash untuk tugas yang membaca materi panjang
              (ringkasan, peta konsep, soal, flashcard, kuis, foto), Haiku 4.5 untuk tutor & Tanya AI, Sonnet 5 hanya
              untuk i'rab, harakat, dan penilaian tahriri.
              Tekan <span className="text-ink">Tes</span> sebelum menyimpan; perubahan berlaku ±1 menit setelah disimpan.
              Bandingkan hasilnya di Analitik → Kualitas AI → "Per model".
            </p>
          </div>
          <datalist id="ai-model-suggestions">
            <option value="anthropic/claude-sonnet-5" label="$2 / $10 per 1 jt token — kuat, bawaan tugas berat"/>
            <option value="anthropic/claude-haiku-4.5" label="$1 / $5 — hemat, bagus untuk tugas terstruktur"/>
            <option value="anthropic/claude-sonnet-4.6" label="$3 / $15 — model lama, lebih mahal"/>
            <option value="google/gemini-3.7-flash" label="hemat, bisa gambar & audio (bawaan ringkasan/foto)"/>
            <option value="google/gemini-3.1-flash-lite" label="paling hemat, bisa gambar & audio (bawaan transkrip)"/>
          </datalist>
          {[
            ['aiModelDefault', 'Model utama', 'default', 'Ringkasan, peta konsep, soal tahriri — membaca materi penuh. Bawaan Gemini 2.5 Flash (±8× lebih murah dari Sonnet 5).'],
            ['aiModelPrompt', 'Tanya AI', 'prompt', 'Paling sering dipakai, input pendek — bawaan Haiku 4.5. Ganti ke Sonnet 5 kalau jawabannya kurang akurat.'],
            ['aiModelStudy', 'Flashcard, kuis & mufradat', 'study', 'Tugas terstruktur dari materi — bawaan Gemini 2.5 Flash.'],
            ['aiModelVision', 'Baca foto (OCR)', 'vision', 'Foto materi AI Partner, foto talkhisan & soal. Harus model yang bisa membaca gambar — bawaan Gemini 2.5 Flash.'],
            ['aiModelArabic', "Terjemah & i'rab, harakat", 'arabic', 'Butuh ketelitian nahwu-sharaf paling tinggi — bawaan Sonnet 5 (input pendek, jadi tetap murah).'],
            ['aiModelGrade', 'Penilaian tahriri', 'grade', 'Menilai jawaban esai & mengoreksi bahasa Arab mahasiswa — bawaan Sonnet 5.'],
            ['aiModelChat', 'Tutor & simulasi syafawi', 'chat', 'Jawaban bersandar pada materi yang diunggah — bawaan Haiku 4.5. Ganti ke Sonnet 5 kalau kualitas tutor kurang.'],
            ['aiModelTranscribe', 'Transkrip rekaman kuliah', 'transcribe', "Harus model yang bisa mendengar audio (Gemini). Bawaan google/gemini-3.1-flash-lite; coba google/gemini-3.7-flash kalau transkrip 'ammiyah kurang akurat. Model Gemini 2.5 sudah dihentikan OpenRouter dan otomatis diabaikan. Tes hanya memeriksa ID-nya, bukan kemampuan audio."],
            ['aiModelLiveHear', 'Live Caption — dengar', 'liveHear', 'Mengubah suara duktur jadi teks Arab, ±setiap 5 detik. Harus model audio yang CEPAT (tiap detik terasa) dan tidak mengarang ucapan dari derau kelas.'],
            ['aiModelLiveHearAccurate', 'Live Caption — dengar (mode Akurat)', 'liveHearAccurate', 'Dipakai saat mahasiswa memilih mode "Akurat" untuk kelas ramai. Model audio terkuat; lebih lambat (±4 dtk) dan ±4× biaya tahap dengar. Mode Akurat dihitung 4× jatah.'],
            ['aiModelLiveTranslate', 'Live Caption — terjemah', 'liveTranslate', 'Menerjemahkan teks Arab kuliah ke bahasa Indonesia + istilah + tanda "ditekankan duktur". Dipanggil terus selama merekam, jadi biayanya paling besar: bawaan Gemini 3.1 Flash-Lite (±$0,0064/menit kuliah). google/gemini-3.7-flash sedikit lebih teliti tapi ±2,5× biaya.'],
            ['aiModelLiveTranslateAccurate', 'Live Caption — terjemah (mode Akurat)', 'liveTranslateAccurate', 'Terjemah saat mahasiswa memilih mode "Akurat" (dihitung 4× jatah). Bawaan Gemini 3.7 Flash — lebih teliti untuk nama kitab & \'ammiyah.'],
            ['aiModelLiveTalkhis', 'Live Caption — talkhisan kuliah', 'liveTalkhis', 'Talkhisan dari transkrip satu kuliah (sekali per kuliah, memakai jatah Generate). Bawaan Gemini 3.7 Flash.'],
            ['aiModelTalkhisStrong', 'Talkhis — lengkapi judul yang masih lemah', 'talkhisStrong', 'Dipakai hanya untuk judul yang skornya masih rendah setelah dilengkapi model utama. Bawaan Gemini 3.7 Flash (±3× lebih murah dari Sonnet 5 untuk langkah ini).'],
            ['aiModelIlmi', 'Ilmi Index — peta pembahasan & kutipan', 'ilmi', 'Membaca seluruh muqarrar per beberapa halaman dan menyalin judul & kutipan Arab persis (JSON). Hasilnya dicek ulang ke teks asli di server. Bawaan Gemini 2.5 Flash (±$0,2–0,4 per muqarrar 100 halaman).'],
          ].map(([key, label, task, hint]) => (
            <ModelField key={key} label={label} hint={hint} value={settings[key] || ''}
              active={activeModels?.[task]} onChange={v => setSettings({ ...settings, [key]: v })}/>
          ))}
        </div>

          </Section>

          <Section id="set-umum" title="Umum" desc="Identitas platform dan kontak admin.">
        <div className="card-glass p-6 space-y-3">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Brand</div>
          <SettingsField label="Nama platform" value={settings.platformName}
            onChange={v => setSettings({...settings, platformName: v})}/>
          <SettingsField label="Tagline" value={settings.tagline}
            onChange={v => setSettings({...settings, tagline: v})}/>
        </div>

        <div className="card-glass p-6 space-y-3">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Operasional</div>
          <SettingsField label="WhatsApp Admin" value={settings.whatsapp} mono
            onChange={v => setSettings({...settings, whatsapp: v})}
            hint="Tombol bantuan & 'Hubungi admin' kalau pembayaran belum aktif. Format: 62812xxxx."/>
        </div>

          </Section>

          <Section id="set-kuota" title="Kuota lama" desc="Sistem kuota sebelum model token. Hanya untuk member trial dan akun lama tanpa token.">
        <div className="card-glass p-6 space-y-4">
          <div>
            {tokenMode && (
              <div className="mb-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2 text-[11px] text-amber-200 leading-relaxed">
                Model token sudah berlaku: kuota bulanan dan batas Live Caption di bawah tidak dipakai untuk pembeli token. Masih berlaku hanya
                untuk member bertipe Trial dan akun lama yang belum punya token. Atur pemakaian lewat kartu Token AI di atas.
              </div>
            )}
            <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Kuota AI per 30 hari langganan</div>
            <p className="text-[11px] text-ink-soft leading-relaxed">
              Batas pemakaian tiap pelanggan AI Partner per periode 30 hari langganan (dihitung dari tanggal bayar; akses manual tanpa
              tanggal habis memakai bulan kalender). Menahan biaya dari pemakai paling berat
              supaya tetap sebanding dengan harga langganan. Kosong = bawaan; 0 = fitur ditutup. Batas harian tetap berlaku.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['prompt', 'Tanya AI', 'pesan', 150], ['chat', 'Tutor & syafawi', 'pesan', 150],
              ['generate', 'Pembuatan AI', 'kali', 40], ['create', 'Materi baru', 'materi', 15],
              ['analyze', "I'rab & harakat", 'kali', 150], ['grade', 'Nilai tahriri', 'jawaban', 60],
              ['ocr', 'Baca foto', 'halaman', 60], ['transcribe', 'Transkrip', 'menit', 300],
              ['live', 'Live Caption', 'menit', 480], ['talkhis', 'Talkhis', 'muqarrar', 6],
              ['ilmi', 'Ilmi Index', 'muqarrar', 8],
            ].map(([k, label, unit, def]) => (
              <div key={k}>
                <label className="text-[11px] text-ink-muted block mb-1">{label} <span className="text-ink-soft">({unit})</span></label>
                <input inputMode="numeric" value={limits[k] ?? ""} placeholder={String(def)}
                  onChange={e => { const v = e.target.value.replace(/[^\d]/g, "").slice(0, 4); setLimits(l => { const n = { ...l }; if (v === "") delete n[k]; else n[k] = Number(v); return n; }); }}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none font-mono focus:border-emerald-500/45"/>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-ink-soft">Angka abu-abu = bawaan. Perkiraan biaya per fitur (mengikuti model di atas) ada di Analitik → AI Partner.</p>
          <div className="pt-3 border-t border-white/[0.06]">
            <label className="text-[11px] text-ink-muted block mb-1">Live Caption per hari <span className="text-ink-soft">(menit, per pelanggan)</span></label>
            <div className="flex items-center gap-3">
              <input inputMode="numeric" value={settings.aiLiveDailyLimit ?? ""} placeholder="180"
                onChange={e => { const v = e.target.value.replace(/[^\d]/g, "").slice(0, 4); setSettings(s => ({ ...s, aiLiveDailyLimit: v })); }}
                className="w-28 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none font-mono focus:border-emerald-500/45"/>
              <span className="text-[11px] text-ink-soft leading-snug">Kosong = 180 (3 jam kuliah). 0 = Live Caption ditutup. Jatah ini terpisah dari Transkrip rekaman. Biaya mode Cepat ±$0,0064/menit (±Rp110); mode Akurat dihitung 4× menit. Kuota Live Caption per 30 hari di atas juga berlaku untuk Paket Imtihan.</span>
            </div>
          </div>
        </div>

          </Section>

          <Section id="set-bahaya" title="Danger zone">
        <div className="card-glass p-6 border border-rose-600/20">
          <div className="text-xs uppercase tracking-wider text-rose-600 mb-2">Danger Zone</div>
          <p className="text-sm text-ink-muted mb-3">
            Hapus semua data lokal — member, profil, progress, catatan. Tidak bisa diundo.
          </p>
          <button onClick={() => {
            if (!confirm("Yakin hapus SEMUA data lokal? Ini tidak bisa diundo.")) return;
            const typed = prompt("Ketik 'HAPUS' untuk konfirmasi:");
            if (typed !== "HAPUS") { alert("Dibatalkan."); return; }
            Object.values(typeof STORAGE_KEYS !== "undefined" ? STORAGE_KEYS : {})
              .forEach(k => localStorage.removeItem(k));
            ["talqee_maddah_activity","talqee_guide_overrides","talqee_admin_settings"]
              .forEach(k => localStorage.removeItem(k));
            window.location.reload();
          }} className="btn btn-ghost text-sm text-rose-600 border border-rose-600/30 hover:bg-rose-600/10 px-4 py-2">
            Reset semua data
          </button>
        </div>
          </Section>
        </div>
      </div>

      {/* Tombol simpan selalu terlihat. Lewat portal ke <body>: pembungkus halaman memakai transform (animasi masuk),
          yang membuat position:fixed di dalamnya ikut tergulir. */}
      {createPortal(<div className="fixed bottom-0 inset-x-0 z-30 border-t border-white/10 backdrop-blur" style={{ background: 'var(--bg-0, rgba(12,12,12,0.94))' }} data-settings-savebar>
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-3 flex items-center justify-end gap-4">
          <div className="text-xs text-ink-soft">{saved ? "✓ Tersimpan di server" : "Perubahan baru berlaku setelah disimpan"}</div>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary px-6 py-2.5 text-sm">
            {saving ? "Menyimpan..." : "Simpan Settings"}
          </button>
        </div>
      </div>, document.body)}
    </div>
  );
};

/* ============== ADMIN AI SUBSCRIPTIONS ============== */

const aiPartnerAdmin = async (action, payload = {}) => {
  const res = await fetch(`/api/ai-partner?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
    body: JSON.stringify(payload),
  });
  return res.json();
};

const AdminSubscriptions = () => {
  const toast = useToast();
  const [rows, setRows]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [grantCode, setGrantCode] = useState('');
  const [grantOpen, setGrantOpen] = useState(false);
  const [busy, setBusy]       = useState(false);
  const [payments, setPayments] = useState([]);
  const [checkouts, setCheckouts] = useState({ data: [], missing: false });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, pay, bills] = await Promise.all([aiPartnerAdmin('admin-list'), aiPartnerAdmin('admin-payments'), aiPartnerAdmin('admin-checkouts')]);
      if (data.ok) setRows(data.data);
      else setError(data.error || 'Gagal memuat data');
      if (pay.ok) setPayments(pay.data);
      if (bills.ok) setCheckouts({ data: bills.data, missing: !!bills.missing });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const tokenMode = useTokenMode();
  const handleGrant = async () => {
    if (!grantCode.trim()) return;
    setBusy(true);
    try {
      const data = await aiPartnerAdmin('admin-grant', { member_code: grantCode });
      if (data.ok) { toast.push('Akses AI Partner diberikan.'); setGrantCode(''); fetchData(); }
      else toast.push(data.error || 'Gagal memberi akses');
    } finally { setBusy(false); }
  };

  // Token untuk kode member di kolom yang sama (bonus, ganti rugi, atau akses untuk tim).
  const [tokenAmount, setTokenAmount] = useState('');
  const handleTokens = async () => {
    if (!grantCode.trim() || !tokenAmount) return;
    setBusy(true);
    try {
      const data = await aiPartnerAdmin('admin-tokens', { member_code: grantCode, amount: Number(tokenAmount) });
      if (data.ok) { toast.push(`Token ditambahkan. Saldo sekarang ${Number(data.balance).toLocaleString('id-ID')}.`); setTokenAmount(''); }
      else toast.push(data.error || 'Gagal menambah token');
    } finally { setBusy(false); }
  };

  const handleRevoke = async (row) => {
    if (!confirm(`Cabut akses AI Partner untuk ${row.member_code}?`)) return;
    const data = await aiPartnerAdmin('admin-revoke', { id: row.id });
    if (data.ok) { toast.push('Akses dicabut.'); fetchData(); }
    else toast.push(data.error || 'Gagal mencabut akses');
  };

  const statusColor = (s) => s === 'active' ? 'var(--a-green, #3ecf8e)' : s === 'expired' ? 'var(--a-amber, #ffb84d)' : 'var(--t-3, #888)';

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-4xl font-semibold text-ink mb-1">Langganan & Pembayaran</h1>
          <p className="text-ink-muted">{tokenMode ? 'Token AI member, akses AI lama (sebelum model token), dan riwayat pembayaran Mayar.' : 'Akses AI Partner Belajar (dari webhook Mayar atau manual) dan riwayat pembayaran Mayar.'}</p>
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
          <button onClick={() => setGrantOpen(true)} className="btn btn-primary text-sm px-4 py-2">
            <Icon name="crown" className="w-4 h-4"/> {tokenMode ? 'Beri Library / Token' : 'Beri Bonus'}
          </button>
          <button onClick={fetchData} className="btn btn-ghost text-sm px-4 py-2">
            <Icon name="refresh" className="w-4 h-4"/> Refresh
          </button>
        </div>
      </div>

      <GrantAccessModal open={grantOpen} onClose={() => setGrantOpen(false)} members={[]} onDone={fetchData}/>

      <div className="card-glass p-5 mb-6 flex gap-3 flex-wrap items-end">
        <div className="flex-1 min-w-[220px]">
          <label className="text-xs uppercase tracking-wider text-gold-400 mb-2 block">{tokenMode ? 'Kode member' : 'Beri akses AI Partner manual'}</label>
          <input value={grantCode} onChange={e => setGrantCode(e.target.value)} placeholder="MSR-XXXX-XXXX"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink text-sm outline-none font-mono"/>
        </div>
        {!tokenMode && (
          <button onClick={handleGrant} disabled={busy || !grantCode.trim()} className="btn btn-primary text-sm px-5 py-2.5">
            {busy ? 'Memproses...' : 'Beri Akses'}
          </button>
        )}
        <div className="w-full sm:w-auto flex gap-2 items-end">
          <div>
            <label className="text-xs uppercase tracking-wider text-gold-400 mb-2 block">Tambah token AI</label>
            <input inputMode="numeric" value={tokenAmount} onChange={e => setTokenAmount(e.target.value.replace(/[^\d]/g, '').slice(0, 7))} placeholder="25000"
              className="w-28 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-ink text-sm outline-none font-mono"/>
          </div>
          <button onClick={handleTokens} disabled={busy || !grantCode.trim() || !tokenAmount} className="btn btn-ghost text-sm px-5 py-2.5">Tambah Token</button>
        </div>
      </div>

      {loading ? (
        <div className="text-ink-muted text-sm">Memuat...</div>
      ) : error ? (
        <div className="text-rose-400 text-sm">{error}</div>
      ) : rows.length === 0 ? (
        <div className="text-ink-muted text-sm">Belum ada subscriber.</div>
      ) : (
        <>
        {tokenMode && (
          <p className="text-[11px] text-ink-soft mb-2 leading-relaxed">
            Daftar di bawah = akses AI per masa aktif dari sistem lama (sebelum model token). Saldo & jadwal isi ulang token tiap member
            ada di tab Members; akses AI sekarang mengikuti saldo token, bukan tanggal di tabel ini.
          </p>
        )}
        <div className="card-glass overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-soft text-xs uppercase tracking-wider border-b border-line">
                <th className="px-4 py-3">Member Code</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aktif sampai</th>
                <th className="px-4 py-3">Email/WA (Mayar)</th>
                <th className="px-4 py-3">Event Terakhir</th>
                <th className="px-4 py-3">Update Terakhir</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line/50">
                  <td className="px-4 py-3 font-mono">{r.member_code}</td>
                  <td className="px-4 py-3">
                    <span style={{ color: statusColor(r.status) }} className="font-semibold">{r.status}</span>
                    {r.product_id === 'manual' && <span className="text-[10px] text-ink-soft ml-2">manual</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: r.expires_at && new Date(r.expires_at) < new Date() ? 'var(--a-amber, #ffb84d)' : undefined }}>
                    {r.expires_at ? new Date(r.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : <span className="text-ink-soft">tanpa batas</span>}
                    {r.expires_at && new Date(r.expires_at) < new Date() && <span className="text-[10px] ml-1.5">habis</span>}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{r.mayar_email || r.mayar_mobile || '-'}</td>
                  <td className="px-4 py-3 text-ink-muted">{r.last_event || '-'}</td>
                  <td className="px-4 py-3 text-ink-muted">{r.updated_at ? new Date(r.updated_at).toLocaleString('id-ID') : '-'}</td>
                  <td className="px-4 py-3 text-right">
                    {r.status === 'active' && (
                      <button onClick={() => handleRevoke(r)} className="text-xs text-rose-400 hover:text-rose-300">Cabut</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      <div className="mt-10 mb-3">
        <h2 className="font-display text-2xl font-semibold text-ink mb-1">Tagihan (Mayar API)</h2>
        <p className="text-ink-muted text-sm">100 tagihan terakhir dari halaman Gabung & AI Partner. "Lunas" = akses sudah diaktifkan otomatis.</p>
      </div>
      {checkouts.missing ? (
        <div className="text-amber-300 text-sm">Tabel tagihan belum ada — jalankan migrations/mayar_api.sql di Supabase.</div>
      ) : checkouts.data.length === 0 ? (
        <div className="text-ink-muted text-sm">Belum ada tagihan.</div>
      ) : (
        <div className="card-glass overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-soft text-xs uppercase tracking-wider border-b border-line">
                <th className="px-4 py-3">Dibuat</th>
                <th className="px-4 py-3">Paket</th>
                <th className="px-4 py-3">Pembeli</th>
                <th className="px-4 py-3">Nominal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Kode</th>
              </tr>
            </thead>
            <tbody>
              {checkouts.data.map(c => (
                <tr key={c.id} className="border-b border-line/50">
                  <td className="px-4 py-3 text-ink-muted whitespace-nowrap">{new Date(c.created_at).toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3 text-ink">
                    {c.plan === 'token' ? `Token ${Number(c.tokens || 0).toLocaleString('id-ID')}`
                      : { library: 'Library', library_ai: 'Library + AI', ai: 'AI 30 hari', imtihan: 'Paket Imtihan', rombongan: 'Paket Rombongan', talkhis_1: 'Tambahan talkhis 1', talkhis_3: 'Tambahan talkhis 3', talkhis_bank: 'Beli talkhis' }[c.plan] || c.plan}
                    {c.talkhis_title && <div className="text-[11px] text-ink-muted" data-talkhis-title>{c.talkhis_title}</div>}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    <div className="text-ink">{c.name || '-'}</div>
                    <div className="text-[11px]">{c.email}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">Rp {Number(c.amount).toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-semibold" style={{ color: c.status === 'paid' ? 'var(--a-green, #3ecf8e)' : c.status === 'pending' ? 'var(--a-amber, #ffb84d)' : 'var(--t-3, #888)' }}>
                      {{ paid: 'Lunas', pending: 'Menunggu', expired: 'Kedaluwarsa' }[c.status] || c.status}
                    </span>
                    {c.paid_at && <div className="text-[10px] text-ink-soft">{new Date(c.paid_at).toLocaleString('id-ID')} · {c.paid_via === 'webhook' ? 'webhook' : 'cek status'}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{c.member_code || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-10 mb-3">
        <h2 className="font-display text-2xl font-semibold text-ink mb-1">Riwayat pembayaran Mayar</h2>
        <p className="text-ink-muted text-sm">100 webhook terakhir. Kolom "Diproses" = checkout (tagihan API, lihat tabel di atas), library/ai (produk Mayar lama), error (akan diproses lagi saat Mayar mengirim ulang), atau ignored (produk lain, misalnya Nemsyi).</p>
      </div>
      {payments.length === 0 ? (
        <div className="text-ink-muted text-sm">Belum ada webhook masuk.</div>
      ) : (
        <div className="card-glass overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-soft text-xs uppercase tracking-wider border-b border-line">
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Nominal</th>
                <th className="px-4 py-3">Diproses</th>
                <th className="px-4 py-3">Kode</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p, i) => (
                <tr key={i} className="border-b border-line/50">
                  <td className="px-4 py-3 text-ink-muted whitespace-nowrap">{new Date(p.created_at).toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3 text-ink-muted">{p.event}</td>
                  <td className="px-4 py-3">
                    <div className="text-ink">{p.product_name || '-'}</div>
                    {p.product_id && (
                      <button onClick={() => { navigator.clipboard.writeText(p.product_id); toast.push('Product ID tersalin'); }}
                        className="text-[10px] font-mono text-ink-soft hover:text-ink" title="Salin product ID">{p.product_id}</button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{p.customer_email || '-'}</td>
                  <td className="px-4 py-3 text-ink-muted">{p.amount != null ? `Rp ${Number(p.amount).toLocaleString('id-ID')}` : '-'}</td>
                  <td className="px-4 py-3" style={{ color: ['library', 'ai', 'checkout'].includes(p.handled_as) ? 'var(--a-green, #3ecf8e)' : p.handled_as === 'error' || p.handled_as === 'checkout_amount_mismatch' ? 'var(--a-red, #f87171)' : 'var(--t-3, #888)' }}>{p.handled_as || '-'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.member_code || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* ============== ADMIN BANK SOAL ============== */

/* ── Draf jawaban AI untuk soal approved: buat → periksa & edit → publikasikan ──
   Draf tersimpan di kolom *_draft (tidak terbaca publik). Hanya "Publikasikan" yang membuatnya tampil ke user. */
const REVIEWER_KEY = 'talqeeh_reviewer_name';
const splitSoalBlocks = (text) => {
  const t = String(text || '');
  if (!t.includes('[SOAL_ARAB]')) return t.trim() ? [{ arab: t.trim(), arti: '' }] : [];
  return t.split('[SOAL_ARAB]').slice(1).filter(b => b.trim()).map(b => {
    const [arab, arti] = b.split('[ARTI]');
    return { arab: (arab || '').replace(/\n-{3,}\s*$/, '').trim(), arti: (arti || '').replace(/\n-{3,}\s*$/, '').trim() };
  });
};
const VERIFY_RE = /\[PERLU DIVERIFIKASI/i;
const draftStatusOf = (s) => (s?.draft_status === 'published' || (Array.isArray(s?.jawaban) && s.jawaban.some(Boolean)))
  ? 'published' : (Array.isArray(s?.jawaban_draft) && s.jawaban_draft.some(Boolean)) ? 'draft' : null;

const bankSoalApi = async (action, payload) => {
  try {
    const r = await fetch('/api/admin-bank-soal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
      body: JSON.stringify({ action, ...payload }),
    });
    return await r.json();
  } catch { return { ok: false, error: 'Tidak bisa terhubung ke server.' }; }
};

const BankSoalDraftPanel = ({ soal, onChanged }) => {
  const blocks = React.useMemo(() => splitSoalBlocks(soal.soal), [soal.soal]);
  const pick = (a, b, i) => (Array.isArray(a) && a[i]) || (Array.isArray(b) && b[i]) || '';
  const [jawaban, setJawaban] = useState(() => blocks.map((_, i) => pick(soal.jawaban_draft, soal.jawaban, i)));
  const [penjelasan, setPenjelasan] = useState(() => blocks.map((_, i) => pick(soal.penjelasan_draft, soal.penjelasan, i)));
  const [busy, setBusy] = useState(null);       // 'gen:3' | 'save' | 'publish' | 'unpublish'
  const [msg, setMsg] = useState('');
  const [reviewer, setReviewer] = useState(() => { try { return localStorage.getItem(REVIEWER_KEY) || ''; } catch { return ''; } });
  const [checked, setChecked] = useState(false);
  const [published, setPublished] = useState(draftStatusOf(soal) === 'published');
  const stop = React.useRef(false);

  const flagged = [...jawaban, ...penjelasan].filter(t => VERIFY_RE.test(t)).length;
  const filled = jawaban.filter(t => t.trim()).length;

  const genOne = async (i) => {
    setBusy(`gen:${i}`);
    const d = await bankSoalApi('draft-generate', { soal_id: soal.id, index: i });
    if (!d.ok) { setMsg(d.error || 'Gagal membuat draf'); return false; }
    setJawaban(a => a.map((t, k) => (k === i ? d.jawaban : t)));
    setPenjelasan(a => a.map((t, k) => (k === i ? d.penjelasan : t)));
    return true;
  };
  const genAllEmpty = async () => {
    stop.current = false; setMsg('');
    for (let i = 0; i < blocks.length; i++) {
      if (stop.current) break;
      if (jawaban[i]?.trim()) continue;
      if (!(await genOne(i))) break;
    }
    setBusy(null); onChanged?.();
  };
  const save = async () => {
    setBusy('save'); setMsg('');
    const d = await bankSoalApi('draft-save', { soal_id: soal.id, jawaban, penjelasan });
    setBusy(null); setMsg(d.ok ? 'Draf tersimpan (belum tampil ke user).' : (d.error || 'Gagal menyimpan'));
    if (d.ok) onChanged?.();
  };
  const publish = async () => {
    try { localStorage.setItem(REVIEWER_KEY, reviewer.trim()); } catch {}
    setBusy('publish'); setMsg('');
    const d = await bankSoalApi('draft-publish', { soal_id: soal.id, jawaban, penjelasan, reviewer });
    setBusy(null);
    if (d.ok) { setPublished(true); setMsg(`Terpublikasi — diperiksa oleh ${reviewer.trim()}.`); onChanged?.(); }
    else setMsg(d.error || 'Gagal mempublikasikan');
  };
  const unpublish = async () => {
    if (!confirm('Sembunyikan jawaban dari user? Draf tetap tersimpan.')) return;
    setBusy('unpublish');
    const d = await bankSoalApi('draft-unpublish', { soal_id: soal.id });
    setBusy(null);
    if (d.ok) { setPublished(false); setMsg('Jawaban disembunyikan dari user.'); onChanged?.(); } else setMsg(d.error || 'Gagal');
  };

  const area = 'w-full rounded-xl px-3 py-2 text-sm text-ink outline-none resize-y';
  const areaStyle = { background: 'rgba(var(--fg, 255,255,255),0.04)', border: '1px solid rgba(var(--fg, 255,255,255),0.1)' };

  return (
    <div className="mb-5 rounded-2xl p-4" style={{ background: 'rgba(201,168,106,0.05)', border: '1px solid rgba(201,168,106,0.25)' }}>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
        <div>
          <div className="text-sm font-semibold text-ink">Draf Jawaban AI</div>
          <div className="text-xs text-ink-muted">
            {filled}/{blocks.length} blok terisi · {published ? <span className="text-emerald-300">tampil ke user</span> : 'belum tampil ke user'}
            {soal.reviewed_by && published && <> · diperiksa {soal.reviewed_by}</>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {busy?.startsWith('gen') ? (
            <button onClick={() => { stop.current = true; }} className="btn btn-ghost text-xs px-3 py-1.5">Hentikan</button>
          ) : (
            <button onClick={genAllEmpty} disabled={!!busy || filled === blocks.length} className="btn btn-ghost text-xs px-3 py-1.5">
              ✦ Buat draf AI {filled ? '(blok kosong)' : `(${blocks.length} blok)`}
            </button>
          )}
          <button onClick={save} disabled={!!busy} className="btn btn-ghost text-xs px-3 py-1.5">{busy === 'save' ? 'Menyimpan…' : 'Simpan draf'}</button>
        </div>
      </div>
      <p className="text-[11px] text-ink-soft mb-3">
        Draf AI bisa keliru. Periksa tiap ayat, hadits, nama ulama, dan hapus semua tanda <b>[PERLU DIVERIFIKASI]</b> sebelum publikasi.
      </p>

      <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
        {blocks.map((b, i) => (
          <div key={i} className="rounded-xl p-3" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(var(--fg, 255,255,255),0.06)' }}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-gold-300">Soal {i + 1}</span>
              <div className="flex items-center gap-2">
                {VERIFY_RE.test(jawaban[i] + penjelasan[i]) && <span className="text-[10px] text-amber-300">⚠ perlu diverifikasi</span>}
                <button onClick={async () => { setMsg(''); await genOne(i); setBusy(null); onChanged?.(); }} disabled={!!busy}
                  className="text-[11px] text-emerald-300 hover:text-emerald-200 disabled:opacity-40">
                  {busy === `gen:${i}` ? 'Membuat…' : jawaban[i] ? 'Buat ulang' : 'Buat draf'}
                </button>
              </div>
            </div>
            <div dir="rtl" className="text-[13px] text-ink-muted mb-2 line-clamp-3" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{b.arab}</div>
            <textarea dir="rtl" rows={4} value={jawaban[i]} onChange={e => setJawaban(a => a.map((t, k) => (k === i ? e.target.value : t)))}
              placeholder="الجواب…" className={area} style={{ ...areaStyle, fontFamily: '"Noto Naskh Arabic", serif', fontSize: 15 }}/>
            <textarea rows={3} value={penjelasan[i]} onChange={e => setPenjelasan(a => a.map((t, k) => (k === i ? e.target.value : t)))}
              placeholder="Terjemah + kata kunci + catatan (Bahasa Indonesia)…" className={`${area} mt-2`} style={areaStyle}/>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-white/8 space-y-2">
        <input value={reviewer} onChange={e => setReviewer(e.target.value)} placeholder="Nama pemeriksa (asatidz / senior)"
          className="w-full rounded-xl px-3 py-2 text-sm text-ink outline-none" style={areaStyle}/>
        <label className="flex items-start gap-2 text-xs text-ink-muted">
          <input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} className="mt-0.5"/>
          Saya sudah memeriksa semua jawaban & penjelasan, termasuk ayat, hadits, dan pendapat ulama.
        </label>
        {flagged > 0 && <div className="text-xs text-amber-300">Masih ada {flagged} tanda [PERLU DIVERIFIKASI] — periksa & hapus dulu.</div>}
        <div className="flex gap-2 flex-wrap">
          <button onClick={publish} disabled={!!busy || !checked || !reviewer.trim() || flagged > 0 || !filled}
            className="btn btn-primary text-xs px-4 py-2 disabled:opacity-40">
            {busy === 'publish' ? 'Mempublikasikan…' : published ? 'Perbarui jawaban yang tampil' : 'Publikasikan ke user'}
          </button>
          {published && <button onClick={unpublish} disabled={!!busy} className="btn btn-ghost text-xs px-3 py-2">Sembunyikan dari user</button>}
        </div>
        {msg && <div className="text-xs text-ink">{msg}</div>}
      </div>
    </div>
  );
};

/* ── Review soal pending di luar aplikasi (mis. oleh Claude) ──
   Ekspor: unduh file soal pending TANPA data pengirim, link foto berlaku 24 jam.
   Impor: file keputusan {"decisions":[{id, action: approve|reject|fix|skip, reason, fix:{...}}]} ditampilkan
   sebagai rekomendasi — tidak ada yang jalan sebelum admin mencentang & menekan Terapkan. */
const REVIEW_FIX_KEYS = ['maddah_id', 'maddah_nama', 'fakultas', 'tingkat', 'tahun', 'fashl', 'soal'];
const REVIEW_ACTIONS = { approve: 'Approve', reject: 'Reject', fix: 'Perbaiki info', skip: 'Lewati' };
const REVIEW_ACTION_CLS = {
  approve: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  reject:  'bg-rose-500/15 text-rose-300 border-rose-500/30',
  fix:     'bg-sky-500/15 text-sky-300 border-sky-500/30',
  skip:    'bg-white/5 text-ink-soft border-white/10',
};

const BankSoalReviewPanel = ({ onDone }) => {
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const [rows, setRows] = useState(null);
  const [applying, setApplying] = useState(false);
  const fileRef = useRef(null);

  const [exported, setExported] = useState(null); // { name, url, count, photos } | { error }

  const download = (file) => {
    const a = document.createElement('a');
    a.href = file.url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
  };

  const exportPending = async () => {
    setExporting(true);
    setExported(prev => { if (prev?.url) URL.revokeObjectURL(prev.url); return null; });
    let d;
    try {
      const r = await fetch('/api/admin-bank-soal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
        body: JSON.stringify({ action: 'review-export' }),
        signal: AbortSignal.timeout(60000),
      });
      d = await r.json().catch(() => ({ ok: false, error: `Server membalas ${r.status}` }));
      if (r.status === 401) d = { ok: false, error: 'Sesi admin habis — logout lalu login ulang' };
    } catch (e) {
      d = { ok: false, error: e?.name === 'TimeoutError' ? 'Server terlalu lama (lebih dari 60 detik)' : 'Tidak bisa terhubung ke server' };
    }
    setExporting(false);
    if (!d.ok || !Array.isArray(d.data?.pending)) { setExported({ error: 'Ekspor gagal: ' + (d.error || 'Respons tidak dikenali') }); return; }
    const blob = new Blob([JSON.stringify(d.data, null, 2)], { type: 'application/json' });
    const file = {
      name: `bank-soal-pending-${new Date().toISOString().slice(0, 10)}.json`,
      url: URL.createObjectURL(blob),
      count: d.data.pending.length,
      photos: d.data.pending.filter(x => x.foto).length,
    };
    setExported(file);
    download(file);
  };

  const importDecisions = async (file) => {
    let json;
    try { json = JSON.parse(await file.text()); } catch { toast.push('File bukan JSON yang valid.'); return; }
    const decisions = Array.isArray(json) ? json : json?.decisions;
    if (!Array.isArray(decisions) || !decisions.length) { toast.push('Tidak ada "decisions" di file ini.'); return; }
    // Kalau daftar pending gagal diambil (mis. sesi admin habis), jangan tandai semua soal "tidak ditemukan".
    const list = await bankSoalApi('list', { status_filter: 'pending' });
    if (!list.ok || !Array.isArray(list.data)) {
      const msg = /unauthori/i.test(list.error || '') ? 'Sesi admin habis — logout, login lagi, lalu impor ulang file-nya.' : (list.error || 'Gagal mengambil daftar soal pending.');
      setRows(null); setExported({ error: 'Impor gagal: ' + msg }); toast.push('Impor gagal: ' + msg);
      return;
    }
    setExported(prev => (prev?.error ? null : prev));
    const byId = Object.fromEntries(list.data.map(x => [x.id, x]));
    const seen = new Set();
    const unique = decisions.filter(dec => dec?.id && !seen.has(dec.id) && seen.add(dec.id));
    const out = unique.slice(0, 300).map(dec => {
      const soal = byId[dec?.id] || null;
      const action = REVIEW_ACTIONS[dec?.action] ? dec.action : 'skip';
      const fix = Object.fromEntries(Object.entries(dec?.fix || {}).filter(([k, v]) => REVIEW_FIX_KEYS.includes(k) && v != null && String(v).trim() !== '').map(([k, v]) => [k, String(v)]));
      const needsText = action === 'approve' && !(fix.soal || soal?.soal || '').trim();
      return {
        id: dec?.id, soal, action, fix, reason: String(dec?.reason || '').slice(0, 500),
        checked: !!soal && action !== 'skip' && !needsText,
        problem: !soal ? 'Tidak ditemukan / bukan pending lagi' : needsText ? 'Teks soal kosong — parse foto dulu di Admin' : null,
        result: null,
      };
    });
    setRows(out);
  };

  const update = (i, patch) => setRows(r => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const chosen = (rows || []).filter(r => r.checked && !r.problem);
  const rejects = chosen.filter(r => r.action === 'reject').length;

  const apply = async () => {
    if (!chosen.length || applying) return;
    const msg = `Terapkan ${chosen.length} keputusan?` + (rejects ? `\n\n${rejects} soal akan di-REJECT dan pengirimnya otomatis menerima WhatsApp berisi alasannya.` : '');
    if (!confirm(msg)) return;
    setApplying(true);
    const post = (payload) => fetch('/api/bank-soal?action=approve', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() }, body: JSON.stringify(payload),
    }).then(r => r.json()).catch(() => ({ ok: false, error: 'Tidak bisa terhubung' }));
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.checked || r.problem) continue;
      let res = { ok: true };
      if (Object.keys(r.fix).length && (r.action === 'fix' || r.action === 'approve')) {
        res = await bankSoalApi('update-info', { soal_id: r.id, ...r.fix });
      }
      if (res.ok && r.action === 'approve') res = await post({ soal_id: r.id, action: 'approve', reward_type: null, soal_teks: r.fix.soal || r.soal.soal });
      if (res.ok && r.action === 'reject') {
        if (!r.reason.trim()) res = { ok: false, error: 'Alasan reject kosong' };
        else res = await post({ soal_id: r.id, action: 'reject', reject_reason: r.reason.trim() });
      }
      update(i, { result: res.ok ? 'ok' : (res.error || 'gagal'), checked: !res.ok });
    }
    setApplying(false);
    toast.push('Keputusan diterapkan. Cek kolom hasil di tabel.');
    onDone && onDone();
  };

  return (
    <div className="card-glass p-4 mb-5">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex-1 min-w-[220px]">
          <div className="text-sm text-ink font-medium">Review soal pending dengan Claude</div>
          <div className="text-[11px] text-ink-soft">Ekspor (tanpa nama/WA pengirim, link foto 24 jam) → kirim ke Claude → impor file keputusannya.</div>
        </div>
        <button onClick={exportPending} disabled={exporting} className="btn btn-ghost text-xs px-3 py-2">
          {exporting ? 'Mengekspor…' : 'Ekspor pending untuk review'}
        </button>
        <button onClick={() => fileRef.current?.click()} className="btn btn-primary text-xs px-3 py-2">Impor hasil review</button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importDecisions(f); }}/>
      </div>

      {exported && (exported.error ? (
        <div className="mt-3 text-xs text-rose-400">{exported.error}</div>
      ) : (
        <div className="mt-3 flex items-center gap-2 flex-wrap text-xs">
          <span className="text-emerald-300">✓ {exported.count} soal diekspor ({exported.photos} dengan foto) → <span className="font-mono">{exported.name}</span> di folder Download.</span>
          <button onClick={() => download(exported)} className="text-ink-soft hover:text-ink underline">Unduh lagi</button>
          <span className="text-ink-soft">Kirim file ini ke Claude hari ini (link foto berlaku 24 jam).</span>
        </div>
      ))}

      {rows && (
        <div className="mt-4">
          <div className="flex items-center gap-3 flex-wrap mb-2 text-xs">
            <span className="text-ink">{rows.length} rekomendasi · <span className="text-emerald-300">{chosen.length} dipilih</span></span>
            {rejects > 0 && <span className="text-amber-300">⚠️ Reject mengirim WhatsApp berisi alasan ke pengirim — periksa kalimatnya.</span>}
            <button onClick={() => setRows(null)} className="ms-auto text-ink-soft hover:text-ink">Tutup</button>
          </div>
          <div className="max-h-[520px] overflow-auto rounded-xl border border-white/8">
            <table className="w-full text-xs">
              <thead><tr className="text-left text-ink-soft uppercase tracking-wider border-b border-white/8">
                <th className="p-2 w-8"></th><th className="p-2">Soal</th><th className="p-2">Rekomendasi</th><th className="p-2">Alasan / perbaikan</th><th className="p-2">Hasil</th>
              </tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id || i} className="border-b border-white/5 align-top">
                    <td className="p-2"><input type="checkbox" className="accent-emerald-500" checked={r.checked} disabled={!!r.problem || r.result === 'ok'}
                      onChange={e => update(i, { checked: e.target.checked })}/></td>
                    <td className="p-2 min-w-[180px]">
                      <div className="text-ink">{r.soal ? r.soal.maddah_nama : '—'}</div>
                      <div className="text-ink-soft">{r.soal ? `tkt ${r.soal.tingkat || '?'} · ${r.soal.tahun} · ${r.soal.fashl}` : ''} <span className="font-mono">{String(r.id || '').slice(0, 8)}</span></div>
                      {r.problem && <div className="text-rose-400 mt-0.5">{r.problem}</div>}
                    </td>
                    <td className="p-2">
                      <select value={r.action} onChange={e => update(i, { action: e.target.value })} disabled={r.result === 'ok'}
                        className={`rounded-lg border px-2 py-1 bg-transparent ${REVIEW_ACTION_CLS[r.action]}`}>
                        {Object.entries(REVIEW_ACTIONS).map(([k, v]) => <option key={k} value={k} className="bg-[#161616] text-ink">{v}</option>)}
                      </select>
                    </td>
                    <td className="p-2 min-w-[260px]">
                      {r.action === 'reject' ? (
                        <textarea value={r.reason} onChange={e => update(i, { reason: e.target.value })} rows={2}
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-ink" placeholder="Alasan (dikirim ke pengirim via WA)"/>
                      ) : <div className="text-ink-muted">{r.reason || '—'}</div>}
                      {Object.keys(r.fix).length > 0 && (
                        <div className="text-sky-300 mt-1">Perbaikan: {[...Object.entries(r.fix).filter(([k]) => k !== 'soal').map(([k, v]) => `${k}=${v}`), ...(r.fix.soal ? ['teks soal diisi'] : [])].join(' · ')}</div>
                      )}
                    </td>
                    <td className="p-2">{r.result === 'ok' ? <span className="text-emerald-300">✓</span> : r.result ? <span className="text-rose-400">{r.result}</span> : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end mt-3">
            <button onClick={apply} disabled={!chosen.length || applying} className="btn btn-primary text-sm px-5 py-2">
              {applying ? 'Menerapkan…' : `Terapkan ${chosen.length} keputusan`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const AdminBankSoal = () => {
  const [soals, setSoals]       = useState([]);
  const [stats, setStats]       = useState({ pending: 0, approved: 0, rejected: 0 });
  const [filter, setFilter]     = useState('all');
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(null);
  const [soalTeks, setSoalTeks] = useState('');
  const [tahunDariSoal, setTahunDariSoal] = useState(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [parsing, setParsing]   = useState(false);
  const [acting, setActing]     = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject]     = useState(false);
  const [reward, setReward]     = useState('');
  const [showEdit, setShowEdit]   = useState(false);
  const [editForm, setEditForm]   = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [savedEdit, setSavedEdit]   = useState(false);
  const [statusSoal, setStatusSoal] = useState(null);

  const fetchData = useCallback(async (statusFilter) => {
    setLoading(true);
    try {
      const [listRes, statsRes] = await Promise.all([
        fetch('/api/admin-bank-soal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
          body: JSON.stringify({ action: 'list', status_filter: statusFilter })
        }),
        fetch('/api/admin-bank-soal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
          body: JSON.stringify({ action: 'stats' })
        })
      ]);
      const listData  = await listRes.json();
      const statsData = await statsRes.json();
      if (listData.ok)  setSoals(listData.data);
      if (statsData.ok) setStats(statsData.stats);
    } catch (e) {
      console.error('[AdminBankSoal] fetchData error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData('all'); }, [fetchData]);

  const handleFilterChange = (f) => { setFilter(f); fetchData(f); };

  const [signedUrl, setSignedUrl] = React.useState(null);
  const [loadingFoto, setLoadingFoto] = React.useState(false);

  const openModal = (soal) => {
    setSelected(soal);
    setSoalTeks(soal.soal || '');
    setTahunDariSoal(null);
    setRejectReason('');
    setShowReject(false);
    setReward('');
    setSignedUrl(null);
    setShowEdit(false);
    setEditForm({
      maddah_id: soal.maddah_id || '', maddah_nama: soal.maddah_nama || '', tahun: soal.tahun || '',
      fashl: soal.fashl || 'tsani', fakultas: soal.fakultas || '', tingkat: String(soal.tingkat || ''), soal: soal.soal || '',
    });
  };

  React.useEffect(() => {
    if (!selected) return;
    setStatusSoal(null);
    fetch('/api/config')
      .then(r => r.json())
      .then(({ supabaseUrl, supabaseAnonKey }) =>
        fetch(
          `${supabaseUrl}/rest/v1/bank_soal?status=eq.approved&maddah_nama=eq.${encodeURIComponent(selected.maddah_nama)}&tahun=eq.${encodeURIComponent(selected.tahun)}&fashl=eq.${encodeURIComponent(selected.fashl)}&id=neq.${selected.id}&select=id&limit=1`,
          { headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` } }
        )
      )
      .then(r => r.json())
      .then(data => {
        setStatusSoal(Array.isArray(data) && data.length > 0 ? 'ada' : 'belum');
      })
      .catch(() => setStatusSoal(null));
  }, [selected?.id]);

  React.useEffect(() => {
    if (!selected?.foto_url || selected?.foto_deleted) return;
    setSignedUrl(null);
    setLoadingFoto(true);
    fetch('/api/bank-soal?action=foto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
      body: JSON.stringify({ foto_url: selected.foto_url })
    })
      .then(r => r.json())
      .then(data => { if (data.ok) setSignedUrl(data.signedUrl); })
      .catch(() => {})
      .finally(() => setLoadingFoto(false));
  }, [selected?.id]);

  const handleParse = async () => {
    if (!selected?.foto_url || selected?.foto_deleted) return;
    setParsing(true);
    try {
      const res = await fetch('/api/parse?action=soal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
        body: JSON.stringify({ soal_id: selected.id, foto_url: selected.foto_url })
      });
      const data = await res.json();
      if (data.ok) {
        setSoalTeks(data.teks);
        if (data.tahun_dari_soal) setTahunDariSoal(data.tahun_dari_soal);
      } else alert('Parse gagal: ' + data.error);
    } catch (e) { alert('Error: ' + e.message); }
    finally { setParsing(false); }
  };

  const handleApprove = async () => {
    setActing(true);
    try {
      const res = await fetch('/api/bank-soal?action=approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
        body: JSON.stringify({ soal_id: selected.id, action: 'approve', reward_type: reward || null, soal_teks: soalTeks })
      });
      const data = await res.json();
      if (data.ok) { setSelected(null); fetchData(filter); }
      else alert('Approve gagal: ' + data.error);
    } catch (e) { alert('Error: ' + e.message); }
    finally { setActing(false); }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) { alert('Isi alasan penolakan terlebih dahulu'); return; }
    setActing(true);
    try {
      const res = await fetch('/api/bank-soal?action=approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
        body: JSON.stringify({ soal_id: selected.id, action: 'reject', reject_reason: rejectReason })
      });
      const data = await res.json();
      if (data.ok) { setSelected(null); fetchData(filter); }
      else alert('Reject gagal: ' + data.error);
    } catch (e) { alert('Error: ' + e.message); }
    finally { setActing(false); }
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    try {
      const payload = {
        soal_id: selected.id,
        maddah_id: editForm.maddah_id, maddah_nama: editForm.maddah_nama,
        fakultas: editForm.fakultas, tingkat: editForm.tingkat,
        tahun: editForm.tahun, fashl: editForm.fashl,
      };
      // Soal pending diedit lewat kolom teks di bawah (ikut terkirim saat Approve).
      if (selected.status === 'approved' && editForm.soal !== (selected.soal || '')) payload.soal = editForm.soal;
      const d = await bankSoalApi('update-info', payload);
      if (d.ok) {
        setSelected(d.soal);
        if (payload.soal) setSoalTeks(d.soal.soal || '');
        setSavedEdit(true);
        setTimeout(() => setSavedEdit(false), 2500);
        fetchData(filter);
      } else {
        alert('Gagal edit: ' + (d.error || 'unknown'));
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const editMaddahOptions = React.useMemo(() => {
    const all = typeof MADDAHS !== 'undefined' ? MADDAHS : [];
    const fak = editForm.fakultas;
    return (fak ? all.filter(m => (m.fakultas || []).includes(fak)) : all)
      .slice().sort((x, y) => x.name.localeCompare(y.name));
  }, [editForm.fakultas]);
  const editTingkatHint = React.useMemo(() => {
    const m = editForm.maddah_id && typeof getMaddahById !== 'undefined' ? getMaddahById(editForm.maddah_id) : null;
    const list = (m?.tingkat || []).filter(t => /^[1-5]$/.test(t));
    if (!m || !list.length || !editForm.tingkat || list.includes(editForm.tingkat)) return '';
    return `Di katalog, ${m.name} tercatat di tingkat ${list.join(', ')}.`;
  }, [editForm.maddah_id, editForm.tingkat]);

  const STATUS_BADGE = {
    pending:  'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-display text-xl font-semibold text-ink mb-1">Bank Soal Imtihan</h2>
        <p className="text-sm text-ink-muted">Review, parse dengan AI, approve/reject soal dari kontributor.</p>
      </div>

      <BankSoalReviewPanel onDone={() => fetchData(filter)}/>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Pending', val: stats.pending, cls: 'text-yellow-300' },
          { label: 'Approved', val: stats.approved, cls: 'text-emerald-300' },
          { label: 'Rejected', val: stats.rejected, cls: 'text-rose-300' },
        ].map(s => (
          <div key={s.label} className="card-glass p-4 text-center">
            <div className={`text-3xl font-bold ${s.cls}`}>{s.val}</div>
            <div className="text-xs text-ink-muted mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {[
          { key: 'all', label: 'Semua' },
          { key: 'pending', label: 'Pending' },
          { key: 'approved', label: 'Approved' },
          { key: 'rejected', label: 'Rejected' },
        ].map(f => (
          <button key={f.key} onClick={() => handleFilterChange(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${filter === f.key ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30' : 'text-ink-muted border-white/10 hover:bg-white/5'}`}>
            {f.label}
          </button>
        ))}
        <button onClick={() => fetchData(filter)} className="px-3 py-1.5 rounded-lg text-xs border border-white/10 text-ink-muted hover:bg-white/5 ml-auto">
          ↻ Refresh
        </button>
      </div>


      {/* Tabel */}
      {loading ? (
        <div className="text-center py-16 text-ink-muted text-sm">Memuat data...</div>
      ) : soals.length === 0 ? (
        <div className="text-center py-16 text-ink-muted text-sm">Tidak ada data{filter !== 'all' ? ` dengan status ${filter}` : ''}</div>
      ) : (
        <div className="card-glass overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-white/8">
                {['Nama / WA', 'Fakultas', 'Maddah', 'Tahun', 'Fashl', 'Status', 'Tanggal', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs text-ink-muted font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {soals.map(s => (
                <tr key={s.id} className="border-b border-white/5 hover:bg-white/3 cursor-pointer" onClick={() => openModal(s)}>
                  <td className="px-4 py-3">
                    <div className="text-ink font-medium text-xs">{s.submitter_name}</div>
                    <div className="text-ink-muted text-xs">{s.submitter_wa}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-muted text-xs">
                    {(() => {
                      const faculties = typeof FACULTIES !== 'undefined' ? FACULTIES : [];
                      const found = faculties.find(f => f.id === s.fakultas);
                      return found ? found.label : (s.fakultas || '-');
                    })()}
                  </td>
                  <td className="px-4 py-3 text-ink-muted text-xs max-w-[140px] truncate">{s.maddah_nama}</td>
                  <td className="px-4 py-3 text-ink-muted text-xs">{s.tahun}</td>
                  <td className="px-4 py-3 text-ink-muted text-xs">{s.fashl}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_BADGE[s.status] || ''}`}>
                      {s.status}
                    </span>
                    {s.status === 'approved' && (() => {
                      const d = draftStatusOf(s);
                      return <div className={`text-[10px] mt-1 ${d === 'published' ? 'text-emerald-300' : d === 'draft' ? 'text-amber-300' : 'text-ink-soft'}`}>
                        {d === 'published' ? 'Jawaban terbit' : d === 'draft' ? 'Draf jawaban' : 'Belum ada jawaban'}
                      </div>;
                    })()}
                  </td>
                  <td className="px-4 py-3 text-ink-muted text-xs">{s.created_at?.slice(0,10)}</td>
                  <td className="px-4 py-3" style={{ whiteSpace: 'nowrap' }}>
                    <span className="text-xs text-emerald-400 hover:text-emerald-200">Detail →</span>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        if (!confirm(`Hapus submission dari ${s.submitter_name}?`)) return;
                        const res = await fetch('/api/bank-soal?action=delete', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
                          body: JSON.stringify({ soal_id: s.id })
                        });
                        const data = await res.json();
                        if (data.ok) fetchData(filter);
                        else alert('Gagal: ' + data.error);
                      }}
                      style={{
                        padding: '4px 10px', borderRadius: 6,
                        border: '1px solid rgba(255,80,80,0.2)',
                        background: 'rgba(255,80,80,0.06)',
                        color: 'var(--a-red, #ff8080)', fontSize: 11,
                        cursor: 'pointer', marginLeft: 8,
                      }}
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal detail */}
      {selected && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-start justify-center p-4 overflow-y-auto"
          onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className="w-full max-w-2xl mt-8 mb-8 rounded-2xl border border-white/10 bg-[#111] overflow-hidden shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
              <div>
                <h3 className="font-display text-base font-semibold text-ink">Detail Submission</h3>
                <p className="text-xs text-ink-muted">{selected.maddah_nama} · {selected.tahun} · {selected.fashl}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  onClick={() => setShowEdit(e => !e)}
                  style={{
                    padding: '5px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700,
                    border: '1px solid rgba(var(--fg, 255,255,255),0.15)',
                    background: showEdit ? 'rgba(62,207,142,0.15)' : 'rgba(var(--fg, 255,255,255),0.05)',
                    color: showEdit ? 'var(--a-green, #3ecf8e)' : 'var(--t-3, #aaa)', cursor: 'pointer',
                  }}>
                  ✏️ Edit Info
                </button>
                <button onClick={() => setSelected(null)} className="text-ink-muted hover:text-ink text-2xl leading-none">×</button>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Panel Edit Info */}
              {showEdit && (
                <div style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: 'rgba(62,207,142,0.05)',
                  border: '1px solid rgba(62,207,142,0.2)',
                  marginBottom: 4,
                }}>
                  <div style={{ fontSize: 11, color: 'var(--a-green, #3ecf8e)', fontWeight: 700, marginBottom: 12, letterSpacing: 0.5 }}>
                    EDIT INFO SOAL
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ fontSize: 10, color: 'var(--t-3, #888)', fontWeight: 600, display: 'block', marginBottom: 4 }}>MADDAH</label>
                      <select
                        value={editForm.maddah_id || ''}
                        onChange={e => {
                          const m = (typeof getMaddahById !== 'undefined' && getMaddahById(e.target.value)) || null;
                          setEditForm(f => ({ ...f, maddah_id: e.target.value, maddah_nama: m ? m.name : f.maddah_nama }));
                        }}
                        style={{
                          width: '100%', padding: '7px 10px', borderRadius: 7,
                          border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: 'var(--bg-3, #1a1a1a)', color: 'var(--t-1, #fff)',
                          fontSize: 13, boxSizing: 'border-box',
                        }}
                      >
                        {!editMaddahOptions.some(m => m.id === editForm.maddah_id) && (
                          <option value={editForm.maddah_id || ''}>{editForm.maddah_nama || '-- Pilih Maddah --'}</option>
                        )}
                        {editMaddahOptions.map(m => (
                          <option key={m.id} value={m.id}>{m.name}{m.nameArabic ? ` — ${m.nameArabic}` : ''}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 10, color: 'var(--t-3, #888)', fontWeight: 600, display: 'block', marginBottom: 4 }}>TAHUN</label>
                      <input
                        value={editForm.tahun || ''}
                        onChange={e => setEditForm(f => ({ ...f, tahun: e.target.value }))}
                        placeholder="2025/2026"
                        style={{
                          width: '100%', padding: '7px 10px', borderRadius: 7,
                          border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: 'rgba(var(--fg, 255,255,255),0.05)', color: 'var(--t-1, #fff)',
                          fontSize: 13, boxSizing: 'border-box',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 10, color: 'var(--t-3, #888)', fontWeight: 600, display: 'block', marginBottom: 4 }}>FASHL</label>
                      <select
                        value={editForm.fashl || 'tsani'}
                        onChange={e => setEditForm(f => ({ ...f, fashl: e.target.value }))}
                        style={{
                          width: '100%', padding: '7px 10px', borderRadius: 7,
                          border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: 'var(--bg-3, #1a1a1a)', color: 'var(--t-1, #fff)',
                          fontSize: 13, boxSizing: 'border-box',
                        }}
                      >
                        <option value="awwal">Fashl Awwal</option>
                        <option value="tsani">Fashl Tsani</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 10, color: 'var(--t-3, #888)', fontWeight: 600, display: 'block', marginBottom: 4 }}>FAKULTAS</label>
                      <select
                        value={editForm.fakultas || ''}
                        onChange={e => setEditForm(f => ({ ...f, fakultas: e.target.value }))}
                        style={{
                          width: '100%', padding: '7px 10px', borderRadius: 7,
                          border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: 'var(--bg-3, #1a1a1a)', color: 'var(--t-1, #fff)',
                          fontSize: 13, boxSizing: 'border-box',
                        }}
                      >
                        <option value="">-- Pilih Fakultas --</option>
                        {(typeof FACULTIES !== 'undefined' ? FACULTIES.filter(f => !f.isMahad) : []).map(f => (
                          <option key={f.id} value={f.id}>{f.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 10, color: 'var(--t-3, #888)', fontWeight: 600, display: 'block', marginBottom: 4 }}>TINGKAT</label>
                      <select
                        value={editForm.tingkat || ''}
                        onChange={e => setEditForm(f => ({ ...f, tingkat: e.target.value }))}
                        style={{
                          width: '100%', padding: '7px 10px', borderRadius: 7,
                          border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: 'var(--bg-3, #1a1a1a)', color: 'var(--t-1, #fff)',
                          fontSize: 13, boxSizing: 'border-box',
                        }}
                      >
                        <option value="">-- Pilih Tingkat --</option>
                        {['1', '2', '3', '4', '5'].map(t => <option key={t} value={t}>Tingkat {t}</option>)}
                      </select>
                      {editTingkatHint && (
                        <div style={{ fontSize: 10, color: 'var(--a-gold, #e0b85c)', marginTop: 4 }}>{editTingkatHint}</div>
                      )}
                    </div>
                  </div>
                  {selected.status === 'approved' && (
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 10, color: 'var(--t-3, #888)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        TEKS SOAL <span style={{ fontWeight: 400 }}>(untuk koreksi salah ketik / OCR)</span>
                      </label>
                      <textarea
                        value={editForm.soal || ''}
                        onChange={e => setEditForm(f => ({ ...f, soal: e.target.value }))}
                        rows={8} dir="auto"
                        style={{
                          width: '100%', padding: '8px 10px', borderRadius: 7,
                          border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: 'rgba(var(--fg, 255,255,255),0.05)', color: 'var(--t-1, #fff)',
                          fontSize: 12, fontFamily: 'monospace', boxSizing: 'border-box', resize: 'vertical',
                        }}
                      />
                    </div>
                  )}
                  <button
                    onClick={handleSaveEdit}
                    disabled={savingEdit}
                    style={{
                      width: '100%', padding: '9px', borderRadius: 8,
                      border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                      background: savedEdit ? 'rgba(62,207,142,0.2)' : '#3ecf8e',
                      color: savedEdit ? 'var(--a-green, #3ecf8e)' : '#000',
                      opacity: savingEdit ? 0.6 : 1,
                    }}
                  >
                    {savingEdit ? 'Menyimpan...' : savedEdit ? '✅ Tersimpan' : '💾 Simpan Perubahan'}
                  </button>
                </div>
              )}

              {/* Info grid */}
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  {[
                    ['Nama', selected.submitter_name],
                    ['WhatsApp', selected.submitter_wa],
                    ['Fakultas', selected.fakultas],
                    ['Tingkat', selected.tingkat || '-'],
                    ['Tahun', selected.tahun],
                    ['Fashl', selected.fashl],
                  ].map(([k, v]) => (
                    <tr key={k} style={{ borderBottom: '1px solid rgba(var(--fg, 255,255,255),0.05)' }}>
                      <td style={{ color: 'var(--t-3, #888)', fontSize: 13, padding: '8px 0', width: 120 }}>{k}</td>
                      <td style={{ fontSize: 13, fontWeight: 600, color: 'var(--t-1, #fff)', paddingBottom: 8, paddingTop: 8 }}>{v}</td>
                    </tr>
                  ))}
                  {/* Baris Status + AI Parsed */}
                  <tr style={{ borderBottom: '1px solid rgba(var(--fg, 255,255,255),0.05)' }}>
                    <td style={{ color: 'var(--t-3, #888)', fontSize: 13, padding: '8px 0', width: 120 }}>Status</td>
                    <td style={{ fontSize: 13, fontWeight: 600, color: 'var(--t-1, #fff)', paddingBottom: 8, paddingTop: 8 }}>
                      <span style={{
                        padding: '3px 10px', borderRadius: 99, fontSize: 12,
                        background: selected.status === 'approved'
                          ? 'rgba(62,207,142,0.15)' : selected.status === 'rejected'
                          ? 'rgba(248,113,113,0.12)' : 'rgba(var(--fg, 255,255,255),0.08)',
                        color: selected.status === 'approved' ? 'var(--a-green, #3ecf8e)'
                          : selected.status === 'rejected' ? 'var(--a-red, #f87171)' : 'var(--t-3, #aaa)',
                      }}>
                        {selected.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--t-3, #888)', fontSize: 13, padding: '8px 0', width: 120 }}>AI Parsed</td>
                    <td style={{ fontSize: 13, fontWeight: 600, color: 'var(--t-1, #fff)' }}>
                      {selected.ai_parsed ? 'Sudah' : 'Belum'}
                    </td>
                  </tr>
                  {/* Baris Bank Soal */}
                  <tr>
                    <td style={{ color: 'var(--t-3, #888)', fontSize: 13, padding: '8px 0' }}>Bank Soal</td>
                    <td colSpan={3} style={{ paddingTop: 8, paddingBottom: 8 }}>
                      {statusSoal === null ? (
                        <span style={{ fontSize: 12, color: 'var(--t-4, #555)' }}>Mengecek...</span>
                      ) : statusSoal === 'ada' ? (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          fontSize: 12, fontWeight: 700,
                          padding: '4px 12px', borderRadius: 99,
                          background: 'rgba(251,191,36,0.1)',
                          border: '1px solid rgba(251,191,36,0.3)',
                          color: 'var(--a-amber, #fbbf24)',
                        }}>
                          ⚠️ Sudah ada soal ini — kemungkinan duplikat
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          fontSize: 12, fontWeight: 700,
                          padding: '4px 12px', borderRadius: 99,
                          background: 'rgba(62,207,142,0.1)',
                          border: '1px solid rgba(62,207,142,0.25)',
                          color: 'var(--a-green, #3ecf8e)',
                        }}>
                          ✦ Belum ada — soal baru!
                        </span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Foto */}
              <div>
                <div className="text-xs text-ink-muted mb-2 font-medium uppercase tracking-wide">Foto Soal</div>
                {selected.foto_deleted ? (
                  <div style={{ padding: '12px', background: 'rgba(var(--fg, 255,255,255),0.03)', borderRadius: 8, color: 'var(--t-3, #888)', fontSize: 13, textAlign: 'center' }}>
                    🗑️ Foto sudah dihapus setelah di-parse
                  </div>
                ) : loadingFoto ? (
                  <div style={{ padding: '12px', color: 'var(--t-3, #888)', fontSize: 13, textAlign: 'center' }}>
                    Memuat foto...
                  </div>
                ) : signedUrl ? (
                  <img
                    src={signedUrl}
                    alt="Foto soal"
                    style={{ width: '100%', borderRadius: 8, maxHeight: 400, objectFit: 'contain', background: 'var(--bg-3, #1a1a1a)' }}
                  />
                ) : (
                  <div style={{ padding: '12px', color: 'var(--t-3, #888)', fontSize: 13, textAlign: 'center' }}>
                    Foto tidak tersedia
                  </div>
                )}
              </div>

              {/* Parse AI button */}
              {selected.foto_url && !selected.foto_deleted && selected.status === 'pending' && (
                <button onClick={handleParse} disabled={parsing}
                  className="w-full py-2.5 rounded-xl text-sm border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50 transition font-medium">
                  {parsing ? '⏳ AI sedang membaca foto...' : '🤖 Parse Teks dengan AI'}
                </button>
              )}

              {/* Info tahun dari kertas soal */}
              {tahunDariSoal && (
                <div style={{
                  marginBottom: 10, padding: '8px 12px',
                  background: tahunDariSoal === selected.tahun
                    ? 'rgba(62,207,142,0.08)'
                    : 'rgba(255,200,50,0.08)',
                  border: `1px solid ${tahunDariSoal === selected.tahun
                    ? 'rgba(62,207,142,0.25)'
                    : 'rgba(255,200,50,0.3)'}`,
                  borderRadius: 8, fontSize: 12,
                }}>
                  {tahunDariSoal === selected.tahun ? (
                    <span style={{ color: 'var(--a-green, #3ecf8e)' }}>
                      ✅ Tahun di kertas soal: <strong>{tahunDariSoal}</strong> — sesuai dengan submission
                    </span>
                  ) : (
                    <span style={{ color: 'var(--a-amber, #ffc832)' }}>
                      ⚠️ Tahun di kertas soal: <strong>{tahunDariSoal}</strong> — berbeda dengan yang disubmit ({selected.tahun || 'tidak ada'})
                    </span>
                  )}
                </div>
              )}

              {/* Preview hasil parse — tampilkan Arab + arti per soal */}
              {soalTeks && soalTeks.includes('[SOAL_ARAB]') && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 11, color: 'var(--t-3, #888)', fontWeight: 600, marginBottom: 8 }}>
                    PREVIEW HASIL PARSE
                  </div>
                  <div style={{
                    background: 'rgba(var(--fg, 255,255,255),0.02)',
                    border: '1px solid rgba(var(--fg, 255,255,255),0.08)',
                    borderRadius: 10, padding: '12px 14px',
                    maxHeight: 300, overflowY: 'auto',
                  }}>
                    {soalTeks.split('[SOAL_ARAB]').slice(1).filter(b => b.trim()).map((block, i) => {
                      const parts = block.split('[ARTI]');
                      const arab  = parts[0]?.trim();
                      const arti  = parts[1]?.trim();
                      const total = soalTeks.split('[SOAL_ARAB]').slice(1).filter(b => b.trim()).length;
                      return (
                        <div key={i} style={{ marginBottom: 16, paddingBottom: 16, borderBottom: i < total - 1 ? '1px solid rgba(var(--fg, 255,255,255),0.06)' : 'none' }}>
                          {arab && (
                            <div style={{ direction: 'rtl', textAlign: 'right', fontSize: 15, color: 'var(--t-1, #eee)', lineHeight: 2, fontFamily: 'serif', marginBottom: 8 }}>
                              {arab}
                            </div>
                          )}
                          {arti && (
                            <div style={{ fontSize: 13, color: 'var(--a-green, #3ecf8e)', lineHeight: 1.6, paddingLeft: 12, borderLeft: '2px solid rgba(62,207,142,0.3)' }}>
                              {arti}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Textarea raw untuk edit manual */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--t-3, #888)', fontWeight: 600, marginBottom: 6 }}>
                  TEKS SOAL RAW (BISA DIEDIT)
                </div>
                <textarea
                  value={soalTeks}
                  onChange={e => setSoalTeks(e.target.value)}
                  readOnly={selected.status !== 'pending'}
                  rows={6}
                  placeholder="Teks soal akan muncul di sini setelah di-parse, atau isi manual..."
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: 9,
                    border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                    background: 'rgba(var(--fg, 255,255,255),0.04)', color: 'var(--t-1, #fff)',
                    fontSize: 13, resize: 'vertical', boxSizing: 'border-box',
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              {selected.status === 'approved' && (
                <BankSoalDraftPanel key={selected.id} soal={selected} onChanged={() => fetchData(filter)}/>
              )}

              {/* Tombol Salin Prompt */}
              <div style={{ marginBottom: 20 }}>
                <div style={{
                  background: 'rgba(62,207,142,0.06)',
                  border: '1px solid rgba(62,207,142,0.2)',
                  borderRadius: 12,
                  padding: '14px 16px',
                }}>
                  <div style={{ fontSize: 12, color: 'var(--a-green, #3ecf8e)', fontWeight: 700, marginBottom: 6 }}>
                    💡 Generate Jawaban dengan AI
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--t-2, #aaa)', lineHeight: 1.6, marginBottom: 12 }}>
                    Salin prompt ini → paste ke Claude → dapat arti, jawaban Arab, dan penjelasan → isi ke field di bawah.
                  </div>
                  <button
                    onClick={() => {
                      const prompt = `Kamu adalah asisten akademik yang membantu menjawab soal ujian tahriri dari Universitas Al-Azhar Kairo.

SOAL YANG PERLU DIJAWAB:
${soalTeks || '[Soal belum di-parse — parse dulu dengan AI]'}

INFORMASI KONTEKS:
- Maddah: ${selected.maddah_nama || '-'}
- Fakultas: ${selected.fakultas || '-'}
- Tingkat: ${selected.tingkat || '-'}
- Tahun: ${selected.tahun || '-'} ${selected.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}

TUGAS KAMU — berikan 3 hal berikut secara terpisah dan terstruktur:

═══════════════════════════════
1. ARTI SOAL (Bahasa Indonesia)
═══════════════════════════════
Terjemahkan soal di atas ke dalam bahasa Indonesia yang jelas dan natural. Pertahankan istilah teknis fiqih/ushul/nahwu dalam bahasa Arab (dengan terjemahan dalam kurung). Jangan tambahkan penjelasan — hanya terjemahan.

═══════════════════════════════
2. JAWABAN (Bahasa Arab)
═══════════════════════════════
Jawaban ujian dalam bahasa Arab fushah yang bisa LANGSUNG ditulis mahasiswa di lembar jawaban: satu kalimat pembuka (ta'rif atau inti jawaban) → poin bernomor (أولًا، ثانيًا …) sesuai yang diminta soal → dalil bila yakin → kesimpulan/tarjih singkat bila diminta. Tandai bagian yang tidak yakin dengan [PERLU DIVERIFIKASI: ...].

═══════════════════════════════
3. PENJELASAN (Bahasa Indonesia)
═══════════════════════════════
Terjemah:
(terjemahan jawaban Arab di atas, urut per paragraf/nomor yang sama — natural dan mudah dipahami)

Kata kunci:
- (3–5 istilah Arab berharakat yang wajib muncul — arti singkat)

Catatan: (1–2 kalimat: apa yang dicari dosen atau kesalahan yang sering terjadi)

${window.JAWABAN_RULES || ''}

Format output: gunakan persis 3 section dengan header yang sama seperti di atas.`;

                      navigator.clipboard.writeText(prompt)
                        .then(() => {
                          setCopiedPrompt(true);
                          setTimeout(() => setCopiedPrompt(false), 3000);
                        })
                        .catch(() => alert('Gagal salin — coba manual'));
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 16px',
                      borderRadius: 9,
                      border: '1px solid rgba(62,207,142,0.4)',
                      background: 'rgba(62,207,142,0.1)',
                      color: 'var(--a-green, #3ecf8e)',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {copiedPrompt ? '✅ Prompt Tersalin! Paste ke Claude sekarang' : '📋 Salin Prompt untuk Claude'}
                  </button>
                  <div style={{ marginTop: 10, fontSize: 11, color: 'var(--t-4, #666)', lineHeight: 1.6 }}>
                    ⚠️ Setelah dapat jawaban dari Claude: cek bagian <strong style={{ color: 'var(--t-3, #888)' }}>[PERLU DIVERIFIKASI]</strong> sebelum approve. Ayat & hadits wajib dicek ulang ke sumber aslinya.
                  </div>
                </div>
              </div>

              {selected.status === 'pending' && (
                <div style={{
                  marginBottom: 20, padding: '12px 14px',
                  background: 'rgba(255,200,50,0.06)',
                  border: '1px solid rgba(255,200,50,0.2)',
                  borderRadius: 10, fontSize: 13, color: 'var(--a-gold, #a08030)',
                }}>
                  💡 Input jawaban per soal tersedia setelah submission di-approve.
                </div>
              )}

              {/* Reject reason */}
              {selected.status === 'rejected' && selected.reject_reason && (
                <div className="bg-rose-500/8 border border-rose-500/20 rounded-xl px-4 py-3">
                  <div className="text-xs text-rose-300 font-medium mb-1">Alasan Penolakan:</div>
                  <div className="text-sm text-ink">{selected.reject_reason}</div>
                </div>
              )}

              {/* Action panel — only for pending */}
              {selected.status === 'pending' && (
                <div className="space-y-3 border-t border-white/8 pt-4">
                  {/* Reward selector */}
                  <div>
                    <div className="text-xs text-ink-muted mb-2 font-medium">Reward untuk submitter (opsional):</div>
                    <div className="flex gap-2 flex-wrap">
                      {[
                        { value: null,       label: 'Tanpa Reward',          icon: '—'  },
                        { value: 'lifetime', label: 'Library Gratis',         icon: '🎓' },
                        { value: 'diskon',   label: 'Diskon',                 icon: '🏷️' },
                        { value: 'voucher',  label: 'Voucher Makan',          icon: '🍽️' },
                        { value: 'poin',     label: 'Badge + Hall of Fame',   icon: '🏅' },
                      ].map(opt => (
                        <button
                          key={String(opt.value)}
                          onClick={() => setReward(opt.value)}
                          style={{
                            padding: '7px 14px',
                            borderRadius: 8,
                            border: reward === opt.value
                              ? '1px solid #3ecf8e'
                              : '1px solid rgba(var(--fg, 255,255,255),0.1)',
                            background: reward === opt.value
                              ? 'rgba(62,207,142,0.15)'
                              : 'rgba(var(--fg, 255,255,255),0.03)',
                            color: reward === opt.value ? 'var(--a-green, #3ecf8e)' : 'var(--t-3, #aaa)',
                            fontSize: 12,
                            fontWeight: reward === opt.value ? 700 : 400,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {opt.icon} {opt.label}
                        </button>
                      ))}
                    </div>

                    {reward === 'voucher' && (
                      <div style={{
                        marginTop: 10, padding: '10px 12px',
                        background: 'rgba(255,200,50,0.06)',
                        border: '1px solid rgba(255,200,50,0.2)',
                        borderRadius: 8, fontSize: 12, color: 'var(--a-gold, #a08030)',
                      }}>
                        ⚠️ Rp 25rb untuk 1 termin penuh, Rp 50rb untuk 2 termin penuh (member); non-member 2 termin dapat Library + Rp 25rb.
                        Voucher diklaim manual via japri — kamu yang proses transfernya.
                      </div>
                    )}
                    {reward === 'lifetime' && (
                      <div style={{
                        marginTop: 10, padding: '10px 12px',
                        background: 'rgba(62,207,142,0.06)',
                        border: '1px solid rgba(62,207,142,0.15)',
                        borderRadius: 8, fontSize: 12, color: 'var(--a-green, #3ecf8e)',
                      }}>
                        ✅ Buat member baru di tab Member (tanpa email) — kamu akan dapat PIN aktivasi untuk dikirim ke submitter.
                        Library gratis tidak termasuk AI Partner.
                      </div>
                    )}
                  </div>

                  {/* Reject reason input */}
                  {showReject && (
                    <div>
                      <div className="text-xs text-ink-muted mb-2">Alasan penolakan:</div>
                      <input
                        value={rejectReason}
                        onChange={e => setRejectReason(e.target.value)}
                        placeholder="mis. Foto blur, bukan soal Azhar, duplikat, dll"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-rose-500/40"
                      />
                    </div>
                  )}

                  {/* Buttons */}
                  <div className="flex gap-3 flex-wrap">
                    <button onClick={handleApprove} disabled={acting}
                      className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 text-black disabled:opacity-50 hover:bg-emerald-400 transition">
                      {acting ? '⏳ Memproses...' : '✅ Approve'}
                    </button>
                    {!showReject ? (
                      <button onClick={() => setShowReject(true)}
                        className="flex-1 py-2.5 rounded-xl text-sm font-bold border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 transition">
                        ❌ Reject
                      </button>
                    ) : (
                      <button onClick={handleReject} disabled={acting}
                        className="flex-1 py-2.5 rounded-xl text-sm font-bold border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 disabled:opacity-40 transition">
                        {acting ? '⏳...' : 'Konfirmasi Reject →'}
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        if (!confirm(`Hapus submission ini permanent?\n\nNama: ${selected.submitter_name}\nMaddah: ${selected.maddah_nama}\n\nTindakan ini tidak bisa dibatalkan.`)) return;
                        try {
                          const res = await fetch('/api/bank-soal?action=delete', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'x-admin-token': adminToken() },
                            body: JSON.stringify({ soal_id: selected.id })
                          });
                          const data = await res.json();
                          if (data.ok) {
                            alert('✅ Submission berhasil dihapus.');
                            setSelected(null);
                            fetchData(filter);
                          } else {
                            alert('Gagal hapus: ' + data.error);
                          }
                        } catch (err) {
                          alert('Error: ' + err.message);
                        }
                      }}
                      style={{
                        padding: '9px 16px', borderRadius: 9,
                        border: '1px solid rgba(255,80,80,0.3)',
                        background: 'rgba(255,80,80,0.08)',
                        color: 'var(--a-red, #ff8080)', fontSize: 12, fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      🗑️ Hapus Permanent
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

window.AdminPage = AdminPage;
