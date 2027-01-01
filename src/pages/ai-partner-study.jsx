import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import AiRichText, { AiInline } from '../components/AiRichText.jsx';
import { plainAi } from '../components/aiMarkdown.js';
import TeksTalkhis from '../components/TeksTalkhis.jsx';
import JawabanArab from '../components/JawabanArab.jsx';
import { isHeadingOnly, isTalkhisMd, plainText } from '../talkhis-doc.js';
import { pisahBagan } from '../talkhis-kuliah.js';
import ReferenceEvidence from '../components/ReferenceEvidence.jsx';
import { sourceIndex, bestPassage, normalizeText } from '../components/sourceMatch.js';
import {
  MM_COLORS, mmChildren, mmText, MindDetail, mindmapToMarkdown, MapCanvas, useMapView, ZoomControl, MindFullscreen, useMindmapUi,
} from '../components/MindMap.jsx';
import SyafawiCall from './syafawi-call.jsx';
import TahririSim from './tahriri-sim.jsx';
import FotoJawaban from '../components/FotoJawaban.jsx';
import { sambungJawaban } from '../foto-jawaban.js';
import { materialQuestion, recordTahriri } from '../study-progress.js';
import { ESSAY_BATCH, MAX_ESSAYS } from '../tahriri-utils.js';
import { partialJson, partialString } from '../partial-json.js';
import { downloadMindmapJpg } from '../mindmap-export.js';
import { t } from '../i18n.js';
import { launchBattleFromSet } from '../learning-methods.jsx';
/* Talqeeh — AI Partner: tab-tab belajar di halaman materi */

const BOX_INTERVAL_DAYS = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 14 };
const TRIAL_KINDS = ['summary', 'flashcards', 'quiz', 'tf', 'glossary'];

const hasValue = (v) => Array.isArray(v) ? v.length > 0 : !!v;

// Boleh memanggil AI untuk jenis ini? (server tetap memeriksa ulang)
const canGenerate = (access, kind, set) => {
  if (access.tier === 'pro') return true;
  // Flashcard bisa berisi kartu manual, jadi "sudah dibuat" dilihat dari penanda progres.
  const made = set.progress?.[kind] || (kind !== 'flashcards' && hasValue(set[kind]));
  return access.isTrialSet && TRIAL_KINDS.includes(kind) && !made;
};

const markProgress = (set, setSet, key) => {
  if (set.progress?.[key]) return;
  setSet(s => ({ ...s, progress: { ...(s.progress || {}), [key]: true } }));
  aiCall('save-progress', { set_id: set.id, progress: { [key]: true } });
};

const useGenerate = (set, setSet, kind, field) => {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [upgrade, setUpgrade] = useState('');
  // onDelta diberikan → teks AI tampil bertahap (streaming).
  const generate = async (extra = {}, onDelta) => {
    setBusy(true);
    const data = onDelta
      ? await aiStream('generate', { set_id: set.id, kind, ...extra }, onDelta)
      : await aiCall('generate', { set_id: set.id, kind, ...extra });
    setBusy(false);
    if (!data.ok) {
      if (data.upgrade) setUpgrade(data.error);
      else toast.push(data.error || t('Gagal membuat'));
      return;
    }
    setSet(s => ({
      ...s,
      [field]: data.data,
      progress: { ...(s.progress || {}), [kind]: true, models: { ...(s.progress?.models || {}), ...(data.model ? { [kind]: data.model } : {}) }, ...(kind === 'summary' ? summaryStageOf(data) : {}), ...(kind === 'quiz' ? { quiz_wrong: [] } : {}), ...(kind === 'tf' ? { tf_quiz: data.data, tf_wrong: [], tf_best: null } : {}) },
      ...(kind === 'quiz' ? { quiz_best_score: null } : {}),
      ...(kind === 'essays' && !extra.more ? { essay_attempts: [] } : {}),
      ...(kind === 'summary' ? { summary_lang: data.lang } : {}),
    }));
    return data.data;
  };
  return { busy, generate, upgrade };
};

const ToolbarButton = ({ icon, children, onClick, disabled, ...rest }) => (
  <button onClick={onClick} disabled={disabled} {...rest}
    className="inline-flex items-center gap-1.5 text-xs px-3 py-2 md:py-1.5 rounded-lg border border-white/10 bg-white/4 text-ink-muted hover:text-ink hover:border-emerald-500/30 disabled:opacity-50">
    <Icon name={icon} className="w-3.5 h-3.5"/>{children}
  </button>
);

