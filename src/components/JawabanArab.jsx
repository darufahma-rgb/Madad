/* Jawaban Arab per kalimat, siap ditulis di lembar ujian: Arab besar, artinya kecil di bawahnya. Jawaban panjang dibagi per
   bagian yang bernomor (التعريف، الدليل، …) supaya kerangkanya dihafal dulu; yang pendek nomornya per kalimat. Lihat src/hafalan-arab.js. */
import React from 'react';
import { AiInline } from './AiRichText.jsx';
import { plainAi } from './aiMarkdown.js';
import { perBagian } from '../hafalan-arab.js';

const naskh = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif', fontSize: 'clamp(19.5px, 5.2vw, 22px)', lineHeight: 1.9, textWrap: 'pretty' };
const angka = (n) => n.toLocaleString('ar-EG');

const Baris = ({ x, no }) => (
  <li>
    <div dir="rtl" className="flex gap-2 md:gap-3 text-ink" style={naskh}>
      {no && <span className="shrink-0 text-emerald-300 font-semibold" aria-hidden="true">{angka(no)}</span>}
      <span className="min-w-0 flex-1 break-words">{plainAi(x.ar)}</span>
    </div>
    {x.id && <div dir="auto" className="mt-0.5 text-sm text-ink-muted leading-relaxed break-words"><AiInline text={x.id}/></div>}
  </li>
);

export default function JawabanArab({ baris }) {
  const bagian = perBagian(baris);
  if (bagian.length < 2) return <ol className="space-y-4" data-jawaban-arab>{baris.map((x, i) => <Baris key={i} x={x} no={baris.length > 1 && i + 1}/>)}</ol>;
  return (
    <div className="space-y-6" data-jawaban-arab>
      {bagian.map((b, i) => (
        <section key={i} data-jawaban-bagian>
          {b.bag && <h3 dir="rtl" className="flex gap-2 text-emerald-300 font-semibold mb-1" style={{ ...naskh, fontSize: 19 }}><span aria-hidden="true">{angka(i + 1)}</span><span className="min-w-0 break-words">{plainAi(b.bag)}</span></h3>}
          <ol className="space-y-3">{b.baris.map((x, j) => <Baris key={j} x={x}/>)}</ol>
        </section>
      ))}
    </div>
  );
}
