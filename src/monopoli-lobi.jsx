/* Yang tampil di panggung sebelum dan sesudah papan: lobi (karakternya berdiri di tengah), pilihan map, ruang persiapan, perkenalan
   pemain, dan juara. Alurnya: halaman sampul → lobi → map dan lawan → persiapan → materi → perkenalan → papan → juara → lobi lagi. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import { kabarPotongan, tombolPotongan } from './monopoli-coba.jsx';
import { TawaranPanggung } from './monopoli-tawaran.jsx';
import * as M from './monopoli.js';
import * as P from './monopoli-petualangan.js';
import { PETA, petaAda } from './monopoli-peta.js';
import { VERSI, alamatDada, alamatWajah } from './monopoli-lembar.js';
import { bekalPapan, muatSemua } from './monopoli-muat.js';
import { TIP } from './monopoli-muat.jsx';
import { acak, besarLobi, besarRumah } from './monopoli-letak.js';
import { le } from './monopoli-uang.js';
import { rapatAwal } from './monopoli-mutu.js';
import { Dada, IkonPetak, LambangKeluarga, Logo, Potret, Tokoh3d, Wajah, namaKarakter, siapkanDunia } from './monopoli-art.jsx';
import { BuatKarakter, KoleksiKekuatan, LencanaKelas, PilihBarang, PilihDadu, PilihKarakter, PilihLiontin, idKarakter, namaKekuatan } from './monopoli-karakter.jsx';
import { DADU, daduKu, gambarDadu } from './monopoli-isi-dadu.js';
import { LIONTIN, gambarLiontin, liontinKu } from './monopoli-liontin.js';
import { Konfeti } from './monopoli-layar.jsx';
import { Langit } from './monopoli-langit.jsx';
import { Lembar, useUkuran } from './monopoli-panggung.jsx';
import { MasukRuang, RuangTunggu, useRuang } from './monopoli-ruang.jsx';
import { TombolChat } from './monopoli-obrolan.jsx';
import { DapatBekal, HasilRihlah, PetaRihlah, TombolRihlah, namaMisi } from './monopoli-rihlah.jsx';
import { Tawaran, Toko } from './monopoli-toko.jsx';
import * as H from './monopoli-harian.js';
import { ButirHarian, LembarHarian, TombolHarian } from './monopoli-harian.jsx';
import { TombolPiala } from './monopoli-piala.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { KEKELUARGAAN } from './kompetisi-config.js';

// Isinya digambar di ukuran acuan lalu dibesarkan utuh, jadi susunannya sama di HP dan laptop.
const useSkala = (rumah) => { const { w, h } = useUkuran(), k = (rumah ? besarRumah : besarLobi)(w, h); return { k, lebar: w / k, tinggi: h / k }; };
export const Skala = ({ children, className = '', rumah, ...x }) => { const { k, lebar, tinggi } = useSkala(rumah); return <div className={`mp-skala ${className}`} style={{ width: lebar, height: tinggi, transform: `scale(${k})` }} {...x}>{children}</div>; };
// Langit dan warna map-nya, dan gambar map itu sebagai latar layar yang tidak berpanggung 3D.
const alas = (peta) => ({ '--alas': PETA[peta].latar, '--tua': PETA[peta].tua, '--u1': PETA[peta].udara[0], '--u2': PETA[peta].udara[1] });
export const Latar = ({ peta }) => <img key={peta} className="mp-latar" src={`/assets/monopoli/peta-${peta}.webp?v=${VERSI}`} alt="" width="1600" height="900"/>;

/* Papan 3D map-nya yang hidup di belakang pilihan map dan ruang persiapan: kameranya berayun pelan dan bidaknya berjalan sendiri. Selama
   dimuat, dan di perangkat yang tidak bisa 3D, yang tampil gambarnya. Letaknya sama dengan gambar peta-*.webp. */
const CONTOH = ['thalib', 'mulazim', 'bahits'].map((keahlian, i) => ({ nama: `P${i}`, jenis: 'aku', keahlian, rupa: { kode: ['kpj', 'kmb', 'gamajatim'][i], putri: i === 1 } }));
const RUMAH = { 1: { p: 0, lantai: 2 }, 4: { p: 1, lantai: 1 }, 22: { p: 2, lantai: 2 }, 19: { p: 1, lantai: 4 }, 9: { p: 0, lantai: 4 }, 14: { p: 1, lantai: 2 } };
const PapanHidup = ({ peta }) => {
  const kanvas = useRef(null), [siap, setSiap] = useState(false);
  useEffect(() => {
    // Di HP cukup gambarnya: papan hidup itu seberat permainannya sendiri.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.min(window.innerWidth, window.innerHeight) < 600) return;
    let batal = false, d, ro, jam; const el = kanvas.current;
    // Ditunggu sebentar, jadi map yang cuma dilewati tidak ikut dimuat.
    const mulai = setTimeout(() => siapkanDunia(el, CONTOH, false, peta).then(x => {
      if (batal) return x.tutup(); d = x; const s = { ...M.mulai({ materi: 'x', pemain: CONTOH, peta }), milik: RUMAH }, posisi = [0, 3, 21];
      d.mutu = d.jaga.rapat = Math.min(d.mutu, 2);
      const tata = () => { const w = el.clientWidth, h = el.clientHeight; if (w && h) d.atur({ s, posisi: [...posisi], fokus: [], seluruh: true, sisa: { atas: h * 0.022, bawah: h * 0.133, kiri: w * 0.206, kanan: w * -0.025 } }); }, ukur = () => { d.ukur(el.clientWidth, el.clientHeight); tata(); };
      ukur(); ro = new ResizeObserver(ukur); ro.observe(el); d.ayun = 0.11; d.jalankan(); let langkah = 0, siapa = 0;
      jam = setInterval(() => { if (document.hidden) return; if (langkah > 0) { langkah--; posisi[siapa] = (posisi[siapa] + 1) % 24; tata(); } else if (--langkah < -5) { siapa = (siapa + 1) % 3; langkah = 2 + Math.floor(Math.random() * 4); } }, 300);
      setTimeout(() => !batal && setSiap(true), 250);
    }).catch(e => console.warn('Papan hidup tidak bisa dibuka:', e)), 450);
    return () => { batal = true; clearTimeout(mulai); clearInterval(jam); ro?.disconnect(); d?.tutup(); };
  }, []);
  return <span className="mp-papan-hidup" data-siap={siap || undefined} aria-hidden="true"><canvas ref={kanvas}/></span>;
};

