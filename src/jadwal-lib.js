/* Pustaka jadwal imtihan bersama (Mode Imtihan). Satu "slot" = satu jadwal resmi:
   tahun ajaran + fashl + banin/banat + fakultas + tingkat (+ jurusan bila fakultasnya berjurusan di tingkat itu).
   Jadwal yang diunggah satu orang (foto asli + hasil bacaan AI yang sudah dicek) disimpan untuk slot itu, sehingga
   teman se-fakultas & se-tingkat tinggal memakainya. Dipakai browser dan server (api/_lib/jadwal-lib.js). */

export const FASHL = { awwal: 'Fashl Awwal', tsani: 'Fashl Tsani' };
export const GENDERS = { banin: 'Banin', banat: 'Banat' };
export const LEVELS = ['1', '2', '3', '4', '5'];

// Tahun ajaran & fashl yang sedang berjalan: Sep–Mar → fashl awwal (imtihan Des–Feb), Apr–Agu → fashl tsani (imtihan Mei–Jul).
export const currentTerm = (d = new Date()) => {
  const m = d.getMonth() + 1, y = d.getFullYear();
  const start = m >= 9 ? y : y - 1;
  return { tahun: `${start}/${start + 1}`, fashl: m >= 9 || m <= 3 ? 'awwal' : 'tsani' };
};
export const tahunOptions = (d = new Date()) => {
  const s = Number(currentTerm(d).tahun.slice(0, 4));
  return [s - 1, s, s + 1].map(y => `${y}/${y + 1}`);
};

const clip = (v, re) => (re.test(String(v || '')) ? String(v) : '');
export const cleanSlot = (raw = {}) => {
  const tahun = clip(raw.tahun, /^\d{4}\/\d{4}$/);
  const slot = {
    tahun: tahun && Number(tahun.slice(5)) === Number(tahun.slice(0, 4)) + 1 ? tahun : '',
    fashl: FASHL[raw.fashl] ? raw.fashl : '',
    gender: GENDERS[raw.gender] ? raw.gender : '',
    faculty: clip(raw.faculty, /^[a-z][a-z_-]{1,29}$/),
    level: LEVELS.includes(String(raw.level)) ? String(raw.level) : '',
    major: clip(raw.major, /^[a-z][a-z_-]{1,29}$/),
  };
  return slot;
};
export const slotComplete = (s) => !!(s && s.tahun && s.fashl && s.gender && s.faculty && s.level);
export const slotId = (s) => [s.tahun, s.fashl, s.gender, s.faculty, s.level, s.major || '-'].join('|');
// Kunci app_settings (aman untuk filter REST).
export const slotKey = (s) => {
  const str = slotId(s);
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33 + str.charCodeAt(i)) | 0;
  return `jadwalLib_${(h >>> 0).toString(36)}_${s.tahun.slice(2, 4)}${s.fashl[0]}${s.gender[3]}${s.level}`;
};

// Fakultas untuk banin/banat (data FACULTIES dari src/data.jsx) & apakah perlu memilih jurusan di tingkat itu.
export const facultiesFor = (all, gender) => (all || []).filter(f => !f.forGender || f.forGender === 'all' || f.forGender === gender);
export const majorsFor = (fac, level) => (fac && fac.majorsStartLevel && Number(level) >= fac.majorsStartLevel ? (fac.majors || []) : []);

export const slotLabel = (s, all = []) => {
  const fac = (all || []).find(f => f.id === s.faculty);
  const major = fac?.majors?.find(m => m.id === s.major);
  return [fac?.label || s.faculty, major?.label, `Tingkat ${s.level}`, GENDERS[s.gender], `${FASHL[s.fashl]} ${s.tahun}`].filter(Boolean).join(' · ');
};

// Sidik jari isi jadwal (untuk tahu apakah pengguna mengubah jadwal dari pustaka sebelum dipakai).
export const examsSig = (exams) => JSON.stringify((exams || []).filter(e => e.maddah && e.date).map(e => [String(e.maddah).trim(), e.date, e.kind || 'tahriri']).sort());
