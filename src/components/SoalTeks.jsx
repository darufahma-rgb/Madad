import React from 'react';
import { parseSoalLines } from '../soal-format.js';

const FONT_ARAB = '"Scheherazade New","Noto Naskh Arabic","Traditional Arabic",serif';

const Marks = ({ marks, rtl }) => (marks || []).map((m, i) => (
  <span key={i} style={{
    display: 'inline-block', marginInlineStart: 8, padding: '0 8px', borderRadius: 99,
    fontSize: rtl ? 13 : 11, lineHeight: rtl ? '22px' : '20px', fontWeight: 600, verticalAlign: 'middle',
    color: 'var(--a-green, #3ecf8e)', background: 'rgba(62,207,142,0.1)', fontFamily: 'inherit',
  }}>{m}</span>
));

/* ── Teks soal berformat: judul tebal, isi tipis, nilai jadi label kecil ──
   lines: baris yang sudah dipecah (mis. barisJawaban); kalau kosong, `text` dipecah di sini. */
export default function SoalTeks({ text, rtl, lines, fontSize, lineHeight }) {
  const baris = lines || parseSoalLines(text);
  const base = rtl
    ? { fontSize: fontSize || 17, lineHeight: lineHeight || 2, fontFamily: FONT_ARAB }
    : { fontSize: fontSize || 14, lineHeight: lineHeight || 1.7 };
  const penanda = { fontWeight: 700, color: 'var(--a-green, #3ecf8e)', flexShrink: 0 };
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ ...base, textAlign: rtl ? 'right' : 'left' }}>
      {baris.map((l, i) => {
        if (l.type === 'deret') return (
          <div key={i} style={{ display: 'flex', flexWrap: 'wrap', columnGap: 22, color: 'var(--t-2, #cfcac0)', paddingInlineStart: rtl ? 6 : 4 }}>
            {l.butir.map((b, k) => (
              <span key={k} style={{ display: 'inline-flex', gap: 8 }}><span style={penanda}>{b.marker}</span><span>{b.text}</span></span>
            ))}
          </div>
        );
        if (l.type === 'urut') return (
          <div key={i} style={{ color: 'var(--t-2, #cfcac0)', marginTop: i ? 4 : 0 }}>
            <span style={penanda}>{l.marker}</span> {l.text}<Marks marks={l.marks} rtl={rtl}/>
          </div>
        );
        if (l.type === 'heading') return (
          <div key={i} style={{ fontWeight: 700, color: 'var(--t-1, #fff)', fontSize: '1.05em', marginTop: i ? (rtl ? 8 : 12) : 0, marginBottom: 2 }}>
            {l.text}<Marks marks={l.marks} rtl={rtl}/>
          </div>
        );
        if (l.type === 'item') return (
          <div key={i} style={{ display: 'flex', gap: 8, fontWeight: 400, color: 'var(--t-2, #cfcac0)', paddingInlineStart: rtl ? 6 : 4, marginTop: rtl ? 0 : 3 }}>
            <span style={{ ...penanda, minWidth: rtl ? 22 : 18 }}>{l.marker}</span>
            <span>{l.text}<Marks marks={l.marks} rtl={rtl}/></span>
          </div>
        );
        return (
          <div key={i} style={{ fontWeight: 400, color: 'var(--t-2, #cfcac0)', marginTop: rtl ? 0 : 3 }}>
            {l.text}<Marks marks={l.marks} rtl={rtl}/>
          </div>
        );
      })}
    </div>
  );
}
