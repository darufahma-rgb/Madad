import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { WORLD_TERKUNCI } from './seribu-menara.js';
import { usePopupTurn, POPUP_PRIORITY } from './popup-gate.js';
import { proofLines } from './social-proof.js';
import { createPortal } from 'react-dom';
import { openTutorial } from './components/tutorial-modal.jsx';
import { dataPencarian } from './halaman.jsx';
import { Ringgit } from './components/ringgit.jsx';
import { FotoAkun } from './components/foto-akun.jsx';
/* Talqeeh — Navbar, Footer, Login Modal, Payment Modal, Router utils */


const useRoute = () => {
  const parse = () => {
    if (typeof window === "undefined") return "/";
    // Jika user mengakses URL path langsung (misal /battle atau /game) tanpa hash:
    if (window.location.pathname && window.location.pathname !== "/" && (!window.location.hash || window.location.hash === "" || window.location.hash === "#/")) {
      const p = window.location.pathname;
      window.location.hash = "#" + p;
      return p;
    }
    const h = window.location.hash || "#/";
    return h.startsWith("#") ? h.slice(1) : h;
  };
  const [path, setPath] = useState(parse());
  useEffect(() => {
    const onHash = () => { setPath(parse()); window.scrollTo({ top: 0, behavior: "instant" }); };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    };
  }, []);
  return path;
};

const navigate = (to) => { window.location.hash = "#" + to; };

const NavLink = ({ to, children, className = "", onClick }) => {
  const path = useRoute();
  const active = path === to
    || (to !== "/" && (path.startsWith(to + "/") || path.startsWith(to + "?")));
  const handle = (e) => { e.preventDefault(); onClick && onClick(); navigate(to); };
  return (
    <a href={"#" + to} onClick={handle} className={`nav-link whitespace-nowrap px-3.5 py-2 text-[14.5px] rounded-lg transition-colors ${active ? "text-ink font-medium active" : "text-ink-muted hover:text-ink"} ${className}`}>
      {children}
    </a>
  );
};

/* ---------------- Brand ---------------- */
const Brand = ({ size = 36 }) => (
  <a href="#/" onClick={(e)=>{e.preventDefault(); navigate("/");}} className="flex items-center gap-2.5">
    <LogoMark size={size}/>
    <span className="flex flex-col leading-tight">
      <span className="font-display text-lg font-semibold text-ink tracking-tight whitespace-nowrap">Talqeeh</span>
      <span className="hidden sm:block text-[10px] uppercase tracking-[0.22em] text-ink-muted">{t("Panduan AI · Masisir")}</span>
    </span>
  </a>
);

/* ---------------- Global Search ---------------- */
const GlobalSearch = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dataSiap, setDataSiap] = useState(dataPencarian.siap);
  const inputRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); setOpen(true); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    else setQuery("");
    // Daftar maddah & muqaranah baru diunduh saat pencarian dibuka. Kalau gagal, pencarian halaman tetap jalan.
    if (open && !dataSiap) dataPencarian.jalan().catch(() => {}).then(() => setDataSiap(true));
  }, [open]);

  useEffect(() => {
    window._openGlobalSearch = () => setOpen(true);
    return () => { delete window._openGlobalSearch; };
  }, []);

  const results = useMemo(() => {
    if (!query.trim() || query.length < 2) return [];
    const q = query.toLowerCase();
    const out = [];
    // Halaman penting dicari lewat nama dan kata lain yang dipakai orang, supaya "soal", "ujian", atau "waris" ketemu.
    // Judul & keterangan diterjemahkan; keys tetap Indonesia + kata Inggris/Melayu umum supaya pencarian dalam bahasa apa pun ketemu.
    const PAGES = [
      { title: "Bank Soal Imtihan", sub: t("Soal imtihan tahun-tahun sebelumnya"), to: "/bank-soal", keys: "bank soal soal imtihan ujian tahriri kertas ujian tahun lalu question bank exam past papers soalan peperiksaan" },
      { title: "Bank Talkhis", sub: t("Talkhis muqarrar siap hafal, baca atau unduh PDF"), to: "/bank-talkhis", keys: "bank talkhis talkhisan ringkasan muqarrar diktat malzamah mulakhas pdf summary ringkasan" },
      { title: "Siap Imtihan", sub: t("Mode persiapan tahriri dan syafawi"), to: "/siap-imtihan", keys: "siap imtihan ujian persiapan syafawi tahriri exam prep persediaan peperiksaan" },
      { title: "Talqeeh Boardgame", sub: t("Latihan ujian berbentuk game"), to: "/battle", keys: "talqeeh boardgame arena imtihan monopoli papan game kuis battle quiz" },
      ...(WORLD_TERKUNCI ? [] : [{ title: "Talqeeh World", sub: t("Game 3D: belajar sambil jadi Masisir di Kairo"), to: "/seribu-menara", keys: "talqeeh world seribu menara game main permainan 3d masisir kairo petualangan play adventure cairo haromi" }]),
      { title: "Majelis Waris", sub: t("Belajar mawaris lewat karakter"), to: "/mawaris", keys: "majelis waris mawaris faraidh warisan inheritance pusaka" },
      { title: "Lab Arudh", sub: t("Mesin taqthi' bait: kitabah, rumus, bahr, zihaf"), to: "/arudh", keys: "arudh aruud arudl taqthi taqti bahr wazan syair zihaf illah qafiyah prosody poetry" },
      { title: "Lab Mantiq", sub: "Qiyas iqtirani & istitsna'i, Nisab Arba', Tanaqudh & 'Aks", to: "/mantiq", keys: "mantiq manthiq logika qiyas syakl syarat natijah muqaddimah qadhiyyah had awsath nisab arba tasawi tabayun umum khushush kulli tanaqudh naqidh aks mustawi istitsnai istisnai syarthiyyah muttashilah munfashilah logic" },
      { title: "AI Partner", sub: t("Ringkasan, kartu, kuis, dan tutor dari materimu"), to: "/ai-partner", keys: "ai partner unggah materi ringkasan flashcard kuis tutor upload summary quiz muat naik" },
      { title: t("Coba 1 Menit"), sub: t("Materi contoh gratis"), to: "/mulai", keys: "coba mulai contoh 1 menit try free sample cuba percuma" },
      { title: "Kurasah", sub: t("Catatan belajarmu"), to: "/kurasah", keys: "kurasah catatan notes nota" },
      { title: t("Statistik Belajarku"), sub: t("Ritme dan progres belajar"), to: "/statistik", keys: "statistik progres statistics progress kemajuan" },
      { title: t("Tutorial"), sub: t("Video panduan per fitur"), to: "/tutorial", keys: "tutorial video panduan cara pakai guide how to" },
    ];
    PAGES.forEach(pg => { if (pg.title.toLowerCase().includes(q) || pg.keys.includes(q)) out.push({ type: "halaman", id: pg.to, title: pg.title, sub: pg.sub, to: pg.to }); });
    if (typeof MADDAHS !== "undefined") {
      MADDAHS.forEach(m => {
        if (m.name.toLowerCase().includes(q) || m.nameArabic.includes(query) || m.description?.toLowerCase().includes(q)) {
          out.push({ type: "maddah", id: m.id, title: m.name, sub: m.description?.slice(0, 60), arabic: m.nameArabic, to: "/maddah/" + m.id });
        }
        if (m.prompts) {
          Object.values(m.prompts).flat().forEach(p => {
            if (p.title?.toLowerCase().includes(q)) {
              out.push({ type: "prompt", id: m.id + "_" + p.title, title: p.title, sub: t("Prompt di {name}", { name: m.name }), to: "/maddah/" + m.id });
            }
          });
        }
      });
    }
    const lib = (typeof MUQARANAH_LIBRARY !== "undefined" ? MUQARANAH_LIBRARY : null)
             || (typeof MADDAHS_MUQARANAH !== "undefined" ? MADDAHS_MUQARANAH : null)
             || (window.MUQARANAH_LIBRARY || window.MADDAHS_MUQARANAH || []);
    lib.forEach(e => {
      if (e.title?.toLowerCase().includes(q) || e.titleArabic?.includes(query) || e.question?.toLowerCase().includes(q)) {
        out.push({ type: "muqaranah", id: e.id, title: e.title, sub: e.question?.slice(0, 60), to: "/paths/muqaranah?id=" + e.id });
      }
    });
    return out.slice(0, 8);
  }, [query, dataSiap]);

  if (!open) return (
    <button
      onClick={() => setOpen(true)}
      className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/4 border border-white/8 text-ink-soft text-sm hover:bg-white/6 transition-colors"
    >
      <Icon name="search" className="w-3.5 h-3.5"/>
      <span>{t("Cari...")}</span>
      <kbd className="ml-1 text-[10px] text-ink-soft bg-white/5 border border-white/8 px-1.5 py-0.5 rounded">⌘K</kbd>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center pt-20 px-4 bg-night-950/70 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="w-full max-w-xl bg-night-800 rounded-2xl shadow-2xl overflow-hidden" style={{border:"1px solid rgba(62,207,142,0.25)"}} onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3 border-b border-line">
          <Icon name="search" className="w-4 h-4 text-ink-soft flex-shrink-0"/>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t("Cari Maddah, prompt, muqaranah...")}
            className="flex-1 bg-transparent text-ink text-sm outline-none placeholder-ink-soft"
          />
          {query && <button onClick={() => setQuery("")} className="text-ink-soft hover:text-ink text-xs">✕</button>}
          <kbd className="text-[10px] text-ink-soft bg-white/5 border border-white/8 px-1.5 py-0.5 rounded">Esc</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {query.length >= 2 && results.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-ink-soft">{dataSiap ? t('Tidak ditemukan untuk "{query}"', { query }) : t("Memuat...")}</div>
          )}
          {query.length < 2 && (
            <div className="px-4 py-4 text-xs text-ink-soft">{t("Ketik minimal 2 karakter...")}</div>
          )}
          {results.map((r, i) => (
            <button key={i} onClick={() => { navigate(r.to); setOpen(false); }}
              className="w-full flex items-start gap-3 px-4 py-3 hover:bg-white/4 transition-colors text-left">
              <div className={`mt-0.5 w-6 h-6 rounded flex items-center justify-center flex-shrink-0 text-[10px] font-bold
                ${r.type === "maddah" ? "bg-emerald-500/20 text-emerald-300" : r.type === "prompt" ? "bg-gold-500/15 text-gold-300" : r.type === "halaman" ? "bg-emerald-500/20 text-emerald-200" : "bg-white/8 text-ink-soft"}`}>
                {r.type === "maddah" ? "M" : r.type === "prompt" ? "P" : r.type === "halaman" ? "→" : "Q"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-ink font-medium truncate">{r.title}</div>
                {r.sub && <div className="text-xs text-ink-soft truncate mt-0.5">{r.sub}</div>}
              </div>
              {r.arabic && <div className="text-sm text-gold-300 arabic-display flex-shrink-0" style={{direction:"rtl"}}>{r.arabic}</div>}
            </button>
          ))}
        </div>
        {results.length > 0 && (
          <div className="px-4 py-2 border-t border-line text-[11px] text-ink-soft flex gap-3">
            <span className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold flex items-center justify-center">M</span> Maddah
            <span className="w-5 h-5 rounded bg-gold-500/15 text-gold-300 text-[9px] font-bold flex items-center justify-center">P</span> Prompt
            <span className="w-5 h-5 rounded bg-white/8 text-ink-soft text-[9px] font-bold flex items-center justify-center">Q</span> Muqaranah
          </div>
        )}
      </div>
    </div>
  );
};

/* Landing yang baru tampil masih merapikan tinggi bagian-bagian di atas tujuannya, jadi posisinya disamakan lagi beberapa kali
   sampai setengah detik; berhenti begitu pengguna menggulir sendiri. */
const lompatKe = (el) => {
  const berhenti = new AbortController();
  for (const e of ['wheel', 'touchstart', 'keydown']) window.addEventListener(e, () => berhenti.abort(), { signal: berhenti.signal, passive: true });
  let sisa = 4;
  const samakan = () => {
    if (berhenti.signal.aborted) return;
    el.scrollIntoView({ behavior: 'auto' });
    if (--sisa) setTimeout(samakan, 150); else berhenti.abort();
  };
  samakan();
};

