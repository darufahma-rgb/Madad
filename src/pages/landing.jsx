import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { terminOn } from '../termin.js';
import { rapat } from '../bonus-harga.js';
import { HEIR_BY_ID } from '../mawaris-engine.js';
import { MAWARIS_DEMO } from '../mawaris-demo.js';
import { HeirSprite, HeirSpriteStyles } from '../components/heir-sprites.jsx';
import { PlanDemo, LibraryDemo, PartnerDemo, ArudhVisual, MantiqVisual } from './landing-demos.jsx';
import { t } from '../i18n.js';
import { H3GuestOffer } from '../components/h3-offer.jsx';
import { labelJurusan, labelTingkat } from '../talkhis-jenjang.js';
import { MUQARANAH_CONTOH } from '../muqaranah-contoh.js';
import { BannerGame } from '../sampul-game.jsx';
import { PaketHarga } from '../components/paket-harga.jsx';
/* Talqih — Landing page v6: hero premium 2-kolom, geometric bg */


const LANDING_STYLES = `
  .kali-display  { font-family: "Reem Kufi","Noto Kufi Arabic",sans-serif; direction:rtl; }
  .kali-elegant  { font-family: "Aref Ruqaa",serif; direction:rtl; }
  .hero-headline { font-family: "DM Sans",system-ui,sans-serif; }

  .hov-lift      { transition:transform .2s ease, box-shadow .2s ease; cursor:pointer; }
  .hov-lift:hover{ transform:translateY(-3px); box-shadow:0 12px 40px -12px rgba(201,168,106,.2); }

  @keyframes geo-spin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  .hero-geo-bg {
    animation: geo-spin 60s linear infinite;
    transform-origin: center center;
  }

  @keyframes card-float {
    0%,100% { transform: translateY(0px); }
    50%      { transform: translateY(-6px); }
  }
  .hero-card-float {
    animation: card-float 4s ease-in-out infinite;
  }

  .btn-hero-gold {
    display:inline-flex; align-items:center; gap:8px;
    background: linear-gradient(135deg, #D4A017, #F0C040);
    color: #1a1a1a;
    font-weight: 600;
    padding: 16px 32px;
    border-radius: 50px;
    font-size: 15px;
    border: none;
    cursor: pointer;
    transition: transform .2s ease, filter .2s ease;
    white-space: nowrap;
  }
  .btn-hero-gold:hover { transform: scale(1.03); filter: brightness(1.1); }

  .btn-hero-dark {
    display:inline-flex; align-items:center; gap:8px;
    background: rgba(var(--fg, 255,255,255),0.08);
    border: 1px solid rgba(var(--fg, 255,255,255),0.2);
    color: white;
    font-weight: 500;
    padding: 16px 32px;
    border-radius: 50px;
    font-size: 15px;
    cursor: pointer;
    transition: background .2s ease;
    white-space: nowrap;
  }
  .btn-hero-dark:hover { background: rgba(var(--fg, 255,255,255),0.15); }
`;

const StyleInject = () => {
  useEffect(() => {
    const id = "landing-styles-v6";
    if (!document.getElementById(id)) {
      const el = document.createElement("style");
      el.id = id; el.textContent = LANDING_STYLES;
      document.head.appendChild(el);
    }
  }, []);
  return null;
};

const Reveal = ({ children, className = "", style, delay = 0, ...rest }) => (
  <div
    className={"reveal-anim reveal-d-" + delay + (className ? " " + className : "")}
    style={style}
    {...rest}
  >{children}</div>
);

