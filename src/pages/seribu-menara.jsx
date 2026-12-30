import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { t, uiLang, addDict } from '../i18n.js';
import { useProgresAkun } from '../progres-akun.jsx';
import { bacaAjakan, kabarAjak, panggilAjak } from '../game-ajak.js';
import { worldTerbuka, GAME_URL, SAMPUL_URL, RUTE, RUTE_MAIN, PELAJARAN, sedangMain, jalurLatihan, pesanGame, ambilTalkhis, mauLangsungMain, amanGame, caraPenuh, sudahLega, tahapGame, alatGame } from '../seribu-menara.js';
/* Talqeeh — Talqeeh World (#/seribu-menara, dulu bernama Seribu Menara): game 3D belajar sambil jadi Masisir di Kairo.
   Halaman ini pembukanya; #/seribu-menara?main=1 membuka game-nya sepenuh layar di dalam <dialog>, jadi tidak tertutup
   pop-up lain. Tombol kembali (HP/browser) atau Esc menjeda dulu, dan keluar kalau ditekan sekali lagi.
   Di HP layarnya otomatis penuh dan mendatar. Browser yang tidak bisa mengunci arah layar (iPhone) isinya diputar lewat CSS.
   Safari iPhone juga tidak bisa layar penuh, jadi tombolnya membuka petunjuk geser ke atas supaya bilah alamatnya mengecil.
   Progres game ikut akun kalau pemainnya masuk (src/progres-akun.jsx). Talkhis yang dipasang di game tetap di perangkat. */

const JEDA_KEMBALI = 2500;   // dua kali "kembali" dalam waktu ini = benar-benar keluar
const LAMA_MS = 40000;       // belum selesai diunduh sampai sini: koneksi pelan, tampilkan tombol coba lagi
const GAGAL_MS = 4000;       // iframe sudah selesai dimuat tapi game tidak melapor: yang termuat halaman galat

const TEGAK = '(orientation: portrait) and (pointer: coarse)';  // HP dipegang tegak dan arah layarnya tidak bisa dikunci

const pakaiIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const layarHp = () => ({ lebar: window.innerWidth, tinggi: window.innerHeight, layar: [window.screen.width, window.screen.height] });
const caraLayar = () => caraPenuh({
  api: !!document.fullscreenEnabled,
  ios: pakaiIos(),
  ikon: window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches,
});

const GAYA = `
.sm-layar[open] { display: block; width: 100%; max-width: none; height: 100vh; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: #0a2419; color: #fff6df; }
.sm-layar:modal { overscroll-behavior: contain; }
.sm-layar::backdrop { background: #0a2419; overflow: hidden; overscroll-behavior: contain; }
/* Bilah gulir halaman di belakang disembunyikan, bukan dikunci, supaya tidak menutupi tepi kanan game. */
html:has(.sm-layar[open]) { scrollbar-width: none; }
.sm-layar iframe { display: block; width: 100%; height: 100%; border: 0; }
.sm-panggung { position: relative; width: 100%; height: 100%; overflow: hidden; background: #0a2419; container-type: size; }
.sm-putar { position: absolute; inset: 0; }
/* Selagi mengetik, isinya ditegakkan lagi supaya searah dengan papan ketik. */
@media ${TEGAK} { .sm-putar:not([data-ketik]) { inset: 0 auto auto 100%; width: 100cqh; height: 100cqw; transform-origin: 0 0; transform: rotate(90deg); } }
.sm-aman { position: absolute; visibility: hidden; pointer-events: none; padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }
.sm-muat { position: absolute; inset: 0; display: flex; align-items: flex-end; justify-content: center; padding: 24px 20px calc(32px + env(safe-area-inset-bottom)); background: #0a2419; }
.sm-muat > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 26% 50%; opacity: .35; }
/* Game sudah menggambar layar loading-nya sendiri: tinggal tombol kembali di pojok. */
.sm-muat[data-tipis] { align-items: flex-start; justify-content: flex-end; padding: 12px; background: none; pointer-events: none; }
.sm-muat[data-tipis] :is(img, p, .sm-bilah) { display: none; }
.sm-muat[data-tipis] > div { width: auto; }
.sm-muat[data-tipis] button { pointer-events: auto; }
.sm-muat[data-tipis] .mt-5 { margin-top: 0; }
/* Petunjuk geser (iPhone). Jari harus menggeser halaman di belakang dialog, jadi dialognya tidak boleh menahan geseran dan
   halamannya harus lebih tinggi dari layar. Tingginya dibiarkan sampai game ditutup, supaya bilahnya tidak muncul lagi. */
html:has(.sm-layar[data-ios]) body { min-height: 300vh; }
.sm-layar[data-geser] { overflow: visible; overscroll-behavior: auto; touch-action: pan-y; }
.sm-geser { position: absolute; inset: 0; z-index: 2; display: flex; align-items: center; justify-content: center; gap: 28px; padding: 14px calc(20px + env(safe-area-inset-right, 0px)) 14px calc(20px + env(safe-area-inset-left, 0px)); background: rgba(6,32,24,.92); touch-action: pan-y; }
.sm-geser svg { flex: none; width: 72px; height: 132px; fill: none; stroke: #fbd56f; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.sm-geser .sm-jari { animation: sm-geser 1.7s cubic-bezier(.3,0,.2,1) infinite; }
@keyframes sm-geser { 0% { transform: translateY(26px); opacity: 0; } 22% { opacity: 1; } 70% { transform: translateY(-20px); opacity: 1; } 100% { transform: translateY(-26px); opacity: 0; } }
@media (orientation: portrait) { .sm-geser { flex-direction: column; text-align: center; } }
.sm-bilah { height: 6px; border-radius: 99px; background: rgba(255,246,223,.2); overflow: hidden; }
.sm-bilah > i { display: block; width: 40%; height: 100%; border-radius: 99px; background: #ffd34d; animation: sm-jalan 1.4s ease-in-out infinite; }
@keyframes sm-jalan { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
@media (prefers-reduced-motion: reduce) { .sm-bilah > i { width: 100%; animation: none; opacity: .6; } .sm-geser .sm-jari { animation: none; } }
`;

