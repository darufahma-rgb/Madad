// Terjemahan tampilan: Bahasa Indonesia (sumber), Bahasa Melayu, English.
// Kunci kamus = teks Indonesia aslinya, jadi t("Masuk") tetap tampil "Masuk" kalau terjemahannya belum ada.
// Kamus per halaman ada di src/i18n/*.js dan didaftarkan lewat addDict(). Ganti bahasa memuat ulang halaman,
// jadi komponen tidak perlu ikut "berlangganan" perubahan bahasa.

export const UI_LANGS = [
  { id: 'id', label: 'Bahasa Indonesia', short: 'ID' },
  { id: 'ms', label: 'Bahasa Melayu', short: 'MS' },
  { id: 'en', label: 'English', short: 'EN' },
];
const KEY = 'talqeeh_ui_lang';
const VALID = ['id', 'ms', 'en'];

// Bawaan: pilihan tersimpan. Tanpa pilihan: browser berbahasa Melayu → Melayu; selebihnya Indonesia.
// (Banyak pengguna Indonesia memakai browser berbahasa Inggris, jadi Inggris tidak dipilih otomatis.)
export const detectLang = (stored, languages = []) => {
  if (VALID.includes(stored)) return stored;
  return languages.some(l => /^ms\b|^ms-/i.test(String(l || ''))) ? 'ms' : 'id';
};

const readStored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const browserLangs = () => (typeof navigator !== 'undefined' ? (navigator.languages || [navigator.language]) : []);
let current = typeof window !== 'undefined' ? detectLang(readStored(), browserLangs()) : 'id';

const DICTS = { ms: {}, en: {} };
export const addDict = (lang, map) => { if (DICTS[lang]) Object.assign(DICTS[lang], map); };

export const uiLang = () => current;
export const setUiLang = (lang) => {
  if (!VALID.includes(lang)) return;
  try { localStorage.setItem(KEY, lang); } catch {}
  if (lang !== current && typeof window !== 'undefined') window.location.reload();
};
// Hanya untuk tes.
export const _setLangForTest = (lang) => { current = lang; };

// t("Halo {nama}", { nama }) — teks Indonesia sebagai kunci; {nama} diganti nilainya.
// Kata yang sama bisa beda arti per tempat: beri konteks di depan, t("menu|Lainnya"). Tanpa terjemahan,
// yang tampil teks setelah "|".
export const t = (s, vars) => {
  if (typeof s !== 'string') return s;
  let out = (current !== 'id' && DICTS[current]?.[s]) || (/^[a-z]+\|/.test(s) ? s.slice(s.indexOf('|') + 1) : s);
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return out;
};

if (typeof window !== 'undefined') {
  Object.assign(window, { t, uiLang, setUiLang, addDict, UI_LANGS });
  try { document.documentElement.lang = current; } catch {}
}
