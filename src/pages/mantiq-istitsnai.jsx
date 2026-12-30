import React, { useState, useMemo } from 'react';
import { SYARTHIYYAH, natijahIstitsnai } from '../mantiq-engine.js';
import { AR, Arti, Langkah, PapanSkor, nadaPilihan, Umpan } from './lab-ui.jsx';
import { t } from '../i18n.js';
/* Talqeeh — Lab Mantiq, tab Qiyas Istitsna'i: kubra syarthiyyah + sughra «لٰكِنْ ...» → natijah.
   Natijah dihitung src/mantiq-engine.js (natijahIstitsnai) dari semua kemungkinan benar/salah kedua sisi. */

// Contoh baku tiap jenis: kalimat kubra, lalu tiap sisi dalam bentuk tetap (+) dan tiada (-).
const CONTOH = {
  muttashilah: [
    { kubra: 'كُلَّمَا كَانَتِ الشَّمْسُ طَالِعَةً كَانَ النَّهَارُ مَوْجُودًا', a: ['الشَّمْسُ طَالِعَةٌ', 'الشَّمْسُ لَيْسَتْ طَالِعَةً'], b: ['النَّهَارُ مَوْجُودٌ', 'النَّهَارُ لَيْسَ مَوْجُودًا'],
      id: { kubra: 'Setiap kali matahari terbit, siang pasti ada.', a: ['Matahari terbit.', 'Matahari tidak terbit.'], b: ['Siang ada.', 'Siang tidak ada.'] } },
    { kubra: 'إِنْ كَانَ هَذَا إِنْسَانًا فَهُوَ حَيَوَانٌ', a: ['هَذَا إِنْسَانٌ', 'هَذَا لَيْسَ بِإِنْسَانٍ'], b: ['هَذَا حَيَوَانٌ', 'هَذَا لَيْسَ بِحَيَوَانٍ'],
      id: { kubra: 'Jika ini manusia, maka ia hewan.', a: ['Ini manusia.', 'Ini bukan manusia.'], b: ['Ini hewan.', 'Ini bukan hewan.'] } },
  ],
  haqiqiyyah: [
    { kubra: 'الْعَدَدُ إِمَّا زَوْجٌ وَإِمَّا فَرْدٌ', a: ['هَذَا الْعَدَدُ زَوْجٌ', 'هَذَا الْعَدَدُ لَيْسَ بِزَوْجٍ'], b: ['هَذَا الْعَدَدُ فَرْدٌ', 'هَذَا الْعَدَدُ لَيْسَ بِفَرْدٍ'],
      id: { kubra: 'Bilangan itu adakalanya genap, adakalanya ganjil.', a: ['Bilangan ini genap.', 'Bilangan ini tidak genap.'], b: ['Bilangan ini ganjil.', 'Bilangan ini tidak ganjil.'] } },
  ],
  jam: [
    { kubra: 'هَذَا الشَّيْءُ إِمَّا شَجَرٌ وَإِمَّا حَجَرٌ', a: ['هُوَ شَجَرٌ', 'هُوَ لَيْسَ بِشَجَرٍ'], b: ['هُوَ حَجَرٌ', 'هُوَ لَيْسَ بِحَجَرٍ'],
      id: { kubra: 'Benda ini adakalanya pohon, adakalanya batu.', a: ['Ia pohon.', 'Ia bukan pohon.'], b: ['Ia batu.', 'Ia bukan batu.'] } },
  ],
  khulw: [
    { kubra: 'زَيْدٌ إِمَّا فِي الْبَحْرِ وَإِمَّا أَنْ لَا يَغْرَقَ', a: ['زَيْدٌ فِي الْبَحْرِ', 'زَيْدٌ لَيْسَ فِي الْبَحْرِ'], b: ['زَيْدٌ لَا يَغْرَقُ', 'زَيْدٌ يَغْرَقُ'],
      id: { kubra: 'Zaid adakalanya di laut, adakalanya tidak tenggelam.', a: ['Zaid di laut.', 'Zaid tidak di laut.'], b: ['Zaid tidak tenggelam.', 'Zaid tenggelam.'] } },
  ],
};

