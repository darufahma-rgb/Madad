import React, { useState } from 'react';
import { periksa, natijahIstitsnai, naqidh, aksMustawi, kalimat, JENIS, SYAKL_NAMA, SYARTHIYYAH } from '../mantiq-engine.js';
import { terjemah } from '../mantiq-terjemah.js';
import { AR, Arti, Langkah } from './lab-ui.jsx';
import { t } from '../i18n.js';
import AiRichText, { AiInline } from '../components/AiRichText.jsx';
/* Talqeeh — Lab Mantiq, tab "Kasusmu": tulis qiyas atau qadhiyyah sendiri, AI menyusunnya ke bentuk baku,
   lalu mesin (src/mantiq-engine.js) yang memutuskan syakl, syarat, dan natijahnya. Penjelasan AI ditampilkan terpisah.
   Khusus pelanggan AI Partner (aksi 'mantiq-case' memotong token). Yang belum: ditawari masuk / Paket Imtihan. */

const CONTOH = [
  'كل مسكر حرام، والنبيذ مسكر',
  'Setiap yang berubah itu baru, dan alam itu berubah',
  'لو كانت الشمس طالعة فالنهار موجود، لكن النهار ليس موجودا',
  'Sebagian pelajar tidak rajin',
];

const Fitur = () => (
  <ul className="mt-3 space-y-1.5 text-sm text-ink">
    <li>✓ {t('Tulis dalam bahasa Arab atau Indonesia, dari muqarrar atau buatanmu sendiri.')}</li>
    <li>✓ {t("AI menyusunnya ke bentuk baku: qiyas iqtirani, istitsna'i, atau satu qadhiyyah.")}</li>
    <li>✓ {t('Mesin Lab Mantiq memeriksa syakl, syarat intaj, dan natijahnya, lalu AI menjelaskannya.')}</li>
  </ul>
);

const Pintu = ({ judul, ket, tombol, aksi }) => (
  <div className="rounded-2xl bg-gold-500/12 ring-1 ring-gold-500/40 p-4 md:p-5" data-kasus-gerbang>
    <h2 className="text-lg font-semibold text-ink">{judul}</h2>
    <p className="mt-1 text-sm text-ink-muted leading-relaxed">{ket}</p>
    <Fitur/>
    <button onClick={aksi} className="btn btn-gold w-full mt-4 active:scale-[0.99]" data-kasus-join>{tombol}</button>
    <p className="mt-2 text-[12px] text-ink-muted">{t("Pemeriksa qiyas, istitsna'i, murabba', nisab arba', dan latihan di tab lain tetap gratis.")}</p>
  </div>
);

const Kalimat = ({ ar, id, besar }) => (
  <div>
    <div dir="rtl" lang="ar" className={`${besar ? 'text-[1.7rem] leading-[1.8]' : 'text-xl leading-[1.6]'} text-ink`} style={AR}>{ar}</div>
    {id && <Arti>{id}</Arti>}
  </div>
);

const lakin = (s) => (/^ال/.test(s) ? 'لٰكِنِ' : 'لٰكِنْ');

