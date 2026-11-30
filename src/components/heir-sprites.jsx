import React from 'react';
/* Talqeeh — karakter pixel Majelis Waris.
   Tiap karakter digambar piksel demi piksel pada kisi 16×22 (bukan kotak-kotak acak): ada garis tepi, sisi terang
   dan sisi gelap (cahaya dari kiri atas), dan ciri pembeda per peran — tarbusy bersorban ala Azhari untuk yang
   dewasa, peci untuk yang muda, janggut yang memutih sesuai usia, tongkat untuk kakek dan nenek.
   Legenda huruf: o tepi · s kulit · S kulit teduh · e mata · m mulut · h tutup kepala · H teduhnya · t jumbai
   w putih · W putih teduh · k rambut · d janggut · v hijab · V lipatan hijab · r jubah · R jubah teduh · l jubah terang
   b sabuk · f sepatu. Titik = kosong. */

const HATS = {
  tarboush: [
    '.....oooooo.....',
    '....ohhhhhhot...',
    '....ohhhhhHot...',
    '....ohhhhhHo.t..',
    '....oHHHHHHo....',
  ],
  turban: [
    '.....oooooo.....',
    '....ohhhhhHo....',
    '...owwwwwwwwo...',
    '...owwwWwwwWo...',
    '...oWwwwwwWWo...',
  ],
  kufi: [
    '................',
    '.....oooooo.....',
    '....owwwwwwo....',
    '...owwwwwwwWo...',
    '...owWwWwWwWo...',
  ],
  hair: [
    '................',
    '.....oooooo.....',
    '....okkkkkko....',
    '...okkkkkkkko...',
    '...okkskkkkko...',
  ],
};

const FACE = {
  none: [
    '...osssssssso...',
    '...osesssseSo...',
    '...osssssssSo...',
    '...osssmmssSo...',
    '....osssssSo....',
  ],
  short: [
    '...osssssssso...',
    '...osesssseSo...',
    '...odsssssdSo...',
    '...oddsmmsddo...',
    '....oddddddo....',
  ],
  full: [
    '...osssssssso...',
    '...osesssseSo...',
    '...odsssssddo...',
    '...odddmmdddo...',
    '....oddddddo....',
  ],
};

const BODY_M = [
  '.orrrrrllrrrrRo.',
  '.orrrrrllrrrrRo.',
  '.orlrrrllrrrRRo.',
  '.osrrbbbbbbrRso.',
  '.oorrrrrrrrrRoo.',
  '..orlrrrrrrrRo..',
  '..orlrrrrrrrRo..',
  '..orrrrrrrrRRo..',
  '..orrrrrrrRRRo..',
  '..oooooooooooo..',
  '...offo..offo...',
  '...ooo....ooo...',
];
// Janggut panjang menutup kerah.
const BODY_M_BEARD = ['.orrrrddddrrrRo.', '.orrrrrddrrrrRo.', ...BODY_M.slice(2)];

const WOMAN = [
  '.....oooooo.....',
  '....ovvvvvvo....',
  '...ovvvvvvvVo...',
  '...ovvvvvvvVo...',
  '..ovvssssssvVo..',
  '..ovvsessesvVo..',
  '..ovvssssssvVo..',
  '..ovvvsmmsvvVo..',
  '..ovvvvssvvvVo..',
  '.ovvvvvvvvvvvVo.',
  '.ovvvVvvvvVvvVo.',
  '.ovvVvvvvvvVvVo.',
  '.oovvvvvvvvvvoo.',
  '.osrrrrrrrrrRso.',
  '.oorrlrrrrrrRoo.',
  '..orrlrrrrrRRo..',
  '..orrlrrrrrRRo..',
  '.orrrrrrrrrrRRo.',
  '.orrrrrrrrrRRRo.',
  '.oooooooooooooo.',
  '...offo..offo...',
  '...ooo....ooo...',
];