/* ── Islamic Geometric Background ───────────────────────────── */
const HeroGeoBg = () => (
  <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
    <svg
      className="hero-geo-bg"
      style={{ position:"absolute", width:"200%", height:"200%", top:"-50%", left:"-50%" }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="islamic-star" patternUnits="userSpaceOnUse" width="80" height="80">
          {/* 8-pointed star */}
          <polygon
            points="40,6 47.5,25.5 64,14 53.5,31 73,34.5 54.5,41 66,57.5 46,49 40,68 34,49 14,57.5 25.5,41 7,34.5 26.5,31 16,14 32.5,25.5"
            fill="none" stroke="#7C4DFF" strokeWidth="0.7"
          />
          {/* Small center diamond */}
          <polygon
            points="40,32 44,40 40,48 36,40"
            fill="none" stroke="#C9A86A" strokeWidth="0.4" opacity="0.6"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#islamic-star)" opacity="0.10"/>
    </svg>
  </div>
);

/* ── Hero Preview Card ───────────────────────────────────────── */
const HeroCard = () => (
  <div className="hero-card-float">
    <div
      className="rounded-[20px] p-7 relative overflow-hidden"
      style={{
        background: "rgba(var(--fg, 255,255,255),0.06)",
        backdropFilter: "blur(16px)",
        border: "1px solid rgba(var(--fg, 255,255,255),0.12)",
        boxShadow: "0 0 60px rgba(139,92,246,0.20), 0 24px 48px rgba(0,0,0,0.35)",
        width: "100%",
        maxWidth: "360px",
      }}
    >
      {/* Subtle inner glow top */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"/>

      {/* Arabic title top-right */}
      <div className="flex items-start justify-between mb-4">
        <div/>
        <div
          className="arabic-display text-gold-300 leading-none"
          style={{ fontSize:"38px", direction:"rtl", fontFamily:'"Reem Kufi","Noto Kufi Arabic",sans-serif' }}
        >
          النحو
        </div>
      </div>

      {/* Maddah name */}
      <div className="mb-1">
        <div className="font-display text-xl font-semibold text-ink">{t('Nahwu Dasar')}</div>
        <div className="text-sm text-ink-soft">{t('Ilmu Sintaksis Arab')}</div>
      </div>

      {/* AI chips */}
      <div className="flex flex-wrap gap-1.5 mt-3 mb-4">
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-medium">Claude</span>
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-gold-500/10 text-gold-300 border border-gold-500/22 font-medium">NotebookLM</span>
      </div>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-4"/>

      {/* Stats */}
      <div className="mb-1 text-sm text-ink">
        <span className="font-semibold text-gold-300">17</span>
        <span className="text-ink-muted"> {t('template prompt')}</span>
      </div>
      <div className="text-xs text-ink-soft mb-4">{t('Pahami · Hafal · Latihan · Ujian')}</div>

      {/* AI Recommendation box */}
      <div className="rounded-xl p-3.5" style={{ background:"rgba(62,207,142,0.10)", border:"1px solid rgba(62,207,142,0.18)" }}>
        <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-medium mb-2 flex items-center gap-1.5">
          <span className="text-gold-400">✦</span> {t('AI Rekomendasi')}
        </div>
        <div className="text-sm font-semibold text-ink mb-1">NotebookLM</div>
        <div className="text-[11px] text-ink-muted leading-relaxed">
          {t('Sesuai: hafalan matan')}<br/>{t('Untuk: Nahwu Dasar')}
        </div>
      </div>
    </div>
  </div>
);

/* ── Hero Showcase Card (floating focal point) ───────────────── */
const HeroShowcaseCard = () => (
  <div className="relative w-full max-w-md mx-auto">
    {/* Glow behind card */}
    <div className="absolute pointer-events-none" style={{
      inset: "-24px",
      background: "linear-gradient(135deg, rgba(62,207,142,0.25), rgba(201,168,106,0.12))",
      filter: "blur(48px)",
      borderRadius: "50%",
    }}/>
    <div className="card-glass-strong p-7 relative text-left">
      {/* Top row */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="font-display text-2xl font-semibold text-ink">{t('Nahwu Dasar')}</div>
          <div className="text-sm text-ink-muted mt-0.5">{t('Ilmu Sintaksis Arab')}</div>
        </div>
        <div className="arabic-display text-gold-300 text-3xl leading-none" style={{direction:"rtl",fontFamily:'"Reem Kufi","Noto Kufi Arabic",sans-serif'}}>النحو</div>
      </div>
      {/* AI chips */}
      <div className="flex gap-2 mb-5">
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-medium">Claude</span>
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-ink-muted font-medium">NotebookLM</span>
      </div>
      {/* Stats */}
      <div className="mb-1 text-sm text-ink">
        <span className="font-semibold text-lg text-gold-300">17</span>
        <span className="text-ink-muted"> {t('template prompt')}</span>
      </div>
      <div className="text-xs text-ink-soft mb-5">{t('Pahami · Hafal · Latihan · Ujian')}</div>
      {/* AI rec box */}
      <div className="rounded-xl p-4" style={{ background:"rgba(201,168,106,0.07)", border:"1px solid rgba(201,168,106,0.15)" }}>
        <div className="text-[10px] uppercase tracking-wider text-gold-300 mb-1.5 font-medium flex items-center gap-1">
          <span>✦</span> {t('AI Rekomendasi')}
        </div>
        <div className="font-semibold text-base text-ink mb-0.5">NotebookLM</div>
        <div className="text-xs text-ink-muted">{t('Sesuai: hafalan matan')} · {t('Untuk: Nahwu Dasar')}</div>
      </div>
    </div>
  </div>
);

/* Bukti sosial: jumlah member aktif dari server, sudah dibulatkan ke bawah (mis. 157 → "150+").
   Tidak tampil kalau jumlahnya belum ada atau masih sedikit — jadi klaimnya selalu sesuai data. */
const UserCountBadge = () => {
  const count = useAppSettings().userCount;
  if (!Number.isFinite(count) || count <= 0) return null;
  return (
    <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 mb-6 text-sm"
      style={{ background: "rgba(62,207,142,0.08)", border: "1px solid rgba(62,207,142,0.25)", color: "rgba(var(--fg, 255,255,255),0.78)" }}>
      <Icon name="users" className="w-4 h-4 text-emerald-300 flex-shrink-0"/>
      <span><span className="font-semibold text-emerald-200">{t('{n}+ orang', { n: count.toLocaleString('id-ID') })}</span> {t('sudah gabung di Talqeeh')}</span>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   1. HERO
   ══════════════════════════════════════════════════════════════ */
// Ikut berubah saat pengaturan termuat (model token atau paket lama).
const AiTrustText = () => (useTokens() ? t("AI Partner pakai token, tidak hangus") : t('AI Partner: paket 1 bulan atau Paket Imtihan {days} hari', { days: IMTIHAN_AI_DAYS }));

const LandingHero = ({ onOpenLogin, onOpenJoin }) => {
  // Selama Promo Akhir Tahun berjalan, tombol kedua langsung ke alur promo (sama dengan kartu promo di bagian Paket).
  const flash = useFlashPromo();
  return (
  <section className="relative overflow-hidden pt-8 md:pt-28 pb-12 md:pb-20">
    {/* Background */}
    <HeroGeoBg/>
    <GlowBlob color="rgba(62,207,142,0.14)" size={700} top={-200} left={-100}/>
    <GlowBlob color="rgba(201,168,106,0.08)" size={500} top={300} right={-150}/>
    {/* Radial vignette — fokus ke tengah */}
    <div className="absolute inset-0 pointer-events-none" style={{
      background: "radial-gradient(ellipse 75% 65% at 50% 40%, transparent 25%, rgba(var(--surf, 12,12,12),0.45) 100%)"
    }}/>

    <div className="container-x relative">
      <div className="max-w-3xl mx-auto text-center flex flex-col items-center">

        {/* Arabic brand */}
        <Reveal delay={0}>
          <img
            src="/assets/talqeeh-logo.png"
            alt="Talqeeh"
            style={{
              width: "72px",
              height: "auto",
              display: "block",
              margin: "0 auto 20px",
              filter: "drop-shadow(0 0 20px rgba(62, 207, 142, 0.30))",
            }}
          />
        </Reveal>

        {/* Bukti sosial */}
        <Reveal delay={60}>
          <UserCountBadge/>
        </Reveal>

        {/* Ajakan main langsung ke ronde coba. */}
        <Reveal delay={90}>
          <a href="#/battle?coba=1" data-hero-game
            className="inline-flex items-center gap-2 rounded-full pl-1.5 pr-3.5 py-1.5 mb-6 text-sm"
            style={{ border: "1px solid rgba(201,168,106,0.35)", background: "rgba(201,168,106,0.07)", color: "rgba(var(--fg, 255,255,255),0.82)" }}>
            <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0" style={{ background: "#C9A86A", color: "#141414" }}>{t('Baru')}</span>
            <span className="text-left">{t('Main Talqeeh Boardgame 1 ronde, gratis')} →</span>
          </a>
        </Reveal>

        {/* Headline */}
        <Reveal delay={120}>
          <h1 className="hero-headline text-white mb-6" style={{
            fontFamily: '"DM Sans",system-ui,sans-serif',
            fontSize: "clamp(38px, 8vw, 96px)",
            fontWeight: 800,
            lineHeight: 0.98,
            letterSpacing: "-0.04em",
          }}>
            {t('Paham muqarrar')}{" "}
            <br className="hidden sm:block"/>
            <span style={{
              background: "linear-gradient(135deg, #3ecf8e 0%, #4ade80 50%, #C9A86A 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}>{t('dengan AI.')}</span>
          </h1>
        </Reveal>

        {/* Sub-headline */}
        <Reveal delay={180}>
          <p className="text-lg md:text-xl mb-10 max-w-xl" style={{ color:"rgba(var(--fg, 255,255,255),0.62)", lineHeight:1.65 }}>
            {t('Kuliah cepat, diktat Arab tebal, maddah numpuk? Talqeeh menemanimu dari hari pertama kuliah: memahami materinya, mengulang sedikit tiap hari, sampai berlatih seperti ujian. Coba satu maddah dulu, gratis.')}
          </p>
        </Reveal>

        {/* CTA */}
        <Reveal delay={240}>
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-center mb-5 w-full sm:w-auto px-4 sm:px-0">
            {/* StoryBrand: ajakan transisi (rencana gratis) + ajakan langsung (paket). */}
            <button onClick={() => {
                window.logFunnel?.('starter', 'landing_hero');
                // Belum masuk: /mulai membuka login Google, lalu postLoginPath kembali ke sini.
                try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/mulai', at: Date.now() })); } catch {}
                navigate("/mulai");
              }}
              className="btn-hero-gold w-full sm:w-auto" style={{ justifyContent: "center" }} data-hero-plan>
              {t('Coba 1 menit · gratis')} <Icon name="arrowRight" className="w-4 h-4"/>
            </button>
            {flash ? (
              <button onClick={() => onOpenJoin("imtihan")}
                className="btn-hero-dark w-full sm:w-auto" style={{ justifyContent: "center" }} data-hero-paket data-hero-promo>
                {t('Ambil promo imtihan')}
              </button>
            ) : (
              <button onClick={() => { document.getElementById("paket")?.scrollIntoView({ behavior: "smooth" }); }}
                className="btn-hero-dark w-full sm:w-auto" style={{ justifyContent: "center" }} data-hero-paket>
                {t('Lihat Paket Imtihan')}
              </button>
            )}
          </div>
        </Reveal>

        {/* Login link */}
        <Reveal delay={300}>
          <div className="mb-10 text-sm" style={{ color:"rgba(var(--fg, 255,255,255),0.42)" }}>
            {t('Sudah member?')}{" "}
            <button
              onClick={onOpenLogin}
              style={{ color:"var(--a-green, #3ecf8e)", textDecoration:"underline", textUnderlineOffset:"3px", background:"none", border:"none", cursor:"pointer", fontSize:"14px", padding:"10px 4px", margin:"-10px -4px" }}
            >
              {t('Masuk dengan Google')}
            </button>
          </div>
        </Reveal>

        {/* Trust row */}
        <Reveal delay={340}>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mb-2 md:mb-16">
            {[t('{n} maddah Al-Azhar siap pakai', { n: CATALOG.maddah }), t('{n} template prompt', { n: CATALOG.prompts }), t("Library sekali bayar, selamanya"), <AiTrustText key="ai"/>].map((item, i) => (
              <span key={i} className="flex items-center gap-2 text-xs" style={{ color:"rgba(var(--fg, 255,255,255),0.42)" }}>
                <Icon name="check" className="w-3.5 h-3.5 text-gold-400 flex-shrink-0"/>{item}
              </span>
            ))}
          </div>
        </Reveal>

      </div>
    </div>
  </section>
  );
};

/* ══════════════════════════════════════════════════════════════
   1b. RENCANA 3 LANGKAH & DUA SKENARIO (StoryBrand: kamu pahlawannya, Talqeeh pemandunya)
   ══════════════════════════════════════════════════════════════ */
const StoryPlanSection = () => {
  const steps = [
    ['mic', t('Pahami tiap kuliah'), t('Rekam kuliah dengan Live Caption atau unggah diktatnya. Teks Arabnya diterjemahkan, istilah penting dijelaskan, lalu jadi talkhis yang rapi.')],
    ['list', t('Ulang sedikit tiap hari'), t('Flashcard dan kuis pendek dari materimu sendiri, supaya yang dipelajari di awal semester tidak hilang saat imtihan tiba.')],
    ['pen', t('Latihan seperti ujian asli'), t('Simulasi tahriri dan syafawi dari soal tahun-tahun lalu, dinilai seperti duktur, lengkap dengan jawaban ideal dan koreksi bahasa Arab.')],
  ];
  return (
    <section className="section pt-4" data-story>
      <div className="container-x max-w-5xl">
        <Reveal className="text-center mb-10">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 inline-flex items-center gap-2"><span className="w-6 h-px bg-gold-500/70"/>{t('CARANYA')}<span className="w-6 h-px bg-gold-500/70"/></div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1]">{t('Belajar rutin, imtihan jadi ringan')}</h2>
          <p className="text-ink-muted mt-3 max-w-2xl mx-auto">{t("Talqeeh menemanimu sepanjang semester, bukan cuma menjelang ujian. Saat imtihan datang, kamu tinggal muraja'ah, tanpa malam kebut semalam.")}</p>
        </Reveal>
        <div className="grid md:grid-cols-3 gap-4">
          {steps.map(([icon, judul, d], i) => (
            <Reveal key={judul} delay={i * 80}>
              <div className="card-glass p-6 h-full flex flex-col">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-gold-200" style={{ background: 'rgba(201,168,106,0.16)', border: '1px solid rgba(201,168,106,0.4)' }}>{i + 1}</span>
                  <Icon name={icon} className="w-5 h-5 text-emerald-300"/>
                </div>
                <h3 className="text-lg font-semibold text-ink mt-4">{judul}</h3>
                <p className="text-sm text-ink-muted mt-1.5 leading-relaxed mb-4">{d}</p>
                <div className="mt-auto"><PlanDemo kind={i}/></div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-12">
          <h3 className="font-display text-2xl md:text-3xl font-semibold text-ink text-center">{t('Bayangkan satu semester')}</h3>
        </Reveal>
        <div className="grid md:grid-cols-2 gap-4 mt-6">
          <Reveal>
            <div className="rounded-2xl p-6 h-full" style={{ border: '1px solid rgba(248,113,113,0.3)', background: 'rgba(248,113,113,0.05)' }}>
              <div className="text-xs uppercase tracking-wider text-rose-300 font-semibold">{t('Tanpa rencana')}</div>
              <ul className="mt-3 space-y-2 text-sm text-ink-muted">
                {[t('Catatan kuliah tercecer, sebagian tidak sempat ditulis'), t('Diktat baru dibuka sebulan sebelum imtihan'), t('Materi awal semester sudah lupa saat ujian'), t('Malam sebelum ujian begadang, masuk ruangan dengan panik')].map(x => (
                  <li key={x} className="flex gap-2"><span className="text-rose-300">✕</span>{x}</li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={80}>
            <div className="rounded-2xl p-6 h-full" style={{ border: '1px solid rgba(62,207,142,0.35)', background: 'rgba(62,207,142,0.06)' }}>
              <div className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">{t('Dengan Talqeeh')}</div>
              <ul className="mt-3 space-y-2 text-sm text-ink">
                {[t('Tiap kuliah langsung jadi catatan dan talkhis yang rapi'), t('Ulang 15 menit sehari dengan flashcard dan kuis'), t('Bab yang paling sering keluar sudah dilatih jauh hari'), t("Menjelang imtihan cukup muraja'ah, lalu tidur cukup")].map(x => (
                  <li key={x} className="flex gap-2"><span className="text-emerald-300">✓</span>{x}</li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
        <Reveal className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={() => { window.logFunnel?.('imtihan', 'landing_cta'); navigate('/mode-imtihan'); }} className="btn-hero-gold" style={{ justifyContent: 'center' }} data-story-plan>{t('Susun rencana imtihanku · gratis')}</button>
          <button onClick={() => document.getElementById('paket')?.scrollIntoView({ behavior: 'smooth' })} className="btn-hero-dark" style={{ justifyContent: 'center' }}>{t('Lihat Paket Imtihan')}</button>
        </Reveal>
      </div>
    </section>
  );
};

/* ══════════════════════════════════════════════════════════════
   2. SAMPLE MADDAH
   ══════════════════════════════════════════════════════════════ */
const SampleMaddahSection = () => (
  <section id="preview" className="section pt-0">
    <div className="container-x">
      <Reveal className="mb-10 text-center">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 inline-flex items-center gap-2">
          <span className="w-6 h-px bg-gold-500/70"/>{t('COBAIN DULU')}<span className="w-6 h-px bg-gold-500/70"/>
        </div>
        <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1] mb-4">
          {t('Buka satu maddah sekarang.')}<br className="hidden md:block"/> {t('Rasakan bedanya.')}
        </h2>
        <p className="text-ink-muted text-base max-w-xl mx-auto">
          {t('Nahwu terbuka tanpa daftar dan tanpa bayar. Salin satu prompt ke AI favoritmu, lalu lihat jawabannya. Kalau tidak terasa beda, tidak perlu lanjut.')}
        </p>
      </Reveal>
      <Reveal>
        <div className="max-w-3xl mx-auto">
          <div className="card-glass-strong p-8 md:p-10 relative overflow-hidden hov-lift"
            onClick={() => navigate("/sample/nahwu")}>
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-gold-500/8 blur-3xl pointer-events-none"/>
            <div className="flex items-start justify-between mb-6 gap-4">
              <div>
                <div className="arabic-display text-gold-300 text-3xl md:text-4xl mb-2" style={{direction:"rtl"}}>النحو</div>
                <h3 className="font-display text-2xl md:text-3xl font-semibold text-ink">
                  Nahwu — {t('Ilmu Sintaksis Arab')}
                </h3>
                <p className="text-sm text-ink-muted mt-1">{t('Universal · Diambil semua fakultas Adaby')}</p>
              </div>
              <span className="chip-glass text-[10px] flex-shrink-0">{t('GRATIS')}</span>
            </div>
            <div className="mb-6 p-4 rounded-xl" style={{background:"rgba(62,207,142,0.06)",border:"1px solid rgba(62,207,142,0.15)"}}>
              <div className="text-xs uppercase tracking-wider mb-2 font-medium" style={{color:"var(--a-green, #3ecf8e)"}}>{t('AI yang direkomendasikan')}</div>
              <div className="flex items-center gap-3 text-sm text-ink">
                <span className="font-semibold">NotebookLM</span>
                <span className="text-ink-soft">+</span>
                <span className="font-semibold">Claude</span>
              </div>
            </div>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-5">
              {[{n:4,l:t("Pahami")},{n:3,l:t("Hafal")},{n:3,l:t("Latihan")},{n:2,l:t("Ujian")},{n:2,l:"Talaqqi"},{n:3,l:t("Eksplor")}].map((c,i)=>(
                <div key={i} className="text-center p-3 rounded-xl" style={{background:"rgba(var(--fg, 255,255,255),0.03)",border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
                  <div className="font-display text-xl text-ink font-semibold">{c.n}</div>
                  <div className="text-[10px] text-ink-soft uppercase tracking-wider mt-1">{c.l}</div>
                </div>
              ))}
            </div>
            <div className="text-center text-sm text-ink-muted mb-5">{t('17 template prompt siap pakai')}</div>
            <div className="flex justify-center">
              <span className="btn btn-gold px-6 py-3 text-sm pointer-events-none">{t('Buka Sample Nahwu')} →</span>
            </div>
          </div>
          <p className="text-center text-xs text-ink-soft mt-4">
            {t('Sample ini gratis selamanya · {n} maddah lainnya ada di paket Library.', { n: CATALOG.maddah - 1 })}
          </p>
        </div>
      </Reveal>
    </div>
  </section>
);

/* ══════════════════════════════════════════════════════════════
   2.7 DUA CARA BELAJAR — Library vs AI Partner
   ══════════════════════════════════════════════════════════════ */
const TwoWaysSection = () => {
  useAppSettings(); // render ulang saat pengaturan termuat (teks paket mengikuti model token)
  const ways = [
    {
      badge: "Library", tone: "gold", when: t("Sekali bayar · selamanya"),
      title: t("Tinggal salin, AI langsung paham maddahmu"),
      desc: t("Pilih maddah, pilih tujuan (pahami, hafal, latihan, ujian), salin prompt, lalu tempel ke AI favoritmu. Prompt otomatis menyesuaikan fakultas, tingkat, dan gaya belajarmu."),
      steps: [t("Pilih maddah"), t("Salin prompt"), t("Tempel ke Claude / ChatGPT / NotebookLM")],
      extras: t("Termasuk bank soal imtihan, Siap Imtihan, Muqaranah, Kurasah, dan Companion harian."),
    },
    {
      badge: "AI Partner", tone: "emerald", when: getAppSettings()?.tokens ? t("Pakai token · tidak hangus") : t('Tambahan · 1 bulan atau {days} hari (Paket Imtihan)', { days: IMTIHAN_AI_DAYS }),
      title: t("Unggah diktatmu, bahan belajarnya jadi sendiri"),
      desc: t("Diktat, slide, foto kitab, atau rekaman kuliah. AI Partner membaca isinya, termasuk teks Arab, lalu menyiapkan ringkasan, flashcard, sampai soal latihan. Kamu tidak perlu menyusun prompt sama sekali."),
      steps: [t("Unggah PDF, Word, slide, foto, atau rekaman"), t("Dapat ringkasan berpenjelasan, peta konsep, mufradat, flashcard, kuis, soal tahriri"), t("Tutor yang mengajar dari materimu, terjemah & i'rab, simulasi syafawi dengan suara")],
      extras: t("Termasuk talkhis otomatis muqarrar (PDF siap cetak) dan Tanya AI. Bisa dicoba gratis 1 materi pendek — cukup masuk dengan Google."),
    },
  ];
  const toneClass = {
    gold:    { chip: "bg-gold-500/10 border-gold-500/20 text-gold-300", dot: "bg-gold-400", num: "text-gold-300", border: "rgba(201,168,106,.22)" },
    emerald: { chip: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300", dot: "bg-emerald-400", num: "text-emerald-300", border: "rgba(62,207,142,.30)" },
  };
  return (
    <section className="section pt-0">
      <div className="container-x">
        <Reveal className="mb-10 text-center">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{t('DUA CARA BELAJAR')}<span className="w-6 h-px bg-gold-500/70"/>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1] mb-4">
            {t('Library untuk semua maddah.')}<br className="hidden md:block"/> {t('AI Partner untuk materimu sendiri.')}
          </h2>
          <p className="text-ink-muted text-base max-w-xl mx-auto">
            {t('Library adalah inti Talqeeh. AI Partner tambahan opsional, buat kamu yang mau AI langsung mengolah diktat kuliahmu.')}
          </p>
        </Reveal>
        <div className="grid md:grid-cols-2 gap-5 max-w-5xl mx-auto">
          {ways.map(w => {
            const tone = toneClass[w.tone];
            return (
              <Reveal key={w.badge}>
                <div className="card-glass p-7 h-full flex flex-col" style={{ border: `1px solid ${tone.border}` }}>
                  <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
                    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs ${tone.chip}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`}/>{w.badge}
                    </span>
                    <span className="text-[11px] uppercase tracking-wider text-ink-soft">{w.when}</span>
                  </div>
                  <h3 className="font-display text-xl md:text-2xl font-semibold text-ink mb-3">{w.title}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed mb-5">{w.desc}</p>
                  {w.tone === "gold" ? <LibraryDemo/> : <PartnerDemo/>}
                  <ol className="sr-only">
                    {w.steps.map(s => <li key={s}>{s}</li>)}
                  </ol>
                  <p className="text-xs text-ink-soft leading-relaxed mt-auto">{w.extras}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ══════════════════════════════════════════════════════════════
   4. ALL MADDAH PREVIEW
   ══════════════════════════════════════════════════════════════ */
const AllMaddahPreview = () => {
  // Jumlah per kelompok ditulis di CATALOG (layout.jsx) supaya halaman depan tidak mengunduh data maddahnya.
  // scripts/bagian.test.mjs memastikan angkanya sama dengan isi Library.
  const countS1 = (cat) => CATALOG.perKelompok[cat];
  const groups = [
    { label:"Quran & Tafsir", arabic:"القرآن والتفسير", count:countS1("qurani"),
      color:"from-emerald-500/10 to-emerald-700/3",
      sample:["Tafsir Tahlili","Tafsir Maudhu'i","'Ulum Al-Qur'an","Qira'at"] },
    { label:"Hadits & Mustholah", arabic:"الحديث والمصطلح", count:countS1("haditsi"),
      color:"from-emerald-400/8 to-emerald-600/2",
      sample:["Hadits Tahlili","Mustholah Hadits","Manahij Muhadditsin","Takhrij"] },
    { label:"Fiqh & Ushul", arabic:"الفقه والأصول", count:countS1("fiqhi"),
      color:"from-gold-500/10 to-gold-700/3",
      sample:["Fiqh Madzhabi","Fiqh Muqaran","Ushul Fiqh","Qawa'id Fiqhiyyah"] },
    { label:t("Aqidah & Pemikiran"), arabic:"العقيدة والفكر", count:countS1("aqdi"),
      color:"from-emerald-500/8 to-transparent",
      sample:["Tauhid","'Aqidah & Firaq","Mantiq","Tasawwuf"] },
    { label:"Lughah Arabiyah", arabic:"اللغة العربية", count:countS1("lughawi"),
      color:"from-gold-400/10 to-emerald-600/4",
      sample:["Nahwu","Sharaf","Balaghah","Qira'ah (DL)"] },
    { label:"Tarikh, Dakwah & Tarbiyah", arabic:"التاريخ والدعوة", count:countS1("tarikhi"),
      color:"from-emerald-600/8 to-gold-600/4",
      sample:["Sirah Nabawiyah","Tarikh Tasyri'","Dakwah & I'lam","Adyan"] },
    { label:"Ma'had Al-Azhar (I'dadi & Tsanawi)", arabic:"المعهد الأزهري", count:CATALOG.maddahMahad,
      color:"from-gold-500/8 to-emerald-600/4", wide:true,
      sample:["Al-Qur'an & Tajwid","Fiqh","Nahwu",t("Matematika (I'dadi)")] },
  ];
  return (
    <section className="section pt-0">
      <div className="container-x">
        <Reveal className="mb-12 text-center">
          <div id="tools" className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{t("{n} MADDAH · S1 & MA'HAD", { n: CATALOG.maddah })}
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1] mb-4">
            {t('Jurusan apapun. Tingkat berapapun. Talqeeh ada untuk kamu.')}
          </h2>
          <p className="text-ink-muted text-base max-w-xl mx-auto">
            {t('Dashboard cuma menampilkan maddah yang sesuai fakultas, jurusan, dan tingkatmu.')}
          </p>
        </Reveal>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-4">
          {groups.map((f, i) => (
            <Reveal key={i} className={f.wide ? "col-span-2 lg:col-span-3" : ""}>
              <div className={`card-glass p-3.5 md:p-6 hov-lift bg-gradient-to-br ${f.color} h-full min-w-0`}>
                <div className="flex flex-col-reverse md:flex-row items-start md:justify-between gap-2 mb-3 md:mb-4">
                  <div className="min-w-0">
                    <div className="arabic-display text-gold-300 text-xl md:text-2xl mb-1" style={{direction:"rtl"}}>{f.arabic}</div>
                    <h3 className="font-display text-sm md:text-lg font-semibold text-ink leading-snug">{f.label}</h3>
                  </div>
                  <span className="text-[10px] md:text-xs px-2 py-0.5 md:py-1 rounded font-medium flex-shrink-0 md:ml-2" style={{background:"rgba(62,207,142,0.10)",color:"var(--a-green, #3ecf8e)",border:"1px solid rgba(62,207,142,0.20)"}}>
                    {f.count} Maddah
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {f.sample.slice(0,4).map((s, j) => (
                    <li key={j} className={`flex items-center gap-2 text-xs md:text-sm text-ink-muted ${j >= 3 ? "hidden md:flex" : ""}`}>
                      <span className="w-1 h-1 rounded-full bg-gold-400 flex-shrink-0"/>{s}
                    </li>
                  ))}
                  {f.count > 4 && <li className="text-[11px] md:text-xs text-ink-soft italic mt-1">{t('+ {n} lainnya', { n: f.count - 4 })}</li>}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-10 text-center">
          <p className="text-sm text-ink-soft">{t('Total {n} template prompt · Plus template khusus mahasiswa S2', { n: CATALOG.prompts })}</p>
        </Reveal>
      </div>
    </section>
  );
};

/* ══════════════════════════════════════════════════════════════
   5. TESTIMONI
   ══════════════════════════════════════════════════════════════ */
const TestimoniSection = () => {
  // Jumlah member live, sama dengan UserCountBadge di hero (dibulatkan ke bawah oleh server). Kosong → tanpa angka.
  const count = useAppSettings().userCount;
  const memberCount = Number.isFinite(count) && count > 0 ? `${count.toLocaleString('id-ID')}+` : null;
  const testimonials = [
    {
      text: t("Dari yang awalnya ngerasa gak yakin buat ujian jadi akhirnya yakin dan semangat belajar bisa naik berkat adanya Talqeeh."),
      name: t("Member Talqeeh"),
      info: "Al-Azhar Cairo",
      initial: "M",
      color: "var(--a-green, #3ecf8e)",
    },
    {
      text: t("Sangat terbantu dengan urutan maddah, contoh prompt dan rekomendasi AI yang digunakan. Untuk latihan melalui Claude sangat bermanfaat dan nyaman."),
      name: t("Member Talqeeh"),
      info: "Al-Azhar Cairo",
      initial: "M",
      color: "var(--a-violet, #a78bfa)",
    },
    {
      text: t("Inovasi tanpa henti, klass! Big applause untuk seluruh tim Talqeeh."),
      name: t("Member Talqeeh"),
      info: "Al-Azhar Cairo",
      initial: "M",
      color: "var(--a-amber, #fbbf24)",
    },
    {
      text: t("Sangat membantu, apalagi di musim imtihan termin ini. Walaupun masih awam sama AI tapi udah mulai belajar dikit-dikit berkat Talqeeh."),
      name: t("Member Talqeeh"),
      info: "Al-Azhar Cairo",
      initial: "M",
      color: "var(--a-green, #3ecf8e)",
    },
    {
      text: t("Setiap prompt yang disediakan Talqeeh langsung menjelaskan materi yang kita perlukan, dengan penjelasan yang mudah."),
      name: t("Member Talqeeh"),
      info: "Al-Azhar Cairo",
      initial: "M",
      color: "var(--a-amber, #f97316)",
    },
    {
      text: t("Alhamdulillah Talqeeh bisa membantu dalam proses belajar. Prompt-nya lengkap dan sesuai dengan kebutuhan mahasiswa Azhar."),
      name: t("Member Talqeeh"),
      info: "Al-Azhar Cairo",
      initial: "M",
      color: "var(--a-violet, #a78bfa)",
    },
  ];

  return (
    <section className="section pt-0">
      <div className="container-x">
        <Reveal className="mb-10 text-center">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{t('APA KATA MEREKA')}<span className="w-6 h-px bg-gold-500/70"/>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1] mb-4">
            {memberCount ? t('{n} member sudah gabung di Talqeeh', { n: memberCount }) : t('Pelajar sudah merasakan manfaatnya')}
          </h2>
          <p className="text-ink-muted text-base max-w-xl mx-auto">
            {t('Pengalaman nyata mereka yang sudah memakainya.')}
          </p>
        </Reveal>

        <Reveal>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 16,
          }}
          className="testimonial-grid"
          >
            {testimonials.map((tm, i) => (
              <div key={i} className="testimonial-card" style={{
                background: 'var(--bg-1, #111)',
                border: '1px solid rgba(var(--fg, 255,255,255),0.07)',
                borderRadius: 16,
                padding: '20px 20px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                position: 'relative',
                overflow: 'hidden',
              }}>
                <div style={{
                  position: 'absolute', top: 12, right: 16,
                  fontSize: 48, lineHeight: 1,
                  color: tm.color + '18',
                  fontFamily: 'Georgia, serif',
                  fontWeight: 900,
                  userSelect: 'none',
                }}>
                  "
                </div>

                <div style={{ display: 'flex', gap: 3 }}>
                  {[1,2,3,4,5].map(s => (
                    <span key={s} style={{ color: 'var(--a-amber, #fbbf24)', fontSize: 12 }}>★</span>
                  ))}
                </div>

                <p style={{
                  fontSize: 14,
                  lineHeight: 1.75,
                  color: 'var(--t-2, #ccc)',
                  flex: 1,
                  fontStyle: 'italic',
                }}>
                  "{tm.text}"
                </p>

                <div style={{ height: 1, background: 'rgba(var(--fg, 255,255,255),0.06)' }}/>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: tm.color + '22',
                    border: `1px solid ${tm.color}44`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14, fontWeight: 800,
                    color: tm.color,
                    flexShrink: 0,
                  }}>
                    {tm.initial}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--t-1, #fff)' }}>
                      {tm.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--t-4, #666)' }}>
                      {tm.info}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .testimonial-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 10px !important;
          }
          .testimonial-card { padding: 14px 12px 12px !important; gap: 10px !important; }
          .testimonial-card p { font-size: 12px !important; line-height: 1.6 !important; }
        }
        @media (min-width: 769px) and (max-width: 1024px) {
          .testimonial-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </section>
  );
};

/* ══════════════════════════════════════════════════════════════
   5b. HADIAH PREVIEW BANNER
   ══════════════════════════════════════════════════════════════ */
const HadiahPreviewBanner = () => (
  <section style={{ padding: '8px 0 24px' }}>
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 20px' }}>
      <Reveal>
        <div style={{
          padding: '24px 28px',
          borderRadius: 18,
          border: '1px solid rgba(201,168,106,0.25)',
          background: 'linear-gradient(135deg, rgba(201,168,106,0.08) 0%, rgba(10,5,20,0.6) 100%)',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}>
          {/* subtle glow */}
          <div style={{
            position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
            width: 300, height: 120,
            background: 'radial-gradient(ellipse, rgba(201,168,106,0.12) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}/>
          <div style={{
            fontSize: 10, fontWeight: 700, letterSpacing: '0.2em',
            color: '#c9a86c', marginBottom: 8, textTransform: 'uppercase',
          }}>
            {t('Eksklusif untuk Member Talqeeh')}
          </div>
          <div style={{
            fontFamily: '"DM Sans",sans-serif',
            fontSize: 20, fontWeight: 700, color: 'var(--t-1, #fff)', marginBottom: 10,
          }}>
            🎁 {t('Hadiah Spesial Menanti Kamu')}
          </div>
          <div style={{
            fontSize: 13, color: 'var(--t-2, #aaa)', maxWidth: 420, margin: '0 auto', lineHeight: 1.65,
          }}>
            {t('Setiap member Talqeeh mendapatkan akses eksklusif ke platform partner kami.')}{' '}
            {t('Login untuk klaim hadiahmu.')}
          </div>
        </div>
      </Reveal>
    </div>
  </section>
);

/* ══════════════════════════════════════════════════════════════
   5c. LIVE CAPTION — fitur unggulan Paket Imtihan
   Demo di kanan diringkas dari hasil asli Live Caption (uji audio kuliah Ushul Fiqh, bab qiyas),
   ditampilkan bertahap seperti saat kuliah berlangsung.
   ══════════════════════════════════════════════════════════════ */
const LIVE_DEMO = [
  { t: '0:12', ar: 'القياس في اللغة هو التقدير، يعني تقدير شيء بشيء.',
    id: t('Qiyas secara bahasa artinya mengukur/memperkirakan sesuatu dengan sesuatu yang lain.'),
    istilah: [['التَّقْدِير', t('mengukur')]] },
  { t: '0:24', ar: 'وفي الاصطلاح: إلحاق فرع بأصل في حكم لعلة جامعة بينهما.',
    id: t("Secara istilah: menyamakan far' (kasus baru) dengan ashl (kasus asal) dalam hukum karena 'illat yang sama."),
    istilah: [['فَرْع', t('kasus baru')], ['عِلَّة', t('sebab hukum')]] },
  { t: '0:36', ar: 'ركزوا معايا هنا، الأركان الأربعة دي هتيجي في الامتحان أكيد.',
    id: t('Fokus di sini, empat rukun ini pasti keluar di ujian. Catat ya.'), penting: true },
];
const LIVE_POINTS = [
  { icon: 'mic', title: t('Fokus mendengarkan, bukan menulis'), text: t("Nggak perlu panik ketinggalan kalimat. Penjelasan duktur tercatat lengkap, baik fushah maupun 'ammiyah Mesir.") },
  { icon: 'bookmark', title: t('Tahu bagian yang penting'), text: t('Saat duktur menekankan sesuatu, misalnya "ini keluar di imtihan", bagian itu ditandai otomatis. Kamu juga bisa menandai sendiri.') },
  { icon: 'type', title: t('Istilah sulit dijelaskan'), text: t('Istilah yang jarang didengar muncul dengan artinya di bawah tiap kalimat, lalu dirangkum di akhir kuliah.') },
  { icon: 'layers', title: t('Jadi talkhisan siap baca'), text: t('Selesai kuliah, catatanmu jadi talkhisan yang rapi, lalu bisa dibuat flashcard, kuis, sampai Talqeeh Boardgame.') },
];

const LiveCaptionDemo = () => {
  // step: jumlah kartu yang sudah tampil; kartu berikutnya "sedang didengar" dulu sebelum muncul.
  // Putaran selalu mulai dari 1 kartu supaya layar HP tidak pernah tampak kosong.
  const [step, setStep] = useState(() => (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? LIVE_DEMO.length : 1));
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setStep(s => (s >= LIVE_DEMO.length + 1 ? 1 : s + 1)), step >= LIVE_DEMO.length ? 4200 : 2600);
    return () => clearTimeout(t);
  }, [step]);
  const shown = LIVE_DEMO.slice(0, Math.min(step, LIVE_DEMO.length));
  const listening = step < LIVE_DEMO.length;
  return (
    <div className="relative mx-auto w-full max-w-[360px]">
      <div className="absolute -inset-6 rounded-[44px] blur-3xl pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(62,207,142,0.16), transparent 70%)' }}/>
      <div className="relative rounded-[32px] border border-white/12 bg-[#0d0f0e] p-3 shadow-2xl shadow-black/50">
        <div className="rounded-[24px] border border-white/[0.06] bg-[#111312] px-3.5 pt-4 pb-3 min-h-[470px] flex flex-col">
          <div className="flex items-center justify-between mb-3 px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-emerald-300"><Icon name="mic" className="w-3 h-3"/>Live Caption</span>
            <span className="text-[10px] text-ink-soft">Ushul Fiqh · Qiyas</span>
          </div>
          <div className="space-y-2.5 flex-1">
            {shown.map(s => (
              <div key={s.t} className={`rounded-2xl border p-3 transition-all duration-500 ${s.penting ? 'border-gold-500/45 bg-gold-500/[0.07]' : 'border-white/8 bg-white/[0.03]'}`}
                style={{ animation: 'card-in .45s ease both' }}>
                <div className="text-[10px] text-ink-soft mb-1 tabular-nums">{s.t}{s.penting && <span className="text-gold-300 ml-1.5">★ {t('Ditekankan duktur')}</span>}</div>
                <p dir="rtl" className="text-ink text-right leading-relaxed" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 15 }}>{s.ar}</p>
                <p className="text-[12.5px] leading-snug mt-1.5 text-emerald-200/90">{s.id}</p>
                {s.istilah && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {s.istilah.map(([ar, arti]) => (
                      <span key={ar} className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-ink-muted">
                        <span dir="rtl" className="text-ink" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 12.5 }}>{ar}</span>{arti}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {listening && (
              <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-3 text-[12px] text-ink-soft animate-pulse">{t('Mendengarkan & menerjemahkan…')}</div>
            )}
          </div>
          <div className="mt-3 rounded-2xl border border-white/10 bg-black/40 px-3 py-2.5 flex items-center gap-2.5">
            <span className="inline-flex items-end gap-[3px] h-3.5" aria-hidden="true">
              {[0.5, 0.9, 0.65, 1, 0.45].map((k, i) => (
                <span key={i} className="w-[3px] rounded-full bg-emerald-400" style={{ height: `${listening ? k * 100 : 25}%`, transition: 'height .3s' }}/>
              ))}
            </span>
            <span className="text-xs font-semibold text-ink tabular-nums">{shown.length ? shown[shown.length - 1].t : '0:00'}</span>
            <span className="ml-auto inline-flex items-center gap-1 rounded-lg border border-gold-500/30 bg-gold-500/10 px-2 py-1 text-[11px] text-gold-200"><Icon name="bookmark" className="w-3 h-3"/>{t('Tandai')}</span>
            <span className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: '#f0715a', boxShadow: '0 0 0 4px rgba(240,113,90,0.18)' }}>
              <span className="w-3 h-3 rounded-[3px] bg-white"/>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const LiveCaptionSection = ({ onOpenJoin }) => { const tokens = useTokens(); return (
  <section id="live-caption" className="section pt-0">
    <style>{`@keyframes card-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }`}</style>
    <div className="container-x">
      {/* HP: judul → demo → keunggulan → tombol (demo paling meyakinkan, jadi tidak ditaruh paling bawah).
          Layar lebar: teks di kiri (judul di atas, keunggulan di bawah), demo di kanan setinggi keduanya. */}
      <div className="max-w-6xl mx-auto grid lg:grid-cols-[1.05fr_1fr] gap-y-8 lg:gap-x-14 lg:gap-y-0">
        <Reveal className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300 mb-5">
            <span className="relative flex w-2 h-2">
              <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-60 animate-ping"/>
              <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-400"/>
            </span>
            {t('Baru di Paket Imtihan · Live Caption')}
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.08] mb-4">
            {t('Nggak keburu nyatet?')}<br/>
            <span className="bg-gradient-to-br from-emerald-300 to-gold-400 bg-clip-text text-transparent">{t('Tetap paham isi kuliah.')}</span>
          </h2>
          <p className="text-ink-muted text-base md:text-lg leading-relaxed max-w-xl lg:mb-7">
            {t('Cukup taruh HP di dekat duktur dan tekan rekam. Penjelasan duktur langsung tertulis dalam huruf Arab, disusul terjemahan Indonesia yang mudah dipahami. Kamu fokus mendengarkan, catatannya tersusun sendiri.')}
          </p>
        </Reveal>
        <Reveal className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center">
          <LiveCaptionDemo/>
        </Reveal>
        <Reveal className="lg:col-start-1 lg:row-start-2 lg:self-start">
          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            {LIVE_POINTS.map(p => (
              <div key={p.title} className="flex gap-3">
                <span className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20">
                  <Icon name={p.icon} className="w-4 h-4 text-emerald-300"/>
                </span>
                <div>
                  <div className="text-sm font-semibold text-ink mb-0.5">{p.title}</div>
                  <div className="text-[13px] text-ink-muted leading-relaxed">{p.text}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <button onClick={() => onOpenJoin("imtihan")} className="btn btn-primary w-full sm:w-auto justify-center px-6 py-3.5 text-sm font-medium">
              {t('Ambil Paket Imtihan')} <Icon name="arrowRight" className="w-4 h-4"/>
            </button>
            <span className="text-xs text-ink-soft w-full sm:w-auto text-center sm:text-left">{tokens ? t('Live Caption ±{n} token per menit · paket mulai {price}', { n: formatTokens(tokens.guide.livePerMinute || 70), price: formatRupiah(tokens.small.price) }) : <>{t('Live Caption 8 jam kuliah per 30 hari')} · {imtihanAi()}</>}</span>
          </div>
        </Reveal>
      </div>
    </div>
  </section>
); };

/* ══════════════════════════════════════════════════════════════
   5d. SIMULASI SYAFAWI SUARA — latihan ujian lisan seperti telepon dengan duktur, lalu laporan nilai
   Demo di kanan: ilustrasi alur (bukan hasil penilaian asli), berputar: duktur bertanya → mahasiswa menjawab → laporan.
   ══════════════════════════════════════════════════════════════ */
const SYAFAWI_POINTS = [
  { icon: 'mic', title: t('Jawab dengan suara'), text: t('Duktur AI membacakan pertanyaan bahasa Arab dari materimu. Kamu menjawab lisan, seperti ujian syafawi sungguhan.') },
  { icon: 'messageSquare', title: t('Dinilai tiap jawaban'), text: t('Setelah menjawab, duktur memberi penilaian singkat, menunjukkan yang kurang, lalu lanjut ke pertanyaan berikutnya.') },
  { icon: 'chart', title: t('Laporan nilai di akhir'), text: t('Skor dengan predikat ala Azhar, lima aspek penilaian, dan kecepatan bicaramu dalam kata per menit.') },
  { icon: 'type', title: t('Belajar dari kesalahan'), text: t("Ada jawaban ideal tiap soal dan ungkapan Arab yang perlu diperbaiki, jadi tahu persis apa yang harus dimuraja'ah.") },
];
const SYAFAWI_ASPEK = [[t('Pemahaman'), 8], [t('Kelengkapan'), 7], [t('Istilah'), 8], [t('Bahasa Arab'), 6], [t('Kelancaran'), 7]];

const SyafawiVoiceDemo = () => {
  // phase: 0 duktur bertanya · 1 mahasiswa menjawab · 2 laporan
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [phase, setPhase] = useState(reduce ? 2 : 0);
  useEffect(() => {
    if (reduce) return undefined;
    const t = setTimeout(() => setPhase(p => (p + 1) % 3), phase === 2 ? 5200 : 3200);
    return () => clearTimeout(t);
  }, [phase]);
  const ar = { fontFamily: '"Noto Naskh Arabic", serif' };
  return (
    <div className="relative mx-auto w-full max-w-[360px]">
      <div className="absolute -inset-6 rounded-[44px] blur-3xl pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(201,168,106,0.16), transparent 70%)' }}/>
      <div className="relative rounded-[32px] border border-white/12 bg-[#0d0f0e] p-3 shadow-2xl shadow-black/50">
        <div className="rounded-[24px] border border-white/[0.06] bg-[#111312] px-4 pt-4 pb-4 min-h-[470px] flex flex-col">
          <div className="flex items-center justify-between mb-4 px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-gold-300"><Icon name="mic" className="w-3 h-3"/>{t('Syafawi · suara')}</span>
            <span className="text-[10px] text-ink-soft">{phase === 2 ? t('Laporan') : t('Soal 2/5')}</span>
          </div>
          {phase < 2 ? (
            <div className="flex-1 flex flex-col items-center text-center" key="call" style={{ animation: 'card-in .45s ease both' }}>
              <div className="relative w-20 h-20 mt-2">
                {phase === 0 && <span className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(201,168,106,0.25)' }}/>}
                <div className="relative w-full h-full rounded-full flex items-center justify-center text-3xl font-bold"
                  style={{ ...ar, background: 'linear-gradient(135deg, rgba(201,168,106,0.35), rgba(62,207,142,0.25))', border: '2px solid rgba(201,168,106,0.7)', color: '#f4f1ea' }}>د</div>
              </div>
              <div className="text-[12px] text-ink-muted mt-2">{phase === 0 ? t('Duktur sedang bertanya…') : t('Mendengarkan jawabanmu…')}</div>
              <div className="w-full rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] px-3 py-3 mt-4">
                <p dir="rtl" className="text-ink leading-loose" style={{ ...ar, fontSize: 18 }}>مَا شُرُوطُ وُجُوبِ الزَّكَاةِ؟</p>
                <p className="text-[12px] text-ink-muted mt-1">{t('Apa syarat wajib zakat?')}</p>
              </div>
              {phase === 1 && (
                <div className="w-full rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] px-3 py-2.5 mt-3 text-right" style={{ animation: 'card-in .45s ease both' }}>
                  <p dir="rtl" className="text-ink leading-relaxed" style={{ ...ar, fontSize: 15 }}>الإسلام والحرية والملك التام وبلوغ النصاب وحولان الحول</p>
                </div>
              )}
              <div className="mt-auto pt-4 flex flex-col items-center">
                <span className="w-16 h-16 rounded-full flex items-center justify-center shadow-xl" style={{ background: phase === 1 ? '#ef4444' : '#3ecf8e' }}>
                  {phase === 1
                    ? <span className="inline-flex items-end gap-[3px] h-5" aria-hidden="true">{[0.5, 0.9, 0.65, 1, 0.45].map((k, i) => <span key={i} className="w-[3px] rounded-full bg-white" style={{ height: `${k * 100}%` }}/>)}</span>
                    : <Icon name="mic" className="w-6 h-6 text-[#0b0e0c]"/>}
                </span>
                <span className="text-[11px] text-ink-soft mt-2">{phase === 1 ? '0:14 · ' + t('ketuk untuk selesai') : t('Ketuk untuk menjawab')}</span>
              </div>
            </div>
          ) : (
            <div className="flex-1" key="report" style={{ animation: 'card-in .45s ease both' }}>
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 flex-shrink-0">
                  <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90"><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10"/><circle cx="60" cy="60" r="52" fill="none" stroke="#3ecf8e" strokeWidth="10" strokeLinecap="round" strokeDasharray="255 327"/></svg>
                  <div className="absolute inset-0 flex items-center justify-center font-display text-2xl font-bold text-ink">78</div>
                </div>
                <div>
                  <div className="text-xl text-gold-300" style={ar}>جيد جدا</div>
                  <div className="text-[11px] text-ink-soft">{t('5 soal · 84 kata/menit')}</div>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {SYAFAWI_ASPEK.map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2">
                    <span className="w-20 text-[11px] text-ink-muted">{k}</span>
                    <div className="flex-1 h-2 rounded-full bg-white/8 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${v * 10}%`, background: v >= 7 ? '#3ecf8e' : '#e8c46a' }}/></div>
                    <span className="w-8 text-right text-[11px] text-ink">{v}/10</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl border border-gold-500/30 bg-gold-500/[0.06] px-3 py-2.5">
                <div className="text-[11px] text-gold-200 mb-1">{t('Perbaiki ungkapan Arab')}</div>
                <div dir="rtl" className="flex justify-end items-center gap-2 text-[14px]" style={ar}>
                  <span className="line-through text-rose-300/80">الزكاة هو</span><span className="text-ink-soft">←</span><span className="text-emerald-300">الزكاةُ هِيَ</span>
                </div>
              </div>
              <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2.5 text-[12px] text-ink-muted">{t('Saran: hafalkan dalil tiap syarat, lalu latih menjawab dengan bahasa Arab penuh.')}</div>
            </div>
          )}
        </div>
      </div>
      <p className="text-[11px] text-ink-soft text-center mt-3">{t('Ilustrasi alur, bukan hasil penilaian asli.')}</p>
    </div>
  );
};

const SyafawiVoiceSection = ({ onOpenJoin }) => (
  <section id="syafawi-suara" className="section pt-0">
    <div className="container-x">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.05fr] gap-y-8 lg:gap-x-14 lg:gap-y-0">
        <Reveal className="lg:col-start-2 lg:row-start-1 lg:self-end">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-xs text-gold-200 mb-5">
            <Icon name="mic" className="w-3.5 h-3.5"/> {t('Baru di AI Partner · Simulasi syafawi suara')}
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.08] mb-4">
            {t('Grogi ujian syafawi?')}<br/>
            <span className="bg-gradient-to-br from-gold-300 to-emerald-300 bg-clip-text text-transparent">{t('Latihan bicara dulu di sini.')}</span>
          </h2>
          <p className="text-ink-muted text-base md:text-lg leading-relaxed max-w-xl lg:mb-7">
            {t('Seperti telepon dengan duktur: pertanyaan dibacakan dalam bahasa Arab, kamu menjawab dengan suara, lalu dapat laporan nilai lengkap. Latihan sebanyak yang kamu mau sampai lancar, sebelum berhadapan dengan duktur sungguhan.')}
          </p>
        </Reveal>
        <Reveal className="lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:self-center">
          <SyafawiVoiceDemo/>
        </Reveal>
        <Reveal className="lg:col-start-2 lg:row-start-2 lg:self-start">
          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            {SYAFAWI_POINTS.map(p => (
              <div key={p.title} className="flex gap-3">
                <span className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center bg-gold-500/10 border border-gold-500/25">
                  <Icon name={p.icon} className="w-4 h-4 text-gold-300"/>
                </span>
                <div>
                  <div className="text-sm font-semibold text-ink mb-0.5">{p.title}</div>
                  <div className="text-[13px] text-ink-muted leading-relaxed">{p.text}</div>
                </div>
              </div>
            ))}
          </div>
          <button onClick={() => onOpenJoin("imtihan")} className="btn btn-primary w-full sm:w-auto justify-center px-6 py-3.5 text-sm font-medium">
            {t('Coba simulasi syafawi')} <Icon name="arrowRight" className="w-4 h-4"/>
          </button>
        </Reveal>
      </div>
    </div>
  </section>
);

/* ══════════════════════════════════════════════════════════════
   6. PRICING + FINAL CTA
   ══════════════════════════════════════════════════════════════ */
const FeatureList = ({ items, color }) => (
  <ul className="space-y-3">
    {items.map(feat => (
      <li key={feat} className="flex items-start gap-3 text-sm text-ink">
        <Icon name="check" className={`w-4 h-4 flex-shrink-0 mt-0.5 ${color}`}/>
        <span>{feat}</span>
      </li>
    ))}
  </ul>
);

/* Jatah AI per paket — angka sama dengan api/ai-partner.js (LIMITS, TRIAL_TASTE, TRIAL_OCR_LIMIT),
   api/_lib/ai-partner/limits.js (bulanan; Live Caption = DEFAULT_MONTHLY_LIMITS.live per 30 hari, juga untuk Paket Imtihan, bisa diubah admin) dan
   api/_lib/ai-partner/battle-story.js (Arena Imtihan). */
const LIBRARY_AI_EXTRAS = [
  t("Talqeeh Boardgame: ubah muqarrarmu sendiri jadi game ujian, plus 6 cerita AI & 15 tanya AI Halaqah per hari"),
  t("Coba AI Partner untuk 1 materi: ringkasan, flashcard, kuis, mufradat, 10× i'rab, 15 pesan tutor, 3 halaman scan/foto per hari"),
];
// Di HP rinciannya dilipat (judul tetap terlihat) supaya kartu paket tidak terlalu panjang; layar lebar selalu terbuka.
const QuotaBox = ({ title, rows, note }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4 mb-6">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 text-left md:pointer-events-none md:cursor-default">
        <span className="text-[11px] uppercase tracking-wider text-emerald-300">{title}</span>
        <span className="md:hidden inline-flex items-center gap-1 text-xs text-emerald-200 flex-shrink-0">
          {open ? t('Tutup') : t('Lihat batas harian')}
          <Icon name="chevronDown" className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}/>
        </span>
      </button>
      <div className={`${open ? 'block' : 'hidden'} md:block mt-2.5`}>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-[13px]">
          {rows.map(([label, value]) => (
            <React.Fragment key={label}>
              <dt className="text-ink-muted">{label}</dt>
              <dd className="text-ink text-right tabular-nums whitespace-nowrap">{value}</dd>
            </React.Fragment>
          ))}
        </dl>
        {note && <p className="text-xs text-ink-soft mt-3 leading-relaxed">{note}</p>}
      </div>
    </div>
  );
};
// c = useTokens(): model token → perkiraan pemakaian token; null → jatah paket lama.
const imtihanQuota = (c) => c ? [
  [t("Tanya tutor / Tanya AI"), t('±{n} token / pesan', { n: formatTokens(c.guide.chat || 100) })],
  [t("Terjemah & i'rab"), t('±{n} token / kalimat', { n: formatTokens(c.guide.analyze || 200) })],
  [t("Ringkasan, kuis, flashcard"), `±${formatTokens(c.guide.generate || 600)} token`],
  [t("Live Caption kuliah duktur"), t('±{n} token / menit', { n: formatTokens(c.guide.livePerMinute || 70) })],
  [t("Talkhis muqarrar"), `±${formatTokens(c.guide.talkhis || 15000)} token`],
  [t("Token di paket ini"), packText(c.imtihanPack, { short: true })],
] : [
  [t("Terjemah & i'rab"), t("Sepuasnya")],
  [t("Pesan tutor & Tanya AI"), t("Sepuasnya")],
  [t("Ringkasan, kuis, flashcard"), t("Sepuasnya")],
  [t("Materi baru"), t("Sepuasnya")],
  [t("Halaman scan / foto"), t("Sepuasnya")],
  [t("Live Caption kuliah duktur"), t("8 jam / 30 hari")],
  [t("Transkrip rekaman kuliah"), t("60 menit / hari")],
  [t("Talkhis muqarrar"), t("3 muqarrar / paket")],
  [t("Cerita AI & Halaqah (game)"), t("15 & 40 / hari")],
];

const landingFaq = (c) => [
  { q: t("Apa itu Pustaka Rujukan Talqeeh? Sudah bisa dipakai?"),
    a: t("Pustaka Rujukan sedang disiapkan untuk membantu Tanya AI dan Tutor menjawab berdasarkan kitab pilihan admin, disertai kutipan asli dan halaman PDF yang bisa diperiksa. Fitur ini belum aktif; aktivasi menunggu penyiapan database dan pengisian serta pemeriksaan kitab. Jawaban AI tetap perlu ditelaah bersama duktur.") },
  { q: t("Siapa yang memilih kitab rujukannya?"),
    a: t("Pustaka bersama dikelola admin: kitab diunggah, metadata edisinya dilengkapi, hasil pembacaannya diperiksa, lalu diaktifkan sebagai rujukan. Materi pribadi yang diunggah pengguna tetap terpisah dan tidak otomatis masuk pustaka bersama.") },
  { q: t("Kenapa harus login pakai Google dulu?"),
    a: t("Akun Google jadi identitas keanggotaanmu. Pembayaran otomatis tercatat ke akun itu, jadi nggak ada kode yang perlu ditunggu atau diketik, dan kamu bisa belajar di HP maupun laptop dengan akun yang sama.") },
  { q: t("Apa beda paket Library dan Paket Imtihan?"),
    a: t("Library berisi {maddah} maddah, {prompts} template prompt, bank soal imtihan, Siap Imtihan, Muqaranah, Kurasah, dan Companion harian — sekali bayar, berlaku selamanya. Prompt-nya kamu salin ke AI pilihanmu (Claude, ChatGPT, NotebookLM, dll). Paket Imtihan = Library selamanya + {ai}: unggah materi kuliahmu sendiri (PDF, Word, slide, foto diktat, rekaman kuliah), lalu AI membuat ringkasan berpenjelasan, peta konsep, mufradat, flashcard, kuis, dan soal tahriri, menerjemahkan & meng-i'rab kalimat Arab, men-talkhis muqarrar jadi PDF siap cetak, dan menemani lewat tutor serta simulasi syafawi — tanpa pindah aplikasi.", { maddah: CATALOG.maddah, prompts: CATALOG.prompts, ai: imtihanAi() }) },
  c?.dua ? { q: t("Paketnya apa saja? Mana yang cocok?"),
    a: t('Ada dua: {satu} ({hargaSatu}) untuk {n} bulan berisi {isiSatu}, dan {dua} ({hargaDua}) untuk {m} bulan berisi {isiDua}. Dua-duanya membuka Library selamanya, semua fitur AI Partner, dan semua talkhis di Bank Talkhis selama paketnya aktif. Kalau cuma mau menyiapkan imtihan terdekat, ambil yang satu termin. Nanti bisa diperpanjang {perpanjang}.', { satu: c.imtihanPack.name, hargaSatu: formatRupiah(c.big.price), n: c.imtihanPack.months, isiSatu: packText(c.imtihanPack), dua: c.dua.name, hargaDua: formatRupiah(c.dua.price), m: c.dua.months, isiDua: packText(c.dua), perpanjang: formatRupiah(c.perpanjang.price) }) }
  : c ? { q: t("Paket tokennya apa saja? Mana yang cocok?"),
    a: t('Ada dua: {smallName} ({smallPrice}) berisi {smallPack}, dan {bigName} ({bigPrice}) berisi {bigPack}. Dua-duanya membuka Library selamanya dan semua fitur AI Partner; yang beda cuma jumlah tokennya. Token tidak hangus, jadi mulai dari yang kecil pun aman — kalau habis tinggal beli lagi. Paket besar lebih hemat per token, cocok untuk persiapan imtihan.', { smallName: c.small.name, smallPrice: formatRupiah(c.small.price), smallPack: packText(c.small), bigName: c.big.name, bigPrice: formatRupiah(c.big.price), bigPack: packText(c.big) }) }
  : { q: t("Ada paket AI Partner 1 bulan? Mana yang lebih baik?"),
    a: t('Ada. Paket 1 bulan = Library selamanya + AI Partner 30 hari, bisa diperpanjang per 30 hari. Untuk persiapan imtihan, ambil Paket Imtihan (Library + {ai}, sekali bayar): selama {days} hari itu tidak ada kuota bulanan. Selama ada event promo, harganya lebih murah lagi.', { ai: imtihanAi(), days: IMTIHAN_AI_DAYS }) },
  c ? { q: t("Token itu apa? Ada batas pemakaiannya?"),
    a: t('Token adalah saldo untuk memakai AI di Talqeeh. Tiap kali AI bekerja untukmu, tokenmu berkurang sesuai besar pekerjaannya: kira-kira {chat} token per pesan tutor, {live} per menit Live Caption, dan {talkhis} per talkhis muqarrar. Tidak ada batas harian atau masa aktif: selama token masih ada, semua fitur terbuka. Sisa token selalu terlihat di AI Partner. Membuka materi dan hasil yang sudah dibuat tidak memakai token.', { chat: formatTokens(c.guide.chat || 100), live: formatTokens(c.guide.livePerMinute || 70), talkhis: formatTokens(c.guide.talkhis || 15000) }) }
  : { q: t("AI Partner di Paket Imtihan ada batasnya?"),
    a: t("Selama {days} hari, terjemah & i'rab, pesan tutor, Tanya AI, ringkasan/kuis/flashcard, materi baru, dan baca halaman scan bisa kamu pakai sepuasnya. Batas hanya untuk fitur yang biayanya dihitung per menit atau per muqarrar. Live Caption kuliah duktur: 8 jam per 30 hari, maksimal 3 jam per hari (mode Akurat untuk kelas ramai dihitung 4× menit). Halaman muqarrar scan yang sudah pernah dibaca AI di Talqeeh bisa langsung terbuka gratis. Talkhis otomatis: 3 muqarrar per paket.", { days: IMTIHAN_AI_DAYS }) },
  c && c.free > 0 ? { q: t("Bisa coba dulu sebelum bayar?"),
    a: t('Bisa. Masuk dengan Google lalu pilih "Mulai gratis": kamu dapat akun gratis dengan maddah Nahwu + 1 maddah pilihanmu, 2 soal bank soal, dan {free} token AI gratis begitu membuka AI Partner — cukup untuk mencoba ringkasan dan tanya tutor dari materimu sendiri. Kalau cocok, beli token kapan saja; akunnya sama, progresmu tetap aman.', { free: formatTokens(c.free) }) }
  : { q: t("Bisa coba dulu sebelum bayar?"),
    a: t(`Bisa. Masuk dengan Google lalu pilih "Mulai gratis": kamu dapat akun gratis dengan maddah Nahwu + 1 maddah pilihanmu, 2 soal bank soal, dan coba AI Partner untuk 1 materi pendek (±10–15 halaman): ringkasan, flashcard, kuis, mufradat, plus 2× terjemah & i'rab, 3 pesan tutor, 1 kali Tanya AI, dan 3 foto dibaca AI. Upgrade kapan saja — akunnya sama, progresmu tetap aman.`) },
  { q: t("Library-nya berlaku sampai kapan?"),
    a: t("Selamanya. Sekali bayar, dan maddah, prompt, atau fitur Library yang ditambahkan nanti ikut terbuka tanpa biaya tambahan.") },
  { q: t("Bayarnya pakai apa?"),
    a: t("Lewat Mayar: QRIS, virtual account bank, atau e-wallet. Tagihannya dibuat langsung untuk akun Google-mu, jadi akses aktif otomatis begitu pembayaran masuk.") },
  c?.dua ? { q: t("Kalau masa paketnya habis, apa yang hilang?"),
    a: t('Library tetap milikmu selamanya dan sisa tokenmu tidak hangus. Yang berakhir akses ke semua talkhis di Bank Talkhis. Tidak ada potongan otomatis; kalau mau lanjut, perpanjang {price} untuk {n} bulan.', { price: formatRupiah(c.perpanjang.price), n: c.perpanjang.months }) }
  : { q: t("Kalau masa AI Partner habis, Library-nya hilang?"),
    a: t("Nggak. Library tetap milikmu selamanya. Yang berhenti cuma fitur AI Partner — tidak ada potongan otomatis, dan bisa diperpanjang kapan saja (per 30 hari atau Paket Imtihan lagi).") },
  { q: t("Aku member lama yang dulu login pakai kode. Gimana?"),
    a: t(`Admin akan mengirim PIN aktivasi khusus lewat WhatsApp. Login pakai Google, pilih "Punya PIN aktivasi dari admin?", lalu masukkan PIN itu sekali. Keanggotaan, catatan, dan progressmu pindah ke akun Google — setelah itu cukup login pakai Google. Belum dapat PIN? Ada tombol untuk minta ke admin di layar yang sama.`) },
  { q: t("Sudah bayar tapi akses belum aktif?"),
    a: t(`Biasanya aktif kurang dari 1 menit setelah pembayaran masuk. Kalau belum, tekan tombol "Hubungi admin" di layar pembayaran — kami cek dan aktifkan manual.`) },
];

const PricingAndCTA = ({ onOpenJoin }) => {
  const settings = useAppSettings();
  const tokens = useTokens();
  const imtihan = imtihanBundle(settings, useBestOffer());
  const monthly = aiBundle(settings);
  const promoLeft = usePromoCountdown();
  const flash = useFlashPromo();
  const rombongan = rombonganEvent(settings);
  return (
  <section id="paket" className="section pt-0">
    <div className="container-x">
      <Reveal className="text-center mb-10">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 inline-flex items-center gap-2">
          <span className="w-6 h-px bg-gold-500/70"/>{t('PILIH PAKET')}
        </div>
        <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1]">
          {tokens ? t('Sekali bayar, siap sampai imtihan.') : <>{t('Library sekali bayar.')}<br className="hidden md:block"/> {t('Paket Imtihan untuk persiapan imtihan.')}</>}
        </h2>
        <p className="text-ink-muted text-base md:text-lg mt-4 max-w-2xl mx-auto leading-relaxed">
          {t('Login pakai Google, pilih paket, bayar di Mayar — akses langsung aktif otomatis.')}
        </p>
      </Reveal>

      {flash && !imtihan.promo && !window.readAffiliateRef?.() && (
        <Reveal><FlashPromoCard promo={flash} onTake={() => onOpenJoin("imtihan")} className="w-full max-w-5xl mx-auto mb-5"/></Reveal>
      )}
      {imtihan.promo && !imtihan.promo.personal && !imtihan.promo.affiliate && (
        <Reveal>
          <button onClick={() => onOpenJoin("imtihan")}
            className="w-full max-w-5xl mx-auto mb-5 rounded-2xl px-5 py-4 flex items-center gap-4 flex-wrap text-left"
            style={{ border: "1px solid rgba(201,168,106,.45)", background: "linear-gradient(135deg, rgba(201,168,106,.14), rgba(62,207,142,.08))" }}>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gold-400 text-black uppercase tracking-wider flex-shrink-0">Event</span>
            <span className="flex-1 min-w-[220px]">
              <span className="block text-ink font-semibold">{imtihan.promo.name}: {t('Paket Imtihan')} {formatRupiah(imtihan.total)} <span className="line-through text-ink-soft font-normal">{formatRupiah(imtihan.promo.normal)}</span></span>
              <span className="block text-sm text-ink-muted">{t('Library selamanya + {ai}.', { ai: imtihanAi() })} {t('Berlaku sampai {date}', { date: imtihan.promo.endLabel })}{promoLeft ? t(' — sisa {left}', { left: promoLeft }) : ''}.</span>
            </span>
            <span className="text-sm text-emerald-300 font-medium flex-shrink-0">{t('Ambil sekarang')} →</span>
          </button>
        </Reveal>
      )}

      {tokens ? (
        <Reveal>
          <PaketHarga tokens={tokens} pack={tokens.imtihanPack} price={imtihan.total} normal={imtihan.promo?.normal} asal={imtihan.promo?.name}
            onImtihan={() => onOpenJoin("imtihan")} onSmall={() => navigate("/gabung")} onDua={() => navigate("/gabung")} onLibrary={() => onOpenJoin("library")} onFree={() => onOpenJoin("free")} onStory={() => navigate('/gabung?plan=imtihan&story=1')}/>
        </Reveal>
      ) : (
      <Reveal>
        <div className="grid md:grid-cols-2 gap-5 max-w-5xl mx-auto items-stretch">
          {/* Paket Library (di HP tampil sesudah Paket Imtihan) */}
          <div className="card-glass-strong p-5 md:p-8 relative overflow-hidden flex flex-col"
            style={{ border:"1px solid rgba(201,168,106,.22)" }}>
            <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-gold-500/12 blur-3xl pointer-events-none"/>
            <div className="relative flex flex-col flex-1">
              <div className="inline-flex self-start items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/20 text-xs text-gold-300 mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold-400"/>Library
              </div>
              <span className="font-display text-5xl font-semibold bg-gradient-to-br from-gold-300 to-gold-500 bg-clip-text text-transparent block leading-tight">
                {LIBRARY_PRICE}
              </span>
              <div className="text-xs text-ink-soft uppercase tracking-wider mt-2 mb-6">{t('Sekali bayar · Berlaku selamanya')}</div>
              <div className="flex-1 mb-8"><FeatureList items={[...LIBRARY_FEATURES, ...LIBRARY_AI_EXTRAS]} color="text-gold-400"/></div>
              <button onClick={() => onOpenJoin("library")}
                className="btn btn-gold w-full py-4 text-base font-medium"
                style={{ boxShadow:"0 0 50px rgba(201,168,106,.35), 0 1px 0 rgba(var(--fg, 255,255,255),.3) inset" }}>
                {t('Pilih Library')}
              </button>
            </div>
          </div>

          {/* Paket Imtihan: Library + AI Partner 2 bulan — paket yang direkomendasikan, jadi tampil pertama di HP */}
          <div className="card-glass-strong p-5 md:p-8 relative overflow-hidden flex flex-col order-first md:order-none"
            style={{ border:"1px solid rgba(62,207,142,.35)" }}>
            <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full blur-3xl pointer-events-none" style={{background:"rgba(62,207,142,0.14)"}}/>
            <span className="absolute top-5 right-5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500 text-black">{t('Rekomendasi')}</span>
            <div className="relative flex flex-col flex-1">
              <div className="inline-flex self-start items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"/>{t('Paket Imtihan')}
              </div>
              <span className="font-display text-4xl md:text-5xl font-semibold bg-gradient-to-br from-emerald-300 to-gold-400 bg-clip-text text-transparent block leading-tight">
                {formatRupiah(imtihan.total)}
              </span>
              <div className="text-xs text-ink-soft uppercase tracking-wider mt-2 mb-4">
                {t('Library selamanya + {ai}', { ai: imtihanAi() })}
              </div>
              <ImtihanBreakdown bundle={imtihan} className="mb-6"/>
              <a href="#live-caption" onClick={e => { e.preventDefault(); document.getElementById('live-caption')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.08] px-3.5 py-3 mb-6 hover:bg-emerald-500/[0.12] transition">
                <span className="w-9 h-9 rounded-lg flex-shrink-0 flex items-center justify-center bg-emerald-500/15"><Icon name="mic" className="w-4 h-4 text-emerald-300"/></span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{t('Baru: Live Caption kuliah duktur')}</span>
                  <span className="block text-xs text-ink-muted">{t("Terjemah langsung fushah & 'ammiyah")}{tokens ? t(', ±{n} jam kalau semua token dipakai untuk ini', { n: tokenExamples(tokens.imtihan, tokens.guide).liveHours }) : ', ' + t('8 jam / 30 hari')}</span>
                </span>
                <Icon name="arrowRight" className="w-4 h-4 text-emerald-300 ml-auto flex-shrink-0"/>
              </a>
              <div className="flex-1 mb-6">
                <div className="text-sm text-ink font-medium mb-3">{t('Semua isi paket Library, ditambah belajar langsung dari diktatmu:')}</div>
                <FeatureList items={AI_BUNDLE_FEATURES} color="text-emerald-400"/>
              </div>
              <QuotaBox
                title={tokens ? `${tokens.imtihanPack.name}: ${packText(tokens.imtihanPack, { short: true })}` : t('Tanpa kuota bulanan selama {days} hari', { days: IMTIHAN_AI_DAYS })}
                rows={imtihanQuota(tokens)}
                note={tokens ? t("Angka perkiraan: potongan sebenarnya mengikuti panjang materi dan jawaban AI. Tidak ada batas harian atau masa aktif. Sisa token selalu terlihat, dan kalau habis bisa beli lagi kapan saja.") : t("Fitur belajar harian bisa kamu pakai sepuasnya selama masa paket. Batas hanya untuk Live Caption, transkrip rekaman, dan talkhis, karena biayanya dihitung per menit atau per muqarrar.")}
              />
              <p className="text-xs text-emerald-300 mb-3">{t('Cukup satu kali bayar untuk persiapan sampai imtihan.')}</p>
              <button onClick={() => onOpenJoin("imtihan")}
                className="btn btn-primary w-full py-4 text-base font-medium">
                {t('Ambil Paket Imtihan')} · {formatRupiah(imtihan.total)}
              </button>
            </div>
          </div>
        </div>
      </Reveal>
      )}

      {/* Paket lama (AI 1 bulan) hanya tampil sebelum model token berlaku. */}
      {tokens ? null : (
      <Reveal>
        <div className="max-w-5xl mx-auto mt-5 card-glass p-5 flex items-center gap-4 flex-wrap" style={{ border: "1px solid rgba(62,207,142,0.22)" }}>
          <div className="flex-1 min-w-[240px]">
            <div className="text-ink font-medium">
              {t('Mau coba AI Partner 1 bulan dulu?')}{monthly ? ' ' + t('Paket 1 bulan {price}', { price: formatRupiah(monthly.total) }) : ''}
            </div>
            <div className="text-sm text-ink-muted leading-relaxed">
              {t('Library selamanya + AI Partner 30 hari (perpanjang {price} per 30 hari).', { price: formatRupiah(AI_RENEW_PRICE_IDR) })}{' '}
              {imtihan.saving
                ? <>{t('Beli terpisah {price},', { price: formatRupiah(imtihan.separate) })} <span className="text-emerald-300">{t('Paket Imtihan cuma {total} — hemat {saving}', { total: formatRupiah(imtihan.total), saving: formatRupiah(imtihan.saving) })}</span>.</>
                : <span className="text-emerald-300">{t('Untuk persiapan imtihan, pilih Paket Imtihan ({days} hari tanpa kuota bulanan).', { days: IMTIHAN_AI_DAYS })}</span>}
            </div>
            <div className="text-xs text-ink-soft leading-relaxed mt-1.5">
              {t("Jatah per 30 hari: 150 pesan tutor/Tanya AI, 150× i'rab, 40× ringkasan/kuis/flashcard, 15 materi baru, 60 halaman scan, 300 menit transkrip, 6 talkhis muqarrar.")}
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => onOpenJoin("imtihan")} className="btn btn-primary text-sm px-5 py-2.5">{t('Ambil Paket Imtihan')}</button>
            <button onClick={() => onOpenJoin("library_ai")} className="btn btn-ghost text-sm px-4 py-2.5">{t('Pilih 1 bulan')}</button>
          </div>
        </div>
      </Reveal>
      )}

      {/* Paket Rombongan — hanya selama event (Admin → Settings → Event penjualan) */}
      {rombongan && (
        <Reveal>
          <div className="max-w-5xl mx-auto mt-5 card-glass p-5 flex items-center gap-4 flex-wrap" style={{ border: "1px solid rgba(96,165,250,0.35)" }}>
            <div className="flex-1 min-w-[240px]">
              <div className="text-ink font-medium">{rombongan.name}: {t('Paket Imtihan bareng teman serumah')}</div>
              <div className="text-sm text-ink-muted leading-relaxed">
                {t('Satu orang bayar, semua dapat Paket Imtihan.')}{" "}
                {rombongan.sizes.map(s => t('{seats} orang {price} ({perSeat}/orang)', { seats: s.seats, price: formatRupiah(s.price), perSeat: formatRupiah(s.perSeat) })).join(" · ")}. {t('Sampai {date}.', { date: rombongan.endLabel })}
              </div>
            </div>
            <button onClick={() => navigate("/gabung?plan=rombongan")} className="btn btn-primary text-sm px-5 py-2.5">{t('Lihat Paket Rombongan')}</button>
          </div>
        </Reveal>
      )}

      {/* Coba gratis */}
      {!tokens && <Reveal>
        <div className="max-w-5xl mx-auto mt-5 card-glass p-5 flex items-center gap-4 flex-wrap" style={{ border: "1px solid rgba(96,165,250,0.3)" }}>
          <div className="flex-1 min-w-[240px]">
            <div className="text-ink font-medium">{t('Belum yakin? Coba gratis dulu.')}</div>
            <div className="text-sm text-ink-muted leading-relaxed">
              {t("Masuk dengan Google → dapat akses Nahwu + 1 maddah pilihan, 2 soal bank soal, dan coba AI Partner untuk 1 materi pendek (termasuk 2× i'rab, 3 pesan tutor, 1 Tanya AI, dan 3 foto dibaca AI). Talqeeh Boardgame bisa langsung dimainkan. Tanpa bayar.")}
            </div>
          </div>
          <button onClick={() => onOpenJoin("free")} className="btn btn-ghost text-sm px-5 py-2.5">{t('Mulai gratis')}</button>
        </div>
      </Reveal>}

      {/* Cara bayar */}
      <Reveal>
        <div className="max-w-5xl mx-auto mt-6 card-glass p-5 md:p-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 text-sm">
            {[
              [t("Login Google"), t("Tombol paket langsung minta login dulu.")],
              [t("Pilih paket"), tokens?.dua ? t("Satu atau dua termin (keduanya sudah termasuk Library), atau Library saja.") : tokens ? t("Paket token kecil atau besar (keduanya sudah termasuk Library), atau Library saja.") : t("Library, paket 1 bulan, atau Paket Imtihan (rekomendasi).")],
              [t("Bayar di Mayar"), t("QRIS, VA, e-wallet. Tagihan langsung atas akunmu.")],
              [t("Aktif otomatis"), tokens ? t("Tanpa kode, tanpa nunggu admin. Token langsung masuk ke akunmu dan AI Partner bisa dipakai saat itu juga.") : t('Tanpa kode, tanpa nunggu admin. AI Partner langsung aktif: 30 hari (paket 1 bulan) atau {days} hari (Paket Imtihan).', { days: IMTIHAN_AI_DAYS })],
            ].map(([title, desc], i) => (
              <div key={title} className="flex flex-col md:flex-row gap-2 md:gap-3">
                <span className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-semibold text-emerald-200"
                  style={{ background:"rgba(62,207,142,0.15)", border:"1px solid rgba(62,207,142,0.3)" }}>{i + 1}</span>
                <div>
                  <div className="text-ink font-medium">{title}</div>
                  <div className="text-xs text-ink-muted leading-relaxed">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

    </div>
  </section>
  );
};

/* Penutup halaman: tanya jawab, ajakan terakhir untuk yang membaca sampai bawah (bagian harga ada di dekat atas), dan atsar. */
const PenutupSection = ({ onOpenJoin, onOpenLogin }) => {
  const tokens = useTokens();
  const imtihan = imtihanBundle(useAppSettings(), useBestOffer());
  return (
  <section id="tanya" className="section pt-0 scroll-mt-20">
    <div className="container-x">
      {/* FAQ */}
      <Reveal className="max-w-3xl mx-auto">
        <div className="text-center mb-6">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{t('PERTANYAAN UMUM')}
          </div>
        </div>
        <div className="space-y-2">
          {landingFaq(tokens).map(item => (
            <details key={item.q} className="card-glass px-5 py-4 group">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-ink font-medium text-sm md:text-base">
                {item.q}
                <span className="text-gold-400 text-lg transition-transform group-open:rotate-45 flex-shrink-0">+</span>
              </summary>
              <p className="text-sm text-ink-muted leading-relaxed mt-3">{item.a}</p>
            </details>
          ))}
        </div>
      </Reveal>

      <Reveal className="mt-14 text-center max-w-xl mx-auto">
        <h2 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight">{t('Imtihan berikutnya, datang lebih siap.')}</h2>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6" data-ajakan-akhir>
          <button onClick={() => onOpenJoin("imtihan")} className="btn btn-primary px-6 py-3.5 text-sm font-semibold justify-center">{t('Ambil Paket Imtihan · {price}', { price: rapat(formatRupiah(imtihan.total)) })}</button>
          <button onClick={() => onOpenJoin("free")} className="btn btn-ghost px-6 py-3.5 text-sm font-semibold justify-center">{t('Coba gratis dulu')}</button>
        </div>
      </Reveal>

      {/* Atsar penutup */}
      <Reveal className="mt-20 text-center max-w-lg mx-auto">
        <div className="flex items-center justify-center gap-4 mb-8">
          <span className="h-px flex-1 max-w-[80px] bg-gradient-to-r from-transparent to-gold-500/40"/>
          <Icon name="star" className="w-3 h-3 text-gold-400/60"/>
          <span className="h-px flex-1 max-w-[80px] bg-gradient-to-l from-transparent to-gold-500/40"/>
        </div>
        <div className="arabic-display text-gold-300 text-3xl md:text-4xl leading-loose mb-3" style={{direction:"rtl"}}>
          قَيِّدُوا الْعِلْمَ بِالْكِتَابَةِ
        </div>
        <p className="text-base text-ink-muted italic mb-1">"{t('Ikatlah ilmu dengan tulisan.')}"</p>
        <p className="text-xs text-ink-soft">(Atsar)</p>
        <div className="mt-10 text-sm text-ink-soft">
          {t('Sudah member?')}{" "}
          <button onClick={onOpenLogin}
            className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 font-medium">
            {t('Masuk dengan Google')}
          </button>
        </div>
      </Reveal>
    </div>
  </section>
  );
};

/* ══════════════════════════════════════════════════════════════
   2.5 BANK SOAL PREVIEW — FOMO Stack Design
   ══════════════════════════════════════════════════════════════ */
const BankSoalPreview = ({ onOpenLogin }) => {
  const [soalList, setSoalList] = React.useState([]);
  const [loading, setLoading]   = React.useState(true);

  const SUPABASE_URL  = import.meta.env.VITE_SUPABASE_URL;
  const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const EM = '#3ecf8e';

  React.useEffect(() => {
    if (!SUPABASE_URL || !SUPABASE_ANON) { setLoading(false); return; }
    fetch(
      `${SUPABASE_URL}/rest/v1/bank_soal?status=eq.approved&select=id,maddah_nama,tahun,fashl,soal&order=approved_at.desc&limit=6`,
      { headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` } }
    )
      .then(r => r.json())
      .then(data => { setSoalList(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const getCleanFirstSoal = (teks) => {
    if (!teks) return '';
    let soal = '';
    if (teks.includes('[SOAL_ARAB]')) {
      const block = teks.split('[SOAL_ARAB]').slice(1).filter(b => b.trim())[0];
      soal = block?.split('[ARTI]')[0]?.trim() || '';
    } else {
      soal = teks.split('\n').find(l => l.trim()) || '';
    }
    return soal
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/\[([^\]]+)\]/g, '$1')
      .replace(/#{1,6}\s/g, '')
      .trim();
  };

  const dummySoal = [
    { id: 'd1', maddah_nama: 'Tauhid', tahun: '2025/2026', fashl: 'tsani', soal: '[SOAL_ARAB]\n**السؤال الأول:** اختلف أهل السنة والفلاسفة في معنى النبوة والرسالة، والمطلوب: بيان مذهب كل من الفريقين بالتفصيل.' },
    { id: 'd2', maddah_nama: 'Nahwu', tahun: '2024/2025', fashl: 'awwal', soal: '[SOAL_ARAB]\n١. عرّف النحو لغةً واصطلاحاً مع بيان موضوعه وفائدته وواضعه.' },
    { id: 'd3', maddah_nama: 'Ushul Fiqh', tahun: '2025/2026', fashl: 'awwal', soal: '[SOAL_ARAB]\nاشرح مفهوم الإجماع وبيّن حجيته عند الأصوليين مع ذكر شروطه.' },
  ];

  const displaySoal = soalList.length > 0 ? soalList.slice(0, 3) : dummySoal;
  const firstSoal   = displaySoal[0];

  return (
    <section className="section pt-0">
      <div className="container-x">

        {/* Header */}
        <Reveal className="mb-10 text-center">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{t('BANK SOAL IMTIHAN')}<span className="w-6 h-px bg-gold-500/70"/>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1] mb-4">
            {t('Soal ujian Al-Azhar')}<br/>{t('dari Masisir untuk Masisir')}
          </h2>
          <p className="text-ink-muted text-base max-w-xl mx-auto">
            {t('Penasaran soal duktur tahun lalu? Intip cuplikannya di bawah. Soal lengkap dan prompt jawabannya terbuka untuk member Talqeeh.')}
          </p>
        </Reveal>

        <Reveal>
          <div style={{ maxWidth: 720, margin: '0 auto' }}>

            {/* FOMO Stack — 3 card bertumpuk */}
            <div style={{ position: 'relative', marginBottom: 24 }}>

              {/* Card 3 — paling belakang */}
              <div style={{
                position: 'absolute', top: 16, left: 16, right: 16,
                height: 80, borderRadius: 14,
                background: 'rgba(var(--fg, 255,255,255),0.02)',
                border: '1px solid rgba(var(--fg, 255,255,255),0.05)',
                zIndex: 1,
              }}/>

              {/* Card 2 — tengah */}
              <div style={{
                position: 'absolute', top: 8, left: 8, right: 8,
                height: 80, borderRadius: 14,
                background: 'rgba(var(--fg, 255,255,255),0.03)',
                border: '1px solid rgba(var(--fg, 255,255,255),0.07)',
                zIndex: 2,
              }}/>

              {/* Card 1 — depan (utama) */}
              <div style={{
                position: 'relative', zIndex: 3,
                background: 'var(--bg-1, #111)',
                border: `1.5px solid rgba(62,207,142,0.3)`,
                borderRadius: 16,
                overflow: 'hidden',
                boxShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(62,207,142,0.1)',
              }}>

                {/* Header card */}
                <div style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid rgba(var(--fg, 255,255,255),0.06)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: 'rgba(62,207,142,0.04)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: EM, boxShadow: `0 0 8px ${EM}`,
                    }}/>
                    <div>
                      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--t-1, #fff)' }}>
                        {loading ? t('Memuat...') : firstSoal?.maddah_nama || 'Tauhid'}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--t-3, #888)', marginLeft: 8 }}>
                        {firstSoal?.tahun} · {firstSoal?.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}
                      </span>
                    </div>
                  </div>
                  <div style={{
                    fontSize: 10, fontWeight: 800, color: '#000',
                    background: EM, padding: '3px 10px', borderRadius: 99,
                  }}>
                    TAHRIRI
                  </div>
                </div>

                {/* Soal Arab — terpotong dengan gradient */}
                <div style={{ padding: '20px 20px 0', position: 'relative', minHeight: 100 }}>
                  <div style={{
                    direction: 'rtl', textAlign: 'right',
                    fontSize: 16, lineHeight: 2,
                    color: 'var(--t-1, #eee)', fontFamily: 'serif',
                  }}>
                    {loading
                      ? 'جاري التحميل...'
                      : getCleanFirstSoal(firstSoal?.soal) || 'السؤال الأول: اختلف أهل السنة والفلاسفة في معنى النبوة والرسالة، والمطلوب: بيان مذهب كل من الفريقين بالتفصيل.'}
                  </div>

                  {/* Gradient cut-off */}
                  <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0,
                    height: 80,
                    background: 'linear-gradient(to bottom, transparent, var(--bg-1, #111))',
                  }}/>
                </div>

                {/* Divider dengan lock */}
                <div style={{
                  padding: '12px 20px',
                  display: 'flex', alignItems: 'center', gap: 12,
                }}>
                  <div style={{ flex: 1, height: 1, background: 'rgba(var(--fg, 255,255,255),0.06)' }}/>
                  <div style={{
                    fontSize: 11, color: 'var(--t-4, #666)',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    <span>🔒</span>
                    <span>{t('Soal lengkap + prompt jawaban')}</span>
                  </div>
                  <div style={{ flex: 1, height: 1, background: 'rgba(var(--fg, 255,255,255),0.06)' }}/>
                </div>

                {/* Prompt jawaban — blur dengan overlay lock */}
                <div style={{ padding: '0 20px 20px', position: 'relative' }}>
                  <div style={{
                    background: 'rgba(62,207,142,0.06)',
                    border: '1px solid rgba(62,207,142,0.15)',
                    borderRadius: 12, padding: '14px 16px',
                    filter: 'blur(4px)',
                    userSelect: 'none',
                  }}>
                    <div style={{ fontSize: 11, color: EM, fontWeight: 700, marginBottom: 8 }}>
                      📋 {t('PROMPT JAWABAN SOAL 1')}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--t-2, #ccc)', lineHeight: 1.6 }}>
                      {t('Kamu adalah asisten akademik Al-Azhar yang ahli bahasa Arab...')}{' '}
                      {t('Jawab soal ini sesuai manhaj Al-Azhar dengan format jawaban Arab + penjelasan Indonesia...')}
                    </div>
                  </div>

                  {/* Overlay lock */}
                  <div style={{
                    position: 'absolute', inset: '0 20px 20px',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    gap: 8,
                    background: 'rgba(10,10,10,0.6)',
                    borderRadius: 12,
                    backdropFilter: 'blur(2px)',
                  }}>
                    <div style={{ fontSize: 24 }}>🔒</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--t-1, #fff)' }}>
                      {t('Prompt jawaban untuk member')}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--t-3, #888)', textAlign: 'center' }}>
                      {t('Salin prompt → paste ke Claude/ChatGPT → dapat jawaban lengkap')}
                    </div>
                  </div>
                </div>

                {/* Footer — stats + CTA */}
                <div style={{
                  padding: '16px 20px',
                  borderTop: '1px solid rgba(var(--fg, 255,255,255),0.06)',
                  background: 'rgba(0,0,0,0.3)',
                }}>
                  {/* Stats row */}
                  <div style={{
                    display: 'flex', gap: 16, marginBottom: 14,
                    justifyContent: 'center',
                  }}>
                    {[
                      { value: soalList.length > 0 ? `${soalList.length}+` : '8+', label: t('Soal tersedia') },
                      { value: '10+', label: 'Maddah' },
                      { value: '3', label: t('Tahun ajaran') },
                      { value: '∞', label: t('Terus bertambah') },
                    ].map(s => (
                      <div key={s.label} style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 18, fontWeight: 800, color: EM }}>{s.value}</div>
                        <div style={{ fontSize: 10, color: 'var(--t-4, #666)' }}>{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* CTA buttons */}
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      onClick={() => window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'library' } }))}
                      style={{
                        flex: 2, padding: '12px',
                        borderRadius: 11, border: 'none',
                        background: EM, color: '#000',
                        fontWeight: 800, fontSize: 14,
                        cursor: 'pointer',
                      }}
                    >
                      {t('Gabung Member → Akses Semua')}
                    </button>
                    <button
                      onClick={() => navigate('/bank-soal')}
                      style={{
                        flex: 1, padding: '12px',
                        borderRadius: 11,
                        border: '1px solid rgba(var(--fg, 255,255,255),0.12)',
                        background: 'rgba(var(--fg, 255,255,255),0.04)',
                        color: 'var(--t-2, #ccc)', fontWeight: 600, fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      {t('Preview')} →
                    </button>
                  </div>
                </div>
              </div>

              {/* Label "dan X soal lainnya" */}
              <div style={{
                textAlign: 'center', marginTop: 20,
                fontSize: 13, color: 'var(--t-4, #666)',
              }}>
                + {soalList.length > 1 ? t('{n} soal lainnya', { n: soalList.length - 1 }) : t('soal dari maddah lainnya')} —
                <span
                  style={{ color: EM, fontWeight: 600, cursor: 'pointer', marginLeft: 4 }}
                  onClick={onOpenLogin}
                >
                  {t('login untuk akses semua')}
                </span>
              </div>
            </div>

            {/* Submit soal teaser */}
            <div style={{
              padding: '14px 20px',
              background: 'rgba(255,200,50,0.05)',
              border: '1px solid rgba(255,200,50,0.15)',
              borderRadius: 12,
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', gap: 12,
              flexWrap: 'wrap',
            }}>
              <div style={{ fontSize: 13, color: 'var(--a-gold, #a08030)' }}>
                📸 {t('Punya soal imtihan tahun lalu?')}
              </div>
              <span
                onClick={() => navigate('/submit-soal')}
                style={{
                  fontSize: 13, color: 'var(--a-amber, #ffc832)',
                  fontWeight: 700, cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {t('Submit & dapat reward')} →
              </span>
            </div>

          </div>
        </Reveal>
      </div>
    </section>
  );
};

/* ── Bank Talkhis ─────────────────────────────────────────────── */
// Kartu talkhis diambil dari daftar terbit (cache 60 detik di server), jadi talkhis baru muncul sendiri.
const tkRb = (n) => (n % 1000 === 0 ? `Rp${n / 1000}rb` : `Rp${Math.round(n).toLocaleString('id-ID')}`);
const TkChips = ({ x }) => (
  <div className="flex flex-wrap gap-1.5">
    <span className="text-[11px] font-semibold rounded-full px-2.5 py-1 bg-emerald-400/10 text-emerald-300 border border-emerald-400/25">
      {labelJurusan(x)}
    </span>
    {x.tingkat ? <span className="text-[11px] font-semibold rounded-full px-2.5 py-1 bg-gold-500/10 text-gold-300 border border-gold-500/30">{labelTingkat(x)}</span> : null}
  </div>
);
const BankTalkhisPreview = () => {
  const [items, setItems] = React.useState(null);
  React.useEffect(() => {
    fetch('/api/login?action=talkhis-bank', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'list' }) })
      .then(r => r.json()).then(d => setItems(d.ok ? d.items || [] : [])).catch(() => setItems([]));
  }, []);
  if (items && !items.length) return null;
  const shown = (items || []).slice(0, 4);
  return (
    <section className="section pt-0" data-landing-bank-talkhis>
      <div className="container-x" style={{ maxWidth: 960 }}>
        <Reveal className="mb-8 text-center">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-4 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>BANK TALKHIS<span className="w-6 h-px bg-gold-500/70"/>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-ink leading-[1.1] mb-4">
            {t('Talkhis muqarrar,')}<br/>{t('siap dihafal sebelum imtihan')}
          </h2>
          <p className="text-ink-muted text-base max-w-xl mx-auto">
            {t('Ratusan halaman muqarrar dipadatkan jadi talkhis dan bagan, lengkap dengan prediksi soal dan PDF siap cetak.')}{' '}
            {t('Intip dulu gratis: bagian awal, satu pembahasan dari tengah, dan bagannya.')}
          </p>
        </Reveal>
        <Reveal>
          <div className="grid sm:grid-cols-2 gap-3">
            {!items && [0, 1, 2, 3].map(i => <div key={i} className="h-32 rounded-2xl bg-white/[0.03] border border-white/5 animate-pulse"/>)}
            {shown.map(x => (
              <button key={x.slug} onClick={() => navigate(`/bank-talkhis/${x.slug}`)}
                className="text-left rounded-2xl border border-white/10 bg-white/[0.02] hover:border-emerald-400/40 hover:bg-white/[0.04] p-5 transition">
                <TkChips x={x}/>
                <div className="text-[11px] uppercase tracking-wider text-ink-soft mt-3">{t('Maddah')}</div>
                <div className="font-display text-lg font-semibold text-ink leading-snug">{x.maddah}</div>
                {x.kitab && <div className="text-sm text-ink-muted mt-0.5" dir="rtl" style={{ textAlign: 'right' }}>{x.kitab}</div>}
                <div className="flex items-center justify-between mt-4 text-xs gap-2">
                  <span className="text-emerald-300 font-semibold">{t('{n} pembahasan · pratinjau gratis', { n: x.topics })}</span>
                  <span className="text-ink-soft whitespace-nowrap">
                    {x.price > 0 ? <><b className="text-gold-300 font-semibold">{tkRb(x.price)}</b> · {terminOn() ? t('termasuk di Paket Termin') : t('member Rp5rb')}</> : t('Gratis')}
                  </span>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3 text-sm">
            <button onClick={() => navigate('/bank-talkhis')} className="btn btn-gold px-5 py-2.5 justify-center">
              {t('Lihat Bank Talkhis')}{items && items.length > 4 ? ` (${items.length} talkhis)` : ''} →
            </button>
            <span className="text-ink-muted">{terminOn() ? t('Semua talkhis terbuka dengan Paket Termin') : t('Member Paket Imtihan cuma Rp5rb per talkhis')}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

/* ── Founder teaser ───────────────────────────────────────────── */
// Section terakhir di landing: ruang bawah ekstra supaya tidak tertutup bottom nav di HP.
const FounderTeaser = () => (
  <section className="section pt-0 pb-32">
    <div className="container-x" style={{ maxWidth: 960 }}>
      <Reveal>
        <a
          href="#/developer"
          onClick={(e) => { e.preventDefault(); navigate("/developer"); }}
          className="card-glass-strong hov-lift flex items-center gap-4 md:gap-8 p-4 md:p-8 no-underline"
        >
          <img
            src="/daru-fahmaa.webp" alt="Daru Fahmaa Muliawan" loading="lazy"
            className="w-20 h-24 md:w-32 md:h-40 rounded-2xl object-cover object-top shrink-0 border border-gold-500/30"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-[0.22em] text-gold-400 mb-1.5">{t('Di balik Talqeeh')}</div>
            <div className="font-display text-lg md:text-2xl font-semibold text-ink leading-snug mb-1.5">
              {t('Dibangun oleh mahasiswa Al-Azhar, untuk mahasiswa Al-Azhar.')}
            </div>
            <p className="text-sm text-ink-muted leading-relaxed mb-2.5">
              {t('Kenalan dengan Daru Fahmaa Muliawan dan cerita kenapa Talqeeh lahir.')}
            </p>
            <span className="text-sm font-medium text-emerald-300">{t('Baca ceritanya')} →</span>
          </div>
        </a>
      </Reveal>
    </div>
  </section>
);

/* ── Root ─────────────────────────────────────────────────────── */
/* Banner kampanye Submit Soal — ditaruh tepat setelah Bank Soal karena topiknya sama. */
const SubmitSoalBanner = () => (
    <section style={{
      margin: '0 auto',
      maxWidth: 640,
      padding: '0 20px 32px',
    }}>
      <a
        href="#/submit-soal"
        style={{
          display: 'block',
          background: 'rgba(62,207,142,0.06)',
          border: '1.5px solid rgba(62,207,142,0.3)',
          borderRadius: 16,
          padding: '16px 20px',
          textDecoration: 'none',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Glow */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(circle at top left, rgba(62,207,142,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}/>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'relative' }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: 'rgba(62,207,142,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22,
          }}>
            📸
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
              <span style={{
                fontSize: 10, fontWeight: 700, color: 'var(--a-amber, #f59e0b)',
                background: 'rgba(245,158,11,0.15)',
                border: '1px solid rgba(245,158,11,0.35)',
                padding: '2px 8px', borderRadius: 99, letterSpacing: '0.06em',
              }}>
                🔥 EVENT
              </span>
              <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--t-1, #fff)' }}>
                {t('Punya soal imtihan lama?')}
              </span>
              <span style={{
                fontSize: 10, fontWeight: 700, color: 'var(--a-green, #3ecf8e)',
                background: 'rgba(62,207,142,0.15)',
                padding: '2px 8px', borderRadius: 99,
              }}>
                {t('DAPAT REWARD')}
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--t-2, #aaa)', lineHeight: 1.5 }}>
              {t('Submit semua maddah di satu fashl → dapat')} <strong style={{ color: 'var(--a-green, #3ecf8e)' }}>{t('paket Library gratis')}</strong> {t('selamanya')}
            </div>
          </div>
          <div style={{ color: 'var(--a-green, #3ecf8e)', fontSize: 18, flexShrink: 0 }}>→</div>
        </div>
      </a>
    </section>
);

/* Urutan mengikuti alur keputusan pengunjung baru: fitur baru → apa itu Talqeeh → bukti isi (maddah, bank soal)
   → bukti sosial → paket (langkah gabung 1-2-3-4 ada di dalam section paket, tepat di samping tombol bayar).
   Kampanye sampingan (submit soal, hadiah) tidak menghalangi alur utama. */
/* Majelis Waris: cuplikan fitur visual mawaris. Contohnya data tetap (src/mawaris-demo.js) yang dites sama dengan
   hasil mesin hitung; hitungan sebenarnya berbayar token dan dijalankan di server. */
const MawarisSection = () => (
  <section id="majelis-waris" className="section pt-0 scroll-mt-20" aria-labelledby="mawaris-heading">
    <HeirSpriteStyles/>
    <div className="container-x">
      <div className="max-w-6xl mx-auto rounded-3xl border border-gold-400/20 p-5 sm:p-8 lg:p-12 overflow-hidden" style={{ background: 'radial-gradient(ellipse at top left,rgba(201,168,106,.12),transparent 60%),linear-gradient(135deg,#131a14,#0d1210)' }}>
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <Reveal>
            <div className="inline-flex flex-wrap items-center gap-2 text-[11px] mb-5"><span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-200 px-3 py-1">{t('Baru')}</span><span className="text-gold-200">Majelis Waris · {t("Mazhab Syafi'i")}</span></div>
            <h2 id="mawaris-heading" className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink leading-[1.12]">{t('Mawaris bukan hafalan diagram.')}<br/><span className="text-gold-300">{t('Lihat orangnya.')}</span></h2>
            <p className="text-base text-ink-muted leading-relaxed mt-5">{t('Susun keluarga yang ditinggalkan, lalu lihat siapa yang terhalang, siapa mendapat berapa, dan apa dasarnya. Hitungannya dari rumus faraidh, bukan tebakan AI.')}</p>
            <div className="space-y-4 mt-6">
              {[
                ['01', t('Hajb yang kelihatan'), t('Ahli waris yang mahjub meredup, dengan garis ke orang yang menghalanginya.')],
                ['02', t('Bagian beserta alasannya'), t("Furudh, 'ashabah, 'aul, dan tashih tampil dengan alasan dan dasar hukumnya.")],
                ['03', t('Tebak dulu, baru dibuka'), t('17 kasus dalam 4 level. Jawab dulu bagiannya, lalu periksa.')],
              ].map(([n, title, text]) => <div key={n} className="flex items-start gap-3"><span className="text-[11px] text-gold-300 border border-gold-300/20 rounded-lg w-8 h-8 shrink-0 flex items-center justify-center">{n}</span><div><h3 className="text-sm font-semibold text-ink">{title}</h3><p className="text-sm text-ink-muted leading-relaxed mt-0.5">{text}</p></div></div>)}
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button onClick={() => navigate('/mawaris')} className="btn btn-primary px-6 py-3 text-sm">{t('Coba Majelis Waris')} <Icon name="arrowRight" className="w-4 h-4"/></button>
              <span className="text-xs text-ink-soft">{t('Dipakai dengan token Talqeeh.')}</span>
            </div>
          </Reveal>
          <Reveal>
            <div className="rounded-2xl border border-white/10 p-4 sm:p-6 shadow-2xl" style={{ background: 'linear-gradient(180deg,#0c1a16,#10261f 60%,#1a2a1c)' }}>
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3"><span className="text-sm font-medium text-[#f3ebda]">{t('Seorang laki-laki wafat, meninggalkan:')}</span><span className="text-[10px] text-gold-200 rounded-full border border-gold-300/30 px-2.5 py-1 whitespace-nowrap">{t('Asal masalah {n}', { n: MAWARIS_DEMO.ashl })}</span></div>
              <div className="mt-5 grid grid-cols-3 gap-x-2 gap-y-5">
                {MAWARIS_DEMO.rows.map(r => {
                  const h = HEIR_BY_ID[r.id], mahjub = r.status === 'mahjub';
                  return (
                    <div key={r.id} className="flex flex-col items-center text-center">
                      <div className={`mb-1 px-2 py-0.5 rounded-md text-[11px] font-bold leading-tight ${mahjub ? 'bg-rose-600/90 text-white' : 'bg-gold-500 text-black'}`}>{r.shareLabel}</div>
                      <HeirSprite id={r.id} size={68} dim={mahjub} bob/>
                      <div className="mt-1 text-[11px] leading-tight text-[#e9e2d0]">{h.label.replace(/ \(.*\)/, '')}</div>
                      {mahjub && <div className="text-[10px] leading-tight text-rose-300">{t('oleh {name}', { name: HEIR_BY_ID[r.blockedBy].label.toLowerCase() })}</div>}
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#b9c7bd] leading-relaxed mt-5">{t('Alat belajar, bukan fatwa. Untuk pembagian waris yang sebenarnya, rujuk ulama atau lembaga yang berwenang.')}</p>
            </div>
          </Reveal>
        </div>
        {/* Lab gratis: ringkas, satu baris dua kartu, supaya landing page tidak bertambah panjang. */}
        <div className="mt-8 lg:mt-10 pt-6 border-t border-white/10" data-landing-lab>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="text-lg lg:text-2xl font-semibold text-ink">{t('Dua lab gratis, tanpa login')}</h3>
            <span className="text-sm text-ink-muted">{t('Dihitung mesin, bukan tebakan AI.')}</span>
          </div>
          <div className="mt-3 lg:mt-4 grid sm:grid-cols-2 gap-3 lg:gap-4">
            {[
              ['/arudh', 'Lab Arudh', t("Taqthi' bait otomatis, latihan memotong tafa'il, dan tebak bahr dari 31 bait syahid.")],
              ['/mantiq', 'Lab Mantiq', t("Qiyas iqtirani & istitsna'i, Nisab Arba', tanaqudh dan 'aks, lengkap dengan latihan tanpa batas.")],
            ].map(([to, judul, isi]) => (
              <button key={to} onClick={() => navigate(to)} data-landing-lab-link={to}
                className="group text-left rounded-2xl bg-black/25 hover:bg-black/35 p-4 lg:p-6 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base lg:text-xl font-semibold text-gold-200">{judul}</span>
                  <span className="inline-flex items-center gap-1 text-xs lg:text-sm text-gold-300">{t('Coba')} <Icon name="arrowRight" className="w-4 h-4 transition-transform group-hover:translate-x-0.5"/></span>
                </div>
                {to === '/arudh' ? <ArudhVisual/> : <MantiqVisual/>}
                <p className="mt-1 lg:mt-2 text-sm lg:text-[15px] text-ink-muted leading-relaxed">{isi}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
);

/* Majelis Muqaranah: meja para ulama dengan contoh mas'alah dari library (sama dengan di aplikasi), plus ajakan
   Tanya kasus (khusus Paket Imtihan). Ringkas: satu blok dua kolom supaya landing tidak bertambah panjang. */
const MuqaranahSection = ({ onOpenLogin }) => {
  const contoh = MUQARANAH_CONTOH;
  const Majelis = window.MajelisMuqaranah;
  return (
    <section id="majelis-muqaranah" className="section pt-0 scroll-mt-20" aria-labelledby="muqaranah-heading">
      <div className="container-x">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-6 lg:gap-12 items-center">
          <Reveal>
            <h2 id="muqaranah-heading" className="font-display text-3xl sm:text-4xl font-semibold text-ink leading-[1.12]">{t('Satu kasus, empat madzhab,')}<br/><span className="text-gold-300">{t('di satu meja.')}</span></h2>
            <p className="text-base text-ink-muted leading-relaxed mt-4">{t('Tulis kasus fiqhmu. Para ulama di Majelis menyampaikan pendapat madzhabnya, masing-masing dengan kutipan Arab dan sumbernya. Pendapat yang kutipannya tidak terbukti ada di kitab atau situs rujukan tidak ditampilkan.')}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button onClick={() => { try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/paths/muqaranah', at: Date.now() })); } catch {} onOpenLogin?.(); }} className="btn btn-primary px-6 py-3 text-sm" data-landing-muqaranah>{t('Buka Majelis Muqaranah')} <Icon name="arrowRight" className="w-4 h-4"/></button>
              <span className="text-xs text-ink-muted">{t('22 mas\'alah siap baca untuk member · Tanya kasus khusus Paket Imtihan.')}</span>
            </div>
          </Reveal>
          <Reveal>
            {contoh && Majelis ? <Majelis entry={contoh} ringkas/> : null}
          </Reveal>
        </div>
      </div>
    </section>
  );
};

/* Ajakan Program Mitra: influencer/pengajar yang punya pengikut bisa daftar jadi mitra dan dapat komisi tiap penjualan
   lewat tautannya. Angka komisi & potongan dibaca dari pengaturan program (Admin → Mitra) lewat aksi affiliate-info. */
const MitraInviteSection = () => (
  <section id="mitra" className="section pt-0 scroll-mt-20">
    <div className="container-x">
      <Reveal>
        <div className="max-w-5xl mx-auto rounded-3xl border border-gold-500/30 p-6 sm:p-10 overflow-hidden relative"
          style={{ background: 'radial-gradient(ellipse at top left, rgba(201,168,106,0.14), transparent 60%), linear-gradient(135deg, #15130d, #0e100e)' }}>
          <div className="grid md:grid-cols-[1.2fr_1fr] gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-xs text-gold-200 mb-4">
                <Icon name="users" className="w-3.5 h-3.5"/> {t('Program Mitra Talqeeh')}
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight">
                {t('Punya pengikut atau santri?')}<br/><span className="text-gold-300">{t('Ajak belajar, dapat komisi.')}</span>
              </h2>
              <p className="text-ink-muted mt-3 leading-relaxed">
                {t('Bagikan tautan khususmu ke teman, pengikut, atau kelasmu. Setiap ada yang membeli lewat tautan itu, kamu dapat komisi, dan mereka dapat harga lebih hemat.')}
              </p>
              <button onClick={() => navigate('/mitra')} className="btn btn-primary px-6 py-3 text-sm mt-6" data-mitra-cta>
                {t('Daftar jadi mitra')} <Icon name="arrowRight" className="w-4 h-4"/>
              </button>
            </div>
            <div className="space-y-3">
              {[
                ['1', t('Daftar gratis'), t('Masuk dengan Google, isi data dan rekening untuk komisi.')],
                ['2', t('Bagikan tautanmu'), t('Tautan khusus dengan namamu, siap dibagikan ke WhatsApp dan media sosial.')],
                ['3', t('Terima komisi'), t('Dari tiap penjualan yang lunas, ditransfer ke rekening atau e-wallet-mu.')],
              ].map(([n, judul, d]) => (
                <div key={n} className="flex gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                  <span className="w-8 h-8 rounded-full bg-gold-500/15 text-gold-200 font-bold flex items-center justify-center flex-shrink-0">{n}</span>
                  <div><div className="text-sm font-semibold text-ink">{judul}</div><div className="text-[13px] text-ink-muted leading-relaxed">{d}</div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  </section>
);

const LandingPage = ({ onOpenLogin, onOpenJoin }) => (
  <div className="page-enter">
    <StyleInject/>
    <WorkshopBanner/>
    <LandingHero onOpenLogin={onOpenLogin} onOpenJoin={onOpenJoin}/>
    {/* Talqeeh Boardgame dipromosikan paling atas; ronde cobanya bisa dimainkan tanpa akun. */}
    <BannerGame/>
    <StoryPlanSection/>
    {/* Harga dekat atas: di bawah semua fitur, di HP letaknya sekitar 20 layar dan jarang sampai terbaca. */}
    <PricingAndCTA onOpenJoin={onOpenJoin}/>
    <TestimoniSection/>
    <MawarisSection/>
    <MuqaranahSection onOpenLogin={onOpenLogin}/>
    <LiveCaptionSection onOpenJoin={onOpenJoin}/>
    <SyafawiVoiceSection onOpenJoin={onOpenJoin}/>
    <TwoWaysSection/>
    <SampleMaddahSection/>
    <BankSoalPreview onOpenLogin={onOpenLogin}/>
    <SubmitSoalBanner/>
    <BankTalkhisPreview/>
    <AllMaddahPreview/>
    <PenutupSection onOpenLogin={onOpenLogin} onOpenJoin={onOpenJoin}/>
    <MitraInviteSection/>
    <HadiahPreviewBanner/>
    <FounderTeaser/>
    <H3GuestOffer/>
  </div>
);

window.LandingPage = LandingPage;
