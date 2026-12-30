import React, { useState, useMemo } from 'react';
import { periksa, kalimat, kalimatBagian, JENIS, DHARB, SYAKL_NAMA, SYAKL_LETAK, CONTOH_QIYAS } from '../mantiq-engine.js';
import { NisabArba } from './mantiq-nisab.jsx';
import { TanaqudhAks } from './mantiq-tanaqudh.jsx';
import { QiyasIstitsnai } from './mantiq-istitsnai.jsx';
import { MurabbaAristoteles } from './mantiq-murabba.jsx';
import { KasusMantiq } from './mantiq-kasus.jsx';
import { AR, Arti, FontAmiri, LabHero, Langkah, PapanSkor, nadaPilihan, Umpan } from './lab-ui.jsx';
import { terjemah, artiHad } from '../mantiq-terjemah.js';
import { t } from '../i18n.js';
/* Talqeeh — Lab Mantiq (#/mantiq): Pemeriksa Qiyas, Nisab Arba', Tanaqudh & 'Aks.
   Pemeriksa Qiyas: susun dua muqaddimah → qiyas ditulis seperti di kitab (dua muqaddimah di atas garis, natijah di bawah),
   lalu had, syakl, dan syarat intaj dijelaskan langkah demi langkah. Semua dihitung src/mantiq-engine.js di browser. */

const MODES = [
  { id: 'qiyas', label: 'Qiyas Iqtirani', desc: t('Susun dua muqaddimah, lihat natijahnya') },
  { id: 'istitsnai', label: "Qiyas Istitsna'i", desc: t('Syarthiyyah + لٰكِن, lihat natijahnya') },
  { id: 'nisab', label: "Nisab Arba'", desc: t('Hubungan dua kulli, bergambar') },
  { id: 'tanaqudh', label: "Tanaqudh & 'Aks", desc: t("Latihan naqidh, 'aks, dan murabba'") },
  { id: 'murabba', label: "Murabba' Aristoteles", desc: t('Satu benar/salah, tiga lainnya ikut') },
  { id: 'kasus', label: t('Kasusmu + AI'), desc: t('Tulis qiyas sendiri, dibantu AI') },
];
const JUDUL = {
  qiyas: [t('Susun dua muqaddimah, lihat natijahnya.'), t("Pilih jenis tiap muqaddimah dan isi had-nya. Qiyasnya langsung ditulis seperti di kitab, lalu dijelaskan: mana had awsath, syakl ke berapa, dan syarat mana yang terpenuhi.")],
  istitsnai: [t('Syarthiyyah, lalu لٰكِن.'), t("Pilih jenis syarthiyyah dan istitsna'-nya: menetapkan atau meniadakan muqaddam atau tali. Natijahnya langsung ditulis, atau dijelaskan kenapa tidak muntij.")],
  nisab: [t('Dua kulli, empat kemungkinan.'), t("Tasawi, tabayun, 'umum wa khushush muthlaq, dan min wajh digambar sebagai dua lingkaran, lengkap dengan mādat al-ijtimā', mādat al-iftirāq, dan qadhiyyah yang membuktikannya.")],
  murabba: [t('Satu diketahui, tiga ikut terjawab.'), t("Pilih satu qadhiyyah dan andaikan benar atau salah. Murabba' at-taqabul langsung menunjukkan tiga qadhiyyah lainnya: pasti benar, pasti salah, atau tidak pasti, lengkap dengan alasannya.")],
  kasus: [t('Kasusmu sendiri, diperiksa mesin.'), t("Tulis qiyas atau qadhiyyah dari muqarrar atau buatanmu sendiri. AI menyusunnya ke bentuk baku, lalu mesin Lab Mantiq memeriksa syakl, syarat, dan natijahnya. Khusus pelanggan AI Partner.")],
  tanaqudh: [t("Cari naqidh dan 'aks-nya."), t("Cari naqidh dan 'aks mustawi sebuah qadhiyyah, atau tentukan qadhiyyah lain pasti benar, pasti salah, atau tidak pasti menurut murabba' at-taqabul. Soalnya dibuat otomatis, jadi latihannya tanpa batas.")],
};

