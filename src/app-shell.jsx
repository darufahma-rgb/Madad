import React, { useState, useEffect } from 'react';
import { WORLD_TERKUNCI } from './seribu-menara.js';
import { openTutorial } from './components/tutorial-modal.jsx';
import { openRating } from './components/rating-prompt.jsx';
/* Talqeeh — kerangka aplikasi member: sidebar kiri (desktop), drawer + tab bawah (HP) */

const SIDEBAR_KEY = 'talqeeh_sidebar_collapsed';
const SIDEBAR_W = 256;
const SIDEBAR_W_COLLAPSED = 76;

const readCollapsed = () => { try { return localStorage.getItem(SIDEBAR_KEY) === '1'; } catch { return false; } };
const saveCollapsed = (v) => { try { localStorage.setItem(SIDEBAR_KEY, v ? '1' : '0'); } catch {} };

const useMedia = (query) => {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatch(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return match;
};

// Path maddah mengikuti jenjang member (S1, Ma'had, S2).
const maddahPathFor = (profile) => {
  const level = profile?.level;
  if (level === 's2_kuliyyat' || level === 's2_dirasat') return '/s2-maddah';
  if (typeof isMahadLevel !== 'undefined' && isMahadLevel(level)) return '/mahad-maddah';
  return '/maddah';
};

// Utama = sama dengan tab bawah HP. Menu yang jarang dipakai dilipat di "Lainnya".
const navGroups = (profile) => [
  { label: t('Utama'), items: [
    { to: '/dashboard',  label: t('Beranda'),    icon: 'home' },
    { to: maddahPathFor(profile), label: 'Maddah', icon: 'layers', match: ['/maddah', '/mahad-maddah', '/s2-maddah'] },
    { to: '/ai-partner', label: 'AI Partner', icon: 'sparkles' },
    { to: '/kurasah',    label: 'Kurasah',    icon: 'pen' },
  ]},
  { label: t('Latihan'), items: [
    // Workshop "Menuju Imtihan": hilang sendiri saat pendaftaran ditutup (7 Des 2026, 14.00 Kairo).
    ...(Date.now() < Date.parse('2026-12-07T12:00:00Z') ? [{ to: '/event', label: t('Workshop Imtihan'), icon: 'sparkles' }] : []),
    // Satu antrean ulang dari semua materi (pages/murajaah.jsx).
    { to: '/murajaah',        label: t("Muraja'ah"),      icon: 'refresh' },
    // Jadwal imtihan → rencana belajar harian sampai hari H (pages/mode-imtihan.jsx).
    { to: '/mode-imtihan',    label: t('Mode Imtihan'),   icon: 'calendar' },
    { to: '/ilmi-index',      label: 'Ilmi Index',     icon: 'list' },
    { to: '/battle',          label: 'Talqeeh Boardgame', icon: 'gamepad' },
    ...(WORLD_TERKUNCI ? [] : [{ to: '/seribu-menara', label: 'Talqeeh World', icon: 'mosque' }]),
    { to: '/syafawi',         label: t('Latihan Syafawi'), icon: 'mic' },
    { to: '/tahriri',         label: t('Simulasi Tahriri'), icon: 'pen' },
    // Peta bab yang paling sering keluar di imtihan tahun-tahun lalu (dari Bank Soal).
    { to: '/pola-soal',       label: t('Pola Soal Imtihan'), icon: 'chart' },
    // Bank soal imtihan tahun-tahun lalu. Dulu hanya tersembunyi di dalam Siap Imtihan (terkunci untuk akun gratis).
    { to: '/bank-soal',       label: 'Bank Soal',      icon: 'clipboard' },
    { to: '/bank-talkhis',    label: 'Bank Talkhis',   icon: 'bookOpen' },
    { to: '/mawaris',         label: 'Majelis Waris',  icon: 'users' },
    { to: '/paths/muqaranah', label: 'Muqaranah',      icon: 'scale',   locked: true },
  ]},
  { label: t('Progres'), items: [
    { to: '/progres-belajar', label: t('Progres Belajar'), icon: 'target' },
    { to: '/statistik',      label: t('Statistik'),      icon: 'chart' },
    { to: '/profil-belajar', label: t('Profil Belajar'), icon: 'brain' },
  ]},
  // Program Mitra: ajak teman, dapat komisi. Dulu terlipat di "Lainnya", jadi jarang ditemukan.
  { label: t('Komisi'), items: [
    { to: '/mitra',          label: t('Jadi Mitra'),     icon: 'users' },
  ]},
  { label: t('Masukan'), items: [
    { action: openRating, label: t('Beri rating & aspirasi'), icon: 'messageSquare' },
  ]},
  { label: t('menu|Lainnya'), collapsible: true, items: [
    { to: '/library',       label: 'Library',        icon: 'bookOpen' },
    { to: '/framework',     label: t('Metode Belajar'), icon: 'lightbulb' },
    { action: openTutorial, label: t('Tutorial'),       icon: 'info' },
    { to: '/ethics',        label: t('Etika Pakai AI'), icon: 'shield' },
    { to: '/developer',     label: t('Tentang Developer'), icon: 'user' },
  ]},
];

// Pemilih bahasa ringkas untuk sidebar ikon: satu tombol, tiap klik pindah ke bahasa berikutnya.
const LangCycle = () => {
  const langs = window.UI_LANGS || [];
  const cur = window.uiLang ? window.uiLang() : 'id';
  const i = Math.max(0, langs.findIndex(l => l.id === cur));
  const next = langs[(i + 1) % (langs.length || 1)];
  if (!langs.length) return null;
  return (
    <button type="button" onClick={() => window.setUiLang(next.id)} title={`Bahasa / Language: ${langs[i].label}`} aria-label="Bahasa / Language"
      className="w-11 h-9 rounded-xl flex items-center justify-center text-[11px] font-semibold text-ink-soft hover:text-ink hover:bg-white/5" data-lang-switch>
      {langs[i].short}
    </button>
  );
};

const MORE_KEY = 'talqeeh_sidebar_more_open';
const readMoreOpen = () => { try { return localStorage.getItem(MORE_KEY) === '1'; } catch { return false; } };
const saveMoreOpen = (v) => { try { localStorage.setItem(MORE_KEY, v ? '1' : '0'); } catch {} };

const pathMatches = (path, to, exact) => {
  if (path === to) return true;
  if (exact) return path.startsWith(to + '?');
  return path.startsWith(to + '/') || path.startsWith(to + '?');
};
const isItemActive = (path, item) => {
  if (!item.to) return false;
  if (item.match) return item.match.some(m => pathMatches(path, m));
  return pathMatches(path, item.to, item.exact);
};

const Avatar = ({ name, size = 36 }) => (
  <div className="rounded-full flex items-center justify-center font-semibold text-emerald-100 flex-shrink-0"
    style={{ width: size, height: size, fontSize: size * 0.4, background: 'rgba(62,207,142,0.18)', border: '1px solid rgba(62,207,142,0.35)' }}>
    {(name || 'T').charAt(0).toUpperCase()}
  </div>
);

const SidebarItem = ({ item, active, collapsed, locked, onNavigate }) => {
  const handle = (e) => {
    e.preventDefault();
    if (item.action) item.action(); else navigate(item.to);
    onNavigate && onNavigate();
  };
  return (
    <a href={item.to ? '#' + item.to : '#'} onClick={handle} title={collapsed ? item.label : undefined}
      className={`group relative flex items-center gap-3 rounded-xl text-sm transition-colors ${collapsed ? 'justify-center h-10 w-11 mx-auto' : 'px-3 h-10'}
        ${active ? 'bg-emerald-500/10 text-ink font-medium' : 'text-ink-muted hover:text-ink hover:bg-white/[0.04]'}`}>
      {active && !collapsed && <span className="absolute top-2 bottom-2 w-[3px] rounded-r-full" style={{ background: '#3ecf8e', left: -12 }}/>}
      <Icon name={item.icon} className="w-[18px] h-[18px] flex-shrink-0" style={{ stroke: active ? '#3ecf8e' : 'currentColor', opacity: active ? 1 : 0.75 }}/>
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && locked && <Icon name="crown" className="w-3.5 h-3.5 flex-shrink-0" style={{ stroke: '#c9a86a' }}/>}
      {collapsed && locked && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: '#c9a86a' }}/>}
    </a>
  );
};