export const Ruas = ({ label, nilai, daftar, onPilih }) => (
  <div className="mp-ruas" role="group" aria-label={label || t('Putra atau putri')}>{label && <span>{label}</span>}<div>{daftar.map(([v, teks]) => <button key={String(v)} type="button" aria-pressed={nilai === v} onClick={() => onPilih(v)}>{teks}</button>)}</div></div>
);
const TAU = Math.PI * 2;
export const Bulat = ({ ikon, ...x }) => <button type="button" className="mp-bulat" {...x}><IkonPetak nama={ikon}/></button>;

/* Karakter 3D di tengah kota map-nya, memenuhi layar. Selama modelnya dimuat, dan kalau perangkatnya tidak bisa 3D, yang tampil
   fotonya di atas gambar map. `geser`: letaknya dari tengah, dalam bagian lebar layar. `naik`: diangkat, dalam bagian
   tinggi layar. `kendali.current`: menyapa dan memutar karakternya (monopoli-pentas.js). */
// `onTampil`: panggungnya sudah kelihatan, atau memang tidak akan ada karena perangkatnya tidak bisa.
const Pentas = ({ p, peta, geser = 0, naik = 0, rayakan, kendali, onTampil }) => {
  const kanvas = useRef(null), [siap, setSiap] = useState(false), { w, h } = useUkuran(), sendiri = p.keahlian === 'sendiri', warna = warnaTim(p.rupa.kode);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onTampil?.(); return; }
    let batal = false, d; const ringan = Math.min(w, h) < 600; import('./monopoli-pentas.js').then(({ bukaPentas }) => bukaPentas(kanvas.current, { nama: sendiri ? null : namaKarakter(p), warna, tingkat: M.kelas(p), peta, geser, naik, rapat: rapatAwal(window.devicePixelRatio, ringan, (navigator.deviceMemory || 8) >= 8), rayakan, ringan, batal: () => batal }))
      .then(x => { if (batal) return x?.tutup(); d = x; if (kendali) kendali.current = x; if (x) setSiap(true); setTimeout(() => onTampil?.(), x ? 480 : 0); }).catch(e => { console.warn('Karakter 3D tidak bisa dibuka:', e); onTampil?.(); });
    return () => { batal = true; if (kendali) kendali.current = null; d?.tutup(); };
  }, []);
  return <span className="mp-pentas" data-siap={siap || undefined} data-sendiri={sendiri || undefined} style={{ '--geser': `${geser * 100}%` }} aria-hidden="true"><Langit peta={peta}/><canvas ref={kanvas}/><span className="sosok">{sendiri ? <Tokoh3d p={p} size="100%" className="aspect-square"/> : <Potret p={p} pose={rayakan ? 'menang' : 'biasa'}/>}</span></span>;
};

const Kekeluargaan = ({ atur, setAtur }) => (
  <>
    <p className="mp-keluarga-ket"><b>{KEKELUARGAAN.find(k => k.kode === atur.kode)?.lengkap}.</b> {t('Warnanya dipakai di atap rumah belajarmu.')}</p>
    <div className="mp-keluarga" role="radiogroup" aria-label={t('Kekeluargaanmu')}>
      {KEKELUARGAAN.map(k => <button key={k.kode} type="button" role="radio" aria-checked={atur.kode === k.kode} data-tokoh={k.kode} aria-label={k.lengkap} onClick={() => setAtur({ kode: k.kode })}><LambangKeluarga kode={k.kode}/><span>{k.nama}</span></button>)}
    </div>
  </>
);

