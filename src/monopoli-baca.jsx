/* Layar belajar Talqeeh Boardgame: membaca satu bab ringkasannya sebelum main, dan ditanya sudah paham atau belum tiap ganti putaran.
   Aturan babnya di monopoli-bab.js. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { t } from './i18n.js';
import { plainAi } from './components/aiMarkdown.js';
import * as B from './monopoli-bab.js';
import { nomorAyat } from './monopoli-quran.js';
import { IkonPetak, Wajah } from './monopoli-art.jsx';
import { Teks } from './monopoli-soal.jsx';
import { warnaTim } from './kompetisi-art.jsx';

// Teks Arab dan artinya. Kurung ayat { } ditulis dengan kurung hias mushaf.
const Kutipan = ({ ar, arti, ket }) => (
  <figure className="kutipan">
    <blockquote lang="ar" dir="rtl" className="font-arabic" data-panjang={ar.length > 62 || undefined}>{ar.replace(/\{/g, '\uFD3F').replace(/\}/g, '\uFD3E')}</blockquote>
    {arti && <figcaption><span className="sr-only">{t('Artinya')}: </span>{plainAi(arti)}</figcaption>}
    {ket && <p><Teks>{ket}</Teks></p>}
  </figure>
);
// Tautan sumber teks ayatnya, syarat pemakaiannya.
export const SumberAyat = () => <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer">{t('Teks ayat: Tanzil Project')}</a>;
const Halaman = ({ h, n, m, ulang }) => {
  if (h.jenis === 'ayat') return (
    <div className="ayat">
      <h2>{h.surah} <span lang="ar" className="font-arabic">{h.ar}</span></h2>
      {h.basmalah && <p lang="ar" dir="rtl" className="basmalah font-arabic">{h.basmalah}</p>}
      <p lang="ar" dir="rtl" className="mushaf font-arabic">{h.ayat.map(([k, a]) => <React.Fragment key={k}>{a}{'\u00A0'}<bdi dir="rtl">{nomorAyat(k)}</bdi> </React.Fragment>)}</p>
    </div>
  );
  if (h.jenis === 'buka') return (
    <div className="buka" data-arab={!!h.arab || undefined}>
      <div><p className="nomor">{ulang ? t('Pelan-pelan, baca sekali lagi') : t('Bab {n} dari {m}', { n, m })}</p><h2>{h.judul}</h2>{h.isi.length > 1 && <ul>{h.isi.map((x, i) => <li key={i}><Teks>{x}</Teks></li>)}</ul>}</div>
      {h.arab && <Kutipan ar={h.arab} arti={h.arti}/>}
    </div>
  );
  if (h.jenis === 'istilah') return <div className="istilah"><h2>{t('Istilah penting')}</h2><dl>{h.istilah.map((x, i) => <div key={i}><dt><Teks>{x.term}</Teks></dt><dd><Teks>{x.def}</Teks></dd></div>)}</dl></div>;
  return (
    <div className="poin" data-dua={h.poin.length > 1 || undefined}>
      {h.judul && <p className="nomor">{h.judul}</p>}
      {h.poin.map((p, i) => <section key={i} data-arab={!!p.ar || undefined} data-tanpa={!p.nama && !p.isi ? '' : undefined}>
        {(p.nama || p.isi) && <div>{p.nama && <h2>{p.nama}</h2>}{p.isi && <p className="terang"><Teks>{p.isi}</Teks></p>}</div>}
        {p.ar && <Kutipan ar={p.ar} arti={p.arti} ket={p.ket}/>}
      </section>)}
    </div>
  );
};

/* Satu halaman satu hal, dibuka dengan tombol, usapan, atau panah. `n`: bab yang dibaca. `paham`: bab yang sudah dipahami. `bebas`:
   dibuka dari menu untuk dibaca lagi, jadi bab lain yang sudah terbuka boleh dipilih. Tombol mainnya baru ada di halaman terakhir.
   `murajaah`: teks ayat (monopoli-quran.js); semua babnya terbuka, sambung-menyambung, dan boleh langsung main dari halaman mana saja.
   `onArti`: menerjemahkan bacaan lama yang belum ada artinya; menghasilkan pesan galat, atau tidak menghasilkan apa-apa. */
