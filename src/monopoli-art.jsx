/* Tampilan Talqeeh Boardgame: papan 3D (monopoli-3d.js, dimuat saat bermain), lembar gambarnya (monopoli-lembar.js), dan
   gayanya (monopoli-gaya.js). Warna kekeluargaannya sama dengan Piala Talqeeh (kompetisi-art.jsx). */
import '@fontsource/poppins/latin-700.css';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import { Lambang, warnaTim } from './kompetisi-art.jsx';
import { kelas } from './monopoli.js';
import { VERSI, IKON3D, MODEL, WAJAH, alamat, alamatDada, alamatKartu, alamatWajah, letakWajah, namaSetelan, namaTokoh, pisahNama, potong, setelanKe } from './monopoli-lembar.js';
import { GAYA } from './monopoli-gaya.js';
import { PETA, petaAda, petakPeta } from './monopoli-peta.js';
import { le } from './monopoli-uang.js';
import { titikDiPanggung } from './monopoli-letak.js';
import { IKON } from './monopoli-ikon.js';
import { LUKISAN_LIONTIN } from './monopoli-liontin-art.jsx';
import { lukisSendiri, rupaSendiri, useSendiri } from './monopoli-sendiri.js';

const PapanDatar = lazy(() => import('./monopoli-datar.jsx'));

// Ikon: benda 3D berwarna (IKON3D), atau garis untuk tombol kendali (monopoli-ikon.js) yang warnanya ikut --ikon atau warna teks di
// sekitarnya. Elemennya harus persegi, misalnya "h-8 w-8".
const BERWARNA = new Set(IKON3D);
// Peta Rihlah, bekal terakhir petualangan: peta lipat berwarna dengan jalur dan tujuannya.
const PetaLipat = () => (
  <svg viewBox="0 0 48 48" strokeLinejoin="round" strokeLinecap="round">
    <path d="M5 12l12-5v30L5 42z" fill="#fff1c9"/><path d="M17 7l14 5v30l-14-5z" fill="#f2d48c"/><path d="M31 12l12-5v30l-12 5z" fill="#fff1c9"/>
    <path d="M5 31c5-3 8 1 12-1v7L5 42z" fill="#4fb8e8"/><path d="M31 12l12-5v9c-5 1-7 5-12 3z" fill="#5fc48b"/>
    <path d="M10 25c6-7 9 5 14 0s4-6 9-5" fill="none" stroke="#e2574c" strokeWidth="2.800" strokeDasharray=".1 5"/>
    <path d="M5 12l12-5 14 5 12-5v30l-12 5-14-5-12 5zM17 7v30M31 12v30" fill="none" stroke="#06231a" strokeWidth="2.400"/>
    <path d="M36 31c-5-6-6.500-8-6.500-11a6.500 6.500 0 0 1 13 0c0 3-1.500 5-6.500 11z" fill="#e2574c" stroke="#06231a" strokeWidth="2.200"/><circle cx="36" cy="20" r="2.300" fill="#fff"/>
  </svg>
);
// Token Talqeeh: keping hijau berbintang delapan.
const KepingToken = () => (
  <svg viewBox="0 0 48 48" strokeLinejoin="round">
    <circle cx="24" cy="26" r="19" fill="#0a6b49" stroke="#06231a" strokeWidth="2.600"/><circle cx="24" cy="22.500" r="19" fill="#2fc98a" stroke="#06231a" strokeWidth="2.600"/>
    <path d="M9.500 17a15.500 15.500 0 0 1 29 0" fill="none" stroke="#a8f3cf" strokeWidth="3" strokeLinecap="round"/>
    <path d="M24 10.500l3.500 4.500 5.700-.8-.8 5.700 4.500 3.500-4.500 3.500.8 5.700-5.700-.8-3.500 4.500-3.500-4.500-5.700.8.8-5.700-4.500-3.500 4.500-3.500-.8-5.700 5.700.8z" fill="#ffd34d" stroke="#06231a" strokeWidth="2.200" transform="translate(0 -.5)"/>
  </svg>
);
const LUKISAN = { petarihlah: PetaLipat, token: KepingToken, ...LUKISAN_LIONTIN };
export const IkonPetak = ({ nama, className = '', style }) => (nama?.startsWith('dadu-') ? <span aria-hidden="true" className={`mp-ikon mp-ikon3d mp-ikon-dadu ${className}`} style={{ ...potong('dadu', nama.slice(5)), ...style }}/> : BERWARNA.has(nama) ? <span aria-hidden="true" className={`mp-ikon mp-ikon3d ${className}`} style={{ ...potong('ikon', nama), ...style }}/>
  : LUKISAN[nama] ? <span aria-hidden="true" className={`mp-ikon mp-ikon-peta ${className}`} style={style}>{React.createElement(LUKISAN[nama])}</span>
  : <span aria-hidden="true" className={`mp-ikon ${className}`} style={style}><svg viewBox="0 0 24 24"><path d={IKON[nama] || IKON.mulai}/></svg></span>);
