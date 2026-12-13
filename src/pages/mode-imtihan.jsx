/* Talqeeh — Mode Imtihan (/mode-imtihan). Pengguna memasukkan jadwal imtihannya (foto/scan/teks dibaca AI, atau isi manual),
   memilih lama persiapan (1 bulan / 2 minggu / 1 minggu), lalu Talqeeh menyusun rencana harian per mata kuliah
   (src/imtihan-plan.js, tanpa AI): peta prioritas → pahami → hafalkan → uji → simulasi → muraja'ah akhir H-1.
   Tiap tugas membuka fitur yang pas (Pola Soal, talkhis, flashcard, kuis, simulasi tahriri/syafawi).
   Disimpan di profil (ikut tersinkron antar perangkat) dan di perangkat. Kartu ringkas tampil di Beranda (ImtihanModeCard). */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { guaranteeStatus, GUARANTEE } from '../offer-value.js';
import { currentTerm, tahunOptions, cleanSlot, slotComplete, facultiesFor, majorsFor, slotLabel, examsSig, FASHL, GENDERS, LEVELS } from '../jadwal-lib.js';
import { MODES, buildPlan, readiness, doneCounts, overdue, cleanExams, daysBetween, validDate, isTaskFree } from '../imtihan-plan.js';

// Corong Mode Imtihan (admin → analitik): view, schedule, plan, import, share, task, paywall, buy_click.
const track = (d) => window.logFunnel?.('imtihan', d);
// Masuk dengan Google lalu kembali ke halaman ini (postLoginPath di app.jsx membaca talqeeh_return_to).
const loginFirst = () => {
  try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/mode-imtihan', at: Date.now() })); } catch {}
  window.dispatchEvent(new CustomEvent('talqeeh:open-login'));
};
const useAccess = () => {
  const auth = window.useAuth ? window.useAuth() : {};
  const session = auth?.session || null;
  return { loggedIn: !!session, free: !session || session.tier === 'free' };
};

