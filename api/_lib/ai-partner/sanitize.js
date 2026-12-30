// Validasi hasil JSON dari AI sebelum disimpan: buang entri cacat, batasi jumlah & panjang.

import { bersihHafalan, modelDariHafalan } from './hafalan.js';
export const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const str = (v, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strList = (v, maxItems, maxLen = 500) =>
  (Array.isArray(v) ? v : []).filter(isStr).slice(0, maxItems).map(s => s.trim().slice(0, maxLen));

/* Prompt meminta JSON array, tapi model kadang membungkusnya: {"questions":[...]}. Isinya tetap dipakai kalau hanya ada
   satu daftar di dalamnya; lebih dari satu berarti tidak jelas mana yang dimaksud. */
export const listOf = (raw) => {
  if (Array.isArray(raw)) return raw;
  const lists = raw && typeof raw === 'object' ? Object.values(raw).filter(v => Array.isArray(v) && v.some(x => x && typeof x === 'object')) : [];
  return lists.length === 1 ? lists[0] : [];
};

// Kutipan dasar jawaban (disalin dari materi). Tanda kutip dibuang supaya tidak merusak penanda baris sumber di layar.
const cleanSource = (v) => {
  const s = typeof v === 'string' ? v.replace(/[“”"«»]/g, '').replace(/\s+/g, ' ').trim().slice(0, 300) : '';
  return s.length >= 8 ? { source: s } : {};
};

// Kartu tanpa huruf/angka ("...", tanda baca, karakter tak terlihat) tampil kosong di layar, jadi dibuang.
const readable = (v) => isStr(v) && /[\p{L}\p{N}]/u.test(v);
export const cleanFlashcards = (raw) =>
  listOf(raw)
    .filter(c => readable(c?.q) && readable(c?.a))
    .slice(0, 30)
    .map(c => ({ q: str(c.q, 500), a: str(c.a, 1000), ...cleanSource(c.source), box: 1, due: null }));

// Kartu berbahasa Arab penuh: kedua sisinya sebagian besar huruf Arab. Kartu mufradat (depan Arab, belakang Indonesia) bukan.
const mostlyArabic = (s) => {
  const huruf = String(s || '').match(/\p{L}/gu) || [];
  return huruf.length > 0 && huruf.filter(h => /\p{Script=Arabic}/u.test(h)).length > huruf.length / 2;
};
export const isArabicCard = (c) => mostlyArabic(c?.q) && mostlyArabic(c?.a);

export const cleanQuiz = (raw) =>
  listOf(raw)
    .filter(q =>
      isStr(q?.question) &&
      Array.isArray(q.options) && q.options.length === 4 && q.options.every(isStr) &&
      Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3
    )
    .slice(0, 15)
    .map(q => ({
      question:    str(q.question, 1000),
      options:     q.options.map(o => str(o, 400)),
      answer:      q.answer,
      explanation: str(q.explanation, 1500),
      ...cleanSource(q.source),
    }));

/* Soal benar/salah (PROMPTS.tf). Pernyataan salah tanpa tashwib tetap dipakai (kuncinya tetap jelas), tapi pernyataan
   benar tidak boleh membawa tashwib. Tanda "( )", nomor, atau ✓/✗ yang ditulis AI dibuang dari pernyataan. */
export const stripTfMarks = (s) => s.replace(/^\s*[\d٠-٩]+\s*[-ـ.)]\s*/, '').replace(/\(\s*[✓✗×x]?\s*\)\s*\.?\s*$/i, '').trim();
export const cleanTrueFalse = (raw) =>
  listOf(raw)
    .filter(t => isStr(t?.statement) && typeof t.answer === 'boolean')
    .slice(0, 15)
    .map(t => ({
      statement:   str(stripTfMarks(t.statement), 600),
      answer:      t.answer,
      tashwib:     t.answer ? '' : str(t.tashwib, 600),
      arti:        str(t.arti, 600),
      explanation: str(t.explanation, 1000),
      ...cleanSource(t.source),
    }))
    .filter(t => t.statement.length >= 8);

// Pilihan yang merujuk pilihan lain ("semua benar", "A dan B") harus tetap di tempatnya.
const POSITIONAL_OPTION = /(semua|seluruh|keduanya|tidak ada)\b.*\b(benar|salah|jawaban|pilihan|di atas)|\b[A-D]\s*(dan|&|,)\s*[A-D]\b|(كل|جميع|لا شيء)\s*(مما|ما)\s*سبق|ما\s*سبق/i;

/* Model cenderung menaruh jawaban benar di posisi yang sama; urutan pilihan diacak di server
   (Fisher–Yates) dan indeks jawabannya ikut dipindah. */
export const shuffleQuizOptions = (quiz, rand = Math.random) => quiz.map(q => {
  if (q.options.some(o => POSITIONAL_OPTION.test(o))) return q;
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) };
});

