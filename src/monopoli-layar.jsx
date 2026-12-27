/* Bagian layar Talqeeh Boardgame yang berdiri sendiri: aturan bergambar, pilihan map, kartu yang berbalik, dan konfeti.
   Angka di aturan diambil dari src/monopoli.js, jadi ikut berubah kalau aturan mainnya diubah. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { PETA, petakPeta, namaKawasan } from './monopoli-peta.js';
import { VERSI, potong } from './monopoli-lembar.js';
import { IkonPetak, Merek } from './monopoli-art.jsx';

export const WARNA_TINGKAT = ['#c4f5d3', '#ffe27a', '#ffc0ab'];
export const TINGKAT = () => [t('Mudah'), t('Sedang'), t('Sulit')];
export const sampul = (peta, lebar) => `/assets/monopoli/sampul-${peta}${lebar ? '-lebar' : ''}.webp?v=${VERSI}`;

/* ── Aturan main ── */
const PANGGUNG = { pohon: 'linear-gradient(#e9f7c9, #bfe58f)', adil: 'linear-gradient(#ffeab0, #ffd772)', jalan: 'linear-gradient(#cdeeff, #9edcff)', rumah: 'linear-gradient(#cff5dc, #9ce6b8)', petak: 'linear-gradient(#ffdbe8, #ffbdd4)', uang: 'linear-gradient(#e4dcff, #cabdff)' };
const Baris = ({ gambar, judul, children }) => (
  <li className="flex items-center gap-3 py-2"><IkonPetak nama={gambar} className="h-11 w-11 shrink-0"/><p className="min-w-0 text-[15px] leading-snug"><b>{judul}.</b> {children}</p></li>
);
const contohBiaya = (i, lantai, lengkap) => {
  const milik = { [i]: { p: 0, lantai } };
  if (lengkap) M.PETAK.forEach((p, j) => { if (p.kawasan === M.PETAK[i].kawasan) milik[j] ||= { p: 0, lantai: 1 }; });
  return M.biayaMampir({ milik }, i);
};
const HALAMAN = [
  { warna: 'adil', gambar: ['uang', 'piala', 'rumah'], judul: () => t('Jadi yang paling kaya'), Isi: () => <p>{t('Semua pemain mulai dengan {n} LE. Jawab soal, keliling papan, dan buka rumah belajar. Uang ditambah nilai rumah belajarmu dihitung di putaran terakhir, dan yang paling kaya menang.', { n: M.MODAL })}</p> },
  { warna: 'jalan', gambar: ['kitab', 'mulai'], judul: () => t('Jawab soal untuk jalan'), Isi: () => <>
    <ul className="grid grid-cols-3 gap-2">{TINGKAT().map((x, i) => { const j = M.JARAK.map(a => a[i]); return <li key={i} className="mp-tingkat" style={{ background: WARNA_TINGKAT[i] }}><b>{x}</b><span className="text-sm font-semibold">{t('maju {a}–{b}', { a: Math.min(...j), b: Math.max(...j) })}</span></li>; })}</ul>
    <p className="mt-3">{t('Benar, kamu maju sejauh kartunya. Salah, kamu cuma maju satu petak dan soalnya muncul lagi nanti.')}</p>
    <p className="mt-2">{t('Permainan ini tanpa dadu dan tanpa uang sungguhan. Langkahmu murni dari jawabanmu.')}</p>
  </> },
  { warna: 'rumah', gambar: ['rumah'], judul: () => t('Buka rumah belajar'), Isi: ({ peta }) => { const p = petakPeta(peta)[1]; return <>
    <p>{t('Jawab benar dan berhenti di tempat kosong, lalu kamu boleh membuka rumah belajar. Lawan yang singgah membayar kamu. Singgah lagi di tempatmu, kamu bisa menambah lantai.')}</p>
    <table className="mp-tabel mt-3"><caption>{t('Contoh: {nama}, harga {n} LE', { nama: t(p.nama), n: p.harga })}</caption><tbody>
      {[1, 2, 3].map(n => <tr key={n}><th scope="row">{t('{n} lantai', { n })}</th><td>{t('dibayar {n} LE', { n: contohBiaya(1, n) })}</td></tr>)}
      <tr><th scope="row">{t('1 lantai, tiga tempat di {nama} milikmu', { nama: t(namaKawasan(peta, p.kawasan)) })}</th><td>{t('dibayar {n} LE', { n: contohBiaya(1, 1, true) })}</td></tr>
    </tbody></table>
  </>; } },
  { warna: 'petak', gambar: ['kartu', 'kejutan', 'ahwah'], judul: () => t('Kenali petak istimewa'), Isi: () => <ul className="divide-y divide-[#12384a]/10">
    <Baris gambar="mulai" judul={t('Mulai')}>{t('Tiap melewatinya dapat {n} LE.', { n: M.BONUS_PUTARAN })}</Baris>
    <Baris gambar="kartu" judul={t('Kartu Ilmu')}>{t('Baca satu ilmu dari materimu, dapat {n} LE.', { n: M.HADIAH_KARTU })}</Baris>
    <Baris gambar="kejutan" judul={t('Kejutan')}>{t('Bisa dapat uang, bisa juga keluar uang.')}</Baris>
    <Baris gambar="kitab" judul={t('Toko Kitab')}>{t('Beli 1 bantuan seharga {n} LE.', { n: M.PETAK[6].harga })}</Baris>
    <Baris gambar="ahwah" judul={t('Ahwah')}>{t('Istirahat dan dapat 1 bantuan.')}</Baris>
    <Baris gambar="syuun" judul={t("Syu'un")}>{t('Kamu antre. Jawab benar dulu baru bisa jalan.')}</Baris>
  </ul> },
  { warna: 'pohon', gambar: ['#pohon1', '#pohon3', '#pohon5'], judul: () => t('Tumbuhkan Pohon Talqeeh'), Isi: () => <>
    <p>{t('Talqeeh (تلقيح) artinya penyerbukan, yang membuat tanaman berbuah. Pohon di tengah papan tumbuh setahap tiap ada pemain yang menjawab benar.')}</p>
    <p className="mt-2">{t('Di tahap kelima pohonnya berbuah, dan pemain yang jawabannya membuat itu terjadi memanen {n} LE. Lalu pohonnya tumbuh lagi dari awal.', { n: M.PANEN })}</p>
  </> },
  { warna: 'uang', gambar: ['bantuan', 'uang'], judul: () => t('Pakai bantuan, jaga uangmu'), Isi: () => <>
    <p>{t('Satu bantuan membuang 2 pilihan yang salah. Semua pemain mulai dengan 1 bantuan.')}</p>
    <p className="mt-2">{t('Kalau uangmu kurang saat harus membayar, rumah belajarmu yang paling murah ditutup dan kembali separuh harganya. Kalau tetap kurang, kamu keluar dari permainan.')}</p>
  </> },
];
export const JUMLAH_ATURAN = HALAMAN.length;
export const Aturan = ({ peta, akhir, onSelesai }) => {
  const [n, setN] = useState(0), { warna, gambar, judul, Isi } = HALAMAN[n], habis = n === HALAMAN.length - 1;
  return (
    <div data-aturan={n + 1}>
      <div className="mp-panggung" style={{ background: PANGGUNG[warna] }} aria-hidden="true">{gambar.map((x, i) => { const Gambar = x[0] === '#' ? Merek : IkonPetak; return <Gambar key={`${n}-${x}`} nama={x.replace('#', '')} className="mp-loncat" style={{ animationDelay: `${i * 70}ms` }}/>; })}</div>
      <div className="mp-aturan-isi" aria-live="polite"><div className="mb-3 flex items-center gap-3"><Merek nama="wajah" className="mp-duktur h-14 w-14"/><h2 className="mp-h min-w-0 flex-1 text-2xl leading-tight">{judul()}</h2></div><Isi peta={peta}/></div>
      <div className="mp-aturan-kaki flex items-center gap-2.5">
        {n > 0 ? <button type="button" className="mp-btn polos" onClick={() => setN(n - 1)}>{t('Kembali')}</button> : <button type="button" className="mp-btn polos" data-lewati-aturan onClick={onSelesai}>{t('Lewati')}</button>}
        <p className="flex-1 text-center text-sm font-bold" style={{ color: '#46606f' }}>{t('{n} dari {m}', { n: n + 1, m: HALAMAN.length })}</p>
        <button type="button" className="mp-btn hijau" data-aturan-lanjut onClick={() => (habis ? onSelesai() : setN(n + 1))}>{habis ? akhir : t('Lanjut')}</button>
      </div>
    </div>
  );
};

