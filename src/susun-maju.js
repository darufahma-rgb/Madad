/* Kemajuan menyusun materi (PDF, Word, talkhis) jadi ringkasan dan soal, untuk batang di layar tunggunya. Angkanya dari pekerjaan yang
   benar-benar selesai: halaman yang sudah dibaca di browser, lalu bab dan soal yang sudah ditulis AI (dikabarkan server, lihat
   hitungMaju di api/_lib/ai-partner/battle-quiz.js). Bagian tiap tahap kira-kira sebanding dengan lamanya. */
export const KIRA = { bab: 6, kartu: 14, soal: 24 };
export const TAHAP = ['baca', 'ringkasan', 'soal'];

const bagian = (n, m) => Math.min(1, Math.max(0, (n || 0) / (m || 1)));

// `x`: { tahap: 'baca' | 'scan' | 'ai' | 'usai', n, total, ringkasan, kartu, soal }. Hasilnya 0 sampai 1.
export const persenSusun = (x) => {
  if (x.tahap === 'usai') return 1;
  if (x.tahap === 'baca') return 0.02 + 0.13 * bagian(x.n, x.total);
  if (x.tahap === 'scan') return 0.15 + 0.05 * bagian(x.n, x.total);
  return x.soal ? 0.43 + 0.55 * bagian(x.soal, KIRA.soal) : x.kartu ? 0.38 + 0.05 * bagian(x.kartu, KIRA.kartu) : 0.2 + 0.18 * bagian(x.ringkasan, KIRA.bab);
};

// Tahap ke berapa dari TAHAP yang sedang dikerjakan; 3 kalau semuanya selesai.
export const tahapKe = (x) => (x.tahap === 'usai' ? 3 : x.tahap !== 'ai' ? 0 : x.soal ? 2 : 1);

/* Sisa waktunya dalam detik, dihitung dari kecepatan AI menulis soal sejauh ini; null kalau belum bisa dihitung.
   `awal`: { soal, saat } waktu soal pertama kali dicatat. */
export const sisaDetik = (awal, soal, kini) => {
  if (!awal || soal - awal.soal < 2) return null;
  return Math.max(0, KIRA.soal - soal) * (kini - awal.saat) / (soal - awal.soal) / 1000;
};

// Kemajuan sesudah kabar `kabar` datang. Batangnya tidak pernah mundur.
export const majukan = (p, kabar, kini = Date.now()) => {
  const x = { ...p, ...kabar }, soal = x.soal || 0;
  return { ...x, awal: p.awal || (soal ? { soal, saat: kini } : null), saat: kini, persen: Math.max(p.persen || 0, persenSusun(x)) };
};