const hpSentuh = () => window.matchMedia('(pointer: coarse)').matches;
/* Layar penuh, lalu kunci mendatar. Browser boleh menolak keduanya; game tetap bisa dimainkan. */
const layarPenuh = async (el) => {
  if (!el?.requestFullscreen || document.fullscreenElement) return;
  try {
    await el.requestFullscreen({ navigationUI: 'hide' });
    if (hpSentuh()) await window.screen.orientation?.lock?.('landscape');
  } catch { /* ditolak browser */ }
};
const tutupPenuh = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };

const bukaGame = () => {
  // sm: tanda bahwa halaman pembuka sudah ada tepat di belakang game, jadi "keluar" cukup mundur satu langkah.
  // Bukan navigate(): selama halaman belum selesai dimuat, alamat yang diganti lewat location.hash menimpa riwayat terakhir
  // (halaman pembuka tadi), dan "kembali" langsung keluar dari Talqeeh.
  window.history.pushState({ sm: 1 }, '', `#${RUTE_MAIN}`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};

/* Petunjuk layar penuh di iPhone. Hilang sendiri begitu halamannya jadi lebih tinggi, atau tak lama setelah digeser. */
const PetunjukGeser = ({ onSelesai }) => {
  useEffect(() => {
    const awal = window.innerHeight, dari = window.scrollY;
    let tunda;
    const ukur = () => { if (window.innerWidth > window.innerHeight && window.innerHeight - awal >= 30) onSelesai(); };
    const geser = () => { if (!tunda && Math.abs(window.scrollY - dari) > 120) tunda = setTimeout(onSelesai, 900); };
    window.addEventListener('resize', ukur);
    window.addEventListener('scroll', geser, { passive: true });
    return () => { clearTimeout(tunda); window.removeEventListener('resize', ukur); window.removeEventListener('scroll', geser); };
  }, []);
  return (
    <div className="sm-geser" data-sm-geser>
      <svg viewBox="0 0 48 88" aria-hidden="true"><path d="M24 50V8M12 20 24 8l12 12" opacity=".55"/><circle className="sm-jari" cx="24" cy="56" r="11" fill="rgba(251,213,111,.28)"/></svg>
      <div className="max-w-sm">
        <p className="text-xl font-semibold" role="status">{t('Geser layar ke atas')}</p>
        <p className="mt-1 text-sm leading-snug">{t('Bilah Safari akan mengecil dan layar game jadi lebih lega.')}</p>
        <p className="mt-2 text-[13px] leading-snug" style={{ color: '#d5e0d8' }}>{t('Mau selalu penuh? Tekan Bagikan, pilih Tambah ke Layar Utama, lalu buka Talqeeh dari ikonnya. Supaya progresmu ikut, masuk dengan akun yang sama di kedua tempat.')}</p>
        <button type="button" onClick={onSelesai} className="mt-3 text-sm font-semibold rounded-xl px-5 py-3" style={{ background: '#fbd56f', color: '#0a2419' }} data-sm-nanti>{t('Nanti saja')}</button>
      </div>
    </div>
  );
};

/* Keterangan di bawah tombol Main: progresnya tersimpan di mana. */
const masuk = () => {
  try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: RUTE, at: Date.now() })); } catch {}
  window.dispatchEvent(new CustomEvent('talqeeh:open-login'));
};
const KetProgres = ({ status }) => (
  <p className="mt-3 text-[13px] text-ink-muted leading-relaxed" data-sm-progres={status}>
    <span role="status">{{
      memuat: t('Mengambil progres dari akunmu…'),
      tersimpan: t('Progresmu tersimpan di akun, jadi bisa kamu lanjutkan dari HP atau laptop lain.'),
      tertunda: t('Progresmu tersimpan di perangkat ini dulu, lalu dikirim ke akun begitu koneksinya kembali.'),
      lokal: t('Progresmu tersimpan di perangkat ini.'),
      tamu: t('Progresmu tersimpan di perangkat ini saja.'),
    }[status]}</span>
    {status === 'tamu' && <>{' '}<button type="button" onClick={masuk} className="font-semibold text-ink underline underline-offset-4 py-2" data-sm-masuk>{t('Masuk supaya ikut akun')}</button></>}
  </p>
);

