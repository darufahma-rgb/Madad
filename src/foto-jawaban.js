/* Foto jawaban tahriri: jawaban yang ditulis di kertas difoto, disalin AI ke kotak jawaban (action 'ocr', jenis 'jawaban'),
   dicek pemiliknya, baru dinilai. Tampilannya di components/FotoJawaban.jsx. */

/* Masih tahap uji: ketepatannya untuk tulisan tangan asli belum diukur. Tombolnya hanya muncul di perangkat yang pernah membuka
   talqeeh.id/?uji=foto-jawaban#/ai-partner. Jadikan true untuk membukanya bagi semua orang. */
export const FOTO_JAWABAN_TERBUKA = false;
const KUNCI = 'talqeeh_uji_foto_jawaban';
export const fotoJawabanOn = () => {
  if (FOTO_JAWABAN_TERBUKA) return true;
  try {
    if (new URLSearchParams(window.location.search).get('uji') === 'foto-jawaban') localStorage.setItem(KUNCI, '1');
    return localStorage.getItem(KUNCI) === '1';
  } catch { return false; }
};

export const MAKS_FOTO = 4;              // per sekali baca; jawaban satu soal jarang lebih dari ini
export const TANDA_KABUR = '[؟]';        // kata yang tidak terbaca (sama dengan di JAWABAN_OCR_PROMPT)

// Salinan foto disambung di bawah jawaban yang sudah ada. → { teks, terpotong }
export const sambungJawaban = (lama, baru, maks) => {
  const semua = [String(lama || '').trimEnd(), String(baru || '').trim()].filter(Boolean).join('\n\n');
  return { teks: semua.slice(0, maks), terpotong: semua.length > maks };
};
export const jumlahKabur = (teks) => String(teks || '').split(TANDA_KABUR).length - 1;