/* ── Pilihan map ── */
export const PilihMap = ({ nilai, onPilih }) => (
  <>
    <div role="radiogroup" aria-label={t('Pilih map')} className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
      {Object.entries(PETA).map(([id, p]) => (
        <button key={id} type="button" role="radio" aria-checked={nilai === id} data-peta={id} className="mp-peta" onClick={() => onPilih(id)}>
          <img src={`/assets/monopoli/peta-${id}.webp?v=${VERSI}`} alt="" width="560" height="380" loading="lazy" style={{ background: p.latar }}/><b>{t(p.nama)}</b>
        </button>
      ))}
    </div>
    <p className="mt-3 text-[15px] leading-snug" style={{ color: '#46606f' }} aria-live="polite">{t(PETA[nilai].ket)}</p>
  </>
);

/* ── Kartu Ilmu dan Kejutan: berbalik di tengah papan saat baru disinggahi ── */
export const KartuTiba = ({ tiba, ruang }) => {
  const ilmu = tiba.jenis === 'kartu', k = ilmu ? { gambar: 'ilmu', teks: 'Satu ilmu dari materimu.', uang: tiba.uang } : M.KEJUTAN[tiba.nomor];
  return (
    <div className="mp-kartu-ruang" aria-hidden="true" style={{ top: ruang.atas + 6, bottom: ruang.bawah + 6 }}>
      <div className="mp-balik" data-kartu-tiba={tiba.jenis}>
        <div className="mp-muka belakang" ><Merek nama="lambang" className="h-[58%] aspect-square"/></div>
        <div className="mp-muka depan">
          <b className="judul" style={{ background: ilmu ? '#1f78c6' : '#cc3a70' }}>{ilmu ? t('Kartu Ilmu') : t('Kejutan')}</b>
          <span className="gambar" style={potong('kartu', k.gambar)}/>
          <span className="teks">{t(k.teks)}</span>
          <b className="jumlah" style={k.uang < 0 ? { background: '#ffd9d2', color: '#8a1f16' } : undefined}>{k.bantuan ? t('+{n} bantuan', { n: k.bantuan }) : `${k.uang > 0 ? '+' : '−'}${Math.abs(k.uang)} LE`}</b>
        </div>
      </div>
    </div>
  );
};
// Lembar gambarnya diambil saat permainan dibuka, jadi kartu pertama langsung lengkap.
export const siapkanKartu = () => { new Image().src = potong('kartu', 'ilmu').backgroundImage.slice(4, -1); };

