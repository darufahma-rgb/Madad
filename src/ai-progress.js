/* Perkiraan kemajuan jawaban AI untuk tracker (AiProgress di src/pages/ai-partner-shared.jsx). */
export const AI_PROGRESS = {
  summary:    { eta: 40, stages: ['Membaca materimu', 'Menyusun ringkasan', 'Merapikan hasil'] },
  mindmap:    { eta: 40, stages: ['Membaca materimu', 'Memetakan konsep', 'Menyusun cabang peta'] },
  flashcards: { eta: 30, stages: ['Membaca materimu', 'Memilih istilah penting', 'Menyusun kartu'] },
  glossary:   { eta: 30, stages: ['Membaca materimu', 'Mengumpulkan istilah', 'Menulis maknanya'] },
  quiz:       { eta: 35, stages: ['Membaca materimu', 'Menyusun soal', 'Memeriksa kunci jawaban'] },
  tf:         { eta: 40, stages: ['Membaca materimu', 'Menyusun pernyataan', 'Menulis tashwib & memeriksa kunci'] },
  essays:     { eta: 40, stages: ['Membaca materimu', 'Menyusun soal tahriri', 'Menulis jawaban rujukan'] },
  grade:      { eta: 25, stages: ['Membaca jawabanmu', 'Mencocokkan dengan materi', 'Menulis penilaian'] },
  irab:       { eta: 30, stages: ['Membaca teks', "Menganalisis 'amil dan kedudukan kata", "Menulis i'rab"] },
  terjemah:   { eta: 20, stages: ['Membaca paragraf', 'Menerjemahkan', 'Memeriksa hasil'] },
  tasykil:    { eta: 15, stages: ['Membaca paragraf', 'Memberi harakat', 'Memeriksa hasil'] },
  chat:       { eta: 15, stages: ['Membaca pertanyaanmu', 'Mencari di materimu', 'Menulis jawaban'] },
  duktur:     { eta: 12, stages: ['Membaca jawabanmu', 'Menilai & memilih soal'] },
  transcribe: { eta: 10, stages: ['Mendengarkan rekamanmu', 'Mengubah jadi teks'] },
  report:     { eta: 30, stages: ['Membaca semua jawabanmu', 'Menilai tiap aspek', 'Menyusun laporan'] },
  pola:       { eta: 35, stages: ['Membaca soal imtihan tahun-tahun lalu', 'Mengelompokkan per bab', 'Menghitung frekuensi'] },
  generic:    { eta: 30, stages: ['Membaca materimu', 'Menyusun hasil', 'Merapikan hasil'] },
};
// "20–40 detik" → 40 (batas atas); angka → angka.
export const etaSeconds = (eta, fallback) => {
  if (typeof eta === 'number' && eta > 0) return eta;
  const nums = String(eta || '').match(/\d+/g);
  return nums ? Math.max(...nums.map(Number)) : fallback;
};
// Kemajuan perkiraan (0–95): cepat di awal, melambat mendekati perkiraan waktu, tidak pernah 100 sebelum hasil datang.
export const estimatePct = (secs, eta) => Math.min(95, 95 * (1 - Math.exp(-secs / (eta * 0.55))));

