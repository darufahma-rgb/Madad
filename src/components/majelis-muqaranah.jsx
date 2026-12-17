import React, { useEffect, useRef, useState } from 'react';
import { PixelSprite, HeirSpriteStyles } from './heir-sprites.jsx';
import { t } from '../i18n.js';
/* Talqeeh — Muqaranah, "Majelis para ulama": tiap qaul diwakili tokoh pixel (gaya Majelis Waris) berwarna madzhabnya.
   Mereka bergantian "berbicara" (balon kata berisi inti qaulnya) selama panggung terlihat; mengetuk seorang ulama
   menghentikan giliran otomatis dan membuka qaul lengkap, dalil, dan wajh istidlal-nya di bawah panggung.
   Tanpa gerak (prefers-reduced-motion): tidak ada giliran otomatis, ulama pertama langsung terpilih. */

// Warna jubah per madzhab/aliran, dicocokkan dari teks "school" (yang pertama disebut menang).
const MADZHAB = [
  [/syafi/i, '#2fb886', "Syafi'iyah"],
  [/hanafi/i, '#4f8fe6', 'Hanafiyah'],
  [/malik/i, '#c9a86a', 'Malikiyah'],
  [/hanbal|hanabil|athari/i, '#b5485d', 'Hanabilah'],
  [/zh?ahir/i, '#8d99a6', 'Zhahiriyah'],
  [/asy.?ari|maturid|ahlus sunnah|salaf/i, '#1f9aa8', 'Ahlus Sunnah'],
  [/mu.?tazil/i, '#9277e6', "Mu'tazilah"],
  [/murji/i, '#c06a3c', "Murji'ah"],
];
export const madzhabColor = (school = '') => {
  let best = null;
  for (const [re, c] of MADZHAB) { const m = re.exec(school); if (m && (!best || m.index < best.i)) best = { i: m.index, c }; }
  return best ? best.c : '#6b7a8f';
};

const HATS = ['turban', 'turban', 'tarboush', 'turban', 'kufi', 'tarboush'];
const BEARDS = ['grey', 'dark', 'white', 'dark', 'grey', 'white'];
const lookFor = (v, i) => ({ c: madzhabColor(v.school), hat: HATS[i % HATS.length], face: 'full', beard: BEARDS[i % BEARDS.length], long: i % 3 === 2 });

// Inti qaul untuk balon kata: kalimat pertama, dipotong rapi.
export const intiQaul = (s = '', max = 90) => {
  const first = String(s).split(/(?<=[.;])\s/)[0].trim();
  if (first.length <= max) return first.replace(/[.;]$/, '');
  const cut = first.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 15)).replace(/[,;:]$/, '') + '…';
};

