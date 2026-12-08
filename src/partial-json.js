/* JSON yang masih mengalir (balasan AI bertahap): ambil bagian yang sudah lengkap sampai objek/array terakhir yang utuh,
   lalu tutup kurung yang masih terbuka. Sama dengan salvageJson di api/_lib/ai.js. null bila belum ada yang utuh. */
export const partialJson = (text) => {
  const cleaned = String(text || '').replace(/^\s*```(?:json)?\s*/i, '');
  const start = cleaned.search(/[[{]/);
  if (start < 0) return null;
  const src = cleaned.slice(start);
  const cuts = [];
  const stack = [];
  let inStr = false, esc = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') stack.push(c);
    else if (c === '}' || c === ']') { stack.pop(); cuts.push([i, stack.slice()]); }
  }
  for (let k = cuts.length - 1; k >= 0 && k >= cuts.length - 50; k--) {
    const [i, open] = cuts[k];
    const closers = open.slice().reverse().map(b => (b === '{' ? '}' : ']')).join('');
    try { return JSON.parse(src.slice(0, i + 1) + closers); } catch {}
  }
  return null;
};

// Nilai string yang sedang ditulis untuk kunci tingkat atas (mis. "terjemah_bebas"), walau tanda kutip penutupnya belum datang.
export const partialString = (text, key) => {
  const m = String(text || '').match(new RegExp(`"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)`));
  if (!m) return '';
  try { return JSON.parse(`"${m[1].replace(/\\$/, '')}"`); } catch { return m[1]; }
};