// Scroll ke section di landing; kalau sedang di halaman lain, pindah ke landing dulu.
const scrollToLandingSection = (id) => {
  const el = document.getElementById(id);
  if (el) { el.scrollIntoView({ behavior: "smooth" }); return; }
  navigate("/");
  // Tunggu landing selesai render (router juga scroll ke atas saat hash berubah), lalu lompat.
  let tries = 0;
  const jump = () => {
    const target = document.getElementById(id);
    if (target) lompatKe(target);
    // Landing diunduh dulu kalau belum ada, jadi ditunggu sampai 15 detik; berhenti kalau pengguna pindah halaman.
    else if (++tries < 150 && /^#?\/?$/.test(window.location.hash)) setTimeout(jump, 100);
  };
  setTimeout(jump, 150);
};
const scrollToPaket = () => scrollToLandingSection("paket");

/* ---------------- Navbar ---------------- */
const Navbar = ({ onOpenLogin, onOpenPayment }) => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const { session, logout } = useAuth();
  const pwa = usePwaInstall();
  const path = useRoute();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setOpen(false); setConfirmLogout(false); setMobileSheetOpen(false); }, [path]);

  // 5 nav utama member — Maddah-first
  const memberLinks = [
    { to: "/dashboard",        label: t("Beranda") },
    { to: "/battle",           label: "🎮 Talqeeh Boardgame" },
    { to: "/library",          label: "Library" },
    { to: "/ai-partner",       label: "AI Partner" },
    { to: "/maddah",           label: "Maddah" },
    // Dua link terakhir hanya di layar lebar supaya navbar tidak terpotong; di HP ada di tab bawah.
    { to: "/paths/muqaranah",  label: "Muqaranah", wideOnly: true },
    { to: "/kurasah",          label: "Kurasah",   wideOnly: true },
  ];
  // Link tambahan untuk mobile menu
  // Workshop "Menuju Imtihan": tautannya hilang sendiri saat pendaftaran ditutup (7 Des 2026, 14.00 Kairo).
  const eventLive = Date.now() < Date.parse('2026-12-07T12:00:00Z');
  const memberLinksExtra = [
    ...(eventLive ? [{ to: "/event", label: t("Workshop Menuju Imtihan") }] : []),
    { to: "/battle",           label: "🎮 Talqeeh Boardgame" },
    ...(WORLD_TERKUNCI ? [] : [{ to: "/seribu-menara", label: "Talqeeh World (Game 3D)" }]),
    { to: "/bank-soal",        label: "Bank Soal Imtihan" },
    { to: "/bank-talkhis",     label: "Bank Talkhis" },
    { to: "/mawaris",          label: "Majelis Waris (Mawaris)" },
    { to: "/arudh",            label: "Lab Arudh (Taqthi')" },
    { to: "/mantiq",           label: "Lab Mantiq (Qiyas)" },
    { to: "/ai-partner",       label: "AI Partner" },
    { to: "/paths",            label: "Learning Path" },
    { to: "/framework",        label: "Framework" },
    { to: "/tutorial",         label: t("Tutorial") },
    { to: "/ethics",           label: t("Etika") },
    { to: "/developer",        label: t("Tentang Developer") },
  ];
  // Menu HP untuk tamu: lebih lengkap dari navbar atas, urut dari yang paling sering dicari.
  const publicLinks = [
    ...(eventLive ? [{ to: "/event", label: "Workshop", highlight: true }] : []),
    { to: "/tutorial",       label: t("Cara Pakai") },
    { to: "/#paket",         label: t("Harga & Paket") },
    { to: "/battle",         label: "Talqeeh Boardgame" },
    ...(WORLD_TERKUNCI ? [] : [{ to: "/seribu-menara", label: "Talqeeh World" }]),
    { to: "/bank-talkhis",   label: "Bank Talkhis" },
    { to: "/mawaris",        label: "Majelis Waris" },
    { to: "/arudh",          label: "Lab Arudh" },
    { to: "/mantiq",         label: "Lab Mantiq" },
    { to: "/sample/nahwu",   label: t("Preview Maddah") },
    { to: "/maddah-publik",  label: t("Daftar Maddah") },
    { to: "/submit-soal",    label: t("Submit Soal") },
    { to: "/checklist-soal", label: t("Status Soal") },
  ];
  /* Navbar atas untuk tamu dibuat ringkas: cara pakai, fitur gratis yang bisa langsung dicoba, dan harga.
     Tautan lain tetap ada di menu HP (publicLinks) dan di footer. */
  const publicTopLinks = [
    { to: "/tutorial",      label: t("Cara Pakai") },
    { to: "/battle",        label: "Talqeeh Boardgame" },
    // lgOnly: tablet (768–1023px) tidak muat semua tautan, apalagi dalam bahasa Melayu/Inggris.
    { to: "/bank-talkhis",  label: "Bank Talkhis", lgOnly: true },
    { to: "/#paket",        label: t("Harga") },
  ];
  const links = session ? memberLinks : publicLinks;
  const topLinks = session ? memberLinks : publicTopLinks;
  // Sama dengan tombol "Coba 1 menit" di hero: login dulu, lalu langsung ke halaman coba.
  const startTrial = () => {
    window.logFunnel?.("starter", "navbar");
    try { sessionStorage.setItem("talqeeh_return_to", JSON.stringify({ path: "/mulai" })); } catch {}
    navigate("/mulai");
  };

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "bg-night-900/70 backdrop-blur-xl border-b border-line" : "bg-transparent"}`} style={{ paddingTop: "var(--safe-top)" }}>
      <div className="container-x flex items-center justify-between h-12 md:h-[72px]">
        <Brand/>
        <nav className="hidden md:flex items-center gap-1">
          {topLinks.map(l => l.to.startsWith("/#")
            ? <a key={l.to} href={l.to.slice(1)} onClick={(e) => { e.preventDefault(); scrollToLandingSection(l.to.split("#")[1]); }} className="nav-link px-3.5 py-2 text-[14.5px] text-ink-muted hover:text-ink rounded-lg">{l.label}</a>
            : l.highlight
              ? <NavLink key={l.to} to={l.to} className="!text-emerald-400 hover:!text-emerald-300 font-semibold">{l.label}</NavLink>
              : <NavLink key={l.to} to={l.to} className={l.xxlOnly ? "hidden 2xl:inline-block" : l.wideOnly ? "hidden xl:inline-block" : l.lgOnly ? "hidden lg:inline-block" : ""}>{l.label}</NavLink>
          )}
          {session && (
            <button
              onClick={openTutorial}
              className="nav-link px-3.5 py-2 text-[14.5px] text-ink-muted hover:text-ink rounded-lg"
              style={{ background: "none", border: "none", cursor: "pointer" }}
            >
              {t("Tutorial")}
            </button>
          )}
        </nav>
        {session && <GlobalSearch/>}
        <div className="hidden md:flex items-center gap-2">
          {session ? (
            <>
              {session.tier === "free" && (
                <button onClick={onOpenPayment} className="btn btn-gold text-xs py-2 px-3.5">
                  <Icon name="crown" className="w-3.5 h-3.5"/> {t("Upgrade")}
                </button>
              )}
              <div className="hidden lg:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg chip-glass text-xs" title={`${session.email || ""} · ${session.code}`}>
                <FotoAkun name={session.name} foto={session.foto} size={24}/>
                <span className="text-ink-muted">{t("Member:")}</span> <span className="text-ink font-medium">{session.name}</span>
              </div>
              {confirmLogout ? (
                <span className="flex items-center gap-1">
                  <button onClick={() => { logout(); setConfirmLogout(false); }} className="text-sm text-rose-600 hover:text-rose-600/80 px-2 py-1 rounded-lg hover:bg-rose-600/10 transition-colors font-medium">{t("Ya, keluar")}</button>
                  <button onClick={() => setConfirmLogout(false)} className="text-sm text-ink-muted hover:text-ink px-2 py-1 rounded-lg transition-colors">{t("Batal")}</button>
                </span>
              ) : (
                <button onClick={() => setConfirmLogout(true)} className="btn btn-ghost text-sm py-2 px-3">{t("Logout")}</button>
              )}
            </>
          ) : (
            <>
              {window.LangSwitch && <span className="hidden lg:block"><window.LangSwitch/></span>}
              <button onClick={onOpenLogin} className="btn btn-ghost whitespace-nowrap text-sm py-2 px-4">
                <Icon name="user" className="w-4 h-4"/> {t("Masuk")}
              </button>
              {/* Di halaman event, tombol utama header menjadi "Daftar" workshop. */}
              {path.startsWith("/event") && eventLive
                ? <WorkshopHeaderButton className="!py-2.5"/>
                : (
                  <button onClick={startTrial} className="btn btn-primary whitespace-nowrap text-sm py-2.5 px-4" data-nav-coba>
                    <Icon name="sparkles" className="w-4 h-4"/> {t("Coba gratis")}
                  </button>
                )}
            </>
          )}
        </div>
        {/* Mobile: avatar untuk member, hamburger untuk tamu */}
        <div className="md:hidden flex items-center gap-1">
          {session && <WorkshopHeaderButton className="!py-1.5 !px-3.5 mr-1"/>}
          {session && (
            <button onClick={() => window._openGlobalSearch && window._openGlobalSearch()} aria-label={t("Cari")} className="w-9 h-9 flex items-center justify-center text-ink-soft">
              <Icon name="search" className="w-5 h-5"/>
            </button>
          )}
          {session ? (
            <button
              onClick={() => setMobileSheetOpen(true)}
              aria-label={t("Akun")} className="w-9 h-9 flex items-center justify-center"
            >
              <FotoAkun name={session.name} foto={session.foto}/>
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <WorkshopHeaderButton className="!py-1.5 !px-3.5 mr-1"/>
              <button onClick={onOpenLogin} className="text-sm text-emerald-300 font-medium px-3 py-2 whitespace-nowrap">{t("Masuk")}</button>
              <button onClick={() => setOpen(true)} aria-label={t("Buka menu")} className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-ink hover:bg-white/5">
                <Icon name="menu" className="w-5 h-5"/>
              </button>
            </div>
          )}
        </div>
      </div>
      {open && !session && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div className="absolute inset-0 bg-night-950/70 modal-back" onClick={() => setOpen(false)}/>
          <div className="absolute top-0 right-0 bottom-0 w-[82%] max-w-sm bg-night-900 border-l border-line p-6 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between mb-8">
              <Brand/>
              <button onClick={() => setOpen(false)} aria-label={t("Tutup menu")} className="w-9 h-9 rounded-lg text-ink hover:bg-white/5">
                <Icon name="x" className="w-5 h-5 mx-auto"/>
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {/* Primary links */}
              {links.map(l => (
                l.to.startsWith("/#") ? (
                  <a key={l.to} href={l.to.slice(1)}
                     onClick={(e)=>{ e.preventDefault(); setOpen(false); scrollToLandingSection(l.to.split("#")[1]); }}
                     className="px-3 py-3 text-base rounded-lg text-ink-muted hover:bg-white/4">
                    {l.label}
                  </a>
                ) : (
                  <a key={l.to} href={"#" + l.to}
                     onClick={(e)=>{ e.preventDefault(); navigate(l.to); setOpen(false); }}
                     className={`px-3 py-3 text-base rounded-lg ${path === l.to || (l.to !== "/" && (path.startsWith(l.to + "/") || path.startsWith(l.to + "?"))) ? "bg-white/8 text-ink font-medium" : "text-ink-muted hover:bg-white/4"}`}>
                    {l.label}
                  </a>
                )
              ))}
              {/* Extra links (mobile only) */}
              {session && memberLinksExtra.map(l => (
                <a key={l.to} href={"#" + l.to}
                   onClick={(e)=>{ e.preventDefault(); navigate(l.to); setOpen(false); }}
                   className={`px-3 py-3 text-base rounded-lg ${path === l.to ? "bg-white/8 text-ink font-medium" : "text-ink-muted hover:bg-white/4"}`}>
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="mt-auto pt-6 border-t border-line flex flex-col gap-2">
              {session ? (
                confirmLogout ? (
                  <div className="flex gap-2">
                    <button onClick={() => { logout(); setOpen(false); setConfirmLogout(false); }} className="flex-1 btn text-sm py-2.5 text-rose-600 border border-rose-600/30 bg-rose-600/8 hover:bg-rose-600/15 transition-colors">{t("Ya, keluar")}</button>
                    <button onClick={() => setConfirmLogout(false)} className="flex-1 btn btn-ghost text-sm py-2.5">{t("Batal")}</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmLogout(true)} className="btn btn-ghost w-full">{t("Logout")}</button>
                )
              ) : (
                <>
                  {window.LangSwitch && <div className="flex justify-center mb-1"><window.LangSwitch/></div>}
                  {!pwa.installed && (
                    <button onClick={() => { setOpen(false); pwa.install(); }} className="btn btn-ghost w-full">
                      <Icon name="download" className="w-4 h-4"/> {t("Pasang aplikasi")}
                    </button>
                  )}
                  <button onClick={() => { setOpen(false); startTrial(); }} className="btn btn-primary w-full">
                    <Icon name="sparkles" className="w-4 h-4"/> {t("Coba gratis")}
                  </button>
                  <button onClick={() => { setOpen(false); onOpenLogin(); }} className="btn btn-ghost w-full">
                    <Icon name="user" className="w-4 h-4"/> {t("Masuk dengan Google")}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Mobile account sheet */}
      {mobileSheetOpen && session && (
        <BottomSheet onClose={() => setMobileSheetOpen(false)} title={t("Akun")}>
          <div className="space-y-1">
            <div className="px-3 py-3 mb-1">
              <div className="flex items-center gap-3">
                <FotoAkun name={session.name} foto={session.foto} size={52}/>
                <div className="min-w-0">
                  <div className="text-xs text-ink-soft mb-0.5">{t("Member")}</div>
                  <div className="text-ink font-medium break-words">{session.name}</div>
                  {session.email && <div className="text-xs text-ink-muted mt-0.5 break-all">{session.email}</div>}
                  <div className="text-[11px] text-ink-soft font-mono mt-1">{t("ID member:")} {session.code}</div>
                </div>
              </div>
              {session.tier === "free" && (
                <button onClick={() => { setMobileSheetOpen(false); onOpenPayment(); }} className="btn btn-gold w-full text-sm py-2.5 mt-3">
                  <Icon name="crown" className="w-4 h-4"/> {t("Akun gratis · Upgrade ke Library")}
                </button>
              )}
              {window.LangSwitch && <div className="mt-3"><window.LangSwitch/></div>}
            </div>
            {Date.now() < Date.parse('2026-12-07T12:00:00Z') && <SheetLink icon="sparkles" label={t("Workshop Menuju Imtihan")} onClick={() => { navigate("/event"); setMobileSheetOpen(false); }}/>}
            <SheetLink icon="star" label={t("Statistik Belajarku")} onClick={() => { navigate("/statistik"); setMobileSheetOpen(false); }}/>
            <SheetLink icon="clipboard" label="Bank Soal Imtihan" onClick={() => { navigate("/bank-soal"); setMobileSheetOpen(false); }}/>
            <SheetLink icon="bookOpen" label="Bank Talkhis" onClick={() => { navigate("/bank-talkhis"); setMobileSheetOpen(false); }}/>
            <SheetLink icon="target" label="Siap Imtihan" onClick={() => { navigate("/siap-imtihan"); setMobileSheetOpen(false); }}/>
            <SheetLink icon="bookOpen" label="Learning Path" onClick={() => { navigate("/paths"); setMobileSheetOpen(false); }}/>
            <SheetLink icon="shield" label={t("Etika")} onClick={() => { navigate("/ethics"); setMobileSheetOpen(false); }}/>
            <SheetLink icon="user" label={t("Tentang Developer")} onClick={() => { navigate("/developer"); setMobileSheetOpen(false); }}/>
            <SheetLink icon="bookOpen" label={t("Tutorial")} onClick={() => { openTutorial(); setMobileSheetOpen(false); }}/>
            <div className="border-t border-line mt-2 pt-2">
              <button
                onClick={() => { logout(); setMobileSheetOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-rose-400 hover:bg-white/5 transition-colors"
              >
                <Icon name="x" className="w-5 h-5 flex-shrink-0"/>
                <span className="text-sm font-medium">{t("Logout")}</span>
              </button>
            </div>
          </div>
        </BottomSheet>
      )}
    </header>
  );
};

/* ---------------- Footer ---------------- */
const Footer = () => {
  const { session } = useAuth();
  return (
  <footer className="mt-20 border-t border-line" style={{ paddingBottom: "calc(var(--tabbar-height, 0px) + var(--safe-bottom))" }}>
    <div className="container-x py-12">
      <div className="flex flex-col md:flex-row items-start justify-between gap-8">
        <div className="max-w-md">
          <Brand size={40}/>
          <p className="mt-5 text-sm text-ink-muted leading-relaxed">
            {t("Teman belajar muqarrar Al-Azhar untuk Masisir. Library berisi {maddah} maddah dan {prompts} template prompt, plus AI Partner yang bikin ringkasan, flashcard, dan kuis dari diktatmu sendiri.", { maddah: CATALOG.maddah, prompts: CATALOG.prompts })}
          </p>
          {window.LangSwitch && <div className="mt-5"><window.LangSwitch/></div>}
        </div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm">
          {[
            ["/", t("Beranda")],
            ...(Date.now() < Date.parse('2026-12-07T12:00:00Z') ? [["/event", t("Workshop Menuju Imtihan")]] : []),
            ["/maddah-publik", t("Daftar Maddah")],
            ["/bank-soal", "Bank Soal"],
            ["/bank-talkhis", "Bank Talkhis"],
            ["/submit-soal", t("Submit Soal")],
            ["/checklist-soal", t("Status Soal")],
            ["/battle", "Talqeeh Boardgame"],
            ...(WORLD_TERKUNCI ? [] : [["/seribu-menara", "Talqeeh World"]]),
            ["/mawaris", "Majelis Waris"],
            ["/arudh", "Lab Arudh"],
            ["/mantiq", "Lab Mantiq"],
            ["/sample/nahwu", t("Preview Maddah")],
            ["/framework", t("Framework Belajar")],
            ["/tutorial", t("Cara Pakai")],
            ["/mitra", t("Jadi Mitra")],
            ["/ethics", t("Etika Pakai AI")],
            ["/privacy", t("Kebijakan Privasi")],
            ["/aturan-pembelian", t("Aturan Pembelian")],
            ["/developer", t("Tentang Developer")],
          ].map(([to, label]) => (
            <a key={to} href={"#" + to} onClick={(e)=>{e.preventDefault(); navigate(to);}} className="text-ink-muted hover:text-ink">{label}</a>
          ))}
          {session
            ? <a href="#/ai-partner" onClick={(e)=>{e.preventDefault(); navigate("/ai-partner");}} className="text-ink-muted hover:text-ink">AI Partner</a>
            : <a href="#/" onClick={(e)=>{e.preventDefault(); scrollToPaket();}} className="text-ink-muted hover:text-ink">{t("Paket & Harga")}</a>}
        </div>
      </div>
      <div className="divider-arabesque mt-10 opacity-50"/>

      {/* Khat Arab dekoratif — center, di atas copyright */}
      <div aria-hidden="true" className="flex justify-center"
        style={{marginTop:"24px", marginBottom:"32px", pointerEvents:"none", userSelect:"none"}}>
        <img
          src="/assets/khat-footer.png"
          alt=""
          style={{
            width: "clamp(260px, 38vw, 540px)",
            opacity: 0.18,
            mixBlendMode: "screen",
            filter: "brightness(1.1)",
          }}
        />
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="text-ink-soft">© {new Date().getFullYear()} Talqeeh · All rights reserved.</div>
        <div className="text-ink-muted tracking-wider flex flex-col items-end gap-1">
          <span className="text-ink-soft font-medium">{t("Talqeeh — Panduan Belajar Al-Azhar dengan AI")}</span>
          <span>Designed &amp; Developed by <span className="text-gold-400 font-medium">Dar Dev</span></span>
        </div>
      </div>
    </div>
  </footer>
  );
};

/* ---------------- Login Modal ---------------- */
const ADMIN_WA_LINK = "wa.me/6281311506025";

const ACTIVATION_ERRORS = {
  not_found:      t("PIN tidak ditemukan atau sudah pernah dipakai. Cek lagi, atau minta PIN baru ke admin."),
  pin_expired:    t("PIN sudah kedaluwarsa (berlaku 14 hari). Minta PIN baru ke admin."),
  already_linked: t("Keanggotaan ini sudah terhubung ke akun Google lain. Login pakai akun itu, atau hubungi admin di {wa}.", { wa: ADMIN_WA_LINK }),
  expired:        t("Keanggotaan ini sudah berakhir. Hubungi admin untuk perpanjangan."),
  disabled:       t("Keanggotaan ini dinonaktifkan. Hubungi admin."),
  rate_limited:   t("Terlalu banyak percobaan. Coba lagi 15 menit lagi."),
  invalid:        t("Masukkan PIN 8 karakter dengan format XXXX-XXXX."),
  error:          t("Gagal memproses. Cek koneksi lalu coba lagi."),
};

// "abcdefgh" → "ABCD-EFGH" saat diketik
const formatPinInput = (value) => {
  const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean;
};

const GoogleMark = () => (
  <svg className="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.6 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
  </svg>
);

const ErrorBox = ({ message }) => message ? (
  <div className="mt-3 px-4 py-2.5 rounded-lg bg-rose-600/10 border border-rose-600/30 text-rose-600 text-sm flex items-start gap-2">
    <Icon name="alert" className="w-4 h-4 mt-0.5 flex-shrink-0"/>
    <span>{message}</span>
  </div>
) : null;

const GoogleButton = ({ onClick, loading, disabled }) => (
  <button onClick={onClick} disabled={loading || disabled}
    className={`w-full flex items-center justify-center gap-3 rounded-xl px-5 py-3.5 bg-white text-gray-800 font-medium text-sm hover:bg-gray-100 transition ${loading ? "opacity-60 cursor-wait" : ""}`}>
    <GoogleMark/>
    {loading ? t("Mengarahkan ke Google...") : t("Masuk dengan Google")}
  </button>
);

const useGoogleSignIn = () => {
  const { signInWithGoogle, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const start = async () => {
    setLoading(true);
    setError(null);
    try { await signInWithGoogle(); }
    catch (e) { setError(t("Gagal membuka login Google: {msg}", { msg: e.message })); setLoading(false); }
  };
  const switchAccount = async () => { await logout(); start(); };
  return { loading, error, start, switchAccount };
};

// Dibuka dari ikon layar utama iPhone/iPad: login Google di mode ini sering tidak tersimpan.
const IosHomeScreenLoginHint = () => {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(window.location.origin).then(() => setCopied(true)).catch(() => {});
  return (
    <div className="mb-4 p-3.5 rounded-xl text-sm leading-relaxed" style={{ background: "rgba(212,175,55,0.10)", border: "1px solid rgba(212,175,55,0.35)" }}>
      <p className="text-ink">{t("Kamu membuka Talqeeh dari ikon di layar utama. Di iPhone dan iPad, login Google dari sini kadang tidak tersimpan.")}</p>
      <p className="text-ink-muted mt-1.5">{t("Kalau setelah masuk kamu kembali ke halaman awal, buka talqeeh.id di Safari lalu masuk dan belajar dari sana.")}</p>
      <button onClick={copy} className="mt-2.5 text-sm font-medium text-gold-400 underline underline-offset-2">{copied ? t("Link tersalin") : t("Salin link talqeeh.id")}</button>
    </div>
  );
};

// Login saja. Pengguna yang sudah login tapi belum punya akun diarahkan ke halaman /gabung oleh App.
const LoginModal = ({ open, onClose, onSuccess, joinPlan }) => {
  const { authStatus, authInfo } = useAuth();
  const google = useGoogleSignIn();

  useEffect(() => {
    if (open && authStatus === "member") onSuccess && onSuccess();
  }, [open, authStatus]);

  return (
    <Modal open={open} onClose={onClose} size="md">
      <div className="p-7 md:p-8">
        <div className="flex items-center justify-between mb-1">
          <span className="badge-purple">🔐 {t("Member Access")}</span>
          <button onClick={onClose} aria-label={t("Tutup")} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center">
            <Icon name="x" className="w-4 h-4"/>
          </button>
        </div>

        {authStatus === "inactive" ? (
          <div className="mt-3">
            <h2 className="font-display text-2xl font-semibold text-ink mb-2">{t("Keanggotaan tidak aktif")}</h2>
            <p className="text-sm text-ink-muted mb-6 leading-relaxed">
              {authInfo?.reason === "expired" ? ACTIVATION_ERRORS.expired : ACTIVATION_ERRORS.disabled}
            </p>
            <button onClick={google.switchAccount} className="btn btn-ghost w-full">{t("Pakai akun Google lain")}</button>
          </div>
        ) : (
          <div className="mt-3">
            <h2 className="font-display text-2xl font-semibold text-ink mb-2">
              {joinPlan ? t("Langkah 2 dari 3: masuk dengan Google") : t("Masuk ke Talqeeh")}
            </h2>
            <p className="text-sm text-ink-muted mb-6 leading-relaxed">
              {joinPlan
                ? t("Paket pilihanmu sudah tersimpan. Setelah masuk dengan Google, kamu langsung diarahkan ke pembayaran (QRIS, virtual account, atau e-wallet). Tidak perlu daftar atau isi formulir.")
                : t("Login pakai akun Google. Belum jadi member? Setelah login kamu bisa pilih paket — atau coba gratis dulu.")}
            </p>
            {window.isIosHomeScreenApp?.() && <IosHomeScreenLoginHint/>}
            <GoogleButton onClick={google.start} loading={google.loading} disabled={authStatus === "loading"}/>
            <ErrorBox message={google.error}/>
            <div className="mt-5 pt-5 border-t border-line text-xs text-ink-soft text-center leading-relaxed">
              {t("Member lama: masuk dengan Google, lalu masukkan PIN aktivasi yang dikirim admin via WhatsApp.")}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

/* ---------------- Paket & Join Modal ---------------- */
const LIBRARY_PRICE_IDR      = 63000; // sama dengan LIBRARY_PRICE_IDR di api/_lib/payments.js
const LIBRARY_PRICE          = "Rp 63.000";
// Perpanjang AI Partner 30 hari untuk member Library (termasuk setelah Paket Imtihan habis). Sama dengan api/_lib/payments.js.
const AI_RENEW_PRICE_IDR     = 75000;
const formatRupiah = (n) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;
// Nama bulan/hari pada tanggal mengikuti bahasa tampilan (angka Rupiah tetap format Indonesia).
const dateLocale = () => ({ ms: "ms-MY", en: "en-GB" })[window.uiLang?.()] || "id-ID";
// Harga coret Library dihapus (Okt 2026): coretan permanen terkesan diskon palsu. null = tidak ditampilkan.
const LIBRARY_PRICE_ORIGINAL = null;
// Paket Imtihan: Library selamanya + AI Partner 2 bulan. Sama dengan api/_lib/payments.js.
const IMTIHAN_PRICE_IDR = 199000;
const IMTIHAN_AI_DAYS = 60;
/* Event penjualan diatur di Admin → Settings → Event penjualan (api/_lib/events.js); /api/config hanya mengirim
   event yang sedang berlangsung, dan server tetap yang menentukan harga tagihan. IMTIHAN_PROMO diisi ulang setiap
   settings termuat, jadi pemakai lama (window.IMTIHAN_PROMO, imtihanPromoActive) tidak perlu diubah. */
const NO_PROMO = { name: "", price: 0, startsAt: "", endsAt: "", endLabel: "" };
const IMTIHAN_PROMO = { ...NO_PROMO };
const cairoDateLabel = (iso) => new Date(iso).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", timeZone: "Africa/Cairo" });
const syncSalesEvents = () => {
  const ev = window.getAppSettings?.()?.imtihanEvent;
  Object.assign(IMTIHAN_PROMO, ev?.price ? { ...ev, endLabel: cairoDateLabel(ev.endsAt) } : NO_PROMO);
};
syncSalesEvents();
window.addEventListener("talqeeh:settings", syncSalesEvents);
const imtihanPromoActive = (now = Date.now()) => !!IMTIHAN_PROMO.price && now >= Date.parse(IMTIHAN_PROMO.startsAt) && now <= Date.parse(IMTIHAN_PROMO.endsAt);

/* Paket Rombongan yang sedang berlangsung: { name, endsAt, endLabel, sizes: [{ seats, price, perSeat, saving }] } atau null.
   Satu pembeli membayar Paket Imtihan untuk beberapa orang; pembeli langsung aktif, teman-temannya dapat kode. */
const rombonganEvent = (settings, now = Date.now()) => {
  const ev = settings?.rombonganEvent;
  if (!ev?.sizes?.length || !(now >= Date.parse(ev.startsAt) && now <= Date.parse(ev.endsAt))) return null;
  return {
    ...ev, endLabel: cairoDateLabel(ev.endsAt),
    sizes: ev.sizes.map(s => ({ ...s, perSeat: Math.round(s.price / s.seats), saving: s.seats * IMTIHAN_PRICE_IDR - s.price })),
  };
};
// Angka katalog yang dipakai di semua copy. Sesuaikan kalau data maddah/prompt bertambah
// (66 maddah S1 di maddah-data + 27 maddah Ma'had di mahad-data; ±1.256 prompt per Oktober 2026).
const CATALOG = {
  maddah: 93, maddahS1: 66, maddahMahad: 27, prompts: "1.250+",
  // Maddah kuliah per kelompok (category di maddah-data.jsx), untuk halaman depan.
  perKelompok: { qurani: 10, haditsi: 7, fiqhi: 8, aqdi: 14, lughawi: 11, tarikhi: 18 },
};
const LIBRARY_FEATURES = [
  t("{maddah} maddah (S1 + Ma'had) dengan {prompts} template prompt", { maddah: CATALOG.maddah, prompts: CATALOG.prompts }),
  t("Rekomendasi AI yang cocok per maddah, tingkat, dan gaya belajarmu"),
  t("Bank soal imtihan tahriri + prompt jawabannya"),
  t("Siap Imtihan: prompt persiapan ujian tahriri & syafawi"),
  t("Muqaranah qoul ulama 4 madzhab"),
  t("Kurasah (catatan pribadi) dan Companion harian"),
  t("Sekali bayar, semua update ke depan ikut terbuka"),
];
const AI_PARTNER_FEATURES = [
  t("Unggah PDF (termasuk scan), Word, slide, foto diktat, atau rekaman kuliah"),
  t("Ringkasan gaya kitab (Indonesia/Arab/dwibahasa) + peta konsep taqsimat"),
  t("Terjemah & i'rab kalimat Arab, harakat otomatis, mufradat berwazan"),
  t("Flashcard pengulangan berjarak, kuis, dan latihan tahriri dinilai AI"),
  t("Tutor dari materimu + simulasi ujian syafawi"),
];
const PLAN_LABELS = { library: "Library", library_ai: "Library + AI Partner 30 hari", ai: "AI Partner 30 hari", imtihan: "Paket Imtihan", rombongan: "Paket Rombongan",
  talkhis_1: "Tambahan talkhis 1 muqarrar", talkhis_3: "Tambahan talkhis 3 muqarrar", token: "Paket Token AI", talkhis_bank: "Talkhis Bank Talkhis" };
const isTalkhisAddonPlan = (plan) => plan === "talkhis_1" || plan === "talkhis_3";
// Pembelian yang dimulai dari halamannya sendiri (bukan halaman Gabung): pemantau menawarkan "Bayar", bukan "Lihat".
const isInlinePlan = (plan) => isTalkhisAddonPlan(plan) || plan === "talkhis_bank";

/* Paket Library + AI Study Partner: satu kali bayar di awal = Library selamanya + AI 30 hari pertama.
   Harga AI dari Admin → Settings (aiPriceMonthly); null kalau belum diisi. */
const aiBundle = (settings) => {
  const ai = settings?.aiPriceMonthly || null;
  if (!ai) return null;
  return { ai, total: LIBRARY_PRICE_IDR + ai, perDay: Math.ceil(ai / 30 / 100) * 100 };
};
/* Paket Imtihan dibanding beli terpisah (Library + 4 × AI 30 hari). Harga AI bulanan dari Settings dipakai untuk
   perbandingan; kalau belum diisi, paket tetap bisa dibeli tanpa angka hemat. */
const imtihanBundle = (settings, offer = null) => {
  // offer: penawaran pribadi berbatas waktu (useWelcomeOffer) atau tautan kerja sama (partner: true); dipakai kalau lebih murah dari harga event.
  if (offer && offer.price < (imtihanPromoActive() ? IMTIHAN_PROMO.price : IMTIHAN_PRICE_IDR)) {
    const total = offer.price;
    const ai = settings?.aiPriceMonthly || null;
    const separate = ai ? LIBRARY_PRICE_IDR + ai * Math.ceil(IMTIHAN_AI_DAYS / 30) : null;
    const saving = separate && separate > total ? separate - total : null;
    return {
      total, aiPart: total - LIBRARY_PRICE_IDR, ai, separate, saving,
      savingPct: saving ? Math.round((saving / separate) * 100) : null,
      perDay: Math.ceil((total - LIBRARY_PRICE_IDR) / IMTIHAN_AI_DAYS / 100) * 100,
      // Potongan mitra tidak berbatas waktu (endsAt kosong): tanpa tenggat & tanpa jam hitung mundur.
      promo: { normal: IMTIHAN_PRICE_IDR, name: offer.name || t('Hadiah khusus'), endLabel: offer.endsAt ? offerEndLabel(offer.endsAt) : null, personal: !offer.partner && !offer.h3, affiliate: !!offer.affiliate, endsAt: offer.endsAt || null },
    };
  }
  const promo = imtihanPromoActive();
  const total = promo ? IMTIHAN_PROMO.price : IMTIHAN_PRICE_IDR;
  const ai = settings?.aiPriceMonthly || null;
  const separate = ai ? LIBRARY_PRICE_IDR + ai * Math.ceil(IMTIHAN_AI_DAYS / 30) : null;
  const saving = separate && separate > total ? separate - total : null;
  return {
    total, aiPart: total - LIBRARY_PRICE_IDR, ai, separate, saving,
    savingPct: saving ? Math.round((saving / separate) * 100) : null,
    perDay: Math.ceil((total - LIBRARY_PRICE_IDR) / IMTIHAN_AI_DAYS / 100) * 100,
    promo: promo ? { normal: IMTIHAN_PRICE_IDR, name: IMTIHAN_PROMO.name, endLabel: IMTIHAN_PROMO.endLabel, endsAt: IMTIHAN_PROMO.endsAt } : null,
  };
};

// Sisa waktu event, diperbarui tiap menit: "3 hari 4 jam" / "5 jam 12 menit".
const usePromoCountdown = () => {
  useAppSettings(); // render ulang saat event dari settings termuat
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);
  const left = Date.parse(IMTIHAN_PROMO.endsAt) - now;
  if (!imtihanPromoActive(now) || left <= 0) return null;
  const d = Math.floor(left / 86400000), h = Math.floor((left % 86400000) / 3600000), m = Math.floor((left % 3600000) / 60000);
  return d > 0 ? t("{d} hari {h} jam", { d, h }) : t("{h} jam {m} menit", { h, m });
};

/* ── Kupon Paket Imtihan untuk akun gratis (server: api/_lib/offer.js) ──
   Follow Instagram @talqeeh → unggah screenshot profilnya → AI memastikan sudah mengikuti → harga khusus 24 jam.
   Keadaannya dimuat sekali per akun lalu dibagikan ke semua komponen. */
const offerEndLabel = (iso) => new Date(iso).toLocaleString(dateLocale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const OFFER_COUPON_PRICE = 149000; // = WELCOME_OFFER.price di api/_lib/offer.js
const TALQEEH_INSTAGRAM = "https://instagram.com/talqeeh";
/* Promo Akhir Tahun untuk semua pengunjung: { name, price, normal, tokens, minutes, endsAt } dari /api/config, atau null
   di luar kampanye. Hitung mundur 15 menit per akun tetap dimulai server. */
// Tautan langsung bayar: masuk (kalau perlu), lalu tagihan Paket Imtihan harga khusus akun ini langsung dibuat (pages/gabung.jsx).
const DIRECT_PAY_PATH = "/gabung?plan=imtihan&bayar=1";
// Sama, dengan pilihan 100rb token selama Harga Spesial H-3 (offer.plus di api/_lib/offer.js).
const DIRECT_PAY_PLUS_PATH = `${DIRECT_PAY_PATH}&isi=100`;
const flashPromoOf = (settings, now = Date.now()) => {
  const p = settings?.flashPromo;
  return p?.price && now < Date.parse(p.endsAt) ? { ...p, endLabel: cairoDateLabel(Date.parse(p.endsAt) - 1000) } : null;
};
const useFlashPromo = () => flashPromoOf(useAppSettings());
/* Hitung mundur ke akhir kampanye: kotak hari/jam/menit/detik untuk kartu, atau satu baris untuk banner. */
const CampaignCountdown = ({ endsAt, compact = false }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Date.parse(endsAt) - now);
  const d = Math.floor(left / 86400e3), h = Math.floor((left % 86400e3) / 3600e3), m = Math.floor((left % 3600e3) / 60e3), s = Math.floor((left % 60e3) / 1000);
  const two = (n) => String(n).padStart(2, "0");
  if (compact) return <b className="tabular-nums whitespace-nowrap">{d > 0 ? t("{d} hari", { d }) + " " : ""}{two(h)}:{two(m)}:{two(s)}</b>;
  return (
    <div className="mt-4" data-flash-countdown>
      <div className="text-[11px] font-semibold text-rose-200 mb-1.5">{t("Promo berakhir dalam")}</div>
      <div className="grid grid-cols-4 gap-2 max-w-xs" role="timer">
        {[[d, t("hari")], [h, t("jam")], [m, t("menit")], [s, t("detik")]].map(([n, label]) => (
          <div key={label} className="rounded-xl border border-rose-400/30 bg-black/30 py-2 text-center">
            <div className="font-mono tabular-nums text-xl font-bold text-rose-100 leading-none">{two(n)}</div>
            <div className="text-[10.5px] text-ink-muted mt-1">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
/* Kartu promo untuk landing, /promo, dan halaman Gabung. */
const FlashPromoCard = ({ promo, onTake, onPlus, cta = t("Ambil promo"), className = "" }) => (
  <div className={`rounded-3xl border border-rose-400/40 p-5 md:p-6 text-left flex flex-col sm:flex-row sm:items-center gap-4 ${className}`} data-flash-card
    style={{ background: "linear-gradient(135deg, rgba(244,63,94,0.16), rgba(201,168,106,0.12))" }}>
    <div className="flex-1 min-w-0">
      <span className="inline-flex rounded-full px-2.5 py-1 bg-rose-500 text-white text-[11px] font-bold uppercase tracking-wider">⚡ {promo.name}</span>
      <div className="mt-2 font-display text-2xl font-semibold text-ink leading-tight">Paket Imtihan {formatRupiah(promo.price)} <span className="text-base font-normal line-through text-ink-soft whitespace-nowrap">{formatRupiah(promo.normal)}</span></div>
      <p className="mt-1.5 text-sm text-ink-muted">
        <b className="text-emerald-300">{t("{n} token AI", { n: formatTokens(promo.tokens) })}</b> {t("(paket biasa {n}) + Library selamanya.", { n: formatTokens(promo.normalTokens) })} {promo.h3 ? t("Untuk semua akun, juga yang sudah pernah membeli. Satu kali per akun.") : t("Setelah aktif di akunmu, cuma berlaku {m} menit dan hanya sekali.", { m: promo.minutes })}
      </p>
      <CampaignCountdown endsAt={promo.endsAt}/>
      {promo.plus && onPlus && (
        <button type="button" onClick={onPlus} className="mt-3 py-1.5 text-left text-sm text-ink underline underline-offset-4 hover:text-gold-200" data-flash-card-plus>
          {t("Mau {n} token? Ambil yang {harga}", { n: formatTokens(promo.plus.tokens), harga: formatRupiah(promo.plus.price) })}
        </button>
      )}
    </div>
    <button type="button" onClick={onTake} className="btn btn-gold text-sm px-5 py-3 justify-center flex-shrink-0" data-flash-card-take>{cta}</button>
  </div>
);
const PromoPage = () => {
  const flash = useFlashPromo();
  if (flash) return (
    <section className="mx-auto w-full max-w-2xl px-5 py-12 sm:py-20">
      <img src="/assets/talqeeh-logo.png" alt="Talqeeh" className="brand-logo mx-auto mb-6 h-16 w-16 object-contain"/>
      <FlashPromoCard promo={flash} onTake={() => navigate(flash.h3 ? DIRECT_PAY_PATH : "/gabung?plan=imtihan")} onPlus={() => navigate(DIRECT_PAY_PLUS_PATH)}/>
      <p className="mt-5 text-center text-xs text-ink-muted">{flash.h3 ? t("Masuk dengan Google, lalu langsung ke pembayaran.") : t("Untuk akun gratis yang belum pernah membeli Paket Imtihan. Masuk dengan Google, harganya aktif otomatis di halaman bayar.")}</p>
    </section>
  );
  return <CouponPromoPage/>;
};
const CouponPromoPage = () => (
  <section className="mx-auto w-full max-w-xl px-5 py-12 sm:py-20">
    <div className="rounded-3xl border border-emerald-400/25 bg-emerald-400/5 px-6 py-9 text-center sm:px-10">
      <img src="/assets/talqeeh-logo.png" alt="Talqeeh" className="brand-logo mx-auto mb-6 h-16 w-16 object-contain"/>
      <p className="mb-2 text-sm font-semibold text-ink-muted">{t("Promo Paket Imtihan")}</p>
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Paket Imtihan Rp149.000</h1>
      <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-ink-muted">
        {t("Masuk dengan akun gratis yang memenuhi syarat untuk mengaktifkan harga promo otomatis.")}{" "}
        {t("Ikuti @talqeeh di Instagram untuk kabar dan tips belajar.")}
      </p>
      <div className="mt-7 grid gap-3">
        <a href={TALQEEH_INSTAGRAM} target="_blank" rel="noopener noreferrer"
          className="rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-emerald-950 hover:bg-emerald-300">
          {t("Buka Instagram @talqeeh")}
        </a>
        <a href="/#/gabung?plan=imtihan&promo=instagram"
          className="rounded-xl border border-emerald-400/30 px-5 py-3 font-semibold text-ink hover:bg-emerald-400/10">
          {t("Lanjut Klaim Kupon")}
        </a>
      </div>
      <p className="mt-5 text-xs text-ink-muted">{t("Kupon tersedia untuk akun gratis yang belum berlangganan dan memenuhi syarat.")}</p>
    </div>
  </section>
);
const offerStore = { code: null, offer: null, coupon: false, story: false, game: false, flash: null, promise: null, listeners: new Set() };
const notifyOffer = () => offerStore.listeners.forEach(f => f());
const loadWelcomeOffer = (code) => {
  if (offerStore.code === code && offerStore.promise) return offerStore.promise;
  offerStore.code = code;
  offerStore.offer = null;
  offerStore.coupon = false;
  offerStore.story = offerStore.game = false;
  offerStore.flash = null;
  offerStore.promise = Promise.resolve(window.authFetch?.("/api/login?action=offer", { method: "POST", body: "{}" }))
    .then(r => r?.json()).then(d => {
      offerStore.offer = d?.ok && d.offer ? d.offer : null;
      offerStore.coupon = !!(d?.ok && d.coupon?.eligible);
      offerStore.story = !!(d?.ok && d.story);
      offerStore.game = !!(d?.ok && d.game);
      offerStore.flash = d?.ok && d.flash?.eligible ? d.flash : null;
    })
    .catch(() => {}).finally(notifyOffer);
  return offerStore.promise;
};
// Sesudah membeli, harga khusus sekali pakai tidak ditawarkan lagi tanpa menunggu halaman dimuat ulang.
window.addEventListener("talqeeh:checkout-paid", () => {
  if (!offerStore.offer?.h3) return;
  offerStore.promise = null;
  loadWelcomeOffer(offerStore.code);
});
const COUPON_ERRORS = {
  not_profile: t("Itu belum terlihat seperti halaman profil Instagram. Buka profil @talqeeh lalu screenshot satu layar penuh."),
  wrong_account: t("Profil di screenshot bukan @talqeeh. Buka instagram.com/talqeeh lalu screenshot profilnya."),
  not_following: t('Tombolnya belum "Mengikuti". Tekan Ikuti di profil @talqeeh dulu, lalu screenshot lagi.'),
  screenshot_used: t("Screenshot ini sudah dipakai akun lain. Ambil screenshot baru dari HP-mu sendiri."),
  coupon_used: t("Akun ini sudah pernah mendapat kupon."),
  rate_limited: t("Terlalu banyak percobaan hari ini. Coba lagi besok, ya."),
  bad_image: t("Gambarnya tidak bisa dibaca. Unggah screenshot berformat JPG atau PNG."),
  not_eligible: t("Kupon ini khusus akun gratis yang belum berlangganan."),
  unavailable: t("Kupon belum bisa diklaim sekarang. Coba lagi sebentar."),
  paused: t("Klaim kupon sedang dijeda selama Promo Akhir Tahun."),
  ai_failed: t("AI pemeriksa sedang bermasalah, bukan salah screenshot-mu. Coba lagi beberapa menit lagi, atau kabari admin."),
  unauthenticated: t("Sesi login-mu habis. Muat ulang halaman, masuk lagi, lalu unggah ulang."),
};
/* Screenshot selalu dikecilkan ke JPEG (sisi terpanjang 1600px) sebelum dikirim: screenshot tablet/HP baru bisa
   beberapa MB, dan format yang tidak bisa dibuka browser ketahuan di sini, bukan menggantung. */
const shrinkScreenshot = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  const done = (fn, v) => { URL.revokeObjectURL(url); fn(v); };
  img.onload = () => {
    try {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", 0.85);
      done(resolve, data.split(",")[1] || "");
    } catch (e) { done(reject, e); }
  };
  img.onerror = () => done(reject, new Error("bad_image"));
  img.src = url;
});
/* Kode kupon yang sudah dimasukkan pengguna (per akun). Harga kupon baru tampil & ditagih setelah kode dimasukkan;
   createCheckout (supabase.jsx) mengirim kode ini, server mencocokkannya dengan kode akun. */
const normalizeCoupon = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const appliedCouponKey = () => `talqeeh_coupon_applied_${offerStore.code || ""}`;
const readAppliedCoupon = () => { try { return localStorage.getItem(appliedCouponKey()) || ""; } catch { return ""; } };
const couponApplied = (offer) => !offer?.code || normalizeCoupon(readAppliedCoupon()) === normalizeCoupon(offer.code);
const applyOfferCoupon = (entered) => {
  const offer = offerStore.offer;
  if (!normalizeCoupon(entered)) return { ok: false, message: t("Masukkan kode kuponnya dulu.") };
  if (!offer?.code || Date.parse(offer.endsAt) <= Date.now()) return { ok: false, message: t("Kode kupon tidak berlaku untuk akunmu. Kupon hanya bisa dipakai akun yang mengklaimnya.") };
  if (normalizeCoupon(entered) !== normalizeCoupon(offer.code)) return { ok: false, message: t("Kode kupon tidak cocok. Periksa lagi hurufnya.") };
  try { localStorage.setItem(appliedCouponKey(), offer.code); localStorage.setItem(`talqeeh_offer_seen_${offer.endsAt}`, "1"); } catch {}
  // Tagihan lama di harga normal tidak dilanjutkan lagi, supaya pembeli langsung melihat harga kuponnya.
  if (checkoutOutpriced(readPendingCheckout(), offer.price, offer.tokens)) savePendingCheckout(null);
  notifyOffer();
  window.logFunnel?.("coupon_applied", "instagram");
  return { ok: true };
};
// Kirim screenshot ke server. Berhasil → kode kupon acak 24 jam untuk akun ini.
const claimOfferCoupon = async (file) => {
  let image = "";
  try { image = await shrinkScreenshot(file); } catch {}
  if (!image) return { ok: false, message: COUPON_ERRORS.bad_image };
  const r = await window.authFetch("/api/login?action=offer-coupon", {
    method: "POST", body: JSON.stringify({ image, mime: "image/jpeg" }),
  });
  const d = await r.json().catch(() => ({}));
  if (d?.ok && d.offer) {
    offerStore.offer = d.offer;
    offerStore.coupon = false;
    notifyOffer();
    window.logFunnel?.("coupon_claimed", "instagram");
    return { ok: true, offer: d.offer };
  }
  if (d?.status === "coupon_used") { offerStore.coupon = false; notifyOffer(); }
  if (d?.detail) console.warn("[kupon]", d.status, d.detail);
  // Kode di ujung pesan membantu admin melacak penyebabnya dari screenshot keluhan pengguna.
  return { ok: false, status: d?.status || r.status, message: COUPON_ERRORS[d?.status] || t("Gagal memeriksa screenshot. Coba lagi beberapa menit lagi. (kode {code})", { code: d?.status || r.status }) };
};
// Tautan kupon dari admin (?kupon=<kode>.<token>): disimpan dulu karena pemilik akun mungkin belum login, lalu diklaim setelah login.
const LINK_KEY = "talqeeh_coupon_link";
const captureCouponLink = () => {
  try {
    const url = new URL(window.location.href);
    const v = url.searchParams.get("kupon");
    if (!v) return;
    url.searchParams.delete("kupon");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    if (/^[A-Za-z0-9-]{3,40}\.[0-9a-f]{24}$/.test(v)) localStorage.setItem(LINK_KEY, v);
  } catch {}
};
// Mengembalikan { ok, offer } | { ok:false, message } | null (tidak ada tautan tersimpan).
const claimCouponLink = async (memberCode) => {
  let v = "";
  try { v = localStorage.getItem(LINK_KEY) || ""; } catch {}
  if (!v) return null;
  const [code, token] = v.split(".");
  if (String(code).toUpperCase() !== String(memberCode || "").toUpperCase()) {
    try { localStorage.removeItem(LINK_KEY); } catch {}
    return { ok: false, message: t("Tautan kupon ini untuk akun lain. Masuk dengan akun Google yang didaftarkan ke Talqeeh, atau minta tautan baru ke admin.") };
  }
  // Tunggu keadaan penawaran akun ini selesai dimuat dulu: kalau belum, jawabannya yang datang belakangan menimpa kupon
  // dengan "tidak ada penawaran", dan kode yang terpasang tersimpan tanpa kode akun.
  await loadWelcomeOffer(memberCode);
  const r = await window.authFetch("/api/login?action=offer-coupon", { method: "POST", body: JSON.stringify({ link: token }) });
  const d = await r.json().catch(() => ({}));
  if (d?.status === "error") return { ok: false, message: t("Gagal mengaktifkan kupon. Coba buka tautannya lagi sebentar lagi.") };
  try { localStorage.removeItem(LINK_KEY); } catch {}
  if (d?.ok && d.offer) {
    offerStore.offer = d.offer; offerStore.coupon = false;
    if (d.offer.code) applyOfferCoupon(d.offer.code); else notifyOffer(); // tanpa kode = promo kilat yang sedang berjalan
    window.logFunnel?.("coupon_claimed", "link");
    return { ok: true, offer: d.offer };
  }
  if (d?.status === "coupon_used") return { ok: false, message: t("Kupon untuk akun ini sudah pernah dipakai.") };
  return { ok: false, message: t("Tautan kupon tidak berlaku untuk akun ini. Minta tautan baru ke admin.") };
};
/* Dua bonus diskon (BONUS di api/_lib/offer.js): story Instagram yang menandai @talqeeh (components/bonus-story.jsx) dan selesai main
   1 ronde coba Talqeeh Boardgame (monopoli-coba.jsx). Kodenya langsung terpasang. → { ok, offer } atau { ok: false, status }. */
const klaimBonus = async (isi) => {
  const r = await window.authFetch("/api/login?action=offer-coupon", { method: "POST", body: JSON.stringify(isi) });
  const d = await r.json().catch(() => ({}));
  if (d?.detail) console.warn("[bonus]", d.status, d.detail);
  if (!d?.ok || !d.offer) return { ok: false, status: String(d?.status || r.status) };
  offerStore.offer = d.offer; offerStore.coupon = offerStore.game = false; offerStore.flash = null;
  if (d.offer.kind === "story") offerStore.story = false;
  if (d.offer.code) applyOfferCoupon(d.offer.code); else notifyOffer();
  return { ok: true, offer: d.offer };
};
const claimStoryBonus = async (file, username) => {
  let image = "";
  try { image = await shrinkScreenshot(file); } catch {}
  return image ? klaimBonus({ story: true, image, mime: "image/jpeg", username }) : { ok: false, status: "bad_image" };
};
// Tiket main 1 ronde coba yang sudah selesai (disimpan monopoli-coba.jsx). null = tidak ada yang perlu diklaim.
const GAME_KEY = "talqeeh_main_coba";
const claimGameBonus = async (memberCode) => {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(GAME_KEY) || "null"); } catch {}
  if (!v?.klaim || !v.tiket) return null;
  await loadWelcomeOffer(memberCode);
  const r = await klaimBonus({ game: v.tiket });
  if (r.ok || !/^(error|unavailable|rate_limited|unauthenticated|[45]\d\d)$/.test(r.status)) { try { localStorage.removeItem(GAME_KEY); } catch {} }
  if (r.ok) return r;
  return { ...r, message: r.status === "not_eligible" ? t("Potongan ini untuk akun yang belum pernah membeli Paket Imtihan.")
    : r.status === "coupon_used" ? t("Akun ini sudah pernah mendapat kupon.")
    : r.status === "bad_ticket" ? t("Hadiah mainmu tidak terbaca atau sudah lewat 3 hari. Main 1 ronde lagi lewat talqeeh.id/main, ya.")
    : t("Potongannya belum bisa diaktifkan. Coba lagi sebentar lagi.") };
};
/* { game, story }: bonus yang masih bisa diambil dan lebih murah dari harga yang berlaku sekarang. Pengunjung yang belum masuk: dua-duanya,
   karena akunnya belum diketahui. Yang sudah membeli: tidak ada. */
const useBonusOpen = () => {
  const { session, isFree } = useAuth();
  const [, rerender] = useState(0);
  useEffect(() => {
    if (!session?.code || !isFree) return;
    const f = () => rerender(x => x + 1);
    offerStore.listeners.add(f);
    loadWelcomeOffer(session.code);
    return () => { offerStore.listeners.delete(f); };
  }, [session?.code, isFree]);
  if (!session?.code) return { game: true, story: true };
  const siap = isFree && offerStore.code === session.code;
  return { game: siap && offerStore.game, story: siap && offerStore.story };
};
// true kalau akun gratis ini masih bisa mengklaim kupon follow Instagram.
const useOfferCoupon = () => {
  const { session, isFree } = useAuth();
  const [, rerender] = useState(0);
  useEffect(() => {
    if (!session?.code || !isFree) return;
    const f = () => rerender(x => x + 1);
    offerStore.listeners.add(f);
    loadWelcomeOffer(session.code);
    return () => { offerStore.listeners.delete(f); };
  }, [session?.code, isFree]);
  return !!(session?.code && isFree && offerStore.code === session.code && offerStore.coupon && !offerStore.offer);
};
// Kupon yang sudah diklaim tapi kodenya belum dimasukkan: { code, price, endsAt } atau null.
const useCouponCode = () => {
  const { session, isFree } = useAuth();
  const [, rerender] = useState(0);
  useEffect(() => {
    if (!session?.code || !isFree) return;
    const f = () => rerender(x => x + 1);
    offerStore.listeners.add(f);
    loadWelcomeOffer(session.code);
    return () => { offerStore.listeners.delete(f); };
  }, [session?.code, isFree]);
  const o = session?.code && isFree && offerStore.code === session.code ? offerStore.offer : null;
  return o?.code && Date.parse(o.endsAt) > Date.now() && !couponApplied(o) ? o : null;
};

/* Kode kupon hasil klaim, dengan tombol salin. */
const CouponCodeReveal = ({ offer }) => {
  const toast = useToast();
  const copy = async () => {
    try { await navigator.clipboard.writeText(offer.code); toast.push(t("Kode kupon disalin.")); } catch { toast.push(t("Kode kuponmu: {code}", { code: offer.code })); }
  };
  return (
    <div className="rounded-xl border border-dashed border-gold-400/60 bg-black/40 p-3 text-center">
      <div className="text-[10px] uppercase tracking-wider text-ink-soft">{t("Kode kuponmu")}</div>
      <div className="font-mono text-2xl font-semibold tracking-[0.15em] text-gold-200 my-1 select-all">{offer.code}</div>
      <div className="text-[11px] text-ink-soft">{t("Berlaku untuk akunmu saja · hangus dalam")} <OfferClock endsAt={offer.endsAt}/></div>
      <button onClick={copy} className="btn btn-ghost text-xs px-3 py-1.5 mt-2"><Icon name="copy" className="w-3.5 h-3.5"/> {t("Salin kode")}</button>
    </div>
  );
};

/* Panel kupon di halaman bayar Paket Imtihan: klaim (follow IG) → kode muncul → satu ketukan → harga turun.
   Kupon yang diklaim di browser/HP lain juga muncul di sini, jadi kodenya tidak perlu diketik ulang. */
const ImtihanCouponPanel = ({ autoApply = false }) => {
  const open = useOfferCoupon();
  const pending = useCouponCode();
  const offer = useWelcomeOffer();
  if (offer?.code) {
    return (
      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 px-4 py-3 text-sm text-ink flex items-center gap-2">
        <Icon name="check" className="w-4 h-4 text-emerald-300 flex-shrink-0"/>
        <span>{t("Kupon")} <b className="font-mono">{offer.code}</b> {t("dipakai · hangus dalam")} <OfferClock endsAt={offer.endsAt}/></span>
      </div>
    );
  }
  if (pending) {
    return (
      <div className="rounded-2xl border border-gold-500/30 p-4 space-y-3" style={{ background: "linear-gradient(135deg, rgba(201,168,106,0.12), rgba(62,207,142,0.06))" }}>
        <div className="text-sm font-semibold text-ink">{t("Pakai kupon Paket Imtihan {price}", { price: formatRupiah(pending.price) })}</div>
        <CouponCodeReveal offer={pending}/>
        <button type="button" onClick={() => applyOfferCoupon(pending.code)} className="btn btn-gold w-full text-sm py-2.5 justify-center" data-coupon-apply>
          {t("Pakai kupon · bayar {price}", { price: formatRupiah(pending.price) })}
        </button>
      </div>
    );
  }
  return open ? <InstagramCouponCard compact autoApply={autoApply}/> : null;
};

const DirectImtihanPromo = () => {
  const { session } = useAuth();
  const [retry, setRetry] = useState(0);
  const [status, setStatus] = useState('loading');
  const code = session?.code;
  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    setStatus('loading');
    (async () => {
      try {
        await loadWelcomeOffer(code);
        if (cancelled || offerStore.code !== code) return;
        const response = await window.authFetch("/api/login?action=offer-coupon", {
          method: "POST", body: JSON.stringify({ promo: "imtihan" }),
        });
        const result = await response.json();
        if (cancelled || offerStore.code !== code) return;
        if (!result.ok || !result.offer) {
          setStatus(['coupon_used', 'not_eligible'].includes(result.status) ? 'ineligible' : 'error');
          return;
        }
        offerStore.offer = result.offer;
        offerStore.coupon = false;
        if (result.offer.code) applyOfferCoupon(result.offer.code);
        notifyOffer();
        setStatus('active');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [code, retry]);

  return (
    <div role="status" className="rounded-xl border border-emerald-400/30 p-4 text-sm text-ink">
      {status === 'loading' && t('Mengaktifkan harga promo…')}
      {status === 'active' && t('Promo aktif. Lihat harga akhir di ringkasan pembayaran.')}
      {status === 'ineligible' && t('Akun ini sudah pernah menggunakan promo atau belum memenuhi syarat.')}
      {status === 'error' && <>
        {t('Promo belum bisa diaktifkan.')}{' '}
        <button type="button" className="underline" onClick={() => setRetry(value => value + 1)}>{t('Coba lagi')}</button>
      </>}
    </div>
  );
};

/* Kartu klaim kupon: tiga langkah, unggah screenshot, AI memeriksa, lalu kode kupon acak muncul.
   compact = di panel bayar Gabung. */
const InstagramCouponCard = ({ compact = false, autoApply = false, onClaimed }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failCode, setFailCode] = useState("");
  const inputRef = useRef(null);
  const toast = useToast();
  const { session } = useAuth();
  const settings = useAppSettings();
  const adminWa = String(settings?.whatsapp || "").replace(/\D/g, "");
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type)) { setError(COUPON_ERRORS.bad_image); return; }
    setBusy(true); setError("");
    try {
      const r = await claimOfferCoupon(file);
      if (r.ok) {
        const applied = autoApply && applyOfferCoupon(r.offer.code).ok;
        toast.push(applied ? t("Kupon aktif! Paket Imtihan jadi {price}.", { price: formatRupiah(r.offer.price) }) : t("Terverifikasi! Kode kuponmu {code}.", { code: r.offer.code }));
        onClaimed?.(r.offer);
      }
      else { setError(r.message); setFailCode(String(r.status || "")); }
    } catch { setError(t("Gagal mengirim screenshot. Periksa koneksimu lalu coba lagi.")); setFailCode("jaringan"); }
    setBusy(false);
  };
  return (
    <div className={`rounded-2xl border border-gold-500/30 text-left ${compact ? "p-4" : "p-4 bg-black/30"}`}
      style={compact ? { background: "linear-gradient(135deg, rgba(201,168,106,0.12), rgba(62,207,142,0.06))" } : undefined}>
      {compact && (
        <div className="text-sm font-semibold text-ink mb-1">{t("Kupon Paket Imtihan {price}", { price: formatRupiah(OFFER_COUPON_PRICE) })}</div>
      )}
      {compact && <p className="text-xs text-ink-muted mb-3">{t("Follow Instagram Talqeeh, kirim screenshot-nya, dan harga ini berlaku 24 jam untuk akunmu.")}</p>}
      <ol className="space-y-2 text-sm text-ink">
        <li className="flex gap-2.5"><span className="w-5 h-5 rounded-full bg-gold-400 text-black text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
          <span>{t("Follow")} <a href={TALQEEH_INSTAGRAM} target="_blank" rel="noopener noreferrer" className="text-gold-200 underline underline-offset-2 font-semibold">@talqeeh</a> {t("di Instagram")}</span></li>
        <li className="flex gap-2.5"><span className="w-5 h-5 rounded-full bg-gold-400 text-black text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
          <span>{t("Screenshot profil @talqeeh yang tombolnya sudah")} <b>{t('"Mengikuti"')}</b></span></li>
        <li className="flex gap-2.5"><span className="w-5 h-5 rounded-full bg-gold-400 text-black text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">3</span>
          <span>{t("Unggah screenshot-nya di sini, AI memeriksanya dalam beberapa detik")}</span></li>
      </ol>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={pick}/>
      <div className="flex flex-col sm:flex-row gap-2 mt-4">
        <a href={TALQEEH_INSTAGRAM} target="_blank" rel="noopener noreferrer" onClick={() => window.logFunnel?.("coupon_open_ig", compact ? "gabung" : "popup")}
          className="btn btn-ghost text-sm py-2.5 justify-center flex-1">
          <Icon name="arrowRight" className="w-4 h-4"/> {t("Buka Instagram")}
        </a>
        <button onClick={() => inputRef.current?.click()} disabled={busy}
          className={`btn btn-gold text-sm py-2.5 justify-center flex-1 ${busy ? "opacity-60 cursor-wait" : ""}`}>
          <Icon name={busy ? "refresh" : "upload"} className={`w-4 h-4 ${busy ? "animate-spin" : ""}`}/>
          {busy ? t("Memeriksa…") : t("Unggah screenshot")}
        </button>
      </div>
      {error && <p className="text-xs text-rose-300 mt-2.5" role="alert">{error}</p>}
      {error && adminWa && failCode !== "rate_limited" && failCode !== "coupon_used" && (
        <a href={`https://wa.me/${adminWa}?text=${encodeURIComponent(`Assalamu'alaikum admin, screenshot follow Instagram saya ditolak terus. Akun: ${session?.code || "-"} (${session?.email || "-"}). Kode galat: ${failCode || "-"}. Mohon dibantu ya.`)}`}
          target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-emerald-300 underline underline-offset-2 mt-1.5" data-coupon-help>
          {t("Sudah benar tapi tetap ditolak? Kirim ke admin lewat WhatsApp")}
        </a>
      )}
    </div>
  );
};
const useWelcomeOffer = () => {
  const { session } = useAuth();   // pembeli lama juga: bisa punya kupon dari admin
  const [, rerender] = useState(0);
  useEffect(() => {
    if (!session?.code) return;
    const f = () => rerender(x => x + 1);
    offerStore.listeners.add(f);
    loadWelcomeOffer(session.code);
    // Saat penawaran habis, semua tampilan kembali ke harga biasa tanpa perlu muat ulang.
    const end = offerStore.offer ? Date.parse(offerStore.offer.endsAt) - Date.now() : 0;
    const t = end > 0 && end < 3 * 86400e3 ? setTimeout(f, end + 500) : null;
    return () => { offerStore.listeners.delete(f); if (t) clearTimeout(t); };
  }, [session?.code, offerStore.offer?.endsAt]);
  const o = session?.code && offerStore.code === session.code ? offerStore.offer : null;
  // Penawaran dari kupon baru berlaku setelah kodenya dimasukkan (couponApplied).
  return o && Date.parse(o.endsAt) > Date.now() && couponApplied(o) ? o : null;
};
/* Promo kilat: mulai hitung mundurnya di server (sekali per akun), lalu simpan penawarannya. */
const startFlashOffer = async () => {
  const d = await Promise.resolve(window.authFetch?.("/api/login?action=offer-flash-start", { method: "POST", body: "{}" })).then(r => r?.json()).catch(() => null);
  offerStore.flash = null;
  if (d?.ok && d.offer) offerStore.offer = d.offer;
  notifyOffer();
  return d?.ok ? d.offer : null;
};
const useFlashEligible = () => {
  const { session, isFree } = useAuth();
  const [, rerender] = useState(0);
  useEffect(() => {
    if (!session?.code || !isFree) return;
    const f = () => rerender(x => x + 1);
    offerStore.listeners.add(f);
    loadWelcomeOffer(session.code);
    return () => offerStore.listeners.delete(f);
  }, [session?.code, isFree]);
  return session?.code && isFree && offerStore.code === session.code && !offerStore.offer ? offerStore.flash : null;
};
// Sisa waktu "47:59:12" (atau "04:59" di bawah satu jam), diperbarui tiap detik.
const useClock = (endsAt) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endsAt]);
  if (!endsAt) return null;
  const left = Math.max(0, Date.parse(endsAt) - now);
  const h = Math.floor(left / 3600e3), m = Math.floor((left % 3600e3) / 60e3), s = Math.floor((left % 60e3) / 1000);
  return (h ? [h, m, s] : [m, s]).map(n => String(n).padStart(2, "0")).join(":");
};

