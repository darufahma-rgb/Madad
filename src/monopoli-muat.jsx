/* Halaman loading Talqeeh Boardgame, sebelum masuk lobi. Batangnya mengikuti file yang benar-benar sudah dimuat. Internet yang lambat tidak
   membuatnya macet: sesudah 9 detik ada tombol masuk, dan sesudah 30 detik masuk sendiri. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { muatSemua } from './monopoli-muat.js';
import { sampul } from './sampul-game.jsx';

export const TIP = () => [t('Kuasai satu sisi papan untuk langsung menang.'), t('Tiap {n} jawaban benar, kekuatan karaktermu aktif sendiri.', { n: M.DAYA_PENUH }), t('Rumah 3 lantai yang disinggahi lagi bisa jadi markaz.'), t('Jawab benar di rumah lawan, biaya mampirnya tinggal separuh.'), t('Soal yang salah akan muncul lagi, jadi baca pembahasannya.')];

export const Muat = ({ tugas, onSiap }) => {
  const [n, setN] = useState(0), [lama, setLama] = useState(false), [ke, setKe] = useState(() => Math.floor(Math.random() * 5)), siap = useRef(onSiap), tip = TIP(), persen = Math.round(n * 100); siap.current = onSiap;
  useEffect(() => {
    let usai = false; const awal = performance.now(), masuk = () => { if (!usai) { usai = true; siap.current(); } };
    muatSemua(tugas, (x) => { if (!usai) setN(x); }).then(() => setTimeout(masuk, Math.max(350, 1200 - performance.now() + awal)));
    const a = setTimeout(() => setLama(true), 9000), b = setTimeout(masuk, 30000), c = setInterval(() => setKe(x => x + 1), 4200);
    return () => { usai = true; clearTimeout(a); clearTimeout(b); clearInterval(c); };
  }, []);
  return (
    <div className="mp-muat" data-muat={persen}>
      <img className="sampul" src={sampul('muat')} alt="Talqeeh Boardgame" width="1600" height="900"/>
      <div className="bawah">
        <p className="tip" key={ke}>{tip[ke % tip.length]}</p>
        <div className="batang" role="progressbar" aria-label={t('Memuat permainan')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={persen}><i style={{ width: `${persen}%` }}/>
          <span className="dadu" style={{ left: `${persen}%`, transform: `translateX(-50%) rotate(${persen * 7.2}deg)` }} aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#fffdf2" stroke="#06231a" strokeWidth="2"/><g fill="#06231a"><circle cx="7.500" cy="7.500" r="1.900"/><circle cx="16.500" cy="16.500" r="1.900"/><circle cx="16.500" cy="7.500" r="1.900"/><circle cx="7.500" cy="16.500" r="1.900"/></g><circle cx="12" cy="12" r="2.200" fill="#e2483a"/></svg></span></div>
        <p className="persen">{lama && persen < 100 ? <button type="button" className="mp-btn kecil" data-lewati-muat onClick={() => siap.current()}>{t('Masuk sekarang')}</button> : <>{t('Memuat permainan')} <b>{persen}%</b></>}</p>
      </div>
    </div>
  );
};