const LS_KEY = 'talqeeh_imtihan_mode';
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmt = (iso, opt = { weekday: 'short', day: 'numeric', month: 'short' }) => { try { return new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', opt); } catch { return iso; } };
const KINDS = [['tahriri', 'Tahriri'], ['syafawi', 'Syafawi'], ['keduanya', 'Keduanya']];
// Warna & ikon tiap jenis tugas (dipakai di kartu tugas, legenda, dan titik kalender).
const STEP_STYLE = {
  peta:     { icon: 'chart',    color: '#a78bfa', label: 'Peta prioritas' },
  pahami:   { icon: 'bookOpen', color: '#60a5fa', label: 'Pahami' },
  hafal:    { icon: 'layers',   color: '#e8c46a', label: 'Hafalkan' },
  uji:      { icon: 'target',   color: '#f472b6', label: 'Uji diri' },
  simulasi: { icon: 'pen',      color: '#34d399', label: 'Simulasi' },
  murajaah: { icon: 'refresh',  color: '#fb7185', label: "Muraja'ah H-1" },
  ringan:   { icon: 'refresh',  color: '#94a3b8', label: "Muraja'ah ringan" },
};
const stepStyle = (k) => STEP_STYLE[k] || STEP_STYLE.pahami;
const KIND_CHIP = { tahriri: ['Tahriri', '#e8c46a'], syafawi: ['Syafawi', '#60a5fa'], keduanya: ['Tahriri + Syafawi', '#34d399'] };
const GOLD = 'linear-gradient(135deg, rgba(201,168,106,0.16), rgba(16,185,129,0.07) 60%, rgba(11,14,12,0))';
const inputCls = 'w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-ink';

export const readImtihanMode = () => {
  let local = null, prof = null;
  try { local = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch {}
  try { prof = window.getProfile?.()?.imtihanMode || null; } catch {}
  if (!local) return prof; if (!prof) return local;
  return String(prof.updatedAt || '') > String(local.updatedAt || '') ? prof : local;
};
const writeImtihanMode = (m) => {
  const v = m ? { ...m, updatedAt: new Date().toISOString() } : null;
  try { v ? localStorage.setItem(LS_KEY, JSON.stringify(v)) : localStorage.removeItem(LS_KEY); } catch {}
  try { const p = window.getProfile?.(); if (p) window.saveProfile?.({ ...p, imtihanMode: v }); } catch {}
  window.dispatchEvent(new Event('talqeeh:imtihan-mode'));
  return v;
};
const useImtihanMode = () => {
  const [m, setM] = useState(readImtihanMode);
  useEffect(() => {
    const on = () => setM(readImtihanMode());
    window.addEventListener('talqeeh:imtihan-mode', on); window.addEventListener('storage', on);
    return () => { window.removeEventListener('talqeeh:imtihan-mode', on); window.removeEventListener('storage', on); };
  }, []);
  return [m, (v) => setM(writeImtihanMode(v))];
};

// Membuka fitur yang pas untuk satu tugas.
export const openImtihanTask = (t, exam) => {
  const set = exam?.setId, open = (step, sub) => window.openSetTab?.(set, step, sub);
  if (exam?.bankMaddah) { try { localStorage.setItem('talqeeh_pola_maddah', exam.bankMaddah); } catch {} }
  const noSet = (path) => { window.navigate?.(path); };
  switch (t.step) {
    case 'peta': return set ? open('uji', 'pola') : noSet('/pola-soal');
    case 'pahami': return set ? open('pahami', 'talkhis') : noSet('/ai-partner');
    case 'hafal': case 'ringan': return set ? open('hafalkan', 'cards') : noSet('/ai-partner');
    case 'uji': return set ? open('uji', 'quiz') : noSet('/ai-partner');
    case 'simulasi': return t.kind === 'syafawi' ? noSet('/syafawi') : noSet('/tahriri');
    case 'murajaah': return set ? open('uji', 'pola') : noSet('/pola-soal');
    default: return noSet('/ai-partner');
  }
};

/* ── potongan tampilan ── */
const Ring = ({ pct, size = 64, stroke = 6, color = '#3ecf8e', children }) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke}/>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(100, pct)) / 100)} style={{ transition: 'stroke-dashoffset .6s ease' }}/>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
};
const DateBadge = ({ iso, tone = '#e8c46a' }) => {
  const ok = validDate(iso);
  return (
    <div className="w-14 shrink-0 rounded-xl border text-center py-1.5" style={{ borderColor: ok ? `${tone}66` : 'rgba(251,191,36,0.5)', background: ok ? `${tone}14` : 'rgba(251,191,36,0.08)' }}>
      {ok ? <>
        <div className="text-[10px] uppercase tracking-wider" style={{ color: tone }}>{fmt(iso, { month: 'short' })}</div>
        <div className="text-xl font-bold text-ink leading-none tabular-nums">{Number(iso.slice(8))}</div>
        <div className="text-[10px] text-ink-soft mt-0.5">{fmt(iso, { weekday: 'short' })}</div>
      </> : <div className="text-[11px] text-amber-200 leading-tight py-1.5">isi<br/>tanggal</div>}
    </div>
  );
};
const KindChip = ({ kind }) => {
  const [l, c] = KIND_CHIP[kind] || KIND_CHIP.tahriri;
  return <span className="text-[10.5px] font-semibold rounded-full px-2 py-0.5 border" style={{ color: c, borderColor: `${c}55`, background: `${c}14` }}>{l}</span>;
};
const StepTrail = ({ at }) => (
  <div className="flex items-center gap-2 text-[12px]" data-im-steps>
    {['Jadwal', 'Persiapan', 'Rencana'].map((l, i) => (
      <React.Fragment key={l}>
        {i > 0 && <span className="w-5 h-px bg-white/15"/>}
        <span className={`inline-flex items-center gap-1.5 ${i <= at ? 'text-gold-200' : 'text-ink-soft'}`}>
          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${i < at ? 'bg-emerald-500 text-[#06140d]' : i === at ? 'bg-gold-500/25 border border-gold-400/60' : 'border border-white/15'}`}>{i < at ? '✓' : i + 1}</span>{l}
        </span>
      </React.Fragment>
    ))}
  </div>
);
const SectionTitle = ({ n, children, sub }) => (
  <div className="mt-9 mb-3.5">
    <div className="flex items-center gap-2.5">
      {n && <span className="w-7 h-7 rounded-lg bg-gold-500/15 border border-gold-500/35 text-gold-200 text-sm font-bold flex items-center justify-center">{n}</span>}
      <h2 className="font-display text-xl md:text-2xl font-semibold text-ink">{children}</h2>
    </div>
    {sub && <p className="text-[13px] text-ink-muted mt-1.5">{sub}</p>}
  </div>
);

/* ── Langkah 1: jadwal ── */
const ScheduleEditor = ({ exams, setExams, sets, bankList, onPhoto }) => {
  const toast = window.useToast ? window.useToast() : { push: () => {} };
  const [busy, setBusy] = useState(false);
  const [since, setSince] = useState(0);
  const [paste, setPaste] = useState(null);   // null = tertutup
  const [openRow, setOpenRow] = useState(null);
  const fileRef = useRef(null);
  const upd = (i, patch) => setExams(xs => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const add = () => { setExams(xs => [...xs, { id: `e${Date.now().toString(36)}`, maddah: '', date: '', kind: 'tahriri', setId: '', bankMaddah: '' }]); setOpenRow(exams.length); };
  const autoLink = (list) => list.map(e => {
    const low = e.maddah.toLowerCase();
    const bank = e.bankMaddah || bankList.find(b => b.maddah.toLowerCase() === low || low.includes(b.maddah.toLowerCase()) || b.maddah.toLowerCase().includes(low))?.maddah || '';
    const set = e.setId || (sets || []).find(s => s.title?.toLowerCase().includes(low))?.id || '';
    return { ...e, bankMaddah: bank, setId: set };
  });
  const { loggedIn } = useAccess();
  const parse = async (payload) => {
    if (!loggedIn) { toast.push('Masuk dengan Google dulu (gratis) supaya AI bisa membaca jadwalmu. Isi manual tetap bisa tanpa masuk.'); loginFirst(); return; }
    setBusy(true); setSince(Date.now());
    const d = await window.aiCall('imtihan-parse', { ...payload, today: todayIso() });
    setBusy(false);
    if (!d?.ok) { toast.push(d?.error === 'upgrade' ? (d.message || 'Fitur ini butuh token AI.') : (d?.error || 'Jadwal belum terbaca.')); if (d?.error === 'upgrade') window.openAiUpgrade?.('imtihan'); return; }
    const got = autoLink(cleanExams(d.data.exams));
    setExams(xs => [...xs.filter(x => x.maddah.trim()), ...got]);
    setPaste(null);
    toast.push(`${got.length} mata kuliah terbaca. Cek tanggalnya, lalu lanjut.`);
  };
  const onFile = async (f) => {
    if (!f) return;
    if (!loggedIn) { toast.push('Masuk dengan Google dulu (gratis) supaya AI bisa membaca jadwalmu.'); loginFirst(); return; }
    try {
      let img = f;
      if (f.type === 'application/pdf') { const pdf = await window.openPdf(f); img = await window.renderPdfPage(pdf, 1); }
      const small = await window.compressImage(img);
      const b64 = await window.fileToBase64(small), mime = small.type || 'image/jpeg';
      onPhoto?.({ base64: b64, mime });   // foto asli ikut disimpan ke pustaka jadwal saat rencana disusun
      await parse({ foto_base64: b64, mime_type: mime });
    } catch { toast.push('File jadwal belum bisa dibuka. Coba foto (JPG/PNG) atau isi manual.'); }
  };
  const sorted = exams.map((e, i) => ({ e, i })).sort((a, b) => (a.e.date || '9').localeCompare(b.e.date || '9'));
  const tiles = [
    { id: 'upload', icon: 'upload', title: 'Foto / PDF jadwal', desc: 'AI membaca jadwal kampus, termasuk tulisan Arab & tanggal Hijriah.', on: () => (loggedIn ? fileRef.current?.click() : (toast.push('Masuk dengan Google dulu (gratis) supaya AI bisa membaca jadwalmu.'), loginFirst())), main: true },
    { id: 'paste', icon: 'clipboard', title: 'Tempel teks', desc: 'Dari grup WA angkatan atau situs kampus.', on: () => setPaste('') },
    { id: 'manual', icon: 'pen', title: 'Isi manual', desc: 'Tambah mata kuliah satu per satu.', on: add },
  ];
  return (
    <div data-im-schedule>
      <div className="grid grid-cols-3 gap-2 md:gap-3">
        {tiles.map(t => (
          <button key={t.id} onClick={t.on} disabled={busy} data-im-upload={t.id === 'upload' || undefined} data-im-paste={t.id === 'paste' || undefined} data-im-manual={t.id === 'manual' || undefined}
            className={`group rounded-2xl border p-3 md:p-4 text-left transition hover:-translate-y-0.5 disabled:opacity-50 ${t.main ? 'border-gold-400/50' : 'border-white/12 hover:border-white/25'}`}
            style={{ background: t.main ? 'linear-gradient(160deg, rgba(201,168,106,0.18), rgba(201,168,106,0.04))' : 'rgba(255,255,255,0.03)' }}>
            <span className={`w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center ${t.main ? 'bg-gold-500/25' : 'bg-white/[0.06]'}`}>
              <Icon name={t.icon} className="w-[18px] h-[18px]" style={{ stroke: t.main ? '#f3d98b' : '#cbd5e1' }}/>
            </span>
            <div className="text-[13px] md:text-sm font-semibold text-ink mt-2.5 leading-tight">{t.title}</div>
            <div className="hidden sm:block text-[12px] text-ink-muted mt-1 leading-snug">{t.desc}</div>
          </button>
        ))}
      </div>
      <p className="sm:hidden text-[11.5px] text-ink-soft mt-2">Foto jadwal dari kampus paling cepat: AI membacanya, termasuk tulisan Arab.</p>
      <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }}/>
      {paste !== null && (
        <div className="mt-3 rounded-2xl border border-white/12 bg-white/[0.03] p-3">
          <textarea value={paste} onChange={e => setPaste(e.target.value)} rows={5} placeholder={'Contoh:\nالسبت 10/1 أصول الفقه\nالثلاثاء 13/1 النحو (شفوي)'} className={inputCls} dir="auto" data-im-paste-text/>
          <div className="flex gap-2 mt-2">
            <button onClick={() => parse({ text: paste })} disabled={busy || paste.trim().length < 5} className="btn btn-primary text-sm px-4 py-2" data-im-paste-go>Baca jadwal</button>
            <button onClick={() => setPaste(null)} className="btn btn-ghost text-sm px-4 py-2">Batal</button>
          </div>
        </div>
      )}
      {busy && <div className="mt-4">{window.AiProgress ? <window.AiProgress kind="transcribe" since={since} eta={20} label="AI membaca jadwal imtihanmu…"/> : <p className="text-sm text-ink-muted">Membaca jadwal…</p>}</div>}

      {exams.length > 0 && (
        <div className="mt-5" data-im-rows>
          <div className="flex items-center justify-between mb-2">
            <div className="text-[12px] uppercase tracking-wider text-ink-soft">{exams.length} mata kuliah</div>
            <button onClick={add} className="text-[13px] font-medium text-gold-300 hover:text-gold-200">+ Tambah</button>
          </div>
          <div className="space-y-2">
            {sorted.map(({ e, i }) => {
              const open = openRow === i || !e.maddah.trim() || !validDate(e.date);
              const linked = (sets || []).find(s => s.id === e.setId);
              return (
                <div key={e.id} className={`rounded-2xl border transition ${open ? 'border-gold-500/35 bg-white/[0.04]' : 'border-white/10 bg-white/[0.025]'}`} data-im-row={i}>
                  <div className="flex items-center gap-3 p-3">
                    <DateBadge iso={e.date} tone={(KIND_CHIP[e.kind] || KIND_CHIP.tahriri)[1]}/>
                    <button onClick={() => setOpenRow(open && openRow === i ? null : i)} className="min-w-0 flex-1 text-left">
                      <div className="text-[15px] font-semibold text-ink truncate"><bdi>{e.maddah || <span className="text-ink-soft font-normal">Nama mata kuliah</span>}</bdi></div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <KindChip kind={e.kind}/>
                        {linked ? <span className="text-[10.5px] rounded-full px-2 py-0.5 border border-emerald-400/35 text-emerald-200 bg-emerald-500/10">✓ materi terhubung</span>
                          : <span className="text-[10.5px] rounded-full px-2 py-0.5 border border-white/12 text-ink-soft">belum ada materi</span>}
                        {e.bankMaddah && <span className="text-[10.5px] rounded-full px-2 py-0.5 border border-white/12 text-ink-muted">Bank Soal</span>}
                      </div>
                    </button>
                    <button onClick={() => setExams(xs => xs.filter((_, k) => k !== i))} aria-label="Hapus" className="w-8 h-8 shrink-0 rounded-lg text-ink-soft hover:text-rose-300 hover:bg-rose-500/10">✕</button>
                  </div>
                  {open && (
                    <div className="px-3 pb-3 grid gap-2">
                      <input value={e.maddah} onChange={ev => upd(i, { maddah: ev.target.value })} placeholder="Nama mata kuliah" className={inputCls} dir="auto" data-im-maddah/>
                      <div className="grid grid-cols-2 gap-2">
                        <input type="date" value={e.date} onChange={ev => upd(i, { date: ev.target.value })} className={`${inputCls} ${!validDate(e.date) ? 'border-amber-400/60' : ''}`} data-im-date/>
                        <select value={e.kind} onChange={ev => upd(i, { kind: ev.target.value })} className={inputCls}>
                          {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <select value={e.setId} onChange={ev => upd(i, { setId: ev.target.value })} className={inputCls} data-im-set>
                          <option value="">Materi AI Partner: belum ada</option>
                          {(sets || []).map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                        </select>
                        <select value={e.bankMaddah} onChange={ev => upd(i, { bankMaddah: ev.target.value })} className={inputCls}>
                          <option value="">Bank Soal: tidak dipilih</option>
                          {bankList.map(b => <option key={b.maddah} value={b.maddah}>{b.maddah} ({b.count} soal)</option>)}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11.5px] text-ink-soft leading-relaxed mt-2.5">Ketuk mata kuliah untuk mengubahnya. Hubungkan ke materi AI Partner supaya tiap tugas langsung membuka talkhis, flashcard, dan kuisnya.</p>
        </div>
      )}
    </div>
  );
};

/* ── Langkah 2: lama persiapan ── */
const ModePicker = ({ mode, setMode, firstDate, count }) => {
  const left = firstDate ? daysBetween(todayIso(), firstDate) : null;
  const best = left == null ? null : left >= 30 ? 30 : left >= 14 ? 14 : 7;
  return (
    <div className="grid sm:grid-cols-3 gap-2.5" data-im-modes>
      {[30, 14, 7].map((id, k) => {
        const m = MODES[id], on = mode === id;
        return (
          <button key={id} onClick={() => setMode(id)} aria-pressed={on} data-im-mode={id}
            className={`relative text-left rounded-2xl border p-4 transition ${on ? 'border-gold-400/70 shadow-[0_0_0_1px_rgba(232,196,106,0.25)]' : 'border-white/12 hover:border-white/25'}`}
            style={{ background: on ? 'linear-gradient(160deg, rgba(201,168,106,0.16), rgba(201,168,106,0.03))' : 'rgba(255,255,255,0.025)' }}>
            {best === id && <span className="absolute -top-2.5 right-3 text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5 bg-emerald-500 text-[#06140d]">Pas untukmu</span>}
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.18em]" style={{ color: on ? '#f3d98b' : '#9ca3af' }}>{m.name}</span>
              <span className="flex gap-0.5" aria-hidden>{[0, 1, 2].map(j => <span key={j} className="w-1.5 h-3.5 rounded-sm" style={{ background: j <= k ? (on ? '#e8c46a' : 'rgba(232,196,106,0.45)') : 'rgba(255,255,255,0.1)' }}/>)}</span>
            </div>
            <div className="font-display text-2xl font-semibold text-ink mt-1">{m.label}</div>
            <div className="text-[12.5px] text-ink-muted mt-1 leading-relaxed">{m.desc}</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 text-[11.5px] text-ink-soft">
              <span>≈{m.sessions} sesi / mata kuliah</span><span>{m.perDay} sesi / hari</span>
              {count > 0 && <span>±{Math.round((m.sessions * count) / m.perDay)} hari belajar</span>}
            </div>
            {left != null && left < id && <div className="text-[11.5px] text-amber-200 mt-2 leading-snug">Imtihan pertama tinggal {left} hari: dimulai hari ini dan dipadatkan.</div>}
          </button>
        );
      })}
    </div>
  );
};

/* ── Rencana berjalan ── */
const TaskRow = ({ t, exam, done, onToggle, onStart, locked = false, compact = false }) => {
  const st = stepStyle(t.step);
  const needSet = !exam?.setId && ['pahami', 'hafal', 'uji', 'ringan'].includes(t.step);
  return (
    <div className={`relative overflow-hidden rounded-2xl border flex items-start gap-3 ${compact ? 'p-3' : 'p-3.5 md:p-4'} transition ${done ? 'border-emerald-500/25 bg-emerald-500/[0.05]' : 'border-white/10 bg-white/[0.035]'}`} data-im-task={t.id}>
      <span className="absolute left-0 top-0 bottom-0 w-1" style={{ background: done ? '#34d39988' : st.color }}/>
      <span className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ml-1" style={{ background: `${st.color}1f` }}>
        <Icon name={st.icon} className="w-[18px] h-[18px]" style={{ stroke: st.color }}/>
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: st.color }}>{t.title} · ±{t.minutes} mnt</div>
        <div className={`text-[15px] font-semibold leading-snug mt-0.5 text-left ${done ? 'text-ink-muted line-through' : 'text-ink'}`}><bdi>{t.maddah}</bdi></div>
        {!compact && !done && <p className="text-[12.5px] text-ink-muted leading-relaxed mt-1">{t.desc}</p>}
        {!done && (
          locked ? (
            <button onClick={() => onStart(t, exam)} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold rounded-lg px-3 py-1.5 bg-gold-500/15 text-gold-200 hover:bg-gold-500/25 border border-gold-500/30" data-im-go data-im-locked>
              <Icon name="crown" className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/> Buka dengan Paket Imtihan
            </button>
          ) : (
            <button onClick={() => onStart(t, exam)} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold rounded-lg px-3 py-1.5 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25" data-im-go>
              {needSet ? 'Unggah materinya' : 'Mulai'} <Icon name="arrowRight" className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/>
            </button>
          )
        )}
      </div>
      <button onClick={onToggle} aria-label={done ? 'Tandai belum' : 'Tandai selesai'} aria-pressed={done} data-im-check
        className={`w-7 h-7 shrink-0 rounded-full border-2 flex items-center justify-center transition ${done ? 'bg-emerald-500 border-emerald-400' : 'border-white/25 hover:border-emerald-300'}`}>
        {done && <Icon name="check" className="w-4 h-4" style={{ stroke: '#06140d' }}/>}
      </button>
    </div>
  );
};

/* Kunci Paket Imtihan: muncul saat akun gratis membuka tugas yang alat AI-nya berbayar. Menyebut maddah & H-nya. */
const Paywall = ({ info, onClose }) => {
  if (!info) return null;
  const { t, next, total, today } = info;
  const days = next ? daysBetween(today, next.date) : null;
  return (
    <div className="fixed inset-0 z-[140] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4" onClick={onClose} data-im-paywall>
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-gold-500/35 p-6 pb-[max(24px,env(safe-area-inset-bottom))]" style={{ background: 'linear-gradient(160deg, #1a170f, #0d100e)' }} onClick={e => e.stopPropagation()}>
        <div className="w-12 h-12 rounded-2xl bg-gold-500/20 border border-gold-400/40 flex items-center justify-center"><Icon name="crown" className="w-6 h-6" style={{ stroke: '#f3d98b' }}/></div>
        <h3 className="font-display text-2xl font-semibold text-ink mt-4 leading-tight">{days != null ? <>Imtihan <bdi>{next.maddah}</bdi> {days === 0 ? 'hari ini' : `${days} hari lagi`}</> : 'Buka semua tugasmu'}</h3>
        <p className="text-[14px] text-ink-muted mt-2 leading-relaxed">Rencanamu punya <b className="text-ink">{total} tugas</b> sampai hari H. Tugas "<bdi>{t.maddah}</bdi> · {t.title}" memakai alat AI Talqeeh. Dengan Paket Imtihan semua tugas langsung bisa dikerjakan:</p>
        <ul className="mt-3 space-y-1.5 text-[13.5px] text-ink">
          {['Talkhis & ringkasan dari diktat/muqarrarmu', 'Flashcard, kuis, dan i\'rab', 'Simulasi tahriri & syafawi yang dinilai seperti duktur', 'Pola Soal lengkap semua bab'].map(x => <li key={x} className="flex gap-2"><span className="text-emerald-300">✓</span>{x}</li>)}
        </ul>
        <button onClick={() => { track('buy_click'); onClose(); window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'imtihan' } })); }} className="btn btn-primary w-full py-3 mt-5" data-im-buy>Lihat Paket Imtihan</button>
        <button onClick={onClose} className="w-full text-sm text-ink-muted mt-3 py-1">Nanti dulu</button>
        <p className="text-[11.5px] text-ink-soft mt-2 text-center">Rencana, hitung mundur, dan centang tetap gratis.</p>
      </div>
    </div>
  );
};

/* Garansi Siap Imtihan (pembeli Paket Imtihan): kemajuan menuju 80% tugas, lalu tombol klaim ke WA admin setelah
   imtihan terakhir. Admin memeriksa centangan & memberi token lewat Admin → Langganan. */
const GuaranteeCard = ({ m, today }) => {
  const g = guaranteeStatus(m, today);
  if (!g) return null;
  const wa = (() => { try { return (window.getAppSettings?.()?.whatsapp || '').replace(/\D/g, '') || window.DEFAULT_ADMIN_WA || '6281311506025'; } catch { return '6281311506025'; } })();
  const code = (() => { try { return window.getSession?.()?.code || ''; } catch { return ''; } })();
  const msg = `Assalamu'alaikum admin, saya mau klaim Garansi Siap Imtihan.\nKode akun: ${code}\nTugas Mode Imtihan selesai: ${g.pct}%\nImtihan terakhir sudah lewat. Saya merasa belum terbantu karena: `;
  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4" data-im-guarantee>
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>🛡️</span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-ink">Garansi Siap Imtihan</div>
          <p className="text-[12.5px] text-ink-muted leading-snug mt-0.5">
            {g.expired ? `Masa klaim sudah lewat (${g.deadline}).`
              : g.canClaim ? 'Kamu memenuhi syarat. Kalau merasa tidak terbantu, klaim token penggantimu ke admin.'
              : g.ended ? `Tugas yang selesai ${g.pct}% (butuh ${GUARANTEE.minPct}%).`
              : `Selesaikan minimal ${GUARANTEE.minPct}% tugas sebelum imtihan terakhir supaya berhak garansi: token kembali kalau tetap merasa tidak terbantu.`}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-white/[0.08] overflow-hidden relative">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, g.pct)}%`, background: g.met ? '#3ecf8e' : '#e8c46a' }}/>
              <span className="absolute top-0 bottom-0 w-0.5 bg-white/40" style={{ left: `${GUARANTEE.minPct}%` }}/>
            </div>
            <span className="text-[12px] tabular-nums text-ink-muted w-10 text-right">{g.pct}%</span>
          </div>
          {g.canClaim && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary text-sm px-4 py-2 mt-3 inline-flex" data-im-guarantee-claim>Klaim garansi lewat WA</a>}
        </div>
      </div>
    </div>
  );
};

/* Bagikan jadwal ke angkatan: tautan talqeeh.id/jadwal/<KODE> berisi maddah & tanggal (tanpa materi/centangan). */
const ShareCard = ({ m, save, loggedIn }) => {
  const toast = window.useToast ? window.useToast() : { push: () => {} };
  const [title, setTitle] = useState(() => { try { const p = window.getProfile?.() || {}; return m.shareTitle || [p.faculty && p.faculty !== 'umum' ? p.faculty[0].toUpperCase() + p.faculty.slice(1) : '', p.level ? `Tingkat ${p.level}` : ''].filter(Boolean).join(' · '); } catch { return ''; } });
  const [busy, setBusy] = useState(false);
  const link = m.shareCode ? `https://talqeeh.id/jadwal/${m.shareCode}` : '';
  const make = async () => {
    if (!loggedIn) { loginFirst(); return; }
    setBusy(true);
    const r = await (window.authFetch || fetch)('/api/login?action=jadwal-share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, exams: m.exams }) }).then(x => x.json()).catch(() => null);
    setBusy(false);
    if (!r?.ok) { toast.push(r?.error || 'Jadwal belum bisa dibagikan. Coba lagi.'); return; }
    track('share');
    save({ ...m, shareCode: r.code, shareTitle: title });
  };
  const msg = link ? `Jadwal imtihan${title ? ` ${title}` : ''} udah aku masukin ke Talqeeh 📅\nKlik ini, langsung dapet rencana belajar harian tiap maddah sampai hari H (gratis):\n${link}` : '';
  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 md:p-5" data-im-share>
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0"><Icon name="users" className="w-5 h-5" style={{ stroke: '#86efc0' }}/></span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-ink">Bagikan jadwal ke angkatan</div>
          <div className="text-[12.5px] text-ink-muted leading-snug mt-0.5">Jadwal imtihan satu angkatan itu sama. Teman yang buka tautannya langsung dapat rencananya sendiri, tanpa foto ulang.</div>
        </div>
      </div>
      {!link ? (
        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Fakultas · tingkat (opsional)" className={inputCls} data-im-share-title/>
          <button onClick={make} disabled={busy} className="btn btn-primary text-sm px-4 py-2.5 shrink-0" data-im-share-make>{busy ? 'Membuat tautan…' : 'Buat tautan'}</button>
        </div>
      ) : (
        <div className="mt-3">
          <div className="rounded-xl bg-black/30 border border-white/10 px-3 py-2.5 text-sm text-ink font-mono truncate" data-im-share-link>{link.replace('https://', '')}</div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" onClick={() => track('share')} className="btn btn-primary text-sm py-2.5 text-center">Kirim ke WA</a>
            <button onClick={() => { navigator.clipboard?.writeText(msg).then(() => toast.push('Pesan & tautan disalin.')).catch(() => toast.push(link)); }} className="btn btn-ghost text-sm py-2.5">Salin pesan</button>
          </div>
        </div>
      )}
    </div>
  );
};

const PlanView = ({ m, save, onEdit }) => {
  const today = todayIso();
  const access = useAccess();
  const [paywall, setPaywall] = useState(null);
  const done = m.done || {};
  const toggle = (id) => save({ ...m, done: { ...done, [id]: !done[id] } });
  const examById = Object.fromEntries(m.exams.map(e => [e.id, e]));
  const exams = [...m.exams].sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = exams.filter(e => e.date >= today);
  const next = upcoming[0];
  const ready = readiness(m.tasks, done);
  const total = m.tasks.length, doneN = m.tasks.filter(t => done[t.id]).length;
  const pct = Math.round((doneN / Math.max(1, total)) * 100);
  const late = overdue(m.tasks, done, today);
  const byDate = useMemo(() => { const g = {}; for (const t of m.tasks) (g[t.date] ||= []).push(t); return g; }, [m.tasks]);
  // Kalender: 14 hari mulai hari ini (atau mulai rencana kalau belum mulai).
  const from = m.start > today ? m.start : today;
  const strip = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(`${from}T00:00:00`); d.setDate(d.getDate() + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }).filter(d => d <= (exams.at(-1)?.date || d)), [from]);
  const [day, setDay] = useState(from);
  const dayTasks = byDate[day] || [];
  const dayExam = exams.filter(e => e.date === day);
  const replan = () => {
    const p = buildPlan(m.exams, m.mode, today, doneCounts(m.tasks, done));
    const keep = Object.fromEntries(m.tasks.filter(t => done[t.id] && t.date < today).map(t => [t.id, true]));
    save({ ...m, tasks: [...m.tasks.filter(t => done[t.id] && t.date < today), ...p.tasks], done: keep, start: p.start });
  };
  const finished = !upcoming.length;
  const lockedOf = (t) => access.free && !isTaskFree(t, m.start);
  const onStart = (t, exam) => {
    if (!access.loggedIn) { loginFirst(); return; }
    if (lockedOf(t)) { track('paywall'); window.logFunnel?.('paywall', 'imtihan_mode'); setPaywall({ t, next, total, today }); return; }
    track('task'); openImtihanTask(t, exam);
  };
  const todayLeft = (byDate[today] || []).filter(t => !done[t.id]).length;

  if (finished) return (
    <div className="rounded-3xl border border-gold-500/30 p-6 md:p-8 text-center" style={{ background: GOLD }} data-im-plan>
      <div className="text-5xl">🎓</div>
      <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink mt-3">Semua imtihan sudah lewat. Alhamdulillah!</h2>
      <p className="text-sm text-ink-muted mt-2">Kamu menyelesaikan {doneN} dari {total} tugas. Semoga hasilnya mumtaz.</p>
      <button onClick={() => save(null)} className="btn btn-primary px-5 py-2.5 mt-5">Buat jadwal fashl berikutnya</button>
    </div>
  );

  return (
    <div className="space-y-7" data-im-plan>
      {!access.loggedIn && (
        <div className="rounded-2xl border border-gold-500/40 bg-gold-500/[0.08] p-4 flex flex-wrap items-center gap-3" data-im-guest>
          <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-ink">Rencanamu baru tersimpan di perangkat ini</div><div className="text-[12.5px] text-ink-muted">Masuk dengan Google (gratis) supaya tersimpan di akun dan tugasnya bisa langsung dibuka.</div></div>
          <button onClick={loginFirst} className="btn btn-primary text-sm px-4 py-2" data-im-guest-login>Masuk & simpan</button>
        </div>
      )}
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-gold-500/30 p-5 md:p-7" style={{ background: GOLD }}>
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-gold-400/10 blur-2xl" aria-hidden/>
        <div className="relative flex items-center gap-4 md:gap-6">
          <Ring pct={pct} size={96} stroke={8} color="#3ecf8e">
            <div className="text-center leading-none"><div className="text-xl font-bold text-ink tabular-nums">{pct}%</div><div className="text-[9.5px] text-ink-soft mt-1">rencana</div></div>
          </Ring>
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.2em] text-gold-300">{MODES[m.mode]?.name} · {MODES[m.mode]?.label}</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-display text-5xl md:text-6xl font-bold text-ink tabular-nums leading-none" data-im-countdown>H-{daysBetween(today, next.date)}</span>
            </div>
            <div className="text-[13px] text-ink-muted mt-1.5 leading-snug">menuju <b className="text-ink" dir="auto">{next.maddah}</b><br className="sm:hidden"/><span className="hidden sm:inline"> · </span>{fmt(next.date, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          </div>
        </div>
        <div className="relative grid grid-cols-3 gap-2 mt-5">
          {[[`${doneN}/${total}`, 'tugas selesai'], [todayLeft, 'tugas hari ini'], [upcoming.length, 'imtihan lagi']].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-black/25 border border-white/[0.07] px-2 py-2 text-center">
              <div className="text-lg font-bold text-ink tabular-nums">{v}</div><div className="text-[10.5px] text-ink-soft">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Timeline imtihan */}
      <div>
        <h3 className="font-display text-lg font-semibold text-ink mb-3">Jadwal & kesiapan</h3>
        <div className="flex gap-2.5 overflow-x-auto pb-2 -mx-4 px-4 snap-x" data-im-timeline>
          {exams.map(e => {
            const r = ready[e.id] ?? 0, past = e.date < today, isNext = e.id === next.id;
            const col = r >= 75 ? '#3ecf8e' : r >= 40 ? '#e8c46a' : '#fb7185';
            return (
              <div key={e.id} className={`snap-start shrink-0 w-[150px] rounded-2xl border p-3 ${isNext ? 'border-gold-400/60 bg-gold-500/[0.08]' : 'border-white/10 bg-white/[0.03]'} ${past ? 'opacity-45' : ''}`} data-im-ready={e.id}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-ink-muted">{fmt(e.date, { day: 'numeric', month: 'short' })}</span>
                  {isNext ? <span className="text-[9.5px] font-bold uppercase tracking-wider text-gold-200">berikutnya</span> : past ? <span className="text-[9.5px] text-ink-soft">selesai</span> : <span className="text-[10.5px] text-ink-soft tabular-nums">H-{daysBetween(today, e.date)}</span>}
                </div>
                <div className="flex items-center gap-2.5 mt-2.5">
                  <Ring pct={r} size={44} stroke={5} color={col}><span className="text-[11px] font-bold text-ink tabular-nums">{r}</span></Ring>
                  <div className="min-w-0 text-[13.5px] font-semibold text-ink leading-tight line-clamp-2"><bdi>{e.maddah}</bdi></div>
                </div>
                <div className="mt-2.5"><KindChip kind={e.kind}/></div>
              </div>
            );
          })}
        </div>
      </div>

      {late.length > 0 && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/[0.07] p-4 flex flex-wrap items-center gap-3" data-im-late>
          <span className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0"><Icon name="alert" className="w-5 h-5" style={{ stroke: '#fcd34d' }}/></span>
          <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-amber-100">{late.length} tugas tertinggal</div><div className="text-[12.5px] text-ink-muted">Susun ulang: sisanya dibagi ke hari yang tersisa, yang sudah dikerjakan tidak diulang.</div></div>
          <button onClick={replan} className="btn btn-primary text-sm px-4 py-2" data-im-replan>Susun ulang</button>
        </div>
      )}

      {/* Kalender 14 hari + tugas hari terpilih */}
      <div>
        <h3 className="font-display text-lg font-semibold text-ink mb-3">{m.start > today ? `Rencana mulai ${fmt(m.start, { day: 'numeric', month: 'long' })}` : 'Tugas harian'}</h3>
        <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-4 px-4" data-im-strip>
          {strip.map(d => {
            const ts = byDate[d] || [], ex = exams.some(e => e.date === d), on = d === day;
            const allDone = ts.length > 0 && ts.every(t => done[t.id]);
            return (
              <button key={d} onClick={() => setDay(d)} aria-pressed={on} data-im-day={d}
                className={`shrink-0 w-[52px] rounded-2xl border py-2 text-center transition ${on ? 'border-gold-400/70 bg-gold-500/15' : ex ? 'border-rose-400/40 bg-rose-500/[0.08]' : 'border-white/10 bg-white/[0.025] hover:border-white/25'}`}>
                <div className={`text-[10px] uppercase ${d === today ? 'text-emerald-300 font-bold' : 'text-ink-soft'}`}>{d === today ? 'Ini' : fmt(d, { weekday: 'short' })}</div>
                <div className="text-lg font-bold text-ink tabular-nums leading-tight">{Number(d.slice(8))}</div>
                <div className="flex justify-center gap-0.5 mt-1 h-1.5">
                  {ex ? <span className="text-[9px] leading-none text-rose-300 font-bold">UJIAN</span>
                    : allDone ? <span className="text-[10px] leading-none text-emerald-300">✓</span>
                    : ts.slice(0, 4).map(t => <span key={t.id} className="w-1.5 h-1.5 rounded-full" style={{ background: done[t.id] ? 'rgba(255,255,255,0.2)' : stepStyle(t.step).color }}/>)}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-3 space-y-2.5" data-im-today={day === today || undefined}>
          {dayExam.map(e => (
            <div key={e.id} className="rounded-2xl border border-rose-400/40 bg-rose-500/[0.08] p-4 flex items-center gap-3">
              <span className="text-2xl">📝</span>
              <div><div className="text-[11px] uppercase tracking-wider text-rose-300 font-semibold">Hari imtihan</div><div className="text-[15px] font-semibold text-ink"><bdi>{e.maddah}</bdi></div><div className="text-[12px] text-ink-muted">Bismillah. Datang lebih awal, baca doa, tenang.</div></div>
            </div>
          ))}
          {dayTasks.length ? dayTasks.map(t => <TaskRow key={t.id} t={t} exam={examById[t.examId]} done={!!done[t.id]} onToggle={() => toggle(t.id)} onStart={onStart} locked={lockedOf(t)}/>)
            : !dayExam.length && <p className="text-sm text-ink-muted rounded-2xl border border-white/10 p-4">{day < m.start ? 'Rencana belum dimulai. Unggah materi tiap mata kuliah ke AI Partner dulu supaya tugasnya bisa langsung dibuka.' : 'Tidak ada tugas di hari ini. Istirahat atau ulang flashcard sebentar.'}</p>}
        </div>
      </div>

      {access.loggedIn && !access.free && <GuaranteeCard m={m} today={today}/>}
      <ShareCard m={m} save={save} loggedIn={access.loggedIn}/>

      {/* Legenda */}
      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5" aria-label="Jenis tugas">
        {['peta', 'pahami', 'hafal', 'uji', 'simulasi', 'murajaah'].map(k => (
          <span key={k} className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-soft"><span className="w-2 h-2 rounded-full" style={{ background: stepStyle(k).color }}/>{stepStyle(k).label}</span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
        <button onClick={onEdit} className="btn btn-ghost text-sm px-4 py-2" data-im-edit>Ubah jadwal / lama persiapan</button>
        <button onClick={() => { if (confirm('Hapus Mode Imtihan dan semua centangannya?')) save(null); }} className="text-sm text-ink-soft hover:text-rose-300">Matikan Mode Imtihan</button>
      </div>
      <p className="text-[11.5px] text-ink-soft leading-relaxed">Rencana disusun otomatis dari jadwalmu, bukan jadwal resmi kampus. Ikuti arahan duktur soal bab yang diujikan. Centangan tersimpan di akunmu.</p>
      <Paywall info={paywall} onClose={() => setPaywall(null)}/>
    </div>
  );
};

/* ── Langkah 1: identitas jadwal (tahun ajaran, fashl, banin/banat, fakultas, tingkat, jurusan) ── */
const SlotPicker = ({ slot, setSlot }) => {
  const all = window.FACULTIES || [];
  const facs = facultiesFor(all, slot.gender);
  const fac = all.find(f => f.id === slot.faculty);
  const majors = majorsFor(fac, slot.level);
  const set = (patch) => setSlot(cleanSlot({ ...slot, ...patch }));
  const Seg = ({ value, options, onPick, name }) => (
    <div className="grid gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/10" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }} data-im-seg={name}>
      {options.map(([v, l]) => (
        <button key={v} onClick={() => onPick(v)} aria-pressed={value === v} data-im-opt={v}
          className={`rounded-xl py-2.5 text-[14px] font-semibold transition ${value === v ? 'bg-gold-500/20 text-gold-100 shadow-[inset_0_0_0_1px_rgba(232,196,106,0.5)]' : 'text-ink-muted hover:text-ink'}`}>{l}</button>
      ))}
    </div>
  );
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3.5" data-im-slot>
      <div className="grid grid-cols-2 gap-2">
        <select value={slot.tahun} onChange={e => set({ tahun: e.target.value })} className={inputCls} data-im-tahun>
          {tahunOptions().map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={slot.fashl} onChange={e => set({ fashl: e.target.value })} className={inputCls} data-im-fashl>
          {Object.entries(FASHL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <Seg name="gender" value={slot.gender} options={Object.entries(GENDERS)} onPick={(g) => set({ gender: g, faculty: facultiesFor(all, g).some(f => f.id === slot.faculty) ? slot.faculty : '', major: '' })}/>
      {slot.gender && (
        <select value={slot.faculty} onChange={e => set({ faculty: e.target.value, major: '' })} className={inputCls} data-im-faculty>
          <option value="">Pilih fakultas</option>
          {facs.filter(f => f.id !== 'umum').map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
      )}
      {slot.faculty && <Seg name="level" value={slot.level} options={LEVELS.map(l => [l, `Tk ${l}`])} onPick={(l) => set({ level: l, major: majorsFor(fac, l).some(m => m.id === slot.major) ? slot.major : '' })}/>}
      {majors.length > 0 && (
        <select value={slot.major} onChange={e => set({ major: e.target.value })} className={inputCls} data-im-major>
          <option value="">Jurusan: semua / belum tahu</option>
          {majors.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      )}
    </div>
  );
};

/* Jadwal yang sudah diunggah orang lain untuk slot ini (atau ajakan mengunggah bila belum ada). */
const LibResult = ({ state, slot, onUse, onUpload, used }) => {
  const [zoom, setZoom] = useState(false);
  const label = slotLabel(slot, window.FACULTIES || []);
  if (state.loading) return <div className="mt-3 rounded-2xl border border-white/10 p-4 text-sm text-ink-muted animate-pulse" data-im-lib-loading>Mencari jadwal {label}…</div>;
  if (state.error) return <p className="mt-3 text-sm text-amber-200">{state.error}</p>;
  const j = state.jadwal;
  if (!j) return (
    <div className="mt-3 rounded-2xl border border-gold-500/35 bg-gold-500/[0.07] p-4" data-im-lib-empty>
      <div className="text-[15px] font-semibold text-ink">Belum ada yang mengunggah jadwal ini</div>
      <div className="text-[12.5px] text-ink-muted mt-1 leading-relaxed"><bdi>{label}</bdi>. Jadi yang pertama: foto jadwal imtihan dari kampus di bawah. Setelah rencanamu disusun, jadwalnya tersimpan dan teman se-fakultas & se-tingkatmu langsung bisa memakainya.</div>
    </div>
  );
  const sorted = [...j.exams].sort((a, b) => a.date.localeCompare(b.date));
  const ago = (() => { const d = Math.max(0, Math.round((Date.now() - Date.parse(j.at)) / 86400000)); return d === 0 ? 'hari ini' : `${d} hari lalu`; })();
  return (
    <div className="mt-3 rounded-2xl border border-emerald-500/35 overflow-hidden" style={{ background: 'linear-gradient(160deg, rgba(16,185,129,0.10), rgba(16,185,129,0.02))' }} data-im-lib-found>
      <div className="p-4 flex gap-3.5">
        {j.photo ? (
          <button onClick={() => setZoom(true)} className="w-20 h-24 shrink-0 rounded-xl overflow-hidden border border-white/15 bg-black/30" aria-label="Lihat foto jadwal asli" data-im-lib-photo>
            <img src={j.photo} alt="Foto jadwal imtihan" className="w-full h-full object-cover"/>
          </button>
        ) : <span className="w-14 h-14 shrink-0 rounded-xl bg-emerald-500/15 flex items-center justify-center text-2xl">📅</span>}
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">✓ Jadwal sudah tersedia</div>
          <div className="text-[14px] font-semibold text-ink mt-0.5 leading-snug"><bdi>{label}</bdi></div>
          <div className="text-[12px] text-ink-muted mt-1">{sorted.length} maddah · mulai {fmt(sorted[0].date, { day: 'numeric', month: 'long' })} · diunggah {ago}{j.uses > 1 ? ` · dipakai ${j.uses} orang` : ''}</div>
        </div>
      </div>
      <div className="px-4 pb-3 flex flex-wrap gap-1.5">
        {sorted.slice(0, 8).map(e => <span key={e.maddah + e.date} className="text-[11.5px] rounded-full px-2.5 py-1 bg-black/25 border border-white/10 text-ink-muted"><span className="tabular-nums text-ink-soft">{fmt(e.date, { day: 'numeric', month: 'short' })}</span> · <bdi>{e.maddah}</bdi></span>)}
        {sorted.length > 8 && <span className="text-[11.5px] text-ink-soft px-1 py-1">+{sorted.length - 8} lagi</span>}
      </div>
      <div className="px-4 pb-4 flex flex-wrap gap-2">
        {used ? <span className="text-[13px] font-semibold text-emerald-300 py-2">✓ Dipakai. Cek daftarnya di bawah.</span>
          : <button onClick={onUse} className="btn btn-primary text-sm px-5 py-2.5" data-im-lib-use>Pakai jadwal ini</button>}
        <button onClick={onUpload} className="text-[12.5px] text-ink-muted underline hover:text-ink py-2" data-im-lib-upload>Jadwalku beda / ada revisi? Unggah yang terbaru</button>
      </div>
      {zoom && (
        <div className="fixed inset-0 z-[150] bg-black/90 flex items-center justify-center p-3" onClick={() => setZoom(false)}>
          <img src={j.photo} alt="Foto jadwal imtihan" className="max-w-full max-h-full rounded-xl"/>
        </div>
      )}
    </div>
  );
};

const initialSlot = (m) => {
  if (m?.slot) return cleanSlot(m.slot);
  let p = {};
  try { p = window.getProfile?.() || {}; } catch {}
  const t = currentTerm();
  return cleanSlot({ ...t, gender: p.gender, faculty: p.faculty, level: p.level, major: p.major });
};

const ModeImtihanPage = () => {
  const [m, save] = useImtihanMode();
  const [editing, setEditing] = useState(!m);
  const [exams, setExams] = useState(() => m?.exams || []);
  const [mode, setMode] = useState(m?.mode || 14);
  const [sets, setSets] = useState(null);
  const [bankList, setBankList] = useState([]);
  const [imported, setImported] = useState(null);   // { code, title } — jadwal angkatan dari tautan /jadwal/<KODE>
  const [slot, setSlot] = useState(() => initialSlot(m));
  const [lib, setLib] = useState({});                // { loading, jadwal, error } untuk slot terpilih
  const [libSig, setLibSig] = useState('');          // sidik jari jadwal pustaka yang dipakai (tidak diunggah ulang bila tidak diubah)
  const [uploadMode, setUploadMode] = useState(false);
  const [photo, setPhoto] = useState(null);          // foto jadwal yang dibaca AI → ikut disimpan ke pustaka
  const [importErr, setImportErr] = useState('');
  const { loggedIn } = useAccess();
  useEffect(() => {
    track('view');
    if (loggedIn) window.aiCall?.('list', {}).then(d => setSets(d?.ok && Array.isArray(d.data) ? d.data : []));
    else setSets([]);
    window.loadPolaBank?.().then(b => setBankList(b.list)).catch(() => {});
    // Dibuka dari tautan jadwal angkatan (#/mode-imtihan?j=KODE): isi jadwalnya, lalu tinggal pilih lama persiapan.
    const code = new URLSearchParams(window.location.hash.split('?')[1] || '').get('j');
    if (code) {
      fetch('/api/login?action=jadwal-get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
        .then(r => r.json()).then(d => {
          if (!d?.ok) { setImportErr(d?.error || 'Jadwal tidak ditemukan.'); return; }
          setExams(cleanExams(d.jadwal.exams));
          setImported({ code: d.jadwal.code, title: d.jadwal.title });
          setEditing(true);
        }).catch(() => setImportErr('Jadwal angkatan belum bisa dimuat. Cek koneksi lalu muat ulang.'));
    }
  }, [loggedIn]);
  useEffect(() => { if (!m) setEditing(true); }, [m]);
  // Cari jadwal di pustaka begitu identitas jadwal lengkap.
  const slotStr = JSON.stringify(slot);
  useEffect(() => {
    if (!slotComplete(slot)) { setLib({}); return undefined; }
    let alive = true;
    setLib({ loading: true }); setUploadMode(false);
    fetch('/api/login?action=jadwal-lib-get', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slot }) })
      .then(r => r.json()).then(d => { if (alive) setLib(d?.ok ? { jadwal: d.jadwal } : { error: d?.error || 'Pustaka jadwal belum bisa dimuat.' }); })
      .catch(() => alive && setLib({ error: 'Pustaka jadwal belum bisa dimuat. Kamu tetap bisa mengunggah atau mengisi sendiri.' }));
    return () => { alive = false; };
  }, [slotStr]);
  const useLib = () => {
    const xs = cleanExams(lib.jadwal.exams);
    setExams(xs); setLibSig(examsSig(xs)); setUploadMode(false);
    track('lib_use');
  };
  // Rencana yang disusun sebelum masuk (tersimpan di perangkat) ikut disimpan ke akun begitu pengguna masuk.
  useEffect(() => {
    if (!loggedIn || !m) return;
    try { const p = window.getProfile?.(); if (p && !p.imtihanMode) save(m); } catch {}
    if (m.contribPending && slotComplete(cleanSlot(m.slot))) { contribute(m.exams, cleanSlot(m.slot)); save({ ...m, contribPending: false }); }
  }, [loggedIn]);
  const scheduled = exams.some(e => e.maddah.trim() && validDate(e.date));
  useEffect(() => { if (scheduled) track('schedule'); }, [scheduled]);

  const valid = exams.filter(e => e.maddah.trim() && validDate(e.date));
  const future = valid.filter(e => e.date >= todayIso());
  const firstDate = [...future].sort((a, b) => a.date.localeCompare(b.date))[0]?.date;
  const toast = window.useToast ? window.useToast() : { push: () => {} };
  const contribute = (exs, s = slot) => {
    (window.authFetch || fetch)('/api/login?action=jadwal-lib-save', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot: s, exams: exs, ...(photo ? { photo_base64: photo.base64, mime_type: photo.mime } : {}) }) })
      .then(r => r.json()).then(d => { if (d?.saved) { track('lib_save'); toast.push('Jazakallah khair! Jadwalmu disimpan, teman se-fakultas & se-tingkatmu tinggal pakai.'); } })
      .catch(() => {});
  };
  const create = () => {
    const clean = cleanExams(valid);
    const p = buildPlan(clean, mode, todayIso());
    // Centangan lama dipertahankan untuk tugas yang id-nya sama (mis. hanya menambah satu mata kuliah).
    const keepDone = Object.fromEntries(Object.entries(m?.done || {}).filter(([id, v]) => v && p.tasks.some(t => t.id === id)));
    const sig = (xs) => JSON.stringify((xs || []).map(e => [e.maddah, e.date, e.kind]).sort());
    const sameExams = m && sig(m.exams) === sig(clean);
    save({ exams: clean, mode, start: p.start, tasks: p.tasks, done: keepDone, createdAt: m?.createdAt || new Date().toISOString(), slot,
      contribPending: !loggedIn && slotComplete(slot) && !(libSig && examsSig(clean) === libSig),
      source: imported ? 'angkatan' : (m?.source || 'sendiri'), jadwalCode: imported?.code || m?.jadwalCode || '',
      shareCode: imported ? imported.code : (sameExams ? m?.shareCode : ''), shareTitle: imported ? imported.title : (sameExams ? m?.shareTitle : '') });
    track(imported ? 'import' : 'plan');
    setImported(null);
    // Pustaka jadwal: jadwal yang diunggah/diisi sendiri disimpan untuk slot ini; yang dipakai apa adanya cukup dihitung.
    if (slotComplete(slot)) {
      const fromLib = libSig && examsSig(clean) === libSig;
      if (fromLib) fetch('/api/login?action=jadwal-lib-use', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slot }) }).catch(() => {});
      else if (loggedIn) contribute(clean);
    }
    setEditing(false);
    window.scrollTo?.({ top: 0 });
  };

  return (
    <div className="container-x py-6 md:py-12" data-im-page>
      <div className="max-w-3xl mx-auto">
        {editing ? (
          <>
            <div className="relative overflow-hidden rounded-3xl border border-gold-500/30 p-5 md:p-8" style={{ background: GOLD }}>
              <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden/>
              <div className="relative">
                <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-gold-300"><Icon name="calendar" className="w-4 h-4" style={{ stroke: '#e8c46a' }}/>Mode Imtihan</div>
                <h1 className="font-display text-[28px] md:text-4xl font-semibold text-ink leading-tight mt-2">Siap semua maddah<br className="md:hidden"/> sebelum hari H</h1>
                <p className="text-[14px] text-ink-muted mt-2 max-w-xl leading-relaxed">Masukkan jadwal imtihanmu, pilih lama persiapan, lalu Talqeeh menyusun tugas harian tiap mata kuliah: pahami, hafalkan, uji, sampai muraja'ah akhir.</p>
                <div className="mt-5"><StepTrail at={future.length ? 1 : 0}/></div>
                {window.SocialProof && <window.SocialProof className="mt-4"/>}
              </div>
            </div>

            {imported && (
              <div className="mt-5 rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.08] p-4 flex gap-3" data-im-imported>
                <span className="text-2xl">📅</span>
                <div><div className="text-sm font-semibold text-ink">Jadwal angkatan dari temanmu{imported.title ? <>: <bdi>{imported.title}</bdi></> : ''}</div>
                  <div className="text-[12.5px] text-ink-muted mt-0.5">{exams.length} mata kuliah sudah terisi. Cek sebentar, pilih lama persiapan, lalu susun rencanamu.</div></div>
              </div>
            )}
            {importErr && <p className="mt-5 text-sm text-amber-200" role="alert">{importErr}</p>}
            <SectionTitle n="1" sub="Jadwal imtihan tiap fakultas & tingkat sama. Kalau temanmu sudah mengunggahnya, kamu tinggal pakai.">Imtihan kamu yang mana?</SectionTitle>
            <SlotPicker slot={slot} setSlot={(s) => { setSlot(s); setLibSig(''); }}/>
            {slotComplete(slot) && !imported && <LibResult state={lib} slot={slot} used={!!libSig && examsSig(exams) === libSig} onUse={useLib} onUpload={() => setUploadMode(true)}/>}

            {(imported || exams.length > 0 || uploadMode || (slotComplete(slot) && !lib.loading && !lib.jadwal) || !slotComplete(slot)) && (
              <>
                <SectionTitle n="2" sub={slotComplete(slot) ? 'Foto jadwal dari kampus paling cepat. Bisa juga tempel teks atau isi sendiri.' : 'Pilih fakultas & tingkat di atas supaya jadwalmu bisa dipakai teman se-angkatan. Atau langsung isi di sini.'}>{exams.length && libSig ? 'Cek jadwalnya' : 'Jadwal imtihan'}</SectionTitle>
                <ScheduleEditor exams={exams} setExams={(v) => setExams(v)} sets={sets} bankList={bankList} onPhoto={setPhoto}/>
              </>
            )}

            <SectionTitle n="3" sub="Dihitung mundur dari imtihan pertamamu.">Mulai persiapan berapa lama sebelumnya?</SectionTitle>
            <ModePicker mode={mode} setMode={setMode} firstDate={firstDate} count={future.length}/>

            <div className={`${future.length ? 'sticky bottom-20 md:bottom-4' : ''} z-10 mt-8`}>
              <div className="rounded-2xl border border-white/10 bg-[#0f1311]/95 backdrop-blur p-3 flex flex-wrap items-center gap-3 shadow-2xl">
                <button onClick={create} disabled={!future.length} className="btn btn-primary px-6 py-3 flex-1 sm:flex-none" data-im-create>{m ? 'Simpan & susun ulang' : `Susun rencanaku${future.length ? ` · ${future.length} mata kuliah` : ''}`}</button>
                {m && <button onClick={() => setEditing(false)} className="btn btn-ghost px-5 py-3">Batal</button>}
                {!future.length && <span className="text-[12px] text-ink-soft">Isi minimal satu mata kuliah dengan tanggal yang belum lewat.</span>}
              </div>
            </div>
          </>
        ) : m && <PlanView m={m} save={save} onEdit={() => { setExams(m.exams); setMode(m.mode); if (m.slot) setSlot(cleanSlot(m.slot)); setLibSig(''); setEditing(true); }}/>}
      </div>
    </div>
  );
};

/* Kartu ringkas di Beranda: tugas hari ini (atau ajakan mengaktifkan Mode Imtihan). */
const ImtihanModeCard = () => {
  const [m, save] = useImtihanMode();
  const today = todayIso();
  if (!m) return (
    <div className="container-x mb-6">
      <button onClick={() => window.navigate?.('/mode-imtihan')} className="w-full text-left relative overflow-hidden rounded-2xl border border-gold-500/35 p-4 md:p-5 flex items-center gap-4 hover:-translate-y-0.5 transition" style={{ background: GOLD }} data-im-card-cta>
        <span className="w-12 h-12 rounded-2xl bg-gold-500/20 border border-gold-400/40 flex items-center justify-center shrink-0"><Icon name="calendar" className="w-6 h-6" style={{ stroke: '#f3d98b' }}/></span>
        <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold text-ink">Aktifkan Mode Imtihan</div><div className="text-[12.5px] text-ink-muted leading-snug mt-0.5">Foto jadwal imtihanmu, Talqeeh susun tugas harian sampai hari H.</div></div>
        <Icon name="arrowRight" className="w-5 h-5 shrink-0" style={{ stroke: '#e8c46a' }}/>
      </button>
    </div>
  );
  const upcoming = m.exams.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (!upcoming.length) return null;
  const next = upcoming[0], done = m.done || {};
  const todays = m.tasks.filter(t => t.date === today);
  const left = todays.filter(t => !done[t.id]);
  const examById = Object.fromEntries(m.exams.map(e => [e.id, e]));
  const pct = todays.length ? Math.round(((todays.length - left.length) / todays.length) * 100) : 0;
  return (
    <div className="container-x mb-6">
      <div className="rounded-2xl border border-gold-500/30 p-4 md:p-5" style={{ background: GOLD }} data-im-card>
        <div className="flex items-center gap-3.5">
          <Ring pct={pct} size={56} stroke={5} color="#3ecf8e"><span className="text-[12px] font-bold text-ink tabular-nums">{todays.length - left.length}/{todays.length || 0}</span></Ring>
          <div className="min-w-0 flex-1">
            <div className="text-[10.5px] uppercase tracking-[0.2em] text-gold-300">Mode Imtihan · hari ini</div>
            <div className="text-[14px] text-ink mt-0.5"><b className="font-display text-xl tabular-nums">H-{daysBetween(today, next.date)}</b> menuju <b dir="auto">{next.maddah}</b></div>
          </div>
          <button onClick={() => window.navigate?.('/mode-imtihan')} aria-label="Lihat rencana" className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center shrink-0 hover:bg-white/5"><Icon name="arrowRight" className="w-4 h-4" style={{ stroke: '#e8c46a' }}/></button>
        </div>
        {m.start > today ? <p className="text-[12.5px] text-ink-muted mt-3">Rencana mulai {fmt(m.start, { day: 'numeric', month: 'long' })}. Unggah materinya dulu, yuk.</p>
          : todays.length === 0 ? <p className="text-[12.5px] text-ink-muted mt-3">Tidak ada tugas hari ini.</p>
          : left.length === 0 ? <p className="text-[13px] text-emerald-300 mt-3 font-medium">✓ Semua tugas hari ini selesai. Barakallahu fiik!</p>
          : (
            <div className="mt-3.5 space-y-2">
              {left.slice(0, 3).map(t => {
                const st = stepStyle(t.step);
                return (
                  <div key={t.id} className="flex items-center gap-2.5 rounded-xl bg-black/25 border border-white/[0.07] px-3 py-2">
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${st.color}22` }}><Icon name={st.icon} className="w-3.5 h-3.5" style={{ stroke: st.color }}/></span>
                    <button onClick={() => openImtihanTask(t, examById[t.examId])} className="text-left min-w-0 flex-1">
                      <div className="text-[13.5px] text-ink truncate"><bdi>{t.maddah}</bdi></div>
                      <div className="text-[11px]" style={{ color: st.color }}>{t.title} · ±{t.minutes} mnt</div>
                    </button>
                    <button onClick={() => save({ ...m, done: { ...done, [t.id]: true } })} aria-label="Tandai selesai" className="w-6 h-6 shrink-0 rounded-full border-2 border-white/25 hover:border-emerald-300"/>
                  </div>
                );
              })}
            </div>
          )}
      </div>
    </div>
  );
};

Object.assign(window, { ModeImtihanPage, ImtihanModeCard, readImtihanMode, openImtihanTask });
export default ModeImtihanPage;