// Rupa tiap ahli waris: tutup kepala, janggut, warna janggut, tinggi relatif, dan tongkat.
const LOOKS = {
  husband:      { hat: 'turban',   face: 'full',  beard: 'dark' },
  wife:         { woman: true },
  son:          { hat: 'kufi',     face: 'none',  scale: 0.86 },
  daughter:     { woman: true, young: true, scale: 0.86 },
  sonSon:       { hat: 'hair',     face: 'none',  scale: 0.74 },
  sonDaughter:  { woman: true, young: true, scale: 0.74 },
  father:       { hat: 'turban',   face: 'full',  beard: 'grey' },
  mother:       { woman: true },
  grandfather:  { hat: 'turban',   face: 'full',  beard: 'white', long: true, cane: true },
  grandmotherM: { woman: true, old: true, cane: true },
  grandmotherP: { woman: true, old: true, cane: true },
  fullBrother:  { hat: 'tarboush', face: 'short', beard: 'dark' },
  fullSister:   { woman: true },
  patBrother:   { hat: 'kufi',     face: 'short', beard: 'dark' },
  patSister:    { woman: true },
  matBrother:   { hat: 'hair',     face: 'short', beard: 'dark' },
  matSister:    { woman: true },
  fullNephew:   { hat: 'kufi',     face: 'none',  scale: 0.82 },
  patNephew:    { hat: 'hair',     face: 'none',  scale: 0.82 },
  fullUncle:    { hat: 'turban',   face: 'full',  beard: 'grey', long: true },
  patUncle:     { hat: 'tarboush', face: 'full',  beard: 'grey' },
  fullCousin:   { hat: 'tarboush', face: 'none',  scale: 0.9 },
  patCousin:    { hat: 'kufi',     face: 'short', beard: 'dark', scale: 0.9 },
};

const BEARDS = { dark: '#2b1d14', grey: '#8d8d8d', white: '#eeeeea' };

export const HEIR_PALETTES = {
  'Pasangan':  { r: '#c9a86a', R: '#8f7238', l: '#e6cf9b', D: '#6b5326' },
  'Keturunan': { r: '#2fb886', R: '#17785a', l: '#7fe3bd', D: '#0f5540' },
  'Orang tua': { r: '#4f8fe6', R: '#2a59a8', l: '#9cc4f7', D: '#1c3f7c' },
  'Saudara':   { r: '#9277e6', R: '#5d43ad', l: '#c4b3f7', D: '#432f82' },
  'Kerabat':   { r: '#8695a8', R: '#4d5a6b', l: '#bcc7d4', D: '#36404d' },
};

const rowsFor = (look) => {
  if (look.woman) return WOMAN;
  return [...HATS[look.hat], ...FACE[look.face], ...(look.long ? BODY_M_BEARD : BODY_M)];
};

// Deretan piksel sewarna digabung jadi satu persegi supaya SVG-nya ringan.
const toRects = (rows, colors) => {
  const out = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      if (colors[ch]) out.push(<rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={colors[ch]}/>);
      x += w;
    }
  });
  return out;
};

/* group: kelompok ahli waris (menentukan warna jubah). size: tinggi dalam px untuk karakter dewasa. */
export function HeirSprite({ id, group, size = 64, dim = false, bob = false }) {
  const look = LOOKS[id] || LOOKS.fullBrother;
  const pal = HEIR_PALETTES[group] || HEIR_PALETTES['Kerabat'];
  const veil = look.old ? { v: '#e9e7e1', V: '#bdb9ae' } : look.young ? { v: pal.l, V: pal.r } : { v: pal.R, V: pal.D };
  const colors = {
    o: '#14110f', s: '#e3ad7c', S: '#c58d5f', e: '#1b1512', m: '#8a4b3a',
    h: '#b3261e', H: '#7f1712', t: '#14110f', w: '#f4f1ea', W: '#cfcabd', k: '#2b1d14',
    d: BEARDS[look.beard] || BEARDS.dark, b: '#e9c46a', f: '#3a2a1e',
    r: pal.r, R: pal.R, l: pal.l, ...veil,
  };
  const scale = look.scale || 1;
  const h = size * scale, w = (h * 18) / 22;
  return (
    <svg viewBox="0 0 18 23" width={w} height={h * (23 / 22)} shapeRendering="crispEdges" aria-hidden="true"
      className={bob && !dim ? 'heir-bob' : undefined}
      style={{ imageRendering: 'pixelated', filter: dim ? 'grayscale(1) brightness(0.75)' : 'drop-shadow(0 2px 0 rgba(0,0,0,0.35))', opacity: dim ? 0.6 : 1, transition: 'opacity .3s, filter .3s' }}>
      <ellipse cx="8" cy="22.2" rx="6" ry="0.8" fill="rgba(0,0,0,0.35)"/>
      {toRects(rowsFor(look), colors)}
      {look.cane && (<>
        <rect x="15" y="9" width="2" height="1" fill="#14110f"/>
        <rect x="16" y="10" width="1" height="12" fill="#7a5230"/>
        <rect x="15" y="10" width="1" height="1" fill="#7a5230"/>
      </>)}
    </svg>
  );
}

export const HeirSpriteStyles = () => (
  <style>{`
    @keyframes heirBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
    .heir-bob { animation: heirBob 2.4s steps(2, end) infinite; }
    @media (prefers-reduced-motion: reduce) { .heir-bob { animation: none; } }
  `}</style>
);
