/* i18n/mawaris.js ada di potongannya sendiri (halaman waris memakai txWaris tanpa kamus lengkap), jadi ia terbaca sebelum
   kamus lain. Didaftarkan lagi di sini, pada urutannya di src/kamus.js: untuk kata yang ada di dua kamus, yang belakangan
   yang dipakai. */
import { addDict } from '../i18n.js';
import { KAMUS_WARIS } from './mawaris.js';

for (const bahasa in KAMUS_WARIS) addDict(bahasa, KAMUS_WARIS[bahasa]);
