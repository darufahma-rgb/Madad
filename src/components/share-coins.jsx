import React, { useState, useEffect } from 'react';
import { heirColor } from './heir-sprites.jsx';
import { t } from '../i18n.js';
/* Talqeeh — animasi keping saham Majelis Waris.
   Harta dibayangkan sebagai keping-keping yang sama besar (1 keping = 1 saham). Tiap tahap dari mesin hitung
   (result.stages) diputar berurutan: asal masalah → 'aul (wadah bertambah) → tashih (keping dipecah) → akhir.
   Keping yang tidak muat di wadah (kasus 'aul) tampil di luar wadah dengan garis merah, supaya "kurang" itu terlihat. */

const SISA = '#6b7280';
const coinSize = (n) => (n <= 12 ? 28 : n <= 30 ? 22 : n <= 72 ? 15 : n <= 160 ? 10 : 0);

// Urai tahap jadi daftar keping: { color, gap (awal milik orang/kelompok baru), over (tidak muat) }.
const expand = (stage) => {
  const coins = [];
  for (const k of stage.coins) {
    const color = k.sisa ? SISA : heirColor(k.ids[0]);
    for (let i = 0; i < k.n; i++) {
      // Di tahap akhir, keping dipisah per orang supaya terlihat tiap orang mendapat berapa.
      const newPerson = k.per ? i % k.per === 0 : i === 0;
      coins.push({ color, gap: newPerson && coins.length > 0, sisa: !!k.sisa });
    }
  }
  return coins.map((coin, i) => ({ ...coin, over: i >= stage.slots }));
};

export function ShareCoins({ stages, nameOf }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const signature = stages.map(s => `${s.key}${s.slots}`).join('|');
  useEffect(() => { setStep(0); setPlaying(true); }, [signature]);
  useEffect(() => {
    if (!playing) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setPlaying(false); return undefined; }
    if (step >= stages.length - 1) { setPlaying(false); return undefined; }
    const t = setTimeout(() => setStep(s => s + 1), 3200);
    return () => clearTimeout(t);
  }, [playing, step, stages.length]);

  const stage = stages[Math.min(step, stages.length - 1)];
  if (!stage) return null;
  // Saat 'aul keping benar-benar digambar lebih kecil (6/7 ukuran semula, dst.), sesuai maknanya.
  const prev = stages[step - 1];
  const shrink = stage.key === 'aul' && prev ? prev.slots / stage.slots : 1;
  const size = Math.round(coinSize(Math.max(stage.slots, stage.coins.reduce((n, k) => n + k.n, 0))) * shrink);
  const coins = size ? expand(stage) : [];
  const inside = coins.filter(c => !c.over), outside = coins.filter(c => c.over);
  const split = stage.key === 'tashih';
  // Fungsi biasa, bukan komponen: komponen yang dibuat di dalam render akan dipasang ulang (animasi terulang) tiap
  // kali halaman induk dirender ulang.
  const coinEl = (c, i) => (
    <span key={i} className={`coin ${split ? 'coin-split' : 'coin-in'}`}
      style={{ width: size, height: size, background: c.color, marginLeft: c.gap ? Math.max(4, size / 3) : 0, animationDelay: `${Math.min(i * 22, 900)}ms`,
        boxShadow: c.over ? '0 0 0 2px #fb7185' : 'inset 0 -2px 0 rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.35)', opacity: c.sisa ? 0.6 : 1 }}/>
  );

  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-black/20 px-3 py-3" data-coins data-stage={stage.key}>
      <style>{`
        .coin { display: inline-block; border-radius: 9999px; flex-shrink: 0; }
        @keyframes coinIn { from { opacity: 0; transform: translateY(-8px) scale(0.6); } to { opacity: 1; transform: none; } }
        @keyframes coinSplit { 0% { opacity: 0; transform: scale(2.2); } 60% { opacity: 1; transform: scale(0.85); } 100% { transform: none; } }
        @keyframes coinShake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-2px); } 75% { transform: translateX(2px); } }
        .coin-in { animation: coinIn .35s ease-out both; }
        .coin-split { animation: coinSplit .45s ease-out both; }
        .coin-over { animation: coinShake .5s ease-in-out 3; }
        @media (prefers-reduced-motion: reduce) { .coin-in, .coin-split, .coin-over { animation: none; } }
      `}</style>
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-ink">{stage.title}</div>
        <div className="flex items-center gap-1">
          {stages.map((s, i) => (
            <button key={s.key + i} onClick={() => { setStep(i); setPlaying(false); }} aria-label={t('Tahap {n}: {judul}', { n: i + 1, judul: s.title })} aria-current={i === step ? 'step' : undefined}
              className={`w-6 h-6 rounded-md text-[11px] font-bold ${i === step ? 'bg-gold-500 text-black' : 'border border-white/15 text-ink-muted hover:text-ink'}`}>{i + 1}</button>
          ))}
          {stages.length > 1 && (
            <button onClick={() => { setStep(0); setPlaying(true); }} className="ml-1 px-2 h-6 rounded-md border border-white/15 text-[11px] text-ink-muted hover:text-ink" data-replay>Putar ulang</button>
          )}
        </div>
      </div>

      {size ? (
        <div key={`${stage.key}-${step}`} className="mt-3">
          <div className="flex flex-wrap items-center gap-[3px] rounded-lg border border-dashed border-white/20 p-2" style={{ minHeight: size + 16 }} data-tray>
            {inside.map((c, i) => coinEl(c, i))}
            {Array.from({ length: Math.max(0, stage.slots - inside.length) }).map((_, i) => (
              <span key={`e${i}`} className="coin" style={{ width: size, height: size, border: '1px dashed rgba(255,255,255,0.25)' }}/>
            ))}
          </div>
          {outside.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-[3px] coin-over" data-over>
              <span className="text-[11px] text-rose-300 mr-1">Tidak muat:</span>
              {outside.map((c, i) => coinEl(c, inside.length + i))}
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-ink-muted">Kepingnya {stage.slots} buah, terlalu banyak untuk digambar satu per satu. Jumlah keping tiap orang ada di daftar di bawah.</p>
      )}

      <p className="mt-2.5 text-xs text-ink-muted leading-relaxed" aria-live="polite">{stage.caption}</p>
      <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
        {stage.coins.map((k, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 text-[11px] text-ink">
            <span className="coin" style={{ width: 9, height: 9, background: k.sisa ? SISA : heirColor(k.ids[0]) }}/>
            {k.sisa ? t('Belum terbagi') : k.ids.map(nameOf).join(' & ')}: <b>{k.n}</b>{k.per && k.count > 1 ? ' ' + t('({n} per orang)', { n: k.per }) : ''}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-ink-soft">1 keping = 1 saham. Wadah bergaris putus-putus = seluruh harta.</p>
    </div>
  );
}
