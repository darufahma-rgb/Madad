/* Talqeeh — ekstraksi teks PDF & kompres foto (dipakai Siap Imtihan & AI Partner) */
import { hasSpacedLetters, looksSubstitutedArabic } from './arabic-scramble.js';
import { looksSymbolGarbage } from './garbled-symbols.js';
import { buangKopTalqeeh } from './kop-talqeeh.js';

const PDFJS_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';
let pdfJsPromise = null;

const loadPdfJs = () => {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!pdfJsPromise) {
    pdfJsPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${PDFJS_BASE}/pdf.min.js`;
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.js`;
        resolve(window.pdfjsLib);
      };
      script.onerror = () => {
        pdfJsPromise = null;
        reject(new Error('Gagal memuat pembaca PDF'));
      };
      document.head.appendChild(script);
    });
  }
  return pdfJsPromise;
};

/* ── Teks Arab dari lapisan teks PDF ──
   Sebagian PDF Arab menyimpan huruf dalam "presentation forms" (bentuk awal/tengah/akhir, mis. ﺍﻟﺤﻤﺪ) atau dalam
   urutan visual (terbalik), dan ada yang font-nya tanpa peta Unicode sehingga keluar karakter acak. Bentuk huruf
   dikembalikan ke huruf biasa, baris terbalik dibalik lagi, dan halaman yang tetap rusak ditandai supaya dibaca AI. */
const AR_MARKS = 'ؐ-ًؚ-ٰٟۖ-ۭ';
const AR_CLUSTER = new RegExp(`[^${AR_MARKS}][${AR_MARKS}]*`, 'gsu');
// Angka (Latin & Arab) dan teks Latin tersimpan kiri-ke-kanan walau barisnya dalam urutan visual.
const LTR_RUN = /[0-9٠-٩A-Za-z][0-9٠-٩A-Za-z.,:/%\-]*/g;

const fixPresentationForms = (t) => t.replace(/﻿/g, '').replace(/[ﭐ-﷿ﹰ-ﻼ]/g, c => c.normalize('NFKC'));

// Skor urutan: kata Arab biasa sering diawali "ال"; di teks terbalik muncul sebagai akhiran "لا".
const arabicOrderScore = (t) => {
  const words = (t.replace(new RegExp(`[${AR_MARKS}ـ]`, 'g'), '').match(/[ء-ي]{3,}/g)) || [];
  return { words: words.length, al: words.filter(w => w.startsWith('ال')).length, la: words.filter(w => w.endsWith('لا')).length };
};
const looksReversed = (sc) => sc.words >= 12 && sc.la >= 4 && sc.la > sc.al * 2;

// Balik satu baris; angka & teks Latin dikembalikan ke arah semula. PDF menyimpan harakat bisa sebelum atau sesudah
// hurufnya, jadi dicoba dua cara (per karakter / per huruf+harakat) dan dipilih yang harakatnya tidak "menggantung".
const fixLtr = (t) => t.replace(LTR_RUN, run => [...run].reverse().join(''));
const strayMarks = (t) => (t.match(new RegExp(`(^|[\\s.,،؛:()])[${AR_MARKS}]`, 'gmu')) || []).length;
const reverseLine = (line) => {
  const byChar = fixLtr([...line].reverse().join(''));
  const byCluster = fixLtr((line.match(AR_CLUSTER) || []).reverse().join(''));
  return strayMarks(byCluster) < strayMarks(byChar) ? byCluster : byChar;
};

/* pdf.js kadang menaruh harakat SEBELUM hurufnya saat menyusun teks kanan-ke-kiri ("َاْلَحْمُد"). Di teks yang
   benar tidak ada kata yang diawali harakat, jadi bila banyak kata begitu, tiap harakat dipindah ke belakang huruf
   sesudahnya — dipakai hanya kalau hasilnya memang lebih sedikit harakat yang menggantung. */
const MARK_BEFORE_LETTER = new RegExp(`([${AR_MARKS}]+)([ء-ي])`, 'gu');
const fixMarkOrder = (text) => {
  const stray = strayMarks(text);
  const vowelledWords = (text.match(new RegExp(`\\S*[${AR_MARKS}]\\S*`, 'gu')) || []).length;
  if (stray < 3 || stray < vowelledWords * 0.3) return null;
  const swapped = text.replace(MARK_BEFORE_LETTER, '$2$1');
  return strayMarks(swapped) < stray ? swapped : null;
};

/* Lam-alif yang terbalik: "ال" + ligatur "لأ/لإ/لآ/لا" yang isinya terbalik menghasilkan urutan yang tidak pernah ada
   dalam ejaan Arab — األعراف (الأعراف)، اإلمام (الإمام)، اآلن (الآن)، االستدالل (الاستدلال). Dua alif berturut-turut
   sebelum lam selalu salah baca, jadi aman dibetulkan otomatis. */
const fixReversedLamAlef = (t) => String(t || '')
  .replace(/ا([أإآ])([\u064B-\u0652]*)ل/g, 'ال$1$2')
  .replace(/اال/g, 'الا');

