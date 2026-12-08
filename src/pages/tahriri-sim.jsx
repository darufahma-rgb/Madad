/* Talqeeh — Simulasi ujian tahriri (tulis), padanan simulasi syafawi untuk ujian tulis Al-Azhar.
   Alur: pilih jumlah soal & waktu → mengerjakan seperti lembar ujian (timer, tulis jawaban per soal, boleh bolak-balik)
   → dikumpulkan → tiap jawaban dinilai duktur AI (action 'grade', paralel, hasilnya masuk riwayat Latihan Tahriri)
   → laporan: skor 0–100 + predikat Azhar, lima aspek, nilai & koreksi tiap soal, jawaban model, saran
   (action 'tahriri-report'). Soal diambil dari soal tahriri materi itu (set.essays); yang belum pernah dikerjakan atau
   nilainya paling rendah diutamakan. Draf jawaban disimpan di perangkat supaya ujian bisa dilanjutkan. */
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { isTransientOcrError } from '../ocr-pool.js';
import { pickQuestions, runLimited } from '../tahriri-utils.js';

const MAX_ANSWER = 4000;
const MIN_ANSWER = 10;     // sama dengan batas server (action 'grade')
const COUNTS = [3, 5];
const TIMES = [[30, '30 menit'], [45, '45 menit'], [60, '60 menit'], [0, 'Tanpa batas']];
const draftKey = (setId) => `talqeeh_tahriri_sim:${setId}`;
const ASPEK = [['isi', 'Isi & poin kunci'], ['istilah', "Ta'rif & istilah"], ['dalil', 'Dalil'], ['sistematika', 'Sistematika jawaban'], ['bahasa_arab', 'Bahasa Arab']];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

const readDraft = (setId) => { try { const d = JSON.parse(localStorage.getItem(draftKey(setId)) || 'null'); return d && Array.isArray(d.order) && d.order.length ? d : null; } catch { return null; } };
const writeDraft = (setId, d) => { try { localStorage.setItem(draftKey(setId), JSON.stringify(d)); } catch {} };
const clearDraft = (setId) => { try { localStorage.removeItem(draftKey(setId)); } catch {} };

const taqdirColor = (skor) => (skor >= 75 ? '#3ecf8e' : skor >= 50 ? '#e8c46a' : '#f87171');

