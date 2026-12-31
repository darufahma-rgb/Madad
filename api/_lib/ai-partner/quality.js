/* Pemeriksaan mutu keluaran AI yang bisa dihitung pasti oleh kode (tanpa AI penilai):
   - harakat: huruf & kata harus sama dengan teks asli, hanya harakat yang bertambah;
   - terjemah: harus benar-benar terjemah (bukan salinan Arab) dan panjangnya wajar;
   - OCR: buang kalimat pembuka/pagar kode, dan kenali pengulangan tanpa ujung (model "macet" mengulang baris/kalimat).
   Mutu isi (ketepatan i'rab, terjemah makna) tetap diuji lewat golden set di Admin → Kualitas. */
import { normalizeText } from './chunks.js';

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g;
const arabicRatio = (t) => {
  const letters = (String(t || '').match(/\p{L}/gu) || []).length;
  return letters ? (String(t || '').match(ARABIC) || []).length / letters : 0;
};
const bigrams = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
// Koefisien Dice atas pasangan huruf: 1 = identik, mendekati 0 = berbeda jauh. O(n).
export const similarity = (a, b) => {
  const x = normalizeText(a).replace(/\s+/g, ''), y = normalizeText(b).replace(/\s+/g, '');
  if (!x && !y) return 1;
  if (x.length < 2 || y.length < 2) return x === y ? 1 : 0;
  const gx = bigrams(x), gy = bigrams(y);
  let hit = 0;
  for (const [g, n] of gx) hit += Math.min(n, gy.get(g) || 0);
  return (2 * hit) / (x.length - 1 + y.length - 1);
};
const words = (t) => normalizeText(t).split(/\s+/).filter(Boolean);

/* Baris tanpa huruf Arab (penanda halaman "[[PDF 7]]", nama foto, kop dan alamat web diktat) tidak diberi harakat dan sering
   tidak ikut disalin model. Isi Arabnya tetap utuh, jadi baris itu tidak ikut dihitung. */
const barisArab = (t) => String(t || '').split('\n').filter(b => /[ء-ي]/.test(b)).join('\n').trim();

/* Harakat tidak boleh mengubah isi: kata Arab hilang/bertambah, atau diterjemahkan, ditolak. */
export const tasykilIntegrity = (teks, output) => {
  const input = barisArab(teks), out = barisArab(output);
  if (!out) return { ok: false, why: 'kosong' };
  const wi = words(input).length, wo = words(out).length;
  if (wi >= 3 && (wo < wi * 0.95 || wo > wi * 1.05)) return { ok: false, why: `jumlah kata berubah (${wi} → ${wo})` };
  const score = similarity(input, out);
  if (score < 0.97) return { ok: false, why: `huruf berubah (kemiripan ${Math.round(score * 100)}%)`, score };
  if (arabicRatio(out) < arabicRatio(input) * 0.85) return { ok: false, why: 'sebagian teks bukan Arab lagi' };
  return { ok: true, score };
};

/* Terjemah harus Indonesia (boleh memuat istilah Arab dalam kurung), dan panjangnya wajar dibanding teks Arabnya. */
export const terjemahCheck = (input, output) => {
  const out = String(output || '').trim();
  if (!out) return { ok: false, why: 'kosong' };
  if (arabicRatio(out) > 0.5) return { ok: false, why: 'masih berbahasa Arab' };
  const wi = words(input).length, wo = out.split(/\s+/).filter(Boolean).length;
  if (wi >= 4 && wo < wi * 0.5) return { ok: false, why: `terlalu pendek (${wi} kata Arab → ${wo} kata)` };
  if (wo > wi * 8 + 40) return { ok: false, why: 'terlalu panjang (kemungkinan menambah penjelasan)' };
  return { ok: true };
};

/* Hasil OCR: buang pembuka basa-basi & pagar kode, potong pengulangan tanpa ujung. */
export const cleanOcrText = (raw) => {
  let text = String(raw || '').replace(/\r\n/g, '\n').trim();
  text = text.replace(/^```[a-z]*\n?/i, '').replace(/\n?```\s*$/i, '').trim();
  const lines = text.split('\n');
  if (lines.length > 1 && /^(berikut|ini (adalah )?(teks|hasil)|here is|here's|teks (yang )?(terbaca|hasil))\b[^\n]{0,80}:\s*$/i.test(lines[0].trim())) lines.shift();
  text = lines.join('\n').trim();
  let looped = false;
  // Satu kalimat/baris yang sama berulang berderet: model macet.
  const run = text.match(/(^|\n)([^\n]{8,}?)(\n\2){4,}/);
  if (run) { text = text.slice(0, run.index + run[1].length + run[2].length).trim(); looped = true; }
  // Potongan kalimat yang sama berulang berderet (mis. ayat yang diulang terus). Titik-titik daftar isi dan garis pemisah tidak dihitung:
  // yang diulang harus memuat huruf sungguhan.
  for (const m of text.matchAll(/(.{12,120}?)\1{4,}/gs)) {
    if ((m[1].match(/\p{L}/gu) || []).length < 8) continue;
    text = text.slice(0, m.index + m[1].length).trim(); looped = true; break;
  }
  return { text, looped };
};

/* Model pembaca foto kadang MENOLAK menyalin halaman kitab ("I need to respectfully decline… copyrighted material") dan
   penolakannya ikut tersimpan sebagai isi halaman. Dikenali dari frasa penolakan pada hasil yang hampir tanpa huruf Arab;
   halaman asli yang memang berisi kalimat serupa (jarang) tetap lolos karena isinya didominasi huruf Arab. */
const REFUSAL_RE = /(i appreciate your request|i (need to|must|have to) (respectfully )?(decline|refuse)|i('m| am) (sorry|unable|not able)|i (can ?not|can't|won't|will not) (help|assist|transcribe|reproduce|copy|provide|do)|copyright(ed)? (material|content|text)|verbatim|as an ai\b|maaf, saya (tidak|belum) (dapat|bisa)|saya tidak (dapat|bisa) (menyalin|mentranskripsi|membantu)|hak cipta)/i;
export const isOcrRefusal = (raw) => {
  const text = String(raw || '').trim();
  if (!text || !REFUSAL_RE.test(text)) return false;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const letters = (text.match(/\p{L}/gu) || []).length || 1;
  return arabic / letters < 0.5 || text.length < 400;
};

