/* Aturan kecil lembar soal tahriri (components/KertasUjian.jsx): nomor soal & angka seperti di kertas ujian Arab. */
const URUTAN = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
export const angkaArab = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const nomorSoal = (i) => (URUTAN[i] ? `السؤال ${URUTAN[i]}` : `السؤال (${angkaArab(i + 1)})`);
export const waktuUjian = (menit) => (menit ? `${angkaArab(menit)} دقيقة` : 'غير محدد');
// Soal asli Bank Soal sering sudah memuat bobotnya sendiri, jadi bobot hanya ditulis untuk soal dari materi (dinilai 0–10).
export const bobotSoal = (soal) => (soal?.origin === 'bank' ? '' : '(١٠ درجات)');