const AKSI = [
  { sisi: 'a', wadh: true, ar: 'وضع المقدم', id: t('Tetapkan muqaddam') },
  { sisi: 'a', wadh: false, ar: 'رفع المقدم', id: t('Tiadakan muqaddam') },
  { sisi: 'b', wadh: true, ar: 'وضع التالي', id: t('Tetapkan tali') },
  { sisi: 'b', wadh: false, ar: 'رفع التالي', id: t('Tiadakan tali') },
];

const SIFAT = {
  muttashilah: t('Tali (lazim) pasti ada setiap kali muqaddam (malzum) ada. Jadi adanya muqaddam memastikan adanya tali, dan tiadanya tali memastikan tiadanya muqaddam. Sebaliknya tidak berlaku, karena tali bisa lebih umum: ada hewan belum tentu manusia.'),
  haqiqiyyah: t('Kedua sisi tidak bisa berkumpul dan tidak bisa sama-sama tiada. Jadi menetapkan satu sisi meniadakan yang lain, dan meniadakan satu sisi menetapkan yang lain: keempatnya muntij.'),
  jam: t('Kedua sisi tidak bisa berkumpul, tapi bisa sama-sama tiada (benda itu bisa bukan pohon dan bukan batu). Jadi menetapkan satu sisi meniadakan yang lain, tapi meniadakan satu sisi tidak menghasilkan apa-apa.'),
  khulw: t('Kedua sisi tidak bisa sama-sama tiada, tapi bisa berkumpul (Zaid di laut dan tidak tenggelam). Jadi meniadakan satu sisi menetapkan yang lain, tapi menetapkan satu sisi tidak menghasilkan apa-apa.'),
};

const kalimat = (c, sisi, wadh) => c[sisi][wadh ? 0 : 1];
const arti = (c, sisi, wadh) => t(c.id[sisi][wadh ? 0 : 1]);
const artiKubra = (c) => t(c.id.kubra);
// Sughra memakai «لٰكِنْ» mukhaffafah supaya kalimat sesudahnya tetap marfu' (لٰكِنِ sebelum hamzah washal).
const lakin = (s) => (/^ال/.test(s) ? 'لٰكِنِ' : 'لٰكِنْ');

const KotakIstitsnai = ({ c, aksi, hasil }) => (
  <div className={`rounded-2xl p-4 md:p-5 ${hasil ? 'bg-gold-500/15 ring-1 ring-gold-500/40' : 'bg-rose-500/12 ring-1 ring-rose-400/40'}`} data-istitsnai-qiyas>
    <h2 className="text-base font-semibold text-ink">{t('Qiyas-mu')}</h2>
    <div dir="rtl" lang="ar" className="mt-2 space-y-1 text-center text-[1.4rem] text-ink leading-relaxed" style={AR}>
      <div>{c.kubra}<Arti>{artiKubra(c)}</Arti></div>
      <div><span className="text-gold-300">{lakin(kalimat(c, aksi.sisi, aksi.wadh))}</span> {kalimat(c, aksi.sisi, aksi.wadh)}<Arti>{t('Tetapi:')} {arti(c, aksi.sisi, aksi.wadh)}</Arti></div>
    </div>
    <div className="my-3 h-[3px] rounded-full bg-gold-500/60" aria-hidden="true"/>
    {hasil ? (
      <div className="text-center" data-istitsnai-natijah>
        <div className="text-sm font-semibold text-gold-300">{t('Natijahnya')}</div>
        <div dir="rtl" lang="ar" className="mt-1 text-[1.9rem] text-ink leading-tight" style={AR}>{kalimat(c, hasil.sisi, hasil.wadh)}</div>
        <Arti className="mt-1 text-sm !text-ink">{t('Jadi:')} {arti(c, hasil.sisi, hasil.wadh)}</Arti>
        <div className="mt-1 text-[13px] text-ink-muted">{hasil.wadh ? t('Menetapkan') : t('Meniadakan')} {hasil.sisi === 'a' ? 'muqaddam' : 'tali'}</div>
      </div>
    ) : (
      <div className="text-center" data-istitsnai-natijah>
        <div className="text-xl font-bold text-rose-300">{t('Tidak muntij')}</div>
        <p className="mt-1 text-sm text-ink">{t('{aksi} pada syarthiyyah ini tidak memastikan apa pun tentang sisi yang lain.', { aksi: aksi.id })}</p>
      </div>
    )}
  </div>
);