const WARNA = { asghar: 'text-sky-300', awsath: 'text-gold-300', akbar: 'text-emerald-300' };
const LATAR = { asghar: 'bg-sky-400/15 text-sky-200', awsath: 'bg-gold-500/20 text-gold-200', akbar: 'bg-emerald-400/15 text-emerald-200' };
const HAD_NAMA = { asghar: 'الحد الأصغر', awsath: 'الحد الأوسط', akbar: 'الحد الأكبر' };
const HAD_KET = { asghar: t("Jadi maudhu' natijah"), awsath: t('Diulang di dua muqaddimah, lalu hilang'), akbar: t('Jadi mahmul natijah') };
const bare = (x) => String(x || '').trim().replace(/^ال/, '');
const peranDari = (had) => (x) => (!had ? null : bare(x) === had.asghar ? 'asghar' : bare(x) === had.awsath ? 'awsath' : bare(x) === had.akbar ? 'akbar' : null);

// Kalimat qadhiyyah dengan tiap had diwarnai sesuai perannya.
const Qadhiyyah = ({ q, s, p, had, className = '' }) => {
  const peran = peranDari(had);
  return (
    <span dir="rtl" lang="ar" style={AR} className={className}>
      {kalimatBagian(q, s, p).map(([w, r], i) => {
        const x = r ? peran(w) : null;
        return <span key={i} className={x ? `${WARNA[x]} font-bold` : ''}>{w}</span>;
      })}
    </span>
  );
};

const Muqaddimah = ({ judul, nilai, ubah }) => (
  <div className="rounded-2xl bg-white/[0.04] p-4">
    <h3 className="text-base font-semibold text-ink">{judul}</h3>
    <div className="mt-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t('Jenis {nama}', { nama: judul })}>
      {Object.entries(JENIS).map(([q, j]) => (
        <button key={q} role="radio" aria-checked={nilai.q === q} onClick={() => ubah({ ...nilai, q })}
          className={`rounded-xl px-2 py-2 text-center transition-[background-color,transform] active:scale-[0.98] ${nilai.q === q ? 'bg-gold-500 text-black' : 'bg-white/[0.06] text-ink hover:bg-white/[0.11]'}`}>
          <div dir="rtl" lang="ar" className="text-lg leading-tight" style={AR}>{j.nama}</div>
          <div className={`text-[11px] ${nilai.q === q ? 'text-black/70' : 'text-ink-muted'}`}>{j.latin}</div>
        </button>
      ))}
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2" dir="rtl">
      {[['s', 'الموضوع', "maudhu'"], ['p', 'المحمول', 'mahmul']].map(([k, ar, la]) => (
        <label key={k} className="block">
          <span className="block text-[13px] text-ink-muted text-right"><span style={AR} className="text-[15px]">{ar}</span> <bdi>({la})</bdi></span>
          <input dir="rtl" lang="ar" value={nilai[k]} onChange={e => ubah({ ...nilai, [k]: e.target.value })}
            className="mt-1 w-full rounded-xl bg-black/30 px-3 py-2 text-xl text-ink focus:outline-none focus:ring-2 focus:ring-gold-500/60" style={AR}/>
        </label>
      ))}
    </div>
  </div>
);

const ERR = {
  kosong: t("Isi maudhu' dan mahmul kedua muqaddimah dulu."),
  sama: t("Maudhu' dan mahmul dalam satu qadhiyyah tidak boleh sama."),
  tanpa: t('Belum ada had awsath: kedua muqaddimah harus punya satu had yang sama persis.'),
  dua: t('Kedua muqaddimah memakai dua had yang sama, jadi bukan qiyas (hanya mengulang qadhiyyah).'),
};

