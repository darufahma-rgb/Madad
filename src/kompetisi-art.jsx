/* Gambar untuk halaman Dauri Talqeeh: jersey tiap kekeluargaan, piala, dan garis lapangan. Semua digambar sendiri
   (SVG datar, tanpa logo atau piala resmi turnamen mana pun). Warna jersey pilihan Talqeeh, bukan warna resmi kekeluargaan. */
import React, { useId } from 'react';

// kode: [warna utama, warna kedua, motif, warna tulisan]
const JERSEY = {
  kpj:       ['#d7263d', '#ffffff', 'dada', '#ffffff'],
  ksw:       ['#1d4ed8', '#f4c95d', 'selempang', '#ffffff'],
  kmm:       ['#b91c1c', '#111111', 'garis', '#f4c95d'],
  kpmjb:     ['#2aa5e0', '#ffffff', 'garis', '#0b2545'],
  gamajatim: ['#c2185b', '#ffffff', 'lengan', '#ffffff'],
  kks:       ['#7a1f2b', '#f4c95d', 'tengah', '#ffffff'],
  kma:       ['#f5f5f5', '#d7263d', 'selempang', '#111111'],
  ikmal:     ['#f59e0b', '#111111', 'lengan', '#111111'],
  hmmsu:     ['#f4c95d', '#b91c1c', 'belah', '#111111'],
  kemass:    ['#5b2a86', '#f4c95d', 'dada', '#ffffff'],
  ksmr:      ['#f2c200', '#1e3a8a', 'lengan', '#1e3a8a'],
  kmb:       ['#1f2937', '#e5e7eb', 'tengah', '#ffffff'],
  kmkm:      ['#0e7490', '#f5f5f5', 'lingkar', '#0b2545'],
  kmntb:     ['#f97316', '#ffffff', 'belah', '#111111'],
  kmj:       ['#0b2545', '#f97316', 'lingkar', '#ffffff'],
};
const CADANGAN = ['#374151', '#e5e7eb', 'dada', '#ffffff'];

const BADAN = 'M35 10 L19 16 L3 39 L18 49 L24 42 L24 93 L76 93 L76 42 L82 49 L97 39 L81 16 L65 10 Q50 24 35 10 Z';
const MOTIF = {
  dada: <rect x="0" y="40" width="100" height="13"/>,
  selempang: <path d="M22 12 L38 12 L78 80 L78 93 L70 93 Z"/>,
  garis: <><rect x="30" y="0" width="8" height="100"/><rect x="46" y="0" width="8" height="100"/><rect x="62" y="0" width="8" height="100"/></>,
  lingkar: <><rect x="24" y="30" width="52" height="10"/><rect x="24" y="52" width="52" height="10"/><rect x="24" y="74" width="52" height="10"/></>,
  tengah: <rect x="40" y="0" width="20" height="100"/>,
  belah: <rect x="50" y="0" width="50" height="100"/>,
  lengan: <><path d="M0 0 H24 V60 H0 Z"/><path d="M76 0 H100 V60 H76 Z"/></>,
};

/* Jersey. Dengan `nama`/`nomor` tampil sisi belakangnya. */
export const Jersey = ({ kode, nama, nomor, className = '', label }) => {
  const id = `j${useId().replace(/[^a-z0-9]/gi, '')}`;
  const [utama, kedua, motif, tulisan] = JERSEY[kode] || CADANGAN;
  const belakang = nama || nomor;
  const teks = String(nama || '').toUpperCase().slice(0, 12);
  return (
    <svg viewBox="0 0 100 100" className={className} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <clipPath id={id}><path d={BADAN}/></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="100" height="100" fill={utama}/>
        {/* Sisi belakang hanya memakai motif di lengan supaya nama dan nomor terbaca. */}
        <g fill={kedua}>{belakang ? MOTIF.lengan : MOTIF[motif]}</g>
        <path d="M76 0 H100 V100 H70 Q76 70 76 42 Z" fill="#000" opacity="0.14"/>
      </g>
      <path d="M35 10 Q50 24 65 10" fill="none" stroke={kedua} strokeWidth="3.5"/>
      <path d={BADAN} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.4"/>
      {belakang && <g fill={tulisan} textAnchor="middle" fontFamily='"DM Sans", sans-serif' fontWeight="800">
        {teks && <text x="50" y="36" fontSize={teks.length > 8 ? 6.4 : 8.4}>{teks}</text>}
        <text x="50" y="74" fontSize="38" letterSpacing="-1">{nomor}</text>
      </g>}
    </svg>
  );
};

/* Piala Dauri: piala bertelinga dengan kitab terbuka, karena yang dilombakan adalah belajar. */
export const Piala = ({ className = '' }) => (
  <svg viewBox="0 0 200 260" className={className} aria-hidden>
    <g fill="none" stroke="#c9973a" strokeWidth="13" strokeLinecap="round">
      <path d="M46 52 C2 46 6 122 66 128"/><path d="M154 52 C198 46 194 122 134 128"/>
    </g>
    <path d="M40 30 H160 C160 104 144 150 100 158 C56 150 40 104 40 30 Z" fill="#f4c95d"/>
    <path d="M122 30 H160 C160 104 144 150 100 158 C118 140 124 92 122 30 Z" fill="#d9a441"/>
    <path d="M54 42 H68 C68 84 74 114 86 134 C62 118 54 84 54 42 Z" fill="#ffe7a3"/>
    <rect x="32" y="20" width="136" height="16" rx="8" fill="#ffe7a3"/>
    <path d="M100 72 C90 64 78 63 68 66 V104 C78 101 90 102 100 110 C110 102 122 101 132 104 V66 C122 63 110 64 100 72 Z" fill="#0b4a30"/>
    <path d="M100 72 V110" stroke="#f4c95d" strokeWidth="3"/>
    <path d="M88 156 H112 L118 196 H82 Z" fill="#d9a441"/><rect x="78" y="172" width="44" height="11" rx="5.5" fill="#ffe7a3"/>
    <path d="M64 196 H136 L144 214 H56 Z" fill="#f4c95d"/>
    <rect x="46" y="214" width="108" height="34" rx="4" fill="#10261c"/><rect x="72" y="224" width="56" height="13" rx="2" fill="#f4c95d"/>
  </svg>
);

/* Lingkaran tengah lapangan, dipasang tepat di belakang piala. */
export const LingkaranTengah = ({ className = '' }) => (
  <svg viewBox="0 0 400 400" className={className} aria-hidden>
    <circle cx="200" cy="200" r="197" fill="#ffffff" fillOpacity="0.05" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="3"/>
  </svg>
);
// Rumput dua warna dengan batas tegas.
export const RUMPUT = { background: 'repeating-linear-gradient(90deg, #0a5f3c 0 90px, #0b6a43 90px 180px)' };
