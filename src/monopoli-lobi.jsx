/* Yang tampil di panggung sebelum dan sesudah papan: lobi (profil, karakter, map, tombol Mulai), perkenalan pemain, dan juara.
   Alurnya: halaman sampul → lobi → pilih materi → perkenalan → papan → juara → lobi lagi. */
import React, { useEffect, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { PETA, petaAda } from './monopoli-peta.js';
import { VERSI, potong } from './monopoli-lembar.js';
import { besarLobi } from './monopoli-letak.js';
import { le } from './monopoli-uang.js';
import { IkonPetak, LambangKeluarga, Merek, Tokoh3d, Wajah } from './monopoli-art.jsx';
import { LencanaKelas, PilihBarang, PilihKarakter } from './monopoli-karakter.jsx';
import { Konfeti, PilihMap } from './monopoli-layar.jsx';
import { Lembar, useUkuran } from './monopoli-panggung.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { KEKELUARGAAN } from './kompetisi-config.js';

/* Pemandangan di belakang lobi: bangunan yang sama dengan yang berdiri di papannya. */
const KOTA = ['tower', 'kurma', 'flat1', 'masjid', 'menara', 'azhar', 'kurma', 'flat2', 'piramida'];
const PEMANDANGAN = { kairo: KOTA, malam: KOTA, gurun: ['gunung', 'kurma', 'piramida', 'sphinx', 'obelisk', 'kuil', 'kurma', 'unta', 'tenda'], iskandariyah: ['mercusuar', 'kurma', 'flat1', 'abbas', 'qaitbay', 'perpusalex', 'kurma', 'jembatan', 'payung'] };
const Latar = ({ peta }) => (
  <div className="mp-latar" data-latar={peta} aria-hidden="true">
    <span className="mp-sinar"/>
    <div className="deret">{PEMANDANGAN[peta].map((n, i) => <span key={i} data-n={n} style={potong('kota', n)}/>)}</div>
    <div className="lantai"/>
  </div>
);
// Isinya digambar di ukuran acuan lalu dibesarkan utuh, jadi susunannya sama di HP dan laptop.
const Skala = ({ children, className = '', ...x }) => { const { w, h } = useUkuran(), k = besarLobi(w, h); return <div className={`mp-skala ${className}`} style={{ width: w / k, height: h / k, transform: `scale(${k})` }} {...x}>{children}</div>; };

const Ruas = ({ label, nilai, daftar, onPilih }) => (
  <div className="mp-ruas" role="group" aria-label={label || t('Putra atau putri')}>{label && <span>{label}</span>}<div>{daftar.map(([v, teks]) => <button key={String(v)} type="button" aria-pressed={nilai === v} onClick={() => onPilih(v)}>{teks}</button>)}</div></div>
);
const Panah = ({ kiri, ...x }) => <button type="button" className="mp-panah" data-kiri={kiri || undefined} aria-label={kiri ? t('Karakter sebelumnya') : t('Karakter berikutnya')} {...x}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={kiri ? 'M15 4 7 12l8 8' : 'M9 4l8 8-8 8'}/></svg></button>;

const Kekeluargaan = ({ atur, setAtur }) => (
  <>
    <p className="text-[14.5px] leading-snug">{t('Warnanya dipakai di atap rumah belajarmu.')}</p>
    <div className="mt-2.5 grid grid-cols-8 gap-2" role="radiogroup" aria-label={t('Kekeluargaanmu')}>
      {KEKELUARGAAN.map(k => <button key={k.kode} type="button" role="radio" aria-checked={atur.kode === k.kode} data-tokoh={k.kode} aria-label={k.lengkap} className="mp-pilih !flex-col !gap-1 !px-0.5 !py-2" onClick={() => setAtur({ kode: k.kode })}><LambangKeluarga kode={k.kode} size={46}/><span className="w-full truncate text-center text-[11.5px] font-bold">{k.nama}</span></button>)}
    </div>
  </>
);

/* ── Lobi ── */
const JUDUL = () => ({ karakter: t('Pilih karaktermu'), barang: t('Pilih barang bawaanmu'), keluarga: t('Kekeluargaanmu'), peta: t('Pilih map') });
export const Lobi = ({ nama, atur, setAtur, tabungan, onNaik, materi, simpanan, awal = null, onMulai, onLanjut, onMateri, onAturan, onKeluar }) => {
  const [buka, setBuka] = useState(awal), peta = petaAda(atur.peta), ahli = Object.keys(M.KEAHLIAN), id = M.KEAHLIAN[atur.keahlian] ? atur.keahlian : M.KEAHLIAN_AWAL, lv = tabungan.lv?.[id] || 1;
  const p = { keahlian: id, putri: atur.putri, lv }, asal = KEKELUARGAAN.find(k => k.kode === atur.kode), barang = M.BARANG[atur.barang] ? atur.barang : M.BARANG_AWAL, poin = tabungan.poin || 0, bisaNaik = lv < M.LEVEL_MAKS && poin >= M.biayaNaik(lv);
  const geser = (n) => setAtur({ keahlian: ahli[(ahli.indexOf(id) + n + ahli.length) % ahli.length] });
  const angka = [[t('Main'), tabungan.main || 0], [t('Menang'), tabungan.menang || 0], [t('Soal benar'), tabungan.jawab ? `${Math.round(tabungan.benar / tabungan.jawab * 100)}%` : '-']];
  const menu = [['karakter', M.KEAHLIAN[id].gambar, t('Karakter'), bisaNaik], ['barang', M.BARANG[barang].gambar, t('Barang')], ['keluarga', null, t('Kekeluargaan')], ['aturan', 'kartu', t('Cara main')]];
  return (
    <div className="mp-lobi" data-lobi>
      <Latar peta={peta}/>
      <Skala className="mp-lobi-isi">
        <header>
          <button type="button" className="mp-bulat" data-keluar-lobi aria-label={t('Keluar dari permainan')} onClick={onKeluar}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          <p className="merek"><Merek nama="lambang" className="h-10 w-10"/><span>Talqeeh <b>Boardgame</b></span></p>
          <button type="button" className="mp-poin" data-poin={poin} onClick={() => setBuka('karakter')}><IkonPetak nama="kitab" className="h-8 w-8"/><span>{t('Poin ilmu')}<b>{le(poin)}</b></span></button>
          <button type="button" className="mp-bulat" aria-pressed={!atur.bisu} aria-label={atur.bisu ? t('Suara mati') : t('Suara nyala')} onClick={() => setAtur({ bisu: !atur.bisu })}><IkonPetak nama={atur.bisu ? 'bisu' : 'suara'} className="h-7 w-7"/></button>
          <button type="button" className="mp-bulat" aria-pressed={!!atur.musik} aria-label={t('Musik latar')} onClick={() => setAtur({ musik: !atur.musik })}><IkonPetak nama="musik" className="h-7 w-7" style={atur.musik ? undefined : { filter: 'grayscale(1) brightness(1.7)' }}/></button>
        </header>
        <section className="kiri">
          <button type="button" className="mp-profil" data-profil style={{ '--w': warnaTim(atur.kode) }} onClick={() => setBuka('keluarga')}>
            <span className="atas"><span className="foto"><Wajah p={p}/><LencanaKelas lv={lv}/></span><span className="nama"><b>{nama}</b><span>{asal?.nama}</span><span>{t(M.KEAHLIAN[id].nama)}, Lv {lv}</span></span></span>
            <span className="angka">{angka.map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}</span>
          </button>
          <nav>{menu.map(([k, ikon, nama, tanda]) => <button key={k} type="button" data-lobi-buka={k} onClick={() => (k === 'aturan' ? onAturan() : setBuka(k))}>{ikon ? <IkonPetak nama={ikon} className="h-11 w-11"/> : <LambangKeluarga kode={atur.kode} size={42}/>}<b>{nama}</b>{tanda && <i aria-label={t('Bisa naik level')}>!</i>}</button>)}</nav>
        </section>
        <section className="tengah">
          <p className="papan-nama"><LencanaKelas lv={lv}/><b>{t(M.KEAHLIAN[id].nama)}</b><span>Lv {lv}</span></p>
          <button type="button" key={`${id}${atur.putri}`} className="badan" data-tokoh-lobi={id} aria-label={t('Lihat kekuatan {nama}', { nama: t(M.KEAHLIAN[id].nama) })} onClick={() => setBuka('karakter')}><Tokoh3d p={p} size="100%" className="aspect-square"/></button>
          <Panah kiri onClick={() => geser(-1)}/><Panah onClick={() => geser(1)}/>
          <p className="ket">{t(M.KEAHLIAN[id].ket)}</p>
        </section>
        <section className="kanan">
          <button type="button" className="mp-peta-lobi" data-ganti-peta onClick={() => setBuka('peta')}><img src={`/assets/monopoli/peta-${peta}.webp?v=${VERSI}`} alt="" width="560" height="380"/><span><b>{t(PETA[peta].nama)}</b><i>{t('Ganti map')}</i></span></button>
          <div className="setelan">
            <Ruas label={t('Lawan')} nilai={!!atur.teman} daftar={[[false, t('Komputer')], [true, t('Teman')]]} onPilih={v => setAtur({ teman: v })}/>
            <Ruas label={t('Jumlah')} nilai={atur.lawan} daftar={[1, 2, 3].map(n => [n, String(n)])} onPilih={v => setAtur({ lawan: v })}/>
            <Ruas label={t('Putaran')} nilai={atur.ronde} daftar={Object.entries(M.RONDE).map(([k, n]) => [k, String(n)])} onPilih={v => setAtur({ ronde: v })}/>
            <button type="button" className="mp-materi-lobi" data-materi-kini={materi.id} onClick={onMateri}><IkonPetak nama="kitab" className="h-8 w-8 shrink-0"/><span><i>{t('Materi')}</i><b>{materi.judul}</b></span></button>
          </div>
          <div className="mulai">
            {simpanan && <button type="button" className="mp-mulai kecil" data-lanjutkan onClick={onLanjut}><b>{t('Lanjutkan')}</b><span>{t('Putaran {n} dari {m}', { n: simpanan.ronde, m: simpanan.rondeMaks })}</span></button>}
            <button type="button" className="mp-mulai" data-mulai onClick={onMulai}><b>{simpanan ? t('Main baru') : t('Mulai')}</b></button>
          </div>
        </section>
      </Skala>
      {buka && <Lembar jenis="lebar" label={JUDUL()[buka]} onTutup={() => setBuka(null)}>
        <div data-lembar-lobi={buka}>
          <div className="mp-kepala-lobi"><h2 className="mp-h text-2xl leading-none">{JUDUL()[buka]}</h2>
            {(buka === 'karakter' || buka === 'keluarga') && <Ruas label="" nilai={!!atur.putri} daftar={[[false, t('Putra')], [true, t('Putri')]]} onPilih={v => setAtur({ putri: v })}/>}
            <button type="button" className="mp-btn hijau" data-tutup onClick={() => setBuka(null)}>{t('Pakai ini')}</button></div>
          {buka === 'keluarga' ? <Kekeluargaan atur={atur} setAtur={setAtur}/> : buka === 'karakter' ? <PilihKarakter atur={atur} tabungan={tabungan} onPilih={k => setAtur({ keahlian: k })} onNaik={onNaik}/> : buka === 'barang' ? <PilihBarang nilai={atur.barang} onPilih={k => setAtur({ barang: k })}/> : <PilihMap nilai={peta} onPilih={v => setAtur({ peta: v })}/>}
        </div>
      </Lembar>}
    </div>
  );
};

/* ── Perkenalan pemain sebelum papannya terbuka ── */
export const Jumpa = ({ s, materi, onSiap }) => {
  const peta = petaAda(s.peta);
  useEffect(() => { import('./monopoli-3d.js').catch(() => {}); const id = setTimeout(onSiap, 2800); return () => clearTimeout(id); }, []);
  return (
    <button type="button" className="mp-lobi mp-jumpa" data-jumpa onClick={onSiap}>
      <Latar peta={peta}/>
      <Skala className="mp-jumpa-isi">
        <b className="judul">{t(PETA[peta].nama)}</b>
        <span className="sub">{t('{n} putaran', { n: s.rondeMaks })}, {materi.judul}</span>
        <span className="deret">{s.pemain.map((p, i) => <span key={i} className="lawan" style={{ '--w': warnaTim(p.rupa.kode), animationDelay: `${i * 130}ms` }}><span className="foto"><Tokoh3d p={p} size="100%" className="aspect-square"/><LencanaKelas lv={p.lv}/></span><b>{p.nama}</b><span>{t(M.KEAHLIAN[p.keahlian]?.nama || '')}</span></span>)}</span>
        <span className="muat"><i/></span>
        <span className="sub">{t('Ketuk untuk langsung main')}</span>
      </Skala>
    </button>
  );
};

/* ── Juara: sebentar di panggung, pembahasan dan syahadahnya di halaman biasa ── */
export const Juara = ({ s, poin, onLagi, onLobi, onSyahadah }) => {
  const urut = M.peringkat(s), aku = s.pemain[0], juara = urut[0] === 0;
  return (
    <div className="mp-lobi mp-juara" data-monopoli-hasil>
      <Latar peta={petaAda(s.peta)}/>{s.pemain[urut[0]].jenis !== 'bot' && <Konfeti/>}
      <Skala className="mp-juara-isi">
        <h1 className="mp-judul">{juara ? t('Kamu juaranya!') : t('{nama} juaranya', { nama: s.pemain[urut[0]].nama })}</h1>
        {s.menang && <p className="sub">{s.menang.jenis === 'baris' ? t('Menang mendadak: satu sisi papan dikuasai di putaran {n}.', { n: s.ronde }) : t('Menang mendadak: tiga kawasan dikuasai di putaran {n}.', { n: s.ronde })}</p>}
        <div className="podium">{urut.map((i, n) => (
          <div key={i} data-urutan={n + 1}>
            {!n && <span aria-hidden="true" className="mp-piala" style={potong('kartu', 'menang')}/>}
            <Tokoh3d p={s.pemain[i]} size={n ? 92 : 122} dim={s.pemain[i].keluar}/>
            <span className="alas" style={{ height: 74 - n * 13 }}><b>{s.pemain[i].nama}</b><span>{le(M.kekayaan(s, i))} LE</span></span>
          </div>))}</div>
        <section className="ringkas">
          <dl><div><dt>{t('Soal benar')}</dt><dd>{aku.benar}/{aku.jawab}</dd></div><div><dt>{t('Urutan')}</dt><dd>{urut.indexOf(0) + 1}/{s.pemain.length}</dd></div><div data-poin-baru={poin}><dt>{t('Poin ilmu')}</dt><dd>+{poin}</dd></div></dl>
          <button type="button" className="mp-mulai" data-main-lagi onClick={onLagi}><b>{t('Main lagi')}</b></button>
          <button type="button" className="mp-btn" data-lihat-syahadah onClick={onSyahadah}>{t('Syahadah dan pembahasan')}</button>
          <button type="button" className="mp-btn polos" data-ke-lobi onClick={onLobi}>{t('Ke lobi')}</button>
        </section>
      </Skala>
    </div>
  );
};
