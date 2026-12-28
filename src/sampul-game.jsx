/* Sampul Talqeeh Boardgame untuk web, disiapkan dengan scripts/aset-monopoli/sampul.py. Berkas ini sengaja kecil supaya halaman depan tidak
   ikut memuat permainannya. */
import React from 'react';
import { t } from './i18n.js';
import { VERSI } from './monopoli-lembar.js';

// 'lebar', 'tegak' untuk HP, dan untuk halaman loading: 'muat', 'dadu', 'jalur', 'lampu'.
export const sampul = (bentuk) => `/assets/monopoli/sampul-${bentuk}.webp?v=${VERSI}`;
export const SampulGame = ({ malas, className = '' }) => (
  <picture><source media="(max-width: 640px)" srcSet={sampul('tegak')} width="1122" height="1402"/><img src={sampul('lebar')} alt="Talqeeh Boardgame" width="1672" height="941" {...(malas ? { loading: 'lazy' } : { fetchpriority: 'high' })} className={`h-auto w-full rounded-2xl ${className}`}/></picture>
);
// Di halaman depan: sampulnya sendiri yang diketuk.
export const BannerGame = () => (
  <section className="pb-14 md:pb-20"><div className="container-x">
    <a href="#/battle" data-banner-game aria-label={t('Main Talqeeh Boardgame')} className="group mx-auto block max-w-[1080px] overflow-hidden rounded-2xl"><SampulGame malas className="transition-transform duration-500 group-hover:scale-[1.015] motion-reduce:transition-none"/></a>
    <div className="mx-auto mt-4 flex max-w-[1080px] flex-wrap items-center justify-between gap-3"><p className="min-w-0 max-w-xl text-[15px] leading-relaxed text-ink-muted">{t('Baca ringkasan materimu, lempar dadu, dan jawab soal imtihan sambil keliling Kairo. Soal bawaannya gratis, tanpa daftar.')}</p><a href="#/battle" className="btn btn-gold px-6 py-3">{t('Main sekarang')}</a></div>
  </div></section>
);
