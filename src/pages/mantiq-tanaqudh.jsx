import React, { useState, useMemo } from 'react';
import { JENIS, kalimat, naqidh, aksMustawi } from '../mantiq-engine.js';
/* Talqeeh — Lab Mantiq, tab Tanaqudh & 'Aks: latihan mencari naqidh dan 'aks mustawi sebuah qadhiyyah.
   Kunci jawaban dihitung src/mantiq-engine.js (naqidh, aksMustawi), jadi soalnya bisa dibuat tanpa batas. */

const AR = { fontFamily: '"Amiri", serif' };
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const HAD = [['إنسان', 'حيوان'], ['حيوان', 'أبيض'], ['إنسان', 'حجر'], ['معدن', 'ذهب'], ['طالب', 'مجتهد'], ['كاتب', 'إنسان'], ['جسم', 'متحرك'], ['طير', 'أسود']];
const TIDAK_ADA = 'none';

const ALASAN_NAQIDH = {
  A: "Naqidh mujabah kulliyyah adalah salibah juz'iyyah: kayf dan kamm-nya sama-sama dibalik.",
  E: "Naqidh salibah kulliyyah adalah mujabah juz'iyyah.",
  I: 'Naqidh mujabah juz\'iyyah adalah salibah kulliyyah.',
  O: "Naqidh salibah juz'iyyah adalah mujabah kulliyyah.",
};
const ALASAN_AKS = {
  A: ["Mujabah kulliyyah di-'aks menjadi mujabah juz'iyyah, bukan kulliyyah. Buktinya:", 'كل إنسان حيوان', 'كل حيوان إنسان'],
  E: ["Salibah kulliyyah di-'aks menjadi salibah kulliyyah juga: kalau tidak ada S yang P, pasti tidak ada P yang S."],
  I: ["Mujabah juz'iyyah di-'aks menjadi mujabah juz'iyyah."],
  O: ["Salibah juz'iyyah tidak punya 'aks lazim. Buktinya:", 'بعض الحيوان ليس بإنسان', 'بعض الإنسان ليس بحيوان'],
};
const Alasan = ({ data }) => {
  const [teks, benar, salah] = data;
  return (
    <div className="text-sm text-ink leading-relaxed">
      <p>{teks}</p>
      {benar && (
        <div className="mt-1.5 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg border border-emerald-400/30 px-2 py-1.5"><div dir="rtl" lang="ar" className="text-base" style={AR}>{benar}</div><div className="text-[10px] text-emerald-300">benar</div></div>
          <div className="rounded-lg border border-rose-400/30 px-2 py-1.5"><div dir="rtl" lang="ar" className="text-base" style={AR}>{salah}</div><div className="text-[10px] text-rose-300">salah</div></div>
        </div>
      )}
    </div>
  );
};

const buatSoal = () => {
  const [s, p] = pick(HAD);
  const q = pick(['A', 'E', 'I', 'O']);
  const jenis = pick(['naqidh', 'aks']);
  const kunci = jenis === 'naqidh' ? naqidh(q) : (aksMustawi(q) || TIDAK_ADA);
  const [os, op] = jenis === 'naqidh' ? [s, p] : [p, s];
  const opsi = shuffle(['A', 'E', 'I', 'O']).map(x => ({ id: x, teks: kalimat(x, os, op), jenis: JENIS[x].nama }));
  if (jenis === 'aks') opsi.push({ id: TIDAK_ADA, teks: 'لا عكس لها', jenis: "Tidak punya 'aks lazim" });
  return { s, p, q, jenis, kunci, opsi };
};

