/* Yang tampil di panggung sebelum dan sesudah papan: lobi (profil, karakter, map, tombol Mulai), perkenalan pemain, dan juara.
   Alurnya: halaman sampul → lobi → map dan mode → ruang persiapan → pilih materi → perkenalan → papan → juara → lobi lagi. */
import React, { useEffect, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { PETA, petaAda } from './monopoli-peta.js';
import { VERSI, potong } from './monopoli-lembar.js';
import { besarLobi } from './monopoli-letak.js';
import { le } from './monopoli-uang.js';
import { IkonPetak, LambangKeluarga, Merek, Potret, Wajah } from './monopoli-art.jsx';
import { BatangStat, BuatKarakter, KoleksiKekuatan, LencanaKelas, PilihBarang, PilihKarakter, idKarakter, namaKekuatan } from './monopoli-karakter.jsx';
import { Konfeti } from './monopoli-layar.jsx';
import { Lembar, useUkuran } from './monopoli-panggung.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { KEKELUARGAAN } from './kompetisi-config.js';

/* Lukisan di belakang lobi, satu untuk tiap map (scripts/aset-monopoli/latar.py). Dipakai juga di kartu profil. */
const latar = (peta) => ({ '--latar': `url(/assets/monopoli/latar-${peta}.webp?v=${VERSI})` });
const Latar = () => <div className="mp-latar" aria-hidden="true"/>;
// Isinya digambar di ukuran acuan lalu dibesarkan utuh, jadi susunannya sama di HP dan laptop.
const Skala = ({ children, className = '', ...x }) => { const { w, h } = useUkuran(), k = besarLobi(w, h); return <div className={`mp-skala ${className}`} style={{ width: w / k, height: h / k, transform: `scale(${k})` }} {...x}>{children}</div>; };

const Ruas = ({ label, nilai, daftar, onPilih }) => (
  <div className="mp-ruas" role="group" aria-label={label || t('Putra atau putri')}>{label && <span>{label}</span>}<div>{daftar.map(([v, teks]) => <button key={String(v)} type="button" aria-pressed={nilai === v} onClick={() => onPilih(v)}>{teks}</button>)}</div></div>
);
const Panah = ({ kiri, ...x }) => <button type="button" className="mp-panah" data-kiri={kiri || undefined} aria-label={kiri ? t('Map sebelumnya') : t('Map berikutnya')} {...x}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={kiri ? 'M15 4 7 12l8 8' : 'M9 4l8 8-8 8'}/></svg></button>;
const Garis = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d}/></svg>;
const MAHKOTA = 'M4 30 1 9l11 8L22 2l10 15 11-8-3 21z', SILANG = 'M6 6l12 12M18 6 6 18', BALIK = 'M14 5l-7 7 7 7', RUMAH = 'M4 11.5 12 5l8 6.5M6.5 10.5V19h11v-8.5';
const Bintang = ({ n }) => <span className="mp-bintang" role="img" aria-label={t('{n} dari 3 bintang', { n })}>{[1, 2, 3].map(i => <svg key={i} viewBox="0 0 24 24" data-nyala={i <= n || undefined} aria-hidden="true"><path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>)}</span>;

const Kekeluargaan = ({ atur, setAtur }) => (
  <>
    <p className="text-[14.5px] leading-snug">{t('Warnanya dipakai di atap rumah belajarmu.')}</p>
    <div className="mp-keluarga" role="radiogroup" aria-label={t('Kekeluargaanmu')}>
      {KEKELUARGAAN.map(k => <button key={k.kode} type="button" role="radio" aria-checked={atur.kode === k.kode} data-tokoh={k.kode} aria-label={k.lengkap} className="mp-pilih !flex-col !gap-1 !px-0.5 !py-2" onClick={() => setAtur({ kode: k.kode })}><LambangKeluarga kode={k.kode} size={46}/><span className="w-full truncate text-center text-[11.5px] font-bold">{k.nama}</span></button>)}
    </div>
  </>
);

