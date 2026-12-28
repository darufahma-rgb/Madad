/* Gambar sepuluh liontin Talqeeh Boardgame: bandul emas di ujung rantai, bergaris tepi seperti benda lain di gamenya. Bentuknya dibuat
   berbeda semua supaya masih terbaca di ukuran 24px. Dipakai lewat IkonPetak dengan nama "liontin-<kode>". */
import React from 'react';

const G = '#06231a', EMAS = '#ffc531', TERANG = '#ffe692', TUA = '#d98f12';
const Rantai = () => (
  <>
    <path d="M10 3c1 8 6 12 14 13M38 3c-1 8-6 12-14 13" fill="none" stroke={G} strokeWidth="5"/><path d="M10 3c1 8 6 12 14 13M38 3c-1 8-6 12-14 13" fill="none" stroke={EMAS} strokeWidth="2.200" strokeDasharray="3 1.800"/>
    <circle cx="24" cy="16.500" r="3.200" fill={TERANG} stroke={G} strokeWidth="2.200"/>
  </>
);
const buat = (isi) => () => <svg viewBox="3 3 42 44" strokeLinejoin="round" strokeLinecap="round"><Rantai/>{isi}</svg>;
const garis = { stroke: G, strokeWidth: 2.4 };
const BINTANG = 'M24 18.500l3.700 4.700 5.900-.8-.8 5.900 4.700 3.700-4.700 3.700.8 5.900-5.900-.8-3.700 4.700-3.700-4.700-5.900.8.8-5.900-4.700-3.700 4.700-3.700-.8-5.900 5.900.8z';

