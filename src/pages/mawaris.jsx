import React, { useState, useMemo } from 'react';
import { HEIRS, HEIR_BY_ID, hitungWaris, fracText } from '../mawaris-engine.js';
/* Talqeeh — Majelis Waris: belajar mawaris lewat karakter, bukan diagram.
   Susun keluarga yang ditinggalkan → terlihat siapa yang mahjub, siapa mendapat berapa, dan kenapa.
   Semua hitungan dari mesin rumus (src/mawaris-engine.js, mazhab Syafi'i), bukan AI.
   Dua mode: Jelajah (hasil langsung terlihat) dan Tebak dulu (jawab dulu, baru dibuka). */

const GROUP_COLORS = {
  'Pasangan':  { robe: '#c9a86a', dark: '#8a6d33', chip: 'border-gold-500/40 bg-gold-500/10', bar: '#c9a86a' },
  'Keturunan': { robe: '#34d399', dark: '#0f766e', chip: 'border-emerald-500/40 bg-emerald-500/10', bar: '#34d399' },
  'Orang tua': { robe: '#60a5fa', dark: '#1d4ed8', chip: 'border-sky-400/40 bg-sky-400/10', bar: '#60a5fa' },
  'Saudara':   { robe: '#a78bfa', dark: '#6d28d9', chip: 'border-violet-400/40 bg-violet-400/10', bar: '#a78bfa' },
  'Kerabat':   { robe: '#94a3b8', dark: '#475569', chip: 'border-slate-400/40 bg-slate-400/10', bar: '#94a3b8' },
};
const ELDERS = ['father', 'grandfather', 'mother', 'grandmotherM', 'grandmotherP', 'fullUncle', 'patUncle'];
const YOUNG = ['son', 'daughter', 'sonSon', 'sonDaughter', 'fullNephew', 'patNephew', 'fullCousin', 'patCousin'];

/* Karakter pixel 12×16, segaya dengan Arena Imtihan: laki-laki bertarbusy, perempuan berhijab, sesepuh berjanggut putih. */
const PixelHeir = ({ id, size = 56, dim = false }) => {
  const h = HEIR_BY_ID[id];
  const col = GROUP_COLORS[h.group];
  const elder = ELDERS.includes(id), young = YOUNG.includes(id);
  const skin = '#e8b98a', eye = '#1f2937';
  const px = (x, y, w, hh, fill, key) => <rect key={key} x={x} y={y} width={w} height={hh} fill={fill}/>;
  const parts = [];
  // badan + lengan + kaki
  parts.push(px(2, 8, 8, 6, col.robe, 'body'), px(1, 9, 1, 4, col.dark, 'al'), px(10, 9, 1, 4, col.dark, 'ar'));
  parts.push(px(5, 8, 2, 6, col.dark, 'fold'), px(3, 14, 2, 1, '#1f2937', 'fl'), px(7, 14, 2, 1, '#1f2937', 'fr'));
  // kepala
  parts.push(px(3, 3, 6, 5, skin, 'head'), px(4, 5, 1, 1, eye, 'el'), px(7, 5, 1, 1, eye, 'er'));
  if (h.gender === 'f') {
    const veil = /^grandmother/.test(id) ? '#e5e7eb' : col.dark;
    parts.push(px(2, 1, 8, 2, veil, 'v1'), px(2, 3, 1, 6, veil, 'v2'), px(9, 3, 1, 6, veil, 'v3'), px(3, 2, 6, 1, veil, 'v4'), px(3, 8, 6, 1, veil, 'v5'));
  } else {
    if (elder) parts.push(px(3, 1, 6, 2, '#f5f5f4', 't1'), px(4, 0, 4, 1, '#b91c1c', 't2'));
    else parts.push(px(3, 1, 6, 2, '#b91c1c', 't1'), px(4, 0, 4, 1, '#b91c1c', 't2'), px(8, 0, 1, 2, '#111827', 't3'));
    if (!young) parts.push(px(3, 7, 6, 1, elder ? '#f5f5f4' : '#3f2d20', 'b1'), px(4, 8, 4, 1, elder ? '#f5f5f4' : '#3f2d20', 'b2'));
  }
  const s = young ? size * 0.84 : size;
  return (
    <svg viewBox="0 0 12 16" width={s * 0.75} height={s} shapeRendering="crispEdges" aria-hidden="true"
      style={{ imageRendering: 'pixelated', filter: dim ? 'grayscale(1)' : 'none', opacity: dim ? 0.4 : 1, transition: 'opacity .3s, filter .3s' }}>
      {parts}
    </svg>
  );
};

