import React, { useState, useEffect, useRef, useMemo } from 'react';
import AiRichText from '../components/AiRichText.jsx';
import TeksTalkhis from '../components/TeksTalkhis.jsx';
import { createPortal } from 'react-dom';
import { updateStudyProgress } from '../study-progress.js';
import { norm, esc, isTalkhisMd, talkhisHtml, talkhisDocHtml, plainText } from '../talkhis-doc.js';
import { baganHtml, baganDocHtml } from '../bagan-doc.js';
import { modelPengguna } from '../talkhis-cetak.js';
import { t } from '../i18n.js';
/* Talqeeh — AI Partner: Talkhis otomatis.
   Muqarrar dipetakan jadi daftar mabahits, tiap judul ditalkhis dalam bahasa Arab dari potongan sumbernya sendiri,
   lalu dicek kelengkapannya terhadap sumber itu. Logika & batasnya ada di api/_lib/ai-partner/talkhis.js. */

const MAX_WRITES = 3;     // sama dengan server
const ESCALATE_SCORE = 85; // sama dengan server: di bawah ini (atau ada poin salah) lengkapi kedua memakai model kuat
const stillWeak = (x) => !!x?.coverage && (x.coverage.score < ESCALATE_SCORE || (x.coverage.wrong || []).length > 0);
const TRIAL_TOPICS = 2;
const CHARS_PER_PAGE = 1800;

/* ── Status judul (cermin topicState di server) ── */
const stateOf = (x) => {
  if (x.skip) return 'skip';
  if (!x.text) return 'empty';
  if (x.partial) return 'partial';
  if (!x.coverage) return 'unchecked';
  return x.coverage.score >= 90 && !x.coverage.missing.length && !x.coverage.wrong.length ? 'complete' : 'incomplete';
};
const STATE_META = {
  complete:   { label: 'Lengkap',        dot: 'bg-emerald-400', text: 'text-emerald-300' },
  incomplete: { label: 'Kurang',         dot: 'bg-amber-400',   text: 'text-amber-300' },
  unchecked:  { label: 'Belum dicek',    dot: 'bg-sky-400',     text: 'text-sky-300' },
  partial:    { label: 'Belum selesai',  dot: 'bg-sky-400',     text: 'text-sky-300' },
  empty:      { label: 'Belum ditulis, baru judul',  dot: 'bg-white/20',    text: 'text-ink-soft' },
  skip:       { label: 'Dilewati',       dot: 'bg-white/10',    text: 'text-ink-soft' },
};
// Nama bab & judul yang tersimpan dari pemetaan lama (sebelum perbaikan PDF) dibetulkan saat ditampilkan:
// "ال" + lam-alif terbalik → األعراف, اإلمام, اآلن, االستدالل (lihat fixReversedLamAlef di server).
const fixLamAlef = (s) => String(s || '').replace(/ا([أإآ])([\u064B-\u0652]*)ل/g, 'ال$1$2').replace(/اال/g, 'الا');

const pages = (x) => Math.max(1, Math.round((x.end - x.start) / CHARS_PER_PAGE));
const arNum = (n) => Number(n).toLocaleString('ar-EG');

// Kelompokkan judul berurutan per bab (bab yang sama tapi tidak bersebelahan tetap dipisah supaya urutan terjaga).
const groupByBab = (topics) => topics.reduce((acc, x, i) => {
  const last = acc[acc.length - 1];
  if (last && last.bab === (x.bab || '')) last.items.push({ x, i });
  else acc.push({ bab: x.bab || '', items: [{ x, i }] });
  return acc;
}, []);

/* ── Unduh PDF ──
   Pilihan sebelum unduh: berwarna / hitam-putih, ukuran huruf, kertas A4 / A5, dan latihan. Tiap bagian "#### "
   sudah dibungkus menurut jenisnya (talkhisHtml), jadi warnanya diatur di sini. */
const PDF_PREF_KEY = 'talqeeh_talkhis_pdf';
const PDF_DEFAULTS = { color: true, size: 'large', paper: 'A4', exercises: true, cover: true };   // layout: 'klasik' | 'ringkas', kosong = ikut bentuk tulisannya
const loadPdfPrefs = () => { try { return { ...PDF_DEFAULTS, ...JSON.parse(localStorage.getItem(PDF_PREF_KEY) || '{}') }; } catch { return { ...PDF_DEFAULTS }; } };
const savePdfPrefs = (p) => { try { localStorage.setItem(PDF_PREF_KEY, JSON.stringify(p)); } catch {} };

/* PDF dari markdown talkhisan (tab Talkhis & Kurasah). w = jendela yang sudah dibuka (supaya tidak diblokir browser
   saat ada proses async dulu). Isi dan tampilannya di src/talkhis-doc.js. */
const printTalkhisDoc = (title, md, opts = {}, w = null) => {
  if (!String(md || '').trim()) { w?.close(); return false; }
  w = w || window.open('', '_blank');
  if (!w) return null;
  w.document.open();
  const model = opts.cover === false ? {} : modelPengguna(title, md, { asal: window.location.origin, paper: opts.paper, jumlah: opts.jumlah });
  w.document.write(talkhisDocHtml(title, md, { ...opts, ...model }));
  w.document.close();
  return true;
};

/* ── Latihan per judul → markdown ──
   Soal ditaruh di akhir tiap judul ("#### تَدْرِيبَاتٌ"); kunci jawabannya dikumpulkan di bab terakhir. */
const exerciseMd = (x) => {
  const e = x.exercises;
  if (!e || (!e.tahriri?.length && !e.tf?.length)) return '';
  const out = ['#### تَدْرِيبَاتٌ'];
  if (e.tahriri?.length) { out.push('- **أَجِبْ عَمَّا يَأْتِي:**'); e.tahriri.forEach((q, i) => out.push(`  ${i + 1}. ${q.q}`)); }
  if (e.tf?.length) { out.push('- **ضَعْ عَلَامَةَ (✓) أَوْ (✗):**'); e.tf.forEach((s, i) => out.push(`  ${i + 1}. [      ] ${s.s}`)); }
  return out.join('\n');
};
const answerMd = (x) => {
  const e = x.exercises;
  if (!e) return '';
  const out = [];
  if (e.tahriri?.length) { out.push('- **أَجِبْ عَمَّا يَأْتِي:**'); e.tahriri.forEach((q, i) => out.push(`  ${i + 1}. ${q.a.join('، ')}`)); }
  if (e.tf?.length) { out.push('- **ضَعْ عَلَامَةَ (✓) أَوْ (✗):**'); e.tf.forEach((s, i) => out.push(`  ${i + 1}. ${s.ok ? '✓' : `✗ ← ${s.fix || ''}`}`)); }
  return out.join('\n');
};

/* Versi bagan semua judul → satu dokumen: "# bab" lalu "## judul" (sintaks src/bagan-doc.js). */
const baganMarkdown = (t) => groupByBab(t.topics.filter(x => !x.skip && x.text && baganFresh(x))).map(g =>
  (g.bab ? `# ${g.bab}\n\n` : '') + g.items.map(({ x }) => `## ${x.title}\n\n${x.bagan.text}`).join('\n\n')).join('\n\n');
const printBaganDoc = (title, md, opts, w) => {
  if (!md) { w.close(); return false; }
  w.document.open();
  w.document.write(baganDocHtml(title, '', md, { ltr: opts.ltr, bahasa: opts.bahasa, ...modelPengguna(title, md, { asal: window.location.origin, bagan: true, warna: opts.color !== false }) }));
  w.document.close();
  return true;
};
const printBagan = (set, t, opts, w) => printBaganDoc(set.title, baganMarkdown(t), opts, w);

const printTalkhis = (set, t, opts = {}, w = null) => {
  if (!t.topics.some(x => !x.skip && x.text)) { w?.close(); return false; }
  return printTalkhisDoc(set.title, allMarkdown(t, { exercises: !!opts.exercises }), opts, w);
};

/* Kotak pilihan sebelum unduh PDF (tab Talkhis & Kurasah). exercises: null = tanpa pilihan latihan. bagan: null = tanpa versi bagan,
   atau { ready, missing } = jumlah judul yang bagannya sudah / belum dibuat (satu: true = satu dokumen, bukan per judul). */
