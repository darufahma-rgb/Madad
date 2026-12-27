/* Tampilan Talqeeh Boardgame: papan 3D (monopoli-3d.js, dimuat saat bermain), gambar cetakannya (monopoli-lembar.js), dan
   gayanya (monopoli-gaya.js). Tokohnya sama dengan Piala Talqeeh (kompetisi-art.jsx). */
import '@fontsource/lilita-one/latin.css';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import { petaTim, warnaTim } from './kompetisi-art.jsx';
import { petaTokoh } from './components/heir-sprites.jsx';
import { potong } from './monopoli-lembar.js';
import { GAYA } from './monopoli-gaya.js';
import { PETA, petaAda, petakPeta } from './monopoli-peta.js';

const PapanDatar = lazy(() => import('./monopoli-datar.jsx'));

// Elemennya harus persegi, misalnya "h-8 w-8".
export const IkonPetak = ({ nama, className = '', style }) => <span aria-hidden="true" className={`block bg-no-repeat ${className}`} style={{ ...potong('ikon', nama), ...style }}/>;
// Gambar khas Talqeeh: 'duktur', 'wajah' (wajah duktur), 'lambang', 'panen', 'pohon0'..'pohon5'.
export const Merek = ({ nama, className = '', style }) => <span aria-hidden="true" className={`block bg-no-repeat ${className}`} style={{ ...potong('merek', nama), ...style }}/>;
export const Tokoh3d = ({ rupa, size, dim, className = '' }) => <span aria-hidden="true" className={`block max-w-full shrink-0 bg-no-repeat ${className}`} style={{ ...potong(rupa.putri ? 'putri' : 'putra', rupa.kode), width: size, height: size, filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 }}/>;
// Foto wajah dari papan 3D; sebelum papannya siap memakai gambar utuhnya.
export const Wajah = ({ foto, rupa, size, dim }) => (foto ? <img src={foto} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%', filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 }}/> : <Tokoh3d rupa={rupa} size={size} dim={dim}/>);
export const TombolBesar = ({ children, ...x }) => <button type="button" className="mp-besar" {...x}><span>{children}</span></button>;
export const GayaMonopoli = () => <style>{GAYA}</style>;

// Orang yang lalu-lalang di kota: [kode, putri, dari, ke]
const WARGA = [['kmm', 0, [-2.2, 3.55], [1.5, 3.6]], ['kmj', 1, [2.9, 1.3], [2.9, 2.3]], ['gamajatim', 0, [-3.0, 0.6], [-3.1, 2.4]], ['kpmjb', 1, [1.6, -0.2], [1.62, 1.05]], ['fosgama', 0, [-1.6, -1.35], [0.4, -1.45]]];
export const tokoh3d = (kode, putri) => { const { rows, colors } = petaTim(kode, !!putri); return { baris: rows, warna: colors }; };
// Duktur Talqeeh: imamah merah putih dan jubah hijau berlis emas, sama dengan maskot di simulasi syafawi (duktur-mascot.jsx).
export const duktur3d = () => { const { rows, colors } = petaTokoh({ c: '#0f6244', hat: 'turban', face: 'full', beard: 'dark' }); return { baris: rows, warna: { ...colors, l: '#e9c46a', b: '#0a3d2b' } }; };

export const siapkanDunia = async (kanvas, pemain, diam, peta) => {
  const [{ Dunia }] = await Promise.all([import('./monopoli-3d.js'), document.fonts?.load('40px "Lilita One"').catch(() => {})]);
  return new Dunia(kanvas, { t, diam, peta, duktur: duktur3d(), tokoh: pemain.map(p => tokoh3d(p.rupa.kode, p.rupa.putri)), warna: pemain.map(p => warnaTim(p.rupa.kode)), warga: WARGA.map(([kode, putri, dari, ke]) => ({ ...tokoh3d(kode, putri), dari, ke })) });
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
    siapkanDunia(el, s.pemain, window.matchMedia('(prefers-reduced-motion: reduce)').matches, s.peta).then(d => {
      if (batal) return d.tutup();
      dunia.current = d;
      const ukur = () => { const l = luar.current; if (l) d.ukur(l.clientWidth, l.clientHeight); };
      ukur(); ro = new ResizeObserver(ukur); ro.observe(luar.current);
      d.atur(kini.current); d.jalankan(); setKeadaan('siap'); kini.current.onWajah?.(d.wajah);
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
    <div ref={luar} className="mp-dunia-luar" style={{ background: PETA[petaAda(s.peta)].latar }}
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
        {petakPeta(s.peta).map((p, i) => { const m = s.milik[i]; return <li key={i}><button type="button" data-petak={i} onClick={() => onPetak(i)}>{[t(p.nama), p.harga && !m ? `${p.harga} LE` : '', m ? t('rumah belajar {nama}, {n} lantai', { nama: s.pemain[m.p].nama, n: m.lantai }) : ''].filter(Boolean).join(', ')}</button></li>; })}
      </ul>
    </div>
  );
};
