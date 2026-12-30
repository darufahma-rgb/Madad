/* Tampilan main bareng online di Talqeeh Boardgame: formulir bikin atau masuk ruang, dan ruang tunggunya. Aturan ruangnya di
   monopoli-ruang.js. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { PETA, petaAda } from './monopoli-peta.js';
import { IkonPetak, Wajah } from './monopoli-art.jsx';
import { namaKekuatan } from './monopoli-karakter.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { DADU, gambarDadu } from './monopoli-isi-dadu.js';
import { LIONTIN, gambarLiontin } from './monopoli-liontin.js';
import { rapikanKode, rapikanNama, tautanRuang, tokohOrang } from './monopoli-ruang.js';

export const kodeDiAlamat = () => rapikanKode((window.location.hash.match(/[?&]ruang=[^&]*/) || [''])[0]);
export const useRuang = (ruang) => { const [, ganti] = useState(0); useEffect(() => ruang?.dengar(ganti), [ruang]); };

/* Dipakai di halaman biasa dan di lembar lobi. `undangan`: kode dari tautan teman, jadi tinggal menulis nama dan masuk. */
export const MasukRuang = ({ nama, undangan, sibuk, galat, onNama, onBikin, onMasuk }) => {
  const [kode, setKode] = useState(''), [salah, setSalah] = useState(false), siap = !!rapikanNama(nama);
  const masuk = (e) => { e.preventDefault(); if (!siap || sibuk) return; const k = undangan || rapikanKode(kode); if (!k) return setSalah(true); onMasuk(k); };
  return (
    <form className="mp-masuk-ruang" data-masuk-ruang={undangan || ''} onSubmit={masuk}>
      <div className="nama"><label htmlFor="mp-nama-ruang">{t('Namamu di permainan')}</label><input id="mp-nama-ruang" type="text" autoComplete="given-name" maxLength={14} className="mp-isian" value={nama} placeholder={t('Nama panggilan')} onChange={e => onNama(e.target.value)}/></div>
      {undangan ? <button type="submit" className="mp-btn hijau" data-gabung disabled={!siap || sibuk}>{sibuk ? t('Menyambung…') : t('Masuk ruang')}</button> : <>
        <div className="bikin"><button type="button" className="mp-btn hijau" data-bikin-ruang disabled={!siap || sibuk} onClick={onBikin}>{sibuk ? t('Menyambung…') : t('Bikin ruang')}</button><p>{t('Nanti dapat tautan buat dikirim ke temanmu.')}</p></div>
        <div className="kode"><label htmlFor="mp-kode-ruang">{t('Sudah punya kode?')}</label><span><input id="mp-kode-ruang" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} className="mp-isian" value={kode} placeholder="ABCDE" aria-invalid={salah || undefined} aria-describedby={salah ? 'mp-kode-salah' : undefined} onChange={e => { setKode(e.target.value); setSalah(false); }}/><button type="submit" className="mp-btn" data-gabung disabled={!siap || sibuk || !kode.trim()}>{t('Gabung')}</button></span></div>
      </>}
      {(salah || galat) && <p id="mp-kode-salah" role="alert" className="galat">{salah ? t('Kodenya 5 huruf atau angka. Cek lagi, ya.') : galat}</p>}
    </form>
  );
};