// Hasil iqtirani: diperiksa ulang oleh periksa(), bukan dipercaya dari AI.
const HasilIqtirani = ({ d }) => {
  const [m1, m2] = d.premis;
  const r = periksa(m1, m2);
  return (
    <div className={`rounded-2xl p-4 ${!r.ok ? 'bg-white/[0.04]' : r.muntij ? 'bg-gold-500/15 ring-1 ring-gold-500/40' : 'bg-rose-500/12 ring-1 ring-rose-400/40'}`} data-kasus-hasil="iqtirani">
      <div className="text-sm font-semibold text-gold-300">Qiyas iqtirani{r.ok ? ` · ${SYAKL_NAMA[r.syakl]}` : ''}</div>
      <div className="mt-2 space-y-2 text-center">
        <Kalimat ar={kalimat(m1.q, m1.s, m1.p)} id={terjemah(m1.q, m1.s, m1.p)}/>
        <Kalimat ar={kalimat(m2.q, m2.s, m2.p)} id={terjemah(m2.q, m2.s, m2.p)}/>
      </div>
      <div className="my-3 h-[3px] rounded-full bg-gold-500/60" aria-hidden="true"/>
      {!r.ok && <p className="text-sm text-amber-100 text-center">{t('Kedua muqaddimah tidak punya had awsath yang sama, jadi belum bisa diperiksa sebagai qiyas. Coba tulis ulang dengan had yang diulang persis sama.')}</p>}
      {r.ok && r.muntij && <div className="text-center" data-kasus-natijah><div className="text-sm font-semibold text-gold-300">{t('Natijahnya')}</div><Kalimat besar ar={kalimat(r.natijah.q, r.had.asghar, r.had.akbar)} id={terjemah(r.natijah.q, r.had.asghar, r.had.akbar)}/></div>}
      {r.ok && !r.muntij && <div className="text-center" data-kasus-natijah><div className="text-xl font-bold text-rose-300">{t('Tidak muntij')}</div></div>}
      {r.ok && (
        <ul className="mt-3 space-y-1.5">
          {r.syarat.map((s, i) => (
            <li key={i} className={`flex items-start gap-2.5 rounded-xl px-3 py-2 ${s.ok ? 'bg-emerald-500/10' : 'bg-rose-500/12'}`}>
              <span className={`mt-0.5 w-5 h-5 rounded-full grid place-items-center text-xs font-bold flex-shrink-0 ${s.ok ? 'bg-emerald-400 text-black' : 'bg-rose-400 text-black'}`}>{s.ok ? '✓' : '✗'}</span>
              <span className="text-sm text-ink leading-snug">{t(s.teks)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const HasilIstitsnai = ({ x }) => {
  const h = natijahIstitsnai(x.jenis, x.sisi, x.wadh);
  const teks = (sisi, wadh, k) => x[`${sisi}${wadh ? '' : '_neg'}_${k}`];
  return (
    <div className={`rounded-2xl p-4 ${h ? 'bg-gold-500/15 ring-1 ring-gold-500/40' : 'bg-rose-500/12 ring-1 ring-rose-400/40'}`} data-kasus-hasil="istitsnai">
      <div className="text-sm font-semibold text-gold-300">Qiyas istitsna'i · {SYARTHIYYAH[x.jenis].latin}</div>
      <div className="mt-2 space-y-2 text-center">
        <Kalimat ar={x.kubra_ar} id={x.kubra_id}/>
        <div>
          <div dir="rtl" lang="ar" className="text-xl text-ink" style={AR}><span className="text-gold-300">{lakin(teks(x.sisi, x.wadh, 'ar'))}</span> {teks(x.sisi, x.wadh, 'ar')}</div>
          <Arti>{t('Tetapi:')} {teks(x.sisi, x.wadh, 'id')}</Arti>
        </div>
      </div>
      <div className="my-3 h-[3px] rounded-full bg-gold-500/60" aria-hidden="true"/>
      {h
        ? <div className="text-center" data-kasus-natijah><div className="text-sm font-semibold text-gold-300">{t('Natijahnya')}</div><Kalimat besar ar={teks(h.sisi, h.wadh, 'ar')} id={teks(h.sisi, h.wadh, 'id')}/></div>
        : <div className="text-center" data-kasus-natijah><div className="text-xl font-bold text-rose-300">{t('Tidak muntij')}</div><p className="mt-1 text-sm text-ink">{t('{aksi} pada syarthiyyah jenis ini tidak memastikan apa pun tentang sisi yang lain.', { aksi: `${x.wadh ? t('Menetapkan') : t('Meniadakan')} ${x.sisi === 'a' ? 'muqaddam' : 'tali'}` })}</p></div>}
    </div>
  );
};

const HasilQadhiyyah = ({ m }) => {
  const n = naqidh(m.q), k = aksMustawi(m.q);
  return (
    <div className="rounded-2xl bg-white/[0.04] p-4 space-y-3" data-kasus-hasil="qadhiyyah">
      <div className="text-center">
        <div className="text-sm font-semibold text-gold-300">Qadhiyyah <span dir="rtl" lang="ar" style={AR} className="text-base">{JENIS[m.q].nama}</span> · {JENIS[m.q].latin}</div>
        <div className="mt-1"><Kalimat besar ar={kalimat(m.q, m.s, m.p)} id={terjemah(m.q, m.s, m.p)}/></div>
      </div>
      <div className="grid sm:grid-cols-2 gap-2">
        <div className="rounded-xl bg-black/25 px-3 py-2"><div className="text-[13px] text-ink-muted">{t('Naqidh-nya')} ({JENIS[n].latin.toLowerCase()})</div><Kalimat ar={kalimat(n, m.s, m.p)} id={terjemah(n, m.s, m.p)}/></div>
        <div className="rounded-xl bg-black/25 px-3 py-2"><div className="text-[13px] text-ink-muted">{t("'Aks mustawi-nya")}{k ? ` (${JENIS[k].latin.toLowerCase()})` : ''}</div>{k ? <Kalimat ar={kalimat(k, m.p, m.s)} id={terjemah(k, m.p, m.s)}/> : <div className="text-sm text-ink">{t("Salibah juz'iyyah tidak punya 'aks lazim.")}</div>}</div>
      </div>
    </div>
  );
};

const Form = () => {
  const [teks, setTeks] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState(null);
  const [galat, setGalat] = useState('');
  const kirim = async () => {
    if (teks.trim().length < 8 || sibuk) return;
    setSibuk(true); setGalat(''); setHasil(null);
    const r = await window.aiCall('mantiq-case', { text: teks.trim() });
    setSibuk(false);
    if (!r.ok) { if (r.upgrade) window.openAiUpgrade?.('mantiq'); setGalat(r.error || t('Gagal menganalisis. Coba lagi.')); return; }
    setHasil(r.data);
  };
  const d = hasil;
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-white/[0.04] p-4">
        <label htmlFor="kasus-teks" className="text-base font-semibold text-ink">{t('Tulis kasusmu')}</label>
        <p className="text-[13px] text-ink-muted">{t('Qiyas dua muqaddimah, qiyas dengan «لكن», atau satu qadhiyyah. Bahasa Arab atau Indonesia.')}</p>
        <textarea id="kasus-teks" value={teks} onChange={e => setTeks(e.target.value.slice(0, 1500))} rows={3} dir="auto" data-kasus-teks
          className="mt-2 w-full rounded-xl bg-black/30 px-3 py-2.5 text-lg text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-gold-500/60" style={AR}
          placeholder="كل مسكر حرام، والنبيذ مسكر"/>
        <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {CONTOH.map(c => <button key={c} onClick={() => setTeks(c)} className="flex-shrink-0 px-3 py-1 rounded-full text-[13px] bg-white/[0.07] text-ink hover:bg-white/[0.12]" dir="auto">{c.length > 34 ? c.slice(0, 32) + '…' : c}</button>)}
        </div>
        <button onClick={kirim} disabled={sibuk || teks.trim().length < 8} className="btn btn-gold w-full mt-3 active:scale-[0.99] disabled:opacity-60" data-kasus-kirim>
          {sibuk ? t('AI sedang membaca kasusmu…') : t('Analisis dengan AI')}
        </button>
        <p className="mt-1.5 text-[12px] text-ink-muted">{t('Memakai token AI Partner, kira-kira seperti satu penilaian jawaban.')}</p>
        {galat && <p className="mt-2 text-sm text-rose-300" role="alert">{galat}</p>}
      </div>

      {d && (
        <div className="space-y-3" data-kasus-hasil-wrap>
          {d.tipe === 'iqtirani' && <HasilIqtirani d={d}/>}
          {d.tipe === 'istitsnai' && <HasilIstitsnai x={d.istitsnai}/>}
          {d.tipe === 'qadhiyyah' && <HasilQadhiyyah m={d.premis[0]}/>}
          {d.tipe === 'bukan' && <div className="rounded-2xl bg-white/[0.04] p-4 text-sm text-ink">{t('Tulisan ini belum bisa dibaca sebagai qiyas atau qadhiyyah.')}</div>}
          {(d.penjelasan || d.catatan) && (
            <Langkah n="AI" judul={t('Penjelasan')} ket={t('Kesimpulan di atas dihitung mesin. Penjelasan ini dari AI dan bisa keliru; cocokkan dengan muqarrar.')}>
              {d.penjelasan && <AiRichText content={d.penjelasan} size="sm"/>}
              {d.catatan && <p className="mt-2 text-[13px] text-amber-100 leading-relaxed">{t('Catatan:')} <AiInline text={d.catatan}/></p>}
            </Langkah>
          )}
        </div>
      )}
    </div>
  );
};

const Pelanggan = () => {
  const st = window.useAiStatus();
  if (st.loading) return <div className="rounded-2xl bg-white/[0.04] p-6 text-center text-sm text-ink-muted">{t('Memeriksa akses AI Partner…')}</div>;
  if (st.tier === 'error' && window.AccessProblem) return <window.AccessProblem status={st}/>;
  if (st.tier !== 'pro') {
    return <Pintu judul={t('Analisis kasusmu sendiri dengan AI')} ket={t('Fitur ini khusus pelanggan AI Partner. Akunmu belum berlangganan.')}
      tombol={t('Lihat cara berlangganan')} aksi={() => window.openAiUpgrade?.('mantiq')}/>;
  }
  return <Form/>;
};

export const KasusMantiq = () => {
  const { session } = useAuth();
  return (
    <div className="mt-5" data-kasus>
      {session ? <Pelanggan/> : (
        <Pintu judul={t('Analisis kasusmu sendiri dengan AI')} ket={t('Masuk dulu, lalu ambil Paket Imtihan untuk membuka AI Partner, termasuk analisis kasus mantiq ini.')}
          tombol={t('Masuk & ambil Paket Imtihan')} aksi={() => window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'imtihan' } }))}/>
      )}
    </div>
  );
};