/* ── Panel tengah: capaian dan riwayat main sendiri ── */
const CAPAIAN = () => ({ main: ['dadu', t('Selesai main')], menang: ['piala', t('Jadi juara')], benar: ['buku', t('Soal benar')] });
const tanggal = (saat) => { const d = new Date(saat); return `${d.getDate()}/${d.getMonth() + 1}`; };
const PanelCatatan = ({ nama, p, tabungan, onKekuatan }) => {
  const [tab, setTab] = useState('capaian'), nama3 = CAPAIAN(), riwayat = tabungan.riwayat || [], pasang = M.kekuatanDari(p);
  return (
    <>
      <div className="tab" role="tablist">{[['capaian', t('Capaianku')], ['kekuatan', t('Kekuatanku')], ['riwayat', t('Riwayat')]].map(([k, teks]) => <button key={k} type="button" role="tab" aria-selected={tab === k} data-tab={k} onClick={() => setTab(k)}>{teks}</button>)}</div>
      <div className="isi" role="tabpanel">
        {tab === 'capaian' ? <>
          <div className="baris aku"><span className="foto"><Wajah p={p}/></span><b>{nama}</b><span className="nilai"><IkonPetak nama="kitab" className="h-6 w-6"/><b>{le(tabungan.poin || 0)}</b></span></div>
          {M.capaian(tabungan).map(x => (
            <div key={x.kode} className="baris" data-capaian={x.kode}><IkonPetak nama={nama3[x.kode][0]} className="ikon"/><span className="nama"><b>{nama3[x.kode][1]}</b><span className="batang" aria-hidden="true"><i style={{ width: `${Math.min(100, x.n / x.target * 100)}%` }}/></span></span><span className="hitung">{le(x.n)}/{x.target}</span><Bintang n={x.bintang}/></div>))}
        </> : tab === 'kekuatan' ? <button type="button" className="kekuatan" data-buka-koleksi onClick={onKekuatan} aria-label={t('Koleksi kekuatan')}>{M.koleksi(tabungan).map(x => <span key={x.kode} data-terkunci={!x.buka || undefined} data-pasang={pasang.includes(x.kode) || undefined}><IkonPetak nama={M.KEKUATAN[x.kode].gambar}/><b>{t(M.KEKUATAN[x.kode].nama)}</b></span>)}</button>
        : riwayat.length ? riwayat.slice(0, 4).map((x, i) => (
          <div key={i} className="baris" data-riwayat={i}><i className="urutan" data-n={x.urutan}>{x.urutan}</i><span className="nama"><b>{x.materi}</b><small>{t(PETA[petaAda(x.peta)].nama)}, {tanggal(x.saat)}</small></span><span className="hitung">{t('{n} dari {m} benar', { n: x.benar, m: x.jawab })}</span></div>
        )) : <p className="kosong">{t('Belum ada permainan yang selesai. Hasilnya nanti tercatat di sini.')}</p>}
      </div>
    </>
  );
};