const OfferClock = ({ endsAt, className = "" }) => {
  const clock = useClock(endsAt);
  return <span className={`font-mono tabular-nums ${className}`}>{clock}</span>;
};

/* Popup sekali per akun: akun gratis yang belum klaim ditawari kupon follow Instagram. */
const CouponPopup = () => {
  const { profile, session } = useAuth();
  const path = useRoute();
  const eligible = useOfferCoupon();
  const pending = useCouponCode();
  const key = session?.code ? `talqeeh_igcoupon_seen_${session.code}` : null;
  const [seen, setSeen] = useState(true);
  useEffect(() => { if (key) { try { setSeen(localStorage.getItem(key) === "1"); } catch { setSeen(false); } } }, [key]);
  const blocked = !profile || /^\/(admin|seminar|gabung|onboarding)/.test(path) || !!window.readUpgradeOffer?.();
  // Lewat pengatur pop-up (popup-gate.js). Sudah punya kode kupon yang belum dipakai = selangkah lagi bayar → prioritas setara penawaran berjalan.
  const turn = usePopupTurn('coupon', !!(eligible || pending) && !seen && !blocked, pending ? POPUP_PRIORITY.offer : POPUP_PRIORITY.coupon);
  if (!turn) return null;
  const close = () => { setSeen(true); try { localStorage.setItem(key, "1"); } catch {} };
  const use = () => { close(); navigate("/gabung?plan=imtihan"); };
  return (
    <div className="fixed inset-0 z-[135] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="coupon-title">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={close}/>
      <div className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-gold-500/30 p-6 text-center shadow-2xl max-h-[92vh] overflow-y-auto"
        style={{ background: "radial-gradient(120% 80% at 50% 0%, rgba(201,168,106,0.20), transparent 60%), var(--bg-1, #121614)" }}>
        <button onClick={close} aria-label={t("Tutup")} className="absolute top-3 right-3 w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 flex items-center justify-center">
          <Icon name="x" className="w-4 h-4"/>
        </button>
        <div className="text-4xl mb-2" aria-hidden="true">🎟️</div>
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold-300">{t("Kupon follow Instagram")}</div>
        <h2 id="coupon-title" className="font-display text-2xl font-semibold text-ink mt-1 leading-tight">{t("Paket Imtihan cuma {price}", { price: formatRupiah(OFFER_COUPON_PRICE) })}</h2>
        <p className="text-sm text-ink-muted mt-2 mb-4">
          {t("Hemat {saving} dari harga normal {normal}.", { saving: formatRupiah(IMTIHAN_PRICE_IDR - OFFER_COUPON_PRICE), normal: formatRupiah(IMTIHAN_PRICE_IDR) })}
          {" "}{pending ? t("Ketuk Pakai kupon di halaman bayar Paket Imtihan.") : t("Kode kupon berlaku 24 jam setelah kamu dapat.")}
        </p>
        {pending ? (
          <>
            <CouponCodeReveal offer={pending}/>
            <button onClick={use} className="btn btn-gold w-full justify-center text-sm py-3 mt-4">{t("Pakai di halaman bayar")}</button>
          </>
        ) : <InstagramCouponCard/>}
        <button onClick={close} className="text-xs text-ink-soft hover:text-ink-muted mt-4">{t("Nanti saja")}</button>
      </div>
    </div>
  );
};

