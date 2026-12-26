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

/* Rupa tiap ahli waris. TIDAK ADA dua karakter yang sama: masing-masing punya gabungan warna jubah (c), tutup kepala,
   janggut, tinggi, dan untuk perempuan warna hijab (veil) sendiri. Warna juga membawa makna supaya mudah diingat:
   kandung = ungu, seayah = nila, seibu = merah muda (jalur ibu), keturunan = hijau, orang tua = biru. */
const LOOKS = {
  husband:      { c: '#c9a86a', hat: 'turban',   face: 'full',  beard: 'dark' },
  wife:         { c: '#d9b877', woman: true, veil: '#8e2f4a' },
  son:          { c: '#2fb886', hat: 'kufi',     face: 'none',  scale: 0.86 },
  daughter:     { c: '#2fb886', woman: true, veil: '#a8f0d2', scale: 0.86 },
  sonSon:       { c: '#1f9aa8', hat: 'hair',     face: 'none',  scale: 0.72 },
  sonDaughter:  { c: '#1f9aa8', woman: true, veil: '#d7e86a', scale: 0.72 },
  father:       { c: '#4f8fe6', hat: 'turban',   face: 'full',  beard: 'grey' },
  mother:       { c: '#6aa5ee', woman: true, veil: '#1f3f86' },
  grandfather:  { c: '#9cc4f7', hat: 'turban',   face: 'full',  beard: 'white', long: true, cane: true },
  grandmotherM: { c: '#e58fb4', woman: true, veil: '#f1efe9', cane: true },
  grandmotherP: { c: '#33508f', woman: true, veil: '#b9b5aa', cane: true },
  fullBrother:  { c: '#9277e6', hat: 'tarboush', face: 'short', beard: 'dark' },
  fullSister:   { c: '#9277e6', woman: true, veil: '#4b3596' },
  patBrother:   { c: '#4d62d6', hat: 'kufi',     face: 'short', beard: 'dark' },
  patSister:    { c: '#4d62d6', woman: true, veil: '#b9c3fb' },
  matBrother:   { c: '#d9609b', hat: 'hair',     face: 'short', beard: 'dark' },
  matSister:    { c: '#d9609b', woman: true, veil: '#8f2460' },
  fullNephew:   { c: '#6fb0c9', hat: 'kufi',     face: 'none',  scale: 0.82 },
  patNephew:    { c: '#c29a62', hat: 'hair',     face: 'none',  scale: 0.82 },
  fullUncle:    { c: '#6b7a8f', hat: 'turban',   face: 'full',  beard: 'grey', long: true },
  patUncle:     { c: '#8a6a4a', hat: 'tarboush', face: 'full',  beard: 'grey' },
  fullCousin:   { c: '#97a44c', hat: 'tarboush', face: 'none',  scale: 0.92 },
  patCousin:    { c: '#c06a3c', hat: 'kufi',     face: 'short', beard: 'dark', scale: 0.92 },
};

const BEARDS = { dark: '#2b1d14', grey: '#8d8d8d', white: '#eeeeea' };

// Campur warna heksa dengan hitam (t < 0) atau putih (t > 0) untuk sisi gelap dan terang.
const tone = (hex, t) => {
  const n = parseInt(hex.slice(1), 16), to = t < 0 ? 0 : 255, k = Math.abs(t);
  const ch = (v) => Math.round(v + (to - v) * k).toString(16).padStart(2, '0');
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
};
export const heirColor = (id) => (LOOKS[id] || LOOKS.fullBrother).c;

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

/* Baris piksel dan warnanya, dipakai juga untuk membuat boneka 3D (src/monopoli-3d.js). */
export const petaTokoh = (look) => {
  const veil = look.veil ? { v: look.veil, V: tone(look.veil, -0.28) } : {};
  const colors = {
    o: '#14110f', s: '#e3ad7c', S: '#c58d5f', e: '#1b1512', m: '#8a4b3a',
    h: '#b3261e', H: '#7f1712', t: '#14110f', w: '#f4f1ea', W: '#cfcabd', k: '#2b1d14',
    d: BEARDS[look.beard] || BEARDS.dark, b: '#e9c46a', f: '#3a2a1e',
    r: look.c, R: tone(look.c, -0.32), l: tone(look.c, 0.4), ...veil,
  };
  return { rows: rowsFor(look), colors };
};

/* size: tinggi dalam px untuk karakter dewasa. */
export function HeirSprite({ id, size = 64, dim = false, bob = false }) {
  return <PixelSprite look={LOOKS[id] || LOOKS.fullBrother} size={size} dim={dim} bob={bob}/>;
}

/* Karakter pixel dari rupa bebas ({ c, hat, face, beard, long, woman, veil, cane, scale }), dipakai juga oleh
   Majelis para ulama di halaman Muqaranah. */
export function PixelSprite({ look, size = 64, dim = false, bob = false }) {
  const { rows, colors } = petaTokoh(look);
  const scale = look.scale || 1;
  const h = size * scale, w = (h * 18) / 22;
  return (
    <svg viewBox="0 0 18 23" width={w} height={h * (23 / 22)} shapeRendering="crispEdges" aria-hidden="true"
      className={bob && !dim ? 'heir-bob' : undefined}
      style={{ imageRendering: 'pixelated', filter: dim ? 'grayscale(1) brightness(0.75)' : 'drop-shadow(0 2px 0 rgba(0,0,0,0.35))', opacity: dim ? 0.6 : 1, transition: 'opacity .3s, filter .3s' }}>
      <ellipse cx="8" cy="22.2" rx="6" ry="0.8" fill="rgba(0,0,0,0.35)"/>
      {toRects(rows, colors)}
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