export const cleanGlossary = (raw) =>
  listOf(raw)
    .filter(g => isStr(g?.ar) && isStr(g?.makna))
    .slice(0, 50)
    .map(g => ({
      ar:     str(g.ar, 120),
      jenis:  str(g.jenis, 40),
      wazan:  str(g.wazan, 40),
      akar:   str(g.akar, 40),
      makna:  str(g.makna, 400),
      contoh: str(g.contoh, 400),
    }));

const MINDMAP_MAX_NODES = 90;
export const cleanMindmap = (raw) => {
  let count = 0;
  const walk = (node, depth) => {
    if (!node || !isStr(node.label) || count >= MINDMAP_MAX_NODES) return null;
    count++;
    const out = { label: str(node.label, 140) };
    if (isStr(node.ar)) out.ar = str(node.ar, 140);
    if (isStr(node.note)) out.note = str(node.note, 300);
    if (isStr(node.detail)) out.detail = str(node.detail, 600);
    if (isStr(node.contoh)) out.contoh = str(node.contoh, 300);
    if (depth < 5 && Array.isArray(node.children)) {
      const kids = node.children.slice(0, 8).map(c => walk(c, depth + 1)).filter(Boolean);
      if (kids.length) out.children = kids;
    }
    return out;
  };
  const root = walk(Array.isArray(raw) ? { label: 'Materi', children: raw } : raw, 1);
  return root && root.children?.length ? root : null;
};

// sumber: isi materi, untuk memeriksa ayat dan hadits di hafalan (hafalan.js).
export const cleanEssays = (raw, sumber = '') =>
  listOf(raw)
    .filter(e => isStr(e?.soal_ar) && Array.isArray(e.poin) && e.poin.some(isStr))
    .slice(0, 8)
    .map(e => ({ e, hafalan: bersihHafalan(e.hafalan, sumber) }))
    .map(({ e, hafalan }) => ({
      soal_ar:       str(e.soal_ar, 600),
      soal_id:       str(e.soal_id, 600),
      jenis:         str(e.jenis, 40),
      poin:          strList(e.poin, 8),
      // rujukan (kutipan persis dari materi) sekaligus penanda soal yang hafalannya sudah lengkap (src/hafalan-arab.js).
      jawaban_model: hafalan.length ? modelDariHafalan(hafalan).slice(0, 8000) : str(e.jawaban_model || e.rujukan, 3000),
      ...(hafalan.length ? { hafalan, rujukan: str(e.rujukan, 1500) || '' } : {}),
      ...(isStr(e.tips) ? { tips: str(e.tips, 300) } : {}),
    }));

export const cleanGrade = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const skor = Number(raw.skor);
  if (!Number.isFinite(skor)) return null;
  return {
    skor:        Math.round(Math.min(10, Math.max(0, skor)) * 2) / 2,
    sudah_benar: strList(raw.sudah_benar, 8),
    kurang:      strList(raw.kurang, 8),
    koreksi_bahasa: (Array.isArray(raw.koreksi_bahasa) ? raw.koreksi_bahasa : [])
      .filter(k => isStr(k?.salah) && isStr(k?.benar))
      .slice(0, 5)
      .map(k => ({ salah: str(k.salah, 200), benar: str(k.benar, 200), alasan: str(k.alasan, 300) })),
    tips: str(raw.tips, 600),
  };
};

