import React, { useState, useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { renderAiHtml, aiTextForCopy } from './AiRichText.jsx';
import { talkhisHtml, talkhisDocHtml } from '../talkhis-doc.js';
import { modelPengguna } from '../talkhis-cetak.js';
import { splitSections } from '../kanvas-doc.js';
import { t, uiLang } from '../i18n.js';

/* ════════════════════════════════════════════════════════════════
   KANVAS — hasil AI dibuka sebagai dokumen yang nyaman dibaca, seperti Notion.
   window.openKanvas({ key, title, md, kind: 'ai'|'talkhis', rtl, setId, onAsk, tags })
   Tahap 1 (baca): daftar isi, bagian bisa dilipat, tandai "sudah dipahami", ukuran huruf.
   Tahap 2 (olah): tanda warna, catatan per bagian (ketik "/" untuk jenis blok), sembunyikan bagian.
   Tahap 3 (aksi): blok teks Arab → terjemah, i'rab, dengar, flashcard; ekspor PDF berisi catatan.
   Beban server: membaca tidak memanggil server sama sekali. Coretan pengguna (tanpa salinan isi AI) disimpan sebagai satu catatan Kurasah
   (tabel user_notes yang sudah ada, lewat window.saveNotes) hanya setelah ada perubahan, dikumpulkan tiap 2,5 detik.
   Terjemah/i'rab memakai aksi 'analyze' yang sudah ada (token & kuota seperti biasa, hasil di-cache server per kalimat).
   ════════════════════════════════════════════════════════════════ */

const ARABIC = /[؀-ۿ]/;
const isArabic = (s) => { const str = String(s || '').replace(/\s/g, ''); if (!str) return false; const ar = (str.match(/[؀-ۿ]/g) || []).length; return ar / str.length >= 0.5; };
const FONT_KEY = 'talqeeh_kanvas_font';
const TIP_KEY = 'talqeeh_kanvas_tip';
const SAVE_DELAY = 2500;
const NOTE_TYPES = [
  { id: 'note', label: 'Catatan', hint: 'Penjelasan dengan bahasamu sendiri', border: '#3ecf8e', icon: 'feather' },
  { id: 'hafal', label: 'Poin hafalan', hint: 'Yang wajib dihafal untuk imtihan', border: '#d4a84b', icon: 'star' },
  { id: 'tanya', label: 'Pertanyaan', hint: 'Yang masih belum jelas', border: '#60a5fa', icon: 'messageSquare' },
];
const typeOf = (id) => NOTE_TYPES.find(nt => nt.id === id) || NOTE_TYPES[0];
const COLORS = [
  { id: 'kuning', label: 'Kuning', bg: 'rgba(250, 204, 21, 0.38)' },
  { id: 'hijau', label: 'Hijau', bg: 'rgba(62, 207, 142, 0.35)' },
  { id: 'merah', label: 'Merah muda', bg: 'rgba(244, 114, 182, 0.35)' },
];
const EMPTY = { v: 1, done: {}, hidden: {}, notes: {}, marks: [] };
const uid = () => Math.random().toString(36).slice(2, 9);
const hashKey = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const escapeHtml = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const sectionHtml = (md, kind, rtl) => kind === 'talkhis'
  ? `<div class="tk-body" dir="rtl">${talkhisHtml(md)}</div>`
  : `<div class="ai-rich ai-rich-md ${rtl ? 'ai-rich-rtl' : ''}" dir="${rtl ? 'rtl' : 'ltr'}">${renderAiHtml(aiTextForCopy(md))}</div>`;

/* Tanda warna: cari teks yang ditandai di dalam bagian (boleh melintasi beberapa elemen) lalu bungkus dengan <mark>. */
const applyMark = (root, mark) => {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n; let full = '';
  while ((n = walker.nextNode())) { nodes.push({ node: n, start: full.length }); full += n.nodeValue; }
  const norm = (s) => s.replace(/\s+/g, ' ');
  let idx = full.indexOf(mark.text);
  let len = mark.text.length;
  if (idx < 0) {
    // Spasi/baris baru di DOM bisa berbeda dengan teks yang disalin: cocokkan dengan spasi dinormalkan.
    const map = []; let flat = '';
    for (let i = 0; i < full.length; i++) { if (/\s/.test(full[i]) && /\s$/.test(flat)) continue; map.push(i); flat += /\s/.test(full[i]) ? ' ' : full[i]; }
    const at = flat.indexOf(norm(mark.text));
    if (at < 0) return false;
    idx = map[at]; len = map[at + norm(mark.text).length - 1] - idx + 1;
  }
  const end = idx + len;
  const bg = (COLORS.find(c => c.id === mark.color) || COLORS[0]).bg;
  nodes.filter(x => x.start < end && x.start + x.node.nodeValue.length > idx).forEach(({ node, start }) => {
    const a = Math.max(0, idx - start), b = Math.min(node.nodeValue.length, end - start);
    if (b <= a || !node.nodeValue.slice(a, b).trim()) return;
    let target = node;
    if (a > 0) target = target.splitText(a);
    if (b - a < target.nodeValue.length) target.splitText(b - a);
    const el = document.createElement('mark');
    el.className = 'kv-mark';
    el.dataset.markId = mark.id;
    el.style.background = bg;
    target.parentNode.insertBefore(el, target);
    el.appendChild(target);
  });
  return true;
};

const readNote = (id) => {
  try { const list = window.loadNotes?.() || JSON.parse(localStorage.getItem('madad_notes') || '[]'); return list.find(x => x.id === id) || null; } catch { return null; }
};
const isEmptyState = (s) => !s.marks.length && !Object.keys(s.done).length && !Object.keys(s.hidden).length && !Object.values(s.notes).some(a => a?.length);

/* Isi catatan Kurasah: hanya coretan pengguna (tanda warna & catatan) per judul. Isi hasil AI tidak disalin, karena sudah
   tersimpan di materinya; ini menjaga ukuran baris user_notes tetap kecil (hemat Supabase). */
const composeBody = (sections, st, title) => {
  const parts = [`> Coretanmu di Kanvas: ${title}. Buka lagi dari AI Partner untuk melihatnya di tempatnya.`];
  sections.forEach(s => {
    const marks = st.marks.filter(m => m.sec === s.key);
    const notes = st.notes[s.key] || [];
    if (!marks.length && !notes.length) return;
    parts.push(`### ${s.label}${st.done[s.key] ? ' ✓' : ''}`);
    marks.forEach(m => parts.push(`- 🖍 «${m.text}»`));
    notes.forEach(n => parts.push(`- ${n.type === 'hafal' ? '⭐ Poin hafalan' : n.type === 'tanya' ? '❓ Pertanyaan' : '📝 Catatan'}: ${n.quote ? `«${n.quote}» ` : ''}${n.text.replace(/\n+/g, ' ')}`));
  });
  return parts.join('\n\n');
};
const useSaver = (opts, sections) => {
  const noteId = `kanvas_${hashKey(opts.key)}`;
  const [st, setSt] = useState(() => {
    const n = readNote(noteId);
    const k = n?.source?.kanvas;
    return k ? { ...EMPTY, ...k, notes: k.notes || {}, marks: k.marks || [], done: k.done || {}, hidden: k.hidden || {} } : EMPTY;
  });
  const [status, setStatus] = useState('idle');
  const dirty = useRef(false);
  const timer = useRef(null);
  const latest = useRef(st);
  latest.current = st;
  const flush = () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const s = latest.current;
    const existing = readNote(noteId);
    if (isEmptyState(s) && !existing) { setStatus('idle'); return; }
    try {
      const list = (window.loadNotes?.() || JSON.parse(localStorage.getItem('madad_notes') || '[]')).filter(x => x.id !== noteId);
      const now = new Date().toISOString();
      const note = {
        id: noteId, title: `Kanvas — ${opts.title}`, body: composeBody(sections, s, opts.title),
        tags: ['kanvas', ...(opts.tags || [])],
        source: { type: 'kanvas', label: 'Kanvas', key: opts.key, ...(opts.setId ? { setId: opts.setId } : {}), kanvas: s },
        createdAt: existing?.createdAt || now, updatedAt: now,
      };
      window.saveNotes?.([note, ...list], noteId);
      setStatus('saved');
    } catch { setStatus('error'); }
  };
  const update = (fn) => {
    setSt(prev => { const next = fn(prev); latest.current = next; return next; });
    dirty.current = true;
    setStatus('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
  };
  useEffect(() => () => flush(), []);
  return { st, update, status, flush };
};

/* Pilihan teks di dalam dokumen → bagian asalnya dan teksnya. */
const useSelectionIn = (rootRef) => {
  const [sel, setSel] = useState(null);
  useEffect(() => {
    let timer = null;
    const onChange = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const s = window.getSelection?.();
        const text = s && !s.isCollapsed ? s.toString().replace(/\s+/g, ' ').trim() : '';
        if (!text || !rootRef.current) { setSel(null); return; }
        const node = s.anchorNode?.nodeType === 3 ? s.anchorNode.parentElement : s.anchorNode;
        const sec = node?.closest?.('[data-kv-body]');
        if (!sec || !rootRef.current.contains(sec)) { setSel(null); return; }
        setSel({ text: text.slice(0, 600), sec: sec.getAttribute('data-kv-body') });
      }, 180);
    };
    document.addEventListener('selectionchange', onChange);
    return () => { clearTimeout(timer); document.removeEventListener('selectionchange', onChange); };
  }, []);
  return [sel, () => { window.getSelection?.()?.removeAllRanges(); setSel(null); }];
};