/* ── Pohon Talqeeh di info permainan: gambar tahapnya dan lima titik ── */
export const InfoPohon = ({ s, onBuka }) => {
  const n = M.tahapPohon(s);
  return (
    <button type="button" data-pohon={n} className="mp-pohon" onClick={onBuka} aria-label={t('Pohon Talqeeh, tahap {n} dari {m}', { n, m: M.TAHAP_BUAH })}>
      <Merek key={n} nama={`pohon${n}`} className="mp-loncat h-10 w-10 shrink-0"/>
      <span className="mp-titik" aria-hidden="true">{Array.from({ length: M.TAHAP_BUAH }, (_, i) => <i key={i} data-isi={i < n || undefined}/>)}</span>
    </button>
  );
};
export const TentangPohon = ({ s }) => {
  const n = M.tahapPohon(s), sisa = n === M.TAHAP_BUAH ? M.TAHAP_BUAH : M.TAHAP_BUAH - n;
  return (
    <div className="flex gap-4">
      <Merek nama={`pohon${n}`} className="h-28 w-28 shrink-0"/>
      <div className="min-w-0">
        <h2 className="mp-h text-[22px] leading-tight">{t('Pohon Talqeeh')}</h2>
        <p className="mt-2 text-[15px] leading-relaxed">{t('Tumbuh setahap tiap ada pemain yang menjawab benar.')} <b>{sisa === 1 ? t('Jawaban benar berikutnya memanen {u} LE.', { u: M.PANEN }) : t('{n} jawaban benar lagi berbuah, dan yang menjawabnya dapat {u} LE.', { n: sisa, u: M.PANEN })}</b></p>
      </div>
    </div>
  );
};

/* ── Konfeti sekali jalan di halaman hasil ── */
export const Konfeti = () => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, g = el.getContext('2d');
    if (!g || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight; el.width = w * dpr; el.height = h * dpr; g.scale(dpr, dpr);
    const WARNA = ['#ffc322', '#17805a', '#ffe27a', '#0f6244', '#f0861a', '#ffffff'], r = Math.random;
    const isi = Array.from({ length: w < 700 ? 120 : 200 }, (_, i) => { const kiri = i % 2; return { x: kiri ? -10 : w + 10, y: h * (0.35 + r() * 0.2), vx: (kiri ? 1 : -1) * (w * 0.25 + r() * w * 0.75), vy: -h * (0.45 + r() * 0.75), u: 6 + r() * 7, p: r() * 6, vp: (r() - 0.5) * 14, c: WARNA[i % 6], bulat: i % 5 === 0 }; });
    let id, lalu = performance.now(), umur = 0;
    const gerak = (kini) => {
      const d = Math.min(0.04, (kini - lalu) / 1000); lalu = kini; umur += d; g.clearRect(0, 0, w, h);
      g.globalAlpha = Math.max(0, Math.min(1, 4.2 - umur));
      for (const k of isi) {
        k.vy += h * 1.15 * d; k.vx *= 1 - 1.4 * d; k.vy = Math.min(k.vy, h * 0.34); k.x += k.vx * d; k.y += k.vy * d; k.p += k.vp * d;
        g.save(); g.translate(k.x, k.y); g.rotate(k.p); g.scale(1, Math.abs(Math.cos(k.p * 1.7)) * 0.85 + 0.15); g.fillStyle = k.c;
        if (k.bulat) { g.beginPath(); g.arc(0, 0, k.u * 0.5, 0, 7); g.fill(); } else g.fillRect(-k.u / 2, -k.u * 0.35, k.u, k.u * 0.7);
        g.restore();
      }
      if (umur < 4.2) id = requestAnimationFrame(gerak); else g.clearRect(0, 0, w, h);
    };
    id = requestAnimationFrame(gerak); return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} aria-hidden="true" data-konfeti className="pointer-events-none fixed inset-0 z-[90] h-full w-full"/>;
};
