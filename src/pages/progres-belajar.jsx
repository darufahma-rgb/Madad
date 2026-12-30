import React, { useEffect, useRef, useState } from 'react';
import { t, uiLang } from '../i18n.js';
import AiRichText, { AiInline } from '../components/AiRichText.jsx';
import { dateInputValue, daysUntil, materialStatus, readStudyProgress, recordTahriri, reviewQueue, tahririSeries, updateStudyProgress } from '../study-progress.js';

const DATE_LOCALE = { id: 'id-ID', ms: 'ms-MY', en: 'en-GB' }[uiLang()] || 'id-ID';
const dateLabel = value => new Date(value).toLocaleDateString(DATE_LOCALE, { day: 'numeric', month: 'short' });
const section = 'card-glass p-5 md:p-6 space-y-4';
const field = 'w-full rounded-xl border border-white/15 bg-bg-1 text-ink p-3 text-sm';
const action = 'btn btn-primary text-sm px-4 py-2';
const secondary = 'btn btn-ghost text-sm px-4 py-2';

function useStudyData(owner) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [local, setLocal] = useState(() => readStudyProgress(owner));
  useEffect(() => {
    const refresh = () => setLocal(readStudyProgress(owner));
    window.addEventListener('talqeeh:study-progress', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('talqeeh:study-progress', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [owner]);
  useEffect(() => {
    let active = true;
    setError(false);
    window.aiCall('list', {}).then(result => {
      if (!active) return;
      if (result?.ok && Array.isArray(result.data)) setData(result.data);
      else setError(true);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [owner, retry]);
  return { data, local, error, reload: () => setRetry(value => value + 1) };
}

const Feedback = ({ attempt }) => (
  <div className="space-y-3 text-sm text-ink-muted" data-study-feedback>
    <p className="font-semibold text-ink">{t("Nilai {score}/10", { score: attempt.score })}</p>
    {[[t('Sudah tepat'), attempt.correct], [t('Perlu dilengkapi'), attempt.missing]].map(([label, items]) => items.length > 0 && (
      <div key={label}><p className="font-medium text-ink">{label}</p><ul className="list-disc ps-5">{items.map((item, index) => <li key={index}><AiInline text={item}/></li>)}</ul></div>
    ))}
    {!!attempt.language.length && <div><p className="font-medium text-ink">{t("Koreksi bahasa")}</p><ul className="list-disc ps-5">{attempt.language.map((item, i) => <li key={i}><bdi>{item.salah}</bdi> → <bdi>{item.benar}</bdi></li>)}</ul></div>}
    {attempt.tips && <p><AiInline text={attempt.tips}/></p>}
  </div>
);

function ReviewAnswer({ item, owner, onClose }) {
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const q = item.question;
  const submit = async event => {
    event.preventDefault();
    if (busy || answer.trim().length < 10) return;
    setBusy(true);
    setError('');
    try {
      const text = answer.trim();
      if (q.origin === 'materi') {
        const current = await window.aiCall('get', { set_id: item.setId });
        if (!current?.ok) throw new Error(current?.error || t('Materi belum bisa dimuat. Coba lagi.'));
        const essay = current.data?.essays?.[q.index];
        if (essay?.soal_ar !== q.soal_ar || (essay?.jawaban_model || '') !== q.ref) {
          throw new Error(t('Soal materi sudah diperbarui. Mulai latihan baru dari materi ini.'));
        }
      }
      const response = q.origin === 'materi'
        ? await window.aiCall('grade', { set_id: item.setId, index: q.index, answer: text })
        : await window.aiCall('grade-soal', { soal_ar: q.soal_ar, soal_id: q.soal_id, ref: q.ref, maddah: q.maddah, tahun: q.tahun, answer: text });
      if (!response?.ok) throw new Error(response?.error || t('Jawaban belum bisa dinilai. Coba lagi.'));
      const g = response.data;
      const saved = recordTahriri(owner, { at: g.at, title: item.title, setId: item.setId, questions: [{ ...g, key: q.key, q, answered: true }] });
      setResult({ score: g.skor, correct: g.sudah_benar || [], missing: g.kurang || [], language: g.koreksi_bahasa || [], tips: g.tips || '' });
      if (!saved) setError(t('Hasil tampil di sini, tetapi browser gagal menyimpannya ke riwayat perangkat.'));
      window.refreshAiStatus?.();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="rounded-xl border border-emerald-500/30 p-4 space-y-3" data-study-review>
      <h3 ref={heading} tabIndex={-1} className="font-semibold text-ink">{t("Jawab ulang")} · <bdi>{item.title}</bdi></h3>
      <p dir="auto" className="text-ink whitespace-pre-wrap">{q.soal_ar}</p>
      {q.soal_id && <p className="text-sm text-ink-muted">{q.soal_id}</p>}
      {result ? <>
        <p className="text-sm text-ink-muted">{t("Percobaan sebelumnya {score}/10", { score: item.score })}</p>
        <Feedback attempt={result}/>
        {q.ref && <details className="text-sm text-ink-muted"><summary className="cursor-pointer">{t("Lihat jawaban acuan")}</summary><AiRichText content={q.ref} size="sm" className="mt-2"/></details>}
      </> : <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm text-ink" htmlFor="study-review-answer">{t("Jawabanmu")}</label>
        <textarea id="study-review-answer" dir="auto" className={field} rows={5} maxLength={4000} value={answer} onChange={e => setAnswer(e.target.value)} disabled={busy}/>
        <button className={action} disabled={busy || answer.trim().length < 10}>{busy ? t('Menilai…') : t('Nilai jawaban')}</button>
      </form>}
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <button className={secondary} disabled={busy} onClick={onClose}>{result ? t('Selesai') : t('Tutup')}</button>
    </div>
  );
}

const subjectName = id => window.getMaddahById?.(id)?.name || window.getMahadMaddahById?.(id)?.name || (id === 'mandiri' ? t('Materi mandiri') : id);
const openQuiz = id => window.openSetTab(id, 'uji', 'quiz');

function StudyPlan({ owner }) {
  const { data, local, error, reload } = useStudyData(owner);
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState('');
  const [saveError, setSaveError] = useState('');
  const [review, setReview] = useState(null);
  const sets = data || [];
  const subjectIds = [...new Set(sets.map(set => set.maddah_id || 'mandiri'))];
  const active = subjectIds.includes(subject) ? subject : subjectIds[0];
  const queue = reviewQueue(tahririSeries(local.attempts), sets);
  const materials = sets.filter(set => (set.maddah_id || 'mandiri') === active)
    .map(set => ({ ...set, status: materialStatus(set, local.studied, queue) }));
  const tested = materials.filter(set => set.status === 'Teruji' || set.status === 'Perlu diulang').length;
  const due = queue.filter(item => item.ready && materials.some(set => set.id === item.setId));
  const quiz = materials.find(set => set.progress?.quiz_wrong?.length);
  const next = materials.find(set => set.status === 'Belum mulai') || materials.find(set => set.status === 'Dipelajari');
  const examDate = local.plans[active];
  const remaining = examDate ? daysUntil(examDate) : null;
  const pace = remaining != null && remaining >= 0 ? Math.ceil((materials.length - tested) / Math.max(1, remaining)) : 0;
  const save = event => {
    event.preventDefault();
    const targetDate = date || examDate;
    if (!active || !targetDate || daysUntil(targetDate) < 0) return;
    const ok = updateStudyProgress(owner, state => ({ ...state, plans: { ...state.plans, [active]: targetDate } }));
    setSaveError(ok ? '' : t('Target belum tersimpan. Cek pengaturan penyimpanan browser.'));
  };
  return <div className="space-y-5">
    {error && <p role="alert" className="text-sm text-rose-300">{t("Materi belum bisa dimuat.")} <button className="underline" onClick={reload}>{t("Coba lagi")}</button></p>}
    {!data && !error && <p role="status" className="text-ink-muted">{t("Memuat materi…")}</p>}
    {data && !sets.length && <div className={section}><p className="text-ink-muted">{t("Tambahkan materi untuk membuat peta kesiapan dan target imtihan.")}</p><button className={action} onClick={() => window.navigate('/ai-partner')}>{t("Buka AI Partner")}</button></div>}
    {!!active && <>
      <section className={section}>
        <h2 className="font-display text-xl font-semibold text-ink">{t("Target menuju imtihan")}</h2>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-sm text-ink-muted">{t("Maddah")}<select className={field} value={active} onChange={e => { setSubject(e.target.value); setDate(''); setSaveError(''); }}>{subjectIds.map(id => <option key={id} value={id}>{subjectName(id)}</option>)}</select></label>
          <label className="text-sm text-ink-muted">{t("Tanggal ujian")}<input type="date" required min={dateInputValue()} className={field} value={date || examDate || ''} onChange={e => setDate(e.target.value)}/></label>
          <button className={action}>{t("Simpan target")}</button>
        </form>
        {saveError && <p role="alert" className="text-sm text-rose-300">{saveError}</p>}
        {remaining != null && <p className="text-sm text-ink-muted">{remaining > 0 ? t('{n} hari menuju ujian', { n: remaining }) : remaining === 0 ? t('Ujian hari ini') : t('Tanggal ujian sudah lewat')}{pace > 0 && ' · ' + t('Target {n} materi belum teruji per hari', { n: pace })}</p>}
        <div className="rounded-xl border border-white/10 p-4 space-y-2">
          <h3 className="font-semibold text-ink">{t("Sesi hari ini")}</h3>
          {due.length ? <button className={secondary} onClick={() => setReview(due[0])}>{t("Jawab ulang {n} soal Tahriri", { n: due.length })}</button>
            : quiz ? <button className={secondary} onClick={() => openQuiz(quiz.id)}>{t("Ulang kuis")} · <bdi>{quiz.title}</bdi></button>
              : next ? <button className={secondary} onClick={() => next.status === 'Dipelajari' ? openQuiz(next.id) : window.openSetTab(next.id, 'pahami', 'talkhis')}>{next.status === 'Dipelajari' ? t('Uji') : t('Pelajari')} <bdi>{next.title}</bdi></button>
                : <p className="text-sm text-ink-muted">{t("Semua materi maddah ini sudah teruji. Lanjutkan latihan dengan Simulasi Tahriri atau Syafawi.")}</p>}
        </div>
      </section>
      <section className={section}>
        <h2 className="font-display text-xl font-semibold text-ink">{t("Peta kesiapan")} · <bdi>{subjectName(active)}</bdi></h2>
        <p className="text-sm text-ink-muted">{t("{n} dari {total} materi teruji. Cakupan dihitung dari materi AI Partner yang kamu unggah, termasuk bab yang dipisah saat unggah.", { n: tested, total: materials.length })}</p>
        <progress className="w-full h-2 accent-emerald-400" aria-label={t("Materi teruji")} value={tested} max={materials.length}/>
        <ul className="divide-y divide-white/10">{materials.map(set => <li key={set.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><button className="text-left text-sm text-ink hover:underline" onClick={() => window.navigate(`/ai-partner/${set.id}`)}><bdi>{set.title}</bdi></button><span className={`text-xs ${set.status === 'Perlu diulang' ? 'text-gold-400' : 'text-ink-muted'}`}>{t(set.status)}</span></li>)}</ul>
      </section>
    </>}
    <section className={section}>
      <h2 className="font-display text-xl font-semibold text-ink">{t("Antrean ulang")}</h2>
      {review && <ReviewAnswer key={review.id} item={review} owner={owner} onClose={() => setReview(null)}/>}
      {data && !queue.length && !sets.some(set => set.progress?.quiz_wrong?.length) && <p className="text-sm text-ink-muted">{t("Belum ada soal yang perlu diulang.")}</p>}
      {queue.slice(0, 12).map(item => <details key={item.id} className="rounded-xl border border-white/10 p-4 space-y-3">
        <summary className="cursor-pointer text-sm text-ink"><bdi>{item.title}</bdi> · {t('{n} poin perlu dilengkapi', { n: item.missing.length })} · {item.ready ? t('Siap diulang') : t('Ulang {date}', { date: dateLabel(item.due) })}</summary>
        <p dir="auto" className="text-sm text-ink">{item.question.soal_ar}</p>
        <Feedback attempt={item}/>
        <div className="flex flex-wrap gap-2"><button className={action} onClick={() => setReview(item)}>{t("Jawab ulang")}</button>{item.setId && <button className={secondary} onClick={() => window.openSetTab(item.setId, 'pahami', 'talkhis')}>{t("Buka materi")}</button>}</div>
      </details>)}
      {sets.filter(set => set.progress?.quiz_wrong?.length).map(set => <div key={set.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 p-4 text-sm text-ink-muted"><span><bdi>{set.title}</bdi> · {t("{n} soal kuis perlu diulang", { n: set.progress.quiz_wrong.length })}</span><button className={secondary} onClick={() => openQuiz(set.id)}>{t("Buka kuis")}</button></div>)}
    </section>
  </div>;
}

export function ProgresBelajarPage() {
  const { session } = useAuth();
  if (!session?.code) return null;
  return <main className="container-x py-8 md:py-12 pb-24 max-w-5xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-display text-3xl md:text-4xl font-semibold text-ink">{t("Progres Belajar")}</h1><p className="text-sm text-ink-muted mt-2">{t("Lihat materi yang perlu diuji dan tentukan latihan berikutnya.")}</p></div>
      <div className="flex flex-wrap gap-2"><button className={action} onClick={() => window.navigate('/murajaah')}>{t("Mulai muraja'ah")}</button><button className={secondary} onClick={() => window.navigate('/statistik')}>{t("Lihat Statistik")}</button></div>
    </header>
    <StudyPlan key={session.code} owner={session.code}/>
    <p className="text-xs text-ink-soft">{t("Target ujian, materi yang dibaca, dan koreksi per soal Tahriri tersimpan di browser ini.")}</p>
  </main>;
}

export function StudyTrends({ owner }) {
  const { data, local, error, reload } = useStudyData(owner);
  const [mode, setMode] = useState('tahriri');
  const [group, setGroup] = useState('');
  const sets = data || [];
  const history = sets.map(set => ({ id: set.id, title: set.title, reports: set.progress?.[`${mode}_reports`] || [] }))
    .filter(item => item.reports.length);
  if (mode === 'tahriri') {
    for (const title of new Set(local.bankReports.map(report => report.title))) {
      history.push({ id: `bank:${title}`, title, reports: local.bankReports.filter(report => report.title === title) });
    }
  }
  const selected = history.find(item => item.id === group) || history[0];
  const scores = [...(selected?.reports || [])].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const series = tahririSeries(local.attempts);
  const repeated = series.filter(items => items.length >= 2);
  const reviews = reviewQueue(series, sets);
  const tested = sets.filter(set => ['Teruji', 'Perlu diulang'].includes(materialStatus(set, local.studied, reviews))).length;
  return <section className={section}>
    <div className="flex flex-wrap justify-between gap-2"><h2 className="font-display text-xl font-semibold text-ink">{t("Tren latihan")}</h2><button className={secondary} onClick={() => window.navigate('/progres-belajar')}>{t("Buka Progres Belajar")}</button></div>
    {data && sets.length > 0 && <p className="text-sm text-ink-muted"><strong className="text-ink">{tested}/{sets.length}</strong> {t("materi teruji")} · <strong className="text-ink">{reviews.filter(item => item.ready).length}</strong> {t("soal Tahriri siap diulang")}</p>}
    <div className="flex flex-wrap gap-2">{['tahriri', 'syafawi'].map(key => <button key={key} aria-pressed={mode === key} className={`${mode === key ? action : secondary} capitalize`} onClick={() => { setMode(key); setGroup(''); }}>{key}</button>)}</div>
    {error && <p role="alert" className="text-sm text-rose-300">{t("Riwayat materi belum bisa dimuat.")} <button className="underline" onClick={reload}>{t("Coba lagi")}</button></p>}
    {!data && !error && <p role="status" className="text-sm text-ink-muted">{t("Memuat riwayat…")}</p>}
    {data && !selected && <p className="text-sm text-ink-muted">{t("Belum ada nilai {mode}.", { mode })} <button className="underline" onClick={() => window.navigate(`/${mode}`)}>{t("Mulai latihan")}</button></p>}
    {selected && <>
      <label className="block max-w-sm text-sm text-ink-muted">{t("Materi atau sumber soal")}<select className={field} value={selected.id} onChange={e => setGroup(e.target.value)}>{history.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <p className="text-xs text-ink-soft">{t("Nilai per sesi pada sumber yang sama. Pertanyaan setiap sesi bisa berbeda.")}</p>
      <ul className="space-y-2">{scores.slice(-10).map((r, i) => <li key={`${r.at}-${i}`} className="grid grid-cols-[4rem_1fr_3rem] gap-3 items-center text-xs text-ink-muted"><time dateTime={r.at}>{dateLabel(r.at)}</time><meter className="w-full accent-emerald-400" aria-label={t('Nilai sesi {date}', { date: dateLabel(r.at) })} min={0} max={100} value={r.skor}/><span className="text-right tabular-nums">{r.skor}/100</span></li>)}</ul>
    </>}
    {mode === 'tahriri' && <div className="border-t border-white/10 pt-4 space-y-3">
      <h3 className="font-semibold text-ink">{t("Bedah hasil Tahriri per soal")}</h3>
      <p className="text-sm text-ink-muted">{t("{n} dari {total} soal yang diulang mendapat nilai lebih tinggi.", { n: repeated.filter(items => items.at(-1).score > items[0].score).length, total: repeated.length })}</p>
      {!series.length && <p className="text-sm text-ink-soft">{t("Koreksi per soal mulai muncul setelah jawaban Tahriri berikutnya dinilai.")}</p>}
      {series.slice(0, 12).map(items => { const last = items.at(-1); return <details key={last.key} className="rounded-xl border border-white/10 p-4 space-y-3">
        <summary className="cursor-pointer text-sm text-ink"><bdi>{last.title}</bdi> · {items.length > 1 ? `${items[0].score}/10 → ${last.score}/10` : `${last.score}/10`}</summary>
        <p dir="auto" className="text-sm text-ink">{last.question.soal_ar}</p>
        <Feedback attempt={last}/>
      </details>; })}
    </div>}
  </section>;
}