/* Popup sekali per penawaran: muncul saat akun gratis membuka app selama penawaran berjalan. Belum punya kupon →
   popup kupon. */
const WelcomeOfferPopup = () => {
  const offer = useWelcomeOffer();
  const { profile } = useAuth();
  const path = useRoute();
  const eligible = useOfferCoupon();
  const pending = useCouponCode();
  const flashInfo = useFlashEligible();
  if (offer?.h3) return null;   // pop-up sendiri: components/h3-offer.jsx
  if (offer?.flash || (!offer && flashInfo)) return <FlashOfferPopup offer={offer} info={flashInfo} profile={profile} path={path}/>;
  if (!offer && (eligible || pending)) return <CouponPopup/>;
  return <RunningOfferPopup offer={offer} profile={profile} path={path}/>;
};

/* Bukti sosial dengan angka asli (api/_lib/social-proof.js): mahasiswa satu fakultas & tingkat (dari profil pengunjung)
   dan pembelian 30 hari. Sekali dimuat per sesi; tidak tampil kalau angkanya masih kecil. */
const proofStore = { key: null, data: null, promise: null, listeners: new Set() };
const loadProof = (faculty, level) => {
  const key = `${faculty || ''}:${level || ''}`;
  if (proofStore.key === key && proofStore.promise) return proofStore.promise;
  proofStore.key = key;
  proofStore.promise = fetch('/api/login?action=social-proof', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ faculty, level }) })
    .then(r => r.json()).then(d => { proofStore.data = d?.ok ? d : null; }).catch(() => {}).finally(() => proofStore.listeners.forEach(f => f()));
  return proofStore.promise;
};
const SocialProof = ({ className = '', compact = false }) => {
  const { profile } = useAuth();
  const [, rerender] = useState(0);
  const faculty = profile?.faculty && profile.faculty !== 'umum' ? profile.faculty : '';
  const level = /^[1-5]$/.test(String(profile?.level || '')) ? String(profile.level) : '';
  useEffect(() => {
    const f = () => rerender(x => x + 1);
    proofStore.listeners.add(f);
    loadProof(faculty, level);
    return () => proofStore.listeners.delete(f);
  }, [faculty, level]);
  const d = proofStore.key === `${faculty}:${level}` ? proofStore.data : null;
  const facultyLabel = (window.FACULTIES || []).find(f => f.id === faculty)?.label;
  const lines = d ? proofLines({ ...d, facultyLabel, level }) : [];
  if (!lines.length) return null;
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${compact ? 'justify-center' : ''} ${className}`} data-social-proof>
      {lines.map(l => <span key={l.id} className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted"><span aria-hidden>{l.icon}</span><span>{l.text}</span></span>)}
    </div>
  );
};

/* Promo Akhir Tahun (promo kilat 15 menit, api/_lib/offer.js FLASH_OFFER). Hitung mundur dimulai di server saat pop-up ini
   tampil pertama kali, sekali per akun; memuat ulang halaman tidak mengulang waktunya. Membandingkan langsung dengan
   Paket Imtihan harga normal. */
const FlashOfferPopup = ({ offer, info, profile, path }) => {
  const key = offer ? `talqeeh_offer_seen_${offer.endsAt}` : null;
  const [seen, setSeen] = useState(false);
  const [starting, setStarting] = useState(false);
  const startedRef = useRef(false);
  useEffect(() => { if (key) { try { setSeen(localStorage.getItem(key) === "1"); } catch {} } }, [key]);
  const blocked = !profile || !profile.onboarded || /^\/(admin|seminar|gabung|onboarding)/.test(path) || !!window.readUpgradeOffer?.();
  /* Sekali per akun: pop-up hanya tampil untuk akun yang promonya belum dimulai (info), lalu tetap terbuka setelah
     promonya dimulai oleh pop-up ini. Promo yang sudah berjalan (muat ulang / perangkat lain) tidak memunculkan pop-up lagi;
     cukup banner hitung mundur di atas. */
  const [mine, setMine] = useState(false);
  const turn = usePopupTurn('flash', (mine ? !!offer : !offer && !!info) && !seen && !blocked);
  useEffect(() => {
    if (!turn || offer || startedRef.current) return;
    startedRef.current = true; setStarting(true); setMine(true);
    window.logFunnel?.("paywall", "flash_offer");
    startFlashOffer().finally(() => setStarting(false));
  }, [turn, offer]);
  const clockLeft = offer ? Date.parse(offer.endsAt) - Date.now() : 1;
  const tokens = useTokens();
  if (!turn) return null;
  const close = () => { setSeen(true); if (key) { try { localStorage.setItem(key, "1"); } catch {} } };
  if (!offer) return starting ? <div className="fixed inset-0 z-[135] bg-black/75 flex items-center justify-center"><div className="text-sm text-ink-muted animate-pulse">{t("Menyiapkan promo…")}</div></div> : null;
  const take = () => { window.logFunnel?.("click_pay", "flash_popup"); close(); navigate("/gabung?plan=imtihan"); };
  const normal = offer.normal || IMTIHAN_PRICE_IDR;
  const pack = tokens?.imtihanPack;
  // Angka paket normal dari server (sama dengan yang dipakai saat menagih); cadangan: setting token di browser.
  const nTok = offer.normalTokens || pack?.tokens || 0, nRef = offer.normalRefill ?? pack?.refill ?? 0;
  const fmtT = (n) => `${Number(n || 0).toLocaleString("id-ID")}`;
  const per1k = (price, tok) => (tok ? Math.round(price / tok * 1000) : 0);
  const nPer = per1k(normal, nTok), pPer = per1k(offer.price, offer.tokens);
  const cheaperPct = nPer && pPer ? Math.round((1 - pPer / nPer) * 100) : 0;
  const extra = nTok ? offer.tokens - nTok : 0;
  const Up = ({ children }) => <span className="ml-1 inline-block text-[10px] font-bold rounded px-1 py-px bg-emerald-500/20 text-emerald-200 align-middle">{children}</span>;
  const rows = [
    [t("Harga"), <span className="line-through">{formatRupiah(normal)}</span>, <><b className="text-gold-100">{formatRupiah(offer.price)}</b><Up>-{formatRupiah(normal - offer.price).replace('Rp', '').trim()}</Up></>],
    [t("Token bulan ini"), nTok ? fmtT(nTok) : "—", <><b className="text-emerald-200">{fmtT(offer.tokens)}</b>{extra > 0 && <Up>+{fmtT(extra)}</Up>}</>],
    [t("Harga per 1.000 token"), nPer ? formatRupiah(nPer) : "—", <><b className="text-emerald-200">{formatRupiah(pPer)}</b>{cheaperPct > 0 && <Up>{t("{pct}% lebih murah", { pct: cheaperPct })}</Up>}</>],
    [t("Bulan depan"), nRef ? t("isi ulang jadi {n}", { n: fmtT(nRef) }) : "—", <b className="text-emerald-200">{t("isi ulang jadi {n}", { n: fmtT(offer.refill) })}</b>],
    [t("Library & bank soal"), t("selamanya"), <b className="text-ink">{t("selamanya")}</b>],
  ];
  return (
    <div className="fixed inset-0 z-[135] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="flash-title" data-flash-popup>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={close}/>
      <div className="relative w-full sm:max-w-md max-h-[100dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl border border-rose-400/40 p-5 sm:p-6 pb-[max(20px,env(safe-area-inset-bottom))] text-center shadow-2xl"
        style={{ background: "radial-gradient(120% 70% at 50% 0%, rgba(244,63,94,0.22), transparent 60%), radial-gradient(90% 60% at 50% 100%, rgba(201,168,106,0.16), transparent 60%), var(--bg-1, #121614)" }}>
        <button onClick={close} aria-label={t("Tutup")} className="absolute top-3 right-3 w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 flex items-center justify-center">
          <Icon name="x" className="w-4 h-4"/>
        </button>
        <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-rose-500 text-white text-[11px] font-bold uppercase tracking-wider">⚡ {offer.name || t("Promo Akhir Tahun")}</div>
        <h2 id="flash-title" className="font-display text-[26px] font-semibold text-ink mt-3 leading-tight">{t("Paket Imtihan cuma {price}", { price: formatRupiah(offer.price) })}</h2>
        <p className="text-sm text-ink-muted mt-1.5">{extra > 0
          ? t("Lebih murah {saving} dan dapat {n} token lebih banyak dari Paket Imtihan biasa.", { saving: formatRupiah(normal - offer.price), n: fmtT(extra) })
          : t("Lebih murah {saving} dari Paket Imtihan biasa.", { saving: formatRupiah(normal - offer.price) })}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5" data-flash-perks>
          <span className="text-[11.5px] font-semibold rounded-full px-2.5 py-1 bg-gold-500/15 text-gold-100 border border-gold-500/30">💸 {t("Hemat {saving}", { saving: formatRupiah(normal - offer.price) })}</span>
          {extra > 0 && <span className="text-[11.5px] font-semibold rounded-full px-2.5 py-1 bg-emerald-500/15 text-emerald-100 border border-emerald-500/30">🎁 +{fmtT(extra)} token</span>}
          {cheaperPct > 0 && <span className="text-[11.5px] font-semibold rounded-full px-2.5 py-1 bg-emerald-500/15 text-emerald-100 border border-emerald-500/30">⚡ {t("{pct}% lebih murah per token", { pct: cheaperPct })}</span>}
        </div>
        <SocialProof compact className="mt-3"/>
        <div className="mt-2 text-[12px] text-emerald-200">🛡️ {t("Termasuk Garansi Siap Imtihan: ikuti rencananya, tidak terbantu = token kembali.")}</div>
        <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-100 leading-snug" data-flash-once>
          ⚠️ {t("Promo ini cuma muncul sekali untuk akunmu. Setelah waktunya habis, promo hilang dan tidak akan ditawarkan lagi.")}
        </div>
        <div className={`mt-3 rounded-2xl border py-2.5 ${clockLeft < 60e3 ? 'border-rose-400/60 bg-rose-500/15' : 'border-rose-400/30 bg-black/30'}`}>
          <div className="text-[10px] uppercase tracking-wider text-rose-200 mb-0.5">{t("Promo hangus dalam")}</div>
          <OfferClock endsAt={offer.endsAt} className="text-5xl font-bold text-rose-100"/>
          <div className="text-[10.5px] text-ink-soft mt-0.5">{t("berlaku {m} menit · sekali seumur akun", { m: offer.minutes || 15 })}</div>
        </div>
        <div className="mt-4 rounded-2xl border border-white/10 overflow-hidden text-[12.5px]" data-flash-compare>
          <div className="grid grid-cols-[0.95fr_0.9fr_1.15fr] bg-white/[0.04] text-[10.5px] uppercase tracking-wider">
            <div className="px-2 py-2 text-left text-ink-soft"></div><div className="px-2 py-2 text-ink-soft">{t("Paket biasa")}</div><div className="px-2 py-2 text-gold-100 font-bold bg-gold-500/[0.12]">⚡ {t("Promo Akhir Tahun")}</div>
          </div>
          {rows.map(([k, a, b]) => (
            <div key={k} className="grid grid-cols-[0.95fr_0.9fr_1.15fr] border-t border-white/[0.06]">
              <div className="px-2 py-2 text-left text-ink-muted">{k}</div><div className="px-2 py-2 text-ink-soft">{a}</div><div className="px-2 py-2 bg-gold-500/[0.07]">{b}</div>
            </div>
          ))}
        </div>
        <div className="sticky -bottom-5 sm:-bottom-6 -mx-5 sm:-mx-6 px-5 sm:px-6 pt-3 pb-1 mt-3" style={{ background: "linear-gradient(transparent, var(--bg-1, #121614) 30%)" }}>
          <button onClick={take} className="btn btn-gold w-full justify-center text-sm py-3.5" data-flash-take>{t("Ambil Promo")} · {formatRupiah(offer.price)} · <OfferClock endsAt={offer.endsAt}/></button>
          <button onClick={close} className="text-xs text-ink-soft hover:text-ink-muted mt-2.5 mb-1">{t("Lewati promo (tidak akan muncul lagi setelah waktunya habis)")}</button>
        </div>
      </div>
    </div>
  );
};
const RunningOfferPopup = ({ offer, profile, path }) => {
  const { canUpgrade } = useAuth();
  const key = offer ? `talqeeh_offer_seen_${offer.endsAt}` : null;
  const [seen, setSeen] = useState(false);
  useEffect(() => { if (key) { try { setSeen(localStorage.getItem(key) === "1"); } catch {} } }, [key]);
  // Pengguna baru: tunggu sampai onboarding selesai; tawaran paket setelah onboarding sudah memuat harga ini.
  const blocked = !profile || /^\/(admin|seminar|gabung|onboarding)/.test(path) || !!window.readUpgradeOffer?.();
  const turn = usePopupTurn('offer', !!offer && !seen && !blocked);
  if (!turn) return null;
  const close = () => { setSeen(true); try { localStorage.setItem(key, "1"); } catch {} };
  const take = () => { window.logFunnel?.("click_pay", "offer_popup"); close(); navigate("/gabung?plan=imtihan"); };
  const saving = IMTIHAN_PRICE_IDR - offer.price;
  return (
    <div className="fixed inset-0 z-[135] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="offer-title">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={close}/>
      <div className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-gold-500/30 p-6 text-center shadow-2xl"
        style={{ background: "radial-gradient(120% 80% at 50% 0%, rgba(201,168,106,0.20), transparent 60%), var(--bg-1, #121614)" }}>
        <button onClick={close} aria-label={t("Tutup")} className="absolute top-3 right-3 w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 flex items-center justify-center">
          <Icon name="x" className="w-4 h-4"/>
        </button>
        <div className="text-4xl mb-2" aria-hidden="true">🎁</div>
        <div className="text-[11px] uppercase tracking-[0.2em] text-gold-300">{t("Hadiah khusus akunmu")}</div>
        <h2 id="offer-title" className="font-display text-2xl font-semibold text-ink mt-1 leading-tight">{t("Paket Imtihan cuma {price}", { price: formatRupiah(offer.price) })}</h2>
        <p className="text-sm text-ink-muted mt-2">
          {t("Hemat {saving} dari harga normal {normal}.", { saving: formatRupiah(saving), normal: formatRupiah(IMTIHAN_PRICE_IDR) })}{" "}
          {t("Harga ini hanya untukmu dan hangus otomatis saat waktunya habis.")}
        </p>
        <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 py-4">
          <div className="text-[10px] uppercase tracking-wider text-ink-soft mb-1">{t("Berakhir dalam")}</div>
          <OfferClock endsAt={offer.endsAt} className="text-4xl font-semibold text-gold-200"/>
          <div className="text-[10px] text-ink-soft mt-1">{t("jam : menit : detik")}</div>
        </div>
        <ul className="mt-4 space-y-1.5 text-left text-sm text-ink">
          {[t("Talkhis otomatis muqarrar + PDF siap cetak"), t("Live Caption: terjemah kuliah duktur secara langsung"),
            // Tawaran yang membawa token sendiri (hadiah untuk yang belum jadi bayar) menampilkan token yang benar-benar ditagih.
            offer.tokens ? (Number(offer.refill) > 0 ? t("{n} token AI + bulan depan diisi sampai {refill}", { n: formatTokens(offer.tokens), refill: formatTokens(offer.refill) }) : t("{n} token AI (tidak hangus)", { n: formatTokens(offer.tokens) })) : `${imtihanAi()}`,
            canUpgrade ? t("Library {n} maddah + bank soal, selamanya", { n: CATALOG.maddah }) : t("Langsung ditambahkan ke token yang kamu punya")].map(item => (
            <li key={item} className="flex gap-2"><Icon name="check" className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5"/>{item}</li>
          ))}
        </ul>
        <button onClick={take} className="btn btn-gold w-full justify-center text-sm py-3 mt-5">{t("Ambil harga {price} sekarang", { price: formatRupiah(offer.price) })}</button>
        <button onClick={close} className="text-xs text-ink-soft hover:text-ink-muted mt-3">{t("Nanti saja")}</button>
      </div>
    </div>
  );
};

/* Bar promo di bawah header: satu desain untuk semua promo. Emas polos dengan tulisan hijau tua di tema gelap maupun terang.
   HP: harga di baris pertama, rincian (children) di baris kedua. Laptop: satu baris di tengah. */
const BarPromo = ({ label, judul = "Paket Imtihan", harga, coret, cta, onTake, onClose, children, ...rest }) => (
  <div className="relative z-[5] bg-[#e9c46a] py-2 text-[#0a2419]" {...rest}>
    <div className="container-x flex items-center sm:justify-center gap-3 sm:gap-5">
      <div className="min-w-0 flex-1 sm:flex-none flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-4 leading-snug">
        {label && <b className="hidden lg:inline text-sm">{label}</b>}
        <span className="flex flex-wrap items-baseline gap-x-1.5 text-[15px] sm:text-base font-bold">
          {judul}
          {harga && <b className="font-extrabold whitespace-nowrap">{harga}</b>}
        </span>
        <span className="flex flex-wrap gap-x-2.5 text-[13px] sm:text-sm sm:gap-x-4">{coret && <s className="whitespace-nowrap">{coret}</s>}{children}</span>
      </div>
      <button type="button" onClick={onTake}
        className="shrink-0 rounded-lg bg-[#0c2a1f] px-4 py-3 text-sm font-bold leading-none whitespace-nowrap text-[#ffffff] transition-colors hover:bg-[#14503a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0c2a1f]">{cta}</button>
      {onClose && <button type="button" onClick={onClose} aria-label={t("Tutup banner event")} className="-mx-2 grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-[#0c2a1f]/10"><Icon name="x" className="w-4 h-4"/></button>}
    </div>
  </div>
);

/* Bar promo untuk pengunjung, akun gratis, dan member trial (member Library berbayar tidak bisa membeli Paket Imtihan).
   Selama penawaran pribadi berjalan, isinya berganti menjadi hitung mundur pribadi. */
const EventBanner = () => {
  const { session, canUpgrade } = useAuth();
  const flashPromo = useFlashPromo();
  const flashEligible = useFlashEligible();
  const path = useRoute();
  const left = usePromoCountdown();
  const offer = useWelcomeOffer();
  const couponOpen = useOfferCoupon();
  const pendingCoupon = useCouponCode();
  const [hidden, setHidden] = useState(() => { try { return sessionStorage.getItem("talqeeh_event_hide") === IMTIHAN_PROMO.endsAt; } catch { return false; } });
  const ambil = (sumber, plan = "imtihan") => () => { window.logFunnel?.("view_join", sumber); navigate(`/gabung?plan=${plan}`); };
  const langsungBayar = (sumber) => () => { window.logFunnel?.("click_pay", sumber); navigate(DIRECT_PAY_PATH); };
  if (offer?.h3 && !/^\/(admin|seminar|gabung)/.test(path)) {
    return (
      <BarPromo label={offer.name} harga={formatRupiah(offer.price)} coret={formatRupiah(offer.normal)} cta={t("Ambil")} onTake={langsungBayar("h3_banner")} data-h3-banner>
        <span className="hidden sm:inline whitespace-nowrap">+{formatTokens(offer.tokens)} token</span>
        <span className="whitespace-nowrap">{t("tinggal")} <CampaignCountdown compact endsAt={offer.endsAt}/></span>
      </BarPromo>
    );
  }
  if (offer && !/^\/(admin|seminar|gabung)/.test(path)) {
    return (
      <BarPromo label={offer.flash ? t("Akhir Tahun") : t("Hadiah")} harga={formatRupiah(offer.price)} coret={formatRupiah(IMTIHAN_PRICE_IDR)} cta={t("Ambil")} onTake={ambil("offer_banner")}>
        <span className="hidden sm:inline">{offer.flash ? t("+ {n} token · cuma sekali", { n: Number(offer.tokens).toLocaleString("id-ID") }) : offer.tokens ? t("+ {n} token · khusus untukmu", { n: Number(offer.tokens).toLocaleString("id-ID") }) : t("khusus untukmu")}</span>
        <span>{t("hangus dalam")} <b className="whitespace-nowrap"><OfferClock endsAt={offer.endsAt}/></b></span>
      </BarPromo>
    );
  }
  if (pendingCoupon && !/^\/(admin|seminar|gabung)/.test(path)) {
    return (
      <BarPromo label={t("Kupon")} judul={<span>{t("Kode")} {pendingCoupon.code}</span>} cta={t("Pakai")} onTake={ambil("coupon_code_banner")}>
        <span>{t("siap dipakai · hangus dalam")} <b className="whitespace-nowrap"><OfferClock endsAt={pendingCoupon.endsAt}/></b></span>
      </BarPromo>
    );
  }
  if (couponOpen && !left && !/^\/(admin|seminar|gabung)/.test(path)) {
    return (
      <BarPromo label={t("Kupon")} harga={formatRupiah(OFFER_COUPON_PRICE)} coret={formatRupiah(IMTIHAN_PRICE_IDR)} cta={t("Klaim")} onTake={ambil("coupon_banner")}>
        <span>{t("untuk yang follow Instagram @talqeeh")}</span>
      </BarPromo>
    );
  }
  // Promo Akhir Tahun: pengunjung & akun gratis yang belum memakainya. Pengunjung dari tautan mitra memakai harga mitranya.
  if (flashPromo && !left && (session ? flashEligible : !window.readAffiliateRef?.()) && !/^\/(admin|seminar|gabung|promo)/.test(path)) {
    return (
      <BarPromo label={flashPromo.name} harga={formatRupiah(flashPromo.price)} coret={formatRupiah(flashPromo.normal)} cta={t("Ambil")} onTake={flashPromo.h3 ? langsungBayar("h3_banner") : ambil("flash_banner")} data-flash-banner>
        <span className="hidden sm:inline whitespace-nowrap">+{formatTokens(flashPromo.tokens)} token</span>
        <span className="whitespace-nowrap">{t("tinggal")} <CampaignCountdown compact endsAt={flashPromo.endsAt}/></span>
      </BarPromo>
    );
  }
  const rombongan = rombonganEvent(window.getAppSettings?.());
  if (!left && rombongan && !hidden && !/^\/(admin|seminar|gabung|rombongan)/.test(path)) {
    const best = rombongan.sizes[rombongan.sizes.length - 1];
    return (
      <BarPromo label={t("Rombongan")} judul={rombongan.name} cta={t("Lihat")} onTake={ambil("rombongan_banner", "rombongan")} onClose={() => setHidden(true)}>
        <span>{t("Paket Imtihan bareng teman, mulai")} <b className="whitespace-nowrap">{t("{price}/orang", { price: formatRupiah(best.perSeat) })}</b></span>
        <span>{t("sampai {date}", { date: rombongan.endLabel })}</span>
      </BarPromo>
    );
  }
  if (!left || hidden || (session && !canUpgrade) || /^\/(admin|seminar|gabung)/.test(path)) return null;
  const close = () => { setHidden(true); try { sessionStorage.setItem("talqeeh_event_hide", IMTIHAN_PROMO.endsAt); } catch {} };
  return (
    <BarPromo harga={formatRupiah(IMTIHAN_PROMO.price)} coret={formatRupiah(IMTIHAN_PRICE_IDR)} cta={t("Ambil")} onTake={ambil("event_banner")} onClose={close}>
      <span>{IMTIHAN_PROMO.name}</span>
      <span>{t("tinggal")} <b className="whitespace-nowrap">{Date.parse(IMTIHAN_PROMO.endsAt) - Date.now() < 48 * 3600e3 ? <OfferClock endsAt={IMTIHAN_PROMO.endsAt}/> : left}</b></span>
    </BarPromo>
  );
};

// Manfaat AI Study Partner — hanya fitur yang memang ada di aplikasi.
const AI_BUNDLE_FEATURES = [
  t("Tanya AI langsung di Talqeeh — tanpa salin-tempel ke ChatGPT, dijawab sesuai muqarrar & jurusanmu"),
  t("Live Caption: dengar kuliah duktur, langsung muncul transkrip Arab + terjemah Indonesia — paham fushah & 'ammiyah Mesir"),
  t("Unggah diktat, PDF scan, slide, foto, atau rekaman kuliah duktur"),
  t("Ringkasan gaya kitab, peta konsep taqsimat, flashcard, dan kuis dari materimu sendiri"),
  t("Talkhis otomatis muqarrar dalam bahasa Arab + PDF siap cetak"),
  t("Terjemah & i'rab kalimat Arab, harakat otomatis, mufradat lengkap dengan wazan"),
  t("Tutor yang mengajar dari materimu dan memperkuat bagian yang masih sering salah"),
  t("Latihan tahriri dinilai AI + simulasi ujian syafawi dengan suara"),
];

// Rincian harga paket: total besar, lalu apa yang didapat dan apa yang terjadi setelah 30 hari.
const AiBundleBreakdown = ({ bundle, className = "" }) => bundle ? (
  <div className={`rounded-xl border border-white/10 bg-black/20 p-3.5 text-[13px] ${className}`}>
    <div className="flex items-start justify-between gap-3">
      <span className="text-ink-muted"><span className="text-ink">Library</span> · {t("akses selamanya")}</span>
      <span className="text-ink tabular-nums flex-shrink-0">{formatRupiah(LIBRARY_PRICE_IDR)}</span>
    </div>
    <div className="flex items-start justify-between gap-3 mt-1.5">
      <span className="text-ink-muted"><span className="text-ink">AI Study Partner</span> · {t("30 hari penuh")}</span>
      <span className="text-ink tabular-nums flex-shrink-0">{formatRupiah(bundle.ai)}</span>
    </div>
    <div className="flex items-start justify-between gap-3 mt-2 pt-2 border-t border-white/10 font-semibold">
      <span className="text-ink">{t("Total sekali bayar")}</span>
      <span className="text-emerald-300 tabular-nums flex-shrink-0">{formatRupiah(bundle.total)}</span>
    </div>
    <p className="text-[11.5px] text-ink-soft leading-relaxed mt-2.5">
      {t("Setelah 30 hari, Library tetap milikmu selamanya. AI Partner bisa diperpanjang {price}/30 hari kapan saja — tanpa potongan otomatis, sisa hari tidak hangus.", { price: formatRupiah(AI_RENEW_PRICE_IDR) })}
    </p>
  </div>
) : null;

// Rincian Paket Imtihan: isi paket, perbandingan dengan beli terpisah, dan yang terjadi setelah masanya habis.
/* Model token (api/_lib/tokens.js). useTokens() = null selama model token belum berlaku → halaman memakai paket lama.
   packs: paket token yang dijual; small/big: paket termurah & terbesar; imtihan: token di Paket Imtihan (= paket besar,
   tapi harga kupon/mitra/kekeluargaan berlaku); guide: perkiraan token per pemakaian. */
const useTokens = () => {
  const tk = useAppSettings().tokens;
  if (!tk || !Array.isArray(tk.packs) || !tk.packs.length) return null;
  const packs = [...tk.packs].sort((a, b) => a.price - b.price);
  const addons = Array.isArray(tk.addons) ? [...tk.addons].sort((a, b) => a.price - b.price) : [];
  const big = packs[packs.length - 1];
  // Paket Imtihan (plan 'imtihan') = paket besar: token bulan pertama + isi ulang bulanan.
  const imtihanPack = { name: big.name || 'Paket Imtihan', tokens: tk.imtihan || big.tokens, months: tk.imtihanMonths || big.months || 1, refill: tk.imtihanRefill ?? big.refill ?? 0 };
  return { packs, addons, small: packs[0], big, imtihan: imtihanPack.tokens, imtihanPack, freeName: tk.freeName || t('Coba Gratis'), free: tk.free || 0, guide: tk.guide || {}, mawaris: tk.mawaris || 300, talkhisTopic: tk.talkhisTopic || 0 };
};
const formatTokens = (n) => Number(n || 0).toLocaleString("id-ID");
/* Isi paket token dalam kalimat: "35.000 token" atau "75.000 token + bulan depan diisi ulang jadi 35.000".
   short: versi ringkas untuk label kecil. */
const packMonthly = (p) => (Number(p?.months) || 1) > 1 && Number(p?.refill) > 0;
const packText = (p, { short = false } = {}) => {
  if (!p) return "";
  if (!packMonthly(p)) return `${formatTokens(p.tokens)} token`;
  const more = Number(p.months) - 1;
  return short
    ? t("{n} token + bulan depan diisi sampai {refill}", { n: formatTokens(p.tokens), refill: formatTokens(p.refill) })
    : more === 1
      ? t("{n} token, lalu bulan depan diisi ulang jadi {refill}", { n: formatTokens(p.tokens), refill: formatTokens(p.refill) })
      : t("{n} token, lalu {more} bulan berikutnya diisi ulang jadi {refill}", { n: formatTokens(p.tokens), more, refill: formatTokens(p.refill) });
};
// Kira-kira apa yang didapat dari sejumlah token (untuk teks paket). Angka dibulatkan ke bawah.
const tokenExamples = (n, guide = {}) => {
  const per = (k, d) => Math.max(1, guide[k] || d);
  return { chat: Math.floor(n / per("chat", 100) / 10) * 10, liveHours: Math.floor(n / per("livePerMinute", 70) / 60), talkhis: Math.floor(n / per("talkhis", 15000)) };
};
// Bagian AI Paket Imtihan dalam teks: "AI Partner 60 hari" (paket lama) atau "60.000 token AI" (model token).
// pack: isi khusus pembelian ini (promo/mitra); kosong = Paket Imtihan biasa.
const imtihanAi = (pack) => {
  const tk = getAppSettings()?.tokens;
  if (!tk) return t("AI Partner {days} hari", { days: IMTIHAN_AI_DAYS });
  const p = pack?.tokens ? pack : { tokens: tk.imtihan, months: tk.imtihanMonths || 1, refill: tk.imtihanRefill || 0 };
  return packMonthly(p)
    ? t("{n} token AI + bulan depan diisi sampai {refill}", { n: formatTokens(p.tokens), refill: formatTokens(p.refill) })
    : t("{n} token AI (tidak hangus)", { n: formatTokens(p.tokens) });
};
const TOKEN_RULES = t("Semua fitur AI memakai token sesuai pemakaiannya. Token tidak hangus, dan bisa dibeli lagi kapan saja.");

const ImtihanBreakdown = ({ bundle, className = "" }) => { const tokens = useTokens(); return bundle ? (
  <div className={`rounded-xl border border-white/10 bg-black/20 p-3.5 text-[13px] ${className}`}>
    <div className="flex items-start justify-between gap-3">
      <span className="text-ink-muted"><span className="text-ink">Library</span> · {t("akses selamanya")}</span>
      <span className="text-ink tabular-nums flex-shrink-0">{formatRupiah(LIBRARY_PRICE_IDR)}</span>
    </div>
    <div className="flex items-start justify-between gap-3 mt-1.5">
      <span className="text-ink-muted">{tokens ? <><span className="text-ink">Token AI</span> · {packText(tokens.imtihanPack, { short: true })}{packMonthly(tokens.imtihanPack) ? '' : ', ' + t('tidak hangus')}</> : <><span className="text-ink">AI Study Partner</span> · {t("{days} hari, sepuasnya", { days: IMTIHAN_AI_DAYS })}</>}</span>
      <span className="text-ink tabular-nums flex-shrink-0">{formatRupiah(bundle.aiPart)}</span>
    </div>
    <div className="flex items-start justify-between gap-3 mt-2 pt-2 border-t border-white/10 font-semibold">
      <span className="text-ink">{t("Total sekali bayar")}</span>
      <span className="text-emerald-300 tabular-nums flex-shrink-0">
        {bundle.promo && <span className="line-through text-ink-soft font-normal mr-1.5">{formatRupiah(bundle.promo.normal)}</span>}
        {formatRupiah(bundle.total)}
      </span>
    </div>
    {bundle.promo && (
      <div className="text-[12px] text-gold-300 mt-1.5">{bundle.promo.endLabel ? t("Harga {name} — sampai {date}", { name: bundle.promo.name, date: bundle.promo.endLabel }) : t("Harga {name}", { name: bundle.promo.name })}</div>
    )}
    {bundle.saving && !tokens && (
      <div className="text-[12px] text-emerald-300/90 mt-1.5">
        {t("Beli terpisah {separate} → hemat {saving} ({pct}%)", { separate: formatRupiah(bundle.separate), saving: formatRupiah(bundle.saving), pct: bundle.savingPct })}
      </div>
    )}
    <p className="text-[11.5px] text-ink-soft leading-relaxed mt-2.5">
      {tokens
        ? `${t("Library milikmu selamanya.")} ${TOKEN_RULES} ${t("Tanpa potongan otomatis.")}`
        : t("Setelah {days} hari, Library tetap milikmu selamanya. AI Partner bisa diperpanjang {price}/30 hari kapan saja — tanpa potongan otomatis.", { days: IMTIHAN_AI_DAYS, price: formatRupiah(AI_RENEW_PRICE_IDR) })}
    </p>
  </div>
) : null; };
const DEFAULT_ADMIN_WA = "6281311506025";
const PAYMENT_WAIT_LIMIT_MS = 10 * 60 * 1000;

const StepList = ({ items }) => (
  <ol className="text-sm text-ink-muted space-y-2.5">
    {items.map((item, i) => (
      <li key={i} className="flex items-start gap-2.5">
        <span className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-semibold text-emerald-200"
          style={{ background: "rgba(62,207,142,0.15)", border: "1px solid rgba(62,207,142,0.3)" }}>{i + 1}</span>
        <span className="leading-relaxed">{item}</span>
      </li>
    ))}
  </ol>
);

/* ---------------- Dinding upgrade untuk akun gratis ---------------- */
const FREE_WALL_COPY = {
  "/siap-imtihan":   { title: "Siap Imtihan", desc: t("Bank soal lengkap dengan prompt jawaban, 4 mode latihan gaya ujian Azhar, dan Bedah Talkhisan.") },
  "/paths":          { title: "Learning Path & Muqaranah", desc: t("Jalur belajar bertahap dan perbandingan qoul ulama 4 madzhab.") },
  "/prompt-library": { title: "Prompt Library", desc: t("{n} template prompt yang disesuaikan dengan tingkat dan gaya belajarmu.", { n: CATALOG.prompts }) },
  "/tools":          { title: "Tool Guide", desc: t("Panduan memilih dan memakai AI yang tepat untuk tiap kebutuhan belajar.") },
  "/s2-maddah":      { title: "Maddah S2", desc: t("Template prompt khusus mahasiswa pascasarjana: risalah, literatur, presentasi.") },
};

const FreeUpgradeWall = ({ path }) => {
  const key = Object.keys(FREE_WALL_COPY).find(p => path === p || path.startsWith(p + "/") || path.startsWith(p + "?"));
  const copy = FREE_WALL_COPY[key] || { title: t("Fitur Library"), desc: t("Fitur ini termasuk dalam paket Library.") };
  return (
    <div className="page-enter container-x py-10 md:py-16 max-w-2xl">
      <div className="card-glass-strong p-7 md:p-10 text-center" style={{ border: "1px solid rgba(201,168,106,0.3)" }}>
        <div className="w-14 h-14 rounded-2xl mx-auto mb-5 flex items-center justify-center bg-gold-500/12 border border-gold-500/25">
          <Icon name="crown" className="w-6 h-6 text-gold-300"/>
        </div>
        <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-2">{t("Khusus paket Library")}</div>
        <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-3">{copy.title}</h1>
        <p className="text-ink-muted leading-relaxed mb-6">{copy.desc}</p>
        <ul className="text-left text-sm text-ink space-y-2 max-w-sm mx-auto mb-7">
          {LIBRARY_FEATURES.slice(0, 5).map(f => (
            <li key={f} className="flex items-start gap-2.5"><Icon name="check" className="w-4 h-4 mt-0.5 text-gold-400 flex-shrink-0"/>{f}</li>
          ))}
        </ul>
        <button onClick={() => navigate("/gabung?plan=library")} className="btn btn-gold px-7 py-3.5 text-base font-semibold">
          {t("Upgrade ke Library")} · {LIBRARY_PRICE}
        </button>
        <div className="mt-4">
          <button onClick={() => navigate("/dashboard")} className="text-sm text-ink-soft hover:text-ink">{t("Kembali ke Beranda")}</button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Maddah untuk akun gratis: Nahwu + 1 maddah pilihan ---------------- */
const FREE_SAMPLE_MADDAH = "nahwu";
const canOpenMaddahFree = (id, profile) => id === FREE_SAMPLE_MADDAH || (!!profile?.freeMaddahId && id === profile.freeMaddahId);
// true kalau maddah ini terkunci untuk sesi sekarang.
const isMaddahLocked = (id, session, profile) => session?.tier === "free" && !canOpenMaddahFree(id, profile);

const FreeMaddahGate = ({ maddah, backPath, backLabel }) => {
  const { profile, saveProfile } = useAuth();
  const chosenId = profile?.freeMaddahId;
  const chosen = chosenId && (window.getMaddahById?.(chosenId) || window.getMahadMaddahById?.(chosenId));
  const promptCount = Object.values(maddah.prompts || {}).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0);

  const pick = () => {
    if (!confirm(t('Jadikan "{name}" maddah gratismu? Pilihan ini tidak bisa diganti.', { name: maddah.name }))) return;
    saveProfile({ ...profile, freeMaddahId: maddah.id });
  };

  return (
    <div className="page-enter container-x py-6 md:py-10 max-w-3xl">
      <button onClick={() => navigate(backPath)} className="text-sm text-ink-soft hover:text-ink inline-flex items-center gap-2 mb-5">← {backLabel}</button>
      <div className="arabic-display text-gold-300 text-4xl md:text-5xl mb-2" style={{ direction: "rtl" }}>{maddah.nameArabic}</div>
      <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink mb-3">{maddah.name}</h1>
      <p className="text-ink-muted leading-relaxed mb-6">{maddah.description}</p>

      <div className="card-glass-strong p-6 md:p-8 text-center" style={{ border: "1px solid rgba(201,168,106,0.3)" }}>
        <div className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-gold-500/12 border border-gold-500/25">
          <Icon name="crown" className="w-5 h-5 text-gold-300"/>
        </div>
        <div className="text-sm text-ink mb-1">{t("{n} template prompt siap pakai di maddah ini", { n: promptCount })}</div>
        {!chosenId ? (
          <>
            <p className="text-sm text-ink-muted leading-relaxed mb-5 max-w-md mx-auto">
              {t("Akun gratis bisa membuka Nahwu dan 1 maddah pilihan. Mau pilih maddah ini?")}
            </p>
            <div className="flex gap-2 justify-center flex-wrap">
              <button onClick={pick} className="btn btn-primary text-sm px-5 py-2.5">{t("Jadikan maddah gratisku")}</button>
              <button onClick={() => navigate("/gabung?plan=library")} className="btn btn-gold text-sm px-5 py-2.5">{t("Buka semua")} · {LIBRARY_PRICE}</button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-ink-muted leading-relaxed mb-5 max-w-md mx-auto">
              {t("Maddah gratismu:")} <span className="text-ink">{chosen?.name || chosenId}</span>. {t("Upgrade ke Library untuk membuka semua {n} maddah.", { n: CATALOG.maddah })}
            </p>
            <div className="flex gap-2 justify-center flex-wrap">
              <button onClick={() => navigate("/gabung?plan=library")} className="btn btn-gold text-sm px-5 py-2.5">{t("Upgrade ke Library")} · {LIBRARY_PRICE}</button>
              <button onClick={() => navigate((window.getMaddahById?.(chosenId) ? "/maddah/" : "/mahad-maddah/") + chosenId)} className="btn btn-ghost text-sm px-5 py-2.5">
                {t("Buka {name}", { name: chosen?.name || t("maddah gratisku") })}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ---------------- Pembayaran lewat Mayar API ---------------- */
// Tagihan yang sedang ditunggu disimpan di browser, supaya menunggu bisa dilanjutkan setelah
// kembali dari halaman Mayar (redirect /?checkout=…) atau setelah halaman dimuat ulang.
const PENDING_CHECKOUT_KEY = "talqeeh_pending_checkout";
const PENDING_CHECKOUT_TTL_MS = 24 * 3600 * 1000;
const readPendingCheckout = () => {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_CHECKOUT_KEY) || "null");
    return v?.id && Date.now() - (v.at || 0) < PENDING_CHECKOUT_TTL_MS ? v : null;
  } catch { return null; }
};
const savePendingCheckout = (v) => {
  try { v ? localStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(v)) : localStorage.removeItem(PENDING_CHECKOUT_KEY); } catch {}
};

// Tagihan Paket Imtihan (atau paket token seharganya) yang dibuat sebelum harga khusus berlaku.
// Tagihan yang tokennya lebih banyak dari penawaran (tokens) memang pilihan pembeli, bukan harga lama.
const checkoutOutpriced = (c, price, tokens = 0) => !!c && (c.plan === "imtihan" || c.plan === "token") && price > 0 && Number(c.amount) > price && !(tokens > 0 && Number(c.tokens) > tokens);

const CHECKOUT_ERRORS = {
  payments_disabled: t("Pembayaran online belum dibuka. Hubungi admin lewat WhatsApp untuk bergabung."),
  ai_price_unset:    t("Harga AI Partner belum diumumkan. Hubungi admin untuk akses AI Partner."),
  already_library:   t("Akunmu sudah member Library."),
  needs_library:     t("AI Partner adalah tambahan untuk member Library. Pilih paket Library + AI Partner."),
  addon_needs_library: t("Tambahan token khusus member Library. Pilih paket token (Rp100rb atau Rp199rb) yang sudah termasuk Library."),
  rate_limited:      t("Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi."),
  plan_closed:       t("Paket ini sudah tidak dijual. Sekarang AI Talqeeh memakai token — pilih paket token di halaman Paket."),
  invalid_pack:      t("Paket token ini sudah tidak tersedia. Muat ulang halaman lalu pilih lagi."),
  rombongan_closed:  t("Event Paket Rombongan sudah berakhir atau ukuran rombongan ini tidak tersedia."),
  partner_closed:    t("Tautan harga khusus ini sudah berakhir. Muat ulang halaman untuk melihat harga saat ini."),
  network:           t("Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi."),
  payment_provider_down: t("Sistem pembayaran Mayar sedang gangguan. Coba lagi 5–10 menit lagi, atau chat admin lewat WhatsApp."),
  payment_busy:      t("Tagihanmu baru saja dibuat. Tunggu 1 menit, lalu tekan bayar lagi."),
  error:             t("Gagal membuat tagihan. Coba lagi sebentar, atau hubungi admin."),
};

// status: idle | creating | waiting | timeout | paid | expired | error
// plans: paket yang boleh dilanjutkan dari tagihan tersimpan; enabled=false → tidak memantau.
const useCheckout = ({ plans, enabled = true, onPaid } = {}) => {
  const resumable = () => {
    const p = readPendingCheckout();
    return p && (!p.plan || !plans || plans.includes(p.plan)) ? p : null;
  };
  const [state, setState] = useState(() => {
    const p = enabled ? resumable() : null;
    return p ? { status: "waiting", checkout: p } : { status: "idle", checkout: null };
  });
  const [run, setRun] = useState(0);
  // Layar checkout Talqeeh sebelum pindah ke halaman bayar Mayar sedang tampil?
  const [payOpen, setPayOpen] = useState(false);
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  useEffect(() => {
    if (!enabled || state.status !== "idle") return;
    const p = resumable();
    if (p) setState({ status: "waiting", checkout: p });
  }, [enabled]);

  useEffect(() => {
    if (!enabled || state.status !== "waiting" || !state.checkout?.id) return;
    const current = state.checkout;
    // Tagihan sudah diselesaikan/dibatalkan oleh pemantau lain (halaman Gabung, modal AI) → berhenti.
    if (readPendingCheckout()?.id !== current.id) { setState({ status: "idle", checkout: null }); return; }
    const started = Date.now();
    let busy = false;
    let stopped = false;
    const check = async () => {
      if (busy || stopped) return;
      if (Date.now() - started > PAYMENT_WAIT_LIMIT_MS) { stopped = true; setState(s => ({ ...s, status: "timeout" })); return; }
      busy = true;
      const r = await checkCheckout(current.id);
      busy = false;
      if (stopped) return;
      if (r.status === "paid") {
        stopped = true;
        savePendingCheckout(null);
        const checkout = { ...current, plan: current.plan || r.plan };
        setState({ status: "paid", checkout });
        onPaidRef.current?.(checkout);
      } else if (r.status === "expired" || r.status === "not_found") {
        stopped = true;
        savePendingCheckout(null);
        setState({ status: "expired", checkout: null });
      }
    };
    check();
    const timer = setInterval(check, 5000);
    // Kembali dari tab Mayar → langsung cek, tidak menunggu 5 detik.
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { stopped = true; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [enabled, state.status, state.checkout?.id, run]);

  // Buat tagihan, tampilkan layar checkout Talqeeh, lalu pindah ke halaman bayar Mayar (Mayar mengarahkan
  // kembali ke /?checkout=… setelah bayar). Halaman Mayar tidak bisa dipakai di dalam iframe situs lain.
  // opts: { seats } untuk Paket Rombongan.
  const starting = useRef(false);
  const start = async (plan, opts = {}) => {
    if (starting.current) return;   // ketukan berikutnya selagi tagihan disiapkan diabaikan
    starting.current = true;
    try { await prepare(plan, opts); } finally { starting.current = false; }
  };
  const prepare = async (plan, opts) => {
    window.logFunnel?.('click_pay', plan);
    // Tombol langsung terkunci dan bertuliskan "Menyiapkan…", juga selama nomor WhatsApp dicek ke server.
    const before = state;
    setState({ status: "creating", checkout: null, plan, amount: opts.amount || null, isi: opts.isi || null });
    // Nomor WhatsApp dulu (sekali per akun), sebelum layar checkout menutupi halaman. Ditutup → tidak jadi bayar.
    if (!(await window.ensureWhatsapp?.() ?? true)) { setState(before.status === "error" ? { status: "idle", checkout: null } : before); return; }
    // Layar checkout tampil sementara tagihan dibuat di server, supaya tidak terasa macet.
    setPayOpen(true);
    const r = await createCheckout(plan, opts);
    if (!r.ok && r.status === 'cancelled') { setPayOpen(false); setState({ status: "idle", checkout: null }); return; }
    if (!r.ok) {
      setPayOpen(false);
      setState({ status: "error", checkout: null, code: r.status, error: CHECKOUT_ERRORS[r.status] || CHECKOUT_ERRORS.error });
      return;
    }
    const checkout = { ...r.checkout, at: Date.now() };
    savePendingCheckout(checkout);
    setState({ status: "waiting", checkout });
  };

  const reopen = () => { if (state.checkout?.link) setPayOpen(true); };
  const retry = () => { setState(s => ({ ...s, status: "waiting" })); setRun(n => n + 1); };
  const cancel = () => { savePendingCheckout(null); setPayOpen(false); setState({ status: "idle", checkout: null }); };
  return { ...state, start, reopen, retry, cancel, payOpen, closePay: () => setPayOpen(false) };
};

// Ringkasan aturan pembelian di dekat setiap tombol bayar. Dibuka di tab baru supaya pembayaran yang sedang disiapkan tidak hilang.
const PurchaseNote = ({ className = "" }) => (
  <p className={`text-[12px] text-ink-muted leading-relaxed ${className}`} data-purchase-note>
    {t("Pembelian bersifat final. Coba gratis dulu sebelum membeli.")}{" "}
    <a href="#/aturan-pembelian" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">{t("Baca aturannya")}</a>
  </p>
);

// Mayar belum menerima kartu luar negeri: pembeli tanpa rekening Indonesia (bukan Masisir pada umumnya) kirim lewat Wise ke GoPay Talqeeh,
// lalu kirim bukti ke admin lewat WhatsApp; paketnya diaktifkan manual. Pesannya tetap berbahasa Indonesia karena admin yang membaca.
// item/amount kosong = paket belum dipilih.
const OVERSEAS_GOPAY = "081311506025";
const OVERSEAS_GOPAY_INTL = "+62 813 1150 6025";
const OVERSEAS_GOPAY_NAME = "Daru Fahmaa Muliawan"; // nama akun GoPay penerima // format yang diminta Wise untuk penerima e-wallet
// Tanda merek dari Simple Icons (CC0): Wise asli; GoPay belum ada, jadi memakai tanda Gojek (induk GoPay) dengan warna GoPay.
const WiseLogo = () => (
  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5" style={{ background: "#9FE870", color: "#163300" }} data-logo-wise>
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M6.488 7.469 0 15.05h11.585l1.301-3.576H7.922l3.033-3.507.01-.092L8.993 4.48h8.873l-6.878 18.925h4.706L24 .595H2.543l3.945 6.874Z" /></svg>
    <span className="text-sm font-extrabold leading-none">Wise</span>
  </span>
);
const GopayLogo = () => (
  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-white" style={{ color: "#00AED6" }} data-logo-gopay>
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M12.072.713a15.38 15.38 0 0 0-.643.011C5.317.998.344 5.835.017 11.818c-.266 4.913 2.548 9.21 6.723 11.204 1.557.744 3.405-.19 3.706-1.861.203-1.126-.382-2.241-1.429-2.742-2.373-1.139-3.966-3.602-3.778-6.406.22-3.28 2.931-5.945 6.279-6.171 3.959-.267 7.257 2.797 7.257 6.619 0 2.623-1.553 4.888-3.809 5.965a2.511 2.511 0 0 0-1.395 2.706l.011.056c.295 1.644 2.111 2.578 3.643 1.852C21.233 21.139 24 17.117 24 12.461 23.996 5.995 18.664.749 12.072.711v.002Zm-.061 7.614c-2.331 0-4.225 1.856-4.225 4.139 0 2.282 1.894 4.137 4.225 4.137 2.33 0 4.225-1.855 4.225-4.137 0-2.283-1.895-4.139-4.225-4.139Z" /></svg>
    <span className="text-sm font-extrabold leading-none">gopay</span>
  </span>
);
const OverseasPayLink = ({ adminWa, item, amount, email, className = "" }) => {
  const [copied, setCopied] = useState(false);
  const copyNumber = () => {
    try { navigator.clipboard?.writeText(OVERSEAS_GOPAY_INTL); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };
  const steps = [
    t("Buka aplikasi atau situs Wise, pilih Kirim, lalu pilih mata uang tujuan IDR (Rupiah Indonesia)."),
    amount
      ? t("Isi jumlah yang diterima {harga}. Wise menghitung sendiri berapa yang kamu bayar dalam mata uangmu.", { harga: formatRupiah(amount) })
      : t("Isi jumlah yang diterima sesuai harga paket dalam Rupiah. Wise menghitung sendiri berapa yang kamu bayar dalam mata uangmu."),
    t("Tambah penerima baru, pilih GoPay sebagai e-wallet tujuan, lalu isi nomor {nomor} atas nama {nama}.", { nomor: OVERSEAS_GOPAY_INTL, nama: OVERSEAS_GOPAY_NAME }),
    t("Bayar transfernya di Wise, lalu simpan tangkapan layar bukti transfernya."),
    t("Tekan tombol di bawah untuk kirim bukti ke admin lewat WhatsApp. Paket diaktifkan setelah pembayaranmu diterima."),
  ];
  const message = [
    "Assalamu'alaikum admin Talqeeh, saya tidak punya rekening Indonesia dan sudah kirim pembayaran lewat Wise ke GoPay 081311506025.",
    "",
    `Paket: ${item ? `${item}${amount ? ` (${formatRupiah(amount)})` : ""}` : ""}`,
    `Email Google di Talqeeh: ${email || ""}`,
    "Negara saya: ",
    "(bukti transfer Wise saya lampirkan)",
  ].join("\n");
  return (
    <div className={`text-center ${className}`} data-overseas-pay>
      <p className="text-sm font-semibold text-ink">{t("Bayar tanpa rekening Indonesia")}</p>
      {amount > 0 && <Ringgit n={amount} className="block text-xs text-gold-200 mt-1"/>}
      {window.uiLang?.() === "ms" && (
        <p className="text-xs text-ink leading-relaxed mt-2 max-w-md mx-auto rounded-xl bg-white/5 px-4 py-3" data-overseas-duitnow>
          {t("Coba dulu cara yang lebih cepat: tekan tombol bayar, pilih QRIS, lalu scan dengan aplikasi bank Malaysia yang mendukung DuitNow QR luar negeri. Kalau aplikasinya menolak, pakai Wise di bawah ini.")}
        </p>
      )}
      <p className="text-xs text-ink-muted leading-relaxed mt-1.5 max-w-md mx-auto">
        {t("Kirim lewat Wise ke GoPay berikut sesuai harga paket, lalu kirim bukti transfernya ke admin. Paket diaktifkan setelah pembayaranmu diterima.")}
      </p>
      <div className="mt-3 flex items-center justify-center gap-2" aria-label={t("Dari Wise ke GoPay")}>
        <WiseLogo />
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="text-ink-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        <GopayLogo />
      </div>
      <p className="mt-3 text-sm text-ink">
        {t("GoPay")}: <span className="font-semibold tracking-wide select-all" data-overseas-gopay>{OVERSEAS_GOPAY}</span>
        <button type="button" onClick={copyNumber} className="ml-2 text-xs underline text-ink-muted hover:text-ink">
          {copied ? t("Tersalin") : t("Salin")}
        </button>
      </p>
      <p className="mt-0.5 text-xs text-ink-muted">{t("a.n. {nama}", { nama: OVERSEAS_GOPAY_NAME })}</p>
      <details className="mt-3 max-w-md mx-auto text-left rounded-xl bg-white/5 px-4 py-3" data-overseas-tutorial>
        <summary className="cursor-pointer text-sm font-semibold text-ink text-center">{t("Cara bayar lewat Wise")}</summary>
        <ol className="mt-3 space-y-2 list-decimal pl-5 text-xs text-ink leading-relaxed">
          {steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </details>
      <a href={`https://wa.me/${adminWa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-sm px-5 py-2.5 mt-3">
        {t("Kirim bukti ke admin")}
      </a>
    </div>
  );
};