const Pemeriksa = () => {
  const [jenis, setJenis] = useState('muttashilah');
  const [ci, setCi] = useState(0);
  const [ai, setAi] = useState(0);
  const c = CONTOH[jenis][ci] || CONTOH[jenis][0];
  const aksi = AKSI[ai];
  const hasil = natijahIstitsnai(jenis, aksi.sisi, aksi.wadh);

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-white/[0.04] p-4">
        <h3 className="text-base font-semibold text-ink">{t('Jenis syarthiyyah (kubra)')}</h3>
        <div className="mt-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t('Jenis syarthiyyah')}>
          {Object.entries(SYARTHIYYAH).map(([id, s]) => (
            <button key={id} role="radio" aria-checked={jenis === id} onClick={() => { setJenis(id); setCi(0); }} data-istitsnai-jenis={id}
              className={`rounded-xl px-2 py-2 text-center transition-[background-color,transform] active:scale-[0.98] ${jenis === id ? 'bg-gold-500 text-black' : 'bg-white/[0.06] text-ink hover:bg-white/[0.11]'}`}>
              <div dir="rtl" lang="ar" className="text-lg leading-tight" style={AR}>{s.ar}</div>
              <div className={`text-[11px] ${jenis === id ? 'text-black/70' : 'text-ink-muted'}`}>{s.latin}</div>
            </button>
          ))}
        </div>
        {CONTOH[jenis].length > 1 && (
          <div className="mt-2 flex gap-1.5" dir="rtl">
            {CONTOH[jenis].map((x, i) => (
              <button key={i} onClick={() => setCi(i)} aria-pressed={ci === i}
                className={`px-3 py-1 rounded-full text-[15px] ${ci === i ? 'bg-ink text-night-950' : 'bg-white/[0.07] text-ink'}`} style={AR}>مثال {i + 1}</button>
            ))}
          </div>
        )}
        <h3 className="mt-4 text-base font-semibold text-ink">Istitsna' (sughra)</h3>
        <div className="mt-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Istitsna'">
          {AKSI.map((x, i) => (
            <button key={i} role="radio" aria-checked={ai === i} onClick={() => setAi(i)} data-istitsnai-aksi={i}
              className={`rounded-xl px-2 py-2 text-center transition-[background-color,transform] active:scale-[0.98] ${ai === i ? 'bg-gold-500 text-black' : 'bg-white/[0.06] text-ink hover:bg-white/[0.11]'}`}>
              <div dir="rtl" lang="ar" className="text-lg leading-tight" style={AR}>{x.ar}</div>
              <div className={`text-[11px] ${ai === i ? 'text-black/70' : 'text-ink-muted'}`}>{x.id}</div>
            </button>
          ))}
        </div>
      </div>

      <KotakIstitsnai c={c} aksi={aksi} hasil={hasil}/>

      <Langkah n="1" judul={t('Kenapa begitu?')} ket={SYARTHIYYAH[jenis].latin}>
        <p className="text-sm text-ink leading-relaxed">{SIFAT[jenis]}</p>
      </Langkah>

      <Langkah n="2" judul={t("Empat kemungkinan istitsna' untuk jenis ini")} ket={t('Ketuk salah satu untuk mencobanya di atas.')}>
        <div className="grid gap-1.5">
          {AKSI.map((x, i) => {
            const h = natijahIstitsnai(jenis, x.sisi, x.wadh);
            return (
              <button key={i} onClick={() => { setAi(i); document.querySelector('[data-istitsnai-qiyas]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left ${ai === i ? 'ring-2 ring-gold-500/60' : ''} ${h ? 'bg-emerald-500/10' : 'bg-rose-500/10'}`}>
                <span className="text-sm text-ink">{x.id}</span>
                <span className={`text-sm font-semibold ${h ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {h ? `→ ${h.wadh ? t('tetapkan') : t('tiadakan')} ${h.sisi === 'a' ? 'muqaddam' : 'tali'}` : t('tidak muntij')}
                </span>
              </button>
            );
          })}
        </div>
      </Langkah>
    </div>
  );
};

// Latihan: jenis, contoh, dan istitsna' diacak; pilih natijahnya.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const TIDAK = 'none';
// Tiga jenis soal: natijah (dari kubra + sughra), jenis syarthiyyah (dari makna kubra),
// dan sughra (istitsna' mana yang menghasilkan natijah yang diminta).
const buatSoal = () => {
  const jenis = pick(Object.keys(SYARTHIYYAH));
  const c = pick(CONTOH[jenis]);
  const tipe = pick(['natijah', 'natijah', 'jenis', 'sughra', 'sughra']);
  if (tipe === 'jenis') {
    const opsi = shuffle(Object.keys(SYARTHIYYAH)).map(id => ({ id, teks: SYARTHIYYAH[id].ar, la: SYARTHIYYAH[id].latin }));
    return { tipe, jenis, c, opsi, kunci: jenis };
  }
  if (tipe === 'sughra') {
    const sisiT = pick(['a', 'b']), v = Math.random() < 0.5;
    const lain = sisiT === 'a' ? 'b' : 'a';
    const cocok = [true, false].find(w => { const h = natijahIstitsnai(jenis, lain, w); return h && h.sisi === sisiT && h.wadh === v; });
    const opsi = shuffle([true, false].map(w => ({ id: w ? '+' : '-', teks: `${lakin(kalimat(c, lain, w))} ${kalimat(c, lain, w)}`, arti: t('Tetapi:') + ' ' + arti(c, lain, w) })));
    opsi.push({ id: TIDAK, teks: 'لا يمكن', la: t('Tidak bisa dihasilkan') });
    return { tipe, jenis, c, t: sisiT, v, lain, opsi, kunci: cocok === undefined ? TIDAK : (cocok ? '+' : '-') };
  }
  const aksi = pick(AKSI);
  const hasil = natijahIstitsnai(jenis, aksi.sisi, aksi.wadh);
  const lain = aksi.sisi === 'a' ? 'b' : 'a';
  const opsi = shuffle([{ id: '+', teks: kalimat(c, lain, true), arti: arti(c, lain, true) }, { id: '-', teks: kalimat(c, lain, false), arti: arti(c, lain, false) }]);
  opsi.push({ id: TIDAK, teks: 'لا ينتج شيئًا' });
  return { tipe, jenis, c, aksi, hasil, opsi, kunci: hasil ? (hasil.wadh ? '+' : '-') : TIDAK };
};

const Latihan = () => {
  const [soal, setSoal] = useState(buatSoal);
  const [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState({ ke: 1, benar: 0, total: 0, runtun: 0 });
  const benar = jawab === soal.kunci;
  return (
    <div className="space-y-3" data-istitsnai-latihan>
      <PapanSkor ke={skor.ke} benar={skor.benar} total={skor.total} runtun={skor.runtun}/>
      <div className="rounded-2xl bg-white/[0.04] p-4">
        <h2 className="text-base font-semibold text-ink" data-istitsnai-tipe={soal.tipe}>
          {soal.tipe === 'natijah' ? t('Apa natijah qiyas ini?') : soal.tipe === 'jenis' ? t('Kubra ini syarthiyyah jenis apa?') : t('Sughra mana yang menghasilkan natijah ini?')}
        </h2>
        {soal.tipe === 'natijah' && <div className="mt-1 text-[13px] text-ink-muted">{SYARTHIYYAH[soal.jenis].latin} · {soal.aksi.id.toLowerCase()}</div>}
        {soal.tipe === 'jenis' && <div className="mt-1 text-[13px] text-ink-muted">{t('Lihat maknanya: bisakah kedua sisi berkumpul, dan bisakah keduanya sama-sama tiada?')}</div>}
        {soal.tipe === 'sughra' && <div className="mt-1 text-[13px] text-ink-muted">{SYARTHIYYAH[soal.jenis].latin}</div>}
        <div dir="rtl" lang="ar" className="mt-3 rounded-xl bg-black/25 px-3 py-3 text-center text-[1.35rem] text-ink leading-relaxed" style={AR} data-istitsnai-soal>
          <div>{soal.c.kubra}<Arti>{artiKubra(soal.c)}</Arti></div>
          {soal.tipe === 'natijah' && <div><span className="text-gold-300">{lakin(kalimat(soal.c, soal.aksi.sisi, soal.aksi.wadh))}</span> {kalimat(soal.c, soal.aksi.sisi, soal.aksi.wadh)}<Arti>{t('Tetapi:')} {arti(soal.c, soal.aksi.sisi, soal.aksi.wadh)}</Arti></div>}
        </div>
        {soal.tipe === 'sughra' && (
          <div className="mt-2 rounded-xl bg-gold-500/12 px-3 py-2 text-center">
            <div className="text-[13px] text-gold-300">{t('Natijah yang diinginkan')}</div>
            <div dir="rtl" lang="ar" className="text-[1.35rem] text-ink" style={AR}>{kalimat(soal.c, soal.t, soal.v)}</div>
            <Arti>{arti(soal.c, soal.t, soal.v)}</Arti>
          </div>
        )}
        <div className={`mt-3 grid gap-2 ${soal.tipe === 'jenis' ? 'grid-cols-2' : ''}`}>
          {soal.opsi.map(o => (
            <button key={o.id} disabled={!!jawab} data-istitsnai-opsi={o.id}
              onClick={() => { setJawab(o.id); const ok = o.id === soal.kunci; setSkor(x => ({ ...x, benar: x.benar + (ok ? 1 : 0), total: x.total + 1, runtun: ok ? x.runtun + 1 : 0 })); }}
              className={`rounded-2xl px-3 py-2.5 text-center transition-[background-color,transform] ${nadaPilihan(!!jawab, o.id, soal.kunci, jawab)}`}>
              <div dir="rtl" lang="ar" className="text-xl text-ink" style={AR}>{o.teks}</div>
              {o.la && <div className="text-[12px] text-ink-muted">{o.la}</div>}
              {o.arti && <div className="text-[12px] text-ink-muted">{o.arti}</div>}
            </button>
          ))}
        </div>
        {jawab && (
          <div className="mt-4 space-y-3">
            <Umpan benar={benar} dataAttr={{ 'data-istitsnai-umpan': true }}>
              {soal.tipe === 'jenis' && <div className="mb-1">{t('Ini')} <b>{SYARTHIYYAH[soal.jenis].latin}</b> (<bdi dir="rtl" lang="ar" style={AR}>{SYARTHIYYAH[soal.jenis].ar}</bdi>).</div>}
              {soal.tipe === 'sughra' && soal.kunci === TIDAK && <div className="mb-1">{t("Natijah itu tidak bisa didapat dari syarthiyyah ini dengan istitsna' mana pun.")}</div>}
              {SIFAT[soal.jenis]}
            </Umpan>
            <button onClick={() => { setSoal(buatSoal()); setJawab(null); setSkor(x => ({ ...x, ke: x.ke + 1 })); }} className="btn btn-gold w-full active:scale-[0.99]" data-istitsnai-lanjut>{t('Soal berikutnya')}</button>
          </div>
        )}
      </div>
    </div>
  );
};

export const QiyasIstitsnai = () => {
  const [mode, setMode] = useState('periksa');
  return (
    <div className="mt-5 space-y-3" data-istitsnai>
      <div className="flex gap-1.5" role="tablist" aria-label={t("Mode qiyas istitsna'i")}>
        {[['periksa', t('Coba sendiri')], ['latihan', t('Latihan')]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)} data-istitsnai-mode={id}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${mode === id ? 'bg-ink text-night-950' : 'bg-white/[0.07] text-ink hover:bg-white/[0.12]'}`}>{label}</button>
        ))}
      </div>
      {mode === 'periksa' ? <Pemeriksa/> : <Latihan/>}
    </div>
  );
};
