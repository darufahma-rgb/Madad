/* Talqeeh — dokumen talkhis: markdown talkhis → HTML di layar, halaman cetak/PDF, dan teks biasa.
   Murni teks (tanpa window/React) supaya bisa dites; dipakai tab Talkhis (ai-partner-talkhis.jsx) & Kurasah. */

/* ── Normalisasi teks Arab untuk mencocokkan kutipan dengan sumber ── */
const HARAKAT_RE = /[ً-ٰٟـۖ-ۭ]/g;
const FOLD = { 'إ': 'ا', 'أ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي' };
export const norm = (s) => String(s || '').replace(/ﷺ|صلى الله عليه وسلم|صلى الله عليه وآله وسلم/g, ' صلى الله عليه وسلم ')
  .replace(/ﷻ/g, ' جل جلاله ').replace(HARAKAT_RE, '').replace(/[إأآٱىةؤئ]/g, c => FOLD[c]).toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/* ── Markdown talkhis → HTML (semua teks di-escape dulu; hanya pola talkhis yang dikenali) ── */
export const esc = (s) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*\*/g, '')
  .replace(/^\(([^()]{1,80})\)/, '<span class="tk-gh">($1)</span>')
  // Huruf simbol tidak punya versi tebal; kalau ditebalkan, tandanya bisa hilang di penampil PDF iPad.
  .replace(/[✓✗]/g, '<span style="font-weight:400">$&</span>');

// Jenis bagian dari judul "#### " (dicocokkan tanpa harakat) → warna sendiri di PDF berwarna & di layar.
const SEC_KINDS = [
  ['ex', /تدريب|تمارين|اسيله/], ['exam', /يتوقع|امتحان|in the exam/], ['def', /تعريف/], ['nass', /^النص|نص الحديث|الايه/],
  ['gharib', /غريب|مفردات|الفاظ/], ['masail', /مسايل|خلاف|احكام|اقسام|شروط|اركان|حكم/], ['fawaid', /فوايد|يستفاد/],
];
const secKind = (title) => { const n = norm(title); return (SEC_KINDS.find(([, re]) => re.test(n)) || ['other'])[0]; };