/* Font dengan peta Unicode yang SALAH: hurufnya keluar sebagai huruf Arab sungguhan tapi acak
   ("للهمكككة فللهالمكصكككة…"), jadi lolos dari pemeriksaan karakter rusak. Cirinya tidak pernah ada di teks Arab
   asli: huruf yang sama berderet 3+, kata sangat panjang (spasi ikut hilang), satu huruf selain alif mendominasi,
   dan hampir tidak ada kata berawalan "ال". Dua ciri sekaligus (atau deretan huruf kembar yang banyak) = rusak. */
const looksScrambledArabic = (text) => {
  if (hasSpacedLetters(text) || looksSubstitutedArabic(text)) return true;
  const bare = text.replace(new RegExp(`[${AR_MARKS}ـ]`, 'g'), '');
  const words = bare.match(/[ء-ي]{2,}/g) || [];
  const letters = words.join('');
  if (words.length < 12 || letters.length < 80) return false;
  const tripleRuns = (bare.match(/([ء-ي])\1\1/g) || []).length;
  const longWords = words.filter(w => w.length >= 13).length;
  const real = words.filter(w => w.length >= 3);
  const al = real.filter(w => w.startsWith('ال')).length;
  const freq = {};
  for (const ch of letters) freq[ch] = (freq[ch] || 0) + 1;
  const [topChar, topCount] = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
  const signals = [
    tripleRuns / words.length > 0.04,
    longWords / words.length > 0.2,
    !'اأإآ'.includes(topChar) && topCount / letters.length > 0.2,
    real.length >= 20 && al / real.length < 0.03,
  ].filter(Boolean).length;
  return tripleRuns / words.length > 0.15 || signals >= 2;
};

// Hasil: { text, status } — status 'ok' | 'fixed' (dirapikan) | 'empty' (hasil scan) | 'garbled' (tidak bisa dipakai).
const cleanPdfText = (raw) => {
  const res = cleanPdfTextRaw(raw);
  if (!res.text) return res;
  const text = fixReversedLamAlef(res.text);
  return text === res.text ? res : { ...res, text, status: res.status === 'ok' ? 'fixed' : res.status };
};
const cleanPdfTextRaw = (raw) => {
  let text = String(raw || '').trim();
  if (text.replace(/\s/g, '').length < 20) return { text: '', status: 'empty' };
  let fixed = false;
  if (/[ﭐ-﷿ﹰ-﻿]/.test(text)) { text = fixPresentationForms(text); fixed = true; }
  const letters = (text.match(/\p{L}/gu) || []).length || 1;
  // Karakter privat, pengganti, dan karakter kontrol (\u0000 dari font tanpa peta Unicode) = teks tak terbaca.
  const junk = (text.match(/[\u0000-\u0008\u000E-\u001F\uE000-\uF8FF\uFFFD]/g) || []).length;
  const arabic = (text.match(/[؀-ۿ]/g) || []).length;
  const latin1 = (text.match(/[À-ÿ]/g) || []).length;
  // Font tanpa peta Unicode: huruf Arab keluar sebagai karakter privat/acak atau huruf Latin beraksen (mis. "ÇáÍãÏ").
  if (junk / letters > 0.05 || (arabic / letters < 0.1 && latin1 / letters > 0.3)) return { text, status: 'garbled' };
  if (looksScrambledArabic(text) || looksSymbolGarbage(text)) return { text, status: 'garbled' };
  const score = arabicOrderScore(text);
  if (looksReversed(score)) {
    const flipped = text.split('\n').map(l => (/[؀-ۿ]/.test(l) ? reverseLine(l) : l)).join('\n');
    const after = arabicOrderScore(flipped);
    if (after.al > after.la * 2) return { text: fixMarkOrder(flipped) || flipped, status: 'fixed' };
    return { text, status: 'garbled' };
  }
  const marks = fixMarkOrder(text);
  if (marks) return { text: marks, status: 'fixed' };
  return { text, status: fixed ? 'fixed' : 'ok' };
};

const openPdf = async (file) => {
  const pdfjs = await loadPdfJs();
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  pdf.__file = file;
  return pdf;
};

/* Sidik jari PDF (SHA-256, hex) untuk cache OCR bersama: mahasiswa yang mengunggah file muqarrar yang sama
   memakai hasil baca yang sama. Dihitung sekali per PDF, hanya saat ada halaman scan; null kalau tidak bisa. */
// PDF besar (kitab scan ratusan halaman) di HP bisa kehabisan memori saat dibaca ulang utuh untuk sidik jari, dan prosesnya
// menggantung tanpa error. Di atas batas ini cache bersama dilewati; halaman tetap dibaca seperti biasa.
const HASH_MAX_BYTES = 60 * 1024 * 1024;
const HASH_TIMEOUT_MS = 20000;
const pdfFileHash = async (pdf) => {
  if (pdf.__hash !== undefined) return pdf.__hash;
  if (!pdf.__file || pdf.__file.size > HASH_MAX_BYTES) { pdf.__hash = null; return null; }
  try {
    const work = (async () => crypto.subtle.digest('SHA-256', await pdf.__file.arrayBuffer()))();
    const digest = await Promise.race([work, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), HASH_TIMEOUT_MS))]);
    pdf.__hash = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    pdf.__hash = null;
  }
  return pdf.__hash;
};