// Panel "menunggu pembayaran" yang dipakai halaman Gabung dan modal AI Partner.
// betterPrice/onBetterPrice: harga khusus yang berlaku setelah tagihan ini dibuat → tawarkan mengganti tagihannya.
const CheckoutWaiting = ({ checkout, email, adminWa, betterPrice = null, onBetterPrice }) => {
  const plan = checkout.checkout?.plan;
  const amount = checkout.checkout?.amount;
  const waMessage = encodeURIComponent(
    `Assalamu'alaikum admin Talqeeh, saya sudah bayar ${PLAN_LABELS[plan] || "paket Talqeeh"}${amount ? ` (${formatRupiah(amount)})` : ""} dengan akun ${email || "-"} (${new Date().toLocaleString("id-ID")}), tapi aksesnya belum aktif. Mohon dicek 🙏`
  );
  if (checkout.status === "timeout") {
    return (
      <div className="text-center">
        <h2 className="font-display text-2xl font-semibold text-ink mb-2">{t("Pembayaran belum terdeteksi")}</h2>
        <p className="text-sm text-ink-muted leading-relaxed mb-5">
          {t("Kalau belum bayar, buka lagi halaman pembayarannya. Kalau sudah bayar tapi belum aktif, kabari admin — kami cek dan aktifkan manual.")}
        </p>
        <div className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
          <button onClick={checkout.retry} className="btn btn-ghost flex-1 text-sm">{t("Cek lagi")}</button>
          {checkout.checkout?.link && <button onClick={checkout.reopen} className="btn btn-ghost flex-1 text-sm">{t("Lanjutkan pembayaran")}</button>}
          <a href={`https://wa.me/${adminWa}?text=${waMessage}`} target="_blank" rel="noopener noreferrer" className="btn btn-gold flex-1 text-sm">{t("Hubungi admin")}</a>
        </div>
        <button onClick={checkout.cancel} className="text-xs text-ink-soft hover:text-ink-muted mt-4">{t("Batalkan tagihan ini")}</button>
      </div>
    );
  }
  return (
    <div className="text-center">
      <div className="w-12 h-12 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin mx-auto mb-5"/>
      <h2 className="font-display text-2xl font-semibold text-ink mb-2">{t("Menunggu pembayaran…")}</h2>
      {(plan || amount) && (
        <p className="text-sm text-ink-muted leading-relaxed mb-1">
          {t(PLAN_LABELS[plan] || "Paket Talqeeh")}{amount ? <> · <span className="text-ink">{formatRupiah(amount)}</span></> : null}
        </p>
      )}
      <p className="text-sm text-ink-muted leading-relaxed mb-5">
        {t("Selesaikan pembayaran lewat QRIS, virtual account, atau e-wallet. Halaman ini lanjut otomatis begitu pembayaranmu masuk.")}
      </p>
      {betterPrice && (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-4 mb-5 text-sm text-ink" data-better-price>
          <p>{t("Harga khususmu sudah aktif:")} <b className="text-emerald-300">{formatRupiah(betterPrice)}</b>. {t("Tagihan ini masih memakai harga lama. Kalau belum dibayar, ganti dulu.")}</p>
          <button onClick={onBetterPrice} className="btn btn-gold text-sm px-5 py-2.5 mt-3">{t("Bayar {price}", { price: formatRupiah(betterPrice) })}</button>
        </div>
      )}
      <div className="flex flex-col items-center gap-2 text-xs">
        {checkout.checkout?.link && (
          <button onClick={checkout.reopen} className={betterPrice ? "text-ink-soft hover:text-ink-muted underline underline-offset-2" : "btn btn-gold text-sm px-5 py-2.5 mb-1"}>{betterPrice ? t("Tetap bayar tagihan lama") : t("Lanjutkan pembayaran")}</button>
        )}
        <button onClick={checkout.cancel} className="text-ink-soft hover:text-ink-muted">{t("Batal")}</button>
      </div>
      <OverseasPayLink adminWa={adminWa} item={PLAN_LABELS[plan] || "Paket Talqeeh"} amount={amount} email={email} className="mt-6 pt-5 border-t border-white/10"/>
    </div>
  );
};