/* Ajak teman: tautannya diambil saat tombolnya ditekan, lalu langsung disalin. */
const AjakTeman = ({ kode }) => {
  const [isi, setIsi] = useState(null);      // jawaban server untuk tautanku
  const [kabar, setKabar] = useState('');
  const jeda = useRef(0);
  useEffect(() => { setIsi(null); setKabar(''); return () => clearTimeout(jeda.current); }, [kode]);
  const diajak = !kode && !!bacaAjakan(window.localStorage);
  const salin = async () => {
    const r = isi?.status === 'ok' ? isi : kabarAjak(await panggilAjak({ op: 'saya' }), window.location.origin);
    setIsi(r);
    let teks = t('Tautannya belum bisa diambil. Coba lagi sebentar.');
    if (r.status === 'ok') { try { await navigator.clipboard.writeText(r.link); teks = t('Tautan disalin'); } catch { teks = ''; } }  // ditolak browser: tautannya tetap tampil untuk disalin sendiri
    clearTimeout(jeda.current);
    setKabar(teks);
    jeda.current = setTimeout(() => setKabar(''), 3000);
  };
  return (
    <section className="mt-10 lg:mt-14 max-w-2xl" aria-labelledby="sm-ajak" data-sm-ajak>
      <h2 id="sm-ajak" className="text-lg font-semibold text-ink">{t('Ajak 3 teman, dapat 1 baju langka')}</h2>
      <p className="mt-1 text-sm text-ink-muted leading-relaxed">{t('Kirim tautanmu. Tiap 3 teman baru yang masuk Talqeeh lewat situ, kamu pilih satu baju di Lemari game.')}</p>
      {diajak && <p className="mt-3 text-[15px] font-semibold text-ink leading-relaxed" data-sm-diajak>{t('Temanmu mengajakmu main. Masuk dulu supaya ajakannya terhitung, gratis.')}</p>}
      {isi?.status === 'ok' && <p className="mt-3 text-sm font-semibold text-ink break-all select-all" data-sm-tautan>{isi.link}</p>}
      {isi?.jumlah > 0 && <p className="mt-1 text-sm text-ink-muted">{t('{n} teman sudah masuk lewat tautanmu.', { n: isi.jumlah })}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={kode ? salin : masuk} className="btn btn-ghost px-5 py-3" data-sm-salin>{kode ? t('Salin tautanku') : t('Masuk untuk ambil tautan')}</button>
        <span role="status" className="text-sm text-ink">{kabar}</span>
      </div>
    </section>
  );
};

const LayarGame = ({ frame, panggung, aman, pasang, siap, persen, ketik, geser, onGeser, onUlang, onKembali, onKeluar }) => {
  const dlg = useRef(null), batal = useRef(null);
  const [coba, setCoba] = useState(0);
  const [lama, setLama] = useState(false);
  const [termuat, setTermuat] = useState(false);
  useLayoutEffect(() => {
    const d = dlg.current;
    const gulir = window.scrollY;
    if (!d.open) d.showModal();
    batal.current?.focus();  // bukan ke iframe: selama memuat, Esc harus tetap menutup dialog ini
    if (hpSentuh()) layarPenuh(panggung.current);  // ketukan di tombol Main masih berlaku sebagai izinnya
    return () => { tutupPenuh(); if (d.open) d.close(); if (window.scrollY !== gulir) window.scrollTo(0, gulir); };  // ditutup sebelum dilepas, supaya fokus kembali ke tombol Main
  }, []);
  useEffect(() => { if (!pasang) setTermuat(false); }, [pasang]);
  useEffect(() => {
    if (siap) { frame.current?.focus(); return; }
    setLama(false);
    const id = setTimeout(() => setLama(true), termuat && !persen ? GAGAL_MS : LAMA_MS);  // dihitung ulang tiap game melapor maju
    return () => clearTimeout(id);
  }, [siap, coba, termuat, persen]);
  return (
    <dialog ref={dlg} className="sm-layar" aria-label="Talqeeh World" data-seribu-menara={siap ? 'siap' : 'memuat'}
      data-ios={caraLayar() === 'geser' ? '' : undefined} data-geser={geser ? '' : undefined}
      onCancel={(e) => { if (e.target === dlg.current) { e.preventDefault(); onKembali(); } }}
      onClose={(e) => { if (e.target === dlg.current) onKeluar(); }}>
      <div ref={panggung} className="sm-panggung"><i ref={aman} className="sm-aman" aria-hidden="true"/><div className="sm-putar" data-ketik={ketik ? '' : undefined}>
      {pasang && <iframe key={coba} ref={frame} src={GAME_URL} onLoad={() => setTermuat(true)} title={t('Game Talqeeh World')} allow="autoplay; fullscreen; gamepad; clipboard-write"/>}
      {!siap && (
        <div className="sm-muat" data-tipis={persen && !lama ? '' : undefined}>
          <img src={SAMPUL_URL} alt=""/>
          <div className="relative w-full max-w-sm">
            <p className="text-lg font-semibold" role="status">{lama ? t('Game belum terbuka. Periksa koneksimu.') : t('Memuat game…')}</p>
            {!lama && <div className="sm-bilah mt-3" aria-hidden="true"><i/></div>}
            <div className="mt-5 flex gap-2">
              {lama && <button type="button" onClick={() => { onUlang(); setTermuat(false); setCoba(n => n + 1); }} className="btn btn-gold text-sm px-4 py-2.5">{t('Coba lagi')}</button>}
              <button ref={batal} type="button" onClick={onKeluar} className="text-sm font-semibold rounded-xl px-4 py-2.5" style={{ background: 'rgba(255,246,223,.16)', color: '#fff6df' }} data-sm-batal>{t('Kembali ke Talqeeh')}</button>
            </div>
          </div>
        </div>
      )}
      </div>{geser && <PetunjukGeser onSelesai={onGeser}/>}</div>
    </dialog>
  );
};

const HalamanWorld = () => {
  const path = window.useRoute();
  const main = sedangMain(path);
  const [buka, setBuka] = useState(main);
  const [siap, setSiap] = useState(false);
  const [persen, setPersen] = useState(0);
  const [ketik, setKetik] = useState(false);
  const [geser, setGeser] = useState(false);
  const sudahGeser = useRef(false);  // petunjuknya muncul sendiri sekali saja; setelah itu lewat tombol
  const panggung = useRef(null), aman = useRef(null);
  const frame = useRef(null), siapRef = useRef(false), keluar = useRef(false), terakhir = useRef(0);
  const kode = window.useAuth().session?.code || null;
  const kodeRef = useRef(kode);
  kodeRef.current = kode;
  const progres = useProgresAkun({ kode, buka, onUlang: () => { siapRef.current = false; setSiap(false); setPersen(0); setKetik(false); } });

  const kirim = useCallback((pesan) => frame.current?.contentWindow?.postMessage({ source: 'talqeeh', ...pesan }, window.location.origin), []);
  const tutup = useCallback(() => {
    if (keluar.current) return;
    keluar.current = true;
    window.history.back();
  }, []);
  // Lemari di dalam game meminta tautan ajakan dan jumlah temannya.
  const jawabAjak = useCallback(async (d) => {
    if (d.masuk) { tutup(); masuk(); return; }
    if (!d.minta) return;
    kirim({ type: 'ajak', ...(kodeRef.current ? kabarAjak(await panggilAjak({ op: 'saya' }), window.location.origin) : { status: 'tamu' }) });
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
    setPersen(0);
    setKetik(false);
    setGeser(false);
    sudahGeser.current = false;
    setBuka(false);
  }, [main]);

  // Jarak aman (poni, garis bawah iPhone) dikirim ke game, karena di dalam iframe yang diputar arahnya ikut berubah.
  const kirimAman = useCallback(() => {
    if (!aman.current) return;
    const s = getComputedStyle(aman.current);
    const [atas, kanan, bawah, kiri] = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat);
    kirim({ type: 'aman', ...amanGame({ atas, kanan, bawah, kiri }, window.matchMedia(TEGAK).matches && !ketik) });
    const cara = caraLayar();
    if (cara !== 'api') kirim({ type: 'layar', penuh: false, mati: !cara || sudahLega(layarHp()) });  // tombol layar penuh hanya ada kalau masih ada gunanya
  }, [ketik]);
  useEffect(() => {
    if (!buka) return;
    const onPenuh = () => {
      const penuh = !!document.fullscreenElement;
      kirim({ type: 'layar', penuh });
      if (!penuh && hpSentuh()) kirim({ type: 'jeda' });  // tombol kembali di Android keluar dari layar penuh dulu
      kirimAman();
    };
    kirimAman();
    window.addEventListener('resize', kirimAman);
    document.addEventListener('fullscreenchange', onPenuh);
    return () => { window.removeEventListener('resize', kirimAman); document.removeEventListener('fullscreenchange', onPenuh); };
  }, [buka, siap, kirimAman]);

  // Lama main dihitung hanya selama game terlihat. Dipakai untuk tahu pemain bertahan berapa lama.
  useEffect(() => {
    if (!siap) return;
    let menit = 0;
    const jam = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      menit += .5;
      if (menit === 5) window.logFunnelNanti?.('game_lima_menit');
      if (menit === 15) { window.logFunnelNanti?.('game_lima_belas_menit'); clearInterval(jam); }
    }, 30000);
    return () => clearInterval(jam);
  }, [siap]);

  useEffect(() => {
    if (!buka) return;
    window.logFunnelNanti?.(['game_klik', alatGame({ ios: pakaiIos(), sentuh: hpSentuh() })]);
    let tundaKetik;
    const onMessage = (e) => {
      const d = pesanGame(e, { origin: window.location.origin, jendela: frame.current?.contentWindow });
      if (!d) return;
      progres.pesan(d);
      if (d.type === 'muat') setPersen(Number(d.persen) || 0);
      else if (d.type === 'ready') {
        siapRef.current = true;
        setSiap(true);
        window.logFunnel?.('visit', 'seribu_menara_main');
        window.logFunnelNanti?.('game_siap');
        const talkhis = ambilTalkhis();
        if (talkhis) kirim({ type: 'talkhis', ...talkhis });
      } else if (d.type === 'keluar') tutup();
      else if (d.type === 'ajak') jawabAjak(d);
      else if (d.type === 'layar') {
        if (d.ganti && document.fullscreenElement) tutupPenuh();
        else if (caraLayar() !== 'geser') layarPenuh(panggung.current);
        else if (d.ganti || (!sudahGeser.current && window.innerWidth > window.innerHeight && !sudahLega(layarHp()))) {
          sudahGeser.current = true;
          kirim({ type: 'jeda' });
          setGeser(true);
        }
      }
      else if (d.type === 'ketik') { clearTimeout(tundaKetik); if (d.nyala) setKetik(true); else tundaKetik = setTimeout(() => setKetik(false), 350); }  // ditunda supaya ketukan berikutnya tidak meleset
      else if (d.type === 'buka') { const to = jalurLatihan(d.path); if (to) window.navigate(to); }
      else window.logFunnelNanti?.(tahapGame(d));
    };
    window.addEventListener('message', onMessage);
    return () => { clearTimeout(tundaKetik); window.removeEventListener('message', onMessage); };
  }, [buka]);

  return (
    <div className="min-h-screen pb-24">
      <style>{GAYA}</style>
      <div className="container-x pt-6 lg:pt-12">
        <div className="lg:grid lg:grid-cols-[1.35fr_1fr] lg:gap-10 lg:items-center">
        <img src={SAMPUL_URL} alt="Talqeeh World" width="1280" height="720" className="w-full h-auto rounded-2xl"/>
        <div>
        <h1 className="mt-6 lg:mt-0 font-display text-[1.75rem] md:text-4xl font-semibold text-ink leading-tight">{t('Sepekan jadi Masisir di Kairo')}</h1>
        <p className="mt-3 text-[15px] md:text-base text-ink-muted max-w-2xl leading-relaxed">
          {t('Sekre kebobolan, padahal pintunya utuh. Siang kamu bantu warga dengan ilmu yang kamu pelajari, malam kamu cari siapa orang dalamnya, dan di akhir pekan syafawi menunggu.')}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={bukaGame} className="btn btn-gold px-6 py-3" data-sm-main>{t('Main sekarang')}</button>
          <a href="#/bank-talkhis" className="btn btn-ghost px-5 py-3">{t('Main dari talkhis')}</a>
        </div>
        <KetProgres status={progres.status}/>
        <p className="mt-1 text-[13px] text-ink-muted leading-relaxed">{t('Unduhan pertama sekitar 10 MB.')}</p>
        {uiLang() !== 'id' && <p className="mt-1 text-[13px] text-ink-muted leading-relaxed">{t('Game-nya berbahasa Indonesia, dengan soal berbahasa Arab.')}</p>}

        </div>
        </div>

        <AjakTeman kode={kode}/>

        <h2 className="mt-10 lg:mt-14 text-lg font-semibold text-ink">{t('Pelajaran di dalam game')}</h2>
        <p className="mt-1 text-sm text-ink-muted leading-relaxed max-w-2xl">{t('Mau latihan dulu? Pilih pelajarannya. Kalau mau soal dari talkhis, buka satu di Bank Talkhis, lalu tekan "Main dari talkhis ini".')}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {PELAJARAN.map(([nama, to]) => (
            <li key={to}><a href={`#${to}`} className="inline-block rounded-full px-3.5 py-2 text-sm text-ink bg-white/[0.07] hover:bg-white/[0.12] transition-colors">{nama}</a></li>
          ))}
        </ul>
      </div>
      {buka && <LayarGame frame={frame} panggung={panggung} aman={aman} pasang={progres.pasang} siap={siap} persen={persen} ketik={ketik} geser={geser} onGeser={() => { setGeser(false); kirimAman(); frame.current?.focus(); }} onUlang={() => setPersen(0)} onKeluar={tutup} onKembali={() => { if (!jedaDulu()) tutup(); }}/>}
    </div>
  );
};

