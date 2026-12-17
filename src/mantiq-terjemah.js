/* Talqeeh — terjemah untuk Lab Mantiq (Indonesia, Melayu, Inggris; ikut bahasa tampilan).
   Kalimat qadhiyyah dibuat mesin dari had-nya (kalimat() di mantiq-engine.js), jadi terjemahnya juga disusun dari had:
   kamus istilah + pola tiap jenis qadhiyyah. Had yang tidak ada di kamus (ketikan pengguna) tetap ditulis dalam huruf Arab. */
import { uiLang } from './i18n.js';

// sifat: true = kata sifat (predikatnya tanpa "adalah", subjeknya "yang ...").
const ISTILAH = {
  'إنسان': ['manusia'], 'حيوان': ['hewan'], 'جسم': ['benda'], 'ذهب': ['emas'], 'معدن': ['logam'],
  'عالم': ['alam'], 'متغير': ['berubah', true], 'حادث': ['baru (hadits)', true], 'نبيذ': ['nabidz'],
  'مسكر': ['memabukkan', true], 'حرام': ['haram', true], 'طالب': ['pelajar'], 'مجتهد': ['rajin', true],
  'ناجح': ['lulus', true], 'فرس': ['kuda'], 'حساس': ['berindra', true], 'سواد': ['hitam (warna)'],
  'لون': ['warna'], 'عرض': ["'aradh"], 'غراب': ['gagak'], 'طير': ['burung'], 'أسود': ['hitam', true],
  'ناطق': ['berpikir (nathiq)', true], 'ضاحك': ['bisa tertawa', true], 'حجر': ['batu'], 'ماء': ['air'],
  'نار': ['api'], 'أبيض': ['putih', true], 'كاتب': ['penulis'], 'متحرك': ['bergerak', true],
  'كتاب': ['buku'], 'مفيد': ['bermanfaat', true], 'تاجر': ['pedagang'], 'صادق': ['jujur', true],
};

// Bahasa Melayu: susunan kalimatnya sama dengan Indonesia, hanya katanya berbeda.
const ISTILAH_MS = {
  'إنسان': ['manusia'], 'حيوان': ['haiwan'], 'جسم': ['jisim'], 'ذهب': ['emas'], 'معدن': ['logam'],
  'عالم': ['alam'], 'متغير': ['berubah', true], 'حادث': ['baharu (hadith)', true], 'نبيذ': ['nabidz'],
  'مسكر': ['memabukkan', true], 'حرام': ['haram', true], 'طالب': ['pelajar'], 'مجتهد': ['rajin', true],
  'ناجح': ['lulus', true], 'فرس': ['kuda'], 'حساس': ['berpancaindera', true], 'سواد': ['hitam (warna)'],
  'لون': ['warna'], 'عرض': ["'aradh"], 'غراب': ['burung gagak'], 'طير': ['burung'], 'أسود': ['hitam', true],
  'ناطق': ['berfikir (nathiq)', true], 'ضاحك': ['boleh ketawa', true], 'حجر': ['batu'], 'ماء': ['air'],
  'نار': ['api'], 'أبيض': ['putih', true], 'كاتب': ['penulis'], 'متحرك': ['bergerak', true],
  'كتاب': ['buku'], 'مفيد': ['bermanfaat', true], 'تاجر': ['peniaga'], 'صادق': ['jujur', true],
};