const SidebarContent = ({ collapsed, onToggle, onNavigate, onClose, mobile }) => {
  const { session, profile, logout, isFree, isTrial, canUpgrade } = useAuth();
  const imtihanTotal = imtihanBundle(useAppSettings()).total;
  const pwa = usePwaInstall();
  const path = useRoute();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [moreOpen, setMoreOpen] = useState(readMoreOpen);
  useEffect(() => setConfirmLogout(false), [path]);
  const toggleMore = () => { const next = !moreOpen; setMoreOpen(next); saveMoreOpen(next); };

  const tierLabel = isFree ? t('Akun gratis') : isTrial ? t('Akses trial') : t('Member Library');
  const groups = navGroups(profile);
  if (!pwa.installed) {
    groups[groups.length - 1].items.push({ action: pwa.install, label: t('Pasang aplikasi'), icon: 'download' });
  }

  return (
    <div className="h-full flex flex-col">
      {/* Logo */}
      <div className={`flex items-center h-16 flex-shrink-0 ${collapsed ? 'justify-center' : 'justify-between px-5'}`}>
        {collapsed ? (
          <button onClick={() => { navigate('/dashboard'); onNavigate && onNavigate(); }} title={t('Beranda')}><LogoMark size={32}/></button>
        ) : (
          <a href="#/dashboard" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); onNavigate && onNavigate(); }} className="flex items-center gap-2.5 min-w-0">
            <LogoMark size={32}/>
            <span className="flex flex-col leading-tight min-w-0">
              <span className="font-display text-[17px] font-semibold text-ink tracking-tight">Talqeeh</span>
              <span className="text-[9px] uppercase tracking-[0.2em] text-ink-soft whitespace-nowrap">{t('Panduan AI · Masisir')}</span>
            </span>
          </a>
        )}
        {!collapsed && onToggle && (
          <button onClick={onToggle} title={t('Ciutkan sidebar')} className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-soft hover:text-ink hover:bg-white/5">
            <Icon name="sidebar" className="w-4 h-4" style={{ stroke: 'currentColor' }}/>
          </button>
        )}
        {mobile && (
          <button onClick={onClose} aria-label={t('Tutup menu')} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/5">
            <Icon name="x" className="w-5 h-5"/>
          </button>
        )}
      </div>

      {/* Menu */}
      <nav className={`flex-1 overflow-y-auto scroll-touch no-scrollbar pb-4 ${collapsed ? 'px-2' : 'px-3'}`}>
        {collapsed && onToggle && (
          <button onClick={onToggle} title={t('Lebarkan sidebar')} className="w-11 h-9 mx-auto mb-2 rounded-xl flex items-center justify-center text-ink-soft hover:text-ink hover:bg-white/5">
            <Icon name="sidebar" className="w-4 h-4" style={{ stroke: 'currentColor' }}/>
          </button>
        )}
        {groups.map((group, gi) => {
          // Grup lipat tetap terbuka kalau halaman aktif ada di dalamnya.
          const hasActive = group.items.some(item => isItemActive(path, item));
          const open = !group.collapsible || collapsed || moreOpen || hasActive;
          return (
          <div key={group.label} className={gi ? 'mt-5' : 'mt-1'}>
            {collapsed
              ? (gi > 0 && <div className="h-px bg-white/[0.06] mx-3 mb-3"/>)
              : group.collapsible
                ? <button onClick={toggleMore} disabled={hasActive} aria-expanded={open}
                    className="w-full flex items-center justify-between px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft hover:text-ink-muted">
                    {group.label}
                    {!hasActive && <Icon name={open ? 'chevronUp' : 'chevronDown'} className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/>}
                  </button>
                : <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft">{group.label}</div>}
            {open && <div className="space-y-0.5">
              {group.items.map(item => (
                <SidebarItem key={item.label} item={item} collapsed={collapsed} onNavigate={onNavigate}
                  active={isItemActive(path, item)} locked={isFree && item.locked}/>
              ))}
            </div>}
          </div>
          );
        })}
      </nav>

      {/* Upgrade + akun */}
      <div className={`flex-shrink-0 border-t border-white/[0.06] ${collapsed ? 'p-2' : 'p-3'}`}>
        {canUpgrade && (collapsed ? (
          <button onClick={() => { navigate('/gabung?plan=imtihan'); onNavigate && onNavigate(); }} title={t('Upgrade ke Paket Imtihan')}
            className="w-11 h-11 mx-auto mb-2 rounded-xl flex items-center justify-center" style={{ background: 'rgba(201,168,106,0.14)', border: '1px solid rgba(201,168,106,0.35)' }}>
            <Icon name="crown" className="w-4 h-4" style={{ stroke: '#c9a86a' }}/>
          </button>
        ) : (
          <div className="rounded-xl p-3.5 mb-3 relative overflow-hidden" style={{ background: 'linear-gradient(160deg, rgba(201,168,106,0.16), rgba(201,168,106,0.04))', border: '1px solid rgba(201,168,106,0.3)' }}>
            <div className="flex items-center gap-2 text-sm font-semibold text-ink mb-1">
              <Icon name="crown" className="w-4 h-4" style={{ stroke: '#c9a86a' }}/> {isTrial ? t('Amankan aksesmu') : t('Buka semua fitur')}
            </div>
            <p className="text-[11px] text-ink-muted leading-relaxed mb-3">
              {isTrial ? t('Aksesmu masih trial (sementara).') : t('Semua {n} maddah, bank soal, dan Siap Imtihan.', { n: CATALOG.maddah })} {t('Paket Imtihan: Library selamanya + {ai}.', { ai: imtihanAi() })}
            </p>
            <button onClick={() => { navigate('/gabung?plan=imtihan'); onNavigate && onNavigate(); }} className="btn btn-gold w-full text-xs py-2 justify-center">
              Paket Imtihan · {formatRupiah(imtihanTotal)}
            </button>
          </div>
        ))}

        {collapsed ? (
          <div className="flex flex-col items-center gap-1">
            <div title={`${session?.name || ''}${session?.email ? ` · ${session.email}` : ''} · ${tierLabel}`}><Avatar name={session?.name} size={34}/></div>
            <ThemeToggle compact className="w-11 h-9 rounded-xl"/>
            <LangCycle/>
            <button onClick={() => (confirmLogout ? logout() : setConfirmLogout(true))} title={confirmLogout ? t('Klik lagi untuk keluar') : t('Logout')}
              className={`w-11 h-9 rounded-xl flex items-center justify-center ${confirmLogout ? 'bg-rose-500/15 text-rose-400' : 'text-ink-soft hover:text-ink hover:bg-white/5'}`}>
              <Icon name="logout" className="w-4 h-4" style={{ stroke: 'currentColor' }}/>
            </button>
          </div>
        ) : confirmLogout ? (
          <div className="flex items-center gap-2 px-1 py-1">
            <span className="text-xs text-ink-muted flex-1">{t('Keluar dari akun?')}</span>
            <button onClick={() => logout()} className="text-xs font-medium text-rose-400 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20">{t('Ya, keluar')}</button>
            <button onClick={() => setConfirmLogout(false)} className="text-xs text-ink-muted px-2 py-1.5 rounded-lg hover:bg-white/5">{t('Batal')}</button>
          </div>
        ) : (
          <>
          {window.LangSwitch && <div className="flex justify-center mb-2"><window.LangSwitch/></div>}
          <div className="flex items-center gap-3 px-1.5 py-1">
            <Avatar name={session?.name}/>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-ink truncate">{session?.name || t('Member')}</div>
              {/* Email Google yang dipakai login — sering ditanya saat bayar atau minta bantuan admin. */}
              {session?.email && <div className="text-[11px] text-ink-muted break-all leading-snug" title={session.email}>{session.email}</div>}
              <div className="text-[11px] truncate" style={{ color: isFree ? '#c9a86a' : '#3ecf8e' }}>{tierLabel}</div>
            </div>
            <ThemeToggle compact/>
            <button onClick={() => setConfirmLogout(true)} title={t('Logout')} className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-soft hover:text-ink hover:bg-white/5">
              <Icon name="logout" className="w-4 h-4" style={{ stroke: 'currentColor' }}/>
            </button>
          </div>
          </>
        )}
      </div>
    </div>
  );
};

