/* Harakat satu paragraf (aksi analyze, mode tasykil). Harakat tidak boleh mengubah isi: ditolak → diulang sekali dengan teguran →
   tetap ditolak berarti null (hasilnya tidak ditampilkan), dan token pengguna tidak dipotong untuk kedua percobaannya.
   ask(catatan) = panggilan AI-nya, mengembalikan teks. */
import { chargeOnSuccess, recordAiFailure } from '../ai-cost.js';
import { tasykilIntegrity } from './quality.js';

export const harakatTeks = async (text, ask) => {
  let why = '';
  try {
    return await chargeOnSuccess(async () => {
      for (const ulang of [false, true]) {
        const output = await ask(ulang ? `\nPERHATIAN: jawaban sebelumnya ditolak (${why}). Salin SELURUH teks huruf demi huruf, tanpa menghilangkan, mengganti, atau menerjemahkan apa pun; yang boleh ditambahkan hanya harakat.` : '');
        const check = tasykilIntegrity(text, output);
        if (check.ok) return output;
        why = check.why;
      }
      throw Object.assign(new Error(`harakat ditolak: ${why}`), { ditolak: true });
    });
  } catch (err) {
    if (!err?.ditolak) throw err;
    recordAiFailure(err.message, 'mutu_ditolak');
    return null;
  }
};
