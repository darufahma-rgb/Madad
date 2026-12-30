/* Ajakan ikut Piala Talqeeh Boardgame, tampil di halaman depan, halaman game, dan halaman Piala yang lama. Hilang sendiri sesudah
   finalnya lewat. `krem`: di halaman Piala lama, yang warnanya selalu terang. */
import React from 'react';
import { t, addDict } from './i18n.js';
import { PIALA, babakPiala } from './piala-config.js';

addDict('ms', {
  'Piala Talqeeh Boardgame': 'Piala Talqeeh Boardgame',
  'Main pakai materi jurusanmu, {a} sampai {b}. Juara tiap jurusan dapat {h}. Gratis.': 'Main dengan bahan jurusan anda, {a} hingga {b}. Juara setiap jurusan mendapat {h}. Percuma.',
  'Kualifikasinya sudah selesai. Finalnya {f}.': 'Kelayakannya sudah selesai. Finalnya {f}.',
  'Ikut Piala': 'Sertai Piala', 'Lihat Piala': 'Lihat Piala',
});
addDict('en', {
  'Piala Talqeeh Boardgame': 'Talqeeh Boardgame Cup',
  'Main pakai materi jurusanmu, {a} sampai {b}. Juara tiap jurusan dapat {h}. Gratis.': "Play with your own faculty's subjects, {a} to {b}. Each faculty's winner gets {h}. Free.",
  'Kualifikasinya sudah selesai. Finalnya {f}.': 'Qualification is over. The final is on {f}.',
  'Ikut Piala': 'Join the Cup', 'Lihat Piala': 'See the Cup',
});

export const AjakanPiala = ({ krem, className = '' }) => {
  const babak = babakPiala(Date.now()); if (babak === 'usai') return null; const buka = ['daftar', 'main'].includes(babak);
  return (
    <section className={`flex flex-col gap-4 rounded-2xl p-5 md:flex-row md:items-center md:justify-between md:gap-8 md:px-7 md:py-6 ${krem ? 'bg-[#0a2e22] text-[#ffffff]' : 'bg-emerald-400/10 text-ink'} ${className}`} data-ajakan-piala={babak}>
      <div><h2 className="font-display text-xl font-semibold leading-tight md:text-2xl">{t('Piala Talqeeh Boardgame')}</h2><p className="mt-1.5 max-w-xl text-[15px] leading-relaxed opacity-80">{buka ? t('Main pakai materi jurusanmu, {a} sampai {b}. Juara tiap jurusan dapat {h}. Gratis.', { a: PIALA.startLabel, b: PIALA.finalLabel, h: `Rp${PIALA.hadiah.toLocaleString('id-ID')}` }) : t('Kualifikasinya sudah selesai. Finalnya {f}.', { f: PIALA.finalLabel })}</p></div>
      <a href="#/piala" className="btn btn-gold shrink-0 justify-center px-7 py-3.5 text-base" data-ke-piala>{buka ? t('Ikut Piala') : t('Lihat Piala')}</a>
    </section>
  );
};
