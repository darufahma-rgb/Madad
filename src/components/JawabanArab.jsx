/* Jawaban Arab per kalimat, siap ditulis di lembar ujian: Arab besar bernomor, artinya kecil di bawahnya. Lihat src/hafalan-arab.js. */
import React from 'react';
import { AiInline } from './AiRichText.jsx';
import { plainAi } from './aiMarkdown.js';

const naskh = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif', fontSize: 'clamp(19.5px, 5.2vw, 22px)', lineHeight: 1.9, textWrap: 'pretty' };

export default function JawabanArab({ baris }) {
  return (
    <ol className="space-y-4" data-jawaban-arab>
      {baris.map((x, i) => (
        <li key={i}>
          <div dir="rtl" className="flex gap-2 md:gap-3 text-ink" style={naskh}>
            {baris.length > 1 && <span className="shrink-0 text-emerald-300 font-semibold" aria-hidden="true">{(i + 1).toLocaleString('ar-EG')}</span>}
            <span className="min-w-0 flex-1 break-words">{plainAi(x.ar)}</span>
          </div>
          {x.id && <div dir="auto" className="mt-0.5 text-sm text-ink-muted leading-relaxed break-words"><AiInline text={x.id}/></div>}
        </li>
      ))}
    </ol>
  );
}