export const TanaqudhAks = () => {
  const [soal, setSoal] = useState(buatSoal);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ benar: 0, total: 0 });
  const benar = jawab === soal.kunci;
  const kunciTeks = useMemo(() => soal.opsi.find(o => o.id === soal.kunci), [soal]);

  return (
    <div className="mt-5" data-tanaqudh>
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span>Soal tanpa batas · dibuat otomatis</span>
        <span data-tanaqudh-skor>Benar {skor.benar} dari {skor.total}</span>
      </div>
      <div className="mt-2 rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="text-[11px] uppercase tracking-[0.18em] text-ink-muted" data-tanaqudh-jenis={soal.jenis}>
          {soal.jenis === 'naqidh' ? 'Apa naqidh qadhiyyah ini?' : "Apa 'aks mustawi qadhiyyah ini?"}
        </div>
        <div dir="rtl" lang="ar" className="mt-3 text-center text-3xl text-ink" style={AR} data-tanaqudh-soal>{kalimat(soal.q, soal.s, soal.p)}</div>
        <div className="text-center text-[11px] text-ink-muted"><span dir="rtl" lang="ar" style={AR}>{JENIS[soal.q].nama}</span> · {JENIS[soal.q].latin}</div>

        <div className="mt-4 grid sm:grid-cols-2 gap-2">
          {soal.opsi.map(o => {
            const tone = !jawab ? 'border-white/10 hover:border-gold-500/50'
              : o.id === soal.kunci ? 'border-emerald-400/60 bg-emerald-400/15'
              : o.id === jawab ? 'border-rose-400/60 bg-rose-400/15' : 'border-white/10 opacity-60';
            return (
              <button key={o.id} disabled={!!jawab} data-tanaqudh-opsi={o.id}
                onClick={() => { setJawab(o.id); setSkor(x => ({ benar: x.benar + (o.id === soal.kunci ? 1 : 0), total: x.total + 1 })); }}
                className={`rounded-xl border px-2 py-2.5 text-center ${tone}`}>
                <div dir="rtl" lang="ar" className="text-lg text-ink" style={AR}>{o.teks}</div>
                {jawab && <div className="text-[10px] text-ink-muted">{o.jenis}</div>}
              </button>
            );
          })}
        </div>

        {jawab && (
          <div className="mt-3 space-y-2" data-tanaqudh-umpan>
            <div className={`text-sm font-semibold ${benar ? 'text-emerald-300' : 'text-rose-300'}`}>
              {benar ? 'Benar!' : <>Belum tepat. Jawabannya <bdi dir="rtl" lang="ar" style={AR}>{kunciTeks.teks}</bdi>.</>}
            </div>
            {soal.jenis === 'naqidh' ? <p className="text-sm text-ink leading-relaxed">{ALASAN_NAQIDH[soal.q]}</p> : <Alasan data={ALASAN_AKS[soal.q]}/>}
            <p className="text-[11px] text-ink-muted leading-relaxed">
              {soal.jenis === 'naqidh'
                ? "Dua qadhiyyah yang mutanaqidh tidak mungkin sama-sama benar dan tidak mungkin sama-sama salah. Syaratnya: maudhu', mahmul, dan hal-hal lain sama (al-wahdat ats-tsaman), sedangkan kamm dan kayf-nya berbeda."
                : "'Aks mustawi: maudhu' dijadikan mahmul dan sebaliknya, kayf tetap, dan hasilnya pasti benar setiap kali qadhiyyah asalnya benar."}
            </p>
            <button onClick={() => { setSoal(buatSoal()); setJawab(null); }} className="btn btn-gold w-full" data-tanaqudh-lanjut>Soal berikutnya</button>
          </div>
        )}
      </div>

      <details className="mt-3 rounded-xl border border-white/10 px-3 py-2.5">
        <summary className="text-xs font-semibold text-ink cursor-pointer">Tabel ringkas naqidh dan 'aks mustawi</summary>
        <table className="mt-2 w-full text-sm" dir="rtl">
          <thead><tr className="text-[11px] text-ink-muted"><th className="text-right font-normal py-1">القضية</th><th className="text-right font-normal">نقيضها</th><th className="text-right font-normal">عكسها المستوي</th></tr></thead>
          <tbody>
            {['A', 'E', 'I', 'O'].map(q => (
              <tr key={q} className="border-t border-white/5 text-ink" style={AR}>
                <td className="py-1">{JENIS[q].nama}</td><td>{JENIS[naqidh(q)].nama}</td><td>{aksMustawi(q) ? JENIS[aksMustawi(q)].nama : 'لا عكس لها'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};