/* ── Lobi ── `tahap`: rumah (kartu pelajar), pilih (map dan mode), lalu kamar (ruang persiapan). */
const JUDUL = () => ({ karakter: t('Pilih karaktermu'), barang: t('Pilih barang bawaanmu'), keluarga: t('Kekeluargaanmu'), buat: t('Buat karaktermu'), kekuatan: t('Koleksi kekuatan') });
export const Lobi = ({ nama, atur, setAtur, tabungan, onNaik, materi, simpanan, awal = null, onMulai, onLanjut, onMateri, onAturan, onKeluar }) => {
  const [buka, setBuka] = useState(awal), [tahap, setTahap] = useState('rumah'), peta = petaAda(atur.peta), id = idKarakter(atur.keahlian, tabungan), lv = tabungan.lv?.[id] || 1;
  const p = { keahlian: id, putri: atur.putri, lv, rupa: { sendiri: atur.rupa }, ...(id === 'sendiri' ? { kekuatan: M.pasangan(tabungan, atur.kekuatan) } : {}) }, asal = KEKELUARGAAN.find(k => k.kode === atur.kode), barang = M.BARANG[atur.barang] ? atur.barang : M.BARANG_AWAL, poin = tabungan.poin || 0, penuh = lv >= M.LEVEL_MAKS, harga = M.biayaNaik(lv), bisaNaik = !penuh && poin >= harga;
  const daftarPeta = Object.keys(PETA), dekat = (n) => daftarPeta[(daftarPeta.indexOf(peta) + n + daftarPeta.length) % daftarPeta.length], gambarPeta = (x) => `/assets/monopoli/peta-${x}.webp?v=${VERSI}`;
  const menu = [['karakter', 'sendiri', t('Karakter'), bisaNaik], ['keluarga', null, t('Keluarga')], ['barang', M.BARANG[barang].gambar, t('Barang')], ['materi', 'kitab', t('Materi')]];
  const tombolSuara = <>
    <button type="button" className="mp-bulat" aria-pressed={!atur.bisu} aria-label={atur.bisu ? t('Suara mati') : t('Suara nyala')} onClick={() => setAtur({ bisu: !atur.bisu })}><IkonPetak nama={atur.bisu ? 'bisu' : 'suara'}/></button>
    <button type="button" className="mp-bulat" aria-pressed={!!atur.musik} aria-label={t('Musik latar')} onClick={() => setAtur({ musik: !atur.musik })}><IkonPetak nama={atur.musik ? 'musik' : 'senyap'}/></button></>;
  return (
    <div className="mp-lobi" data-lobi data-tahap={tahap} style={latar(peta)}>
      <Latar/>
      {tahap === 'rumah' && <Skala className="mp-rumah">
        <nav>{menu.map(([k, ikon, teks, tanda]) => <button key={k} type="button" data-lobi-buka={k} onClick={() => (k === 'materi' ? onMateri() : setBuka(k))}>{ikon ? <IkonPetak nama={ikon}/> : <LambangKeluarga kode={atur.kode} size={38}/>}<b>{teks}</b>{tanda && <i aria-label={t('Bisa naik level')}>!</i>}</button>)}</nav>
        <section className="kartu-pelajar">
          <button type="button" className="mp-idku" data-profil data-tokoh-lobi={id} style={{ '--w': warnaTim(atur.kode) }} aria-label={t('Lihat kekuatan {nama}', { nama: t(M.namaKarakter(id, atur.putri)) })} onClick={() => setBuka('karakter')}>
            <span className="kepala"><LencanaKelas p={p}/><b>{t(M.namaKarakter(id, atur.putri))}</b></span>
            <Potret key={`${id}${atur.putri}`} p={p} className="badan"/>
            <span className="nama"><LambangKeluarga kode={atur.kode} size={30}/><span><b>{nama}</b><small>{asal?.nama}</small></span><i>Lv {lv}</i></span>
          </button>
          <button type="button" className="mp-mulai" data-masuk onClick={() => setTahap('pilih')}><IkonPetak nama="dadu"/><b>{t('Ayo main!')}</b></button>
        </section>
        <section className="papan-catatan">
          <p className="merek"><Merek nama="lambang" className="h-8 w-8"/><span className="mp-emas">Talqeeh Boardgame</span></p>
          <div className="bingkai"><PanelCatatan nama={nama} p={p} tabungan={tabungan} onKekuatan={() => setBuka('kekuatan')}/>
            {simpanan ? <div className="kaki"><span>{t('Permainanmu belum selesai, putaran {n} dari {m}.', { n: simpanan.ronde, m: simpanan.rondeMaks })}</span><button type="button" data-lanjutkan onClick={onLanjut}>{t('Lanjutkan')}</button></div>
              : <div className="kaki"><span>{penuh ? t('Karaktermu sudah di level tertinggi.') : t('Naik ke Lv {n}', { n: lv + 1 })}{!penuh && <span className="batang" aria-hidden="true"><i style={{ width: `${Math.min(100, poin / harga * 100)}%` }}/></span>}</span>{!penuh && <button type="button" disabled={!bisaNaik} data-naik-lobi onClick={() => onNaik(id)}>{bisaNaik ? t('Naikkan') : t('{n} poin lagi', { n: harga - poin })}</button>}</div>}
          </div>
        </section>
        <aside>{tombolSuara}
          <button type="button" className="mp-bulat" data-lobi-buka="aturan" aria-label={t('Cara main')} onClick={onAturan}><b>?</b></button>
          <button type="button" className="mp-bulat" data-keluar-lobi aria-label={t('Keluar dari permainan')} onClick={onKeluar}><Garis d={SILANG}/></button></aside>
        <footer>{[['kitab', t('Poin ilmu'), le(poin), { 'data-poin': poin }], ['dadu', t('Main'), le(tabungan.main || 0)], ['piala', t('Menang'), le(tabungan.menang || 0)], ['buku', t('Jawaban benar'), tabungan.jawab ? `${Math.round(tabungan.benar / tabungan.jawab * 100)}%` : '-']].map(([ikon, teks, n, x]) => <span key={teks} {...x}><IkonPetak nama={ikon}/>{teks}<b>{n}</b></span>)}</footer>
      </Skala>}

      {tahap === 'pilih' && <Skala className="mp-pilih-mode">
        <header><button type="button" className="mp-bulat" data-balik aria-label={t('Kembali')} onClick={() => setTahap('rumah')}><Garis d={BALIK}/></button><span className="mp-hias"><h2 className="mp-emas">{t('Pilih map')}</h2></span><button type="button" className="mp-bulat" aria-label={t('Ke lobi')} onClick={() => setTahap('rumah')}><Garis d={RUMAH}/></button></header>
        <section className="korsel">
          {[-1, 1].map(n => <img key={dekat(n)} src={gambarPeta(dekat(n))} alt="" width="560" height="380" data-sisi={n}/>)}
          <div className="kini" key={peta} data-peta-kini={peta}><img src={gambarPeta(peta)} alt="" width="560" height="380"/><b>{t(PETA[peta].nama)}</b></div>
          <Panah kiri onClick={() => setAtur({ peta: dekat(-1) })}/><Panah onClick={() => setAtur({ peta: dekat(1) })}/>
          <p aria-live="polite">{t(PETA[peta].ket)}</p>
        </section>
        <section className="mode">{[[false, 'komputer', 'dadu', t('Lawan komputer'), t('Main sendiri, langsung mulai')], [true, 'teman', 'ramah', t('Main bareng teman'), t('Satu layar, dimainkan bergantian')]].map(([v, k, ikon, judul, ket]) => (
          <button key={k} type="button" data-mode={k} onClick={() => { setAtur({ teman: v }); setTahap('kamar'); }}><span className="gambar">{v ? <><Wajah p={{ keahlian: 'maba', putri: false }}/><Wajah p={{ keahlian: 'thalib', putri: true }}/></> : <IkonPetak nama={ikon}/>}</span><span><b>{judul}</b><small>{ket}</small></span></button>))}</section>
      </Skala>}

      {tahap === 'kamar' && <Skala className="mp-kamar">
        <header><button type="button" className="mp-bulat" data-balik aria-label={t('Kembali')} onClick={() => setTahap('pilih')}><Garis d={BALIK}/></button><h2 className="mp-emas">{t(PETA[peta].nama)}</h2><span>{atur.teman ? t('Main bareng teman') : t('Lawan komputer')}</span><button type="button" className="mp-bulat" aria-label={t('Ke lobi')} onClick={() => setTahap('rumah')}><Garis d={SILANG}/></button></header>
        <section className="bawaan">
          <h3>{t('Barang bawaan')}</h3>
          <div className="barang" role="radiogroup" aria-label={t('Pilih barang bawaanmu')}>{Object.entries(M.BARANG).map(([k, x]) => <button key={k} type="button" role="radio" aria-checked={barang === k} data-barang={k} onClick={() => setAtur({ barang: k })}><IkonPetak nama={x.gambar}/><b>{t(x.nama)}</b></button>)}</div>
          <p className="ket" aria-live="polite">{t(M.BARANG[barang].ket)}</p>
          <button type="button" className="dipakai" onClick={() => setBuka('karakter')}><span className="foto"><Wajah p={p}/><LencanaKelas p={p}/></span><span className="data"><b>{t(M.namaKarakter(id, atur.putri))}</b><small><IkonPetak nama="kekuatan"/><span>{namaKekuatan(p)}</span></small><BatangStat karakter={{ keahlian: id, lv }}/></span><i>{t('Ganti')}</i></button>
        </section>
        <section className="peserta">
          <div className="slot">{[0, 1, 2, 3].map(i => { const isi = i <= atur.lawan; return i === 0 ? <span key={i} data-isi style={{ '--w': warnaTim(atur.kode) }}><span className="foto"><Wajah p={p}/></span><b>{nama.split(' ')[0]}</b></span>
            : <button key={i} type="button" data-slot={i} data-isi={isi || undefined} aria-label={isi ? t('Kurangi pemain') : t('Tambah pemain')} disabled={isi && atur.lawan === 1} onClick={() => setAtur({ lawan: isi ? atur.lawan - 1 : i })}>{isi ? <><span className="foto"><Merek nama="lambang"/></span><b>{atur.teman ? t('Teman {n}', { n: i }) : t('Komputer {n}', { n: i })}</b></> : <><span className="tambah">+</span><b>{t('Tambah')}</b></>}</button>; })}</div>
          <Ruas label={t('Putaran')} nilai={atur.ronde} daftar={Object.entries(M.RONDE).map(([k, n]) => [k, String(n)])} onPilih={v => setAtur({ ronde: v })}/>
          <button type="button" className="mp-materi-lobi" data-materi-kini={materi.id} onClick={onMateri}><IkonPetak nama="kitab" className="h-8 w-8 shrink-0"/><span><i>{t('Materi')}</i><b>{materi.judul}</b></span></button>
          <button type="button" className="mp-mulai" data-mulai onClick={onMulai}><b>{t('Mulai')}</b></button>
          {simpanan && <p className="catatan">{t('Memulai permainan baru menghapus permainan yang belum selesai.')}</p>}
        </section>
      </Skala>}

      {buka && <Lembar jenis="lebar" label={JUDUL()[buka]} onTutup={() => setBuka(null)}>
        <div data-lembar-lobi={buka}>
          <div className="mp-kepala-lobi"><h2 className="mp-h text-2xl leading-none">{JUDUL()[buka]}</h2>
            {['karakter', 'keluarga', 'buat'].includes(buka) && <Ruas label="" nilai={!!atur.putri} daftar={[[false, t('Putra')], [true, t('Putri')]]} onPilih={v => setAtur({ putri: v })}/>}
            <button type="button" className="mp-btn hijau" data-tutup onClick={() => setBuka(['buat', 'kekuatan'].includes(buka) && id === 'sendiri' ? 'karakter' : null)}>{buka === 'kekuatan' ? t('Selesai') : buka === 'karakter' ? t('Pakai {nama}', { nama: t(M.namaKarakter(id, atur.putri)) }) : t('Pakai ini')}</button></div>
          {buka === 'keluarga' ? <Kekeluargaan atur={atur} setAtur={setAtur}/> : buka === 'karakter' ? <PilihKarakter atur={atur} tabungan={tabungan} onPilih={k => setAtur({ keahlian: k })} onNaik={onNaik} onBuka={setBuka}/> : buka === 'buat' ? <BuatKarakter atur={atur} setAtur={setAtur}/> : buka === 'kekuatan' ? <KoleksiKekuatan atur={atur} setAtur={setAtur} tabungan={tabungan}/> : <PilihBarang nilai={atur.barang} onPilih={k => setAtur({ barang: k })}/>}
        </div>
      </Lembar>}
    </div>
  );
};

