/* Panggung Talqeeh Boardgame: layar penuh yang selalu mendatar, tempat lobi, papan, dan semua lembarnya.
   Android: layar penuh dan orientasinya dikunci. iPhone tidak mengizinkan situs mengunci orientasi, jadi panggungnya sendiri yang
   diputar 90 derajat selama HP-nya dipegang tegak. Karena itu isi panggung memakai satuan cqw/cqh dan @container layar, bukan
   vw/vh dan @media, dan letak jari dihitung lewat titikDiPanggung (monopoli-letak.js). */
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { susunPanggung } from './monopoli-letak.js';

const Ukuran = createContext({ w: 844, h: 390 });
// Ukuran panggung sesudah diputar: { w, h }.
export const useUkuran = () => useContext(Ukuran);
const pakaiJari = () => window.matchMedia('(pointer: coarse)').matches;

// Dipanggil dari ketukan tombol, karena browser hanya mengizinkannya dari sana.
export const masukLayar = async () => {
  if (!pakaiJari()) return;
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await window.screen.orientation?.lock?.('landscape'); } catch {}
};
export const keluarLayar = () => {
  try { window.screen.orientation?.unlock?.(); if (document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {}); } catch {}
};

export const Panggung = ({ children }) => {
  const luar = useRef(null), [u, setU] = useState(null);
  useLayoutEffect(() => {
    const el = luar.current, jari = pakaiJari();
    // Papan ketik HP mengecilkan layar; selama mengetik susunannya dibiarkan.
    const ukur = () => { if (el.clientWidth && !(el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) setU({ ...susunPanggung(el.clientWidth, el.clientHeight, jari), W: el.clientWidth, H: el.clientHeight }); };
    ukur(); const ro = new ResizeObserver(ukur); ro.observe(el);
    const kunci = [document.documentElement, document.body], lama = kunci.map(x => x.style.overflow); kunci.forEach(x => { x.style.overflow = 'hidden'; });
    return () => { ro.disconnect(); kunci.forEach((x, i) => { x.style.overflow = lama[i]; }); keluarLayar(); };
  }, []);
  return createPortal(
    <div ref={luar} className="mp mp-luar" data-panggung={u ? (u.putar ? 'putar' : 'lurus') : ''}>
      {u && <Ukuran.Provider value={u}>
        <div className="mp-layar" data-putar={u.putar || undefined} style={{ width: u.w, height: u.h, transform: u.putar ? `translateX(${u.W}px) rotate(90deg)` : u.h < u.H ? `translateY(${(u.H - u.h) / 2}px)` : undefined }}>{children}</div>
      </Ukuran.Provider>}
    </div>, document.body);
};

/* Lembar di atas panggung. `jenis`: 'soal' dan 'lebar' lebih lebar dari biasanya. */
export const Lembar = ({ label, onTutup, jenis, children }) => {
  const ref = useRef(null), tutup = useRef(onTutup); tutup.current = onTutup;
  useEffect(() => {
    ref.current?.focus();
    // Kalau ada dua lembar bertumpuk, Escape hanya menutup yang paling atas.
    const on = (e) => { if (e.key === 'Escape' && [...document.querySelectorAll('.mp-lembar')].pop()?.contains(ref.current)) tutup.current?.(); };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  }, []);
  return (
    <div className="mp-lembar" data-jenis={jenis} onClick={() => onTutup?.()}>
      <div role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref} style={{ outline: 'none' }} onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  );
};
