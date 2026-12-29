import React, { useState, useRef, useMemo, useEffect } from 'react';
import { readPagesParallel, OCR_CONCURRENCY, ocrEstimateText } from '../ocr-pool.js';
import { savePdfContinuation } from '../pdf-continuation.js';
import { buangKopTalqeeh } from '../kop-talqeeh.js';
import { t, uiLang } from '../i18n.js';

// Angka besar ("12.345") mengikuti bahasa tampilan.
const numLocale = () => ({ ms: 'ms-MY', en: 'en-US' }[uiLang()] || 'id-ID');
const fmtNum = (n) => Number(n).toLocaleString(numLocale());
/* Talqeeh — AI Partner: wizard tambah materi (pilih file → diproses → cek & simpan) */

// Batas panjang materi: pelanggan ±100 halaman, coba gratis lebih pendek (sama dengan server).
const MAX_CONTENT_PRO = 200000;
const MAX_CONTENT_TRIAL = { free: 25000, library: 60000 }; // sama dengan TRIAL_MAX_CONTENT di api/ai-partner.js
const DIALECT_KEY = 'talqeeh_transcribe_dialect';
const DIALECTS = [
  { id: 'campur', label: t("Campur fushah & 'ammiyah") },
  { id: 'fusha', label: 'Fushah' },
  { id: 'ammiyah', label: t("'Ammiyah Mesir") },
  { id: 'indonesia', label: 'Bahasa Indonesia' },
];
const readDialect = () => { try { return DIALECTS.some(d => d.id === localStorage.getItem(DIALECT_KEY)) ? localStorage.getItem(DIALECT_KEY) : 'campur'; } catch { return 'campur'; } };
// Khusus pelanggan AI Partner: rekaman & PDF (muqarrar utuh). Coba gratis memakai foto halaman, Word, atau teks.
const PRO_ONLY_KINDS = ['audio', 'video', 'pdf'];
const PRO_ONLY_NOTE = {
  pdf: t('Upload PDF khusus pelanggan AI Partner. Coba gratis tetap bisa pakai foto halaman, Word, atau tempel teks.'),
  audio: t('Transkrip rekaman khusus pelanggan AI Partner.'),
  video: t('Transkrip rekaman khusus pelanggan AI Partner.'),
};
const FORMAT_CHIPS = [
  { kinds: ['pdf'],           label: t('PDF (termasuk scan)') },
  { kinds: ['docx'],          label: 'Word' },
  { kinds: ['pptx'],          label: 'PowerPoint' },
  { kinds: ['xlsx'],          label: 'Excel' },
  { kinds: ['txt'],           label: 'TXT' },
  { kinds: ['foto'],          label: t('Foto halaman') },
  { kinds: ['audio'],         label: t('Rekaman audio') },
  { kinds: ['video'],         label: 'Video' },
];

// [3,4,5,9] → "3–5, 9"
const pageRanges = (nums) => {
  const out = [];
  [...nums].sort((a, b) => a - b).forEach(n => {
    const last = out[out.length - 1];
    if (last && n === last[1] + 1) last[1] = n; else out.push([n, n]);
  });
  return out.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
};

/* Saat AI membaca halaman scan/foto: tampilkan bahwa proses berjalan, berapa lama sudah, dan bahwa satu halaman bisa
   sampai ±1 menit. Tanpa ini layar terlihat diam dan pengguna mengira macet. */
