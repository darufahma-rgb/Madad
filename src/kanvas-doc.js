// Pemecah dokumen Kanvas (src/components/kanvas.jsx), dipisah supaya bisa dites tanpa browser.
/* Markdown dipecah per judul (#, ##, ###). Kunci bagian = judul + urutan kemunculan, supaya catatan tetap menempel
   walau hasil AI dibuat ulang (selama judulnya sama). */
export const splitSections = (md) => {
  const lines = String(md || '').replace(/\r/g, '').split('\n');
  const out = [];
  let cur = { title: '', level: 0, lines: [] };
  let code = false;
  for (const l of lines) {
    if (/^\s*```/.test(l)) code = !code;
    const m = !code && /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(l);
    if (m) {
      if (cur.title || cur.lines.some(x => x.trim())) out.push(cur);
      cur = { title: m[2], level: m[1].length, lines: [l] };
    } else cur.lines.push(l);
  }
  if (cur.title || cur.lines.some(x => x.trim())) out.push(cur);
  const seen = {};
  return out.map(s => {
    const label = s.title.replace(/[*_`﴿﴾]/g, '').replace(/\s+/g, ' ').trim() || 'Pembuka';
    seen[label] = (seen[label] || 0) + 1;
    const md = s.lines.join('\n');
    return { key: `${label.slice(0, 80)}#${seen[label]}`, label, level: s.level || 2, md, hasBody: s.lines.slice(s.title ? 1 : 0).some(x => x.trim()) };
  });
};
