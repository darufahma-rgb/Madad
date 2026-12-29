/* Talkhis gaya bagan (تلخيص مشجّر): pohon pembagian berkurung kurawal, kotak berpanah, kurung samping, ta'rif satu baris.
   Dipakai Bank Talkhis, tab Talkhis AI Partner, dan Live Caption sebagai "versi bagan" di samping talkhis lengkap (src/talkhis-doc.js): tampil di web (CSS .bg-body
   di src/index.css) dan dicetak jadi PDF (baganDocHtml).

   Sintaks markdown-nya:
     # الفصل …                       judul fasal          ## ١) عنوان       judul bahasan     ### عنوان   subjudul
     **مصطلح**: تعريف               paragraf / ta'rif     - poin            daftar poin       > شطر ... شطر   bait
     | a | b |                       tabel                 ---               pindah halaman (hanya di PDF)
     :::tree judul / :::boxes judul / :::side judul  …  :::   blok bagan; isinya "- label | keterangan" bersarang 2 spasi. */

import { FONT_KITAB, LTR_CSS, PRINT_SCRIPT, bacaKiri } from './talkhis-doc.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*\*/g, '');

// Daftar bersarang "- label | keterangan" → [{ label, detail, kids }]. Baris tanpa "-" menyambung keterangan item terakhir.
export function parseList(lines) {
  const root = { kids: [] };
  const stack = [{ indent: -1, node: root }];
  for (const raw of lines) {
    if (!raw.trim()) continue;
    const m = raw.match(/^(\s*)[-*•]\s+(.*)$/);
    if (!m) { const last = stack[stack.length - 1].node; if (last !== root) last.detail = (last.detail ? `${last.detail}\n` : '') + raw.trim(); continue; }
    const indent = m[1].replace(/\t/g, '  ').length;
    const [label, ...rest] = m[2].split(/\s\|\s/);
    const node = { label: label.trim(), detail: rest.join(' | ').trim(), kids: [] };
    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
    stack[stack.length - 1].node.kids.push(node);
    stack.push({ indent, node });
  }
  return root.kids;
}

const lines = (d) => d.split('\n').map(inline).join('<br>');
const detailHtml = (d) => (d ? `<div class="bg-det">${lines(d)}</div>` : '');
const BRACE = '<svg class="bg-brace" viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true"><path d="M1 13 C1 4 6 7 46 7 C49 7 50 5 50 1 C50 5 51 7 54 7 C94 7 99 4 99 13" fill="none" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>';

const kidsHtml = (kids, depth) => (kids.length
  ? `<div class="bg-kids">${BRACE}<div class="bg-row">${kids.map(k => `<div class="bg-col">${treeNode(k, depth)}</div>`).join('')}</div></div>`
  : '');
function treeNode(n, depth) {
  return `<div class="bg-tn bg-d${depth}"><div class="bg-lab">${inline(n.label)}</div>${detailHtml(n.detail)}${kidsHtml(n.kids, depth + 1)}</div>`;
}

function blockHtml(kind, title, body) {
  const items = parseList(body);
  if (kind === 'tree') {
    return `<div class="bg-tree"><div class="bg-tn bg-d0"><div class="bg-lab bg-top">${inline(title)}</div>${kidsHtml(items, 1)}</div></div>`;
  }
  if (kind === 'boxes') {
    return `<div class="bg-boxes"><div class="bg-bx-title">${inline(title)}</div><div class="bg-bx-list">${items.map(k =>
      `<div class="bg-bx"><span class="bg-arrow" aria-hidden="true">◀</span><div class="bg-bx-in"><div class="bg-bx-lab">${inline(k.label)}</div>`
      + `${k.detail ? `<div class="bg-bx-ex">${lines(k.detail)}</div>` : ''}`
      + `${k.kids.length ? `<ul>${k.kids.map(c => `<li>${inline(c.label)}${c.detail ? ` : ${inline(c.detail)}` : ''}</li>`).join('')}</ul>` : ''}</div></div>`).join('')}</div></div>`;
  }
  // side: judul di kanan, butir di kiri dengan kurung.
  return `<div class="bg-side"><div class="bg-side-t">${inline(title)}</div><div class="bg-side-b">${items.map(k =>
    `<div>${inline(k.label)}${k.detail ? `<span class="bg-det"> — ${inline(k.detail)}</span>` : ''}</div>`).join('')}</div></div>`;
}

