import React, { useState, useMemo } from 'react';
import { JENIS, kalimat, naqidh, aksMustawi, hukumTaqabul } from '../mantiq-engine.js';
import { AR, Arti, PapanSkor, nadaPilihan, Umpan } from './lab-ui.jsx';
import { terjemah } from '../mantiq-terjemah.js';
import { t } from '../i18n.js';
/* Talqeeh — Lab Mantiq, tab Tanaqudh & 'Aks: latihan mencari naqidh dan 'aks mustawi sebuah qadhiyyah.
   Kunci jawaban dihitung src/mantiq-engine.js (naqidh, aksMustawi), jadi soalnya bisa dibuat tanpa batas.
   Setelah menjawab: naqidh diperlihatkan di murabba' at-taqabul, 'aks diperlihatkan sebagai pertukaran maudhu' dan mahmul. */

const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const HAD = [['إنسان', 'حيوان'], ['حيوان', 'أبيض'], ['إنسان', 'حجر'], ['معدن', 'ذهب'], ['طالب', 'مجتهد'], ['كاتب', 'إنسان'], ['جسم', 'متحرك'], ['طير', 'أسود']];
const TIDAK_ADA = 'none';

const ALASAN_NAQIDH = {
  A: t("Naqidh mujabah kulliyyah adalah salibah juz'iyyah: kayf dan kamm-nya sama-sama dibalik."),
  E: t("Naqidh salibah kulliyyah adalah mujabah juz'iyyah."),
  I: t("Naqidh mujabah juz'iyyah adalah salibah kulliyyah."),
  O: t("Naqidh salibah juz'iyyah adalah mujabah kulliyyah."),
};
const ALASAN_AKS = {
  A: [t("Mujabah kulliyyah di-'aks menjadi mujabah juz'iyyah, bukan kulliyyah. Buktinya:"), 'كل إنسان حيوان', 'كل حيوان إنسان'],
  E: [t("Salibah kulliyyah di-'aks menjadi salibah kulliyyah juga: kalau tidak ada S yang P, pasti tidak ada P yang S.")],
  I: [t("Mujabah juz'iyyah di-'aks menjadi mujabah juz'iyyah.")],
  O: [t("Salibah juz'iyyah tidak punya 'aks lazim. Buktinya:"), 'بعض الحيوان ليس بإنسان', 'بعض الإنسان ليس بحيوان'],
};

// Murabba' at-taqabul: empat qadhiyyah di empat sudut; garis silang = tanaqudh.
const POS = { A: [262, 34], E: [58, 34], I: [262, 166], O: [58, 166] };
const Murabba = ({ dari, ke }) => {
  const garis = (a, b, label, lx, ly, aktif) => (
    <g>
      <line x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} stroke={aktif ? '#d9b66a' : 'rgba(255,255,255,0.18)'} strokeWidth={aktif ? 4 : 2} strokeLinecap="round"/>
      {label && <text x={lx} y={ly} textAnchor="middle" fontSize="13" fill={aktif ? '#f0d9a6' : 'rgba(255,255,255,0.55)'} style={AR}>{label}</text>}
    </g>
  );
  const on = (a, b) => (dari === a && ke === b) || (dari === b && ke === a);
  const silang = on('A', 'O'), silang2 = on('E', 'I');
  return (
    <svg viewBox="0 0 320 200" className="w-full max-w-sm mx-auto" role="img" aria-label="Murabba' at-taqabul" data-murabba>
      {garis('A', 'E', 'تضاد', 160, 26, on('A', 'E'))}
      {garis('I', 'O', 'دخول تحت التضاد', 160, 186, on('I', 'O'))}
      {garis('A', 'I', 'تداخل', 300, 104, on('A', 'I'))}
      {garis('E', 'O', 'تداخل', 22, 104, on('E', 'O'))}
      {garis('A', 'O', null, 0, 0, silang)}
      {garis('E', 'I', null, 0, 0, silang2)}
      <rect x="128" y="88" width="64" height="24" rx="12" fill="#121212"/>
      <text x="160" y="105" textAnchor="middle" fontSize="15" fill={silang || silang2 ? '#f0d9a6' : 'rgba(255,255,255,0.7)'} style={AR}>تناقض</text>
      {Object.entries(POS).map(([q, [x, y]]) => {
        const warna = q === ke ? '#34d399' : q === dari ? '#d9b66a' : '#2a2a2a';
        return (
          <g key={q}>
            <rect x={x - 52} y={y - 16} width="104" height="32" rx="16" fill={warna}/>
            <text x={x} y={y + 6} textAnchor="middle" fontSize="16" fill={q === ke || q === dari ? '#111' : '#eee'} style={AR}>{JENIS[q].nama}</text>
          </g>
        );
      })}
    </svg>
  );
};

