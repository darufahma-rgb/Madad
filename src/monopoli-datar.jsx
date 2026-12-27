/* Papan pixel 2D Talqeeh Boardgame: cadangan untuk perangkat yang tidak bisa menampilkan papan 3D (monopoli-3d.js). */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { t } from './i18n.js';
import { TokohTim, warnaTim } from './kompetisi-art.jsx';
import { petakPeta } from './monopoli-peta.js';
import { useGerakPapan, Merek } from './monopoli-art.jsx';
import { le } from './monopoli-uang.js';
import { tahapPohon } from './monopoli.js';
import { SKALA, W, D, S, LEBAR, TINGGI, LATAR, SUDUT, titik, kotak, diPetak, lukisPapan, kamera } from './monopoli-papan.js';

const GayaDatar = () => <style>{`
.mp-datar-judul { --garis: #08150f; font-weight: 800; font-style: italic; text-transform: uppercase; line-height: .92; -webkit-text-stroke: .16em var(--garis); paint-order: stroke fill; }
.mp-dunia { position: absolute; left: 0; top: 0; transform-origin: 0 0; transition: transform .55s cubic-bezier(.3,.7,.3,1); }
.mp-dunia[data-tahan] { transition: none; }
.mp-nama { position: absolute; transform: translate(-50%, -50%); display: grid; justify-items: center; font-family: var(--huruf); font-size: 104px; line-height: .86; letter-spacing: .01em; color: #fff; text-transform: uppercase; text-align: center; white-space: nowrap; pointer-events: none; -webkit-text-stroke: 14px #0a3d2b; paint-order: stroke fill; text-shadow: 0 4px 0 #0a3d2b, 0 8px 0 #0a3d2b, 0 12px 0 #0a3d2b, 0 16px 0 #06281c; }
.mp-nama b { display: block; margin-top: 12px; font-weight: 400; font-size: 64px; color: #ffc322; } .mp-nama .lambang { width: 190px; height: 190px; margin-bottom: -14px; }
.mp-label { position: absolute; left: 0; top: 0; transform-origin: 0 0; display: flex; flex-direction: column; align-items: center; padding: 5px 3px; color: #0c2a1f; line-height: 1; text-align: center; cursor: pointer; }
.mp-label span { font-weight: 700; text-transform: uppercase; font-size: 11.8px; letter-spacing: -.03em; max-width: 100%; }
.mp-label b { font-size: 17px; font-weight: 800; }
.mp-label:not([data-depan]) { flex-direction: column-reverse; justify-content: flex-end; gap: 3px; }
.mp-label[data-depan] { justify-content: flex-end; gap: 3px; }
.mp-label[data-pojok] span { font-size: 17px; font-weight: 800; }
.mp-label:focus-visible { outline: 5px solid #3ecf8e; outline-offset: -5px; }
.mp-warga { position: absolute; left: 0; top: 0; pointer-events: none; animation: mp-santai linear infinite alternate; transform: translate(var(--x), var(--y)); }
.mp-warga > span { transform: translate(-50%, -96%); }
.mp-pion { position: absolute; left: 0; top: 0; cursor: pointer; transition: transform .2s linear; }
.mp-pion[data-giliran] { filter: drop-shadow(0 0 0 #fff) drop-shadow(0 0 7px #fff6cf); }
.mp-lompat { display: block; animation: mp-lompat .22s ease-out; }
.mp-lompat > span { transform: translate(-50%, -96%); }
.mp-warga > span, .mp-lompat > span { position: absolute; width: max-content; }
.mp-tuju { position: absolute; transform: translate(-50%, -100%); min-width: 46px; padding: 5px 8px; border: 3px solid #08150f; border-radius: 10px; background: #fffaf0; color: #0c2a1f; font-size: 24px; line-height: 1; font-weight: 800; text-align: center; pointer-events: none; z-index: 5000; }
.mp-tuju[data-pilih] { background: #fbd56f; font-size: 34px; padding: 7px 12px; animation: mp-apung 1s ease-in-out infinite alternate; }

@keyframes mp-santai { from { transform: translate(var(--x), var(--y)); } to { transform: translate(var(--x2), var(--y2)); } }
@keyframes mp-lompat { 0%, 100% { transform: none; } 50% { transform: translateY(-34px); } }
@keyframes mp-apung { to { transform: translate(-50%, calc(-100% - 12px)); } }
@media (prefers-reduced-motion: reduce) { .mp-warga, .mp-lompat, .mp-tuju { animation: none !important; } .mp-pion, .mp-dunia { transition: none; } }
`}</style>;