/* ── Catatan main sendiri: angka, capaian, kekuatan, dan riwayat ── */
const CAPAIAN = () => ({ main: ['dadu', t('Selesai main')], menang: ['piala', t('Jadi juara')], benar: ['buku', t('Soal benar')] });
const tanggal = (saat) => { const d = new Date(saat); return `${d.getDate()}/${d.getMonth() + 1}`; };
const Catatan = ({ p, tabungan, onKekuatan }) => {
  const [tab, setTab] = useState('capaian'), nama3 = CAPAIAN(), riwayat = tabungan.riwayat || [], pasang = M.kekuatanDari(p);
  const angka = [[t('Poin ilmu'), le(tabungan.poin || 0)], [t('Main'), le(tabungan.main || 0)], [t('Menang'), le(tabungan.menang || 0)], [t('Jawaban benar'), tabungan.jawab ? `${Math.round(tabungan.benar / tabungan.jawab * 100)}%` : '-']];
  return (
    <div className="mp-catatan">
      <dl className="angka">{angka.map(([k, n]) => <div key={k}><dt>{k}</dt><dd>{n}</dd></div>)}</dl>
      <div className="tab" role="tablist">{[['capaian', t('Capaianku')], ['kekuatan', t('Kekuatanku')], ['riwayat', t('Riwayat')]].map(([k, teks]) => <button key={k} type="button" role="tab" aria-selected={tab === k} data-tab={k} onClick={() => setTab(k)}>{teks}</button>)}</div>
      <div className="isi" role="tabpanel">
        {tab === 'capaian' ? M.capaian(tabungan).map(x => (
          <div key={x.kode} className="baris" data-capaian={x.kode}><IkonPetak nama={nama3[x.kode][0]}/><span className="nama"><b>{nama3[x.kode][1]}</b><span className="batang" aria-hidden="true"><i style={{ width: `${Math.min(100, x.n / x.target * 100)}%` }}/></span></span><b>{le(x.n)}/{x.target}</b><span className="bintang" role="img" aria-label={t('{n} dari 3 bintang', { n: x.bintang })}>{[1, 2, 3].map(i => <i key={i} data-nyala={i <= x.bintang || undefined}/>)}</span></div>))
        : tab === 'kekuatan' ? <button type="button" className="kekuatan" data-buka-koleksi onClick={onKekuatan} aria-label={t('Koleksi kekuatan')}>{M.koleksi(tabungan).map(x => <span key={x.kode} data-terkunci={!x.buka || undefined} data-pasang={pasang.includes(x.kode) || undefined}><IkonPetak nama={M.KEKUATAN[x.kode].gambar}/><b>{t(M.KEKUATAN[x.kode].nama)}</b></span>)}</button>
        : riwayat.length ? riwayat.slice(0, 4).map((x, i) => (
          <div key={i} className="baris" data-riwayat={i}><i className="urutan" data-n={x.urutan}>{x.urutan}</i><span className="nama"><b>{x.materi}</b><small>{t(PETA[petaAda(x.peta)].nama)}, {tanggal(x.saat)}</small></span><b>{t('{n} dari {m} benar', { n: x.benar, m: x.jawab })}</b></div>
        )) : <p className="kosong">{t('Belum ada permainan yang selesai. Hasilnya nanti tercatat di sini.')}</p>}
      </div>
    </div>
  );
};

/* Tempat karakternya berdiri di lobi: ditarik ke samping untuk memutarnya, diketuk untuk disapa. Di HP yang panggungnya dimiringkan,
   samping itu arah atas-bawah layarnya. */
const Putar = ({ sosok, onSapa, onPutar, ...x }) => {
  const tarik = useRef(null), jauh = useRef(false);
  const di = (e) => (e.currentTarget.closest('[data-putar]') ? e.clientY : e.clientX), lebar = (e) => { const l = e.currentTarget.closest('.mp-lobi'); return TAU * 1.7 / Math.max(500, l?.clientWidth || 0); };
  const turun = (e) => { if (!sosok.current?.putar || tarik.current) return; jauh.current = false; tarik.current = { id: e.pointerId, awal: di(e), lalu: di(e), saat: e.timeStamp, laju: 0 }; };
  const gerak = (e) => {
    const a = tarik.current; if (!a || a.id !== e.pointerId) return; const n = di(e);
    if (!jauh.current) { if (Math.abs(n - a.awal) < 6) return; jauh.current = true; a.lalu = n; e.currentTarget.setPointerCapture?.(e.pointerId); onPutar(); return; }
    const s = (n - a.lalu) * lebar(e), dt = Math.max(1, e.timeStamp - a.saat) / 1000; a.laju = a.laju * 0.6 + s / dt * 0.4; a.lalu = n; a.saat = e.timeStamp; sosok.current?.putar?.(s);
  };
  const naik = (e) => { const a = tarik.current; if (!a || a.id !== e.pointerId) return; tarik.current = null; if (jauh.current) sosok.current?.lepas?.(e.timeStamp - a.saat > 90 ? 0 : a.laju); };
  const tombol = (e) => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!n || !sosok.current?.putar) return; e.preventDefault(); sosok.current.putar(n * 0.35); sosok.current.lepas(n * 1.2); };
  return <button type="button" onPointerDown={turun} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={naik} onKeyDown={tombol} onClick={() => { if (jauh.current) { jauh.current = false; return; } onSapa(); }} {...x}/>;
};

/* ── Lobi ── `tahap`: rumah (karaktermu), pilih (map dan lawan), lalu kamar (ruang persiapan). Selama ada `ruang` (main bareng online),
   yang tampil ruang tunggunya. `online`: isi formulir MasukRuang. `rihlah`: langsung ke peta petualangan, di tahap itu. */
