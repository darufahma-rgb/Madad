/* Karakter Talqeeh Boardgame: kartu bertingkat B sampai SS, batang angkanya, naik level dengan poin ilmu, pembuat karakter sendiri,
   koleksi kekuatan, dan barang bawaan. Angkanya di STAT, KEAHLIAN, KEKUATAN, dan BARANG (monopoli.js). Level dan kekuatan hanya
   terbuka dari catatan belajar, tidak bisa dibeli atau diundi. */
import React, { useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { IkonPetak, Potret, Tokoh3d } from './monopoli-art.jsx';
import { KULIT, PILIHAN, WARNA, rapikanRupa } from './monopoli-rupa.js';

// Karakter yang dipakai. Dengan `tabungan`, yang belum terbuka diganti karakter awal.
export const idKarakter = (k, tabungan) => { const id = M.namaBaru(k); return id === 'sendiri' || (Object.hasOwn(M.KEAHLIAN, id || '') && (!tabungan || M.bukaKarakter(tabungan, id).buka)) ? id : M.KEAHLIAN_AWAL; };
export const LencanaKelas = ({ p, className = '' }) => { const k = M.kelas(p); return <b className={`mp-kelas ${className}`} data-kelas={k}>{k}</b>; };

// Angka satu karakter. `nanti`: tampilkan juga nilainya di level berikutnya.
export const BatangStat = ({ karakter, nanti }) => {
  const kini = { ...karakter, lv: karakter.lv || 1 }, naik = { ...kini, lv: kini.lv + 1 };
  return (
    <dl className="mp-stat">
      {Object.entries(M.STAT).map(([k, nama]) => { const n = M.nilaiStat(kini, k), b = M.nilaiStat(naik, k); return (
        <div key={k} data-stat={k}><dt>{t(nama)}</dt><dd><span aria-hidden="true"><i style={{ width: `${Math.min(100, n * 2)}%` }}/>{nanti && b > n && <u style={{ width: `${(b - n) * 2}%` }}/>}</span><b>{n}%</b></dd></div>); })}
    </dl>
  );
};

/* ── Kekuatan ── */
export const KartuKekuatan = ({ kode }) => { const k = M.KEKUATAN[kode]; return <div className="mp-daya" data-kekuatan={kode}><IkonPetak nama={k.gambar} className="h-9 w-9"/><p><b>{t(k.nama)}</b>{t(k.ket)}</p></div>; };
const satuan = (x) => ({ benar: t('{n} dari {m} soal benar', { n: x.n, m: x.target }), main: t('{n} dari {m} kali main', { n: x.n, m: x.target }), menang: t('{n} dari {m} kali juara', { n: x.n, m: x.target }) })[x.apa];
export const namaKekuatan = (p) => M.kekuatanDari(p).map(k => t(M.KEKUATAN[k].nama)).join(', ');

export const KoleksiKekuatan = ({ atur, setAtur, tabungan }) => {
  const pasang = M.pasangan(tabungan, atur.kekuatan), isi = M.koleksi(tabungan), sendiri = atur.keahlian === 'sendiri';
  // Yang kedua dipasang menggantikan yang paling lama; minimal satu selalu terpasang.
  const ubah = (k) => { const baru = pasang.includes(k) ? pasang.filter(x => x !== k) : [...pasang, k].slice(-M.SLOT); if (baru.length) setAtur({ kekuatan: baru }); };
  return (
    <div data-koleksi>
      <div className="mp-koleksi-atas">
        <p>{t('Pasang {n} kekuatan di Karakterku. Yang terkunci terbuka dari catatan belajarmu, tidak bisa dibeli.', { n: M.SLOT })} {t('Tiap {n} jawaban benar, satu kekuatan aktif sendiri.', { n: M.DAYA_PENUH })}</p>
        <b data-terbuka={isi.filter(x => x.buka).length}>{t('{n} dari {m} terbuka', { n: isi.filter(x => x.buka).length, m: isi.length })}</b>
        {!sendiri && <button type="button" className="mp-btn kecil" data-pakai-sendiri onClick={() => setAtur({ keahlian: 'sendiri' })}>{t('Pakai Karakterku')}</button>}
      </div>
      <div className="mp-koleksi" role="group" aria-label={t('Koleksi kekuatan')}>
        {isi.map(x => { const k = M.KEKUATAN[x.kode]; return (
          <button key={x.kode} type="button" data-kekuatan={x.kode} data-terkunci={!x.buka || undefined} disabled={!x.buka} aria-pressed={pasang.includes(x.kode)} onClick={() => ubah(x.kode)}>
            <IkonPetak nama={k.gambar} className="lambang"/><span className="isi"><b>{t(k.nama)}</b><span>{t(k.ket)}</span>
              {!x.buka && <span className="syarat"><span className="batang" aria-hidden="true"><i style={{ width: `${x.n / x.target * 100}%` }}/></span>{satuan(x)}</span>}</span>
            <IkonPetak nama={x.buka ? 'centang' : 'gembok'} className="tanda"/>
          </button>); })}
      </div>
    </div>
  );
};

/* ── Membuat karakter sendiri ── */
const NAMA = () => ({
  muka: { senyum: t('Senyum'), tawa: t('Ketawa'), miring: t('Santai'), kecil: t('Kalem') }, kepala: { peci: t('Peci'), kopiah: t('Kopiah'), imamah: t('Imamah'), rambut: t('Tanpa peci') },
  baju: { koko: t('Koko'), sarung: t('Koko sarung'), jubah: t('Jubah'), rompi: t('Jubah rompi') }, bajuPutri: { koko: t('Gamis'), sarung: t('Gamis batik'), rompi: t('Gamis rompi') },
  bawa: { buku: t('Buku'), kitab: t('Kitab'), teko: t('Teh'), kantong: t('Dompet'), kunci: t('Kunci rumah'), toa: t('Toa'), paket: t('Paket') },
  warna: { hijau: t('hijau'), zamrud: t('zamrud'), toska: t('toska'), langit: t('biru muda'), biru: t('biru'), marun: t('marun'), pink: t('pink'), jingga: t('jingga'), kuning: t('kuning'), krem: t('krem'), putih: t('putih'), hitam: t('hitam') },
  kulit: { cerah: t('cerah'), kuning: t('kuning langsat'), sawo: t('sawo matang'), gelap: t('gelap') },
});
const Baris = ({ ikon, judul, children }) => <section><h3><IkonPetak nama={ikon} className="h-6 w-6"/>{judul}</h3><div className="pilihan" role="radiogroup" aria-label={judul}>{children}</div></section>;
export const BuatKarakter = ({ atur, setAtur }) => {
  const r = rapikanRupa(atur.rupa), n = NAMA(), putri = !!atur.putri, ubah = (k, v) => setAtur({ rupa: { ...r, [k]: v } }), baju = putri ? n.bajuPutri : n.baju, bajuKini = baju[r.baju] ? r.baju : 'koko';
  const acak = () => setAtur({ rupa: Object.fromEntries(Object.entries(PILIHAN).map(([k, isi]) => [k, isi[Math.floor(Math.random() * isi.length)]])) });
  const teks = (k, daftar, kini = r[k]) => Object.entries(daftar).map(([v, nama]) => <button key={v} type="button" role="radio" aria-checked={kini === v} data-rupa={`${k}-${v}`} onClick={() => ubah(k, v)}>{nama}</button>);
  const warna = (k, daftar, nama) => PILIHAN[k].map(v => <button key={v} type="button" role="radio" className="warna" aria-checked={r[k] === v} aria-label={nama[v]} data-rupa={`${k}-${v}`} style={{ background: `linear-gradient(135deg, ${daftar[v].join(', ')})` }} onClick={() => ubah(k, v)}/>);
  const saklar = (k, nama) => <button type="button" role="switch" aria-checked={r[k]} data-rupa={k} onClick={() => ubah(k, !r[k])}>{nama}</button>;
  return (
    <div className="mp-buat" data-buat-karakter>
      <div className="contoh"><Tokoh3d p={{ keahlian: 'sendiri', putri, rupa: { sendiri: r } }} size="100%" className="aspect-square"/><button type="button" className="mp-btn polos kecil" data-acak onClick={acak}><IkonPetak nama="dadu" className="h-6 w-6"/>{t('Acak')}</button></div>
      <div className="bagian">
        <Baris ikon="wajah" judul={t('Wajah')}>{warna('kulit', KULIT, n.kulit)}{teks('muka', n.muka)}{saklar('kacamata', t('Kacamata'))}{!putri && saklar('janggut', t('Janggut'))}</Baris>
        <Baris ikon="topi" judul={putri ? t('Kerudung') : t('Penutup kepala')}>{!putri && teks('kepala', n.kepala)}{warna('warnaKepala', WARNA, n.warna)}</Baris>
        <Baris ikon="baju" judul={t('Pakaian')}>{teks('baju', baju, bajuKini)}{warna('warnaBaju', WARNA, n.warna)}</Baris>
        <Baris ikon="tas" judul={t('Yang dibawa')}>{teks('bawa', n.bawa)}</Baris>
      </div>
    </div>
  );
};

/* ── Memilih karakter ── */
export const PilihKarakter = ({ atur, tabungan, onPilih, onNaik, onBuka }) => {
  const dipakai = idKarakter(atur.keahlian, tabungan), [lihat, setLihat] = useState(dipakai), id = lihat, x = M.karakter(id), kunci = M.bukaKarakter(tabungan, id), lv = tabungan.lv?.[id] || 1, harga = M.biayaNaik(lv), poin = tabungan.poin || 0, penuh = lv >= M.LEVEL_MAKS, sendiri = id === 'sendiri';
  const daya = sendiri ? M.pasangan(tabungan, atur.kekuatan) : [x.daya];
  return (
    <div className="mp-pilih-karakter">
      <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t('Pilih karaktermu')}>
        {[...Object.entries(M.KEAHLIAN), ['sendiri', M.SENDIRI]].map(([k, q]) => { const l = tabungan.lv?.[k] || 1; const p = { keahlian: k, putri: atur.putri, lv: l, rupa: { sendiri: atur.rupa } }, { buka } = M.bukaKarakter(tabungan, k); return (
          <button key={k} type="button" role="radio" aria-checked={dipakai === k} data-keahlian={k} data-tingkat={M.kelas(p)} data-terkunci={!buka || undefined} data-dilihat={id === k || undefined} className="mp-karakter" onClick={() => { setLihat(k); if (buka) onPilih(k); }}>
            <LencanaKelas p={p}/>
            <span className="bingkai"><Potret p={p}/>{buka ? <i className="lv">Lv {l}</i> : <IkonPetak nama="gembok" className="gembok"/>}</span>
            <b className="nama">{t(M.namaKarakter(k, atur.putri))}</b>
          </button>); })}
      </div>
      <div className="mp-kartu p-3.5" data-karakter-kini={id} aria-live="polite">
        <div className="flex items-start gap-3"><LencanaKelas p={{ keahlian: id, lv }} className="besar"/><div className="min-w-0 flex-1"><h3 className="text-lg font-semibold leading-tight">{t(M.namaKarakter(id, atur.putri))} <span className="text-sm font-medium" style={{ color: 'var(--redup)' }}>Lv {lv}</span></h3><p className="mt-0.5 text-sm leading-snug" style={{ color: 'var(--redup)' }}>{t(x.ket)}</p></div></div>
        {!kunci.buka && <p className="mp-syarat" data-syarat={kunci.target}><IkonPetak nama="gembok" className="h-7 w-7"/><span><b>{t('Terbuka sesudah {n} jawaban benar', { n: kunci.target })}</b><span className="batang" aria-hidden="true"><i style={{ width: `${kunci.n / kunci.target * 100}%` }}/></span>{satuan(kunci)}</span></p>}
        {sendiri && <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" className="mp-btn hijau rapat" data-buka-buat onClick={() => onBuka('buat')}><IkonPetak nama="pensil" className="h-6 w-6"/>{t('Atur tampilan')}</button><button type="button" className="mp-btn rapat" data-buka-koleksi onClick={() => onBuka('kekuatan')}><IkonPetak nama="kekuatan" className="h-6 w-6"/>{t('Atur kekuatan')}</button></div>}
        <div className="mt-3 grid gap-2">{daya.map(k => <KartuKekuatan key={k} kode={k}/>)}</div>
        <BatangStat karakter={{ keahlian: id, lv }} nanti={!penuh}/>
        {kunci.buka && <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className="mp-btn kecil" data-naik disabled={penuh || poin < harga} onClick={() => onNaik(id)}>{penuh ? t('Level tertinggi') : t('Naikkan, {n} poin', { n: harga })}</button>
          <p className="text-sm font-semibold" data-poin={poin}>{t('Poin ilmumu: {n}', { n: poin })}</p>
        </div>}
        <p className="mt-2 text-[13px] leading-snug" style={{ color: 'var(--redup)' }}>{t('Tiap jawaban benar dapat 10 poin, juara dapat tambahan 40. Poinnya cuma dari belajar, tidak bisa dibeli.')}</p>
      </div>
    </div>
  );
};

export const PilihBarang = ({ nilai, onPilih }) => (
  <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t('Pilih barang bawaanmu')}>
    {Object.entries(M.BARANG).map(([k, x]) => (
      <button key={k} type="button" role="radio" aria-checked={(M.BARANG[nilai] ? nilai : M.BARANG_AWAL) === k} data-barang={k} className="mp-pilih !flex-col !gap-1.5 !px-2.5 !py-3 !text-center" onClick={() => onPilih(k)}>
        <IkonPetak nama={x.gambar} className="h-12 w-12"/><b className="text-[15px] font-semibold leading-tight">{t(x.nama)}</b><span className="text-[13px] leading-snug" style={{ color: 'var(--redup)' }}>{t(x.ket)}</span>
      </button>
    ))}
  </div>
);

// Bekal yang sedang dipegang satu pemain.
export const BEKAL = { bantuan: ['bantuan', () => t('Buang 2 pilihan')], karneh: ['karneh', () => t('Numpang gratis')], pihak: ['pihak', () => t('Ganjil atau genap')], izin: ['izin', () => t('Tolak gangguan')] };
export const DaftarBekal = ({ p }) => (
  <ul className="mp-bekal">{Object.entries(BEKAL).map(([k, [ikon, nama]]) => <li key={k} data-bekal={k} data-kosong={!p[k] || undefined}><IkonPetak nama={ikon} className="h-9 w-9"/><b>{p[k] || 0}</b><span>{nama()}</span></li>)}</ul>
);
