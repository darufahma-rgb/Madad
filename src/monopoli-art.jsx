/* Tampilan Talqeeh Boardgame: papan 3D (monopoli-3d.js, dimuat saat bermain), lembar gambarnya (monopoli-lembar.js), dan
   gayanya (monopoli-gaya.js). Warna kekeluargaannya sama dengan Piala Talqeeh (kompetisi-art.jsx). */
import '@fontsource/poppins/latin-700.css';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import { warnaTim } from './kompetisi-art.jsx';
import { kelas } from './monopoli.js';
import { LEMBAR, MODEL, alamat, alamatKartu, namaTokoh, potong } from './monopoli-lembar.js';
import { GAYA } from './monopoli-gaya.js';
import { PETA, petaAda, petakPeta } from './monopoli-peta.js';
import { le } from './monopoli-uang.js';
import { titikDiPanggung } from './monopoli-letak.js';
import { IKON } from './monopoli-ikon.js';
import { lukisSendiri, rupaSendiri, useSendiri } from './monopoli-sendiri.js';

const PapanDatar = lazy(() => import('./monopoli-datar.jsx'));

// Ikon garis (monopoli-ikon.js). Elemennya persegi, misalnya "h-8 w-8"; warnanya ikut --ikon atau warna teks di sekitarnya.
export const IkonPetak = ({ nama, className = '', style }) => <span aria-hidden="true" className={`mp-ikon ${className}`} style={style}><svg viewBox="0 0 24 24"><path d={IKON[nama] || IKON.mulai}/></svg></span>;
// Gambar khas Talqeeh: 'duktur', 'wajah' (wajah duktur), 'lambang', 'panen', 'pohon0'..'pohon5'.
export const Merek = ({ nama, className = '', style }) => <span aria-hidden="true" className={`block bg-no-repeat ${className}`} style={{ ...potong('merek', nama), ...style }}/>;
// Karakter pemain `p` (punya `keahlian` dan `putri` atau `rupa.putri`), seluruh badan atau kepalanya saja. Karakter buatan
// sendiri digambar dari pilihannya (`rupa.sendiri`), yang lain potongan lembar.
const gayaRedup = (dim) => ({ filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 });
export const namaKarakter = (p) => namaTokoh(p.keahlian, p.putri ?? p.rupa?.putri);
const useFoto = (p, bagian) => { const [rupa, g] = useSendiri(p); return !rupa ? potong(bagian === 'badan' ? 'tokoh' : 'muka', namaKarakter(p)) : g ? { backgroundImage: `url(${g[bagian]})`, backgroundSize: '100% 100%' } : {}; };
export const Tokoh3d = ({ p, size, dim, className = '' }) => <span aria-hidden="true" className={`block max-w-full shrink-0 bg-no-repeat ${className}`} style={{ ...useFoto(p, 'badan'), width: size, height: size, ...gayaRedup(dim) }}/>;
export const Wajah = ({ p, dim }) => <span aria-hidden="true" className="mp-muka-foto" style={{ ...useFoto(p, 'muka'), ...gayaRedup(dim) }}/>;
/* Kartu karakter: gambar satu badan penuh di atas warna tingkatnya, untuk profil, pilihan karakter, dan pengumuman menang atau kalah.
   Ukurannya dari className. Karakter buatan sendiri cuma punya satu pose. */
export const Potret = ({ p, pose = 'biasa', className = '' }) => {
  const sendiri = p.keahlian === 'sendiri';
  return <span aria-hidden="true" className={`mp-potret ${className}`} data-tingkat={kelas(p)} data-pose={pose} style={sendiri ? undefined : { '--foto': `url(${alamatKartu(namaKarakter(p), pose)})` }}>{sendiri && <Tokoh3d p={p} size="100%" className="aspect-square"/>}</span>;
};
// Lambang kekeluargaan: bintang segi delapan dengan warna yang dipakai rumah belajarnya di papan.
export const LambangKeluarga = ({ kode, size = 56 }) => {
  const w = warnaTim(kode), id = `lk-${kode}`, bintang = (r) => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? r * 0.765 : r; return `${(32 + Math.cos(a) * q).toFixed(1)},${(32 + Math.sin(a) * q).toFixed(1)}`; }).join(' ');
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".42"/><stop offset=".55" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".22"/></linearGradient></defs>
      <polygon points={bintang(31)} fill="#a86f08"/><polygon points={bintang(29.5)} fill="#f2bd45"/><polygon points={bintang(24.5)} fill={w}/><polygon points={bintang(24.5)} fill={`url(#${id})`}/>
      <path d="M32 19 46 30.5 43 34l-1-.8V45H22V33.2l-1 .8-3-3.5z" fill="#fff"/><path d="M29 45v-7a3 3 0 0 1 6 0v7z" fill={w}/>
    </svg>
  );
};
export const GayaMonopoli = () => <style>{GAYA}</style>;