// 'Aks mustawi: maudhu' dan mahmul bertukar tempat.
const Tukar = ({ s, p }) => {
  const kotak = (x, la, w) => (
    <div className={`rounded-xl px-2 py-1.5 text-center ${w}`}>
      <div lang="ar" className="text-lg leading-tight" style={AR}>{x}</div>
      <div dir="ltr" className="text-[11px] opacity-80">{la}</div>
    </div>
  );
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2" dir="rtl" data-tukar>
      <div className="grid grid-cols-2 gap-1">{kotak(s, "maudhu'", 'bg-sky-400/15 text-sky-200')}{kotak(p, 'mahmul', 'bg-emerald-400/15 text-emerald-200')}</div>
      <span className="text-2xl text-gold-300" aria-label={t('ditukar')}>⇄</span>
      <div className="grid grid-cols-2 gap-1">{kotak(p, "maudhu'", 'bg-emerald-400/15 text-emerald-200')}{kotak(s, 'mahmul', 'bg-sky-400/15 text-sky-200')}</div>
    </div>
  );
};

// Hubungan dua qadhiyyah di murabba' dan kaidahnya.
const HUBUNGAN = (a, b) => {
  const k = [a, b].sort().join('');
  if (k === 'AO' || k === 'EI') return ['تناقض', t('Tanaqudh: tidak mungkin sama-sama benar, dan tidak mungkin sama-sama salah.')];
  if (k === 'AE') return ['تضاد', t('Tadhadd: tidak mungkin sama-sama benar, tapi bisa sama-sama salah.')];
  if (k === 'IO') return ['دخول تحت التضاد', t('Dukhul taht at-tadhadd: tidak mungkin sama-sama salah, tapi bisa sama-sama benar.')];
  return ['تداخل', t("Tadakhul: kalau kulliyyah benar, juz'iyyah-nya pasti benar; kalau juz'iyyah salah, kulliyyah-nya pasti salah. Selain dua keadaan itu, tidak pasti.")];
};
const NILAI = [
  { id: 'benar', ar: 'صادقة', la: t('Pasti benar') },
  { id: 'salah', ar: 'كاذبة', la: t('Pasti salah') },
  { id: 'majhul', ar: 'مجهولة', la: t('Tidak pasti') },
];

const buatSoal = () => {
  const [s, p] = pick(HAD);
  const q = pick(['A', 'E', 'I', 'O']);
  const jenis = pick(['naqidh', 'aks', 'taqabul', 'taqabul']);
  if (jenis === 'taqabul') {
    // Pasangan yang benar-salahnya memang belum jelas, supaya "seandainya benar/salah" tidak terasa janggal.
    const [s, p] = pick([['طالب', 'مجتهد'], ['حيوان', 'أبيض'], ['جسم', 'متحرك'], ['طير', 'أسود'], ['كتاب', 'مفيد'], ['تاجر', 'صادق']]);
    const ke = pick(['A', 'E', 'I', 'O'].filter(x => x !== q));
    const nilai = Math.random() < 0.5;
    return { s, p, q, ke, nilai, jenis, kunci: hukumTaqabul(q, nilai, ke), opsi: NILAI.map(n => ({ id: n.id, teks: n.ar, jenis: n.la })) };
  }
  const kunci = jenis === 'naqidh' ? naqidh(q) : (aksMustawi(q) || TIDAK_ADA);
  const [os, op] = jenis === 'naqidh' ? [s, p] : [p, s];
  const opsi = shuffle(['A', 'E', 'I', 'O']).map(x => ({ id: x, teks: kalimat(x, os, op), jenis: JENIS[x].nama, arti: terjemah(x, os, op) }));
  if (jenis === 'aks') opsi.push({ id: TIDAK_ADA, teks: 'لا عكس لها', jenis: t("Tidak punya 'aks lazim") });
  return { s, p, q, jenis, kunci, opsi };
};

