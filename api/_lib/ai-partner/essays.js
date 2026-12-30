/* Bank soal tahriri per materi: "Buat 5 soal baru" menambah soal di belakang yang lama, tanpa mengulang dan tanpa
   menghapus nilai. Nomor soal (index) tidak pernah bergeser, karena nilai & riwayat latihan menunjuk ke nomor itu. */
import { normalizeText } from './chunks.js';
import { MAX_ESSAYS } from '../../../src/tahriri-utils.js';

const words = (s) => new Set(normalizeText(s).split(' ').filter(Boolean));

// Soal yang hampir sama kata-katanya (beda harakat, tanda baca, atau satu kata tambahan) dianggap soal yang sama.
const SAME = 0.85;
export const sameQuestion = (a, b) => {
  const x = words(a), y = words(b);
  if (!x.size || !y.size) return false;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both) >= SAME;
};

// Dari jawaban AI, ambil yang benar-benar baru (dibanding soal lama dan sesama soal baru).
export const freshEssays = (old, incoming) => {
  const seen = (Array.isArray(old) ? old : []).map(e => e.soal_ar);
  return (Array.isArray(incoming) ? incoming : []).filter(e => {
    if (seen.some(s => sameQuestion(s, e.soal_ar))) return false;
    seen.push(e.soal_ar);
    return true;
  });
};

export const appendEssays = (old, incoming) => [...(Array.isArray(old) ? old : []), ...freshEssays(old, incoming)].slice(0, MAX_ESSAYS);

// Ditempel ke prompt pembuat soal supaya AI menguji bagian lain, bukan menulis ulang soal lama.
export const avoidEssaysNote = (old) => {
  const list = (Array.isArray(old) ? old : []).map(e => String(e?.soal_ar || '').replace(/\s+/g, ' ').trim().slice(0, 180)).filter(Boolean);
  if (!list.length) return '';
  return `\n\nSOAL YANG SUDAH ADA (jangan diulang, dan jangan hanya diganti kata-katanya):\n${list.map((s, i) => `${i + 1}. ${s}`).join('\n')}\nBuat soal baru tentang poin materi yang belum diuji di daftar itu. Kalau semua poin pokok sudah diuji, uji dari sisi lain yang jawabannya tetap ada di materi: perbandingan, alasan, dalil, syarat, atau contoh.`;
};

/* Kabar kemajuan selama AI menulis soal, dibaca dari JSON yang belum lengkap: soal = soal ke berapa yang sedang ditulis (0 = AI
   masih membaca materi dan berpikir), isi = perkiraan bagian soal itu yang sudah ditulis (0–1, dari kolom yang sudah muncul),
   beres = semua soal selesai ditulis, tinggal diperiksa dan disimpan. Dipakai batang di layar (src/susun-soal.js). */
export const hitungSoal = (teks) => {
  const soal = (teks.match(/"soal_ar"\s*:/g) || []).length;
  if (!soal) return { soal: 0, isi: 0, beres: false };
  const kini = teks.slice(teks.lastIndexOf('"soal_ar"')), ada = (k) => kini.includes(`"${k}"`);
  const baris = (kini.match(/"ar"\s*:/g) || []).length;
  const isi = ada('tips') ? 0.95 : ada('rujukan') ? 0.85 : ada('hafalan') ? 0.25 + 0.05 * Math.min(12, baris) : ada('poin') ? 0.15 : 0.05;
  return { soal, isi: Math.round(isi * 100) / 100, beres: /"tips"[\s\S]*"\s*\}\s*\]/.test(kini) };
};
// Penerima potongan teks AI: kirim(kabar) hanya dipanggil kalau hitungannya berubah.
export const kabarSoal = (kirim) => {
  let teks = '', dihitung = 0, akhir = '';
  return (potongan) => {
    teks += potongan;
    if (teks.length - dihitung < 80 && !potongan.includes(']')) return;
    dihitung = teks.length;
    const x = hitungSoal(teks), k = JSON.stringify(x);
    if (k !== akhir) { akhir = k; kirim(x); }
  };
};

/* Nilai latihan yang disimpan: `recent` terakhir utuh, ditambah nilai terbaik & terakhir tiap soal supaya soal yang sudah
   lama dikerjakan tidak kembali tertulis "Belum". Yang di luar `recent` disimpan tanpa teks jawabannya (hemat). */
export const keepAttempts = (attempts, recent) => {
  const all = Array.isArray(attempts) ? attempts : [];
  const cut = Math.max(0, all.length - recent);
  const keep = new Set();
  const best = new Map(), last = new Map();
  all.forEach((a, i) => {
    if (!Number.isInteger(a?.index)) return;
    last.set(a.index, i);
    if (!best.has(a.index) || Number(a.skor) > Number(all[best.get(a.index)].skor)) best.set(a.index, i);
  });
  for (const i of [...best.values(), ...last.values()]) keep.add(i);
  return all.map((a, i) => (i >= cut ? a : keep.has(i) ? { ...a, answer: '' } : null)).filter(Boolean);
};
