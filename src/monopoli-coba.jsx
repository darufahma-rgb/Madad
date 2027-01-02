/* 1 ronde coba Talqeeh Boardgame (talqeeh.id/main → #/battle?coba=1): langsung ke papan, 3 putaran lawan satu komputer, tanpa daftar.
   Selesai main, pemainnya mendapat potongan Paket Imtihan. Harganya ditentukan server (BONUS.game di api/_lib/offer.js) dan baru bisa
   diambil dengan tiket yang diminta di sini saat permainannya mulai. Yang sudah masuk langsung dipasangkan begitu rondenya selesai; yang
   belum punya akun masuk dulu, lalu potongannya dipasang di app.jsx. */
import React, { useEffect, useState } from 'react';
import { t, addDict } from './i18n.js';
import { sampul } from './sampul-game.jsx';
import { HARGA_MAIN } from './bonus-harga.js';
import { HARGA_LAMA } from './termin.js';

addDict('ms', {
  'Main 1 ronde, dapat potongan {n}': 'Main 1 pusingan, dapat potongan {n}',
  'Cuma 3 putaran lawan satu komputer. Selesai main, Paket Imtihan jadi {harga} selama 24 jam. Gratis, tanpa daftar dulu.': 'Hanya 3 pusingan melawan satu komputer. Selesai main, Paket Imtihan jadi {harga} selama 24 jam. Percuma, tanpa daftar dahulu.',
  'Cuma 3 putaran lawan satu komputer. Gratis, tanpa daftar dulu.': 'Hanya 3 pusingan melawan satu komputer. Percuma, tanpa daftar dahulu.',
  'Main 1 ronde': 'Main 1 pusingan',
  'Potonganmu terbuka! Paket Imtihan jadi {harga} selama 24 jam.': 'Potongan anda terbuka! Paket Imtihan jadi {harga} selama 24 jam.',
  'Diskonmu sudah aktif! Tinggal bayar {harga}, berlaku 24 jam.': 'Diskaun anda sudah aktif! Hanya perlu bayar {harga}, sah 24 jam.',
  'Diskonmu siap! Masuk dulu, nanti langsung terpasang.': 'Diskaun anda sedia! Log masuk dahulu, nanti terus dipasang.',
  'Memasang diskonmu…': 'Memasang diskaun anda…',
  'Bayar {harga}': 'Bayar {harga}', 'Masuk dan pakai diskon': 'Log masuk dan guna diskaun', 'Lihat paketnya': 'Lihat pakejnya',
  'Ambil potongan {n}': 'Ambil potongan {n}',
  'Mengambil potongan…': 'Mengambil potongan…',
  'Sambungannya putus waktu main dimulai, jadi hadiahnya belum tercatat. Main 1 ronde lagi, ya.': 'Sambungan terputus semasa permainan bermula, jadi hadiahnya belum direkodkan. Main 1 pusingan lagi, ya.',
  'Belum bisa menyambung. Cek internetmu, lalu coba lagi.': 'Belum dapat menyambung. Semak internet anda, kemudian cuba lagi.',
});
addDict('en', {
  'Main 1 ronde, dapat potongan {n}': 'Play 1 round, get {n} off',
  'Cuma 3 putaran lawan satu komputer. Selesai main, Paket Imtihan jadi {harga} selama 24 jam. Gratis, tanpa daftar dulu.': 'Just 3 laps against one computer. Finish it and Paket Imtihan is {harga} for 24 hours. Free, no sign-up first.',
  'Cuma 3 putaran lawan satu komputer. Gratis, tanpa daftar dulu.': 'Just 3 laps against one computer. Free, no sign-up first.',
  'Main 1 ronde': 'Play 1 round',
  'Potonganmu terbuka! Paket Imtihan jadi {harga} selama 24 jam.': 'Discount unlocked! Paket Imtihan is {harga} for 24 hours.',
  'Diskonmu sudah aktif! Tinggal bayar {harga}, berlaku 24 jam.': 'Your discount is active! Just pay {harga}, valid for 24 hours.',
  'Diskonmu siap! Masuk dulu, nanti langsung terpasang.': 'Your discount is ready! Sign in and it is applied right away.',
  'Memasang diskonmu…': 'Applying your discount…',
  'Bayar {harga}': 'Pay {harga}', 'Masuk dan pakai diskon': 'Sign in and use it', 'Lihat paketnya': 'See the package',
  'Ambil potongan {n}': 'Get {n} off',
  'Mengambil potongan…': 'Getting your discount…',
  'Sambungannya putus waktu main dimulai, jadi hadiahnya belum tercatat. Main 1 ronde lagi, ya.': 'The connection dropped when the game started, so the reward was not recorded. Please play one more round.',
  'Belum bisa menyambung. Cek internetmu, lalu coba lagi.': 'We cannot connect yet. Check your internet and try again.',
});

export const PUTARAN_COBA = 3;
const NORMAL = HARGA_LAMA, rp = (n) => `Rp${n.toLocaleString('id-ID')}`;
export const POTONGAN_MAIN = NORMAL - HARGA_MAIN;

const KUNCI = 'talqeeh_main_coba';   // dibaca claimGameBonus (layout.jsx)
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || null; } catch { return null; } };
const tulis = (v) => { try { v ? localStorage.setItem(KUNCI, JSON.stringify(v)) : localStorage.removeItem(KUNCI); } catch {} };

export const cobaDiAlamat = () => /[?&]coba=1(&|$)/.test(window.location.hash);