/* Tab bawah HP: 4 tujuan utama + tombol Menu (buka drawer). */
const ShellTabBar = ({ onMenu, menuOpen }) => {
  const { profile } = useAuth();
  const path = useRoute();
  const maddahTo = maddahPathFor(profile);
  const tabs = [
    { to: '/dashboard',  label: t('Beranda'),    icon: 'home',     active: path === '/dashboard' },
    { to: maddahTo,      label: 'Maddah',     icon: 'layers',   active: ['/maddah', '/mahad-maddah', '/s2-maddah'].some(m => pathMatches(path, m)) },
    { to: '/ai-partner', label: 'AI Partner', icon: 'sparkles', active: pathMatches(path, '/ai-partner') },
    { to: '/kurasah',    label: 'Kurasah',    icon: 'pen',      active: pathMatches(path, '/kurasah') },
  ];
  const Tab = ({ label, icon, active, onClick }) => (
    <button onClick={onClick} className="flex-1 flex flex-col items-center justify-center gap-1 relative">
      {active && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[3px] rounded-b-full" style={{ background: '#3ecf8e' }}/>}
      <Icon name={icon} className="w-5 h-5" style={{ stroke: active ? '#3ecf8e' : 'rgba(var(--fg, 255,255,255),0.45)' }}/>
      <span className={`text-[10px] leading-none ${active ? 'font-semibold' : ''}`} style={{ color: active ? '#3ecf8e' : 'rgba(var(--fg, 255,255,255),0.45)' }}>{label}</span>
    </button>
  );
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-[100] border-t"
      style={{ background: 'rgba(var(--surf, 12,12,12),0.94)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderTopColor: 'rgba(var(--fg, 255,255,255),0.08)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex items-stretch" style={{ height: 60 }}>
        {tabs.map(tab => <Tab key={tab.to} {...tab} active={tab.active && !menuOpen} onClick={() => navigate(tab.to)}/>)}
        <Tab label={t('Menu')} icon="menu" active={menuOpen} onClick={onMenu}/>
      </div>
    </nav>
  );
};

const AppShell = ({ title, children }) => {
  const { session, isFree, canUpgrade } = useAuth();
  const path = useRoute();
  const isDesktop = useMedia('(min-width: 768px)');
  const isWide = useMedia('(min-width: 1180px)');
  const [collapsedPref, setCollapsedPref] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Layar sedang (tablet/laptop kecil) otomatis pakai sidebar ikon supaya konten tetap lega.
  const collapsed = collapsedPref || !isWide;
  const sidebarW = isDesktop ? (collapsed ? SIDEBAR_W_COLLAPSED : SIDEBAR_W) : 0;

  useEffect(() => { setDrawerOpen(false); }, [path]);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('app-shell');
    root.style.setProperty('--sidebar-w', sidebarW + 'px');
    root.style.setProperty('--tabbar-height', isDesktop ? '0px' : '60px');
    return () => {
      root.classList.remove('app-shell');
      root.style.removeProperty('--sidebar-w');
      root.style.setProperty('--tabbar-height', '0px');
    };
  }, [sidebarW, isDesktop]);
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  const toggle = () => { const next = !collapsedPref; setCollapsedPref(next); saveCollapsed(next); };

  return (
    <div className="min-h-screen">
      {/* Sidebar desktop */}
      <aside className="hidden md:block fixed top-0 left-0 bottom-0 z-40 border-r border-white/[0.06] transition-[width] duration-200"
        style={{ width: sidebarW, background: 'linear-gradient(180deg, rgba(var(--surf, 20,20,20),0.98), rgba(var(--surf, 12,12,12),0.98))' }}>
        <SidebarContent collapsed={collapsed} onToggle={isWide ? toggle : null}/>
      </aside>

      {/* Drawer HP */}
      {drawerOpen && !isDesktop && (
        <div className="fixed inset-0 z-[110]">
          <div className="absolute inset-0 bg-night-950/70 backdrop-blur-sm modal-back" onClick={() => setDrawerOpen(false)}/>
          <aside className="absolute top-0 left-0 bottom-0 w-[84%] max-w-[300px] border-r border-white/[0.08] drawer-enter"
            style={{ background: 'var(--bg-1, #111)', paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}>
            <SidebarContent mobile onClose={() => setDrawerOpen(false)} onNavigate={() => setDrawerOpen(false)}/>
          </aside>
        </div>
      )}

      <div className="transition-[padding] duration-200" style={{ paddingLeft: sidebarW }}>
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-night-900/80 backdrop-blur-xl" style={{ paddingTop: 'var(--safe-top)' }}>
          <div className="flex items-center gap-3 px-4 md:px-8 h-14 md:h-16">
            {!isDesktop && (
              <button onClick={() => setDrawerOpen(true)} aria-label={t('Buka menu')} className="w-9 h-9 -ml-1.5 rounded-lg flex items-center justify-center hover:bg-white/5">
                <Icon name="menu" className="w-5 h-5"/>
              </button>
            )}
            {!isDesktop && <LogoMark size={26}/>}
            <div className="font-display text-base md:text-lg font-semibold text-ink truncate flex-1 min-w-0">{title}</div>
            {window.WorkshopHeaderButton && <window.WorkshopHeaderButton className="!py-1.5 !px-3.5"/>}
            {window.TokenMeter && <window.TokenMeter/>}
            <GlobalSearch/>
            {!isDesktop && (
              <button onClick={() => window._openGlobalSearch && window._openGlobalSearch()} aria-label={t('Cari')} className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-soft hover:bg-white/5">
                <Icon name="search" className="w-5 h-5"/>
              </button>
            )}
            {isDesktop && canUpgrade && (
              <button onClick={() => navigate('/gabung?plan=imtihan')} className="btn btn-gold text-xs py-2 px-3.5">
                <Icon name="crown" className="w-3.5 h-3.5"/> {t('Upgrade')}
              </button>
            )}
            {isDesktop && (
              <button onClick={openTutorial} title={t('Tutorial')} className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-soft hover:text-ink hover:bg-white/5">
                <Icon name="info" className="w-[18px] h-[18px]" style={{ stroke: 'currentColor' }}/>
              </button>
            )}
            {!isDesktop && (
              <button onClick={() => setDrawerOpen(true)} aria-label={t('Akun')}><Avatar name={session?.name} size={32}/></button>
            )}
          </div>
        </header>

        <main className="has-tabbar">{children}</main>
      </div>

      <ShellTabBar onMenu={() => setDrawerOpen(o => !o)} menuOpen={drawerOpen}/>
    </div>
  );
};

Object.assign(window, { AppShell });