/* ── Perkenalan pemain sebelum papannya terbuka ── */
const TIP = () => [t('Kuasai satu sisi papan untuk langsung menang.'), t('Tiap {n} jawaban benar, kekuatan karaktermu aktif sendiri.', { n: M.DAYA_PENUH }), t('Rumah 3 lantai yang disinggahi lagi bisa jadi markaz.'), t('Jawab benar di rumah lawan, biaya mampirnya tinggal separuh.'), t('Soal yang salah akan muncul lagi, jadi baca pembahasannya.')];
export const Jumpa = ({ s, materi, onSiap }) => {
  const peta = petaAda(s.peta), [tip] = useState(() => { const x = TIP(); return x[Math.floor(Math.random() * x.length)]; });
  useEffect(() => { import('./monopoli-3d.js').catch(() => {}); const id = setTimeout(onSiap, 2800); return () => clearTimeout(id); }, []);
  return (
    <button type="button" className="mp-lobi mp-jumpa" data-jumpa style={latar(peta)} onClick={onSiap}>
      <Latar/>
      <Skala className="mp-jumpa-isi">
        <span className="mp-hias"><b className="judul mp-emas">{t(PETA[peta].nama)}</b></span>
        <span className="sub">{t('{n} putaran', { n: s.rondeMaks })}, {materi.judul}</span>
        <span className="deret">{s.pemain.map((p, i) => <span key={i} className="lawan" data-tingkat={M.kelas(p)} style={{ '--w': warnaTim(p.rupa.kode), animationDelay: `${i * 130}ms` }}><span className="foto"><Potret p={p}/><LencanaKelas p={p}/></span><b>{p.nama}</b><span>{t(M.namaKarakter(p.keahlian, p.rupa?.putri ?? p.putri) || '')}</span><span className="daya"><IkonPetak nama="kekuatan"/><span>{namaKekuatan(p)}</span></span></span>)}</span>
        <span className="muat"><i/></span>
        <span className="sub tip">{tip}</span>
      </Skala>
    </button>
  );
};

