/* Merapikan markdown dari AI sebelum digambar (AiRichText, AiInline). AI sering menulis markdown yang hampir benar, dan
   satu tanda yang meleset membuat bintang, garis tabel, atau "##" tampil mentah. Fungsi murni; tes: scripts/ai-markdown.test.mjs. */

export const ARABIC_CHAR = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
export const ARABIC_RUN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿](?:[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿\s،؛؟«»٠-٩]*[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿])?/g;
const INVISIBLE = /[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
// "\n" yang tertulis sebagai huruf, bukan perintah LaTeX (\neq, \ne, \nu, \not, \nabla).
const NEWLINE_TEXT = /\\n(?!(?:eq|e|u|ot|abla|mid)\b)/g;
const FENCE = /^\s*(```|~~~)/;
const PIPE_ROW = /^\s*\|.*\|\s*$/;
const PIPE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

const LATEX = [
  [/\\(?:long)?rightarrow|\\to\b/g, '→'], [/\\(?:long)?leftarrow/g, '←'], [/\\Rightarrow|\\implies/g, '⇒'], [/\\leftrightarrow/g, '↔'],
  [/\\times/g, '×'], [/\\div/g, '÷'], [/\\cdot/g, '·'], [/\\leq?\b/g, '≤'], [/\\geq?\b/g, '≥'], [/\\neq?\b/g, '≠'], [/\\approx/g, '≈'],
  [/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2'], [/\\(?:text|mathrm|textbf|mathbf)\{([^{}]*)\}/g, '$1'], [/\\%/g, '%'],
];
const plainMath = (s) => LATEX.reduce((x, [re, to]) => x.replace(re, to), s);
// Rumus LaTeX ("$\rightarrow$", "\(…\)") → tanda biasa. Tanda $ untuk uang tidak disentuh (tidak ada garis miring terbaliknya).
const cleanMath = (s) => (/\\/.test(s)
  ? plainMath(s.replace(/\$\$?([^$\n]*\\[^$\n]*)\$\$?/g, (_, x) => plainMath(x).trim()).replace(/\\[([]\s*(.*?)\s*\\[)\]]/g, '$1'))
  : s);

const outsideCode = (line, fn) => line.split(/(`[^`\n]+`)/).map((p, i) => (i % 2 ? p : fn(p))).join('');

/* Tebal ditulis langsung sebagai <strong>. Aturan markdown menolak "**Istilah:**kata" dan "** kata **", padahal AI sering
   menulis begitu (terutama di sekitar huruf Arab), jadi bintangnya tampil mentah. Tanda yang tidak berpasangan dibuang. */
const boldLine = (line) => {
  if (!line.includes('**') || /^\s*\*{3,}\s*$/.test(line)) return line;
  const tidy = line.replace(/\*\*\*\s*([^*\n]+?)\s*\*\*\*/g, '<strong><em>$1</em></strong>');
  return outsideCode(tidy, part => part.replace(/\*\*([^\n]*?)\*\*/g, (_, x) => {
    const inner = x.trim();
    if (!inner) return '';
    return `${/^\s/.test(x) ? ' ' : ''}<strong>${inner}</strong>${/\s$/.test(x) ? ' ' : ''}`;
  }).replace(/\*\*/g, '').replace(/:<\/strong>(?=[\p{L}\d])/gu, ':</strong> '));
};

const cells = (row) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).length;

// Tabel: garis pemisah kepala dilengkapi, baris kosong di tengah dibuang, dan diberi jarak dari teks di atas & bawahnya.
const fixTables = (lines) => {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!PIPE_ROW.test(lines[i])) { out.push(lines[i]); continue; }
    const rows = [];
    let j = i;
    while (j < lines.length) {
      if (PIPE_ROW.test(lines[j]) || (rows.length && PIPE_RULE.test(lines[j]) && lines[j].includes('|'))) { rows.push(lines[j].trim()); j++; }
      // Baris kosong di tengah tabel dilewati, kecuali sesudahnya kepala tabel baru (diikuti garis pemisah).
      else if (!lines[j].trim() && PIPE_ROW.test(lines[j + 1] || '') && (PIPE_RULE.test(lines[j + 1]) || !PIPE_RULE.test(lines[j + 2] || ''))) j++;
      else break;
    }
    if (rows.length < 2) { out.push(lines[i]); continue; }
    const body = rows.filter(r => !PIPE_RULE.test(r));
    if (!body.length) { i = j - 1; continue; }
    if (out.length && out[out.length - 1].trim()) out.push('');
    out.push(body[0], `|${' --- |'.repeat(cells(body[0]))}`, ...body.slice(1), '');
    i = j - 1;
  }
  return out;
};