// Teman-teman yang menonton di tengah papan, dekat pohon dan Duktur: [x, z]. Yang tampil karakter yang tidak sedang dimainkan.
const WARGA = [[-4.25, 2.35], [-2.35, 4.25], [4.25, -2.35], [2.35, -4.25]];
const muat = (nama) => { const g = new Image(); g.src = alamat(nama); return g.decode().then(() => g); };
// Beberapa lembar gambar sekaligus: { kota: Image, ... }
export const muatLembar = async (...nama) => Object.fromEntries((await Promise.all(nama.map(muat))).map((g, i) => [nama[i], g]));
export const siapkanDunia = async (kanvas, pemain, diam, peta) => {
  const [{ Dunia }, gambar] = await Promise.all([import('./monopoli-3d.js'), muatLembar('tokoh', 'kota', 'merek'), Promise.all(['700 40px "Baloo 2"', '400 40px "Lilita One"'].map(x => document.fonts?.load(x))).catch(() => {})]);
  const tokoh = await Promise.all(pemain.map(p => { const r = rupaSendiri(p); return r ? lukisSendiri(r).then(g => g.kanvas, () => namaKarakter(p)) : namaKarakter(p); })), sisa = LEMBAR.tokoh.isi.filter(n => !tokoh.includes(n));
  const d = new Dunia(kanvas, { t, diam, peta, gambar, tokoh, warna: pemain.map(p => warnaTim(p.rupa.kode)), warga: WARGA.map(([x, z], i) => [sisa[i * 3 % sisa.length], x, z]) });
  pemain.forEach((p, i) => d.pasangAura(i, kelas(p)));
  // Bidak 3D menyusul sesudah papannya bisa dimainkan; sementara itu, dan kalau gagal, dipakai gambarnya.
  d.bidakSiap = tokoh.some(n => MODEL.includes(n)) ? import('./monopoli-tokoh3d.js').then(({ Bidak, muatModel }) => Promise.all(tokoh.map((n, i) => muatModel(n).then(isi => { if (isi && !d.ditutup) d.pasangModel(i, n, Bidak, isi); })))).catch(e => console.warn('Bidak 3D tidak bisa dimuat:', e)) : Promise.resolve();
  return d;
};

/* Jari dan roda tetikus di atas papan: geser dengan satu jari, zoom dengan dua jari atau roda. Dipakai papan 3D dan 2D.
   `geser(x0, y0, x1, y1)`, `zum(kali)`, `ketuk(x, y)`, dan `tahan(bool)` selama papannya sedang ditarik. */
export const useGerakPapan = (luar, aksi) => {
  const jari = useRef(new Map()), jauh = useRef(false), kini = useRef(aksi); kini.current = aksi;
  useEffect(() => {
    const el = luar.current; if (!el) return;
    const di = (e) => titikDiPanggung(e.clientX, e.clientY, el.getBoundingClientRect(), !!el.closest('[data-putar]')), peta = jari.current;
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
      d.atur(kini.current); d.jalankan(); setKeadaan('siap');
    }).catch(err => { console.warn('Papan 3D tidak bisa dibuka:', err); if (!batal) setKeadaan('datar'); });
    return () => { batal = true; ro?.disconnect(); el.removeEventListener('webglcontextlost', hilang); dunia.current?.tutup(); dunia.current = null; };
  }, []);
  useEffect(() => { dunia.current?.atur(props); });
  const zum = (k) => dunia.current?.perbesar(k);
  useEffect(() => { if (props.kendali) props.kendali.current = { zum, pas: () => dunia.current?.pulang(true) }; }, []);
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