/* Susun teks halaman dari potongan pdf.js. Banyak PDF Arab tidak menyimpan karakter spasi: jarak antar-kata
   hanya berupa posisi. Jadi spasi ditambahkan bila ada celah antara dua potongan di baris yang sama, dan
   baris baru ditentukan dari selisih tinggi relatif terhadap ukuran huruf (bukan angka tetap) — harakat yang
   disimpan sebagai potongan tersendiri, sedikit di atas/bawah hurufnya, tidak memutus kata. */
const MARKS_ONLY = new RegExp(`^[${AR_MARKS}\\s]+$`, 'u');
const joinPdfItems = (items) => {
  let out = '';
  let prev = null;
  for (const it of items) {
    if (typeof it?.str !== 'string') continue;
    const s = it.str;
    const [a, b, c, d, x, y] = it.transform;
    const h = Math.hypot(c, d) || Math.hypot(a, b) || it.height || 10;
    const w = it.width || 0;
    if (s && prev) {
      if (MARKS_ONLY.test(s)) {
        // harakat lepas: tempel ke huruf sebelumnya
      } else if (prev.eol || Math.abs(y - prev.y) > Math.max(prev.h, h) * 0.6) {
        if (!prev.eol) out += '\n';
      } else {
        const gap = Math.max(x - (prev.x + prev.w), prev.x - (x + w));
        if (gap > Math.min(prev.h, h) * 0.15 && !/\s$/.test(out) && !/^\s/.test(s)) out += ' ';
      }
    }
    out += s;
    if (it.hasEOL) { if (!/\n$/.test(out)) out += '\n'; }
    if (s || it.hasEOL) prev = { x, y, w, h, eol: !!it.hasEOL };
  }
  return out.replace(/[ \t]+\n/g, '\n');
};

/* ── Ligatur Arab yang terbalik ──
   PDF dari Word dengan font Arab tradisional menyimpan huruf dalam urutan tampilan (kiri ke kanan) dan memakai satu
   bentuk untuk beberapa huruf (لم، كا، نما، الله). Peta Unicode tiap bentuk itu benar ("لم"), tapi pdf.js membalik
   teks kanan-ke-kiri per KARAKTER, sehingga isi tiap bentuk ikut terbalik: الزكاة → الزاكة، على → عىل، الجمهور → امجلهور.
   Perbaikannya: ambil urutan bentuk huruf dari operator list halaman, cocokkan dengan potongan teks pdf.js, lalu
   balik per BENTUK. Kalau pencocokan gagal, halaman ditandai rusak (dibaca AI) — bukan diam-diam memakai teks salah. */
const ARABIC_RE = /[؀-ۿ]/;
const ARABIC_LETTER = /[ء-ي]/g;
const multiLetterArabic = (u) => (u.match(ARABIC_LETTER) || []).length > 1;

/* Bentuk "kalimat" (ﷺ ﷻ ﷽) diurai NFKC menjadi beberapa kata berspasi, lalu urutannya ikut dibalik pdf.js.
   Selama pencocokan, bentuk ini dipertahankan sebagai satu karakter dan baru diurai di akhir. */
const PHRASE_GLYPH = /[\uFDFA\uFDFB\uFDFD]/;
const normGlyph = (u) => (PHRASE_GLYPH.test(u) ? u.replace(/\uFEFF/g, '') : fixPresentationForms(u));

const pageGlyphs = async (page) => {
  const pdfjs = window.pdfjsLib;
  const ops = await page.getOperatorList();
  const out = [];
  ops.fnArray.forEach((fn, i) => {
    if (fn !== pdfjs.OPS.showText && fn !== pdfjs.OPS.showSpacedText) return;
    for (const g of ops.argsArray[i][0] || []) {
      if (g && typeof g === 'object' && typeof g.unicode === 'string') out.push(normGlyph(g.unicode));
    }
  });
  return out;
};

// Angka beserta pemisah di antaranya (٧،٥ · 12.5 · 1/2) tetap kiri-ke-kanan saat urutan bentuk dibalik.
const NUMBER_RUN = /[0-9٠-٩A-Za-z](?:[0-9٠-٩A-Za-z]|[.,:/%\-،٫٬](?=[0-9٠-٩A-Za-z]))*/g;
const keepNumbers = (t) => t.replace(NUMBER_RUN, run => [...run].reverse().join(''));
const sortedChars = (t) => [...t.replace(/\s+/g, '')].sort().join('');
const IS_MARK = new RegExp(`[${AR_MARKS}]`, 'u');

// Teks pdf.js dengan bentuk "kalimat" yang sudah diurai (dan mungkin terbalik) diganti kembali jadi satu karakter.
const collapsePhrases = (s, phrases) => {
  let out = s;
  for (const ch of phrases) {
    const full = ch.normalize('NFKC');
    out = out.split([...full].reverse().join('')).join(ch).split(full).join(ch);
  }
  return out;
};

