import React from 'react';
import { nomorSoal, bobotSoal } from '../kertas-ujian.js';

/* Lembar soal & lembar jawaban tahriri bergaya kertas ujian (latihan per soal dan simulasi). Gaya: .ku-* di index.css.
   Kepalanya sengaja tertulis "latihan", tanpa nama atau lambang universitas, supaya tidak dikira soal resmi. */
export const KertasUjian = ({ maddah, kiri, perintah, children, className = '', ...rest }) => (
  <section className={`ku-kertas ${className}`} {...rest}>
    <header className="ku-kepala" dir="rtl" lang="ar">
      <div className="ku-judul">تدريب على الامتحان التحريري</div>
      <div className="ku-data">
        <span className="ku-maddah">المادة: <bdi>{maddah}</bdi></span>
        {kiri && <span className="ku-kiri">{kiri}</span>}
      </div>
    </header>
    {perintah && <p className="ku-perintah" dir="rtl" lang="ar">{perintah}</p>}
    {children}
  </section>
);

export const SoalKertas = ({ i, soal, arti, tanda }) => (
  <div className="ku-soal">
    <div className="ku-nomor" dir="rtl" lang="ar"><b>{nomorSoal(i)}:</b>{bobotSoal(soal) && <span>{bobotSoal(soal)}</span>}{tanda}</div>
    <div className="ku-teks" dir="rtl" lang="ar">{soal.soal_ar}</div>
    {arti && <div className="ku-arti" dir="auto">{arti}</div>}
  </div>
);

// Lembar terpisah di bawah soal: tombol foto jawaban berada di antara keduanya supaya terlihat sebelum mulai mengetik.
export const LembarJawaban = ({ children }) => (
  <section className="ku-kertas ku-lembar-jawab">
    <div className="ku-jawab" dir="rtl" lang="ar">الإجابة:</div>
    {children}
  </section>
);