// Logo Talqeeh apa adanya: putih, atau `gelap` untuk di atas krem.
export const Logo = ({ gelap, className = '' }) => <img src={`/assets/talqeeh-${gelap ? 'hitam' : 'logo'}.png`} alt="" draggable="false" className={`mp-logo ${className}`}/>;
/* Pohon Talqeeh, tahap 0 (baru tunas) sampai 5 (berbuah). */
const TAJUK = [[], [[32, 40, 9]], [[32, 34, 13]], [[24, 34, 12], [40, 32, 12]], [[22, 34, 13], [42, 34, 13], [32, 22, 14]], [[20, 35, 14], [44, 35, 14], [32, 21, 16]]], BUAH = [[20, 32], [31, 17], [44, 31], [33, 37], [39, 21]];
export const GambarPohon = ({ tahap, className = '' }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <path d="M10 56a22 7 0 0 1 44 0z" fill="#b9772f"/>{tahap ? <path d={`M32 ${TAJUK[tahap][0][1]}V52`} stroke="#8a5420" strokeWidth={3 + tahap} strokeLinecap="round"/> : <path d="M32 51V40M32 44c-7 0-9-4-9-8 6 0 9 3 9 8zM32 42c6 0 8-4 8-7-5 0-8 3-8 7z" fill="#5fc48b" stroke="#5fc48b" strokeWidth="2.500" strokeLinejoin="round"/>}
    {TAJUK[tahap].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 3 === 2 ? '#7fd6a2' : i ? '#3fb27b' : '#5fc48b'}/>)}{tahap === 5 && BUAH.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#ffc531"/>)}
  </svg>
);
// Karakter pemain `p` (punya `keahlian` dan `putri` atau `rupa.putri`), seluruh badan atau kepalanya saja. Karakter buatan
// sendiri digambar dari pilihannya (`rupa.sendiri`), yang lain potongan lembar.
const gayaRedup = (dim) => ({ filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 });
export const namaKarakter = (p) => namaSetelan(namaTokoh(p.keahlian, p.putri ?? p.rupa?.putri), setelanKe(p));   // yang kembar berakhiran -s1 dan seterusnya
export const Tokoh3d = ({ p, size, dim, className = '' }) => { const [rupa, g] = useSendiri(p), foto = !rupa ? (setelanKe(p) ? { backgroundImage: `url(${alamatKartu(namaKarakter(p))})`, backgroundSize: 'auto 95%', backgroundPosition: '50% 60%' } : potong('tokoh', namaKarakter(p))) : g ? { backgroundImage: `url(${g.badan})`, backgroundSize: '100% 100%' } : {}; return <span aria-hidden="true" className={`block max-w-full shrink-0 bg-no-repeat ${className}`} style={{ ...foto, width: size, height: size, ...gayaRedup(dim) }}/>; };
/* Wajah karakternya. `muka`: ekspresinya (WAJAH di monopoli-lembar.js); yang biasa sesekali berkedip. Karakter buatan sendiri hanya
   punya satu wajah. `bahu`: memakai potret yang bajunya kelihatan, untuk membedakan pemain yang karakternya sama. */
export const Wajah = ({ p, dim, muka = 'biasa', bahu }) => {
  const [rupa, g] = useSendiri(p), nama = namaKarakter(p), tunda = (nama.length * 37 + (p.nama || '').length * 53) % 40 / 10;
  return <span aria-hidden="true" className="mp-muka-foto" data-muka={muka} data-bahu={(bahu && !rupa) || undefined} data-hidup={(!rupa && !dim && muka === 'biasa') || undefined} style={{ ...(!rupa ? { backgroundImage: `url(${(bahu ? alamatDada : alamatWajah)(nama)})`, backgroundSize: `${WAJAH.kolom * 100}% 200%`, '--a': letakWajah(muka), '--b': letakWajah('kedip'), animationDelay: `-${tunda}s` } : g ? { backgroundImage: `url(${g.muka})`, backgroundSize: '100% 100%' } : {}), ...gayaRedup(dim) }}/>;
};
/* Potret dekat, kepala sampai dada. `gilir`: ekspresinya berganti sendiri, mulai dari urutan `awal` supaya beberapa kartu tidak
   seragam. `muka`: ekspresi yang tetap. */
