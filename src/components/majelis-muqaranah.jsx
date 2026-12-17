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

// Kitab pixel di atas meja: tertutup (sampul warna madzhab) atau terbuka saat pemiliknya berbicara.
const Kitab = ({ warna, buka }) => (
  <svg viewBox="0 0 14 6" width="30" height="13" shapeRendering="crispEdges" aria-hidden="true" style={{ imageRendering: 'pixelated' }}>
    {buka ? (<>
      <rect x="0" y="1" width="14" height="5" fill="#14110f"/>
      <rect x="1" y="1" width="6" height="4" fill="#f4f1ea"/><rect x="7" y="1" width="6" height="4" fill="#e6e0d2"/>
      <rect x="2" y="2" width="4" height="1" fill="#9a8f7a"/><rect x="8" y="2" width="4" height="1" fill="#9a8f7a"/>
      <rect x="2" y="3" width="3" height="1" fill="#9a8f7a"/><rect x="8" y="3" width="3" height="1" fill="#9a8f7a"/>
      <rect x="6" y="1" width="2" height="5" fill={warna}/>
    </>) : (<>
      <rect x="2" y="1" width="10" height="5" fill="#14110f"/>
      <rect x="3" y="1" width="8" height="1" fill="#f4f1ea"/>
      <rect x="3" y="2" width="8" height="3" fill={warna}/>
      <rect x="3" y="2" width="1" height="3" fill="#14110f" opacity=".35"/>
      <rect x="6" y="3" width="3" height="1" fill="#e9c46a"/>
    </>)}
  </svg>
);

// Satu potongan meja di depan seorang ulama; potongan-potongan bersambung jadi satu meja panjang.
const Meja = ({ awal, akhir, turun, warna, buka, lebar }) => (
  <div className="relative z-10 self-stretch" style={{ marginTop: -turun }} aria-hidden="true">
    <div className="absolute left-1/2 -translate-x-1/2 -top-2.5 z-20" style={buka ? { filter: 'drop-shadow(0 0 6px rgba(233,196,106,.65))' } : undefined}>
      <Kitab warna={warna} buka={buka}/>
    </div>
    <div style={{ height: lebar ? 12 : 9, background: '#a8743f', boxShadow: 'inset 0 2px 0 #c9925a', marginLeft: awal ? 2 : 0, marginRight: akhir ? 2 : 0,
      borderTopLeftRadius: awal ? 4 : 0, borderTopRightRadius: akhir ? 4 : 0 }}/>
    <div style={{ height: lebar ? 34 : 26, background: '#6b4423', boxShadow: 'inset 0 -4px 0 #4a2e17, inset 0 2px 0 #7d5230', marginLeft: awal ? 6 : 0, marginRight: akhir ? 6 : 0 }}>
      <div className="mx-auto h-full flex items-center justify-center">
        <div className="w-[42%] h-[3px] rounded-full" style={{ background: '#8a5a32' }}/>
      </div>
    </div>
    <div className="flex justify-between" style={{ marginLeft: awal ? 10 : 0, marginRight: akhir ? 10 : 0 }}>
      <div style={{ width: 6, height: lebar ? 10 : 7, background: awal ? '#4a2e17' : 'transparent' }}/>
      <div style={{ width: 6, height: lebar ? 10 : 7, background: akhir ? '#4a2e17' : 'transparent' }}/>
    </div>
  </div>
);

// Dinding belakang: rak berisi deretan kitab, supaya terasa seperti majelis di perpustakaan.
const WARNA_KITAB = ['#2fb886', '#4f8fe6', '#c9a86a', '#b5485d', '#8d99a6', '#9277e6', '#1f9aa8', '#c06a3c'];
const RakKitab = () => (
  <div className="absolute inset-x-0 top-1 pointer-events-none opacity-35" aria-hidden="true">
    <svg viewBox="0 0 120 10" preserveAspectRatio="none" className="w-full h-8 md:h-12" shapeRendering="crispEdges">
      {Array.from({ length: 40 }, (_, i) => {
        const x = i * 3, h = 6 + ((i * 7) % 3);
        return <rect key={i} x={x} y={9 - h} width="2.4" height={h} fill={WARNA_KITAB[(i * 5) % WARNA_KITAB.length]}/>;
      })}
      <rect x="0" y="9" width="120" height="1" fill="#6b4423"/>
    </svg>
  </div>
);

