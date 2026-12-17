/* Talqeeh — terjemah Indonesia untuk Lab Mantiq.
   Kalimat qadhiyyah dibuat mesin dari had-nya (kalimat() di mantiq-engine.js), jadi terjemahnya juga disusun dari had:
   kamus istilah + pola tiap jenis qadhiyyah. Had yang tidak ada di kamus (ketikan pengguna) tetap ditulis dalam huruf Arab. */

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

// Contoh mādat al-ijtimā' / al-iftirāq di Nisab Arba'.
export const CONTOH_ID = {
  'زيد': 'Zaid', 'الصخرة': 'batu karang', 'هذا الفرس': 'kuda ini', 'ماء النيل': 'air Sungai Nil', 'نار الحطب': 'api kayu bakar',
  'الفرس': 'kuda', 'الحجر': 'batu', 'الخاتم الذهبي': 'cincin emas', 'الحديد': 'besi', 'الفرس الأبيض': 'kuda putih',
  'الفرس الأسود': 'kuda hitam', 'الثلج': 'salju', 'الرومي': 'orang Romawi (berkulit putih)', 'الزنجي': 'orang Zanji (berkulit hitam)',
  'القطن': 'kapas', 'الغراب': 'burung gagak', 'الحمام الأبيض': 'merpati putih', 'الفحم': 'arang',
};

const HARAKAT = /[ً-ْٰـ]/g;
const bare = (t) => String(t || '').replace(HARAKAT, '').trim().replace(/^ال/, '');
const kata = (t) => ISTILAH[bare(t)] || [`«${bare(t)}»`, false];

// Arti satu had, untuk label kecil di bawah kata Arab.
export const artiHad = (t) => (ISTILAH[bare(t)] ? ISTILAH[bare(t)][0] : '');

const subjek = (t) => { const [w, sifat] = kata(t); return sifat ? `yang ${w}` : w; };
const predikat = (t, subjekSifat, negatif) => {
  const [w, sifat] = kata(t);
  if (negatif) return sifat ? `tidak ${w}` : `bukan ${w}`;
  return sifat ? (subjekSifat ? `itu ${w}` : w) : `adalah ${w}`;
};

// Terjemah qadhiyyah q (A/E/I/O) dengan maudhu' s dan mahmul p.
export const terjemah = (q, s, p) => {
  const sSifat = !!kata(s)[1];
  const [w, sifat] = kata(p);
  if (q === 'A') return `Setiap ${subjek(s)} ${predikat(p, sSifat)}.`;
  if (q === 'I') return `Sebagian ${subjek(s)} ${predikat(p, sSifat)}.`;
  if (q === 'O') return `Sebagian ${subjek(s)} ${predikat(p, sSifat, true)}.`;
  return `Tidak ada satu pun ${subjek(s)} ${sSifat ? 'itu' : 'yang'} ${sifat ? w : `merupakan ${w}`}.`;
};

