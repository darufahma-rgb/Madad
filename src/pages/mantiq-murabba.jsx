import React, { useState } from 'react';
import { JENIS, kalimat, hukumTaqabul } from '../mantiq-engine.js';
import { terjemah, artiHad } from '../mantiq-terjemah.js';
import { AR, Arti, Langkah } from './lab-ui.jsx';
import { t } from '../i18n.js';
/* Talqeeh — Lab Mantiq, tab Murabba' Aristoteles (مربع التقابل).
   Pilih satu sudut, tandai benar atau salah, lalu tiga sudut lain langsung terisi: pasti benar, pasti salah, atau tidak pasti.
   Status dihitung hukumTaqabul() di src/mantiq-engine.js, sama dengan latihan di tab Tanaqudh. */

const PASANGAN = [['طالب', 'مجتهد'], ['حيوان', 'أبيض'], ['جسم', 'متحرك'], ['طير', 'أسود'], ['كتاب', 'مفيد'], ['تاجر', 'صادق'], ['إنسان', 'كاتب']];
// Kanan-ke-kiri seperti di kitab: kulliyyah mujabah di kanan atas.
const POS = { A: [308, 58], E: [92, 58], I: [308, 222], O: [92, 222] };
const STATUS = {
  benar: { ar: 'صادقة', la: t('Pasti benar'), isi: '#34d399', teks: '#062b1d' },
  salah: { ar: 'كاذبة', la: t('Pasti salah'), isi: '#fb7185', teks: '#3b0712' },
  majhul: { ar: 'مجهولة', la: t('Tidak pasti'), isi: '#3a3a3a', teks: '#eeeeee' },
};
const HUB = {
  AE: ['تضاد', 'Tadhadd', t('Tidak mungkin sama-sama benar, tapi bisa sama-sama salah.')],
  IO: ['دخول تحت التضاد', 'Dukhul taht at-tadhadd', t('Tidak mungkin sama-sama salah, tapi bisa sama-sama benar.')],
  AO: ['تناقض', 'Tanaqudh', t('Tidak mungkin sama-sama benar dan tidak mungkin sama-sama salah: pasti satu benar, satu salah.')],
  EI: ['تناقض', 'Tanaqudh', t('Tidak mungkin sama-sama benar dan tidak mungkin sama-sama salah: pasti satu benar, satu salah.')],
  AI: ['تداخل', 'Tadakhul', t("Kalau kulliyyah benar, juz'iyyah-nya pasti benar. Kalau juz'iyyah salah, kulliyyah-nya pasti salah. Selain itu tidak pasti.")],
  EO: ['تداخل', 'Tadakhul', t("Kalau kulliyyah benar, juz'iyyah-nya pasti benar. Kalau juz'iyyah salah, kulliyyah-nya pasti salah. Selain itu tidak pasti.")],
};
const hub = (a, b) => HUB[[a, b].sort().join('')];

const Bagan = ({ dari, nilai, status, pilih }) => {
  const garis = (a, b, label, lx, ly) => {
    const aktif = a === dari || b === dari;
    return (
      <g key={a + b}>
        <line x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} stroke={aktif ? '#d9b66a' : 'rgba(255,255,255,0.16)'} strokeWidth={aktif ? 3.5 : 2} strokeLinecap="round"/>
        {label && <text x={lx} y={ly} textAnchor="middle" fontSize="15" fill={aktif ? '#f0d9a6' : 'rgba(255,255,255,0.5)'} style={AR}>{label}</text>}
      </g>
    );
  };
  return (
    <svg viewBox="0 0 400 280" className="w-full max-w-md mx-auto select-none" role="img" aria-label="Murabba' at-taqabul" data-murabba-bagan>
      {garis('A', 'E', 'تضاد', 200, 40)}
      {garis('I', 'O', 'دخول تحت التضاد', 200, 260)}
      {garis('A', 'I', 'تداخل', 44, 144)}
      {garis('E', 'O', 'تداخل', 356, 144)}
      {garis('A', 'O')}
      {garis('E', 'I')}
      <rect x="164" y="127" width="72" height="26" rx="13" fill="#121212"/>
      <text x="200" y="145" textAnchor="middle" fontSize="15" fill="rgba(255,255,255,0.75)" style={AR}>تناقض</text>
      {Object.entries(POS).map(([q, [x, y]]) => {
        const st = q === dari ? (nilai ? STATUS.benar : STATUS.salah) : STATUS[status[q]];
        return (
          <g key={q} onClick={() => pilih(q)} style={{ cursor: 'pointer' }} data-murabba-sudut={q} data-status={q === dari ? (nilai ? 'benar' : 'salah') : status[q]}>
            {q === dari && <rect x={x - 66} y={y - 30} width="132" height="60" rx="20" fill="none" stroke="#d9b66a" strokeWidth="3"/>}
            <rect x={x - 60} y={y - 24} width="120" height="48" rx="16" fill={st.isi}/>
            <text x={x} y={y - 3} textAnchor="middle" fontSize="15" fill={st.teks} style={AR}>{JENIS[q].nama}</text>
            <text x={x} y={y + 16} textAnchor="middle" fontSize="11" fill={st.teks} opacity="0.85">{q === dari ? t('diketahui') : st.la.toLowerCase()}</text>
          </g>
        );
      })}
    </svg>
  );
};