const JUDUL = () => ({ karakter: t('Pilih karaktermu'), barang: t('Pilih barang bawaanmu'), liontin: t('Pilih barang andalanmu'), dadu: t('Pilih dadumu'), keluarga: t('Kekeluargaanmu'), buat: t('Buat karaktermu'), kekuatan: t('Koleksi kekuatan'), catatan: t('Catatanku'), online: t('Main online'), toko: t('Toko'), harian: t('Misi hari ini') });
export const Lobi = ({ nama, atur, setAtur, tabungan, onNaik, materi, simpanan, awal = null, rihlah, onRihlah, onMulai, onLanjut, onMateri, onAturan, onKeluar, onTampil, ruang, online, onMulaiRuang, onKeluarRuang, toko, onIsiToken, onMasukAkun, onPiala, utang = [], onPakaiMateri }) => {
  const hari = H.hariIni(), tabunganHari = H.segar(tabungan, hari, H.jumlahUtang(utang));   // misi untuk hari ini, walau hari ini belum main
  const [buka, setBuka] = useState(awal), [tahapku, setTahap] = useState(rihlah ? 'rihlah' : 'rumah'), [tawar, setTawar] = useState(null), onTawar = toko?.buka ? setTawar : undefined, tahap = ruang ? 'ruang' : tahapku, peta = petaAda((ruang && !ruang.akuTuan && ruang.tuan?.aturan.peta) || atur.peta), id = idKarakter(atur.keahlian, tabungan), lv = tabungan.lv?.[id] || 1;
  const p = { keahlian: id, putri: atur.putri, lv, rupa: { kode: atur.kode, putri: atur.putri, sendiri: atur.rupa }, ...(id === 'sendiri' ? { kekuatan: M.pasangan(tabungan, atur.kekuatan) } : {}) }, barang = P.barangKu(tabungan, atur.barang), poin = tabungan.poin || 0, bisaNaik = lv < M.LEVEL_MAKS && poin >= M.biayaNaik(lv);
  useEffect(() => { if (tahapku === 'rihlah') onTampil?.(); }, []);   // tidak ada panggung 3D yang ditunggu
  useRuang(ruang); useEffect(() => { if (ruang) { setBuka(null); onTampil?.(); } }, [ruang]);
  // Di ruang persiapan muat empat. Kalau barangnya lebih, tampil tiga (yang dipakai dan yang terbaru) dan sisanya di lembarnya.
  const punya = P.barangTerbuka(tabungan), pajang = punya.length <= 4 ? punya : [...new Set([...[...punya].reverse().slice(0, 3), barang])].slice(-3);
  // Yang baru dibeli langsung dipakai kalau pemiliknya mau; kekuatan dipasang di Karakterku.
  const pakaiBeli = () => { const { jenis, kode } = tawar; setAtur(jenis === 'karakter' ? { keahlian: kode } : ['barang', 'dadu'].includes(jenis) ? { [jenis]: kode } : jenis === 'liontin' ? { liontin: [...liontinKu(tabungan, atur.liontin).filter(k => k !== kode).slice(-1), kode] } : { keahlian: 'sendiri', kekuatan: [...M.pasangan(tabungan, atur.kekuatan).filter(k => k !== kode), kode].slice(-M.SLOT) }); setTawar(null); };
  const daftarPeta = Object.keys(PETA), sosok = useRef(null), dekat = (n) => daftarPeta[(daftarPeta.indexOf(peta) + n + daftarPeta.length) % daftarPeta.length], namaPeta = t(PETA[peta].nama), namaKu = t(M.namaKarakter(id, atur.putri));
  const menu = [['karakter', 'sendiri', t('Karakter'), bisaNaik], ['materi', 'kitab', t('Materi')], ['barang', M.BARANG[barang].gambar, t('Barang')], ['keluarga', null, t('Keluarga')], ['catatan', 'piala', t('Catatanku')]];
  return (
    <div className="mp-lobi" data-lobi data-tahap={tahap} style={alas(peta)}>
      {tahap === 'rumah' ? <Pentas key={`${id}${atur.putri}${atur.kode}${peta}`} p={p} peta={peta} geser={-0.07} naik={0.055} kendali={sosok} onTampil={onTampil}/> : tahap === 'rihlah' ? <PetaRihlah p={p} tabungan={tabungan} awal={rihlah} simpanan={simpanan} onMulai={onRihlah} onBalik={() => setTahap('rumah')} Bulat={Bulat} Skala={Skala}/> : <><Latar peta={peta}/><PapanHidup key={peta} peta={peta}/></>}
      {tahap === 'rumah' && <Skala className="mp-rumah" rumah>
        <Logo className="mp-logo"/>
        <Putar className="tengah" data-profil data-tokoh-lobi={id} aria-label={t('Sapa {nama}', { nama: namaKu })} sosok={sosok} onPutar={() => { if (!atur.putarTahu) setAtur({ putarTahu: true }); }} onSapa={() => { if (sosok.current?.sapa) sosok.current.sapa(); else setBuka('karakter'); }}/>
        {!atur.putarTahu && id !== 'sendiri' && <span className="putar-tahu" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>{t('Geser untuk memutar')}</span>}
        <button type="button" className="diri" data-diri style={{ '--w': warnaTim(atur.kode) }} aria-label={`${nama}, Lv ${lv}`} onClick={() => setBuka('karakter')}><span className="foto"><Wajah p={p} muka="senang"/></span><span className="isi"><b>{nama}{P.tamat(tabungan) && <i className="mp-rahhalah">{t('Rahhalah')}</i>}</b><span className="naik">Lv {lv}<span><u style={{ width: `${lv >= M.LEVEL_MAKS ? 100 : Math.min(100, poin / M.biayaNaik(lv) * 100)}%` }}/></span></span></span></button>
        <TombolHarian t0={tabunganHari} hari={hari} onBuka={() => setBuka('harian')}/>
        <TombolPiala onBuka={onPiala}/>
        <aside>
          <span className="mp-poin" data-poin={poin} aria-label={t('Poin ilmumu: {n}', { n: poin })}><IkonPetak nama="buku"/>{le(poin)}</span>
          {toko?.buka && <button type="button" className="mp-poin toko" data-lobi-buka="toko" aria-label={toko.saldo == null ? t('Toko') : t('Toko, tokenmu {n}', { n: le(toko.saldo) })} onClick={() => { window.logFunnel?.('arena', 'toko'); setBuka('toko'); }}><IkonPetak nama="token"/>{toko.saldo == null ? t('Toko') : le(toko.saldo)}<i aria-hidden="true">+</i></button>}
          <span className="alat"><Bulat ikon={atur.bisu ? 'bisu' : 'suara'} aria-pressed={!atur.bisu} aria-label={atur.bisu ? t('Suara mati') : t('Suara nyala')} onClick={() => setAtur({ bisu: !atur.bisu })}/>
            <Bulat ikon={atur.musik ? 'musik' : 'senyap'} aria-pressed={!!atur.musik} aria-label={t('Musik latar')} onClick={() => setAtur({ musik: !atur.musik })}/>
            <button type="button" className="mp-bulat" data-lobi-buka="aturan" aria-label={t('Cara main')} onClick={onAturan}><b>?</b></button></span>
          <Bulat ikon="silang" data-keluar-lobi aria-label={t('Keluar dari permainan')} onClick={onKeluar}/></aside>
        <div className="sosokku"><LencanaKelas p={p}/><h2>{namaKu}</h2><p><IkonPetak nama={M.KEKUATAN[M.kekuatanDari(p)[0]]?.gambar || 'kekuatan'}/>{namaKekuatan(p)}</p></div>
        <nav className="dok">{menu.map(([k, ikon, teks, tanda]) => <button key={k} type="button" data-lobi-buka={k} onClick={() => (k === 'materi' ? onMateri() : setBuka(k))}>{ikon ? <IkonPetak nama={ikon}/> : <LambangKeluarga kode={atur.kode} size={29}/>}{teks}{tanda && <i role="img" aria-label={t('Bisa naik level')}/>}</button>)}</nav>
        <section className="siap">
          <TombolRihlah tabungan={tabungan} onBuka={() => setTahap('rihlah')}/>
          <div className="pilihan">
            <button type="button" data-peta-lobi={peta} onClick={() => setTahap('pilih')}><img src={`/assets/monopoli/peta-${peta}.webp?v=${VERSI}`} alt="" width="1600" height="900"/><span><i>{t('Pilih map')}</i><b>{namaPeta}</b></span></button>
            <button type="button" data-bacaan={materi.id} onClick={onMateri}><IkonPetak nama="kitab"/><span><i>{t('Yang kamu pelajari')}</i><b>{materi.judul}</b></span></button>
          </div>
          <div className="mulai">
            {simpanan && <button type="button" className="mp-lagi" data-lanjutkan onClick={onLanjut}>{t('Lanjutkan putaran {n} dari {m}', { n: simpanan.ronde, m: simpanan.rondeMaks })}</button>}
            <button type="button" className="mp-utama" data-masuk onClick={() => setTahap('pilih')}>{t('Ayo main')}</button>
          </div>
        </section>
      </Skala>}

      {tahap === 'pilih' && <Skala className="mp-pilih-mode">
        <header className="atas" data-peta-kini={peta}><Bulat ikon="balik" data-balik aria-label={t('Kembali')} onClick={() => setTahap('rumah')}/></header>
        <div className="teks" aria-live="polite"><h2 data-panjang={namaPeta.split(' ').some(x => x.length > 9) || undefined}>{namaPeta}</h2><p>{t(PETA[peta].ket)}</p></div>
        <div className="ganti"><Bulat ikon="balik" aria-label={t('Map sebelumnya')} onClick={() => setAtur({ peta: dekat(-1) })}/><Bulat ikon="maju" aria-label={t('Map berikutnya')} onClick={() => setAtur({ peta: dekat(1) })}/><span className="titik" aria-hidden="true">{daftarPeta.map(x => <i key={x} data-kini={x === peta || undefined}/>)}</span></div>
        <section className="mode">{[[false, 'komputer', t('Lawan komputer'), t('Main sendiri')], [true, 'teman', t('Satu HP'), t('Gantian mainnya')], [null, 'online', t('Main online'), t('HP masing-masing')]].map(([v, k, judul, ket]) => (
          <button key={k} type="button" data-mode={k} onClick={() => { if (v == null) return setBuka('online'); setAtur({ teman: v }); setTahap('kamar'); }}><span className="gambar"><IkonPetak nama={v === false ? 'komputer' : 'wajah'}/>{v == null && <IkonPetak nama="wajah"/>}</span><span><b>{judul}</b><small>{ket}</small></span></button>))}</section>
      </Skala>}

      {tahap === 'kamar' && <Skala className="mp-kamar">
        <header className="atas"><Bulat ikon="balik" data-balik aria-label={t('Kembali')} onClick={() => setTahap('pilih')}/><h2>{namaPeta}</h2><span>{atur.teman ? t('Main bareng teman') : t('Lawan komputer')}</span><Bulat ikon="silang" aria-label={t('Ke lobi')} onClick={() => setTahap('rumah')}/></header>
        <section className="bawaan">
          <h3>{t('Barang bawaan')}</h3>
          <div className="barang" role="radiogroup" aria-label={t('Pilih barang bawaanmu')}>{pajang.map(k => <button key={k} type="button" role="radio" aria-checked={barang === k} data-barang={k} onClick={() => setAtur({ barang: k })}><IkonPetak nama={M.BARANG[k].gambar}/>{t(M.BARANG[k].nama)}</button>)}{pajang.length < 4 && <button type="button" data-barang-lain onClick={() => setBuka('barang')}><IkonPetak nama="tas"/>{t('{n} lainnya', { n: punya.length - pajang.length })}</button>}</div>
          <p className="ket" aria-live="polite">{t(M.BARANG[barang].ket)}</p>
          <button type="button" className="dipakai" style={{ '--w': warnaTim(atur.kode) }} onClick={() => setBuka('karakter')}><span className="foto"><Wajah p={p}/></span><span className="data"><b>{namaKu}</b><small>{t('Kekuatan: {k}', { k: namaKekuatan(p) })}</small></span><i>{t('Ganti')}</i></button>
        </section>
        <section className="peserta">
          <div className="slot">{[0, 1, 2, 3].map(i => { const isi = i <= atur.lawan; return i === 0 ? <span key={i} data-isi style={{ '--w': warnaTim(atur.kode) }}><span className="foto"><Wajah p={p}/></span><b>{nama.split(' ')[0]}</b></span>
            : <button key={i} type="button" className="slot-isi" data-slot={i} data-isi={isi || undefined} aria-label={isi ? t('Kurangi pemain') : t('Tambah pemain')} disabled={isi && atur.lawan === 1} onClick={() => setAtur({ lawan: isi ? atur.lawan - 1 : i })}><span className="foto"><IkonPetak nama={!isi ? 'tambah' : atur.teman ? 'wajah' : 'komputer'}/></span><b>{!isi ? t('Tambah') : atur.teman ? t('Teman {n}', { n: i }) : t('Komputer {n}', { n: i })}</b></button>; })}</div>
          <Ruas label={t('Putaran')} nilai={atur.ronde} daftar={Object.entries(M.RONDE).map(([k, n]) => [k, String(n)])} onPilih={v => setAtur({ ronde: v })}/>
          <button type="button" className="mp-materi-lobi" data-materi-kini={materi.id} onClick={onMateri}><IkonPetak nama="kitab"/><span><i>{t('Materi')}</i><b>{materi.judul}</b></span></button>
          <button type="button" className="mp-utama" data-mulai onClick={onMulai}>{t('Mulai')}</button>
          {simpanan && <p className="catatan">{t('Permainan yang belum selesai akan diganti.')}</p>}
        </section>
      </Skala>}

      {tahap === 'ruang' && <Skala className="mp-kamar mp-ruang">
        <RuangTunggu chat={<TombolChat ruang={ruang} cuplik/>} ruang={ruang} p={{ ...p, barang }} atur={atur} setAtur={setAtur} Bulat={Bulat} Ruas={Ruas} onGanti={() => setBuka('karakter')} onBarang={() => setBuka('barang')} liontin={liontinKu(tabungan, atur.liontin)} onLiontin={() => setBuka('liontin')} dadu={daduKu(tabungan, atur.dadu)} onDadu={() => setBuka('dadu')} onMateri={onMateri} onAturan={onAturan} onMulai={onMulaiRuang} onKeluar={onKeluarRuang}/>
      </Skala>}

      {buka === 'karakter' && <div className="mp-pahlawan" role="dialog" aria-modal="true" aria-label={JUDUL().karakter} data-lembar-lobi="karakter"><span className="mp-butir" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${acak(i, 7) * 100}%`, '--b': 0.5 + acak(i, 8), animationDuration: `${8 + acak(i, 9) * 7}s`, animationDelay: `${-acak(i, 10) * 14}s` }}/>)}</span><Skala><PilihKarakter atur={atur} tabungan={tabungan} onPilih={k => setAtur({ keahlian: k })} onNaik={onNaik} onBuka={setBuka} onTutup={() => setBuka(null)} onTawar={onTawar} ruas={<Ruas label="" nilai={!!atur.putri} daftar={[[false, t('Putra')], [true, t('Putri')]]} onPilih={v => setAtur({ putri: v })}/>}/></Skala></div>}
      {buka && buka !== 'karakter' && <Lembar jenis="lebar" label={JUDUL()[buka]} onTutup={() => setBuka(null)}>
        <div data-lembar-lobi={buka}>
          <div className="mp-kepala-lobi"><h2 className="mp-h leading-none">{JUDUL()[buka]}</h2>
            {['keluarga', 'buat'].includes(buka) && <Ruas label="" nilai={!!atur.putri} daftar={[[false, t('Putra')], [true, t('Putri')]]} onPilih={v => setAtur({ putri: v })}/>}
            {['barang', 'liontin', 'dadu'].includes(buka) && <Ruas label="" nilai={buka} daftar={[['barang', t('Barang')], ['liontin', t('Andalan')], ['dadu', t('Dadu')]]} onPilih={setBuka}/>}
            <button type="button" className={`mp-btn ${buka === 'online' ? 'polos' : ''}`} data-tutup onClick={() => setBuka(['buat', 'kekuatan'].includes(buka) && id === 'sendiri' ? 'karakter' : null)}>{buka === 'online' ? t('Batal') : ['kekuatan', 'catatan', 'toko', 'harian'].includes(buka) ? t('Selesai') : t('Pakai ini')}</button></div>
          {buka === 'online' ? <MasukRuang {...online}/> : buka === 'toko' ? <Toko toko={toko} tabungan={tabungan} putri={!!atur.putri} onTawar={setTawar} onIsi={onIsiToken} onMasuk={onMasukAkun}/> : buka === 'keluarga' ? <Kekeluargaan atur={atur} setAtur={setAtur}/> : buka === 'buat' ? <BuatKarakter atur={atur} setAtur={setAtur}/> : buka === 'kekuatan' ? <KoleksiKekuatan atur={atur} setAtur={setAtur} tabungan={tabungan} onTawar={onTawar}/> : buka === 'harian' ? <LembarHarian t0={tabunganHari} hari={hari} utang={utang} materi={materi} onMateri={onPakaiMateri}/> : buka === 'catatan' ? <Catatan p={p} tabungan={tabungan} onKekuatan={() => setBuka('kekuatan')}/> : buka === 'dadu' ? <PilihDadu nilai={atur.dadu} tabungan={tabungan} onPilih={k => setAtur({ dadu: k })} onTawar={onTawar}/> : buka === 'liontin' ? <PilihLiontin nilai={atur.liontin} tabungan={tabungan} onPilih={k => setAtur({ liontin: k })} onTawar={onTawar}/> : <PilihBarang nilai={atur.barang} tabungan={tabungan} onPilih={k => setAtur({ barang: k })} onTawar={onTawar}/>}
        </div>
      </Lembar>}
      {tawar && toko && <Tawaran key={tawar.kode} {...tawar} toko={toko} tabungan={tabungan} putri={!!atur.putri} onPakai={pakaiBeli} onTutup={() => setTawar(null)} onIsi={onIsiToken} onMasuk={onMasukAkun}/>}
    </div>
  );
};

/* ── Perkenalan pemain sebelum papannya terbuka ── */
export const Jumpa = ({ s, materi, onSiap }) => {
  const peta = petaAda(s.peta), [n, setN] = useState(0), [tip] = useState(() => { const x = TIP(); return x[Math.floor(Math.random() * x.length)]; });
  // Papannya dimuat selama perkenalan ini, jadi begitu dibuka langsung bisa dimainkan.
  useEffect(() => {
    let usai = false; const awal = performance.now(), buka = () => { if (!usai) { usai = true; onSiap(); } }, orang = s.pemain.filter(p => p.keahlian !== 'sendiri').map(namaKarakter);
    muatSemua(bekalPapan({ peta, nama: orang, lembar: [...orang.map(alamatWajah), ...orang.map(alamatDada)] }), (x) => { if (!usai) setN(x); }).then(() => setTimeout(buka, Math.max(300, 2400 - performance.now() + awal)));
    const id = setTimeout(buka, 15000); return () => { usai = true; clearTimeout(id); };
  }, []);
  return (
    <button type="button" className="mp-lobi mp-jumpa" data-jumpa style={alas(peta)} onClick={() => { if (n >= 1) onSiap(); }}>
      <Latar peta={peta}/>
      <Skala>
        <b className="judul">{s.rihlah ? t(P.tahapDari(s.rihlah.id).nama) : t(PETA[peta].nama)}</b>
        <span className="sub">{s.rihlah ? `${t('Misi wajib:')} ${namaMisi(P.misiKini(s)[0])}` : `${t('{n} putaran', { n: s.rondeMaks })}, ${materi.judul}`}</span>
        <span className="deret">{s.pemain.map((p, i) => <span key={i} className="lawan" style={{ '--w': warnaTim(p.rupa.kode), animationDelay: `${i * 90}ms` }}><span className="foto"><Dada p={p} gilir awal={i * 3}/></span><b>{p.nama}</b><small>{t(M.namaKarakter(p.keahlian, p.rupa?.putri ?? p.putri) || '')}</small><small>{namaKekuatan(p)}</small></span>)}</span>
        <span className="muat"><i style={{ width: `${Math.round(n * 100)}%` }}/></span>
        <span className="tip">{tip}</span>
      </Skala>
    </button>
  );
};

/* ── Juara: sebentar di panggung, pembahasan dan syahadahnya di halaman biasa ── */
export const Juara = ({ s, poin, baru = [], karakter = [], liontin = [], dadu = [], rihlah = null, harian, chat, potongan, tawaran, piala, onPiala, onTahap, onLagi, onLobi, onSyahadah }) => {
  const [pamer, setPamer] = useState(!!rihlah?.barang);   // bekal yang baru didapat, diperlihatkan sekali
  const urut = M.peringkat(s), aku = s.pemain[0], jagoan = s.pemain[urut[0]], juara = urut[0] === 0, dibuka = [...karakter.map(k => t(M.namaKarakter(k, aku.rupa?.putri ?? aku.putri))), ...baru.map(k => t(M.KEKUATAN[k].nama)), ...liontin.map(k => t(LIONTIN[k].nama)), ...dadu.map(k => t(DADU[k].nama))], judul = piala?.final ? t('Kamu urutan {n} di papan', { n: urut.indexOf(0) + 1 }) : juara ? t('Kamu juaranya!') : t('{nama} juaranya', { nama: jagoan.nama });
  return (
    <div className="mp-lobi mp-juara" data-monopoli-hasil style={alas(petaAda(s.peta))}>
      <Pentas p={rihlah?.lolos ? aku : jagoan} peta={petaAda(s.peta)} geser={-0.25} rayakan/>
      {(rihlah ? rihlah.lolos : jagoan.jenis !== 'bot') && <Konfeti/>}
      <Skala>
        {rihlah ? <HasilRihlah harian={harian} h={rihlah} s={s} poin={poin} dibuka={dibuka} onLanjut={onTahap} onUlang={onLagi} onPeta={() => onTahap(rihlah.id)} onSyahadah={onSyahadah}/> : <section className="hasil" data-padat={dibuka.length > 0 || !!potongan || !!tawaran || s.pemain.length > 3 || undefined} data-sesak={(!!tawaran && (s.pemain.length > 3 || !!s.menang)) || undefined}>
          <h1 data-panjang={judul.length > 17 || undefined}>{judul}</h1>
          {piala?.final ? <p className="sub">{t('Juara Piala dihitung dari jawaban benar, ditambah bonus urutan papan.')}</p> : s.menang && <p className="sub">{{ baris: () => t('Menang mendadak: satu sisi papan dikuasai di putaran {n}.', { n: s.ronde }), warna: () => t('Menang mendadak: kelima warna terkumpul di putaran {n}.', { n: s.ronde }), kawasan: () => t('Menang mendadak: dua warna penuh di putaran {n}.', { n: s.ronde }), markaz: () => t('Menang mendadak: tiga markaz berdiri di putaran {n}.', { n: s.ronde }) }[s.menang.jenis]?.()}</p>}
          <ol>{urut.map((i, n) => <li key={i} data-urutan={n + 1} data-aku={!i || undefined} aria-label={t('Urutan {n}', { n: n + 1 })} style={{ '--w': warnaTim(s.pemain[i].rupa.kode) }}><i>{n + 1}</i><span className="foto"><Wajah p={s.pemain[i]} muka={n ? (n === urut.length - 1 ? 'sedih' : 'biasa') : 'berbinar'}/></span><b>{s.pemain[i].nama}</b><span>{le(M.kekayaan(s, i))} LE</span></li>)}</ol>
          <dl><div><dt>{t('Soal benar')}</dt><dd>{aku.benar}/{aku.jawab}</dd></div>{!piala?.final && <div data-poin-baru={poin}><dt>{t('Poin ilmu')}</dt><dd>+{poin}</dd></div>}{piala ? <div data-poin-piala={piala.dapat}><dt>{t('Poin Piala')}</dt><dd>+{piala.dapat}</dd></div> : harian && <ButirHarian h={harian}/>}</dl>
          {tawaran ? <TawaranPanggung x={tawaran} s={s}/> : potongan ? <p className="baru" data-potongan-main role={potongan.galat ? 'alert' : undefined}><IkonPetak nama="kejutan"/><span><b>{potongan.galat || kabarPotongan(potongan)}</b></span></p> : dibuka.length > 0 && <p className="baru" data-kekuatan-baru={baru.join(',') || undefined} data-karakter-baru={karakter.join(',') || undefined}><IkonPetak nama={baru.length ? M.KEKUATAN[baru[0]].gambar : liontin.length && !karakter.length ? gambarLiontin(liontin[0]) : dadu.length && !karakter.length ? gambarDadu(dadu[0]) : 'sendiri'}/><span>{t('Baru terbuka!')} <b>{dibuka.join(', ')}</b></span></p>}
          {potongan ? <div className="pilihan"><button type="button" className="mp-utama" data-ambil-potongan disabled={potongan.sibuk} onClick={potongan.ambil}>{tombolPotongan(potongan)}</button><button type="button" className="mp-lagi" data-main-lagi onClick={onLagi}>{t('Main lagi')}</button></div> : piala ? <div className="pilihan" data-tiga>{!piala.final && <button type="button" className="mp-utama" data-main-lagi onClick={onLagi}>{t('Main lagi')}</button>}<button type="button" className={piala.final ? 'mp-utama' : 'mp-lagi'} data-papan-piala onClick={onPiala}>{t('Papan skor')}</button><button type="button" className="mp-lagi" data-lihat-syahadah onClick={onSyahadah}>{t('Pembahasan')}</button></div> : <div className="pilihan"><button type="button" className="mp-utama" data-main-lagi onClick={onLagi}>{t('Main lagi')}</button><button type="button" className="mp-lagi" data-lihat-syahadah onClick={onSyahadah}>{t('Lihat syahadah')}</button><button type="button" className="mp-lagi" data-ke-lobi onClick={onLobi}>{t('Ke lobi')}</button></div>}
        </section>}
      </Skala>
      {chat && <div className="mp-chat-juara">{chat}</div>}
      {pamer && <DapatBekal h={rihlah} onLanjut={() => setPamer(false)}/>}
    </div>
  );
};