// Pemantau tagihan di halaman mana pun: pembeli yang kembali dari Mayar bisa dialihkan ke Beranda/onboarding,
// jadi pembayaran tetap dicek di sini. Halaman Gabung dan modal AI punya pemantau sendiri.
const CheckoutWatcher = ({ paused }) => {
  const { session } = useAuth();
  const toast = useToast();
  const path = useRoute();
  const onGabung = path === "/gabung" || path.startsWith("/gabung?");
  const checkout = useCheckout({
    enabled: !!session && !paused && !onGabung,
    onPaid: async (c) => {
      window.dispatchEvent(new CustomEvent("talqeeh:checkout-paid", { detail: c }));
      if (isTalkhisAddonPlan(c.plan)) {
        toast.push(t("Pembayaran diterima — jatah talkhis bertambah {n} muqarrar!", { n: c.plan === "talkhis_3" ? 3 : 1 }));
        return;
      }
      if (c.plan === "talkhis_bank") {
        toast.push(t("Pembayaran diterima — talkhis lengkap & PDF-nya sudah terbuka!"));
        return;
      }
      window.dispatchEvent(new Event("talqeeh:ai-status-changed"));
      await refreshMemberSession();
      toast.push(c.plan === "token" ? t("Pembayaran diterima — token AI-mu sudah masuk!")
        : c.plan === "ai" ? t("Pembayaran diterima — AI Partner aktif 30 hari!")
        : c.plan === "library_ai" ? t("Pembayaran diterima — Library & AI Partner aktif!")
        : c.plan === "imtihan" ? t("Pembayaran diterima — Library & {ai} aktif!", { ai: imtihanAi(c) })
        : t("Pembayaran diterima — Library-mu sudah aktif!"));
    },
  });
  if (paused || onGabung || (checkout.status !== "waiting" && checkout.status !== "timeout")) return null;
  const timedOut = checkout.status === "timeout";
  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-32px)] max-w-md"
      style={{ bottom: "calc(var(--tabbar-height, 0px) + 16px)" }}>
      <div className="card-glass-strong flex items-center gap-3 px-4 py-3 shadow-2xl shadow-black/50" style={{ border: "1px solid rgba(201,168,106,0.35)" }}>
        {timedOut
          ? <Icon name="alert" className="w-4 h-4 flex-shrink-0" style={{ stroke: "#c9a86a" }}/>
          : <span className="w-4 h-4 flex-shrink-0 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin"/>}
        <div className="flex-1 min-w-0 text-sm text-ink leading-snug">
          {timedOut ? t("Pembayaran belum terdeteksi") : t("Menunggu pembayaran…")}
          <span className="block text-[11px] text-ink-muted truncate">{t(PLAN_LABELS[checkout.checkout?.plan] || "Paket Talqeeh")} · {t("aktif otomatis setelah lunas")}</span>
        </div>
        {isInlinePlan(checkout.checkout?.plan)
          ? (checkout.checkout?.link && <button onClick={() => { window.location.href = checkout.checkout.link; }} className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2 flex-shrink-0">{t("Bayar")}</button>)
          : <button onClick={() => navigate("/gabung")} className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2 flex-shrink-0">{t("Lihat")}</button>}
      </div>
    </div>
  );
};

