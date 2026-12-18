/* Lencana tim Dauri Talqeeh: satu gambar berisi 16 lencana 3D (public/assets/dauri/lencana.webp, 4 x 4), urut seperti
   KEKELUARGAAN; yang ke-16 netral. Menambah atau menukar urutan kekeluargaan berarti gambarnya harus dibuat ulang.
   Warna lencana pilihan Talqeeh, bukan warna resmi kekeluargaan. */
import React from 'react';
import { KEKELUARGAAN } from './kompetisi-config.js';

export const MALAM = '#060819';

export const Lencana = ({ kode, className = '' }) => {
  const i = KEKELUARGAAN.findIndex(k => k.kode === kode);
  const n = i < 0 || i > 14 ? 15 : i;
  return (
    <span aria-hidden className={`dauri-lencana block aspect-square bg-no-repeat ${className}`} data-lencana={n}
      style={{ backgroundImage: 'url(/assets/dauri/lencana.webp)', backgroundSize: '400% 400%', backgroundPosition: `${(n % 4) * 100 / 3}% ${Math.floor(n / 4) * 100 / 3}%` }}/>
  );
};
