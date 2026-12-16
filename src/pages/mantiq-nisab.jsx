import React, { useState, useMemo } from 'react';
import { NISBAH, PASANGAN, qadhayaNisbah } from '../nisab-data.js';
/* Talqeeh — Lab Mantiq, tab Nisab Arba': dua kulli digambar sebagai dua lingkaran.
   Mode Jelajah (pilih pasangan, langsung terlihat) dan Tebak (pilih nisbahnya dulu, baru gambar dibuka). */

const AR = { fontFamily: '"Amiri", serif' };
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const C_A = '#7dd3fc', C_B = '#6ee7b7', C_AB = '#e8d0a0';

// Diagram Venn: posisi lingkaran mengikuti nisbahnya.
export const Venn = ({ pasangan }) => {
  const { a, b, nisbah } = pasangan;
  const W = 340, H = 200, cy = 100;
  const lay = {
    tasawi: { A: [170, 70], B: [170, 70] },
    tabayun: { A: [240, 62], B: [100, 62] },
    muthlaq: { A: [170, 88], B: [150, 44] },
    minwajh: { A: [205, 68], B: [135, 68] },
  }[nisbah];
  const [ax, ar] = lay.A, [bx, br] = lay.B;
  const lbl = (x, y, t, c) => <text x={x} y={y} textAnchor="middle" fontSize="17" fill={c} style={AR}>{t}</text>;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md mx-auto" role="img" aria-label={`Diagram ${NISBAH[nisbah].latin} antara ${a} dan ${b}`} data-nisab-venn={nisbah}>
      <defs>
        <clipPath id="clipA"><circle cx={ax} cy={cy} r={ar}/></clipPath>
      </defs>
      <circle cx={ax} cy={cy} r={ar} fill={C_A} fillOpacity="0.14" stroke={C_A} strokeWidth="2"/>
      <circle cx={bx} cy={cy} r={br} fill={C_B} fillOpacity="0.14" stroke={C_B} strokeWidth="2" strokeDasharray={nisbah === 'tasawi' ? '6 5' : undefined}/>
      {nisbah !== 'tabayun' && <circle cx={bx} cy={cy} r={br} fill={C_AB} fillOpacity="0.28" clipPath="url(#clipA)"/>}
      {nisbah === 'tasawi' && <>{lbl(170, cy - 6, a, C_A)}{lbl(170, cy + 18, b, C_B)}</>}
      {nisbah === 'tabayun' && <>{lbl(ax, cy + 6, a, C_A)}{lbl(bx, cy + 6, b, C_B)}</>}
      {nisbah === 'muthlaq' && <>{lbl(ax + 58, cy - 40, a, C_A)}{lbl(bx, cy + 6, b, C_B)}</>}
      {nisbah === 'minwajh' && <>{lbl(ax + 34, cy + 6, a, C_A)}{lbl(bx - 34, cy + 6, b, C_B)}{lbl(170, cy + 6, '∩', C_AB)}</>}
    </svg>
  );
};

