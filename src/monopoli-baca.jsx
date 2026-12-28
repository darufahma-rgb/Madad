/* Layar belajar Talqeeh Boardgame: membaca satu bab ringkasannya sebelum main, dan ditanya sudah paham atau belum tiap ganti putaran.
   Aturan babnya di monopoli-bab.js. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import { IkonPetak, Wajah } from './monopoli-art.jsx';
import { Teks } from './monopoli-soal.jsx';
import { warnaTim } from './kompetisi-art.jsx';

const ARAB = /[\u0600-\u06FF]/;
// "Sababiyyah: yang disebut sebabnya…" → istilahnya ditebalkan.
const Butir = ({ teks }) => {
  const m = teks.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').match(/^([^:.\u0600-\u06FF]{3,34}):\s+([\s\S]+)$/);
  return <li>{m ? <><b>{m[1]}. </b><Teks>{m[2].replace(/^./, c => c.toUpperCase())}</Teks></> : <Teks>{teks.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '')}</Teks>}</li>;
};
const baris = (isi) => String(isi).split(/\n+/).map(x => x.trim()).filter(Boolean);

/* `n`: bab yang dibaca. `paham`: bab yang sudah dipahami. `bebas`: dibuka dari menu untuk dibaca lagi, jadi bab lain yang sudah terbuka
   boleh dipilih. Tombolnya baru bisa ditekan sesudah bacaannya digeser sampai akhir. */
export const HalamanBaca = ({ judul, bab, n, paham = [], ulang, bebas, tombol, onSelesai, onKeluar }) => {
  const [lihat, setLihat] = useState(n), [maju, setMaju] = useState(0), kertas = useRef(null), b = bab[lihat], terbuka = (i) => i === n || paham.includes(i);
  const ukur = () => { const e = kertas.current; if (!e) return; const sisa = e.scrollHeight - e.clientHeight; setMaju(a => Math.max(a, sisa < 12 ? 1 : Math.min(1, (e.scrollTop + 10) / sisa))); };
  useEffect(() => { kertas.current?.scrollTo(0, 0); setMaju(0); ukur(); const ro = new ResizeObserver(ukur); ro.observe(kertas.current); return () => ro.disconnect(); }, [lihat]);
  const habis = bebas || maju >= 1;
  return (
    <div className="mp-baca" role="dialog" aria-modal="true" aria-label={t('Baca dulu: {judul}', { judul: b.judul })} data-baca-bab={lihat + 1}>
      <aside>
        <p className="materi">{judul}</p>
        <ol>{bab.map((x, i) => { const sudah = paham.includes(i), kini = i === lihat, isi = <><i>{sudah ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg> : i + 1}</i><b>{x.judul}</b>{sudah && <span className="sr-only">{t('Sudah paham')}</span>}</>;
          return <li key={i} data-kini={kini || undefined} data-sudah={sudah || undefined} data-tutup={!terbuka(i) || undefined}>{bebas && terbuka(i) && !kini ? <button type="button" onClick={() => setLihat(i)}>{isi}</button> : <span>{isi}</span>}</li>; })}</ol>
        <button type="button" className="mp-btn polos kecil" data-tutup-baca onClick={onKeluar}>{bebas ? t('Tutup') : t('Nanti saja')}</button>
      </aside>
      <main>
        <span className="maju" aria-hidden="true"><i style={{ transform: `scaleX(${maju})` }}/></span>
        <article ref={kertas} tabIndex={0} onScroll={ukur} key={lihat}>
          <header><p>{ulang ? t('Pelan-pelan, baca sekali lagi') : t('Bab {n} dari {m}', { n: lihat + 1, m: bab.length })}</p><h2>{b.judul}</h2></header>
          {b.bagian.map((x, i) => <section key={i}>
            {i > 0 && <h3>{x.judul}</h3>}
            {x.arab && ARAB.test(x.arab) && <p className="arab font-arabic" lang="ar" dir="rtl">{x.arab}</p>}
            <ul>{baris(x.isi).map((y, k) => <Butir key={k} teks={y}/>)}</ul>
          </section>)}
          {b.istilah.length > 0 && <section className="istilah"><h3>{t('Istilah penting')}</h3><dl>{b.istilah.map((x, i) => <div key={i}><dt><Teks>{x.term}</Teks></dt><dd><Teks>{x.def}</Teks></dd></div>)}</dl></section>}
        </article>
        <footer>
          <p>{bebas ? t('Kamu bisa membaca lagi bab yang sudah terbuka.') : habis ? t('Soalnya nanti dari bab ini.') : t('Geser sampai akhir dulu, ya.')}</p>
          <button type="button" className="mp-btn hijau" data-selesai-baca disabled={!habis} onClick={onSelesai}>{tombol || t('Lanjut main')}</button>
        </footer>
      </main>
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
  return buka.flatMap(x => [...x.istilah.map(q => ({ judul: q.term, isi: q.def })), ...x.bagian.flatMap(q => baris(q.isi).map(isi => ({ judul: q.judul, isi })))]);
};