const SectionBody = ({ html, marks, secKey, fontScale, onMarkTap }) => {
  const ref = useRef(null);
  const sig = marks.map(m => `${m.id}:${m.color}`).join('|');
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = html;
    marks.forEach(m => applyMark(el, m));
  }, [html, sig]);
  return (
    <div ref={ref} data-kv-body={secKey} style={{ fontSize: `${fontScale}em` }}
      onClick={(e) => { const m = e.target.closest?.('mark.kv-mark'); if (m && !window.getSelection?.()?.toString()) onMarkTap(m.dataset.markId); }}/>
  );
};

const NoteCard = ({ n, onSave, onDelete, onAsk }) => {
  const [edit, setEdit] = useState(!n.text);
  const [val, setVal] = useState(n.text);
  const tp = typeOf(n.type);
  if (edit) return <NoteComposer initial={n} onCancel={() => (n.text ? setEdit(false) : onDelete())} onSave={(x) => { onSave(x); setEdit(false); }}/>;
  return (
    <div className="group rounded-xl bg-white/[0.04] pl-3 pr-2 py-2.5 text-sm" style={{ borderLeft: `3px solid ${tp.border}` }} dir="ltr">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-semibold mb-0.5" style={{ color: tp.border }}>{t(tp.label)}</div>
          {n.quote && <div className="text-xs text-ink-muted mb-1 line-clamp-2">«<bdi>{n.quote}</bdi>»</div>}
          <div className="text-ink whitespace-pre-wrap leading-relaxed text-left"><bdi>{val}</bdi></div>
          {n.type === 'tanya' && onAsk && (
            <button onClick={() => onAsk(`${n.quote ? `Tentang «${n.quote}»: ` : ''}${n.text}`)} className="mt-2 text-xs text-sky-300 hover:text-sky-200 underline underline-offset-2">{t('Tanyakan ke tutor')}</button>
          )}
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <button onClick={() => { setVal(n.text); setEdit(true); }} aria-label={t('Ubah catatan')}className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-ink-soft hover:text-ink"><Icon name="pen" className="w-3.5 h-3.5"/></button>
          <button onClick={onDelete} aria-label={t('Hapus catatan')}className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-ink-soft hover:text-rose-300"><Icon name="trash" className="w-3.5 h-3.5"/></button>
        </div>
      </div>
    </div>
  );
};