const Penjelasan = ({ p }) => {
  const n = NISBAH[p.nisbah];
  const contoh = [
    p.ijtima && ['مادة الاجتماع', `${p.a} + ${p.b}`, p.ijtima, C_AB],
    p.hanyaA && ['مادة الافتراق', `${p.a} saja`, p.hanyaA, C_A],
    p.hanyaB && ['مادة الافتراق', `${p.b} saja`, p.hanyaB, C_B],
  ].filter(Boolean);
  return (
    <div className="mt-3 space-y-3" data-nisab-penjelasan>
      <div className="text-center">
        <div dir="rtl" lang="ar" className="text-2xl text-gold-200" style={AR}>{n.ar}</div>
        <div className="text-xs text-ink-muted">{n.latin} · {n.inti}</div>
      </div>
      <Venn pasangan={p}/>
      <div className="grid sm:grid-cols-3 gap-2">
        {contoh.map(([ar, ket, isi, warna], i) => (
          <div key={i} className="rounded-lg border border-white/10 px-2.5 py-2 text-center">
            <div dir="rtl" lang="ar" className="text-[12px] text-ink-muted" style={AR}>{ar}</div>
            <div dir="rtl" lang="ar" className="text-lg" style={{ ...AR, color: warna }}>{isi}</div>
            <div className="text-[11px] text-ink-soft"><bdi dir="rtl" lang="ar" style={AR}>{ket.replace(' saja', '')}</bdi>{ket.endsWith(' saja') ? ' saja' : ''}</div>
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">
        <div className="text-[11px] text-ink-muted">Buktinya dalam qadhiyyah</div>
        {qadhayaNisbah(p).map((q, i) => <div key={i} dir="rtl" lang="ar" className="text-lg text-ink" style={AR}>{q}</div>)}
      </div>
      <div className="text-[11px] text-ink-muted leading-relaxed">Nisbah antara naqidh keduanya: {n.naqidh}</div>
    </div>
  );
};

export const NisabArba = () => {
  const [mode, setMode] = useState('jelajah');
  const [pilih, setPilih] = useState(0);
  const [urutan, setUrutan] = useState(() => shuffle(PASANGAN.map((_, i) => i)));
  const [pos, setPos] = useState(0);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ benar: 0, total: 0 });
  const soal = PASANGAN[urutan[pos]];
  const opsi = useMemo(() => shuffle(Object.keys(NISBAH)), [pos, urutan]);
  const selesai = pos >= urutan.length - 1 && jawab;
  const lanjut = () => {
    if (selesai) { setUrutan(shuffle(PASANGAN.map((_, i) => i))); setPos(0); setSkor({ benar: 0, total: 0 }); }
    else setPos(x => x + 1);
    setJawab(null);
  };

  return (
    <div className="mt-5" data-nisab>
      <div className="flex rounded-xl border border-white/10 p-1 bg-black/20 w-fit" role="tablist" aria-label="Mode Nisab Arba'">
        {[['jelajah', 'Jelajah'], ['tebak', 'Tebak nisbahnya']].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)} data-nisab-mode={id}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${mode === id ? 'bg-white/15 text-ink' : 'text-ink-muted hover:text-ink'}`}>{label}</button>
        ))}
      </div>

      {mode === 'jelajah' ? (
        <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-3 md:p-4">
          <div className="text-[11px] text-ink-muted">Pilih dua kulli</div>
          <div className="mt-2 flex flex-wrap gap-1.5" dir="rtl">
            {PASANGAN.map((p, i) => (
              <button key={i} onClick={() => setPilih(i)} aria-pressed={pilih === i} data-nisab-pasangan
                className={`px-2.5 py-1 rounded-lg border text-base ${pilih === i ? 'border-gold-500/60 bg-gold-500/15 text-ink' : 'border-white/10 text-ink-muted hover:text-ink'}`} style={AR}>
                {p.a} و{p.b}
              </button>
            ))}
          </div>
          <Penjelasan p={PASANGAN[pilih]}/>
        </div>
      ) : (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Soal {pos + 1} dari {urutan.length}</span>
            <span data-nisab-skor>Benar {skor.benar} dari {skor.total}</span>
          </div>
          <div className="mt-2 rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">Apa nisbah antara dua kulli ini?</div>
            <div dir="rtl" lang="ar" className="mt-3 text-center text-3xl text-ink" style={AR} data-nisab-soal>
              <span style={{ color: C_A }}>{soal.a}</span> <span className="text-ink-muted">و</span> <span style={{ color: C_B }}>{soal.b}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {opsi.map(id => {
                const tone = !jawab ? 'border-white/10 hover:border-gold-500/50'
                  : id === soal.nisbah ? 'border-emerald-400/60 bg-emerald-400/15'
                  : id === jawab ? 'border-rose-400/60 bg-rose-400/15' : 'border-white/10 opacity-60';
                return (
                  <button key={id} disabled={!!jawab} data-nisab-opsi={id}
                    onClick={() => { setJawab(id); setSkor(s => ({ benar: s.benar + (id === soal.nisbah ? 1 : 0), total: s.total + 1 })); }}
                    className={`rounded-xl border px-2 py-2.5 text-center ${tone}`}>
                    <div dir="rtl" lang="ar" className="text-base text-ink" style={AR}>{NISBAH[id].ar}</div>
                    <div className="text-[10px] text-ink-muted">{NISBAH[id].latin}</div>
                  </button>
                );
              })}
            </div>
            {jawab && (
              <>
                <div className={`mt-3 text-sm font-semibold ${jawab === soal.nisbah ? 'text-emerald-300' : 'text-rose-300'}`} data-nisab-umpan>
                  {jawab === soal.nisbah ? 'Benar!' : `Belum tepat. Jawabannya ${NISBAH[soal.nisbah].latin}.`}
                </div>
                <Penjelasan p={soal}/>
                <button onClick={lanjut} className="btn btn-gold w-full mt-3" data-nisab-lanjut>{selesai ? 'Ulangi dari awal' : 'Soal berikutnya'}</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