export const HalamanBaca = ({ judul, bab, n, paham = [], ulang, bebas, murajaah, tombol, onSelesai, onKeluar, onArti }) => {
  const [lihat, setLihat] = useState(n), [ke, setKe] = useState(0), [arti, setArti] = useState(''), kertas = useRef(null), usap = useRef(null);
  const b = bab[lihat], hal = useMemo(() => B.halamanBab(b), [b]), k = Math.min(ke, hal.length - 1), sambung = murajaah && lihat < bab.length - 1, akhir = k === hal.length - 1 && !sambung, terbuka = (i) => murajaah || i === n || paham.includes(i), perlu = !!onArti && !murajaah && B.kurangArti(bab);
  const pindah = (d) => {
    if (murajaah && k + d >= hal.length) { if (sambung) { setLihat(lihat + 1); setKe(0); } }
    else if (murajaah && k + d < 0) { if (lihat) { setLihat(lihat - 1); setKe(B.halamanBab(bab[lihat - 1]).length - 1); } }
    else setKe(Math.min(hal.length - 1, Math.max(0, k + d)));
  };
  useEffect(() => { kertas.current?.scrollTo(0, 0); }, [lihat, k]);
  useEffect(() => { const f = (e) => { if (e.key === 'ArrowRight') pindah(1); else if (e.key === 'ArrowLeft') pindah(-1); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });
  const terjemahkan = async () => { setArti('proses'); setArti(await onArti() || ''); };
  return (
    <div className="mp-baca" data-murajaah={murajaah || undefined} role="dialog" aria-modal="true" aria-label={t('Baca dulu: {judul}', { judul: b.judul })} data-baca-bab={lihat + 1} data-hal={k + 1}>
      <header>
        <button type="button" className="mp-btn polos kecil" data-tutup-baca onClick={onKeluar}>{bebas ? t('Tutup') : t('Nanti saja')}</button>
        <p className="materi">{judul}</p>
        <ol>{bab.map((x, i) => { const sudah = paham.includes(i), kini = i === lihat, isi = <>{sudah ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg> : i + 1}<span className="sr-only">{x.judul}{sudah ? `, ${t('Sudah paham')}` : ''}</span></>;
          return <li key={i} data-kini={kini || undefined} data-sudah={sudah || undefined}>{(bebas || murajaah) && terbuka(i) && !kini ? <button type="button" title={x.judul} onClick={() => { setLihat(i); setKe(0); }}>{isi}</button> : <span aria-current={kini || undefined}>{isi}</span>}</li>; })}</ol>
        {murajaah && !bebas && <button type="button" className="mp-btn hijau kecil" data-langsung-main onClick={onSelesai}>{t('Langsung main')}</button>}
      </header>
      <main ref={kertas} tabIndex={0} aria-live="polite" onTouchStart={e => { usap.current = [e.touches[0].clientX, e.touches[0].clientY]; }} onTouchEnd={e => { const a = usap.current, x = e.changedTouches[0]; if (!a) return; const dx = x.clientX - a[0]; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(x.clientY - a[1]) * 1.6) pindah(dx < 0 ? 1 : -1); usap.current = null; }}>
        <div className="lembaran" key={`${lihat}-${k}`}><Halaman h={hal[k]} n={lihat + 1} m={bab.length} ulang={ulang}/></div>
        {murajaah && <p className="sumber"><span>{b.judul}</span><SumberAyat/></p>}
        {perlu && <p className="minta">{arti && arti !== 'proses' ? arti : t('Bacaan ini belum ada artinya.')} <button type="button" className="mp-btn hijau kecil" data-terjemahkan disabled={arti === 'proses'} onClick={terjemahkan}>{arti === 'proses' ? t('Menerjemahkan…') : t('Terjemahkan ke Indonesia')}</button></p>}
      </main>
      <footer>
        <button type="button" className="mp-btn polos" data-balik-baca disabled={!k && !(murajaah && lihat)} onClick={() => pindah(-1)}>{t('Kembali')}</button>
        <span className="maju" role="img" aria-label={t('Halaman {n} dari {m}', { n: k + 1, m: hal.length })}>{hal.map((_, i) => <i key={i} data-isi={i <= k || undefined}/>)}</span>
        {akhir ? <button type="button" className="mp-btn hijau" data-selesai-baca onClick={onSelesai}>{bebas ? t('Selesai') : tombol || t('Lanjut main')}</button> : <button type="button" className="mp-btn hijau" data-lanjut-baca onClick={() => pindah(1)}>{t('Lanjut')}</button>}
      </footer>
    </div>
  );
};

