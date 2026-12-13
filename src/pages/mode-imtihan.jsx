/* Talqeeh — Mode Imtihan (/mode-imtihan). Pengguna memasukkan jadwal imtihannya (foto/scan/teks dibaca AI, atau isi manual),
   memilih lama persiapan (1 bulan / 2 minggu / 1 minggu), lalu Talqeeh menyusun rencana harian per mata kuliah
   (src/imtihan-plan.js, tanpa AI): peta prioritas → pahami → hafalkan → uji → simulasi → muraja'ah akhir H-1.
   Tiap tugas membuka fitur yang pas (Pola Soal, talkhis, flashcard, kuis, simulasi tahriri/syafawi).
   Disimpan di profil (ikut tersinkron antar perangkat) dan di perangkat. Kartu ringkas tampil di Beranda (ImtihanModeCard). */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MODES, buildPlan, readiness, doneCounts, overdue, cleanExams, daysBetween, validDate } from '../imtihan-plan.js';

const LS_KEY = 'talqeeh_imtihan_mode';
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmt = (iso, opt = { weekday: 'short', day: 'numeric', month: 'short' }) => { try { return new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', opt); } catch { return iso; } };
const KINDS = [['tahriri', 'Tahriri'], ['syafawi', 'Syafawi'], ['keduanya', 'Keduanya']];
const STEP_ICON = { peta: 'chart', pahami: 'bookOpen', hafal: 'layers', uji: 'target', simulasi: 'pen', murajaah: 'refresh', ringan: 'refresh' };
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

/* ── Langkah 1: jadwal ── */
const ScheduleEditor = ({ exams, setExams, sets, bankList }) => {
  const toast = window.useToast ? window.useToast() : { push: () => {} };
  const [busy, setBusy] = useState(false);
  const [since, setSince] = useState(0);
  const [paste, setPaste] = useState(null);   // null = tertutup
  const fileRef = useRef(null);
  const upd = (i, patch) => setExams(xs => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const add = () => setExams(xs => [...xs, { id: `e${Date.now().toString(36)}`, maddah: '', date: '', kind: 'tahriri', setId: '', bankMaddah: '' }]);
  const autoLink = (list) => list.map(e => {
    const low = e.maddah.toLowerCase();
    const bank = e.bankMaddah || bankList.find(b => b.maddah.toLowerCase() === low || low.includes(b.maddah.toLowerCase()) || b.maddah.toLowerCase().includes(low))?.maddah || '';
    const set = e.setId || (sets || []).find(s => s.title?.toLowerCase().includes(low))?.id || '';
    return { ...e, bankMaddah: bank, setId: set };
  });
  const parse = async (payload) => {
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
    try {
      let img = f;
      if (f.type === 'application/pdf') { const pdf = await window.openPdf(f); img = await window.renderPdfPage(pdf, 1); }
      const small = await window.compressImage(img);
      await parse({ foto_base64: await window.fileToBase64(small), mime_type: small.type || 'image/jpeg' });
    } catch { toast.push('File jadwal belum bisa dibuka. Coba foto (JPG/PNG) atau isi manual.'); }
  };
  return (
    <div data-im-schedule>
      <div className="grid sm:grid-cols-3 gap-2.5">
        <button onClick={() => fileRef.current?.click()} disabled={busy} className="rounded-2xl border border-gold-500/40 bg-gold-500/[0.07] p-4 text-left hover:bg-gold-500/10" data-im-upload>
          <Icon name="upload" className="w-5 h-5" style={{ stroke: '#e8c46a' }}/>
          <div className="text-sm font-semibold text-ink mt-2">Foto / PDF jadwal</div>
          <div className="text-[12px] text-ink-muted mt-0.5">AI membaca jadwal dari kampus, termasuk tulisan Arab.</div>
        </button>
        <button onClick={() => setPaste('')} disabled={busy} className="rounded-2xl border border-white/12 p-4 text-left hover:bg-white/5" data-im-paste>
          <Icon name="clipboard" className="w-5 h-5" style={{ stroke: '#9ca3af' }}/>
          <div className="text-sm font-semibold text-ink mt-2">Tempel teks jadwal</div>
          <div className="text-[12px] text-ink-muted mt-0.5">Dari grup WA angkatan atau situs kampus.</div>
        </button>
        <button onClick={add} disabled={busy} className="rounded-2xl border border-white/12 p-4 text-left hover:bg-white/5" data-im-manual>
          <Icon name="pen" className="w-5 h-5" style={{ stroke: '#9ca3af' }}/>
          <div className="text-sm font-semibold text-ink mt-2">Isi manual</div>
          <div className="text-[12px] text-ink-muted mt-0.5">Tambah mata kuliah satu per satu.</div>
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }}/>
      {paste !== null && (
        <div className="mt-3">
          <textarea value={paste} onChange={e => setPaste(e.target.value)} rows={5} placeholder={'Contoh:\nالسبت 10/1 أصول الفقه\nالثلاثاء 13/1 النحو (شفوي)'} className={inputCls} dir="auto" data-im-paste-text/>
          <div className="flex gap-2 mt-2">
            <button onClick={() => parse({ text: paste })} disabled={busy || paste.trim().length < 5} className="btn btn-primary text-sm px-4 py-2" data-im-paste-go>Baca jadwal</button>
            <button onClick={() => setPaste(null)} className="btn btn-ghost text-sm px-4 py-2">Batal</button>
          </div>
        </div>
      )}
      {busy && <div className="mt-4">{window.AiProgress ? <window.AiProgress kind="transcribe" since={since} eta={20} label="AI membaca jadwal imtihanmu…"/> : <p className="text-sm text-ink-muted">Membaca jadwal…</p>}</div>}

      {exams.length > 0 && (
        <div className="mt-5 space-y-2.5" data-im-rows>
          {exams.map((e, i) => (
            <div key={e.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5" data-im-row={i}>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input value={e.maddah} onChange={ev => upd(i, { maddah: ev.target.value })} placeholder="Nama mata kuliah" className={inputCls} dir="auto" data-im-maddah/>
                <button onClick={() => setExams(xs => xs.filter((_, k) => k !== i))} aria-label="Hapus" className="w-10 rounded-xl border border-white/10 text-ink-soft hover:text-rose-300">✕</button>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <input type="date" value={e.date} onChange={ev => upd(i, { date: ev.target.value })} className={`${inputCls} ${!validDate(e.date) ? 'border-amber-400/60' : ''}`} data-im-date/>
                <select value={e.kind} onChange={ev => upd(i, { kind: ev.target.value })} className={inputCls}>
                  {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 mt-2">
                <select value={e.setId} onChange={ev => upd(i, { setId: ev.target.value })} className={inputCls} data-im-set>
                  <option value="">Materi AI Partner: belum ada</option>
                  {(sets || []).map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
                <select value={e.bankMaddah} onChange={ev => upd(i, { bankMaddah: ev.target.value })} className={inputCls}>
                  <option value="">Bank Soal: tidak dipilih</option>
                  {bankList.map(b => <option key={b.maddah} value={b.maddah}>{b.maddah} ({b.count} soal)</option>)}
                </select>
              </div>
              {!validDate(e.date) && <p className="text-[12px] text-amber-200 mt-1.5">Isi tanggal imtihannya.</p>}
            </div>
          ))}
          <button onClick={add} className="text-sm text-gold-300 underline">+ Tambah mata kuliah</button>
          <p className="text-[11.5px] text-ink-soft leading-relaxed">Hubungkan ke materi AI Partner supaya tiap tugas langsung membuka talkhis, flashcard, dan kuis materi itu. Bank Soal dipakai untuk Pola Soal dan simulasi.</p>
        </div>
      )}
    </div>
  );
};

/* ── Langkah 2: lama persiapan ── */
const ModePicker = ({ mode, setMode, firstDate }) => {
  const left = firstDate ? daysBetween(todayIso(), firstDate) : null;
  return (
    <div className="grid sm:grid-cols-3 gap-2.5" data-im-modes>
      {[30, 14, 7].map(id => {
        const m = MODES[id];
        return (
          <button key={id} onClick={() => setMode(id)} aria-pressed={mode === id} data-im-mode={id}
            className={`text-left rounded-2xl border p-4 ${mode === id ? 'border-gold-400/60 bg-gold-500/10' : 'border-white/12 hover:bg-white/5'}`}>
            <div className="text-[11px] uppercase tracking-wider text-gold-300">{m.name}</div>
            <div className="text-lg font-semibold text-ink">{m.label}</div>
            <div className="text-[12.5px] text-ink-muted mt-1 leading-relaxed">{m.desc}</div>
            <div className="text-[11.5px] text-ink-soft mt-2">±{m.perDay} sesi per hari</div>
            {left != null && left < id && <div className="text-[11.5px] text-amber-200 mt-1">Imtihan pertama tinggal {left} hari: rencana dimulai hari ini dan dipadatkan.</div>}
          </button>
        );
      })}
    </div>
  );
};

/* ── Rencana berjalan ── */
const TaskRow = ({ t, exam, done, onToggle }) => (
  <div className={`rounded-xl border px-3.5 py-3 flex items-start gap-3 ${done ? 'border-emerald-500/25 bg-emerald-500/[0.05]' : 'border-white/10 bg-white/[0.03]'}`} data-im-task={t.id}>
    <button onClick={onToggle} aria-label={done ? 'Tandai belum' : 'Tandai selesai'} aria-pressed={done} data-im-check
      className={`mt-0.5 w-6 h-6 shrink-0 rounded-md border flex items-center justify-center ${done ? 'bg-emerald-500 border-emerald-400' : 'border-white/25 hover:border-gold-300'}`}>
      {done && <Icon name="check" className="w-4 h-4" style={{ stroke: '#06140d' }}/>}
    </button>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-2">
        <span className={`text-sm font-semibold ${done ? 'text-ink-muted line-through' : 'text-ink'}`}><bdi>{t.maddah}</bdi> · {t.title}</span>
        <span className="text-[11px] text-ink-soft">±{t.minutes} mnt</span>
      </div>
      <p className="text-[12.5px] text-ink-muted leading-relaxed mt-0.5">{t.desc}</p>
      {!done && <button onClick={() => openImtihanTask(t, exam)} className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-300 hover:text-emerald-200" data-im-go>
        <Icon name={STEP_ICON[t.step] || 'arrowRight'} className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/> Mulai{!exam?.setId && ['pahami', 'hafal', 'uji', 'ringan'].includes(t.step) ? ' (unggah materinya dulu)' : ''}
      </button>}
    </div>
  </div>
);

const PlanView = ({ m, save, onEdit }) => {
  const today = todayIso();
  const done = m.done || {};
  const toggle = (id) => save({ ...m, done: { ...done, [id]: !done[id] } });
  const examById = Object.fromEntries(m.exams.map(e => [e.id, e]));
  const upcoming = m.exams.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming[0];
  const ready = readiness(m.tasks, done);
  const total = m.tasks.length, doneN = m.tasks.filter(t => done[t.id]).length;
  const todays = m.tasks.filter(t => t.date === today);
  const late = overdue(m.tasks, done, today);
  const byDate = useMemo(() => {
    const g = {};
    for (const t of m.tasks) if (t.date > today) (g[t.date] ||= []).push(t);
    return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0]));
  }, [m.tasks, today]);
  const [showAll, setShowAll] = useState(false);
  const replan = () => {
    const p = buildPlan(m.exams, m.mode, today, doneCounts(m.tasks, done));
    const keep = Object.fromEntries(m.tasks.filter(t => done[t.id] && t.date < today).map(t => [t.id, true]));
    save({ ...m, tasks: [...m.tasks.filter(t => done[t.id] && t.date < today), ...p.tasks], done: keep, start: p.start });
  };
  const notStarted = m.start > today;
  const finished = !upcoming.length;

  return (
    <div className="space-y-6" data-im-plan>
      <div className="rounded-3xl border border-gold-500/30 p-5 md:p-6" style={{ background: 'linear-gradient(135deg, rgba(201,168,106,0.12), rgba(16,185,129,0.06))' }}>
        {finished ? (
          <>
            <div className="text-xs uppercase tracking-[0.2em] text-gold-300">Mode Imtihan · selesai</div>
            <h2 className="font-display text-2xl font-semibold text-ink mt-1">Semua imtihan sudah lewat. Alhamdulillah!</h2>
            <p className="text-sm text-ink-muted mt-1">Semoga hasilnya mumtaz. Buat jadwal baru untuk fashl berikutnya kapan saja.</p>
          </>
        ) : (
          <>
            <div className="text-xs uppercase tracking-[0.2em] text-gold-300">Mode Imtihan · {MODES[m.mode]?.name} {MODES[m.mode]?.label}</div>
            <div className="flex items-end gap-3 mt-1 flex-wrap">
              <div className="font-display text-4xl md:text-5xl font-bold text-ink tabular-nums" data-im-countdown>H-{daysBetween(today, next.date)}</div>
              <div className="text-sm text-ink-muted pb-1.5">menuju imtihan <b className="text-ink"><bdi>{next.maddah}</bdi></b> · {fmt(next.date, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-[12px] text-ink-soft mb-1"><span>Kemajuan rencana</span><span className="tabular-nums">{doneN}/{total} tugas</span></div>
              <div className="h-2.5 rounded-full bg-white/[0.08] overflow-hidden"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.round((doneN / Math.max(1, total)) * 100)}%` }}/></div>
            </div>
          </>
        )}
      </div>

      <div>
        <h3 className="font-display text-lg font-semibold text-ink mb-2.5">Kesiapan per mata kuliah</h3>
        <div className="grid sm:grid-cols-2 gap-2">
          {[...m.exams].sort((a, b) => a.date.localeCompare(b.date)).map(e => {
            const r = ready[e.id] ?? 0, past = e.date < today;
            return (
              <div key={e.id} className={`rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 ${past ? 'opacity-50' : ''}`} data-im-ready={e.id}>
                <div className="flex justify-between gap-2 text-sm"><span className="text-ink truncate"><bdi>{e.maddah}</bdi></span><span className="text-ink-soft text-[12px] shrink-0">{past ? 'selesai' : fmt(e.date)}</span></div>
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="flex-1 h-1.5 rounded-full bg-white/[0.08] overflow-hidden"><div className="h-full rounded-full" style={{ width: `${r}%`, background: r >= 75 ? '#3ecf8e' : r >= 40 ? '#e8c46a' : '#f87171' }}/></div>
                  <span className="text-[12px] tabular-nums text-ink-muted w-9 text-right">{r}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {late.length > 0 && !finished && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/[0.07] p-4" data-im-late>
          <div className="text-sm font-semibold text-amber-200">{late.length} tugas tertinggal</div>
          <p className="text-[12.5px] text-ink-muted mt-1">Tidak apa-apa. Susun ulang supaya sisanya dibagi lagi ke hari-hari yang tersisa (yang sudah dikerjakan tidak diulang).</p>
          <button onClick={replan} className="btn btn-primary text-sm px-4 py-2 mt-3" data-im-replan>Susun ulang jadwal</button>
        </div>
      )}

      {!finished && (
        <div>
          <h3 className="font-display text-lg font-semibold text-ink mb-2.5">Hari ini · {fmt(today, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          {notStarted ? (
            <p className="text-sm text-ink-muted" data-im-notstarted>Rencanamu mulai {fmt(m.start, { weekday: 'long', day: 'numeric', month: 'long' })}. Sambil menunggu, unggah materi tiap mata kuliah ke AI Partner supaya semua tugas bisa langsung dibuka.</p>
          ) : todays.length ? (
            <div className="space-y-2" data-im-today>{todays.map(t => <TaskRow key={t.id} t={t} exam={examById[t.examId]} done={!!done[t.id]} onToggle={() => toggle(t.id)}/>)}</div>
          ) : (
            <p className="text-sm text-ink-muted">Tidak ada tugas hari ini. Istirahat atau ulang flashcard sebentar.</p>
          )}
        </div>
      )}

      {byDate.length > 0 && (
        <div>
          <h3 className="font-display text-lg font-semibold text-ink mb-2.5">Hari-hari berikutnya</h3>
          <div className="space-y-4">
            {(showAll ? byDate : byDate.slice(0, 4)).map(([d, ts]) => {
              const exam = m.exams.find(e => e.date === d);
              return (
                <div key={d}>
                  <div className="text-[12px] uppercase tracking-wider text-ink-soft mb-1.5">{fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })}{exam ? <span className="text-rose-300"> · imtihan <bdi>{exam.maddah}</bdi></span> : ''}</div>
                  <div className="space-y-2">{ts.map(t => <TaskRow key={t.id} t={t} exam={examById[t.examId]} done={!!done[t.id]} onToggle={() => toggle(t.id)}/>)}</div>
                </div>
              );
            })}
          </div>
          {byDate.length > 4 && <button onClick={() => setShowAll(v => !v)} className="mt-3 text-sm text-gold-300 underline" data-im-showall>{showAll ? 'Ringkas' : `Lihat ${byDate.length - 4} hari lagi`}</button>}
        </div>
      )}

      <div className="flex flex-wrap gap-3 border-t border-white/10 pt-4">
        <button onClick={onEdit} className="btn btn-ghost text-sm px-4 py-2" data-im-edit>Ubah jadwal / lama persiapan</button>
        <button onClick={() => { if (confirm('Hapus Mode Imtihan dan semua centangannya?')) save(null); }} className="text-sm text-ink-soft hover:text-rose-300">Matikan Mode Imtihan</button>
      </div>
      <p className="text-[11.5px] text-ink-soft leading-relaxed">Rencana ini disusun otomatis dari jadwalmu, bukan jadwal resmi kampus. Ikuti arahan duktur soal bab yang diujikan. Centangan tersimpan di akunmu.</p>
    </div>
  );
};

const ModeImtihanPage = () => {
  const [m, save] = useImtihanMode();
  const [editing, setEditing] = useState(!m);
  const [exams, setExams] = useState(() => m?.exams || []);
  const [mode, setMode] = useState(m?.mode || 14);
  const [sets, setSets] = useState(null);
  const [bankList, setBankList] = useState([]);
  useEffect(() => {
    window.aiCall?.('list', {}).then(d => setSets(d?.ok && Array.isArray(d.data) ? d.data : []));
    window.loadPolaBank?.().then(b => setBankList(b.list)).catch(() => {});
  }, []);

  const valid = exams.filter(e => e.maddah.trim() && validDate(e.date));
  const future = valid.filter(e => e.date >= todayIso());
  const firstDate = [...future].sort((a, b) => a.date.localeCompare(b.date))[0]?.date;
  const create = () => {
    const clean = cleanExams(valid);
    const p = buildPlan(clean, mode, todayIso());
    // Centangan lama dipertahankan untuk tugas yang id-nya sama (mis. hanya menambah satu mata kuliah).
    const keepDone = Object.fromEntries(Object.entries(m?.done || {}).filter(([id, v]) => v && p.tasks.some(t => t.id === id)));
    save({ exams: clean, mode, start: p.start, tasks: p.tasks, done: keepDone, createdAt: m?.createdAt || new Date().toISOString() });
    window.logFunnel?.('feature', { source: 'imtihan_mode', mode, exams: clean.length });
    setEditing(false);
    window.scrollTo?.({ top: 0 });
  };

  return (
    <div className="container-x py-8 md:py-12" data-im-page>
      <div className="max-w-3xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Mode Imtihan</div>
        {editing ? (
          <>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight">Siap semua maddah sebelum imtihan</h1>
            <p className="text-ink-muted mt-2">Masukkan jadwal imtihanmu, pilih mau persiapan berapa lama, lalu Talqeeh menyusun tugas harian untuk tiap mata kuliah sampai hari H.</p>

            <h2 className="font-display text-xl font-semibold text-ink mt-8 mb-3">1. Jadwal imtihan</h2>
            <ScheduleEditor exams={exams} setExams={setExams} sets={sets} bankList={bankList}/>

            <h2 className="font-display text-xl font-semibold text-ink mt-8 mb-3">2. Mulai persiapan berapa lama sebelum imtihan?</h2>
            <ModePicker mode={mode} setMode={setMode} firstDate={firstDate}/>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button onClick={create} disabled={!future.length} className="btn btn-primary px-6 py-3" data-im-create>{m ? 'Simpan & susun ulang rencana' : 'Susun rencanaku'}</button>
              {m && <button onClick={() => setEditing(false)} className="btn btn-ghost px-5 py-3">Batal</button>}
              {!future.length && <span className="text-[12.5px] text-ink-soft">Isi minimal satu mata kuliah dengan tanggal imtihan yang belum lewat.</span>}
            </div>
          </>
        ) : m && (
          <>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink leading-tight mb-6">Rencana menuju imtihan</h1>
            <PlanView m={m} save={save} onEdit={() => { setExams(m.exams); setMode(m.mode); setEditing(true); }}/>
          </>
        )}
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
      <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-4 flex flex-wrap items-center justify-between gap-3" data-im-card-cta>
        <div className="min-w-0"><div className="text-sm font-semibold text-ink">📅 Mode Imtihan</div><div className="text-[12.5px] text-ink-muted">Masukkan jadwal imtihanmu, Talqeeh susun rencana belajar harian sampai hari H.</div></div>
        <button onClick={() => window.navigate?.('/mode-imtihan')} className="btn btn-primary text-sm px-4 py-2">Aktifkan</button>
      </div>
    </div>
  );
  const upcoming = m.exams.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (!upcoming.length) return null;
  const next = upcoming[0], done = m.done || {};
  const todays = m.tasks.filter(t => t.date === today);
  const left = todays.filter(t => !done[t.id]);
  const examById = Object.fromEntries(m.exams.map(e => [e.id, e]));
  return (
    <div className="container-x mb-6">
      <div className="rounded-2xl border border-gold-500/30 p-4 md:p-5" style={{ background: 'linear-gradient(135deg, rgba(201,168,106,0.10), rgba(16,185,129,0.05))' }} data-im-card>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0"><div className="text-[11px] uppercase tracking-[0.2em] text-gold-300">Mode Imtihan</div>
            <div className="text-sm text-ink mt-0.5"><b className="text-lg tabular-nums">H-{daysBetween(today, next.date)}</b> menuju <bdi>{next.maddah}</bdi></div></div>
          <button onClick={() => window.navigate?.('/mode-imtihan')} className="text-[12.5px] text-gold-300 underline shrink-0">Lihat rencana</button>
        </div>
        {m.start > today ? <p className="text-[12.5px] text-ink-muted mt-2">Rencana mulai {fmt(m.start)}.</p>
          : todays.length === 0 ? <p className="text-[12.5px] text-ink-muted mt-2">Tidak ada tugas hari ini.</p>
          : left.length === 0 ? <p className="text-[12.5px] text-emerald-300 mt-2">✓ Semua tugas hari ini selesai. Barakallahu fiik!</p>
          : (
            <div className="mt-3 space-y-1.5">
              {left.slice(0, 3).map(t => (
                <div key={t.id} className="flex items-center gap-2.5 text-sm">
                  <button onClick={() => save({ ...m, done: { ...done, [t.id]: true } })} aria-label="Tandai selesai" className="w-5 h-5 shrink-0 rounded border border-white/25 hover:border-gold-300"/>
                  <button onClick={() => openImtihanTask(t, examById[t.examId])} className="text-left text-ink hover:text-gold-200 min-w-0 truncate"><bdi>{t.maddah}</bdi> · {t.title}</button>
                </div>
              ))}
              <div className="text-[11.5px] text-ink-soft">{todays.length - left.length}/{todays.length} tugas hari ini selesai</div>
            </div>
          )}
      </div>
    </div>
  );
};

Object.assign(window, { ModeImtihanPage, ImtihanModeCard, readImtihanMode, openImtihanTask });
export default ModeImtihanPage;
