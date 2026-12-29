/* Tampilan barang andalan (LIONTIN) dan Kartu Khusus Talqeeh Boardgame: layar memilihnya sebelum main, tiga kartu tertutup di petak Kejutan, dan
   liontin serta kartu yang sedang dipegang. Isinya di monopoli-liontin.js, gayanya di monopoli-gaya.js (.mp-liontin dan sesudahnya). */
import React, { useEffect, useState } from 'react';
import { t } from './i18n.js';
import { petaAda } from './monopoli-peta.js';
import { Dada, IkonPetak, Logo } from './monopoli-art.jsx';
import { gantiLiontin, satuan } from './monopoli-karakter.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { KARTU, LIONTIN, SLOT_LIONTIN, gambarLiontin, koleksiLiontin, liontinKu, liontinLawan } from './monopoli-liontin.js';

/* Layar penuh sebelum perkenalan pemain. `s`: permainan yang mau dimulai; tiap orang yang main di HP ini memilih bergantian.
   `awal`: pilihan terakhir pemilik akun. `onSelesai(pilihan)`: { [nomor pemain]: [kode, …] }. */
export const LayarLiontin = ({ s, tabungan, awal, Latar, Skala, Bulat, onSelesai, onBalik }) => {
  const orang = s.pemain.map((_, i) => i).filter(i => ['aku', 'teman'].includes(s.pemain[i].jenis)), isi = koleksiLiontin(tabungan), buka = isi.filter(x => x.buka).map(x => x.kode);
  const [ke, setKe] = useState(0), [semua, setSemua] = useState(() => Object.fromEntries(orang.map(i => [i, i ? liontinLawan(i) : liontinKu(tabungan, awal)]))), n = orang[ke], p = s.pemain[n], pilih = semua[n];
  const [lihat, setLihat] = useState(pilih[0] || buka[0]), x = isi.find(q => q.kode === lihat), l = LIONTIN[lihat], habis = ke === orang.length - 1;
  const ketuk = (k) => { setLihat(k); if (buka.includes(k)) setSemua(a => ({ ...a, [n]: gantiLiontin(a[n], k) })); };
  const lanjut = () => { if (habis) return onSelesai(semua); const m = orang[ke + 1]; setKe(ke + 1); setLihat(semua[m][0] || buka[0]); };
  return (
    <div className="mp-lobi" data-layar-liontin={n}>
      <Latar peta={petaAda(s.peta)}/>
      <Skala className="mp-kamar mp-liontin">
        <header className="atas"><Bulat ikon="balik" data-balik aria-label={t('Kembali')} onClick={() => (ke ? setKe(ke - 1) : onBalik())}/><h2>{t('Pilih barang andalanmu')}</h2>{orang.length > 1 && <span>{t('Giliran {nama}', { nama: p.nama })}</span>}</header>
        <section className="rak">
          <div className="kotak" role="group" aria-label={t('Pilih barang andalanmu')}>{isi.map(q => (
            <button key={q.kode} type="button" role="checkbox" aria-checked={pilih.includes(q.kode)} aria-label={q.buka ? t(LIONTIN[q.kode].nama) : `${t(LIONTIN[q.kode].nama)}, ${t('Terkunci')}`} data-liontin={q.kode} data-terkunci={!q.buka || undefined} data-dilihat={lihat === q.kode || undefined} onClick={() => ketuk(q.kode)}>
              <IkonPetak nama={gambarLiontin(q.kode)}/><b>{t(LIONTIN[q.kode].nama)}</b>{!q.buka && <IkonPetak nama="gembok" className="gembok"/>}</button>))}</div>
          <p className="ket" aria-live="polite"><b>{t(l.nama)}</b>{t(l.ket)} <i>{x.buka ? t('{n} kali tiap main', { n: l.kali }) : `${t('Terkunci')}: ${satuan(x)}`}</i></p>
        </section>
        <section className="pakai" style={{ '--w': warnaTim(p.rupa.kode) }}>
          <span className="foto"><Dada p={p} gilir/></span>
          <div className="slot2">{Array.from({ length: SLOT_LIONTIN }, (_, i) => pilih[i] ? <button key={pilih[i]} type="button" data-slot-liontin={pilih[i]} aria-label={t('Lepas {nama}', { nama: t(LIONTIN[pilih[i]].nama) })} onClick={() => ketuk(pilih[i])}><IkonPetak nama={gambarLiontin(pilih[i])}/></button> : <span key={i} aria-hidden="true"><IkonPetak nama="tambah"/></span>)}</div>
          <button type="button" className="mp-utama" data-liontin-siap onClick={lanjut}>{habis ? t('Main!') : t('Lanjut')}</button>
        </section>
      </Skala>
    </div>
  );
};

/* Tiga kartu tertutup. Yang diketuk terangkat, yang lain turun, lalu isinya dibuka oleh KartuTiba. */
export const AmbilKartu = ({ n, onAmbil }) => {
  const [pilih, setPilih] = useState(-1);
  useEffect(() => { if (pilih < 0) return; const id = setTimeout(() => onAmbil(pilih), 480); return () => clearTimeout(id); }, [pilih]);
  return (
    <div className="mp-giliran mp-ambil" data-ambil-kartu>
      <div className="pita" aria-live="polite"><b>{t('Ambil satu kartu')}</b><span>{t('Bisa kartu khusus, bisa kabar dadakan.')}</span></div>
      <div className="kartu" data-dipilih={pilih >= 0 || undefined}>{Array.from({ length: n }, (_, k) => (
        <button key={k} type="button" data-kartu-acak={k} data-punyaku={pilih === k || undefined} disabled={pilih >= 0} aria-label={t('Kartu {n}', { n: k + 1 })} onClick={() => setPilih(k)} style={{ animationDelay: `${k * 90}ms` }}><span className="balik"><span className="belakang"><Logo/></span></span></button>))}</div>
    </div>
  );
};

/* Liontin dan kartu simpanan satu pemain: [{ kode, nama, ket, gambar, sisa, kartu }]. Liontin yang sudah habis tetap ikut, redup. */
export const pegangan = (p) => [...Object.entries(p.liontin || {}).map(([k, sisa]) => ({ kode: k, ...LIONTIN[k], gambar: gambarLiontin(k), sisa })), ...Object.entries(p.simpan || {}).filter(([, sisa]) => sisa > 0).map(([k, sisa]) => ({ kode: k, ...KARTU[k], sisa, kartu: true }))];
// Deretan kecilnya di atas panel pemilik akun.
export const DeretPegangan = ({ p, onBuka }) => { const isi = pegangan(p); return isi.length > 0 && (
  <span className="mp-pegangan"><button type="button" data-pegangan={isi.length} aria-label={t('Andalan dan kartu yang kamu pegang')} onClick={onBuka}>{isi.map(x => <span key={x.kode} data-kartu={x.kartu || undefined} data-habis={!x.sisa || undefined} data-pegang={x.kode}><IkonPetak nama={x.gambar}/>{!x.kartu && x.sisa > 0 && <i key={x.sisa}>{x.sisa}</i>}</span>)}</button></span>
); };
export const DaftarPegangan = ({ p }) => { const isi = pegangan(p); return isi.length > 0 && (
  <ul className="mp-daftar-pegangan">{isi.map(x => <li key={x.kode} data-habis={!x.sisa || undefined}><IkonPetak nama={x.gambar}/><p><b>{t(x.nama)}</b>{t(x.ket)}</p><i>{x.kartu ? t('Kartu') : t('{n} kali lagi', { n: x.sisa })}</i></li>)}</ul>
); };