addDict('ms', {
  'Talqeeh World sedang dikunci': 'Talqeeh World sedang dikunci',
  'Game-nya sedang kami siapkan lagi. Progresmu yang sudah tersimpan tidak dihapus. Sambil menunggu, main Talqeeh Boardgame dulu.': 'Permainannya sedang kami siapkan semula. Kemajuan anda yang sudah tersimpan tidak dipadam. Sementara menunggu, main Talqeeh Boardgame dahulu.',
});
addDict('en', {
  'Talqeeh World sedang dikunci': 'Talqeeh World is locked for now',
  'Game-nya sedang kami siapkan lagi. Progresmu yang sudah tersimpan tidak dihapus. Sambil menunggu, main Talqeeh Boardgame dulu.': 'We are getting the game ready again. Your saved progress has not been deleted. While you wait, play Talqeeh Boardgame.',
});
const WorldTerkunci = () => (
  <div className="container-x min-h-[70vh] pt-20 md:pt-24 pb-24" data-world-terkunci>
    <div className="mx-auto max-w-2xl text-center">
      <img src={SAMPUL_URL} alt="" width="1280" height="720" className="h-auto w-full rounded-2xl grayscale opacity-60"/>
      <h1 className="mt-7 font-display text-[1.75rem] md:text-4xl font-semibold leading-tight text-ink">{t('Talqeeh World sedang dikunci')}</h1>
      <p className="mx-auto mt-3 max-w-lg text-[15px] md:text-base leading-relaxed text-ink-muted">{t('Game-nya sedang kami siapkan lagi. Progresmu yang sudah tersimpan tidak dihapus. Sambil menunggu, main Talqeeh Boardgame dulu.')}</p>
      <a href="#/battle" className="btn btn-gold mt-6 px-6 py-3">{t('Main Talqeeh Boardgame')}</a>
    </div>
  </div>
);
const SeribuMenaraPage = () => { const [terbuka] = useState(worldTerbuka); return terbuka ? <HalamanWorld/> : <WorldTerkunci/>; };

Object.assign(window, { SeribuMenaraPage });