const TahririReport = ({ report, rows, onAgain, onClose, onAsk }) => {
  const [open, setOpen] = useState(0);
  const color = taqdirColor(report.skor);
  // Koreksi bahasa dari semua soal, tanpa duplikat.
  const fixes = [];
  rows.forEach(r => (r.koreksi_bahasa || []).forEach(k => { if (!fixes.some(f => f.salah === k.salah)) fixes.push(k); }));
  const weakest = rows.filter(r => r.answered).sort((a, b) => a.skor - b.skor)[0];
  return (
    <div className="w-full max-w-2xl mx-auto" data-tahriri-report>
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.22em] text-gold-400">Laporan simulasi tahriri</div>
        <div className="relative w-40 h-40 mx-auto mt-4">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(report.skor / 100) * 327} 327`}/>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-display text-5xl font-bold text-ink tabular-nums">{report.skor}</div>
            <div className="text-xl text-gold-300" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{report.taqdir}</div>
          </div>
        </div>
        {report.ringkasan && <p className="text-sm text-ink-muted mt-3 max-w-md mx-auto">{report.ringkasan}</p>}
        <div className="flex justify-center gap-2 mt-3 text-xs text-ink-soft flex-wrap">
          <span className="rounded-full border border-white/10 px-2.5 py-1">{report.answered} dari {report.questions} soal dijawab</span>
          {report.seconds > 0 && <span className="rounded-full border border-white/10 px-2.5 py-1">{mmss(report.seconds)} menit mengerjakan</span>}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5">
        {ASPEK.map(([k, label]) => (
          <div key={k} className="flex items-center gap-3" data-aspek={k}>
            <span className="w-32 text-sm text-ink-muted flex-shrink-0">{label}</span>
            <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${report.aspek[k] * 10}%`, background: report.aspek[k] >= 7 ? '#3ecf8e' : report.aspek[k] >= 5 ? '#e8c46a' : '#f87171' }}/></div>
            <span className="w-10 text-right text-sm font-semibold text-ink tabular-nums">{report.aspek[k]}/10</span>
          </div>
        ))}
      </div>
      {report.pola && <p className="mt-3 text-sm text-ink-muted rounded-xl border border-gold-500/25 bg-gold-500/[0.06] px-3.5 py-2.5"><b className="text-gold-300">Pola yang berulang: </b>{report.pola}</p>}

      <div className="mt-5">
        <div className="text-sm font-semibold text-ink mb-2">Nilai tiap soal</div>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03]" data-soal-row={i}>
              <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center gap-3 p-3.5 text-left">
                <span className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 tabular-nums"
                  style={{ background: !r.answered ? 'rgba(255,255,255,0.06)' : r.skor >= 7 ? 'rgba(62,207,142,0.18)' : r.skor >= 5 ? 'rgba(232,196,106,0.18)' : 'rgba(248,113,113,0.18)', color: !r.answered ? '#9ca3af' : r.skor >= 7 ? '#3ecf8e' : r.skor >= 5 ? '#e8c46a' : '#f87171' }}>{r.answered ? r.skor : '–'}</span>
                <span dir="rtl" className="flex-1 text-ink text-right line-clamp-2" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 16, lineHeight: 1.8 }}>{r.soal_ar}</span>
              </button>
              {open === i && (
                <div className="px-3.5 pb-4 space-y-3 text-sm border-t border-white/[0.07] pt-3">
                  {!r.answered && <p className="text-ink-muted">Soal ini tidak dijawab (skor 0). Jawaban model ada di bawah.</p>}
                  {r.answered && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-1">Jawabanmu</div>
                      <div dir="auto" className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-ink whitespace-pre-wrap max-h-48 overflow-y-auto" style={{ fontSize: /[؀-ۿ]/.test(r.answer) ? 17 : 14, fontFamily: /[؀-ۿ]/.test(r.answer) ? '"Noto Naskh Arabic", serif' : 'inherit' }}>{r.answer}</div>
                    </div>
                  )}
                  {r.sudah_benar?.length > 0 && <div><div className="text-emerald-300 font-medium mb-1">Sudah benar</div><ul className="list-disc pl-4 text-ink-muted space-y-0.5">{r.sudah_benar.map((x, k) => <li key={k}>{x}</li>)}</ul></div>}
                  {r.kurang?.length > 0 && <div><div className="text-gold-300 font-medium mb-1">Yang kurang</div><ul className="list-disc pl-4 text-ink-muted space-y-0.5">{r.kurang.map((x, k) => <li key={k}>{x}</li>)}</ul></div>}
                  {r.tips && <p className="text-ink-muted"><b className="text-ink">Tips: </b>{r.tips}</p>}
                  {r.jawaban_model && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-1">Jawaban model</div>
                      <div dir="auto" className="rounded-xl bg-emerald-500/[0.06] border border-emerald-500/25 p-3 text-ink whitespace-pre-wrap" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17, lineHeight: 1.9 }}>{r.jawaban_model}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {fixes.length > 0 && (
        <div className="mt-5 rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-4">
          <div className="text-sm font-semibold text-ink mb-2">Perbaiki ungkapan Arab</div>
          <div className="space-y-2">
            {fixes.slice(0, 6).map((p, i) => (
              <div key={i} className="text-sm">
                <div dir="rtl" className="flex flex-wrap justify-end items-center gap-2" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17 }}>
                  <span className="line-through text-rose-300/80">{p.salah}</span><span className="text-ink-soft">←</span><span className="text-emerald-300">{p.benar}</span>
                </div>
                {p.alasan && <div className="text-xs text-ink-muted mt-0.5">{p.alasan}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3 mt-5">
        {[['Kekuatan', report.kekuatan, 'text-emerald-300'], ["Saran muraja'ah", report.saran, 'text-gold-300']].map(([t, list, c]) => list?.length > 0 && (
          <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className={`text-sm font-semibold mb-1.5 ${c}`}>{t}</div>
            <ul className="space-y-1 text-sm text-ink-muted list-disc pl-4">{list.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-3 mt-6 pb-2">
        <button onClick={onAgain} className="btn btn-primary px-6 py-2.5 text-sm" data-tahriri-again>Simulasi lagi</button>
        {onAsk && weakest && weakest.skor < 8 && (
          <button onClick={() => onAsk(`Bantu aku memahami soal tahriri ini, jawabanku masih kurang:\n\n${weakest.soal_ar}\n(${weakest.soal_id || ''})\n\nYang kurang dari jawabanku: ${(weakest.kurang || []).join('; ') || '-'}`)} className="btn btn-ghost px-5 py-2.5 text-sm">Tanya tutor soal terlemah</button>
        )}
        <button onClick={onClose} className="btn btn-ghost px-6 py-2.5 text-sm">Selesai</button>
      </div>
    </div>
  );
};

/* set: materi AI Partner (butuh set.essays). onAsk: (teks) => buka tab tutor (opsional). */
const TahririSim = ({ set, setSet, onClose, onAsk }) => {
  const toast = useToast();
  const essays = set.essays || [];
  const draft0 = useRef(readDraft(set.id)).current;
  const [phase, setPhase] = useState(draft0 ? 'resume' : 'intro');   // intro | resume | exam | grading | report | error
  const [count, setCount] = useState(Math.min(essays.length, 3) || 1);
  const [minutes, setMinutes] = useState(45);
  const [order, setOrder] = useState([]);              // indeks soal (di set.essays) untuk sesi ini
  const [answers, setAnswers] = useState({});          // indeks soal → teks
  const [cur, setCur] = useState(0);
  const [left, setLeft] = useState(null);              // detik tersisa; null = tanpa batas
  const [gradeInfo, setGradeInfo] = useState({ done: 0, total: 0, stage: 'grade' });
  const [err, setErr] = useState('');
  const [report, setReport] = useState(null);
  const [rows, setRows] = useState([]);
  const deadline = useRef(null);
  const spent = useRef(0);                              // detik yang sudah dipakai mengerjakan (ikut tersimpan di draf)
  const limitRef = useRef(45);
  const graded = useRef({});                            // indeks soal → hasil penilaian (tidak dinilai/ditagih ulang saat "Coba lagi")
  const answersRef = useRef({});
  answersRef.current = answers;
  const curRef = useRef(0);
  curRef.current = cur;
  const orderRef = useRef([]);
  orderRef.current = order;
  const submittedRef = useRef(false);
  const counts = [...new Set([...COUNTS.filter(n => n <= essays.length), ...(essays.length && essays.length < 5 ? [essays.length] : [])])].sort((a, b) => a - b);

  // Simpan draf tiap perubahan jawaban & tiap 10 detik (sisa waktu).
  const persist = () => {
    if (phase !== 'exam') return;
    writeDraft(set.id, { order: orderRef.current, answers: answersRef.current, cur: curRef.current, limit: limitRef.current, left: deadline.current ? Math.max(0, Math.round((deadline.current - Date.now()) / 1000)) : null, spent: spent.current });
  };
  useEffect(() => { persist(); }, [answers, cur, phase]);
  useEffect(() => {
    if (phase !== 'exam') return undefined;
    const t = setInterval(() => {
      spent.current += 1;
      if (deadline.current) {
        const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
        setLeft(s);
        if (s <= 0 && !submittedRef.current) { toast.push('Waktu habis — jawabanmu dikumpulkan otomatis.'); submit(true); }
      }
      if (spent.current % 10 === 0) persist();
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  const start = () => {
    const picked = pickQuestions(essays, set.essay_attempts, count);
    limitRef.current = minutes;
    spent.current = 0; submittedRef.current = false; graded.current = {};
    deadline.current = minutes ? Date.now() + minutes * 60000 : null;
    setOrder(picked); setAnswers({}); setCur(0); setLeft(minutes ? minutes * 60 : null); setPhase('exam');
    window.markMethod?.('retrieval-practice');
  };
  const resume = () => {
    const d = draft0;
    limitRef.current = d.limit || 0;
    spent.current = d.spent || 0; submittedRef.current = false; graded.current = {};
    deadline.current = d.left != null ? Date.now() + d.left * 1000 : null;
    setOrder(d.order.filter(i => essays[i])); setAnswers(d.answers || {}); setCur(Math.min(d.cur || 0, d.order.length - 1)); setLeft(d.left); setPhase('exam');
  };
  const discard = () => { clearDraft(set.id); setPhase('intro'); };

  const answerOf = (i) => String(answersRef.current[i] || '');
  const isAnswered = (i) => answerOf(i).trim().length >= MIN_ANSWER;

  const grade = async (i) => {
    if (graded.current[i]) return graded.current[i];
    let d;
    for (let attempt = 0; ; attempt++) {
      d = await aiCall('grade', { set_id: set.id, index: i, answer: answerOf(i).trim() });
      if (attempt < 2 && isTransientOcrError(d)) { await sleep(1500 * (attempt + 1)); continue; }
      break;
    }
    if (!d.ok) { const e = new Error(d.error || 'Gagal menilai jawaban'); e.upgrade = d.upgrade; throw e; }
    graded.current[i] = d.data;
    setSet(s => ({ ...s, essay_attempts: [...(s.essay_attempts || []), d.data], progress: { ...(s.progress || {}), essays_done: true } }));
    return d.data;
  };

  const submit = async (auto = false) => {
    if (submittedRef.current && phase !== 'error') return;
    const unanswered = order.filter(i => !isAnswered(i)).length;
    if (!auto && unanswered === order.length) { toast.push(`Tulis dulu minimal satu jawaban (≥ ${MIN_ANSWER} huruf).`); return; }
    if (!auto && unanswered > 0 && !window.confirm(`${unanswered} soal belum dijawab dan akan bernilai 0. Kumpulkan sekarang?`)) return;
    if (unanswered === order.length) { setErr('Belum ada jawaban yang bisa dinilai.'); setPhase('error'); return; }
    submittedRef.current = true;
    const secondsUsed = spent.current;
    setErr(''); setPhase('grading');
    const todo = order.filter(isAnswered);
    setGradeInfo({ done: todo.filter(i => graded.current[i]).length, total: todo.length, stage: 'grade' });
    try {
      await runLimited(todo, 3, async (i) => {
        await grade(i);
        setGradeInfo(g => ({ ...g, done: todo.filter(x => graded.current[x]).length }));
      });
      setGradeInfo(g => ({ ...g, stage: 'report' }));
      const results = order.map(i => {
        const e = essays[i], g = graded.current[i];
        return g ? { index: i, answered: true, answer: answerOf(i).trim(), skor: g.skor, sudah_benar: g.sudah_benar, kurang: g.kurang, koreksi_bahasa: g.koreksi_bahasa } : { index: i, answered: false };
      });
      const d = await aiCall('tahriri-report', { set_id: set.id, results, seconds: secondsUsed, limit: limitRef.current });
      if (!d.ok) throw new Error(d.error || 'Gagal membuat laporan');
      setRows(order.map(i => {
        const e = essays[i], g = graded.current[i];
        return { soal_ar: e.soal_ar, soal_id: e.soal_id, jawaban_model: e.jawaban_model, answered: !!g, answer: answerOf(i).trim(), skor: g ? g.skor : 0, sudah_benar: g?.sudah_benar || [], kurang: g?.kurang || [], koreksi_bahasa: g?.koreksi_bahasa || [], tips: g?.tips || '' };
      }));
      setReport(d.report); setPhase('report');
      clearDraft(set.id);
      setSet(s => ({ ...s, progress: { ...(s.progress || {}), tahriri_done: true, tahriri_reports: [{ skor: d.report.skor, taqdir: d.report.taqdir, at: d.report.at }, ...(s.progress?.tahriri_reports || [])].slice(0, 10) } }));
      window.refreshAiStatus?.();
    } catch (e) {
      setErr(e.message || 'Gagal menilai. Coba lagi.');
      setPhase('error');
    }
  };

  const close = () => {
    if (phase === 'grading' && !window.confirm('Penilaian sedang berjalan. Kalau ditutup sekarang, nilai tiap soal tetap tersimpan di Latihan Tahriri, tetapi laporan simulasinya tidak akan tampil. Tutup juga?')) return;
    if (phase === 'exam') { persist(); toast.push('Ujian disimpan. Kamu bisa melanjutkannya nanti.'); }
    onClose();
  };

  const q = essays[order[cur]];
  const answeredCount = order.filter(isAnswered).length;
  const low = left != null && left <= 300;
  const inExam = phase === 'exam';

  return createPortal(
    <div className="fixed inset-0 z-[130] flex flex-col" style={{ height: '100dvh', background: 'radial-gradient(900px 600px at 50% 0%, rgba(201,168,106,0.10), transparent 60%), #0b0e0c' }} data-tahriri-sim>
      {/* Kepala */}
      <div className="shrink-0 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 md:pt-6">
        <div className="flex items-center justify-between gap-3 max-w-2xl w-full mx-auto">
          <div className="min-w-0">
            <div className="text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-gold-400">Simulasi tahriri · ujian tulis</div>
            <div className="text-sm text-ink truncate"><bdi>{set.title}</bdi></div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {inExam && left != null && (
              <span className={`text-sm font-semibold tabular-nums rounded-full border px-3 py-1 ${low ? 'border-rose-400/60 text-rose-300 bg-rose-500/10' : 'border-white/15 text-ink'}`} data-tahriri-timer>⏱ {mmss(left)}</span>
            )}
            <button onClick={close} aria-label="Tutup" className="w-9 h-9 md:w-10 md:h-10 rounded-full border border-white/10 text-ink-muted hover:text-ink">✕</button>
          </div>
        </div>
      </div>

      {/* Isi */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4" data-tahriri-body>
        <div className="max-w-2xl w-full mx-auto py-3 md:py-6">
          {phase === 'resume' && (
            <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-5 text-center mt-6" data-tahriri-resume>
              <h2 className="font-display text-xl font-semibold text-ink">Ada ujian yang belum selesai</h2>
              <p className="text-sm text-ink-muted mt-2">{draft0.order.length} soal · {Object.values(draft0.answers || {}).filter(a => String(a).trim().length >= MIN_ANSWER).length} sudah dijawab{draft0.left != null ? ` · sisa waktu ${mmss(draft0.left)}` : ''}.</p>
              <div className="flex gap-2 justify-center mt-5 flex-wrap">
                <button onClick={resume} className="btn btn-primary px-6 py-3 text-sm" data-tahriri-resume-go>Lanjutkan ujian</button>
                <button onClick={discard} className="btn btn-ghost px-5 py-3 text-sm">Mulai yang baru</button>
              </div>
            </div>
          )}

          {phase === 'intro' && (
            <div className="mt-4">
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-gold-500/12 border border-gold-500/30"><Icon name="pen" className="w-7 h-7" style={{ stroke: '#e8c46a' }}/></div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink mt-4">Simulasi ujian tahriri</h2>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed max-w-md mx-auto">Kerjakan soal tulis seperti di kertas ujian: ada waktu, jawab per soal, lalu kumpulkan. Di akhir kamu dapat laporan: nilai ala Azhar, lima aspek, nilai tiap soal, jawaban model, dan koreksi bahasa Arabmu.</p>
              </div>
              {essays.length === 0 ? (
                <p className="text-sm text-amber-200 text-center mt-6">Materi ini belum punya soal tahriri. Buat dulu di tab Latihan Tahriri.</p>
              ) : (
                <div className="mt-6 space-y-5">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">Jumlah soal</div>
                    <div className="flex gap-2 flex-wrap">
                      {counts.map(n => (
                        <button key={n} onClick={() => setCount(n)} data-count={n}
                          className={`px-4 py-2.5 rounded-xl border text-sm font-medium ${count === n ? 'border-gold-400/60 bg-gold-500/10 text-gold-200' : 'border-white/15 text-ink-muted hover:bg-white/5'}`}>{n} soal</button>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-soft mt-2">Soal yang belum pernah kamu kerjakan atau nilainya paling rendah diutamakan.</p>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">Waktu</div>
                    <div className="flex gap-2 flex-wrap">
                      {TIMES.map(([m, label]) => (
                        <button key={m} onClick={() => setMinutes(m)} data-minutes={m}
                          className={`px-4 py-2.5 rounded-xl border text-sm font-medium ${minutes === m ? 'border-gold-400/60 bg-gold-500/10 text-gold-200' : 'border-white/15 text-ink-muted hover:bg-white/5'}`}>{label}</button>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-soft mt-2">Waktu habis → jawabanmu otomatis dikumpulkan. Ujian yang ditutup di tengah jalan disimpan dan bisa dilanjutkan.</p>
                  </div>
                  <button onClick={start} className="btn btn-primary w-full sm:w-auto px-8 py-3.5 text-sm" data-tahriri-start>✍️ Mulai ujian</button>
                </div>
              )}
            </div>
          )}

          {inExam && q && (
            <div data-tahriri-exam>
              <div className="flex gap-1.5 flex-wrap mb-3">
                {order.map((i, k) => (
                  <button key={i} onClick={() => setCur(k)} aria-label={`Soal ${k + 1}`} data-pill={k}
                    className={`w-9 h-9 rounded-full text-sm font-semibold border tabular-nums ${k === cur ? 'border-gold-400 bg-gold-500/20 text-gold-100' : isAnswered(i) ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-white/15 text-ink-muted'}`}>{k + 1}</button>
                ))}
                <span className="ml-auto text-xs text-ink-soft self-center">{answeredCount}/{order.length} terjawab</span>
              </div>
              <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] px-4 py-3.5" data-tahriri-question>
                <div className="flex items-center gap-2 mb-1.5"><Pill tone="gold">Soal {cur + 1} dari {order.length}</Pill>{q.jenis && <Pill>{q.jenis}</Pill>}</div>
                <div dir="rtl" className="text-ink text-[20px] md:text-[24px]" style={{ fontFamily: '"Noto Naskh Arabic", serif', lineHeight: 1.9 }}>{q.soal_ar}</div>
                {q.soal_id && <div className="text-[13px] md:text-sm text-ink-muted mt-1 leading-relaxed">{q.soal_id}</div>}
              </div>
              <textarea value={answers[order[cur]] || ''} onChange={e => setAnswers(a => ({ ...a, [order[cur]]: e.target.value }))} rows={9} maxLength={MAX_ANSWER} dir="auto" data-tahriri-answer
                placeholder="Tulis jawabanmu di sini — boleh bahasa Arab atau Indonesia. Tulis seperti di kertas ujian: muqaddimah, isi, dalil, khatimah."
                className={`${aiInputClass} leading-relaxed mt-3`} style={{ fontSize: hasArabic(answers[order[cur]]) ? 19 : 15, fontFamily: hasArabic(answers[order[cur]]) ? '"Noto Naskh Arabic", serif' : 'inherit', minHeight: 200 }}/>
              <div className="text-[11px] text-ink-soft mt-1.5 flex justify-between"><span>{(answers[order[cur]] || '').length}/{MAX_ANSWER}</span><span>Disimpan otomatis di perangkat ini</span></div>
            </div>
          )}

          {phase === 'grading' && (
            <div className="mt-8 flex flex-col items-center text-center" data-tahriri-grading>
              {gradeInfo.stage === 'grade'
                ? <AiProgress kind="grade" streamed={gradeInfo.total ? gradeInfo.done / gradeInfo.total : undefined} eta={Math.max(20, Math.ceil(gradeInfo.total / 3) * 25)} label={`Duktur menilai jawabanmu (${gradeInfo.done} dari ${gradeInfo.total} selesai)`} className="w-full max-w-md"/>
                : <AiProgress key="rep" kind="report" label="Menyusun laporan simulasimu" eta={20} className="w-full max-w-md"/>}
              <p className="text-xs text-ink-soft mt-3 max-w-sm">Tiap jawaban dinilai terpisah (3 sekaligus). Jangan tutup halaman ini.</p>
            </div>
          )}

          {phase === 'error' && (
            <div className="mt-8 text-center">
              <p className="text-sm text-rose-300" role="alert">{err}</p>
              <div className="flex gap-2 justify-center mt-4 flex-wrap">
                <button onClick={() => { submittedRef.current = false; submit(true); }} className="btn btn-primary px-5 py-2.5 text-sm" data-tahriri-retry>Coba lagi</button>
                <button onClick={() => { setPhase('exam'); submittedRef.current = false; }} className="btn btn-ghost px-5 py-2.5 text-sm">Kembali ke jawabanku</button>
              </div>
              <p className="text-[11px] text-ink-soft mt-3">Jawaban yang sudah dinilai tidak dinilai ulang.</p>
            </div>
          )}

          {phase === 'report' && report && (
            <TahririReport report={report} rows={rows} onAsk={onAsk ? (t) => { onClose(); onAsk(t); } : null}
              onAgain={() => { setReport(null); setRows([]); setPhase('intro'); }} onClose={onClose}/>
          )}
        </div>
      </div>

      {/* Tombol bawah (ujian): selalu terlihat */}
      {inExam && q && (
        <div className="shrink-0 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur" style={{ borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(11,14,12,0.92)' }} data-tahriri-footer>
          <div className="max-w-2xl mx-auto flex items-center gap-2">
            <button onClick={() => setCur(c => Math.max(0, c - 1))} disabled={cur === 0} className="btn btn-ghost px-4 py-3 text-sm disabled:opacity-40" aria-label="Soal sebelumnya">‹</button>
            {cur < order.length - 1
              ? <button onClick={() => setCur(c => c + 1)} className="btn btn-ghost flex-1 py-3 text-sm" data-tahriri-next>Soal berikutnya ›</button>
              : <span className="flex-1 text-center text-xs text-ink-soft">Soal terakhir</span>}
            <button onClick={() => submit(false)} className="btn btn-primary px-5 py-3 text-sm" data-tahriri-submit>Kumpulkan</button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
};

Object.assign(window, { TahririSim });
export default TahririSim;