const GILIR = ['senang', 'biasa', 'mikir', 'berbinar', 'biasa', 'kaget', 'senang', 'kesal', 'biasa'];
export const Dada = ({ p, muka, gilir, awal = 0, dim, className = '' }) => {
  const [rupa, g] = useSendiri(p), [n, setN] = useState(awal), jalan = !!gilir && !muka && !rupa, kini = muka || (gilir ? GILIR[n % GILIR.length] : 'biasa'), nama = namaKarakter(p);
  useEffect(() => { if (!jalan || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; const id = setInterval(() => setN(x => x + 1), 1350 + awal % 4 * 130); return () => clearInterval(id); }, [jalan]);
  return <span aria-hidden="true" className={`mp-dada ${className}`} data-muka={kini} data-ganti={jalan ? n % 2 : undefined} data-hidup={(!rupa && !dim && kini === 'biasa') || undefined} style={{ ...(!rupa ? { backgroundImage: `url(${alamatDada(nama)})`, backgroundSize: `${WAJAH.kolom * 100}% 200%`, '--a': letakWajah(kini), '--b': letakWajah('kedip') } : g ? { backgroundImage: `url(${g.badan})`, backgroundSize: '168%', '--a': '50% 6%' } : {}), ...gayaRedup(dim) }}/>;
};
// Wajah pemain `p` sebagai gambar persegi, untuk balon emotikon di papan 3D.
const potongWajah = async (p, muka) => {
  const r = rupaSendiri(p), g = new Image(); g.src = r ? (await lukisSendiri(r)).muka : alamatWajah(namaKarakter(p)); await g.decode(); if (r) return g;
  const c = document.createElement('canvas'), s = c.width = c.height = WAJAH.sel, n = Math.max(0, WAJAH.isi.indexOf(muka)); c.getContext('2d').drawImage(g, n % WAJAH.kolom * s, Math.floor(n / WAJAH.kolom) * s, s, s, 0, 0, s, s); return c;
};
/* Kartu karakter: gambar satu badan penuh di atas warna tingkatnya, untuk profil, pilihan karakter, dan pengumuman menang atau kalah.
   Ukurannya dari className. Karakter buatan sendiri cuma punya satu pose. */
export const Potret = ({ p, pose = 'biasa', className = '' }) => {
  const sendiri = p.keahlian === 'sendiri';
  return <span aria-hidden="true" className={`mp-potret ${className}`} data-tingkat={kelas(p)} data-pose={pose} style={sendiri ? undefined : { '--foto': `url(${alamatKartu(namaKarakter(p), pose)})` }}>{sendiri && <Tokoh3d p={p} size="100%" className="aspect-square"/>}</span>;
};
// Warna tulisan yang terbaca di atas `hex`: gelap di warna terang, krem di warna gelap.
export const tintaDi = (hex) => { const [r, g, b] = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.24 ? '#07382a' : '#fff6df'; };
// Logo asli kekeluargaannya (dari Piala Talqeeh) sebagai kepingan game: berbingkai warna yang dipakainya di papan. Bingkai pixel di
// lembar logonya dipotong. Tanpa `size`, ukurannya dari CSS.
export const LambangKeluarga = ({ kode, size }) => <span aria-hidden="true" className="mp-lambang" style={{ '--w': warnaTim(kode), width: size, height: size, padding: size && size * 0.065 }}><span><Lambang kode={kode} size="118%" style={{ margin: '-9%' }}/></span></span>;
export const GayaMonopoli = () => <style>{GAYA}</style>;

const muat = (nama) => { const g = new Image(); g.src = alamat(nama); return g.decode().then(() => g); };
// Beberapa lembar gambar sekaligus: { kota: Image, ... }
export const muatLembar = async (...nama) => Object.fromEntries((await Promise.all(nama.map(muat))).map((g, i) => [nama[i], g]));
const muatLogo = () => { const g = new Image(); g.src = '/assets/talqeeh-logo.png'; return g.decode().then(() => g, () => null); };
export const hurufGame = () => Promise.all(['400 40px "Lilita One"', '800 40px "Rubik"'].map(x => document.fonts?.load(x))).catch(() => {});
export const siapkanDunia = async (kanvas, pemain, diam, peta) => {
  const [{ Dunia }, gambar, logo, , model] = await Promise.all([import('./monopoli-3d.js'), muatLembar('tokoh'), muatLogo(), hurufGame(), import('./monopoli-bangunan.js').then(m => m.muatBangunan(petaAda(peta))).catch(() => ({}))]);
  const tokoh = await Promise.all(pemain.map(p => { const r = rupaSendiri(p); return r ? lukisSendiri(r).then(g => g.kanvas, () => namaKarakter(p)) : namaKarakter(p); }));
  const d = new Dunia(kanvas, { t, diam, peta, model, gambar: { ...gambar, logo }, tokoh, warna: pemain.map(p => warnaTim(p.rupa.kode)) });
  pemain.forEach((p, i) => d.pasangAura(i, kelas(p)));
  // Bidak 3D menyusul sesudah papannya bisa dimainkan; sementara itu, dan kalau gagal, dipakai gambarnya.
  d.bidakSiap = tokoh.some(n => typeof n === 'string' && MODEL.includes(pisahNama(n)[0])) ? import('./monopoli-tokoh3d.js').then(({ Bidak, muatModel }) => Promise.all(tokoh.map((n, i) => muatModel(n).then(isi => { if (isi && !d.ditutup) d.pasangModel(i, Bidak, isi); })))).catch(e => console.warn('Bidak 3D tidak bisa dimuat:', e)) : Promise.resolve();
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
   `kendali.current.zum(kali)` diisi papan ini, dipakai tombol zoom; `kocok(bool)` selama tombol Lempar ditahan. `kocokan`: detik dadu lawan dikocok. `onTokoh(nomor)`: tokohnya diketuk.
   `nonton`: adegannya sedang diputar, jadi uang yang berubah diperlihatkan sesudahnya. `onSiap3d(bool)`: papan 3D-nya jalan atau tidak. */
export const Papan = (props) => {
  const { s, onPetak } = props, luar = useRef(null), kanvas = useRef(null), dunia = useRef(null), kini = useRef(props);
  const [keadaan, setKeadaan] = useState('muat');   // muat → siap, atau datar kalau perangkatnya tidak bisa 3D
  kini.current = props;
  useEffect(() => {
    let batal = false, ro;
    const el = kanvas.current, hilang = (e) => { e.preventDefault(); kini.current.onSiap3d?.(false); setKeadaan('datar'); };
    el.addEventListener('webglcontextlost', hilang);
    siapkanDunia(el, s.pemain, window.matchMedia('(prefers-reduced-motion: reduce)').matches, s.peta).then(d => {
      if (batal) return d.tutup();
      dunia.current = d;
      const ukur = () => { const l = luar.current; if (l) d.ukur(l.clientWidth, l.clientHeight); };
      ukur(); ro = new ResizeObserver(ukur); ro.observe(luar.current);
      d.atur(kini.current); d.jalankan(() => { if (!batal) { setKeadaan('siap'); if (!d.diam) kini.current.onSiap3d?.(true); } });
    }).catch(err => { console.warn('Papan 3D tidak bisa dibuka:', err); if (!batal) setKeadaan('datar'); });
    return () => { batal = true; ro?.disconnect(); el.removeEventListener('webglcontextlost', hilang); dunia.current?.tutup(); dunia.current = null; };
  }, []);
  useEffect(() => { dunia.current?.atur(props); });
  const zum = (k) => dunia.current?.perbesar(k);
  useEffect(() => { if (props.kendali) props.kendali.current = { zum, pas: () => dunia.current?.pulang(true), kocok: (mulai) => dunia.current?.kocok(mulai), adegan: (...x) => (dunia.current ? dunia.current.adegkan(...x) : x[2]?.()), lewati: () => dunia.current?.lewatiAdegan(), emot: (n, muka, gerak) => potongWajah(kini.current.s.pemain[n], muka).then(g => dunia.current?.emot(n, g, muka, gerak)).catch(() => {}) }; }, []);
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
      {keadaan === 'muat' && <div className="mp-siap" role="status"><img src={`/assets/monopoli/peta-${petaAda(s.peta)}.webp?v=${VERSI}`} alt=""/><p>{t('Menyiapkan papan…')}</p></div>}
      <ul className="sr-only">
        {petakPeta(s.peta).map((p, i) => { const m = s.milik[i]; return <li key={i}><button type="button" data-petak={i} onClick={() => onPetak(i)}>{[t(p.nama), p.harga && !m ? `${le(p.harga)} LE` : '', m ? t('rumah belajar {nama}, {n} lantai', { nama: s.pemain[m.p].nama, n: m.lantai }) : ''].filter(Boolean).join(', ')}</button></li>; })}
      </ul>
    </div>
  );
};
