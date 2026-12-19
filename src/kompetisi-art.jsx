/* Gambar halaman Piala Talqeeh, segaya Majelis Waris: tiap kekeluargaan diwakili tokoh pixel (PixelSprite) berwarna logonya
   dan panji pixel berisi logo aslinya. Logo diambil dari foto profil akun Instagram resmi tiap kekeluargaan (Desember 2026)
   dan tersusun di public/assets/dauri/logo-tim.webp (4 x 4, urutannya sama dengan KEKELUARGAAN). */
import React, { useState, useEffect } from 'react';
import { PixelSprite } from './components/heir-sprites.jsx';
import { KEKELUARGAAN } from './kompetisi-config.js';

/* Langit hijau pixel seperti di poster: strip 4 x 190 titik yang diulang ke samping. Induknya harus relative + overflow-hidden.
   `gelap` untuk panel bertulisan putih; tanpa itu langit pembuka yang makin terang ke cakrawala. */
export const Langit = ({ gelap }) => <span aria-hidden className={`absolute inset-0 block ${gelap ? 'langit-gelap' : 'langit'}`}/>;

// kode: [warna jubah, warna hijab, tutup kepala, janggut]
const TIM = {
  kpj:       ['#1f8a4c', '#e9c46a', 'kufi'],
  ksw:       ['#4a9be0', '#ecd94a', 'tarboush'],
  kmm:       ['#f07f1e', '#d83a2a', 'turban', 'dark'],
  kpmjb:     ['#d8302a', '#2f9a4e', 'hair'],
  gamajatim: ['#3fc0d2', '#f4f1ea', 'kufi', 'dark'],
  kks:       ['#17803a', '#f4f1ea', 'tarboush'],
  kma:       ['#e6e8ee', '#2f6fc0', 'turban', 'dark'],
  ikmal:     ['#3f7fe0', '#f0a52c', 'hair', 'dark'],
  hmmsu:     ['#e3b352', '#3346c4', 'kufi'],
  kemass:    ['#6f9a2a', '#e9c46a', 'tarboush', 'dark'],
  ksmr:      ['#e3d62c', '#b0282a', 'turban', 'dark'],
  kmb:       ['#c4242a', '#2a7a48', 'kufi'],
  kmkm:      ['#25a9c4', '#1a7a42', 'tarboush'],
  kmntb:     ['#34485c', '#e0402f', 'kufi', 'dark'],
  kmj:       ['#8fbf26', '#6fb9e0', 'hair'],
  fosgama:   ['#128a3c', '#e6d93a', 'turban', 'dark'],
  // Tokoh podium: warna Talqeeh, supaya tidak terkesan menjagokan satu tim.
  juara1:    ['#2fb886', '#e9c46a', 'turban', 'dark'],
  juara2:    ['#2fb886', '#e9c46a', 'kufi'],
  juara3:    ['#e9c46a', '#2fb886', 'tarboush'],
};
const rupa = (kode, putri) => {
  const [c, veil, hat, beard] = TIM[kode] || ['#6b7a72', '#a9b5ad', 'kufi'];
  return putri ? { c, woman: true, veil } : { c, hat, face: beard ? 'short' : 'none', beard };
};

export const TokohTim = ({ kode, putri, size = 44, dim, bob }) => <span className="block shrink-0" aria-hidden><PixelSprite look={rupa(kode, putri)} size={size} dim={dim} bob={bob}/></span>;
export const PasanganTim = ({ kode, size = 78, dim, bob }) => (
  <span className="flex justify-center items-end" aria-hidden>
    <TokohTim kode={kode} size={size} dim={dim} bob={bob}/><span className="-ml-2"><TokohTim kode={kode} putri size={size * 0.94} dim={dim} bob={bob}/></span>
  </span>
);

/* Logo asli kekeluargaan dalam bingkai bundar berundak. `size` boleh angka (px) atau persen. */
export const Lambang = ({ kode, size = 40, className = '' }) => {
  const i = KEKELUARGAAN.findIndex(k => k.kode === kode);
  return i < 0 ? null : <span aria-hidden data-dauri-logo={kode} className={`block shrink-0 aspect-square ${className}`}
    style={{ width: size, backgroundImage: 'url(/assets/dauri/logo-tim.webp)', backgroundSize: '400% 400%', backgroundPosition: `${(i % 4) * 100 / 3}% ${Math.floor(i / 4) * 100 / 3}%` }}/>;
};

