/* Halaman loading Talqeeh Boardgame, sebelum masuk lobi. Batangnya mengikuti file yang benar-benar sudah dimuat. Internet yang lambat tidak
   membuatnya macet: sesudah 9 detik ada tombol masuk, dan sesudah 30 detik masuk sendiri.
   Gambarnya berlapis: dadunya bergoyang, cahaya menyusuri jalurnya, dan lampunya berkedip. Yang dianimasikan hanya transform dan opacity,
   jadi tetap mulus selagi browsernya sibuk membuka file 3D. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { muatSemua } from './monopoli-muat.js';
import { sampul } from './sampul-game.jsx';

export const TIP = () => [t("Kena tahan di Syu'un? Jawab soal, bayar, atau lempar dadu kembar."), t('Barang andalan terpakai sendiri, jadi pilih yang cocok sama caramu main.'), t('Kuasai satu sisi papan untuk langsung menang.'), t('Punya tempat di kelima warna? Langsung menang.'), t('Dua tempat sewarna membuka efek khusus warna itu.'), t('Tiap {n} jawaban benar, kekuatan karaktermu aktif sendiri.', { n: M.DAYA_PENUH }), t('Rumah 3 lantai yang disinggahi lagi bisa jadi markaz.'), t('Jawab benar di rumah lawan, biaya mampirnya tinggal separuh.'), t('Soal yang salah akan muncul lagi, jadi baca pembahasannya.')];

export const LAPIS_MUAT = ['muat', 'dadu', 'jalur', 'lampu'];
// Letak dalam persen gambarnya, ukuran, dan jedanya.
const BINTANG = [[47.6, 4.6, 15, 0], [54.5, 15, 10, 1.1], [64.6, 5.5, 12, 0.5], [45.6, 14.5, 9, 1.9], [35.5, 1.6, 9, 2.5], [79.8, 6.5, 9, 1.5]];
const PERCIK = [[27, 88, 6, 0], [36, 80, 5, 1.2], [45, 90, 7, 2.1], [50, 70, 5, 0.6], [70, 74, 6, 1.7], [74, 62, 5, 0.3], [80, 66, 6, 2.6], [87, 70, 5, 1], [62, 92, 6, 3], [31, 94, 5, 2.4]];

// `onSiap(paksa)`: `paksa` kalau tidak menunggu sampai selesai. `pudar`: lobinya sudah tampil di baliknya, jadi halaman ini menghilang.
// Seratus persen baru ditulis saat itu; sisanya untuk menyiapkan panggung lobinya.
export const Muat = ({ tugas, onSiap, pudar }) => {
  const [n, setN] = useState(0), [lama, setLama] = useState(false), [ke, setKe] = useState(() => Math.floor(Math.random() * 5)), siap = useRef(onSiap), tip = TIP(), persen = pudar ? 100 : Math.round(n * 94); siap.current = onSiap;
  useEffect(() => {
    let usai = false; const awal = performance.now(), masuk = (paksa) => { if (!usai) { usai = true; siap.current(paksa === true); } };
    muatSemua(tugas, (x) => { if (!usai) setN(x); }).then(() => setTimeout(masuk, Math.max(350, 1200 - performance.now() + awal)));
    const a = setTimeout(() => setLama(true), 9000), b = setTimeout(() => masuk(true), 30000), c = setInterval(() => setKe(x => x + 1), 4200);
    return () => { usai = true; clearTimeout(a); clearTimeout(b); clearInterval(c); };
  }, []);
  return (
    <div className="mp-muat" data-muat={persen} data-pudar={pudar || undefined}>
      <div className="adegan">
        <img className="sampul" src={sampul('muat')} alt="Talqeeh Boardgame" width="1672" height="941"/>
        <div aria-hidden="true">
          <img className="lampu" src={sampul('lampu')} alt=""/>
          <span className="jalur" style={{ '--topeng': `url(${sampul('jalur')})` }}><i/></span>
          {BINTANG.map(([x, y, u, j]) => <svg key={x} className="kelip" viewBox="0 0 24 24" style={{ left: `${x}%`, top: `${y}%`, width: u, animationDelay: `${j}s` }}><path d="M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z" fill="#fff6d2"/></svg>)}
          <img className="goyang" src={sampul('dadu')} alt=""/>
          {PERCIK.map(([x, y, u, j]) => <i key={x} className="percik" style={{ left: `${x}%`, top: `${y}%`, width: u, height: u, animationDelay: `${j}s` }}/>)}
        </div>
      </div>
      <div className="bawah">
        <div className="baris"><p className="tip" key={ke}>{tip[ke % tip.length]}</p>
          <p className="persen">{lama && persen < 100 ? <button type="button" className="mp-btn kecil" data-lewati-muat onClick={() => siap.current(true)}>{t('Masuk sekarang')}</button> : <b aria-hidden="true">{persen}%</b>}</p></div>
        <div className="batang" role="progressbar" aria-label={t('Memuat permainan')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={persen}><i style={{ width: `${persen}%` }}/>
          <span className="dadu" style={{ left: `${persen}%`, transform: `translateX(-50%) rotate(${persen * 7.2}deg)` }} aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#fffdf2" stroke="#06231a" strokeWidth="2"/><g fill="#06231a"><circle cx="7.500" cy="7.500" r="1.900"/><circle cx="16.500" cy="16.500" r="1.900"/><circle cx="16.500" cy="7.500" r="1.900"/><circle cx="7.500" cy="16.500" r="1.900"/></g><circle cx="12" cy="12" r="2.200" fill="#e2483a"/></svg></span></div>
      </div>
    </div>
  );
};
