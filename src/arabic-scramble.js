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
