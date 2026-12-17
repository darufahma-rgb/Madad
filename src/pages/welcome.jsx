import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { t } from '../i18n.js';
/* Talqeeh — Welcome Page (muncul sekali setelah onboarding selesai) */

const WelcomePage = () => {
  const { session, profile } = useAuth();
  const toast = useToast();

  if (!session || !profile?.onboarded) { navigate("/"); return null; }

  const myMaddahs = (typeof getMaddahsForProfile !== "undefined")
    ? getMaddahsForProfile(profile).filter(m => m.prompts && Object.values(m.prompts).some(a => a.length > 0)).slice(0, 3)
    : [];

  const firstName = session.name.split(" ")[0];

  const [customNama, setCustomNama] = React.useState(firstName);
  const [catatanTambahan, setCatatanTambahan] = React.useState("");
  const [expandedPreview, setExpandedPreview] = React.useState(false);

  const namaAktif = customNama.trim() || firstName;

  const sessionWithCustomNama = React.useMemo(() => ({
    ...session,
    name: namaAktif + (session.name.includes(" ") ? " " + session.name.split(" ").slice(1).join(" ") : ""),
  }), [session, namaAktif]);

  const starterPack = React.useMemo(() => {
    if (typeof generateStarterPack === "undefined") return null;
    const base = generateStarterPack(profile, sessionWithCustomNama);
    return base + (catatanTambahan.trim() ? `\n\nINFO TAMBAHAN\n${catatanTambahan.trim()}` : "");
  }, [profile, sessionWithCustomNama, catatanTambahan]);

  const handleCopyStarter = () => {
    if (!starterPack) return;
    navigator.clipboard.writeText(starterPack);
    toast.push(t("Starter Pack tersalin — paste ke AI di awal chat."));
  };

  const inputStyle = {
    background: "rgba(var(--fg, 255,255,255),0.04)",
    border: "1px solid rgba(var(--fg, 255,255,255),0.10)",
    borderRadius: 10,
    color: "var(--color-ink, #F1EDE4)",
    outline: "none",
    width: "100%",
    fontSize: 13,
    padding: "8px 12px",
    fontFamily: "inherit",
    transition: "border-color 0.15s",
  };

  return (
    <div className="page-enter min-h-screen relative overflow-hidden">
      <GlowBlob color="rgba(62,207,142,0.18)" size={600} top={-200} right={-150}/>
      <GlowBlob color="rgba(201,168,106,0.08)" size={400} top={200} left={-100}/>
      <div className="pattern-talqih"/>

      <div className="container-x relative py-16 md:py-24 max-w-3xl mx-auto">

        {/* Header */}
        <Reveal className="text-center mb-12">
          <div className="arabic-classic text-gold-300 text-3xl mb-4" style={{direction:"rtl"}}>
            أَهْلاً وَسَهْلاً
          </div>
          <h1 className="font-display text-5xl md:text-6xl font-semibold text-ink leading-tight mb-4">
            {t("Selamat datang,")}<br/>
            <span className="bg-gradient-to-br from-emerald-300 to-gold-400 bg-clip-text text-transparent">{firstName}.</span>
          </h1>
          <p className="text-lg text-ink-muted max-w-lg mx-auto leading-relaxed">
            {t("Talqeeh sudah mengenalmu. Dashboard sudah disiapkan khusus untukmu.")}
          </p>
        </Reveal>

        {/* Maddah-mu */}
        {myMaddahs.length > 0 && (
          <Reveal className="mb-10">
            <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-4 flex items-center gap-2">
              <span className="w-5 h-px bg-gold-500/60"/>
              {t("Maddah untuk fakultas & tingkatmu")}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-3">
              {myMaddahs.map(m => (
                <div key={m.id} onClick={() => navigate("/maddah/" + m.id)}
                  className="card-glass p-3.5 md:p-4 cursor-pointer hov-lift min-w-0">
                  <div className="arabic-display text-gold-300 text-lg md:text-xl mb-1" style={{direction:"rtl"}}>{m.nameArabic}</div>
                  <div className="font-display text-sm md:text-base font-semibold text-ink mb-1 leading-snug">{m.name}</div>
                  <div className="text-xs text-ink-soft">
                    {t("{n} prompt", { n: Object.values(m.prompts).reduce((s, a) => s + a.length, 0) })}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        )}

        {/* Starter Pack */}
        {starterPack && (
          <Reveal className="mb-10">
            <div className="card-glass-strong p-6 relative overflow-hidden">
              <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gold-500/10 blur-3xl pointer-events-none"/>
              <div className="relative">
                <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-2 font-medium">✦ {t("Langkah pertama")}</div>
                <h3 className="font-display text-xl font-semibold text-ink mb-2">{t("Kenalkan dirimu ke AI")}</h3>
                <p className="text-sm text-ink-muted mb-4 leading-relaxed">
                  {t("Sesuaikan nama dan info di bawah — prompt otomatis terupdate. Lalu paste ke AI favoritmu.")}
                </p>

                {/* Input fields */}
                <div className="grid md:grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.15em] text-ink-soft mb-1.5">
                      {t("Nama panggilan")}
                    </label>
                    <input
                      type="text"
                      value={customNama}
                      onChange={e => setCustomNama(e.target.value)}
                      placeholder={firstName}
                      style={inputStyle}
                      onFocus={e => e.target.style.borderColor = "rgba(62,207,142,0.5)"}
                      onBlur={e => e.target.style.borderColor = "rgba(var(--fg, 255,255,255),0.10)"}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.15em] text-ink-soft mb-1.5">
                      {t("Info tambahan")} <span className="normal-case text-ink-soft/60">({t("opsional")})</span>
                    </label>
                    <input
                      type="text"
                      value={catatanTambahan}
                      onChange={e => setCatatanTambahan(e.target.value)}
                      placeholder={t("cth: aku punya ujian minggu depan, fokus ke Nahwu")}
                      style={inputStyle}
                      onFocus={e => e.target.style.borderColor = "rgba(62,207,142,0.5)"}
                      onBlur={e => e.target.style.borderColor = "rgba(var(--fg, 255,255,255),0.10)"}
                    />
                  </div>
                </div>

                {/* Preview */}
                <div className="rounded-xl overflow-hidden mb-4" style={{background:"rgba(var(--fg, 255,255,255),0.03)",border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
                  <p className={`text-xs text-ink-soft font-mono leading-relaxed p-3 whitespace-pre-wrap ${expandedPreview ? "" : "line-clamp-3"}`}>
                    {starterPack}
                  </p>
                  <button
                    onClick={() => setExpandedPreview(v => !v)}
                    className="w-full text-center text-[11px] text-ink-soft/60 hover:text-ink-soft py-1.5 border-t transition-colors"
                    style={{borderColor:"rgba(var(--fg, 255,255,255),0.06)"}}
                  >
                    {expandedPreview ? t("Sembunyikan ↑") : t("Lihat selengkapnya ↓")}
                  </button>
                </div>

                <button onClick={handleCopyStarter} className="btn btn-primary px-5 py-2.5 text-sm flex items-center gap-2">
                  <Icon name="copy" className="w-3.5 h-3.5"/>
                  {t("Salin Starter Pack")}
                </button>
              </div>
            </div>
          </Reveal>
        )}

        {/* AI Partner */}
        <Reveal className="mb-10">
          <div onClick={() => navigate("/ai-partner")}
            className="card-glass p-5 cursor-pointer hov-lift flex items-start gap-4"
            style={{ border: "1px solid rgba(62,207,142,0.25)" }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-emerald-500/15">
              <Icon name="sparkles" className="w-5 h-5 text-emerald-300"/>
            </div>
            <div className="flex-1">
              <div className="font-display text-base font-semibold text-ink mb-1">{t("Punya diktat atau catatan kuliah?")}</div>
              <p className="text-sm text-ink-muted leading-relaxed">
                {t("AI Partner bisa mengubahnya jadi ringkasan, flashcard, dan kuis — plus tutor AI yang menjawab dari materimu.")}{' '}
                {t("Tersedia sebagai langganan bulanan tambahan.")}
              </p>
            </div>
            <Icon name="arrowRight" className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-1"/>
          </div>
        </Reveal>

        {/* CTA ke Dashboard */}
        <Reveal className="text-center">
          <button
            onClick={() => navigate("/dashboard")}
            className="btn btn-primary px-8 py-4 text-base font-medium"
          >
            {t("Masuk ke Dashboardku →")}
          </button>
          <p className="text-xs text-ink-soft mt-3">
            {t("Halaman ini hanya muncul sekali. Selamat belajar!")}
          </p>
        </Reveal>

      </div>
    </div>
  );
};

window.WelcomePage = WelcomePage;
