/* Langit yang bergerak di belakang kota 3D Talqeeh Boardgame (lobi dan layar juara): matahari bersinar atau bulan dan bintang, awan dua
   lapis, balon udara atau layang-layang, dan siluet kota di cakrawala. Semuanya SVG yang digerakkan CSS (mp-langit di monopoli-gaya.js). */
import React from 'react';
import { petaAda } from './monopoli-peta.js';
import { acak } from './monopoli-letak.js';
import { SILUET } from './monopoli-pola.js';

// Warna tiap map: siluet [jauh, dekat], awan [muka, bawah]. `terbang`: yang melayang di langitnya: [jenis, x %, y %, besar, warna].
const SUASANA = {
  kairo: { kota: ['#9fd9dd', '#7cc4b8'], awan: ['#ffffff', '#cdeaf0'], n: 7, terbang: [['balon', 22, 12, 1, '#e0527f'], ['layang', 80, 26, 1, '#ffbd1c'], ['layang', 71, 13, 0.7, '#ef7a35']] },
  malam: { malam: true, kota: ['#1d5563', '#0f3b45'], awan: ['#2b6a78', '#1c4c5a'], n: 4, terbang: [] },
  gurun: { kota: ['#f3d3a0', '#e6b878'], awan: ['#fffaf0', '#f8e2bd'], n: 4, terbang: [['balon', 20, 10, 1.15, '#e0527f'], ['balon', 72, 22, 0.8, '#17a06b'], ['balon', 86, 7, 0.55, '#2f86d1']] },
  iskandariyah: { kota: ['#a9d5d8', '#86bcc2'], awan: ['#f4fbfb', '#bddde0'], n: 9, terbang: [['layang', 24, 16, 1, '#e0527f'], ['layang', 76, 12, 0.8, '#2f86d1']] },
};
const Awan = ({ w }) => <svg viewBox="0 0 220 96"><path d="M30 92a28 28 0 0 1-4-56 34 34 0 0 1 50-20 44 44 0 0 1 78 10 30 30 0 0 1 36 28 20 20 0 0 1 0 38z" fill={w[0]}/><path d="M30 92a28 28 0 0 1-27-22c18 10 38 10 56 2 22 12 48 10 66-2 24 12 54 10 82-10a20 20 0 0 1-17 32z" fill={w[1]}/></svg>;
const Balon = ({ w }) => <svg viewBox="0 0 90 130"><path d="M45 3c27 0 42 19 42 41 0 24-22 38-29 53H32C25 82 3 68 3 44 3 22 18 3 45 3z" fill={w}/><path d="M45 3c12 0 18 19 18 41 0 24-9 38-12 53H39C36 82 27 68 27 44 27 22 33 3 45 3z" fill="#fff6df"/><path d="M45 3c27 0 42 19 42 41 0 24-22 38-29 53h-9c14-22 24-60-4-94z" fill="#06231a" fillOpacity=".13"/><path d="M34 97l2 13M56 97l-2 13" stroke="#7a4a14" strokeWidth="2.5"/><path d="M33 109h24l-3 18H36z" fill="#b9772f" stroke="#06231a" strokeWidth="3" strokeLinejoin="round"/><path d="M45 3c27 0 42 19 42 41 0 24-22 38-29 53H32C25 82 3 68 3 44 3 22 18 3 45 3z" fill="none" stroke="#06231a" strokeWidth="3.5"/></svg>;
const Layang = ({ w }) => <svg viewBox="0 0 90 150"><path d="M45 74c-16 14 16 24 0 40s8 22 0 34" fill="none" stroke="#06231a" strokeWidth="2.5"/><path d="M38 92l-13-6v12zM38 92l13-6v12zM45 124l-13-6v12zM45 124l13-6v12z" fill="#fff6df" stroke="#06231a" strokeWidth="2.5" strokeLinejoin="round"/><path d="M45 4 82 40 45 78 8 40z" fill={w}/><path d="M45 4 8 40h74zM45 40v38L8 40z" fill="#fff6df" fillOpacity=".45"/><path d="M45 4 82 40 45 78 8 40zM45 4v74M8 40h74" fill="none" stroke="#06231a" strokeWidth="3.5" strokeLinejoin="round"/></svg>;

export const Langit = ({ peta }) => {
  const s = SUASANA[petaAda(peta)], kota = SILUET[petaAda(peta)];
  return (
    <span className="mp-langit" data-langit={petaAda(peta)} aria-hidden="true">
      {s.malam ? <><span className="bintang">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: `${acak(i, 3) * 100}%`, top: `${acak(i, 4) * 46}%`, '--b': 0.5 + acak(i, 5) * 0.9, animationDelay: `${-acak(i, 6) * 4}s` }}/>)}</span><i className="jatuh"/><svg className="bulan" viewBox="0 0 100 100"><path d="M64 8a43 43 0 1 0 28 58A36 36 0 0 1 64 8z" fill="#ffe9a8"/><path d="M64 8a43 43 0 1 0 28 58 43 43 0 0 1-55-3C22 47 28 20 64 8z" fill="#f2c75c" fillOpacity=".55"/></svg></>
        : <span className="surya"><i/><b/></span>}
      {[0, 1].map(lapis => <span key={lapis} className="awan" data-lapis={lapis}>{Array.from({ length: s.n }, (_, i) => i).filter(i => i % 2 === lapis).map(i => <i key={i} style={{ top: `${3 + acak(i, 11) * (lapis ? 26 : 32)}%`, '--b': (lapis ? 1 : 0.62) * (0.75 + acak(i, 12) * 0.5), animationDuration: `${(lapis ? 74 : 128) + acak(i, 13) * 34}s`, animationDelay: `${-((i + acak(i, 14)) / s.n) * 150}s` }}><Awan w={s.awan}/></i>)}</span>)}
      <svg className="kota" viewBox="0 0 1600 240" preserveAspectRatio="xMidYMax slice"><path d={kota[0]} fill={s.kota[0]} transform="translate(0 240)"/><path d={kota[1]} fill={s.kota[1]} transform="translate(0 240)"/>{s.malam && Array.from({ length: 46 }, (_, i) => <rect key={i} x={acak(i, 21) * 1580} y={240 - 8 - acak(i, 22) * 38} width="6" height="8" fill="#ffd45e" className="jendela" style={{ animationDelay: `${-acak(i, 23) * 9}s` }}/>)}</svg>
      {s.terbang.map(([jenis, x, y, b, w], i) => <i key={i} className={jenis} style={{ left: `${x}%`, top: `${y}%`, '--b': b, animationDelay: `${-i * 2.7}s` }}>{jenis === 'balon' ? <Balon w={w}/> : <Layang w={w}/>}</i>)}
    </span>
  );
};