/* Tiap potongan teks pdf.js dipasangkan dengan bentuk-bentuk huruf berikutnya di operator list (isinya harus sama,
   urutannya boleh beda). Potongan kanan-ke-kiri yang memuat ligatur disusun ulang: urutan bentuk dibalik, isi tiap
   bentuk tetap. Spasi dikembalikan sesudah huruf (bukan harakat) ke-n yang sama seperti di teks pdf.js, supaya
   harakat tetap menempel pada hurufnya. null = tidak bisa dipasangkan. */
const fixLigatureItems = (items, glyphs) => {
  const phrases = [...new Set(glyphs.filter(g => PHRASE_GLYPH.test(g)))];
  let p = 0;
  const out = [];
  for (const it of items) {
    if (typeof it?.str !== 'string' || !it.str.trim()) { out.push(it); continue; }
    const s = collapsePhrases(fixPresentationForms(it.str), phrases);
    const want = s.replace(/\s+/g, '').length;
    const segs = [];
    let have = 0;
    while (have < want && p < glyphs.length) {
      const g = glyphs[p++].replace(/\s+/g, '');
      if (!g) continue;
      segs.push(g); have += g.length;
    }
    if (have !== want || sortedChars(segs.join('')) !== sortedChars(s)) return null;
    const rtl = it.dir === 'rtl' || (it.dir !== 'ltr' && ARABIC_RE.test(s));
    const expand = (t) => phrases.reduce((acc, ch) => acc.split(ch).join(ch.normalize('NFKC')), t);
    if (!rtl || !segs.some(g => multiLetterArabic(g) || PHRASE_GLYPH.test(g))) { out.push({ ...it, str: expand(s) }); continue; }
    // Hanya huruf dasar yang diganti dengan urutan per bentuk; harakat & spasi tetap di posisi yang diberikan pdf.js
    // (penempatan harakatnya sudah benar, sedangkan urutan harakat di operator list tidak mengikuti hurufnya).
    const bases = [...keepNumbers(segs.reverse().join(''))].filter(c => !IS_MARK.test(c));
    let k = 0, str = '';
    for (const c of s) str += /\s/.test(c) || IS_MARK.test(c) ? c : (bases[k++] ?? '');
    out.push({ ...it, str: expand(str) });
  }
  return out;
};

/* Dokumen Word kadang menulis satu baris kanan-ke-kiri dalam beberapa potongan yang urutannya tidak sesuai posisi,
   dan menyisipkan karakter spasi yang sangat sempit di tengah kata ("س نة"). Untuk halaman yang diperbaiki
   ligaturnya, potongan sebaris diurutkan dari kanan ke kiri dan spasi selebar < 1/5 tinggi huruf dibuang
   (spasi antarkata yang asli ditambahkan lagi oleh joinPdfItems dari jarak antarpotongan). */
const sortRtlLines = (items) => {
  const lines = [];
  for (const it of items) {
    if (typeof it?.str !== 'string' || !it.str) continue;
    const [, , c, d, x, y] = it.transform;
    const h = Math.hypot(c, d) || it.height || 10;
    if (!it.str.trim() && (it.width || 0) < h * 0.2) continue;
    let line = lines.find(l => Math.abs(l.y - y) <= Math.max(l.h, h) * 0.5);
    if (!line) { line = { y, h, items: [] }; lines.push(line); }
    line.items.push({ it, x });
  }
  return lines.flatMap(l => {
    const arabic = l.items.filter(o => ARABIC_RE.test(o.it.str)).length;
    const sorted = arabic * 2 >= l.items.length ? [...l.items].sort((a, b) => b.x - a.x) : l.items;
    return sorted.map((o, i) => ({ ...o.it, hasEOL: i === sorted.length - 1 }));
  });
};

