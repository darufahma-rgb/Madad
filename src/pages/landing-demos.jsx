import React, { useState, useEffect, useRef } from 'react';
import { HeirSprite } from '../components/heir-sprites.jsx';
import { t } from '../i18n.js';

/* Demo kecil yang bergerak di kartu fitur landing page.
   Hanya berjalan saat terlihat di layar; dengan reduced motion langsung tampil di keadaan akhir. */

const CSS = `
@keyframes lp-pop { from { opacity: 0; transform: translateY(6px) scale(.94); } to { opacity: 1; transform: none; } }
.lp-pop { animation: lp-pop .38s cubic-bezier(.2,.8,.2,1) both; }
.lp-bar { transform-origin: left center; transition: transform 1.1s cubic-bezier(.2,.8,.2,1); }
.lp-fade { transition: opacity .35s ease, transform .35s ease; }
@media (prefers-reduced-motion: reduce) { .lp-pop { animation: none; } .lp-bar, .lp-fade { transition: none; } }
`;
if (typeof document !== 'undefined' && !document.getElementById('lp-demo-css')) {
  const el = document.createElement('style'); el.id = 'lp-demo-css'; el.textContent = CSS; document.head.appendChild(el);
}

const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Menghitung langkah 0..n-1 berulang, hanya selama elemen terlihat.
export const useLoop = (n, ms) => {
  const ref = useRef(null);
  const reduce = reduceMotion();
  const [step, setStep] = useState(reduce ? n - 1 : 0);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    if (reduce || !ref.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { threshold: 0.35 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [reduce]);
  useEffect(() => {
    if (reduce || !vis) return;
    const t = setTimeout(() => setStep(s => (s + 1) % n), Array.isArray(ms) ? ms[step] : ms);
    return () => clearTimeout(t);
  }, [vis, step, reduce, n, ms]);
  return [ref, step];
};

const Box = ({ children, innerRef, className = '' }) => (
  <div ref={innerRef} aria-hidden="true"
    className={'rounded-xl p-3 select-none ' + className}
    style={{ background: 'rgba(var(--fg, 255,255,255),0.03)', border: '1px solid rgba(var(--fg, 255,255,255),0.08)' }}>
    {children}
  </div>
);

/* ── Tiga langkah ─────────────────────────────────────────── */
// Satu kalimat duktur: didengar, diterjemahkan, istilahnya dijelaskan, lalu masuk talkhis.
const KuliahDemo = () => {
  const [ref, step] = useLoop(4, [1300, 1300, 1200, 2600]);
  return (
    <Box innerRef={ref}>
      <div className="flex items-center justify-between text-[10.5px] mb-1.5">
        <span className="text-emerald-300">{step === 0 ? '● ' + t('Mendengarkan kuliah…') : '● Ushul Fiqh · Qiyas'}</span>
        <span className="text-ink-soft tabular-nums">09:42</span>
      </div>
      <p dir="rtl" lang="ar" className="text-right text-ink leading-relaxed" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 14 }}>القياس إلحاق فرع بأصل في حكم لعلة جامعة</p>
      <div className="min-h-[38px] mt-1">
        {step >= 1 && <p key="id" className="lp-pop text-[11.5px] leading-snug text-emerald-100/90">{t("Qiyas: menyamakan cabang dengan pokok dalam hukum karena 'illat yang sama.")}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 min-h-[22px]">
        {step >= 2 && <span className="lp-pop rounded-md px-1.5 py-0.5 text-[10.5px] text-ink-muted" style={{ background: 'rgba(var(--fg, 255,255,255),0.06)' }}><span dir="rtl" lang="ar" className="text-ink" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>العلة</span> {t('sebab hukum')}</span>}
        {step >= 3 && <span className="lp-pop rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold" style={{ background: 'rgba(201,168,106,0.2)', color: '#f3dfb0' }}>✓ {t('Masuk talkhis')}</span>}
      </div>
    </Box>
  );
};
const TUGAS = [t('Flashcard 15 kartu'), t('Kuis 5 soal'), t("Muraja'ah materi pekan lalu")];
const TugasDemo = () => {
  const [ref, step] = useLoop(TUGAS.length + 1, [800, 800, 800, 2200]);
  return (
    <Box innerRef={ref}>
      <div className="text-[10.5px] text-ink-soft mb-1.5">{t('Hari ini · sekitar 15 menit')}</div>
      <div className="space-y-1.5">
        {TUGAS.map((tugas, i) => {
          const done = i < step;
          return (
            <div key={tugas} className="flex items-center gap-2 text-[12px]">
              <span className="w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold lp-fade"
                style={{ background: done ? 'rgba(62,207,142,0.9)' : 'transparent', border: done ? 'none' : '1px solid rgba(var(--fg, 255,255,255),0.25)', color: '#0b0f0d' }}>
                {done ? '✓' : ''}
              </span>
              <span className={'lp-fade ' + (done ? 'text-ink-soft line-through' : 'text-ink')}>{tugas}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-2.5 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(var(--fg, 255,255,255),0.07)' }}>
        <div className="h-full rounded-full lp-bar" style={{ background: '#3ecf8e', transform: `scaleX(${step / TUGAS.length})` }}/>
      </div>
    </Box>
  );
};

const NilaiDemo = () => {
  const [ref, step] = useLoop(3, [1000, 1300, 2400]);
  return (
    <Box innerRef={ref}>
      <div className="flex items-center justify-between text-[11.5px]">
        <span className="text-ink-muted">{step === 0 ? t('Duktur AI sedang menilai…') : t('Nilai jawaban tahririmu')}</span>
        <span className="font-semibold text-gold-200 tabular-nums lp-fade" style={{ opacity: step >= 1 ? 1 : 0 }}>86/100</span>
      </div>
      <div className="mt-2 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(var(--fg, 255,255,255),0.07)' }}>
        <div className="h-full rounded-full lp-bar" style={{ background: '#C9A86A', transform: `scaleX(${step >= 1 ? 0.86 : 0.04})` }}/>
      </div>
      <div className="mt-2 h-6 flex items-center gap-2">
        {step >= 2 && <>
          <span className="lp-pop rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: 'rgba(201,168,106,0.2)', color: '#f3dfb0' }}>
            <span dir="rtl" lang="ar" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>جيد جدًا</span>
          </span>
          <span className="lp-pop text-[11px] text-emerald-200" style={{ animationDelay: '.15s' }}>{t('+ 2 koreksi bahasa Arab')}</span>
        </>}
      </div>
    </Box>
  );
};

export const PlanDemo = ({ kind }) => (kind === 0 ? <KuliahDemo/> : kind === 1 ? <TugasDemo/> : <NilaiDemo/>);

/* ── Library: pilih, salin, tempel ───────────────────────── */
const TUJUAN = ['Pahami', 'Hafal', 'Latihan', 'Ujian'];
export const LibraryDemo = () => {
  const [ref, step] = useLoop(4, [1300, 1500, 1200, 2600]);
  return (
    <Box innerRef={ref} className="mb-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-gold-200" style={{ background: 'rgba(201,168,106,0.16)' }}>{t('Ushul Fiqh · Tk 2')}</span>
        {TUJUAN.map(tj => (
          <span key={tj} className="rounded-md px-2 py-0.5 text-[11px] lp-fade"
            style={tj === 'Hafal' && step >= 1 ? { background: 'rgba(201,168,106,0.9)', color: '#141414' } : { background: 'rgba(var(--fg, 255,255,255),0.05)', color: 'rgba(var(--fg, 255,255,255),0.6)' }}>{t(tj)}</span>
        ))}
      </div>
      <div className="mt-2.5 rounded-lg px-3 py-2 text-[11.5px] leading-relaxed min-h-[54px]" style={{ background: 'rgba(0,0,0,0.25)' }}>
        {step >= 1
          ? <span key={'p' + (step >= 1)} className="lp-pop block text-ink-muted">{t('Kamu adalah duktur Ushul Fiqh Al-Azhar. Bantu aku menghafal bab Qiyas: rukun, syarat, dan contohnya, lalu uji aku…')}</span>
          : <span className="text-ink-soft">{t('Pilih tujuan belajar…')}</span>}
      </div>
      <div className="mt-2.5 flex items-center gap-2 min-h-[28px]">
        <span className="rounded-md px-2.5 py-1 text-[11px] font-semibold lp-fade whitespace-nowrap flex-shrink-0"
          style={step >= 2 ? { background: '#3ecf8e', color: '#0b0f0d' } : { background: 'rgba(var(--fg, 255,255,255),0.08)', color: 'rgba(var(--fg, 255,255,255),0.7)' }}>
          {step >= 2 ? '✓ ' + t('Disalin') : t('Salin prompt')}
        </span>
        {step >= 3 && <span className="lp-pop text-[11.5px] text-ink-muted">→ {t('ditempel ke Claude, jawabannya mengikuti muqarrar')}</span>}
      </div>
    </Box>
  );
};

/* ── AI Partner: unggah, lalu bahan belajarnya jadi ──────── */
const HASIL = [t('Ringkasan'), t('Flashcard'), t('Kuis'), t('Soal tahriri'), "I'rab", t('Tutor')];
export const PartnerDemo = () => {
  const [ref, step] = useLoop(5, [900, 1100, 800, 800, 2600]);
  const muncul = step < 2 ? 0 : step === 2 ? 2 : step === 3 ? 4 : HASIL.length;
  return (
    <Box innerRef={ref} className="mb-5">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-9 rounded-md flex items-center justify-center text-[9px] font-bold text-rose-200 flex-shrink-0" style={{ background: 'rgba(248,113,113,0.18)' }}>PDF</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[11.5px] gap-2">
            <span className="text-ink truncate">diktat-ushul-fiqh.pdf</span>
            <span className="text-ink-soft flex-shrink-0">{step === 0 ? t('Mengunggah…') : step === 1 ? t('Membaca teks Arab…') : t('Selesai') + ' ✓'}</span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(var(--fg, 255,255,255),0.07)' }}>
            <div className="h-full rounded-full lp-bar" style={{ background: '#3ecf8e', transform: `scaleX(${step === 0 ? 0.35 : 1})` }}/>
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5 min-h-[58px]">
        {HASIL.slice(0, muncul).map((h, i) => (
          <span key={h} className="lp-pop rounded-md px-2 py-1 text-center text-[11px] text-emerald-100" style={{ background: 'rgba(62,207,142,0.12)', animationDelay: `${(i % 2) * 0.12}s` }}>{h}</span>
        ))}
      </div>
    </Box>
  );
};

/* ── Visual kartu Lab di landing page ───────────────────────── */
const PANEL = { background: 'linear-gradient(180deg,#0c1a16,#10261f 60%,#1a2a1c)' };
const AR = { fontFamily: '"Amiri", "Noto Naskh Arabic", serif' };
const Panel = ({ innerRef, children }) => (
  <div ref={innerRef} aria-hidden="true" className="mt-3 rounded-2xl border border-white/10 p-3 sm:p-4 shadow-2xl shadow-black/40 select-none overflow-hidden" style={PANEL}>{children}</div>
);

/* Lab Arudh: irama bait diputar suku demi suku. Batang tinggi = huruf berharakat (/), titik = sukun (0).
   Data dari Mesin Taqthi' (src/arudh-engine.js) untuk shadr Mu'allaqah Imru'ul Qais, ditulis langsung
   supaya landing page tidak ikut memuat mesinnya. */
const TAQTHI = [
  { k: 'قِفَانَبْ', r: '11010', w: 'فَعُولُنْ' },
  { k: 'كِمِنْذِكْرَا', r: '1101010', w: 'مَفَاعِيلُنْ' },
  { k: 'حَبِيبِنْ', r: '11010', w: 'فَعُولُنْ' },
  { k: 'وَمَنْزِلِي', r: '110110', w: 'مَفَاعِلُنْ', zihaf: true },
];
const BEATS = TAQTHI.reduce((n, g) => n + g.r.length, 0);
const MS_ARUDH = [1000, ...Array(BEATS).fill(165), 3200];
export const ArudhVisual = () => {
  const [ref, step] = useLoop(BEATS + 2, MS_ARUDH);
  const beat = step - 1; // suku yang sedang dibaca
  let idx = 0;
  return (
    <Panel innerRef={ref}>
      <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-[#b9c7bd]">
        <span>Imru'ul Qais · Mu'allaqah</span>
        <span className="inline-flex items-center gap-1.5"><span className={'w-1.5 h-1.5 rounded-full ' + (step > 0 && step <= BEATS ? 'bg-emerald-400 animate-pulse' : 'bg-white/30')}/>{step === 0 ? t('Siap') : step <= BEATS ? t('Membaca irama') : t('Selesai')}</span>
      </div>
      <p dir="rtl" lang="ar" className="text-center text-[19px] sm:text-[22px] lg:text-[26px] text-[#f3ebda] leading-snug mt-1.5" style={AR}>قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ</p>
      <div dir="rtl" className="mt-3 flex justify-center gap-2.5 sm:gap-4">
        {TAQTHI.map((g, gi) => {
          const start = idx; idx += g.r.length;
          const done = beat >= idx - 1;
          const warna = g.zihaf ? '#E6C27A' : '#3ecf8e';
          return (
            <div key={gi} className="flex flex-col items-center">
              <div lang="ar" className="text-[11.5px] sm:text-[13px] leading-none mb-1.5 lp-fade" style={{ ...AR, color: done ? '#f3ebda' : 'rgba(243,235,218,0.3)' }}>{g.k}</div>
              <div className="flex items-end gap-[3px] h-[30px]">
                {g.r.split('').map((c, ci) => {
                  const i = start + ci, lit = i <= beat, now = i === beat;
                  return c === '1'
                    ? <span key={ci} className="block w-[6px] sm:w-[7px] rounded-full" style={{ height: 26, background: lit ? warna : 'rgba(255,255,255,0.14)', transform: now ? 'scaleY(1.15)' : 'none', transformOrigin: 'bottom', boxShadow: now ? `0 0 10px ${warna}` : 'none', transition: 'background .15s, transform .15s' }}/>
                    : <span key={ci} className="block w-[8px] h-[8px] sm:w-[9px] sm:h-[9px] rounded-full" style={{ border: `2px solid ${lit ? warna : 'rgba(255,255,255,0.22)'}`, boxShadow: now ? `0 0 10px ${warna}` : 'none', transition: 'border-color .15s' }}/>;
                })}
              </div>
              <div className="w-full mt-1.5 h-[6px] rounded-b-md lp-fade" style={{ borderLeft: `2px solid ${done ? warna : 'transparent'}`, borderRight: `2px solid ${done ? warna : 'transparent'}`, borderBottom: `2px solid ${done ? warna : 'rgba(255,255,255,0.08)'}` }}/>
              <div lang="ar" className="text-[13px] sm:text-[15px] leading-tight mt-1 lp-fade" style={{ ...AR, color: warna, opacity: done ? 1 : 0, transform: done ? 'none' : 'translateY(4px)' }}>{g.w}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 h-9 flex items-center justify-center gap-2.5">
        {step > BEATS && <>
          <span className="lp-pop rounded-full px-4 py-1 text-[17px] sm:text-[19px] font-bold" style={{ ...AR, background: '#C9A86A', color: '#141414', boxShadow: '0 0 0 4px rgba(201,168,106,0.18), 0 0 24px rgba(201,168,106,0.35)' }}>البحر الطويل</span>
          <span className="lp-pop text-[10.5px] sm:text-[11.5px] text-gold-200 leading-tight text-left" style={{ animationDelay: '.15s' }}>'arudh<br/>maqbudhah</span>
        </>}
      </div>
    </Panel>
  );
};

/* Lab Mantiq: qiyas syakl pertama sebagai tiga lingkaran yang digambar satu per satu.
   Warna tiap had sama di lingkaran dan di kalimatnya. */
const C_INSAN = '#f3ebda', C_HAYAWAN = '#6ee7b7', C_JISM = '#E6C27A';
const W = ({ c, children }) => <span style={{ color: c }}>{children}</span>;
const MS_MANTIQ = [1500, 1500, 1400, 3000];
export const MantiqVisual = () => {
  const [ref, step] = useLoop(4, MS_MANTIQ);
  const draw = (on, delay = 0) => ({ strokeDasharray: 1, strokeDashoffset: on ? 0 : 1, transition: `stroke-dashoffset 1s cubic-bezier(.4,0,.2,1) ${delay}s` });
  const fill = (on) => ({ opacity: on ? 1 : 0, transition: 'opacity .7s ease .3s' });
  const label = { ...AR, paintOrder: 'stroke', stroke: '#0c1a16', strokeWidth: 4 };
  const glow = step >= 2;
  return (
    <Panel innerRef={ref}>
      <div className="flex items-center gap-2.5 sm:gap-4">
        <div className="relative w-[112px] sm:w-[170px] lg:w-[210px] flex-shrink-0">
          <svg viewBox="0 0 200 172" className="w-full h-auto block">
            <defs>
              <radialGradient id="lp-jism" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#E6C27A" stopOpacity=".16"/><stop offset="1" stopColor="#E6C27A" stopOpacity=".04"/></radialGradient>
              <radialGradient id="lp-hay" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#3ecf8e" stopOpacity=".22"/><stop offset="1" stopColor="#3ecf8e" stopOpacity=".06"/></radialGradient>
              <radialGradient id="lp-ins" cx="50%" cy="40%" r="65%"><stop offset="0" stopColor="#f6dfa4" stopOpacity=".95"/><stop offset="1" stopColor="#C9A86A" stopOpacity=".75"/></radialGradient>
            </defs>
            <circle cx="100" cy="88" r="80" fill="url(#lp-jism)" style={fill(step >= 1)}/>
            <circle cx="100" cy="88" r="80" fill="none" stroke={C_JISM} strokeWidth="1.6" pathLength="1" style={draw(step >= 1)}/>
            <text x="100" y="24" textAnchor="middle" fontSize="15" fill={C_JISM} style={{ ...label, ...fill(step >= 1) }}>جسم</text>
            <circle cx="108" cy="100" r="54" fill="url(#lp-hay)" style={fill(true)}/>
            <circle cx="108" cy="100" r="54" fill="none" stroke={C_HAYAWAN} strokeWidth="1.6" pathLength="1" style={draw(true)}/>
            <text x="108" y="60" textAnchor="middle" fontSize="14" fill={C_HAYAWAN} style={label}>حيوان</text>
            <circle cx="116" cy="114" r="29" fill={glow ? 'url(#lp-ins)' : 'rgba(243,235,218,0.08)'} stroke={glow ? '#f6dfa4' : C_INSAN} strokeWidth="1.6" style={{ transition: 'fill .6s ease, stroke .6s ease', filter: glow ? 'drop-shadow(0 0 8px rgba(230,194,122,.8))' : 'none' }}/>
            <text x="116" y="156" textAnchor="middle" fontSize="13" fill={glow ? '#f6dfa4' : C_INSAN} style={label}>إنسان</text>
          </svg>
          {/* Zaid, satu individu manusia, berdiri di lingkaran إنسان */}
          <div className="absolute" style={{ left: '58%', top: '66.3%', transform: 'translate(-50%,-56%)' }}><HeirSprite id="fullBrother" size={typeof window !== 'undefined' && window.innerWidth < 640 ? 22 : 34} bob/></div>
        </div>
        <div dir="rtl" lang="ar" className="flex-1 min-w-0 text-right whitespace-nowrap" style={AR}>
          <div className="lp-fade" style={{ opacity: step >= 0 ? 1 : 0.15 }}>
            <div className="text-[10px] leading-none mb-0.5 text-[#b9c7bd] font-sans" dir="ltr" style={{ textAlign: 'right' }}>Sughra</div>
            <div className="text-[16px] sm:text-[18px] lg:text-[22px] leading-[1.7] text-[#f3ebda]">كلُّ <W c={C_INSAN}>إنسانٍ</W> <W c={C_HAYAWAN}>حيوانٌ</W></div>
          </div>
          <div className="lp-fade mt-1.5" style={{ opacity: step >= 1 ? 1 : 0.15 }}>
            <div className="text-[10px] leading-none mb-0.5 text-[#b9c7bd] font-sans" dir="ltr" style={{ textAlign: 'right' }}>Kubra</div>
            <div className="text-[16px] sm:text-[18px] lg:text-[22px] leading-[1.7] text-[#f3ebda]">وكلُّ <W c={C_HAYAWAN}>حيوانٍ</W> <W c={C_JISM}>جسمٌ</W></div>
          </div>
          <div className="h-[2px] my-2 rounded-full lp-bar" style={{ background: 'rgba(230,194,122,0.6)', transformOrigin: 'right center', transform: `scaleX(${step >= 2 ? 1 : 0})` }}/>
          <div className="lp-fade" style={{ opacity: step >= 2 ? 1 : 0, transform: step >= 2 ? 'none' : 'translateY(6px)' }}>
            <div className="text-[10px] leading-none mb-0.5 text-gold-300 font-sans" dir="ltr" style={{ textAlign: 'right' }}>Natijah</div>
            <div className="text-[17px] sm:text-[20px] lg:text-[25px] leading-[1.7] font-bold text-gold-200">فكلُّ <W c="#f6dfa4">إنسانٍ</W> <W c={C_JISM}>جسمٌ</W></div>
          </div>
          <div dir="ltr" className="h-5 mt-1 text-right font-sans">{step >= 3 && <span className="lp-pop inline-block rounded-full px-2 py-0.5 text-[10.5px] text-emerald-200" style={{ background: 'rgba(62,207,142,0.14)' }}>{t('Syakl pertama · muntij')} ✓</span>}</div>
        </div>
      </div>
    </Panel>
  );
};