// Qiyas ditulis seperti di kitab: dua muqaddimah, garis, lalu natijah.
const KotakQiyas = ({ m1, m2, r }) => (
  <div className={`rounded-2xl p-4 md:p-5 ${!r.ok ? 'bg-white/[0.04]' : r.muntij ? 'bg-gold-500/15 ring-1 ring-gold-500/40' : 'bg-rose-500/12 ring-1 ring-rose-400/40'}`} data-mantiq-qiyas>
    <h2 className="text-base font-semibold text-ink">{t('Qiyas-mu')}</h2>
    <div className="mt-2 space-y-1 text-center text-2xl text-ink leading-relaxed">
      <div>{m1.s.trim() && m1.p.trim() ? <><Qadhiyyah {...m1} had={r.ok ? r.had : null}/><Arti>{terjemah(m1.q, m1.s, m1.p)}</Arti></> : <span className="text-ink-muted text-base">{t('muqaddimah pertama')}</span>}</div>
      <div>{m2.s.trim() && m2.p.trim() ? <><Qadhiyyah {...m2} had={r.ok ? r.had : null}/><Arti>{terjemah(m2.q, m2.s, m2.p)}</Arti></> : <span className="text-ink-muted text-base">{t('muqaddimah kedua')}</span>}</div>
    </div>
    <div className="my-3 h-[3px] rounded-full bg-gold-500/60" aria-hidden="true"/>
    {!r.ok && <p className="text-sm text-amber-100 text-center" data-mantiq-error>{ERR[r.error]}</p>}
    {r.ok && r.muntij && (
      <div className="text-center" data-mantiq-natijah>
        <div className="text-sm font-semibold text-gold-300">{t('Natijahnya')}</div>
        <div className="mt-1 text-[2rem] md:text-4xl text-ink leading-tight"><Qadhiyyah q={r.natijah.q} s={r.had.asghar} p={r.had.akbar} had={r.had}/></div>
        <Arti className="mt-1 text-sm !text-ink">{terjemah(r.natijah.q, r.had.asghar, r.had.akbar)}</Arti>
        <div className="mt-1 text-[13px] text-ink-muted"><span dir="rtl" lang="ar" style={AR} className="text-[15px]">{JENIS[r.natijah.q].nama}</span> · {JENIS[r.natijah.q].latin}</div>
      </div>
    )}
    {r.ok && !r.muntij && (
      <div className="text-center" data-mantiq-natijah>
        <div className="text-xl font-bold text-rose-300">{t('Tidak muntij')}</div>
        <p className="mt-1 text-sm text-ink">{t('Qiyas ini tidak menghasilkan natijah yang pasti. Lihat syarat bertanda ✗ di bawah.')}</p>
        {r.umum.map((u, i) => <p key={i} className="mt-1 text-sm text-ink">{t(u.id)} <bdi dir="rtl" lang="ar" style={AR}>«{u.ar}»</bdi></p>)}
      </div>
    )}
  </div>
);

