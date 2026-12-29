/* Karakter Talqeeh Boardgame: kartu bertingkat B sampai SS, batang angkanya, naik level dengan poin ilmu, pembuat karakter sendiri,
   koleksi kekuatan, dan barang bawaan. Angkanya di STAT, KEAHLIAN, KEKUATAN, dan BARANG (monopoli.js). Level hanya naik dari belajar;
   karakter, kekuatan, dan barang terbuka dari belajar atau dengan token (monopoli-toko.jsx). `onTawar`: ada kalau tokonya buka. */
import React, { useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import * as P from './monopoli-petualangan.js';
import { Dada, IkonPetak, Tokoh3d, Wajah } from './monopoli-art.jsx';
import { KULIT, PILIHAN, WARNA, rapikanRupa } from './monopoli-rupa.js';
import { hargaToko } from './monopoli-harga.js';
import { DADU, daduKu, gambarDadu, koleksiDadu } from './monopoli-isi-dadu.js';
import { LIONTIN, SLOT_LIONTIN, gambarLiontin, koleksiLiontin, liontinKu } from './monopoli-liontin.js';
import { HargaToken } from './monopoli-toko.jsx';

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
export const KartuKekuatan = ({ kode }) => { const k = M.KEKUATAN[kode]; return <div className="mp-daya" data-kekuatan={kode}><IkonPetak nama={k.gambar} className="h-8 w-8"/><p><b>{t(k.nama)}</b>{t(k.ket)}</p></div>; };
export const satuan = (x) => ({ benar: t('{n} dari {m} soal benar', { n: x.n, m: x.target }), main: t('{n} dari {m} kali main', { n: x.n, m: x.target }), menang: t('{n} dari {m} kali juara', { n: x.n, m: x.target }) })[x.apa];
export const namaKekuatan = (p) => M.kekuatanDari(p).map(k => t(M.KEKUATAN[k].nama)).join(', ');

export const KoleksiKekuatan = ({ atur, setAtur, tabungan, onTawar }) => {
  const pasang = M.pasangan(tabungan, atur.kekuatan), isi = M.koleksi(tabungan), sendiri = atur.keahlian === 'sendiri';
  // Yang kedua dipasang menggantikan yang paling lama; minimal satu selalu terpasang.
  const ubah = (k) => { const baru = pasang.includes(k) ? pasang.filter(x => x !== k) : [...pasang, k].slice(-M.SLOT); if (baru.length) setAtur({ kekuatan: baru }); };
  return (
    <div data-koleksi>
      <div className="mp-koleksi-atas">
        <p>{t('Pasang {n} kekuatan di Karakterku. Yang terkunci terbuka dari catatan belajarmu.', { n: M.SLOT })} {t('Tiap {n} jawaban benar, satu kekuatan aktif sendiri.', { n: M.DAYA_PENUH })}</p>
        <b data-terbuka={isi.filter(x => x.buka).length}>{t('{n} dari {m} terbuka', { n: isi.filter(x => x.buka).length, m: isi.length })}</b>
        {!sendiri && <button type="button" className="mp-btn kecil" data-pakai-sendiri onClick={() => setAtur({ keahlian: 'sendiri' })}>{t('Pakai Karakterku')}</button>}
      </div>
      <div className="mp-koleksi" role="group" aria-label={t('Koleksi kekuatan')}>
        {isi.map(x => { const k = M.KEKUATAN[x.kode]; return (
          <button key={x.kode} type="button" data-kekuatan={x.kode} data-terkunci={!x.buka || undefined} disabled={!x.buka && !onTawar} aria-pressed={pasang.includes(x.kode)} onClick={() => (x.buka ? ubah(x.kode) : onTawar({ jenis: 'kekuatan', kode: x.kode }))}>
            <IkonPetak nama={k.gambar} className="lambang"/><span className="isi"><b>{t(k.nama)}</b><span>{t(k.ket)}</span>
              {!x.buka && <span className="syarat"><span className="batang" aria-hidden="true"><i style={{ width: `${x.n / x.target * 100}%` }}/></span><span className="baris">{satuan(x)}{onTawar && <HargaToken n={hargaToko('kekuatan', x.kode)}/>}</span></span>}</span>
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
  const warna = (k, daftar, nama) => PILIHAN[k].map(v => <button key={v} type="button" role="radio" className="warna" aria-checked={r[k] === v} aria-label={nama[v]} data-rupa={`${k}-${v}`} style={{ background: daftar[v][0] }} onClick={() => ubah(k, v)}/>);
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

/* ── Memilih karakter ── Satu layar penuh. Yang di tengah sedang dilihat, dan baru dipakai setelah tombolnya ditekan. */
const IKON_STAT = { dadu: 'dadu', sewa: 'kunci', mampir: 'teko', tarif: 'uang', rebut: 'markaz', kiriman: 'paket' };
export const PilihKarakter = ({ atur, tabungan, onPilih, onNaik, onBuka, onTutup, onTawar, ruas }) => {
  const daftar = [...Object.keys(M.KEAHLIAN), 'sendiri'], dipakai = idKarakter(atur.keahlian, tabungan), [id, setLihat] = useState(dipakai), x = M.karakter(id), kunci = M.bukaKarakter(tabungan, id), lv = tabungan.lv?.[id] || 1, harga = M.biayaNaik(lv), poin = tabungan.poin || 0, penuh = lv >= M.LEVEL_MAKS, sendiri = id === 'sendiri';
  const daya = sendiri ? M.pasangan(tabungan, atur.kekuatan) : [x.daya], tokoh = (k) => ({ keahlian: k, putri: atur.putri, lv: tabungan.lv?.[k] || 1, rupa: { sendiri: atur.rupa } }), dekat = (n) => daftar[(daftar.indexOf(id) + n + daftar.length) % daftar.length], tertutup = (k) => !M.bukaKarakter(tabungan, k).buka || undefined, nama = (k) => t(M.namaKarakter(k, atur.putri));
  return (
    <>
      <header className="atas"><button type="button" className="mp-bulat" data-tutup aria-label={t('Kembali')} onClick={onTutup}><IkonPetak nama="balik"/></button><h2>{t('Karakter')}</h2>{ruas}<span className="mp-poin" data-poin={poin} aria-label={t('Poin ilmumu: {n}', { n: poin })}><IkonPetak nama="buku"/>{poin}</span></header>
      <div className="pentas">
        {[-1, 1].map(n => <button key={n} type="button" className="samping" data-arah={n} data-terkunci={tertutup(dekat(n))} aria-label={nama(dekat(n))} data-tingkat={M.kelas(tokoh(dekat(n)))} onClick={() => setLihat(dekat(n))}><Dada p={tokoh(dekat(n))}/></button>)}
        <div key={id + atur.putri} className="utama" data-terkunci={tertutup(id)} data-tingkat={M.kelas(tokoh(id))}><Dada p={tokoh(id)} gilir={kunci.buka}/></div>
        <div className="pilih" role="radiogroup" aria-label={t('Pilih karaktermu')}>{daftar.map(k => <button key={k} type="button" role="radio" aria-checked={dipakai === k} aria-label={nama(k)} data-keahlian={k} data-tingkat={M.kelas(tokoh(k))} data-terkunci={tertutup(k)} data-dilihat={id === k || undefined} onClick={() => setLihat(k)}><Wajah p={tokoh(k)}/>{tertutup(k) && <IkonPetak nama="gembok" className="gembok"/>}</button>)}</div>
      </div>
      <section className="data" data-karakter-kini={id} aria-live="polite">
        <div className="nama"><LencanaKelas p={tokoh(id)}/><h3>{nama(id)}</h3></div>
        {kunci.buka ? <div className="level"><b>{lv}</b><span><i style={{ width: `${penuh ? 100 : Math.min(100, poin / harga * 100)}%` }}/><em>{penuh ? t('Level tertinggi') : `${Math.min(poin, harga)}/${harga}`}</em></span><small>{t('Poin ilmu')}</small></div>
          : <div className="level" data-syarat={kunci.target}><b><span className="sr-only">{t('Terkunci')}</span>?</b><span><i style={{ width: `${kunci.n / kunci.target * 100}%` }}/><em>{kunci.n}/{kunci.target}</em></span><small>{t('soal benar untuk membuka')}</small></div>}
        <div className="daya">{daya.map(k => <div key={k} data-kekuatan={k}><span className="kotak"><IkonPetak nama={M.KEKUATAN[k].gambar}/></span><p><b>{t(M.KEKUATAN[k].nama)}</b>{daya.length < 2 && t(M.KEKUATAN[k].ket)}</p></div>)}</div>
        <dl className="angka">{Object.entries(M.STAT).map(([k, judul]) => { const n = M.nilaiStat(tokoh(id), k), b = M.nilaiStat({ ...tokoh(id), lv: lv + 1 }, k); return <div key={k} data-stat={k}><IkonPetak nama={IKON_STAT[k]}/><span><dt>{t(judul)}</dt><dd>{n}%{!penuh && kunci.buka && b > n && <u>+{b - n}</u>}</dd></span></div>; })}</dl>
        <div className="tombol">
          {sendiri && <button type="button" className="mp-btn polos" data-buka-buat onClick={() => onBuka('buat')}>{t('Tampilan')}</button>}{sendiri && <button type="button" className="mp-btn polos" data-buka-koleksi onClick={() => onBuka('kekuatan')}>{t('Kekuatan')}</button>}
          {kunci.buka && <button type="button" className="mp-btn hijau" data-naik disabled={penuh || poin < harga} aria-label={penuh ? t('Level tertinggi') : t('Naikkan, {n} poin', { n: harga })} onClick={() => onNaik(id)}>{penuh ? t('Maksimal') : <>{t('Naikkan')}<IkonPetak nama="buku"/>{harga}</>}</button>}
          {!kunci.buka && onTawar ? <button type="button" className="mp-btn hijau" data-tawar-karakter={id} onClick={() => onTawar({ jenis: 'karakter', kode: id })}>{t('Buka')}<HargaToken n={hargaToko('karakter', id)}/></button> : <button type="button" className="mp-btn" data-pakai={id} disabled={!kunci.buka} onClick={() => { onPilih(id); onTutup(); }}>{!kunci.buka ? t('Terkunci') : t('Pakai')}</button>}
        </div>
      </section>
    </>
  );
};

// Barang bawaan. Yang belum didapat dari mode petualangan terkunci, dan tahap yang memberikannya ditulis di situ.
export const PilihBarang = ({ nilai, tabungan, onPilih, onTawar }) => (
  <div className="mp-koleksi-barang" role="radiogroup" aria-label={t('Pilih barang bawaanmu')}>
    {Object.entries(M.BARANG).map(([k, x]) => { const punya = P.punyaBarang(tabungan, k), a = P.asalBarang(k); return (
      <button key={k} type="button" role="radio" aria-checked={P.barangKu(tabungan, nilai) === k} data-barang={k} data-terkunci={!punya || undefined} disabled={!punya && !onTawar} onClick={() => (punya ? onPilih(k) : onTawar({ jenis: 'barang', kode: k }))}>
        <IkonPetak nama={x.gambar}/><span><b>{t(x.nama)}</b><small>{punya ? t(x.ket) : t('Petualangan {kota}, tahap {n}', { kota: t(P.WILAYAH[a.wilayah].nama), n: a.nomor })}</small>{!punya && onTawar && <HargaToken n={hargaToko('barang', k)}/>}</span>
      </button>); })}
  </div>
);

// Liontin yang dipakai, paling banyak SLOT_LIONTIN. Yang ketiga menggantikan yang paling lama dipasang.
export const gantiLiontin = (pilih, k) => (pilih.includes(k) ? pilih.filter(x => x !== k) : [...pilih, k].slice(-SLOT_LIONTIN));
export const PilihLiontin = ({ nilai, tabungan, onPilih, onTawar }) => { const pilih = liontinKu(tabungan, nilai); return (
  <>
    <p className="mp-liontin-antar">{t('Bawa {n} andalan tiap main. Masing-masing terpakai sendiri di kesempatannya.', { n: SLOT_LIONTIN })}</p>
    <div className="mp-koleksi-barang mp-koleksi-liontin" role="group" aria-label={t('Pilih barang andalanmu')}>
      {koleksiLiontin(tabungan).map(x => { const l = LIONTIN[x.kode]; return (
        <button key={x.kode} type="button" role="checkbox" aria-checked={pilih.includes(x.kode)} data-liontin={x.kode} data-terkunci={!x.buka || undefined} disabled={!x.buka && !onTawar} onClick={() => (x.buka ? onPilih(gantiLiontin(pilih, x.kode)) : onTawar({ jenis: 'liontin', kode: x.kode }))}>
          <IkonPetak nama={gambarLiontin(x.kode)}/><span><b>{t(l.nama)}</b><small>{t(l.ket)}</small><small className="kali">{x.buka ? t('{n} kali tiap main', { n: l.kali }) : satuan(x)}</small>{!x.buka && onTawar && <HargaToken n={hargaToko('liontin', x.kode)}/>}</span>
        </button>); })}
    </div>
  </>
); };

export const PilihDadu = ({ nilai, tabungan, onPilih, onTawar }) => (
  <>
    <p className="mp-liontin-antar">{t('Angkanya sama acaknya untuk semua dadu. Yang beda gaya mendaratnya dan bonus kecilnya.')}</p>
    <div className="mp-koleksi-barang mp-koleksi-liontin" role="radiogroup" aria-label={t('Pilih dadumu')}>
      {koleksiDadu(tabungan).map(x => { const l = DADU[x.kode]; return (
        <button key={x.kode} type="button" role="radio" aria-checked={daduKu(tabungan, nilai) === x.kode} data-dadu={x.kode} data-terkunci={!x.buka || undefined} disabled={!x.buka && !onTawar} onClick={() => (x.buka ? onPilih(x.kode) : onTawar({ jenis: 'dadu', kode: x.kode }))}>
          <IkonPetak nama={gambarDadu(x.kode)}/><span><b>{t(l.nama)}</b><small>{t(l.ket)}</small>{(l.kali > 0 || !x.buka) && <small className="kali">{x.buka ? t('{n} kali tiap main', { n: l.kali }) : satuan(x)}</small>}{!x.buka && onTawar && <HargaToken n={hargaToko('dadu', x.kode)}/>}</span>
        </button>); })}
    </div>
  </>
);

// Bekal yang sedang dipegang satu pemain.
export const BEKAL = { bantuan: ['bantuan', () => t('Buang 2 pilihan')], karneh: ['karneh', () => t('Numpang gratis')], pihak: ['pihak', () => t('Ganjil atau genap')], izin: ['izin', () => t('Tolak gangguan')] };
export const DaftarBekal = ({ p }) => (
  <ul className="mp-bekal">{Object.entries(BEKAL).map(([k, [ikon, nama]]) => <li key={k} data-bekal={k} data-kosong={!p[k] || undefined}><IkonPetak nama={ikon} className="h-8 w-8"/><b>{p[k] || 0}</b><span>{nama()}</span></li>)}</ul>
);