// "| a | b |" → ['a', 'b'] ; baris pemisah "|---|---|" dikenali terpisah.
const isRow = (l) => /^\s*\|.*\|?\s*$/.test(l) && (l.match(/\|/g) || []).length >= 2;
const isRule = (l) => /^[\s|:-]+$/.test(l) && l.includes('-');
const cellsOf = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
const cellHtml = (s) => inline(s).replace(/&lt;br\s*\/?&gt;/gi, '<br>');
const tableHtml = (rows) => {
  const data = rows.filter(r => !isRule(r)).map(cellsOf);
  if (!data.length) return '';
  const cols = data[0].length;
  const fit = (r) => (r.length > cols ? [...r.slice(0, cols - 1), r.slice(cols - 1).join(' ')] : [...r, ...Array(cols - r.length).fill('')]);
  const [first, ...rest] = data.map(fit);
  return `<div class="tk-tw"><table class="tk-table"><thead><tr>${first.map(c => `<th class="tk-th">${cellHtml(c)}</th>`).join('')}</tr></thead>`
    + `<tbody>${rest.map(r => `<tr>${r.map((c, i) => (i ? `<td class="tk-td">${cellHtml(c)}</td>` : `<th class="tk-th">${cellHtml(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
};
// Dua tabel yang hanya dipisah baris kosong tetap dua tabel (baris judul + garis baru = tabel baru).
const splitTables = (rows) => {
  const out = [[]];
  rows.forEach((r, i) => {
    if (r) out[out.length - 1].push(r);
    else if (rows[i + 1] && rows[i + 2] && isRule(rows[i + 2])) out.push([]);
  });
  return out;
};
/* Materi yang sudah berbentuk talkhis (satu bab dari Bank Talkhis, atau talkhis yang ditempel): judulnya ditulis "## " / "### ". */
export const isTalkhisMd = (s) => /^#{2,3} \S/.test(String(s || '').trim()) && /^#{3,4} \S/m.test(String(s));
// Paragraf yang isinya hanya baris judul.
export const isHeadingOnly = (s) => String(s || '').trim().split('\n').every(l => !l.trim() || /^#{1,6} \S/.test(l)) && !!String(s || '').trim();
const toNum = (s) => Number(String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const LIST_CLASS = ['tk-list', 'tk-sub', 'tk-sub tk-sub2'];

/* Talkhis yang ditulis dalam bahasa Inggris (mis. maddah Bahasa Inggris) dibaca dari kiri ke kanan. Dilihat dari judul-judulnya. */
export const bacaKiri = (md) => {
  const judul = (String(md || '').match(/^#{1,4}\s+.*$/gm) || []).join(' ');
  return (judul.match(/[a-z]/gi) || []).length > (judul.match(/[\u0621-\u064A]/g) || []).length;
};
// Gaya cetak kiri-ke-kanan: tiap baris & sel mengikuti arah huruf pertamanya, jadi arti Arab tetap rata kanan.
export const LTR_CSS = `
body { direction: ltr; font-family: D, "Noto Naskh Arabic", "Amiri", sans-serif; }
p, li, th, td, .tk-nass > div, .bg-det, .bg-lab, .bg-bx-in > div, .bg-side-b > div { unicode-bidi: plaintext; }
.tk-th, .tk-td, .bg-table th, .bg-table td { text-align: start; }
p { text-align: start; }
.tk-tw, .bg-tw, .bg-boxes { padding-right: 1px; }   /* garis tepi kanan tidak terpotong di batas kertas */
`;
// Tambahan untuk dokumen berbahasa Indonesia (talkhisan kuliah): angka biasa, daftar isi rata kiri walau diawali istilah Arab.
const ID_CSS = 'ol, ol.tk-list, ol.tk-sub, .toc ol { list-style: decimal; } .toc li { unicode-bidi: normal; }';

export const talkhisHtml = (md, sourceNorm, { ltr = false } = {}) => {
  const lines = String(md || '').replace(/\r/g, '').split('\n');
  let html = '', nass = [], rows = [], sec = false;
  const stack = [];   // daftar yang sedang terbuka: { type, indent }, terdalam di akhir (maksimal 3 tingkat)
  const closeSec = () => { if (sec) { html += '</div>'; sec = false; } };
  const closeTo = (depth) => { while (stack.length > depth) html += `</li></${stack.pop().type}>`; };
  const openList = (type, indent, num) => {
    html += `<${type} class="${LIST_CLASS[stack.length]}"${type === 'ol' && num > 1 ? ` start="${num}"` : ''}>`;
    stack.push({ type, indent });
  };
  // Tiap baris nash dicocokkan dengan teks muqarrar; baris yang tidak ditemukan ditandai.
  const foundInSource = (line) => {
    if (!sourceNorm) return true;
    const probe = norm(line.replace(/\*\*/g, '')).slice(0, 70).trim();
    return probe.length < 12 || sourceNorm.includes(probe);
  };
  const flushNass = () => {
    if (!nass.length) return;
    const found = nass.map(l => ({ l, ok: foundInSource(l) }));
    const bad = found.some(r => !r.ok);
    html += `<div class="tk-nass${bad ? ' tk-nass-warn' : ''}">${found.map(r => `<div${r.ok ? '' : ' class="tk-nl-warn"'}>${inline(r.l)}</div>`).join('')}`
      + (bad ? '<div class="tk-warn-note">Baris bergaris putus-putus tidak ditemukan persis di muqarrar. Cocokkan dulu sebelum dihafal.</div>' : '') + '</div>';
    nass = [];
  };
  const flushRows = () => { if (rows.length) { html += splitTables(rows).map(tableHtml).join(''); rows = []; } };
  for (const line0 of lines) {
    const line = line0.trimEnd();
    if (!line.trim()) { if (rows.length && rows[rows.length - 1]) rows.push(''); continue; }
    if (isRow(line)) { flushNass(); if (!rows.length) closeTo(0); rows.push(line); continue; }
    flushRows();
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) { closeTo(Math.min(stack.length, 1)); if (quote[1].trim()) nass.push(quote[1].trim()); continue; }
    flushNass();
    // "## " = bab (﴿ … ﴾), "### " = judul mabhats, "#### " = sub-bagian (hasil AI hanya memakai "#### ").
    const head = line.match(/^(#{1,6})\s+(.*)$/);
    if (head) {
      closeTo(0);
      closeSec();
      const level = head[1].length;
      if (level <= 2) {
        const name = head[2].replace(/^﴿\s*|\s*﴾$/g, '');
        html += `<h2 class="tk-bab${norm(name).includes('مفتاح') ? ' tk-key' : ''}">${ltr ? inline(name) : `﴿ ${inline(name)} ﴾`}</h2>`;
      } else if (level === 3) html += `<h3 class="tk-title">${inline(head[2])}</h3>`;
      else { html += `<div class="tk-sec tk-sec-${secKind(head[2])}"><h4 class="tk-h4">${inline(head[2])}</h4>`; sec = true; }
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { closeTo(0); continue; }   // garis pemisah: tiap bagian sudah dipisah tampilannya
    const indent = line.match(/^\s*/)[0].replace(/\t/g, '  ').length;
    const item = line.match(/^\s*(?:([-*•])|(\d+|[٠-٩]+)[.)\-])\s+(.*)$/);
    if (item) {
      const type = item[1] ? 'ul' : 'ol';
      const num = item[1] ? 0 : toNum(item[2]);
      while (stack.length > 1 && indent < stack[stack.length - 1].indent - 1) closeTo(stack.length - 1);
      const top = stack[stack.length - 1];
      if (!top) openList(type, indent, num);
      else if (indent >= top.indent + 2 && stack.length < 3) openList(type, indent, num);
      else if (top.type !== type) { closeTo(stack.length - 1); openList(type, indent, num); }
      else { html += '</li>'; top.indent = Math.min(top.indent, indent); }
      html += `<li>${inline(item[3])}`;
      continue;
    }
    if (indent >= 2 && stack.length) {
      while (stack.length > 1 && indent <= stack[stack.length - 1].indent) closeTo(stack.length - 1);
      html += `<div class="tk-cont">${inline(line.trim())}</div>`;
      continue;
    }
    closeTo(0);
    html += `<p${/^\*\*مُهِمٌّ/.test(line.trim()) ? ' class="tk-penting"' : ''}>${inline(line.trim())}</p>`;   // "**مُهِمٌّ:** …" = kotak inti pembahasan (berwarna di model kitab berwarna)
  }
  flushRows();
  flushNass();
  closeTo(0);
  closeSec();
  return html;
};

/* ── PDF ──
   Dua tampilan: 'klasik' (sampul, kotak nash, bagian berwarna) dan 'ringkas' (gaya malzamah: tanpa sampul, hitam di atas
   putih, garis antarbagian, tabel bergaris, nomor halaman). Berlaku untuk talkhis gaya apa pun, termasuk yang sudah ada. */
export const PDF_FONT = { normal: 15, large: 18, xlarge: 21 };
const COMPACT_FONT = { normal: 14, large: 16, xlarge: 19 };

// Warna per jenis bagian: [latar, garis, judul]. Hitam-putih memakai garis abu-abu tanpa latar.
const SEC_COLORS = {
  def: ['#eef8f2', '#2e9e6b', '#1f7a52'], masail: ['#eef4fb', '#3b74c4', '#2a5ea8'], gharib: ['#fdf1f1', '#c94545', '#b03030'],
  fawaid: ['#f5f0fb', '#7a4cc2', '#62399f'], exam: ['#fdf6e7', '#c9962b', '#9a6d12'], ex: ['#f3f3fa', '#6b6bb3', '#4b4b99'],
  nass: ['transparent', 'transparent', '#a11'], other: ['transparent', 'transparent', '#222'],
};

const printCss = ({ color = true, size = 'large', paper = 'A4' } = {}) => {
  const fs = PDF_FONT[size] || 15;
  const a5 = paper === 'A5';
  const secs = Object.entries(SEC_COLORS).map(([k, [bg, line, head]]) => color
    ? `.tk-sec-${k} { background: ${bg}; border-right: 4px solid ${line}; } .tk-sec-${k} > .tk-h4 { color: ${head}; }`
    : `.tk-sec-${k} { border-right: ${k === 'nass' || k === 'other' ? '0' : '2px solid #999'}; }`).join('\n');
  return `
@page { size: ${a5 ? 'A5' : 'A4'}; margin: ${a5 ? '11mm 10mm 13mm' : '16mm 15mm 18mm'}; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: "Noto Naskh Arabic", "Amiri", serif; direction: rtl; color: #111; font-size: ${fs}px; line-height: 1.95; }
.cover { text-align: center; padding-top: 30vh; page-break-after: always; }
.cover h1 { font-size: ${fs + 22}px; margin: 0 0 8px; color: ${color ? '#0f5f46' : '#111'}; }
.cover .sub { font-size: ${fs + 6}px; color: var(--t-4, #444); }
.cover .orn { width: 120px; height: 3px; margin: 14px auto; background: ${color ? 'linear-gradient(90deg,#c9a86a,#0f5f46,#c9a86a)' : '#999'}; border-radius: 2px; }
.cover .brand { margin-top: 36px; font-family: system-ui, sans-serif; direction: ltr; font-size: 11px; color: var(--t-3, #888); }
.toc { page-break-after: always; }
.toc h2 { text-align: center; font-size: ${fs + 7}px; margin: 6px 0 14px; color: ${color ? '#0f5f46' : '#111'}; }
.toc ol { margin: 0; padding-inline-start: 22px; list-style: arabic-indic; }
.toc .tb { font-weight: 700; margin-top: 10px; color: ${color ? '#0f5f46' : '#111'}; }
.tk-bab { text-align: center; font-size: ${fs + 7}px; margin: 20px 0 12px; padding: 6px 10px; border-radius: 8px; break-after: avoid;
  ${color ? 'background: #0f5f46; color: #fff;' : 'border-top: 2px solid var(--bg-1, #111); border-bottom: 2px solid var(--bg-1, #111);'} }
.tk-bab.tk-key { page-break-before: always; }
.tk-title { font-size: ${fs + 3}px; margin: 16px 0 6px; padding-bottom: 3px; border-bottom: 2px solid ${color ? '#c9a86a' : '#555'}; color: ${color ? '#0f5f46' : '#111'}; break-after: avoid; }
.tk-sec { padding: 4px 12px 6px; margin: 8px 0; border-radius: 6px; }
.tk-h4 { font-size: ${fs + 0.5}px; margin: 4px 0 4px; text-decoration: underline; text-underline-offset: 5px; break-after: avoid; }
${secs}
.tk-nass { border: 1px solid ${color ? '#c94545' : '#555'}; ${color ? 'background: #fff6f5; color: #a11;' : 'color: #000;'} padding: 6px 12px; margin: 6px 0 8px; font-size: ${fs + 1}px; border-radius: 4px; break-inside: avoid; }
.tk-nass-warn { border-style: dashed; }
.tk-nl-warn { text-decoration: underline dashed #c90; text-underline-offset: 6px; }
.tk-warn-note { display: none; }
.tk-list { margin: 2px 0 6px; padding-inline-start: 20px; }
.tk-list > li { margin: 3px 0; }
${color ? '.tk-list > li::marker { color: var(--a-gold, #c9a86a); } .tk-sub > li::marker { color: #3b74c4; font-weight: 700; }' : ''}
ol.tk-list, ol.tk-sub { list-style: arabic-indic; }
.tk-sub { margin: 2px 0 4px; padding-inline-start: 22px; }
.tk-list b { text-decoration: underline; text-underline-offset: 4px; }
.tk-gh { color: ${color ? '#c22' : '#000'}; ${color ? '' : 'font-weight: 700;'} }
.tk-cont { margin-inline-start: 4px; }
p { margin: 4px 0; }
.tk-tw { margin: 8px 0; }
.tk-table { width: 100%; border-collapse: collapse; font-size: ${fs - 2}px; line-height: 1.75; }
.tk-th, .tk-td { border: 1px solid ${color ? '#9db8ad' : '#555'}; padding: 5px 8px; text-align: right; vertical-align: top; }
.tk-table thead { display: table-header-group; }
.tk-table thead .tk-th { ${color ? 'background: #0f5f46; color: #fff;' : 'background: #eee;'} }
.tk-table tr { break-inside: avoid; }
.foot { margin-top: 24px; text-align: center; font-family: system-ui, sans-serif; direction: ltr; font-size: 10px; color: var(--t-2, #999); }
`;
};

const compactCss = ({ color = true, size = 'large', paper = 'A4' } = {}) => {
  const fs = COMPACT_FONT[size] || 16;
  const a5 = paper === 'A5';
  const main = color ? '#0f5f46' : '#000';
  return `
@page { size: ${a5 ? 'A5' : 'A4'}; margin: ${a5 ? '11mm 10mm 14mm' : '15mm 17mm 18mm'};
  @bottom-center { content: "Talqeeh · talqeeh.id"; font: 9px system-ui, sans-serif; color: #777; }
  @bottom-left { content: "ص " counter(page); font: 700 11px "Noto Naskh Arabic", serif; color: ${main}; } }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: "Noto Naskh Arabic", "Amiri", serif; direction: rtl; color: #000; font-size: ${fs}px; line-height: 1.75; }
.cover { text-align: center; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1.5px solid #888; }
.cover h1 { font-size: ${fs + 7}px; line-height: 1.5; margin: 0; color: ${main}; }
.cover .brand { font-family: system-ui, sans-serif; direction: ltr; font-size: 10px; color: #777; margin-top: 2px; }
.toc { margin-bottom: 14px; padding-bottom: 8px; border-bottom: 1.5px solid #888; font-size: ${fs - 2}px; line-height: 1.6; }
.toc h2 { font-size: ${fs}px; margin: 0 0 4px; }
.toc .cols { ${a5 ? '' : 'columns: 2; column-gap: 24px;'} }
.toc ol { margin: 0; padding-inline-start: 26px; }
.toc li { break-inside: avoid; }
.toc .tb { font-weight: 700; break-after: avoid; }
.tk-bab { text-align: center; font-size: ${fs + 4}px; line-height: 1.5; margin: 22px 0 8px; color: ${main}; break-after: avoid; }
.tk-bab.tk-key { break-before: page; }
.tk-title { font-size: ${fs + 2}px; line-height: 1.55; margin: 18px 0 8px; color: ${main}; break-after: avoid; }
.tk-sec + .tk-sec { border-top: 1px solid #999; margin-top: 12px; padding-top: 10px; }
.tk-h4 { font-size: ${fs + 0.5}px; margin: 0 0 5px; break-after: avoid; }
.tk-sec-exam > .tk-h4, .tk-sec-ex > .tk-h4 { color: ${color ? '#a11' : '#000'}; }
.tk-nass { margin: 5px 26px 7px; font-weight: 700; text-align: justify; break-inside: avoid; }
.tk-nl-warn { text-decoration: underline dashed #999; text-underline-offset: 6px; }
.tk-warn-note { display: none; }
.tk-list, .tk-sub { margin: 2px 0; padding-inline-start: 26px; }
ul.tk-list { list-style: disc; } ul.tk-sub { list-style: circle; } ul.tk-sub2 { list-style: square; }
ol { list-style: decimal; }
li { margin: 1px 0; }
li::marker { font-weight: 400; }
.tk-gh { font-weight: 700; }
p { margin: 3px 0 5px; text-align: justify; }
.tk-tw { margin: 8px 0; }
.tk-table { width: 100%; border-collapse: collapse; font-size: ${fs - 1.5}px; line-height: 1.65; }
.tk-th, .tk-td { border: 1.5px solid #000; padding: 5px 7px; text-align: right; vertical-align: top; }
.tk-table thead { display: table-header-group; }
.tk-table thead .tk-th { background: ${color ? '#e8f2ed' : '#efefef'}; }
.tk-table tr { break-inside: avoid; }
.foot { display: none; }
`;
};

// فهرس dari "## " (bab) dan "### " (judul); bab kunci jawaban hanya disebut namanya.
const tocHtml = (md) => {
  const groups = [];
  for (const line of String(md).replace(/\r/g, '').split('\n')) {
    const h = line.match(/^(#{2,3})\s+(.*)$/);
    if (!h) continue;
    if (h[1] === '##') groups.push({ bab: h[2].replace(/^﴿\s*|\s*﴾$/g, ''), items: [] });
    else {
      if (!groups.length) groups.push({ bab: '', items: [] });
      const g = groups[groups.length - 1];
      if (!norm(g.bab).includes('مفتاح')) g.items.push(h[2]);
    }
  }
  if (!groups.some(g => g.items.length)) return '';
  let n = 0;
  return groups.map(g => `${g.bab ? `<div class="tb">${esc(g.bab)}</div>` : ''}${g.items.length ? `<ol start="${n + 1}">${g.items.map(x => { n++; return `<li>${esc(x)}</li>`; }).join('')}</ol>` : ''}`).join('');
};

/* Buka kotak cetak setelah huruf & gambar termuat. Huruf di kop halaman (@page) tidak memicu pemuatan sendiri, jadi dimuat
   di sini; paling lama 8 detik supaya koneksi lambat tetap bisa mencetak. */
export const PRINT_SCRIPT = `<script>(function(){ var f = document.fonts, w = [];
if (f) { ['400','700'].forEach(function(b){ ['"Noto Naskh Arabic"','Amiri','D'].forEach(function(n){ w.push(f.load(b + ' 16px ' + n, 'تلخيص ١ Talqeeh')); }); }); }
Array.prototype.forEach.call(document.images, function(i){ if (i.decode) w.push(i.decode()); });
var siap = Promise.all(w.map(function(p){ return p.catch(function(){}); })).then(function(){ return f && f.ready; });
Promise.race([siap, new Promise(function(r){ setTimeout(r, 8000); })]).then(function(){ setTimeout(function(){ window.print(); }, 300); }); })();</script>`;
/* Noto Naskh model kitab TIDAK dari Google Fonts: di sana hurufnya "variable", dan Chrome menanamnya di PDF sebagai Type3.
   Teks Type3 hilang di sebagian pembaca (iPad), jadi PDF yang diunggah ke AI Partner terbaca tanpa isi Arabnya.
   Berkas statisnya di public/assets/fonts, dipasang lewat @font-face di cetakCss (src/talkhis-cetak.js). */
export const FONT_KITAB = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap';

// Halaman HTML utuh yang siap dicetak. opts.sampul dkk. = model kitab (src/talkhis-cetak.js): sampul, kop, dan halaman ajakan.
// autoPrint = buka kotak cetak setelah huruf termuat.
export const talkhisDocHtml = (title, md, opts = {}, autoPrint = true) => {
  const compact = opts.layout === 'ringkas';
  const kitab = !!opts.sampul;
  const ltr = opts.ltr ?? (kitab && bacaKiri(md));   // opts.ltr: arah ditentukan pemanggil (talkhisan kuliah berbahasa Indonesia)
  const toc = kitab ? tocHtml(md).replace(/\s*\((?:ص|p\.)[^)]*\)(?=<)/g, '') : tocHtml(md);   // daftar isi model kitab tanpa nomor halaman kitab asli
  const cover = kitab ? opts.sampul + opts.catatan : compact
    ? `<div class="cover"><h1>مُلَخَّصٌ شَامِلٌ: ${esc(title)}</h1><div class="brand">Disusun dengan Talqeeh — cocokkan dengan muqarrar sebelum dihafal</div></div>`
    : opts.cover === false ? `<h1 style="text-align:center;font-size:26px;line-height:1.5;margin:0 0 10px">تلخيص ${esc(title)}</h1>`   // pilihan "Tanpa sampul"
    : `<div class="cover"><h1>تَلْخِيصُ</h1><div class="orn"></div><div class="sub">${esc(title)}</div><div class="brand">Disusun dengan Talqeeh · talqeeh.id — cocokkan dengan muqarrar sebelum dihafal</div></div>`;
  return `<!doctype html><html lang="${ltr ? opts.bahasa || 'en' : 'ar'}" dir="${ltr ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><title>تلخيص — ${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${kitab ? FONT_KITAB : 'https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&display=swap'}" rel="stylesheet">
<style>${compact ? compactCss(opts) : printCss(opts)}${opts.css || ''}${ltr ? LTR_CSS : ''}${ltr && opts.bahasa === 'id' ? ID_CSS : ''}</style></head><body>
${cover}
${toc ? `<div class="toc"><h2>${ltr ? (opts.bahasa === 'id' ? 'Daftar isi' : 'Contents') : 'فِهْرِسُ الْمَبَاحِثِ'}</h2><div class="${(toc.match(/<li>/g) || []).length > 7 ? 'cols' : ''}">${toc}</div></div>` : ''}
${talkhisHtml(md, undefined, { ltr })}
${opts.after || ''}
${kitab ? '' : '<div class="foot">Talqeeh — talkhis dari muqarrarmu sendiri</div>'}
${autoPrint ? PRINT_SCRIPT : ''}
</body></html>`;
};

// Markdown talkhis → teks biasa yang enak dibaca (tanpa tanda markdown).
export const plainText = (md) => String(md || '').replace(/\r/g, '').split('\n').filter(l => !(isRow(l) && isRule(l))).map(l => (isRow(l)
  ? cellsOf(l).join(' | ').replace(/<br\s*\/?>/gi, ' ')
  : l.replace(/^#{1,6}\s+(.*)$/, '【$1】')
    .replace(/^\s*>\s?/, '    ')
    .replace(/^(\s*)[-*•]\s+/, (m, sp) => `${sp}• `)).replace(/\*\*(.+?)\*\*/g, '$1')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