// Kop & kaki halaman PDF talkhis Talqeeh dibuang. Halaman yang tinggal kop = isi Arabnya tidak terbaca → dibaca dari gambarnya.
const pdfPageText = async (pdf, n) => {
  const res = await pdfPageTextRaw(pdf, n);
  if (!res.text) return res;
  const k = buangKopTalqeeh(res.text);
  if (k.ajakan) return { text: '', status: 'ok' };
  if (!k.kop || res.status === 'garbled') return res;
  return k.kosong ? { text: '', status: 'garbled' } : { ...res, text: k.text };
};
const pdfPageTextRaw = async (pdf, n) => {
  const page = await pdf.getPage(n);
  const textContent = await page.getTextContent();
  const plain = () => cleanPdfText(joinPdfItems(textContent.items));
  // Operator list hanya dibaca untuk halaman Arab, dan berhenti dicek kalau 3 halaman Arab pertama tanpa ligatur.
  const state = pdf.__ligature || (pdf.__ligature = { checked: 0, found: false });
  const hasArabic = textContent.items.some(it => typeof it?.str === 'string' && ARABIC_RE.test(it.str));
  if (!hasArabic || (!state.found && state.checked >= 3)) return plain();
  let glyphs;
  try { glyphs = await pageGlyphs(page); } catch { return plain(); }
  state.checked++;
  if (!glyphs.some(multiLetterArabic)) return plain();
  // Perbaikan ini hanya untuk PDF berurutan tampilan. PDF berurutan baca keluar terbalik dari pdf.js dan sudah
  // ditangani cleanPdfText (dibalik per baris) — jangan disentuh.
  const rawText = joinPdfItems(textContent.items);
  const before = arabicOrderScore(rawText);
  if (looksReversed(before)) return plain();
  state.found = true;
  const fixedItems = fixLigatureItems(textContent.items, glyphs);
  if (!fixedItems) return { ...plain(), status: 'garbled' };
  // Pengaman: hasil perbaikan harus tidak lebih buruk (kata berawalan "ال" tidak berkurang).
  if (arabicOrderScore(joinPdfItems(fixedItems)).al < before.al) return plain();
  // Harakat akhir kata yang terpisah spasi dari hurufnya ("عَن ِ", "أَنَّه ُ") ditempelkan kembali SEBELUM cleanPdfText,
  // supaya tidak dikira harakat yang urutannya terbalik (fixMarkOrder).
  const joined = joinPdfItems(sortRtlLines(fixedItems))
    .replace(new RegExp(`[ 	]+([${AR_MARKS}]+)(?=[\\s.,،؛:!?؟)\\]»]|$)`, 'gmu'), '$1').replace(/ {2,}/g, ' ');
  const res = cleanPdfText(joined);
  return { ...res, status: res.status === 'ok' ? 'fixed' : res.status };
};

// Halaman from..to (1-based, inklusif) beserta statusnya.
const readPdfRange = async (pdf, from, to, onPage) => {
  const pages = [];
  for (let n = from; n <= to; n++) {
    pages.push({ n, ...(await pdfPageText(pdf, n)) });
    onPage?.(n - from + 1, to - from + 1);
  }
  return pages;
};

// Semua halaman beserta statusnya; pages === null berarti PDF melebihi maxPages dan tidak diekstrak.
const readPdfPages = async (file, maxPages = 120, onPage) => {
  const pdf = await openPdf(file);
  if (pdf.numPages > maxPages) return { pdf, numPages: pdf.numPages, pages: null };
  return { pdf, numPages: pdf.numPages, pages: await readPdfRange(pdf, 1, pdf.numPages, onPage) };
};

/* Daftar isi (bookmark) PDF, dua tingkat teratas: [{ title, page, end, depth }] urut halaman, end = halaman
   terakhir bagian itu (sebelum bagian berikutnya yang setingkat atau lebih tinggi). Kosong bila PDF tanpa bookmark. */
const readPdfOutline = async (pdf) => {
  let outline = null;
  try { outline = await pdf.getOutline(); } catch { return []; }
  const out = [];
  const walk = async (items, depth) => {
    for (const it of items || []) {
      if (out.length >= 200) return;
      let page = null;
      try {
        let dest = it.dest;
        if (typeof dest === 'string') dest = await pdf.getDestination(dest);
        if (Array.isArray(dest) && dest[0] != null) {
          page = typeof dest[0] === 'number' ? dest[0] + 1 : (await pdf.getPageIndex(dest[0])) + 1;
        }
      } catch {}
      const title = String(it.title || '').replace(/\s+/g, ' ').trim();
      if (page && title) out.push({ title: title.slice(0, 120), page, depth });
      if (depth < 1 && it.items?.length) await walk(it.items, depth + 1);
    }
  };
  await walk(outline, 0);
  out.sort((a, b) => a.page - b.page || a.depth - b.depth);
  return out.map((e, k) => {
    const next = out.slice(k + 1).find(x => x.depth <= e.depth && x.page > e.page);
    return { ...e, end: next ? next.page - 1 : pdf.numPages };
  });
};

// Satu halaman → JPEG untuk dibaca OCR. Lebar ±1500 px (±180 dpi untuk A4): harakat masih terbaca, dan unggahannya
// jauh lebih kecil. Gambar ini diunggah ke server, jadi ukurannya memakan kuota transfer Vercel (Fast Origin Transfer).
// Lebar 1300 px (±155 dpi untuk A4) + abu-abu: harakat tetap terbaca, unggahan ±40% lebih kecil dari versi 1500 px berwarna.
const OCR_PAGE_WIDTH = 1300;
const OCR_JPEG_QUALITY = 0.75;
/* Warna tidak dipakai untuk membaca teks: jadikan abu-abu supaya JPEG-nya lebih kecil. Dihitung per piksel
   (bukan ctx.filter) karena Safari lama belum mendukung filter kanvas. Gagal (mis. kanvas terlalu besar) → biarkan berwarna. */
