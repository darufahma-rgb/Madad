/* Kemajuan "Buat soal imtihan" di Muraja'ah (src/pages/murajaah.jsx). Angkanya dari soal yang benar-benar sedang ditulis AI,
   dikabarkan server (kabarSoal di api/_lib/ai-partner/essays.js). Pekerjaannya juga dicatat di perangkat: server tetap
   menyelesaikan dan menyimpan soalnya walau halamannya dimuat ulang atau sambungannya putus, jadi layar tahu masih ada yang
   ditunggu dan tombolnya tidak ditekan dua kali.
   Kerja: { owner, id, judul, mulai, imtihan }; imtihan = jumlah soal materi itu sebelum mulai. */
import { ESSAY_BATCH } from './tahriri-utils.js';

export const KUNCI_SUSUN = 'talqeeh_ulang_susun';
// Server berhenti sendiri di 290 dtk (AI_PARTNER_DEADLINE_MS); lewat dari ini pasti sudah tidak dikerjakan lagi.
export const BATAS_SUSUN = 310 * 1000;

const gudang = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const catatSusun = (kerja) => { try { gudang()?.setItem(KUNCI_SUSUN, JSON.stringify(kerja)); } catch {} };
export const lupakanSusun = () => { try { gudang()?.removeItem(KUNCI_SUSUN); } catch {} };
// Pekerjaan yang masih mungkin berjalan, milik akun ini; null kalau tidak ada.
export const bacaSusun = (owner, kini = Date.now()) => {
  try {
    const k = JSON.parse(gudang()?.getItem(KUNCI_SUSUN) || 'null');
    return k && k.owner === owner && typeof k.id === 'string' && Number.isFinite(k.mulai) && kini - k.mulai < BATAS_SUSUN && k.mulai <= kini + 60000 ? k : null;
  } catch { return null; }
};

/* Bagian yang sudah selesai (0–1) untuk batang AiProgress. Sekitar sepertiga awal waktunya dipakai AI membaca dan berpikir,
   jadi soal pertama mulai dari 0,3. Belum ada soal: 0, batangnya bergerak pelan mengikuti waktu. */
export const persenSoal = ({ soal = 0, isi = 0, beres = false } = {}) => {
  if (beres) return 0.97;
  if (!soal) return 0;
  return 0.3 + 0.65 * Math.min(1, (soal - 1 + isi) / Math.max(ESSAY_BATCH, soal));
};
// Tahap yang sedang dikerjakan: 'baca' | 'tulis' | 'simpan' | 'tunggu' (hasilnya ditunggu tanpa kabar bertahap).
export const tahapSoal = (k) => (k.tunggu ? 'tunggu' : k.beres ? 'simpan' : k.soal ? 'tulis' : 'baca');

// Hasil pekerjaan yang ditunggu, dari daftar materi terbaru: { jadi: jumlah soal baru } | { habis: true } | null (masih ditunggu).
export const cekSusun = (kerja, grup, kini = Date.now()) => {
  const m = (Array.isArray(grup) ? grup : []).flatMap(g => g.materi || []).find(x => x.id === kerja.id);
  if (m && m.imtihan > (kerja.imtihan || 0)) return { jadi: m.imtihan - (kerja.imtihan || 0) };
  return kini - kerja.mulai >= BATAS_SUSUN ? { habis: true } : null;
};