const Bagikan = ({ kode }) => {
  const [salin, setSalin] = useState(false), jam = useRef(null), tautan = tautanRuang(window.location.origin, kode);
  useEffect(() => () => clearTimeout(jam.current), []);
  const pesan = `${t('Yuk main Talqeeh Boardgame bareng! Belajar sambil keliling Kairo, gratis tanpa daftar.')} ${t('Kode ruangnya {kode}, atau langsung buka:', { kode })} ${tautan}`;
  return (
    <div className="bagi">
      <a className="mp-btn hijau" data-bagi-wa href={`https://wa.me/?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noopener noreferrer" onClick={() => window.logFunnel?.('arena', 'share')}>{t('Kirim ke WhatsApp')}</a>
      <button type="button" className="mp-btn" data-salin onClick={async () => { try { await navigator.clipboard.writeText(tautan); setSalin(true); clearTimeout(jam.current); jam.current = setTimeout(() => setSalin(false), 2200); } catch { window.prompt(t('Salin tautan ini:'), tautan); } }}>{salin ? t('Tersalin!') : t('Salin tautan')}</button>
    </div>
  );
};

/* Ruang tunggu. Hanya tuan ruangnya yang mengatur materi, putaran, dan lawan komputer; yang lain melihatnya. */
export const RuangTunggu = ({ ruang, p, atur, setAtur, chat, Bulat, Ruas, liontin = [], onLiontin, dadu, onDadu, onGanti, onBarang, onMateri, onAturan, onMulai, onKeluar }) => {
  useRuang(ruang);
  const tetap = !!ruang.final;   // ruang final Piala: aturannya sudah ditentukan dan kodenya tidak dibagikan
  const { orang, tuan, akuTuan, penuh, ketinggalan, siap, status } = ruang, pasti = orang.length > 0, aturan = (akuTuan ? ruang.diri : tuan)?.aturan || ruang.diri.aturan, peta = petaAda(aturan.peta);
  const isi = siap.length ? siap : [ruang.diri], bot = Math.min(aturan.bot, 4 - isi.length), sisa = orang.length - siap.length, barang = M.BARANG[p.barang], cukup = siap.length >= 2, tokoh = tokohOrang(isi);
  const kabar = status !== 'siap' || !pasti ? t('Menyambung…') : penuh ? t('Ruangnya sudah penuh, maksimal 4 orang.') : ketinggalan ? t('Permainannya sudah mulai. Tunggu di sini buat ikut yang berikutnya.')
    : !tuan ? t('Ruangnya kosong. Temanmu mungkin belum masuk atau sudah keluar.') : akuTuan ? (sisa > 0 ? t('{n} orang masih melihat hasil tadi.', { n: sisa }) : '') : t('Nunggu {nama} memulai…', { nama: tuan.nama });
  return (
    <>
      <header className="atas"><Bulat ikon="balik" data-keluar-ruang aria-label={t('Keluar dari ruang')} onClick={onKeluar}/><h2>{t(PETA[peta].nama)}</h2><span data-sambungan={status}>{status === 'siap' ? t('Main online') : t('Menyambung…')}</span>{chat}<button type="button" className="mp-bulat" aria-label={t('Cara main')} onClick={onAturan}><b>?</b></button></header>
      <section className="bawaan undang">
        {tetap ? <><h3>{t('Final Piala')}</h3><p className="kabar-ruang">{t('Finalis lain masuk dari halaman Piala. Tunggu sampai semuanya di sini, lalu tuan ruang memulai.')}</p></> : <><h3>{t('Kode ruang')}</h3>
        <p className="huruf" data-kode-ruang={ruang.kode} aria-label={[...ruang.kode].join(' ')}>{[...ruang.kode].map((h, i) => <b key={i} aria-hidden="true">{h}</b>)}</p>
        <Bagikan kode={ruang.kode}/></>}
        <div className="punyaku">
          <button type="button" className="dipakai" aria-label={`${t('Ganti')}: ${t(M.namaKarakter(p.keahlian, p.putri))}`} style={{ '--w': warnaTim(atur.kode) }} onClick={onGanti}><span className="foto"><Wajah p={p}/></span><span className="data"><b>{t(M.namaKarakter(p.keahlian, p.putri))}</b><small>{namaKekuatan(p)}</small></span></button>
          <button type="button" className="tas" data-ganti-barang aria-label={`${t('Barang bawaan')}: ${t(barang.nama)}`} onClick={onBarang}><IkonPetak nama={barang.gambar}/></button>
          <button type="button" className="tas" data-ganti-liontin data-dua={liontin.length > 1 || undefined} aria-label={`${t('Andalan')}: ${liontin.map(k => t(LIONTIN[k].nama)).join(', ')}`} onClick={onLiontin}>{(liontin.length ? liontin : ['sabit']).map(k => <IkonPetak key={k} nama={gambarLiontin(k)}/>)}</button>
          <button type="button" className="tas" data-ganti-dadu aria-label={`${t('Dadu')}: ${t(DADU[dadu].nama)}`} onClick={onDadu}><IkonPetak nama={gambarDadu(dadu)}/></button>
        </div>
      </section>
      <section className="peserta">
        <div className="slot" data-jumlah-orang={siap.length}>{[0, 1, 2, 3].map(i => {
          const o = isi[i], komputer = !o && i < isi.length + bot;
          if (o) return <span key={o.id} data-isi data-orang={o.nama} style={{ '--w': warnaTim(o.kode) }}><span className="foto"><Wajah p={tokoh[i]} muka={o.id === ruang.id ? 'senang' : 'biasa'}/></span><b>{o.nama}</b><small>{o.id === tuan?.id ? t('Tuan ruang') : o.id === ruang.id ? t('Kamu') : '\u00a0'}</small></span>;
          const dalam = <><span className="foto"><IkonPetak nama={komputer ? 'komputer' : 'tambah'}/></span><b>{komputer ? t('Komputer') : t('Kosong')}</b><small>{akuTuan && !tetap ? (komputer ? t('Lepas') : t('Isi komputer')) : '\u00a0'}</small></>;
          return akuTuan && !tetap ? <button key={i} type="button" className="slot-isi" data-slot={i} data-isi={komputer || undefined} onClick={() => setAtur({ botRuang: komputer ? bot - 1 : bot + 1 })}>{dalam}</button> : <span key={i} className="slot-isi" data-isi={komputer || undefined}>{dalam}</span>;
        })}</div>
        {akuTuan && !tetap ? <Ruas label={t('Putaran')} nilai={aturan.ronde} daftar={Object.entries(M.RONDE).map(([k, n]) => [k, String(n)])} onPilih={v => setAtur({ ronde: v })}/> : <p className="putaran">{t('Putaran')}<b>{M.RONDE[aturan.ronde]}</b></p>}
        {akuTuan && !tetap ? <button type="button" className="mp-materi-lobi" data-materi-kini onClick={onMateri}><IkonPetak nama="kitab"/><span><i>{t('Materi buat semua')}</i><b>{aturan.judul}</b></span></button> : <div className="mp-materi-lobi" data-materi-kini><IkonPetak nama="kitab"/><span><i>{t('Materi buat semua')}</i><b>{(tuan && aturan.judul) || '-'}</b></span></div>}
        {kabar && <p className="kabar-ruang" role="status">{kabar}</p>}
        {akuTuan ? <button type="button" className="mp-utama" data-mulai-ruang disabled={!cukup || status !== 'siap'} onClick={onMulai}>{cukup ? t('Mulai') : t('Nunggu teman…')}</button>
          : pasti && !tuan && status === 'siap' && <button type="button" className="mp-utama" data-ambil-ruang onClick={() => ruang.ubahDiri({ buat: true })}>{t('Pakai ruang ini')}</button>}
      </section>
    </>
  );
};