const TalkhisPdfDialog = ({ onClose, onDownload, exercises = null, bagan = null, busy = '', layout = 'klasik' }) => {
  const [p, setP] = useState(() => ({ layout, ...loadPdfPrefs(), isi: 'full', baganAll: true }));
  const bg = !!bagan && p.isi === 'bagan';
  const bgEmpty = bg && !bagan.ready && !(bagan.missing && p.baganAll);
  const opt = (key, val, label) => (
    <button type="button" onClick={() => setP(x => ({ ...x, [key]: val }))}
      className={`text-xs px-3 py-2 rounded-lg border transition ${p[key] === val ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>{label}</button>
  );
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end md:items-center justify-center md:px-4">
      <div className="absolute inset-0 bg-black/70" onClick={busy ? undefined : onClose}/>
      <div className="relative w-full md:max-w-md rounded-t-2xl md:rounded-2xl border border-white/10 p-5" style={{ background: 'var(--bg-1, #141414)' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold text-ink">{t('Unduh PDF talkhisan')}</h3>
          {!busy && <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-white/6 flex items-center justify-center text-ink-muted"><Icon name="x" className="w-4 h-4"/></button>}
        </div>
        <div className="space-y-4">
          {bagan && <div data-pdf-isi><div className="text-[11px] text-ink-soft mb-1.5">{t('Isi')}</div><div className="flex gap-2 flex-wrap">{opt('isi', 'full', t('Talkhis lengkap'))}{opt('isi', 'bagan', t('Versi bagan'))}</div>
            {bg && <p className="text-[11px] text-ink-soft mt-1.5">{t('Pohon pembagian, kotak, dan tabel. Jauh lebih tipis, enak buat muraja\'ah malam imtihan.')}</p>}</div>}
          {bg && bagan.missing > 0 && (
            <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer" data-pdf-bagan-missing>
              <input type="checkbox" disabled={!!busy} checked={p.baganAll} onChange={e => setP(x => ({ ...x, baganAll: e.target.checked }))} className="accent-emerald-500 mt-1"/>
              <span>{bagan.satu ? t('Buatkan dulu bagannya') : t('Buatkan dulu bagan {n} judul yang belum ada', { n: bagan.missing })}
                <span className="block text-[11px] text-ink-soft">{bagan.satu ? t('Dibuat AI, jadi perlu waktu sebentar.') : t('Dibuat AI satu per satu, jadi perlu waktu. {k} judul sudah siap.', { k: bagan.ready })}</span>
              </span>
            </label>
          )}
          {!bg && <><div data-pdf-layout><div className="text-[11px] text-ink-soft mb-1.5">{t('Tampilan')}</div><div className="flex gap-2 flex-wrap">{opt('layout', 'klasik', t('Klasik'))}{opt('layout', 'ringkas', t('Ringkas (gaya malzamah)'))}</div>
            <p className="text-[11px] text-ink-soft mt-1.5">{p.layout === 'ringkas' ? t('Garis pemisah antarbagian dan tabel bergaris. Lebih hemat kertas.') : t('Nash dalam kotak dan tiap bagian punya warna sendiri.')}</p></div>
          <div data-pdf-cover><div className="text-[11px] text-ink-soft mb-1.5">{t('Sampul')}</div><div className="flex gap-2 flex-wrap">{opt('cover', true, t('Sampul gaya kitab'))}{opt('cover', false, t('Tanpa sampul'))}</div></div></>}
          <div><div className="text-[11px] text-ink-soft mb-1.5">{t('Warna')}</div><div className="flex gap-2 flex-wrap">{opt('color', true, t('Berwarna'))}{opt('color', false, t('Hitam-putih (fotokopi)'))}</div></div>
          {!bg && <><div><div className="text-[11px] text-ink-soft mb-1.5">{t('Ukuran huruf')}</div><div className="flex gap-2 flex-wrap">{opt('size', 'normal', t('Normal'))}{opt('size', 'large', t('Besar'))}{opt('size', 'xlarge', t('Sangat besar'))}</div></div>
          <div><div className="text-[11px] text-ink-soft mb-1.5">{t('Kertas')}</div><div className="flex gap-2 flex-wrap">{opt('paper', 'A4', 'A4')}{opt('paper', 'A5', t('A5 (buku saku)'))}</div></div></>}
          {exercises && !bg && (
            <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer">
              <input type="checkbox" checked={!!p.exercises} onChange={e => setP(x => ({ ...x, exercises: e.target.checked }))} className="accent-emerald-500 mt-1"/>
              <span>{t('Sertakan latihan di akhir tiap judul')}
                <span className="block text-[11px] text-ink-soft">{t('Soal tahriri + benar/salah, kunci jawaban di halaman belakang.')}{exercises.missing > 0 ? ` ${t('{n} judul belum punya latihan — dibuat otomatis dulu.', { n: exercises.missing })}` : ''}</span>
              </span>
            </label>
          )}
        </div>
        <button disabled={!!busy || bgEmpty} onClick={() => { const { isi, baganAll, ...keep } = p; savePdfPrefs(keep); onDownload({ ...p, isi: bg ? 'bagan' : 'full' }); }} className="btn btn-primary w-full mt-5 py-3 text-sm disabled:opacity-60">
          {busy ? <><span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"/> {busy}</> : <><Icon name="download" className="w-4 h-4"/> {t('Unduh PDF')}</>}
        </button>
        <p className="text-[11px] text-ink-soft mt-2 text-center">{t('Di jendela cetak, pilih "Simpan sebagai PDF". Aktifkan "Grafis latar" supaya warnanya ikut.')}</p>
      </div>
    </div>,
    document.body
  );
};

/* Latihan satu judul di tab Talkhis (kunci jawaban disembunyikan dulu). */
const ExercisesBox = ({ x }) => {
  const [showKey, setShowKey] = useState(false);
  const qs = useMemo(() => talkhisHtml(exerciseMd(x)), [x.exercises]);
  const keys = useMemo(() => talkhisHtml(answerMd(x)), [x.exercises]);
  if (!x.exercises) return null;
  return (
    <div className="mt-4">
      <div dir="rtl" lang="ar" className="tk-body" dangerouslySetInnerHTML={{ __html: qs }}/>
      <button onClick={() => setShowKey(v => !v)} className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2 mt-1">
        {showKey ? t('Sembunyikan kunci jawaban') : t('Lihat kunci jawaban')}
      </button>
      {showKey && <div dir="rtl" lang="ar" className="tk-body mt-2 opacity-90" dangerouslySetInnerHTML={{ __html: keys }}/>}
    </div>
  );
};

/* ── Salin & simpan ──
   Clipboard diisi dua versi: HTML bergaya inline (ditempel ke Word/Google Docs tetap kanan-ke-kiri, nash berkotak,
   label tebal) dan teks biasa yang rapi (WhatsApp, Notes). Kurasah menyimpan markdown aslinya. */
const INLINE = {
  'tk-h4': 'font-weight:bold;text-decoration:underline;margin:10px 0 4px;font-size:15pt',
  'tk-bab': 'text-align:center;font-size:16pt;margin:14px 0 6px',
  'tk-title': 'font-size:15pt;margin:12px 0 4px;border-bottom:1px solid #c9a86a',
  'tk-nass': 'border:1px solid #b33;color:#a11;padding:4px 10px;margin:6px 0;font-size:15pt',
  'tk-nass tk-nass-warn': 'border:1px dashed #b33;color:#a11;padding:4px 10px;margin:6px 0;font-size:15pt',
  'tk-nl-warn': '',
  'tk-warn-note': 'display:none',
  'tk-list': 'margin:2px 0 6px;padding-right:22px',
  'tk-sub': 'margin:2px 0 4px;padding-right:24px',
  'tk-sub tk-sub2': 'margin:2px 0 4px;padding-right:24px',
  'tk-tw': 'margin:8px 0',
  'tk-table': 'border-collapse:collapse;width:100%;font-size:13pt',
  'tk-th': 'border:1px solid #000;padding:4px 7px;text-align:right;vertical-align:top',
  'tk-td': 'border:1px solid #000;padding:4px 7px;text-align:right;vertical-align:top',
  'tk-gh': 'color:#c22',
  'tk-cont': '',
};
const withInlineStyles = (html) => html
  .replace(/ class="([^"]+)"/g, (m, c) => (INLINE[c] != null ? (INLINE[c] ? ` style="${INLINE[c]}"` : '') : ''))
  .replace(/<b>/g, '<b style="text-decoration:underline">');
const htmlDoc = (inner) => `<div dir="rtl" lang="ar" style="direction:rtl;text-align:right;font-family:'Traditional Arabic','Noto Naskh Arabic',serif;font-size:14pt;line-height:1.8">${inner}</div>`;

const copyRich = async (html, plain) => {
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      })]);
      return true;
    }
    await navigator.clipboard.writeText(plain);
    return true;
  } catch {
    try { await navigator.clipboard.writeText(plain); return true; } catch { return false; }
  }
};

const topicHtml = (x) => withInlineStyles(talkhisHtml(x.text));
const copyTopic = (x) => copyRich(
  htmlDoc(`<h3 style="font-size:16pt;margin:0 0 6px">${esc(x.title)}</h3>${topicHtml(x)}`),
  `${x.title}\n\n${plainText(x.text)}`,
);

// Semua judul yang sudah ditulis (tanpa yang dilewati), berurutan per bab.
const writtenGroups = (t) => groupByBab(t.topics.filter(x => !x.skip && x.text));
const copyAll = (set, t) => {
  const groups = writtenGroups(t);
  const html = htmlDoc(`<h2 style="text-align:center;font-size:18pt">تلخيص ${esc(set.title)}</h2>` + groups.map(g =>
    (g.bab ? `<h2 style="text-align:center;font-size:16pt;margin:14px 0 6px">﴿ ${esc(g.bab)} ﴾</h2>` : '') +
    g.items.map(({ x }) => `<h3 style="font-size:15pt;margin:12px 0 4px;border-bottom:1px solid #c9a86a">${esc(x.title)}</h3>${topicHtml(x)}`).join('')).join(''));
  const plain = `تلخيص ${set.title}\n\n` + groups.map(g =>
    (g.bab ? `﴿ ${g.bab} ﴾\n\n` : '') + g.items.map(({ x }) => `${x.title}\n${'─'.repeat(12)}\n${plainText(x.text)}`).join('\n\n')).join('\n\n');
  return copyRich(html, plain);
};
// Satu dokumen markdown utuh (Kurasah) → clipboard berformat & teks biasa.
const copyTalkhisDoc = (title, md) => copyRich(
  htmlDoc(`<h2 style="text-align:center;font-size:18pt">${esc(title)}</h2>${withInlineStyles(talkhisHtml(md))}`),
  `${title}\n\n${plainText(String(md).replace(/^##\s+(.*)$/gm, (m, b) => `﴿ ${b.replace(/^﴿\s*|\s*﴾$/g, '')} ﴾`).replace(/^###\s+(.*)$/gm, '$1\n' + '─'.repeat(12)))}`,
);

/* ── Satu catatan Kurasah per materi ──
   Semua judul dari satu muqarrar masuk ke SATU catatan "Talkhis — [materi]" (dikenali dari source.id = id materi),
   tersusun seperti فهرس: "## ﴿ bab ﴾" lalu "### judul". Judul baru disisipkan di posisinya menurut urutan فهرس. */
const findTalkhisNote = (setId) => (window.loadNotes?.() || [])
  .find(n => n.source?.type === 'ai-partner' && n.source?.kind === 'talkhis' && n.source?.id === setId) || null;
const babName = (line) => line.replace(/^##\s+/, '').replace(/^﴿\s*|\s*﴾$/g, '').trim();

// Sisipkan (atau perbarui bila replace) satu judul di body catatan. ordered = judul urut فهرس (tanpa yang dilewati).
const mergeTopic = (body, x, ordered, replace) => {
  const lines = String(body || '').replace(/\r/g, '').split('\n');
  const headAt = (title) => lines.findIndex(l => /^###\s/.test(l) && l.replace(/^###\s+/, '').trim() === title.trim());
  const block = [`### ${x.title}`, '', x.text.trim(), ''];
  const at = headAt(x.title);
  if (at >= 0) {
    if (!replace) return { body, status: 'kept' };
    let end = at + 1;
    while (end < lines.length && !/^#{2,3}\s/.test(lines[end])) end++;
    lines.splice(at, end - at, ...block);
    return { body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n', status: 'updated' };
  }
  // Posisi: sebelum judul berikutnya (urut فهرس) yang sudah ada di catatan; kalau judul itu diawali bab lain, sebelum bab-nya.
  const idx = ordered.findIndex(y => y.id === x.id);
  let ins = lines.length;
  for (const y of ordered.slice(idx + 1)) {
    const h = headAt(y.title);
    if (h < 0) continue;
    ins = h;
    let k = h - 1;
    while (k >= 0 && !lines[k].trim()) k--;
    if (k >= 0 && /^##\s/.test(lines[k]) && babName(lines[k]) !== (x.bab || '').trim()) ins = k;
    break;
  }
  let prevBab = null;
  for (let k = ins - 1; k >= 0; k--) if (/^##\s/.test(lines[k])) { prevBab = babName(lines[k]); break; }
  const needBab = x.bab && prevBab !== x.bab.trim();
  lines.splice(ins, 0, ...(needBab ? [`## ﴿ ${x.bab} ﴾`, ''] : []), ...block);
  return { body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n', status: 'added' };
};

// Simpan beberapa judul ke catatan talkhis materi ini (dibuat bila belum ada). Mengembalikan ringkasan + id catatan.
const upsertTalkhisNote = (set, t, list, replace) => {
  const notes = window.loadNotes?.() || [];
  const now = new Date().toISOString();
  const existing = findTalkhisNote(set.id);
  const note = existing || {
    id: 'note_' + Date.now(), title: `Talkhis — ${set.title}`, body: '', tags: ['ai-partner', 'talkhis'],
    source: { type: 'ai-partner', kind: 'talkhis', id: set.id, label: 'AI Partner' }, createdAt: now, updatedAt: now,
  };
  const ordered = t.topics.filter(x => !x.skip);
  const count = { added: 0, updated: 0, kept: 0 };
  let body = note.body || '';
  for (const x of list) {
    const r = mergeTopic(body, x, ordered, replace);
    body = r.body;
    count[r.status]++;
  }
  const next = { ...note, body, updatedAt: now };
  window.saveNotes(existing ? notes.map(n => (n.id === note.id ? next : n)) : [next, ...notes], note.id);
  return { id: note.id, ...count };
};

const allMarkdown = (t, opts = {}) => {
  const body = allMarkdownBase(t, opts);
  if (!opts.exercises) return body;
  const keys = t.topics.filter(x => !x.skip && x.text && x.exercises).map(x => `### ${x.title}\n\n${answerMd(x)}`);
  return keys.length ? `${body}\n\n## ﴿ مِفْتَاحُ الْإِجَابَاتِ ﴾\n\n${keys.join('\n\n')}` : body;
};
const allMarkdownBase = (t, opts = {}) => writtenGroups(t).map(g =>
  (g.bab ? `## ﴿ ${g.bab} ﴾\n\n` : '') + g.items.map(({ x }) => {
    const ex = opts.exercises ? exerciseMd(x) : '';
    return `### ${x.title}\n\n${x.text}${ex ? `\n\n${ex}` : ''}`;
  }).join('\n\n')).join('\n\n');

/* ── Teks AI bertahap (diperbarui maks ±20x/detik) ── */
const useLive = () => {
  const [live, setLive] = useState(null);   // { id, text }
  const pending = useRef(null);
  const timer = useRef(null);
  const push = (id, text) => {
    pending.current = { id, text };
    if (!timer.current) timer.current = setTimeout(() => { timer.current = null; setLive(pending.current); }, 50);
  };
  const reset = () => { clearTimeout(timer.current); timer.current = null; pending.current = null; setLive(null); };
  useEffect(() => () => clearTimeout(timer.current), []);
  return [live, push, reset];
};

/* ── Isi satu judul ── */
const TalkhisBody = ({ md, sourceNorm }) => {
  const html = useMemo(() => talkhisHtml(md, sourceNorm), [md, sourceNorm]);
  return <div dir="rtl" lang="ar" className="tk-body" dangerouslySetInnerHTML={{ __html: html }}/>;
};

// Sama dengan translationKey di api/_lib/ai-partner/talkhis.js: terjemah lama tidak berlaku bila talkhisnya berubah.
const translationFresh = (x) => !!x.translation?.text && x.translation.key === `${x.writes || 0}.${x.continues || 0}.${String(x.text || '').length}`;
/* Terjemah Indonesia dirender dengan AiRichText (kiri-ke-kanan, Arab di tengah kalimat terisolasi rapi), BUKAN dengan
   talkhisHtml yang khusus teks Arab: kotak nash-nya kanan-ke-kiri sehingga kalimat Indonesia terbalik tanda bacanya. */
const baganFresh = (x) => !!x.bagan?.text && x.bagan.key === `${x.writes || 0}.${x.continues || 0}.${String(x.text || '').length}`;
const TRANSLATE_FMT = 2;   // sama dengan TRANSLATE_FMT di api/_lib/ai-partner/talkhis.js
const TranslationBox = ({ x, onRefresh, busy }) => {
  const toast = useToast();
  const legacy = x.translation?.fmt !== TRANSLATE_FMT;
  const copy = () => navigator.clipboard?.writeText(x.translation.text).then(() => toast.push(t('Terjemah disalin.'))).catch(() => toast.push(t('Gagal menyalin.')));
  return (
    <div className="mt-4 rounded-xl border border-sky-400/20 bg-sky-400/[0.04] px-4 py-3" data-translation-box>
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="text-[11px] uppercase tracking-wider text-sky-200/80">{t('Terjemah Indonesia')}</div>
        <div className="flex gap-1.5">
          <button onClick={copy} className="text-[11px] px-2.5 py-1 rounded-lg border border-white/10 text-ink-muted hover:text-ink">{t('Salin')}</button>
        </div>
      </div>
      {legacy && onRefresh && (
        <div className="mb-3 rounded-lg border border-gold-500/30 bg-gold-500/[0.07] px-3 py-2 text-xs text-ink-muted flex items-center gap-2 flex-wrap" data-translation-legacy>
          <span className="flex-1 min-w-[180px]">{t('Terjemah ini dibuat dengan format lama. Terjemahkan ulang untuk format yang lebih rapi dan mudah dibaca (tidak memakai jatah ulang).')}</span>
          <button onClick={onRefresh} disabled={busy} className="btn btn-primary text-xs px-3 py-1.5 disabled:opacity-60">{busy ? t('Menerjemahkan…') : t('Terjemahkan ulang')}</button>
        </div>
      )}
      <AiRichText content={x.translation?.text || ''} size="md" className="tk-translation"/>
      {x.translation.partial && <p className="text-[11px] text-ink-soft mt-3">{t('Terjemahnya terpotong karena talkhis judul ini panjang.')}</p>}
      <p className="text-[11px] text-ink-soft mt-3">{t('Terjemah dibuat AI untuk membantu memahami. Untuk hafalan dan imtihan, tetap pegang teks Arabnya.')}</p>
    </div>
  );
};

const BaganBody = ({ bagan, ltr = false, catatan, terpotong }) => {
  const html = useMemo(() => baganHtml(bagan.text), [bagan.text]);
  return (
    <div data-topic-bagan>
      <div dir={ltr ? 'ltr' : 'rtl'} lang={ltr ? 'id' : 'ar'} className="bg-body" dangerouslySetInnerHTML={{ __html: html }}/>
      {bagan.partial && <p className="text-[11px] text-ink-soft mt-3">{terpotong || t('Bagannya terpotong karena talkhis judul ini panjang.')}</p>}
      <p className="text-[11px] text-ink-soft mt-3">{catatan || t('Bagan dibuat AI dari talkhis judul ini. Rinciannya tetap ada di talkhis lengkap.')}</p>
    </div>
  );
};
// Pilihan tampilan "Talkhis lengkap | Versi bagan" (tab Talkhis, Live Caption, Ringkasan hasil Live Caption).
const TalkhisViewSwitch = ({ view, onChange }) => (
  <div className="inline-flex rounded-xl border border-white/10 p-1 mb-3" data-topic-view>
    {[['full', t('Talkhis lengkap')], ['bagan', t('Versi bagan')]].map(([k, l]) => (
      <button key={k} type="button" aria-pressed={view === k} onClick={() => onChange(k)}
        className={`text-xs px-3 py-1.5 rounded-lg transition ${view === k ? 'bg-emerald-500/15 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>{l}</button>
    ))}
  </div>
);

const CoverageBox = ({ cov }) => {
  if (!cov) return null;
  const ok = cov.score >= 90 && !cov.missing.length && !cov.wrong.length;
  return (
    <div className={`mt-4 rounded-xl border px-4 py-3 ${ok ? 'border-emerald-500/25 bg-emerald-500/[0.06]' : 'border-amber-500/25 bg-amber-500/[0.06]'}`}>
      <div className="flex items-center gap-2 text-sm">
        <Icon name={ok ? 'check' : 'alert'} className={`w-4 h-4 ${ok ? 'text-emerald-300' : 'text-amber-300'}`}/>
        <span className="text-ink font-medium">{t('Cakupan {n}%', { n: cov.score })}</span>
        <span className="text-ink-soft text-xs">{ok ? t('semua poin di muqarrar sudah masuk') : t('dibandingkan dengan teks muqarrar bagian ini')}</span>
      </div>
      {cov.missing.length > 0 && (
        <div className="mt-2">
          <div className="text-[11px] text-amber-200/80 mb-1">{t('Poin yang belum masuk:')}</div>
          <ul dir="rtl" className="tk-mini">{cov.missing.map((m, k) => <li key={k}>{m}</li>)}</ul>
        </div>
      )}
      {cov.wrong.length > 0 && (
        <div className="mt-2">
          <div className="text-[11px] text-rose-300/90 mb-1">{t('Perlu dicek, tidak sesuai muqarrar:')}</div>
          <ul dir="rtl" className="tk-mini">{cov.wrong.map((m, k) => <li key={k}>{m}</li>)}</ul>
        </div>
      )}
    </div>
  );
};

// Judul bab ﴿ … ﴾ dengan tombol ganti nama (berlaku untuk semua judul di bab itu).
// Gaya tulisan talkhis: isi dan kelengkapannya sama, yang berbeda bentuknya.
const TALKHIS_STYLES = [
  ['poin', 'Poin-poin', 'Ringkas per poin berlabel, gaya talkhisan Azhar (bawaan)'],
  ['mulakhkhas', 'Ringkasan lengkap', 'Bernomor أولًا، ثانيًا, poin bertingkat, dan tabel perbandingan'],
  ['paragraf', 'Paragraf', 'Prosa Arab bersambung seperti syarh ringkas'],
  ['tanya', 'Soal-jawab', 'Isi disusun jadi س / ج gaya imtihan tahriri'],
];
const TalkhisStylePicker = ({ value, onChange, disabled, written }) => (
  <div className="mt-4" data-talkhis-style>
    <div className="text-[11px] text-ink-muted mb-1.5">{t('Bentuk tulisan talkhis')}</div>
    <div className="grid sm:grid-cols-2 gap-2">
      {TALKHIS_STYLES.map(([id, label, hint]) => (
        <button key={id} type="button" disabled={disabled} onClick={() => value !== id && onChange(id)} aria-pressed={value === id} data-style={id}
          className={`text-left rounded-xl border px-3 py-2 disabled:opacity-50 ${value === id ? 'border-emerald-400/60 bg-emerald-500/12' : 'border-white/10 hover:border-white/20'}`}>
          <div className={`text-sm font-semibold ${value === id ? 'text-emerald-200' : 'text-ink'}`}>{value === id ? '● ' : ''}{t(label)}</div>
          <div className="text-[11px] text-ink-soft leading-snug">{t(hint)}</div>
        </button>
      ))}
    </div>
    {written && <div className="text-[11px] text-ink-soft mt-1.5">{t('Judul yang sudah ditulis tidak berubah. Pakai "Tulis ulang" di judulnya kalau mau bentuk yang baru.')}</div>}
  </div>
);

const BabHeader = ({ bab, disabled, onRename, items = [], onWriteBab, onSkipBab }) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(bab);
  useEffect(() => { if (!editing) setVal(bab); }, [bab, editing]);
  if (editing) {
    return (
      <form className="flex gap-2 mb-2 max-w-lg mx-auto" onSubmit={(e) => { e.preventDefault(); if (val.trim()) onRename(val.trim()); setEditing(false); }}>
        <input dir="rtl" autoFocus value={val} onChange={e => setVal(e.target.value)} maxLength={80} placeholder="اسم الباب"
          className="flex-1 min-w-0 arabic text-base px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-ink focus:outline-none focus:border-emerald-500/50"/>
        <button className="btn btn-primary text-xs px-4">{t('Simpan')}</button>
        <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost text-xs px-3">{t('Batal')}</button>
      </form>
    );
  }
  return (
    <div className="flex items-center justify-center gap-2 mb-2">
      {bab
        ? <div dir="rtl" className="arabic text-center text-gold-300 text-lg">﴿ {bab} ﴾</div>
        : <div className="text-xs text-ink-soft">{t('Tanpa bab')}</div>}
      <button type="button" disabled={disabled} onClick={() => setEditing(true)} title={bab ? t('Ganti nama bab') : t('Beri nama bab')}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-soft hover:text-ink hover:bg-white/6 disabled:opacity-40">
        <Icon name="pen" className="w-3.5 h-3.5"/>
      </button>
    </div>
  );
};

// Tombol per bab: tulis semua judul bab ini yang belum ditulis, atau lewati/pakai lagi satu bab sekaligus.
const BabActions = ({ items, disabled, canWrite, onWriteBab, onSkipBab }) => {
  const todo = items.filter(x => !x.skip && !x.text);
  const allSkipped = items.length > 0 && items.every(x => x.skip);
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 mb-3" data-bab-actions>
      {!allSkipped && todo.length > 0 && (
        <button type="button" disabled={disabled || !canWrite} onClick={() => onWriteBab(todo.map(x => x.id))} data-bab-write
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 hover:bg-emerald-500/25 disabled:opacity-40">
          <Icon name="sparkles" className="w-3.5 h-3.5"/> {t('Tulis bab ini ({n} judul)', { n: todo.length })}
        </button>
      )}
      <button type="button" disabled={disabled} onClick={() => onSkipBab(!allSkipped)} data-bab-skip
        className="text-xs px-3 py-1.5 rounded-lg border border-white/10 text-ink-muted hover:text-ink disabled:opacity-40">
        {allSkipped ? t('Pakai lagi bab ini') : t('Lewati bab ini')}
      </button>
    </div>
  );
};

// Langkah yang berjalan di judul yang sedang dibuka: [teks tracker, perkiraan detik].
const BUSY_LABEL = {
  write: ['AI mulai menulis talkhis judul ini…', 25],
  check: ['AI memeriksa kelengkapan talkhis ke teks muqarrar…', 20],
  exercise: ['AI menyusun latihan soal…', 25],
  bagan: ['AI menyusun versi bagan…', 20],
};

const GuidedReading = ({ guide, source, askTutor, set, setSet, access }) => {
  const [openTutor, setOpenTutor] = useState(null);
  const Tutor = window.TutorTab;
  const rapi = useMemo(() => isTalkhisMd(set.content), [set.content]);
  return (
  <section className="mx-auto max-w-[48rem] space-y-4 py-2 md:space-y-5 md:py-4" data-guided-reading>
    {guide.sections.map(s => <div key={s.start} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
      {(s.page != null || s.status) && <div className="space-y-1 px-4 pt-4 md:px-7">
        {s.page != null && <p className="text-xs text-ink-soft">{t('Halaman PDF {n}', { n: s.page })}</p>}
        {s.status === 'belum terbaca' && <p className="pb-4 text-sm text-gold-400">{t('Halaman ini belum terbaca.')}</p>}
        {s.status === 'mungkin terpotong' && <p className="text-sm text-gold-400">{t('Teks halaman ini mungkin terpotong.')}</p>}
      </div>}
      {s.text && <>
        {rapi ? <TeksTalkhis md={source.slice(s.start, s.end)} source={set.content} className="px-4 py-4 md:px-7 md:py-5"/>
          : <p dir="rtl" lang="ar" className="arabic break-words px-4 py-4 text-xl leading-[1.9] text-ink md:px-7 md:py-5 md:text-2xl md:leading-[1.9]">{source.slice(s.start, s.end).trim()}</p>}
        <div lang="id" dir="ltr" className="border-t border-emerald-500/15 bg-emerald-500/[0.055] px-4 py-4 md:px-7 md:py-5">
          <p className="mb-2 text-xs font-semibold text-emerald-300">{t('Terjemahan')}</p>
          <AiRichText content={s.text} className="text-ink-muted [&>p:first-child]:mt-0 [&>p:last-child]:mb-0"/>
          {askTutor && Tutor && <button type="button" aria-expanded={openTutor === s.start}
            onClick={() => setOpenTutor(openTutor === s.start ? null : s.start)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-emerald-200 hover:bg-white/5">
            <Icon name="messageSquare" className="h-4 w-4"/> {openTutor === s.start ? t('Tutup tutor') : t('Tanya tutor tentang paragraf ini')}
          </button>}
          {askTutor && Tutor && openTutor === s.start && <div className="mt-4 border-t border-white/10 pt-4">
            <Tutor set={set} setSet={setSet} access={access} paragraph={source.slice(s.start, s.end).trim()}/>
          </div>}
        </div>
      </>}
    </div>)}
  </section>
  );
};

const TopicRow = ({ x, i, open, onToggle, live, busy, busyKind, running, canWrite, sourceNorm, onWrite, onCheck, onEdit, onCopy, onKurasah, onExercise, onTranslate, translating, onBagan }) => {
  const st = live ? 'writing' : stateOf(x);
  const meta = STATE_META[st] || { label: 'Sedang ditulis…', dot: 'bg-emerald-400 animate-pulse', text: 'text-emerald-300' };
  const [renaming, setRenaming] = useState(false);
  const [showTr, setShowTr] = useState(false);
  const trFresh = translationFresh(x);
  // Terjemah yang sudah ada cukup dibuka/ditutup; yang belum ada dibuat dulu lalu langsung dibuka.
  const toggleTr = async () => {
    if (trFresh) { setShowTr(v => !v); return; }
    if (await onTranslate(x)) setShowTr(true);
  };
  const [view, setView] = useState('full');   // 'full' | 'bagan'
  const bgFresh = baganFresh(x);
  const showBagan = view === 'bagan' && bgFresh && !live;
  const makeBagan = async (refresh = false) => { if (await onBagan(x, refresh)) setView('bagan'); };
  const [title, setTitle] = useState(x.title);
  const writesLeft = MAX_WRITES - (x.writes || 0);
  const shown = live ? (x.partial && x.text ? `${x.text}\n${live}` : live) : x.text;
  const disabled = busy || running;
  const btn = 'inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-white/10 bg-white/4 text-ink-muted hover:text-ink hover:border-white/20 disabled:opacity-40';

  return (
    <div className={`rounded-xl border ${open ? 'border-white/15 bg-white/[0.03]' : 'border-white/[0.07]'} ${x.skip ? 'opacity-55' : ''}`}>
      <div className="flex items-center gap-2 pr-3">
        <button onClick={onToggle} className="flex-1 min-w-0 flex items-center gap-3 px-3.5 py-3 text-left">
          <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${meta.dot}`}/>
          <span className="flex-1 min-w-0">
            <span dir="rtl" className={`block text-right arabic text-[17px] leading-snug text-ink ${x.skip ? 'line-through' : ''}`}>{x.title}</span>
            <span className="flex items-center gap-2 text-[11px] mt-0.5">
              <span className={meta.text}>{t(meta.label)}{st === 'incomplete' || st === 'complete' ? ` · ${x.coverage.score}%` : ''}</span>
              <span className="text-ink-soft">{t('± {n} hlm', { n: pages(x) })}</span>
            </span>
          </span>
          <Icon name={open ? 'chevronUp' : 'chevronDown'} className="w-4 h-4 text-ink-soft flex-shrink-0"/>
        </button>
        {!open && !x.skip && !x.text && (
          <button disabled={busy || running || !canWrite} onClick={() => onWrite(x, 'new')} data-topic-write
            className="flex-shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 hover:bg-emerald-500/25 disabled:opacity-40">
            <Icon name="sparkles" className="w-3.5 h-3.5"/> {t('Tulis')}
          </button>
        )}
      </div>

      {open && (
        <div className="px-3.5 pb-4">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {!x.skip && !x.text && <button disabled={disabled || !canWrite} onClick={() => onWrite(x, 'new')} className="btn btn-primary text-xs px-3.5 py-2"><Icon name="sparkles" className="w-3.5 h-3.5"/> {t('Tulis talkhis')}</button>}
            {!x.skip && x.text && st === 'incomplete' && writesLeft > 0 && (
              <button disabled={disabled} onClick={() => onWrite(x, 'complete')} className="btn btn-primary text-xs px-3.5 py-2"><Icon name="sparkles" className="w-3.5 h-3.5"/> {t('Lengkapi')}</button>
            )}
            {!x.skip && x.text && st === 'partial' && <button disabled={disabled} onClick={() => onWrite(x, 'continue')} className={btn}><Icon name="arrowRight" className="w-3.5 h-3.5"/> {t('Lanjutkan')}</button>}
            {!x.skip && x.text && (st === 'unchecked' || st === 'incomplete' || st === 'complete') && (x.checks || 0) < 3 && (
              <button disabled={disabled} onClick={() => onCheck(x)} className={btn}><Icon name="search" className="w-3.5 h-3.5"/> {x.coverage ? t('Cek ulang') : t('Cek kelengkapan')}</button>
            )}
            {!x.skip && x.text && st === 'complete' && writesLeft > 0 && <button disabled={disabled} onClick={() => onWrite(x, 'new')} className={btn}><Icon name="refresh" className="w-3.5 h-3.5"/> {t('Tulis ulang')}</button>}
            {x.text && !live && <button onClick={() => onCopy(x)} className={btn}><Icon name="copy" className="w-3.5 h-3.5"/> {t('Salin')}</button>}
            {x.text && !live && <button onClick={() => onKurasah(x)} className={btn}><Icon name="bookmark" className="w-3.5 h-3.5"/> {t('Ke Kurasah')}</button>}
            {x.text && !live && !x.partial && (
              <button disabled={translating || (!trFresh && disabled)} onClick={toggleTr} className={btn}>
                <Icon name="type" className="w-3.5 h-3.5"/> {translating ? t('Menerjemahkan…') : trFresh && showTr ? t('Tutup terjemah') : t('Terjemah')}
              </button>
            )}
            {x.text && !live && !x.partial && !bgFresh && <button disabled={disabled} onClick={() => makeBagan()} className={btn} data-topic-bagan-make><Icon name="grid" className="w-3.5 h-3.5"/> {t('Buat bagan')}</button>}
            {showBagan && (x.bagan_count || 0) < 3 && <button disabled={disabled} onClick={() => makeBagan(true)} className={btn}><Icon name="refresh" className="w-3.5 h-3.5"/> {t('Buat ulang bagan')}</button>}
            {x.text && !live && !x.partial && !x.exercises && <button disabled={disabled} onClick={() => onExercise(x)} className={btn}><Icon name="target" className="w-3.5 h-3.5"/> {t('Buat latihan')}</button>}
            <button disabled={disabled} onClick={() => setRenaming(r => !r)} className={btn}><Icon name="pen" className="w-3.5 h-3.5"/> {t('Ganti judul')}</button>
            {i > 0 && <button disabled={disabled} onClick={() => onEdit(x, 'merge-prev')} className={btn} title={t('Gabungkan judul ini ke judul di atasnya')}><Icon name="chevronUp" className="w-3.5 h-3.5"/> {t('Gabung ke atas')}</button>}
            <button disabled={disabled} onClick={() => onEdit(x, 'skip')} className={btn}>{x.skip ? t('Pakai lagi') : t('Lewati')}</button>
          </div>
          {renaming && (
            <form className="flex gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); onEdit(x, 'rename', title); setRenaming(false); }}>
              <input dir="rtl" value={title} onChange={e => setTitle(e.target.value)} maxLength={120}
                className="flex-1 min-w-0 arabic text-base px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-ink focus:outline-none focus:border-emerald-500/50"/>
              <button className="btn btn-primary text-xs px-4">{t('Simpan')}</button>
            </form>
          )}
          {live && <AiProgress compact flowing kind="summary" label={t('AI sedang menulis talkhis judul ini…')} detail={t('{n} kata', { n: live.trim().split(/\s+/).length.toLocaleString('id-ID') })} className="mb-3 max-w-md"/>}
          {!live && BUSY_LABEL[busyKind] && (
            <AiProgress compact kind="generic" label={t(BUSY_LABEL[busyKind][0])} eta={BUSY_LABEL[busyKind][1]} className="mb-3 max-w-md"/>
          )}
          {!live && translating && <AiProgress compact kind="terjemah" label={t('Menerjemahkan talkhis…')} className="mb-3 max-w-md"/>}
          {bgFresh && !live && (
            <TalkhisViewSwitch view={view} onChange={setView}/>
          )}
          {showBagan ? <BaganBody bagan={x.bagan}/> : shown
            ? <TalkhisBody md={shown} sourceNorm={live ? null : sourceNorm}/>
            : !x.skip && <p className="text-xs text-ink-soft">{t('Belum ditulis. AI hanya memakai teks muqarrar bagian ini (± {n} halaman).', { n: pages(x) })}</p>}
          {!live && showTr && trFresh && <TranslationBox x={x} busy={translating} onRefresh={() => onTranslate(x, true)}/>}
          {!live && <CoverageBox cov={x.coverage}/>}
          {!live && <ExercisesBox x={x}/>}
          {!live && x.text && writesLeft <= 0 && stateOf(x) === 'incomplete' && (
            <p className="text-[11px] text-ink-soft mt-2">{t('Jatah tulis judul ini sudah habis. Poin yang kurang di atas bisa kamu tambahkan sendiri saat menyalin.')}</p>
          )}
        </div>
      )}
    </div>
  );
};

/* ── Bukan pelanggan: contoh hasil + ajakan berlangganan ──
   Talkhis khusus pelanggan AI Partner (biaya AI-nya besar). Yang belum berlangganan melihat contoh talkhis
   sungguhan supaya tahu hasilnya, lalu diarahkan ke langganan. */
const SAMPLE_TALKHIS = `## ﴿ كتاب الزكاة ﴾
### تعريف الزكاة وحكمها
#### التَّعْرِيفُ
- **تَعْرِيفُ الزَّكَاةِ لُغَةً:** النَّمَاءُ وَالتَّطْهِيرُ.
- **وَاصْطِلَاحًا:**
> اسْمٌ لِمَا يُخْرَجُ عَنْ مَالٍ أَوْ بَدَنٍ عَلَى وَجْهٍ مَخْصُوصٍ
#### الْمَسَائِلُ
- **أَجْمَعُوا عَلَى** وُجُوبِ الزَّكَاةِ فِي الْعَيْنِ وَالزَّرْعِ وَالْمَاشِيَةِ.
- **اخْتَلَفُوا فِي زَكَاةِ الْعُرُوضِ:**
  1. الْجُمْهُورُ: وَاجِبَةٌ.
  2. دَاوُدُ: غَيْرُ وَاجِبَةٍ ← وَدَلِيلُهُ:
> لَيْسَ عَلَى الْمُسْلِمِ فِي عَبْدِهِ وَلَا فَرَسِهِ صَدَقَةٌ
- (الْأَوَاقُ): جَمْعُ أُوقِيَّةٍ، وَهِيَ أَرْبَعُونَ دِرْهَمًا.
#### مَا يُتَوَقَّعُ فِي الِامْتِحَانِ
- **عَرِّفِ الزَّكَاةَ لُغَةً وَاصْطِلَاحًا** ← اذْكُرِ الْمَعْنَيَيْنِ.
- **اذْكُرِ الْخِلَافَ فِي زَكَاةِ الْعُرُوضِ مَعَ الدَّلِيلِ.**`;

const TalkhisLocked = () => {
  useEffect(() => { window.logFunnel?.('paywall', 'talkhis'); }, []);
  const subscribe = () => { window.logFunnel?.('click_pay', 'talkhis'); openAiUpgrade('talkhis'); };
  const html = useMemo(() => talkhisHtml(SAMPLE_TALKHIS), []);
  return (
    <div className="card-glass p-5 md:p-8" style={{ border: '1px solid rgba(201,168,106,0.28)' }}>
      <div className="grid md:grid-cols-2 gap-6 md:gap-8 items-start">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border border-gold-500/25 bg-gold-500/10 text-gold-300 mb-3">
            <Icon name="crown" className="w-3 h-3"/> {t('Khusus pelanggan AI Partner')}
          </div>
          <h3 className="font-display text-xl md:text-2xl font-semibold text-ink mb-1">{t('Talkhis otomatis seluruh muqarrar')}</h3>
          <div dir="rtl" className="arabic text-gold-300/80 text-lg mb-3 text-left md:text-left">تَلْخِيصُ الْمُقَرَّرِ</div>
          <p className="text-sm text-ink-muted leading-relaxed mb-4">
            {t('Upload muqarrarmu, Talqeeh memetakan semua mabahits-nya lalu menulis talkhis berbahasa Arab gaya talkhisan Masisir.')}
            {' '}{t('Tiap judul dicek ke teks muqarrar: yang kurang langsung dilengkapi.')}
          </p>
          <ul className="text-[13px] text-ink-muted space-y-2 mb-5">
            {[
              'فهرس المباحث otomatis dari seluruh muqarrar',
              'Ta\'rif, nash, khilaf + dalil, dan perkiraan soal imtihan per judul',
              'Indikator lengkap/kurang, dicek ke teks muqarrar',
              'Satu catatan rapi di Kurasah + PDF siap cetak',
            ].map(s => (
              <li key={s} className="flex gap-2"><Icon name="check" className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5"/><span>{t(s)}</span></li>
            ))}
          </ul>
          <button onClick={subscribe} className="btn btn-gold text-sm px-6 py-3 w-full md:w-auto">
            {t('Berlangganan AI Partner')} <Icon name="arrowRight" className="w-4 h-4"/>
          </button>
          <p className="text-[11px] text-ink-soft mt-2">{t("Sekalian buka i'rab, tutor, latihan tahriri, dan semua fitur AI Partner.")}</p>
        </div>
        <div className="relative rounded-xl border border-white/10 bg-black/20 p-4 max-h-[420px] overflow-hidden">
          <div className="text-[10px] uppercase tracking-wider text-ink-soft mb-2">{t('Contoh hasil')}</div>
          <div dir="rtl" lang="ar" className="tk-body" style={{ fontSize: 16 }} dangerouslySetInnerHTML={{ __html: html }}/>
          <div className="absolute inset-x-0 bottom-0 h-28 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(var(--surf, 12,12,12),0), var(--bg-0, #0c0c0c))' }}/>
        </div>
      </div>
    </div>
  );
};

// Data talkhis untuk ditampilkan: nama bab & judul lama dibetulkan (lam-alif terbalik).
const viewTalkhis = (raw) => (raw && Array.isArray(raw.topics)
  ? { ...raw, topics: raw.topics.map(x => ({ ...x, bab: fixLamAlef(x.bab), title: fixLamAlef(x.title) })) }
  : null);

/* Jatah talkhis habis. Batas harian: dijelaskan beserta jam bukanya lagi (dari server). Jatah paket: ditawari tambahan
   talkhis (api/_lib/payments.js TALKHIS_ADDONS, harga ditentukan server). Setelah bayar, Mayar mengembalikan pembeli
   ke halaman ini dan pemantau tagihan global (CheckoutWatcher) mengecek lunasnya. */
const TALKHIS_ADDONS = [
  { plan: 'talkhis_1', credits: 1, price: 39000 },
  { plan: 'talkhis_3', credits: 3, price: 99000, best: true },
];
const ADDON_ERRORS = {
  needs_imtihan: 'Tambahan talkhis khusus untuk pemegang Paket Imtihan yang masih aktif.',
  payments_disabled: 'Pembayaran online belum dibuka. Hubungi admin lewat WhatsApp.',
  rate_limited: 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.',
  network: 'Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.',
  payment_provider_down: 'Sistem pembayaran Mayar sedang gangguan. Coba lagi 5–10 menit lagi, atau chat admin lewat WhatsApp.',
  payment_busy: 'Tagihanmu baru saja dibuat. Tunggu 1 menit, lalu tekan bayar lagi.',
};
const TalkhisQuotaCard = ({ quota }) => {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const buy = async (plan) => {
    setBusy(plan);
    setErr('');
    const r = await window.createCheckout(plan);
    if (r.status === 'cancelled') { setBusy(''); return; }  // jendela nomor WhatsApp ditutup
    if (!r.ok || !r.checkout?.link) {
      setBusy('');
      setErr(t(ADDON_ERRORS[r.status] || 'Gagal membuat tagihan. Coba lagi sebentar, atau hubungi admin.'));
      return;
    }
    window.savePendingCheckout?.({ ...r.checkout, at: Date.now(), returnTo: window.location.hash.slice(1) || '/ai-partner' });
    window.location.href = r.checkout.link;
  };
  const daily = quota.scope === 'daily';
  return (
    <div className="text-left rounded-2xl border p-5 mb-3" style={{ borderColor: 'rgba(201,168,106,0.35)', background: 'rgba(201,168,106,0.06)' }}>
      <div className="flex items-center gap-2 mb-2">
        <Icon name={daily ? 'timer' : 'list'}className="w-4 h-4 text-gold-300"/>
        <div className="text-sm font-semibold text-ink">{daily ? t('Batas talkhis hari ini tercapai') : t('Jatah talkhis paketmu sudah habis')}</div>
      </div>
      <p className="text-[13px] text-ink-muted leading-relaxed">{quota.error || quota.message}</p>
      {quota.addon === 'talkhis' && (
        <>
          <div className="grid sm:grid-cols-2 gap-2 mt-4">
            {TALKHIS_ADDONS.map(a => (
              <button key={a.plan} onClick={() => buy(a.plan)} disabled={!!busy}
                className={`rounded-xl border px-4 py-3 text-left transition ${a.best ? 'border-emerald-400/50 bg-emerald-500/10 hover:bg-emerald-500/15' : 'border-white/10 hover:border-white/20'} ${busy && busy !== a.plan ? 'opacity-50' : ''}`}>
                <span className="block text-ink font-medium">+{a.credits} muqarrar{a.best ? <span className="ml-2 text-[10px] uppercase tracking-wider text-emerald-300">{t('Hemat')}</span> : null}</span>
                <span className="block text-[12px] text-ink-muted">
                  {busy === a.plan ? t('Membuat tagihan…') : `${formatRupiah(a.price)}${a.credits > 1 ? ` · ${formatRupiah(Math.round(a.price / a.credits / 1000) * 1000)}/muqarrar` : ''}`}
                </span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-ink-soft mt-2">{t('Sekali bayar lewat QRIS, VA, atau e-wallet. Jatah tambahan berlaku selama Paket Imtihan-mu aktif, tetap maksimal 1 muqarrar dipetakan per hari.')}</p>
          <PurchaseNote className="mt-1"/>
        </>
      )}
      {err && <p className="text-xs text-rose-300 mt-2">{err}</p>}
    </div>
  );
};

const TalkhisTab = ({ set, setSet, access, goTo, askTutor, reading = false }) => {
  const markStudied = () => {
    const owner = window.getSession?.()?.code;
    const now = new Date().toISOString();
    updateStudyProgress(owner, state => ({ ...state, studied: { ...state.studied, [set.id]: now } }));
  };
  const toast = useToast();
  const tk = viewTalkhis(set.talkhis);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState('');
  const tRef = useRef(tk);
  tRef.current = tk;
  const [busy, setBusy] = useState('');          // 'map' | 'write' | 'check' | 'edit' | 'reset'
  const [running, setRunning] = useState(false); // "Tulis semua" sedang berjalan
  const [runInfo, setRunInfo] = useState(null);   // { done, total } selama/sesudah "Tulis semua"
  const [quote, setQuote] = useState(null);       // { count, per, fee, balance, prepaid } menunggu persetujuan pengguna
  const shop = window.useTokens?.();
  const aiStatus = window.useAiStatus ? window.useAiStatus() : {};
  // Akun tanpa batas (bebas kuota) tidak dipotong harga per judul, jadi tidak ditawari kartu biaya.
  const perTopic = aiStatus?.unlimited ? 0 : (shop?.talkhisTopic || 0);       // token per judul (model token); 0 = tidak ada harga tetap
  const stopRef = useRef(false);
  const [openId, setOpenId] = useState(null);
  const [readingId, setReadingId] = useState(null);
  const [upgrade, setUpgrade] = useState('');
  const [mapErr, setMapErr] = useState('');
  const [quota, setQuota] = useState(null);      // jatah talkhis habis (harian atau per paket): { scope, message, addon }
  useEffect(() => {
    const paid = () => setQuota(null);
    window.addEventListener('talqeeh:checkout-paid', paid);
    return () => window.removeEventListener('talqeeh:checkout-paid', paid);
  }, []);
  const [live, pushLive, resetLive] = useLive();
  const isTrial = access.tier !== 'pro';
  const canUse = access.tier === 'pro';

  const apply = (d) => setSet(s => ({ ...s, talkhis: d.talkhis }));
  const lastFail = useRef(null);
  const fail = (d) => { lastFail.current = d; if (d.upgrade) setUpgrade(d.error); else toast.push(d.error || t('Gagal')); return false; };

  const srcNorms = useMemo(() => {
    const m = {};
    (tk?.topics || []).forEach(x => { m[x.id] = norm((set.content || '').slice(x.start, x.end)); });
    return m;
  }, [tk?.topics?.map(x => `${x.id}:${x.start}:${x.end}`).join('|'), set.content]);

  /* Pemetaan: satu bagian per request sampai selesai. */
  const runMap = async () => {
    setBusy('map'); setMapErr(''); setUpgrade(''); setQuota(null);
    for (let guard = 0; guard < 20; guard++) {
      const d = await aiCall('talkhis', { op: 'map', set_id: set.id });
      if (!d.ok) {
        setBusy('');
        if (d.upgrade) setUpgrade(d.error);
        else if (d.scope === 'package' || d.scope === 'daily') setQuota(d);
        else setMapErr(d.error || t('Gagal memetakan'));
        return;
      }
      apply(d);
      if (d.shared) toast.push(t('Talkhis muqarrar ini sudah ada dari sumbangan pelajar lain. Langsung siap, tidak memakai jatahmu.'));
      if (d.talkhis?.stage !== 'map') break;
    }
    setBusy('');
  };

  const check = async (x) => {
    setBusy('check');
    const d = await aiCall('talkhis', { op: 'check', set_id: set.id, topic_id: x.id });
    setBusy('');
    if (!d.ok) return fail(d);
    apply(d);
    return d.talkhis; // hasil terbaru (dipakai write untuk memutuskan perlu dilengkapi atau tidak)
  };

  /* Tulis (atau lengkapi) satu judul, lanjutkan otomatis bila terpotong, lalu cek kelengkapannya. Lengkapi bertingkat:
     draf & lengkapi pertama ditulis model hemat; kalau setelah dicek ulang masih lemah, server memakai model kuat
     untuk lengkapi kedua. */
  const write = async (x, mode) => {
    let latest = await writeOnce(x, mode);
    if (!latest) return false;
    let now = latest.topics?.find(y => y.id === x.id);
    if (mode === 'new' && now && stateOf(now) === 'incomplete' && (now.writes || 0) < MAX_WRITES && !isTrial) {
      latest = await writeOnce(x, 'complete');
      if (!latest) return false;
      now = latest.topics?.find(y => y.id === x.id);
      if (now && stateOf(now) === 'incomplete' && stillWeak(now) && (now.writes || 0) < MAX_WRITES && (now.checks || 0) < 3) {
        return writeOnce(x, 'complete');
      }
    }
    return true;
  };
  const writeOnce = async (x, mode) => {
    setOpenId(x.id);
    setBusy('write');
    let m = mode;
    for (let k = 0; k < 4; k++) {
      resetLive();
      const d = await aiStream('talkhis', { op: 'write', mode: m, set_id: set.id, topic_id: x.id }, (_, full) => pushLive(x.id, full));
      resetLive();
      if (!d.ok) { setBusy(''); return fail(d); }
      apply(d);
      const now = d.talkhis.topics.find(y => y.id === x.id);
      if (!now?.partial) break;
      m = 'continue';
    }
    setBusy('');
    // Tulisan sudah tersimpan. Kalau cek kelengkapannya gagal (jaringan/AI), judul ini tetap dianggap berhasil ditulis;
    // cek bisa diulang dari tombol "Cek kelengkapan".
    return (await check(x)) || true;
  };

  /* "Tulis semua". Model token: harga tetap per judul dibayar DI MUKA (op 'reserve') setelah pengguna melihat total dan menyetujuinya;
     sesudah itu semua langkah (tulis, lanjutan, cek, lengkapi otomatis) tidak memotong token lagi, jadi pasti bisa selesai.
     Judul yang sudah dibayar tetap berlaku bila proses dihentikan. Akun tanpa harga (coba gratis, model lama) langsung menulis. */
  const runWrites = async (list) => {
    stopRef.current = false;
    setRunning(true); setRunInfo({ done: 0, total: list.length });
    let done = 0, streak = 0;
    const failed = [];
    for (const x of list) {
      if (stopRef.current) break;
      let ok = await write(x, 'new');
      // Gagal karena jaringan/AI sesaat: tunggu sebentar lalu coba sekali lagi. Jatah/saldo/upgrade: berhenti, jangan diulang.
      const hard = (d) => d && (d.upgrade || d.httpStatus === 429 || d.scope === 'tokens');
      if (!ok && !hard(lastFail.current) && !stopRef.current) { await new Promise(r => setTimeout(r, 3000)); ok = await write(x, 'new'); }
      if (!ok) {
        failed.push(x.id);
        streak++;
        if (hard(lastFail.current) || streak >= 3) break;
        continue;
      }
      streak = 0;
      done++;
      setRunInfo({ done, total: list.length, failed: failed.length });
    }
    setRunInfo(r => ({ ...(r || { done, total: list.length }), failed: failed.length }));
    setRunning(false);
    window.loadAiStatus?.({ force: true });
  };
  // onlyIds: hanya judul-judul ini (tombol "Tulis bab ini"); kosong = semua judul yang belum ditulis.
  const startAll = async (onlyIds = null) => {
    const only = onlyIds ? new Set(onlyIds) : null;
    const list = (tRef.current?.topics || []).filter(x => !x.skip && !x.text && (!only || only.has(x.id)));
    if (!list.length) return;
    const unpaid = list.filter(x => !x.paid);
    if (isTrial || !perTopic || !unpaid.length) return runWrites(list);
    const st = await window.loadAiStatus?.({ force: true });
    setQuote({ count: unpaid.length, pick: unpaid.length, per: perTopic, fee: unpaid.length * perTopic, balance: typeof st?.tokens?.balance === 'number' ? st.tokens.balance : null, prepaid: list.length - unpaid.length, ids: onlyIds, bab: onlyIds ? (list[0]?.bab || '') : null });
  };
  const confirmQuote = async (partial) => {
    const limit = quote?.pick || 0;
    const ids = quote?.ids || null;
    setQuote(null); setBusy('reserve');
    const d = await aiCall('talkhis', { op: 'reserve', set_id: set.id, partial, limit, ...(ids ? { ids } : {}) });
    setBusy('');
    if (!d.ok) return fail(d);
    apply(d);
    window.loadAiStatus?.({ force: true });
    // Hanya judul yang sudah dibayar yang ditulis (setelah pemesanan sebagian, sisanya menunggu isi ulang). Akun tanpa harga (metered false): semua.
    const idSet = ids ? new Set(ids) : null;
    const all = (d.talkhis?.topics || []).filter(x => !x.skip && !x.text && (!idSet || idSet.has(x.id)));
    await runWrites(d.metered === false ? all : all.filter(x => x.paid));
  };

  const setStyle = async (style) => {
    setBusy('edit');
    const d = await aiCall('talkhis', { op: 'style', style, set_id: set.id });
    setBusy('');
    if (!d.ok) return fail(d);
    apply(d);
    toast.push(t('Gaya talkhis disimpan. Berlaku untuk judul yang ditulis berikutnya.'));
  };
  const skipBab = async (x, skip) => {
    setBusy('edit');
    const d = await aiCall('talkhis', { op: 'edit', edit: 'skip-bab', skip, set_id: set.id, topic_id: x.id });
    setBusy('');
    if (!d.ok) return fail(d);
    apply(d);
  };
  const edit = async (x, kind, title) => {
    setBusy('edit');
    const d = await aiCall('talkhis', { op: 'edit', edit: kind, set_id: set.id, topic_id: x.id, title });
    setBusy('');
    if (!d.ok) return fail(d);
    apply(d);
  };

  const reset = async () => {
    if (!window.confirm(t('Petakan ulang dari awal? Talkhis dan terjemahan Baca Muqarrar di materi ini akan dihapus, termasuk judul yang sudah dibayar. Pemetaan baru memakai 1 kuota talkhis.'))) return;
    setBusy('reset');
    const d = await aiCall('talkhis', { op: 'reset', set_id: set.id });
    setBusy('');
    if (!d.ok) return fail(d);
    apply(d);
  };

  // Catatan Kurasah materi ini (satu catatan untuk semua judul).
  const [noteId, setNoteId] = useState(() => findTalkhisNote(set.id)?.id || null);
  const toKurasah = (list, replace) => {
    try {
      const r = upsertTalkhisNote(set, tk, list, replace);
      setNoteId(r.id);
      return r;
    } catch { toast.push(t('Gagal menyimpan ke Kurasah')); return null; }
  };
  const copied = (ok) => toast.push(ok ? t('Tersalin. Tempel di Word/Docs untuk format lengkap.') : t('Gagal menyalin. Coba lagi.'));
  const onCopy = async (x) => copied(await copyTopic(x));
  const onKurasah = (x) => {
    const r = toKurasah([x], true);
    if (r) toast.push(r.updated ? t('Diperbarui di catatan talkhis Kurasah.') : t('Masuk ke catatan talkhis Kurasah.'));
  };
  const onCopyAll = async () => copied(await copyAll(set, tk));
  // Judul yang sudah ada di catatan (mungkin sudah diedit) tidak ditimpa.
  const onKurasahAll = () => {
    const r = toKurasah(tk.topics.filter(x => !x.skip && x.text), false);
    if (r) toast.push(r.added
      ? (r.kept ? t('{n} judul masuk ke catatan Kurasah ({k} sudah ada, tidak ditimpa).', { n: r.added, k: r.kept }) : t('{n} judul masuk ke catatan Kurasah.', { n: r.added }))
      : t('Semua judul sudah ada di catatan Kurasah.'));
  };

  /* Terjemah satu judul (tidak memblokir tombol lain; satu terjemah berjalan dalam satu waktu). */
  const [translatingId, setTranslatingId] = useState(null);
  const guideRequest = useRef(false);
  const makeGuide = async (x) => {
    if (busy || running || translatingId || guideRequest.current) return false;
    guideRequest.current = true;
    setBusy('guided-reading');
    try {
      const d = await aiCall('talkhis', { op: 'guided-reading', set_id: set.id, topic_id: x.id });
      if (!d.ok) return fail(d);
      apply(d);
      markStudied();
      return true;
    } catch {
      return fail({ error: t('Baca Terarah gagal dimuat. Coba lagi.') });
    } finally {
      guideRequest.current = false;
      setBusy('');
    }
  };
  const translate = async (x, refresh = false) => {
    if (translatingId) return false;
    setTranslatingId(x.id);
    const d = await aiCall('talkhis', { op: 'translate', set_id: set.id, topic_id: x.id, ...(refresh ? { refresh: true } : {}) });
    setTranslatingId(null);
    if (!d.ok) { fail(d); return false; }
    apply(d);
    return true;
  };

  /* Latihan dibuat per judul secara berurutan; mengembalikan data talkhis terbaru (atau null bila gagal di tengah). */
  const makeExercises = async (list, onStep) => {
    let latest = null;
    setBusy('exercise');
    for (let k = 0; k < list.length; k++) {
      onStep?.(k, list.length);
      const d = await aiCall('talkhis', { op: 'exercise', set_id: set.id, topic_id: list[k].id });
      if (!d.ok) { setBusy(''); fail(d); return latest; }
      apply(d);
      latest = d.talkhis;
    }
    setBusy('');
    if (list.length === 1 && latest) setOpenId(list[0].id);
    return latest;
  };

  /* Versi bagan per judul, berurutan (tiap langkah menyimpan seluruh talkhis, jadi tidak boleh bersamaan). Mengembalikan data terbaru. */
  const makeBagans = async (list, { refresh = false, onStep } = {}) => {
    let latest = null;
    setBusy('bagan');
    for (let k = 0; k < list.length; k++) {
      onStep?.(k, list.length);
      const d = await aiCall('talkhis', { op: 'bagan', set_id: set.id, topic_id: list[k].id, ...(refresh ? { refresh: true } : {}) });
      if (!d.ok) { setBusy(''); fail(d); return latest; }
      apply(d);
      latest = d.talkhis;
    }
    setBusy('');
    return latest;
  };
  const baganable = (tt) => (tt?.topics || []).filter(x => !x.skip && x.text && !x.partial);

  const missingExercises = (tt) => (tt?.topics || []).filter(x => !x.skip && x.text && !x.partial && !x.exercises);
  const download = async (prefs) => {
    // Jendela dibuka langsung saat diklik (kalau menunggu proses dulu, browser memblokirnya sebagai pop-up).
    const w = window.open('', '_blank');
    if (!w) { toast.push(t('Jendela unduhan diblokir browser. Izinkan pop-up untuk Talqeeh lalu coba lagi.')); return; }
    w.document.write(`<p style="font-family:system-ui;padding:24px;color:var(--t-4, #555)">${t('Menyiapkan PDF talkhisan…')}</p>`);
    let cur = tk;
    if (prefs.isi === 'bagan') {
      const list = prefs.baganAll ? baganable(tk).filter(x => !baganFresh(x)) : [];
      if (list.length) {
        const latest = await makeBagans(list, { onStep: (k, n) => setPdfBusy(t('Membuat bagan {k}/{n}…', { k: k + 1, n })) });
        if (latest) cur = viewTalkhis(latest);
        setPdfBusy('');
      }
      if (printBagan(set, cur, prefs, w) === false) toast.push(t('Belum ada bagan yang jadi. Coba lagi sebentar.'));
      setPdfOpen(false);
      return;
    }
    const missing = prefs.exercises ? missingExercises(tk) : [];
    if (missing.length) {
      const latest = await makeExercises(missing, (k, n) => setPdfBusy(t('Membuat latihan {k}/{n}…', { k: k + 1, n })));
      if (latest) cur = viewTalkhis(latest);
      setPdfBusy('');
    }
    const r = printTalkhis(set, cur, prefs, w);
    if (r === false) toast.push(t('Belum ada judul yang ditulis.'));
    setPdfOpen(false);
  };

  if (!canUse) return reading ? (
    <div className="card-glass p-6 space-y-3">
      <h3 className="font-display text-xl font-semibold text-ink">{t('Baca Terarah')}</h3>
      <p className="text-sm text-ink-muted">{t('Baca teks muqarrar dan terjemahan Indonesia sesuai urutan sumber dengan AI Partner.')}</p>
      <button onClick={() => openAiUpgrade('talkhis')} className="btn btn-gold text-sm px-5 py-2.5">{t('Lihat akses AI Partner')}</button>
    </div>
  ) : <TalkhisLocked/>;

  /* Belum ada talkhis / pemetaan terputus */
  if (!tk || tk.stage === 'map') {
    const mapping = busy === 'map' || (tk && tk.stage === 'map');
    const step = tk?.map_step || 0, steps = tk?.map_steps || 0;
    return (
      <div>
        {upgrade && <div className="mb-4"><UpgradeCard compact message={upgrade}/></div>}
        <div className="card-glass p-6 md:p-10">
          <div className="max-w-xl mx-auto text-center">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-emerald-500/12 border border-emerald-500/25">
              <Icon name="list" className="w-6 h-6 text-emerald-300"/>
            </div>
            <h3 className="font-display text-xl font-semibold text-ink mb-1">{reading ? t('Baca Terarah') : t('Talkhis otomatis')}</h3>
            {reading ? <p className="text-sm text-ink-muted leading-relaxed mb-5">
              {t('Petakan muqarrar, lalu pilih subbab untuk membaca teks asli dan terjemahannya. Peta yang sama juga dipakai di Talkhis.')}
            </p> : <>
            <div dir="rtl" className="arabic text-gold-300/80 text-lg mb-3">تَلْخِيصُ الْمُقَرَّرِ</div>
            <p className="text-sm text-ink-muted leading-relaxed mb-5">
              {t('Seluruh muqarrarmu dipetakan jadi daftar mabahits. Tiap judul ditalkhis dalam bahasa Arab gaya talkhisan Masisir, hanya dari teks muqarrarnya sendiri, lalu dicek: ada poin yang terlewat atau tidak. Yang kurang bisa langsung dilengkapi.')}
            </p>
            <ol className="text-left text-[13px] text-ink-muted space-y-1.5 max-w-sm mx-auto mb-6">
              <li><b className="text-ink">1.</b> {t('AI membaca muqarrar dan menyusun')} <span dir="rtl" className="arabic text-gold-300/90">فهرس المباحث</span></li>
              <li><b className="text-ink">2.</b> {t('Kamu cek daftarnya: ganti judul, gabung, atau lewati')}</li>
              <li><b className="text-ink">3.</b> {t('Tiap judul ditalkhis lalu dicek kelengkapannya')}</li>
              <li><b className="text-ink">4.</b> {t('Unduh PDF siap cetak')}</li>
            </ol>
            </>}
            {mapping && busy === 'map' ? (
              <div className="max-w-sm mx-auto">
                <div className="flex items-center justify-center gap-2 text-sm text-ink-muted mb-3">
                  <span className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin"/>
                  {steps ? t('Membaca bagian {k} dari {n}…', { k: Math.min(step + 1, steps), n: steps }) : t('Mulai membaca muqarrar…')}
                </div>
                {steps > 0 && (
                  <div className="flex gap-1 justify-center">
                    {Array.from({ length: steps }, (_, k) => <span key={k} className={`h-1.5 flex-1 max-w-[40px] rounded-full ${k < step ? 'bg-emerald-400' : k === step ? 'bg-emerald-400/50 animate-pulse' : 'bg-white/10'}`}/>)}
                  </div>
                )}
                <AiProgress compact kind="generic" eta={90} streamed={steps > 0 ? step / steps : undefined} label={steps ? t('Memetakan mabahits · bagian {k} dari {n}', { k: Math.min(step + 1, steps), n: steps }) : t('Memetakan mabahits muqarrar')} className="mt-3 text-left"/>
                <p className="text-[11px] text-ink-soft mt-2">{t('Jangan tutup halaman ini.')}</p>
              </div>
            ) : (
              <>
                {mapErr && <p className="text-xs text-rose-300 mb-3">{mapErr}</p>}
                {quota && <TalkhisQuotaCard quota={quota}/>}
                {!quota && <button onClick={runMap} className="btn btn-primary text-sm px-6 py-3">
                  <Icon name="sparkles" className="w-4 h-4"/> {tk ? t('Lanjutkan pemetaan') : t('Petakan mabahits')}
                </button>}
                <p className="text-[11px] text-ink-soft mt-3">
                  {isTrial ? t('Coba gratis: pemetaan + talkhis {n} judul.', { n: TRIAL_TOPICS }) : t('Memakai 1 kuota talkhis untuk seluruh muqarrar ini, kecuali talkhisnya sudah ada dari sumbangan pelajar lain.')}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (reading) {
    const groups = groupByBab(tk.topics.filter(x => !x.skip));
    return (
      <div className="space-y-4" data-read-muqarrar>
        <header>
          <h3 className="font-display text-xl font-semibold text-ink">{t('Baca Terarah')}</h3>
          <p className="text-sm text-ink-muted mt-1">{t('Pilih subbab untuk membaca teks Arab diikuti terjemahan Indonesia.')}</p>
        </header>
        {upgrade && <UpgradeCard compact message={upgrade}/>}
        {!groups.length && <p className="card-glass p-4 text-sm text-ink-muted">{t('Aktifkan kembali judul di tab Talkhis untuk membacanya.')}</p>}
        {groups.map(group => (
          <section key={group.items[0].x.id} className="space-y-2">
            {group.bab && <h4 dir="auto" className="arabic text-lg text-gold-300">{group.bab}</h4>}
            {group.items.map(({ x }) => {
              const open = readingId === x.id;
              const format = x.reading_guide?.format;
              const currentGuide = format === 'arab-id-paragraph-short';
              const guide = currentGuide || format === 'arab-id-paragraph-simple' || format === 'arab-id-paragraph' ? x.reading_guide : null;
              return (
                <div key={x.id} className="rounded-xl border border-white/10 bg-white/[0.03]">
                  <button type="button" aria-expanded={open} className="w-full flex items-center gap-3 p-3.5 text-ink"
                    onClick={() => {
                      setReadingId(open ? null : x.id);
                      if (!open && guide) markStudied();
                    }}>
                    <Icon name="bookOpen" className="w-4 h-4 shrink-0 text-emerald-300"/>
                    <span dir="auto" className="arabic flex-1 text-start text-lg break-words">{x.title}</span>
                    <Icon name={open ? 'chevronUp' : 'chevronDown'} className="w-4 h-4 shrink-0 text-ink-soft"/>
                  </button>
                  {open && <div className="px-3.5 pb-3.5">
                    {!currentGuide && (busy === 'guided-reading'
                      ? <p role="status" className="text-sm text-ink-muted">{t('Menyusun terjemahan sesuai urutan muqarrar…')}</p>
                      : <button disabled={!!busy || running || !!translatingId} onClick={() => makeGuide(x)} className="btn btn-primary text-xs px-4 py-2">{guide ? t('Pecah terjemahan per paragraf') : t('Buat terjemahan')}</button>)}
                    {guide && <GuidedReading key={x.id} guide={guide} source={(set.content || '').slice(x.start, x.end)} askTutor={askTutor} set={set} setSet={setSet} access={access}/>}
                  </div>}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    );
  }

  /* Daftar judul + talkhis */
  const active = tk.topics.filter(x => !x.skip);
  const weight = (arr) => arr.reduce((n, x) => n + (x.end - x.start), 0);
  const total = Math.max(1, weight(active));
  const written = active.filter(x => x.text);
  const complete = active.filter(x => stateOf(x) === 'complete');
  const pctWritten = Math.round((weight(written) / total) * 100);
  const pctComplete = Math.round((weight(complete) / total) * 100);
  const todo = active.filter(x => !x.text);
  const trialLeft = isTrial ? Math.max(0, TRIAL_TOPICS - tk.topics.filter(x => x.writes > 0).length) : Infinity;
  const groups = groupByBab(tk.topics);

  return (
    <div>
      {upgrade && <div className="mb-4"><UpgradeCard compact message={upgrade}/></div>}

      {/* Ringkasan kelengkapan */}
      <div className="card-glass p-4 md:p-5 mb-4">
        {tk.shared && (
          <div className="flex items-start gap-2 text-xs text-emerald-200/90 mb-3 pb-3 border-b border-white/[0.06]">
            <Icon name="heart" className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-emerald-300"/>
            <span>{t('Talkhis ini berasal dari muqarrar yang sama yang disumbangkan pelajar lain dan diperiksa admin. Tidak memakai jatah talkhismu. Judul yang belum ditalkhis bisa kamu tulis seperti biasa.')}</span>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 mb-2 flex-wrap">
          <div className="text-sm text-ink font-medium">
            {t('{k} dari {n} judul lengkap', { k: complete.length, n: active.length })}
            <span className="text-ink-soft font-normal"> · {t('{p}% muqarrar sudah ditalkhis', { p: pctWritten })}</span>
          </div>
          <div className="text-[11px] text-ink-soft">{tk.topics.length - active.length > 0 ? t('{n} judul dilewati', { n: tk.topics.length - active.length }) : ''}</div>
        </div>
        <div className="h-2 rounded-full bg-white/8 overflow-hidden flex">
          <div className="h-full bg-emerald-400" style={{ width: `${pctComplete}%` }}/>
          <div className="h-full bg-amber-400/70" style={{ width: `${Math.max(0, pctWritten - pctComplete)}%` }}/>
        </div>
        <div className="flex items-center gap-3 mt-2 text-[11px] text-ink-soft flex-wrap">
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400"/>{t('lengkap (sudah dicek)')}</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400/70"/>{t('sudah ditulis, ada yang kurang/belum dicek')}</span>
        </div>
        <TalkhisStylePicker value={tk.style || 'poin'} disabled={!!busy || running} written={written.length > 0} onChange={setStyle}/>
        {quote && (
          <div className="mt-3 rounded-xl border border-gold-500/35 bg-gold-500/[0.07] px-4 py-3.5 text-sm text-ink" data-talkhis-quote>
            <div className="font-semibold">{t('Talkhis {n} judul', { n: quote.pick })}{quote.bab != null ? <> {t('dari bab')} <span dir="rtl" className="arabic">{quote.bab || t('ini')}</span></> : ''} · {t('{n} token', { n: (quote.pick * quote.per).toLocaleString('id-ID') })}</div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5" data-quote-pick>
              <span className="text-xs text-ink-muted mr-1">{t('Berapa judul yang ditulis sekarang?')}</span>
              {[...new Set([5, 10, 20, quote.count].filter(n => n <= quote.count))].map(n => (
                <button key={n} onClick={() => setQuote(q => ({ ...q, pick: n }))} data-quote-n={n}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border ${quote.pick === n ? 'bg-emerald-400 text-black border-emerald-400' : 'border-white/15 text-ink-muted hover:text-ink'}`}>{n === quote.count ? t('Semua ({n})', { n }) : n}</button>
              ))}
            </div>
            <div className="text-xs text-ink-muted mt-2 leading-relaxed">
              {t('{n} judul × {per} token, dimulai dari judul teratas yang belum ditulis. Sudah termasuk menulis, mengecek kelengkapan, dan melengkapi otomatis sampai selesai: tidak ada potongan lagi setelah ini. Sisanya bisa ditulis nanti dengan menekan tombol ini lagi.', { n: quote.pick, per: quote.per.toLocaleString('id-ID') })}
              {quote.prepaid > 0 && <> {t('{n} judul lain sudah dibayar sebelumnya.', { n: quote.prepaid })}</>}
              {quote.balance != null && <> {t('Saldomu {n} token.', { n: quote.balance.toLocaleString('id-ID') })}</>}
            </div>
            {quote.balance != null && quote.balance < quote.pick * quote.per ? (
              <div className="mt-2.5">
                <div className="text-xs text-amber-300 mb-2">{t('Saldo kurang {n} token untuk {k} judul.', { n: (quote.pick * quote.per - quote.balance).toLocaleString('id-ID'), k: quote.pick })}</div>
                <div className="flex flex-wrap gap-2">
                  {Math.min(quote.pick, Math.floor(quote.balance / quote.per)) > 0 && (
                    <button onClick={() => confirmQuote(true)} className="btn btn-primary text-xs px-4 py-2" data-quote-partial>{t('Tulis {k} judul pertama ({n} token)', { k: Math.min(quote.pick, Math.floor(quote.balance / quote.per)), n: (Math.min(quote.pick, Math.floor(quote.balance / quote.per)) * quote.per).toLocaleString('id-ID') })}</button>
                  )}
                  <button onClick={() => { setQuote(null); window.openAiUpgrade?.('tokens'); }} className="btn btn-gold text-xs px-4 py-2">{t('Isi token')}</button>
                  <button onClick={() => setQuote(null)} className="btn btn-ghost text-xs px-4 py-2">{t('Batal')}</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 mt-2.5">
                <button onClick={() => confirmQuote(false)} className="btn btn-primary text-xs px-4 py-2" data-quote-ok>{t('Mulai ({n} token)', { n: (quote.pick * quote.per).toLocaleString('id-ID') })}</button>
                <button onClick={() => setQuote(null)} className="btn btn-ghost text-xs px-4 py-2">{t('Batal')}</button>
              </div>
            )}
          </div>
        )}
        {runInfo && (running || runInfo.done > 0 || runInfo.failed > 0) && (
          <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-ink-muted leading-relaxed" data-talkhis-run>
            {t('{k} dari {n} judul selesai', { k: runInfo.done, n: runInfo.total })}{runInfo.failed ? ` · ${t('{n} judul gagal (koneksi atau AI sedang sibuk)', { n: runInfo.failed })}` : ''}{!running && runInfo.done < runInfo.total ? `. ${t('Judul sisanya sudah dibayar: tekan "Tulis judul yang belum" lagi untuk melanjutkan tanpa biaya tambahan.')}` : ''}
          </div>
        )}
        {running && <p className="text-[11px] text-ink-soft mt-2">{t('Biarkan layar menyala dan jangan tutup halaman ini sampai selesai. Kalau terputus, tekan "Tulis judul yang belum" lagi: judul yang sudah dibayar atau selesai tidak dibayar dua kali.')}</p>}
        <div className="flex flex-wrap gap-2 mt-4">
          {running ? (
            <button onClick={() => { stopRef.current = true; }} className="btn btn-ghost text-xs px-4 py-2.5">{t('Berhenti setelah judul ini')}</button>
          ) : todo.length > 0 && trialLeft > 0 && (
            <button disabled={!!busy} onClick={() => startAll()} className="btn btn-primary text-xs px-4 py-2.5">
              <Icon name="sparkles" className="w-3.5 h-3.5"/> {t('Tulis judul yang belum ({n})', { n: isTrial ? Math.min(todo.length, trialLeft) : todo.length })}{!isTrial && perTopic ? ` · ${t('{n} token', { n: (todo.filter(x => !x.paid).length * perTopic).toLocaleString('id-ID') })}` : ''}
            </button>
          )}
          <KanvasButton disabled={!written.length || running} open={() => window.openKanvas({
            key: `talkhis:${set.id}`, title: `Talkhis · ${set.title}`, md: allMarkdown(tk), kind: 'talkhis', setId: set.id, tags: ['talkhis-kanvas'],
            onAsk: askTutor ? (x) => askTutor(`Tolong jelaskan bagian talkhis ini dengan bahasa yang mudah, lalu beri contoh:\n\n«${x}»`) : null,
            onCards: (cards) => setSet(s => ({ ...s, flashcards: cards })),
          })}/>
          <button disabled={!written.length || running || !!busy} onClick={() => setPdfOpen(true)} className="btn btn-ghost text-xs px-4 py-2.5 disabled:opacity-40">
            <Icon name="download" className="w-3.5 h-3.5"/> {t('Unduh PDF')}
          </button>
          <button disabled={!written.length || running} onClick={onCopyAll} className="btn btn-ghost text-xs px-4 py-2.5 disabled:opacity-40">
            <Icon name="copy" className="w-3.5 h-3.5"/> {t('Salin semua')}
          </button>
          <button disabled={!written.length || running} onClick={onKurasahAll} className="btn btn-ghost text-xs px-4 py-2.5 disabled:opacity-40">
            <Icon name="bookmark" className="w-3.5 h-3.5"/> {t('Simpan semua ke Kurasah')}
          </button>
          <button
            onClick={() => window.launchBattleFromSet?.(set)}
            className="btn btn-ghost text-xs px-4 py-2.5 flex items-center gap-1.5"
          >
            <Icon name="gamepad" className="w-4 h-4"/>
            <span>{t('Uji di Talqeeh Boardgame')}</span>
          </button>
          {noteId && (
            <button onClick={() => navigate('/kurasah?id=' + noteId)} className="btn btn-ghost text-xs px-4 py-2.5 border-emerald-600/35 text-emerald-200">
              <Icon name="bookOpen" className="w-3.5 h-3.5"/> {t('Buka di Kurasah')}
            </button>
          )}
          {!isTrial && <button disabled={!!busy || running} onClick={reset} className="text-xs text-ink-soft hover:text-ink px-2 py-2.5 disabled:opacity-40">{t('Petakan ulang')}</button>}
        </div>
        {written.length === 0 && (
          <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[13px] text-ink-muted leading-relaxed" data-talkhis-howto>
            <div className="font-semibold text-ink mb-1">{t('Yang di bawah ini baru daftar judul, belum penjabarannya')}</div>
            <ol className="list-decimal pl-5 space-y-0.5">
              <li><b className="text-ink">{t('Cek daftar judul.')}</b> {t('Yang tidak diujikan, pilih "Lewati". Judul yang terlalu kecil, pilih "Gabung ke atas".')}</li>
              <li><b className="text-ink">{t('Tulis penjabarannya.')}</b> {t('Tekan "Tulis" di judul yang kamu mau, atau "Tulis judul yang belum" di atas dan pilih berapa judul sekaligus.')}</li>
              <li><b className="text-ink">{t('Cek hasilnya.')}</b> {t('Setiap judul dicek kelengkapannya, lalu kamu bisa menyalin, menerjemahkan, atau membuat latihan.')}</li>
            </ol>
          </div>
        )}
        {written.length > 0 && todo.length > 0 && !running && (
          <p className="text-[12px] text-ink-muted mt-3 leading-relaxed" data-talkhis-remaining>
            {t('Baru {k} judul yang dijabarkan. Masih ada {n} judul yang belum ditulis. Tekan "Tulis" di judulnya, atau "Tulis judul yang belum" di atas.', { k: written.length, n: todo.length })}
          </p>
        )}
        {isTrial && trialLeft === 0 && todo.length > 0 && (
          <p className="text-[12px] text-gold-300/90 mt-3">{t('Jatah coba gratis ({n} judul) sudah dipakai.', { n: TRIAL_TOPICS })} <button onClick={openAiUpgrade} className="underline">{t('Berlangganan')}</button> {t('untuk men-talkhis seluruh muqarrar.')}</p>
        )}
      </div>

      {/* فهرس المباحث */}
      <div className="space-y-5">
        {groups.map((g, gi) => (
          <div key={gi}>
            {(g.bab || groups.length > 1) && <BabHeader bab={g.bab} disabled={!!busy || running} onRename={(name) => edit(g.items[0].x, 'rename-bab', name)}/>}
            {groups.length > 1 && (
              <BabActions items={g.items.map(({ x }) => x)} disabled={!!busy || running} canWrite={!isTrial || trialLeft > 0}
                onWriteBab={(ids) => startAll(ids)} onSkipBab={(skip) => skipBab(g.items[0].x, skip)}/>
            )}
            <div className="space-y-2">
              {g.items.map(({ x, i }) => (
                <TopicRow key={x.id} x={x} i={i} open={openId === x.id} onToggle={() => {
                  if (openId !== x.id && x.text) markStudied();
                  setOpenId(openId === x.id ? null : x.id);
                }}
                  live={live && live.id === x.id ? live.text : null} busy={!!busy} busyKind={openId === x.id ? busy : ''} running={running}
                  canWrite={!isTrial || x.writes > 0 || trialLeft > 0} sourceNorm={srcNorms[x.id]}
                  onWrite={write} onCheck={check} onEdit={edit} onCopy={onCopy} onKurasah={onKurasah} onExercise={(x) => makeExercises([x])}
                  onTranslate={translate} translating={translatingId === x.id} onBagan={(x, refresh) => makeBagans([x], { refresh })}/>
              ))}
            </div>
          </div>
        ))}
      </div>
      {pdfOpen && (
        <TalkhisPdfDialog busy={pdfBusy} layout={tk.style === 'mulakhkhas' ? 'ringkas' : 'klasik'} onClose={() => setPdfOpen(false)} onDownload={download}
          exercises={{ missing: missingExercises(tk).length }}
          bagan={{ ready: baganable(tk).filter(baganFresh).length, missing: baganable(tk).filter(x => !baganFresh(x)).length }}/>
      )}
      {window.SelfTestNudge && <window.SelfTestNudge goTo={goTo} kind="talkhis"/>}
      {window.BattleStudyBanner && <window.BattleStudyBanner set={set} />}
      <p className="text-[11px] text-ink-soft mt-5 leading-relaxed">
        {t('Talkhis ditulis AI dari teks muqarrarmu dan dicek otomatis, tapi tetap cocokkan dengan muqarrar dan catatan duktur sebelum dihafal.')}
        {' '}{t('Nash bergaris putus-putus artinya tidak ditemukan persis di muqarrar.')}
      </p>
    </div>
  );
};

Object.assign(window, { TalkhisTab, talkhisHtml, printTalkhisDoc, copyTalkhisDoc, TalkhisPdfDialog, printBaganDoc, BaganBody, TalkhisViewSwitch });