export const cleanIrab = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const irab = (Array.isArray(raw.irab) ? raw.irab : [])
    .filter(w => isStr(w?.kata) && isStr(w?.irab))
    .slice(0, 60)
    .map(w => {
      const alternatif = str(w.alternatif, 400);
      // "ragu" hanya dipercaya bila wajh lainnya benar-benar ditulis.
      return { kata: str(w.kata, 80), irab: str(w.irab, 300), penjelasan: str(w.penjelasan, 400), ...(w.ragu === true && alternatif ? { ragu: true, alternatif } : {}) };
    });
  if (!isStr(raw.teks) || irab.length === 0) return null;
  return {
    teks:              str(raw.teks, 1200),
    terjemah_harfiyah: str(raw.terjemah_harfiyah, 1500),
    terjemah_bebas:    str(raw.terjemah_bebas, 1500),
    irab,
    mufradat: (Array.isArray(raw.mufradat) ? raw.mufradat : [])
      .filter(m => isStr(m?.ar) && isStr(m?.makna))
      .slice(0, 15)
      .map(m => ({ ar: str(m.ar, 80), makna: str(m.makna, 200) })),
    catatan: str(raw.catatan, 800),
  };
};

// Progress yang boleh diset dari browser (penanda alur belajar).
const PROGRESS_KEYS = ['summary_read', 'mindmap_viewed', 'glossary_viewed', 'material_viewed', 'syafawi_done'];
export const cleanProgressPatch = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of PROGRESS_KEYS) if (raw[k] === true) out[k] = true;
  return out;
};

/* Laporan syafawi suara. Angka dijepit ke rentangnya, teks dipotong; null bila tidak layak ditampilkan. */
const TAQDIR = ['ممتاز', 'جيد جدا', 'جيد', 'مقبول', 'ضعيف'];
const taqdirOf = (skor) => (skor >= 85 ? 'ممتاز' : skor >= 75 ? 'جيد جدا' : skor >= 65 ? 'جيد' : skor >= 50 ? 'مقبول' : 'ضعيف');
export const cleanSyafawiReport = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const n = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
  const skor = n(raw.skor, 100);
  const a = raw.aspek && typeof raw.aspek === 'object' ? raw.aspek : {};
  const aspek = Object.fromEntries(['pemahaman', 'kelengkapan', 'istilah', 'bahasa_arab', 'kelancaran'].map(k => [k, n(a[k], 10)]));
  const list = (v, max, f) => (Array.isArray(v) ? v : []).map(f).filter(Boolean).slice(0, max);
  const per_soal = list(raw.per_soal, 10, x => (x && isStr(x.soal) ? { soal: str(x.soal, 300), skor: n(x.skor, 10), catatan: isStr(x.catatan) ? str(x.catatan, 300) : '', jawaban_ideal: isStr(x.jawaban_ideal) ? str(x.jawaban_ideal, 500) : '' } : null));
  const perbaikan = list(raw.perbaikan, 6, x => (x && isStr(x.salah) && isStr(x.benar) ? { salah: str(x.salah, 160), benar: str(x.benar, 160), alasan: isStr(x.alasan) ? str(x.alasan, 200) : '' } : null));
  const texts = (v) => list(v, 4, x => (isStr(x) ? str(x, 240) : null));
  if (!per_soal.length) return null;
  return {
    skor, taqdir: TAQDIR.includes(raw.taqdir) ? raw.taqdir : taqdirOf(skor), aspek,
    ringkasan: isStr(raw.ringkasan) ? str(raw.ringkasan, 400) : '', per_soal, perbaikan, kekuatan: texts(raw.kekuatan), saran: texts(raw.saran),
  };
};

// Laporan simulasi tahriri: skor & predikat dihitung dari skor tiap soal (bukan dari AI); AI hanya memberi aspek & narasi.
export const tahririTaqdir = (skor) => taqdirOf(skor);
export const cleanTahririReport = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const n = (v) => Math.max(0, Math.min(10, Math.round(Number(v) || 0)));
  const a = raw.aspek && typeof raw.aspek === 'object' ? raw.aspek : {};
  const aspek = Object.fromEntries(['isi', 'istilah', 'dalil', 'sistematika', 'bahasa_arab'].map(k => [k, n(a[k])]));
  const texts = (v) => (Array.isArray(v) ? v : []).filter(isStr).map(x => str(x, 240)).slice(0, 4);
  return { aspek, ringkasan: isStr(raw.ringkasan) ? str(raw.ringkasan, 400) : '', pola: isStr(raw.pola) ? str(raw.pola, 300) : '', kekuatan: texts(raw.kekuatan), saran: texts(raw.saran) };
};