export const TanaqudhAks = () => {
  const [soal, setSoal] = useState(buatSoal);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ benar: 0, total: 0, runtun: 0, ke: 1 });
  const benar = jawab === soal.kunci;
  const kunciTeks = useMemo(() => soal.opsi.find(o => o.id === soal.kunci), [soal]);
  const alasanAks = ALASAN_AKS[soal.q];

  return (
    <div className="mt-5 space-y-3" data-tanaqudh>
      <PapanSkor ke={skor.ke} benar={skor.benar} total={skor.total} runtun={skor.runtun}/>
      <span className="sr-only" data-tanaqudh-skor>{t('Benar {a} dari {b}', { a: skor.benar, b: skor.total })}</span>
      <div className="rounded-2xl bg-white/[0.04] p-4">
        <h2 className="text-base font-semibold text-ink" data-tanaqudh-jenis={soal.jenis}>
          {soal.jenis === 'naqidh' ? t('Apa naqidh qadhiyyah ini?') : soal.jenis === 'aks' ? t("Apa 'aks mustawi qadhiyyah ini?") : <>{t('Seandainya qadhiyyah ini')} <span className={soal.nilai ? 'text-emerald-300' : 'text-rose-300'}>{soal.nilai ? t('benar') : t('salah')}</span>…</>}
        </h2>
        <div className="mt-3 rounded-xl bg-black/25 px-3 py-4 text-center">
          <div dir="rtl" lang="ar" className="text-[2rem] text-ink leading-tight" style={AR} data-tanaqudh-soal>{kalimat(soal.q, soal.s, soal.p)}</div>
          <Arti className="mt-1 text-sm">{terjemah(soal.q, soal.s, soal.p)}</Arti>
          <div className="mt-1 text-[13px] text-ink-muted"><span dir="rtl" lang="ar" style={AR} className="text-[15px]">{JENIS[soal.q].nama}</span> · {JENIS[soal.q].latin}</div>
        </div>
        {soal.jenis === 'taqabul' && (
          <>
            <div className="mt-3 text-base font-semibold text-ink">…{t('bagaimana qadhiyyah ini?')}</div>
            <div className="mt-2 rounded-xl bg-black/25 px-3 py-3 text-center">
              <div dir="rtl" lang="ar" className="text-[1.6rem] text-ink leading-tight" style={AR}>{kalimat(soal.ke, soal.s, soal.p)}</div>
              <Arti className="mt-1 text-sm">{terjemah(soal.ke, soal.s, soal.p)}</Arti>
              <div className="mt-1 text-[13px] text-ink-muted"><span dir="rtl" lang="ar" style={AR} className="text-[15px]">{JENIS[soal.ke].nama}</span> · {JENIS[soal.ke].latin}</div>
            </div>
          </>
        )}

        <div className={`mt-3 grid gap-2 ${soal.jenis === 'taqabul' ? 'grid-cols-3' : ''}`}>
          {soal.opsi.map(o => (
            <button key={o.id} disabled={!!jawab} data-tanaqudh-opsi={o.id}
              onClick={() => { setJawab(o.id); const ok = o.id === soal.kunci; setSkor(x => ({ ...x, benar: x.benar + (ok ? 1 : 0), total: x.total + 1, runtun: ok ? x.runtun + 1 : 0 })); }}
              className={`rounded-2xl px-3 py-2.5 text-center transition-[background-color,transform] ${nadaPilihan(!!jawab, o.id, soal.kunci, jawab)}`}>
              <div dir="rtl" lang="ar" className="text-xl text-ink" style={AR}>{o.teks}</div>
              {jawab && <div className="text-[12px] text-ink-muted">{o.jenis}</div>}
              {jawab && o.arti && <div className="text-[12px] text-ink-muted italic">{o.arti}</div>}
            </button>
          ))}
        </div>

        {jawab && (
          <div className="mt-4 space-y-3">
            <Umpan benar={benar} dataAttr={{ 'data-tanaqudh-umpan': true }}>
              {!benar && <div className="mb-1">{t('Jawabannya')} <bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em]">{kunciTeks.teks}</bdi>{soal.jenis === 'taqabul' ? ` (${kunciTeks.jenis.toLowerCase()})` : ''}.</div>}
              {soal.jenis === 'naqidh' ? ALASAN_NAQIDH[soal.q] : soal.jenis === 'aks' ? alasanAks[0] : <>{t('Hubungan keduanya')} <bdi dir="rtl" lang="ar" style={AR} className="text-[1.15em] text-gold-200">{HUBUNGAN(soal.q, soal.ke)[0]}</bdi>. {HUBUNGAN(soal.q, soal.ke)[1]}</>}
            </Umpan>

            {soal.jenis === 'taqabul' ? (
              <div className="rounded-2xl bg-black/25 p-3">
                <div className="text-[13px] text-ink-muted mb-1">{t("Letak keduanya di murabba' at-taqabul:")}</div>
                <Murabba dari={soal.q} ke={soal.ke}/>
              </div>
            ) : soal.jenis === 'naqidh' ? (
              <div className="rounded-2xl bg-black/25 p-3">
                <div className="text-[13px] text-ink-muted mb-1">{t("Di murabba' at-taqabul, naqidh selalu letaknya bersilangan:")}</div>
                <Murabba dari={soal.q} ke={soal.kunci}/>
                <p className="mt-1 text-[13px] text-ink-muted leading-relaxed">{t("Dua qadhiyyah yang mutanaqidh tidak mungkin sama-sama benar dan tidak mungkin sama-sama salah. Syaratnya: maudhu', mahmul, dan hal-hal lain sama (al-wahdat ats-tsaman), sedangkan kamm dan kayf-nya berbeda.")}</p>
              </div>
            ) : (
              <div className="rounded-2xl bg-black/25 p-3 space-y-3">
                <div className="text-[13px] text-ink-muted">{t("'Aks mustawi menukar maudhu' dan mahmul, kayf-nya tetap:")}</div>
                <Tukar s={soal.s} p={soal.p}/>
                {alasanAks[1] && (
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-emerald-500/15 px-2 py-1.5"><div dir="rtl" lang="ar" className="text-base" style={AR}>{alasanAks[1]}</div><div className="text-[11px] text-emerald-300">{t('benar')}</div></div>
                    <div className="rounded-xl bg-rose-500/15 px-2 py-1.5"><div dir="rtl" lang="ar" className="text-base" style={AR}>{alasanAks[2]}</div><div className="text-[11px] text-rose-300">{t('salah')}</div></div>
                  </div>
                )}
              </div>
            )}
            <button onClick={() => { setSoal(buatSoal()); setJawab(null); setSkor(x => ({ ...x, ke: x.ke + 1 })); }} className="btn btn-gold w-full active:scale-[0.99]" data-tanaqudh-lanjut>{t('Soal berikutnya')}</button>
          </div>
        )}
      </div>

      <details className="rounded-2xl bg-white/[0.04] px-4 py-3">
        <summary className="text-sm font-semibold text-ink cursor-pointer">{t("Tabel ringkas naqidh dan 'aks mustawi")}</summary>
        <table className="mt-2 w-full text-[15px]" dir="rtl">
          <thead><tr className="text-[13px] text-ink-muted"><th className="text-right font-normal py-1">القضية</th><th className="text-right font-normal">نقيضها</th><th className="text-right font-normal">عكسها المستوي</th></tr></thead>
          <tbody>
            {['A', 'E', 'I', 'O'].map(q => (
              <tr key={q} className="text-ink" style={AR}>
                <td className="py-1.5">{JENIS[q].nama}</td><td>{JENIS[naqidh(q)].nama}</td><td>{aksMustawi(q) ? JENIS[aksMustawi(q)].nama : 'لا عكس لها'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};
