/* Teks Arab yang hurufnya terpisah-pisah: sebagian PDF menyimpan tiap huruf (dan harakatnya) sebagai potongan sendiri,
   jadi hasil ekstraksi berupa "ف ي ق ء ا" dan kata-kata satu huruf. Di teks Arab asli kata satu huruf jarang
   (hanya و dan sejenisnya, biasanya menempel ke kata), jadi bila lebih dari sepertiga "kata" hanya satu huruf,
   lapisan teks PDF itu tidak bisa dipakai dan halaman dibaca ulang lewat OCR. */
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export const hasSpacedLetters = (text) => {
  const tokens = String(text || '').replace(MARKS, '').match(/[\u0621-\u064A]+/g) || [];
  if (tokens.length < 40) return false;
  const singles = tokens.filter(t => t.length === 1).length;
  return singles / tokens.length > 0.35;
};

/* Huruf tertukar: sebagian PDF muqarrar Azhar memakai font yang peta Unicode-nya salah, sehingga huruf keluar sebagai
   huruf Arab LAIN yang tetap tampak wajar: و→ك، ه→و/ى، ك→ن، ن→ف، ق→ئ ("فإنو منع مف بة البكر الصدائ لزكجيا"
   = "فإنه منع من هبة البكر الصداق لزوجها"). Deteksi lama tidak menangkapnya karena hurufnya Arab semua.
   Dua tanda yang hampir tidak pernah ada di teks Arab asli:
   - "ى" di awal/tengah kata (ى asli hanya di akhir kata), atau
   - kata berawalan و nyaris tidak ada padahal kata berawalan ك banyak (و sambung selalu sering di teks Arab). */
export const looksSubstitutedArabic = (text) => {
  const words = String(text || '').replace(MARKS, '').match(/[ء-ي]+/g) || [];
  if (words.length < 40) return false;
  const n = words.length;
  const midYa = words.filter(w => /ى./.test(w)).length;
  if (midYa >= 3 && midYa / n > 0.01) return true;
  const wa = words.filter(w => w[0] === 'و').length;
  const kaf = words.filter(w => w[0] === 'ك').length;
  return wa / n < 0.03 && kaf / n > 0.06;
};