// Satu qadhiyyah dipecah jadi dua kotak berwarna (maudhu' → mahmul) untuk memperlihatkan letak had awsath.
const Letak = ({ judul, m, had }) => {
  const peran = peranDari(had);
  return (
    <div>
      <div className="text-[13px] text-ink-muted">{judul}</div>
      <div dir="rtl" className="mt-1 grid grid-cols-2 gap-1.5">
        {[['s', "maudhu'"], ['p', 'mahmul']].map(([k, la]) => {
          const x = peran(m[k]);
          return (
            <div key={k} className={`rounded-xl px-2 py-1.5 text-center ${LATAR[x] || 'bg-white/[0.06]'}`}>
              <div lang="ar" className="text-lg leading-tight" style={AR}>{bare(m[k])}</div>
              <div dir="ltr" className="text-[11px] opacity-80">{la}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PemeriksaQiyas = () => {
  const [m1, setM1] = useState(CONTOH_QIYAS[0].m1);
  const [m2, setM2] = useState(CONTOH_QIYAS[0].m2);
  const r = useMemo(() => periksa(m1, m2), [m1, m2]);
  const contohAktif = CONTOH_QIYAS.find(c => c.m1 === m1 && c.m2 === m2);

  return (
    <div className="mt-5 space-y-3">
      <div>
        <div className="text-[13px] text-ink-muted">{t('Coba contoh:')}</div>
        <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {CONTOH_QIYAS.map(c => (
            <button key={c.label} onClick={() => { setM1(c.m1); setM2(c.m2); }} data-mantiq-contoh aria-pressed={contohAktif === c}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[13px] transition-colors ${contohAktif === c ? 'bg-gold-500 text-black font-semibold' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`}>{t(c.label)}</button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <Muqaddimah judul={t('Muqaddimah pertama (sughra)')} nilai={m1} ubah={setM1}/>
        <Muqaddimah judul={t('Muqaddimah kedua (kubra)')} nilai={m2} ubah={setM2}/>
      </div>

      <KotakQiyas m1={m1} m2={m2} r={r}/>

      {r.ok && (
        <div className="space-y-3" data-mantiq-hasil>
          <Langkah n="1" judul={t('Kenali tiga had-nya')} ket={t('Warnanya sama dengan warna kata di qiyas di atas.')}>
            <div className="grid grid-cols-3 gap-1.5" dir="rtl">
              {['asghar', 'awsath', 'akbar'].map(k => (
                <div key={k} className={`rounded-xl px-1.5 py-2.5 text-center ${LATAR[k]}`}>
                  <div lang="ar" className="text-2xl leading-tight" style={AR}>{r.had[k]}</div>
                  {artiHad(r.had[k]) && <div dir="ltr" className="text-[12px] italic opacity-90">{artiHad(r.had[k])}</div>}
                  <div lang="ar" className="text-[13px]" style={AR}>{HAD_NAMA[k]}</div>
                  <div dir="ltr" className="mt-0.5 text-[11px] leading-snug opacity-80">{HAD_KET[k]}</div>
                </div>
              ))}
            </div>
          </Langkah>

          <Langkah n="2" judul={<>{t('Lihat letak awsath:')} <span dir="rtl" lang="ar" style={AR} className="text-gold-300 text-xl" data-mantiq-syakl>{SYAKL_NAMA[r.syakl]}</span></>} ket={t(SYAKL_LETAK[r.syakl])}>
            <div className="space-y-2">
              <Letak judul={t('Muqaddimah pertama (sughra)')} m={r.sughra} had={r.had}/>
              <Letak judul={t('Muqaddimah kedua (kubra)')} m={r.kubra} had={r.had}/>
            </div>
          </Langkah>

          <Langkah n="3" judul={t('Cek syarat intaj')} ket={`Sughra ${JENIS[r.sughra.q].latin.toLowerCase()}, kubra ${JENIS[r.kubra.q].latin.toLowerCase()}.`}>
            <ul className="space-y-2">
              {r.syarat.map((s, i) => (
                <li key={i} className={`flex items-start gap-2.5 rounded-xl px-3 py-2 ${s.ok ? 'bg-emerald-500/10' : 'bg-rose-500/12'}`}>
                  <span className={`mt-0.5 w-5 h-5 rounded-full grid place-items-center text-xs font-bold flex-shrink-0 ${s.ok ? 'bg-emerald-400 text-black' : 'bg-rose-400 text-black'}`}>{s.ok ? '✓' : '✗'}</span>
                  <span className="text-sm text-ink leading-snug">{t(s.teks)}</span>
                </li>
              ))}
            </ul>
            {r.muntij && (JENIS[r.natijah.q].kayf === 'salb' || JENIS[r.natijah.q].kamm === 'juzi') && (
              <p className="mt-3 text-[13px] text-ink-muted leading-relaxed">
                {t('Natijah mengikuti muqaddimah yang lebih lemah,')} <bdi dir="rtl" lang="ar" style={AR} className="text-[15px]">«النتيجة تتبع الأخسّ»</bdi>: {t("salb lebih lemah dari ijab, juz'iyyah lebih lemah dari kulliyyah.")}
                {JENIS[r.natijah.q].kamm === 'juzi' && JENIS[r.sughra.q].kamm === 'kulli' && JENIS[r.kubra.q].kamm === 'kulli' ? ' ' + t("Di syakl ini natijahnya juz'iyyah walaupun kedua muqaddimah kulliyyah.") : ''}
              </p>
            )}
          </Langkah>

          <details className="rounded-2xl bg-white/[0.04] px-4 py-3" data-mantiq-dharb>
            <summary className="text-sm font-semibold text-ink cursor-pointer">{t('Semua dharb muntij syakl ke-{k} ({n})', { k: r.syakl, n: DHARB[r.syakl].length })}</summary>
            <table className="mt-2 w-full text-[15px]" dir="rtl">
              <thead><tr className="text-[13px] text-ink-muted"><th className="text-right font-normal py-1">الصغرى</th><th className="text-right font-normal">الكبرى</th><th className="text-right font-normal">النتيجة</th></tr></thead>
              <tbody>
                {DHARB[r.syakl].map(d => {
                  const kini = d.sughra === r.sughra.q && d.kubra === r.kubra.q;
                  return (
                    <tr key={d.sughra + d.kubra} className={kini ? 'bg-gold-500/20 text-gold-100' : 'text-ink'} style={AR}>
                      <td className="py-1.5 pr-2 rounded-r-lg">{JENIS[d.sughra].nama}</td><td>{JENIS[d.kubra].nama}</td><td className="rounded-l-lg">{JENIS[d.natijah].nama}{kini ? ' ←' : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </details>
        </div>
      )}
    </div>
  );
};

// ---------- Latihan qiyas iqtirani: soal dibuat otomatis, kunci dari periksa() ----------
const TRIPEL = [['إنسان', 'حيوان', 'جسم'], ['ذهب', 'معدن', 'جسم'], ['عالم', 'متغير', 'حادث'], ['نبيذ', 'مسكر', 'حرام'],
  ['طالب', 'مجتهد', 'ناجح'], ['فرس', 'حيوان', 'حساس'], ['سواد', 'لون', 'عرض'], ['غراب', 'طير', 'أسود']];
const LETAK = { 1: [['S', 'M'], ['M', 'P']], 2: [['S', 'M'], ['P', 'M']], 3: [['M', 'S'], ['M', 'P']], 4: [['M', 'S'], ['P', 'M']] };
const acak = (a) => a[Math.floor(Math.random() * a.length)];
const kocok = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const TIDAK = 'none';

const buatSoalIqtirani = () => {
  const k = acak([1, 2, 3, 4]);
  // Kira-kira dua pertiga soal muntij, sisanya pasangan acak (bisa muntij, bisa tidak).
  const [a, b] = Math.random() < 0.65 ? (() => { const d = acak(DHARB[k]); return [d.sughra, d.kubra]; })() : [acak('AEIO'), acak('AEIO')];
  const [S, M, P] = acak(TRIPEL);
  const had = { S, M, P };
  const [[s1, p1], [s2, p2]] = LETAK[k];
  const m1 = { q: a, s: had[s1], p: had[p1] }, m2 = { q: b, s: had[s2], p: had[p2] };
  const r = periksa(m1, m2);
  const jenis = Math.random() < 0.4 ? 'syakl' : 'natijah';
  const opsi = jenis === 'syakl'
    ? [1, 2, 3, 4].map(n => ({ id: String(n), ar: SYAKL_NAMA[n], la: t('Syakl ke-{n}', { n }) }))
    : [...kocok(['A', 'E', 'I', 'O']).map(q => ({ id: q, ar: kalimat(q, S, P), la: JENIS[q].latin })), { id: TIDAK, ar: 'لا ينتج', la: t('Tidak muntij') }];
  const kunci = jenis === 'syakl' ? String(r.syakl) : (r.muntij ? r.natijah.q : TIDAK);
  return { m1, m2, r, jenis, opsi, kunci, S, P };
};

const LatihanIqtirani = () => {
  const [soal, setSoal] = useState(buatSoalIqtirani);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ ke: 1, benar: 0, total: 0, runtun: 0 });
  const { m1, m2, r } = soal;
  const benar = jawab === soal.kunci;
  return (
    <div className="space-y-3" data-iqtirani-latihan>
      <PapanSkor ke={skor.ke} benar={skor.benar} total={skor.total} runtun={skor.runtun}/>
      <div className="rounded-2xl bg-white/[0.04] p-4">
        <h2 className="text-base font-semibold text-ink" data-iqtirani-jenis={soal.jenis}>{soal.jenis === 'syakl' ? t('Qiyas ini syakl ke berapa?') : t('Apa natijah qiyas ini?')}</h2>
        <div className="mt-3 rounded-xl bg-black/25 px-3 py-3 space-y-1 text-center text-[1.6rem] text-ink leading-relaxed" data-iqtirani-soal>
          <div><Qadhiyyah {...m1} had={jawab ? r.had : null}/><Arti>{terjemah(m1.q, m1.s, m1.p)}</Arti></div>
          <div><Qadhiyyah {...m2} had={jawab ? r.had : null}/><Arti>{terjemah(m2.q, m2.s, m2.p)}</Arti></div>
        </div>
        <div className={`mt-3 grid gap-2 ${soal.jenis === 'syakl' ? 'grid-cols-2' : ''}`}>
          {soal.opsi.map(o => (
            <button key={o.id} disabled={!!jawab} data-iqtirani-opsi={o.id}
              onClick={() => { setJawab(o.id); const ok = o.id === soal.kunci; setSkor(x => ({ ...x, benar: x.benar + (ok ? 1 : 0), total: x.total + 1, runtun: ok ? x.runtun + 1 : 0 })); }}
              className={`rounded-2xl px-3 py-2.5 text-center transition-[background-color,transform] ${nadaPilihan(!!jawab, o.id, soal.kunci, jawab)}`}>
              <div dir="rtl" lang="ar" className="text-xl text-ink leading-tight" style={AR}>{o.ar}</div>
              {(soal.jenis === 'syakl' || jawab) && <div className="text-[12px] text-ink-muted">{o.la}</div>}
              {jawab && soal.jenis === 'natijah' && o.id !== TIDAK && <div className="text-[12px] text-ink-muted italic">{terjemah(o.id, soal.S, soal.P)}</div>}
            </button>
          ))}
        </div>
        {jawab && (
          <div className="mt-4 space-y-3">
            <Umpan benar={benar} dataAttr={{ 'data-iqtirani-umpan': true }}>
              {soal.jenis === 'syakl'
                ? <>{t('Ini')} <b>{t('syakl ke-{n}', { n: r.syakl })}</b>. {t('Had awsath-nya')} <bdi dir="rtl" lang="ar" style={AR} className="text-gold-300 text-[1.15em]">{r.had.awsath}</bdi>: {t(SYAKL_LETAK[r.syakl]).charAt(0).toLowerCase() + t(SYAKL_LETAK[r.syakl]).slice(1)}</>
                : r.muntij
                  ? <>{t('Syakl ke-{n}, dan semua syaratnya terpenuhi.', { n: r.syakl })}{(JENIS[r.natijah.q].kayf === 'salb' || JENIS[r.natijah.q].kamm === 'juzi') ? ' ' + t('Natijah mengikuti muqaddimah yang lebih lemah.') : ''}</>
                  : <>{t('Syakl ke-{n}, tapi ada syarat yang tidak terpenuhi, jadi tidak muntij.', { n: r.syakl })}</>}
            </Umpan>
            <KotakQiyas m1={m1} m2={m2} r={r}/>
            <ul className="space-y-1.5">
              {r.syarat.map((s, i) => (
                <li key={i} className={`flex items-start gap-2.5 rounded-xl px-3 py-2 ${s.ok ? 'bg-emerald-500/10' : 'bg-rose-500/12'}`}>
                  <span className={`mt-0.5 w-5 h-5 rounded-full grid place-items-center text-xs font-bold flex-shrink-0 ${s.ok ? 'bg-emerald-400 text-black' : 'bg-rose-400 text-black'}`}>{s.ok ? '✓' : '✗'}</span>
                  <span className="text-sm text-ink leading-snug">{t(s.teks)}</span>
                </li>
              ))}
            </ul>
            <button onClick={() => { setSoal(buatSoalIqtirani()); setJawab(null); setSkor(x => ({ ...x, ke: x.ke + 1 })); }} className="btn btn-gold w-full active:scale-[0.99]" data-iqtirani-lanjut>{t('Soal berikutnya')}</button>
          </div>
        )}
      </div>
    </div>
  );
};

const TabIqtirani = () => {
  const [mode, setMode] = useState(() => (/[?&]latihan/.test(window.location.hash) ? 'latihan' : 'periksa'));
  return (
    <div className="mt-5">
      <div className="flex gap-1.5" role="tablist" aria-label={t('Mode qiyas iqtirani')}>
        {[['periksa', t('Coba sendiri')], ['latihan', t('Latihan syakl & natijah')]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)} data-iqtirani-mode={id}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${mode === id ? 'bg-ink text-night-950' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`}>{label}</button>
        ))}
      </div>
      {mode === 'periksa' ? <PemeriksaQiyas/> : <div className="mt-3"><LatihanIqtirani/></div>}
    </div>
  );
};

const LabMantiqPage = () => {
  const [tab, setTab] = useState(() => (window.location.hash.match(/[?&]mode=(istitsnai|nisab|tanaqudh|murabba|kasus)/) || [])[1] || 'qiyas');
  return (
    <div className="min-h-screen pb-24">
      <FontAmiri/>
      <div className="container-x pt-6 md:pt-12 max-w-4xl">
        <LabHero lab="Lab Mantiq" judul={JUDUL[tab][0]} sub={JUDUL[tab][1]} modes={MODES} tab={tab} setTab={setTab} dataAttr="data-mantiq-tab"/>

        {tab === 'qiyas' && <TabIqtirani/>}
        {tab === 'istitsnai' && <QiyasIstitsnai/>}
        {tab === 'nisab' && <NisabArba/>}
        {tab === 'tanaqudh' && <TanaqudhAks/>}
        {tab === 'murabba' && <MurabbaAristoteles/>}
        {tab === 'kasus' && <KasusMantiq/>}

        <p className="mt-6 text-[13px] text-ink-muted leading-relaxed">
          {tab === 'qiyas' || tab === 'istitsnai'
            ? tab === 'istitsnai' ? t('Contoh mengikuti kitab mantiq yang umum diajarkan. Kalau istilah atau contoh muqarrar berbeda, ikuti muqarrar dan dukturmu.') : t("Pemeriksa ini untuk qiyas iqtirani hamli dengan qadhiyyah mahshurah (kulliyyah dan juz'iyyah), dan menganggap setiap had punya anggota sebagaimana kitab mantiq. Rincian syarat syakl keempat berbeda antar kitab; ikuti muqarrar dan dukturmu.")
            : t('Contoh dan istilah mengikuti kitab mantiq yang umum diajarkan. Kalau berbeda dengan muqarrar, ikuti muqarrar dan dukturmu.')}
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { LabMantiqPage });
