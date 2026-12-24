import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { t, uiLang } from '../i18n.js';
import { GAME_URL, SAMPUL_URL, RUTE, RUTE_MAIN, PELAJARAN, sedangMain, jalurLatihan, pesanGame, ambilTalkhis, mauLangsungMain } from '../seribu-menara.js';
/* Talqeeh — Seribu Menara (#/seribu-menara): game 3D belajar sambil jadi Masisir di Kairo.
   Halaman ini pembukanya; #/seribu-menara?main=1 membuka game-nya sepenuh layar di dalam <dialog>, jadi tidak tertutup
   pop-up lain. Tombol kembali (HP/browser) atau Esc menjeda dulu, dan keluar kalau ditekan sekali lagi.
   Progres dan talkhis di game tersimpan di perangkat (localStorage), belum ikut akun. */

const JEDA_KEMBALI = 2500;   // dua kali "kembali" dalam waktu ini = benar-benar keluar
const LAMA_MS = 40000;       // belum selesai diunduh sampai sini: koneksi pelan, tampilkan tombol coba lagi
const GAGAL_MS = 4000;       // iframe sudah selesai dimuat tapi game tidak melapor: yang termuat halaman galat

const GAYA = `
.sm-layar[open] { display: block; width: 100%; max-width: none; height: 100vh; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: #0a2419; color: #fff6df; }
.sm-layar:modal { overscroll-behavior: contain; }
.sm-layar::backdrop { background: #0a2419; overflow: hidden; overscroll-behavior: contain; }
/* Bilah gulir halaman di belakang disembunyikan, bukan dikunci, supaya tidak menutupi tepi kanan game. */
html:has(.sm-layar[open]) { scrollbar-width: none; }
.sm-layar iframe { display: block; width: 100%; height: 100%; border: 0; }
.sm-muat { position: absolute; inset: 0; display: flex; align-items: flex-end; justify-content: center; padding: 24px 20px calc(32px + env(safe-area-inset-bottom)); background: #0a2419; }
.sm-muat > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 26% 50%; opacity: .35; }
.sm-bilah { height: 6px; border-radius: 99px; background: rgba(255,246,223,.2); overflow: hidden; }
.sm-bilah > i { display: block; width: 40%; height: 100%; border-radius: 99px; background: #ffd34d; animation: sm-jalan 1.4s ease-in-out infinite; }
@keyframes sm-jalan { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
@media (prefers-reduced-motion: reduce) { .sm-bilah > i { width: 100%; animation: none; opacity: .6; } }
`;

const bukaGame = () => {
  window.navigate(RUTE_MAIN);
  // Tanda bahwa halaman pembuka sudah ada tepat di belakang game, jadi "keluar" cukup mundur satu langkah.
  window.history.replaceState({ sm: 1 }, '');
};