export const MurabbaAristoteles = () => {
  const [pi, setPi] = useState(0);
  const [dari, setDari] = useState('A');
  const [nilai, setNilai] = useState(true);
  const [s, p] = PASANGAN[pi];
  const lain = ['A', 'E', 'I', 'O'].filter(q => q !== dari);
  const status = Object.fromEntries(lain.map(q => [q, hukumTaqabul(dari, nilai, q)]));

  return (
    <div className="mt-5 space-y-3" data-murabba>
      <div className="rounded-2xl bg-white/[0.04] p-4">
        <h2 className="text-base font-semibold text-ink">{t("Pilih maudhu' dan mahmul")}</h2>
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" dir="rtl">
          {PASANGAN.map(([a, b], i) => (
            <button key={i} onClick={() => setPi(i)} aria-pressed={pi === i} data-murabba-pasangan
              className={`flex-shrink-0 px-3 py-1 rounded-full text-center transition-colors ${pi === i ? 'bg-gold-500 text-black' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`}>
              <span lang="ar" className="text-lg" style={AR}>{a} / {b}</span>
              <span dir="ltr" className={`block text-[11px] leading-none pb-0.5 ${pi === i ? 'text-black/70' : 'text-ink-muted'}`}>{artiHad(a)} / {artiHad(b)}</span>
            </button>
          ))}
        </div>

        <h2 className="mt-4 text-base font-semibold text-ink">{t('Qadhiyyah mana yang diketahui?')}</h2>
        <div className="mt-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t('Qadhiyyah yang diketahui')}>
          {['A', 'E', 'I', 'O'].map(q => (
            <button key={q} role="radio" aria-checked={dari === q} onClick={() => setDari(q)} data-murabba-dari={q}
              className={`rounded-xl px-2 py-2 text-center transition-[background-color,transform] active:scale-[0.98] ${dari === q ? 'bg-gold-500 text-black' : 'bg-white/[0.06] text-ink hover:bg-white/[0.11]'}`}>
              <div dir="rtl" lang="ar" className="text-lg leading-tight" style={AR}>{kalimat(q, s, p)}</div>
              <div className={`text-[11px] ${dari === q ? 'text-black/70' : 'text-ink-muted'}`}>{terjemah(q, s, p)}</div>
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t('Nilainya')}>
          {[[true, t('Andaikan benar'), 'صادقة'], [false, t('Andaikan salah'), 'كاذبة']].map(([v, la, ar]) => (
            <button key={la} role="radio" aria-checked={nilai === v} onClick={() => setNilai(v)} data-murabba-nilai={v ? 'benar' : 'salah'}
              className={`rounded-xl px-2 py-2 text-center font-semibold transition-colors ${nilai === v ? (v ? 'bg-emerald-400 text-black' : 'bg-rose-400 text-black') : 'bg-white/[0.06] text-ink hover:bg-white/[0.11]'}`}>
              {la} <span lang="ar" style={AR} className="text-lg font-normal">({ar})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-black/25 p-3">
        <Bagan dari={dari} nilai={nilai} status={status} pilih={setDari}/>
        <p className="mt-1 text-center text-[12px] text-ink-muted">{t('Ketuk sudut mana pun untuk menjadikannya qadhiyyah yang diketahui.')}</p>
      </div>

      <Langkah n="1" judul={t('Hasilnya untuk tiga qadhiyyah lain')} ket={nilai ? t('Seandainya «{q}» benar.', { q: kalimat(dari, s, p) }) : t('Seandainya «{q}» salah.', { q: kalimat(dari, s, p) })}>
        <ul className="space-y-2" data-murabba-hasil>
          {lain.map(q => {
            const st = STATUS[status[q]];
            const [har, hla, hket] = hub(dari, q);
            return (
              <li key={q} className="rounded-xl bg-white/[0.05] px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div dir="rtl" lang="ar" className="text-xl text-ink leading-snug" style={AR}>{kalimat(q, s, p)}</div>
                    <Arti>{terjemah(q, s, p)}</Arti>
                  </div>
                  <span className="flex-shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: st.isi, color: st.teks }}>{st.la}</span>
                </div>
                <p className="mt-1.5 text-[13px] text-ink-muted leading-snug">
                  <bdi dir="rtl" lang="ar" style={AR} className="text-[15px] text-gold-200">{har}</bdi> ({hla}): {hket}
                </p>
              </li>
            );
          })}
        </ul>
      </Langkah>

      <details className="rounded-2xl bg-white/[0.04] px-4 py-3">
        <summary className="text-sm font-semibold text-ink cursor-pointer">{t("Tabel lengkap hukum murabba'")}</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-[14px]" dir="rtl">
            <thead><tr className="text-[12px] text-ink-muted"><th className="text-right font-normal py-1">إذا</th>{['A', 'E', 'I', 'O'].map(q => <th key={q} className="text-right font-normal" style={AR}>{JENIS[q].nama}</th>)}</tr></thead>
            <tbody>
              {['A', 'E', 'I', 'O'].flatMap(d => [true, false].map(v => (
                <tr key={d + v} className="text-ink">
                  <td className="py-1.5 pl-2" style={AR}>{JENIS[d].nama} {v ? 'صادقة' : 'كاذبة'}</td>
                  {['A', 'E', 'I', 'O'].map(q => {
                    const st = q === d ? (v ? 'benar' : 'salah') : hukumTaqabul(d, v, q);
                    return <td key={q} className={st === 'benar' ? 'text-emerald-300' : st === 'salah' ? 'text-rose-300' : 'text-ink-muted'} style={AR}>{STATUS[st].ar}</td>;
                  })}
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};
