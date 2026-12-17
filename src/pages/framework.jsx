import React from 'react';
import { t } from '../i18n.js';
/* Talqeeh — Halaman Framework Belajar (publik) */

const FrameworkPage = () => {
  const frameworks = typeof LEARNING_FRAMEWORKS !== "undefined" ? LEARNING_FRAMEWORKS : [];
  const usage = window.useMethodUsage ? window.useMethodUsage() : { week: [] };
  const [opening, setOpening] = React.useState(null);
  // Langsung praktik di fitur Talqeeh (learning-methods.jsx), bukan hanya membaca panduannya.
  const practice = async (e, id) => {
    e.stopPropagation();
    setOpening(id);
    try { await window.practiceMethod?.(id); } finally { setOpening(null); }
  };

  return (
    <div className="page-enter">

      {/* Header */}
      <section className="relative pt-8 md:pt-14 pb-8 md:pb-10 overflow-hidden">
        <GlowBlob color="rgba(62,207,142,0.15)" size={500} top={-180} right={-80}/>
        <div className="container-x relative">
          <Reveal>
            <div className="text-[11px] uppercase tracking-[0.22em] text-emerald-400 mb-3 font-medium">
              {t("Ilmu Belajar yang Belajar")}
            </div>
            <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink mb-4 leading-tight">
              {t("Framework Belajar")}
            </h1>
            <p className="text-base md:text-lg text-ink-muted max-w-2xl leading-relaxed">
              {t("6 metode belajar berbasis riset ilmiah — dicontohkan untuk konteks Masisir Al-Azhar, dan semuanya bisa langsung dipraktikkan di Talqeeh. Klik kartu untuk panduan lengkapnya.")}
            </p>
            {usage.week.length > 0 && (
              <div className="mt-4 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-200">
                <Icon name="check" className="w-3.5 h-3.5"/> {t("Minggu ini kamu sudah memakai {n} dari 6 metode", { n: usage.week.length })}
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* Cards grid */}
      <section className="container-x pb-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-4 items-stretch">
          {frameworks.map((fw, i) => (
            <div
              key={fw.id}
              className="card-glass p-3.5 md:p-5 cursor-pointer hov-lift group flex flex-col reveal-anim min-w-0"
              style={{animationDelay: `${i * 60}ms`}}
              onClick={() => navigate("/framework/" + fw.id)}
            >
              <div className="text-2xl md:text-3xl mb-2 md:mb-3">{fw.icon}</div>
              <div className="text-[10px] uppercase tracking-wider text-emerald-400 mb-1 font-medium">
                {fw.nameId}
              </div>
              <h3 className="font-display text-sm md:text-lg font-semibold text-ink mb-1.5 md:mb-2 leading-snug break-words">{fw.name}</h3>
              <p className="text-xs md:text-sm text-ink-muted leading-relaxed">{fw.tagline}</p>
              {window.METHOD_FEATURE?.[fw.id] && (
                <div className="mt-2 text-[11px] md:text-xs text-ink-soft">
                  {t("Di Talqeeh:")} <span className="text-ink">{window.METHOD_FEATURE[fw.id].feature}</span>
                  {usage.week.includes(fw.id) && <span className="ml-1.5 text-emerald-300">· {t("dipakai minggu ini")}</span>}
                </div>
              )}
              <div className="mt-auto pt-4 flex items-center justify-between gap-2 flex-wrap">
                <span className="flex items-center gap-1.5 text-xs text-emerald-300 group-hover:text-emerald-200 transition-colors">
                  <span><span className="md:hidden">{t("Pelajari")}</span><span className="hidden md:inline">{t("Pelajari lengkap")}</span></span>
                  <Icon name="chevronRight" className="w-3.5 h-3.5"/>
                </span>
                <button onClick={(e) => practice(e, fw.id)} disabled={!!opening}
                  className="btn btn-primary !min-h-0 text-[11px] md:text-xs px-3 py-1.5 disabled:opacity-60">
                  {opening === fw.id ? t('Membuka…') : t('Praktikkan')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer note */}
      <section className="container-x pb-16">
        <Reveal>
          <div className="p-5 rounded-2xl text-center"
            style={{background:"rgba(201,168,106,0.06)", border:"1px solid rgba(201,168,106,0.15)"}}>
            <div className="arabic-display-classical text-gold-300 text-xl mb-2">طَلَبُ الْعِلْمِ فَرِيضَةٌ</div>
            <p className="text-xs text-ink-muted">
              {t("Framework ini bukan pengganti istiqamah — tapi cara belajar yang benar bisa melipatgandakan hasilmu dengan waktu yang sama.")}
            </p>
          </div>
        </Reveal>
      </section>

    </div>
  );
};

window.FrameworkPage = FrameworkPage;
