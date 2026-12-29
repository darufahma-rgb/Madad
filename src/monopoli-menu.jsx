/* Lembar yang dibuka selama bermain di Talqeeh Boardgame: menu, info tempat, daftar harga, rumahku, ilmuku, peringkat, dan info pemain.
   Semuanya berkepala hijau yang sama: judul di kiri, tutup di kanan, dan panah kembali kalau dibuka dari menu. Gayanya di
   monopoli-gaya.js (.mp-kepala dan sesudahnya). */
import React, { useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { petakPeta, namaKawasan, WARNA_KAWASAN } from './monopoli-peta.js';
import { cerita } from './monopoli-cerita.js';
import { Dada, GambarPohon, IkonPetak, LambangKeluarga, Wajah } from './monopoli-art.jsx';
import { LencanaKelas, BatangStat, DaftarBekal, KartuKekuatan } from './monopoli-karakter.jsx';
import { DaftarPegangan } from './monopoli-liontin.jsx';
import { namaLantai } from './monopoli-hud.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { kodeAsal } from './warna-cadangan.js';
import { KEKELUARGAAN } from './kompetisi-config.js';
import { le, rupiah } from './monopoli-uang.js';

export const Kepala = ({ judul, ket, onBalik, onTutup, children }) => (
  <header className="mp-kepala">
    {onBalik && <button type="button" className="mp-bulat" data-balik-menu aria-label={t('Kembali')} onClick={onBalik}><IkonPetak nama="balik"/></button>}
    <h2>{judul}{ket && <small>{ket}</small>}</h2>{children}
    <button type="button" className="mp-bulat" data-tutup aria-label={t('Tutup')} onClick={onTutup}><IkonPetak nama="silang"/></button>
  </header>
);
const Tab = ({ label, nilai, daftar, onPilih }) => <div className="mp-tab" role="tablist" aria-label={label}>{daftar.map(([k, teks]) => <button key={k} type="button" role="tab" aria-selected={nilai === k} data-tab={k} onClick={() => onPilih(k)}>{teks}</button>)}</div>;
// Gambar rumah yang makin besar sesuai lantainya; lantai keempat jadi markaz.
const Gedung = ({ lantai }) => <IkonPetak nama={lantai >= M.MARKAZ ? 'markaz' : 'rumah'} className="gedung" style={{ transform: `scale(${lantai >= M.MARKAZ ? 1.05 : 0.62 + lantai * 0.13})` }}/>;
const namaPemilik = (s, m, siapa) => (m.p === siapa ? t('Punyamu') : t('Punya {nama}', { nama: s.pemain[m.p].nama }));

/* ── Menu ── */
const Saklar = ({ ikon, nama, nyala, onUbah, ...x }) => <button type="button" role="switch" aria-checked={nyala} className="mp-saklar" onClick={onUbah} {...x}><IkonPetak nama={ikon}/><b>{nama}</b><i aria-hidden="true"/></button>;
export const LembarMenu = ({ s, siapa, bab, murajaah, ilmu, atur, setAtur, onBuka, onTokoh, onSeluruh, onZum, onKeluar, onTutup }) => {
  const p = s.pemain[siapa], rumah = Object.values(s.milik).filter(m => m.p === siapa).length, n = M.tahapPohon(s), bot = s.pemain.some(x => x.jenis === 'bot');
  const ubin = [
    ['rumah', <IkonPetak nama="rumah"/>, t('Rumahku'), t('{n} rumah', { n: rumah })], ['harga', <IkonPetak nama="uang"/>, t('Daftar harga'), t('{n} tempat', { n: M.PETAK.filter(x => x.kawasan).length })],
    ['peringkat', <IkonPetak nama="piala"/>, t('Peringkat'), `${M.peringkat(s).indexOf(siapa) + 1}/${s.pemain.length}`], ['ilmu', <IkonPetak nama="kitab"/>, t('Ilmuku'), t('{n}/{m} soal', { n: ilmu[0], m: ilmu[1] })],
    murajaah ? ['bab', <IkonPetak nama="buku"/>, t('Murajaah ayat'), t('Baca juznya')] : bab ? ['bab', <IkonPetak nama="buku"/>, t('Baca lagi'), t('Bab {n} dari {m}', { n: bab[0], m: bab[1] })] : ['bekal', <IkonPetak nama="ransel"/>, t('Bekal'), t('{n} buah', { n: p.bantuan + p.karneh + p.pihak + p.izin })],
    ['pohon', <GambarPohon tahap={n} className="mp-ikon"/>, t('Pohon Talqeeh'), `${n}/${M.TAHAP_BUAH}`], ['aturan', <IkonPetak nama="kartu"/>, t('Cara main'), t('Semua aturan')], ['seluruh', <IkonPetak nama="kompas"/>, t('Seluruh papan'), t('Kamera mundur')],
  ];
  return (
    <>
      <Kepala judul={t('Menu')} ket={t('Putaran {n} dari {m}', { n: s.ronde, m: s.rondeMaks })} onTutup={onTutup}/>
      <div className="mp-isi mp-menu" data-lembar="menu">
        <div className="diri">
          <button type="button" className="kartu" data-buka="tokoh" style={{ '--w': warnaTim(p.rupa.kode) }} aria-label={t('Info {nama}', { nama: p.nama })} onClick={() => onTokoh(siapa)}><span className="foto"><Dada p={p} gilir/></span><span className="nama"><b>{p.nama}</b><span>{le(p.uang)} LE</span></span></button>
          <button type="button" className="mp-btn hijau" data-lanjut-main onClick={onTutup}>{t('Lanjut main')}</button>
          <button type="button" className="mp-btn polos" data-keluar onClick={onKeluar}>{t('Simpan dan keluar')}</button>
        </div>
        <div className="kanan">
          <div className="ubin">{ubin.map(([k, ikon, nama, ket]) => <button key={k} type="button" data-buka={k} onClick={() => (k === 'seluruh' ? onSeluruh() : k === 'bekal' ? onTokoh(siapa, 'bekal') : onBuka(k))}>{ikon}<b>{nama}</b><small>{ket}</small></button>)}</div>
          <div className="setelan">
            <Saklar ikon={atur.bisu ? 'bisu' : 'suara'} nama={t('Suara')} nyala={!atur.bisu} data-suara onUbah={() => setAtur({ bisu: !atur.bisu })}/>
            <Saklar ikon={atur.musik ? 'musik' : 'senyap'} nama={t('Musik')} nyala={!!atur.musik} data-musik onUbah={() => setAtur({ musik: !atur.musik })}/>
            <Saklar ikon="toa" nama={t('Seruan Mesir')} nyala={atur.seruan !== false && !atur.bisu} disabled={!!atur.bisu} data-seruan onUbah={() => setAtur({ seruan: atur.seruan === false })}/>
            <Saklar ikon="film" nama={t('Adegan')} nyala={atur.adegan !== false} data-adegan-saklar onUbah={() => setAtur({ adegan: atur.adegan === false })}/>
            {bot && <Saklar ikon="tramco" nama={t('Lawan cepat')} nyala={!!atur.cepat} data-laju onUbah={() => setAtur({ cepat: !atur.cepat })}/>}
            <div className="mp-saklar zum" role="group" aria-label={t('Zoom papan')} data-lebar={!bot || undefined}><b>{t('Zoom papan')}</b><button type="button" data-zoom="jauh" aria-label={t('Perkecil papan')} onClick={() => onZum(1 / 1.3)}><IkonPetak nama="kurang"/></button><button type="button" data-zoom="dekat" aria-label={t('Perbesar papan')} onClick={() => onZum(1.3)}><IkonPetak nama="tambah"/></button></div>
          </div>
        </div>
      </div>
    </>
  );
};

/* Keistimewaan satu kawasan: efeknya, dan berapa tempat lagi sampai aktif untuk pemain `siapa`. */
const Istimewa = ({ s, k, siapa }) => {
  const x = M.ISTIMEWA[k], n = M.diKawasan(s, k, siapa), aktif = M.punyaIstimewa(s, k, siapa);
  return (
    <div className="mp-istimewa" data-istimewa={k} data-aktif={aktif || undefined} style={{ '--k': WARNA_KAWASAN[k] }}><IkonPetak nama={x.gambar}/>
      <p><b>{t(x.nama)}<i>{aktif ? t('Aktif') : t('{n} dari {m} tempat', { n, m: M.ISTIMEWA_MULAI })}</i></b>{t(x.ket)}</p></div>
  );
};

/* ── Info satu tempat: ceritanya, pemiliknya, dan harga semua tinggi rumahnya untuk pemain `siapa` ── */
const KET = {
  mulai: () => `${t('Tiap lewat sini, kiriman dari rumah masuk {n} LE.', { n: le(M.BONUS_PUTARAN) })} ${t('Berhenti pas di sini sesudah jawab benar, kamu boleh menambah satu lantai di rumahmu yang mana saja.')}`, kartu: () => t('Ikut talaqqi: dapat uang saku {n} LE. Jawab benar, dapat satu bekal.', { n: le(M.HADIAH_KARTU) }),
  kitab: () => t('Fotokopi diktat {n} LE, dapat 1 bantuan.', { n: le(M.PETAK.find(p => p.jenis === 'kitab').harga) }), kejutan: () => t('Ambil satu dari tiga kartu tertutup: bisa kartu khusus, bisa kabar dadakan khas Masisir.'),
  tramco: () => t('Jawab benar, lalu naik tramco ke petak mana saja. Ongkosnya {n} LE.', { n: le(M.ONGKOS_TRAMCO) }), daurah: () => t('Jawab benar, lalu adakan daurah di salah satu rumahmu. Biaya mampirnya berlipat, makin sering makin ramai, sampai 5 kali.'), syuun: () => t('Penjaranya para Masisir. Keluar kalau jawab benar, dadunya kembar, atau bayar {u} LE. Paling lama {n} giliran.', { n: M.ANTRE_MAKS, u: le(M.TEBUS) }),
};
const Pemilik = ({ s, i, siapa }) => {
  const m = s.milik[i]; if (!m) return <div className="mp-pemilik" data-pemilik=""><span className="foto kosong"><IkonPetak nama="rumah"/></span><p><b>{t('Belum ada yang punya')}</b>{t('Berhenti di sini dan jawab benar untuk menyewanya.')}</p></div>;
  const p = s.pemain[m.p], biaya = M.biayaMampir(s, i);
  return (
    <div className="mp-pemilik" data-pemilik={m.p} style={{ '--w': warnaTim(p.rupa.kode) }}><span className="foto"><Wajah p={p} muka="senang"/></span>
      <p><b>{namaPemilik(s, m, siapa)}, {namaLantai(m.lantai)}</b>{M.padam(s, i) ? t('Lagi mati listrik, jadi numpangnya gratis.') : m.p === siapa ? t('Yang numpang bayar {n} LE.', { n: le(biaya) }) : t('Numpang di sini {n} LE.', { n: le(biaya) })}</p>
      {m.p !== siapa && <span className="rebut">{m.lantai >= M.MARKAZ ? t('Tidak bisa diambil alih') : <>{t('Ambil alih')}<b>{le(M.hargaRebut(s, i, siapa))} LE</b></>}</span>}</div>
  );
};
export const InfoTempat = ({ s, i, siapa, onLihat, onTutup }) => {
  const petak = petakPeta(s.peta), p = petak[i], m = s.milik[i], kisah = cerita(p.nama), warna = WARNA_KAWASAN[p.kawasan] || 'var(--hijau)';
  const gambar = <div className="gambar" style={{ '--k': warna }}><IkonPetak nama={p.gambar}/>{p.kawasan && <span>{t(namaKawasan(s.peta, p.kawasan))}</span>}</div>;
  if (!p.kawasan) return <><Kepala judul={t(p.nama)} onTutup={onTutup}/><div className="mp-isi mp-tempat" data-tempat-info={i} data-khusus><div className="kiri">{gambar}</div><div className="kanan"><p className="kisah">{kisah}</p><p className="aturan">{KET[p.jenis]()}</p></div></div></>;
  const harga = M.daftarHarga(s, i, siapa), punyaku = m?.p === siapa, sekawasan = M.PETAK.map((_, k) => k).filter(k => M.PETAK[k].kawasan === p.kawasan);
  return (
    <>
      <Kepala judul={t(p.nama)} onTutup={onTutup}/>
      <div className="mp-isi mp-tempat" data-tempat-info={i}>
        <div className="kiri">{gambar}<p className="kisah">{kisah}</p>
          <ul className="kawasan" aria-label={t(namaKawasan(s.peta, p.kawasan))}>{sekawasan.map(k => { const x = s.milik[k]; return <li key={k}><button type="button" aria-current={k === i || undefined} data-lihat-tempat={k} onClick={() => onLihat(k)}><i style={{ background: x ? warnaTim(s.pemain[x.p].rupa.kode) : undefined }}/>{t(petak[k].nama)}</button></li>; })}</ul>
        </div>
        <div className="kanan"><Pemilik s={s} i={i} siapa={siapa}/>
          <table className="mp-harga-gedung"><thead><tr><th scope="col">{t('Bangunan')}</th><th scope="col">{punyaku ? t('Tambah jadi') : t('Harga sewa')}</th><th scope="col">{t('Biaya numpang')}</th></tr></thead>
            <tbody>{harga.map(x => <tr key={x.lantai} data-lantai={x.lantai} data-kini={m?.lantai === x.lantai || undefined}><th scope="row"><span><Gedung lantai={x.lantai}/>{x.lantai >= M.MARKAZ ? t('Markaz') : namaLantai(x.lantai)}</span></th><td>{!punyaku ? <><b>{le(x.harga)} LE</b><small>{rupiah(x.harga)}</small></> : x.tambah == null ? <small>{x.lantai === m.lantai ? t('sekarang') : t('sudah')}</small> : <><b>+{le(x.tambah)} LE</b><small>{rupiah(x.tambah)}</small></>}</td><td><b>{le(x.mampir)} LE</b></td></tr>)}</tbody></table>
          <Istimewa s={s} k={p.kawasan} siapa={m?.p ?? siapa}/>
          <p className="catatan">{M.lengkap(s, p.kawasan, m?.p ?? siapa) ? t('Warna ini lengkap, jadi biaya numpangnya sudah dua kali lipat.') : t('Punya ketiganya, biaya numpangnya jadi dua kali lipat.')}</p>
        </div>
      </div>
    </>
  );
};

/* ── Harga semua tempat ── */
export const LembarHarga = ({ s, siapa, onLihat, ...kepala }) => {
  const [isi, setIsi] = useState('harga'), petak = petakPeta(s.peta);
  return (
    <>
      <Kepala judul={t('Daftar harga')} {...kepala}><Tab label={t('Daftar harga')} nilai={isi} daftar={[['harga', t('Harga sewa')], ['mampir', t('Biaya numpang')]]} onPilih={setIsi}/></Kepala>
      <div className="mp-isi" data-lembar="harga">
        <div className="mp-daftar-harga" data-isi={isi}>
          <div className="judul" aria-hidden="true"><span>{t('Dalam LE')}</span>{[1, 2, 3, M.MARKAZ].map(n => <span key={n}>{n >= M.MARKAZ ? t('Markaz') : namaLantai(n)}</span>)}</div>
          {Object.keys(M.KAWASAN).map(k => (
            <section key={k} style={{ '--k': WARNA_KAWASAN[k] }}><h3>{t(namaKawasan(s.peta, k))}<small data-aktif={M.punyaIstimewa(s, k, siapa) || undefined}>{t(M.ISTIMEWA[k].ket)}</small></h3>
              {M.PETAK.map((_, i) => i).filter(i => M.PETAK[i].kawasan === k).map(i => { const m = s.milik[i]; return (
                <button key={i} type="button" data-baris-harga={i} onClick={() => onLihat(i)}><span className="tempat"><IkonPetak nama={petak[i].gambar}/><span><b>{t(petak[i].nama)}</b><small>{m ? namaPemilik(s, m, siapa) : t('kosong')}</small></span></span>{M.daftarHarga(s, i, siapa).map(x => <span key={x.lantai} data-kini={m?.lantai === x.lantai || undefined}>{le(x[isi])}</span>)}</button>); })}
            </section>))}
        </div>
      </div>
    </>
  );
};

/* ── Rumahku ── */
const DaftarRumah = ({ s, siapa, onLihat }) => { const petak = petakPeta(s.peta); return <ul className="mp-daftar">{Object.entries(s.milik).filter(([, m]) => m.p === siapa).map(([i, m]) => <li key={i}><button type="button" data-lihat-tempat={i} onClick={() => onLihat(+i)}><IkonPetak nama={petak[i].gambar}/><span className="nama"><b>{t(petak[i].nama)}</b><small>{namaLantai(m.lantai)}</small></span><span className="nilai"><b>{le(M.biayaMampir(s, +i))} LE</b><small>{t('tiap yang numpang')}</small></span></button></li>)}</ul>; };
export const LembarRumah = ({ s, siapa, onLihat, ...kepala }) => {
  const petak = petakPeta(s.peta), punya = Object.values(s.milik).filter(m => m.p === siapa), jalan = M.jalanMenang(s, siapa), semua = Object.keys(M.KAWASAN);
  return (
    <>
      <Kepala judul={t('Rumahku')} ket={punya.length ? t('{n} rumah belajar, {l} lantai seluruhnya.', { n: punya.length, l: punya.reduce((a, m) => a + m.lantai, 0) }) : undefined} {...kepala}/>
      <div className="mp-isi mp-dua" data-lembar="rumah">
        <div>{punya.length ? <DaftarRumah s={s} siapa={siapa} onLihat={onLihat}/> : <div className="mp-kosong"><IkonPetak nama="rumah"/><p>{t('Belum ada rumah belajar. Jawab benar dan berhenti di tempat kosong untuk membukanya.')}</p></div>}</div>
        <div className="mp-jalan-menang" data-jalan-menang>
          <h3>{t('Langsung menang lewat salah satu ini')}</h3>
          <ul className="target">{[['warna', t('Kelima warna'), jalan.warna, semua.length], ['penuh', t('Warna penuh'), jalan.penuh, M.KAWASAN_MENANG], ['markaz', t('Markaz'), jalan.markaz, M.MARKAZ_MENANG]].map(([k, nama, n, m]) => <li key={k} data-target={k} data-dekat={n >= m - 1 || undefined}><b>{n}/{m}</b><span>{nama}</span></li>)}</ul>
          <h3>{t('Atau satu sisi papan')}</h3>
          <ul>{M.SISI_PAPAN.map((b, n) => { const k = b.filter(i => s.milik[i]?.p === siapa).length; return <li key={n}><span><span>{t(petak[n * 6].nama)}–{t(petak[(n * 6 + 6) % 24].nama)}</span><b>{k}/{b.length}</b></span><span className="mp-bar"><i style={{ width: `${k / b.length * 100}%`, background: k >= b.length - 1 ? 'var(--merah)' : undefined }}/></span></li>; })}</ul>
          <h3>{t('Efek tiap warna, aktif dari {n} tempat', { n: M.ISTIMEWA_MULAI })}</h3>
          <ul className="kawasan">{semua.map(k => <li key={k} data-aktif={M.punyaIstimewa(s, k, siapa) || undefined}><i style={{ background: WARNA_KAWASAN[k] }}/><span><b>{t(namaKawasan(s.peta, k))}</b>{t(M.ISTIMEWA[k].ket)}</span><b>{M.diKawasan(s, k, siapa)}/3</b></li>)}</ul>
        </div>
      </div>
    </>
  );
};

/* ── Ilmuku ── */
export const LembarIlmu = ({ materi, ingat, daftar, Teks, ...kepala }) => {
  // Butir yang judulnya sama dikumpulkan dalam satu kartu.
  const kartu = Object.entries(daftar.reduce((a, k) => { (a[k.judul] ||= []).push(k); return a; }, {}));
  const n = M.dikuasai(materi.soal, ingat), ulang = materi.soal.filter((_, i) => ingat[i]?.k === 0);
  return (
    <>
      <Kepala judul={t('Ilmuku')} {...kepala}/>
      <div className="mp-isi" data-lembar="ilmu">
        <p className="text-[15px] font-semibold leading-snug">{t('{n} dari {m} soal materi ini sudah kamu kuasai.', { n, m: materi.soal.length })}</p>
        <div className="mp-bar mt-2"><i style={{ width: `${n / materi.soal.length * 100}%` }}/></div>
        {ulang.length > 0 && <><h3 className="mp-h mt-4 text-lg">{t('Akan muncul lagi')}</h3><ul className="mt-1 divide-y divide-[#05271a]/10">{ulang.map((q, i) => <li key={i} className="py-2 text-[15px] leading-snug"><Teks>{q.question}</Teks></li>)}</ul></>}
        {kartu.length > 0 && <><h3 className="mp-h mt-4 text-lg">{t('Kartu dari materimu')}</h3>
          <div className="mp-kartu-ilmu">{kartu.slice(0, 40).map(([judul, isi]) => <details key={judul}><summary><Teks>{judul}</Teks></summary><div className="pb-1">{isi.map((k, i) => <p key={i} className="pb-2">{k.arab && <Teks>{k.arab}</Teks>}<Teks>{k.isi}</Teks></p>)}</div></details>)}</div></>}
      </div>
    </>
  );
};

/* ── Peringkat ── */
export const LembarPeringkat = ({ s, onTokoh, ...kepala }) => (
  <>
    <Kepala judul={t('Peringkat')} ket={t('Dihitung dari uang ditambah nilai rumah belajar.')} {...kepala}/>
    <ol className="mp-isi mp-peringkat" data-lembar="peringkat">
      {M.peringkat(s).map((i, n) => { const p = s.pemain[i], r = Object.values(s.milik).filter(m => m.p === i).length; return (
        <li key={i}><button type="button" data-urutan={n + 1} data-lihat-pemain={i} style={{ '--w': warnaTim(p.rupa.kode) }} onClick={() => onTokoh(i)}>
          <i>{n + 1}</i><span className="foto"><Dada p={p} dim={p.keluar} muka={p.keluar ? 'sedih' : n ? 'biasa' : 'berbinar'}/></span>
          <span className="nama"><b>{p.nama}</b><small>{p.keluar ? t('Keluar') : `${t('{n} rumah belajar', { n: r })}, ${t('{b} dari {j} soal benar', { b: p.benar, j: p.jawab })}`}</small></span><b className="uang">{le(M.kekayaan(s, i))} LE</b>
        </button></li>); })}
    </ol>
  </>
);

/* ── Info satu pemain ── */
export const LembarTokoh = ({ s, n, awal = 'ringkas', muka, onLihat, onTutup }) => {
  const [tab, setTab] = useState(awal), p = s.pemain[n], petak = petakPeta(s.peta), rumah = Object.values(s.milik).filter(m => m.p === n).length, asal = KEKELUARGAAN.find(k => k.kode === kodeAsal(p.rupa.kode)), persen = p.jawab ? Math.round(p.benar / p.jawab * 100) : 0, ahli = M.karakter(p.keahlian), daya = Math.min(M.DAYA_PENUH, p.daya || 0);
  const angka = [[t('Uang di tangan'), `${le(p.uang)} LE`, rupiah(p.uang)], [t('Total kekayaan'), `${le(M.kekayaan(s, n))} LE`, t('urutan {n} dari {m}', { n: M.peringkat(s).indexOf(n) + 1, m: s.pemain.length })], [t('Jawaban benar'), `${persen}%`, t('{b} dari {j} soal', { b: p.benar, j: p.jawab })], [t('Kiriman tiap putaran'), `${le(M.kiriman(s, n))} LE`, t('saat lewat Mulai')]];
  return (
    <>
      <Kepala judul={p.nama} onTutup={onTutup}/>
      <div className="mp-isi mp-tokoh-info" data-lembar="tokoh" data-tokoh-info={n}>
        <div className="kiri" style={{ '--w': warnaTim(p.rupa.kode) }}>
          <span className="foto"><Dada p={p} muka={p.keluar ? 'sedih' : muka} gilir={!p.keluar}/>{ahli && <LencanaKelas p={p}/>}</span>
          {ahli && <b className="nama">{t(M.namaKarakter(p.keahlian, p.rupa?.putri ?? p.putri))}, Lv {p.lv || 1}</b>}
          {asal && <span className="asal"><LambangKeluarga kode={asal.kode} size={34}/><span>{asal.lengkap}</span></span>}
          <span className="letak">{p.keluar ? t('Sudah keluar dari permainan.') : p.antre ? t("Lagi antre di Syu'un.") : t('Sekarang di {tempat}.', { tempat: t(petak[p.pos].nama) })}</span>
        </div>
        <div className="kanan">
          <Tab label={t('Info {nama}', { nama: p.nama })} nilai={tab} daftar={[['ringkas', t('Ringkasan')], ['mampu', t('Kemampuan')], ['bekal', t('Bekal')], ['rumah', `${t('Rumah')} ${rumah}`]]} onPilih={setTab}/>
          {tab === 'ringkas' ? <><dl className="angka">{angka.map(([k, v, x]) => <div key={k} className="mp-angka"><dt>{k}</dt><dd className="mp-h">{v}</dd><dd>{x}</dd></div>)}</dl>
            {ahli && <><h3>{t('Kekuatan karakter')}<span>{daya >= M.DAYA_PENUH ? t('Siap dipakai!') : t('{n} jawaban benar lagi', { n: M.DAYA_PENUH - daya })}</span></h3>{M.kekuatanDari(p).map(k => <KartuKekuatan key={k} kode={k}/>)}</>}</>
          : tab === 'mampu' ? ahli && <><p className="ket">{t(ahli.ket)}</p><BatangStat karakter={p}/></>
          : tab === 'bekal' ? <><p className="ket">{t('Bekal didapat dari Talaqqi dan jawaban benar beruntun, lalu dipakai saat dibutuhkan.')}</p><DaftarBekal p={p}/><DaftarPegangan p={p}/></>
          : rumah ? <DaftarRumah s={s} siapa={n} onLihat={onLihat}/> : <div className="mp-kosong"><IkonPetak nama="rumah"/><p>{t('Belum punya rumah belajar.')}</p></div>}
        </div>
      </div>
    </>
  );
};