/* Pertanyaan tiap ganti putaran. `belajar`: s.belajar, `soal`: soal materinya. */
export const TanyaPaham = ({ p, putaran, bab, belajar, soal, onJawab }) => {
  const b = bab[belajar.bab], keliru = belajar.keliru.map(i => soal[i]).filter(Boolean), sisa = bab.length - belajar.paham.length - 1;
  return (
    <div className="mp-paham" data-tanya-paham={belajar.bab + 1} style={{ '--w': warnaTim(p.rupa.kode) }}>
      <header>
        <span className="muka"><Wajah p={p} muka={keliru.length ? 'mikir' : 'senang'}/></span>
        <div><p>{t('Putaran {n} selesai', { n: putaran })}</p><h2>{t('Sudah paham bab ini?')}</h2></div>
        <span className="skor" data-kosong={!belajar.jawab || undefined}>{belajar.jawab ? <><b>{belajar.benar}/{belajar.jawab}</b>{t('soal benar')}</> : t('Belum ada soal yang dijawab')}</span>
      </header>
      <div className="isi">
        <p className="bab"><IkonPetak nama="kitab"/><span><i>{t('Bab {n} dari {m}', { n: belajar.bab + 1, m: bab.length })}</i><b>{b.judul}</b></span></p>
        {keliru.length > 0 && <><h3>{t('Yang tadi belum tepat')}</h3><ul>{keliru.map((q, i) => <li key={i}><Teks>{q.questionTranslation || q.question}</Teks><b><Teks>{q.options[q.answer]}</Teks></b></li>)}</ul></>}
        <p className="nanti">{sisa > 0 ? t('Kalau sudah, bab berikutnya dibuka dan dibaca dulu.') : t('Ini bab terakhir. Sesudah ini soalnya campuran dari semua bab.')}</p>
      </div>
      <footer>
        <button type="button" className="mp-btn polos" data-paham="belum" onClick={() => onJawab(false)}>{t('Belum, baca lagi')}</button>
        <button type="button" className="mp-btn hijau" data-paham="sudah" onClick={() => onJawab(true)}>{t('Sudah paham')}</button>
      </footer>
    </div>
  );
};

// Isi kartu Talaqqi: satu butir dari bab yang sudah dibaca.
export const kartuBab = (s, bab) => {
  const b = s.belajar, buka = !b ? [] : b.bab == null ? bab : bab.filter((_, i) => i === b.bab || b.paham.includes(i));
  return buka.flatMap(x => [...x.istilah.map(q => ({ judul: q.term, isi: q.def })), ...x.bagian.flatMap(q => B.poinBagian(q).map(p => ({ judul: p.nama || q.judul, arab: p.ar || '', isi: [p.arti && `«${p.arti}»`, p.isi].filter(Boolean).join(' ') || q.judul })))]);
};
