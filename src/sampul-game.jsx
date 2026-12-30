/* Sampul Talqeeh Boardgame untuk web, disiapkan dengan scripts/aset-monopoli/sampul.py. Berkas ini sengaja kecil supaya halaman depan tidak
   ikut memuat permainannya. */
import React, { useEffect, useRef, useState } from 'react';
import { t, addDict } from './i18n.js';
import { VERSI } from './monopoli-lembar.js';
import { AjakanPiala } from './piala-ajakan.jsx';
import { HARGA_MAIN, TAUTAN_COBA, rapat } from './bonus-harga.js';

// 'lebar', 'tegak' untuk HP, dan untuk halaman loading: 'muat', 'dadu', 'jalur', 'lampu'.
export const sampul = (bentuk) => `/assets/monopoli/sampul-${bentuk}.webp?v=${VERSI}`;
export const SampulGame = ({ malas, className = '' }) => (
  <picture><source media="(max-width: 640px)" srcSet={sampul('tegak')} width="1122" height="1402"/><img src={sampul('lebar')} alt="Talqeeh Boardgame" width="1672" height="941" {...(malas ? { loading: 'lazy' } : { fetchpriority: 'high' })} className={`h-auto w-full rounded-2xl ${className}`}/></picture>
);

/* Cuplikan permainan asli (lempar dadu, jalan, beli rumah, jawab soal), tanpa suara. Baru diunduh saat hampir terlihat, dan
   berhenti sendiri saat lewat dari layar. Yang memilih hemat data atau sedikit gerak memutarnya sendiri. */
const CUPLIKAN = '/assets/monopoli/cuplikan';
const CuplikanMain = () => {
  const ref = useRef(null), mau = useRef(true), [jalan, setJalan] = useState(false);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    mau.current = !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData);
    const mata = new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (mau.current) v.play().catch(() => {}); }, { threshold: 0.25 });
    mata.observe(v); return () => mata.disconnect();
  }, []);
  const saklar = () => { const v = ref.current; mau.current = v.paused; if (v.paused) v.play().catch(() => {}); else v.pause(); };
  return (
    <div className="relative overflow-hidden rounded-2xl" data-cuplikan-game>
      <video ref={ref} src={`${CUPLIKAN}.mp4?v=1`} poster={`${CUPLIKAN}.webp?v=1`} width="960" height="540" muted loop playsInline preload="none" disablePictureInPicture
        aria-label={t('Cuplikan permainan: lempar dadu, jalan ke Sungai Nil, beli rumah, lalu jawab soalnya')} onPlay={() => setJalan(true)} onPause={() => setJalan(false)} className="block h-auto w-full"/>
      <button type="button" onClick={saklar} aria-label={jalan ? t('Jeda cuplikan') : t('Putar cuplikan')} className="group absolute inset-0 grid h-full w-full place-items-center rounded-2xl text-white">
        <span className={`grid h-14 w-14 place-items-center rounded-full transition-opacity duration-200 ${jalan ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' : ''}`} style={{ background: 'rgba(6,40,26,0.78)' }}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">{jalan ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/> : <path d="M8 5v14l11-7z"/>}</svg>
        </span>
      </button>
    </div>
  );
};

addDict('ms', {
  'Baru': 'Baharu',
  'Main Talqeeh Boardgame 1 ronde, gratis': 'Main Talqeeh Boardgame 1 pusingan, percuma',
  "Muraja'ah sambil main papan": "Muraja'ah sambil main papan",
  'Main 1 ronde, gratis': 'Main 1 pusingan, percuma',
  'Buka lobi game': 'Buka lobi permainan',
  'Cuplikan permainan: lempar dadu, jalan ke Sungai Nil, beli rumah, lalu jawab soalnya': 'Petikan permainan: baling dadu, pergi ke Sungai Nil, beli rumah, kemudian jawab soalannya',
  'Jeda cuplikan': 'Jeda petikan',
  'Putar cuplikan': 'Mainkan petikan',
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
  'Cuplikan permainan: lempar dadu, jalan ke Sungai Nil, beli rumah, lalu jawab soalnya': 'Gameplay clip: roll the dice, walk to the Nile, buy a house, then answer the question',
  'Jeda cuplikan': 'Pause clip',
  'Putar cuplikan': 'Play clip',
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
      <div className="mt-7 grid items-center gap-6 md:mt-9 md:grid-cols-[1.45fr_1fr] md:gap-10">
        <CuplikanMain/>
        <div className="flex flex-col gap-7">
          <dl className="order-2 space-y-4 md:order-1">{poin.map(([a, b]) => <div key={a}><dt className="text-lg font-semibold text-ink">{a}</dt><dd className="mt-1 text-[15px] leading-relaxed text-ink-muted">{b}</dd></div>)}</dl>
          <div className="order-1 md:order-2">
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
              <a href={`#${TAUTAN_COBA}`} className="btn btn-gold justify-center px-6 py-3.5 text-base sm:flex-1 md:flex-none lg:flex-1 whitespace-nowrap" data-main-coba>{t('Main 1 ronde, gratis')}</a>
              <a href="#/battle" className="btn btn-ghost justify-center px-5 py-3.5 text-base whitespace-nowrap">{t('Buka lobi game')}</a>
            </div>
            {buka.game && !flash && !window.readAffiliateRef?.() && <p className="mt-3 text-sm text-ink" data-hadiah-game>{t('Selesai 1 ronde, Paket Imtihan jadi {price} selama 24 jam.', { price: rapat(formatRupiah(HARGA_MAIN)) })}</p>}
          </div>
        </div>
      </div>
      <AjakanPiala className="mt-8 md:mt-10"/>
    </div></div></section>
  );
};
