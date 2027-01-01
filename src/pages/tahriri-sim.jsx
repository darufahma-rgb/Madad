/* Talqeeh — Simulasi ujian tahriri (tulis), padanan simulasi syafawi untuk ujian tulis Al-Azhar.
   Dua sumber soal:
   - "Dari materimu": soal tahriri materi AI Partner (set.essays), dinilai dengan action 'grade' (hasilnya masuk riwayat Latihan Tahriri).
   - "Dari Bank Soal": soal imtihan tahun-tahun lalu (tabel bank_soal), dinilai dengan 'grade-soal' memakai jawaban resmi bank
     soal sebagai acuan bila ada.
   Alur: pilih sumber, jumlah soal & waktu → mengerjakan seperti lembar ujian (timer, tulis jawaban per soal, boleh bolak-balik)
   → dikumpulkan → tiap jawaban dinilai duktur AI (paralel, 3 sekaligus) → laporan: skor 0–100 + predikat Azhar, lima aspek,
   nilai & koreksi tiap soal, jawaban model/resmi, saran (action 'tahriri-report').
   Soal yang belum pernah dikerjakan / nilainya rendah / ditandai "masih bingung" diutamakan. Draf jawaban (satu ujian yang
   sedang berjalan) disimpan di perangkat supaya bisa dilanjutkan. */
import { ShareScoreButton } from '../score-card.jsx';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { materialQuestion, recordTahriri } from '../study-progress.js';
import { isTransientOcrError } from '../ocr-pool.js';
import { pickQuestions, runLimited, cleanSoalText, bankQuestions, bankMaddahs, bankWeakness, ESSAY_BATCH, MAX_ESSAYS } from '../tahriri-utils.js';
import { t } from '../i18n.js';
import AiRichText, { AiInline } from '../components/AiRichText.jsx';
import { ambilJawaban } from '../components/JawabanSoal.jsx';
import { statusJawaban, isiJawaban } from '../soal-jawaban.js';
import FotoJawaban from '../components/FotoJawaban.jsx';
import { sambungJawaban } from '../foto-jawaban.js';

const MAX_ANSWER = 4000;
const MIN_ANSWER = 10;     // sama dengan batas server (action 'grade' dan 'grade-soal')
const COUNTS = [3, 5];
const TIMES = [[30, t('{n} menit', { n: 30 })], [45, t('{n} menit', { n: 45 })], [60, t('{n} menit', { n: 60 })], [0, t('Tanpa batas')]];
const DRAFT_KEY = 'talqeeh_tahriri_sim';   // satu ujian yang sedang berjalan per perangkat
const ASPEK = [['isi', t('Isi & poin kunci')], ['istilah', t("Ta'rif & istilah")], ['dalil', t('Dalil')], ['sistematika', t('Sistematika jawaban')], ['bahasa_arab', t('Bahasa Arab')]];
const SOURCES = [
  ['materi', 'bookOpen', t('Dari materimu'), t('Soal tahriri yang AI susun dari muqarrar yang kamu unggah.')],
  ['bank', 'clipboard', t('Dari Bank Soal'), t('Soal imtihan tahun-tahun lalu dari Bank Soal Talqeeh.')],
];
const selectCls = 'w-full bg-white/[0.05] border border-white/15 rounded-xl px-3 py-2.5 text-sm text-ink focus:outline-none focus:border-gold-400/60';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

const readDraft = () => { try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); return d && Array.isArray(d.questions) && d.questions.length ? d : null; } catch { return null; } };
const writeDraft = (d) => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {} };
const clearDraft = () => { try { localStorage.removeItem(DRAFT_KEY); } catch {} };

const taqdirColor = (skor) => (skor >= 75 ? '#3ecf8e' : skor >= 50 ? '#e8c46a' : '#f87171');
const bestOf = (attempts, index) => (attempts || []).filter(a => a.index === index).reduce((m, a) => Math.max(m, a.skor), -1);