const toGrayscale = (canvas) => {
  try {
    const ctx = canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      d[i] = d[i + 1] = d[i + 2] = y;
    }
    ctx.putImageData(img, 0, 0);
  } catch {}
};
const renderPdfPage = async (pdf, n) => {
  const page = await pdf.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: Math.min(3, OCR_PAGE_WIDTH / base.width) });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  toGrayscale(canvas);
  const toJpeg = (q) => new Promise(r => canvas.toBlob(r, 'image/jpeg', q));
  // Batas unggah foto di server ±2,6 MB (base64 3,5 juta karakter): halaman yang sangat padat dikompres lagi.
  let blob = await toJpeg(OCR_JPEG_QUALITY);
  if (blob.size > 2_300_000) blob = await toJpeg(0.6);
  return new File([blob], `hal-${n}.jpg`, { type: 'image/jpeg' });
};

// Versi lama (Siap Imtihan): hanya halaman berteks, sudah dirapikan.
const extractPdfPages = async (file, maxPages = 30) => {
  const { numPages, pages } = await readPdfPages(file, maxPages);
  if (!pages) return { numPages, pages: null };
  return { numPages, pages: pages.filter(p => p.status === 'ok' || p.status === 'fixed').map(p => p.text) };
};

// PDF hasil scan (tanpa lapisan teks): render tiap halaman jadi JPEG untuk dibaca OCR.
const renderPdfPagesAsImages = async (file, maxPages = 20) => {
  const pdf = await openPdf(file);
  if (pdf.numPages > maxPages) return { numPages: pdf.numPages, images: null };
  const images = [];
  for (let i = 1; i <= pdf.numPages; i++) images.push(await renderPdfPage(pdf, i));
  return { numPages: pdf.numPages, images };
};

// Foto di atas maxSizeMB diperkecil: sisi terpanjang 2200 px (halaman dari renderPdfPage tidak diperkecil lagi).
// Kalau hasilnya tidak lebih kecil, atau gambarnya tidak bisa dibuka, berkas asli yang dipakai.
const OCR_PHOTO_MAX_SIDE = 1800;
const compressImage = (file, maxSizeMB = 0.45) => new Promise((resolve) => {
  if (file.size <= maxSizeMB * 1024 * 1024) { resolve(file); return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ratio = Math.min(1, OCR_PHOTO_MAX_SIDE / Math.max(img.width, img.height));
      canvas.width  = Math.floor(img.width  * ratio);
      canvas.height = Math.floor(img.height * ratio);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; // PNG transparan jangan jadi hitam di JPEG
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      toGrayscale(canvas);
      canvas.toBlob(
        blob => resolve(blob && blob.size < file.size ? new File([blob], file.name, { type: 'image/jpeg' }) : file),
        'image/jpeg', OCR_JPEG_QUALITY
      );
    };
    img.onerror = () => resolve(file);
    img.src = e.target.result;
  };
  reader.onerror = () => resolve(file);
  reader.readAsDataURL(file);
});

const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = (e) => resolve(e.target.result.split(',')[1]);
  reader.onerror = () => reject(new Error('Gagal membaca file'));
  reader.readAsDataURL(file);
});

/* ── Dokumen Office & TXT (dibaca di browser, tidak diunggah) ── */

const scriptPromises = {};
const loadScript = (src, globalName) => {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  if (!scriptPromises[src]) {
    scriptPromises[src] = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => window[globalName] ? resolve(window[globalName]) : reject(new Error('Library gagal dimuat'));
      script.onerror = () => { delete scriptPromises[src]; reject(new Error('Gagal memuat pembaca file')); };
      document.head.appendChild(script);
    });
  }
  return scriptPromises[src];
};
const loadJsZip   = () => loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'JSZip');
const loadMammoth = () => loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js', 'mammoth');

const parseXml = (xml) => new DOMParser().parseFromString(xml, 'application/xml');
const numberInName = (name) => parseInt((name.match(/(\d+)\.xml$/) || [])[1] || '0', 10);

const extractDocx = async (file) => {
  const mammoth = await loadMammoth();
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return value.replace(/\n{3,}/g, '\n\n').trim();
};

const extractPptx = async (file) => {
  const JSZip = await loadJsZip();
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slides = Object.keys(zip.files)
    .filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => numberInName(a) - numberInName(b));
  const out = [];
  for (const [i, name] of slides.entries()) {
    const doc = parseXml(await zip.file(name).async('string'));
    const paras = [...doc.getElementsByTagName('a:p')]
      .map(p => [...p.getElementsByTagName('a:t')].map(t => t.textContent).join(''))
      .filter(t => t.trim());
    if (paras.length) out.push(`— Slide ${i + 1} —\n${paras.join('\n')}`);
  }
  return out.join('\n\n');
};

