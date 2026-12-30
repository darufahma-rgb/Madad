/* Lembar soal Talqeeh Boardgame dan penulis teks campuran Arab-Latin. Mendatar: soal dan penjelasannya di kiri, pilihannya di
   kanan. Sesudah dijawab, kepala lembarnya berganti jadi hasilnya dan tombol Lanjut selalu kelihatan. */
import React, { useState } from 'react';
import { t } from './i18n.js';
import { plainAi } from './components/aiMarkdown.js';
import * as M from './monopoli.js';
import { IkonPetak, Wajah } from './monopoli-art.jsx';
import { TINGKAT, WARNA_TINGKAT } from './monopoli-layar.jsx';
import { warnaTim } from './kompetisi-art.jsx';

const ARAB = /[\u0600-\u06FF]/;
// "Tahrir madzhab: «النص»" → judul Latin dan isi Arabnya, supaya keduanya tidak saling mengacak urutan.
export const pisahJudul = (s) => { const m = String(s).match(/^([^\u0600-\u06FF«»]{3,70}?)\s*:\s*(["'«(]*[\u0600-\u06FF][\s\S]*)$/); return m ? [m[1].trim(), m[2].trim()] : ['', String(s)]; };
export const Teks = ({ children, besar }) => {
  const s = plainAi(children || '');
  if (!ARAB.test(s)) return <>{s}</>;
  const [judul, isi] = pisahJudul(s), arab = (isi.match(/[\u0621-\u064A]/g) || []).length, latin = (isi.match(/[a-zA-Z]/g) || []).length;
  if (arab >= latin * 2) return <>{judul && <b className="block">{judul}</b>}<span dir="rtl" lang="ar" className="mp-arab font-arabic" data-besar={besar || undefined} data-mushaf={/[\u0671\u06D6-\u06ED]/.test(isi) || undefined}>{isi}</span></>;
  return <>{s.split(/([\u0600-\u06FF][\u0600-\u06FF\s.،:؛«»]*[\u0600-\u06FF])/g).map((x, i) => (ARAB.test(x) ? <bdi key={i} lang="ar" className="font-arabic" style={{ fontSize: '1.2em', fontWeight: 600 }}>{x}</bdi> : x))}</>;
};
const pisahArti = (o) => { const m = String(o).match(/^(.*?)\s*\(([^)]+)\)\s*$/); return m && m[1] ? [m[1], m[2]] : [String(o), '']; };
const HURUF = ['A', 'B', 'C', 'D', 'E'], ABJAD = ['أ', 'ب', 'ج', 'د', 'هـ'];

/* Menjawab satu soal. Biasanya kuncinya ada di soalnya. Soal Piala datang tanpa kunci: `soal.periksa(pilihan)` menanyakannya ke server
   dan mengembalikan { benar, soal } berisi kunci dan penjelasannya, atau { galat }. */
const useJawaban = (awal, onJawab) => {
  const [pilih, setPilih] = useState(null), [soal, setSoal] = useState(awal), [tunggu, setTunggu] = useState(null), [galat, setGalat] = useState('');
  const jawab = async (i) => {
    if (pilih != null || tunggu != null) return; if (!awal.periksa) { setPilih(i); onJawab(i === awal.answer); return; }
    setTunggu(i); setGalat(''); const h = await awal.periksa(i); setTunggu(null);
    if (h.galat) return setGalat(h.galat); setSoal({ ...awal, ...h.soal }); setPilih(i); onJawab(h.benar);
  };
  return { soal, pilih, tunggu, galat, jawab };
};
// Kabar dari server: sedang diperiksa, gagal (bisa dilewati), atau poin yang didapat.
const KabarPiala = ({ x, onLewati }) => (x.galat ? <div className="mp-piala-kabar" role="alert" data-galat><span>{x.galat}</span><button type="button" className="mp-btn polos kecil" data-lewati-soal onClick={onLewati}>{t('Lewati')}</button></div>
  : x.tunggu != null ? <p className="mp-piala-kabar" role="status">{t('Jawabanmu sedang diperiksa…')}</p> : x.soal.kabar ? <p className="mp-piala-kabar" role="status" data-dapat={x.soal.dapat || undefined}><b>{x.soal.kabar}</b></p> : null);
// `untuk`: apa yang didapat kalau jawabannya benar.
// `lama`: soal ini pernah salah di hari sebelumnya, jadi kalau sekarang benar poinnya dobel.
const Lama = () => <em className="lama">{t('Dulu salah, poin dobel')}</em>;
export const LembarSoal = ({ soal: awal, pemain, tingkat, untuk, lama, onBantuan, onJawab, onSelesai }) => {
  const x = useJawaban(awal, onJawab), { soal, pilih } = x, [buang, setBuang] = useState([]), [petunjuk, setPetunjuk] = useState(false);
  const sudah = pilih != null, benar = pilih === soal.answer;
  const bagian = soal.options.map(pisahArti), adaArti = bagian.every(x => x[1]);
  const pertanyaan = <><h2><Teks besar={!sudah}>{soal.question}</Teks></h2>{soal.questionTranslation && <p className="arti">{soal.questionTranslation}</p>}</>;
  return (
    <div className="mp-soal" data-soal data-sambung={soal.sambung || undefined} data-hasil={sudah ? (benar ? 'benar' : 'salah') : undefined} style={{ '--wt': WARNA_TINGKAT[tingkat - 1], '--w': warnaTim(pemain.rupa.kode) }}>
      <header aria-live="polite">
        <span className="mp-wajah"><Wajah key={sudah ? 'hasil' : 'soal'} p={pemain} muka={!sudah ? 'mikir' : benar ? 'berbinar' : 'sedih'}/></span>
        {sudah ? <p className="kabar"><b>{benar ? t('Benar!') : t('Belum tepat')}</b><span>{benar ? untuk.replace(/^[^=]*=\s*/, '').replace(/^./, c => c.toUpperCase()) : t('Soal ini akan muncul lagi.')}</span></p>
          : <p className="kabar"><b>{t('Soal {x}', { x: TINGKAT()[tingkat - 1].toLowerCase() })}{lama && <Lama/>}</b><span>{untuk}</span></p>}
        <span className="susah" aria-hidden="true">{[1, 2, 3].map(n => <i key={n} data-isi={n <= tingkat || undefined}/>)}</span>
      </header>
      <section className="tanya">
        <div className="gulung" tabIndex={0} key={sudah ? 'hasil' : 'soal'}>
          <KabarPiala x={x} onLewati={() => onSelesai(false)}/>
          {!sudah && pertanyaan}
          {!sudah && petunjuk && <p className="petunjuk"><Teks>{soal.hint}</Teks></p>}
          {sudah && soal.explanation && <div className="bahas"><h3>{t('Penjelasan')}</h3><p><Teks>{soal.explanation}</Teks></p></div>}
          {sudah && soal.examTip && <div className="bahas ujian"><h3>{t('Cara menjawabnya di lembar ujian')}</h3><div><Teks>{soal.examTip.replace(/^Jawaban model imtihan:\s*/i, '')}</Teks></div>{soal.examTipTranslation && <p className="arti">{soal.examTipTranslation}</p>}</div>}
          {sudah && <div className="bahas"><h3>{t('Soalnya')}</h3>{pertanyaan}</div>}
        </div>
        <footer>
          {sudah ? <button type="button" autoFocus className="mp-btn hijau flex-1" data-jalan onClick={() => onSelesai(benar)}>{t('Lanjut')}</button> : <>
            {soal.options.length > 2 && !soal.periksa && <button type="button" className="mp-btn polos kecil" disabled={pemain.bantuan < 1 || buang.length > 0} onClick={() => { onBantuan(); setBuang(M.buangDua(soal)); }}><IkonPetak nama="bantuan" className="h-7 w-7 shrink-0"/>{t('Buang 2 pilihan ({n})', { n: pemain.bantuan })}</button>}
            {soal.hint && !petunjuk && <button type="button" className="mp-btn polos kecil" onClick={() => setPetunjuk(true)}>{t('Petunjuk')}</button>}
          </>}
        </footer>
      </section>
      <section className="jawab">
        {soal.options.map((o, i) => {
          const kunci = sudah && i === soal.answer, salah = sudah && i === pilih && !benar, mati = buang.includes(i), utama = adaArti ? bagian[i][0] : o, rtl = (utama.match(/[\u0621-\u064A]/g) || []).length > (utama.match(/[a-zA-Z]/g) || []).length;
          return (
            <button key={i} type="button" disabled={sudah || mati || x.tunggu != null} data-opsi={i} data-tunggu={x.tunggu === i || undefined} data-mati={mati || undefined} data-kunci={kunci || undefined} data-salah={salah || undefined} dir={rtl ? 'rtl' : 'ltr'} onClick={() => x.jawab(i)}>
              <i className="huruf" aria-hidden="true">{kunci || salah ? <svg viewBox="0 0 24 24"><path d={kunci ? 'M5 13l5 5 9-11' : 'M6 6l12 12M18 6 6 18'}/></svg> : (rtl ? ABJAD : HURUF)[i]}</i>
              <span className="isi"><Teks>{utama}</Teks>{adaArti && <small dir="ltr">{bagian[i][1]}</small>}</span>
              {kunci && <b className="sr-only">{t('Benar')}</b>}{salah && <b className="sr-only">{t('Pilihanmu')}</b>}
            </button>
          );
        })}
      </section>
    </div>
  );
};

/* Soal cepat waktu membangun (monopoli-cepat.js): satu kalimat, lalu benar/salah atau isi yang kosong. Sesudah dijawab, kalimat yang
   benar ditulis utuh bersama penjelasannya. */
const Sambungan = ({ soal, isi, jenis }) => (
  <div className="sambung" lang="ar" dir="rtl" data-panjang={soal.depan.length > 110 || undefined}>
    <p className="font-arabic">{soal.depan}</p>
    <p className="font-arabic"><mark data-jenis={jenis}>{isi ? isi.teks : <span className="sr-only">{t('bagian yang kosong')}</span>}</mark></p>
  </div>
);
const PATAH = 'M6 6l12 12M18 6 6 18', CENTANG = 'M5 13l5 5 9-11';
const Isian = ({ x, jenis }) => <mark data-jenis={jenis}>{x ? <Teks>{x.teks}</Teks> : <span className="sr-only">{t('bagian yang kosong')}</span>}</mark>;
const Kalimat = ({ soal, isi, jenis }) => <p className="kalimat"><Teks>{soal.depan}</Teks>{(soal.kunci || isi || jenis === 'kosong') && <Isian x={isi} jenis={jenis}/>}<Teks>{soal.belakang}</Teks></p>;
export const LembarCepat = ({ soal: awal, pemain, tingkat, untuk, lama, onBantuan, onJawab, onSelesai }) => {
  const x = useJawaban(awal, onJawab), { soal, pilih } = x, [buang, setBuang] = useState([]), [petunjuk, setPetunjuk] = useState(false);
  const bs = soal.cepat === 'bs', sudah = pilih != null, benar = pilih === soal.answer, pilihan = bs ? [{ teks: t('Benar'), kecil: '' }, { teks: t('Salah'), kecil: '' }] : soal.options;
  const jawab = (i) => { if (!buang.includes(i)) x.jawab(i); };
  return (
    <div className="mp-cepat" data-soal data-sambung={soal.sambung || undefined} data-cepat={soal.cepat} data-hasil={sudah ? (benar ? 'benar' : 'salah') : undefined} style={{ '--wt': WARNA_TINGKAT[tingkat - 1], '--w': warnaTim(pemain.rupa.kode) }}>
      <header aria-live="polite">
        <span className="mp-wajah"><Wajah key={sudah ? 'hasil' : 'soal'} p={pemain} muka={!sudah ? 'mikir' : benar ? 'berbinar' : 'sedih'}/></span>
        {sudah ? <p className="kabar"><b>{benar ? t('Benar!') : t('Belum tepat')}</b><span>{benar ? untuk.replace(/^[^=]*=\s*/, '').replace(/^./, c => c.toUpperCase()) : t('Soal ini akan muncul lagi.')}</span></p>
          : <p className="kabar"><b>{bs ? t('Benar atau salah?') : soal.sambung ? t('Sambung ayatnya') : t('Lengkapi kalimatnya')}{lama && <Lama/>}</b><span>{untuk}</span></p>}
      </header>
      <section className="gulung" tabIndex={0}>
        <KabarPiala x={x} onLewati={() => onSelesai(false)}/>
        {soal.arab && <p lang="ar" dir="rtl" className="arab font-arabic">{soal.arab}</p>}
        {soal.tanya && !(soal.sambung && sudah) && <p className="tanya"><Teks>{soal.tanya}</Teks></p>}
        {React.createElement(soal.sambung ? Sambungan : Kalimat, { soal, isi: sudah && soal.kunci ? soal.kunci : soal.isi, jenis: sudah && soal.kunci ? 'kunci' : bs ? 'isi' : 'kosong' })}
        {!sudah && petunjuk && <p className="petunjuk"><Teks>{soal.hint}</Teks></p>}
        {sudah && bs && <p className="putusan">{soal.sambung ? (soal.answer ? t('Tadi bukan lanjutannya. Yang benar sudah ditulis di atas.') : t('Itu memang lanjutannya.')) : soal.answer ? t('Pernyataannya salah.') : t('Pernyataannya benar.')}{soal.answer && soal.kunci && !soal.sambung ? ` ${t('Kalimat di atas sudah dibetulkan.')}` : ''}</p>}
        {sudah && soal.explanation && <p className="terang"><Teks>{soal.explanation}</Teks></p>}
      </section>
      {sudah ? <footer><button type="button" autoFocus className="mp-btn hijau" data-jalan onClick={() => onSelesai(benar)}>{t('Lanjut')}</button></footer> : <>
        <section className="jawab" style={{ '--n': pilihan.length }}>{pilihan.map((o, i) => (
          <button key={i} type="button" data-opsi={i} data-mati={buang.includes(i) || undefined} data-tunggu={x.tunggu === i || undefined} disabled={buang.includes(i) || x.tunggu != null} onClick={() => jawab(i)}>
            {bs && <svg viewBox="0 0 24 24" aria-hidden="true"><path d={i ? PATAH : CENTANG}/></svg>}<span><Teks>{o.teks}</Teks>{o.kecil && <small lang="ar" dir="rtl" className="font-arabic">{o.kecil}</small>}</span>
          </button>
        ))}</section>
        {!soal.periksa && (soal.hint || (!bs && pilihan.length > 2)) && <div className="bantu">
          {!bs && pilihan.length > 2 && <button type="button" className="mp-btn polos kecil" disabled={pemain.bantuan < 1 || buang.length > 0} onClick={() => { onBantuan(); setBuang(M.buangDua(soal)); }}><IkonPetak nama="bantuan" className="h-7 w-7 shrink-0"/>{t('Buang 1 pilihan ({n})', { n: pemain.bantuan })}</button>}
          {soal.hint && !petunjuk && <button type="button" className="mp-btn polos kecil" onClick={() => setPetunjuk(true)}>{t('Petunjuk')}</button>}
        </div>}
      </>}
    </div>
  );
};