/* ---------------- Layar checkout Talqeeh ----------------
   Ringkasan pesanan bermerek Talqeeh sesaat sebelum pindah ke halaman bayar Mayar (tab yang sama).
   Halaman Mayar menolak dijalankan di dalam iframe situs lain, jadi pembayaran tetap di halaman Mayar;
   setelah bayar Mayar mengarahkan kembali ke /?checkout=… dan status dicek otomatis. */
const REDIRECT_DELAY_MS = 1600;

const checkoutLines = (c, hasLibrary = false) => {
  const amount = c?.amount || 0;
  // Beli Paket Imtihan lagi: Library-nya sudah ada, jadi yang dibayar tokennya.
  if (hasLibrary && c?.plan === "imtihan" && getAppSettings()?.tokens) return [["Token AI", imtihanAi(c), amount]];
  if (c?.plan === "library") return [["Library", t("akses selamanya"), amount]];
  if (c?.plan === "ai") return [["AI Study Partner", t("30 hari penuh"), amount]];
  // Tambahan token (add-on) lebih murah dari paket termurah dan tidak membawa Library.
  if (c?.plan === "token") {
    const smallest = Math.min(...((getAppSettings()?.tokens?.packs || []).map(p => p.price)), Infinity);
    return [["Token AI", amount < smallest ? t("tambahan token · tidak hangus") : t("tidak hangus · termasuk Library selamanya"), amount]];
  }
  const days = c?.plan === "imtihan" || c?.plan === "rombongan" ? IMTIHAN_AI_DAYS : 30;
  const tk = getAppSettings()?.tokens;
  if (tk && days !== 30) return [["Library", t("akses selamanya"), LIBRARY_PRICE_IDR], ["Token AI", imtihanAi(c), Math.max(0, amount - LIBRARY_PRICE_IDR)]];
  return [["Library", t("akses selamanya"), LIBRARY_PRICE_IDR], ["AI Study Partner", t("{days} hari penuh", { days }), Math.max(0, amount - LIBRARY_PRICE_IDR)]];
};

