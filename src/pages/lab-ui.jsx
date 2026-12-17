import React from 'react';
import { t } from '../i18n.js';
/* Talqeeh — potongan tampilan bersama Lab Arudh dan Lab Mantiq:
   kepala halaman dengan pilihan mode, kartu langkah bernomor, dan papan skor latihan. */

export const AR = { fontFamily: '"Amiri", serif' };
export const FontAmiri = () => <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');`}</style>;

// Kepala halaman: nama lab, judul mode aktif, satu kalimat, lalu pilihan mode berupa kartu yang menjelaskan isinya.
export const LabHero = ({ lab, judul, sub, modes, tab, setTab, dataAttr }) => (
  <header>
    <a href="#/" className="text-sm text-gold-300 hover:text-gold-200">{lab}</a>
    <h1 className="mt-1 font-display text-[2rem] md:text-5xl font-semibold text-ink leading-[1.05] tracking-tight">{judul}</h1>
    <p className="mt-3 text-[15px] md:text-base text-ink-muted max-w-2xl leading-relaxed">{sub}</p>
    <div className={`mt-5 grid gap-2 ${modes.length > 4 ? 'grid-cols-2 md:grid-cols-3' : modes.length > 3 ? 'grid-cols-2' : modes.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`} role="tablist" aria-label={t('Mode {lab}', { lab })}>
      {modes.map(m => {
        const aktif = tab === m.id;
        return (
          <button key={m.id} role="tab" aria-selected={aktif} onClick={() => setTab(m.id)} {...{ [dataAttr]: m.id }}
            className={`rounded-2xl px-3 py-3 text-left transition-[background-color,transform] active:scale-[0.98] ${aktif ? 'bg-gold-500 text-black' : 'bg-white/[0.06] text-ink hover:bg-white/[0.1]'}`}>
            <div className="text-sm md:text-base font-semibold leading-tight">{m.label}</div>
            <div className={`mt-1 text-[11px] md:text-xs leading-snug ${aktif ? 'text-black/70' : 'text-ink-muted'}`}>{m.desc}</div>
          </button>
        );
      })}
    </div>
  </header>
);

// Kartu satu langkah penjelasan: nomor bulat, judul yang bisa dibaca, lalu isinya.
export const Langkah = ({ n, judul, ket, children, className = '' }) => (
  <section className={`rounded-2xl bg-white/[0.04] p-4 md:p-5 ${className}`}>
    <div className="flex items-start gap-3">
      <span className="mt-0.5 w-7 h-7 flex-shrink-0 rounded-full bg-gold-500 text-black text-sm font-bold grid place-items-center" aria-hidden="true">{n}</span>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-ink leading-tight">{judul}</h3>
        {ket && <p className="mt-0.5 text-[13px] text-ink-muted leading-snug">{ket}</p>}
      </div>
    </div>
    <div className="mt-3">{children}</div>
  </section>
);

// Papan skor latihan: posisi soal, bilah kemajuan, jumlah benar, dan rentetan jawaban benar.
export const PapanSkor = ({ ke, dari, benar, total, runtun }) => (
  <div className="rounded-2xl bg-white/[0.04] px-4 py-3" data-papan-skor>
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-sm text-ink">{dari ? <>{t('Soal')} <b>{ke}</b> {t('dari')} {dari}</> : <>{t('Soal ke-')}<b>{ke}</b></>}</span>
      <span className="text-sm text-ink" data-skor>{t('hasil|Benar')} <b className="text-emerald-300">{benar}</b> {t('dari')} {total}</span>
    </div>
    <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
      <div className="h-full rounded-full bg-gold-500 transition-[width] duration-500" style={{ width: `${dari ? Math.round((ke / dari) * 100) : Math.min(100, total * 10)}%` }}/>
    </div>
    {runtun >= 3 && <div className="mt-1.5 text-xs font-semibold text-gold-300">{t('{n} benar berturut-turut, lanjutkan!', { n: runtun })}</div>}
  </div>
);

// Tombol pilihan jawaban dengan warna benar/salah setelah dijawab.
export const nadaPilihan = (dijawab, id, kunci, jawab) => (!dijawab ? 'bg-white/[0.06] hover:bg-white/[0.11] active:scale-[0.98]'
  : id === kunci ? 'bg-emerald-500/25 ring-2 ring-emerald-400'
  : id === jawab ? 'bg-rose-500/20 ring-2 ring-rose-400' : 'bg-white/[0.03] opacity-50');

// Kotak umpan balik setelah menjawab.
export const Umpan = ({ benar, children, dataAttr = {} }) => (
  <div className={`rounded-2xl px-4 py-3 ${benar ? 'bg-emerald-500/15' : 'bg-rose-500/15'}`} {...dataAttr}>
    <div className={`text-base font-bold ${benar ? 'text-emerald-300' : 'text-rose-300'}`}>{benar ? t('Benar!') : t('Belum tepat.')}</div>
    <div className="mt-1 text-sm text-ink leading-relaxed">{children}</div>
  </div>
);

// Terjemah Indonesia di bawah kalimat Arab.
export const Arti = ({ children, className = '' }) => <div dir="ltr" className={`text-[13px] leading-snug text-ink-muted ${className}`}>{children}</div>;