// English: { w: tunggal, pl: jamak, adj: kata sifat, mass: kata benda tak terhitung (tanpa a/an), an: pakai "an" }.
const N = (w, pl, o = {}) => ({ w, pl, ...o });
const A = (w) => ({ w, pl: w, adj: true });
const M = (w) => ({ w, pl: w, mass: true });
const ISTILAH_EN = {
  'إنسان': N('human', 'humans'), 'حيوان': N('animal', 'animals', { an: true }), 'جسم': N('body', 'bodies'),
  'ذهب': M('gold'), 'معدن': N('metal', 'metals'), 'عالم': N('world', 'worlds'), 'متغير': A('changing'),
  'حادث': A('originated (hadith)'), 'نبيذ': M('nabidz'), 'مسكر': A('intoxicating'), 'حرام': A('haram'),
  'طالب': N('student', 'students'), 'مجتهد': A('diligent'), 'ناجح': A('successful'), 'فرس': N('horse', 'horses'),
  'حساس': A('sentient'), 'سواد': M('blackness'), 'لون': N('colour', 'colours'), 'عرض': M("'aradh"),
  'غراب': N('crow', 'crows'), 'طير': N('bird', 'birds'), 'أسود': A('black'), 'ناطق': A('rational (nathiq)'),
  'ضاحك': A('able to laugh'), 'حجر': N('stone', 'stones'), 'ماء': M('water'), 'نار': M('fire'), 'أبيض': A('white'),
  'كاتب': N('writer', 'writers'), 'متحرك': A('moving'), 'كتاب': N('book', 'books'), 'مفيد': A('useful'),
  'تاجر': N('trader', 'traders'), 'صادق': A('honest'),
};

// Contoh mādat al-ijtimā' / al-iftirāq di Nisab Arba'.
const CONTOH = {
  id: {
    'زيد': 'Zaid', 'الصخرة': 'batu karang', 'هذا الفرس': 'kuda ini', 'ماء النيل': 'air Sungai Nil', 'نار الحطب': 'api kayu bakar',
    'الفرس': 'kuda', 'الحجر': 'batu', 'الخاتم الذهبي': 'cincin emas', 'الحديد': 'besi', 'الفرس الأبيض': 'kuda putih',
    'الفرس الأسود': 'kuda hitam', 'الثلج': 'salju', 'الرومي': 'orang Romawi (berkulit putih)', 'الزنجي': 'orang Zanji (berkulit hitam)',
    'القطن': 'kapas', 'الغراب': 'burung gagak', 'الحمام الأبيض': 'merpati putih', 'الفحم': 'arang',
  },
  ms: {
    'زيد': 'Zaid', 'الصخرة': 'batu besar', 'هذا الفرس': 'kuda ini', 'ماء النيل': 'air Sungai Nil', 'نار الحطب': 'api kayu api',
    'الفرس': 'kuda', 'الحجر': 'batu', 'الخاتم الذهبي': 'cincin emas', 'الحديد': 'besi', 'الفرس الأبيض': 'kuda putih',
    'الفرس الأسود': 'kuda hitam', 'الثلج': 'salji', 'الرومي': 'orang Rom (berkulit putih)', 'الزنجي': 'orang Zanji (berkulit hitam)',
    'القطن': 'kapas', 'الغراب': 'burung gagak', 'الحمام الأبيض': 'merpati putih', 'الفحم': 'arang',
  },
  en: {
    'زيد': 'Zaid', 'الصخرة': 'the rock', 'هذا الفرس': 'this horse', 'ماء النيل': 'Nile water', 'نار الحطب': 'a wood fire',
    'الفرس': 'the horse', 'الحجر': 'stone', 'الخاتم الذهبي': 'a gold ring', 'الحديد': 'iron', 'الفرس الأبيض': 'a white horse',
    'الفرس الأسود': 'a black horse', 'الثلج': 'snow', 'الرومي': 'a Roman (fair-skinned)', 'الزنجي': 'a Zanji (dark-skinned)',
    'القطن': 'cotton', 'الغراب': 'a crow', 'الحمام الأبيض': 'a white dove', 'الفحم': 'charcoal',
  },
};
const contohTable = () => CONTOH[uiLang()] || CONTOH.id;
// Dibaca seperti objek biasa (CONTOH_ID[ar]); isinya ikut bahasa tampilan saat dibaca.
export const CONTOH_ID = new Proxy(CONTOH.id, {
  get: (target, k) => (typeof k === 'string' ? (contohTable()[k] ?? target[k]) : target[k]),
});