// ringkas: tanpa panel qaul lengkap di bawah meja (dipakai di landing page supaya tidak memanjang).
export function MajelisMuqaranah({ entry, ringkas = false }) {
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
          {v.kosong
            ? <p className="text-[15px] md:text-base leading-snug mt-0.5 italic text-[#6b625a]">{v.position}</p>
            : <p className="text-[15px] md:text-base leading-snug font-medium mt-0.5">“{intiQaul(v.position)}”</p>}
        </div>

        {/* Para ulama, duduk mengelilingi satu meja (dilihat dari depan): meja menutupi kaki mereka, tiap ulama
            punya kitab di depannya; kitab ulama yang sedang berbicara terbuka. Lebih dari 4 ulama → dua meja berjajar. */}
        <div className="relative mt-3 mx-auto max-w-3xl">
          {/* Rak kitab di dinding belakang */}
          <RakKitab/>
          <div className="relative grid gap-y-4" style={{ gridTemplateColumns: `repeat(${kolom}, minmax(0, 1fr))` }}>
            {views.map((u, i) => {
              const on = i === aktif;
              const awal = i % kolom === 0, akhir = i % kolom === kolom - 1 || i === views.length - 1;
              const tinggi = lebar ? 92 : kolom >= 4 ? 60 : 68;
              return (
                <button key={i} onClick={() => pilih(i)} aria-pressed={on} aria-label={`${u.scholar} · ${u.school}`} data-majelis-ulama={i}
                  className="group relative flex flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 rounded-xl">
                  <div className={`h-3 transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">
                    <div className="w-0 h-0 mx-auto border-x-[7px] border-x-transparent border-t-[8px] border-t-[#f4f1ea]"/>
                  </div>
                  <div className={`relative z-0 transition-transform origin-bottom ${on ? 'scale-105' : 'opacity-80 group-hover:opacity-100'}`}>
                    <PixelSprite look={lookFor(u, i)} size={tinggi} bob={on && !u.kosong} dim={!!u.kosong}/>
                  </div>
                  <Meja awal={awal} akhir={akhir} turun={Math.round(tinggi * 0.3)} warna={madzhabColor(u.school)} buka={on} lebar={lebar}/>
                  <div className="mt-2 px-1 text-[12px] md:text-[13px] font-semibold text-ink leading-tight text-center line-clamp-2">{u.scholar}</div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted leading-tight text-center">
                    <span className="inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ background: madzhabColor(u.school) }} aria-hidden="true"/>
                    <span className="line-clamp-1">{u.school}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="relative mt-2 flex items-center justify-between gap-2 text-[12px] text-ink-muted">
          <span>{auto ? t('Para ulama bergiliran menyampaikan qaulnya.') : ringkas ? t('Ketuk ulama lain untuk mendengar qaulnya.') : t('Ketuk ulama lain untuk membandingkan.')}</span>
          {!auto && views.length > 1 && <button onClick={() => setAuto(true)} className="text-gold-300 hover:text-gold-200 font-medium" data-majelis-putar>{t('Putar lagi')}</button>}
        </div>
      </div>

      {/* Qaul lengkap ulama yang dipilih */}
      {!ringkas && <div key={'d' + aktif} className="majelis-pop mt-3 rounded-2xl bg-white/[0.04] p-4 md:p-5" style={{ borderLeft: `3px solid ${madzhabColor(v.school)}` }} data-majelis-detail>
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h3 className="text-lg font-semibold text-ink">{v.scholar}</h3>
          {v.scholarArabic && <span dir="rtl" lang="ar" style={AR} className="text-lg text-gold-300">{v.scholarArabic}</span>}
        </div>
        <p className={`mt-2 text-[15px] leading-relaxed ${v.kosong ? 'text-ink-muted italic' : 'text-ink'}`}>{v.position}</p>
        {v.evidence?.arabic && (
          <div className="mt-3 rounded-xl bg-black/25 px-4 py-3">
            <div className="text-[12px] text-ink-muted">{v.evidenceLabel || t('Dalil')}</div>
            <p dir="rtl" lang="ar" style={AR} className="text-xl leading-loose text-gold-200 text-right">{v.evidence.arabic}</p>
            {v.evidence.translation && (v.evidenceLabel
              ? <p className="mt-2 text-[15px] text-ink leading-relaxed"><span className="text-ink-muted">{t('Artinya:')} </span>{v.evidence.translation}</p>
              : <p className="mt-1 text-sm text-ink-muted italic">{v.evidence.translation}</p>)}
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
      </div>}
    </div>
  );
}

window.MajelisMuqaranah = MajelisMuqaranah;
