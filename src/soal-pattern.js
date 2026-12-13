/* Pola Soal Imtihan — bagian murni (tanpa jaringan), dipakai server dan halaman /pola-soal.
   Prinsip: AI hanya MENGELOMPOKKAN soal ke topik (memberi daftar id soal per topik). Semua angka — berapa kali keluar,
   tahun berapa saja, jenis soal — dihitung di sini dari soal asli, jadi frekuensi tidak pernah dikarang AI. */

// Jenis soal dari kata kerja perintahnya. Urutan penting: yang lebih spesifik dulu.
export const SOAL_TYPES = [
  { id: 'banding', label: 'Membandingkan', ar: 'قارن / فرّق', re: /(قارن|وازن|فر[ّ]?ق\b|فرّق|الفرق بين|الفروق|ما الفرق)/ },
  { id: 'dalil', label: 'Menyebut dalil', ar: 'استدل / بالدليل', re: /(استدل|الدليل|بالدليل|مع الدليل|الأدلة|أدلة|دليل)/ },
  { id: 'definisi', label: 'Definisi (ta\'rif)', ar: 'عرّف', re: /(عر[ّ]?ف|التعريف|تعريف|ما معنى|المراد ب)/ },
  { id: 'alasan', label: 'Alasan (ta\'lil)', ar: 'علّل', re: /(عل[ّ]?ل|لماذا|ما السبب|ما علة|وجه)/ },
  { id: 'sebut', label: 'Menyebutkan', ar: 'اذكر / عدّد', re: /(اذكر|عد[ّ]?د|ما هي|ما هو|ما أقسام|أقسام|أنواع)/ },
  { id: 'jelas', label: 'Menjelaskan', ar: 'اشرح / بيّن / وضّح', re: /(اشرح|بي[ّ]?ن|وض[ّ]?ح|تكلم|تحدث|ناقش|فص[ّ]?ل)/ },
];
const HARAKAT = /[ً-ْٰـ]/g;
export const soalType = (arab) => {
  const t = String(arab || '').replace(HARAKAT, '');
  for (const ty of SOAL_TYPES) if (ty.re.test(t)) return ty.id;
  return 'lain';
};
export const typeLabel = (id) => SOAL_TYPES.find(t => t.id === id)?.label || 'Lainnya';

// Sidik jari daftar soal: cache dianggap basi kalau soal maddah ini bertambah/berubah.
export const questionsSig = (questions) => {
  const keys = questions.map(q => q.key).sort().join('|');
  let h = 0;
  for (let i = 0; i < keys.length; i++) h = (h * 31 + keys.charCodeAt(i)) | 0;
  return `${questions.length}:${(h >>> 0).toString(36)}`;
};

// Kunci app_settings per maddah (huruf Arab/spasi diubah jadi hash supaya aman dipakai di filter REST).
export const patternKey = (maddah) => {
  const s = String(maddah || '').trim().toLowerCase();
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0;
  return `soalPattern_${(h >>> 0).toString(36)}`;
};

// Soal yang dikirim ke AI: nomor pendek (q1, q2, …) + teks Arab dipangkas, supaya muat dan jawaban AI ringkas.
export const clusterInput = (questions, maxChars = 260) =>
  questions.map((q, n) => `q${n + 1}: ${String(q.soal_ar || '').replace(/\s+/g, ' ').slice(0, maxChars)}`).join('\n');

const yearNum = (t) => { const m = String(t || '').match(/\d{4}/); return m ? Number(m[0]) : 0; };

/* AI → topik siap tampil. ai: { topics: [{ name, name_ar, note, ids: ['q3', …] }] }.
   Soal yang tidak disebut AI masuk "Topik lain"; id ganda/asal diabaikan; satu soal hanya di satu topik. */
export const buildPattern = (questions, ai, { maddah = '', model = '' } = {}) => {
  const byShort = new Map(questions.map((q, n) => [`q${n + 1}`, q]));
  const used = new Set();
  const topicsIn = Array.isArray(ai?.topics) ? ai.topics : [];
  const topics = [];
  for (const t of topicsIn) {
    const keys = [];
    for (const raw of Array.isArray(t?.ids) ? t.ids : []) {
      const id = String(raw || '').trim().toLowerCase().replace(/^#/, '');
      const q = byShort.get(id);
      if (!q || used.has(q.key)) continue;
      used.add(q.key); keys.push(q.key);
    }
    if (!keys.length) continue;
    topics.push({ name: String(t.name || '').trim().slice(0, 90) || 'Topik', name_ar: String(t.name_ar || '').trim().slice(0, 90), note: String(t.note || '').trim().slice(0, 220), keys });
  }
  const rest = questions.filter(q => !used.has(q.key)).map(q => q.key);
  if (rest.length) topics.push({ name: 'Topik lain', name_ar: '', note: '', keys: rest, other: true });
  return { maddah, model, sig: questionsSig(questions), at: new Date().toISOString(), topics };
};

/* Statistik deterministik untuk tampilan: per topik (berapa soal, berapa tahun berbeda, tahun terakhir, jenis soal),
   keseluruhan (jumlah soal, tahun, sebaran jenis soal). Topik diurutkan: paling banyak tahun berbeda → paling banyak soal → paling baru. */
export const patternStats = (pattern, questions) => {
  const byKey = new Map(questions.map(q => [q.key, q]));
  const years = [...new Set(questions.map(q => q.tahun).filter(Boolean))].sort((a, b) => yearNum(b) - yearNum(a) || String(b).localeCompare(String(a)));
  const typeCount = {};
  for (const q of questions) { const ty = soalType(q.soal_ar); typeCount[ty] = (typeCount[ty] || 0) + 1; }
  const types = Object.entries(typeCount).map(([id, count]) => ({ id, label: typeLabel(id), count })).sort((a, b) => b.count - a.count);
  const topics = (pattern?.topics || []).map(t => {
    const qs = t.keys.map(k => byKey.get(k)).filter(Boolean);
    const tYears = [...new Set(qs.map(q => q.tahun).filter(Boolean))].sort((a, b) => yearNum(b) - yearNum(a));
    const tTypes = {};
    for (const q of qs) { const ty = soalType(q.soal_ar); tTypes[ty] = (tTypes[ty] || 0) + 1; }
    const mainType = Object.entries(tTypes).sort((a, b) => b[1] - a[1])[0]?.[0] || 'lain';
    return { ...t, questions: qs, count: qs.length, years: tYears, yearCount: tYears.length, latest: tYears[0] || '', mainType };
  }).filter(t => t.count > 0);
  topics.sort((a, b) => (a.other ? 1 : 0) - (b.other ? 1 : 0) || b.yearCount - a.yearCount || b.count - a.count || yearNum(b.latest) - yearNum(a.latest));
  const totalYears = years.length;
  return {
    total: questions.length, years, types,
    topics: topics.map(t => ({ ...t, hot: !t.other && totalYears >= 2 && t.yearCount >= Math.max(2, Math.ceil(totalYears / 2)) })),
  };
};

/* Pola × materi: topik (dari patternStats) + hasil pencocokan dengan materi pengguna ({ [nama topik]: { status, where } }).
   Urutan "prioritas belajar" mengikuti urutan pola (paling sering keluar dulu); "Topik lain" tidak ikut. */
export const withMatch = (topics, match = {}) =>
  topics.filter(t => !t.other).map(t => ({ ...t, match: match[t.name] || { status: 'tidak', where: '' } }));
// Topik yang sering keluar tapi belum ada di materi → peringatan.
export const missingHot = (rows) => rows.filter(t => t.hot && t.match.status === 'tidak');