const HARAKAT = /[ً-ْٰـ]/g;
const bare = (t) => String(t || '').replace(HARAKAT, '').trim().replace(/^ال/, '');
const asing = (t) => `«${bare(t)}»`;

// ---- Indonesia & Melayu: pola sama, beda kosakata dan beberapa kata penghubung ----
const POLA = {
  id: { kamus: ISTILAH, setiap: 'Setiap', sebagian: 'Sebagian', adalah: 'adalah', tiada: 'Tidak ada satu pun' },
  ms: { kamus: ISTILAH_MS, setiap: 'Setiap', sebagian: 'Sebahagian', adalah: 'ialah', tiada: 'Tiada satu pun' },
};

const terjemahMelayu = (L, q, s, p) => {
  const kata = (t) => L.kamus[bare(t)] || [asing(t), false];
  const subjek = (t) => { const [w, sifat] = kata(t); return sifat ? `yang ${w}` : w; };
  const predikat = (t, subjekSifat, negatif) => {
    const [w, sifat] = kata(t);
    if (negatif) return sifat ? `tidak ${w}` : `bukan ${w}`;
    return sifat ? (subjekSifat ? `itu ${w}` : w) : `${L.adalah} ${w}`;
  };
  const sSifat = !!kata(s)[1];
  const [w, sifat] = kata(p);
  if (q === 'A') return `${L.setiap} ${subjek(s)} ${predikat(p, sSifat)}.`;
  if (q === 'I') return `${L.sebagian} ${subjek(s)} ${predikat(p, sSifat)}.`;
  if (q === 'O') return `${L.sebagian} ${subjek(s)} ${predikat(p, sSifat, true)}.`;
  return `${L.tiada} ${subjek(s)} ${sSifat ? 'itu' : 'yang'} ${sifat ? w : `merupakan ${w}`}.`;
};

// ---- English ----
const katEn = (t) => ISTILAH_EN[bare(t)] || { w: asing(t), pl: asing(t), raw: true };
const withArticle = (e) => (e.mass ? e.w : `${e.an ? 'an' : 'a'} ${e.w}`);
// Predikat tunggal ("is a stone", "is white") dan jamak ("are stones", "are white").
const predEn = (e, plural) => (e.adj || e.mass || e.raw ? e.w : plural ? e.pl : withArticle(e));

const terjemahEn = (q, s, p) => {
  const S = katEn(s), P = katEn(p);
  if (q === 'A') {
    const subj = S.adj ? `Everything ${S.w}` : S.mass ? `All ${S.w}` : `Every ${S.w}`;
    return `${subj} is ${predEn(P, false)}.`;
  }
  if (q === 'E') {
    const subj = S.adj ? `Nothing ${S.w}` : `No ${S.w}`;
    return `${subj} is ${predEn(P, false)}.`;
  }
  // I dan O: "Some humans are writers." / "Some water is ..." / "Some intoxicating things are ..."
  const neg = q === 'O' ? ' not' : '';
  if (S.adj) return `Some ${S.w} things are${neg} ${predEn(P, true)}.`;
  if (S.mass) return `Some ${S.w} is${neg} ${predEn(P, false)}.`;
  return `Some ${S.pl} are${neg} ${predEn(P, true)}.`;
};

// Arti satu had, untuk label kecil di bawah kata Arab.
export const artiHad = (t) => {
  const k = bare(t);
  const lang = uiLang();
  if (lang === 'en') return ISTILAH_EN[k] ? ISTILAH_EN[k].w : '';
  const kamus = lang === 'ms' ? ISTILAH_MS : ISTILAH;
  return kamus[k] ? kamus[k][0] : '';
};

// Terjemah qadhiyyah q (A/E/I/O) dengan maudhu' s dan mahmul p, dalam bahasa tampilan.
export const terjemah = (q, s, p) => {
  const lang = uiLang();
  if (lang === 'en') return terjemahEn(q, s, p);
  return terjemahMelayu(POLA[lang] || POLA.id, q, s, p);
};