// Dipanggil saat permainannya mulai (ronde coba dan ronde kualifikasi Piala). Internet yang putus sebentar dicoba lagi selagi pemainnya sudah membaca dan main.
export const mintaTiket = async (sisa = 4) => {
  // Ronde sebelumnya sudah selesai tapi belum diambil: tiketnya disimpan, supaya main lagi tidak menghapus diskonnya.
  const lama = baca();
  if (lama?.klaim && Date.now() - Number(String(lama.tiket).split('.')[0]) < 2 * 86400e3) return;
  tulis(null);
  for (; sisa > 0; sisa--) {
    try {
      const d = await (await fetch('/api/login?action=offer-game-start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json();
      if (d?.tiket) { tulis({ tiket: d.tiket }); return; }
    } catch {}
    await new Promise(r => setTimeout(r, 8000));
  }
};

/* Potongan sesudah ronde coba selesai. `kode`: kode akun yang sedang masuk, atau null. `onPindah`: menutup panggungnya dulu.
   `selesai`: ronde cobanya baru selesai → potongannya dipasang sendiri tanpa ditekan; tombolnya tinggal membawa ke halaman bayar. */
export const usePotongan = ({ kode, onPindah, selesai = false }) => {
  const [aktif, setAktif] = useState(null);   // potongan yang sudah terpasang
  const keBayar = () => { onPindah(); window.navigate?.('/gabung?plan=imtihan'); };
  const [sibuk, setSibuk] = useState(false), [galat, setGalat] = useState(''), [tutup, setTutup] = useState(false);   // tutup: potongannya bukan untuk akun ini
  const ambil = async (sendiri = false) => {
    if (!sendiri && (aktif || tutup)) { keBayar(); return; }
    const v = baca(); setGalat('');
    if (!v?.tiket) { setGalat(t('Sambungannya putus waktu main dimulai, jadi hadiahnya belum tercatat. Main 1 ronde lagi, ya.')); return; }
    tulis({ ...v, klaim: true, ...(sendiri ? { sendiri: true } : {}) }); if (!sendiri) window.logFunnel?.('arena', 'kupon');
    if (!kode) { if (sendiri) return; onPindah(); window.dispatchEvent(new CustomEvent('talqeeh:open-login')); return; }
    setSibuk(true);
    try {
      const r = await window.claimGameBonus(kode);
      if (r?.ok) { setAktif(r.offer); if (!sendiri) keBayar(); setSibuk(false); return; }
      if (['not_eligible', 'coupon_used', 'closed'].includes(r?.status)) setTutup(true);
      setGalat(r?.message || t('Belum bisa menyambung. Cek internetmu, lalu coba lagi.'));
    } catch { setGalat(t('Belum bisa menyambung. Cek internetmu, lalu coba lagi.')); }
    setSibuk(false);
  };
  // Tiketnya tidak ada (internet putus waktu mulai): dibiarkan, tombolnya yang menjelaskan. Sudah ditandai `klaim`: app.jsx yang mengurus sesudah masuk, jadi tidak diminta dua kali.
  useEffect(() => { const v = baca(); if (selesai && !aktif && !tutup && v?.tiket && !v.klaim) ambil(true); }, [selesai, kode]);
  return { ambil: () => ambil(), sibuk, galat, tutup, aktif, masuk: !kode };
};
export const kabarPotongan = ({ aktif, sibuk, masuk } = {}) => (aktif ? t('Diskonmu sudah aktif! Tinggal bayar {harga}, berlaku 24 jam.', { harga: rp(aktif.price) })
  : sibuk ? t('Memasang diskonmu…') : masuk ? t('Diskonmu siap! Masuk dulu, nanti langsung terpasang.') : t('Potonganmu terbuka! Paket Imtihan jadi {harga} selama 24 jam.', { harga: rp(HARGA_MAIN) }));
export const tombolPotongan = ({ aktif, sibuk, masuk, tutup } = {}) => (sibuk ? t('Mengambil potongan…') : aktif ? t('Bayar {harga}', { harga: rp(aktif.price) })
  : tutup ? t('Lihat paketnya') : masuk ? t('Masuk dan pakai diskon') : t('Ambil potongan {n}', { n: rp(POTONGAN_MAIN) }));

// Layar pertama dari talqeeh.id/main. Satu ketukan memulai semuanya (browser baru mengizinkan suara dan layar penuh sesudah diketuk).
export const LayarCoba = ({ hadiah, onMulai, onTutup }) => (
  <div className="mp-muat mp-coba" data-layar-coba>
    <div className="adegan"><img className="sampul" src={sampul('muat')} alt="Talqeeh Boardgame" width="1672" height="941"/></div>
    <div className="bawah">
      <div>
        <h1>{hadiah ? t('Main 1 ronde, dapat potongan {n}', { n: rp(POTONGAN_MAIN) }) : t('Main 1 ronde')}</h1>
        <p>{hadiah ? t('Cuma 3 putaran lawan satu komputer. Selesai main, Paket Imtihan jadi {harga} selama 24 jam. Gratis, tanpa daftar dulu.', { harga: rp(HARGA_MAIN) }) : t('Cuma 3 putaran lawan satu komputer. Gratis, tanpa daftar dulu.')}</p>
      </div>
      <div className="tombol"><button type="button" className="mp-utama" data-mulai-coba onClick={onMulai}>{t('Mulai main')}</button><button type="button" className="nanti" data-tutup-coba onClick={onTutup}>{t('Nanti saja')}</button></div>
    </div>
  </div>
);