const TahririReport = ({ report, rows, onAgain, onClose, onAsk, onAskIdeal, title }) => {
  const [open, setOpen] = useState(0);
  const color = taqdirColor(report.skor);
  // Koreksi bahasa dari semua soal, tanpa duplikat.
  const fixes = [];
  rows.forEach(r => (r.koreksi_bahasa || []).forEach(k => { if (!fixes.some(f => f.salah === k.salah)) fixes.push(k); }));
  const weakest = rows.filter(r => r.answered).sort((a, b) => a.skor - b.skor)[0];
  return (
    <div className="w-full max-w-2xl mx-auto" data-tahriri-report>
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.22em] text-gold-400">{t('Laporan simulasi tahriri')}</div>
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
        {report.ringkasan && <p className="text-sm text-ink-muted mt-3 max-w-md mx-auto"><AiInline text={report.ringkasan}/></p>}
        <div className="mt-4 flex justify-center"><ShareScoreButton kind="tahriri" report={report} title={report.title || title} aspek={[['isi', t('Isi')], ['istilah', t('Istilah')], ['dalil', t('Dalil')], ['sistematika', t('Sistematika')], ['bahasa_arab', t('B. Arab')]].map(([k, l]) => [l, report.aspek?.[k] ?? 0])}/></div>
        <div className="flex justify-center gap-2 mt-3 text-xs text-ink-soft flex-wrap">
          <span className="rounded-full border border-white/10 px-2.5 py-1">{t('{done} dari {total} soal dijawab', { done: report.answered, total: report.questions })}</span>
          {report.seconds > 0 && <span className="rounded-full border border-white/10 px-2.5 py-1">{t('{time} menit mengerjakan', { time: mmss(report.seconds) })}</span>}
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
      {report.pola && <p className="mt-3 text-sm text-ink-muted rounded-xl border border-gold-500/25 bg-gold-500/[0.06] px-3.5 py-2.5"><b className="text-gold-300">{t('Pola yang berulang:')} </b><AiInline text={report.pola}/></p>}

      <div className="mt-5">
        <div className="text-sm font-semibold text-ink mb-2">{t('Nilai tiap soal')}</div>
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={r.key} className="rounded-2xl border border-white/10 bg-white/[0.03]" data-soal-row={i}>
              <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center gap-3 p-3.5 text-left">
                <span className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 tabular-nums"
                  style={{ background: !r.answered ? 'rgba(255,255,255,0.06)' : r.skor >= 7 ? 'rgba(62,207,142,0.18)' : r.skor >= 5 ? 'rgba(232,196,106,0.18)' : 'rgba(248,113,113,0.18)', color: !r.answered ? '#9ca3af' : r.skor >= 7 ? '#3ecf8e' : r.skor >= 5 ? '#e8c46a' : '#f87171' }}>{r.answered ? r.skor : '–'}</span>
                <span dir="rtl" className="flex-1 text-ink text-right line-clamp-2" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 16, lineHeight: 1.8 }}>{r.soal_ar}</span>
              </button>
              {open === i && (
                <div className="px-3.5 pb-4 space-y-3 text-sm border-t border-white/[0.07] pt-3">
                  {r.origin === 'bank' && r.q?.maddah && <p className="text-[11px] text-ink-soft">{r.q.maddah}{r.q.tahun ? ` · ${r.q.tahun}` : ''}{r.q.fashl ? ` · ${r.q.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}` : ''}</p>}
                  {!r.answered && <p className="text-ink-muted">{t('Soal ini tidak dijawab (skor 0).')}</p>}
                  {r.answered && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-1">{t('Jawabanmu')}</div>
                      <div dir="auto" className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-ink whitespace-pre-wrap max-h-48 overflow-y-auto" style={{ fontSize: /[؀-ۿ]/.test(r.answer) ? 17 : 14, fontFamily: /[؀-ۿ]/.test(r.answer) ? '"Noto Naskh Arabic", serif' : 'inherit' }}>{r.answer}</div>
                    </div>
                  )}
                  {r.sudah_benar?.length > 0 && <div><div className="text-emerald-300 font-medium mb-1">{t('Sudah benar')}</div><ul className="list-disc pl-4 text-ink-muted space-y-0.5">{r.sudah_benar.map((x, k) => <li key={k}><AiInline text={x}/></li>)}</ul></div>}
                  {r.kurang?.length > 0 && <div><div className="text-gold-300 font-medium mb-1">{t('Yang kurang')}</div><ul className="list-disc pl-4 text-ink-muted space-y-0.5">{r.kurang.map((x, k) => <li key={k}><AiInline text={x}/></li>)}</ul></div>}
                  {r.tips && <p className="text-ink-muted"><b className="text-ink">{t('Tips:')} </b><AiInline text={r.tips}/></p>}
                  {r.jawaban_model ? (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-1">{r.origin === 'bank' ? t('Jawaban resmi bank soal') : t('Jawaban model')}</div>
                      <div className="rounded-xl bg-emerald-500/[0.06] border border-emerald-500/25 p-3 md:p-4" data-jawaban-model><AiRichText content={r.jawaban_model} size="sm"/></div>
                    </div>
                  ) : r.status_resmi === 'terkunci' ? (
                    <p className="text-xs text-ink-muted">{t('Nilai soal ini memakai jawaban resmi Bank Soal. Teks jawabannya khusus member Library.')}</p>
                  ) : r.status_resmi === 'gagal' ? (
                    <p className="text-xs text-ink-muted">{t('Jawaban resmi belum bisa dimuat. Buka soal ini di Bank Soal untuk melihatnya.')}</p>
                  ) : r.origin === 'bank' && onAskIdeal && (
                    <div className="rounded-xl border border-gold-500/25 bg-gold-500/[0.06] p-3">
                      <p className="text-xs text-ink-muted mb-2">{t('Soal ini belum punya jawaban resmi di Bank Soal, jadi nilainya dari pengetahuan baku duktur AI (bisa lebih longgar). Minta jawaban ideal lengkapnya ke AI Partner untuk dicocokkan.')}</p>
                      <button onClick={() => onAskIdeal(r)} className="btn btn-primary text-xs px-4 py-2" data-ask-ideal>✨ {t('Minta jawaban ideal di AI Partner')}</button>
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
          <div className="text-sm font-semibold text-ink mb-2">{t('Perbaiki ungkapan Arab')}</div>
          <div className="space-y-2">
            {fixes.slice(0, 6).map((p, i) => (
              <div key={i} className="text-sm">
                <div dir="rtl" className="flex flex-wrap justify-end items-center gap-2" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17 }}>
                  <span className="line-through text-rose-300/80">{p.salah}</span><span className="text-ink-soft">←</span><span className="text-emerald-300">{p.benar}</span>
                </div>
                {p.alasan && <div className="text-xs text-ink-muted mt-0.5"><AiInline text={p.alasan}/></div>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3 mt-5">
        {[[t('Kekuatan'), report.kekuatan, 'text-emerald-300'], [t("Saran muraja'ah"), report.saran, 'text-gold-300']].map(([label, list, c]) => list?.length > 0 && (
          <div key={c} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className={`text-sm font-semibold mb-1.5 ${c}`}>{label}</div>
            <ul className="space-y-1 text-sm text-ink-muted list-disc pl-4">{list.map((x, i) => <li key={i}><AiInline text={x}/></li>)}</ul>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-3 mt-6 pb-2">
        <button onClick={onAgain} className="btn btn-primary px-6 py-2.5 text-sm" data-tahriri-again>{t('Simulasi lagi')}</button>
        {onAsk && weakest && weakest.origin === 'materi' && weakest.skor < 8 && (
          <button onClick={() => onAsk(`Bantu aku memahami soal tahriri ini, jawabanku masih kurang:\n\n${weakest.soal_ar}\n(${weakest.soal_id || ''})\n\nYang kurang dari jawabanku: ${(weakest.kurang || []).join('; ') || '-'}`)} className="btn btn-ghost px-5 py-2.5 text-sm">{t('Tanya tutor soal terlemah')}</button>
        )}
        {onAskIdeal && weakest && weakest.origin === 'bank' && weakest.skor < 8 && (
          <button onClick={() => onAskIdeal(weakest)} className="btn btn-ghost px-5 py-2.5 text-sm">{t('Bahas soal terlemah di AI Partner')}</button>
        )}
        <button onClick={onClose} className="btn btn-ghost px-6 py-2.5 text-sm">{t('Selesai')}</button>
      </div>
    </div>
  );
};

/* Props:
   set / setSet: materi yang sedang dibuka (opsional). Dari halaman Simulasi Tahriri (sidebar) tidak ada: materi dipilih di sini.
   initialSource: 'materi' | 'bank'. autoResume: langsung melanjutkan ujian yang tersimpan. onAsk: (teks) => buka tab tutor materi (opsional). */
const TahririSim = ({ set: setProp, setSet: setSetProp, initialSource, autoResume = false, onClose, onAsk, preset }) => {
  const toast = useToast();
  const { session } = useAuth();
  const draft0 = useRef(readDraft()).current;
  const [phase, setPhase] = useState('setup');   // setup | exam | grading | report | error
  const [showResume, setShowResume] = useState(!!draft0);
  const [source, setSource] = useState(preset ? 'bank' : initialSource || (setProp && !(setProp.essays || []).length ? 'bank' : 'materi'));
  // sumber materi
  const [sets, setSets] = useState(null);
  const [setId, setSetId] = useState(setProp?.id || '');
  const [fullSet, setFullSet] = useState(setProp || null);
  const [loadingSet, setLoadingSet] = useState(false);
  const [making, setMaking] = useState(false);     // AI sedang menambah soal tahriri untuk materi ini
  // sumber Bank Soal
  const [bankRows, setBankRows] = useState(null);   // null = belum/sedang dimuat
  const [bankErr, setBankErr] = useState('');
  const [bankProgress, setBankProgress] = useState({});
  const [maddah, setMaddah] = useState('');
  const [tahun, setTahun] = useState('');
  const [count, setCount] = useState(3);
  const [minutes, setMinutes] = useState(45);
  // ujian berjalan
  const [sess, setSess] = useState(null);           // { source, ctxId, ctxTitle, questions, limit }
  const [answers, setAnswers] = useState({});       // key soal → teks
  const [cur, setCur] = useState(0);
  const [left, setLeft] = useState(null);           // detik tersisa; null = tanpa batas
  const [gradeInfo, setGradeInfo] = useState({ done: 0, total: 0, stage: 'grade' });
  const [err, setErr] = useState('');
  const [report, setReport] = useState(null);
  const [rows, setRows] = useState([]);
  const deadline = useRef(null);
  const spentRef = useRef(0);                        // detik yang sudah dipakai mengerjakan (ikut tersimpan di draf)
  const graded = useRef({});                         // key soal → hasil penilaian (tidak dinilai/ditagih ulang saat "Coba lagi")
  const submittedRef = useRef(false);
  const [baca, setBaca] = useState(false);           // foto jawaban sedang dibaca: waktu ujian berhenti dulu
  const jedaRef = useRef(0);                         // saat waktu mulai berhenti (0 = berjalan)
  const answersRef = useRef({}); answersRef.current = answers;
  const curRef = useRef(0); curRef.current = cur;
  const sessRef = useRef(null); sessRef.current = sess;

  // ── memuat sumber ──
  useEffect(() => {
    if (source !== 'materi' || setProp || sets !== null) return;
    aiCall('list', {}).then(d => setSets(d.ok && Array.isArray(d.data) ? d.data : []));
  }, [source]);
  useEffect(() => {
    if (!setId || (fullSet && fullSet.id === setId)) return;
    let alive = true;
    setLoadingSet(true);
    aiCall('get', { set_id: setId }).then(d => { if (alive) { if (d.ok) setFullSet(d.data); setLoadingSet(false); } });
    return () => { alive = false; };
  }, [setId]);
  useEffect(() => {
    if (source !== 'bank' || bankRows !== null) return;
    if (preset) { window.sbLoadSoalProgress?.().then(m => m && setBankProgress(m)).catch(() => {}); return; }
    (async () => {
      try {
        const cfg = await fetch('/api/config').then(r => r.json());
        const r = await fetch(`${cfg.supabaseUrl}/rest/v1/bank_soal?status=eq.approved&select=id,maddah_nama,fakultas,tingkat,tahun,fashl,soal,arti_soal&order=approved_at.desc&limit=400`,
          { headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}` } });
        const data = await r.json();
        if (!Array.isArray(data)) throw new Error('bad');
        setBankRows(data);
      } catch { setBankRows([]); setBankErr(t('Bank Soal belum bisa dimuat. Cek koneksi lalu coba lagi.')); }
      window.sbLoadSoalProgress?.().then(m => m && setBankProgress(m)).catch(() => {});
    })();
  }, [source]);

  const materiPool = (fullSet?.essays || []).map((essay, index) => materialQuestion(fullSet.id, essay, index));
  const allBank = useMemo(() => bankQuestions(bankRows), [bankRows]);
  const maddahs = useMemo(() => bankMaddahs(allBank), [allBank]);
  const years = maddahs.find(m => m.maddah === maddah)?.years || [];
  const bankPool = allBank.filter(q => q.maddah === maddah && (!tahun || q.tahun === tahun));
  // preset: soal dari satu topik Pola Soal Imtihan ({ title, questions }) — langsung jadi kumpulan soal, tanpa pilih sumber.
  const pool = preset ? (preset.questions || []) : source === 'materi' ? materiPool : bankPool;
  const counts = [...new Set([...COUNTS.filter(n => n <= pool.length), ...(pool.length && pool.length < 5 ? [pool.length] : [])])].sort((a, b) => a - b);
  const effCount = counts.includes(count) ? count : (counts[0] || 0);

  // Perubahan materi (soal baru, nilai baru) dipakai di simulasi ini dan di halaman materi yang sedang terbuka.
  const patchSet = (id, change) => {
    setFullSet(x => (x?.id === id ? change(x) : x));
    if (setSetProp && setProp?.id === id) setSetProp(change);
  };
  const makeEssays = async () => {
    const id = fullSet.id, before = materiPool.length;
    setMaking(true);
    const d = await aiCall('generate', { set_id: id, kind: 'essays', more: true });
    setMaking(false);
    if (!d.ok) { toast.push(d.error || t('Gagal membuat')); return; }
    patchSet(id, x => ({ ...x, essays: d.data, progress: { ...(x.progress || {}), essays: true, models: { ...(x.progress?.models || {}), ...(d.model ? { essays: d.model } : {}) } } }));
    toast.push(t('{n} soal baru ditambahkan', { n: d.data.length - before }));
  };

  // ── timer & draf ──
  const sisaDetik = () => Math.max(0, Math.round((deadline.current - (jedaRef.current || Date.now())) / 1000));
  const jeda = (mulai) => {
    if (mulai) jedaRef.current = Date.now();
    else if (jedaRef.current) { if (deadline.current) deadline.current += Date.now() - jedaRef.current; jedaRef.current = 0; }
    setBaca(mulai);
  };
  const dariFoto = (key) => (teks) => {
    const s = sambungJawaban(answersRef.current[key], teks, MAX_ANSWER);
    setAnswers(a => ({ ...a, [key]: s.teks }));
    return s.terpotong;
  };
  const persist = () => {
    const s = sessRef.current;
    if (!s || phase !== 'exam') return;
    writeDraft({ ...s, answers: answersRef.current, cur: curRef.current, left: deadline.current ? sisaDetik() : null, spent: spentRef.current });
  };
  useEffect(() => { persist(); }, [answers, cur, phase]);
  useEffect(() => {
    if (phase !== 'exam') return undefined;
    const iv = setInterval(() => {
      if (jedaRef.current) return;
      spentRef.current += 1;
      if (deadline.current) {
        const s = sisaDetik();
        setLeft(s);
        if (s <= 0 && !submittedRef.current) { toast.push(t('Waktu habis — jawabanmu dikumpulkan otomatis.')); submit(true); }
      }
      if (spentRef.current % 10 === 0) persist();
    }, 1000);
    return () => clearInterval(iv);
  }, [phase]);

  const begin = (s, { ans = {}, at = 0, remaining = s.limit ? s.limit * 60 : null, spent = 0 } = {}) => {
    jedaRef.current = 0; setBaca(false);
    spentRef.current = spent; submittedRef.current = false; graded.current = {};
    deadline.current = remaining != null ? Date.now() + remaining * 1000 : null;
    setSess(s); setAnswers(ans); setCur(Math.min(at, s.questions.length - 1)); setLeft(remaining); setErr(''); setReport(null); setRows([]); setPhase('exam');
  };
  const start = () => {
    const weak = source === 'materi' ? (q) => bestOf(fullSet.essay_attempts, q.index) : bankWeakness(bankProgress);
    const questions = pickQuestions(pool, effCount, weak);
    begin({
      source, limit: minutes, questions,
      ctxId: preset ? `pola:${preset.title}` : source === 'materi' ? fullSet.id : `bank:${maddah}`,
      ctxTitle: preset ? preset.title : source === 'materi' ? fullSet.title : `${maddah}${tahun ? ` · ${tahun}` : ''}`,
    });
    window.markMethod?.('retrieval-practice');
  };
  const resume = () => {
    const { answers: ans, cur: at, left: remaining, spent, ...s } = draft0;
    begin(s, { ans: ans || {}, at: at || 0, remaining: remaining ?? null, spent: spent || 0 });
  };
  const discard = () => { clearDraft(); setShowResume(false); };
  useEffect(() => { if (autoResume && draft0) resume(); }, []);

  // ── penilaian ──
  const answerOf = (q) => String(answersRef.current[q.key] || '');
  const isAnswered = (q) => answerOf(q).trim().length >= MIN_ANSWER;

  const grade = async (q) => {
    if (graded.current[q.key]) return graded.current[q.key];
    const s = sessRef.current;
    const answer = answerOf(q).trim();
    let d;
    for (let attempt = 0; ; attempt++) {
      d = q.origin === 'materi'
        ? await aiCall('grade', { set_id: s.ctxId, index: q.index, answer })
        : await aiCall('grade-soal', { soal_ar: q.soal_ar, soal_id: q.soal_id, row_id: q.rowId, nomor: q.i, maddah: q.maddah, tahun: q.tahun, answer });
      if (attempt < 2 && isTransientOcrError(d)) { await sleep(1500 * (attempt + 1)); continue; }
      break;
    }
    if (!d.ok) { const e = new Error(d.error || t('Gagal menilai jawaban')); e.upgrade = d.upgrade; throw e; }
    graded.current[q.key] = d.data;
    // Soal materi: nilainya ikut masuk riwayat Latihan Tahriri, juga dipakai "Simulasi lagi" untuk memilih soal yang belum dikerjakan.
    if (q.origin === 'materi') {
      patchSet(s.ctxId, x => ({ ...x, essay_attempts: [...(x.essay_attempts || []), d.data], progress: { ...(x.progress || {}), essays_done: true } }));
    }
    return d.data;
  };

  const submit = async (auto = false) => {
    const s = sessRef.current;
    if (!s || (submittedRef.current && phase !== 'error')) return;
    const unanswered = s.questions.filter(q => !isAnswered(q)).length;
    if (!auto && unanswered === s.questions.length) { toast.push(t('Tulis dulu minimal satu jawaban (≥ {n} huruf).', { n: MIN_ANSWER })); return; }
    if (!auto && unanswered > 0 && !window.confirm(t('{n} soal belum dijawab dan akan bernilai 0. Kumpulkan sekarang?', { n: unanswered }))) return;
    if (unanswered === s.questions.length) { setErr(t('Belum ada jawaban yang bisa dinilai.')); setPhase('error'); return; }
    submittedRef.current = true;
    const secondsUsed = spentRef.current;
    setErr(''); setPhase('grading');
    const todo = s.questions.filter(isAnswered);
    setGradeInfo({ done: todo.filter(q => graded.current[q.key]).length, total: todo.length, stage: 'grade' });
    try {
      await runLimited(todo, 3, async (q) => {
        await grade(q);
        setGradeInfo(g => ({ ...g, done: todo.filter(x => graded.current[x.key]).length }));
      });
      setGradeInfo(g => ({ ...g, stage: 'report' }));
      const results = s.questions.map(q => {
        const g = graded.current[q.key];
        return g
          ? { index: q.index, soal: q.soal_ar, answered: true, answer: answerOf(q).trim(), skor: g.skor, sudah_benar: g.sudah_benar, kurang: g.kurang, koreksi_bahasa: g.koreksi_bahasa }
          : { index: q.index, soal: q.soal_ar, answered: false };
      });
      const d = await aiCall('tahriri-report', s.source === 'materi'
        ? { set_id: s.ctxId, results, seconds: secondsUsed, limit: s.limit }
        : { bank: true, title: s.ctxTitle, results, seconds: secondsUsed, limit: s.limit });
      if (!d.ok) throw new Error(d.error || t('Gagal membuat laporan'));
      // Jawaban resmi baru diambil setelah ujian dikumpulkan (khusus member, dicek server).
      const kunci = s.source === 'materi' ? null : await ambilJawaban([...new Set(s.questions.map(q => q.rowId))]).catch(() => ({ gagal: true }));
      const gradedRows = s.questions.map(q => {
        const g = graded.current[q.key];
        return { key: q.key, origin: q.origin, q, soal_ar: q.soal_ar, soal_id: q.soal_id, jawaban_model: q.origin === 'bank' ? cleanSoalText(isiJawaban(kunci, q.rowId, q.i).jawaban) || q.ref : q.ref, status_resmi: q.origin === 'bank' ? statusJawaban(kunci, q.rowId, q.i) : '', answered: !!g, answer: answerOf(q).trim(), skor: g ? g.skor : 0, sudah_benar: g?.sudah_benar || [], kurang: g?.kurang || [], koreksi_bahasa: g?.koreksi_bahasa || [], tips: g?.tips || '' };
      });
      setRows(gradedRows);
      recordTahriri(session?.code, { at: d.report.at, title: s.ctxTitle, setId: s.source === 'materi' ? s.ctxId : null, questions: gradedRows, report: d.report });
      setReport(d.report); setPhase('report');
      clearDraft();
      if (s.source === 'materi' && setSetProp && setProp?.id === s.ctxId) {
        setSetProp(x => ({ ...x, progress: { ...(x.progress || {}), tahriri_done: true, tahriri_reports: [{ skor: d.report.skor, taqdir: d.report.taqdir, at: d.report.at }, ...(x.progress?.tahriri_reports || [])].slice(0, 10) } }));
      }
      window.refreshAiStatus?.();
    } catch (e) {
      setErr(e.message || t('Gagal menilai. Coba lagi.'));
      setPhase('error');
    }
  };

  const close = () => {
    if (phase === 'grading' && !window.confirm(t('Penilaian sedang berjalan. Kalau ditutup sekarang, laporan simulasinya tidak akan tampil. Tutup juga?'))) return;
    if (phase === 'exam') { persist(); toast.push(t('Ujian disimpan. Kamu bisa melanjutkannya nanti.')); }
    onClose();
  };

  // Soal Bank Soal tanpa jawaban resmi: minta jawaban ideal lengkap ke AI Partner (Tanya AI), lalu tutup simulasi.
  const askIdeal = (r) => {
    const q = r.q || {};
    const prompt = window.buildJawabanPrompt
      ? window.buildJawabanPrompt({ maddah: q.maddah, fakultas: q.fakultas, tingkat: q.tingkat, tahun: q.tahun, fashl: q.fashl, nomor: (q.i ?? 0) + 1, arab: q.soal_ar, arti: q.soal_id })
      : q.soal_ar;
    onClose();
    window.askAiForSoal?.(prompt, { title: t('Jawaban ideal — {maddah}', { maddah: q.maddah || 'Bank Soal' }), source: 'Bank Soal' });
  };

  const q = sess?.questions[cur];
  const questions = sess?.questions || [];
  const answeredCount = questions.filter(isAnswered).length;
  const low = left != null && left <= 300;
  const inExam = phase === 'exam';
  const headTitle = sess ? sess.ctxTitle : preset ? preset.title : (source === 'materi' ? (fullSet?.title || t('Simulasi tahriri')) : t('Bank Soal imtihan'));
  const ready = pool.length > 0 && effCount > 0;

  return createPortal(
    <div className="fixed inset-0 z-[130] flex flex-col" style={{ height: '100dvh', background: 'radial-gradient(900px 600px at 50% 0%, rgba(201,168,106,0.10), transparent 60%), #0b0e0c' }} data-tahriri-sim>
      {/* Kepala */}
      <div className="shrink-0 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 md:pt-6">
        <div className="flex items-center justify-between gap-3 max-w-2xl w-full mx-auto">
          <div className="min-w-0">
            <div className="text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-gold-400">{t('Simulasi tahriri · ujian tulis')}</div>
            <div className="text-sm text-ink truncate"><bdi>{headTitle}</bdi></div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {inExam && left != null && (
              <span className={`text-sm font-semibold tabular-nums rounded-full border px-3 py-1 ${low ? 'border-rose-400/60 text-rose-300 bg-rose-500/10' : 'border-white/15 text-ink'}`} data-tahriri-timer>⏱ {mmss(left)}</span>
            )}
            <button onClick={close} aria-label={t('Tutup')} className="w-9 h-9 md:w-10 md:h-10 rounded-full border border-white/10 text-ink-muted hover:text-ink">✕</button>
          </div>
        </div>
      </div>

      {/* Isi */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4" data-tahriri-body>
        <div className="max-w-2xl w-full mx-auto py-3 md:py-6">
          {phase === 'setup' && (
            <div className="mt-2">
              {showResume && draft0 && (
                <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-4 mb-6 text-center" data-tahriri-resume>
                  <h2 className="font-display text-lg font-semibold text-ink">{t('Ada ujian yang belum selesai')}</h2>
                  <p className="text-sm text-ink-muted mt-1.5"><bdi>{draft0.ctxTitle}</bdi> · {draft0.source === 'bank' ? 'Bank Soal' : t('materi')} · {t('{n} soal', { n: draft0.questions.length })} · {t('{n} sudah dijawab', { n: Object.values(draft0.answers || {}).filter(a => String(a).trim().length >= MIN_ANSWER).length })}{draft0.left != null ? ` · ${t('sisa waktu {time}', { time: mmss(draft0.left) })}` : ''}.</p>
                  <div className="flex gap-2 justify-center mt-4 flex-wrap">
                    <button onClick={resume} className="btn btn-primary px-6 py-2.5 text-sm" data-tahriri-resume-go>{t('Lanjutkan ujian')}</button>
                    <button onClick={discard} className="btn btn-ghost px-5 py-2.5 text-sm">{t('Hapus, mulai yang baru')}</button>
                  </div>
                </div>
              )}
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-gold-500/12 border border-gold-500/30"><Icon name="pen" className="w-7 h-7" style={{ stroke: '#e8c46a' }}/></div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink mt-4">{t('Simulasi ujian tahriri')}</h2>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed max-w-md mx-auto">{t('Kerjakan soal tulis seperti di kertas ujian: ada waktu, jawab per soal, lalu kumpulkan. Di akhir kamu dapat laporan: nilai ala Azhar, lima aspek, nilai tiap soal, jawaban model, dan koreksi bahasa Arabmu.')}</p>
              </div>

              <div className="mt-6 space-y-5">
                {preset && (
                  <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-4" data-preset>
                    <div className="text-xs uppercase tracking-wider text-gold-300">{t('Topik dari Pola Soal Imtihan')}</div>
                    <div className="text-base font-semibold text-ink mt-1"><bdi>{preset.title}</bdi></div>
                    <p className="text-[12.5px] text-ink-muted mt-1">{t('{n} soal asli dari imtihan tahun-tahun lalu. Dinilai dengan jawaban resmi bank soal kalau ada.', { n: (preset.questions || []).length })}</p>
                  </div>
                )}
                {!preset && <div>
                  <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Sumber soal')}</div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {SOURCES.map(([id, icon, title, desc]) => (
                      <button key={id} onClick={() => setSource(id)} data-source={id} aria-pressed={source === id}
                        className={`text-left rounded-2xl border p-4 flex gap-3 ${source === id ? 'border-gold-400/60 bg-gold-500/10' : 'border-white/12 hover:bg-white/5'}`}>
                        <span className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center bg-white/5 border border-white/10"><Icon name={icon} className="w-4 h-4" style={{ stroke: source === id ? '#e8c46a' : '#9ca3af' }}/></span>
                        <span><span className={`block text-sm font-semibold ${source === id ? 'text-gold-100' : 'text-ink'}`}>{title}</span><span className="block text-[12.5px] text-ink-muted leading-relaxed mt-0.5">{desc}</span></span>
                      </button>
                    ))}
                  </div>
                </div>}

                {!preset && source === 'materi' && (
                  <div data-source-panel="materi">
                    {setProp ? (
                      <p className="text-sm text-ink-muted">{t('Materi:')} <b className="text-ink"><bdi>{setProp.title}</bdi></b> · {t('{n} soal tahriri', { n: (setProp.essays || []).length })}</p>
                    ) : (
                      <>
                        <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Materi')}</div>
                        {sets === null ? <p className="text-sm text-ink-muted">{t('Memuat materimu…')}</p>
                          : sets.length === 0 ? <p className="text-sm text-amber-200">{t('Kamu belum punya materi. Unggah materi di AI Partner dulu, atau pakai soal dari Bank Soal.')}</p>
                          : (
                            <select value={setId} onChange={e => { setSetId(e.target.value); setFullSet(null); }} className={selectCls} data-pick-set>
                              <option value="">{t('— Pilih materi —')}</option>
                              {sets.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                            </select>
                          )}
                      </>
                    )}
                    {loadingSet && <p className="text-sm text-ink-muted mt-2">{t('Memuat soal materi…')}</p>}
                    {fullSet && !loadingSet && materiPool.length === 0 && !making && (
                      <p className="text-sm text-amber-200 mt-2">{t('Materi ini belum punya soal tahriri. Buat sekarang di sini, atau pakai soal dari Bank Soal.')}</p>
                    )}
                    {fullSet && !loadingSet && (making
                      ? <AiProgress kind="essays" className="mt-3" label={t('AI sedang menyusun {what}…', { what: t('soal tahriri baru') })}/>
                      : materiPool.length < MAX_ESSAYS && (
                        <button onClick={makeEssays} className="btn btn-ghost text-sm px-4 py-2 mt-3" data-sim-more>
                          <Icon name="sparkles" className="w-4 h-4"/> {t('Buat {n} soal baru', { n: ESSAY_BATCH })}
                        </button>
                      ))}
                  </div>
                )}

                {!preset && source === 'bank' && (
                  <div data-source-panel="bank" className="space-y-3">
                    {bankRows === null ? <p className="text-sm text-ink-muted">{t('Memuat Bank Soal…')}</p>
                      : bankErr ? <p className="text-sm text-rose-300" role="alert">{bankErr}</p>
                      : maddahs.length === 0 ? <p className="text-sm text-amber-200">{t('Belum ada soal di Bank Soal.')}</p>
                      : (
                        <>
                          <div>
                            <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Mata kuliah')}</div>
                            <select value={maddah} onChange={e => { setMaddah(e.target.value); setTahun(''); }} className={selectCls} data-pick-maddah>
                              <option value="">{t('— Pilih mata kuliah —')}</option>
                              {maddahs.map(m => <option key={m.maddah} value={m.maddah}>{m.maddah} ({t('{n} soal', { n: m.count })})</option>)}
                            </select>
                          </div>
                          {maddah && years.length > 1 && (
                            <div>
                              <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Tahun')}</div>
                              <select value={tahun} onChange={e => setTahun(e.target.value)} className={selectCls} data-pick-tahun>
                                <option value="">{t('Semua tahun')}</option>
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                              </select>
                            </div>
                          )}
                          <p className="text-[11px] text-ink-soft leading-relaxed">{t('Soal yang kamu tandai "masih bingung" di Bank Soal diutamakan. Dinilai dengan jawaban resmi bank soal sebagai acuan; kalau soalnya belum punya jawaban resmi, duktur AI menilai dari pengetahuan bakunya (bisa lebih longgar).')}</p>
                        </>
                      )}
                  </div>
                )}

                {ready && (
                  <>
                    <div>
                      <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Jumlah soal')}</div>
                      <div className="flex gap-2 flex-wrap">
                        {counts.map(n => (
                          <button key={n} onClick={() => setCount(n)} data-count={n}
                            className={`px-4 py-2.5 rounded-xl border text-sm font-medium ${effCount === n ? 'border-gold-400/60 bg-gold-500/10 text-gold-200' : 'border-white/15 text-ink-muted hover:bg-white/5'}`}>{t('{n} soal', { n })}</button>
                        ))}
                      </div>
                      <p className="text-[11px] text-ink-soft mt-2">{t('{n} soal tersedia. Yang belum pernah kamu kerjakan atau nilainya paling rendah diutamakan.', { n: pool.length })}</p>
                    </div>
                    <div>
                      <div className="text-xs uppercase tracking-wider text-ink-soft mb-2">{t('Waktu')}</div>
                      <div className="flex gap-2 flex-wrap">
                        {TIMES.map(([m, label]) => (
                          <button key={m} onClick={() => setMinutes(m)} data-minutes={m}
                            className={`px-4 py-2.5 rounded-xl border text-sm font-medium ${minutes === m ? 'border-gold-400/60 bg-gold-500/10 text-gold-200' : 'border-white/15 text-ink-muted hover:bg-white/5'}`}>{label}</button>
                        ))}
                      </div>
                      <p className="text-[11px] text-ink-soft mt-2">{t('Waktu habis → jawabanmu otomatis dikumpulkan. Ujian yang ditutup di tengah jalan disimpan dan bisa dilanjutkan.')}</p>
                    </div>
                  </>
                )}
                <button onClick={start} disabled={!ready} className="btn btn-primary w-full sm:w-auto px-8 py-3.5 text-sm disabled:opacity-50" data-tahriri-start>✍️ {t('Mulai ujian')}</button>
              </div>
            </div>
          )}

          {inExam && q && (
            <div data-tahriri-exam>
              <div className="flex gap-1.5 flex-wrap mb-3">
                {questions.map((x, k) => (
                  <button key={x.key} onClick={() => setCur(k)} disabled={baca} aria-label={t('Soal {n}', { n: k + 1 })} data-pill={k}
                    className={`w-9 h-9 rounded-full text-sm font-semibold border tabular-nums ${k === cur ? 'border-gold-400 bg-gold-500/20 text-gold-100' : isAnswered(x) ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-white/15 text-ink-muted'}`}>{k + 1}</button>
                ))}
                <span className="ml-auto text-xs text-ink-soft self-center">{t('{done}/{total} terjawab', { done: answeredCount, total: questions.length })}</span>
              </div>
              <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] px-4 py-3.5" data-tahriri-question>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap"><Pill tone="gold">{t('Soal {n} dari {total}', { n: cur + 1, total: questions.length })}</Pill>{q.jenis && <Pill>{q.jenis}</Pill>}{q.origin === 'bank' && q.tahun && <Pill>{q.tahun}</Pill>}</div>
                <div dir="rtl" className="text-ink text-[20px] md:text-[24px] whitespace-pre-line" style={{ fontFamily: '"Noto Naskh Arabic", serif', lineHeight: 1.9 }}>{q.soal_ar}</div>
                {q.soal_id && <div className="text-[13px] md:text-sm text-ink-muted mt-1 leading-relaxed whitespace-pre-line">{q.soal_id}</div>}
              </div>
              <textarea value={answers[q.key] || ''} onChange={e => setAnswers(a => ({ ...a, [q.key]: e.target.value }))} readOnly={baca} rows={9} maxLength={MAX_ANSWER} dir="auto" data-tahriri-answer
                placeholder={t('Tulis jawabanmu di sini — boleh bahasa Arab atau Indonesia. Tulis seperti di kertas ujian: muqaddimah, isi, dalil, khatimah.')}
                className={`${aiInputClass} leading-relaxed mt-3`} style={{ fontSize: hasArabic(answers[q.key]) ? 19 : 15, fontFamily: hasArabic(answers[q.key]) ? '"Noto Naskh Arabic", serif' : 'inherit', minHeight: 200 }}/>
              <div className="text-[11px] text-ink-soft mt-1.5 flex justify-between"><span>{(answers[q.key] || '').length}/{MAX_ANSWER}</span><span>{t('Disimpan otomatis di perangkat ini')}</span></div>
              <FotoJawaban key={q.key} value={answers[q.key]} onTeks={dariFoto(q.key)} onSibuk={jeda}/>
              {baca && sess?.limit > 0 && <p className="mt-2 text-sm text-ink-muted" data-tahriri-jeda>{t('Waktu ujian berhenti dulu selama fotomu dibaca.')}</p>}
            </div>
          )}

          {phase === 'grading' && (
            <div className="mt-8 flex flex-col items-center text-center" data-tahriri-grading>
              {gradeInfo.stage === 'grade'
                ? <AiProgress kind="grade" streamed={gradeInfo.total ? gradeInfo.done / gradeInfo.total : undefined} eta={Math.max(20, Math.ceil(gradeInfo.total / 3) * 25)} label={t('Duktur menilai jawabanmu ({done} dari {total} selesai)', { done: gradeInfo.done, total: gradeInfo.total })} className="w-full max-w-md"/>
                : <AiProgress key="rep" kind="report" label={t('Menyusun laporan simulasimu')} eta={20} className="w-full max-w-md"/>}
              <p className="text-xs text-ink-soft mt-3 max-w-sm">{t('Tiap jawaban dinilai terpisah (3 sekaligus). Jangan tutup halaman ini.')}</p>
            </div>
          )}

          {phase === 'error' && (
            <div className="mt-8 text-center">
              <p className="text-sm text-rose-300" role="alert">{err}</p>
              <div className="flex gap-2 justify-center mt-4 flex-wrap">
                <button onClick={() => { submittedRef.current = false; submit(true); }} className="btn btn-primary px-5 py-2.5 text-sm" data-tahriri-retry>{t('Coba lagi')}</button>
                <button onClick={() => { setPhase('exam'); submittedRef.current = false; }} className="btn btn-ghost px-5 py-2.5 text-sm">{t('Kembali ke jawabanku')}</button>
              </div>
              <p className="text-[11px] text-ink-soft mt-3">{t('Jawaban yang sudah dinilai tidak dinilai ulang.')}</p>
            </div>
          )}

          {phase === 'report' && report && (
            <TahririReport title={sess?.ctxTitle} report={report} rows={rows} onAsk={onAsk ? (msg) => { onClose(); onAsk(msg); } : null} onAskIdeal={askIdeal}
              onAgain={() => { setReport(null); setRows([]); setSess(null); setShowResume(false); setPhase('setup'); }} onClose={onClose}/>
          )}
        </div>
      </div>

      {/* Tombol bawah (ujian): selalu terlihat */}
      {inExam && q && (
        <div className="shrink-0 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur" style={{ borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(11,14,12,0.92)' }} data-tahriri-footer>
          <div className="max-w-2xl mx-auto flex items-center gap-2">
            <button onClick={() => setCur(c => Math.max(0, c - 1))} disabled={baca || cur === 0} className="btn btn-ghost px-4 py-3 text-sm disabled:opacity-40" aria-label={t('Soal sebelumnya')}>‹</button>
            {cur < questions.length - 1
              ? <button onClick={() => setCur(c => c + 1)} disabled={baca} className="btn btn-ghost flex-1 py-3 text-sm disabled:opacity-40" data-tahriri-next>{t('Soal berikutnya')} ›</button>
              : <span className="flex-1 text-center text-xs text-ink-soft">{t('Soal terakhir')}</span>}
            <button onClick={() => submit(false)} disabled={baca} className="btn btn-primary px-5 py-3 text-sm disabled:opacity-40" data-tahriri-submit>{t('Kumpulkan')}</button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
};

Object.assign(window, { TahririSim });
export default TahririSim;