const LayarGame = ({ frame, siap, onKembali, onKeluar }) => {
  const dlg = useRef(null), batal = useRef(null);
  const [coba, setCoba] = useState(0);
  const [lama, setLama] = useState(false);
  const [termuat, setTermuat] = useState(false);
  useLayoutEffect(() => {
    const d = dlg.current;
    if (!d.open) d.showModal();
    batal.current?.focus();  // bukan ke iframe: selama memuat, Esc harus tetap menutup dialog ini
    return () => { if (d.open) d.close(); };  // ditutup sebelum dilepas, supaya fokus kembali ke tombol Main
  }, []);
  useEffect(() => {
    if (siap) { frame.current?.focus(); return; }
    setLama(false);
    const id = setTimeout(() => setLama(true), termuat ? GAGAL_MS : LAMA_MS);
    return () => clearTimeout(id);
  }, [siap, coba, termuat]);
  return (
    <dialog ref={dlg} className="sm-layar" aria-label="Seribu Menara" data-seribu-menara={siap ? 'siap' : 'memuat'}
      onCancel={(e) => { if (e.target === dlg.current) { e.preventDefault(); onKembali(); } }}
      onClose={(e) => { if (e.target === dlg.current) onKeluar(); }}>
      <iframe key={coba} ref={frame} src={GAME_URL} onLoad={() => setTermuat(true)} title={t('Game Seribu Menara')} allow="autoplay; fullscreen; gamepad"/>
      {!siap && (
        <div className="sm-muat">
          <img src={SAMPUL_URL} alt=""/>
          <div className="relative w-full max-w-sm">
            <p className="text-lg font-semibold" role="status">{lama ? t('Game belum terbuka. Periksa koneksimu.') : t('Memuat game…')}</p>
            {!lama && <div className="sm-bilah mt-3" aria-hidden="true"><i/></div>}
            <div className="mt-5 flex gap-2">
              {lama && <button type="button" onClick={() => { setTermuat(false); setCoba(n => n + 1); }} className="btn btn-gold text-sm px-4 py-2.5">{t('Coba lagi')}</button>}
              <button ref={batal} type="button" onClick={onKeluar} className="text-sm font-semibold rounded-xl px-4 py-2.5" style={{ background: 'rgba(255,246,223,.16)', color: '#fff6df' }} data-sm-batal>{t('Kembali ke Talqeeh')}</button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
};

const SeribuMenaraPage = () => {
  const path = window.useRoute();
  const main = sedangMain(path);
  const [buka, setBuka] = useState(main);
  const [siap, setSiap] = useState(false);
  const frame = useRef(null), siapRef = useRef(false), keluar = useRef(false), terakhir = useRef(0);

  const kirim = useCallback((pesan) => frame.current?.contentWindow?.postMessage({ source: 'talqeeh', ...pesan }, window.location.origin), []);
  const tutup = useCallback(() => {
    if (keluar.current) return;
    keluar.current = true;
    window.history.back();
  }, []);
  // Minta game menjeda dulu. false = game belum siap, atau ini tekanan kedua: keluar saja.
  const jedaDulu = useCallback(() => {
    const kini = Date.now();
    if (!siapRef.current || kini - terakhir.current < JEDA_KEMBALI) return false;
    terakhir.current = kini;
    kirim({ type: 'kembali' });
    return true;
  }, []);

  // Dibuka langsung di ?main=1 (tautan, muat ulang): halaman pembuka diselipkan di belakangnya. Dari Bank Talkhis: langsung main.
  useEffect(() => {
    if (main && !window.history.state?.sm) { window.history.replaceState(null, '', `#${RUTE}`); bukaGame(); }
    else if (!main && mauLangsungMain()) bukaGame();
  }, []);

  useEffect(() => {
    if (main) { keluar.current = false; setBuka(true); return; }
    if (!buka) return;
    if (!keluar.current && jedaDulu()) { bukaGame(); return; }
    keluar.current = false; siapRef.current = false; terakhir.current = 0;
    setSiap(false);
    setBuka(false);
  }, [main]);

  useEffect(() => {
    if (!buka) return;
    const onMessage = (e) => {
      const d = pesanGame(e, { origin: window.location.origin, jendela: frame.current?.contentWindow });
      if (!d) return;
      if (d.type === 'ready') {
        siapRef.current = true;
        setSiap(true);
        window.logFunnel?.('visit', 'seribu_menara_main');
        const talkhis = ambilTalkhis();
        if (talkhis) kirim({ type: 'talkhis', ...talkhis });
      } else if (d.type === 'keluar') tutup();
      else if (d.type === 'buka') { const to = jalurLatihan(d.path); if (to) window.navigate(to); }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [buka]);

  return (
    <div className="min-h-screen pb-24">
      <style>{GAYA}</style>
      <div className="container-x pt-6 lg:pt-12">
        <div className="lg:grid lg:grid-cols-[1.35fr_1fr] lg:gap-10 lg:items-center">
        <img src={SAMPUL_URL} alt="Seribu Menara" width="1280" height="720" className="w-full h-auto rounded-2xl"/>
        <div>
        <h1 className="mt-6 lg:mt-0 font-display text-[1.75rem] md:text-4xl font-semibold text-ink leading-tight">{t('Sepekan jadi Masisir di Kairo')}</h1>
        <p className="mt-3 text-[15px] md:text-base text-ink-muted max-w-2xl leading-relaxed">
          {t('Sekre kebobolan, padahal pintunya utuh. Siang kamu bantu warga dengan ilmu yang kamu pelajari, malam kamu cari siapa orang dalamnya, dan di akhir pekan syafawi menunggu.')}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={bukaGame} className="btn btn-gold px-6 py-3" data-sm-main>{t('Main sekarang')}</button>
          <a href="#/bank-talkhis" className="btn btn-ghost px-5 py-3">{t('Main dari talkhis')}</a>
        </div>
        <p className="mt-3 text-[13px] text-ink-muted leading-relaxed">{t('Unduhan pertama sekitar 7 MB. Progresmu tersimpan di perangkat ini.')}</p>
        {uiLang() !== 'id' && <p className="mt-1 text-[13px] text-ink-muted leading-relaxed">{t('Game-nya berbahasa Indonesia, dengan soal berbahasa Arab.')}</p>}

        </div>
        </div>

        <h2 className="mt-10 lg:mt-14 text-lg font-semibold text-ink">{t('Pelajaran di dalam game')}</h2>
        <p className="mt-1 text-sm text-ink-muted leading-relaxed max-w-2xl">{t('Mau latihan dulu? Pilih pelajarannya. Kalau mau soal dari talkhis, buka satu di Bank Talkhis, lalu tekan "Main dari talkhis ini".')}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {PELAJARAN.map(([nama, to]) => (
            <li key={to}><a href={`#${to}`} className="inline-block rounded-full px-3.5 py-2 text-sm text-ink bg-white/[0.07] hover:bg-white/[0.12] transition-colors">{nama}</a></li>
          ))}
        </ul>
      </div>
      {buka && <LayarGame frame={frame} siap={siap} onKeluar={tutup} onKembali={() => { if (!jedaDulu()) tutup(); }}/>}
    </div>
  );
};

Object.assign(window, { SeribuMenaraPage });
