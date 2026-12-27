/* Karakter Talqeeh Boardgame: kartu berkelas C sampai S, batang kekuatan, naik level dengan poin ilmu, dan barang bawaan.
   Angkanya di STAT, KEAHLIAN, dan BARANG (monopoli.js). Poin hanya dari soal yang dijawab benar, tidak bisa dibeli. */
import React from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { IkonPetak, Tokoh3d } from './monopoli-art.jsx';

export const LencanaKelas = ({ lv, className = '' }) => { const k = M.kelas(lv); return <b className={`mp-kelas ${className}`} data-kelas={k}>{k}</b>; };

// Kekuatan satu karakter. `nanti`: tampilkan juga nilainya di level berikutnya.
export const BatangStat = ({ karakter, nanti }) => {
  const kini = { ...karakter, lv: karakter.lv || 1 }, naik = { ...kini, lv: kini.lv + 1 };
  return (
    <dl className="mp-stat">
      {Object.entries(M.STAT).map(([k, nama]) => { const n = M.nilaiStat(kini, k), b = M.nilaiStat(naik, k); return (
        <div key={k} data-stat={k}><dt>{t(nama)}</dt><dd><span aria-hidden="true"><i style={{ width: `${Math.min(100, n * 2)}%` }}/>{nanti && b > n && <u style={{ width: `${(b - n) * 2}%` }}/>}</span><b>{n}%</b></dd></div>); })}
    </dl>
  );
};

export const PilihKarakter = ({ atur, tabungan, onPilih, onNaik }) => {
  const id = M.KEAHLIAN[atur.keahlian] ? atur.keahlian : M.KEAHLIAN_AWAL, x = M.KEAHLIAN[id], lv = tabungan.lv?.[id] || 1, harga = M.biayaNaik(lv), poin = tabungan.poin || 0, penuh = lv >= M.LEVEL_MAKS;
  return (
    <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-6">
      <div className="grid grid-cols-3 gap-2 sm:gap-3" role="radiogroup" aria-label={t('Pilih karaktermu')}>
        {Object.entries(M.KEAHLIAN).map(([k, q]) => { const l = tabungan.lv?.[k] || 1; return (
          <button key={k} type="button" role="radio" aria-checked={id === k} data-keahlian={k} data-kelas={M.kelas(l)} className="mp-karakter" onClick={() => onPilih(k)}>
            <LencanaKelas lv={l}/><i className="lv">Lv {l}</i>
            <span className="foto"><Tokoh3d p={{ keahlian: k, putri: atur.putri }} size="100%" className="aspect-square"/></span>
            <b className="nama">{t(q.nama)}</b>
          </button>); })}
      </div>
      <div className="mp-kartu p-4" data-karakter-kini={id} aria-live="polite">
        <div className="flex items-start gap-3"><LencanaKelas lv={lv} className="besar"/><div className="min-w-0 flex-1"><h3 className="text-lg font-semibold leading-tight">{t(x.nama)} <span className="text-sm font-medium" style={{ color: 'var(--redup)' }}>Lv {lv}</span></h3><p className="mt-1 text-sm leading-snug" style={{ color: 'var(--redup)' }}>{t(x.ket)}</p></div></div>
        <BatangStat karakter={{ keahlian: id, lv }} nanti={!penuh}/>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-gold px-5 py-2.5" data-naik disabled={penuh || poin < harga} onClick={() => onNaik(id)}>{penuh ? t('Level tertinggi') : t('Naikkan, {n} poin', { n: harga })}</button>
          <p className="text-sm font-semibold" data-poin={poin}>{t('Poin ilmumu: {n}', { n: poin })}</p>
        </div>
        <p className="mt-2.5 text-[13px] leading-snug" style={{ color: 'var(--redup)' }}>{t('Tiap jawaban benar dapat 10 poin, juara dapat tambahan 40. Poinnya cuma dari belajar, tidak bisa dibeli.')}</p>
      </div>
    </div>
  );
};

export const PilihBarang = ({ nilai, onPilih }) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" role="radiogroup" aria-label={t('Pilih barang bawaanmu')}>
    {Object.entries(M.BARANG).map(([k, x]) => (
      <button key={k} type="button" role="radio" aria-checked={(M.BARANG[nilai] ? nilai : M.BARANG_AWAL) === k} data-barang={k} className="mp-pilih !flex-col !gap-1 !px-2 !py-3 !text-center" onClick={() => onPilih(k)}>
        <IkonPetak nama={x.gambar} className="h-14 w-14"/><b className="text-[15px] font-semibold leading-tight">{t(x.nama)}</b><span className="text-[13px] leading-snug" style={{ color: 'var(--redup)' }}>{t(x.ket)}</span>
      </button>
    ))}
  </div>
);

// Bekal yang sedang dipegang satu pemain.
export const BEKAL = { bantuan: ['bantuan', () => t('Buang 2 pilihan')], karneh: ['karneh', () => t('Numpang gratis')], pihak: ['pihak', () => t('Ganjil atau genap')], izin: ['izin', () => t('Tolak gangguan')] };
export const DaftarBekal = ({ p }) => (
  <ul className="mp-bekal">{Object.entries(BEKAL).map(([k, [ikon, nama]]) => <li key={k} data-bekal={k} data-kosong={!p[k] || undefined}><IkonPetak nama={ikon} className="h-10 w-10"/><b>{p[k] || 0}</b><span>{nama()}</span></li>)}</ul>
);