/* Panji pixel berwarna tim dengan logonya; lebarnya mengikuti wadah. */
export const Panji = ({ kode, className = '' }) => {
  const c = (TIM[kode] || ['#6b7a72'])[0];
  const kain = (x, y, w, warna) => <rect x={x} y={y} width={w} height="1.02" fill={warna}/>;
  return (
    <span className={`relative block ${className}`} aria-hidden>
      <svg viewBox="0 0 20 25" className="block w-full" shapeRendering="crispEdges">
        <rect x="0" y="0" width="20" height="2" fill="#14110f"/><rect x="0.5" y="0.4" width="19" height="1.1" fill="#e9b949"/>
        <rect x="1" y="2" width="18" height="18" fill="#14110f"/><rect x="2" y="2" width="16" height="18" fill={c}/>
        <rect x="2" y="2" width="1" height="18" fill="#ffffff" opacity=".28"/><rect x="17" y="2" width="1" height="18" fill="#000000" opacity=".25"/><rect x="2" y="2" width="16" height="1" fill="#000000" opacity=".22"/>
        {kain(2, 20, 16, '#14110f')}{kain(3, 20, 14, c)}{kain(4, 21, 12, '#14110f')}{kain(5, 21, 10, c)}{kain(6, 22, 8, '#14110f')}{kain(7, 22, 6, c)}{kain(8, 23, 4, '#14110f')}{kain(9, 23, 2, c)}{kain(9, 24, 2, '#14110f')}
      </svg>
      <Lambang kode={kode} size="74%" className="absolute left-[13%] top-[15%]"/>
    </span>
  );
};

/* Panji satu tim dengan sepasang wakilnya di depan. */
export const Regu = ({ kode, besar }) => {
  const lebar = useLebar();
  const size = besar ? 72 : lebar ? 58 : 42;
  return (
    <span className="dauri-tokoh block" aria-hidden>
      <Panji kode={kode} className={`mx-auto ${besar ? 'w-[116px]' : 'w-[62px] sm:w-[92px]'}`}/>
      <span className="relative block" style={{ marginTop: -size * 0.42 }}><PasanganTim kode={kode} size={size}/></span>
    </span>
  );
};

// Piala pixel dengan kitab terbuka. o tepi, g emas, l terang, G teduh, w halaman, b punggung kitab, n alas, y papan nama.
const PIALA = [
  '...oooooooooooo...',
  '.ooolggggggggGooo.',
  'oggolgggggggGGoggo',
  'ogoolwwwbbwwwGoogo',
  'ogoolwwwbbwwwGoogo',
  'oggolgwwbbwwGGoggo',
  '.ogolgggggggGGogo.',
  '..oo.olggggGo.oo..',
  '.....olggggGo.....',
  '......olgGGo......',
  '.......olGo.......',
  '.......olGo.......',
  '......olgGGo......',
  '.....oooooooo.....',
  '....onnnnnnnno....',
  '....onnyyyynno....',
  '....oooooooooo....',
];
const WARNA = { o: '#14110f', g: '#e9b949', l: '#ffe9a6', G: '#b5822a', w: '#f4f1ea', b: '#1a9e68', n: '#1d6b4a', y: '#e9c46a' };
export const PialaPixel = ({ size = 120 }) => (
  <svg viewBox="0 0 18 17" width={size * 18 / 17} height={size} shapeRendering="crispEdges" aria-hidden="true" className="block">
    {PIALA.flatMap((baris, y) => [...baris].map((c, x) => WARNA[c] && <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={WARNA[c]}/>))}
  </svg>
);

/* Deretan panji 16 tim yang tergantung di tepi atas panggung: satu baris di laptop, dua baris di HP. */
export const Umbul = () => (
  <div aria-hidden data-dauri-umbul className="relative grid grid-cols-8 lg:grid-cols-[repeat(16,minmax(0,1fr))] gap-y-0.5 px-1 lg:px-6">
    {KEKELUARGAAN.map(k => <span key={k.kode} className="block border-t-[3px] border-[#c9a86a]"><Panji kode={k.kode} className="mx-auto w-[30px] sm:w-[52px]"/></span>)}
  </div>
);

