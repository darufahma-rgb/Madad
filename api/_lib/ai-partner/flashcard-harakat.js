/* Harakat pada flashcard. Prompt sudah meminta harakat lengkap, tapi model kadang menyalin teks gundul dari muqarrar.
   Sisi kartu yang sebagian besar kata Arabnya masih gundul diberi harakat lewat SATU panggilan tambahan (hanya bila perlu),
   dan hasilnya dipakai hanya bila huruf dan katanya tetap sama. Gagal → kartunya tetap tampil apa adanya. */
import { callAIJson } from '../ai.js';
import { TASYKIL_LIST_PROMPT } from './prompts.js';
import { tasykilIntegrity } from './quality.js';

const ARABIC_WORD = /[ء-ي][ء-يً-ْٰـ]*/g;
const MARK = /[ً-ْٰ]/;

// Kata Arab minimal 3 huruf yang belum punya satu harakat pun dihitung gundul.
export const needsHarakat = (text) => {
  const words = (String(text || '').match(ARABIC_WORD) || []).filter(w => w.replace(/[ً-ْٰـ]/g, '').length >= 3);
  return words.length > 0 && words.filter(w => !MARK.test(w)).length > words.length / 2;
};

export async function addHarakat(cards, model, ask = callAIJson) {
  const jobs = [];
  cards.forEach((c, i) => ['q', 'a'].forEach(k => { if (needsHarakat(c[k])) jobs.push({ i, k, text: c[k] }); }));
  if (!jobs.length) return cards;
  let out;
  try {
    out = await ask({
      system: TASYKIL_LIST_PROMPT, messages: [{ role: 'user', content: JSON.stringify(jobs.map(j => j.text)) }],
      maxTokens: 8000, temperature: 0, model, timeLimitMs: 40000,
    });
  } catch (err) { console.warn('[flashcard-harakat]', err.message); return cards; }
  if (!Array.isArray(out)) return cards;
  const next = cards.map(c => ({ ...c }));
  // Balasan yang terpotong atau bergeser urutannya aman: tiap teks dicocokkan dulu dengan aslinya.
  jobs.forEach((j, n) => {
    const hasil = typeof out[n] === 'string' ? out[n].trim() : '';
    if (hasil && !needsHarakat(hasil) && tasykilIntegrity(j.text, hasil).ok) next[j.i][j.k] = hasil;
  });
  return next;
}
