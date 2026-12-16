import React, { useState, useMemo } from 'react';
import { NISBAH, PASANGAN, qadhayaNisbah } from '../nisab-data.js';
import { PapanSkor, nadaPilihan, Umpan } from './lab-ui.jsx';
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
      <div className="rounded-2xl bg-black/25 px-3 py-3">
        <div className="text-center">
          <div dir="rtl" lang="ar" className="text-[1.75rem] leading-tight text-gold-200" style={AR}>{n.ar}</div>
          <div className="mt-1 text-sm text-ink"><b>{n.latin}</b>: {n.inti}</div>
        </div>
        <Venn pasangan={p}/>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {contoh.map(([ar, ket, isi, warna], i) => (
          <div key={i} className="rounded-xl bg-white/[0.05] px-3 py-2 flex items-center justify-between gap-2 sm:block sm:text-center">
            <div className="sm:order-2">
              <div dir="rtl" lang="ar" className="text-xl leading-tight" style={{ ...AR, color: warna }}>{isi}</div>
            </div>
            <div className="text-right sm:text-center">
              <div dir="rtl" lang="ar" className="text-[15px] text-ink" style={AR}>{ar}</div>
              <div dir="ltr" className="text-[12px] text-ink-muted">{ket.endsWith(' saja') ? 'hanya ' : ''}<bdi dir="rtl" lang="ar" style={AR}>{ket.replace(' saja', '')}</bdi></div>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-white/[0.05] px-3 py-2.5">
        <div className="text-[13px] text-ink-muted">Buktinya dalam qadhiyyah</div>
        {qadhayaNisbah(p).map((q, i) => <div key={i} dir="rtl" lang="ar" className="text-xl text-ink leading-relaxed" style={AR}>{q}</div>)}
      </div>
      <p className="text-[13px] text-ink-muted leading-relaxed">Nisbah antara naqidh keduanya: {n.naqidh}</p>
    </div>
  );
};

export const NisabArba = () => {
  const [mode, setMode] = useState('jelajah');
  const [pilih, setPilih] = useState(0);
  const [urutan, setUrutan] = useState(() => shuffle(PASANGAN.map((_, i) => i)));
  const [pos, setPos] = useState(0);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ benar: 0, total: 0, runtun: 0 });
  const soal = PASANGAN[urutan[pos]];
  const opsi = useMemo(() => shuffle(Object.keys(NISBAH)), [pos, urutan]);
  const selesai = pos >= urutan.length - 1 && jawab;
  const benar = jawab === soal.nisbah;
  const lanjut = () => {
    if (selesai) { setUrutan(shuffle(PASANGAN.map((_, i) => i))); setPos(0); setSkor({ benar: 0, total: 0, runtun: 0 }); }
    else setPos(x => x + 1);
    setJawab(null);
  };

  return (
    <div className="mt-5 space-y-3" data-nisab>
      <div className="flex gap-1.5" role="tablist" aria-label="Mode Nisab Arba'">
        {[['jelajah', 'Jelajahi contoh'], ['tebak', 'Latihan tebak nisbah']].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)} data-nisab-mode={id}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${mode === id ? 'bg-ink text-black' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`}>{label}</button>
        ))}
      </div>

      {mode === 'jelajah' ? (
        <div className="rounded-2xl bg-white/[0.04] p-4">
          <h2 className="text-base font-semibold text-ink">Pilih dua kulli</h2>
          <div className="mt-2 flex flex-wrap gap-1.5" dir="rtl">
            {PASANGAN.map((p, i) => (
              <button key={i} onClick={() => setPilih(i)} aria-pressed={pilih === i} data-nisab-pasangan
                className={`px-3 py-1 rounded-full text-lg transition-colors ${pilih === i ? 'bg-gold-500 text-black' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`} style={AR}>
                {p.a} و{p.b}
              </button>
            ))}
          </div>
          <Penjelasan p={PASANGAN[pilih]}/>
        </div>
      ) : (
        <>
          <PapanSkor ke={pos + 1} dari={urutan.length} benar={skor.benar} total={skor.total} runtun={skor.runtun}/>
          <span className="sr-only" data-nisab-skor>Benar {skor.benar} dari {skor.total}</span>
          <div className="rounded-2xl bg-white/[0.04] p-4">
            <h2 className="text-base font-semibold text-ink">Apa nisbah antara dua kulli ini?</h2>
            <div dir="rtl" lang="ar" className="mt-3 rounded-xl bg-black/25 py-4 text-center text-[2.2rem] leading-tight text-ink" style={AR} data-nisab-soal>
              <span style={{ color: C_A }}>{soal.a}</span> <span className="text-ink-muted">و</span> <span style={{ color: C_B }}>{soal.b}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {opsi.map(id => (
                <button key={id} disabled={!!jawab} data-nisab-opsi={id}
                  onClick={() => { setJawab(id); const ok = id === soal.nisbah; setSkor(s => ({ benar: s.benar + (ok ? 1 : 0), total: s.total + 1, runtun: ok ? s.runtun + 1 : 0 })); }}
                  className={`rounded-2xl px-2 py-3 text-center transition-[background-color,transform] ${nadaPilihan(!!jawab, id, soal.nisbah, jawab)}`}>
                  <div dir="rtl" lang="ar" className="text-lg leading-tight text-ink" style={AR}>{NISBAH[id].ar}</div>
                  <div className="mt-0.5 text-[12px] text-ink-muted">{NISBAH[id].latin}</div>
                </button>
              ))}
            </div>
            {jawab && (
              <div className="mt-4">
                <Umpan benar={benar} dataAttr={{ 'data-nisab-umpan': true }}>
                  {benar ? `Keduanya memang ${NISBAH[soal.nisbah].latin}.` : `Jawabannya ${NISBAH[soal.nisbah].latin}.`}
                </Umpan>
                <Penjelasan p={soal}/>
                <button onClick={lanjut} className="btn btn-gold w-full mt-3 active:scale-[0.99]" data-nisab-lanjut>{selesai ? 'Ulangi dari awal' : 'Soal berikutnya'}</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};