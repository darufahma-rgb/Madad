import React, { useState, useEffect, useRef } from 'react';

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
const HARI = [['Sab', 'Nahwu'], ['Ahd', 'Fiqh'], ['Isn', 'Tafsir'], ['Tsa', 'Hadits'], ['Rab', 'Ushul'], ['Kam', 'Imtihan']];
const JadwalDemo = () => {
  const [ref, step] = useLoop(HARI.length + 1, [700, 700, 700, 700, 700, 900, 2200]);
  return (
    <Box innerRef={ref}>
      <div className="grid grid-cols-6 gap-1.5">
        {HARI.map(([d, m], i) => {
          const isi = i < step;
          const akhir = i === HARI.length - 1;
          return (
            <div key={d} className="text-center">
              <div className="text-[9.5px] text-ink-soft mb-1">{d}</div>
              <div className="h-9 rounded-md flex items-center justify-center"
                style={{ background: isi ? (akhir ? 'rgba(201,168,106,0.22)' : 'rgba(62,207,142,0.12)') : 'rgba(var(--fg, 255,255,255),0.04)' }}>
                {isi && <span key={step === i + 1 ? 'n' : 'o'} className={'lp-pop text-[9.5px] font-semibold ' + (akhir ? 'text-gold-200' : 'text-emerald-200')}>{m}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </Box>
  );
};

const TUGAS = ["Talkhis bab 'Aul", 'Flashcard 20 kartu', 'Kuis 10 soal'];
const TugasDemo = () => {
  const [ref, step] = useLoop(TUGAS.length + 1, [800, 800, 800, 2200]);
  return (
    <Box innerRef={ref}>
      <div className="space-y-1.5">
        {TUGAS.map((t, i) => {
          const done = i < step;
          return (
            <div key={t} className="flex items-center gap-2 text-[12px]">
              <span className="w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold lp-fade"
                style={{ background: done ? 'rgba(62,207,142,0.9)' : 'transparent', border: done ? 'none' : '1px solid rgba(var(--fg, 255,255,255),0.25)', color: '#0b0f0d' }}>
                {done ? '✓' : ''}
              </span>
              <span className={'lp-fade ' + (done ? 'text-ink-soft line-through' : 'text-ink')}>{t}</span>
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
        <span className="text-ink-muted">{step === 0 ? 'Duktur AI sedang menilai…' : 'Nilai jawaban tahririmu'}</span>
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
          <span className="lp-pop text-[11px] text-emerald-200" style={{ animationDelay: '.15s' }}>+ 2 koreksi bahasa Arab</span>
        </>}
      </div>
    </Box>
  );
};

export const PlanDemo = ({ kind }) => (kind === 0 ? <JadwalDemo/> : kind === 1 ? <TugasDemo/> : <NilaiDemo/>);

/* ── Library: pilih, salin, tempel ───────────────────────── */
const TUJUAN = ['Pahami', 'Hafal', 'Latihan', 'Ujian'];
export const LibraryDemo = () => {
  const [ref, step] = useLoop(4, [1300, 1500, 1200, 2600]);
  return (
    <Box innerRef={ref} className="mb-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-gold-200" style={{ background: 'rgba(201,168,106,0.16)' }}>Ushul Fiqh · Tk 2</span>
        {TUJUAN.map(t => (
          <span key={t} className="rounded-md px-2 py-0.5 text-[11px] lp-fade"
            style={t === 'Hafal' && step >= 1 ? { background: 'rgba(201,168,106,0.9)', color: '#141414' } : { background: 'rgba(var(--fg, 255,255,255),0.05)', color: 'rgba(var(--fg, 255,255,255),0.6)' }}>{t}</span>
        ))}
      </div>
      <div className="mt-2.5 rounded-lg px-3 py-2 text-[11.5px] leading-relaxed min-h-[54px]" style={{ background: 'rgba(0,0,0,0.25)' }}>
        {step >= 1
          ? <span key={'p' + (step >= 1)} className="lp-pop block text-ink-muted">Kamu adalah duktur Ushul Fiqh Al-Azhar. Bantu aku menghafal bab Qiyas: rukun, syarat, dan contohnya, lalu uji aku…</span>
          : <span className="text-ink-soft">Pilih tujuan belajar…</span>}
      </div>
      <div className="mt-2.5 flex items-center gap-2 min-h-[28px]">
        <span className="rounded-md px-2.5 py-1 text-[11px] font-semibold lp-fade whitespace-nowrap flex-shrink-0"
          style={step >= 2 ? { background: '#3ecf8e', color: '#0b0f0d' } : { background: 'rgba(var(--fg, 255,255,255),0.08)', color: 'rgba(var(--fg, 255,255,255),0.7)' }}>
          {step >= 2 ? '✓ Disalin' : 'Salin prompt'}
        </span>
        {step >= 3 && <span className="lp-pop text-[11.5px] text-ink-muted">→ ditempel ke Claude, jawabannya mengikuti muqarrar</span>}
      </div>
    </Box>
  );
};

/* ── AI Partner: unggah, lalu bahan belajarnya jadi ──────── */
const HASIL = ['Ringkasan', 'Flashcard', 'Kuis', 'Soal tahriri', "I'rab", 'Tutor'];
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
            <span className="text-ink-soft flex-shrink-0">{step === 0 ? 'Mengunggah…' : step === 1 ? 'Membaca teks Arab…' : 'Selesai ✓'}</span>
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