/* ── Juara: sebentar di panggung, pembahasan dan syahadahnya di halaman biasa ── */
export const Juara = ({ s, poin, baru = [], karakter = [], onLagi, onLobi, onSyahadah }) => {
  const urut = M.peringkat(s), aku = s.pemain[0], jagoan = s.pemain[urut[0]], juara = urut[0] === 0;
  return (
    <div className="mp-lobi mp-juara" data-monopoli-hasil style={latar(petaAda(s.peta))}>
      <Latar/>{jagoan.jenis !== 'bot' && <Konfeti/>}
      <Skala className="mp-juara-isi">
        <span className="jagoan" aria-hidden="true"><Potret p={jagoan} pose="menang"/></span>
        <div className="judul-juara"><span aria-hidden="true" className="mp-piala" style={potong('kartu', 'menang')}/><h1 className="mp-judul mp-emas">{juara ? t('Kamu juaranya!') : t('{nama} juaranya', { nama: jagoan.nama })}</h1></div>
        {s.menang && <p className="sub">{s.menang.jenis === 'baris' ? t('Menang mendadak: satu sisi papan dikuasai di putaran {n}.', { n: s.ronde }) : t('Menang mendadak: tiga kawasan dikuasai di putaran {n}.', { n: s.ronde })}</p>}
        <div className="podium">{urut.map((i, n) => (
          <div key={i} data-urutan={n + 1}>
            {!n && <svg className="mahkota" viewBox="0 0 44 32" aria-hidden="true"><path d={MAHKOTA} fill="#f4c553" stroke="#b98431" strokeWidth="1.5" strokeLinejoin="round"/><circle cx="22" cy="22" r="3" fill="#b5312a"/><circle cx="12" cy="23" r="2" fill="#0e5f49"/><circle cx="32" cy="23" r="2" fill="#0e5f49"/></svg>}
            <Potret p={s.pemain[i]} pose={n && n === urut.length - 1 ? 'sedih' : 'biasa'}/>
            <span className="alas" style={{ height: 126 - n * 13 }}><b>{s.pemain[i].nama}</b><span>{le(M.kekayaan(s, i))} LE</span><i aria-label={t('Urutan {n}', { n: n + 1 })}>{n + 1}</i></span>
          </div>))}</div>
        <section className="ringkas">
          <dl><div><IkonPetak nama="buku"/><dt>{t('Soal benar')}</dt><dd>{aku.benar}/{aku.jawab}</dd></div><div><IkonPetak nama="piala"/><dt>{t('Urutan')}</dt><dd>{urut.indexOf(0) + 1}/{s.pemain.length}</dd></div><div data-poin-baru={poin}><IkonPetak nama="kitab"/><dt>{t('Poin ilmu')}</dt><dd>+{poin}</dd></div></dl>
          {baru.length > 0 && <p className="baru" data-kekuatan-baru={baru.join(',')}><IkonPetak nama={M.KEKUATAN[baru[0]].gambar}/><span><i>{t('Kekuatan baru terbuka!')}</i><b>{baru.map(k => t(M.KEKUATAN[k].nama)).join(', ')}</b></span></p>}
          {karakter.length > 0 && <p className="baru" data-karakter-baru={karakter.join(',')}><span className="foto"><Wajah p={{ ...aku, keahlian: karakter.at(-1) }}/></span><span><i>{t('Karakter baru terbuka!')}</i><b>{karakter.map(k => `${t(M.namaKarakter(k, aku.rupa?.putri ?? aku.putri))} (${M.KEAHLIAN[k].tingkat})`).join(', ')}</b></span></p>}
          <button type="button" className="mp-mulai" data-main-lagi onClick={onLagi}><IkonPetak nama="dadu"/><b>{t('Main lagi')}</b></button>
          <div className="pilihan"><button type="button" className="mp-btn" data-lihat-syahadah onClick={onSyahadah}><IkonPetak nama="berkas"/>{t('Lihat syahadah')}</button>
          <button type="button" className="mp-btn polos" data-ke-lobi onClick={onLobi}><IkonPetak nama="rumah"/>{t('Ke lobi')}</button></div>
        </section>
      </Skala>
    </div>
  );
};
