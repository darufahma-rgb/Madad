// Terjemahan tampilan: Bahasa Indonesia (sumber), Bahasa Melayu, English.
// Kunci kamus = teks Indonesia aslinya, jadi t("Masuk") tetap tampil "Masuk" kalau terjemahannya belum ada.
// Kamus per halaman ada di src/i18n/*.js dan didaftarkan lewat addDict(). Ganti bahasa memuat ulang halaman,
// jadi komponen tidak perlu ikut "berlangganan" perubahan bahasa.

import { terminOn, langsungOn } from './termin.js';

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
// Tautan berbahasa (?lang=ms, juga talqeeh.id/my): bahasa di tautan mengalahkan pilihan lama, disimpan, lalu dibuang dari alamat
// supaya tombol ganti bahasa tetap bekerja. Parameter lain dan hash (#/gabung?ref=…) tidak disentuh.
export const langFromSearch = (search = '') => {
  const v = new URLSearchParams(search).get('lang');
  return VALID.includes(v) ? v : null;
};
export const withoutLang = (search = '') => {
  const q = new URLSearchParams(search);
  q.delete('lang');
  const s = q.toString();
  return s ? `?${s}` : '';
};
const fromLink = () => {
  const lang = langFromSearch(window.location.search);
  if (!lang) return null;
  try { localStorage.setItem(KEY, lang); } catch {}
  try { window.history.replaceState(window.history.state, '', `${window.location.pathname}${withoutLang(window.location.search)}${window.location.hash}`); } catch {}
  return lang;
};
let current = typeof window !== 'undefined' && window.location ? detectLang(fromLink() || readStored(), browserLangs()) : 'id';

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
const NAMA_PAKET = { id: 'Paket Belajar', ms: 'Pakej Belajar', en: 'Study Pack' };
export const t = (s, vars) => {
  if (typeof s !== 'string') return s;
  let out = (current !== 'id' && DICTS[current]?.[s]) || (/^[a-z]+\|/.test(s) ? s.slice(s.indexOf('|') + 1) : s);
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  // Paket Imtihan bernama Paket Belajar 2027 sejak 1 Januari 2027 (src/termin.js). Sesudah {…} diisi, supaya nama paket dari sana ikut diterjemahkan.
  if (langsungOn() && /Pake[tj] (Imtihan|Belajar)/.test(out)) out = terminOn()
    ? out.replace(/\b(Paket|Pakej) Imtihan\b/g, '$1 Termin')
    : out.replace(/\bPake[tj] (?:Imtihan\b(?: 2027)?|Belajar 2027)(-mu\b)?/g, (m, mu) => NAMA_PAKET[current] + (mu || ' 2027'));
  return out;
};

if (typeof window !== 'undefined') {
  Object.assign(window, { t, uiLang, setUiLang, addDict, UI_LANGS });
  try { document.documentElement.lang = current; } catch {}
}
