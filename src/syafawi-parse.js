/* Simulasi syafawi mode panggilan: memecah balasan duktur (format syafawiSystem di api/_lib/ai-partner/prompts.js). */
const ARABIC_RE = /[؀-ۿ]/;

// Pecah balasan duktur: penilaian jawaban sebelumnya, nomor soal, pertanyaan Arab, terjemah, dan tanda sesi selesai.
export const parseDuktur = (text) => {
  const lines = String(text || '').split('\n');
  const qi = lines.findIndex(l => /\*\*Pertanyaan\s+\d+\s*\/\s*\d+\*\*/i.test(l));
  const num = qi >= 0 ? Number((lines[qi].match(/Pertanyaan\s+(\d+)/i) || [])[1]) : null;
  const clean = (l) => l.replace(/^>\s?/, '').replace(/[*_`#]/g, '').trim();
  const after = qi >= 0 ? lines.slice(qi + 1) : lines;
  const q = after.filter(l => l.trim().startsWith('>') && ARABIC_RE.test(l)).map(clean).join(' ')
    || after.map(clean).find(l => (l.match(/[؀-ۿ]/g) || []).length > l.length * 0.4) || '';
  const tr = (after.find(l => l.trim().startsWith('↳')) || '').replace(/^\s*↳\s*/, '').trim();
  const feedback = (qi >= 0 ? lines.slice(0, qi) : []).join('\n').trim();
  const final = /Nilai akhir/i.test(text);
  return { q, tr, feedback, num, final: final && qi < 0, raw: text };
};