const AR = { fontFamily: "'Amiri', 'Scheherazade New', serif" };
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function MajelisMuqaranah({ entry }) {
  const views = (entry?.views || []).slice(0, 6);
  const [aktif, setAktif] = useState(0);
  const [auto, setAuto] = useState(() => !reduceMotion());
  const [terlihat, setTerlihat] = useState(false);
  const panggung = useRef(null);
  const [lebar, setLebar] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)'); const on = () => setLebar(mq.matches);
    mq.addEventListener?.('change', on); return () => mq.removeEventListener?.('change', on);
  }, []);

  useEffect(() => {
    const el = panggung.current; if (!el || !('IntersectionObserver' in window)) { setTerlihat(true); return; }
    const io = new IntersectionObserver(([e]) => setTerlihat(e.isIntersecting), { threshold: 0.35 });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!auto || !terlihat || views.length < 2) return;
    const id = setTimeout(() => setAktif(a => (a + 1) % views.length), 4200);
    return () => clearTimeout(id);
  }, [auto, terlihat, aktif, views.length]);

  if (views.length < 2) return null;
  const v = views[aktif];
  const pilih = (i) => { setAuto(false); setAktif(i); };
  const kolom = views.length <= 3 ? views.length : views.length === 4 ? 4 : 3;

  return (
    <div data-majelis-muq>
      <HeirSpriteStyles/>
      <style>{`
        @keyframes majelisPop { from { opacity: 0; transform: translateY(6px) scale(.97); } to { opacity: 1; transform: none; } }
        .majelis-pop { animation: majelisPop .35s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .majelis-pop { animation: none; } }
      `}</style>
      <div ref={panggung} className="relative overflow-hidden rounded-2xl ring-1 ring-gold-500/25 px-3 pt-4 pb-3 md:px-6 md:pt-6"
        style={{ background: 'linear-gradient(180deg, #0c1a16 0%, #10261f 60%, #1a2a1c 100%)' }}>
        <div className="absolute inset-0 pointer-events-none opacity-60"
          style={{ backgroundImage: 'linear-gradient(rgba(201,168,106,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(201,168,106,0.10) 1px, transparent 1px)', backgroundSize: '24px 16px' }}/>

        {/* Balon kata: ulama yang sedang berbicara */}
        <div key={aktif} className="majelis-pop relative mx-auto max-w-2xl rounded-2xl bg-[#f4f1ea] text-[#1b1512] px-4 py-3 shadow-lg" role="status" aria-live="polite" data-majelis-balon>
          <div className="text-[12px] font-semibold uppercase tracking-wide" style={{ color: madzhabColor(v.school) === '#c9a86a' ? '#8a6a2a' : madzhabColor(v.school) }}>{v.scholar}</div>
          <p className="text-[15px] md:text-base leading-snug font-medium mt-0.5">“{intiQaul(v.position)}”</p>
        </div>

        {/* Para ulama */}
        <div className="relative mt-3 mx-auto max-w-3xl grid gap-x-1 gap-y-3" style={{ gridTemplateColumns: `repeat(${kolom}, minmax(0, 1fr))` }}>
          {views.map((u, i) => {
            const on = i === aktif;
            return (
              <button key={i} onClick={() => pilih(i)} aria-pressed={on} data-majelis-ulama={i}
                className={`group flex flex-col items-center rounded-xl pt-2 pb-1.5 px-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${on ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'}`}>
                <div className={`h-3 transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">
                  <div className="w-0 h-0 mx-auto border-x-[7px] border-x-transparent border-t-[8px] border-t-[#f4f1ea]"/>
                </div>
                <div className={`transition-transform ${on ? 'scale-110' : 'scale-100 opacity-80 group-hover:opacity-100'}`}>
                  <PixelSprite look={lookFor(u, i)} size={lebar ? 92 : kolom >= 4 ? 58 : 66} bob={on}/>
                </div>
                <div className="mt-1 text-[12px] md:text-[13px] font-semibold text-ink leading-tight text-center line-clamp-2">{u.scholar}</div>
                <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted leading-tight text-center">
                  <span className="inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ background: madzhabColor(u.school) }} aria-hidden="true"/>
                  <span className="line-clamp-1">{u.school}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="relative mt-2 flex items-center justify-between gap-2 text-[12px] text-ink-muted">
          <span>{auto ? t('Para ulama bergiliran menyampaikan qaulnya.') : t('Ketuk ulama lain untuk membandingkan.')}</span>
          {!auto && views.length > 1 && <button onClick={() => setAuto(true)} className="text-gold-300 hover:text-gold-200 font-medium" data-majelis-putar>{t('Putar lagi')}</button>}
        </div>
      </div>

      {/* Qaul lengkap ulama yang dipilih */}
      <div key={'d' + aktif} className="majelis-pop mt-3 rounded-2xl bg-white/[0.04] p-4 md:p-5" style={{ borderLeft: `3px solid ${madzhabColor(v.school)}` }} data-majelis-detail>
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h3 className="text-lg font-semibold text-ink">{v.scholar}</h3>
          {v.scholarArabic && <span dir="rtl" lang="ar" style={AR} className="text-lg text-gold-300">{v.scholarArabic}</span>}
        </div>
        <p className="mt-2 text-[15px] text-ink leading-relaxed">{v.position}</p>
        {v.evidence?.arabic && (
          <div className="mt-3 rounded-xl bg-black/25 px-4 py-3">
            <div className="text-[12px] text-ink-muted">{t('Dalil')}</div>
            <p dir="rtl" lang="ar" style={AR} className="text-xl leading-loose text-gold-200 text-right">{v.evidence.arabic}</p>
            {v.evidence.translation && <p className="mt-1 text-sm text-ink-muted italic">{v.evidence.translation}</p>}
            {v.evidence.notes && <p className="mt-1 text-[13px] text-ink-muted">{v.evidence.notes}</p>}
          </div>
        )}
        {v.reasoning && (
          <div className="mt-3">
            <div className="text-[12px] text-ink-muted">{t('Wajh istidlal')}</div>
            <p className="text-sm text-ink leading-relaxed">{v.reasoning}</p>
          </div>
        )}
        {v.source && <p className="mt-3 text-[12px] text-ink-muted">{t('Rujukan:')} {v.source}</p>}
      </div>
    </div>
  );
}

window.MajelisMuqaranah = MajelisMuqaranah;
