/* Satu bab dari Bank Talkhis yang dibawa ke form "Tambah materi" AI Partner (tombol "Pelajari di AI Partner").
   Cukup di memori: pindah halamannya lewat hash, tanpa muat ulang. Dilihat dulu (lihatBab), baru dilupakan setelah form terbuka. */
let titipan = null;
const MAKS_JUDUL = 120; // sama dengan batas judul materi di api/ai-partner.js

export const titipBab = ({ maddah, judul, teks }) => {
  const isi = String(teks || '').trim();
  const nama = [maddah, judul].map(s => String(s || '').trim()).filter(Boolean).join(' · ').slice(0, MAKS_JUDUL);
  titipan = isi ? { title: nama, content: isi } : null;
  return titipan;
};
export const lihatBab = () => titipan;
export const lupakanBab = () => { titipan = null; };
