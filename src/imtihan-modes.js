import { t } from './i18n.js';
/* Empat mode Siap Imtihan: dipakai halaman Siap Imtihan dan kartunya di Library. */
export const IMTIHAN_MODES = [
  {
    id: "kompres",
    label: t("Kompres Materi"),
    labelArabic: "تلخيص المادة",
    icon: "list",
    color: "violet",
    desc: t("Rangkuman padat satu bab — definisi, dalil, hukum, pengecualian. Format siap tulis di kertas ujian."),
    tag: "Tahriri",
  },
  {
    id: "analogi",
    label: t("Analogi & Paham"),
    labelArabic: "التشبيه والفهم",
    icon: "lightbulb",
    color: "gold",
    desc: t("Konsep yang susah dicerna dijelaskan lewat analogi sehari-hari — tapi istilah teknisnya tetap benar."),
    tag: "Tahriri + Syafawi",
  },
  {
    id: "drill",
    label: t("Drill Soal Azhari"),
    labelArabic: "التدريب على الأسئلة",
    icon: "target",
    color: "violet",
    desc: t("Latihan soal persis gaya imtihan Al-Azhar: 'arrif, bayyin, wadhdhih, qaarun. Lengkap dengan model jawaban."),
    tag: "Tahriri",
  },
  {
    id: "syafawi",
    label: t("Mock Syafawi"),
    labelArabic: "محاكاة الشفوي",
    icon: "messageSquare",
    color: "gold",
    desc: t("Simulasi ujian lisan — AI berperan sebagai dosen yang menguji, follow-up jawaban, dan tantang pemahamanmu."),
    tag: "Syafawi",
  },
];