const PixelGrave = () => (
  <svg viewBox="0 0 16 14" width="64" height="56" shapeRendering="crispEdges" aria-hidden="true" style={{ imageRendering: 'pixelated' }}>
    <rect x="1" y="11" width="14" height="2" fill="#3f3a2d"/><rect x="2" y="9" width="12" height="2" fill="#57503c"/>
    <rect x="6" y="2" width="4" height="8" fill="#d6d3d1"/><rect x="7" y="1" width="2" height="1" fill="#d6d3d1"/>
    <rect x="7" y="4" width="2" height="1" fill="#78716c"/><rect x="7" y="6" width="2" height="1" fill="#78716c"/>
  </svg>
);

const PRESETS = [
  { name: 'Suami, anak laki-laki, anak perempuan', deceased: 'f', heirs: { husband: 1, son: 1, daughter: 1 } },
  { name: 'Umariyyatain', deceased: 'f', heirs: { husband: 1, mother: 1, father: 1 } },
  { name: 'Minbariyyah (\'aul)', deceased: 'm', heirs: { wife: 1, daughter: 2, father: 1, mother: 1 } },
  { name: 'Mubahalah (\'aul)', deceased: 'f', heirs: { husband: 1, mother: 1, fullSister: 1 } },
  { name: 'Musytarakah', deceased: 'f', heirs: { husband: 1, mother: 1, matBrother: 2, fullBrother: 2 } },
  { name: 'Saudari jadi \'ashabah', deceased: 'm', heirs: { daughter: 1, sonDaughter: 1, fullSister: 1 } },
  { name: 'Cucu perempuan terhalang', deceased: 'm', heirs: { daughter: 2, sonDaughter: 1, fullBrother: 1 } },
  { name: 'Cucu laki-laki penyelamat', deceased: 'm', heirs: { daughter: 2, sonDaughter: 1, sonSon: 1 } },
  { name: 'Ayah bersama anak perempuan', deceased: 'm', heirs: { wife: 1, father: 1, mother: 1, daughter: 1 } },
  { name: 'Tiga macam saudari', deceased: 'm', heirs: { fullSister: 1, patSister: 1, matSister: 1, fullUncle: 1 } },
  { name: 'Siapa menghalangi siapa', deceased: 'm', heirs: { wife: 1, son: 1, father: 1, grandfather: 1, fullBrother: 1, matBrother: 1, fullUncle: 1 } },
  { name: 'Dua nenek', deceased: 'm', heirs: { grandmotherM: 1, grandmotherP: 1, daughter: 1, patBrother: 1 } },
];

const GUESS_OPTIONS = ['Mahjub', '1/2', '1/4', '1/8', '2/3', '1/3', '1/6', '\'Ashabah', '1/6 + sisa', '1/3 sisa', 'Berbagi 1/3'];
// Jawaban benar untuk satu baris hasil, dalam pilihan di atas.
const answerOf = (row) => row.status === 'mahjub' ? 'Mahjub' : /^'Ashabah/.test(row.shareLabel) ? '\'Ashabah' : row.shareLabel;

const rupiah = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');