export const tidyAiMarkdown = (raw) => {
  let text = String(raw || '').replace(/\r\n?/g, '\n').replace(INVISIBLE, '');
  // Seluruh jawaban dibungkus ```markdown … ``` → isinya saja.
  const wrapped = text.trim().match(/^```(?:markdown|md)[ \t]*\n([\s\S]*?)\n?```$/i);
  if (wrapped) text = wrapped[1];
  // "\n" yang tertulis sebagai huruf (sisa JSON) → baris baru. "\nu", "\neq" (LaTeX) tidak ikut.
  text = text.replace(NEWLINE_TEXT, '\n');

  let code = false;
  const lines = text.split('\n').map(line => {
    if (FENCE.test(line)) { code = !code; return { line, code: true }; }
    if (code) return { line, code: true };
    const l = cleanMath(line)
      .replace(/^(\s*>?\s*)(#{2,6})(?=[^\s#])/, '$1$2 ')          // "##Judul"
      .replace(/^(\s*>?\s*)[•●▪◦‣·]\s*(?=\S)/, '$1- ')             // butir selain "-"
      .replace(/^(\s*)[-–](?=[\p{L}*])/u, '$1- ')                  // "-teks"
      .replace(/^(\s*)[–—]\s+(?=\S)/, '$1- ');
    return { line: boldLine(l), code: false };
  });

  // Tabel dan jarak kutipan hanya diurus di luar blok kode.
  const out = [];
  for (let i = 0; i < lines.length;) {
    if (lines[i].code) { out.push(lines[i].line); i++; continue; }
    const chunk = [];
    while (i < lines.length && !lines[i].code) { chunk.push(lines[i].line); i++; }
    for (const line of fixTables(chunk)) {
      const prev = out[out.length - 1] || '';
      // Kalimat biasa tepat di bawah kutipan ikut terseret masuk kotak kutipan; beri jarak.
      if (/^\s*>/.test(prev) && line.trim() && !/^\s*>/.test(line) && !/^\s*(?:[-*]\s+)?↳/.test(line)) out.push('');
      // "↳ terjemah" di bawah kutipan ditandai sebagai bagian kutipan, supaya baris sesudahnya tahu kutipannya belum putus.
      out.push(/^\s*>/.test(prev) && /^\s*(?:[-*]\s+)?↳/.test(line) ? `> ${line.trim().replace(/^[-*]\s+/, '')}` : line);
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
};

/* Teks pendek (poin, tips, pembahasan) → potongan { text, bold } per baris; tanda markdown lain dibuang. */
export const inlineParts = (raw) => {
  const text = cleanMath(String(raw || '').replace(/\r\n?/g, '\n').replace(INVISIBLE, '').replace(NEWLINE_TEXT, '\n'))
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/?(?:b|strong|i|em|u|p|span)>/gi, '')
    .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*•]\s+)/gm, '')
    .replace(/`([^`\n]+)`/g, '$1').replace(/(\*\*[^*\n]*:\*\*)(?=[\p{L}\d])/gu, '$1 ').trim();
  const out = [];
  text.split('\n').filter((l, i, all) => l.trim() || (i > 0 && i < all.length - 1)).forEach((line, n) => {
    if (n) out.push({ br: true });
    line.split(/\*\*([^\n]*?)\*\*/).forEach((part, i) => {
      const clean = part.replace(/\*\*/g, '').replace(/(^|[\s(«"“])\*(\S(?:[^*\n]*\S)?)\*(?=$|[\s).,;:!?»"”،؛؟])/g, '$1$2');
      if (clean) out.push({ text: clean, bold: i % 2 === 1 });
    });
  });
  return out;
};

const LATIN = /[A-Za-z]/;
export const ARABIC_JOIN = /^[\s:،؛]+$/;   // penghubung di antara dua potongan Arab yang masih satu ungkapan

/* Potongan inlineParts → kelompok { ar, items: [{ text, bold }] }. Potongan Arab yang bersambung (misalnya **الإجماع:** حجة)
   digabung dalam satu kelompok supaya urutannya dari kanan; kalau dipisah, potongan kedua malah tampil di kanan. */
export const inlineGroups = (raw) => {
  const lines = [[]];
  inlineParts(raw).forEach(p => (p.br ? lines.push([]) : lines[lines.length - 1].push(p)));
  const out = [];
  lines.forEach((parts, n) => {
    if (n) out.push({ br: true });
    const whole = parts.map(p => p.text).join('');
    if (ARABIC_CHAR.test(whole) && !LATIN.test(whole)) { out.push({ ar: true, items: parts }); return; }
    const atoms = [];
    parts.forEach(({ text, bold }) => {
      let last = 0;
      for (const m of text.matchAll(ARABIC_RUN)) {
        if (m.index > last) atoms.push({ text: text.slice(last, m.index), bold });
        atoms.push({ text: m[0], bold, ar: true });
        last = m.index + m[0].length;
      }
      if (last < text.length) atoms.push({ text: text.slice(last), bold });
    });
    for (let i = 0; i < atoms.length;) {
      let end = i + 1;
      if (atoms[i].ar) {
        for (let k = i + 1; k < atoms.length && (atoms[k].ar || ARABIC_JOIN.test(atoms[k].text)); k++) if (atoms[k].ar) end = k + 1;
      }
      out.push({ ar: !!atoms[i].ar, items: atoms.slice(i, end).map(({ text, bold }) => ({ text, bold })) });
      i = end;
    }
  });
  return out;
};

const MARKS = /\*\*|`|\\n(?!(?:eq|e|u|ot|abla|mid)\b)|<\/?(?:br|b|strong|i|em|u|p|span)\s*\/?>|^\s*#{1,6}\s/im;
/* Untuk tempat yang hanya bisa menampilkan teks polos (label peta konsep, kartu, soal game, teks Arab penuh): tanda markdown
   dibuang, spasi di ujung dipertahankan. Teks tanpa tanda dikembalikan persis apa adanya (penting untuk teks ayat). */
export const plainAi = (raw) => {
  const s = String(raw ?? '');
  if (!MARKS.test(s)) return s;
  return s.match(/^\s*/)[0] + inlineParts(s).map(p => (p.br ? '\n' : p.text)).join('') + (/\S/.test(s) ? s.match(/\s*$/)[0] : '');
};
