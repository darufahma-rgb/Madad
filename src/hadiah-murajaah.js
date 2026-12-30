/* Hadiah imtihan Termin 1: akun yang mencoba Muraja'ah mendapat token gratis, sekali per akun.
   Dipakai server (api/_lib/hadiah-murajaah.js), halaman /murajaah, dan pop-up poster (components/poster-imtihan.jsx). */
export const HADIAH_MURAJAAH = {
  ref: 'murajaah:imtihan-t1',
  tokens: 5000,
  minimal: 5,                          // hafalan yang dibaca dan ditandai
  sampai: '2027-01-18T21:59:59Z',      // 18 Januari 2027, 23.59 Kairo
};

export const hadiahBerlaku = (now = Date.now()) => now <= Date.parse(HADIAH_MURAJAAH.sampai);