/* Kotak tulis catatan. Ketik "/" di awal untuk memilih jenis blok, seperti Notion. */
const NoteComposer = ({ initial, onSave, onCancel }) => {
  const [type, setType] = useState(initial?.type || 'note');
  const [text, setText] = useState(initial?.text || '');
  const [slash, setSlash] = useState(false);
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const pick = (id) => { setType(id); setSlash(false); setText(prev => prev.replace(/^\/\S*\s?/, '')); ref.current?.focus(); };
  const save = () => { const v = text.trim(); if (!v) { onCancel(); return; } onSave({ ...(initial || {}), type, text: v }); };
  const tp = typeOf(type);
  return (
    <div className="rounded-xl bg-white/[0.05] p-3 relative" style={{ borderLeft: `3px solid ${tp.border}` }} dir="ltr" data-kv-composer>
      {initial?.quote && <div className="text-xs text-ink-muted mb-2 line-clamp-2">«<bdi>{initial.quote}</bdi>»</div>}
      <div className="flex flex-wrap gap-1.5 mb-2" role="radiogroup" aria-label={t('Jenis catatan')}>
        {NOTE_TYPES.map(x => (
          <button key={x.id} role="radio" aria-checked={type === x.id} onClick={() => pick(x.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors ${type === x.id ? 'text-ink font-semibold' : 'border-white/10 text-ink-muted hover:text-ink'}`}
            style={type === x.id ? { borderColor: x.border, background: 'rgba(255,255,255,0.06)' } : undefined}>{t(x.label)}</button>
        ))}
      </div>
      <label className="sr-only" htmlFor="kv-note-input">{t('Isi catatan')}</label>
      <textarea id="kv-note-input" ref={ref} value={text} rows={3} dir="auto"
        onChange={e => { const v = e.target.value; setText(v); setSlash(/^\/\S*$/.test(v)); }}
        onKeyDown={e => {
          if (e.key === 'Escape') { e.preventDefault(); slash ? setSlash(false) : onCancel(); }
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
        }}
        placeholder={`${t(tp.hint)}… ${t('(ketik / untuk ganti jenis)')}`}
        className="w-full rounded-lg bg-black/25 border border-white/10 px-3 py-2 text-sm text-ink leading-relaxed focus:outline-none focus:border-emerald-400/50 resize-y"/>
      {slash && (
        <div className="absolute left-3 right-3 z-10 rounded-xl border border-white/10 shadow-2xl p-1 mt-1" style={{ background: 'var(--bg-2, #171717)' }} role="listbox" aria-label={t('Pilih jenis blok')}>
          {NOTE_TYPES.filter(x => t(x.label).toLowerCase().includes(text.slice(1).toLowerCase())).map(x => (
            <button key={x.id} role="option" aria-selected={false} onClick={() => pick(x.id)} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-ink rounded-lg hover:bg-white/5 text-left">
              <span className="w-1 h-6 rounded-full" style={{ background: x.border }}/><span className="flex-1"><b className="font-semibold">{t(x.label)}</b><span className="block text-[11px] text-ink-muted">{t(x.hint)}</span></span>
            </button>
          ))}
        </div>
      )}
      <div className="flex justify-end gap-2 mt-2">
        <button onClick={onCancel} className="btn btn-ghost text-xs px-3 py-2">{t('Batal')}</button>
        <button onClick={save} className="btn btn-primary text-xs px-4 py-2">{t('Simpan')}</button>
      </div>
    </div>
  );
};

/* Panel hasil terjemah / i'rab dari teks yang diblok. */
const AnalyzePanel = ({ job, onClose, onNote, onCard }) => {
  const d = job.data;
  const translation = job.mode === 'terjemah' ? (typeof d === 'string' ? d : d?.terjemah || d?.text || '') : (d?.terjemah_bebas || '');
  return (
    <div className="fixed inset-x-0 bottom-0 z-[162] flex justify-center p-3" role="dialog" aria-label={job.mode === 'irab' ? t("Hasil i'rab") : t('Hasil terjemah')}>
      <div className="w-full max-w-2xl max-h-[65vh] overflow-y-auto rounded-2xl border border-white/10 shadow-2xl p-4" style={{ background: 'var(--bg-2, #171717)' }}>
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="font-semibold text-ink text-sm">{job.mode === 'irab' ? t("I'rab & terjemah") : t('Terjemah')}</div>
          <button onClick={onClose} aria-label={t('Tutup')}className="w-9 h-9 rounded-lg hover:bg-white/5 flex items-center justify-center"><Icon name="x" className="w-4 h-4 text-ink-muted"/></button>
        </div>
        <div className="text-[17px] text-ink leading-loose mb-2" dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", Amiri, serif' }}>{job.text}</div>
        {job.loading && <div className="text-sm text-ink-muted py-3 flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/20 border-t-emerald-300 rounded-full animate-spin"/> {t('AI sedang menganalisis…')}</div>}
        {job.error && <div className="text-sm text-rose-300 py-2" role="alert">{job.error}</div>}
        {!job.loading && !job.error && (
          <>
            {job.mode === 'irab' && d?.terjemah_harfiyah && <p className="text-sm text-ink-muted mb-1"><b className="text-ink">{t('Harfiyah:')}</b> {d.terjemah_harfiyah}</p>}
            {translation && <p className="text-sm text-ink leading-relaxed mb-2"><b>{t('Terjemah:')}</b> {translation}</p>}
            {job.mode === 'irab' && Array.isArray(d?.irab) && (
              <div className="space-y-1.5 mt-2">
                {d.irab.map((w, i) => (
                  <div key={i} className="rounded-lg bg-white/[0.04] px-3 py-2 text-sm">
                    <span className="text-[17px] text-gold-300 ml-2" dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", Amiri, serif' }}>{w.kata}</span>
                    <span className="text-ink" dir="rtl"> {w.irab}</span>
                    {w.penjelasan && <span className="block text-xs text-ink-muted mt-0.5">{w.penjelasan}</span>}
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-3">
              {translation && <button onClick={() => onNote(translation)} className="btn btn-ghost text-xs px-3 py-2"><Icon name="feather" className="w-3.5 h-3.5"/> {t('Jadikan catatan')}</button>}
              {onCard && <button onClick={() => onCard(translation)} className="btn btn-ghost text-xs px-3 py-2"><Icon name="layers" className="w-3.5 h-3.5"/> {t('Jadikan flashcard')}</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const CardForm = ({ q, a, onClose, onSave }) => {
  const [front, setFront] = useState(q);
  const [back, setBack] = useState(a || '');
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-[163] flex items-end sm:items-center justify-center p-3" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={onClose} role="dialog" aria-label={t('Buat flashcard')}>
      <div className="w-full max-w-md rounded-2xl border border-white/10 p-4" style={{ background: 'var(--bg-2, #171717)' }} onClick={e => e.stopPropagation()}>
        <div className="font-semibold text-ink mb-3">{t('Jadikan flashcard')}</div>
        <label className="text-xs text-ink-muted" htmlFor="kv-card-q">{t('Depan (pertanyaan)')}</label>
        <textarea id="kv-card-q" value={front} onChange={e => setFront(e.target.value)} rows={2} dir="auto" className="w-full mt-1 mb-3 rounded-lg bg-black/25 border border-white/10 px-3 py-2 text-sm text-ink"/>
        <label className="text-xs text-ink-muted" htmlFor="kv-card-a">{t('Belakang (jawaban)')}</label>
        <textarea id="kv-card-a" value={back} onChange={e => setBack(e.target.value)} rows={2} dir="auto" placeholder={t('Arti atau penjelasan singkat')}className="w-full mt-1 rounded-lg bg-black/25 border border-white/10 px-3 py-2 text-sm text-ink"/>
        <div className="flex justify-end gap-2 mt-3">
          <button onClick={onClose} className="btn btn-ghost text-xs px-3 py-2">{t('Batal')}</button>
          <button disabled={busy || !front.trim() || !back.trim()} onClick={async () => { setBusy(true); await onSave(front.trim(), back.trim()); setBusy(false); }} className="btn btn-primary text-xs px-4 py-2 disabled:opacity-50">{busy ? t('Menyimpan…') : t('Simpan ke Flashcard')}</button>
        </div>
      </div>
    </div>
  );
};

/* PDF: dibuat di browser (jendela cetak), tanpa server. Talkhis memakai tata letak PDF talkhis yang sudah ada. */
const exportPdf = (opts, sections, st, fontScale) => {
  const w = window.open('', '_blank');
  if (!w) { alert(t('Jendela PDF diblokir browser. Izinkan pop-up untuk Talqeeh lalu coba lagi.')); return; }
  const visible = sections.filter(s => !st.hidden[s.key]);
  if (opts.kind === 'talkhis') {
    const md = visible.map(s => {
      const notes = (st.notes[s.key] || []).map(n => `${n.type === 'hafal' ? '⭐' : n.type === 'tanya' ? '❓' : '📝'} ${n.text.replace(/\n+/g, ' ')}`);
      return [s.md.trim(), ...notes].join('\n\n');
    }).join('\n\n');
    w.document.write(talkhisDocHtml(opts.title, md, modelPengguna(opts.title, md, { asal: window.location.origin }), true));
    w.document.close();
    return;
  }
  const tmp = document.createElement('div');
  const body = visible.map(s => {
    tmp.innerHTML = renderAiHtml(aiTextForCopy(s.md));
    st.marks.filter(m => m.sec === s.key).forEach(m => applyMark(tmp, m));
    const notes = (st.notes[s.key] || []).map(n => `<div class="note note-${n.type}"><b>${escapeHtml(t(typeOf(n.type).label))}</b>${n.quote ? `<div class="q">«${escapeHtml(n.quote)}»</div>` : ''}<div>${escapeHtml(n.text).replace(/\n/g, '<br>')}</div></div>`).join('');
    return `<section>${tmp.innerHTML}${notes}</section>`;
  }).join('');
  const css = `@page{size:A4;margin:16mm 15mm 18mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#111;font-size:${Math.round(15 * fontScale)}px;line-height:1.75;margin:0}
h1.doc{font-size:26px;margin:0 0 4px;color:#0f5f46}.sub{color:#666;font-size:12px;margin-bottom:18px}
h1,h2,h3,h4{line-height:1.35;color:#0f5f46;page-break-after:avoid}h2{font-size:20px;margin:22px 0 8px}h3{font-size:17px;margin:18px 0 6px}
.ai-ar,[dir=rtl]{font-family:"Noto Naskh Arabic",Amiri,serif;font-size:1.2em;line-height:2;text-align:right}
table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border:1px solid #ccc;padding:5px 8px;text-align:left}
blockquote{border-left:3px solid #2e9e6b;margin:10px 0;padding:4px 12px;color:#333}mark{border-radius:2px;padding:0 1px}
.note{border-left:3px solid #2e9e6b;background:#f3faf6;padding:8px 12px;margin:10px 0;font-size:.92em;page-break-inside:avoid}
.note-hafal{border-color:#c9962b;background:#fdf7e8}.note-tanya{border-color:#3b74c4;background:#eef4fb}.note .q{color:#555;font-size:.9em}
.ai-tr{display:block;font-family:system-ui,sans-serif;font-size:.8em;color:#555;text-align:left;direction:ltr}`;
  w.document.write(`<!doctype html><html lang="${uiLang()}"><head><meta charset="utf-8"><title>${escapeHtml(opts.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&display=swap" rel="stylesheet">
<style>${css}</style></head><body><h1 class="doc">${escapeHtml(opts.title)}</h1><div class="sub">Talqeeh · ${escapeHtml(t('dokumen Kanvas beserta tanda & catatanmu'))}</div>${body}
<script>window.onload=function(){setTimeout(function(){window.print()},600)}<\/script></body></html>`);
  w.document.close();
};

function Kanvas({ opts, onClose }) {
  const sections = useMemo(() => splitSections(opts.md), [opts.md]);
  const { st, update, status, flush } = useSaver(opts, sections);
  const html = useMemo(() => Object.fromEntries(sections.map(s => [s.key, sectionHtml(s.md, opts.kind, opts.rtl)])), [sections, opts.kind, opts.rtl]);
  const [folded, setFolded] = useState({});
  const [composer, setComposer] = useState(null);   // { sec, quote? }
  const [tocOpen, setTocOpen] = useState(false);
  const [fontScale, setFontScale] = useState(() => { const v = Number(localStorage.getItem(FONT_KEY)); return v >= 0.85 && v <= 1.4 ? v : 1; });
  const [tip, setTip] = useState(() => !localStorage.getItem(TIP_KEY));
  const [markTap, setMarkTap] = useState(null);
  const [job, setJob] = useState(null);             // terjemah / i'rab
  const [card, setCard] = useState(null);           // { q, a }
  const [toast, setToast] = useState('');
  const [menu, setMenu] = useState(null);           // kunci bagian yang menu-nya terbuka
  const rootRef = useRef(null);
  const scrollRef = useRef(null);
  const [sel, clearSel] = useSelectionIn(rootRef);

  useEffect(() => { localStorage.setItem(FONT_KEY, String(fontScale)); }, [fontScale]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2600); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !composer && !job && !card && !tocOpen) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [composer, job, card, tocOpen]);

  const heads = sections.filter(s => s.level <= 3);
  const readable = sections.filter(s => s.hasBody);
  const doneCount = readable.filter(s => st.done[s.key]).length;
  const hiddenCount = sections.filter(s => st.hidden[s.key]).length;
  const goTo = (key) => {
    setTocOpen(false);
    setFolded(f => ({ ...f, [key]: false }));
    requestAnimationFrame(() => document.getElementById(`kv-sec-${hashKey(key)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const toggle = (field, key) => update(s => { const o = { ...s[field] }; if (o[key]) delete o[key]; else o[key] = true; return { ...s, [field]: o }; });
  const addMark = (color) => {
    if (!sel) return;
    const mark = { id: uid(), sec: sel.sec, text: sel.text.slice(0, 400), color };
    const el = document.querySelector(`[data-kv-body="${CSS.escape(sel.sec)}"]`);
    const probe = el?.cloneNode(true);
    if (probe && !applyMark(probe, mark)) { setToast(t('Bagian ini belum bisa ditandai. Coba blok teks yang lebih pendek.')); return; }
    update(s => ({ ...s, marks: [...s.marks, mark] }));
    clearSel();
  };
  const saveNote = (sec, note) => update(s => {
    const list = [...(s.notes[sec] || [])];
    const i = list.findIndex(x => x.id === note.id);
    if (i >= 0) list[i] = note; else list.push({ ...note, id: note.id || uid() });
    return { ...s, notes: { ...s.notes, [sec]: list } };
  });
  const deleteNote = (sec, id) => update(s => ({ ...s, notes: { ...s.notes, [sec]: (s.notes[sec] || []).filter(x => x.id !== id) } }));
  const analyze = async (mode) => {
    if (!sel) return;
    const text = sel.text;
    const max = mode === 'irab' ? 400 : 3000;
    if (text.length > max) { setToast(mode === 'irab' ? t("I'rab maksimal satu kalimat (400 huruf). Blok kalimat yang lebih pendek.") : t('Teks terlalu panjang untuk diterjemah sekaligus.')); return; }
    setJob({ mode, text, sec: sel.sec, loading: true });
    clearSel();
    const d = await window.aiCall?.('analyze', { set_id: opts.setId, mode, text }).catch(() => null);
    if (!d?.ok) {
      if (d?.upgrade) window.openAiUpgrade?.();
      setJob(j => j && { ...j, loading: false, error: d?.error || t('Gagal menganalisis. Coba lagi sebentar.') });
      return;
    }
    setJob(j => j && { ...j, loading: false, data: d.data });
  };
  const saveCard = async (q, a) => {
    const d = await window.aiCall?.('add-cards', { set_id: opts.setId, cards: [{ q, a }] }).catch(() => null);
    if (!d?.ok) { setToast(d?.error || t('Gagal menyimpan flashcard.')); return; }
    opts.onCards?.(d.data);
    setCard(null);
    setToast(d.added ? t('Flashcard tersimpan. Buka di tab Hafalkan.') : t('Flashcard ini sudah ada.'));
  };
  const close = () => { flush(); onClose(); };
  // Pindah ke tutor: Kanvas ditutup tanpa history.back(), supaya perpindahan tab/halaman oleh onAsk tidak ikut dibatalkan.
  const askAndClose = (q) => { flush(); onClose(true); setTimeout(() => opts.onAsk(q), 0); };
  const statusText = status === 'saving' ? t('Menyimpan…') : status === 'saved' ? t('Tersimpan di Kurasah') : status === 'error' ? t('Gagal menyimpan') : '';
  const canAi = !!opts.setId;
  const selArabic = sel && isArabic(sel.text);

  const Toc = (
    <nav aria-label={t('Daftar isi')}>
      <div className="text-xs font-semibold text-ink-muted mb-2">{t('Daftar isi')}</div>
      {readable.length > 1 && (
        <div className="mb-3">
          <div className="text-[11px] text-ink-soft mb-1">{t('{k} dari {n} bagian dipahami', { k: doneCount, n: readable.length })}</div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${Math.round(doneCount / Math.max(1, readable.length) * 100)}%` }}/></div>
        </div>
      )}
      <ul className="space-y-0.5">
        {heads.map(s => (
          <li key={s.key}>
            <button onClick={() => goTo(s.key)} className={`w-full text-left rounded-lg px-2 py-1.5 text-[13px] leading-snug hover:bg-white/5 flex items-start gap-1.5 ${st.hidden[s.key] ? 'opacity-40' : ''}`}
              style={{ paddingLeft: `${8 + Math.max(0, s.level - 1) * 10}px` }}>
              <span className={`mt-0.5 w-3.5 h-3.5 flex-shrink-0 rounded-full flex items-center justify-center ${st.done[s.key] ? 'bg-emerald-400/90' : 'border border-white/20'}`}>
                {st.done[s.key] && <Icon name="check" className="w-2.5 h-2.5" style={{ stroke: '#04140c' }}/>}
              </span>
              <span className={`flex-1 ${s.level <= 2 ? 'font-semibold text-ink' : 'text-ink-muted'}`} dir="auto">{s.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <div className="fixed inset-0 z-[150] flex flex-col" style={{ background: 'var(--bg, #0b0d0c)' }} role="dialog" aria-modal="true" aria-label={`Kanvas: ${opts.title}`} data-kanvas>
      <header className="flex items-center gap-2 px-3 sm:px-5 h-14 border-b border-white/10 flex-shrink-0">
        <button onClick={close} className="h-10 px-3 rounded-xl hover:bg-white/5 flex items-center gap-1.5 text-sm text-ink" aria-label={t('Tutup Kanvas')} data-kanvas-close>
          <Icon name="chevronLeft" className="w-4 h-4"/><span className="hidden sm:inline">{t('Kembali')}</span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-ink truncate">{opts.title}</div>
          <div className="text-[11px] text-ink-soft h-4" aria-live="polite">{statusText}</div>
        </div>
        <div className="hidden sm:flex items-center rounded-xl border border-white/10" role="group" aria-label={t('Ukuran huruf')}>
          <button onClick={() => setFontScale(v => Math.max(0.85, +(v - 0.1).toFixed(2)))} className="w-9 h-9 text-xs text-ink-muted hover:text-ink" aria-label={t('Perkecil huruf')}>A−</button>
          <button onClick={() => setFontScale(v => Math.min(1.4, +(v + 0.1).toFixed(2)))} className="w-9 h-9 text-sm text-ink-muted hover:text-ink" aria-label={t('Perbesar huruf')}>A+</button>
        </div>
        <button onClick={() => { flush(); exportPdf(opts, sections, st, fontScale); }} className="h-10 px-3 rounded-xl hover:bg-white/5 flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink" data-kanvas-pdf>
          <Icon name="download" className="w-4 h-4"/><span className="hidden sm:inline">PDF</span>
        </button>
        <button onClick={() => setTocOpen(true)} className="lg:hidden h-10 px-3 rounded-xl hover:bg-white/5 flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink" aria-label={t('Daftar isi')} data-kanvas-toc-open>
          <Icon name="list" className="w-4 h-4"/>
        </button>
      </header>

      <div className="flex-1 flex min-h-0">
        <aside className="hidden lg:block w-72 flex-shrink-0 overflow-y-auto border-r border-white/10 p-4">{Toc}</aside>
        <div ref={scrollRef} className="flex-1 overflow-y-auto" onClick={() => setMenu(null)}>
          <article ref={rootRef} className="max-w-3xl mx-auto px-4 sm:px-8 pt-6 pb-40">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight mb-1" dir="auto">{opts.title}</h1>
            <p className="text-xs text-ink-soft mb-5">{t('{n} bagian', { n: readable.length })}{doneCount ? ` · ${t('{n} sudah dipahami', { n: doneCount })}` : ''}{hiddenCount ? ` · ${t('{n} disembunyikan', { n: hiddenCount })}` : ''}</p>

            {tip && (
              <div className="mb-6 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.07] p-4 text-sm" data-kanvas-tip>
                <div className="font-semibold text-ink mb-1.5">{t('Cara pakai Kanvas')}</div>
                <ul className="space-y-1 text-ink-muted leading-relaxed">
                  <li><b className="text-ink">{t('Blok teks')}</b> {canAi ? t("untuk memberi warna, menulis catatan, menerjemahkan, atau melihat i'rab.") : t('untuk memberi warna atau menulis catatan.')}</li>
                  <li><b className="text-ink">{t('Ketuk ✓')}</b> {t('di samping judul kalau bagian itu sudah kamu pahami.')}</li>
                  <li>{t('Semua tanda & catatan tersimpan otomatis ke Kurasah. Unduh lengkap lewat tombol PDF.')}</li>
                </ul>
                <button onClick={() => { localStorage.setItem(TIP_KEY, '1'); setTip(false); }} className="btn btn-primary text-xs px-4 py-2 mt-3">{t('Mengerti')}</button>
              </div>
            )}

            {sections.map(s => {
              const id = `kv-sec-${hashKey(s.key)}`;
              if (st.hidden[s.key]) {
                return (
                  <div key={s.key} id={id} className="my-3 rounded-xl border border-dashed border-white/10 px-4 py-2.5 flex items-center gap-3 text-xs text-ink-soft">
                    <span className="flex-1 truncate" dir="auto">{t('Disembunyikan:')} {s.label}</span>
                    <button onClick={() => toggle('hidden', s.key)} className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2">{t('Tampilkan')}</button>
                  </div>
                );
              }
              const notes = st.notes[s.key] || [];
              const isFolded = folded[s.key];
              const marks = st.marks.filter(m => m.sec === s.key);
              return (
                <section key={s.key} id={id} className="relative group/sec scroll-mt-4" data-kv-sec>
                  {s.hasBody && (
                    <div className="flex items-center gap-1 mt-5 -mb-1" dir="ltr">
                      <button onClick={() => setFolded(f => ({ ...f, [s.key]: !isFolded }))} aria-expanded={!isFolded} aria-label={isFolded ? t('Buka {s}', { s: s.label }) : t('Lipat {s}', { s: s.label })}
                        className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-ink-soft hover:text-ink">
                        <Icon name={isFolded ? 'chevronRight' : 'chevronDown'} className="w-4 h-4"/>
                      </button>
                      <button onClick={() => toggle('done', s.key)} aria-pressed={!!st.done[s.key]} data-kanvas-done
                        className={`h-8 px-2.5 rounded-lg text-[11px] flex items-center gap-1.5 border transition-colors ${st.done[s.key] ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-ink-soft hover:text-ink'}`}>
                        <Icon name="check" className="w-3.5 h-3.5"/>{st.done[s.key] ? t('Dipahami') : t('Tandai dipahami')}
                      </button>
                      <div className="relative ml-auto">
                        <button onClick={(e) => { e.stopPropagation(); setMenu(m => (m === s.key ? null : s.key)); }} aria-label={t('Aksi untuk {s}', { s: s.label })} aria-expanded={menu === s.key}
                          className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-ink-soft hover:text-ink">
                          <Icon name="moreHorizontal" className="w-4 h-4"/>
                        </button>
                        {menu === s.key && (
                          <div className="absolute right-0 top-full mt-1 z-20 min-w-[200px] rounded-xl border border-white/10 shadow-2xl p-1" style={{ background: 'var(--bg-2, #171717)' }} onClick={e => e.stopPropagation()}>
                            <button onClick={() => { setMenu(null); setComposer({ sec: s.key }); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-ink rounded-lg hover:bg-white/5 text-left"><Icon name="feather" className="w-4 h-4 text-ink-muted"/>{t('Tambah catatan')}</button>
                            <button onClick={() => { setMenu(null); toggle('hidden', s.key); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-ink rounded-lg hover:bg-white/5 text-left"><Icon name="minimize" className="w-4 h-4 text-ink-muted"/>{t('Sembunyikan bagian')}</button>
                            {marks.length > 0 && <button onClick={() => { setMenu(null); update(x => ({ ...x, marks: x.marks.filter(m => m.sec !== s.key) })); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-ink rounded-lg hover:bg-white/5 text-left"><Icon name="trash" className="w-4 h-4 text-ink-muted"/>{t('Hapus semua warna')}</button>}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {isFolded ? (
                    <button onClick={() => setFolded(f => ({ ...f, [s.key]: false }))} className="w-full text-left py-2 text-ink font-semibold" dir="auto">{s.label} <span className="text-xs text-ink-soft font-normal">· {t('dilipat')}</span></button>
                  ) : (
                    <SectionBody html={html[s.key]} marks={marks} secKey={s.key} fontScale={fontScale} onMarkTap={setMarkTap}/>
                  )}
                  {!isFolded && (notes.length > 0 || composer?.sec === s.key) && (
                    <div className="mt-3 space-y-2">
                      {notes.map(n => <NoteCard key={n.id} n={n} onSave={(x) => saveNote(s.key, x)} onDelete={() => deleteNote(s.key, n.id)} onAsk={opts.onAsk ? askAndClose : null}/>)}
                      {composer?.sec === s.key && <NoteComposer initial={{ quote: composer.quote, type: composer.type }} onCancel={() => setComposer(null)} onSave={(x) => { saveNote(s.key, { ...x, id: uid() }); setComposer(null); }}/>}
                    </div>
                  )}
                </section>
              );
            })}
          </article>
        </div>
      </div>

      {tocOpen && (
        <div className="fixed inset-0 z-[161] lg:hidden flex" role="dialog" aria-label={t('Daftar isi')} onClick={() => setTocOpen(false)} style={{ background: 'rgba(0,0,0,0.55)' }}>
          <div className="ml-auto w-[85%] max-w-sm h-full overflow-y-auto p-4 border-l border-white/10" style={{ background: 'var(--bg-2, #171717)' }} onClick={e => e.stopPropagation()}>
            <div className="flex justify-end -mt-1 mb-1"><button onClick={() => setTocOpen(false)} aria-label={t('Tutup daftar isi')}className="w-9 h-9 rounded-lg hover:bg-white/5 flex items-center justify-center"><Icon name="x" className="w-4 h-4 text-ink-muted"/></button></div>
            <div className="mb-4 flex items-center gap-2" role="group" aria-label={t('Ukuran huruf')}>
              <span className="text-xs text-ink-muted flex-1">{t('Ukuran huruf')}</span>
              <button onClick={() => setFontScale(v => Math.max(0.85, +(v - 0.1).toFixed(2)))} className="w-10 h-10 rounded-xl border border-white/10 text-xs text-ink" aria-label={t('Perkecil huruf')}>A−</button>
              <button onClick={() => setFontScale(v => Math.min(1.4, +(v + 0.1).toFixed(2)))} className="w-10 h-10 rounded-xl border border-white/10 text-sm text-ink" aria-label={t('Perbesar huruf')}>A+</button>
            </div>
            {Toc}
          </div>
        </div>
      )}

      {sel && !job && !card && (
        <div className="fixed inset-x-0 bottom-0 z-[160] flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]" data-kanvas-selbar>
          <div className="max-w-full overflow-x-auto rounded-2xl border border-white/10 shadow-2xl px-2 py-2 flex items-center gap-1" style={{ background: 'var(--bg-2, #171717)' }} onMouseDown={e => e.preventDefault()}>
            <span className="text-[11px] text-ink-soft px-1.5 hidden sm:inline">{t('Warna')}</span>
            {COLORS.map(c => (
              <button key={c.id} onClick={() => addMark(c.id)} aria-label={t('Tandai {c}', { c: t(c.label) })} title={t('Tandai {c}', { c: t(c.label) })} className="w-9 h-9 rounded-xl hover:bg-white/5 flex items-center justify-center flex-shrink-0" data-kanvas-mark={c.id}>
                <span className="w-5 h-5 rounded-full" style={{ background: c.bg.replace(/0\.3\d\)/, '0.9)') }}/>
              </button>
            ))}
            <span className="w-px h-6 bg-white/10 mx-1 flex-shrink-0"/>
            <SelBtn icon="feather" label="Catatan" onClick={() => { setComposer({ sec: sel.sec, quote: sel.text.slice(0, 200) }); clearSel(); }}/>
            {selArabic && canAi && <SelBtn icon="type" label="Terjemah" onClick={() => analyze('terjemah')} data="terjemah"/>}
            {selArabic && canAi && <SelBtn icon="network" label="I'rab" onClick={() => analyze('irab')} data="irab"/>}
            {selArabic && <SelBtn icon="volume" label="Dengar" onClick={() => window.speakArabic?.(sel.text, () => setToast(t('Suara Arab belum tersedia di perangkat ini.')))}/>}
            {canAi && <SelBtn icon="layers" label="Flashcard" onClick={() => { setCard({ q: sel.text.slice(0, 300), a: '' }); clearSel(); }}/>}
            {opts.onAsk && <SelBtn icon="messageSquare" label="Tanya tutor" onClick={() => askAndClose(sel.text)}/>}
            <SelBtn icon="copy" label="Salin" onClick={() => { navigator.clipboard?.writeText(sel.text); setToast(t('Disalin.')); clearSel(); }}/>
          </div>
        </div>
      )}

      {markTap && !sel && (
        <div className="fixed inset-x-0 bottom-0 z-[160] flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="rounded-2xl border border-white/10 shadow-2xl px-2 py-2 flex items-center gap-1" style={{ background: 'var(--bg-2, #171717)' }}>
            <SelBtn icon="trash" label="Hapus warna" onClick={() => { update(s => ({ ...s, marks: s.marks.filter(m => m.id !== markTap) })); setMarkTap(null); }}/>
            <SelBtn icon="x" label="Batal" onClick={() => setMarkTap(null)}/>
          </div>
        </div>
      )}

      {job && <AnalyzePanel job={job} onClose={() => setJob(null)}
        onNote={(tr) => { saveNote(job.sec, { id: uid(), type: 'note', quote: job.text.slice(0, 200), text: tr }); setJob(null); setToast(t('Terjemah ditambahkan sebagai catatan.')); }}
        onCard={canAi ? (tr) => { setCard({ q: job.text.slice(0, 300), a: tr }); setJob(null); } : null}/>}
      {card && <CardForm q={card.q} a={card.a} onClose={() => setCard(null)} onSave={saveCard}/>}
      {toast && <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-[170] rounded-xl px-4 py-2.5 text-sm text-ink border border-white/10 shadow-2xl" style={{ background: 'var(--bg-2, #171717)' }} role="status">{toast}</div>}
    </div>
  );
}

const SelBtn = ({ icon, label, onClick, data }) => (
  <button onClick={onClick} className="h-9 px-2.5 rounded-xl hover:bg-white/5 flex items-center gap-1.5 text-xs text-ink flex-shrink-0 whitespace-nowrap" data-kanvas-act={data || label}>
    <Icon name={icon} className="w-3.5 h-3.5 text-ink-muted"/>{t(label)}
  </button>
);

/* Satu Kanvas terbuka sekaligus. Tombol kembali di HP menutup Kanvas (bukan meninggalkan halaman). */
let host = null;
const closeHost = () => {
  if (!host) return;
  const { root, el, prevOverflow } = host;
  host = null;
  window.removeEventListener('popstate', onPop);
  document.body.style.overflow = prevOverflow;
  setTimeout(() => { root.unmount(); el.remove(); }, 0);
};
const onPop = () => closeHost();
const openKanvas = (opts) => {
  if (!opts?.md || !String(opts.md).trim()) return;
  if (host) closeHost();
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  host = { root, el, prevOverflow: document.body.style.overflow };
  document.body.style.overflow = 'hidden';
  let pushed = false;
  try { window.history.pushState({ ...(window.history.state || {}), kanvas: true }, ''); pushed = true; } catch {}
  window.addEventListener('popstate', onPop);
  const onClose = (silent) => { if (!silent && pushed && window.history.state?.kanvas) window.history.back(); else closeHost(); };
  root.render(<Kanvas opts={{ kind: 'ai', ...opts }} onClose={onClose}/>);
  window.logFunnel?.('kanvas_open', String(opts.key || '').split(':')[0] || 'lain');
};

/* Tombol pintu masuk yang sama di semua hasil AI (Ringkasan, Talkhis, Tanya AI). */
const KanvasButton = ({ open, disabled, compact = false, className = '' }) => (
  <button type="button" disabled={disabled} onClick={open} data-kanvas-open
    className={compact
      ? `h-7 px-2 rounded-md inline-flex items-center gap-1 hover:text-ink hover:bg-white/5 disabled:opacity-40 ${className}`
      : `btn btn-ghost text-xs px-3.5 py-2.5 disabled:opacity-40 ${className}`}>
    <Icon name="maximize" className="w-3.5 h-3.5"/> {t('Buka di Kanvas')}
  </button>
);

Object.assign(window, { openKanvas, KanvasButton });
export { openKanvas, KanvasButton };
