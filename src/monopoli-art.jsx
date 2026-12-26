/* Tampilan Monopoli Imtihan: papan 3D (monopoli-3d.js, dimuat saat bermain), ikon pixel (monopoli-gambar.js), dan gayanya
   (monopoli-gaya.js). Tokohnya sama dengan Piala Talqeeh (kompetisi-art.jsx). */
import '@fontsource/lilita-one/latin.css';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import { TokohTim, petaTim, warnaTim } from './kompetisi-art.jsx';
import { GAMBAR, WARNA } from './monopoli-gambar.js';
import { GAYA } from './monopoli-gaya.js';
import { PETAK } from './monopoli.js';

const PapanDatar = lazy(() => import('./monopoli-datar.jsx'));

const persegi = (baris, warna) => baris.flatMap((b, y) => {
  const out = [];
  for (let x = 0; x < b.length;) {
    let w = 1; while (b[x + w] === b[x]) w++;
    if (warna[b[x]]) out.push(<rect key={`${x}-${y}`} x={x} y={y} width={w + 0.02} height={1.02} fill={warna[b[x]]}/>);
    x += w;
  }
  return out;
});
const SIAP = {};
export const IkonPetak = ({ nama, className, style }) => (
  <svg viewBox={`0 0 ${GAMBAR[nama][0].length} ${GAMBAR[nama].length}`} preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" aria-hidden="true" className={className} style={style}>
    {SIAP[nama] ||= persegi(GAMBAR[nama], WARNA)}
  </svg>
);
// Foto tokoh dari papan 3D; sebelum papannya siap memakai gambar pixelnya.
export const Wajah = ({ foto, rupa, size, dim }) => (foto ? <img src={foto} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%', filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 }}/> : <TokohTim kode={rupa.kode} putri={rupa.putri} size={size} dim={dim}/>);
// Gambar utuh tokoh, disimpan selama aplikasi terbuka supaya halaman hasil bisa memakainya setelah papannya ditutup.
const badan = new Map(), kunciRupa = (r) => `${r.kode}-${r.putri ? 1 : 0}`;
export const Tokoh3d = ({ rupa, size, dim, bob }) => (badan.has(kunciRupa(rupa)) ? <img src={badan.get(kunciRupa(rupa))} alt="" draggable={false} width={size} height={size} style={{ filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 }}/> : <TokohTim kode={rupa.kode} putri={rupa.putri} size={size * 0.8} dim={dim} bob={bob}/>);
export const TombolBesar = ({ children, ...x }) => <button type="button" className="mp-besar" {...x}><span>{children}</span></button>;
export const GayaMonopoli = () => <style>{GAYA}</style>;

// Orang yang lalu-lalang di kota: [kode, putri, dari, ke]
const WARGA = [['kmm', 0, [-2.2, 3.55], [1.5, 3.6]], ['kmj', 1, [2.3, 1.2], [2.35, 3.0]], ['gamajatim', 0, [-3.0, 0.6], [-3.1, 2.4]], ['kpmjb', 1, [1.9, 0.2], [2.4, 2.1]], ['fosgama', 0, [-1.6, -1.35], [0.4, -1.45]]];
const tokoh3d = (kode, putri) => { const { rows, colors } = petaTim(kode, !!putri); return { baris: rows, warna: colors }; };

export const siapkanDunia = async (kanvas, pemain, diam) => {
  const [{ Dunia }] = await Promise.all([import('./monopoli-3d.js'), document.fonts?.load('40px "Lilita One"').catch(() => {})]);
  return new Dunia(kanvas, { t, diam, tokoh: pemain.map(p => tokoh3d(p.rupa.kode, p.rupa.putri)), warna: pemain.map(p => warnaTim(p.rupa.kode)), warga: WARGA.map(([kode, putri, dari, ke]) => ({ ...tokoh3d(kode, putri), dari, ke })) });
};

/* `fokus`: petak yang harus kelihatan. `sisa`: tinggi layar yang tertutup info pemain (atas) dan panel (bawah). */
export const Papan = (props) => {
  const { s, onPetak } = props, luar = useRef(null), kanvas = useRef(null), dunia = useRef(null), jari = useRef(null), kini = useRef(props);
  const [keadaan, setKeadaan] = useState('muat');   // muat → siap, atau datar kalau perangkatnya tidak bisa 3D
  kini.current = props;
  useEffect(() => {
    let batal = false, ro;
    const el = kanvas.current, hilang = (e) => { e.preventDefault(); setKeadaan('datar'); };
    el.addEventListener('webglcontextlost', hilang);
    siapkanDunia(el, s.pemain, window.matchMedia('(prefers-reduced-motion: reduce)').matches).then(d => {
      if (batal) return d.tutup();
      dunia.current = d;
      const ukur = () => { d.ukur(luar.current.clientWidth, luar.current.clientHeight); };
      ukur(); ro = new ResizeObserver(ukur); ro.observe(luar.current);
      d.atur(kini.current); d.jalankan(); setKeadaan('siap'); s.pemain.forEach((p, i) => badan.set(kunciRupa(p.rupa), d.badan[i])); kini.current.onWajah?.(d.wajah);
    }).catch(err => { console.warn('Papan 3D tidak bisa dibuka:', err); if (!batal) setKeadaan('datar'); });
    return () => { batal = true; ro?.disconnect(); el.removeEventListener('webglcontextlost', hilang); dunia.current?.tutup(); dunia.current = null; };
  }, []);
  useEffect(() => { dunia.current?.atur(props); });
  const kunciFokus = JSON.stringify([props.fokus, props.seluruh]);
  useEffect(() => { dunia.current?.pulang(); }, [kunciFokus]);   // papan yang digeser kembali ke tokoh begitu gilirannya jalan

  if (keadaan === 'datar') return <Suspense fallback={<div className="mp-dunia-luar"/>}><PapanDatar {...props}/></Suspense>;
  const di = (e) => { const r = luar.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const lepas = (e, batal) => {
    const a = jari.current, d = dunia.current; jari.current = null; if (d) d.ditarik = false;
    if (!a || a.jauh || batal || !d) return;
    const i = d.petakDi(...di(e)); if (i >= 0) onPetak(i);
  };
  return (
    <div ref={luar} className="mp-dunia-luar"
      onPointerDown={e => { jari.current = { awal: di(e), lalu: di(e) }; }}
      onPointerMove={e => {
        const a = jari.current, d = dunia.current, p = di(e); if (!a || !d) return;
        if (!a.jauh) { if (Math.hypot(p[0] - a.awal[0], p[1] - a.awal[1]) < 8) return; a.jauh = true; d.ditarik = true; e.currentTarget.setPointerCapture?.(e.pointerId); }
        d.tarik(...a.lalu, ...p); a.lalu = p;
      }}
      onPointerUp={e => lepas(e)} onPointerCancel={e => lepas(e, true)}>
      <canvas ref={kanvas} aria-hidden="true"/>
      {keadaan === 'muat' && <p className="mp-siap" role="status">{t('Menyiapkan papan…')}</p>}
      <ul className="sr-only">
        {PETAK.map((p, i) => { const m = s.milik[i]; return <li key={i}><button type="button" data-petak={i} onClick={() => onPetak(i)}>{[t(p.nama), p.harga && !m ? `${p.harga} LE` : '', m ? t('rumah belajar {nama}, {n} lantai', { nama: s.pemain[m.p].nama, n: m.lantai }) : ''].filter(Boolean).join(', ')}</button></li>; })}
      </ul>
    </div>
  );
};
