/* Sampul Talqeeh Boardgame untuk web, disiapkan dengan scripts/aset-monopoli/sampul.py. Berkas ini sengaja kecil supaya halaman depan tidak
   ikut memuat permainannya. */
import React from 'react';
import { t, addDict } from './i18n.js';
import { VERSI } from './monopoli-lembar.js';
import { HARGA_MAIN, TAUTAN_COBA, rapat } from './bonus-harga.js';

// 'lebar', 'tegak' untuk HP, dan untuk halaman loading: 'muat', 'dadu', 'jalur', 'lampu'.
export const sampul = (bentuk) => `/assets/monopoli/sampul-${bentuk}.webp?v=${VERSI}`;
export const SampulGame = ({ malas, className = '' }) => (
  <picture><source media="(max-width: 640px)" srcSet={sampul('tegak')} width="1122" height="1402"/><img src={sampul('lebar')} alt="Talqeeh Boardgame" width="1672" height="941" {...(malas ? { loading: 'lazy' } : { fetchpriority: 'high' })} className={`h-auto w-full rounded-2xl ${className}`}/></picture>
);

addDict('ms', {
  'Baru': 'Baharu',
  'Main Talqeeh Boardgame 1 ronde, gratis': 'Main Talqeeh Boardgame 1 pusingan, percuma',
  "Muraja'ah sambil main papan": "Muraja'ah sambil main papan",
  'Main 1 ronde, gratis': 'Main 1 pusingan, percuma',
  'Buka lobi game': 'Buka lobi permainan',
  'Papan permainan Talqeeh Boardgame di Kairo': 'Papan permainan Talqeeh Boardgame di Kaherah',
  'Soalnya dari pelajaranmu': 'Soalannya daripada pelajaran anda',
  'Pakai soal bawaan, Sambung Ayat juz 1 dan 30, atau PDF muqarrarmu sendiri.': 'Guna soalan sedia ada, Sambung Ayat juz 1 dan 30, atau PDF muqarrar anda sendiri.',
  'Kairo yang kamu kenal': 'Kaherah yang anda kenal',
  "Dari Darrasah sampai Jami' Al-Azhar, lengkap dengan kejadian khas Masisir.": "Dari Darrasah hingga Jami' Al-Azhar, lengkap dengan kejadian khas pelajar di Mesir.",
  'Main sendiri atau bareng': 'Main sendiri atau bersama',
  'Lawan komputer, atau bikin ruang dan ajak teman sampai 4 orang.': 'Lawan komputer, atau buat bilik dan ajak rakan sehingga 4 orang.',
  'Selesai 1 ronde, Paket Imtihan jadi {price} selama 24 jam.': 'Selesai 1 pusingan, Paket Imtihan jadi {price} selama 24 jam.',
});
addDict('en', {
  'Baru': 'New',
  'Main Talqeeh Boardgame 1 ronde, gratis': 'Play 1 round of Talqeeh Boardgame, free',
  "Muraja'ah sambil main papan": 'Revise while you play',
  'Main 1 ronde, gratis': 'Play 1 round, free',
  'Buka lobi game': 'Open the game lobby',
  'Papan permainan Talqeeh Boardgame di Kairo': 'The Talqeeh Boardgame board in Cairo',
  'Soalnya dari pelajaranmu': 'Questions from your own studies',
  'Pakai soal bawaan, Sambung Ayat juz 1 dan 30, atau PDF muqarrarmu sendiri.': 'Use the built-in questions, Continue the Ayah (juz 1 and 30), or your own muqarrar PDF.',
  'Kairo yang kamu kenal': 'The Cairo you know',
  "Dari Darrasah sampai Jami' Al-Azhar, lengkap dengan kejadian khas Masisir.": "From Darrasah to Al-Azhar Mosque, with the everyday events of student life in Egypt.",
  'Main sendiri atau bareng': 'Play solo or together',
  'Lawan komputer, atau bikin ruang dan ajak teman sampai 4 orang.': 'Face the computer, or open a room for up to 4 friends.',
  'Selesai 1 ronde, Paket Imtihan jadi {price} selama 24 jam.': 'Finish 1 round and Paket Imtihan is {price} for 24 hours.',
});

// Bagian game di halaman depan, tepat di bawah pembuka. Tombol utamanya langsung ke ronde coba (monopoli-coba.jsx).
export const BannerGame = () => {
  const buka = useBonusOpen(), flash = useFlashPromo();
  const poin = [
    [t('Soalnya dari pelajaranmu'), t('Pakai soal bawaan, Sambung Ayat juz 1 dan 30, atau PDF muqarrarmu sendiri.')],
    [t('Kairo yang kamu kenal'), t("Dari Darrasah sampai Jami' Al-Azhar, lengkap dengan kejadian khas Masisir.")],
    [t('Main sendiri atau bareng'), t('Lawan komputer, atau bikin ruang dan ajak teman sampai 4 orang.')],
  ];
  return (
    <section id="boardgame" className="pb-14 md:pb-20 scroll-mt-20" data-bagian-game><div className="container-x"><div className="mx-auto max-w-[1080px]">
      <h2 className="text-center font-display text-3xl md:text-5xl font-semibold leading-[1.1] text-ink">{t("Muraja'ah sambil main papan")}</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-[15px] md:text-lg leading-relaxed text-ink-muted">{t('Baca ringkasan materimu, lempar dadu, dan jawab soal imtihan sambil keliling Kairo. Soal bawaannya gratis, tanpa daftar.')}</p>
      <a href={`#${TAUTAN_COBA}`} data-banner-game aria-label={t('Main 1 ronde, gratis')} className="group mt-7 block overflow-hidden rounded-2xl"><SampulGame malas className="transition-transform duration-500 group-hover:scale-[1.015] motion-reduce:transition-none"/></a>
      <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <a href={`#${TAUTAN_COBA}`} className="btn btn-gold w-full justify-center px-7 py-3.5 text-base sm:w-auto" data-main-coba>{t('Main 1 ronde, gratis')}</a>
        <a href="#/battle" className="btn btn-ghost w-full justify-center px-6 py-3.5 text-base sm:w-auto">{t('Buka lobi game')}</a>
      </div>
      {buka.game && !flash && !window.readAffiliateRef?.() && <p className="mt-3 text-center text-sm text-ink" data-hadiah-game>{t('Selesai 1 ronde, Paket Imtihan jadi {price} selama 24 jam.', { price: rapat(formatRupiah(HARGA_MAIN)) })}</p>}
      <div className="mt-9 grid items-center gap-6 md:grid-cols-[1.25fr_1fr] md:gap-10">
        <img src="/assets/papan-boardgame.webp" alt={t('Papan permainan Talqeeh Boardgame di Kairo')} width="1366" height="768" loading="lazy" className="h-auto w-full rounded-2xl"/>
        <dl className="space-y-5">{poin.map(([a, b]) => <div key={a}><dt className="text-lg font-semibold text-ink">{a}</dt><dd className="mt-1 text-[15px] leading-relaxed text-ink-muted">{b}</dd></div>)}</dl>
      </div>
    </div></div></section>
  );
};
