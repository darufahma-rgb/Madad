/* Gambar untuk halaman Dauri Talqeeh, bertema panggung adu pintar: para penantang memakai almamater kekeluargaannya,
   lampu sorot, dan piala. Semua digambar sendiri (SVG datar) dan tidak memakai aset acara mana pun.
   Warna almamater pilihan Talqeeh, bukan warna resmi kekeluargaan. */
import React from 'react';

// kode: [warna almamater, warna kedua]
const ALMAMATER = {
  kpj:       ['#e02d45', '#ffffff'],
  ksw:       ['#2456e6', '#ffc72c'],
  kmm:       ['#a3161f', '#ffc72c'],
  kpmjb:     ['#2aa5e0', '#ffffff'],
  gamajatim: ['#0f9d58', '#ffffff'],
  kks:       ['#8a2432', '#ffd98a'],
  kma:       ['#f0f2f7', '#e02d45'],
  ikmal:     ['#f59e0b', '#1b1b1f'],
  hmmsu:     ['#ffc72c', '#a3161f'],
  kemass:    ['#6b35a3', '#ffc72c'],
  ksmr:      ['#e8d21d', '#1e3a8a'],
  kmb:       ['#46536b', '#e5e7eb'],
  kmkm:      ['#0e8a96', '#f0f2f7'],
  kmntb:     ['#f97316', '#ffffff'],
  kmj:       ['#26408f', '#ff8a3d'],
};
const CADANGAN = ['#3b4463', '#9aa5c9'];
const warna = (kode) => ALMAMATER[kode] || CADANGAN;

/* Penantang putra (berpeci) dan putri (berjilbab), setengah badan, tanpa wajah. Ruang gambar 300 x 360. */
const Putra = ({ jas, aksen, kulit = '#d9a07a' }) => (
  <g>
    <path d="M6 360 C10 276 58 250 112 234 H188 C242 250 290 276 294 360 Z" fill={jas}/>
    <path d="M188 234 C242 250 290 276 294 360 H214 C214 310 204 270 188 234 Z" fill="#000" opacity="0.18"/>
    <path d="M112 234 L150 330 L188 234 L150 252 Z" fill="#ffffff"/>
    <path d="M126 192 H174 V238 L150 262 L126 238 Z" fill={kulit}/><path d="M126 206 Q150 226 174 206 V222 Q150 240 126 222 Z" fill="#000" opacity="0.16"/>
    <path d="M112 234 L96 246 L132 360 H146 Z M188 234 L204 246 L168 360 H154 Z" fill={aksen}/>
    <circle cx="97" cy="146" r="11" fill={kulit}/><circle cx="203" cy="146" r="11" fill={kulit}/>
    <path d="M98 104 H202 V142 C202 186 180 212 150 212 C120 212 98 186 98 142 Z" fill={kulit}/>
    <path d="M94 124 L102 62 Q150 42 198 62 L206 124 Q150 104 94 124 Z" fill="#15161c"/><path d="M98 100 Q150 80 202 100 L204 110 Q150 90 96 110 Z" fill={aksen}/>
  </g>
);
const Putri = ({ jas, aksen, kulit = '#e3b08c' }) => (
  <g>
    <path d="M14 360 C18 284 62 262 108 246 H192 C238 262 282 284 286 360 Z" fill={jas}/>
    <path d="M192 246 C238 262 282 284 286 360 H208 C208 320 202 280 192 246 Z" fill="#000" opacity="0.18"/>
    <path d="M150 40 C92 40 82 96 84 152 C85 206 70 238 62 282 Q104 320 150 320 Q196 320 238 282 C230 238 215 206 216 152 C218 96 208 40 150 40 Z" fill={aksen}/>
    <path d="M216 152 C218 96 208 40 150 40 C196 60 198 110 194 160 C190 216 160 262 92 304 Q120 320 150 320 Q196 320 238 282 C230 238 215 206 216 152 Z" fill="#000" opacity="0.13"/>
    <ellipse cx="150" cy="138" rx="43" ry="55" fill={kulit}/>
  </g>
);

/* Satu penantang besar untuk panggung pembuka. */
export const Penantang = ({ putri, jas, aksen, className = '' }) => (
  <svg viewBox="0 0 300 360" className={className} aria-hidden>{putri ? <Putri jas={jas} aksen={aksen}/> : <Putra jas={jas} aksen={aksen}/>}</svg>
);

/* Kartu tim: dua penantang memakai almamater kekeluargaannya di bawah lampu sorot. */
export const KartuTim = ({ kode, className = '' }) => {
  const [jas, aksen] = warna(kode);
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <rect width="120" height="120" fill="#101a45"/>
      <path d="M44 0 H76 L120 120 H0 Z" fill={jas} opacity="0.34"/>
      <svg x="46" y="22" width="82" height="98" viewBox="0 0 300 360"><Putri jas={jas} aksen={aksen}/></svg>
      <svg x="-8" y="16" width="87" height="104" viewBox="0 0 300 360"><Putra jas={jas} aksen={aksen}/></svg>
    </svg>
  );
};

/* Lencana segi enam untuk papan skor. */
export const Lencana = ({ kode, children, className = '' }) => {
  const [jas, aksen] = warna(kode);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d="M50 3 L92 27 V73 L50 97 L8 73 V27 Z" fill={aksen} stroke="#8b96bd" strokeOpacity="0.6" strokeWidth="2"/>
      <path d="M50 14 L82 32.500 V67.500 L50 86 L18 67.500 V32.500 Z" fill={jas}/>
      {children != null && <><circle cx="50" cy="50" r="25" fill="#070b1f"/><text x="50" y="61" textAnchor="middle" fill="#fff" fontSize="31" fontWeight="800" fontFamily='"DM Sans", sans-serif'>{children}</text></>}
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

/* Lampu sorot dan lantai panggung. Mengisi seluruh bidang pembuka. */
export const Panggung = ({ className = '' }) => (
  <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
    <g data-dauri-lampu="a"><path d="M120 -40 H200 L640 700 H250 Z" fill="#2f6bff" opacity="0.3"/></g>
    <g data-dauri-lampu="b"><path d="M1000 -40 H1080 L950 700 H560 Z" fill="#ff3d4f" opacity="0.24"/></g>
    <g data-dauri-lampu="a"><path d="M570 -40 H630 L860 700 H340 Z" fill="#ffc72c" opacity="0.13"/></g>
    <g fill="#ffffff">{[150, 600, 1050].map(x => <React.Fragment key={x}><rect x={x - 62} y="-2" width="124" height="9" fill="#2a3566"/><circle cx={x - 38} cy="13" r="8"/><circle cx={x} cy="13" r="8"/><circle cx={x + 38} cy="13" r="8"/></React.Fragment>)}</g>
  </svg>
);

export const MALAM = '#070b1f';
