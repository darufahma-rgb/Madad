/* Angka uang di Talqeeh Boardgame. Harganya dibuat dekat dengan keadaan Masisir akhir 2026: harga tempat = kira-kira sewa flat
   sebulan (flat patungan 3.000–8.000 LE, flat Madinat Nasr dari 14.000 LE), dan 1 LE sekitar Rp340 (Desember 2026). Kalau kursnya
   berubah jauh, ganti KURS di sini; harga tempatnya di PETAK (monopoli.js). */
import { t, uiLang } from './i18n.js';

export const KURS = 340;
const ribu = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, uiLang() === 'id' ? '.' : ',');
export const le = (n) => (n < 0 ? '-' : '') + ribu(Math.abs(n));
export const rupiah = (n) => {
  const r = n * KURS, koma = (x) => (uiLang() === 'id' ? x.replace('.', ',') : x);
  return r >= 999500 ? t('±Rp{n} juta', { n: koma((r / 1e6).toFixed(1).replace(/\.0$/, '')) }) : t('±Rp{n} ribu', { n: Math.max(1, Math.round(r / 1000)) });
};