/* Aksi sekunder toolbar: di desktop tampil sebagai tombol, di HP dilipat ke menu ⋯ supaya toolbar tetap satu baris. */
const ToolbarActions = ({ actions }) => {
  const [open, setOpen] = useState(false);
  const list = actions.filter(Boolean);
  if (!list.length) return null;
  return (
    <>
      <div className="hidden md:flex gap-2 flex-wrap">
        {list.map(a => <ToolbarButton key={a.label} icon={a.icon} onClick={a.onClick} disabled={a.disabled}>{a.label}</ToolbarButton>)}
      </div>
      <div className="relative md:hidden">
        <button onClick={() => setOpen(o => !o)} aria-label={t('Aksi lainnya')} aria-expanded={open}
          className={`w-10 h-10 rounded-lg border flex items-center justify-center ${open ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200' : 'border-white/10 bg-white/4 text-ink-muted'}`}>
          <Icon name="moreHorizontal" className="w-5 h-5"/>
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)}/>
            <div className="absolute right-0 top-full mt-1.5 z-50 min-w-[210px] rounded-xl border border-white/10 shadow-2xl p-1" style={{ background: 'var(--bg-2, #171717)' }}>
              {list.map(a => (
                <button key={a.label} disabled={a.disabled} onClick={() => { setOpen(false); a.onClick(); }}
                  className="w-full flex items-center gap-3 px-3 py-3 text-sm text-ink rounded-lg hover:bg-white/5 text-left disabled:opacity-50">
                  <Icon name={a.icon} className="w-4 h-4 text-ink-muted"/>{a.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
};

const useKurasahSave = () => {
  const toast = useToast();
  return (title, body, tags, setId) => {
    try {
      saveToKurasah(title, body, tags, setId);
      toast.push(t('Tersimpan di Kurasah'));
    } catch {
      toast.push(t('Gagal menyimpan ke Kurasah'));
    }
  };
};

/* ── Teks AI bertahap: diperbarui maks ±20x/detik supaya HP tidak berat ── */
const useLiveText = () => {
  const [text, setText] = useState('');
  const pending = useRef('');
  const timer = useRef(null);
  const push = (full) => {
    pending.current = full;
    if (!timer.current) timer.current = setTimeout(() => { timer.current = null; setText(pending.current); }, 50);
  };
  const reset = () => { clearTimeout(timer.current); timer.current = null; pending.current = ''; setText(''); };
  useEffect(() => () => clearTimeout(timer.current), []);
  return [text, push, reset];
};

// Penanda "AI sedang menulis" (ringkasan/talkhisan kuliah): sekarang memakai tracker bersama, jadi detiknya ikut terlihat.
const LiveWritingNote = ({ text }) => (
  <AiProgress compact flowing kind="summary" label={text} className="mb-3 max-w-md"/>
);

/* ── Konteks kutipan: kutipan AI dibandingkan dengan paragraf materi yang paling cocok ── */
const Highlighted = ({ text, words }) => {
  const parts = text.split(/(\s+)/);
  return <>{parts.map((w, i) => (words.has(normalizeText(w)) && normalizeText(w)
    ? <mark key={i} className="bg-emerald-500/25 text-inherit rounded px-0.5">{w}</mark>
    : <React.Fragment key={i}>{w}</React.Fragment>))}</>;
};

const CITE_HEAD = {
  ok:   { title: 'Ditemukan di materimu', tone: 'text-emerald-300', icon: 'check' },
  near: { title: 'Mirip dengan materimu — bandingkan', tone: 'text-amber-300', icon: 'info' },
  miss: { title: 'Tidak ditemukan di materimu', tone: 'text-rose-300', icon: 'alert' },
};

const CiteModal = ({ cite, set, onClose }) => {
  const passage = useMemo(() => bestPassage(cite.text, sourceIndex(set.content)), [cite.text, set.content]);
  const quoteWords = useMemo(() => new Set(normalizeText(cite.text).split(' ').filter(Boolean)), [cite.text]);
  const head = CITE_HEAD[cite.verdict] || CITE_HEAD.near;
  const shown = passage && passage.score >= 0.2 ? passage : null;
  const arabicStyle = (txt) => (isMostlyArabic(txt) ? { fontFamily: '"Noto Naskh Arabic", serif', fontSize: 19, lineHeight: 2, direction: 'rtl', textAlign: 'right' } : {});
  return (
    <Modal open onClose={onClose} size="lg">
      <div className="p-5 md:p-7 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className={`flex items-center gap-2 font-display text-lg font-semibold ${head.tone}`}>
            <Icon name={head.icon} className="w-5 h-5" style={{ stroke: 'currentColor' }}/>{t(head.title)}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center"><Icon name="x" className="w-4 h-4"/></button>
        </div>
        <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-1.5">{t('Kutipan dari AI')}</div>
        <div className="rounded-xl bg-white/4 border border-white/10 p-4 text-ink mb-5" style={arabicStyle(cite.text)}>{cite.text}</div>
        {shown ? (
          <>
            <div className="text-[11px] uppercase tracking-wider text-ink-soft mb-1.5">
              {t('Di materimu · paragraf {n} dari {total}', { n: shown.index + 1, total: shown.total })} <span className="normal-case tracking-normal">{t('(kata yang sama ditandai)')}</span>
            </div>
            <div className="rounded-xl bg-emerald-500/[0.05] border border-emerald-500/20 p-4 text-ink-muted whitespace-pre-wrap max-h-72 overflow-y-auto" style={arabicStyle(shown.text)}>
              <Highlighted text={shown.text} words={quoteWords}/>
            </div>
          </>
        ) : (
          <div className="rounded-xl bg-rose-500/[0.06] border border-rose-500/25 p-4 text-sm text-ink-muted leading-relaxed">
            {t('Tidak ada bagian materimu yang mirip dengan kutipan ini. Bisa jadi AI mengutip dari luar materi atau keliru menyalin — cek dulu ke kitab, mushaf, atau diktatmu sebelum menghafal atau menuliskannya di ujian. Kalau memang salah, laporkan lewat tombol 👎.')}
          </div>
        )}
      </div>
    </Modal>
  );
};

// Baris "Dari materimu" untuk kuis/flashcard: kutipan dicocokkan dengan materi (label ✓ / ≈ / ⚠) dan bisa diketuk.
const SourceLine = ({ source, set }) => {
  const cite = useCite(set);
  const q = typeof source === 'string' ? source.replace(/[“”"«»]/g, '').trim() : '';
  if (!q) return null;
  return (
    <div className="mt-3 text-sm text-ink-muted leading-relaxed" dir="auto">
      <AiRichText content={`📍 **${t('Dari materimu:')}** "${q}"`} size="sm" source={set.content} onCite={cite.onCite}/>
      {cite.modal}
    </div>
  );
};

const useCite = (set) => {
  const [cite, setCite] = useState(null);
  const onCite = (text, verdict) => setCite({ text, verdict });
  const modal = cite ? <CiteModal cite={cite} set={set} onClose={() => setCite(null)}/> : null;
  return { onCite, modal };
};

/* ── 1a. Ringkasan ── */

const SUMMARY_LANG_OPTIONS = [
  { id: 'id',    label: 'Indonesia' },
  { id: 'ar',    label: 'العربية' },
  { id: 'id+ar', label: 'Dwibahasa' },
];

// Hasil dwibahasa yang tidak memuat baris terjemah "↳" sama sekali: AI melewatkannya. Beri tahu pengguna cara memperbaikinya.
const MissingTranslationNote = ({ md, lang, onRetry, busy }) => {
  if (lang !== 'id+ar' || !md || /^\s*(?:[-*]\s+)?↳/m.test(md)) return null;
  return (
    <div className="mb-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2.5 text-xs text-ink leading-relaxed" data-missing-translation>
      {t('Terjemah Indonesianya belum tertulis oleh AI, jadi yang tampil hanya bahasa Arab.')}
      {onRetry && <> <button onClick={onRetry} disabled={busy} className="underline text-gold-300 disabled:opacity-50">{t('Buat ulang dwibahasa')}</button></>}
    </div>
  );
};

const LangPicker = ({ value, onChange, disabled, options = SUMMARY_LANG_OPTIONS }) => (
  <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1">
    {options.map(o => (
      <button key={o.id} onClick={() => onChange(o.id)} disabled={disabled}
        className={`text-xs px-3 py-2 md:py-1.5 rounded-lg transition ${value === o.id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>
        {t(o.label)}{o.count > 0 && <span className="opacity-70"> · {o.count}</span>}
      </button>
    ))}
  </div>
);

// Jenis bagian ringkasan → ikon & warna. Dicocokkan dari judul (Indonesia atau Arab tanpa harakat).
const SECTION_KINDS = [
  { id: 'key',    icon: 'sparkles', color: 'var(--a-green, #3ecf8e)', match: /poin inti|inti kuliah|intisari|النقاط|الرئيسة|خلاصة/i },
  { id: 'explain', icon: 'lightbulb', color: 'var(--a-green, #2dd4bf)', match: /penjelasan|الشرح/i },
  { id: 'def',    icon: 'bookOpen', color: 'var(--a-gold, #c9a86a)', match: /ta'?rif|definisi|التعريف/i },
  { id: 'split',  icon: 'network',  color: 'var(--a-blue, #60a5fa)', match: /taqsim|pembagian|klasifikasi|التقسيم/i },
  { id: 'rules',  icon: 'list',     color: 'var(--a-violet, #a78bfa)', match: /syarat|rukun|hukum|الشروط|الأركان|الحكم/i },
  { id: 'debate', icon: 'scale',    color: 'var(--a-amber, #f59e0b)', match: /khilaf|tarjih|perbedaan|الخلاف|الترجيح/i },
  { id: 'proof',  icon: 'quote',    color: 'var(--a-gold, #c9a86a)', match: /dalil|الأدلة|الدليل/i },
  { id: 'exam',   icon: 'target',   color: 'var(--a-pink, #f472b6)', match: /imtihan|ujian|الامتحان|المتوقع/i },
  // Bagian khas talkhisan kuliah (Live Caption).
  { id: 'terms',  icon: 'type',     color: 'var(--a-blue, #38bdf8)', match: /istilah|mufradat|المصطلحات|المفردات/i },
  { id: 'review', icon: 'check',    color: 'var(--a-green, #3ecf8e)', match: /muraja'?ah|المراجعة/i },
];
const stripHarakat = (s) => s.replace(/[ً-ٰٟـ]/g, '');

// Pecah markdown ringkasan per "## judul" jadi kartu-kartu.
const splitSections = (md) => {
  const sections = [];
  let current = { title: '', body: [] };
  (md || '').replace(/\r\n/g, '\n').split('\n').forEach(line => {
    const h = line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (h) {
      if (current.title || current.body.join('').trim()) sections.push(current);
      current = { title: h[1].replace(/\*\*/g, ''), body: [] };
    } else {
      current.body.push(line);
    }
  });
  if (current.title || current.body.join('').trim()) sections.push(current);
  return sections.map((s, i) => {
    const [main, sub] = s.title.split(/\s+[—–-]\s+/);
    const plain = stripHarakat(s.title);
    const kind = SECTION_KINDS.find(k => k.match.test(plain)) || { id: 'other', icon: 'bookmark', color: 'var(--t-3, #9ca3af)' };
    return { id: `sec-${i}`, title: main || s.title, sub: sub || '', kind, body: s.body.join('\n').trim() };
  }).filter(s => s.title || s.body);
};

const READ_SIZE_KEY = 'talqeeh_ai_read_size';
const READ_SIZES = ['sm', 'md', 'lg'];
const useReadSize = () => {
  const [size, setSize] = useState(() => { try { return READ_SIZES.includes(localStorage.getItem(READ_SIZE_KEY)) ? localStorage.getItem(READ_SIZE_KEY) : 'md'; } catch { return 'md'; } });
  const change = (s) => { setSize(s); try { localStorage.setItem(READ_SIZE_KEY, s); } catch {} };
  return [size, change];
};

const ReadSizePicker = ({ value, onChange }) => (
  <div className="inline-flex items-center rounded-lg border border-white/10 bg-white/4 p-0.5" title={t('Ukuran huruf')}>
    {READ_SIZES.map((s, i) => (
      <button key={s} onClick={() => onChange(s)} aria-label={t('Ukuran huruf {size}', { size: s })}
        className={`w-8 h-7 rounded-md flex items-center justify-center font-display transition ${value === s ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}
        style={{ fontSize: 11 + i * 2.5 }}>A</button>
    ))}
  </div>
);

const SummarySection = ({ section, rtl, size, open, onToggle, source, onCite }) => {
  const { kind } = section;
  const exam = kind.id === 'exam';
  return (
    <section id={section.id} className="scroll-mt-32 rounded-2xl overflow-hidden"
      style={{ border: `1px solid ${exam ? kind.color + '55' : 'rgba(var(--fg, 255,255,255),0.08)'}`, background: exam ? `linear-gradient(160deg, ${kind.color}14, rgba(var(--fg, 255,255,255),0.02))` : 'rgba(var(--fg, 255,255,255),0.025)' }}>
      {section.title && (
        <button onClick={onToggle} className="w-full flex items-center gap-3 px-4 md:px-6 py-3.5 md:py-4 text-start" dir={rtl ? 'rtl' : 'ltr'}>
          <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${kind.color}1c`, border: `1px solid ${kind.color}40` }}>
            <Icon name={kind.icon} className="w-[18px] h-[18px]" style={{ stroke: kind.color }}/>
          </span>
          <span className="flex-1 min-w-0">
            <span className={`block font-display font-semibold text-ink leading-tight ${rtl ? 'ai-heading-ar text-lg md:text-xl' : 'text-base md:text-lg'}`}>{section.title}</span>
            {section.sub && <span dir="rtl" className="block text-gold-300/90 mt-0.5" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 15 }}>{section.sub}</span>}
          </span>
          <Icon name={open ? 'chevronUp' : 'chevronDown'} className="w-4 h-4 opacity-50 flex-shrink-0"/>
        </button>
      )}
      {open && section.body && (
        <div className="flex justify-end px-3 md:px-5 -mt-2 mb-1">
          <SpeakButton text={section.body} label={section.title} showLabel/>
        </div>
      )}
      {open && section.body && (
        <div className={`px-3.5 md:px-6 pb-5 ${section.title ? 'pt-0' : 'pt-5'}`}>
          {section.title && <div className="h-px bg-white/[0.06] mb-4"/>}
          <AiRichText content={section.body} rtl={rtl} size={size} source={source} onCite={onCite}/>
        </div>
      )}
    </section>
  );
};

const SummaryView = ({ markdown, rtl, source, onCite, hint }) => {
  const sections = useMemo(() => splitSections(markdown), [markdown]);
  const [size, setSize] = useReadSize();
  const [closed, setClosed] = useState({});
  const titled = sections.filter(s => s.title);
  const allOpen = titled.every(s => !closed[s.id]);
  const jump = (id) => {
    setClosed(c => ({ ...c, [id]: false }));
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 flex-wrap md:flex-nowrap">
        {hint && <p className="md:hidden flex-1 min-w-0 text-[11px] text-ink-soft leading-snug">{hint}</p>}
        {titled.length > 1 && (
          <div className="order-last md:order-none basis-full md:basis-auto flex-1 min-w-0 flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-1" dir={rtl ? 'rtl' : 'ltr'}>
            {titled.map(s => (
              <button key={s.id} onClick={() => jump(s.id)}
                className="flex-shrink-0 inline-flex items-center gap-1.5 text-xs px-3 py-2 md:px-2.5 md:py-1.5 rounded-lg border border-white/10 bg-white/4 text-ink-muted hover:text-ink hover:border-white/20">
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.kind.color }}/>
                <span className={rtl ? 'ai-heading-ar' : ''}>{s.title}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1.5 flex-shrink-0 ms-auto">
          {titled.length > 1 && (
            <button onClick={() => setClosed(allOpen ? Object.fromEntries(titled.map(s => [s.id, true])) : {})}
              className="hidden md:inline text-[11px] text-ink-soft hover:text-ink px-2 py-1.5 whitespace-nowrap">{allOpen ? t('Tutup semua') : t('lipat|Buka semua')}</button>
          )}
          <ReadSizePicker value={size} onChange={setSize}/>
        </div>
      </div>
      <div className="space-y-3">
        {sections.map(s => (
          <SummarySection key={s.id} section={s} rtl={rtl} size={size} open={!closed[s.id]} source={source} onCite={onCite}
            onToggle={() => setClosed(c => ({ ...c, [s.id]: !c[s.id] }))}/>
        ))}
      </div>
    </div>
  );
};

// Ringkasan panjang dibuat per bagian (server membatasi tiap request); bagian berikutnya diminta otomatis.
const useSummaryContinuation = (set, setSet) => {
  const [continuing, setContinuing] = useState(false);
  const [error, setError] = useState('');
  const partial = !!(set.summary && set.progress?.summary_partial);

  const [live, pushLive, resetLive] = useLiveText();

  const continueOnce = async () => {
    setContinuing(true);
    setError('');
    resetLive();
    const d = await aiStream('generate', { set_id: set.id, kind: 'summary', continue: true }, (_, full) => pushLive(full));
    setContinuing(false);
    resetLive();
    if (!d.ok) { setError(d.error || t('Gagal melanjutkan ringkasan')); return; }
    setSet(s => ({ ...s, summary: d.data, progress: { ...(s.progress || {}), ...summaryStageOf(d) } }));
  };

  useEffect(() => {
    if (partial && !continuing && !error) continueOnce();
  }, [partial, set.summary, continuing, error]);

  return { partial, continuing, error, retry: continueOnce, live };
};

const SummaryContinuationNote = ({ state, progress }) => {
  if (!state.partial) return null;
  const p = progress || {};
  const reading = p.summary_stage === 'map' && (p.summary_step || 0) < (p.summary_steps || 0);
  const merging = p.summary_stage === 'map' && !reading;
  const waiting = reading
    ? t('Materimu panjang — AI membaca bagian {n} dari {total}…', { n: (p.summary_step || 0) + 1, total: p.summary_steps })
    : merging ? t('Semua bagian sudah dibaca — AI menggabungkannya jadi satu ringkasan…')
    : t('Materimu panjang — AI sedang menulis bagian berikutnya…');
  return (
    <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3 flex items-center gap-3 flex-wrap">
      {state.error ? (
        <>
          <span className="text-sm text-ink-muted flex-1 min-w-[200px]">{t('Ringkasan belum selesai.')} {state.error}</span>
          <button onClick={state.retry} className="btn btn-primary text-xs px-4 py-2">{t('Lanjutkan ringkasan')}</button>
        </>
      ) : (
        <>
          <span className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin flex-shrink-0"/>
          <span className="text-sm text-ink-muted">{waiting}</span>
          {reading && (
            <span className="ms-auto flex gap-1">
              {Array.from({ length: p.summary_steps }, (_, i) => (
                <span key={i} className={`w-5 h-1.5 rounded-full ${i < p.summary_step ? 'bg-emerald-400' : i === p.summary_step ? 'bg-emerald-400/50 animate-pulse' : 'bg-white/10'}`}/>
              ))}
            </span>
          )}
        </>
      )}
    </div>
  );
};

// Materi lebih panjang dari ini diringkas per bagian di server (lihat SINGLE_PASS_CHARS).
const LONG_MATERIAL_CHARS = 60000;
const demoteHeadings = (md) => md.replace(/^(#{2,5})\s/gm, (m, h) => `${h}# `);

const summaryStageOf = (d) => ({
  summary_partial: !!d.partial,
  summary_stage: d.stage || null,
  ...(d.stage === 'map' ? { summary_step: d.step, summary_steps: d.steps } : {}),
});

// Pratinjau saat lanjutan sedang ditulis: bagian baru materi panjang, penggabungan, atau sambungan biasa.
const summaryPreview = (set, live) => {
  const text = live.replace(/\[SELESAI\]\s*$/, '');
  const p = set.progress || {};
  if (p.summary_stage === 'map') {
    if ((p.summary_step || 0) < (p.summary_steps || 0)) {
      return `${set.summary}\n\n## 📄 ${t('Bagian {n} dari {total}', { n: p.summary_step + 1, total: p.summary_steps })}\n${demoteHeadings(text)}`;
    }
    return text; // tahap penggabungan menulis ringkasan akhir dari awal
  }
  return `${set.summary.trimEnd()}\n\n${text}`;
};

/* Pratinjau terkunci untuk pengguna coba gratis, di bawah ringkasan: bentuk peta konsep, soal tahriri, dan talkhis yang
   bisa dibuat dari materi ini, disusun dari judul-judul ringkasannya sendiri lalu diburamkan. Tanpa panggilan AI. */
const summaryHeadings = (md) => (String(md || '').match(/^#{2,3}\s+(.+)$/gm) || [])
  .map(h => h.replace(/^#{2,3}\s+/, '').replace(/[*_`]/g, '').replace(/^[^\p{L}\p{N}]+/u, '').trim())
  .filter(h => h && h.length < 80).slice(0, 5);

const LockedPreview = ({ set }) => {
  const heads = summaryHeadings(set.summary);
  const topics = heads.length ? heads : [set.title];
  const cards = [
    { icon: 'layers', title: t('Peta konsep'), body: (
      <div className="space-y-1.5">
        <div className="rounded-lg bg-emerald-500/20 px-2 py-1 text-[11px] text-ink w-fit">{set.title}</div>
        {topics.slice(0, 4).map(tp => <div key={tp} className="ml-4 rounded-lg bg-white/8 px-2 py-1 text-[11px] text-ink-muted w-fit max-w-full truncate">{tp}</div>)}
      </div>) },
    { icon: 'feather', title: t('Latihan tahriri + nilai AI'), body: (
      <div className="space-y-1.5 text-[11px] text-ink-muted">
        {topics.slice(0, 3).map((tp, i) => <div key={tp}>{i + 1}. {t('Jelaskan secara rinci: {topic}.', { topic: tp })} <span className="text-emerald-300">{t('Nilai 8/10')}</span></div>)}
      </div>) },
    { icon: 'bookOpen', title: t('Talkhis Arab siap cetak'), body: (
      <div dir="rtl" className="space-y-1 text-[12px] text-ink-muted" style={{ fontFamily: '"Noto Naskh Arabic", "Amiri", serif' }}>
        <div className="text-emerald-300">﴿ الْبَابُ الْأَوَّلُ ﴾</div>
        <div>تَعْرِيفُهُ لُغَةً وَاصْطِلَاحًا، وَأَقْسَامُهُ، وَشُرُوطُهُ</div>
        <div>الْخِلَافُ فِي الْمَسْأَلَةِ وَأَدِلَّةُ كُلِّ قَوْلٍ</div>
      </div>) },
  ];
  return (
    <div className="mt-6 rounded-2xl border border-gold-500/25 bg-gold-500/[0.04] p-4 md:p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
        <div>
          <div className="text-sm font-semibold text-ink">{t('Yang bisa dibuat dari materi ini')}</div>
          <div className="text-xs text-ink-muted mt-0.5">{t('Ringkasan tadi baru permulaan. Pelanggan bisa membuat semua ini dari materi yang sama.')}</div>
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        {cards.map(c => (
          <button key={c.title} onClick={() => { window.logFunnel?.('paywall', 'preview'); openAiUpgrade('preview'); }}
            className="relative text-left rounded-xl border border-white/10 bg-black/20 p-3 overflow-hidden hover:border-gold-500/40 transition">
            <div className="flex items-center gap-1.5 text-xs font-medium text-ink mb-2"><Icon name={c.icon} className="w-3.5 h-3.5 text-gold-300"/>{c.title}</div>
            <div aria-hidden="true" className="select-none pointer-events-none" style={{ filter: 'blur(3.5px)' }}>{c.body}</div>
            <div className="absolute inset-x-0 bottom-0 top-8 flex items-center justify-center">
              <span className="flex items-center gap-1 rounded-full bg-black/70 border border-gold-500/30 px-2.5 py-1 text-[11px] text-gold-200">
                <Icon name="crown" className="w-3 h-3"/> {t('Buka')}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

/* Ajakan uji diri setelah membaca ringkasan/talkhis: ringkasan hanya pintu masuk, yang menguatkan ingatan
   adalah mengeluarkan kembali isinya dari kepala sendiri (flashcard, kuis, tahriri). */
const SelfTestNudge = ({ goTo, kind = 'ringkasan' }) => {
  if (!goTo) return null;
  const go = (step, sub, what) => { window.logFunnel?.('selftest', what); goTo(step, sub); };
  const kindLabel = t(kind);
  return (
    <div className="mt-5 rounded-2xl border border-gold-500/30 bg-gold-500/8 p-4 sm:p-5">
      <div className="text-sm font-semibold text-ink mb-1">{t('Sudah baca {kind}-nya? Sekarang uji dirimu.', { kind: kindLabel })}</div>
      <p className="text-xs text-ink-muted leading-relaxed mb-3">
        {t('Membaca {kind} baru langkah awal. Ilmu menempel saat kamu mengeluarkannya lagi dari kepalamu sendiri, lalu cocokkan dengan muqarrar aslinya.', { kind: kindLabel })}
      </p>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => go('hafalkan', 'cards', 'cards')} className="btn btn-primary text-xs px-4 py-2"><Icon name="layers" className="w-3.5 h-3.5"/> {t('Hafalkan dengan flashcard')}</button>
        <button onClick={() => go('uji', 'quiz', 'quiz')} className="text-xs px-4 py-2 rounded-xl border border-white/12 text-ink hover:border-emerald-500/35 inline-flex items-center gap-1.5"><Icon name="target" className="w-3.5 h-3.5"/> {t('Kerjakan kuis')}</button>
        <button onClick={() => go('uji', 'essay', 'essay')} className="text-xs px-4 py-2 rounded-xl border border-white/12 text-ink hover:border-emerald-500/35 inline-flex items-center gap-1.5"><Icon name="pen" className="w-3.5 h-3.5"/> {t('Latihan tahriri')}</button>
      </div>
    </div>
  );
};

const SummaryTab = ({ set, setSet, access, askTutor, goTo }) => {
  const { busy, generate, upgrade } = useGenerate(set, setSet, 'summary', 'summary');
  const summaryRef = useRef(null);
  const selected = useTextSelection(summaryRef);
  const [lang, setLang] = useState(set.summary_lang || 'id');
  const [view, setView] = useState('full');
  const saveKurasah = useKurasahSave();
  const continuation = useSummaryContinuation(set, setSet);
  const [live, pushLive, resetLive] = useLiveText();
  const cite = useCite(set);
  const start = (l) => { resetLive(); generate({ lang: l }, (_, full) => pushLive(full)); };
  const longMaterial = (set.content || '').length > LONG_MATERIAL_CHARS;

  useEffect(() => { if (set.summary) markProgress(set, setSet, 'summary_read'); }, [!!set.summary]);
  useEffect(() => { if (!busy) resetLive(); }, [busy]);

  if (upgrade) return <UpgradeCard message={upgrade}/>;
  if (busy && live) {
    return (
      <div>
        <AiProgress compact flowing kind="summary" label={t('AI sedang menulis ringkasanmu…')} detail={t('{n} kata', { n: live.trim().split(/\s+/).length.toLocaleString('id-ID') })} className="mb-3 max-w-md"/>
        <SummaryView markdown={longMaterial ? `## 📄 ${t('Bagian {n}', { n: 1 })}\n${demoteHeadings(live)}` : live} rtl={lang === 'ar'} source={set.content}/>
      </div>
    );
  }
  if (!set.summary || busy) {
    if (!busy && !canGenerate(access, 'summary', set)) return <UpgradeCard/>;
    return (
      <GeneratePanel icon="bookOpen" kind="summary" title={t('Ringkasan gaya kitab')}
        desc={t("Poin inti, ta'rif lughatan & istilahan, taqsim, syarat & rukun, khilaf & tarjih, dalil, dan perkiraan soal imtihan — dari materimu sendiri.")}
        cta={t('Buat ringkasan')} busy={busy} onGenerate={() => start(lang)}>
        <div className="mb-5"><LangPicker value={lang} onChange={setLang}/></div>
      </GeneratePanel>
    );
  }

  const isArabic = set.summary_lang === 'ar';
  // Talkhisan kuliah dari Live Caption bisa membawa versi bagannya.
  const { teks, bagan } = pisahBagan(set.summary);
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        {access.tier === 'pro'
          ? <LangPicker value={set.summary_lang || 'id'} disabled={continuation.continuing} onChange={(l) => { setLang(l); start(l); }}/>
          : <Pill>{t(SUMMARY_LANG_OPTIONS.find(o => o.id === (set.summary_lang || 'id'))?.label)}</Pill>}
        <div className="flex items-center gap-2 ml-auto">
        <KanvasButton disabled={continuation.continuing} open={() => window.openKanvas({
          key: `ringkasan:${set.id}`, title: `${t('Ringkasan')} · ${set.title}`, md: teks, kind: 'ai', rtl: isArabic, setId: set.id, tags: ['ringkasan'],
          onAsk: askTutor ? (sel) => askTutor(explainSelectionText(sel, 'ringkasan')) : null,
          onCards: (cards) => setSet(s => ({ ...s, flashcards: cards })),
        })}/>
        <ToolbarActions actions={[
          { icon: 'copy', label: t('Salin'), onClick: () => navigator.clipboard?.writeText(teks) },
          { icon: 'bookmark', label: t('Simpan ke Kurasah'), onClick: () => saveKurasah(`${t('Ringkasan')} — ${set.title}`, teks, ['ringkasan'], set.id) },
        ]}/>
        </div>
      </div>
      <MissingTranslationNote md={teks} lang={set.summary_lang} busy={busy} onRetry={access.tier === 'pro' ? () => start('id+ar') : null}/>
      {askTutor && <p className="hidden md:block text-[11px] text-ink-soft mb-2">{t('Ada yang belum jelas? Blok kalimatnya untuk minta penjelasan tutor.')}</p>}
      {bagan && <window.TalkhisViewSwitch view={view} onChange={setView}/>}
      <div ref={summaryRef}>
        {bagan && view === 'bagan'
          ? <window.BaganBody bagan={{ text: bagan }} ltr={!isArabic} catatan={t('Bagan dibuat AI dari talkhisan kuliah ini. Rinciannya tetap ada di talkhis lengkap.')}/>
          : <SummaryView rtl={isArabic} source={set.content} onCite={cite.onCite} hint={askTutor ? t('Blok kalimat yang belum jelas → tutor menjelaskan.') : null}
          markdown={continuation.continuing && continuation.live ? summaryPreview(set, continuation.live) : teks}/>}
      </div>
      {askTutor && selected && (
        <SelectionBar>
          <button onClick={() => askTutor(explainSelectionText(selected, 'ringkasan'))} className="btn btn-primary text-xs px-4 py-2">
            <Icon name="messageSquare" className="w-3.5 h-3.5"/> {t('Jelaskan ke aku')}
          </button>
        </SelectionBar>
      )}
      <SummaryContinuationNote state={continuation} progress={set.progress}/>
      {cite.modal}
      {!continuation.partial && (
        <FeedbackBar setId={set.id} kind="summary" content={set.summary} model={set.progress?.models?.summary} className="mt-4" label={t('Ringkasan ini akurat & membantu?')}/>
      )}
      {!continuation.continuing && <SelfTestNudge goTo={goTo}/>}
      {access.tier !== 'pro' && <LockedPreview set={set}/>}
      <BattleStudyBanner set={set} />
    </div>
  );
};

/* ── Titik lemah (cermin weakPoints di server) ──
   Kuis yang salah di percobaan terakhir, flashcard yang terakhir ditandai "belum hafal", tahriri bernilai < 7. */
const weakList = (set) => {
  const out = [];
  const quiz = set.quiz || [];
  (set.progress?.quiz_wrong || []).forEach(i => { if (quiz[i]?.question) out.push({ kind: 'Kuis', text: quiz[i].question }); });
  (set.flashcards || []).filter(c => c.box === 1 && c.due).forEach(c => out.push({ kind: 'Flashcard', text: c.q }));
  const latest = new Map();
  (set.essay_attempts || []).forEach(a => { if (Number.isInteger(a?.index)) latest.set(a.index, a); });
  [...latest.values()].filter(a => Number(a.skor) < 7).forEach(a => {
    const e = (set.essays || [])[a.index];
    if (e) out.push({ kind: `Tahriri ${a.skor}/10`, text: e.soal_id || e.soal_ar });
  });
  return out;
};

/* Pemilih bagian untuk i'rab tanpa memblok teks (memblok teks Arab dengan mouse sering gagal, terutama di laptop).
   Dua cara: klik satu kalimat yang sudah dipotong otomatis, atau klik kata pertama lalu kata terakhir. Maks 400 huruf. */
const IRAB_MAX = 400;
const splitSentences = (p) => {
  const parts = String(p).split(/(?<=[.!?؟؛:\n])\s+|(?<=،)\s+(?=\S{2,})/).map(x => x.trim()).filter(Boolean);
  // Dipotong di akhir kalimat dan di koma Arab; potongan yang terlalu pendek digabung ke sebelumnya.
  const out = [];
  for (const x of parts) {
    if (out.length && (x.length < 25 || out[out.length - 1].length < 25) && out[out.length - 1].length + x.length + 1 <= IRAB_MAX) out[out.length - 1] += ' ' + x;
    else out.push(x);
  }
  return out;
};
const IrabPicker = ({ text, onPick, onClose }) => {
  const words = useMemo(() => String(text).split(/\s+/).filter(Boolean), [text]);
  const sentences = useMemo(() => splitSentences(text), [text]);
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const lo = a == null ? null : b == null ? a : Math.min(a, b);
  const hi = a == null ? null : b == null ? a : Math.max(a, b);
  const picked = lo == null ? '' : words.slice(lo, hi + 1).join(' ');
  const clickWord = (i) => {
    if (a == null || b != null) { setA(i); setB(null); }
    else setB(i);
  };
  const arFont = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif' };
  return (
    <div className="mt-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.05] p-3 md:p-4" data-irab-picker>
      <div className="flex items-start justify-between gap-2">
        <div className="text-sm font-semibold text-ink">{t("Pilih bagian yang mau di-i'rab")}</div>
        <button onClick={onClose} className="text-xs text-ink-soft hover:text-ink px-2">{t('Tutup')}</button>
      </div>
      {text.length <= IRAB_MAX && (
        <button onClick={() => onPick(text)} className="btn btn-primary text-xs px-3.5 py-1.5 mt-2" data-irab-all>{t("I'rab seluruh paragraf ini")}</button>
      )}
      {sentences.length > 1 && (
        <>
          <div className="text-[11px] text-ink-muted mt-3 mb-1.5">{t('Cara 1 · klik satu kalimat:')}</div>
          <div className="space-y-1.5">
            {sentences.map((x, i) => (
              <button key={i} dir="rtl" onClick={() => x.length <= IRAB_MAX && onPick(x)} disabled={x.length > IRAB_MAX} data-irab-sentence
                className="block w-full text-right rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-ink hover:border-emerald-400/50 hover:bg-emerald-500/10 disabled:opacity-50"
                style={{ ...arFont, fontSize: 18, lineHeight: 1.8 }}>
                {x}{x.length > IRAB_MAX && <span dir="ltr" className="block text-[11px] text-amber-300 font-sans">{t('Terlalu panjang. Pakai cara 2.')}</span>}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="text-[11px] text-ink-muted mt-3 mb-1.5">{sentences.length > 1 ? t('Cara 2 · klik kata pertama, lalu klik kata terakhir:') : t('Klik kata pertama, lalu klik kata terakhir:')}</div>
      <div dir="rtl" className="flex flex-wrap gap-1 leading-loose" style={{ ...arFont, fontSize: 19 }}>
        {words.map((w, i) => {
          const on = lo != null && i >= lo && i <= hi;
          return (
            <button key={i} onClick={() => clickWord(i)} data-irab-word={i}
              className={`rounded-md px-1.5 py-0.5 ${on ? 'bg-emerald-500/30 text-emerald-50 ring-1 ring-emerald-400/60' : 'text-ink hover:bg-white/10'}`}>{w}</button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => picked.length <= IRAB_MAX && onPick(picked)} disabled={picked.length > IRAB_MAX} className="btn btn-primary text-xs px-3.5 py-1.5 disabled:opacity-50" data-irab-pick>
            {t("I'rab bagian ini ({n}/{max} huruf)", { n: picked.length, max: IRAB_MAX })}
          </button>
          {picked.length > IRAB_MAX && <span className="text-[11px] text-amber-300">{t('Terlalu panjang, pilih lebih sedikit kata.')}</span>}
          <button onClick={() => { setA(null); setB(null); }} className="text-xs text-ink-soft hover:text-ink">{t('Ulangi pilihan')}</button>
        </div>
      )}
    </div>
  );
};

// Teks yang sedang diblok di dalam container (kosong bila tidak ada).
const useTextSelection = (containerRef) => {
  const [selected, setSelected] = useState('');
  useEffect(() => {
    let timer;
    const onSel = () => {
      const sel = window.getSelection();
      const text = sel?.toString().trim() || '';
      clearTimeout(timer);
      if (text && containerRef.current?.contains(sel.anchorNode)) { setSelected(text); return; }
      // Ditunda supaya ketukan tombol di bar tidak kalah cepat dengan hilangnya seleksi.
      timer = setTimeout(() => setSelected(''), 400);
    };
    document.addEventListener('selectionchange', onSel);
    return () => { document.removeEventListener('selectionchange', onSel); clearTimeout(timer); };
  }, []);
  return selected;
};

const SelectionBar = ({ children }) => (
  <div className="fixed left-1/2 -translate-x-1/2 z-[70] flex gap-2 p-2 rounded-2xl border border-emerald-500/30 shadow-2xl max-w-[calc(100vw-24px)] flex-wrap justify-center"
    style={{ bottom: 'calc(var(--tabbar-height, 0px) + 20px)', background: 'rgba(var(--surf, 12,12,12),0.95)', backdropFilter: 'blur(12px)' }}>
    {children}
  </div>
);

const explainSelectionText = (selected, where) =>
  `Jelaskan bagian ${where}ku ini dengan bahasa sederhana, beri contoh, lalu cek pemahamanku:\n\n"${selected.slice(0, 1500)}"`;

/* ── Kartu penguasaan materi ──
   Ringkasan hasil latihan (hafalan, kuis, tahriri) + daftar yang perlu diperkuat, dengan jalan pintas ke tutor. */
const MasteryCard = ({ set, askTutor }) => {
  const [open, setOpen] = useState(false);
  const cards = set.flashcards || [];
  const quiz = set.quiz || [];
  const weak = weakList(set);
  const latest = new Map();
  (set.essay_attempts || []).forEach(a => { if (Number.isInteger(a?.index)) latest.set(a.index, a); });
  const essayScores = [...latest.values()].map(a => Number(a.skor)).filter(n => Number.isFinite(n));
  const stats = [
    cards.length > 0 && { label: t('status|Hafalan'), value: `${cards.filter(c => (c.box || 1) >= 4).length}/${cards.length}`, hint: t('kartu hafal') },
    set.quiz_best_score != null && quiz.length > 0 && { label: t('Kuis'), value: `${set.quiz_best_score}/${quiz.length}`, hint: t('skor terbaik') },
    essayScores.length > 0 && { label: 'Tahriri', value: (essayScores.reduce((a, b) => a + b, 0) / essayScores.length).toFixed(1), hint: t('rata-rata /10') },
  ].filter(Boolean);
  if (!stats.length && !weak.length) return null;

  return (
    <div className="card-glass mb-5 overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 px-4 py-3 text-left flex-wrap">
        <Icon name="target" className="w-4 h-4 text-emerald-300 flex-shrink-0"/>
        <span className="text-sm font-medium text-ink flex-1 sm:flex-none">{t('Penguasaan materi')}</span>
        <span className="flex items-center gap-3 flex-wrap text-xs text-ink-muted order-last basis-full pl-7 sm:order-none sm:basis-auto sm:pl-0 sm:flex-1 min-w-0">
          {stats.map(st => <span key={st.label}>{st.label} <b className="text-ink">{st.value}</b></span>)}
          {weak.length > 0 && <span className="text-amber-300">{t('{n} perlu diperkuat', { n: weak.length })}</span>}
        </span>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} className="w-4 h-4 text-ink-soft flex-shrink-0"/>
      </button>
      {open && (
        <div className="px-4 pb-4 border-t border-white/[0.06] pt-3">
          {stats.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mb-4">
              {stats.map(st => (
                <div key={st.label} className="rounded-xl bg-white/3 border border-white/8 px-3 py-2.5">
                  <div className="font-display text-xl font-semibold text-ink leading-none">{st.value}</div>
                  <div className="text-[11px] text-ink-muted mt-1">{st.label} · {st.hint}</div>
                </div>
              ))}
            </div>
          )}
          {weak.length > 0 ? (
            <>
              <div className="text-xs font-semibold text-amber-300 mb-2">{t('Perlu diperkuat')}</div>
              <ul className="space-y-1.5 mb-4">
                {weak.slice(0, 8).map((w, i) => (
                  <li key={i} className="text-sm text-ink flex gap-2" dir="auto">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/6 text-ink-muted flex-shrink-0 h-fit mt-0.5">{t(w.kind)}</span>
                    <span className="min-w-0"><AiInline text={w.text.length > 160 ? w.text.slice(0, 160) + '…' : w.text}/></span>
                  </li>
                ))}
              </ul>
              <AskTutorButton askTutor={askTutor} label={t('Perkuat bagian ini dengan tutor')} text={WEAK_SUGGESTION}/>
            </>
          ) : (
            <p className="text-sm text-ink-muted">{t('Belum ada bagian yang tercatat lemah. Lanjutkan latihan kuis, flashcard, dan tahriri untuk mengecek pemahamanmu.')}</p>
          )}
        </div>
      )}
    </div>
  );
};

// Tombol "Tanya tutor" (hanya tampil untuk pelanggan; askTutor null untuk akun coba gratis).
const AskTutorButton = ({ askTutor, text, label = t('Tanya tutor'), className = '' }) => (
  askTutor ? (
    <button onClick={() => askTutor(text)}
      className={`inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 ${className}`}>
      <Icon name="messageSquare" className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/> {label}
    </button>
  ) : null
);

/* ── 1b. Peta konsep ──
   Dua tampilan: "Peta" (pohon bercabang ke kanan, tiap cabang utama berwarna sendiri) dan "Daftar"
   (kerangka bernomor gaya taqsim 1 · 1.1 · 1.1.1). Kotak peta sengaja ringkas — penjelasan muncul di panel
   saat kotak diketuk, atau di dalam kotak kalau "Keterangan" dinyalakan (default menyala). Di Daftar,
   keterangan juga memuat penjelasan dan contoh tiap butir. */

const MM_VIEW_KEY = 'talqeeh_mindmap_view';
const MM_NOTES_KEY = 'talqeeh_mindmap_notes';

const readPref = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const savePref = (key, v) => { try { localStorage.setItem(key, v); } catch {} };

// Tampilan Daftar = tampilan baca: keterangan, penjelasan, dan contoh ditulis langsung di bawah tiap butir.
const OutlineExplain = ({ node }) => (
  <>
    {node.note && <span className="mm-ol-note">{noteText(node.note)}</span>}
    {node.detail && <span className="mm-ol-detail">{noteText(node.detail)}</span>}
    {node.contoh && <span className="mm-ol-contoh"><b className="text-ink-muted font-semibold">{t('Contoh:')}</b> {noteText(node.contoh)}</span>}
  </>
);

const OutlineNode = ({ node, num, depth, color, showNotes, onSelect, path }) => {
  const tx = mmText(node);
  return (
  <li className={depth === 1 ? 'mm-ol-top' : ''} style={{ '--c': color }}>
    <button onClick={() => onSelect(path)} className="mm-ol-row">
      <span className="mm-ol-num">{num}</span>
      <span className="min-w-0">
        {tx.label && <span className={depth === 1 ? 'mm-ol-label-top' : 'mm-ol-label'}>{tx.label}</span>}
        {tx.ar && <span className="mm-ol-ar" dir="rtl">{tx.ar}</span>}
        {showNotes && <OutlineExplain node={node}/>}
      </span>
    </button>
    {mmChildren(node).length > 0 && (
      <ol className="mm-ol">
        {mmChildren(node).map((c, i) => (
          <OutlineNode key={i} node={c} num={`${num}.${i + 1}`} depth={depth + 1} color={color} showNotes={showNotes} onSelect={onSelect} path={`${path}.${i}`}/>
        ))}
      </ol>
    )}
  </li>
  );
};

const noteText = (text) => <AiInline text={text}/>;

const MindmapTab = ({ set, setSet, access, askTutor }) => {
  const { busy, generate, upgrade } = useGenerate(set, setSet, 'mindmap', 'mindmap');
  const saveKurasah = useKurasahSave();
  const toastMm = useToast();
  const [saving, setSaving] = useState(false);
  const downloadJpg = async () => {
    setSaving(true);
    try { await downloadMindmapJpg(set.mindmap, { title: set.title, withNotes: true }); toastMm.push(t('Peta konsep diunduh sebagai JPG.')); }
    catch { toastMm.push(t('Gagal membuat gambar. Coba lagi.')); }
    setSaving(false);
  };
  const root = set.mindmap;
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches;
  const [view, setView] = useState(() => readPref(MM_VIEW_KEY, narrow ? 'outline' : 'map'));
  const [showNotes, setShowNotes] = useState(() => readPref(MM_NOTES_KEY, '1') === '1');
  const { ui, selected, setSelected, select, expandAll, collapseAll } = useMindmapUi(root, showNotes);
  const mapView = useMapView();
  const [full, setFull] = useState(false);
  useEffect(() => { if (root) window.markMethod?.('dual-coding'); }, [!!root]);
  const detailRef = useRef(null);
  // Di desktop, penjelasan mengambang di atas peta; di HP dan tampilan Daftar, di bawahnya.
  const floatingDetail = view === 'map' && !narrow;

  useEffect(() => { if (set.mindmap) markProgress(set, setSet, 'mindmap_viewed'); }, [!!set.mindmap]);
  // Panel di bawah peta/daftar digulirkan supaya langsung terlihat setelah kotak diketuk.
  useEffect(() => {
    if (selected && !full && !floatingDetail) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  }, [selected]);

  if (upgrade) return <UpgradeCard message={upgrade}/>;
  if (!root || busy) {
    if (!busy && !canGenerate(access, 'mindmap', set)) {
      return <UpgradeCard title={t('Peta konsep khusus pelanggan')} message={t("Lihat seluruh materi sebagai pohon taqsimat: ta'rif, pembagian, syarat, rukun, khilaf, dan dalil — bisa dibuka-tutup per cabang.")}/>;
    }
    return (
      <GeneratePanel icon="network" kind="mindmap" title={t('Peta konsep (taqsimat)')} eta={t('20–40 detik')}
        desc={t("Seluruh materi sebagai pohon bercabang: ta'rif, pembagian, syarat, rukun, khilaf, dan dalil. Cocok untuk muraja'ah cepat sebelum imtihan.")}
        cta={t('Buat peta konsep')} busy={busy} onGenerate={() => generate()}/>
    );
  }

  const changeView = (v) => { setView(v); savePref(MM_VIEW_KEY, v); };
  // Pertanyaan ke tutor tentang kotak yang dipilih, lengkap dengan jalurnya dari pusat peta.
  const askAbout = askTutor ? (path) => {
    const trail = path.split('.').map((_, i, a) => a.slice(0, i + 1).join('.'))
      .map(pp => pp.split('.').slice(1).reduce((n, i) => mmChildren(n)[+i], root)).filter(Boolean);
    const node = trail[trail.length - 1];
    const name = (n) => { const tx = mmText(n); return tx.label || tx.ar; };
    setFull(false);
    askTutor(`Jelaskan lebih dalam tentang "${name(node)}"${trail.length > 1 ? ` (bagian dari: ${trail.slice(0, -1).map(name).join(' → ')})` : ''} di materi ini. Ajarkan bertahap dengan contoh.`);
  } : null;
  const toggleNotes = () => { setShowNotes(v => { savePref(MM_NOTES_KEY, v ? '0' : '1'); return !v; }); };

  return (
    <div>
      <div className="flex items-center gap-1.5 md:gap-2 mb-3 flex-wrap">
        <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1">
          {[['map', t('Peta'), 'network'], ['outline', t('Daftar'), 'list']].map(([id, label, icon]) => (
            <button key={id} onClick={() => changeView(id)}
              className={`text-xs px-2.5 md:px-3 py-2 md:py-1.5 rounded-lg inline-flex items-center gap-1.5 ${view === id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>
              <Icon name={icon} className="hidden sm:block w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/>{label}
            </button>
          ))}
        </div>
        <button onClick={toggleNotes} aria-pressed={showNotes}
          className={`text-xs px-2.5 md:px-3 h-10 md:h-auto md:py-2 rounded-lg border inline-flex items-center gap-1.5 ${showNotes ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200' : 'border-white/10 bg-white/4 text-ink-muted hover:text-ink'}`}>
          <Icon name="info" className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/> <span className="md:hidden">{t('Keterangan')}</span><span className="hidden md:inline">{showNotes ? t('Keterangan tampil') : t('Keterangan tersembunyi')}</span>
        </button>
        {view === 'map' && <div className="hidden md:block"><ZoomControl view={mapView}/></div>}
        <button onClick={() => setFull(true)} aria-label={t('Layar penuh')}
          className="text-xs px-3 h-10 md:h-auto md:py-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 inline-flex items-center gap-1.5">
          <Icon name="maximize" className="w-3.5 h-3.5" style={{ stroke: 'currentColor' }}/><span className="hidden md:inline">{t('Layar penuh')}</span>
        </button>
        <div className="flex gap-2 flex-wrap ms-auto">
          <ToolbarActions actions={[
            view === 'map' && { icon: 'chevronDown', label: t('lipat|Buka semua'), onClick: expandAll },
            view === 'map' && { icon: 'chevronUp', label: t('Tutup semua'), onClick: collapseAll },
            { icon: 'download', label: saving ? t('Membuat gambar…') : t('Unduh JPG'), onClick: downloadJpg, disabled: saving },
            { icon: 'bookmark', label: t('Simpan ke Kurasah'), onClick: () => saveKurasah(`${t('Peta konsep')} — ${set.title}`, mindmapToMarkdown(root), ['peta-konsep'], set.id) },
            { icon: 'refresh', label: t('Buat ulang'), onClick: () => generate(), disabled: busy },
          ]}/>
        </div>
      </div>

      {view === 'map' ? (
        <>
          <MapCanvas root={root} ui={ui} view={mapView} minZoom={narrow ? 0.72 : 0.45} canvasClass="card-glass">
            {floatingDetail && selected && <MindDetail floating root={root} path={selected} onSelect={select} onClose={() => setSelected(null)}
              onFocus={(p) => mapView.ctl.current?.focus(p)} renderNote={noteText} onAsk={askAbout}/>}
          </MapCanvas>
          <p className="text-[11px] text-ink-soft mt-2">
            {t('Ketuk kotak untuk penjelasan')} · <span className="text-ink-muted">+N</span> {t('membuka cabang · seret untuk menggeser')} · {narrow ? t('cubit dua jari untuk zoom') : t('Ctrl + scroll untuk zoom')} · <button onClick={() => setFull(true)} className="text-emerald-300 hover:text-emerald-200">{t('buka layar penuh')}</button>
          </p>
        </>
      ) : (
        <div className="card-glass p-4 md:p-6">
          <button onClick={() => select('0')} className="text-left w-full mb-4">
            <div className="font-display text-lg md:text-xl font-semibold text-ink leading-snug">{mmText(root).label || mmText(root).ar}</div>
            {root.ar && <div dir="rtl" className="text-gold-300" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 20, lineHeight: 1.8 }}>{root.ar}</div>}
            {showNotes && <div className="mt-1" style={{ '--c': '#3ecf8e' }}><OutlineExplain node={root}/></div>}
          </button>
          <ol className="mm-ol mm-ol-root">
            {mmChildren(root).map((c, i) => (
              <OutlineNode key={i} node={c} num={`${i + 1}`} depth={1} color={MM_COLORS[i % MM_COLORS.length]}
                showNotes={showNotes} onSelect={select} path={`0.${i}`}/>
            ))}
          </ol>
        </div>
      )}

      {!floatingDetail && (
        <div ref={detailRef} className="scroll-mb-24">
          {selected && !full && <MindDetail root={root} path={selected} onSelect={select} onClose={() => setSelected(null)} renderNote={noteText} onAsk={askAbout}/>}
        </div>
      )}

      {full && (
        <MindFullscreen title={set.title} root={root} ui={ui} selected={selected} onSelect={select}
          onClearSelection={() => setSelected(null)} onClose={() => setFull(false)}
          onExpandAll={expandAll} onCollapseAll={collapseAll} showNotes={showNotes} toggleNotes={toggleNotes} renderNote={noteText} onAsk={askAbout}/>
      )}

      <FeedbackBar setId={set.id} kind="mindmap" model={set.progress?.models?.mindmap} content={mindmapToMarkdown(root)} className="mt-4" label={t('Peta konsep ini sesuai materi?')}/>
    </div>
  );
};


/* ── 1c. Materi asli + terjemah, i'rab, harakat ── */

/* Mode latihan i'rab: i'rab tiap kata ditutup dulu supaya pelajar menebak kedudukannya sendiri,
   lalu mengetuk untuk mencocokkan. Pilihan diingat per perangkat; bawaannya aktif. */
const IRAB_PRACTICE_KEY = 'talqeeh_irab_practice';
const IrabResult = ({ result, onSaveKurasah, onAddCard, setId, model }) => {
  const [practice, setPractice] = useState(() => { try { return localStorage.getItem(IRAB_PRACTICE_KEY) !== 'off'; } catch { return true; } });
  const [opened, setOpened] = useState(() => new Set());
  const togglePractice = () => {
    const next = !practice;
    setPractice(next); setOpened(new Set());
    try { localStorage.setItem(IRAB_PRACTICE_KEY, next ? 'on' : 'off'); } catch {}
  };
  const open = (i) => setOpened(prev => new Set(prev).add(i));
  const total = result.irab.length;
  const allOpen = !practice || opened.size >= total;
  return (
  <div className="space-y-5">
    <div className="flex items-start gap-2">
      <ArabicText size={26} className="flex-1">{result.teks}</ArabicText>
      <SpeakButton text={result.teks}/>
    </div>
    <div className="grid md:grid-cols-2 gap-3">
      <div className="rounded-xl bg-white/4 border border-white/8 p-4">
        <div className="text-[11px] uppercase tracking-wider text-gold-400 mb-1">{t('Terjemah harfiyah')}</div>
        <div className="text-sm text-ink leading-relaxed"><AiInline text={result.terjemah_harfiyah}/></div>
      </div>
      <div className="rounded-xl bg-white/4 border border-white/8 p-4">
        <div className="text-[11px] uppercase tracking-wider text-emerald-300 mb-1">{t('Terjemah bebas')}</div>
        <div className="text-sm text-ink leading-relaxed"><AiInline text={result.terjemah_bebas}/></div>
      </div>
    </div>
    <div>
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="text-[11px] uppercase tracking-wider text-gold-400">I'rab</div>
        <div className="flex items-center gap-2">
          {practice && !allOpen && (
            <button onClick={() => setOpened(new Set(result.irab.map((_, i) => i)))} className="text-[11px] px-2.5 py-1 rounded-lg border border-white/10 text-ink-muted hover:text-ink">{t('Tampilkan semua')}</button>
          )}
          <button onClick={togglePractice} className={`text-[11px] px-2.5 py-1 rounded-lg border ${practice ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>
            {practice ? t('Mode latihan: aktif') : t('Mode latihan: mati')}
          </button>
        </div>
      </div>
      {practice && !allOpen && (
        <p className="text-xs text-ink-muted mb-2">{t('Tebak dulu kedudukan tiap kata, lalu ketuk untuk mencocokkan jawabanmu.')}</p>
      )}
      <div className="rounded-xl border border-white/8 overflow-hidden">
        {result.irab.map((w, i) => (
          <div key={i} className="grid grid-cols-[minmax(70px,auto)_1fr] gap-3 px-4 py-3 border-b border-white/6 last:border-0 odd:bg-white/2">
            <div dir="rtl" className="text-gold-300 text-right" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 20 }}>{w.kata}</div>
            {practice && !opened.has(i) ? (
              <button onClick={() => open(i)} className="min-w-0 text-left rounded-lg border border-dashed border-white/15 px-3 py-2 text-xs text-ink-muted hover:border-emerald-500/40 hover:text-ink">
                {t("Apa kedudukan kata ini? Ketuk untuk melihat i'rabnya.")}
              </button>
            ) : (
            <div className="min-w-0">
              <div dir="rtl" className="text-ink text-right" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 16, lineHeight: 1.8 }}>{plainAi(w.irab)}</div>
              {w.penjelasan && <div className="text-xs text-ink-muted mt-0.5"><AiInline text={w.penjelasan}/></div>}
              {w.ragu && (
                <div className="mt-2 rounded-lg border border-gold-500/30 bg-gold-500/8 px-3 py-2">
                  <div className="text-[11px] text-gold-300 mb-0.5">{t('Ada wajh lain, cek ke kitab nahwu atau ustaz')}</div>
                  <div dir="auto" className="text-xs text-ink leading-relaxed" style={{ fontFamily: '"Noto Naskh Arabic", "DM Sans", serif' }}>{w.alternatif}</div>
                </div>
              )}
            </div>
            )}
          </div>
        ))}
      </div>
    </div>
    {result.mufradat?.length > 0 && (
      <div>
        <div className="text-[11px] uppercase tracking-wider text-gold-400 mb-2">Mufradat</div>
        <div className="flex flex-wrap gap-2">
          {result.mufradat.map((m, i) => (
            <span key={i} className="px-3 py-1.5 rounded-xl bg-white/4 border border-white/8 text-sm text-ink">
              <span dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17 }}>{m.ar}</span> · {m.makna}
            </span>
          ))}
        </div>
      </div>
    )}
    {result.catatan && (
      <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 p-4 text-sm text-ink-muted leading-relaxed">
        <span className="text-emerald-300 font-medium">{t('Faedah:')} </span><AiInline text={result.catatan}/>
      </div>
    )}
    <div className="flex gap-2 flex-wrap">
      <ToolbarButton icon="layers" onClick={onAddCard}>{t('Jadikan flashcard')}</ToolbarButton>
      <ToolbarButton icon="bookmark" onClick={onSaveKurasah}>{t('Simpan ke Kurasah')}</ToolbarButton>
    </div>
    {setId && (
      <FeedbackBar setId={setId} kind="irab" model={model} label={t("Terjemah & i'rab ini tepat?")}
        content={`${result.teks}\n${result.terjemah_bebas}\n${result.irab.map(w => `${w.kata}: ${w.irab}`).join('\n')}`}/>
    )}
  </div>
  );
};

const irabToMarkdown = (r) =>
  `## ${r.teks}\n\n**${t('Terjemah harfiyah')}:** ${r.terjemah_harfiyah}\n\n**${t('Terjemah bebas')}:** ${r.terjemah_bebas}\n\n| ${t('Kata')} | I'rab | ${t('Penjelasan')} |\n|---|---|---|\n` +
  r.irab.map(w => `| ${w.kata} | ${w.irab} | ${w.penjelasan}${w.ragu ? ` (${t('wajh lain')}: ${w.alternatif})` : ''} |`).join('\n') +
  (r.catatan ? `\n\n**${t('Faedah:')}** ${r.catatan}` : '');

/* Tampilan sementara selama i'rab mengalir: terjemah muncul lebih dulu, lalu kata demi kata. Model teliti (Sonnet)
   butuh waktu, jadi pengguna melihat kemajuan, bukan kerangka abu-abu selama setengah menit. */
const IrabLive = ({ text, live, secs }) => {
  const hasAny = live && (live.terjemah_bebas || live.terjemah_harfiyah || live.irab.length);
  const stage = !hasAny ? (secs < 6 ? t('Membaca teks…') : t("Menganalisis 'amil dan kedudukan tiap kata…"))
    : live.irab.length ? t("Menulis i'rab kata ke-{n}…", { n: live.irab.length + 1 }) : t('Menulis terjemah…');
  return (
    <div data-irab-live>
      <ArabicText size={24} className="mb-3">{(live && live.teks) || text}</ArabicText>
      <AiProgress compact flowing={!!hasAny} kind="irab" label={stage} detail={live && live.irab.length ? t('{n} kata selesai', { n: live.irab.length }) : ''} className="mb-4"/>
      {!hasAny ? <Skeleton lines={6}/> : (
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-3">
            {[[t('Terjemah harfiyah'), live.terjemah_harfiyah, 'text-gold-400'], [t('Terjemah bebas'), live.terjemah_bebas, 'text-emerald-300']].map(([label, val, c]) => (
              <div key={label} className="rounded-xl bg-white/4 border border-white/8 p-4">
                <div className={`text-[11px] uppercase tracking-wider mb-1 ${c}`}>{label}</div>
                {val ? <div className="text-sm text-ink leading-relaxed"><AiInline text={val}/></div> : <div className="h-3 w-2/3 rounded bg-white/8 animate-pulse mt-1"/>}
              </div>
            ))}
          </div>
          {live.irab.length > 0 && (
            <div className="rounded-xl border border-white/8 overflow-hidden">
              {live.irab.map((w, i) => (
                <div key={i} className="grid grid-cols-[minmax(70px,auto)_1fr] gap-3 px-4 py-3 border-b border-white/6 last:border-0 odd:bg-white/2">
                  <div dir="rtl" className="text-gold-300 text-right" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 20 }}>{w.kata}</div>
                  <div className="min-w-0">
                    <div dir="rtl" className="text-ink text-right" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 16, lineHeight: 1.8 }}>{plainAi(w.irab)}</div>
                    {w.penjelasan && <div className="text-xs text-ink-muted mt-0.5"><AiInline text={w.penjelasan}/></div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const IrabModal = ({ set, setSet, text, onClose }) => {
  const toast = useToast();
  const saveKurasah = useKurasahSave();
  const [result, setResult] = useState(null);
  const [model, setModel] = useState(null);
  const [error, setError] = useState('');
  const [cached, setCached] = useState(false);
  const [needUpgrade, setNeedUpgrade] = useState(false);
  const [run, setRun] = useState(0);   // > 0: analisis ulang (melewati hasil tersimpan)
  const [live, setLive] = useState(null); // hasil yang sedang mengalir: terjemah dulu, lalu i'rab kata demi kata
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    let alive = true;
    setResult(null); setError(''); setLive(null); setSecs(0);
    const started = Date.now();
    const tick = setInterval(() => alive && setSecs(Math.floor((Date.now() - started) / 1000)), 1000);
    const onDelta = (_, full) => {
      if (!alive) return;
      const p = partialJson(full) || {};
      setLive({
        teks: typeof p.teks === 'string' ? p.teks : partialString(full, 'teks'),
        terjemah_harfiyah: typeof p.terjemah_harfiyah === 'string' ? p.terjemah_harfiyah : partialString(full, 'terjemah_harfiyah'),
        terjemah_bebas: typeof p.terjemah_bebas === 'string' ? p.terjemah_bebas : partialString(full, 'terjemah_bebas'),
        irab: Array.isArray(p.irab) ? p.irab.filter(w => w && w.kata && w.irab) : [],
      });
    };
    aiStream('analyze', { set_id: set.id, mode: 'irab', text, ...(run > 0 ? { refresh: true } : {}) }, onDelta).then(d => {
      clearInterval(tick);
      if (!alive) return;
      if (!d.ok) { setError(d.error || t('Gagal menganalisis')); setNeedUpgrade(!!d.upgrade); if (d.upgrade) logFunnel('paywall', 'irab'); return; }
      setResult(d.data);
      setModel(d.model || null);
      setCached(!!d.cached);
      if (d.trial_left != null) {
        refreshAiStatus();
        toast.push(d.trial_left > 0 ? t("Coba gratis: sisa {n} kali i'rab.", { n: d.trial_left }) : t("Ini jatah coba i'rab gratis terakhirmu."));
      }
      if (!d.cached) setSet(s => ({ ...s, analyses: [...(s.analyses || []).filter(a => !(a.mode === 'irab' && a.input === text)), { mode: 'irab', input: text, output: d.data, model: d.model }] }));
    });
    return () => { alive = false; clearInterval(tick); };
  }, [text, run]);

  const addCard = async () => {
    const d = await aiCall('add-cards', { set_id: set.id, cards: [{ q: result.teks, a: result.terjemah_bebas }] });
    if (d.ok) { setSet(s => ({ ...s, flashcards: d.data })); toast.push(d.added ? t('Ditambahkan ke flashcard') : t('Kartu ini sudah ada')); }
    else toast.push(d.error || t('Gagal menambah kartu'));
  };

  return (
    <Modal open onClose={onClose} size="lg">
      <div className="p-5 md:p-7 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Pill tone="emerald">{t("Terjemah & I'rab")}</Pill>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg text-ink-muted hover:bg-white/5 flex items-center justify-center">
            <Icon name="x" className="w-4 h-4"/>
          </button>
        </div>
        {error ? (
          needUpgrade
            ? <UpgradeCard compact title={t("Jatah coba i'rab habis")} message={error}/>
            : <div className="text-sm text-rose-400">{error}</div>
        ) : !result ? (
          <IrabLive text={text} live={live} secs={secs}/>
        ) : (
          <>
            {cached && (
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 rounded-xl bg-white/4 border border-white/8 px-3 py-2">
                <span className="text-xs text-ink-muted">{t('Ini hasil analisis yang tersimpan. Kalau ada yang meragukan, minta AI menganalisis ulang.')}</span>
                <button onClick={() => setRun(r => r + 1)} className="text-xs px-3 py-1.5 rounded-lg border border-white/10 text-ink hover:border-emerald-500/30 hover:text-emerald-300 inline-flex items-center gap-1.5">
                  <Icon name="refresh" className="w-3.5 h-3.5"/> {t('Analisis ulang')}
                </button>
              </div>
            )}
            <IrabResult result={result} onAddCard={addCard} setId={set.id} model={model}
              onSaveKurasah={() => saveKurasah(`I'rab — ${result.teks.slice(0, 40)}`, irabToMarkdown(result), ['irab'], set.id)}/>
          </>
        )}
      </div>
    </Modal>
  );
};

const splitParagraphs = (content) =>
  content.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

const MaterialTab = ({ set, setSet, access, askTutor }) => {
  const toast = useToast();
  const containerRef = useRef(null);
  const selected = useTextSelection(containerRef);
  const [irabText, setIrabText] = useState(null);
  const [busyPara, setBusyPara] = useState(null);
  const [busyKind, setBusyKind] = useState('terjemah');   // untuk tracker di bawah paragraf yang sedang diproses
  const [showHarakat, setShowHarakat] = useState(true);
  const [showTerjemah, setShowTerjemah] = useState(true);
  const saveKurasahMateri = useKurasahSave();
  const tokenCfg = window.useTokens?.();   // null selama model token belum berlaku
  const isPro = access.tier === 'pro';
  const taste = trialTaste(access, 'irab');   // coba gratis: beberapa kali i'rab di materi coba gratis
  const canIrab = isPro || taste.can;
  const paragraphs = useMemo(() => splitParagraphs(set.content), [set.content]);
  const analyses = set.analyses || [];
  const harakatOf = (p) => analyses.find(a => a.mode === 'tasykil' && a.input === p)?.output;
  const terjemahOf = (p) => analyses.find(a => a.mode === 'terjemah' && a.input === p)?.output;
  const harakatModel = (p) => analyses.find(a => a.mode === 'tasykil' && a.input === p)?.model;
  const irabHistory = analyses.filter(a => a.mode === 'irab').slice().reverse();

  useEffect(() => { markProgress(set, setSet, 'material_viewed'); }, []);

  const tasykil = async (p, i) => {
    if (!isPro) { openAiUpgrade(); return; }
    setBusyKind('tasykil'); setBusyPara(i);
    const d = await aiCall('analyze', { set_id: set.id, mode: 'tasykil', text: p });
    setBusyPara(null);
    if (!d.ok) { toast.push(d.error || t('Gagal memberi harakat')); return; }
    if (!d.cached) setSet(s => ({ ...s, analyses: [...(s.analyses || []), { mode: 'tasykil', input: p, output: d.data, model: d.model }] }));
    setShowHarakat(true);
  };

  // "Harakatin semua" / "Terjemahkan semua": paragraf Arab yang belum diolah, satu per satu (tiap paragraf = satu panggilan AI).
  const [batch, setBatch] = useState(null); // { mode, done, total } selama berjalan
  const stopBatch = useRef(false);
  const rapi = useMemo(() => isTalkhisMd(set.content), [set.content]);   // materi berbentuk talkhis: judul, poin, tabel ditampilkan rapi
  const arabicParas = paragraphs.filter(p => isMostlyArabic(p) && !(rapi && isHeadingOnly(p)));
  const pendingHarakat = arabicParas.filter(p => p.length <= 6000 && !harakatOf(p));
  const pendingTerjemah = arabicParas.filter(p => p.length <= 3000 && !terjemahOf(p));
  // Perkiraan token untuk daftar paragraf (kasar: sebanding dengan jumlah huruf). null bila model token tidak berlaku.
  const estimate = (list, key) => {
    const per = tokenCfg?.guide?.[key];
    if (!per) return null;
    const chars = [...new Set(list)].reduce((n, p) => n + p.length, 0);
    return Math.max(10, Math.round((chars / 1000) * per / 10) * 10);
  };
  const estLabel = (n) => (n ? ` · ${t('±{n} token', { n: n.toLocaleString('id-ID') })}` : '');
  const runAll = async (mode) => {
    if (!isPro) { openAiUpgrade(); return; }
    const todo = [...new Set(mode === 'terjemah' ? pendingTerjemah : pendingHarakat)];
    if (!todo.length) return;
    stopBatch.current = false;
    let failed = '';
    for (let k = 0; k < todo.length; k++) {
      if (stopBatch.current) break;
      setBatch({ mode, done: k, total: todo.length });
      const d = await aiCall('analyze', { set_id: set.id, mode, text: todo[k] });
      if (!d.ok) { failed = d.error || (mode === 'terjemah' ? t('Gagal menerjemahkan') : t('Gagal memberi harakat')); break; }
      if (!d.cached) setSet(s => ({ ...s, analyses: [...(s.analyses || []), { mode, input: todo[k], output: d.data, model: d.model }] }));
    }
    setBatch(null);
    if (mode === 'terjemah') setShowTerjemah(true); else setShowHarakat(true);
    if (failed) toast.push(`${failed}. ${t('Paragraf yang sudah selesai tetap tersimpan.')}`);
  };
  const tasykilAll = () => runAll('tasykil');
  const terjemahAll = () => runAll('terjemah');
  const terjemahOne = async (p, i) => {
    if (!isPro) { openAiUpgrade(); return; }
    setBusyKind('terjemah'); setBusyPara(i);
    const d = await aiCall('analyze', { set_id: set.id, mode: 'terjemah', text: p });
    setBusyPara(null);
    if (!d.ok) { toast.push(d.error || t('Gagal menerjemahkan')); return; }
    if (!d.cached) setSet(s => ({ ...s, analyses: [...(s.analyses || []), { mode: 'terjemah', input: p, output: d.data, model: d.model }] }));
    setShowTerjemah(true);
  };

  // I'rab: buka pemilih kalimat/kata di bawah paragraf (tidak perlu memblok teks).
  const [pickerFor, setPickerFor] = useState(null);
  const irabParagraph = (p, i) => {
    if (!canIrab) { openAiUpgrade('irab'); return; }
    setPickerFor(v => (v === i ? null : i));
  };

  const selectedArabic = hasArabic(selected);
  const tooLong = selected.length > 400;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
        <p className="text-xs text-ink-muted">
          {isPro
            ? t('Tekan tombol "I\'rab" di bawah paragraf Arab, lalu klik kalimat atau kata yang mau di-i\'rab (maks 400 huruf). Memblok teks juga tetap bisa. Tombol "Harakat" memberi harakat per paragraf, atau pakai "Harakatin semua" dan "Terjemahkan semua".')
            : taste.onTrialSet && taste.limit
              ? (taste.left > 0
                ? t('Coba gratis: {left} dari {limit} kali terjemah & i\'rab tersisa. Tekan "I\'rab" di bawah paragraf Arab, atau blok satu kalimat (maks 400 huruf).', { left: taste.left, limit: taste.limit })
                : t("Jatah coba i'rab gratis ({limit}x) sudah terpakai. Berlangganan untuk terjemah, i'rab, dan harakat tanpa batas di semua materimu.", { limit: taste.limit }))
              : t('Terjemah, i\'rab, dan harakat otomatis khusus pelanggan AI Partner.')}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          {batch ? (
            <>
              <ToolbarButton icon="x" onClick={() => { stopBatch.current = true; }}>{batch.mode === 'terjemah' ? t('Hentikan terjemah ({done}/{total})', { done: batch.done, total: batch.total }) : t('Hentikan harakat ({done}/{total})', { done: batch.done, total: batch.total })}</ToolbarButton>
              {/* key = paragraf ke-n supaya hitungan detik mulai ulang tiap paragraf; bilangan "x dari n" nyata, bukan perkiraan */}
              <AiProgress key={batch.done} compact kind={batch.mode} streamed={batch.done / batch.total}
                label={batch.mode === 'terjemah' ? t('Menerjemahkan paragraf {n} dari {total}…', { n: batch.done + 1, total: batch.total }) : t('Memberi harakat paragraf {n} dari {total}…', { n: batch.done + 1, total: batch.total })} className="w-full sm:w-80"/>
            </>
          ) : (
            <>
              {pendingHarakat.length > 0 && <ToolbarButton icon="type" onClick={tasykilAll} data-harakat-all>{t('Harakatin semua ({n})', { n: new Set(pendingHarakat).size })}{estLabel(estimate(pendingHarakat, 'harakatPer1000'))}</ToolbarButton>}
              {pendingTerjemah.length > 0 && <ToolbarButton icon="bookOpen" onClick={terjemahAll} data-terjemah-all>{t('Terjemahkan semua ({n})', { n: new Set(pendingTerjemah).size })}{estLabel(estimate(pendingTerjemah, 'terjemahPer1000'))}</ToolbarButton>}
            </>
          )}
          {(analyses.some(a => a.mode === 'tasykil') || analyses.some(a => a.mode === 'terjemah')) && (
            <ToolbarButton icon="bookmark" data-save-materi onClick={() => {
              const parts = paragraphs.map(p => {
                const v = harakatOf(p), tr = terjemahOf(p);
                if (!v && !tr) return null;
                return `${v || p}${tr ? `\n↳ ${tr.replace(/\n+/g, ' ')}` : ''}`;
              }).filter(Boolean);
              if (parts.length) saveKurasahMateri(t('Materi — {title} (harakat & terjemah)', { title: set.title }), parts.join('\n\n'), ['materi', 'terjemah'], set.id);
            }}>{t('Simpan ke Kurasah')}</ToolbarButton>
          )}
          {analyses.some(a => a.mode === 'terjemah') && (
            <ToolbarButton icon="book" onClick={() => setShowTerjemah(v => !v)}>{showTerjemah ? t('Sembunyikan terjemah') : t('Tampilkan terjemah')}</ToolbarButton>
          )}
          {analyses.some(a => a.mode === 'tasykil') && (
            <ToolbarButton icon="type" onClick={() => setShowHarakat(v => !v)}>{showHarakat ? t('Teks asli') : t('Tampilkan harakat')}</ToolbarButton>
          )}
        </div>
      </div>

      <div ref={containerRef} className="card-glass p-4 md:p-7 space-y-4">
        {paragraphs.map((p, i) => {
          const arabic = isMostlyArabic(p);
          const vowelled = showHarakat && harakatOf(p);
          if (rapi && isHeadingOnly(p)) return <TeksTalkhis key={i} md={p} source={set.content}/>;
          const polos = rapi ? plainText(vowelled || p) : vowelled || p;   // untuk didengar & dipilih i'rab-nya
          return (
            <div key={i} className="group relative">
              {arabic ? (
                <>
                  {rapi ? <TeksTalkhis md={vowelled || p} source={set.content}/> : <ArabicText size={21}>{vowelled || p}</ArabicText>}
                  {showTerjemah && terjemahOf(p) && <p dir="ltr" data-terjemah className="mt-2 text-sm text-ink-muted leading-relaxed whitespace-pre-wrap border-l-2 border-emerald-400/40 pl-3"><AiInline text={terjemahOf(p)}/></p>}
                </>
              ) : rapi ? <TeksTalkhis md={p} source={set.content}/> : (
                <p dir="auto" className="text-[15px] text-ink leading-relaxed whitespace-pre-wrap">{p}</p>
              )}
              {arabic && (
                <div className="flex gap-1.5 mt-1 justify-end opacity-80">
                  <SpeakButton text={polos}/>
                  {vowelled && <FeedbackBar compact setId={set.id} kind="tasykil" model={harakatModel(p)} content={vowelled} className="flex flex-col items-end"/>}
                  <button onClick={() => irabParagraph(p, i)} data-irab-open
                    className="text-[11px] px-2.5 py-1 rounded-lg border border-white/10 text-ink-muted hover:text-emerald-300 hover:border-emerald-500/30 inline-flex items-center gap-1">
                    {!canIrab && <Icon name="crown" className="w-3 h-3 text-gold-300"/>}
                    I'rab
                  </button>
                  {!terjemahOf(p) && p.length <= 3000 && (
                    <button onClick={() => terjemahOne(p, i)} disabled={busyPara !== null || !!batch}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-white/10 text-ink-muted hover:text-emerald-300 hover:border-emerald-500/30 inline-flex items-center gap-1">
                      {!isPro && <Icon name="crown" className="w-3 h-3 text-gold-300"/>}
                      {busyPara === i ? t('Menerjemahkan…') : t('Terjemah')}
                    </button>
                  )}
                  {!harakatOf(p) && p.length <= 6000 && (
                    <button onClick={() => tasykil(p, i)} disabled={busyPara !== null || !!batch}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-white/10 text-ink-muted hover:text-emerald-300 hover:border-emerald-500/30 inline-flex items-center gap-1">
                      {!isPro && <Icon name="crown" className="w-3 h-3 text-gold-300"/>}
                      {busyPara === i ? t('Memberi harakat…') : 'Harakat'}
                    </button>
                  )}
                </div>
              )}
              {arabic && busyPara === i && (
                <AiProgress compact kind={busyKind} label={busyKind === 'tasykil' ? t('Memberi harakat pada paragraf ini…') : t('Menerjemahkan paragraf ini…')} className="mt-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] px-3 py-2"/>
              )}
              {arabic && pickerFor === i && (
                <IrabPicker text={polos} onClose={() => setPickerFor(null)} onPick={(x) => { setIrabText(x); setPickerFor(null); }}/>
              )}
            </div>
          );
        })}
      </div>

      {irabHistory.length > 0 && (
        <div className="mt-6">
          <div className="text-[11px] uppercase tracking-wider text-gold-400 mb-2">{t("Riwayat terjemah & i'rab")}</div>
          <div className="flex flex-wrap gap-2">
            {irabHistory.slice(0, 12).map((a, i) => (
              <button key={i} onClick={() => setIrabText(a.input)} dir="rtl"
                className="px-3 py-1.5 rounded-xl bg-white/4 border border-white/8 text-ink hover:border-emerald-500/30 max-w-full truncate"
                style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 16 }}>
                {a.input.length > 40 ? a.input.slice(0, 40) + '…' : a.input}
              </button>
            ))}
          </div>
        </div>
      )}

      {selected && (selectedArabic || askTutor) && (
        <SelectionBar>
          {selectedArabic && (tooLong ? (
            <span className="text-xs text-ink-muted px-3 py-2">{t("Pilih maks 400 huruf untuk i'rab")}</span>
          ) : (
            <button onClick={() => canIrab ? setIrabText(selected) : openAiUpgrade('irab')} className="btn btn-primary text-xs px-4 py-2">
              {!canIrab && <Icon name="crown" className="w-3.5 h-3.5"/>} {t("Terjemah & I'rab")}
            </button>
          ))}
          {askTutor && (
            <button onClick={() => askTutor(explainSelectionText(selected, 'materi'))} className={`btn ${selectedArabic ? 'btn-ghost' : 'btn-primary'} text-xs px-4 py-2`}>
              <Icon name="messageSquare" className="w-3.5 h-3.5"/> {t('Jelaskan ke aku')}
            </button>
          )}
          {selectedArabic && (
            <button onClick={() => speakArabic(selected, () => toast.push(t('Perangkat ini belum punya suara bahasa Arab.')))} className="btn btn-ghost text-xs px-3 py-2">
              <Icon name="headphones" className="w-3.5 h-3.5"/> {t('Dengar')}
            </button>
          )}
        </SelectionBar>
      )}

      {irabText && <IrabModal set={set} setSet={setSet} text={irabText} onClose={() => setIrabText(null)}/>}
    </div>
  );
};

/* ── 2a. Flashcard ── */

const isDue = (card) => !card.due || Date.parse(card.due) <= Date.now();
const nextDue = (box) => new Date(Date.now() + BOX_INTERVAL_DAYS[box] * 86400000).toISOString();

const hasCardText = (c) => /[\p{L}\p{N}]/u.test(String(c?.q || '')) && /[\p{L}\p{N}]/u.test(String(c?.a || ''));
// Sisi depan yang hanya berisi istilah (mis. kartu dari Mufradat) diberi pertanyaan, supaya jelas apa yang harus dijawab.
const isBareTerm = (q) => isMostlyArabic(q) && !/[?؟]/.test(q) && q.trim().split(/\s+/).length <= 5;

const CardFace = ({ text, big }) => (
  isMostlyArabic(text)
    ? <ArabicText size={big ? 28 : 22} className="text-center">{text}</ArabicText>
    : <div className={`text-ink leading-relaxed ${big ? 'text-xl font-display' : 'text-base'}`} dir={/[A-Za-z]/.test(text) ? 'ltr' : 'auto'}><AiInline text={String(text || '')}/></div>
);

// Kartu Arab penuh (kedua sisi berbahasa Arab) dilatih terpisah dari kartu berbahasa Indonesia. Kartu mufradat ikut yang Indonesia.
const cardLangOf = (c) => (isMostlyArabic(c?.q) && isMostlyArabic(c?.a) ? 'ar' : 'id');

const FlashcardTab = ({ set, setSet, access, askTutor }) => {
  const { busy, generate, upgrade } = useGenerate(set, setSet, 'flashcards', 'flashcards');
  const cards = set.flashcards || [];
  // Kartu lama yang pertanyaannya atau jawabannya tidak berisi huruf dilewati, supaya tidak tampil kosong.
  const [lang, setLang] = useState(() => { const isi = cards.filter(hasCardText); return isi.length && isi.every(c => cardLangOf(c) === 'ar') ? 'ar' : 'id'; });
  const usable = cards.filter(c => hasCardText(c) && cardLangOf(c) === lang);
  const allCards = (l = lang) => cards.map((c, i) => i).filter(i => hasCardText(cards[i]) && cardLangOf(cards[i]) === l);
  const dueQueue = (l = lang) => allCards(l).filter(i => isDue(cards[i]));
  const [queue, setQueue]     = useState(() => dueQueue());
  const [flipped, setFlipped] = useState(false);
  const saveTimer = useRef(null);
  const pendingStates = useRef(null);
  // Semua hook harus di atas return pertama: dulu dua ini di bawahnya, jadi halaman macet tepat setelah kartu selesai dibuat.
  const swipe = useRef({ x: 0, y: 0, dx: 0, active: false, moved: false });
  const [dragX, setDragX] = useState(0);

  const flush = () => {
    if (!pendingStates.current) return;
    aiCall('save-progress', { set_id: set.id, card_states: pendingStates.current });
    pendingStates.current = null;
  };
  useEffect(() => () => { clearTimeout(saveTimer.current); flush(); }, []);
  // Reset hanya saat set berganti atau kartu dibuat ulang/ditambah (bukan saat box/due berubah)
  useEffect(() => { setQueue(dueQueue()); setFlipped(false); }, [set.id, cards.length, cards[0]?.q]);

  const pickLang = (l) => { setLang(l); setQueue(dueQueue(l)); setFlipped(false); };
  const make = () => generate({ lang });
  const langPicker = <LangPicker value={lang} onChange={pickLang} disabled={busy} options={[
    { id: 'id', label: 'Indonesia', count: allCards('id').length }, { id: 'ar', label: 'العربية', count: allCards('ar').length },
  ]}/>;

  if (upgrade) return <UpgradeCard message={upgrade}/>;
  if (usable.length === 0 || busy) {
    if (!busy && !canGenerate(access, 'flashcards', set)) return <>{cards.some(hasCardText) && <div className="mb-4">{langPicker}</div>}<UpgradeCard/></>;
    return (
      <GeneratePanel icon="layers" kind="flashcards" title={t('Flashcard hafalan')} busy={busy} onGenerate={make}
        desc={lang === 'ar'
          ? t('Pertanyaan dan jawabannya bahasa Arab berharakat, mengikuti redaksi muqarrarmu. Cocok untuk menghafal jawaban imtihan. Kartu bahasa Indonesia tetap tersimpan.')
          : t("Kartu istilah, ta'rif, taqsim, dan dalil. Kartu yang sudah hafal muncul lagi 1, 3, 7, lalu 14 hari kemudian — metode pengulangan berjarak.")}
        cta={t('Buat flashcard')}>
        <div className="mb-5">{langPicker}</div>
      </GeneratePanel>
    );
  }

  const answer = (knew) => {
    window.markMethod?.('spaced-repetition');
    const idx = queue[0];
    const card = cards[idx];
    const box = knew ? Math.min(5, (card.box || 1) + 1) : 1;
    const updated = cards.map((c, i) => i === idx ? { ...c, box, due: nextDue(box) } : c);
    setSet(s => ({ ...s, flashcards: updated }));
    setQueue(q => knew ? q.slice(1) : [...q.slice(1), idx]);
    setFlipped(false);
    pendingStates.current = updated.map(c => ({ box: c.box, due: c.due }));
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 1500);
  };

  // Geser kartu di HP: kanan = hafal, kiri = belum hafal (hanya setelah jawaban terlihat).
  const onTouchStart = (e) => { const tc = e.touches[0]; swipe.current = { x: tc.clientX, y: tc.clientY, dx: 0, active: flipped, moved: false }; };
  const onTouchMove = (e) => {
    const sw = swipe.current;
    if (!sw.active) return;
    const tc = e.touches[0];
    const dx = tc.clientX - sw.x, dy = tc.clientY - sw.y;
    if (!sw.moved && Math.abs(dy) > Math.abs(dx)) { sw.active = false; return; }
    if (Math.abs(dx) > 8) sw.moved = true;
    sw.dx = dx;
    setDragX(dx);
  };
  const onTouchEnd = () => {
    const sw = swipe.current;
    setDragX(0);
    if (sw.active && Math.abs(sw.dx) > 80) answer(sw.dx > 0);
  };
  const onCardClick = () => { if (swipe.current.moved) { swipe.current.moved = false; return; } setFlipped(f => !f); };

  const mastered = usable.filter(c => (c.box || 1) >= 4).length;
  const current = queue?.length ? cards[queue[0]] : null;
  const aiNeverMade = !set.progress?.flashcards && canGenerate(access, 'flashcards', set);

  return (
    <div>
      {aiNeverMade && (
        <div className="card-glass p-4 mb-4 flex items-center gap-3 flex-wrap" style={{ border: '1px solid rgba(62,207,142,0.25)' }}>
          <Icon name="sparkles" className="w-4 h-4 text-emerald-300"/>
          <span className="text-sm text-ink-muted flex-1 min-w-[200px]">{t("Kartu di sini baru dari mufradat/i'rab. Buat juga flashcard lengkap dari seluruh materi?")}</span>
          <button onClick={make} className="btn btn-primary text-xs px-4 py-2">{t('Buat dari materi')}</button>
        </div>
      )}
      <div className="mb-4">{langPicker}</div>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-2 rounded-full bg-white/8 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-500 to-gold-400" style={{ width: `${Math.round((mastered / usable.length) * 100)}%` }}/>
        </div>
        <span className="text-xs text-ink-muted flex-shrink-0">{t('{n}/{total} hafal', { n: mastered, total: usable.length })}</span>
      </div>

      {current ? (
        <>
          <div role="button" tabIndex={0} onClick={onCardClick}
            onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
            onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped(f => !f); } }}
            className="card-glass-strong w-full min-h-[240px] p-6 md:p-10 flex flex-col items-center justify-center text-center cursor-pointer relative select-none"
            style={{
              border: dragX > 40 ? '1px solid rgba(62,207,142,0.7)' : dragX < -40 ? '1px solid rgba(255,184,77,0.7)' : flipped ? '1px solid rgba(62,207,142,0.35)' : undefined,
              transform: dragX ? `translateX(${dragX}px) rotate(${dragX / 40}deg)` : undefined,
              transition: dragX ? 'none' : 'transform .2s ease',
            }}>
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-gold-400">{flipped ? t('Jawaban') : t('Pertanyaan')}</span>
              <span className="text-[11px] text-ink-soft">{t('sisa {n}', { n: queue.length })}</span>
            </div>
            <div className="w-full mt-4"><CardFace text={flipped ? current.a : current.q} big={!flipped}/></div>
            <div className="absolute bottom-3 right-3"><SpeakButton text={flipped ? current.a : current.q}/></div>
            {!flipped && isBareTerm(current.q) && <div className="text-sm text-ink-muted mt-3">{t('Apa makna atau penjelasannya?')}</div>}
            {!flipped && <div className="text-xs text-ink-soft mt-6">{t('Ketuk untuk lihat jawaban')}</div>}
          </div>
          {flipped && (
            <p className="md:hidden text-center text-[11px] text-ink-soft mt-3">{t('Geser kartu: ← belum hafal · hafal →')}</p>
          )}
          {flipped && (
            <div className="grid grid-cols-2 gap-3 mt-3 md:mt-4">
              <button onClick={() => answer(false)} className="btn btn-ghost py-3.5 text-sm" style={{ borderColor: 'rgba(255,184,77,0.4)', color: 'var(--a-amber, #ffb84d)' }}>
                {t('Belum hafal')}
              </button>
              <button onClick={() => answer(true)} className="btn btn-primary py-3.5 text-sm">{t('Hafal ✓')}</button>
            </div>
          )}
          {flipped && <SourceLine source={current.source} set={set}/>}
          {flipped && askTutor && (
            <div className="flex justify-center mt-3">
              <AskTutorButton askTutor={askTutor} label={t('Belum paham? Tanya tutor')}
                text={`Aku sedang menghafal flashcard ini dan belum paham:\nPertanyaan: ${current.q}\nJawaban: ${current.a}\n\nJelaskan maksudnya dengan bahasa sederhana dan contoh, lalu beri cara mudah mengingatnya.`}/>
            </div>
          )}
          {flipped && (
            <FeedbackBar setId={set.id} kind="flashcards" model={set.progress?.models?.flashcards} content={`${current.q}\n${current.a}`} label={t('Isi kartu ini benar?')}
              className="mt-3 flex flex-col items-center"/>
          )}
        </>
      ) : (
        <div className="card-glass p-8 text-center">
          <div className="text-3xl mb-2">🎉</div>
          <p className="text-ink text-sm mb-2">{t('Semua kartu yang jatuh tempo sudah kamu latih.')}</p>
          <p className="text-ink-muted text-xs mb-5">{t('Kartu yang sudah hafal muncul lagi sesuai jadwal (1, 3, 7, 14 hari).')}</p>
          <div className="flex gap-2 justify-center flex-wrap">
            <button onClick={() => setQueue(allCards())} className="btn btn-ghost text-sm px-4 py-2">{t('Latih semua lagi')}</button>
            {access.tier === 'pro' && (
              <button onClick={make} disabled={busy} className="btn btn-ghost text-sm px-4 py-2">{t('Tambah kartu dari AI')}</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ── 2b. Mufradat ── */

const GlossaryTab = ({ set, setSet, access }) => {
  const toast = useToast();
  const { busy, generate, upgrade } = useGenerate(set, setSet, 'glossary', 'glossary');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(() => new Set());
  const items = set.glossary || [];
  useEffect(() => { if (items.length) markProgress(set, setSet, 'glossary_viewed'); }, [items.length > 0]);

  if (upgrade) return <UpgradeCard message={upgrade}/>;
  if (items.length === 0 || busy) {
    if (!busy && !canGenerate(access, 'glossary', set)) return <UpgradeCard/>;
    return (
      <GeneratePanel icon="type" kind="glossary" title="Mufradat" busy={busy} onGenerate={() => generate()}
        desc={t('Kosakata & istilah penting dari materi, lengkap dengan harakat, jenis kata, wazan, akar kata, makna sesuai konteks, dan contoh kalimatnya.')}
        cta={t('Susun mufradat')}/>
    );
  }

  const q = query.trim().toLowerCase();
  const shown = items.map((g, i) => ({ ...g, i })).filter(g => !q || g.ar.includes(query.trim()) || g.makna.toLowerCase().includes(q));

  const toggle = (i) => setPicked(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const addCards = async (indices) => {
    const cards = indices.map(i => items[i]).map(g => ({ q: g.ar, a: `${g.makna}${g.wazan && g.wazan !== '-' ? ` · wazan ${g.wazan}` : ''}` }));
    const d = await aiCall('add-cards', { set_id: set.id, cards });
    if (!d.ok) { toast.push(d.error || t('Gagal menambah kartu')); return; }
    setSet(s => ({ ...s, flashcards: d.data }));
    setPicked(new Set());
    toast.push(d.added ? t('{n} kartu ditambahkan ke Flashcard', { n: d.added }) : t('Semua kata ini sudah ada di Flashcard'));
  };

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft"/>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('Cari kata Arab atau makna…')}
            className={`${aiInputClass} pl-9`} dir="auto"/>
        </div>
        <ToolbarButton icon="layers" onClick={() => addCards(picked.size ? [...picked] : items.map((_, i) => i))}>
          {picked.size ? t('Jadikan flashcard ({n})', { n: picked.size }) : t('Semua jadi flashcard')}
        </ToolbarButton>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:gap-3">
        {shown.map(g => (
          <div key={g.i} onClick={() => toggle(g.i)}
            className={`card-glass p-3 md:p-4 cursor-pointer transition min-w-0 ${picked.has(g.i) ? 'ring-1 ring-emerald-400/60' : ''}`}>
            <div className="flex items-start gap-2">
              <span className={`w-5 h-5 mt-1 rounded border flex items-center justify-center flex-shrink-0 ${picked.has(g.i) ? 'bg-emerald-500 border-emerald-500' : 'border-white/20'}`}>
                {picked.has(g.i) && <Icon name="check" className="w-3.5 h-3.5 text-black"/>}
              </span>
              <ArabicText size={24} className="flex-1 text-gold-300">{g.ar}</ArabicText>
              <SpeakButton text={g.ar}/>
            </div>
            <div className="text-xs md:text-sm text-ink mt-1 break-words"><AiInline text={g.makna}/></div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {g.jenis && <Pill>{g.jenis}</Pill>}
              {g.wazan && g.wazan !== '-' && <Pill tone="gold"><span dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{g.wazan}</span></Pill>}
              {g.akar && g.akar !== '-' && <Pill><span dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{g.akar}</span></Pill>}
            </div>
            {g.contoh && <div dir="rtl" className="text-ink-muted mt-2 text-right" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 16, lineHeight: 1.9 }}>{plainAi(g.contoh)}</div>}
          </div>
        ))}
      </div>
      <div className="flex items-start justify-between gap-3 mt-4 flex-wrap">
        <FeedbackBar setId={set.id} kind="glossary" model={set.progress?.models?.glossary} label={t('Mufradat ini tepat?')}
          content={items.map(g => `${g.ar} (${g.wazan || '-'}): ${g.makna}`).join('\n')}/>
        {access.tier === 'pro' && <ToolbarButton icon="refresh" onClick={() => generate()} disabled={busy}>{t('Susun ulang')}</ToolbarButton>}
      </div>
    </div>
  );
};

/* ── 3a. Kuis ── */

const quizAskText = (q, picked) => {
  const opts = q.options || [];
  const wrong = picked !== null && picked !== q.answer;
  return `Aku sedang mengerjakan kuis materi ini.\nSoal: ${q.question}\nPilihan: ${opts.map((o, i) => `${'ABCD'[i]}. ${o}`).join(' | ')}\n${picked !== null ? `Jawabanku: ${'ABCD'[picked]}. ${opts[picked]}\n` : ''}Jawaban benar: ${'ABCD'[q.answer]}. ${opts[q.answer]}\n\n${wrong ? 'Jelaskan kenapa jawabanku salah dan kenapa jawaban yang benar itu tepat' : 'Jelaskan lebih dalam kenapa jawaban ini benar'}, berdasarkan materi. Lalu cek pemahamanku.`;
};

const QuizTab = ({ set, setSet, access, askTutor }) => {
  const { busy, generate, upgrade } = useGenerate(set, setSet, 'quiz', 'quiz');
  const quiz = set.quiz || [];
  const all = () => quiz.map((_, i) => i);
  const [order, setOrder]   = useState(all);     // soal yang sedang dikerjakan (semua, atau yang salah saja)
  const [idx, setIdx]       = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore]   = useState(0);
  const [wrong, setWrong]   = useState([]);      // [{ i, picked }]
  const savedWrong = [...new Set(set.progress?.quiz_wrong || [])].filter(i => Number.isInteger(i) && quiz[i]);
  const reviewingSaved = savedWrong.length === order.length && savedWrong.every((value, index) => order[index] === value);
  const reset = (list = all()) => { setOrder(list); setIdx(0); setPicked(null); setScore(0); setWrong([]); };
  const actionsRef = useRef(null);
  useEffect(() => {
    if (picked !== null) setTimeout(() => actionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  }, [picked]);
  useEffect(() => { reset(); }, [set.id, set.quiz]);

  if (upgrade) return <UpgradeCard message={upgrade}/>;
  if (quiz.length === 0 || busy) {
    if (!busy && !canGenerate(access, 'quiz', set)) return <UpgradeCard/>;
    return (
      <GeneratePanel icon="target" kind="quiz" title={t('Kuis pilihan ganda')} busy={busy} onGenerate={() => generate()}
        desc={t('10 soal gaya imtihan Al-Azhar untuk mengecek pemahamanmu, lengkap dengan pembahasan tiap jawaban.')}
        cta={t('Buat kuis')}/>
    );
  }

  const fullRun = order.length === quiz.length;
  const finished = idx >= order.length;
  const qi = order[idx];
  const pick = (i) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === quiz[qi].answer) setScore(s => s + 1);
    else setWrong(w => [...w, { i: qi, picked: i }]);
  };
  const next = () => {
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    setPicked(null);
    if (nextIdx >= order.length) {
      window.markMethod?.('retrieval-practice');
      // Soal yang masih salah disimpan supaya tutor tahu bagian yang perlu diperkuat.
      const wrongNow = wrong.map(w => w.i);
      const prevWrong = Array.isArray(set.progress?.quiz_wrong) ? set.progress.quiz_wrong : [];
      const quiz_wrong = fullRun ? wrongNow : prevWrong.filter(i => !order.includes(i) || wrongNow.includes(i));
      aiCall('save-progress', { set_id: set.id, quiz_wrong, ...(fullRun ? { quiz_best_score: score } : {}) });
      setSet(s => ({
        ...s,
        progress: { ...(s.progress || {}), quiz_wrong },
        ...(fullRun ? { quiz_best_score: Math.max(s.quiz_best_score ?? 0, score) } : {}),
      }));
    }
  };

  if (finished) {
    const pct = Math.round((score / order.length) * 100);
    return (
      <div className="space-y-4">
        <div className="card-glass p-8 text-center">
          <div className="text-4xl mb-2">{pct >= 80 ? '🏆' : pct >= 60 ? '👍' : '💪'}</div>
          <div className="font-display text-5xl font-semibold text-ink mb-2">{score}/{order.length}</div>
          <p className="text-ink-muted text-sm mb-1">
            {!fullRun ? (wrong.length ? t('Masih ada yang terlewat — baca pembahasannya di bawah.') : t('Semua soal yang tadi salah sekarang benar. Mantap!'))
              : pct >= 80 ? t('Mumtaz! Pemahamanmu sudah kuat.') : pct >= 60 ? t('Jayyid — ulangi bagian yang salah.') : t('Baca lagi ringkasannya, lalu coba ulang.')}
          </p>
          {fullRun && set.quiz_best_score != null && <p className="text-emerald-300 text-xs mb-6">{t('Skor terbaik: {n}', { n: set.quiz_best_score })}</p>}
          <div className="flex gap-2 justify-center flex-wrap mt-4">
            {wrong.length > 0 && <button onClick={() => reset(wrong.map(w => w.i))} className="btn btn-primary text-sm px-5 py-2">{t('Ulangi yang salah ({n})', { n: wrong.length })}</button>}
            <button onClick={() => reset()} className={`btn ${wrong.length ? 'btn-ghost' : 'btn-primary'} text-sm px-5 py-2`}>{t('Ulangi semua')}</button>
            <button
              onClick={() => launchBattleFromSet(set)}
              className="btn btn-gold text-sm px-5 py-2 flex items-center gap-1.5"
            >
              <Icon name="gamepad" className="w-4 h-4"/>
              <span>{t('Uji di Talqeeh Boardgame')}</span>
            </button>
            {access.tier === 'pro' && <button onClick={() => generate()} disabled={busy} className="btn btn-ghost text-sm px-5 py-2">{t('Buat soal baru')}</button>}
          </div>
          {access.tier === 'pro' && weakList(set).length > 0 && (
            <button onClick={() => generate({ focus: 'weak' })} disabled={busy}
              className="mt-4 inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-amber-400/35 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20">
              🎯 {t('Buat kuis baru yang fokus ke bagian yang masih lemah')}
            </button>
          )}
        </div>

        <BattleStudyBanner set={set} />

        {wrong.length > 0 && (
          <div className="card-glass p-5 md:p-6">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
              <h3 className="font-display text-lg font-semibold text-ink">{t('Tinjau yang salah')}</h3>
              <AskTutorButton askTutor={askTutor} label={t('Bahas semua dengan tutor')}
                text={`Di kuis materi ini aku salah ${wrong.length} soal:\n\n${wrong.map((w, n) => { const q = quiz[w.i]; return `${n + 1}. ${q.question}\n   Jawabanku: ${q.options[w.picked]}\n   Jawaban benar: ${q.options[q.answer]}`; }).join('\n\n')}\n\nBantu aku memahami konsep di balik soal-soal ini satu per satu, mulai dari yang paling mendasar. Cek pemahamanku setelah tiap konsep.`}/>
            </div>
            <div className="space-y-4">
              {wrong.map((w, n) => {
                const q = quiz[w.i];
                return (
                  <div key={n} className="rounded-xl border border-white/8 bg-white/3 p-4">
                    <div className="mb-3"><CardFace text={q.question}/></div>
                    <div className="text-sm space-y-1 mb-3" dir="auto">
                      <div className="text-rose-300">✗ {t('Jawabanmu:')} <AiInline text={q.options[w.picked]}/></div>
                      <div className="text-emerald-300">✓ {t('Benar:')} <AiInline text={q.options[q.answer]}/></div>
                    </div>
                    {q.explanation && <p className="text-sm text-ink-muted leading-relaxed mb-3" dir="auto"><span className="text-gold-400 font-semibold">{t('Pembahasan:')} </span><AiInline text={q.explanation}/></p>}
                    <SourceLine source={q.source} set={set}/>
                    <AskTutorButton askTutor={askTutor} label={t('Masih bingung? Tanya tutor')} text={quizAskText(q, w.picked)}/>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  const q = quiz[qi];
  return (
    <div className="card-glass p-5 md:p-8">
      {idx === 0 && picked === null && savedWrong.length > 0 && !reviewingSaved && (
        <button className="btn btn-ghost text-sm mb-4" onClick={() => reset(savedWrong)}>{t('Ulangi kesalahan dari sesi lalu ({n})', { n: savedWrong.length })}</button>
      )}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-1.5 rounded-full bg-white/8 overflow-hidden">
          <div className="h-full bg-emerald-400 transition-all" style={{ width: `${(idx / order.length) * 100}%` }}/>
        </div>
        <span className="text-[11px] text-ink-soft">{!fullRun && `${t('Ulang yang salah')} · `}{idx + 1}/{order.length}</span>
      </div>
      <div className="mb-5"><CardFace text={q.question}/></div>
      <div className="space-y-2.5">
        {q.options.map((opt, i) => {
          const state = picked === null ? 'idle' : i === q.answer ? 'correct' : picked === i ? 'wrong' : 'dim';
          const style = {
            idle:    'border-white/10 hover:border-emerald-500/40 bg-white/3',
            correct: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100',
            wrong:   'border-rose-500/60 bg-rose-500/10 text-rose-200',
            dim:     'border-white/5 opacity-60',
          }[state];
          return (
            <button key={i} onClick={() => pick(i)} disabled={picked !== null}
              className={`w-full text-start px-4 py-3 rounded-xl border text-ink transition flex gap-3 items-start ${style}`}
              dir="auto" style={{ fontSize: hasArabic(opt) ? 18 : 14, fontFamily: hasArabic(opt) ? '"Noto Naskh Arabic", serif' : undefined }}>
              <span className="font-semibold text-sm flex-shrink-0 mt-0.5">{'ABCD'[i]}.</span><span><AiInline text={String(opt ?? '')}/></span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <>
          {q.explanation && (
            <div className="mt-5 p-4 rounded-xl bg-white/4 border border-white/8 text-sm text-ink-muted leading-relaxed" dir="auto">
              <span className="text-gold-400 font-semibold">{t('Pembahasan:')} </span><AiInline text={q.explanation}/>
            </div>
          )}
          <SourceLine source={q.source} set={set}/>
          {picked !== q.answer && (
            <div className="mt-3"><AskTutorButton askTutor={askTutor} label={t('Kenapa salah? Tanya tutor')} text={quizAskText(q, picked)}/></div>
          )}
          <div ref={actionsRef} className="flex items-center justify-between gap-3 mt-5 flex-wrap"
            style={{ scrollMarginBottom: 'calc(var(--tabbar-height, 0px) + 16px)' }}>
            <FeedbackBar setId={set.id} kind="quiz" model={set.progress?.models?.quiz} label={t('Soal & kunci ini benar?')}
              content={`${q.question}\n${(q.options || []).map((o, i) => `${i === q.answer ? '✓' : '-'} ${o}`).join('\n')}\n${q.explanation || ''}`}/>
            <button onClick={next} className="btn btn-primary text-sm px-5 py-2">
              {idx + 1 >= order.length ? t('Lihat skor') : t('Lanjut')} <Icon name="arrowRight" className="w-4 h-4"/>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

/* ── 3a'. Benar/salah (صواب وخطأ) ──
   Format imtihan tahriri Al-Azhar: "ضع علامة (✓) أمام العبارة الصحيحة وعلامة (✗) أمام العبارة الخطأ مع تصويب الخطأ".
   Soalnya disimpan di progress.tf_quiz (api/ai-partner.js, kind 'tf'). Untuk pernyataan yang salah, tashwib-nya
   disembunyikan dulu supaya pelajar mencoba membetulkannya sendiri seperti di kertas ujian. */
const TF_INSTRUCTION = 'ضَعْ عَلَامَةَ (✓) أَمَامَ الْعِبَارَةِ الصَّحِيحَةِ، وَعَلَامَةَ (✗) أَمَامَ الْعِبَارَةِ الْخَطَأِ مَعَ تَصْوِيبِ الْخَطَأِ';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arNum = (n) => String(n).replace(/\d/g, d => AR_DIGITS[d]);
const tfMark = (v) => (v ? '✓' : '✗');
const tfAskText = (it, picked) => `Aku latihan soal benar/salah (صواب وخطأ) dari materi ini.\nPernyataan: ${it.statement}\n${picked !== null ? `Jawabanku: ${picked ? 'benar (✓)' : 'salah (✗)'}\n` : ''}Kunci: ${it.answer ? 'benar (✓)' : 'salah (✗)'}${it.tashwib ? `\nTashwib: ${it.tashwib}` : ''}\n\n${picked !== null && picked !== it.answer ? 'Jelaskan kenapa jawabanku keliru' : 'Jelaskan lebih dalam'}, berdasarkan materi. Lalu beri aku satu pernyataan benar/salah lain tentang konsep yang sama untuk mengecek pemahamanku.`;

const TfStatement = ({ n, text, mark }) => (
  <p className="text-ink leading-loose" dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 20 }}>
    <span className="text-gold-300 font-semibold">{arNum(n)}- </span>{plainAi(text)}{' '}
    <span className={`inline-block min-w-[2.2em] text-center font-sans ${mark == null ? 'text-ink-soft' : ''}`} style={{ fontSize: 17 }}>( {mark ?? '\u00a0\u00a0'} )</span>
  </p>
);

const TrueFalseTab = ({ set, setSet, access, askTutor }) => {
  const { busy, generate, upgrade } = useGenerate(set, setSet, 'tf', 'tf_quiz');
  const items = set.tf_quiz || set.progress?.tf_quiz || [];
  const all = () => items.map((_, i) => i);
  const [order, setOrder]   = useState(all);
  const [idx, setIdx]       = useState(0);
  const [picked, setPicked] = useState(null);     // true = ✓, false = ✗
  const [showFix, setShowFix] = useState(false);
  const [showArti, setShowArti] = useState(false);
  const [score, setScore]   = useState(0);
  const [wrong, setWrong]   = useState([]);       // [{ i, picked }]
  const actionsRef = useRef(null);
  const savedWrong = [...new Set(set.progress?.tf_wrong || [])].filter(i => Number.isInteger(i) && items[i]);
  const reviewingSaved = savedWrong.length === order.length && savedWrong.every((v, k) => order[k] === v);
  const reset = (list = all()) => { setOrder(list); setIdx(0); setPicked(null); setShowFix(false); setShowArti(false); setScore(0); setWrong([]); };
  useEffect(() => { reset(); }, [set.id, items.length, items[0]?.statement]);
  useEffect(() => {
    if (picked !== null) setTimeout(() => actionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  }, [picked]);

  if (upgrade) return <UpgradeCard message={upgrade}/>;
  if (items.length === 0 || busy) {
    if (!busy && !canGenerate(access, 'tf', set)) return <UpgradeCard/>;
    return (
      <GeneratePanel icon="check" kind="tf" title={t('Soal benar/salah')} busy={busy} onGenerate={() => generate()} eta={t('20–45 detik')}
        desc={t('10 pernyataan gaya imtihan tahriri Al-Azhar: tandai ✓ atau ✗, lalu betulkan yang salah (تصويب الخطأ). Pengecohnya dibuat seperti di kertas ujian: hukum dibalik, pendapat ditukar, jumlah diubah.')}
        cta={t('Buat soal benar/salah')}/>
    );
  }

  const fullRun = order.length === items.length;
  const finished = idx >= order.length;
  const ti = order[idx];
  const pick = (v) => {
    if (picked !== null) return;
    setPicked(v);
    if (v === items[ti].answer) setScore(s => s + 1);
    else setWrong(w => [...w, { i: ti, picked: v }]);
  };
  const next = () => {
    const nextIdx = idx + 1;
    setIdx(nextIdx); setPicked(null); setShowFix(false); setShowArti(false);
    if (nextIdx >= order.length) {
      window.markMethod?.('retrieval-practice');
      const wrongNow = wrong.map(w => w.i);
      const prevWrong = Array.isArray(set.progress?.tf_wrong) ? set.progress.tf_wrong : [];
      const tf_wrong = fullRun ? wrongNow : prevWrong.filter(i => !order.includes(i) || wrongNow.includes(i));
      aiCall('save-progress', { set_id: set.id, tf_wrong, ...(fullRun ? { tf_best: score } : {}) });
      setSet(s => ({ ...s, progress: { ...(s.progress || {}), tf_wrong, ...(fullRun ? { tf_best: Math.max(Number(s.progress?.tf_best) || 0, score) } : {}) } }));
    }
  };

  if (finished) {
    const pct = Math.round((score / order.length) * 100);
    const best = set.progress?.tf_best;
    return (
      <div className="space-y-4">
        <div className="card-glass p-8 text-center">
          <div className="text-4xl mb-2">{pct >= 80 ? '🏆' : pct >= 60 ? '👍' : '💪'}</div>
          <div className="font-display text-5xl font-semibold text-ink mb-2">{score}/{order.length}</div>
          <p className="text-ink-muted text-sm mb-1">
            {!fullRun ? (wrong.length ? t('Masih ada yang terlewat. Baca tashwib-nya di bawah.') : t('Semua yang tadi salah sekarang benar. Mantap!'))
              : pct >= 80 ? t('Mumtaz! Rincian materimu sudah kuat.') : pct >= 60 ? t('Jayyid. Ulangi pernyataan yang salah.') : t('Soal benar/salah menguji rincian. Baca lagi ringkasannya, lalu coba ulang.')}
          </p>
          {fullRun && best != null && <p className="text-emerald-300 text-xs">{t('Skor terbaik: {n}', { n: best })}</p>}
          <div className="flex gap-2 justify-center flex-wrap mt-5">
            {wrong.length > 0 && <button onClick={() => reset(wrong.map(w => w.i))} className="btn btn-primary text-sm px-5 py-2">{t('Ulangi yang salah ({n})', { n: wrong.length })}</button>}
            <button onClick={() => reset()} className={`btn ${wrong.length ? 'btn-ghost' : 'btn-primary'} text-sm px-5 py-2`}>{t('Ulangi semua')}</button>
            {access.tier === 'pro' && <button onClick={() => generate()} disabled={busy} className="btn btn-ghost text-sm px-5 py-2">{t('Buat soal baru')}</button>}
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="card-glass p-5 md:p-6" data-tf-review>
            <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
              <h3 className="font-display text-lg font-semibold text-ink">{t('Tinjau yang salah')}</h3>
              <AskTutorButton askTutor={askTutor} label={t('Bahas semua dengan tutor')}
                text={`Di latihan benar/salah materi ini aku keliru ${wrong.length} pernyataan:\n\n${wrong.map((w, n) => { const it = items[w.i]; return `${n + 1}. ${it.statement}\n   Jawabanku: ${tfMark(w.picked)} · Kunci: ${tfMark(it.answer)}${it.tashwib ? `\n   Tashwib: ${it.tashwib}` : ''}`; }).join('\n\n')}\n\nBantu aku memahami rincian di balik pernyataan-pernyataan ini satu per satu. Cek pemahamanku setelah tiap poin.`}/>
            </div>
            <div className="space-y-4">
              {wrong.map((w, n) => {
                const it = items[w.i];
                return (
                  <div key={n} className="rounded-xl border border-white/8 bg-white/3 p-4">
                    <TfStatement n={w.i + 1} text={it.statement} mark={tfMark(it.answer)}/>
                    <div className="text-sm mt-2 text-rose-300">{t('Jawabanmu: {picked} · Kunci: {key}', { picked: tfMark(w.picked), key: tfMark(it.answer) })}</div>
                    {it.tashwib && (
                      <div className="mt-2 rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-3 py-2">
                        <div className="text-[11px] uppercase tracking-wider text-emerald-300 mb-1">Tashwib · تصويب الخطأ</div>
                        <p dir="rtl" className="text-emerald-100 leading-loose" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 18 }}>{it.tashwib}</p>
                      </div>
                    )}
                    {it.explanation && <p className="text-sm text-ink-muted leading-relaxed mt-3"><span className="text-gold-400 font-semibold">{t('Pembahasan:')} </span><AiInline text={it.explanation}/></p>}
                    <SourceLine source={it.source} set={set}/>
                    <AskTutorButton askTutor={askTutor} label={t('Masih bingung? Tanya tutor')} text={tfAskText(it, w.picked)}/>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  const item = items[ti];
  const right = picked !== null && picked === item.answer;
  return (
    <div className="card-glass p-5 md:p-8" data-tf>
      {idx === 0 && picked === null && savedWrong.length > 0 && !reviewingSaved && (
        <button className="btn btn-ghost text-sm mb-4" onClick={() => reset(savedWrong)}>{t('Ulangi kesalahan dari sesi lalu ({n})', { n: savedWrong.length })}</button>
      )}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-1.5 rounded-full bg-white/8 overflow-hidden">
          <div className="h-full bg-emerald-400 transition-all" style={{ width: `${(idx / order.length) * 100}%` }}/>
        </div>
        <span className="text-[11px] text-ink-soft">{!fullRun && `${t('Ulang yang salah')} · `}{idx + 1}/{order.length}</span>
      </div>
      <p className="text-xs text-gold-300/90 mb-3 pb-3 border-b border-white/8 leading-relaxed" dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 15 }}>{TF_INSTRUCTION}:</p>
      <TfStatement n={ti + 1} text={item.statement} mark={picked === null ? null : tfMark(picked)}/>
      {item.arti && (
        <button onClick={() => setShowArti(v => !v)} className="text-[11px] text-ink-soft hover:text-ink mt-1">{showArti ? t('Sembunyikan terjemah') : t('Lihat terjemah')}</button>
      )}
      {showArti && <p className="text-sm text-ink-muted mt-1 leading-relaxed"><AiInline text={item.arti}/></p>}
      <div className="grid grid-cols-2 gap-2.5 mt-5">
        {[true, false].map(v => {
          const state = picked === null ? 'idle' : v === item.answer ? 'correct' : picked === v ? 'wrong' : 'dim';
          const style = {
            idle:    'border-white/10 hover:border-emerald-500/40 bg-white/3',
            correct: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100',
            wrong:   'border-rose-500/60 bg-rose-500/10 text-rose-200',
            dim:     'border-white/5 opacity-60',
          }[state];
          return (
            <button key={String(v)} onClick={() => pick(v)} disabled={picked !== null} data-tf-pick={v ? 'benar' : 'salah'}
              className={`px-4 py-3.5 rounded-xl border text-ink transition flex flex-col items-center gap-0.5 ${style}`}>
              <span className="text-2xl leading-none">{tfMark(v)}</span>
              <span className="text-sm font-semibold">{v ? t('Benar') : t('Salah')}</span>
              <span className="text-xs opacity-75" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{v ? 'صواب' : 'خطأ'}</span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <>
          <div className={`mt-5 text-sm font-semibold ${right ? 'text-emerald-300' : 'text-rose-300'}`}>
            {right ? t('Tepat!') : t('Belum tepat.')} {item.answer ? t('Pernyataan ini BENAR (✓).') : t('Pernyataan ini SALAH (✗).')}
          </div>
          {!item.answer && item.tashwib && (
            showFix ? (
              <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4" data-tf-tashwib>
                <div className="text-[11px] uppercase tracking-wider text-emerald-300 mb-1.5">Tashwib · تصويب الخطأ</div>
                <p dir="rtl" className="text-emerald-50 leading-loose" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 19 }}>{item.tashwib}</p>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-white/15 p-4 text-sm text-ink-muted">
                {t('Di imtihan, pernyataan yang salah harus dibetulkan. Coba betulkan dulu di kepalamu atau di kertas, lalu cocokkan.')}
                <button onClick={() => setShowFix(true)} className="btn btn-ghost text-xs px-3 py-1.5 mt-2.5 block" data-tf-show-fix>{t('Lihat tashwib')}</button>
              </div>
            )
          )}
          {item.explanation && (
            <div className="mt-4 p-4 rounded-xl bg-white/4 border border-white/8 text-sm text-ink-muted leading-relaxed">
              <span className="text-gold-400 font-semibold">{t('Pembahasan:')} </span><AiInline text={item.explanation}/>
            </div>
          )}
          <SourceLine source={item.source} set={set}/>
          {!right && <div className="mt-3"><AskTutorButton askTutor={askTutor} label={t('Kenapa salah? Tanya tutor')} text={tfAskText(item, picked)}/></div>}
          <div ref={actionsRef} className="flex items-center justify-between gap-3 mt-5 flex-wrap"
            style={{ scrollMarginBottom: 'calc(var(--tabbar-height, 0px) + 16px)' }}>
            <FeedbackBar setId={set.id} kind="tf" model={set.progress?.models?.tf} label={t('Pernyataan & kunci ini benar?')}
              content={`${item.statement}\nKunci: ${tfMark(item.answer)}${item.tashwib ? `\nTashwib: ${item.tashwib}` : ''}\n${item.explanation || ''}`}/>
            <button onClick={next} className="btn btn-primary text-sm px-5 py-2">
              {idx + 1 >= order.length ? t('Lihat skor') : t('Lanjut')} <Icon name="arrowRight" className="w-4 h-4"/>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

/* ── 3b. Latihan tahriri ── */

const ScoreBadge = ({ skor }) => {
  const tone = skor >= 8 ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/12' : skor >= 6 ? 'text-gold-300 border-gold-500/40 bg-gold-500/10' : 'text-rose-300 border-rose-500/40 bg-rose-500/10';
  return <div className={`w-20 h-20 rounded-2xl border flex flex-col items-center justify-center flex-shrink-0 ${tone}`}>
    <span className="font-display text-3xl font-semibold leading-none">{skor}</span><span className="text-[10px] opacity-80">{t('dari 10')}</span>
  </div>;
};

// Poin kunci & jawaban model satu soal: dibuka sesudah dinilai, atau langsung untuk belajar (tidak memanggil AI, tidak memotong token).
const ModelAnswer = ({ essay, setId, source, onCite, essaysModel }) => (
  <div className="rounded-xl bg-white/3 border border-white/8 p-4 space-y-3" data-essay-jawaban>
    {essay.hafalan?.length > 0 && <div className="pb-4 border-b border-white/10 space-y-3"><div className="text-xs font-semibold text-emerald-300">{t('Tulis ini di lembar jawaban')}</div><JawabanArab baris={essay.hafalan}/></div>}
    <div className="text-[11px] uppercase tracking-wider text-emerald-300">{t('Poin yang wajib ada')}</div>
    <ul className="space-y-1 text-sm text-ink">{essay.poin.map((p, i) => <li key={i}>{i + 1}. <AiInline text={p}/></li>)}</ul>
    {(essay.rujukan ?? essay.jawaban_model) && <><div className="text-[11px] uppercase tracking-wider text-emerald-300 pt-1">{essay.rujukan == null ? t('Jawaban model') : t('Rujukan')}</div>
    <AiRichText content={essay.rujukan ?? essay.jawaban_model} size="md" source={source} onCite={onCite}/></>}
    {setId && <FeedbackBar setId={setId} kind="essays" model={essaysModel} label={t('Soal & jawaban model ini benar?')}
      content={`${essay.soal_ar}\n${essay.poin.join('\n')}\n${essay.jawaban_model}`}/>}
  </div>
);

const GradeResult = ({ attempt, essay, setId, source, onCite, essaysModel, askTutor }) => {
  const [showModel, setShowModel] = useState(false);
  return (
    <div className="space-y-4 mt-5">
      <div className="flex gap-4 items-center">
        <ScoreBadge skor={attempt.skor}/>
        <p className="text-sm text-ink-muted leading-relaxed"><AiInline text={attempt.tips}/></p>
      </div>
      {attempt.sudah_benar.length > 0 && (
        <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 p-4">
          <div className="text-xs font-semibold text-emerald-300 mb-2">{t('Sudah tepat')}</div>
          <ul className="space-y-1 text-sm text-ink">{attempt.sudah_benar.map((s, i) => <li key={i}>✓ <AiInline text={s}/></li>)}</ul>
        </div>
      )}
      {attempt.kurang.length > 0 && (
        <div className="rounded-xl bg-amber-500/8 border border-amber-500/20 p-4">
          <div className="text-xs font-semibold text-amber-300 mb-2">{t('Masih kurang')}</div>
          <ul className="space-y-1 text-sm text-ink">{attempt.kurang.map((s, i) => <li key={i}>• <AiInline text={s}/></li>)}</ul>
        </div>
      )}
      {attempt.koreksi_bahasa.length > 0 && (
        <div className="rounded-xl bg-white/4 border border-white/8 p-4">
          <div className="text-xs font-semibold text-gold-300 mb-2">{t('Koreksi bahasa Arab')}</div>
          <div className="space-y-2">
            {attempt.koreksi_bahasa.map((k, i) => (
              <div key={i} className="text-sm">
                <span dir="rtl" className="line-through text-rose-300" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17 }}>{k.salah}</span>
                <span className="text-ink-soft mx-2">→</span>
                <span dir="rtl" className="text-emerald-300" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: 17 }}>{k.benar}</span>
                {k.alasan && <div className="text-xs text-ink-muted"><AiInline text={k.alasan}/></div>}
              </div>
            ))}
          </div>
        </div>
      )}
      {attempt.kurang.length > 0 && (
        <AskTutorButton askTutor={askTutor} label={t('Bahas yang kurang dengan tutor')}
          text={`Aku latihan soal tahriri ini dan dapat nilai ${attempt.skor}/10:\n${essay.soal_ar}\n(${essay.soal_id || ''})\n\nJawabanku:\n${attempt.answer}\n\nYang masih kurang menurut penilaian:\n${attempt.kurang.map(k => `- ${k}`).join('\n')}\n\nAjari aku bagian yang kurang itu berdasarkan materi, lalu tunjukkan cara menuliskannya di lembar jawaban.`}/>
      )}
      <button onClick={() => setShowModel(v => !v)} className="text-sm text-emerald-300 hover:text-emerald-200 flex items-center gap-1">
        <Icon name={showModel ? 'chevronUp' : 'chevronDown'} className="w-4 h-4"/> {showModel ? t('Sembunyikan poin kunci & jawaban model') : t('Lihat poin kunci & jawaban model')}
      </button>
      {showModel && <ModelAnswer essay={essay} setId={setId} source={source} onCite={onCite} essaysModel={essaysModel}/>}
      {setId && <FeedbackBar setId={setId} kind="grade" model={attempt.model} label={t('Penilaian ini adil & tepat?')} refId={`${attempt.index}:${attempt.at}`}
        content={`Skor ${attempt.skor}/10\n${attempt.answer}\n\nKurang: ${attempt.kurang.join('; ')}\nTips: ${attempt.tips}`}/>}
    </div>
  );
};

const EssayTab = ({ set, setSet, access, askTutor }) => {
  const toast = useToast();
  const { busy, generate, upgrade } = useGenerate(set, setSet, 'essays', 'essays');
  const [active, setActive] = useState(null);
  const [answer, setAnswer] = useState('');
  const [grading, setGrading] = useState(false);
  const [baca, setBaca] = useState(false);   // foto jawaban sedang dibaca
  const [result, setResult] = useState(null);
  const [sim, setSim] = useState(false);   // simulasi ujian tahriri (tahriri-sim.jsx)
  const [peek, setPeek] = useState(false);   // jawaban dibuka langsung, tanpa menjawab dulu
  const [newFrom, setNewFrom] = useState(null);   // nomor soal pertama dari tambahan terakhir (diberi tanda "Baru")
  const activeRef = useRef(null); activeRef.current = active;
  const newRef = useRef(null);
  const essays = set.essays || [];
  const attempts = set.essay_attempts || [];
  const essayCite = useCite(set);
  const topRef = useRef(null);
  // Membuka soal → soal & kotak jawaban langsung terlihat (scroll-mt memberi ruang untuk top bar & tahapan).
  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 100 || r.top > window.innerHeight * 0.35) el.scrollIntoView({ block: 'start' });
  }, [active]);

  if (upgrade) return <UpgradeCard message={upgrade}/>;
  if (essays.length === 0) {
    if (!busy && !canGenerate(access, 'essays', set)) {
      return <UpgradeCard title={t('Latihan tahriri khusus pelanggan')} message={t('Latih jawaban esai gaya ujian tulis Azhar (عَرِّفْ، بَيِّنْ، قَارِنْ). AI menilai jawabanmu, menunjukkan poin yang kurang, dan mengoreksi bahasa Arabmu.')}/>;
    }
    return (
      <GeneratePanel icon="pen" kind="essays" title={t('Latihan tahriri')} eta="50–100 detik" busy={busy} onGenerate={() => generate()}
        desc={t('Soal esai gaya ujian tulis Al-Azhar: عَرِّفْ، بَيِّنْ، قَارِنْ، اُذْكُرْ مَعَ الدَّلِيلِ. Tulis jawabanmu, AI menilai 0–10, menunjukkan poin yang kurang, dan mengoreksi bahasa Arabmu.')}
        cta={t('Buat soal tahriri')}/>
    );
  }

  // Foto yang selesai dibaca setelah pindah soal tidak masuk ke soal lain.
  const dariFoto = (i) => (teks) => {
    if (activeRef.current !== i) return false;
    const s = sambungJawaban(answer, teks, 4000);
    setAnswer(s.teks);
    return s.terpotong;
  };
  const openEssay = (i) => { setActive(i); setAnswer(''); setResult(null); setPeek(false); };
  const full = essays.length >= MAX_ESSAYS;
  // Tambah soal: soal & nilai lama tetap, yang baru menyusul di belakang. Dari soal terakhir langsung membuka soal barunya.
  const addMore = async () => {
    if (access.tier !== 'pro') { window.openAiUpgrade?.(); return; }
    const before = essays.length, from = active;
    const list = await generate({ more: true });
    if (!list) return;
    setNewFrom(before);
    toast.push(t('{n} soal baru ditambahkan', { n: list.length - before }));
    if (from !== null && activeRef.current === from) openEssay(before);
    else if (activeRef.current === null) setTimeout(() => newRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
  };
  const replaceAll = async () => {
    if (access.tier !== 'pro') { window.openAiUpgrade?.(); return; }
    if (!window.confirm(t('Semua soal tahriri dan nilainya di materi ini akan diganti dengan soal baru. Lanjutkan?'))) return;
    if (await generate()) { setNewFrom(null); setActive(null); setResult(null); setAnswer(''); }
  };
  const progressBox = <AiProgress kind="essays" label={t('AI sedang menyusun {what}…', { what: t('soal tahriri baru') })}/>;

  const bestFor = (i) => attempts.filter(a => a.index === i).reduce((m, a) => Math.max(m, a.skor), -1);

  const submit = async () => {
    setGrading(true);
    const owner = window.getSession?.()?.code;
    window.markMethod?.('retrieval-practice');
    const d = await aiCall('grade', { set_id: set.id, index: active, answer });
    setGrading(false);
    if (!d.ok) { toast.push(d.error || t('Gagal menilai')); return; }
    setResult(d.data);
    const q = materialQuestion(set.id, essays[active], active);
    recordTahriri(owner, { at: d.data.at, title: set.title, setId: set.id, questions: [{ ...d.data, key: q.key, q, answered: true }] });
    setSet(s => ({ ...s, essay_attempts: [...(s.essay_attempts || []), d.data], progress: { ...(s.progress || {}), essays_done: true } }));
  };

  if (active !== null) {
    const essay = essays[active];
    const nextButton = active + 1 < essays.length ? (
      <button onClick={() => openEssay(active + 1)} className="btn btn-primary text-sm px-4 py-2">
        {t('Soal berikutnya')} <Icon name="arrowRight" className="w-4 h-4"/>
      </button>
    ) : !full && (
      <button onClick={addMore} disabled={busy} className="btn btn-primary text-sm px-4 py-2 disabled:opacity-60" data-essay-more="akhir">
        <Icon name="sparkles" className="w-4 h-4"/> {t('Buat {n} soal baru', { n: ESSAY_BATCH })}
      </button>
    );
    return (
      <div ref={topRef} className="card-glass p-4 md:p-8 scroll-mt-32 md:scroll-mt-6">
        <button onClick={() => { setActive(null); setResult(null); setAnswer(''); }} className="text-xs text-ink-muted hover:text-ink mb-4 flex items-center gap-1">
          <Icon name="chevronLeft" className="w-4 h-4"/> {t('Semua soal')}
        </button>
        <div className="flex items-center gap-2 mb-2"><Pill tone="gold">{t('Soal {n}', { n: active + 1 })}</Pill>{essay.jenis && <Pill>{essay.jenis}</Pill>}</div>
        <ArabicText size={24}>{essay.soal_ar}</ArabicText>
        <p className="text-sm text-ink-muted mb-5"><AiInline text={essay.soal_id}/></p>
        {!result ? (
          <>
            <textarea value={answer} onChange={e => setAnswer(e.target.value)} readOnly={baca} rows={8} maxLength={4000} dir="auto"
              placeholder={t('Tulis jawabanmu di sini — boleh bahasa Arab atau Indonesia. Tulis seperti di kertas ujian: muqaddimah, isi, dalil, khatimah.')}
              className={`${aiInputClass} leading-relaxed`} style={{ fontSize: hasArabic(answer) ? 19 : 15, fontFamily: hasArabic(answer) ? '"Noto Naskh Arabic", serif' : 'inherit' }}/>
            <FotoJawaban key={active} value={answer} onTeks={dariFoto(active)} onSibuk={setBaca} disabled={grading}/>
            <div className="flex items-center justify-between mt-3 gap-3 flex-wrap">
              <span className="text-[11px] text-ink-soft">{answer.length}/4000</span>
              <div className="flex gap-2 flex-wrap justify-end">
                <button onClick={() => setPeek(v => !v)} aria-expanded={peek} className="btn btn-ghost text-sm px-4 py-2.5" data-essay-peek>
                  <Icon name="bookOpen" className="w-4 h-4"/> {peek ? t('Sembunyikan jawabannya') : t('Lihat jawabannya')}
                </button>
                <button onClick={submit} disabled={grading || baca || answer.trim().length < 10} className="btn btn-primary text-sm px-5 py-2.5">
                  {grading ? t('Duktur AI sedang menilai…') : t('Nilai jawabanku')}
                </button>
              </div>
            </div>
            {grading && <AiProgress kind="grade" label={t('Duktur AI sedang menilai jawabanmu…')} className="mt-4"/>}
            {peek && !grading && (
              <div className="mt-5 space-y-4">
                <ModelAnswer essay={essay} setId={set.id} source={set.content} onCite={essayCite.onCite} essaysModel={set.progress?.models?.essays}/>
                <p className="text-sm text-ink-muted leading-relaxed">{t('Sudah paham? Sembunyikan jawabannya, lalu tulis ulang dengan kata-katamu sendiri supaya lebih melekat.')}</p>
                <div className="flex gap-2 justify-end flex-wrap items-center">
                  <AskTutorButton askTutor={askTutor} label={t('Minta tutor menjelaskan')}
                    text={`Aku sedang belajar soal tahriri ini dari jawaban modelnya:\n${essay.soal_ar}\n(${essay.soal_id || ''})\n\nPoin kuncinya:\n${essay.poin.map(p => `- ${p}`).join('\n')}\n\nJelaskan jawabannya dengan bahasa sederhana berdasarkan materi, lalu beri cara mudah mengingat poin-poinnya.`}/>
                  {nextButton}
                </div>
                {busy && progressBox}
              </div>
            )}
            {essayCite.modal}
          </>
        ) : (
          <>
            <div className="rounded-xl bg-white/3 border border-white/8 p-4 text-ink whitespace-pre-wrap" dir="auto"
              style={{ fontSize: hasArabic(result.answer) ? 18 : 14, fontFamily: hasArabic(result.answer) ? '"Noto Naskh Arabic", serif' : 'inherit' }}>
              {result.answer}
            </div>
            <GradeResult askTutor={askTutor} attempt={result} essay={essay} setId={set.id} source={set.content} onCite={essayCite.onCite} essaysModel={set.progress?.models?.essays}/>
            {essayCite.modal}
            <div className="flex gap-2 justify-end mt-5 flex-wrap">
              <button onClick={() => setResult(null)} className="btn btn-ghost text-sm px-4 py-2">{t('Perbaiki jawaban')}</button>
              {nextButton}
            </div>
            {busy && <div className="mt-4">{progressBox}</div>}
          </>
        )}
      </div>
    );
  }

  const lastSim = Array.isArray(set.progress?.tahriri_reports) ? set.progress.tahriri_reports[0] : null;
  return (
    <div>
      <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-4 mb-4 flex items-center gap-3 flex-wrap" data-tahriri-cta>
        <span className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center bg-gold-500/15 border border-gold-500/30"><Icon name="pen" className="w-5 h-5" style={{ stroke: '#e8c46a' }}/></span>
        <div className="flex-1 min-w-[200px]">
          <div className="text-sm font-semibold text-ink">{t('Simulasi ujian tahriri')}</div>
          <div className="text-xs text-ink-muted leading-relaxed">{t('Kerjakan 3–5 soal dengan timer seperti ujian sungguhan, lalu dapat laporan nilai ala Azhar dan jawaban model.')}{lastSim ? ` ${t('Terakhir: {score}/100 ({taqdir}).', { score: lastSim.skor, taqdir: lastSim.taqdir })}` : ''}</div>
        </div>
        <button onClick={() => (access.tier === 'pro' ? setSim(true) : window.openAiUpgrade?.())} className="btn btn-primary text-sm px-5 py-2.5" data-tahriri-open>{t('Mulai simulasi')}</button>
      </div>
      {sim && <TahririSim set={set} setSet={setSet} onClose={() => setSim(false)} onAsk={askTutor}/>}
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <span className="text-sm text-ink-muted" data-essay-count>{t('{n} soal tahriri', { n: essays.length })} · {t('{n} sudah dikerjakan', { n: essays.filter((_, i) => bestFor(i) >= 0).length })}</span>
        {!full && !busy && (
          <button onClick={addMore} className="btn btn-ghost text-sm px-4 py-2" data-essay-more="atas">
            <Icon name="sparkles" className="w-4 h-4"/> {t('Buat {n} soal baru', { n: ESSAY_BATCH })}
          </button>
        )}
      </div>
      {busy && <div className="mb-4">{progressBox}</div>}
      <div className="space-y-3">
        {essays.map((e, i) => {
          const best = bestFor(i);
          return (
            <button key={i} ref={i === newFrom ? newRef : undefined} onClick={() => openEssay(i)}
              className="card-glass w-full p-4 md:p-5 text-start hov-lift flex items-center gap-4">
              <span className="w-9 h-9 rounded-xl bg-gold-500/12 border border-gold-500/25 text-gold-300 text-sm font-semibold flex items-center justify-center flex-shrink-0">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <ArabicText size={19}>{e.soal_ar}</ArabicText>
                <div className="text-xs text-ink-muted truncate">{plainAi(e.soal_id)}</div>
              </div>
              {best >= 0 ? <Pill tone={best >= 8 ? 'emerald' : best >= 6 ? 'gold' : 'rose'}>{best}/10</Pill> : newFrom !== null && i >= newFrom ? <Pill tone="emerald">{t('Baru')}</Pill> : <Pill>{t('Belum')}</Pill>}
            </button>
          );
        })}
      </div>
      {full ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center" data-essay-full>
          <p className="text-sm text-ink-muted">{t('Materi ini sudah punya {n} soal, batas paling banyak. Ulangi yang nilainya masih rendah, atau ganti semuanya.', { n: essays.length })}</p>
          <button onClick={replaceAll} disabled={busy} className="btn btn-ghost text-sm px-4 py-2 mt-3">{t('Ganti semua soal')}</button>
        </div>
      ) : !busy && (
        <div className="mt-4 text-center">
          <button onClick={addMore} className="btn btn-primary w-full sm:w-auto text-sm px-6 py-3" data-essay-more="bawah">
            <Icon name="sparkles" className="w-4 h-4"/> {t('Buat {n} soal baru', { n: ESSAY_BATCH })}
          </button>
          <p className="text-[11px] text-ink-soft mt-2">{t('Soal dan nilai yang lama tetap tersimpan. AI menghindari soal yang sudah ada.')}</p>
        </div>
      )}
    </div>
  );
};

/* ── 4. Tutor & simulasi syafawi ── */

const TUTOR_SUGGESTIONS = [
  'Jelaskan poin-poin utama materi ini dengan bahasa sederhana',
  'Buat analogi untuk konsep yang paling sulit di materi ini',
  'Apa saja perbedaan pendapat ulama yang dibahas, dan mana yang rajih?',
  'Terjemahkan dan jelaskan i\'rab kalimat Arab pertama di materi',
  'Istilah apa saja yang wajib kuhafal untuk imtihan?',
];
const SYAFAWI_START = 'Mulai simulasi syafawi. Silakan ajukan pertanyaan pertama.';

/* ── Suara untuk simulasi syafawi ──
   Duktur: pertanyaan Arab dibacakan dengan suara Arab bawaan perangkat (Web Speech API, gratis).
   Mahasiswa: jawaban direkam (maks 60 detik), lalu ditranskrip lewat action "transcribe". */
const SYAFAWI_VOICE_KEY = 'talqeeh_syafawi_voice';
const SYAFAWI_MAX_SECONDS = 60;
const ARABIC_RE = /[؀-ۿ]/;

// Ambil pertanyaan Arab dari balasan duktur (baris kutipan "> ..." yang berhuruf Arab); cadangannya baris Arab lain.
const arabicQuestionOf = (text) => {
  const lines = (text || '').split('\n').map(l => l.trim()).filter(Boolean);
  const clean = (l) => l.replace(/^>\s?/, '').replace(/[*_`#]/g, '').replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '').trim();
  const quoted = lines.filter(l => l.startsWith('>') && ARABIC_RE.test(l)).map(clean);
  if (quoted.length) return quoted[quoted.length - 1];
  const arabic = lines.filter(l => (l.match(/[؀-ۿ]/g) || []).length > l.length * 0.4).map(clean);
  return arabic[arabic.length - 1] || '';
};

const useArabicSpeech = () => {
  const tts = useTts();
  const available = !!tts.voices?.ar;
  const speak = (text) => { if (available && text) TTS.speak(text, { key: text, label: t('Pertanyaan duktur') }); };
  return {
    supported: TTS.supported,
    available,
    speaking: tts.status === 'playing' ? tts.key : null, // teks yang sedang dibacakan
    paused: tts.status === 'paused' ? tts.key : null,
    speak,
    stop: () => TTS.stop(),
    unlock: () => TTS.unlock(),
  };
};

const useAnswerRecorder = ({ onDone, onError, maxSeconds = SYAFAWI_MAX_SECONDS }) => {
  const [state, setState] = useState('idle'); // idle | recording | processing
  const [seconds, setSeconds] = useState(0);
  const rec = useRef(null);
  const supported = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined';

  const stopTracks = () => rec.current?.stream?.getTracks().forEach(tr => tr.stop());
  useEffect(() => () => { clearInterval(rec.current?.timer); stopTracks(); }, []);

  const start = async () => {
    if (state !== 'idle') return;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      onError(t('Izin mikrofon ditolak. Aktifkan izin mikrofon untuk situs ini di pengaturan browser.'));
      return;
    }
    const mr = new MediaRecorder(stream);
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    mr.onstop = async () => {
      clearInterval(rec.current?.timer);
      stopTracks();
      setState('processing');
      try {
        await onDone(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
      } finally {
        setState('idle');
        setSeconds(0);
      }
    };
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(s);
      if (s >= maxSeconds && mr.state === 'recording') mr.stop();
    }, 250);
    rec.current = { mr, stream, timer };
    mr.start();
    setState('recording');
  };
  const stop = () => { if (rec.current?.mr?.state === 'recording') rec.current.mr.stop(); };
  return { supported, state, seconds, start, stop };
};

// Chip lanjutan di bawah jawaban terakhir tutor: cara cepat minta penjelasan ulang, contoh, atau diuji.
const TUTOR_FOLLOWUPS = [
  'Belum paham, jelaskan dengan cara lain yang lebih sederhana',
  'Kasih contoh lain',
  'Uji aku satu soal tentang ini',
];
/* Mode guru: tutor membimbing dengan petunjuk dulu, baru memberi jawaban setelah pelajar mencoba.
   Teks permintaan jawaban harus sama dengan GURU_ANSWER_REQUEST di api/_lib/ai-partner/prompts.js. */
const TUTOR_GURU_KEY = 'talqeeh_tutor_guru';
const GURU_ANSWER_REQUEST = 'Aku sudah mencoba, tolong berikan jawaban lengkapnya';
const WEAK_SUGGESTION = 'Bantu aku memahami bagian yang masih sering kusalahkan di materi ini';
const hasWeakPoints = (set) => weakList(set).length > 0;
// Pesan siap-pakai tetap dikirim ke AI dalam bahasa Indonesia; yang diterjemahkan hanya tampilannya (tombol & gelembung chat).
const CANNED_MESSAGES = new Set([...TUTOR_SUGGESTIONS, ...TUTOR_FOLLOWUPS, WEAK_SUGGESTION, GURU_ANSWER_REQUEST, SYAFAWI_START]);
const showUserMessage = (text) => (CANNED_MESSAGES.has(text) ? t(text) : text);

const TutorTab = ({ set, setSet, access, initialAsk, onAsked, paragraph }) => {
  const saveKurasahTutor = useKurasahSave();
  const toast = useToast();
  const [mode, setMode]       = useState('tutor');
  const [input, setInput]     = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError]     = useState('');
  const bottomRef = useRef(null);
  const [live, pushLive, resetLive] = useLiveText();
  const cite = useCite(set);
  const [chatStart] = useState(() => paragraph ? (set.chat || []).length : 0);
  const chat = (set.chat || []).slice(chatStart).filter(m => (m.mode || 'tutor') === mode);
  const speech = useArabicSpeech();
  const [callOpen, setCallOpen] = useState(false);
  // Dibuka dari halaman Latihan Syafawi (/syafawi): langsung masuk mode panggilan untuk materi ini.
  useEffect(() => {
    if (paragraph) return;
    try {
      if (sessionStorage.getItem('talqeeh_syafawi_call') === String(set.id)) {
        sessionStorage.removeItem('talqeeh_syafawi_call');
        if (access.syafawi ?? access.tier === 'pro') { setMode('syafawi'); setCallOpen(true); }
      }
    } catch {}
  }, [set.id]);
  const [voiceOn, setVoiceOn] = useState(() => { try { return localStorage.getItem(SYAFAWI_VOICE_KEY) !== 'off'; } catch { return true; } });
  const [guruOn, setGuruOn] = useState(() => { try { return localStorage.getItem(TUTOR_GURU_KEY) !== 'off'; } catch { return true; } });
  const toggleGuru = () => {
    const next = !guruOn;
    setGuruOn(next);
    try { localStorage.setItem(TUTOR_GURU_KEY, next ? 'on' : 'off'); } catch {}
    toast.push(next ? t('Mode guru aktif: tutor memberi petunjuk dulu, jawabannya setelah kamu mencoba.') : t('Mode guru mati: tutor langsung menjawab.'));
  };
  const toggleVoice = () => setVoiceOn(v => {
    try { localStorage.setItem(SYAFAWI_VOICE_KEY, v ? 'off' : 'on'); } catch {}
    if (v) speech.stop();
    return !v;
  });

  // Jawaban lisan → teks. Hasilnya masuk ke kotak jawaban supaya bisa dicek sebelum dikirim ke duktur.
  const transcribeAnswer = async (blob) => {
    setError('');
    try {
      const wav = await recordingToWavBase64(blob);
      if (wav.silent) { setError(t('Suaramu tidak terdengar. Coba rekam lagi lebih dekat ke mikrofon.')); return; }
      const lastQuestion = arabicQuestionOf([...(set.chat || [])].reverse().find(m => m.role === 'assistant' && m.mode === 'syafawi')?.content);
      const d = await aiCall('transcribe', { audio_base64: wav.base64, purpose: 'syafawi', question: lastQuestion });
      if (!d.ok) { setError(d.message || d.error || t('Gagal mengubah suara jadi teks. Coba lagi.')); return; }
      if (!d.teks) { setError(t('Tidak ada ucapan yang jelas. Coba rekam lagi.')); return; }
      setInput(prev => (prev.trim() ? `${prev.trim()} ` : '') + d.teks);
      toast.push(t('Periksa hasil suaramu, lalu kirim.'));
    } catch (e) {
      setError(e.message || t('Gagal memproses rekaman.'));
    }
  };
  const recorder = useAnswerRecorder({ onDone: transcribeAnswer, onError: setError });

  // Ditunda sedikit supaya menang dari pengguliran "awal konten" saat pindah tab: chat dibuka di pesan terbaru.
  useEffect(() => {
    if (paragraph) return;
    const tm = setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 40);
    return () => clearTimeout(tm);
  }, [chat.length, sending, mode, Math.floor(live.length / 300)]);
  useEffect(() => { if (mode !== 'syafawi') speech.stop(); }, [mode]);
  // Pertanyaan yang dikirim dari tab lain (kuis, flashcard, peta konsep, tahriri).
  const sendRef = useRef(null);
  useEffect(() => {
    if (!initialAsk || !sendRef.current) return;
    sendRef.current(initialAsk);
    onAsked?.();
  }, [initialAsk]);

  const isPro = access.tier === 'pro';
  const canSyafawi = access.syafawi ?? isPro;   // khusus member AI Partner berbayar
  // Coba gratis: beberapa pesan tutor di materi coba gratis; simulasi syafawi tetap khusus pelanggan.
  const taste = trialTaste(access, 'tutor');
  if (!isPro && !access.isTrialSet) {
    return <UpgradeCard title={t('Tutor & simulasi syafawi khusus pelanggan')} message={t('Tanya apa saja tentang materimu, atau latihan ujian lisan dengan duktur AI yang bertanya satu per satu lalu menilai jawabanmu.')}/>;
  }
  const tasteOut = !isPro && !taste.can;

  const send = async (text) => {
    const question = (text ?? input).trim();
    if (!question || sending) return;
    const message = paragraph && question.toLowerCase() !== 'lanjutkan'
      ? `${question}\n\nParagraf muqarrar yang sedang dibaca:\n${paragraph.slice(0, Math.max(0, 1950 - question.length))}`
      : question;
    if (mode === 'syafawi' && !canSyafawi) { logFunnel('paywall', 'syafawi'); openAiUpgrade('syafawi'); return; }
    if (!isPro && tasteOut) { logFunnel('paywall', 'tutor'); openAiUpgrade('tutor'); return; }
    if (mode === 'syafawi' && voiceOn) { speech.stop(); speech.unlock(); }
    setInput('');
    setError('');
    setSending(true);
    // Menjelaskan ulang (syafawi / ajakan Feynman) vs bertanya "mengapa" ke tutor.
    window.markMethod?.(mode === 'syafawi' || message.includes('teknik Feynman') ? 'feynman-technique' : 'elaborative-interrogation');
    setSet(s => ({ ...s, chat: [...(s.chat || []), { role: 'user', content: paragraph ? question : message, mode }] }));
    resetLive();
    const guru = mode === 'tutor' && guruOn;
    const data = await aiStream('chat', { set_id: set.id, message, mode, ...(guru ? { guru: true } : {}) }, (_, full) => pushLive(full));
    setSending(false);
    resetLive();
    if (!data.ok) {
      setError(data.error || t('Gagal mengirim pesan'));
      setSet(s => ({ ...s, chat: (s.chat || []).slice(0, -1) }));
      setInput(question);
      if (data.upgrade) { logFunnel('paywall', 'tutor'); refreshAiStatus(); }
      return;
    }
    setSet(s => ({ ...s, chat: [...(s.chat || []), { role: 'assistant', content: data.reply, mode, ...(guru ? { guru: true } : {}), model: data.model, refs: data.refs, grounded: data.grounded, needs_clarification: data.needs_clarification }] }));
    if (data.trial_left != null) refreshAiStatus();
    if (mode === 'syafawi' && voiceOn) speech.speak(arabicQuestionOf(data.reply));
  };

  sendRef.current = send;

  const restart = async () => {
    const d = await aiCall('clear-chat', { set_id: set.id, mode });
    if (!d.ok) { toast.push(d.error || t('Gagal mengulang')); return; }
    setSet(s => ({ ...s, chat: (s.chat || []).filter(m => (m.mode || 'tutor') !== mode) }));
  };

  return (
    <div>
      {callOpen && (
        <SyafawiCall set={set} setSet={setSet} onClose={() => setCallOpen(false)}
          deps={{ aiCall, aiStream, speech, toWav: recordingToWavBase64, useRecorder: (o) => useAnswerRecorder(o) }}/>
      )}
      {!paragraph && <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
        <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1">
          {[['tutor', t('Tanya Tutor')], ['syafawi', t('Simulasi Syafawi')]].map(([id, label]) => (
            <button key={id} onClick={() => { if (id === 'syafawi' && !canSyafawi) { logFunnel('paywall', 'syafawi'); openAiUpgrade('syafawi'); return; } setMode(id); setError(''); }}
              className={`text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1 ${mode === id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>
              {id === 'syafawi' && !canSyafawi && <Icon name="crown" className="w-3 h-3 text-gold-300"/>}{label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {mode === 'tutor' && (
            <ToolbarButton icon="lightbulb" onClick={toggleGuru}>{guruOn ? t('Mode guru: aktif') : t('Mode guru: mati')}</ToolbarButton>
          )}
          {mode === 'syafawi' && canSyafawi && (
            <button onClick={() => setCallOpen(true)} data-syafawi-call-open
              className="text-xs font-semibold px-3.5 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-100 hover:bg-emerald-500/30 inline-flex items-center gap-1.5">📞 {t('Mode panggilan')}</button>
          )}
          {mode === 'syafawi' && speech.supported && (
            <ToolbarButton icon={voiceOn ? 'volume' : 'volumeOff'} onClick={toggleVoice}>{voiceOn ? t('Suara duktur: aktif') : t('Suara duktur: mati')}</ToolbarButton>
          )}
          {chat.length > 0 && <ToolbarButton icon="refresh" onClick={restart}>{mode === 'syafawi' ? t('Ulang simulasi') : t('Hapus percakapan')}</ToolbarButton>}
        </div>
      </div>}
      {mode === 'syafawi' && voiceOn && speech.supported && !speech.available && (
        <p className="text-[11px] text-amber-300/90 mb-3">
          {t('Perangkatmu belum punya suara bahasa Arab, jadi pertanyaan hanya tampil sebagai teks. Tambahkan lewat pengaturan Text-to-speech (Android) atau Pengaturan → Waktu & bahasa → Ucapan (Windows).')}
        </p>
      )}

      {!isPro && (
        <div className={`mb-3 flex items-center justify-between gap-3 flex-wrap rounded-xl px-3.5 py-2.5 text-xs border ${tasteOut ? 'border-gold-500/40 bg-gold-500/10 text-gold-200' : 'border-white/10 bg-white/4 text-ink-muted'}`}>
          <span>{tasteOut
            ? t('Jatah coba tutor gratis ({limit} pesan) sudah terpakai. Berlangganan untuk bertanya tanpa batas di semua materimu.', { limit: taste.limit })
            : t('Coba gratis: sisa {left} dari {limit} pesan tutor di materi ini.', { left: taste.left, limit: taste.limit })}</span>
          <button onClick={() => { logFunnel('paywall', 'tutor_banner'); openAiUpgrade('tutor'); }} className="text-gold-300 hover:text-gold-200 underline underline-offset-2">{t('Berlangganan')}</button>
        </div>
      )}

      <div className={paragraph ? 'space-y-2' : 'card-glass p-4 md:p-6 flex flex-col md:min-h-[440px]'}>
        <div className="flex-1 space-y-4 mb-4 md:overflow-y-auto md:max-h-[540px]">
          {!paragraph && chat.length === 0 && mode === 'tutor' && (
            <div className="text-center py-6">
              <p className="text-ink-muted text-sm mb-4">{guruOn
                ? t('Mode guru aktif: tutor menunjukkan bagian materinya dan memberi petunjuk dulu. Jawab dengan kata-katamu sendiri, lalu tutor menilai dan melengkapinya.')
                : t('Tanya apa saja tentang materi ini. Tutor menjawab berdasarkan isi materimu.')}</p>
              <div className="flex flex-col gap-2 max-w-md mx-auto">
                {hasWeakPoints(set) && (
                  <button onClick={() => send(WEAK_SUGGESTION)} className="text-xs text-left px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/15">
                    🎯 {t(WEAK_SUGGESTION)}
                  </button>
                )}
                {TUTOR_SUGGESTIONS.map(s => (
                  <button key={s} onClick={() => send(s)} className="text-xs text-left px-4 py-2.5 rounded-xl bg-white/4 border border-white/8 text-ink-muted hover:text-ink hover:border-emerald-500/30">{t(s)}</button>
                ))}
              </div>
            </div>
          )}
          {chat.length === 0 && mode === 'syafawi' && (
            <div className="text-center py-8 max-w-md mx-auto">
              <div className="text-3xl mb-3">🎙️</div>
              <h3 className="font-display text-lg font-semibold text-ink mb-2">{t('Latihan ujian lisan')}</h3>
              <p className="text-ink-muted text-sm mb-5 leading-relaxed">
                {t('Duktur AI mengajukan 5 pertanyaan dalam bahasa Arab satu per satu, menilai tiap jawabanmu, lalu memberi nilai akhir. Jawab boleh bahasa Arab atau Indonesia.')}
              </p>
              {(speech.supported || recorder.supported) && (
                <p className="text-ink-soft text-xs mb-5 leading-relaxed">
                  {speech.supported && `${t('Pertanyaan dibacakan dengan suara.')} `}{recorder.supported && t('Jawab dengan menekan tombol mikrofon — suaramu diubah jadi teks untuk kamu periksa sebelum dikirim.')}
                </p>
              )}
              {hasWeakPoints(set) && <p className="text-amber-200/90 text-xs mb-5">🎯 {t('Duktur juga akan menguji ulang bagian yang masih sering kamu salahkan.')}</p>}
              <div className="flex flex-wrap justify-center gap-2">
                <button onClick={() => (canSyafawi ? setCallOpen(true) : openAiUpgrade('syafawi'))} className="btn btn-primary text-sm px-5 py-2.5">📞 {t('Latihan lewat suara')}</button>
                <button onClick={() => send(SYAFAWI_START)} className="btn btn-ghost text-sm px-5 py-2.5">{t('Mulai lewat teks')}</button>
              </div>
              <p className="text-ink-soft text-[11px] mt-3">{t('Lewat suara: seperti telepon dengan duktur, jawab lisan, dan dapat laporan nilai di akhir.')}</p>
            </div>
          )}
          {chat.map((m, i) => (
            <div key={i} className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role !== 'user' && (
                <span className="hidden sm:flex w-8 h-8 rounded-full flex-shrink-0 items-center justify-center mt-0.5"
                  style={{ background: 'rgba(62,207,142,0.14)', border: '1px solid rgba(62,207,142,0.3)' }}>
                  <Icon name={mode === 'syafawi' ? 'mosque' : 'sparkles'} className="w-4 h-4" style={{ stroke: '#3ecf8e' }}/>
                </span>
              )}
              <div className={`rounded-2xl ${m.role === 'user'
                ? 'max-w-[85%] px-4 py-2.5 text-sm bg-emerald-500/15 border border-emerald-500/25 text-ink rounded-br-md'
                : 'max-w-[94%] sm:max-w-[88%] px-4 py-3.5 bg-white/[0.035] border border-white/10 rounded-tl-md'}`}>
                {m.role === 'user'
                  ? <span className="whitespace-pre-wrap" dir="auto">{showUserMessage(m.content)}</span>
                  : <>
                      {/* Di syafawi, baris "> …" adalah pertanyaan duktur, bukan kutipan materi → jangan dicek ke materi. */}
                      <AiRichText content={m.content} size="sm" source={mode === 'tutor' ? set.content : undefined} onCite={cite.onCite}/>
                      {mode === 'tutor' && <ReferenceEvidence refs={m.refs} needsClarification={m.needs_clarification}/>}
                      {mode === 'syafawi' && speech.available && arabicQuestionOf(m.content) && (
                        <button onClick={() => (speech.speaking === arabicQuestionOf(m.content) ? speech.stop() : speech.speak(arabicQuestionOf(m.content)))}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs text-emerald-300 hover:text-emerald-200">
                          <Icon name={speech.speaking === arabicQuestionOf(m.content) ? 'pause' : 'volume'} className="w-3.5 h-3.5"/>
                          {speech.speaking === arabicQuestionOf(m.content) ? t('Hentikan suara') : t('Dengarkan pertanyaan')}
                        </button>
                      )}
                      <FeedbackBar compact setId={set.id} kind={mode} content={m.content} model={m.model}
                        className="mt-2.5 pt-2 border-t border-white/[0.06] flex flex-col items-start"/>
                      {mode === 'tutor' && (
                        <button onClick={() => saveKurasahTutor(`Tutor — ${String(showUserMessage(chat[i - 1]?.content) || set.title).slice(0, 60)}`, `**${t('Pertanyaan')}:** ${showUserMessage(chat[i - 1]?.content) || ''}\n\n${m.content}`, ['tutor'], set.id)}
                          className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-ink-soft hover:text-emerald-300" data-save-tutor>
                          <Icon name="bookmark" className="w-3.5 h-3.5"/> {t('Simpan ke Kurasah')}
                        </button>
                      )}
                    </>}
              </div>
            </div>
          ))}
          {mode === 'tutor' && !sending && chat.length > 0 && chat[chat.length - 1].role === 'assistant' && (
            <div className="flex flex-wrap gap-2 sm:pl-10">
              {chat[chat.length - 1].guru && (
                <button onClick={() => send(GURU_ANSWER_REQUEST)}
                  className="text-xs px-3 py-1.5 rounded-full bg-gold-500/10 border border-gold-500/35 text-gold-200 hover:bg-gold-500/15">{t('Sudah coba, kasih jawabannya')}</button>
              )}
              {TUTOR_FOLLOWUPS.map(f => (
                <button key={f} onClick={() => send(f)}
                  className="text-xs px-3 py-1.5 rounded-full bg-white/4 border border-white/10 text-ink-muted hover:text-ink hover:border-emerald-500/35">{t(f)}</button>
              ))}
            </div>
          )}
          {sending && (live ? (
            <div className="flex gap-2.5 justify-start">
              <span className="hidden sm:flex w-8 h-8 rounded-full flex-shrink-0 items-center justify-center mt-0.5"
                style={{ background: 'rgba(62,207,142,0.14)', border: '1px solid rgba(62,207,142,0.3)' }}>
                <Icon name={mode === 'syafawi' ? 'mosque' : 'sparkles'} className="w-4 h-4" style={{ stroke: '#3ecf8e' }}/>
              </span>
              <div className="max-w-[94%] sm:max-w-[88%] px-4 py-3.5 rounded-2xl rounded-tl-md bg-white/[0.035] border border-white/10">
                <AiRichText content={live} size="sm"/>
                <span className="inline-block w-2 h-4 bg-emerald-400/80 align-middle animate-pulse mt-1"/>
                <AiProgress compact flowing kind={mode === 'syafawi' ? 'duktur' : 'chat'} label={t('Sedang menulis jawaban…')} detail={t('{n} kata', { n: live.trim().split(/\s+/).length })} className="mt-2.5 pt-2.5 border-t border-white/[0.07]"/>
              </div>
            </div>
          ) : <AiProgress compact kind={mode === 'syafawi' ? 'duktur' : 'chat'} label={mode === 'syafawi' ? t('Duktur sedang menilai…') : t('Tutor sedang menyiapkan jawaban…')} className="max-w-sm"/>)}
          <div ref={bottomRef} style={{ scrollMarginBottom: 'calc(var(--tabbar-height, 0px) + 96px)' }}/>
        </div>
        {error && <div className="text-sm text-rose-400 mb-2">{error}</div>}
        {mode === 'syafawi' && chat.length > 0 && recorder.state !== 'idle' && (
          <div className={`mb-2 flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm ${recorder.state === 'recording'
            ? 'bg-rose-500/10 border border-rose-500/30 text-rose-200' : 'bg-white/4 border border-white/10 text-ink-muted'}`}>
            {recorder.state === 'recording' ? (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400 animate-pulse"/>
                  {t('Merekam jawaban…')} {Math.floor(recorder.seconds / 60)}:{String(recorder.seconds % 60).padStart(2, '0')} / 1:00
                </span>
                <button onClick={recorder.stop} className="text-xs px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100">{t('Selesai')}</button>
              </>
            ) : <AiProgress compact kind="transcribe" label={t('Mengubah suaramu jadi teks…')} className="w-full"/>}
          </div>
        )}
        {(mode === 'tutor' || chat.length > 0) && (
          <div className="flex gap-2 sticky md:static z-10 -mx-4 px-4 py-2.5 md:m-0 md:p-0 border-t border-white/[0.07] md:border-0 bg-[#121212] md:bg-transparent"
            style={{ bottom: 'calc(var(--tabbar-height, 0px) + var(--safe-bottom, 0px))' }}>
            {mode === 'syafawi' && recorder.supported && (
              <button onClick={() => (recorder.state === 'recording' ? recorder.stop() : recorder.start())}
                disabled={sending || recorder.state === 'processing'}
                aria-label={recorder.state === 'recording' ? t('Selesai merekam') : t('Jawab dengan suara')}
                title={recorder.state === 'recording' ? t('Selesai merekam') : t('Jawab dengan suara')}
                className={`self-end flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border transition-colors ${recorder.state === 'recording'
                  ? 'bg-rose-500/25 border-rose-500/50 text-rose-100' : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/25'} disabled:opacity-50`}>
                <Icon name="mic" className="w-5 h-5"/>
              </button>
            )}
            <textarea value={input} onChange={e => setInput(e.target.value)} rows={2} maxLength={2000}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={mode === 'syafawi' ? t('Jawab pertanyaan duktur…') : t('Tulis pertanyaanmu…')}
              className={`${aiInputClass} resize-none`} dir="auto"/>
            <button onClick={() => send()} disabled={sending || !input.trim()} className="btn btn-primary px-4 self-end py-2.5">
              <Icon name="arrowRight" className="w-4 h-4"/>
            </button>
          </div>
        )}
      </div>
      {cite.modal}
    </div>
  );
};

/* ── 3c. Arena Imtihan Launchers & Components ── */

export const BattleStudyBanner = ({ set }) => {
  if (!set) return null;
  return (
    <div className="mt-5 p-4 sm:p-5 rounded-2xl border-2 border-emerald-500/40 bg-gradient-to-r from-[#0d1f17] via-[#10241b] to-[#12281e] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-12 h-12 rounded-xl bg-black/60 border border-amber-400/50 p-1 flex items-center justify-center shrink-0 shadow">
          <img src="/assets/boss-syaikh-kabir-voxel.png" alt="Grand Master Scholar" className="w-full h-full object-contain filter drop-shadow" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 uppercase tracking-wider">
              TALQEEH BOARDGAME
            </span>
            <span className="text-xs text-emerald-300/80 font-mono">{t('4 Level Imtihan')}</span>
          </div>
          <h4 className="text-sm sm:text-base font-semibold text-white leading-tight">
            {t('Sudah selesai membaca? Buktikan penguasaanmu di Talqeeh Boardgame!')}
          </h4>
          <p className="text-xs text-white/60 mt-0.5">
            {t("Soal imtihan berbahasa Arab dari materi ini, 4 tingkat ujian sampai ujian akhir di hadapan Al-'Allamah.")}
          </p>
        </div>
      </div>
      <button
        onClick={() => launchBattleFromSet(set)}
        className="w-full sm:w-auto shrink-0 btn btn-gold text-xs sm:text-sm px-5 py-2.5 flex items-center justify-center gap-2"
      >
        <Icon name="gamepad" className="w-4 h-4"/>
        <span>{t('Uji di Talqeeh Boardgame')}</span>
        <Icon name="arrowRight" className="w-4 h-4" />
      </button>
    </div>
  );
};

export const BattleTab = ({ set }) => {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Hero Card */}
      <div className="relative rounded-2xl border-2 border-amber-400/50 bg-gradient-to-b from-[#18231c] via-[#101813] to-[#0a0f0c] p-6 sm:p-8 overflow-hidden shadow-2xl">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl bg-black/60 border-2 border-amber-400/60 p-2 flex items-center justify-center shrink-0 shadow-[0_8px_24px_rgba(0,0,0,0.8)] relative group">
            <img
              src="/assets/boss-syaikh-kabir-voxel.png"
              alt="Grand Master Scholar"
              className="w-full h-full object-contain filter drop-shadow-[0_4px_12px_rgba(251,191,36,0.4)] group-hover:scale-105 transition duration-300"
            />
            <span className="absolute -bottom-2 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-black border border-amber-300 uppercase tracking-wider">
              RANK S (FINAL BOSS)
            </span>
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40">
                🎮 TALQEEH BOARDGAME
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {t('4 Tingkat Imtihan')}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mb-2 leading-tight">
              {t('Uji Pemahaman Materi: "{title}"', { title: set.title })}
            </h2>
            <p className="text-sm text-white/70 max-w-xl leading-relaxed mb-4">
              {t("Materi yang sudah kamu pelajari bisa dimainkan sekarang. Jawab soalnya, keliling papan, dan buka rumah belajar. Selesai main, kamu dapat syahadah atas namamu.")}
            </p>

            <div className="flex items-center justify-center md:justify-start gap-3 flex-wrap">
              <button
                onClick={() => launchBattleFromSet(set)}
                className="btn btn-primary text-sm px-6 py-3 flex items-center gap-2"
              >
                <Icon name="gamepad" className="w-4 h-4"/>
                <span>{t('Masuk ke Talqeeh Boardgame')}</span>
                <Icon name="arrowRight" className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Stages Preview Grid */}
      <div>
        <h3 className="font-display text-lg font-semibold text-white mb-3 flex items-center gap-2">
          <span>🗺️</span>
          <span>{t('4 Tahapan Imtihan yang Akan Dihadapi')}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-lg bg-black/50 border border-white/15 p-1 flex items-center justify-center shrink-0">
                <img src="/assets/npc-khadim-voxel.png" alt="Khadim" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">LEVEL 1</span>
                <h4 className="text-sm font-semibold text-white mt-1">Khadim Al-Bab</h4>
              </div>
            </div>
            <p className="text-xs text-white/60 mb-2">{t('Menguji pengenalan dasar & istilah pembuka materi muqarrar.')}</p>
            <div className="text-[11px] font-mono text-amber-300/80 pt-2 border-t border-white/10 flex justify-between">
              <span>HP: 60</span>
              <span>+35 EXP</span>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-lg bg-black/50 border border-white/15 p-1 flex items-center justify-center shrink-0">
                <img src="/assets/npc-musaid-voxel.png" alt="Musa'id" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-sky-400 px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/30">LEVEL 2</span>
                <h4 className="text-sm font-semibold text-white mt-1">Musa'id Al-Mudarris</h4>
              </div>
            </div>
            <p className="text-xs text-white/60 mb-2">{t("Membedah kaidah matan, ta'rif, dan syarat-syarat pokok.")}</p>
            <div className="text-[11px] font-mono text-amber-300/80 pt-2 border-t border-white/10 flex justify-between">
              <span>HP: 80</span>
              <span>+50 EXP</span>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-lg bg-black/50 border border-white/15 p-1 flex items-center justify-center shrink-0">
                <img src="/assets/npc-muhaqqiq-voxel.png" alt="Muhaqqiq" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-purple-400 px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-500/30">LEVEL 3</span>
                <h4 className="text-sm font-semibold text-white mt-1">Al-Muhaqqiq</h4>
              </div>
            </div>
            <p className="text-xs text-white/60 mb-2">{t("Analisis mendalam, furu' masalah, dan penalaran hukum.")}</p>
            <div className="text-[11px] font-mono text-amber-300/80 pt-2 border-t border-white/10 flex justify-between">
              <span>HP: 90</span>
              <span>+65 EXP</span>
            </div>
          </div>

          <div className="rounded-xl border-2 border-amber-400/40 bg-amber-500/10 p-4 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-lg bg-black/60 border border-amber-400/60 p-1 flex items-center justify-center shrink-0">
                <img src="/assets/boss-syaikh-kabir-voxel.png" alt="Final Boss" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-amber-300 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40">FINAL BOSS</span>
                <h4 className="text-sm font-semibold text-amber-200 mt-1">Al-'Allamah Al-Kabir</h4>
              </div>
            </div>
            <p className="text-xs text-white/70 mb-2">{t('Puncak ujian seluruh materi & penganugerahan Syahadah!')}</p>
            <div className="text-[11px] font-mono text-amber-300 font-bold pt-2 border-t border-amber-400/20 flex justify-between">
              <span>HP: 100</span>
              <span>📜 SYAHADAH</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  MasteryCard, SummaryTab, MindmapTab, MaterialTab, FlashcardTab, GlossaryTab, QuizTab, TrueFalseTab, EssayTab, TutorTab,
  BattleTab, BattleStudyBanner, SelfTestNudge,
  // Dipakai juga oleh talkhisan kuliah di halaman Live Caption.
  SummaryView, LangPicker, LiveWritingNote, MissingTranslationNote, IrabPicker,
});
