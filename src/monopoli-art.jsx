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
import { le } from './monopoli-uang.js';

const PapanDatar = lazy(() => import('./monopoli-datar.jsx'));

// Elemennya harus persegi, misalnya "h-8 w-8".
export const IkonPetak = ({ nama, className = '', style }) => <span aria-hidden="true" className={`block bg-no-repeat ${className}`} style={{ ...potong('ikon', nama), ...style }}/>;
// Gambar khas Talqeeh: 'duktur', 'wajah' (wajah duktur), 'lambang', 'panen', 'pohon0'..'pohon5'.
export const Merek = ({ nama, className = '', style }) => <span aria-hidden="true" className={`block bg-no-repeat ${className}`} style={{ ...potong('merek', nama), ...style }}/>;
export const Tokoh3d = ({ rupa, size, dim, className = '' }) => <span aria-hidden="true" className={`block max-w-full shrink-0 bg-no-repeat ${className}`} style={{ ...potong(rupa.putri ? 'putri' : 'putra', rupa.kode), width: size, height: size, filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 }}/>;
// Foto wajah dari papan 3D; sebelum papannya siap memakai gambar utuhnya.
export const Wajah = ({ foto, rupa, size, dim }) => (foto ? <img src={foto} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%', filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 }}/> : <Tokoh3d rupa={rupa} size={size} dim={dim}/>);
export const GayaMonopoli = () => <style>{GAYA}</style>;

// Orang yang lalu-lalang di kota: [kode, putri, dari, ke]
const WARGA = [['kmm', 0, [-1.3, 3.3], [1.5, 3.25]], ['kmj', 1, [3.0, 1.75], [2.5, 2.7]], ['gamajatim', 0, [-2.85, 1.5], [-2.85, 2.4]], ['kpmjb', 1, [4.05, 1.5], [3.95, 2.75]], ['fosgama', 0, [-0.6, 3.55], [2.7, 3.95]]];
export const tokoh3d = (kode, putri) => { const { rows, colors } = petaTim(kode, !!putri); return { baris: rows, warna: colors }; };
// Duktur Talqeeh: imamah merah putih dan jubah hijau berlis emas, sama dengan maskot di simulasi syafawi (duktur-mascot.jsx).
export const duktur3d = () => { const { rows, colors } = petaTokoh({ c: '#0f6244', hat: 'turban', face: 'full', beard: 'dark' }); return { baris: rows, warna: { ...colors, l: '#e9c46a', b: '#0a3d2b' } }; };

const muatLogo = () => { const g = new Image(); g.src = '/assets/talqeeh-logo.png'; return g.decode().then(() => g, () => null); };
export const siapkanDunia = async (kanvas, pemain, diam, peta) => {
  const [{ Dunia }, logo] = await Promise.all([import('./monopoli-3d.js'), muatLogo(), document.fonts?.load('40px "Lilita One"').catch(() => {})]);
  return new Dunia(kanvas, { t, diam, peta, logo, duktur: duktur3d(), tokoh: pemain.map(p => tokoh3d(p.rupa.kode, p.rupa.putri)), warna: pemain.map(p => warnaTim(p.rupa.kode)), warga: WARGA.map(([kode, putri, dari, ke]) => ({ ...tokoh3d(kode, putri), dari, ke })) });
};

/* Jari dan roda tetikus di atas papan: geser dengan satu jari, zoom dengan dua jari atau roda. Dipakai papan 3D dan 2D.
   `geser(x0, y0, x1, y1)`, `zum(kali)`, `ketuk(x, y)`, dan `tahan(bool)` selama papannya sedang ditarik. */
export const useGerakPapan = (luar, aksi) => {
  const jari = useRef(new Map()), jauh = useRef(false), kini = useRef(aksi); kini.current = aksi;
  useEffect(() => {
    const el = luar.current; if (!el) return;
    const di = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, peta = jari.current;
    const jarak = () => { const [a, b] = [...peta.values()]; return Math.hypot(a.lalu[0] - b.lalu[0], a.lalu[1] - b.lalu[1]); };
    const turun = (e) => { if (!peta.size) jauh.current = false; peta.set(e.pointerId, { awal: di(e), lalu: di(e) }); if (peta.size > 1) { jauh.current = true; kini.current.tahan?.(true); } };
    const gerak = (e) => {
      const a = peta.get(e.pointerId), p = di(e); if (!a) return;
      if (peta.size > 1) { const lama = jarak(); a.lalu = p; if (lama > 10) kini.current.zum(Math.min(1.25, Math.max(0.8, jarak() / lama))); return; }
      if (!jauh.current) { if (Math.hypot(p[0] - a.awal[0], p[1] - a.awal[1]) < 8) return; jauh.current = true; kini.current.tahan?.(true); el.setPointerCapture?.(e.pointerId); }
      kini.current.geser(...a.lalu, ...p); a.lalu = p;
    };
    const naik = (e) => { const a = peta.get(e.pointerId); peta.delete(e.pointerId); if (peta.size) return; kini.current.tahan?.(false); if (a && !jauh.current && e.type === 'pointerup') kini.current.ketuk?.(...di(e)); };
    const roda = (e) => { e.preventDefault(); kini.current.zum(Math.exp(-Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * (e.ctrlKey ? 0.01 : 0.0022))); };
    const daftar = [['pointerdown', turun], ['pointermove', gerak], ['pointerup', naik], ['pointercancel', naik]]; daftar.forEach(([n, f]) => el.addEventListener(n, f)); el.addEventListener('wheel', roda, { passive: false });
    return () => { daftar.forEach(([n, f]) => el.removeEventListener(n, f)); el.removeEventListener('wheel', roda); };
  }, []);
  return jauh;
};

/* `fokus`: petak yang harus kelihatan. `sisa`: bagian layar yang tertutup: atas, bawah, kiri, kanan.
   `kendali.current.zum(kali)` diisi papan ini, dipakai tombol zoom. `onTokoh(nomor atau 'duktur')`: tokohnya diketuk. */
export const Papan = (props) => {
  const { s, onPetak } = props, luar = useRef(null), kanvas = useRef(null), dunia = useRef(null), kini = useRef(props);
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
  const zum = (k) => dunia.current?.perbesar(k);
  useEffect(() => { if (props.kendali) props.kendali.current = { zum }; }, []);
  useGerakPapan(luar, { zum, geser: (...x) => dunia.current?.tarik(...x), tahan: (v) => { if (dunia.current) dunia.current.ditarik = v; }, ketuk: (x, y) => {
    const d = dunia.current; if (!d) return; const n = d.tokohDi(x, y); if (n !== -1 && kini.current.onTokoh) return kini.current.onTokoh(n);
    const i = d.petakDi(x, y); if (i >= 0) kini.current.onPetak(i);
  } });
  const kunciFokus = JSON.stringify([props.fokus, props.seluruh]);
  useEffect(() => { dunia.current?.pulang(); }, [kunciFokus]);   // papan yang digeser kembali ke tokoh begitu gilirannya jalan

  if (keadaan === 'datar') return <Suspense fallback={<div className="mp-dunia-luar"/>}><PapanDatar {...props}/></Suspense>;
  return (
    <div ref={luar} className="mp-dunia-luar" style={{ background: PETA[petaAda(s.peta)].latar }}>
      <canvas ref={kanvas} aria-hidden="true"/>
      {keadaan === 'muat' && <p className="mp-siap" role="status">{t('Menyiapkan papan…')}</p>}
      <ul className="sr-only">
        {petakPeta(s.peta).map((p, i) => { const m = s.milik[i]; return <li key={i}><button type="button" data-petak={i} onClick={() => onPetak(i)}>{[t(p.nama), p.harga && !m ? `${le(p.harga)} LE` : '', m ? t('rumah belajar {nama}, {n} lantai', { nama: s.pemain[m.p].nama, n: m.lantai }) : ''].filter(Boolean).join(', ')}</button></li>; })}
      </ul>
    </div>
  );
};