const AiReadingHint = ({ since }) => {
  const [, tick] = useState(0);
  useEffect(() => { const timer = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(timer); }, []);
  const secs = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return (
    <div className="mt-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-2 text-xs text-emerald-100" data-ai-reading role="status" aria-live="polite">
      <div className="flex items-center gap-2">
        <span className="flex gap-1" aria-hidden="true">
          {[0, 1, 2].map(d => <span key={d} className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-bounce" style={{ animationDelay: `${d * 150}ms` }}/>)}
        </span>
        <span className="font-semibold">{t('AI sedang membaca halaman ini')}</span>
        <span className="tabular-nums text-emerald-300/80">· {t('{s} dtk', { s: secs })}</span>
      </div>
      <div className="text-emerald-100/70 mt-1 leading-relaxed">
        {secs < 45
          ? t('AI membaca beberapa halaman sekaligus; satu halaman bisa butuh sampai ±1 menit. Proses tetap berjalan, jangan tutup atau pindah halaman.')
          : t('Halaman ini agak lama (AI sedang sibuk atau halamannya padat). Tunggu sebentar lagi, prosesnya tetap berjalan.')}
      </div>
      <div className="text-emerald-100/55 mt-1 leading-relaxed" data-scan-tip>
        {t('Lain kali: kalau ada versi PDF yang teksnya bisa diseleksi (bukan hasil scan), pakai itu. Dibaca instan dan gratis, tanpa AI.')}
      </div>
    </div>
  );
};

const FileRow = ({ item, onContinue, busy }) => {
  const icon = { waiting: 'timer', working: 'refresh', done: 'check', partial: 'alert', error: 'alert', skipped: 'x' }[item.status];
  const color = { waiting: 'text-ink-soft', working: 'text-emerald-300 animate-spin', done: 'text-emerald-300', partial: 'text-amber-300', error: 'text-rose-400', skipped: 'text-amber-300' }[item.status];
  const pending = item.pending;
  return (
    <div className="flex items-start gap-3 py-3 border-b border-white/6 last:border-0">
      <Icon name={icon} className={`w-4 h-4 mt-0.5 flex-shrink-0 ${color}`}/>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-ink truncate">{item.file.name}</div>
        <div className={`text-xs ${{ error: 'text-rose-400', skipped: 'text-amber-300' }[item.status] || 'text-ink-soft'}`}>
          {window.FILE_KINDS?.[item.kind]?.label ? t(window.FILE_KINDS[item.kind].label) : 'File'} · {item.note}
        </div>
        {item.status === 'partial' && pending && (
          <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-xs text-amber-200">
            <div>{t('Halaman {pages} belum terbaca — {reason}. Halaman yang sudah terbaca tetap dipakai.', { pages: pageRanges(pending.pages), reason: pending.reason })}</div>
            {onContinue && (
              <button onClick={onContinue} disabled={busy}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 px-2.5 py-1 text-amber-100 hover:bg-amber-500/15 disabled:opacity-50">
                <Icon name="refresh" className="w-3.5 h-3.5"/> {t('Lanjutkan baca {n} halaman', { n: pending.pages.length })}
              </button>
            )}
          </div>
        )}
        {item.status === 'working' && item.aiSince && <AiReadingHint since={item.aiSince}/>}
        {item.status === 'working' && item.progress != null && (
          <div className="h-1 rounded-full bg-white/8 mt-2 overflow-hidden">
            <div className="h-full bg-emerald-400 transition-all" style={{ width: `${Math.round(item.progress * 100)}%` }}/>
          </div>
        )}
      </div>
    </div>
  );
};

/* PDF tebal: pengguna memilih bagian yang mau dipelajari (rentang halaman, atau bab dari daftar isi PDF).
   Hanya halaman terpilih yang dibaca — termasuk jatah baca scan — dan satu materi per bab paling pas untuk muraja'ah. */
const PDF_MAX_PAGES = 120;   // maksimal halaman per sekali simpan (±200rb karakter batas materi)
const PDF_ASK_PAGES = 40;    // di atas ini pengguna diminta memilih bagian
// PDF dibaca di perangkat dan hanya halaman terpilih yang dikirim (sebagai teks/foto), jadi ukuran file bukan beban server.
// Batasnya hanya menjaga memori HP: muqarrar scan utuh sering 50–100MB.
const PDF_MAX_MB = 150;
const PDF_BIG_MB = 40;       // di atas ini tetap dibuka, tapi disarankan dikompres
const COMPRESS_TIP = t('Kompres dulu (misalnya di iLovePDF atau Smallpdf, pilih "Compress PDF") atau pisahkan per bab, lalu unggah lagi.');

/* "Pecah per bab": satu PDF berdaftar isi → beberapa materi sekaligus, satu per bab (memakai 1 kuota). */
const SPLIT_MAX = 12;          // sama dengan BATCH_MAX di server
const SPLIT_MAX_PAGES = 400;   // total halaman yang dibaca sekali pecah (waktu baca & memori HP)

const ChapterSplitPicker = ({ info, onPick, onSkip }) => {
  const { outline } = info;
  const hasSub = outline.some(c => c.depth === 1);
  const topCount = outline.filter(c => c.depth === 0).length;
  const [level, setLevel] = useState(topCount >= 2 || !hasSub ? 0 : 1);
  const list = outline.filter(c => c.depth === level);
  const fits = (c) => c.end - c.page + 1 <= PDF_MAX_PAGES;
  const defaultPick = (lv) => new Set(outline.map((c, k) => k).filter(k => outline[k].depth === lv && fits(outline[k])).slice(0, SPLIT_MAX));
  const [picked, setPicked] = useState(() => defaultPick(level));
  const changeLevel = (lv) => { setLevel(lv); setPicked(defaultPick(lv)); };
  const toggle = (k) => setPicked(p => { const n = new Set(p); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const sel = [...picked].sort((x, y) => x - y).map(k => outline[k]);
  const pages = sel.reduce((n, c) => n + c.end - c.page + 1, 0);
  const err = sel.length < 2 ? t('Pilih minimal 2 bab.')
    : sel.length > SPLIT_MAX ? t('Maksimal {max} bab sekali pecah (terpilih {n}).', { max: SPLIT_MAX, n: sel.length })
    : pages > SPLIT_MAX_PAGES ? t('Total maksimal {max} halaman sekali pecah (terpilih {n}).', { max: SPLIT_MAX_PAGES, n: pages })
    : '';

  return (
    <>
      {hasSub && topCount > 0 && (
        <div className="flex gap-1.5 mt-3" role="group" aria-label={t('Tingkat bab')}>
          {[[0, t('Bab')], [1, t('Sub-bab')]].map(([lv, l]) => (
            <button key={lv} type="button" aria-pressed={level === lv} onClick={() => changeLevel(lv)}
              className={`text-xs px-3 py-1.5 rounded-lg border ${level === lv ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>{l}</button>
          ))}
        </div>
      )}
      <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-white/8 divide-y divide-white/6">
        {outline.map((c, k) => {
          if (c.depth !== level) return null;
          const n = c.end - c.page + 1;
          const tooLong = !fits(c);
          return (
            <label key={k} className={`flex items-center gap-3 px-3 py-2.5 min-h-[44px] ${tooLong ? 'opacity-50' : 'cursor-pointer hover:bg-white/4'}`}>
              <input type="checkbox" checked={picked.has(k)} disabled={tooLong} onChange={() => toggle(k)} className="h-4 w-4 accent-emerald-500 flex-shrink-0"/>
              <span dir="auto" className="flex-1 min-w-0 truncate text-sm text-ink">{c.title}</span>
              <span className={`text-[11px] whitespace-nowrap ${tooLong ? 'text-amber-300' : 'text-ink-soft'}`}>{tooLong ? t('{n} hlm, terlalu panjang', { n }) : t('hlm. {from}–{to} · {n}', { from: c.page, to: c.end, n })}</span>
            </label>
          );
        })}
      </div>
      <div className={`text-xs mt-2 min-h-[1rem] ${err ? 'text-amber-300' : 'text-ink-soft'}`} role="status">
        {err || t('{n} bab, {pages} halaman → {n} materi terpisah. Memakai 1 kuota tambah materi.', { n: sel.length, pages })}
      </div>
      <div className="flex gap-2 mt-3 flex-wrap">
        <button type="button" disabled={!!err} onClick={() => onPick({ split: sel.map(c => ({ from: c.page, to: c.end, title: c.title })) })}
          className="btn btn-primary text-sm px-4 py-2 disabled:opacity-50">
          {t('Pecah jadi {n} materi', { n: sel.length })}
        </button>
        <button type="button" onClick={onSkip} className="text-xs text-ink-muted hover:text-ink underline px-2">{t('Lewati file ini')}</button>
      </div>
      {list.length === 0 && <div className="text-xs text-ink-soft mt-2">{t('Tidak ada bab di tingkat ini.')}</div>}
    </>
  );
};

const PdfRangePicker = ({ info, onPick, onSkip }) => {
  const { name, numPages, outline, canSplit, scan, next } = info;
  const first = next?.from || 1;
  let last = Math.min(numPages, first + Math.min(next?.size || PDF_MAX_PAGES, PDF_MAX_PAGES) - 1);
  if (scan) {
    const cached = new Set(scan.cached);
    let uncached = 0;
    for (let n = first; n <= last; n++) {
      if (!cached.has(n) && ++uncached > scan.cap) { last = Math.max(first, n - 1); break; }
    }
  }
  const [mode, setMode] = useState('one');   // one | split
  const [from, setFrom] = useState(String(first));
  const [to, setTo] = useState(String(last));
  const [chosen, setChosen] = useState(null);   // indeks bab dari daftar isi
  const a = parseInt(from, 10), b = parseInt(to, 10);
  const count = b - a + 1;
  // Halaman scan yang perlu dibaca AI (halaman yang sudah ada di cache bersama gratis).
  const need = scan && a && b ? count - scan.cached.filter(n => n >= a && n <= b).length : count;
  const err = !a || !b ? t('Isi nomor halaman awal dan akhir.')
    : a < 1 || b > numPages ? t('Halaman harus antara 1 dan {n}.', { n: numPages })
    : a > b ? t('Halaman awal harus sebelum halaman akhir.')
    : count > PDF_MAX_PAGES ? t('Maksimal {max} halaman sekali simpan (terpilih {n}). Pilih satu bab saja.', { max: PDF_MAX_PAGES, n: count })
    : '';
  const pickChapter = (k) => { const c = outline[k]; setChosen(k); setFrom(String(c.page)); setTo(String(c.end)); };
  const numInput = (v, set) => { set(v.replace(/\D/g, '').slice(0, 5)); setChosen(null); };

  return (
    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/6 p-4 md:p-5 mb-5">
      <div className="text-sm text-ink font-medium break-all">{name}</div>
      <p className="text-xs text-ink-muted mt-1 leading-relaxed">
        {numPages > PDF_MAX_PAGES
          ? t('PDF ini {n} halaman. Pilih bagian yang mau dipelajari (maksimal {max} halaman sekali simpan).', { n: numPages, max: PDF_MAX_PAGES })
          : t('PDF ini {n} halaman. Pilih bagian yang mau dipelajari.', { n: numPages })}{' '}
        {t('Satu bab per materi biasanya paling pas: ringkasan, kuis, dan flashcard-nya lebih lengkap.')}
      </p>
      {scan && (
        <div className="text-xs text-amber-200 mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 leading-relaxed">
          {t('PDF ini hasil scan, jadi tiap halaman dibaca AI dan memakai jatah baca.')}{' '}
          {scan.cached.length > 0 && <>{t('{n} halaman sudah pernah dibaca sebelumnya — gratis, tanpa memakai jatah.', { n: scan.cached.length })} </>}
          {need > 0 && <>{t('Perkiraan waktu baca {time} untuk {n} halaman.', { time: ocrEstimateText(need).replace('detik', t('detik')).replace('menit', t('menit')), n: need })} </>}
          <span data-scan-tip>{t('Kalau punya versi PDF yang teksnya bisa diseleksi (bukan hasil scan), pakai itu: instan dan gratis, tanpa AI.')} </span>
          {scan.cap > 0
            ? <>{scan.cap < scan.perRead
                ? (scan.scope === 'monthly'
                  ? t('Sekarang AI bisa membaca {n} halaman (sisa jatah periode langgananmu).', { n: scan.cap })
                  : t('Sekarang AI bisa membaca {n} halaman (sisa jatah hari ini).', { n: scan.cap }))
                : t('Sekarang AI bisa membaca {n} halaman sekali baca.', { n: scan.cap })}{' '}
              {scan.scope === 'monthly'
                ? t('Pilih satu bab sekitar {n} halaman; bab berikutnya bisa dibaca di periode berikutnya.', { n: scan.cap })
                : t('Pilih satu bab sekitar {n} halaman; bab berikutnya bisa dibaca lagi nanti.', { n: scan.cap })}</>
            : <>{scan.scope === 'monthly'
                ? t('Jatah baca halaman scan periode langgananmu sudah habis. Coba lagi di periode berikutnya, atau tempel teks materinya.')
                : t('Jatah baca halaman scan hari ini sudah habis. Coba lagi besok, atau tempel teks materinya.')}</>}
        </div>
      )}

      {canSplit && (
        <div className="grid grid-cols-2 gap-1.5 mt-3 p-1 rounded-xl bg-black/20 border border-white/8" role="tablist">
          {[['one', t('Satu materi')], ['split', t('Pecah per bab')]].map(([m, l]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
              className={`text-sm py-2 rounded-lg transition ${mode === m ? 'bg-emerald-500/20 text-emerald-100' : 'text-ink-muted hover:text-ink'}`}>{l}</button>
          ))}
        </div>
      )}

      {mode === 'split' ? <ChapterSplitPicker info={info} onPick={onPick} onSkip={onSkip}/> : <>
      {outline.length > 0 && (
        <div className="mt-3">
          <div className="text-[11px] uppercase tracking-wider text-gold-400 mb-1.5">{t('Daftar isi PDF')}</div>
          <div className="max-h-64 overflow-y-auto rounded-lg border border-white/8 divide-y divide-white/6">
            {outline.map((c, k) => {
              const n = c.end - c.page + 1;
              return (
                <button key={k} type="button" onClick={() => pickChapter(k)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left min-h-[44px] transition ${chosen === k ? 'bg-emerald-500/15' : 'hover:bg-white/4'} ${c.depth ? 'pl-7' : ''}`}>
                  <span dir="auto" className={`flex-1 min-w-0 truncate text-sm ${chosen === k ? 'text-emerald-200' : 'text-ink'}`}>{c.title}</span>
                  <span className={`text-[11px] whitespace-nowrap ${n > PDF_MAX_PAGES ? 'text-amber-300' : 'text-ink-soft'}`}>{t('hlm. {from}–{to} · {n}', { from: c.page, to: c.end, n })}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-end gap-2 mt-3 flex-wrap">
        <label className="flex flex-col text-xs text-ink-muted">{t('Dari halaman')}
          <input value={from} onChange={e => numInput(e.target.value, setFrom)} inputMode="numeric" aria-label={t('Dari halaman')}
            className={`${aiInputClass} !w-24 mt-1`} style={{ fontSize: 16 }}/>
        </label>
        <label className="flex flex-col text-xs text-ink-muted">{t('Sampai halaman')}
          <input value={to} onChange={e => numInput(e.target.value, setTo)} inputMode="numeric" aria-label={t('Sampai halaman')}
            className={`${aiInputClass} !w-24 mt-1`} style={{ fontSize: 16 }}/>
        </label>
      </div>
      <div className={`text-xs mt-2 min-h-[1rem] ${err ? 'text-amber-300' : 'text-ink-soft'}`} role="status">
        {err || (scan && scan.cap > 0 && need > scan.cap
          ? t('{n} halaman dipilih — AI baru bisa membaca {cap} halaman baru sekarang; sisanya ditandai belum terbaca dan bisa dilanjutkan nanti.', { n: count, cap: scan.cap })
          : scan && need < count
          ? t('{n} halaman akan dibaca ({ready} sudah tersedia, {need} dibaca AI).', { n: count, ready: count - need, need })
          : t('{n} halaman akan dibaca.', { n: count }))}
      </div>

      <div className="flex gap-2 mt-3 flex-wrap">
        <button type="button" disabled={!!err} onClick={() => onPick({ from: a, to: b, label: chosen != null ? outline[chosen].title : '' })}
          className="btn btn-primary text-sm px-4 py-2 disabled:opacity-50">
          {t('Baca hlm. {from}–{to}', { from: a || '?', to: b || '?' })}
        </button>
        {numPages <= PDF_MAX_PAGES && !(scan && numPages - scan.cached.length > scan.cap) && (
          <button type="button" onClick={() => onPick({ from: 1, to: numPages, label: '' })} className="btn btn-ghost text-sm px-4 py-2">
            {t('Semua halaman')}
          </button>
        )}
        <button type="button" onClick={onSkip} className="text-xs text-ink-muted hover:text-ink underline px-2">{t('Lewati file ini')}</button>
      </div>
      </>}
    </div>
  );
};

// draft { title, content }: teks yang sudah siap (satu bab dari Bank Talkhis) → langsung ke langkah cek & simpan.
const CreateWizard = ({ tier, onCancel, onCreated, continuation, draft }) => {
  const toast = useToast();
  const { profile, isFree } = useAuth();
  const [step, setStep]       = useState(draft ? 'review' : 'pick'); // pick → process → review
  const [items, setItems]     = useState([]);
  const [content, setContent] = useState(draft?.content || '');
  const [title, setTitle]     = useState(draft?.title || '');
  const [maddahId, setMaddahId] = useState(continuation?.maddahId || '');
  const [error, setError]     = useState('');
  const [upgradeMsg, setUpgradeMsg] = useState('');
  const [saving, setSaving]   = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [sourceKinds, setSourceKinds] = useState([]);
  const [rangeAsk, setRangeAsk] = useState(null);   // PDF tebal yang menunggu pilihan halaman
  const [forceOcr, setForceOcr] = useState(!!continuation?.forceOcr);  // PDF dibaca AI dari gambar halamannya.
  const autoPdf = useRef(continuation?.file);
  const [pdfRange, setPdfRange] = useState(null);
  const [chapters, setChapters] = useState(null);   // hasil "pecah per bab": [{ title, from, to, text, keep }]
  const cancelRef = useRef(false);
  // Jeda pemrosesan sampai pengguna memilih halaman; null = file dilewati.
  const askRange = (info) => new Promise(resolve => setRangeAsk({ ...info, resolve: (v) => { setRangeAsk(null); resolve(v); } }));
  const fileRef = useRef(null);
  const isTrial = tier !== 'pro';
  const MAX_CONTENT = isTrial ? MAX_CONTENT_TRIAL[isFree ? 'free' : 'library'] : MAX_CONTENT_PRO;
  const [dialect, setDialect] = useState(readDialect);
  const chooseDialect = (d) => { setDialect(d); try { localStorage.setItem(DIALECT_KEY, d); } catch {} };

  const maddahOptions = useMemo(() => {
    if (!profile) return [];
    try {
      if (window.isMahadLevel?.(profile.level)) return window.getMahadMaddahByJenjang?.(profile.level) || [];
      return window.getMaddahsForProfile?.(profile) || [];
    } catch { return []; }
  }, [profile]);

  const patchItem = (i, patch) => setItems(list => list.map((it, j) => j === i ? { ...it, ...patch } : it));

  // cacheKey { file_hash, page }: halaman PDF ikut disimpan ke cache OCR bersama (lihat api/_lib/ai-partner/ocr-cache.js).
  const ocrImage = async (file, cacheKey = null) => {
    const compressed = await window.compressImage(file);
    const base64 = await window.fileToBase64(compressed);
    return aiCall('ocr', { foto_base64: base64, mime_type: compressed.type || 'image/jpeg', ...(cacheKey || {}) });
  };
  const scanPerRead = isTrial ? 3 : 100;

  // Halaman PDF yang sudah pernah dibaca AI (cache bersama) → { [n]: teks }. Tidak memakai jatah baca.
  // Cek cache tidak boleh menahan pembacaan: kalau lama (jaringan/HP lambat), lewati saja dan langsung baca halamannya.
  const withTimeout = (promise, ms, fallback) => Promise.race([promise, new Promise(r => setTimeout(() => r(fallback), ms))]);
  const cachedPdfPages = async (pdf, pageNums) => {
    const hash = pageNums.length ? await withTimeout(window.pdfFileHash(pdf), 25000, null) : null;
    if (!hash) return { hash: null, texts: {} };
    const d = await withTimeout(aiCall('ocr-cache', { file_hash: hash, pages: pageNums.slice(0, 400) }), 20000, null);
    return { hash, texts: d?.ok && d.texts ? d.texts : {} };
  };

  /* Baca halaman PDF hasil scan satu per satu, sebanyak sisa jatah baca saja.
     Kalau jatah habis atau satu halaman gagal, halaman yang sudah terbaca tetap dipakai dan sisanya dicatat
     sebagai "belum terbaca" (bisa dilanjutkan) — bukan membuang semuanya. */
  const ocrPdfPages = async (i, pdf, allPages) => {
    const maxScan = scanPerRead;
    patchItem(i, { note: t('Mengecek halaman yang sudah pernah dibaca…'), progress: null });
    const cache = await cachedPdfPages(pdf, allPages);
    const pageNums = allPages.filter(n => !(n in cache.texts));
    const fromCache = allPages.length - pageNums.length;
    const quota = pageNums.length ? await withTimeout(aiCall('ocr-quota', {}), 20000, { ok: false }) : { ok: true, remaining: Infinity };
    const remaining = quota?.ok && Number.isFinite(quota.remaining) ? quota.remaining : Infinity;
    const cap = Math.min(maxScan, remaining);
    const todo = pageNums.slice(0, cap);
    let pending = pageNums.slice(cap);
    let reason = '';
    let upgrade = false;
    if (pending.length) {
      if (quota?.scope === 'free_tokens' && remaining < Math.min(maxScan, pageNums.length)) {
        reason = remaining
          ? t('jatah akun yang memakai token gratis atau bonus tersisa {n} halaman scan. Saldo token dan jatah scan dihitung terpisah. Kalau sudah beli paket, pastikan pembeliannya tercatat di akun ini', { n: remaining })
          : t('jatah akun yang memakai token gratis atau bonus sudah habis. Saldo token dan jatah scan dihitung terpisah. Kalau sudah beli paket, pastikan pembeliannya tercatat di akun ini');
        upgrade = true;
      } else if (remaining < Math.min(maxScan, pageNums.length)) {
        reason = isTrial ? t('jatah baca halaman scan coba gratis hari ini habis')
          : quota.scope === 'monthly' ? t('jatah baca halaman scan di periode langgananmu habis')
          : t('jatah baca halaman scan hari ini habis, lanjutkan besok');
        upgrade = isTrial;
      } else {
        reason = isTrial
          ? t('sekali baca maksimal {n} halaman scan saat coba gratis', { n: maxScan })
          : t('sekali baca maksimal {n} halaman scan', { n: maxScan });
      }
    }
    // Perkiraan biaya sebelum membaca (model token): pengguna tahu berapa token yang akan terpakai dan bisa membatalkan.
    const perPage = Number(quota?.per_page) || 0;
    if (perPage && todo.length >= 5) {
      const st = await withTimeout(window.loadAiStatus?.({ force: true }) || Promise.resolve(null), 8000, null);
      const bal = typeof st?.tokens?.balance === 'number' ? st.tokens.balance : null;
      const est = todo.length * perPage;
      const msg = t('AI akan membaca {n} halaman scan, perkiraan ±{est} token (±{per} per halaman).', { n: todo.length, est: fmtNum(est), per: perPage })
        + (fromCache ? ' ' + t('{n} halaman sudah pernah dibaca dan tidak dihitung.', { n: fromCache }) : '')
        + (bal != null ? ' ' + t('Saldomu {n} token.', { n: fmtNum(bal) }) : '')
        + '\n\n' + t('Tips: pilih bab yang diujikan saja supaya lebih hemat.') + '\n\n' + t('Lanjutkan?');
      if (!window.confirm(msg)) {
        return { texts: { ...cache.texts }, pending: pageNums, reason: t('dibatalkan sebelum membaca'), upgrade: false, truncated: [], fromCache, blank: [] };
      }
    }
    const texts = { ...cache.texts };
    /* Beberapa halaman dibaca bersamaan (src/ocr-pool.js), bukan satu per satu: kira-kira OCR_CONCURRENCY kali lebih cepat.
       Halaman kosong (sampul belakang, gambar, pemisah bab) dilewati tanpa menghentikan yang lain; jatah habis atau gagal
       menghentikan halaman berikutnya, tetapi halaman yang sedang berjalan diselesaikan dan hasilnya disimpan. */
    const inflight = new Map();   // halaman → waktu mulai; yang tertua dipakai untuk hitungan detik di AiReadingHint
    let finished = 0;
    const show = () => patchItem(i, {
      note: todo.length > OCR_CONCURRENCY
        ? t('AI membaca halaman {pages} ({done} dari {total} selesai, {k} halaman sekaligus)…', { pages: pageRanges([...inflight.keys()]) || '…', done: finished, total: todo.length, k: OCR_CONCURRENCY })
        : t('AI membaca halaman {pages} ({done} dari {total} selesai)…', { pages: pageRanges([...inflight.keys()]) || '…', done: finished, total: todo.length }),
      progress: Math.max(0.03, finished / todo.length),
      aiSince: inflight.size ? Math.min(...inflight.values()) : null,
    });
    const r = await readPagesParallel({
      pages: todo,
      shouldCancel: () => cancelRef.current,
      onStart: (n) => { inflight.set(n, Date.now()); show(); },
      onFinish: (n) => { inflight.delete(n); finished++; show(); },
      readPage: async (n) => ocrImage(await window.renderPdfPage(pdf, n), cache.hash ? { file_hash: cache.hash, page: n } : null),
    });
    patchItem(i, { aiSince: null });
    Object.assign(texts, r.texts);
    if (r.cancelled) reason = t('dihentikan');
    if (r.failed) {
      reason = String(r.failed.error || t('gagal membaca halaman')).replace(/\.$/, '');
      upgrade = upgrade || !!r.failed.upgrade;
    }
    pending = [...r.pending, ...pending];
    // PDF talkhis Talqeeh: kop & kaki halaman bukan isi. Halaman yang cuma berisi kop dicatat terpisah.
    const kopOnly = [];
    for (const n of Object.keys(texts)) {
      const k = buangKopTalqeeh(texts[n]);
      if (!k.kop) continue;
      if (k.text) texts[n] = k.text;
      else { delete texts[n]; if (k.kosong) kopOnly.push(Number(n)); }
    }
    return { texts, pending, reason, upgrade, truncated: r.truncated, fromCache, blank: [...(r.blank || []), ...kopOnly], kopOnly };
  };

  // Halaman hasil baca lanjutan mengganti penanda di posisi asli.
  const continueFile = async (i) => {
    const item = items[i];
    if (!item?.pending) return;
    cancelRef.current = false;
    patchItem(i, { status: 'working', note: t('Melanjutkan…'), progress: null });
    const r = await ocrPdfPages(i, item.pending.pdf, item.pending.pages);
    const read = Object.keys(r.texts).map(Number).sort((a, b) => a - b);
    const resolved = [...read, ...(r.blank || [])];
    if (resolved.length) setContent(prev => resolved.reduce((text, n) => {
      const marker = `[[PDF ${n} | belum terbaca | ${item.pending.marker}]]`;
      const page = r.texts[n] ? `[[PDF ${n}${r.truncated.includes(n) ? ' | mungkin terpotong' : ''}]]\n${r.texts[n]}` : '';
      return text.replace(marker, () => page);
    }, prev));
    if (r.upgrade) setUpgradeMsg(r.reason);
    // Keterangan dihitung dari catatan awal file supaya tidak menumpuk tiap kali dilanjutkan.
    const baseNote = item.baseNote || item.note;
    const added = (item.addedPages || 0) + read.length;
    const truncated = [...(item.truncatedPages || []), ...r.truncated];
    const extra = [];
    if (added) extra.push(t('+{n} halaman dilanjutkan', { n: added }));
    if (truncated.length) extra.push(t('hal. {pages} mungkin terpotong', { pages: pageRanges(truncated) }));
    patchItem(i, {
      status: r.pending.length ? 'partial' : 'done', progress: null,
      baseNote, addedPages: added, truncatedPages: truncated,
      note: [baseNote, ...extra].join(' · '),
      pending: r.pending.length ? { ...item.pending, pages: r.pending, reason: r.reason } : null,
    });
  };

  /* Apakah PDF ini hasil scan? Dicek dari beberapa halaman yang tersebar (halaman awal sering sampul berteks).
     Kalau ya, kembalikan berapa halaman yang bisa dibaca AI sekarang: { cap, scope } dari sisa jatah baca. */
  const detectScan = async (pdf, numPages, force = false) => {
    const sample = [...new Set([0.15, 0.4, 0.65, 0.9].map(f => Math.min(numPages, Math.max(1, Math.round(f * numPages)))))];
    let noText = 0;
    if (!force) for (const n of sample) {
      const [p] = await window.readPdfRange(pdf, n, n);
      if (p.status === 'empty' || p.status === 'garbled') noText++;
    }
    if (!force && noText * 2 < sample.length) return null;
    const maxScan = scanPerRead;
    const [quota, cache] = await Promise.all([
      aiCall('ocr-quota', {}),
      cachedPdfPages(pdf, Array.from({ length: Math.min(numPages, 400) }, (_, k) => k + 1)),
    ]);
    const remaining = quota?.ok && Number.isFinite(quota.remaining) ? quota.remaining : maxScan;
    return {
      cap: Math.min(maxScan, remaining), perRead: maxScan, scope: quota?.scope || (isTrial ? 'trial' : 'daily'),
      cached: Object.keys(cache.texts).map(Number),
    };
  };

  /* Pecah per bab: baca teks tiap bab. Halaman scan TIDAK dibaca AI di sini (bisa puluhan halaman sekaligus dan
     menguras jatah baca) — jumlahnya dilaporkan; bab yang isinya scan bisa ditambahkan lewat "Satu materi". */
  const readChapters = async (pdf, split, i, numPages) => {
    const totalPages = split.reduce((n, c) => n + c.to - c.from + 1, 0);
    let done = 0;
    const chapters = [];
    let scanned = 0;
    for (const c of split) {
      if (cancelRef.current) throw new Error(t('Dihentikan'));
      const pages = await window.readPdfRange(pdf, c.from, c.to, () => {
        done++;
        if (done % 10 === 0 || done === totalPages) patchItem(i, { note: t('Membaca {n} bab… {done}/{total} halaman', { n: split.length, done, total: totalPages }), progress: done / totalPages });
      });
      scanned += pages.filter(p => p.status === 'empty' || p.status === 'garbled').length;
      const valid = pages.filter(p => p.status === 'ok' || p.status === 'fixed');
      const text = valid.length ? pages.map(p => valid.includes(p) ? `[[PDF ${p.n}]]\n${p.text}` : `[[PDF ${p.n} | belum terbaca]]`).join('\n\n') : '';
      chapters.push({ title: c.title.slice(0, 120), from: c.from, to: c.to, text });
    }
    const notes = [t('{n} bab dari {pages} halaman', { n: split.length, pages: numPages })];
    if (scanned) notes.push(t('{n} halaman scan dilewati', { n: scanned }));
    return { text: chapters.map(c => c.text).join('\n\n'), chapters, notes };
  };

  // Mengembalikan teks (atau { text, notes, pending } untuk PDF), atau melempar error dengan .upgrade bila butuh langganan.
  const processFile = async (item, i, fileCount = 1) => {
    const fail = (msg, upgrade) => { const e = new Error(msg); e.upgrade = upgrade; throw e; };
    const { file, kind } = item;

    if (kind === 'pdf') {
      const sizeMB = Math.round(file.size / 1024 / 1024);
      if (sizeMB > PDF_MAX_MB) {
        fail(`${t('PDF ini {size}MB, terlalu besar untuk dibuka (maks {max}MB).', { size: sizeMB, max: PDF_MAX_MB })} ${COMPRESS_TIP}`);
      }
      patchItem(i, { note: sizeMB > PDF_BIG_MB ? t('Membuka PDF {size}MB… (file besar, bisa agak lama — lain kali kompres dulu supaya lebih cepat)', { size: sizeMB }) : t('Membuka PDF…') });
      const pdf = await window.openPdf(file);
      const numPages = pdf.numPages;
      let from = 1, to = numPages, label = '';
      // PDF scan dibaca AI per halaman dan memakai jatah baca, jadi PDF scan yang lebih tebal dari sisa jatah
      // juga diminta memilih bagian (satu bab) — bukan dibaca dari halaman 1 sampai jatahnya habis di tengah.
      const scan = await detectScan(pdf, numPages, forceOcr);
      if (continuation?.from > numPages) fail(t('PDF ini hanya punya {n} halaman. Pilih PDF yang sesuai atau kembali ke materi.', { n: numPages }));
      if (continuation || numPages > PDF_ASK_PAGES || (scan && numPages - scan.cached.length > scan.cap)) {
        patchItem(i, { note: t('{n} halaman — pilih bagian yang mau dipelajari', { n: numPages }) });
        const outline = await window.readPdfOutline(pdf);
        // Pecah per bab: khusus pelanggan, PDF berdaftar isi, dan diunggah sendirian (hasilnya beberapa materi).
        // PDF scan tidak bisa dipecah (pecah per bab melewati halaman scan).
        const canSplit = !continuation && !scan && !isTrial && fileCount === 1 && outline.length >= 2;
        const choice = await askRange({ name: file.name, numPages, outline, canSplit, scan, next: continuation });
        if (!choice) fail(t('Dilewati, tidak ada halaman yang dipilih.'));
        if (choice.split) return readChapters(pdf, choice.split, i, numPages);
        ({ from, to, label } = choice);
      }
      const ranged = from > 1 || to < numPages;
      // forceOcr: lapisan teks PDF dilewati; semua halaman dibaca AI dari gambarnya.
      const pages = forceOcr
        ? Array.from({ length: to - from + 1 }, (_, k) => ({ n: from + k, status: 'garbled', text: '' }))
        : await window.readPdfRange(pdf, from, to,
          (k, total) => { if (k % 10 === 0 || k === total) patchItem(i, { note: t('Membaca teks PDF… {k}/{total} halaman', { k, total }), progress: k / total }); });
      patchItem(i, { progress: null });
      const texts = {};
      pages.forEach(p => { if (p.status === 'ok' || p.status === 'fixed') texts[p.n] = p.text; });
      const fixedCount = pages.filter(p => p.status === 'fixed').length;
      // Halaman tanpa teks (hasil scan) atau teks Arab yang rusak dibaca AI — juga di PDF campuran.
      const needOcr = pages.filter(p => p.status === 'empty' || p.status === 'garbled').map(p => p.n);
      const r = needOcr.length ? await ocrPdfPages(i, pdf, needOcr) : { texts: {}, pending: [], truncated: [] };
      Object.assign(texts, r.texts);
      if (r.kopOnly?.length > Object.keys(texts).length) {
        fail(t('Isi Arab di PDF talkhis ini tidak terbaca. Buka talkhisnya di Bank Talkhis lalu tekan "Pelajari di AI Partner", atau unduh ulang PDF-nya dari sana.'));
      }
      const marker = crypto.randomUUID();
      if (!Object.keys(texts).length && r.pending.length) fail(r.reason.charAt(0).toUpperCase() + r.reason.slice(1) + '.', r.upgrade);
      const text = pages.map(({ n }) => {
        if (texts[n]) return `[[PDF ${n}${r.truncated.includes(n) ? ' | mungkin terpotong' : ''}]]\n${texts[n]}`;
        return r.pending.includes(n) ? `[[PDF ${n} | belum terbaca | ${marker}]]` : '';
      }).filter(Boolean).join('\n\n');
      const notes = [];
      if (ranged) notes.push(t('hlm. {from}–{to} dari {n}', { from, to, n: numPages }));
      if (fixedCount) notes.push(t('teks Arab {n} halaman dirapikan', { n: fixedCount }));
      const ocrRead = Object.keys(r.texts).length - (r.fromCache || 0);
      if (ocrRead > 0) notes.push(t('{n} halaman scan dibaca AI', { n: ocrRead }));
      if (r.fromCache) notes.push(t('{n} halaman sudah pernah dibaca — tanpa memakai jatah', { n: r.fromCache }));
      if (r.truncated.length) notes.push(t('hal. {pages} mungkin terpotong — cek di langkah berikutnya', { pages: pageRanges(r.truncated) }));
      if (r.blank?.length) notes.push(t('hal. {pages} kosong atau tanpa teks, dilewati', { pages: pageRanges(r.blank) }));
      if (r.upgrade) setUpgradeMsg(r.reason);
      // Judul bawaan: nama bab yang dipilih dari daftar isi, atau nama file + rentang halaman.
      const base = file.name.replace(/\.[^.]+$/, '');
      const suggest = label || (ranged ? t('{base} (hlm. {from}–{to})', { base, from, to }) : '');
      return { text, notes, title: suggest, pdfRange: ranged ? { file, from: to + 1, size: to - from + 1, numPages, forceOcr } : null, pending: r.pending.length ? { pdf, pages: r.pending, reason: r.reason, marker } : null };
    }

    if (kind === 'docx') { patchItem(i, { note: t('Membaca dokumen Word…') }); return window.extractDocx(file); }
    if (kind === 'pptx') { patchItem(i, { note: t('Membaca slide…') }); return window.extractPptx(file); }
    if (kind === 'xlsx') { patchItem(i, { note: t('Membaca tabel…') }); return window.extractXlsx(file); }
    if (kind === 'txt')  { return file.text(); }

    if (kind === 'foto') {
      if (file.size > 15 * 1024 * 1024) fail(t('Foto terlalu besar (maks 15MB).'));
      patchItem(i, { note: t('AI membaca foto…'), aiSince: Date.now() });
      const d = await ocrImage(file);
      patchItem(i, { aiSince: null });
      if (!d.ok) fail(d.error || t('Gagal membaca foto'), d.upgrade);
      return d.teks;
    }

    if (kind === 'audio' || kind === 'video') {
      if (isTrial) fail(t('Transkrip audio & video khusus pelanggan AI Partner.'), true);
      const limitMB = kind === 'video' ? 200 : 100;
      if (file.size > limitMB * 1024 * 1024) fail(t('File terlalu besar (maks {n}MB). Potong atau kompres dulu.', { n: limitMB }));
      patchItem(i, { note: t('Menyiapkan audio…') });
      const media = await window.prepareMediaChunks(file);
      const parts = [];
      for (let c = 0; c < media.count; c++) {
        if (cancelRef.current) fail(t('Dibatalkan'));
        patchItem(i, { note: t('Mentranskrip menit {k} dari {n}…', { k: c + 1, n: media.count }), progress: c / media.count });
        const chunk = await media.getChunk(c);
        if (chunk.silent) continue;
        // Ujung potongan sebelumnya + judul membantu AI menyambung kalimat & mengenali istilah.
        const d = await aiCall('transcribe', {
          audio_base64: chunk.base64, dialect,
          title: title || file.name.replace(/\.[^.]+$/, ''),
          prev_tail: parts.length ? parts[parts.length - 1].slice(-300) : '',
        });
        if (!d.ok) fail(d.error || t('Gagal mentranskrip'), d.upgrade);
        if (d.teks) parts.push(d.teks);
      }
      if (!parts.length) fail(t('Tidak ada ucapan yang terdengar di rekaman ini.'));
      return parts.join('\n');
    }
    fail(t('Jenis file tidak didukung.'));
  };

  const startProcessing = async (files) => {
    setError('');
    setUpgradeMsg('');
    const list = await Promise.all(files.map(async (file) => {
      const { kind, error: err } = await window.resolveFileKind(file);
      if (!kind) return { file, kind: null, status: 'skipped', note: err };
      if (isTrial && PRO_ONLY_KINDS.includes(kind)) return { file, kind, status: 'skipped', note: t('Khusus pelanggan AI Partner') };
      return { file, kind, status: 'waiting', note: t('Menunggu') };
    }));
    const locked = isTrial ? list.find(x => x.status === 'skipped' && PRO_ONLY_KINDS.includes(x.kind)) : null;
    if (locked) {
      window.logFunnel?.('paywall', locked.kind);
      setUpgradeMsg(PRO_ONLY_NOTE[locked.kind]);
    }
    setItems(list);
    setStep('process');
    cancelRef.current = false;

    const results = [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].status === 'skipped') continue;
      if (cancelRef.current) break;
      patchItem(i, { status: 'working', note: t('Memproses…'), progress: null });
      try {
        const out = await processFile(list[i], i, list.filter(x => x.status !== 'skipped').length);
        const res = typeof out === 'string' || !out ? { text: out || '' } : out;
        const text = (res.text || '').trim();
        if (!text) throw new Error(t('Tidak ada teks yang bisa dibaca dari file ini.'));
        if (res.chapters) {
          // Hasil pecah per bab tidak digabung ke kotak teks: langsung ke langkah cek per bab.
          const note = [t('{n} bab terbaca', { n: res.chapters.filter(c => c.text.length >= 50).length }), ...(res.notes || [])].join(' · ');
          patchItem(i, { status: 'done', note, progress: null });
          setChapters(res.chapters.map(c => ({ ...c, keep: c.text.length >= 50 })));
          setSourceKinds(['pdf']);
          setStep('split');
          return;
        }
        results.push({ name: list[i].file.name, kind: list[i].kind, text, title: res.title || '', pdfRange: res.pdfRange });
        const note = [t('{n} karakter', { n: fmtNum(text.length) }), ...(res.notes || [])].join(' · ');
        patchItem(i, { status: res.pending ? 'partial' : 'done', note, progress: null, pending: res.pending || null });
      } catch (err) {
        patchItem(i, { status: 'error', note: err.message, progress: null });
        if (err.upgrade) setUpgradeMsg(err.message);
      }
    }

    if (results.length === 0) return;
    setPdfRange(results.length === 1 && !content ? results[0].pdfRange || null : null);
    const combined = results.length === 1
      ? results[0].text
      : results.map(r => `— ${r.name} —\n${r.text}`).join('\n\n');
    setContent(prev => prev ? `${prev}\n\n${combined}` : combined);
    if (!title) setTitle((results[0].title || results[0].name.replace(/\.[^.]+$/, '')).slice(0, 120));
    setSourceKinds(prev => [...new Set([...prev, ...results.map(r => r.kind)])]);
  };

  const sourceType = sourceKinds.length === 0 ? 'teks' : sourceKinds.length === 1 ? sourceKinds[0] : 'campuran';
  const processing = items.some(it => it.status === 'working' || it.status === 'waiting');
  const doneCount = items.filter(it => it.status === 'done' || it.status === 'partial').length;

  const handleFiles = async (fileList) => {
    const files = [...(fileList || [])];
    if (continuation && (files.length !== 1 || (await window.resolveFileKind(files[0])).kind !== 'pdf')) {
      if (files.length) setError(t('Pilih satu file PDF sumber untuk melanjutkan.'));
      return;
    }
    if (files.length) startProcessing(files);
  };

  useEffect(() => {
    if (!autoPdf.current) return;
    const file = autoPdf.current;
    autoPdf.current = null;
    startProcessing([file]);
  }, []);

  const handleSave = async () => {
    if (content.trim().length < 50) { setError(t('Materi terlalu pendek (minimal 50 karakter).')); return; }
    setSaving(true);
    setError('');
    const owner = window.getSession?.()?.code;
    const data = await aiCall('create', { title, maddah_id: maddahId || null, source_type: sourceType, content });
    if (!data.ok) {
      setSaving(false);
      if (data.upgrade) setUpgradeMsg(data.error);
      else setError(data.error || t('Gagal menyimpan'));
      return;
    }
    if (data.truncated) toast.push(t('Materi dipotong ke {n} karakter pertama.', { n: fmtNum(data.limit || MAX_CONTENT) }));
    if (sourceType === 'pdf' && pdfRange) {
      const file = pdfRange.from <= pdfRange.numPages ? pdfRange.file : null;
      await savePdfContinuation(owner, data.id, { ...pdfRange, file });
    }
    try { sessionStorage.setItem('talqeeh_new_set', String(data.id)); } catch {}
    navigate(`/ai-partner/${data.id}`);
  };

  const keptChapters = (chapters || []).filter(c => c.keep);
  const handleSaveBatch = async () => {
    const items = keptChapters.map(c => ({ title: c.title.trim() || t('Bab hlm. {from}–{to}', { from: c.from, to: c.to }), content: c.text }));
    if (items.length < 2) { setError(t('Pilih minimal 2 bab untuk disimpan.')); return; }
    setSaving(true);
    setError('');
    const data = await aiCall('create-batch', { items, maddah_id: maddahId || null, source_type: 'pdf' });
    setSaving(false);
    if (!data.ok) {
      if (data.upgrade) setUpgradeMsg(data.message || data.error);
      else setError(data.message || data.error || t('Gagal menyimpan'));
      return;
    }
    toast?.push(t('{n} materi dibuat, satu per bab.', { n: data.ids.length }) + (data.truncated?.length ? ' ' + t('{n} bab dipotong karena terlalu panjang.', { n: data.truncated.length }) : ''));
    if (onCreated) onCreated(data.ids); else navigate('/ai-partner');
  };
  const patchChapter = (k, patch) => setChapters(list => list.map((c, j) => (j === k ? { ...c, ...patch } : c)));

  const Header = ({ n, label }) => (
    <div className="flex items-center justify-between mb-5">
      <div className="flex items-center gap-3">
        {['pick', 'process', 'review'].map((s, i) => (
          <span key={s} className={`w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center ${i + 1 <= n ? 'bg-emerald-500 text-black' : 'bg-white/8 text-ink-soft'}`}>{i + 1}</span>
        ))}
        <h2 className="font-display text-lg md:text-xl font-semibold text-ink ml-1">{label}</h2>
      </div>
      <button onClick={() => { cancelRef.current = true; onCancel(); }} className="w-9 h-9 rounded-lg text-ink-muted hover:text-ink hover:bg-white/5 flex items-center justify-center">
        <Icon name="x" className="w-5 h-5"/>
      </button>
    </div>
  );

  if (upgradeMsg && step !== 'review' && !processing && doneCount === 0) {
    return (
      <div className="mb-8">
        <UpgradeCard title={t('Butuh langganan AI Partner')} message={upgradeMsg}/>
        <div className="text-center mt-3">
          <button onClick={() => { setUpgradeMsg(''); setStep('pick'); setItems([]); }} className="text-xs text-ink-muted hover:text-ink underline">{t('Kembali')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card-glass-strong p-5 md:p-7 mb-8">
      {step === 'pick' && (
        <>
          <Header n={1} label={continuation ? t('Lanjut halaman berikutnya') : t('Tambah materi')}/>
          {continuation && <p className="mb-4 text-sm text-ink-muted">{t('Pilih PDF sumber untuk melanjutkan. Halaman pilihanmu akan disimpan sebagai materi baru.')}</p>}
          <input ref={fileRef} type="file" multiple={!continuation} className="hidden" accept={continuation ? '.pdf,application/pdf' : window.ACCEPTED_FILE_TYPES}
            onChange={e => { const f = e.target.files; handleFiles(f); e.target.value = ''; }}/>
          <button
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
            className={`w-full rounded-2xl border-2 border-dashed px-6 py-10 md:py-14 text-center transition ${dragOver ? 'border-emerald-400 bg-emerald-500/8' : 'border-white/15 hover:border-emerald-500/40 hover:bg-white/3'}`}>
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-emerald-500/12 border border-emerald-500/25">
              <Icon name="upload" className="w-6 h-6 text-emerald-300"/>
            </div>
            <div className="font-display text-lg text-ink font-semibold mb-1">{t('Taruh file di sini, atau ketuk untuk memilih')}</div>
            <div className="text-sm text-ink-muted">{t('Bisa beberapa file sekaligus — misalnya semua foto diktat satu bab.')}</div>
          </button>
          <div className="flex flex-wrap gap-1.5 justify-center mt-4">
            {FORMAT_CHIPS.map(c => {
              const locked = isTrial && c.kinds.some(k => PRO_ONLY_KINDS.includes(k));
              return <Pill key={c.label} tone={locked ? 'gold' : 'default'}>{locked && <Icon name="crown" className="w-3 h-3"/>}{c.label}</Pill>;
            })}
          </div>
          <div className="text-center mt-5">
            <button onClick={() => setStep('review')} className="text-sm text-emerald-300 hover:text-emerald-200 underline underline-offset-2">
              {t('Atau tempel teks langsung')}
            </button>
          </div>
          <label className="mt-5 mx-auto max-w-md flex items-start gap-2.5 text-left cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3" data-force-ocr>
            <input type="checkbox" checked={forceOcr} onChange={e => setForceOcr(e.target.checked)} className="mt-0.5 accent-emerald-500"/>
            <span className="text-xs text-ink-muted leading-relaxed">
              <b className="text-ink">{t('Teks Arab dari PDF-mu sering berantakan?')}</b> {t('Centang ini supaya PDF dibaca AI dari gambar halamannya. Lebih akurat untuk PDF yang hurufnya acak, tapi lebih lambat dan memakai jatah baca halaman scan serta token.')}
            </span>
          </label>
          {!isTrial && (
            <div className="mt-5 flex items-center justify-center gap-2 flex-wrap">
              <span className="text-xs text-ink-muted">{t('Bahasa rekaman kuliah:')}</span>
              {DIALECTS.map(d => (
                <button key={d.id} onClick={() => chooseDialect(d.id)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition ${dialect === d.id ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>
                  {d.label}
                </button>
              ))}
            </div>
          )}
          <p className="text-[11px] text-ink-soft text-center mt-4 leading-relaxed">
            {t('Dokumen dibaca di perangkatmu; foto & rekaman dikirim ke AI untuk dibaca. File aslinya tidak disimpan.')}
            {!isTrial && ' ' + t('Rekaman maks {n} menit per file.', { n: window.MAX_MEDIA_MINUTES || 30 })}
          </p>
        </>
      )}

      {step === 'process' && (
        <>
          <Header n={2} label={rangeAsk ? t('Pilih halaman') : processing ? t('Membaca materi…') : doneCount ? t('Selesai dibaca') : t('Belum ada file yang terbaca')}/>
          {rangeAsk && <PdfRangePicker key={rangeAsk.name} info={rangeAsk} onPick={rangeAsk.resolve} onSkip={() => rangeAsk.resolve(null)}/>}
          <div className="rounded-xl bg-white/3 border border-white/8 px-4 mb-5">
            {items.map((it, i) => <FileRow key={i} item={it} busy={processing} onContinue={it.pending ? () => continueFile(i) : null}/>)}
          </div>
          {upgradeMsg && <div className="mb-4"><UpgradeCard compact title={t('Batas akses pemrosesan file')} message={upgradeMsg}/></div>}
          <div className="flex justify-end gap-2 flex-wrap">
            {processing ? (
              <button onClick={() => { cancelRef.current = true; rangeAsk?.resolve(null); }} className="btn btn-ghost text-sm px-4 py-2">{t('Hentikan')}</button>
            ) : (
              <>
                <button onClick={() => setStep('pick')} className="btn btn-ghost text-sm px-4 py-2">{t('Tambah file lain')}</button>
                <button onClick={() => setStep('review')} disabled={!content.trim()} className="btn btn-primary text-sm px-5 py-2 disabled:opacity-40 disabled:cursor-not-allowed">
                  {t('Lanjut cek hasil')} <Icon name="arrowRight" className="w-4 h-4"/>
                </button>
              </>
            )}
          </div>
        </>
      )}

      {step === 'split' && chapters && (
        <>
          <Header n={3} label={t('Cek bab & simpan')}/>
          <p className="text-xs text-ink-muted mb-3 leading-relaxed">
            {t('Tiap bab jadi materi sendiri dengan ringkasan, kuis, dan flashcard masing-masing. Ubah judul bila perlu, atau hapus centang bab yang tidak mau disimpan.')}
          </p>
          <select value={maddahId} onChange={e => setMaddahId(e.target.value)} className={`${aiInputClass} mb-3`}>
            <option value="">{t('Maddah untuk semua bab (opsional)')}</option>
            {maddahOptions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <div className="rounded-xl border border-white/8 divide-y divide-white/6 mb-3">
            {chapters.map((c, k) => {
              const empty = c.text.length < 50;
              return (
                <div key={k} className={`flex items-start gap-3 p-3 ${c.keep ? '' : 'opacity-50'}`}>
                  <input type="checkbox" checked={c.keep} disabled={empty} onChange={() => patchChapter(k, { keep: !c.keep })}
                    aria-label={t('Simpan {title}', { title: c.title })} className="h-4 w-4 mt-3 accent-emerald-500 flex-shrink-0"/>
                  <div className="flex-1 min-w-0">
                    <input value={c.title} onChange={e => patchChapter(k, { title: e.target.value })} maxLength={120} dir="auto"
                      aria-label={t('Judul bab {n}', { n: k + 1 })} className={aiInputClass} style={{ fontSize: 16 }}/>
                    <div className={`text-[11px] mt-1 ${empty ? 'text-amber-300' : 'text-ink-soft'}`}>
                      {t('hlm. {from}–{to}', { from: c.from, to: c.to })} · {empty ? t('tidak ada teks terbaca (halaman scan?) — tambahkan lewat "Satu materi"') : t('{n} karakter', { n: fmtNum(c.text.length) })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {error && <div className="text-sm text-rose-400 mt-2">{error}</div>}
          {upgradeMsg && <div className="mt-3"><UpgradeCard compact title={t('Butuh langganan AI Partner')} message={upgradeMsg}/></div>}
          <div className="flex justify-between items-center gap-2 mt-4 flex-wrap">
            <span className="text-xs text-ink-soft">{t('{n} materi · memakai 1 kuota tambah materi', { n: keptChapters.length })}</span>
            <button onClick={handleSaveBatch} disabled={saving || keptChapters.length < 2} className="btn btn-primary text-sm px-6 py-2.5 disabled:opacity-50">
              {saving ? t('Menyimpan…') : t('Simpan {n} materi', { n: keptChapters.length })}
            </button>
          </div>
        </>
      )}

      {step === 'review' && (
        <>
          <Header n={3} label={t('Cek & simpan')}/>
          {draft && <p className="mb-3 text-sm text-ink-muted" data-draft-talkhis>{t('Teks babnya sudah terisi dari Bank Talkhis. Tinggal simpan.')}</p>}
          {pdfRange?.from <= pdfRange?.numPages && <p className="mb-3 text-sm text-ink-muted">{t('PDF sumber disimpan di browser ini supaya kamu bisa lanjut dari halaman {n}.', { n: pdfRange.from })}</p>}
          <div className="grid md:grid-cols-2 gap-3 mb-3">
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder={t('Judul materi (misal: Bab Thaharah)')}
              className={aiInputClass} maxLength={120}/>
            <select value={maddahId} onChange={e => setMaddahId(e.target.value)} className={aiInputClass}>
              <option value="">{t('Maddah (opsional)')}</option>
              {maddahOptions.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <textarea value={content} onChange={e => setContent(e.target.value)} rows={12}
            placeholder={t('Tempel isi materi, diktat, atau talkhisan di sini…')}
            className={`${aiInputClass} leading-relaxed`} dir="auto"
            style={{ fontFamily: 'inherit', fontSize: 15 }}/>
          <div className="flex items-center justify-between gap-3 mt-1 flex-wrap">
            <div className={`text-[11px] ${content.length > MAX_CONTENT ? 'text-amber-400' : 'text-ink-soft'}`}>
              {t('{n} / {max} karakter', { n: fmtNum(content.length), max: fmtNum(MAX_CONTENT) })}
              {content.length > MAX_CONTENT && ' — ' + t('kelebihannya akan dipotong')}
            </div>
            <div className="text-[11px] text-ink-soft">{t('Rapikan dulu bagian yang salah baca supaya hasil AI lebih akurat.')}</div>
          </div>
          {isTrial && (
            <div className="mt-4 text-xs text-gold-300 bg-gold-500/8 border border-gold-500/20 rounded-xl px-4 py-3">
              {t('Ini jatah coba gratismu: 1 materi. Pastikan isinya sudah benar sebelum disimpan.')}
            </div>
          )}
          {error && <div className="text-sm text-rose-400 mt-3">{error}</div>}
          {upgradeMsg && <div className="mt-4"><UpgradeCard compact title={t('Jatah coba gratis habis')} message={upgradeMsg}/></div>}
          <div className="flex justify-between gap-2 mt-5 flex-wrap">
            <button onClick={() => setStep('pick')} className="btn btn-ghost text-sm px-4 py-2">
              <Icon name="upload" className="w-4 h-4"/> {t('Tambah dari file')}
            </button>
            <button onClick={handleSave} disabled={saving || !content.trim()} className="btn btn-primary text-sm px-6 py-2.5">
              {saving ? t('Menyimpan…') : t('Simpan & mulai belajar')}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

window.CreateWizard = CreateWizard;