const useKanvas = (opsi, kunci) => {
  const ref = useRef(null);
  useLayoutEffect(() => { if (ref.current) lukisPapan(ref.current, opsi); }, [kunci]);
  return ref;
};

// Orang yang lalu-lalang di tengah kota: [kode, putri, dari, ke, detik]
const WARGA = [['kmm', 0, [86, 112], [112, 118], 9], ['kmj', 1, [108, 68], [124, 71], 11], ['gamajatim', 0, [60, 88], [66, 108], 10], ['kpmjb', 1, [126, 84], [120, 70], 12]];
const kePx = (p) => titik(...p).map(n => n * SKALA);
const SELA = { 1: [[0, 0]], 2: [[-7, -2], [7, 2]], 3: [[-9, -2], [0, 5], [9, -2]], 4: [[-9, -3], [9, -3], [-5, 5], [7, 6]] };

const PapanDatar = ({ s, posisi, tuju = {}, pilih = -1, tanda = {}, fokus: fokusPetak, sisa, seluruh, onPetak, onTokoh, kendali }) => {
  const PETAK = petakPeta(s.peta), fokus = fokusPetak.map(i => diPetak(i));
  const ref = useRef(null);
  const [u, setU] = useState({ w: 0, h: 0 });
  const [geser, setGeser] = useState([0, 0]), [zum, setZum] = useState(1);
  const perbesar = (k) => setZum(z => Math.min(2.4, Math.max(0.35, z * k)));
  useEffect(() => { if (kendali) kendali.current = { zum: perbesar }; }, []);
  const jauh = useGerakPapan(ref, { zum: perbesar, geser: (x0, y0, x1, y1) => setGeser(([a, b]) => [a + x1 - x0, b + y1 - y0]) });
  useEffect(() => {
    const el = ref.current, ukur = () => setU({ w: el.clientWidth, h: el.clientHeight });
    ukur();
    const ro = new ResizeObserver(ukur); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const warna = useMemo(() => s.pemain.map(p => warnaTim(p.rupa.kode)), [s.materi]);
  const kanvas = useKanvas({ milik: s.milik, warna, tuju, pilih, petak: PETAK, pohon: tahapPohon(s) }, JSON.stringify([s.milik, tuju, pilih, tahapPohon(s)]));
  const kunciFokus = JSON.stringify([fokus, seluruh]);
  useEffect(() => setGeser([0, 0]), [kunciFokus]);
  const k = u.w ? kamera(seluruh ? SUDUT : fokus, { ...u, ...sisa }, seluruh ? { min: 0.1, maks: 0.8, lega: 60 } : { min: 0.42, maks: u.w > 700 ? 1.15 : 0.92, lega: 210 }) : { x: 0, y: 0, z: 0.6 };
  // Zoom berpusat di tengah ruang yang tidak tertutup panel.
  const px = u.w / 2, py = (sisa.atas + u.h - sisa.bawah) / 2, z = k.z * zum, kx = px + (k.x - px) * zum + geser[0], ky = py + (k.y - py) * zum + geser[1];
  return (
    <div ref={ref} className="mp-dunia-luar" data-datar style={{ background: LATAR }}
      onClickCapture={e => { if (jauh.current) { e.stopPropagation(); e.preventDefault(); } }}>
      <GayaDatar/>
      <div className="mp-dunia" data-tahan={geser[0] || geser[1] ? 1 : undefined} style={{ width: LEBAR * SKALA, height: TINGGI * SKALA, transform: `translate(${kx}px, ${ky}px) scale(${z})` }}>
        <canvas ref={kanvas} aria-hidden="true" style={{ width: LEBAR * SKALA, height: TINGGI * SKALA, imageRendering: 'pixelated', display: 'block', maxWidth: 'none' }}/>
        <span className="mp-nama" aria-hidden="true" style={{ left: kePx([S / 2, S / 2])[0], top: kePx([S / 2, S / 2])[1] + 40, zIndex: 40 }}><Merek nama="lambang" className="lambang"/><span>Talqeeh<b>Boardgame</b></span></span>
        {PETAK.map((p, i) => {
          const q = kotak(i), datar = q.sisi % 2 === 0, m = s.milik[i], depan = q.sisi === 0 || q.sisi === 3;
          const [x, y] = kePx(datar ? [q.u, q.v] : [q.u, q.v + q.h]);
          return (
            <button key={i} type="button" className="mp-label" data-petak={i} data-depan={depan || undefined} data-pojok={q.pojok || undefined} onClick={() => onPetak(i)}
              style={{ width: (q.pojok ? D : W) * SKALA, height: D * SKALA, transform: datar ? `matrix(1,.5,-1,.5,${x},${y})` : `matrix(1,-.5,1,.5,${x},${y})` }}
              aria-label={[t(p.nama), p.harga && !m ? `${le(p.harga)} LE` : '', m ? t('rumah belajar {nama}, {n} lantai', { nama: s.pemain[m.p].nama, n: m.lantai }) : ''].filter(Boolean).join(', ')}>
              <span>{t(p.nama)}</span>{p.harga && !m && <b>{le(p.harga)}</b>}
            </button>
          );
        })}
        {WARGA.map(([kode, putri, a, b, dtk], i) => {
          const [x, y] = kePx(a), [x2, y2] = kePx(b);
          return <span key={i} aria-hidden="true" className="mp-warga" style={{ '--x': `${x}px`, '--y': `${y}px`, '--x2': `${x2}px`, '--y2': `${y2}px`, animationDuration: `${dtk}s`, zIndex: Math.round(Math.max(y, y2)) }}><TokohTim kode={kode} putri={!!putri} size={19 * SKALA} bob/></span>;
        })}
        {Object.entries(tanda).map(([i, x]) => { const [a, b] = kePx(diPetak(+i)); return <span key={`t${i}`} aria-hidden="true" className="mp-tuju" style={{ left: a, top: b - (x.naik ? 52 : 30), background: x.latar, color: x.huruf }}>{x.teks}</span>; })}
        {Object.entries(tuju).filter(([, teks]) => teks).map(([i, teks]) => { const [x, y] = kePx(diPetak(+i)); return <span key={i} aria-hidden="true" className="mp-tuju" data-pilih={+i === pilih || undefined} style={{ left: x, top: y - 62 }}>{teks}</span>; })}
        {s.pemain.map((p, n) => {
          if (p.keluar) return null;
          const serumah = s.pemain.map((q, j) => j).filter(j => !s.pemain[j].keluar && posisi[j] === posisi[n]), [dx, dy] = SELA[serumah.length][serumah.indexOf(n)];
          const [x, y] = kePx(diPetak(posisi[n], D / 2 + 1));
          return (
            <span key={n} className="mp-pion" data-pion={n} onClick={() => onTokoh?.(n)} data-giliran={n === s.giliran || undefined} style={{ transform: `translate(${x + dx * SKALA}px, ${y + (dy + 5) * SKALA}px)`, zIndex: Math.round(y + dy * SKALA) + 20 }}>
              <span key={posisi[n]} className="mp-lompat"><TokohTim kode={p.rupa.kode} putri={p.rupa.putri} size={24 * SKALA} bob={n === s.giliran}/></span>
            </span>
          );
        })}
      </div>
    </div>
  );
};
export default PapanDatar;
