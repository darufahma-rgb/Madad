/* Layar tunggu selama materi disusun jadi ringkasan dan soal: persennya, tahap yang sedang dikerjakan, dan sisa waktunya.
   Hitungannya di susun-maju.js. */
import React, { useEffect } from 'react';
import { t } from './i18n.js';
import { Logo } from './monopoli-art.jsx';
import { KIRA, sisaDetik, tahapKe } from './susun-maju.js';

const sisa = (p) => {
  const n = sisaDetik(p.awal, p.soal || 0, p.saat);
  if (p.tahap === 'usai') return t('Selesai!');
  if (n == null) return p.tahap === 'ai' && !p.ringkasan ? t('AI sedang membaca materimu. Biasanya 1–2 menit.') : t('Biasanya 1–2 menit.');
  return n < 5 ? t('Sedikit lagi.') : n < 55 ? t('Kira-kira {n} detik lagi.', { n: Math.ceil(n / 5) * 5 }) : t('Kira-kira {n} menit lagi.', { n: Math.max(1, Math.round(n / 60)) });
};

export const Proses = ({ p }) => {
  const ke = tahapKe(p), persen = Math.round(p.persen * 100);
  // Layar HP yang mati memutus sambungannya, jadi dijaga tetap menyala selama menunggu.
  useEffect(() => { let k, usai = false; navigator.wakeLock?.request('screen').then(x => { if (usai) x.release(); else k = x; }).catch(() => {}); return () => { usai = true; k?.release().catch(() => {}); }; }, []);
  const tahap = [
    [t('Baca materi'), p.tahap === 'baca' && p.total ? t('{n} dari {m} halaman', { n: p.n, m: p.total }) : p.tahap === 'scan' && p.total ? t('Halaman scan {n} dari {m}', { n: p.n, m: p.total }) : ''],
    [t('Tulis ringkasan'), p.ringkasan ? t('Bab {n} dari sekitar {m}', { n: p.ringkasan, m: Math.max(KIRA.bab, p.ringkasan) }) : ''],
    [t('Susun soal'), p.soal ? t('Soal {n} dari sekitar {m}', { n: p.soal, m: Math.max(KIRA.soal, p.soal) }) : ''],
  ];
  return (
    <div className="mp-proses" data-proses={persen} data-tahap={ke}>
      <div className="kepala"><Logo gelap/><div><h2 className="mp-h">{t('Materimu sedang dibaca')}</h2><p dir="auto">{p.judul}</p></div><b aria-hidden="true">{persen}%</b></div>
      <div className="batang" role="progressbar" aria-label={t('Materimu sedang dibaca')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={persen}><i style={{ width: `${persen}%` }}/></div>
      <ol>{tahap.map(([nama, ket], i) => <li key={nama} data-keadaan={i < ke ? 'selesai' : i === ke ? 'jalan' : 'nanti'}><i aria-hidden="true">{i < ke ? <svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg> : i + 1}</i><span><b>{nama}</b><small>{i < ke ? t('Selesai') : i > ke ? t('Menunggu') : ket || t('Sedang dikerjakan')}</small></span></li>)}</ol>
      <p className="sisa">{sisa(p)} {t('Jangan tutup halaman ini dulu, ya.')}</p>
    </div>
  );
};