export const LUKISAN_LIONTIN = Object.fromEntries(Object.entries({
  sabit: <><path d="M29 20.500a12.500 12.500 0 1 0 6.500 17A10.500 10.500 0 0 1 29 20.500z" fill={EMAS} {...garis}/><path d="M15.500 29a9.500 9.500 0 0 1 6-6.500" fill="none" stroke={TERANG} strokeWidth="2.400"/><circle cx="32.500" cy="28.500" r="3.600" fill="#2fc98a" {...garis} strokeWidth="2"/></>,
  pena: <><path d="M24 45.500l-8-14.500 3.500-11.500h9L32 31z" fill={EMAS} {...garis}/><path d="M20.500 22.500l-2.500 8.500 3 5.500" fill="none" stroke={TERANG} strokeWidth="2.200"/><path d="M24 44v-11" fill="none" stroke={G} strokeWidth="2"/><circle cx="24" cy="31" r="2.800" fill="#0f8a5f" {...garis} strokeWidth="2"/></>,
  nil: <><path d="M24 18.500c6.500 8 10.500 12.500 10.500 17.500a10.500 10.500 0 0 1-21 0c0-5 4-9.500 10.500-17.500z" fill={EMAS} {...garis}/><path d="M24 24.500c4 5 6 8 6 11.200a6 6 0 0 1-12 0c0-3.200 2-6.200 6-11.200z" fill="#2f9fe0" stroke={G} strokeWidth="2"/><path d="M21 36.500a3.200 3.200 0 0 0 2.500 2.800" fill="none" stroke="#d6f1ff" strokeWidth="2"/></>,
  bintang: <><path d={BINTANG} fill={EMAS} {...garis}/><circle cx="24" cy="32" r="4.600" fill="#0f8a5f" stroke={G} strokeWidth="2"/><circle cx="22.700" cy="30.600" r="1.200" fill="#c9f7de"/></>,
  kembar: <><path d="M24 19l-8 9M24 19l8 9" fill="none" stroke={G} strokeWidth="4.400"/><path d="M24 19l-8 9M24 19l8 9" fill="none" stroke={EMAS} strokeWidth="1.700"/>
    <circle cx="14.500" cy="34.500" r="8" fill="#e2574c" {...garis}/><circle cx="33.500" cy="34.500" r="8" fill="#2fc98a" {...garis}/><path d="M9.800 33a5.200 5.200 0 0 1 3.200-3.400M28.800 33a5.200 5.200 0 0 1 3.200-3.400" fill="none" stroke="#fff" strokeWidth="2.200"/></>,
  payung: <><path d="M24 30v11a3.600 3.600 0 0 0 7 1" fill="none" stroke={G} strokeWidth="5"/><path d="M24 30v11a3.600 3.600 0 0 0 7 1" fill="none" stroke={TERANG} strokeWidth="1.900"/><path d="M8.500 33a15.500 13.500 0 0 1 31 0c-2.500-2.300-5.200-2.300-7.700 0-2.500-2.300-5.300-2.300-7.800 0-2.500-2.300-5.300-2.300-7.800 0-2.500-2.300-5.200-2.300-7.700 0z" fill={EMAS} {...garis}/><path d="M13.500 27a12 12 0 0 1 6-4.500" fill="none" stroke={TERANG} strokeWidth="2.400"/></>,
  gerbang: <><path d="M12 44.500V31c0-6.500 5-9.500 12-12.500 7 3 12 6 12 12.500v13.500z" fill={EMAS} {...garis}/><path d="M18 44.500V33c0-3.500 2.500-5.300 6-7 3.500 1.700 6 3.500 6 7v11.500z" fill="#0f8a5f" stroke={G} strokeWidth="2.200"/><path d="M24 27v17" stroke={G} strokeWidth="1.800"/><path d="M15.500 41v-9.500c0-3 1.300-5 3.500-6.600" fill="none" stroke={TERANG} strokeWidth="2"/></>,
  kurma: <><path d="M24 22c-4-3-9-2.500-11.500 1 4 2 8.500 2 11.500-1zM24 22c4-3 9-2.500 11.500 1-4 2-8.500 2-11.500-1z" fill="#2fc98a" stroke={G} strokeWidth="2.200"/><ellipse cx="17.500" cy="35" rx="6.200" ry="9.200" fill="#a4532a" {...garis} transform="rotate(12 17.500 35)"/><ellipse cx="30.500" cy="35" rx="6.200" ry="9.200" fill="#c06a34" {...garis} transform="rotate(-12 30.500 35)"/><path d="M15 31.500c-.8 2-1 4-.7 6M28.300 31c-.5 2-.4 4 .2 6" fill="none" stroke="#f0ae74" strokeWidth="2.200"/></>,
  kitab: <><path d="M10.500 22.500c5-2 9.500-1.600 13.500 1 4-2.600 8.500-3 13.500-1v19c-5-2-9.500-1.600-13.500 1-4-2.600-8.500-3-13.500-1z" fill="#fff6df" {...garis}/><path d="M24 23.500v19" stroke={G} strokeWidth="2.200"/><path d="M14 27.500c2.300-.6 4.500-.4 6.500.5M14 32.500c2.300-.6 4.500-.4 6.500.5M34 27.500c-2.300-.6-4.500-.4-6.500.5" fill="none" stroke="#c9b27a" strokeWidth="2"/><path d="M30 21.600v13l2.500-2 2.500 2v-13z" fill="#e2574c" stroke={G} strokeWidth="2"/></>,
  kubah: <><path d="M24 19.500c1.500 3.500 11.500 6 11.500 14H12.500c0-8 10-10.500 11.500-14z" fill="#2fc98a" {...garis}/><path d="M17 31c.6-2.700 2.300-4.500 4.500-6" fill="none" stroke="#bdf5d8" strokeWidth="2.400"/><path d="M10 33.500h28v4H10z" fill={TERANG} {...garis}/><path d="M13 37.500h22v7H13z" fill={EMAS} {...garis}/><path d="M21.500 44.500v-2.500a2.500 2.500 0 0 1 5 0v2.500z" fill={TUA} stroke={G} strokeWidth="1.800"/></>,
}).map(([k, isi]) => [`liontin-${k}`, buat(isi)]));