// Balok kayu, sewarna meja Majelis para ulama.
const Kayu = ({ tinggi, children, className = '' }) => (
  <div className={className}>
    <div style={{ height: 10, background: '#a8743f', boxShadow: 'inset 0 2px 0 #c9925a' }}/>
    <div className="mx-1 grid place-items-center" style={{ height: tinggi, background: '#6b4423', boxShadow: 'inset 0 -4px 0 #4a2e17, inset 0 2px 0 #7d5230' }}>{children}</div>
  </div>
);

const useLebar = () => {
  const [lebar, setLebar] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 640);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)'), on = () => setLebar(mq.matches);
    mq.addEventListener?.('change', on); return () => mq.removeEventListener?.('change', on);
  }, []);
  return lebar;
};

/* Adegan pembuka, susunannya sama dengan poster: wakil 16 tim mengelilingi piala di atas meja kayu. Semua ukuran persen
   dari bidang 960 x 322, jadi ikut menyusut utuh di HP. Tiap tokoh: [kode, putri, x tengah, y kaki, tinggi]. */
const WAKIL = [
  ...[['kmm', 0, 82], ['kpmjb', 1, 182], ['kks', 0, 282], ['ikmal', 0, 678], ['kemass', 1, 778], ['kmb', 0, 878]].map(v => [...v, 196, 86]),
  ...[['ksmr', 0, 34], ['kmntb', 1, 138], ['kmkm', 0, 242], ['fosgama', 0, 718], ['kmj', 1, 822], ['kma', 0, 926]].map(v => [...v, 256, 100]),
  ...[['ksw', 0, 84], ['kpj', 1, 206], ['gamajatim', 0, 754], ['hmmsu', 1, 876]].map(v => [...v, 318, 118]),
];
export const Kerumunan = () => (
  <div className="piala-adegan relative mx-auto w-full" style={{ aspectRatio: '960 / 322' }} aria-hidden data-dauri-adegan>
    <div className="absolute left-1/2 -translate-x-1/2 w-[27.1%]" style={{ top: '5.6%' }}><PialaPixel/></div>
    <div className="absolute inset-x-[33.8%]" style={{ top: '81%', height: '6%', background: '#a8743f', boxShadow: 'inset 0 2px 0 #c9925a' }}/>
    <div className="absolute inset-x-[34.7%]" style={{ top: '87%', height: '13%', background: '#6b4423', boxShadow: 'inset 0 -3px 0 #4a2e17' }}/>
    {WAKIL.map(([kode, p, x, y, h]) => (
      <span key={kode} className="absolute block -translate-x-1/2" style={{ left: `${x / 9.6}%`, top: `${(y - h) / 3.22}%`, width: `${h * 18 / 22 / 9.6}%` }}><TokohTim kode={kode} putri={!!p} size={h}/></span>
    ))}
  </div>
);

/* Podium tiga peserta terbaik: tokoh pixel berdiri di atas balok kayu, hadiahnya tertulis di atas kepala. */
export const PodiumJuara = ({ hadiah }) => {
  const lebar = useLebar();
  return (
    <div className="mx-auto max-w-[520px] grid grid-cols-3 items-end">
      {[[2, 'juara2', 1, 64], [1, 'juara1', 0, 104], [3, 'juara3', 0, 40]].map(([n, kode, putri, tinggi]) => (
        <div key={n} className="text-center">
          <p className="font-display text-[clamp(15px,4.6vw,18px)] sm:text-2xl font-extrabold text-[#ffffff] mb-2 whitespace-nowrap"><span className="sr-only">Juara {n}: </span>{hadiah[n - 1]}</p>
          <div className="flex justify-center -mb-0.5"><TokohTim kode={kode} putri={!!putri} size={lebar ? 96 : 76} bob={n === 1}/></div>
          <Kayu tinggi={lebar ? tinggi : tinggi * 0.8}><span aria-hidden className="font-display text-3xl sm:text-4xl font-extrabold leading-none text-[#e9c46a]">{n}</span></Kayu>
        </div>
      ))}
    </div>
  );
};
