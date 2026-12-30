import React, { useState } from 'react';
import { NISBAH, PASANGAN, qadhayaNisbah } from '../nisab-data.js';
import { PapanSkor, nadaPilihan, Umpan, Arti } from './lab-ui.jsx';
import { terjemah, artiHad, CONTOH_ID } from '../mantiq-terjemah.js';
import { t } from '../i18n.js';
// Terjemah qadhiyyah bukti, urutannya sama dengan qadhayaNisbah().
const buktiId = ({ a, b, nisbah }) => nisbah === 'tasawi' ? [terjemah('A', a, b), terjemah('A', b, a)]
  : nisbah === 'tabayun' ? [terjemah('E', a, b), terjemah('E', b, a)]
  : nisbah === 'muthlaq' ? [terjemah('A', b, a), terjemah('O', a, b)]
  : [terjemah('I', a, b), terjemah('O', a, b), terjemah('O', b, a)];
const Dua = ({ p }) => <span className="text-ink-muted">{artiHad(p.a)} &amp; {artiHad(p.b)}</span>;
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
  const lbl = (x, y, s, c) => <text x={x} y={y} textAnchor="middle" fontSize="17" fill={c} style={AR}>{s}</text>;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md mx-auto" role="img" aria-label={t('Diagram {nisbah} antara {a} dan {b}', { nisbah: NISBAH[nisbah].latin, a, b })} data-nisab-venn={nisbah}>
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
          <div className="mt-1 text-sm text-ink"><b>{n.latin}</b>: {t(n.inti)}</div>
          <div className="mt-0.5 text-[13px]"><bdi dir="rtl" lang="ar" style={AR} className="text-[15px] text-ink">{p.a}</bdi> = {artiHad(p.a)} · <bdi dir="rtl" lang="ar" style={AR} className="text-[15px] text-ink">{p.b}</bdi> = {artiHad(p.b)}</div>
        </div>
        <Venn pasangan={p}/>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {contoh.map(([ar, ket, isi, warna], i) => (
          <div key={i} className="rounded-xl bg-white/[0.05] px-3 py-2 flex items-center justify-between gap-2 sm:block sm:text-center">
            <div className="sm:order-2">
              <div dir="rtl" lang="ar" className="text-xl leading-tight" style={{ ...AR, color: warna }}>{isi}</div>
              {CONTOH_ID[isi] && <div className="text-[12px] text-ink-muted">{CONTOH_ID[isi]}</div>}
            </div>
            <div className="text-right sm:text-center">
              <div dir="rtl" lang="ar" className="text-[15px] text-ink" style={AR}>{ar}</div>
              <div dir="ltr" className="text-[12px] text-ink-muted">{ket.endsWith(' saja') ? t('hanya') + ' ' : ''}<bdi dir="rtl" lang="ar" style={AR}>{ket.replace(' saja', '')}</bdi></div>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-white/[0.05] px-3 py-2.5">
        <div className="text-[13px] text-ink-muted">{t('Buktinya dalam qadhiyyah')}</div>
        {qadhayaNisbah(p).map((q, i) => <div key={i} className="mt-1"><div dir="rtl" lang="ar" className="text-xl text-ink leading-relaxed" style={AR}>{q}</div><Arti>{buktiId(p)[i]}</Arti></div>)}
      </div>
      <p className="text-[13px] text-ink-muted leading-relaxed">{t('Nisbah antara naqidh keduanya:')} {t(n.naqidh)}</p>
    </div>
  );
};

// ---------- Latihan campuran: tiga jenis soal dari pasangan yang sama ----------
// 1) nisbah dua kulli, 2) nisbah naqidh keduanya, 3) mencari mādat al-ijtimā'/al-iftirāq.
const NAQIDH = {
  tasawi: { ar: 'التساوي', latin: 'Tasawi' },
  terbalik: { ar: 'العموم المطلق معكوسًا', latin: t("'Umum muthlaq, terbalik") },
  juzi: { ar: 'التباين الجزئي', latin: "Tabayun juz'i" },
  kulli: { ar: 'التباين الكلي', latin: 'Tabayun kulli' },
};
const KUNCI_NAQIDH = { tasawi: 'tasawi', muthlaq: 'terbalik', tabayun: 'juzi', minwajh: 'juzi' };
const ALASAN_NAQIDH = {
  tasawi: t('Kalau dua kulli selalu bersama, tiadanya yang satu pasti tiadanya yang lain juga. Jadi naqidh keduanya tetap mutasawi.'),
  terbalik: t('Setiap yang bukan yang umum pasti bukan yang khusus (bukan hewan pasti bukan manusia), tapi tidak sebaliknya. Jadi naqidh yang khusus menjadi yang umum.'),
  juzi: t("Naqidh keduanya kadang bertemu dan kadang berpisah, tapi tidak pasti selalu berpisah. Inilah yang disebut tabayun juz'i, bukan tabayun kulli."),
};
const TARGET = {
  ijtima: { tanya: (p) => <>{t('Mana yang')} <b><bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{p.a}</bdi></b> {t('sekaligus')} <b><bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{p.b}</bdi></b>?</>, nama: 'مادة الاجتماع' },
  hanyaA: { tanya: (p) => <>{t('Mana yang')} <b><bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{p.a}</bdi></b> {t('tapi bukan')} <b><bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{p.b}</bdi></b>?</>, nama: 'مادة الافتراق' },
  hanyaB: { tanya: (p) => <>{t('Mana yang')} <b><bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{p.b}</bdi></b> {t('tapi bukan')} <b><bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{p.a}</bdi></b>?</>, nama: 'مادة الافتراق' },
};
const TIDAK_ADA = '__none';
const acak = (a) => a[Math.floor(Math.random() * a.length)];

export const buatSoalNisab = () => {
  const p = acak(PASANGAN);
  const jenis = acak(['nisbah', 'nisbah', 'naqidh', 'madah', 'madah']);
  if (jenis === 'nisbah') return { jenis, p, opsi: shuffle(Object.keys(NISBAH)).map(id => ({ id, ar: NISBAH[id].ar, la: NISBAH[id].latin })), kunci: p.nisbah };
  if (jenis === 'naqidh') return { jenis, p, opsi: shuffle(Object.keys(NAQIDH)).map(id => ({ id, ar: NAQIDH[id].ar, la: NAQIDH[id].latin })), kunci: KUNCI_NAQIDH[p.nisbah] };
  // Opsi hanya contoh dari pasangan ini sendiri, supaya tidak ada contoh lain yang kebetulan juga benar.
  const target = acak(Object.keys(TARGET));
  const isi = ['ijtima', 'hanyaA', 'hanyaB'].filter(k => p[k]).map(k => ({ id: k, ar: p[k] }));
  return { jenis, p, target, opsi: [...shuffle(isi), { id: TIDAK_ADA, ar: 'لا يوجد', la: t('Tidak ada') }], kunci: p[target] ? target : TIDAK_ADA };
};

const LatihanNisab = () => {
  const [soal, setSoal] = useState(buatSoalNisab);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ ke: 1, benar: 0, total: 0, runtun: 0 });
  const { jenis, p } = soal;
  const benar = jawab === soal.kunci;
  const lanjut = () => { setSoal(buatSoalNisab()); setJawab(null); setSkor(s => ({ ...s, ke: s.ke + 1 })); };
  const judul = jenis === 'nisbah' ? t('Apa nisbah antara dua kulli ini?')
    : jenis === 'naqidh' ? t('Apa nisbah antara naqidh keduanya?')
    : TARGET[soal.target].tanya(p);
  return (
    <>
      <PapanSkor ke={skor.ke} benar={skor.benar} total={skor.total} runtun={skor.runtun}/>
      <span className="sr-only" data-nisab-skor>{t('Benar {a} dari {b}', { a: skor.benar, b: skor.total })}</span>
      <div className="rounded-2xl bg-white/[0.04] p-4">
        <h2 className="text-base font-semibold text-ink" data-nisab-jenis={jenis}>{judul}</h2>
        <div dir="rtl" lang="ar" className="mt-3 rounded-xl bg-black/25 py-4 text-center text-[2.2rem] leading-tight text-ink" style={AR} data-nisab-soal>
          {jenis === 'naqidh'
            ? <><span style={{ color: C_A }}>لا {p.a}</span> <span className="text-ink-muted">و</span> <span style={{ color: C_B }}>لا {p.b}</span></>
            : <><span style={{ color: C_A }}>{p.a}</span> <span className="text-ink-muted">و</span> <span style={{ color: C_B }}>{p.b}</span></>}
        </div>
        <div className="mt-1 text-center text-[13px]"><Dua p={p}/></div>
        {jenis === 'naqidh' && <p className="mt-1.5 text-center text-[13px] text-ink-muted">{t('Nisbah')} <bdi dir="rtl" lang="ar" style={AR}>{p.a}</bdi> {t('dan')} <bdi dir="rtl" lang="ar" style={AR}>{p.b}</bdi> {t('sendiri:')} {NISBAH[p.nisbah].latin}.</p>}
        <div className={`mt-3 grid gap-2 ${soal.opsi.length > 3 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {soal.opsi.map(o => (
            <button key={o.id} disabled={!!jawab} data-nisab-opsi={o.id}
              onClick={() => { setJawab(o.id); const ok = o.id === soal.kunci; setSkor(s => ({ ...s, benar: s.benar + (ok ? 1 : 0), total: s.total + 1, runtun: ok ? s.runtun + 1 : 0 })); }}
              className={`rounded-2xl px-2 py-3 text-center transition-[background-color,transform] ${nadaPilihan(!!jawab, o.id, soal.kunci, jawab)}`}>
              <div dir="rtl" lang="ar" className="text-lg leading-tight text-ink" style={AR}>{o.ar}</div>
              {o.la && <div className="mt-0.5 text-[12px] text-ink-muted">{o.la}</div>}
              {!o.la && CONTOH_ID[o.ar] && <div className="mt-0.5 text-[12px] text-ink-muted">{CONTOH_ID[o.ar]}</div>}
            </button>
          ))}
        </div>
        {jawab && (
          <div className="mt-4">
            <Umpan benar={benar} dataAttr={{ 'data-nisab-umpan': true }}>
              {jenis === 'nisbah' && (benar ? t('Keduanya memang {x}.', { x: NISBAH[p.nisbah].latin }) : t('Jawabannya {x}.', { x: NISBAH[p.nisbah].latin }))}
              {jenis === 'naqidh' && <>{!benar && <div className="mb-1">{t('Jawabannya {x}.', { x: NAQIDH[soal.kunci].latin })}</div>}{ALASAN_NAQIDH[soal.kunci]}</>}
              {jenis === 'madah' && (soal.kunci === TIDAK_ADA
                ? <>{t('Tidak ada, karena keduanya {x}:', { x: NISBAH[p.nisbah].latin })} {t(NISBAH[p.nisbah].inti).charAt(0).toLowerCase() + t(NISBAH[p.nisbah].inti).slice(1)}</>
                : <>{t('Jawabannya')} <bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{p[soal.kunci]}</bdi>, {t('yaitu')} <bdi dir="rtl" lang="ar" style={AR}>{TARGET[soal.kunci].nama}</bdi>.</>)}
            </Umpan>
            <Penjelasan p={p}/>
            <button onClick={lanjut} className="btn btn-gold w-full mt-3 active:scale-[0.99]" data-nisab-lanjut>{t('Soal berikutnya')}</button>
          </div>
        )}
      </div>
    </>
  );
};

export const NisabArba = () => {
  const [mode, setMode] = useState('jelajah');
  const [pilih, setPilih] = useState(0);

  return (
    <div className="mt-5 space-y-3" data-nisab>
      <div className="flex gap-1.5" role="tablist" aria-label={t("Mode Nisab Arba'")}>
        {[['jelajah', t('Jelajahi contoh')], ['tebak', t('Latihan')]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)} data-nisab-mode={id}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${mode === id ? 'bg-ink text-night-950' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`}>{label}</button>
        ))}
      </div>

      {mode === 'jelajah' ? (
        <div className="rounded-2xl bg-white/[0.04] p-4">
          <h2 className="text-base font-semibold text-ink">{t('Pilih dua kulli')}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5" dir="rtl">
            {PASANGAN.map((p, i) => (
              <button key={i} onClick={() => setPilih(i)} aria-pressed={pilih === i} data-nisab-pasangan
                className={`px-3 py-1 rounded-full text-lg transition-colors ${pilih === i ? 'bg-gold-500 text-black' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`} style={AR}>
                {p.a} و{p.b}
                <span className="block text-[11px] leading-none pb-0.5" style={{ fontFamily: 'inherit' }} dir="ltr">{artiHad(p.a)} · {artiHad(p.b)}</span>
              </button>
            ))}
          </div>
          <Penjelasan p={PASANGAN[pilih]}/>
        </div>
      ) : (
        <LatihanNisab/>
      )}
    </div>
  );
};