const isRow = (l) => /^\s*\|.*\|\s*$/.test(l);
const isRule = (l) => /^[\s|:-]+$/.test(l) && l.includes('-');
const tableHtml = (rows) => {
  const cells = rows.filter(r => !isRule(r)).map(r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
  if (!cells.length) return '';
  const [head, ...rest] = cells;
  return `<div class="bg-tw"><table class="bg-table"><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead>`
    + `<tbody>${rest.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};

export const isBagan = (md) => /^:::(tree|boxes|side)\b/m.test(String(md || ''));

export function baganHtml(md) {
  const src = String(md || '').replace(/\r/g, '').replace(/^﻿/, '').split('\n');
  const out = [];
  let para = [], list = [], rows = [];
  const flushPara = () => { if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; };
  const flushList = () => { if (list.length) out.push(`<ul class="bg-pts">${list.map(l => `<li>${inline(l)}</li>`).join('')}</ul>`); list = []; };
  const flushRows = () => { if (rows.length) out.push(tableHtml(rows)); rows = []; };
  const flush = () => { flushPara(); flushList(); flushRows(); };
  let fasl = 0;
  for (let i = 0; i < src.length; i++) {
    const line = src[i];
    const blk = line.match(/^:::(tree|boxes|side)\s*(.*)$/);
    if (blk) {
      flush();
      const body = [];
      while (i + 1 < src.length && !/^:::\s*$/.test(src[i + 1])) body.push(src[++i]);
      i++;
      out.push(blockHtml(blk[1], blk[2].trim(), body));
      continue;
    }
    const head = line.match(/^(#{1,3})\s+(.*)$/);
    if (head) {
      flush();
      const n = head[1].length;
      out.push(n === 1 ? `<h2 class="bg-fasl${fasl++ ? '' : ' bg-first'}">${inline(head[2])}</h2>` : n === 2 ? `<h3 class="bg-h">${inline(head[2])}</h3>` : `<h4 class="bg-sh">${inline(head[2])}</h4>`);
    } else if (/^>\s?/.test(line)) {
      flush();
      const [a, b] = line.replace(/^>\s?/, '').split(/\s(?:\.\.\.|…)\s/);
      out.push(`<div class="bg-bait"><span>${inline(a)}</span>${b ? `<span class="bg-sep">*</span><span>${inline(b)}</span>` : ''}</div>`);
    } else if (isRow(line)) { flushPara(); flushList(); rows.push(line); }
    else if (/^\s*[-•*]\s+/.test(line)) { flushPara(); flushRows(); list.push(line.replace(/^\s*[-•*]\s+/, '')); }
    else if (/^---\s*$/.test(line)) { flush(); out.push('<div class="bg-pb"></div>'); }
    else if (!line.trim()) flush();
    else { flushList(); flushRows(); para.push(line.trim()); }
  }
  flush();
  return out.join('\n');
}

// Judul fasal (#) dan bahasan (##), untuk daftar isi & hitungan.
export const baganToc = (md) => String(md || '').replace(/\r/g, '').split('\n')
  .map(l => l.match(/^(#{1,2})\s+(.*\S)\s*$/)).filter(Boolean).map(m => ({ level: m[1].length, text: m[2] }));

const PRINT_CSS = `
@page { size: A4; margin: 16mm 15mm 16mm 15mm;
  @bottom-center { content: counter(page); font: 10pt Arial, sans-serif; }
  @bottom-left { content: "Talqeeh · talqeeh.id"; font: 8pt system-ui, sans-serif; color: #888; } }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { direction: rtl; font-family: Arial, "Segoe UI", sans-serif; font-size: 11.5pt; line-height: 1.55; color: #111; margin: 0; }
.cover { height: 248mm; border: 4px double #222; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; break-after: page; padding: 20mm; }
.cover .bsm { font-weight: bold; font-size: 13pt; margin-bottom: 18mm; }
.cover .t { font-size: 28pt; font-weight: bold; line-height: 1.4; }
.cover .st { font-size: 14pt; font-weight: bold; margin-top: 4mm; }
.cover .qsm { font-size: 13pt; font-weight: bold; margin-top: 12mm; }
.cover .orn { width: 60mm; height: 1px; background: #222; margin: 12mm auto; position: relative; }
.cover .orn:after { content: "❖"; position: absolute; top: -9pt; left: 50%; transform: translateX(-50%); background: #fff; padding: 0 6px; font-size: 12pt; }
.cover .by { font-family: "Noto Naskh Arabic", "Traditional Arabic", serif; font-size: 15pt; line-height: 1.9; }
.cover .note { font-size: 9.5pt; color: #444; margin-top: 16mm; direction: ltr; }
.bg-fasl { font-size: 17pt; text-align: center; margin: 0 0 6mm; padding: 3mm 0; border-top: 1.5px solid #222; border-bottom: 1.5px solid #222; break-before: page; }
.bg-fasl.bg-first { break-before: avoid; }
.bg-h { font-size: 13pt; text-align: center; margin: 7mm 0 3mm; break-after: avoid; }
.bg-sh { font-size: 11.5pt; margin: 5mm 0 2mm; text-decoration: underline; text-underline-offset: 3px; break-after: avoid; }
p { margin: 1.5mm 0; }
.bg-pts { margin: 1.5mm 0; padding-right: 6mm; }
.bg-pts li { margin: 0.8mm 0; }
.bg-bait { display: flex; justify-content: center; gap: 6mm; font-family: "Noto Naskh Arabic", "Traditional Arabic", serif; font-size: 14pt; font-weight: bold; margin: 2mm 0; break-inside: avoid; }
.bg-sep { color: #777; font-weight: normal; }
.bg-tree { margin: 5mm 0; break-inside: avoid; }
.bg-tn { text-align: center; }
.bg-lab { font-weight: bold; }
.bg-top { font-size: 12pt; }
.bg-det { font-size: 10.5pt; line-height: 1.45; margin-top: 1mm; font-weight: normal; }
.bg-kids { margin-top: 1mm; }
.bg-brace { display: block; width: calc(100% - 8mm); height: 6mm; margin: 0 auto 1.5mm; color: #222; }
.bg-row { display: flex; justify-content: space-around; align-items: flex-start; gap: 3mm; }
.bg-col { flex: 1 1 0; min-width: 0; }
.bg-d2 .bg-lab, .bg-d3 .bg-lab { font-size: 10.5pt; }
.bg-d3 .bg-det { font-size: 9.5pt; }
.bg-boxes { display: flex; gap: 4mm; align-items: center; margin: 5mm 0; break-inside: avoid; }
.bg-bx-title { flex: 0 0 38mm; font-weight: bold; text-align: center; }
.bg-bx-list { flex: 1; border-right: 1.2px solid #222; display: flex; flex-direction: column; gap: 1.8mm; }
.bg-bx { display: flex; align-items: center; gap: 2mm; }
.bg-arrow { font-size: 8pt; margin-right: -1px; }
.bg-bx-in { border: 1.2px solid #222; padding: 1.2mm 3mm; flex: 1; font-size: 10.5pt; line-height: 1.45; }
.bg-bx-lab { font-weight: bold; }
.bg-bx-ex { margin-top: 0.5mm; color: #333; }
.bg-bx-in ul { margin: 1mm 0 0; padding-right: 5mm; }
.bg-side { display: flex; align-items: center; gap: 3mm; margin: 4mm 0; break-inside: avoid; }
.bg-side-t { flex: 0 0 auto; font-weight: bold; max-width: 45mm; }
.bg-side-b { border-right: 1.4px solid #222; border-radius: 6mm 0 0 6mm; padding: 1mm 4mm 1mm 0; display: flex; flex-direction: column; gap: 1.5mm; }
.bg-table { width: 100%; border-collapse: collapse; margin: 3mm 0; font-size: 10.5pt; break-inside: avoid; }
.bg-table th, .bg-table td { border: 1px solid #333; padding: 1.5mm 2mm; vertical-align: top; text-align: right; }
.bg-table th { background: #eee; }
.bg-pb { break-after: page; }
.end { text-align: center; font-family: "Noto Naskh Arabic", "Traditional Arabic", serif; font-size: 14pt; line-height: 1.9; margin-top: 15mm; break-inside: avoid; }
`;

// Bagan berbahasa Inggris: garis & panah pindah ke sisi kiri.
const BAGAN_LTR_CSS = `${LTR_CSS}
.bg-pts, .bg-bx-in ul { padding-right: 0; padding-left: 6mm; }
.bg-bx-list { border-right: 0; border-left: 1.2px solid #222; }
.bg-arrow { margin: 0 0 0 -1px; transform: scaleX(-1); }
.bg-side-b { border-right: 0; border-left: 1.4px solid #222; border-radius: 0 6mm 6mm 0; padding: 1mm 0 1mm 4mm; }
.end { direction: rtl; }
`;

// Halaman cetak utuh: sampul berbingkai, isi bagan, doa penutup, lalu opts.after (mis. halaman promo).
export const baganDocHtml = (title, sub, md, opts = {}, autoPrint = true) => `<!doctype html><html lang="${opts.ltr ?? bacaKiri(md) ? opts.bahasa || 'en' : 'ar'}" dir="${opts.ltr ?? bacaKiri(md) ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><title>تلخيص مشجر — ${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${opts.sampul ? FONT_KITAB : 'https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&display=swap'}" rel="stylesheet">
<style>${PRINT_CSS}${opts.css || ''}${opts.ltr ?? bacaKiri(md) ? BAGAN_LTR_CSS : ''}</style></head><body>
${opts.sampul ? opts.sampul + opts.catatan : `<section class="cover"><div class="bsm">بسم الله الرحمن الرحيم</div><div class="t">${esc(title)}</div>${sub ? `<div class="st">${esc(sub)}</div>` : ''}
<div class="qsm">تلخيص مُشجَّر</div><div class="orn"></div><div class="by">${opts.byline || 'مُلخَّص من المقرر الدراسي<br>جامعة الأزهر الشريف'}</div>
<div class="note">Disusun dengan Talqeeh · talqeeh.id — cocokkan dengan muqarrar sebelum dihafal</div></section>`}
${baganHtml(md)}
<div class="end">تم بعون الله وتوفيقه<br>نسأل الله لنا ولكم التوفيق والنجاح<br>وصلى الله وسلم على سيدنا محمد والحمد لله رب العالمين</div>
${opts.after || ''}
${autoPrint ? PRINT_SCRIPT : ''}
</body></html>`;