const CheckoutPayModal = (props) => {
  const { payOpen, status, checkout: c } = props.checkout;
  if (!payOpen) return null;
  if (status === "creating") return <CheckoutRedirect {...props} preparing/>;
  return c?.link ? <CheckoutRedirect key={c.id} {...props}/> : null;
};

const CheckoutRedirect = ({ checkout, email, preparing = false }) => {
  // Saat tagihan masih dibuat, ringkasan memakai paket & harga yang sedang dibayar (dikirim lewat start()).
  const c = preparing ? { plan: checkout.plan, amount: checkout.amount, ...(checkout.isi || {}) } : checkout.checkout;
  const { session, canUpgrade } = useAuth();
  const lines = c?.amount ? checkoutLines(c, !!session && !canUpgrade) : [];
  const [leaving, setLeaving] = useState(false);
  // Mayar kadang lambat menjawab; server mencari/mencoba lagi sampai ±45 detik, jadi pembeli diberi tahu supaya tidak menutup halaman.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!preparing) return;
    const timer = setTimeout(() => setSlow(true), 9000);
    return () => clearTimeout(timer);
  }, [preparing]);
  const go = () => { if (!c?.link) return; setLeaving(true); window.location.href = c.link; };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const t = preparing ? null : setTimeout(go, REDIRECT_DELAY_MS);
    return () => { if (t) clearTimeout(t); document.body.style.overflow = ""; };
  }, [preparing]);

  return createPortal(
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 modal-back"
      style={{ background: "rgba(5,5,5,0.9)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
      <div className="modal-pop w-full max-w-md rounded-3xl border border-white/10 shadow-2xl shadow-black/60 p-6 md:p-8"
        style={{ background: "linear-gradient(180deg,var(--bg-2, #171717),var(--bg-1, #101010))" }}>
        <div className="flex items-center gap-2.5 mb-6">
          <img src="/assets/talqeeh-logo.png" alt="" className="brand-logo w-8 h-8 object-contain"/>
          <div>
            <div className="font-display text-base font-semibold text-ink leading-tight">Talqeeh</div>
            <div className="text-[11px] text-ink-soft">{t("Checkout aman")}</div>
          </div>
        </div>
        <div className="text-[11px] uppercase tracking-[0.18em] text-gold-400 mb-1.5">{t("Pesananmu")}</div>
        <div className="font-display text-xl font-semibold text-ink mb-4">{t(PLAN_LABELS[c?.plan] || "Paket Talqeeh")}</div>
        {lines.length > 0 && <div className="space-y-2.5 text-sm rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
          {lines.map(([name, note, value]) => (
            <div key={name} className="flex items-start justify-between gap-3">
              <span className="text-ink-muted"><span className="text-ink">{name}</span> · <span className="text-[12px]">{note}</span></span>
              <span className="text-ink tabular-nums flex-shrink-0">{formatRupiah(value)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
            <span className="text-ink font-semibold">{t("Total")}</span>
            <span className="font-display text-2xl font-semibold text-emerald-300 tabular-nums">{formatRupiah(c.amount)}</span>
          </div>
        </div>}
        {email && <div className="text-[11px] text-ink-soft mt-3">{t("Untuk akun")} <span className="text-ink-muted">{email}</span></div>}

        <div className="flex items-center gap-2.5 mt-6 text-sm text-ink">
          <span className="w-4 h-4 flex-shrink-0 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin"/>
          {preparing ? t("Menyiapkan tagihanmu…") : t("Mengalihkan ke halaman pembayaran aman…")}
        </div>
        {preparing && slow && (
          <p role="status" className="text-[13px] text-ink leading-relaxed mt-2" data-pay-slow>
            {t("Mayar sedang lambat, tagihanmu masih diproses. Tunggu sampai 1 menit dan jangan tutup halaman ini.")}
          </p>
        )}
        <p className="text-[12px] text-ink-soft leading-relaxed mt-2">
          {t("Bayar lewat QRIS, virtual account, atau e-wallet di halaman Mayar. Setelah lunas, kamu otomatis kembali ke Talqeeh dan aksesnya langsung aktif.")}
        </p>

        <button onClick={go} disabled={leaving || preparing} className={`btn btn-gold w-full py-3 text-sm font-semibold mt-5 ${preparing ? "opacity-60 cursor-wait" : ""}`}>
          {preparing ? t("Menyiapkan…") : leaving ? t("Membuka halaman pembayaran…") : t("Lanjut ke pembayaran")}
        </button>
        <PurchaseNote className="mt-3"/>
        <div className="flex items-center justify-between mt-3 text-[11px] text-ink-soft">
          <span className="inline-flex items-center gap-1.5"><Icon name="shield" className="w-3.5 h-3.5"/> {t("Diproses aman oleh Mayar")}</span>
          {!leaving && !preparing && <button onClick={checkout.closePay} className="hover:text-ink">{t("Batal")}</button>}
        </div>
      </div>
    </div>,
    document.body
  );
};

/* ---------------- AI Subscription Modal (AI Partner per 30 hari) ---------------- */
const formatAiDate = (iso) => new Date(iso).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" });

// Model token: tidak ada lagi langganan 30 hari — pintu "perpanjang AI" membuka pilihan paket token.
const AiSubscriptionModal = (props) => (useTokens()
  ? <TokenShopModal open={props.open} onClose={props.onClose} tokens={null}/>
  : <AiSubscriptionModalLegacy {...props}/>);

const AiSubscriptionModalLegacy = ({ open, onClose, onNeedMembership }) => {
  const { session } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState({ loading: false, active: false, expiresAt: null });
  const memberCode = session?.code || null;
  // AI Partner adalah tambahan untuk member Library; akun gratis ambil paket Library + AI.
  const needsLibrary = !memberCode || session?.tier === "free";

  const settings = useAppSettings();
  const aiPrice  = AI_RENEW_PRICE_IDR;
  const canPay   = !!settings.payOnline;
  const adminWa  = (settings.whatsapp || "").replace(/\D/g, "") || DEFAULT_ADMIN_WA;

  const loadStatus = () => {
    if (!memberCode) return;
    setStatus(s => ({ ...s, loading: true }));
    window.checkAiSubscription?.().then(r => setStatus({ loading: false, active: !!r.active, expiresAt: r.expiresAt || null }));
  };
  useEffect(() => { if (open) loadStatus(); }, [open, memberCode]);

  const checkout = useCheckout({
    plans: ["ai"],
    enabled: open && !needsLibrary,
    onPaid: () => {
      toast.push(t("Pembayaran diterima — AI Partner aktif 30 hari!"));
      window.dispatchEvent(new Event("talqeeh:ai-status-changed"));
      loadStatus();
    },
  });
  const waiting = checkout.status === "waiting" || checkout.status === "timeout";
  // Akses tanpa tanggal habis = diberikan admin / langganan lama → tidak perlu diperpanjang.
  const unlimited = status.active && !status.expiresAt;
  const daysLeft = status.expiresAt ? Math.ceil((Date.parse(status.expiresAt) - Date.now()) / 86400000) : null;

  const payButton = (label) => canPay ? (
    <button onClick={() => checkout.start("ai", { amount: aiPrice })} disabled={checkout.status === "creating"}
      className={`btn btn-gold w-full text-base py-3.5 font-semibold ${checkout.status === "creating" ? "opacity-60 cursor-wait" : ""}`}>
      {checkout.status === "creating" ? t("Menyiapkan tagihan…") : label}
    </button>
  ) : (
    <div className="card-glass p-4 text-sm text-ink-muted text-center">
      {t("Pembayaran AI Partner belum dibuka.")}{" "}
      <a href={`https://wa.me/${adminWa}`} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline underline-offset-2">{t("Hubungi admin untuk akses.")}</a>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} size="md">
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-between mb-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium text-emerald-200"
            style={{background:"rgba(62,207,142,0.12)", border:"1px solid rgba(62,207,142,0.25)"}}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 inline-block"/>
            {t("AI Partner Belajar Muqarrar")}
          </span>
          <button onClick={onClose} aria-label={t("Tutup")} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center">
            <Icon name="x" className="w-4 h-4"/>
          </button>
        </div>

        {needsLibrary ? (
          <div className="text-center py-4">
            <p className="text-ink-muted text-sm leading-relaxed mb-6">
              {t("AI Partner Belajar adalah tambahan untuk member Library. Ambil paket Library + AI Partner — sekali bayar, Library aktif selamanya dan AI Partner aktif 30 hari.")}
            </p>
            <button onClick={() => { onClose(); onNeedMembership && onNeedMembership(); }} className="btn btn-primary w-full text-sm">
              {t("Pilih paket Library + AI")}
            </button>
          </div>
        ) : waiting ? (
          <div className="py-2">
            <CheckoutWaiting checkout={checkout} email={session?.email} adminWa={adminWa}/>
            <CheckoutPayModal checkout={checkout} email={session?.email}/>
          </div>
        ) : status.loading && !status.active ? (
          <div className="py-8"><Skeleton lines={3}/></div>
        ) : status.active ? (
          <div className="text-center py-2">
            <div className="w-16 h-16 rounded-full text-emerald-200 flex items-center justify-center mx-auto mb-5" style={{background:"rgba(62,207,142,0.18)",border:"1px solid rgba(62,207,142,0.30)"}}>
              <Icon name="check" className="w-8 h-8" strokeWidth={2.4}/>
            </div>
            <h2 className="font-display text-2xl font-semibold text-ink mb-2">{t("AI Partner aktif")}</h2>
            {unlimited ? (
              <p className="text-ink-muted text-sm leading-relaxed mb-6">{t("Akses AI Partner Belajar-mu sedang aktif. Selamat belajar!")}</p>
            ) : (
              <>
                <p className="text-ink-muted text-sm leading-relaxed mb-1">
                  {t("Aktif sampai")} <span className="text-ink font-medium">{formatAiDate(status.expiresAt)}</span>
                  {daysLeft != null && <> · {daysLeft <= 0 ? t("berakhir hari ini") : t("{n} hari lagi", { n: daysLeft })}</>}
                </p>
                <p className="text-[11px] text-ink-soft mb-6">{t("Perpanjangan menambah 30 hari dari tanggal itu — sisa harimu tidak hangus.")}</p>
                {payButton(t("Perpanjang 30 hari · {price}", { price: formatRupiah(aiPrice) }))}
                <ErrorBox message={checkout.status === "error" ? checkout.error : null}/>
              </>
            )}
            <button onClick={onClose} className="btn btn-ghost w-full text-sm mt-3">{t("Tutup")}</button>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <div className="font-display font-bold text-ink leading-none mb-1" style={{fontSize:"clamp(1.6rem,6vw,2.2rem)"}}>
                {aiPrice ? formatRupiah(aiPrice) : t("Segera diumumkan")}
              </div>
              <div className="text-[11px] uppercase tracking-widest text-ink-muted">{t("Per 30 hari · tanpa perpanjangan otomatis")}</div>
            </div>
            <ul className="space-y-2 mb-6">
              {AI_PARTNER_FEATURES.map(f => (
                <li key={f} className="flex items-start gap-2 text-sm text-ink-muted">
                  <Icon name="check" className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ stroke: "#3ecf8e" }}/>{f}
                </li>
              ))}
            </ul>
            {payButton(aiPrice ? t("Bayar {price}", { price: formatRupiah(aiPrice) }) : t("Segera dibuka"))}
            <ErrorBox message={checkout.status === "error" ? checkout.error : null}/>
            <p className="text-center text-[11px] text-ink-soft mt-3">
              {t("Bayar lewat Mayar: QRIS, virtual account, atau e-wallet. Aktif otomatis setelah pembayaran masuk.")}
            </p>
            <PurchaseNote className="text-center mt-1"/>
          </>
        )}
      </div>
    </Modal>
  );
};

/* ---------------- Page Header (used by member pages) ---------------- */
const PageHeader = ({ kicker, title, subtitle, arabic, children, right }) => (
  <section className="relative pt-6 md:pt-12 pb-8 md:pb-12 overflow-hidden">
    <div className="container-x relative">
      <div className="flex items-start justify-between gap-8 flex-wrap">
        <div className="flex-1 min-w-0">
          {kicker && <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{kicker}
          </div>}
          {arabic && <div className="arabic-display-classical text-xl md:text-2xl text-emerald-200/60 mb-3">{arabic}</div>}
          <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-semibold text-ink leading-[1.05] tracking-tightest max-w-3xl">
            {title}
          </h1>
          {subtitle && <p className="mt-4 text-base md:text-lg text-ink-muted max-w-2xl leading-relaxed">{subtitle}</p>}
          {children}
        </div>
        {right && <div>{right}</div>}
      </div>
    </div>
  </section>
);

/* ---------------- Mobile Tab Bar ---------------- */
const MobileTabBar = () => {
  const { session, profile } = useAuth();
  const path = useRoute();

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => {
      document.documentElement.style.setProperty("--tabbar-height", mq.matches ? "60px" : "0px");
    };
    update();
    mq.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      document.documentElement.style.setProperty("--tabbar-height", "0px");
    };
  }, []);

  if (!session || !profile?.onboarded) return null;
  if (path.startsWith("/admin") || path === "/onboarding") return null;

  const isS2 = profile?.level === "s2_kuliyyat" || profile?.level === "s2_dirasat";
  const isMahadUser = (typeof isMahadLevel !== "undefined") && isMahadLevel(profile?.level);

  const tabs = isS2 ? [
    { to: "/dashboard",       label: t("Beranda"),  icon: "home" },
    { to: "/s2-maddah",       label: "Maddah",   icon: "layers" },
    { to: "/siap-imtihan",    label: "Imtihan",  icon: "target" },
    { to: "/kurasah",         label: "Kurasah",  icon: "bookOpen" },
    { to: "/framework",       label: t("Metode"),   icon: "brain" },
  ] : isMahadUser ? [
    { to: "/dashboard",    label: t("Beranda"),  icon: "home"     },
    { to: "/mahad-maddah", label: "Maddah",   icon: "layers"   },
    { to: "/siap-imtihan", label: t("Ujian"),    icon: "target"   },
    { to: "/kurasah",      label: "Kurasah",  icon: "bookOpen" },
    { to: "/framework",    label: t("Metode"),   icon: "brain"    },
  ] : [
    { to: "/dashboard",       label: t("Beranda"),   icon: "home" },
    { to: "/maddah",          label: "Maddah",    icon: "layers" },
    { to: "/paths/muqaranah", label: "Muqaranah", icon: "scale" },
    { to: "/kurasah",         label: "Kurasah",   icon: "bookOpen" },
    { to: "/framework",       label: t("Metode"),    icon: "brain" },
  ];

  const isActive = (to) => {
    if (to === "/dashboard") return path === "/dashboard" || path === "/library" || path === "/";
    return path.startsWith(to);
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-[100] border-t"
      style={{
        background: "rgba(15,10,42,0.95)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderTopColor: "rgba(var(--fg, 255,255,255),0.08)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="flex items-stretch justify-around" style={{height:"54px"}}>
        {tabs.map(tab => {
          const active = isActive(tab.to);
          return (
            <button
              key={tab.to}
              onClick={() => navigate(tab.to)}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 relative"
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-1 rounded-full" style={{background:"#3ecf8e"}}/>
              )}
              <Icon
                name={tab.icon}
                className={"w-5 h-5 transition-colors " + (active ? "text-emerald-400" : "")}
                style={active ? {} : {color:"rgba(var(--fg, 255,255,255),0.4)"}}
              />
              <span
                className={"text-[9px] leading-none transition-colors mt-0.5 " + (active ? "font-bold" : "")}
                style={{color: active ? "#3ecf8e" : "rgba(var(--fg, 255,255,255),0.4)"}}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

/* ── Floating Support Button (BN-11) ── */
const SupportButton = () => {
  const wa = useAppSettings().whatsapp || "";
  const path = useRoute();
  const isPlaceholder = !wa || wa.includes("xxxxxxxxx") || wa === "+201xxxxxxxxx";
  // Halaman chat AI punya kotak ketik di bawah, Live Caption punya bar rekam di bawah; tombol melayang akan menutupinya.
  if (isPlaceholder || path.startsWith("/ai-partner/prompt") || path.startsWith("/ai-partner/live")) return null;

  const handleClick = () => {
    const num = wa.replace(/\D/g, "");
    const msg = encodeURIComponent(t("Assalamu'alaikum, saya butuh bantuan dengan Talqeeh."));
    window.open(`https://wa.me/${num}?text=${msg}`, "_blank");
  };

  return (
    <button
      onClick={handleClick}
      aria-label={t("Hubungi Admin")}
      title={t("Butuh bantuan? Hubungi admin")}
      style={{
        position:"fixed",
        bottom: "calc(var(--tabbar-height, 0px) + 20px)",
        right:"20px", zIndex:55,
        width:"46px", height:"46px", borderRadius:"50%",
        background:"linear-gradient(160deg,#25D366,#128C7E)",
        border:"none", cursor:"pointer", display:"flex",
        alignItems:"center", justifyContent:"center",
        boxShadow:"0 4px 20px rgba(37,211,102,0.35)",
        transition:"transform .2s ease, box-shadow .2s ease",
      }}
      onMouseEnter={e => { e.currentTarget.style.transform="scale(1.08)"; e.currentTarget.style.boxShadow="0 6px 24px rgba(37,211,102,0.5)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform="scale(1)"; e.currentTarget.style.boxShadow="0 4px 20px rgba(37,211,102,0.35)"; }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
        <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.122 1.532 5.852L0 24l6.334-1.51A11.955 11.955 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.017-1.376l-.36-.213-3.724.888.92-3.618-.235-.372A9.818 9.818 0 012.182 12C2.182 6.58 6.58 2.182 12 2.182S21.818 6.58 21.818 12 17.42 21.818 12 21.818z"/>
      </svg>
    </button>
  );
};

Object.assign(window, {
  captureCouponLink, claimCouponLink, loadWelcomeOffer, CampaignCountdown, DIRECT_PAY_PATH, DIRECT_PAY_PLUS_PATH,
  useRoute, navigate, NavLink, Brand, GlobalSearch,
  Navbar, Footer, LoginModal, AiSubscriptionModal, PageHeader, FreeUpgradeWall,
  FreeMaddahGate, isMaddahLocked, canOpenMaddahFree, FREE_SAMPLE_MADDAH,
  GoogleButton, ErrorBox, useGoogleSignIn, formatPinInput, ACTIVATION_ERRORS, StepList,
  PLAN_LABELS, DEFAULT_ADMIN_WA, PAYMENT_WAIT_LIMIT_MS, aiBundle, AI_BUNDLE_FEATURES, AiBundleBreakdown,
  imtihanBundle, ImtihanBreakdown, IMTIHAN_PRICE_IDR, IMTIHAN_AI_DAYS, IMTIHAN_PROMO, imtihanPromoActive, EventBanner, usePromoCountdown,
  rombonganEvent,
  useWelcomeOffer, useBonusOpen, claimStoryBonus, claimGameBonus, OfferClock, WelcomeOfferPopup, SocialProof, useOfferCoupon, useCouponCode, InstagramCouponCard, ImtihanCouponPanel, DirectImtihanPromo, PromoPage, useFlashPromo, useFlashEligible, startFlashOffer, FlashPromoCard, OFFER_COUPON_PRICE, readAppliedCoupon, offerEndLabel, checkoutOutpriced,
  useTokens, formatTokens, packText, packMonthly, tokenExamples, TOKEN_RULES, imtihanAi,
  useCheckout, CheckoutWaiting, OverseasPayLink, PurchaseNote, CheckoutWatcher, CheckoutPayModal, readPendingCheckout, savePendingCheckout, formatRupiah, isTalkhisAddonPlan,
  LIBRARY_PRICE, LIBRARY_PRICE_IDR, AI_RENEW_PRICE_IDR, LIBRARY_PRICE_ORIGINAL, LIBRARY_FEATURES, AI_PARTNER_FEATURES, CATALOG,
  scrollToLandingSection, scrollToPaket,
  MobileTabBar, SupportButton,
});