const extractXlsx = async (file) => {
  const JSZip = await loadJsZip();
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const shared = zip.file('xl/sharedStrings.xml')
    ? [...parseXml(await zip.file('xl/sharedStrings.xml').async('string')).getElementsByTagName('si')].map(si => si.textContent)
    : [];
  const sheetNames = zip.file('xl/workbook.xml')
    ? [...parseXml(await zip.file('xl/workbook.xml').async('string')).getElementsByTagName('sheet')].map(s => s.getAttribute('name'))
    : [];
  const sheets = Object.keys(zip.files)
    .filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n))
    .sort((a, b) => numberInName(a) - numberInName(b));
  const out = [];
  for (const [i, name] of sheets.entries()) {
    const doc = parseXml(await zip.file(name).async('string'));
    const rows = [...doc.getElementsByTagName('row')].map(row =>
      [...row.getElementsByTagName('c')].map(c => {
        const type = c.getAttribute('t');
        if (type === 'inlineStr') return c.textContent;
        const v = c.getElementsByTagName('v')[0]?.textContent ?? '';
        return type === 's' ? (shared[parseInt(v, 10)] ?? '') : v;
      }).filter(v => String(v).trim()).join(' | ')
    ).filter(Boolean);
    if (rows.length) out.push(`— ${sheetNames[i] || `Sheet ${i + 1}`} —\n${rows.join('\n')}`);
  }
  return out.join('\n\n');
};

/* ── Audio & video → potongan MP3 16kHz mono 60 detik untuk ditranskrip ── */

const AUDIO_RATE    = 16000;
const CHUNK_SECONDS = 60;
const MAX_MEDIA_MINUTES = 30;

// Durasi dibaca dari metadata dulu supaya file terlalu panjang ditolak sebelum di-decode (hemat memori HP).
const getMediaDuration = (file) => new Promise((resolve) => {
  const el = document.createElement(file.type.startsWith('video/') ? 'video' : 'audio');
  const url = URL.createObjectURL(file);
  const done = (d) => { URL.revokeObjectURL(url); resolve(d); };
  el.preload = 'metadata';
  el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration : null);
  el.onerror = () => done(null);
  el.src = url;
});

const encodeWav = (samples) => {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, AUDIO_RATE, true); view.setUint32(28, AUDIO_RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new File([buffer], 'chunk.wav', { type: 'audio/wav' });
};

/* MP3 32 kbps mono ±8× lebih kecil dari WAV 16-bit, jadi upload ke server (dan kuota transfer Vercel) jauh lebih hemat.
   Encoder (lamejs) baru dimuat saat audio pertama diproses. Bila gagal dimuat, kembali ke WAV seperti dulu;
   server menerima keduanya. */
const MP3_KBPS = 32;
let lamePromise = null;
const loadLame = () => (lamePromise ||= import('@breezystack/lamejs').catch((err) => { lamePromise = null; throw err; }));

const encodeMp3 = async (samples) => {
  const { Mp3Encoder } = await loadLame();
  const encoder = new Mp3Encoder(1, AUDIO_RATE, MP3_KBPS);
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const parts = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const out = encoder.encodeBuffer(pcm.subarray(i, i + 1152));
    if (out.length) parts.push(out);
  }
  const end = encoder.flush();
  if (end.length) parts.push(end);
  if (!parts.length) throw new Error('MP3 kosong');
  return new File(parts, 'chunk.mp3', { type: 'audio/mpeg' });
};

const encodeAudio = async (samples) => {
  try {
    return await encodeMp3(samples);
  } catch (err) {
    console.warn('Encoder MP3 gagal, pakai WAV:', err);
    return encodeWav(samples);
  }
};

// Mengembalikan { duration, count, getChunk(i) → { base64, silent } }.
const prepareMediaChunks = async (file) => {
  const duration = await getMediaDuration(file);
  if (duration && duration > MAX_MEDIA_MINUTES * 60) {
    throw new Error(`Rekaman ${Math.round(duration / 60)} menit — maksimal ${MAX_MEDIA_MINUTES} menit per file. Potong rekamannya dulu, lalu tambahkan per bagian.`);
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) throw new Error('Browser ini tidak bisa memproses audio. Coba pakai Chrome terbaru.');
  const ctx = new Ctx({ sampleRate: AUDIO_RATE });
  let decoded;
  try {
    decoded = await ctx.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error('Audio di file ini tidak bisa dibaca. Coba format MP3, M4A, WAV, atau MP4.');
  } finally {
    ctx.close?.();
  }
  if (decoded.duration > MAX_MEDIA_MINUTES * 60 + 5) {
    throw new Error(`Rekaman lebih dari ${MAX_MEDIA_MINUTES} menit. Potong rekamannya dulu.`);
  }

  // Gabung semua channel jadi mono.
  const mono = new Float32Array(decoded.length);
  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    const data = decoded.getChannelData(ch);
    for (let i = 0; i < data.length; i++) mono[i] += data[i] / decoded.numberOfChannels;
  }
  const rate = decoded.sampleRate;
  const perChunk = rate * CHUNK_SECONDS;
  const count = Math.max(1, Math.ceil(mono.length / perChunk));

  const getChunk = async (i) => {
    let slice = mono.subarray(i * perChunk, Math.min(mono.length, (i + 1) * perChunk));
    let peak = 0;
    for (let j = 0; j < slice.length; j += 16) peak = Math.max(peak, Math.abs(slice[j]));
    if (peak < 0.01) return { base64: null, silent: true };
    if (rate !== AUDIO_RATE) {
      // Browser yang mengabaikan sampleRate: resample linear ke 16kHz.
      const ratio = rate / AUDIO_RATE;
      const out = new Float32Array(Math.floor(slice.length / ratio));
      for (let j = 0; j < out.length; j++) out[j] = slice[Math.floor(j * ratio)];
      slice = out;
    }
    return { base64: await fileToBase64(await encodeAudio(slice)), silent: false };
  };

  return { duration: decoded.duration, count, getChunk };
};