const MawarisPage = () => {
  const [deceased, setDeceased] = useState(PRESETS[0].deceased);
  const [heirs, setHeirs] = useState(PRESETS[0].heirs);
  const [mode, setMode] = useState('jelajah');
  const [estate, setEstate] = useState('');
  const [guesses, setGuesses] = useState({});
  const [checked, setChecked] = useState(false);
  const [openGroup, setOpenGroup] = useState('Keturunan');

  const result = useMemo(() => hitungWaris({ deceased, heirs }), [deceased, heirs]);
  const reveal = mode === 'jelajah' || checked;
  const resetGuess = () => { setGuesses({}); setChecked(false); };

  const setCount = (id, n) => {
    const max = HEIR_BY_ID[id].max;
    setHeirs(prev => ({ ...prev, [id]: Math.max(0, Math.min(max, n)) }));
    resetGuess();
  };
  const load = (p) => { setDeceased(p.deceased); setHeirs(p.heirs); resetGuess(); };
  const switchDeceased = (g) => { setDeceased(g); setHeirs(prev => ({ ...prev, husband: 0, wife: 0 })); resetGuess(); };
  const randomCase = () => {
    const others = PRESETS.filter(p => JSON.stringify(p.heirs) !== JSON.stringify(heirs));
    load(others[Math.floor(Math.random() * others.length)]);
  };

  const rows = result.supported ? result.rows : [];
  const present = HEIRS.filter(h => (heirs[h.id] || 0) > 0 && !(h.id === 'husband' && deceased === 'm') && !(h.id === 'wife' && deceased === 'f'));
  const rowOf = (id) => rows.find(r => r.id === id);
  const estateNum = Number(String(estate).replace(/\D/g, '')) || 0;
  const score = checked ? rows.filter(r => guesses[r.id] === answerOf(r)).length : 0;
  const allGuessed = rows.length > 0 && rows.every(r => guesses[r.id]);
  const groups = [...new Set(HEIRS.map(h => h.group))];

  return (
    <div className="min-h-screen pb-24">
      <div className="container-x pt-8 md:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-gold-400 mb-2">Majelis Waris · Mazhab Syafi'i</div>
            <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">Belajar mawaris,<br className="md:hidden"/> lihat orangnya.</h1>
            <p className="text-sm md:text-base text-ink-muted mt-3 max-w-2xl leading-relaxed">
              Susun keluarga yang ditinggalkan. Kamu langsung melihat siapa yang terhalang, siapa mendapat berapa, dan alasannya.
            </p>
          </div>
          <div className="flex rounded-xl border border-white/10 p-1 bg-black/20" role="tablist" aria-label="Mode belajar">
            {[['jelajah', 'Jelajah'], ['tebak', 'Tebak dulu']].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={mode === id} onClick={() => { setMode(id); resetGuess(); }}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${mode === id ? 'bg-gold-500 text-black' : 'text-ink-muted hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Contoh kasus */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {mode === 'tebak'
            ? <button onClick={randomCase} className="btn btn-ghost px-4 py-2 text-sm flex-shrink-0"><Icon name="refresh" className="w-4 h-4"/> Kasus acak</button>
            : PRESETS.map(p => (
              <button key={p.name} onClick={() => load(p)}
                className={`px-3.5 py-2 rounded-full border text-xs md:text-sm whitespace-nowrap flex-shrink-0 transition-colors ${JSON.stringify(p.heirs) === JSON.stringify(heirs) && p.deceased === deceased ? 'border-gold-500/60 bg-gold-500/15 text-ink' : 'border-white/10 text-ink-muted hover:text-ink hover:border-white/25'}`}>
                {p.name}
              </button>
            ))}
        </div>

        <div className="mt-4 grid lg:grid-cols-[1.25fr_1fr] gap-5 items-start">
          {/* ── Panggung ── */}
          <div className="min-w-0">
            <div className="relative rounded-3xl border border-white/10 overflow-hidden"
              style={{ background: 'linear-gradient(180deg, #0c1a16 0%, #10261f 60%, #1a2a1c 100%)' }}>
              <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none"
                style={{ backgroundImage: 'linear-gradient(rgba(201,168,106,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(201,168,106,0.12) 1px, transparent 1px)', backgroundSize: '24px 16px' }}/>
              <div className="relative p-4 md:p-6">
                <div className="flex flex-col items-center">
                  <PixelGrave/>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#d9cfb8]">
                    <span>Yang wafat:</span>
                    {[['m', 'Laki-laki'], ['f', 'Perempuan']].map(([g, label]) => (
                      <button key={g} onClick={() => switchDeceased(g)} aria-pressed={deceased === g}
                        className={`px-2.5 py-1 rounded-md border ${deceased === g ? 'border-gold-500/70 bg-gold-500/20 text-white' : 'border-white/15 text-[#b9c7bd] hover:text-white'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {present.length === 0 ? (
                  <p className="text-center text-sm text-[#b9c7bd] py-10">Belum ada ahli waris. Tambahkan dari daftar di bawah.</p>
                ) : (
                  <div className="mt-5 grid grid-cols-3 sm:grid-cols-4 gap-x-2 gap-y-5">
                    {present.map(h => {
                      const row = rowOf(h.id);
                      const mahjub = reveal && row?.status === 'mahjub';
                      const guess = guesses[h.id];
                      const right = checked && row && guess === answerOf(row);
                      return (
                        <div key={h.id} className="flex flex-col items-center text-center">
                          <div className={`min-h-[26px] mb-1 px-2 py-0.5 rounded-md text-[11px] font-bold leading-tight ${!reveal || !row ? 'text-[#b9c7bd] border border-dashed border-white/20' : mahjub ? 'bg-rose-600/90 text-white' : row.status === 'habis' ? 'bg-white/15 text-white' : 'bg-gold-500 text-black'}`}>
                            {!result.supported ? '?' : reveal && row ? row.shareLabel : (guess || '?')}
                          </div>
                          <div className="relative">
                            <PixelHeir id={h.id} dim={mahjub}/>
                            {heirs[h.id] > 1 && <span className="absolute -top-1 -right-3 px-1.5 rounded-full bg-white text-black text-[10px] font-bold">×{heirs[h.id]}</span>}
                            {checked && row && <span className={`absolute -bottom-1 -right-3 w-5 h-5 rounded-full grid place-items-center text-[11px] font-bold ${right ? 'bg-emerald-500 text-black' : 'bg-rose-600 text-white'}`}>{right ? '✓' : '✕'}</span>}
                          </div>
                          <div className="mt-1 text-[11px] leading-tight text-[#e9e2d0]">{h.label.replace(/ \(.*\)/, '')}</div>
                          {mahjub && <div className="text-[10px] leading-tight text-rose-300">oleh {HEIR_BY_ID[row.blockedBy].label.replace(/ \(.*\)/, '').toLowerCase()}</div>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* ── Pilih ahli waris ── */}
            <div className="mt-4 card-glass-strong p-4 md:p-5">
              <div className="text-sm font-semibold text-ink">Siapa saja yang ditinggalkan?</div>
              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                {groups.map(g => {
                  const n = HEIRS.filter(h => h.group === g).reduce((s, h) => s + (present.some(p => p.id === h.id) ? heirs[h.id] : 0), 0);
                  return (
                    <button key={g} onClick={() => setOpenGroup(g)} aria-pressed={openGroup === g}
                      className={`px-3 py-1.5 rounded-lg border text-xs whitespace-nowrap flex-shrink-0 ${openGroup === g ? GROUP_COLORS[g].chip + ' text-ink' : 'border-white/10 text-ink-muted hover:text-ink'}`}>
                      {g}{n > 0 && <span className="ml-1.5 font-bold">{n}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid sm:grid-cols-2 gap-2">
                {HEIRS.filter(h => h.group === openGroup).map(h => {
                  const off = (h.id === 'husband' && deceased === 'm') || (h.id === 'wife' && deceased === 'f');
                  const n = off ? 0 : (heirs[h.id] || 0);
                  return (
                    <div key={h.id} className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 ${n ? GROUP_COLORS[h.group].chip : 'border-white/10'} ${off ? 'opacity-40' : ''}`}>
                      <PixelHeir id={h.id} size={36}/>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs md:text-sm text-ink leading-tight">{h.label}</div>
                        <div className="text-[11px] text-ink-soft" dir="rtl" lang="ar" style={{ textAlign: 'left' }}>{h.ar}</div>
                      </div>
                      {off ? <span className="text-[10px] text-ink-soft">{deceased === 'm' ? 'mayit laki-laki' : 'mayit perempuan'}</span> : (
                        <div className="flex items-center gap-1">
                          <button onClick={() => setCount(h.id, n - 1)} disabled={n === 0} aria-label={`Kurangi ${h.label}`}
                            className="w-8 h-8 rounded-lg border border-white/15 text-ink disabled:opacity-30 hover:bg-white/10">−</button>
                          <span className="w-5 text-center text-sm font-semibold text-ink">{n}</span>
                          <button onClick={() => setCount(h.id, n + 1)} disabled={n >= h.max} aria-label={`Tambah ${h.label}`}
                            className="w-8 h-8 rounded-lg border border-white/15 text-ink disabled:opacity-30 hover:bg-white/10">+</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {present.length > 0 && <button onClick={() => { setHeirs({}); resetGuess(); }} className="mt-3 text-xs text-ink-muted hover:text-ink underline underline-offset-2">Kosongkan semua</button>}
            </div>
          </div>

          {/* ── Hasil / Tebakan ── */}
          <div className="card-glass-strong p-4 md:p-6 lg:sticky lg:top-24 min-w-0">
            {!result.supported ? (
              <div>
                <div className="text-sm font-semibold text-ink">Kasus ini belum bisa dihitung di sini</div>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">{result.reason}</p>
              </div>
            ) : rows.length === 0 ? (
              <p className="text-sm text-ink-muted">Hasil pembagian muncul di sini setelah ada ahli waris.</p>
            ) : mode === 'tebak' && !checked ? (
              <div>
                <div className="text-sm font-semibold text-ink">Tebak dulu bagiannya</div>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">Pilih bagian tiap ahli waris, baru periksa. Berpikir dulu membuat hafalanmu lebih melekat.</p>
                <div className="mt-4 space-y-3">
                  {rows.map(r => (
                    <div key={r.id}>
                      <div className="text-xs text-ink mb-1.5">{HEIR_BY_ID[r.id].label}{r.count > 1 ? ` ×${r.count}` : ''}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {GUESS_OPTIONS.map(o => (
                          <button key={o} onClick={() => setGuesses(g => ({ ...g, [r.id]: o }))} aria-pressed={guesses[r.id] === o}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${guesses[r.id] === o ? 'border-gold-500 bg-gold-500 text-black font-semibold' : 'border-white/12 text-ink-muted hover:text-ink hover:border-white/30'}`}>
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <button onClick={() => setChecked(true)} disabled={!allGuessed} className="btn btn-primary w-full px-5 py-3 text-sm mt-5 disabled:opacity-50">
                  {allGuessed ? 'Periksa jawaban' : 'Jawab semua dulu'}
                </button>
              </div>
            ) : (
              <div>
                {checked && (
                  <div className={`mb-4 rounded-xl border px-4 py-3 ${score === rows.length ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-gold-500/35 bg-gold-500/10'}`}>
                    <div className="text-sm font-semibold text-ink">Benar {score} dari {rows.length}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button onClick={resetGuess} className="btn btn-ghost px-3.5 py-1.5 text-xs">Coba lagi</button>
                      <button onClick={randomCase} className="btn btn-primary px-3.5 py-1.5 text-xs">Kasus berikutnya</button>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink">Asal masalah {result.aul ? result.aul.from : result.ashl}</span>
                  {result.aul && <span className="px-2 py-0.5 rounded-md bg-rose-600/20 border border-rose-500/40 text-xs text-ink">'Aul menjadi {result.aul.to}</span>}
                  {result.radd && <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-xs text-ink">Radd</span>}
                  {result.specialCase && <span className="px-2 py-0.5 rounded-md bg-gold-500/15 border border-gold-500/40 text-xs text-ink">{result.specialCase === 'umariyyatain' ? 'Umariyyatain' : 'Musytarakah'}</span>}
                </div>

                {/* Batang pembagian harta */}
                <div className="mt-3 flex h-5 rounded-md overflow-hidden border border-white/10" role="img" aria-label="Perbandingan bagian tiap ahli waris">
                  {rows.filter(r => r.total.n > 0).map(r => (
                    <div key={r.id} title={`${HEIR_BY_ID[r.id].label}: ${fracText(r.total)}`}
                      style={{ width: `${(r.total.n / r.total.d) * 100}%`, background: GROUP_COLORS[HEIR_BY_ID[r.id].group].bar, borderRight: '1px solid rgba(0,0,0,0.45)' }}/>
                  ))}
                  {result.baitulMal.n > 0 && <div style={{ width: `${(result.baitulMal.n / result.baitulMal.d) * 100}%`, background: 'repeating-linear-gradient(45deg,#3f3f46,#3f3f46 4px,#52525b 4px,#52525b 8px)' }}/>}
                </div>

                <div className="mt-4 space-y-2.5">
                  {rows.map(r => {
                    const h = HEIR_BY_ID[r.id];
                    const wrong = checked && guesses[r.id] !== answerOf(r);
                    return (
                      <div key={r.id} className={`rounded-xl border px-3 py-2.5 ${r.status === 'mahjub' ? 'border-rose-600/30 bg-rose-600/5' : 'border-white/10'}`}>
                        <div className="flex items-start gap-2.5">
                          <PixelHeir id={r.id} size={34} dim={r.status === 'mahjub'}/>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                              <div className="text-sm font-semibold text-ink">{h.label}{r.count > 1 ? ` ×${r.count}` : ''}</div>
                              <div className={`text-sm font-bold ${r.status === 'mahjub' ? 'text-rose-400' : 'text-gold-300'}`}>{r.shareLabel}</div>
                            </div>
                            <div className="text-xs text-ink-muted mt-0.5 leading-relaxed">{r.reason}</div>
                            {r.total.n > 0 && (
                              <div className="text-xs text-ink mt-1">
                                {r.siham * r.count} dari {result.base} saham ({fracText(r.total)})
                                {r.count > 1 && <span className="text-ink-muted">, tiap orang {r.siham} saham</span>}
                                {estateNum > 0 && <span className="text-emerald-300 font-semibold"> · {rupiah((estateNum * r.each.n) / r.each.d)}{r.count > 1 ? ' per orang' : ''}</span>}
                              </div>
                            )}
                            {wrong && <div className="text-xs text-rose-300 mt-1">Jawabanmu: {guesses[r.id]}</div>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {result.baitulMal.n > 0 && (
                    <div className="rounded-xl border border-white/10 px-3 py-2.5 text-xs text-ink-muted">
                      Sisa {fracText(result.baitulMal)} harta{estateNum > 0 ? ` (${rupiah((estateNum * result.baitulMal.n) / result.baitulMal.d)})` : ''} tidak terbagi kepada ahli waris di atas.
                    </div>
                  )}
                </div>

                {result.notes.map((n, i) => (
                  <p key={i} className="mt-3 text-xs text-ink-muted leading-relaxed border-l-2 border-gold-500/50 pl-3">{n}</p>
                ))}

                <label className="block mt-5">
                  <span className="text-xs text-ink-muted">Harta yang dibagi (opsional, setelah utang dan wasiat)</span>
                  <input value={estate} onChange={(e) => setEstate(e.target.value.replace(/[^\d.]/g, ''))} inputMode="numeric" placeholder="mis. 240000000"
                    className="mt-1 w-full rounded-lg border border-white/12 bg-black/20 px-3 py-2 text-sm text-ink placeholder:text-ink-soft"/>
                </label>
              </div>
            )}
          </div>
        </div>

        <p className="mt-8 text-xs text-ink-soft leading-relaxed max-w-3xl">
          Alat belajar, bukan fatwa. Hitungan mengikuti mazhab Syafi'i dan dibuat dengan rumus pasti, bukan AI. Belum mencakup kakek bersama saudara,
          munasakhat, khuntsa, mafqud, dan dzawil arham. Untuk pembagian waris yang sebenarnya, rujuk ulama atau lembaga yang berwenang.
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { MawarisPage });
