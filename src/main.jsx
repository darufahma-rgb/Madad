/* Talqeeh: pintu masuk. Sengaja sekecil mungkin.
   - src/inti.jsx     : yang dibutuhkan semua halaman
   - src/halaman.jsx  : daftar halaman; tiap halaman terunduh saat dibuka
   - src/kamus.js     : terjemahan Melayu & Inggris; tidak diunduh kalau tampilannya bahasa Indonesia */
import './index.css';
import './theme-light.css';
import { uiLang } from './i18n.js';
import { muatUlangSekali } from './muat.jsx';

const mulai = () => import('./inti.jsx').catch((e) => {
  // Situs baru saja ganti versi: berkas lama sudah tidak ada, jadi muat ulang sekali.
  if (!muatUlangSekali()) throw e;
});

// Kamus harus terdaftar sebelum berkas lain dibaca: banyak teks diterjemahkan sekali di awal. Kalau kamusnya gagal
// dimuat, halaman tetap jalan dalam bahasa Indonesia.
if (uiLang() === 'id') mulai();
else import('./kamus.js').catch(() => {}).then(mulai);