// Rekaman mikrofon (webm/mp4 dari MediaRecorder) → MP3 16kHz mono base64 (nama fungsi lama dipertahankan), siap untuk action "transcribe".
const recordingToWavBase64 = async (blob) => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) throw new Error('Browser ini tidak bisa memproses audio. Coba pakai Chrome terbaru.');
  const ctx = new Ctx({ sampleRate: AUDIO_RATE });
  let decoded;
  try {
    decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  } catch {
    throw new Error('Rekaman tidak bisa dibaca. Coba rekam ulang.');
  } finally {
    ctx.close?.();
  }
  const mono = new Float32Array(decoded.length);
  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    const data = decoded.getChannelData(ch);
    for (let i = 0; i < data.length; i++) mono[i] += data[i] / decoded.numberOfChannels;
  }
  let samples = mono.subarray(0, Math.min(mono.length, decoded.sampleRate * CHUNK_SECONDS));
  let peak = 0;
  for (let j = 0; j < samples.length; j += 16) peak = Math.max(peak, Math.abs(samples[j]));
  if (peak < 0.01) return { base64: null, silent: true, duration: decoded.duration };
  if (decoded.sampleRate !== AUDIO_RATE) {
    const ratio = decoded.sampleRate / AUDIO_RATE;
    const out = new Float32Array(Math.floor(samples.length / ratio));
    for (let j = 0; j < out.length; j++) out[j] = samples[Math.floor(j * ratio)];
    samples = out;
  }
  return { base64: await fileToBase64(await encodeAudio(samples)), silent: false, duration: decoded.duration };
};

// Sampel mentah dari mikrofon (Float32, sample rate perangkat) → MP3 16kHz mono base64 (nama fungsi lama dipertahankan), untuk action "live-caption".
const pcmToWavBase64 = async (samples, rate) => {
  let out = samples;
  if (rate !== AUDIO_RATE) {
    const ratio = rate / AUDIO_RATE;
    out = new Float32Array(Math.floor(samples.length / ratio));
    for (let j = 0; j < out.length; j++) out[j] = samples[Math.floor(j * ratio)];
  }
  return fileToBase64(await encodeAudio(out));
};

/* ── Deteksi jenis file ── */

const FILE_KINDS = {
  pdf:   { label: 'PDF',        exts: ['pdf'] },
  docx:  { label: 'Word',       exts: ['docx'] },
  pptx:  { label: 'PowerPoint', exts: ['pptx'] },
  xlsx:  { label: 'Excel',      exts: ['xlsx'] },
  txt:   { label: 'Teks',       exts: ['txt', 'md'] },
  foto:  { label: 'Foto',       exts: ['jpg', 'jpeg', 'png', 'webp', 'heic'] },
  audio: { label: 'Audio',      exts: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac'] },
  video: { label: 'Video',      exts: ['mp4', 'mov', 'webm', 'm4v', 'mkv'] },
};
const LEGACY_OFFICE = { doc: 'docx', ppt: 'pptx', xls: 'xlsx' };

const detectFileKind = (file) => {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (LEGACY_OFFICE[ext]) return { kind: null, error: `Format .${ext} lama belum didukung. Buka filenya lalu "Save As" .${LEGACY_OFFICE[ext]}.` };
  const byExt = Object.entries(FILE_KINDS).find(([, v]) => v.exts.includes(ext));
  if (byExt) return { kind: byExt[0] };
  if (file.type.startsWith('image/')) return { kind: 'foto' };
  if (file.type.startsWith('audio/')) return { kind: 'audio' };
  if (file.type.startsWith('video/')) return { kind: 'video' };
  if (file.type === 'text/plain') return { kind: 'txt' };
  return { kind: null, error: `File "${file.name}" belum didukung.` };
};

const ACCEPTED_FILE_TYPES = Object.values(FILE_KINDS).flatMap(v => v.exts.map(e => '.' + e)).join(',') + ',image/*,audio/*,video/*';

Object.assign(window, {
  looksSymbolGarbage,
  extractPdfPages, renderPdfPagesAsImages, readPdfPages, readPdfRange, readPdfOutline, openPdf, pdfFileHash, renderPdfPage, cleanPdfText, compressImage, fileToBase64,
  extractDocx, extractPptx, extractXlsx, prepareMediaChunks, recordingToWavBase64, pcmToWavBase64,
  detectFileKind, FILE_KINDS, ACCEPTED_FILE_TYPES, MAX_MEDIA_MINUTES,
});
