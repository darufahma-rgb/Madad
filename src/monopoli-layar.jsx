/* Bagian layar Talqeeh Boardgame yang berdiri sendiri: kartu yang berbalik, Pohon Talqeeh, dan konfeti. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { IKON_KARTU } from './monopoli-ikon.js';
import { KARTU, TANTANGAN } from './monopoli-liontin.js';
import { le } from './monopoli-uang.js';
import { GambarPohon, IkonPetak, Logo } from './monopoli-art.jsx';

export const WARNA_TINGKAT = ['#a9e3c1', '#ffc531', '#ffa98c'];
export const TINGKAT = () => [t('Mudah'), t('Sedang'), t('Sulit')];

/* ── Kartu Talaqqi dan Kejutan: berbalik di tengah papan saat baru disinggahi ── */
const HASIL_KARTU = { terbang: () => t('Gratis'), tukang: () => t('+1 lantai'), tukar: () => t('Pilih rumah lawan'), jemput: () => t("Ke Syu'un"), tantang: () => `+${le(TANTANGAN)} LE` };
export const KartuTiba = ({ tiba, ruang }) => {   // ruang: { atas, bawah, kiri, kanan } yang tertutup panel
  const khusus = KARTU[tiba.sakti], ilmu = tiba.jenis === 'kartu', k = khusus ? { ...khusus, teks: khusus.ket } : ilmu ? { gambar: 'ilmu', teks: 'Satu ilmu dari materimu.', uang: tiba.uang } : M.KEJUTAN[tiba.nomor];
  return (
    <div className="mp-kartu-ruang" aria-hidden="true" style={{ top: ruang.atas + 6, bottom: ruang.bawah + 6, left: ruang.kiri || 0, right: ruang.kanan || 0 }}>
      <div className="mp-balik" data-kartu-tiba={tiba.jenis} data-sakti={tiba.sakti}>
        <div className="mp-muka belakang"><Logo gelap/></div>
        <div className="mp-muka depan" style={khusus ? { '--wk': '#0f8a5f' } : ilmu ? { '--wk': '#2f86d1' } : { '--wk': '#ffc531', '--tk': '#07382a' }}>
          <div className="atas"><b className="judul">{khusus ? t(khusus.nama) : ilmu ? t('Talaqqi') : t('Kejutan')}</b><IkonPetak nama={IKON_KARTU[k.gambar] || k.gambar} className="gambar"/></div>
          <span className="teks">{t(k.teks)}</span>
          <b className="jumlah" style={k.uang < 0 ? { color: 'var(--merah)' } : undefined}>{khusus ? (khusus.simpan ? t('Disimpan') : HASIL_KARTU[tiba.sakti]()) : k.pilihan ? t('Pilih satu') : k.karneh ? t('+{n} karneh', { n: k.karneh }) : k.aksi ? t('Pilih rumah lawan') : k.bantuan ? t('+{n} bantuan', { n: k.bantuan }) : `${k.uang > 0 ? '+' : '−'}${le(Math.abs(k.uang))} LE`}</b>
        </div>
      </div>
    </div>
  );
};

/* ── Tulisan di atas adegan (monopoli-bioskop.js) ── Diketuk di mana saja: adegannya dilewati. */
export const LayarAdegan = ({ judul, teks, malam, onLewati }) => (
  <button type="button" className="mp-adegan" data-adegan data-malam={malam || undefined} onClick={onLewati}>
    <span className="naskah"><b>{judul}</b><span>{teks}</span></span>
    <span className="lewat">{t('Lewati')}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 5l7 7-7 7M13 5l7 7-7 7"/></svg></span>
  </button>
);

/* ── Kartu Kejutan yang menyuruh memilih: dua tombol, dan yang didapat dari masing-masing ditulis di bawahnya ── */
const BEKAL_KABAR = { bantuan: (n) => t('+{n} bantuan', { n }), karneh: (n) => t('+{n} karneh', { n }), izin: (n) => t('+{n} surat izin', { n }), pihak: (n) => t('+{n} ganjil/genap', { n }) };
export const akibatKabar = (o) => [o.uang ? `${o.uang > 0 ? '+' : '\u2212'}${le(Math.abs(o.uang))} LE` : null, ...Object.keys(BEKAL_KABAR).map(k => o[k] && BEKAL_KABAR[k](o[k]))].filter(Boolean);
export const PilihKabar = ({ s, onPilih }) => (
  <div className="mp-pilih-dua" role="group" aria-label={t('Pilih satu')}>{M.KEJUTAN[s.tiba.nomor].pilihan.map((o, i) => <button key={i} type="button" data-kabar={i} disabled={!M.bisaKabar(s, i)} onClick={() => onPilih(i)}><b>{t(o.teks)}</b><span>{akibatKabar(o).join(', ') || t('Gratis')}</span></button>)}</div>
);

/* ── Penjelasan Pohon Talqeeh ── */
export const TentangPohon = ({ s }) => {
  const n = M.tahapPohon(s), sisa = n === M.TAHAP_BUAH ? M.TAHAP_BUAH : M.TAHAP_BUAH - n;
  return (
    <div className="flex items-center gap-4">
      <GambarPohon tahap={n} className="h-28 w-28 shrink-0"/>
      <div className="min-w-0">
        <p className="text-[15px] leading-relaxed">{t('Tumbuh setahap tiap ada pemain yang menjawab benar.')} <b>{sisa === 1 ? t('Jawaban benar berikutnya memanen {u} LE.', { u: le(M.PANEN) }) : t('{n} jawaban benar lagi berbuah, dan yang menjawabnya dapat {u} LE.', { n: sisa, u: le(M.PANEN) })}</b></p>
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
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight; el.width = w * dpr; el.height = h * dpr; g.scale(dpr, dpr);
    const WARNA = ['#0a6b49', '#fff6df', '#ef7a35', '#17a06b', '#2f86d1', '#e0527f'], r = Math.random;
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
  return <canvas ref={ref} aria-hidden="true" data-konfeti className="pointer-events-none absolute inset-0 z-[5] h-full w-full"/>;
};
