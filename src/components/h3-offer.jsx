/* Talqeeh — pop-up Harga Spesial H-3 untuk semua akun, termasuk yang sudah pernah membeli (api/_lib/offer.js H3_OFFER).
   Muncul sekali tiap hari promo (H-3, H-2, H-1) di tiap perangkat; sesudah itu tinggal bar hitung mundur di atas. Tombolnya langsung membuat tagihan. */
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { usePopupTurn } from '../popup-gate.js';
import { t, addDict } from '../i18n.js';

addDict('ms', {
  'Ambil promo {harga}': 'Ambil promo {harga}',
  'Coba gratis dulu': 'Cuba percuma dahulu',
  'Pernah membeli? Tetap boleh ambil, tokennya ditambahkan ke saldomu.': 'Pernah membeli? Masih boleh ambil, tokennya ditambah ke baki anda.',
  'Paket Imtihan jadi {harga}': 'Paket Imtihan jadi {harga}',
  'Kamu yang sudah pernah membeli juga boleh ambil. {n} token langsung ditambahkan ke saldomu.': 'Anda yang pernah membeli juga boleh ambil. {n} token terus ditambah ke baki anda.',
  'Library semua maddah selamanya, plus {n} token AI untuk talkhis, kuis, dan latihan.': 'Library semua maddah selama-lamanya, serta {n} token AI untuk talkhis, kuiz dan latihan.',
  'Bulan depan diisi ulang jadi {n} token.': 'Bulan depan diisi semula menjadi {n} token.',
  'Harga ini berakhir dalam': 'Harga ini tamat dalam',
  'sampai {waktu} · satu kali per akun': 'hingga {waktu} · sekali bagi setiap akaun',
  'Bayar {harga} sekarang': 'Bayar {harga} sekarang',
  'Ambil {n} token · {harga}': 'Ambil {n} token · {harga}',
});
addDict('en', {
  'Ambil promo {harga}': 'Get the {harga} deal',
  'Coba gratis dulu': 'Try it free first',
  'Pernah membeli? Tetap boleh ambil, tokennya ditambahkan ke saldomu.': 'Bought before? You can still take it; the tokens are added to your balance.',
  'Paket Imtihan jadi {harga}': 'Paket Imtihan is now {harga}',
  'Kamu yang sudah pernah membeli juga boleh ambil. {n} token langsung ditambahkan ke saldomu.': 'Past buyers can take it too. {n} tokens are added straight to your balance.',
  'Library semua maddah selamanya, plus {n} token AI untuk talkhis, kuis, dan latihan.': 'The full Library forever, plus {n} AI tokens for talkhis, quizzes, and practice.',
  'Bulan depan diisi ulang jadi {n} token.': 'Topped up to {n} tokens next month.',
  'Harga ini berakhir dalam': 'This price ends in',
  'sampai {waktu} · satu kali per akun': 'until {waktu} · once per account',
  'Bayar {harga} sekarang': 'Pay {harga} now',
  'Ambil {n} token · {harga}': 'Get {n} tokens · {harga}',
});

// Tidak memotong orang yang sedang membayar, belajar, latihan, atau ikut lomba.
export const QUIET = /^\/(admin|onboarding|welcome|gabung|rombongan|panitia|seminar|event|materi-imtihan|mulai|ai-partner\/|battle|game|seribu-menara|syafawi|tahriri|siap-imtihan|presentasi|kompetisi|piala)/;
// Poster per hari (docs/poster-grup), nama harinya dari server (h3Name). Angkanya tercetak di gambar, jadi hanya dipakai selama
// harga dan tokennya masih sama; selain itu, atau gambarnya gagal dimuat, tampil judul teks.
const POSTER = { 'Spesial H-3': '/assets/promo-h3.webp', 'Spesial H-2': '/assets/promo-h2-siang.webp', 'Spesial H-1': '/assets/promo-h1-malam.webp' };
const LANGIT = { 'Spesial H-2': '#0b3566', 'Spesial H-1': '#070b1f' };   // warna di atas gambar, menyambung ke langit posternya
export const posterH3 = (h3) => (h3?.price === 135000 && Number(h3.tokens) === 80000 && Number(h3.plus?.tokens) === 100000 && POSTER[h3.name]) || null;
// endsAt dari akun dan dari /api/config beda penulisan (.000Z), jadi disamakan dulu. Penanda "sudah dilihat" per hari promo: nama harinya ikut di kunci, jadi besok pop-upnya muncul lagi dengan poster baru.
export const h3SeenKey = (h3) => `talqeeh_offer_seen_${new Date(h3.endsAt).toISOString()}_${h3.name}`;
const rupiah = (n) => window.formatRupiah(n).replace(/\s/g, '\u00a0');
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

/* Pilihan 100rb token. Akun undangan mitra membayar harga mitranya kalau lebih murah, sama dengan yang ditagih server;
   tombolnya baru tampil setelah harganya pasti. */
const PlusButton = ({ h3, onTake }) => {
  const [harga, setHarga] = useState(null);
  useEffect(() => {
    let alive = true;
    Promise.resolve(window.tagAffiliateRef?.()).catch(() => null).then(a => {
      if (alive) setHarga(Math.min(h3.plus.price, a?.discount > 0 ? h3.normal - a.discount : Infinity));
    });
    return () => { alive = false; };
  }, []);
  return (
    <button type="button" onClick={onTake} disabled={!harga} className={`btn btn-ghost w-full justify-center text-base py-3 mt-2.5 ${harga ? '' : 'opacity-0'}`} data-h3-plus>
      {t('Ambil {n} token · {harga}', { n: Number(h3.plus.tokens).toLocaleString('id-ID'), harga: rupiah(harga || h3.plus.price) })}
    </button>
  );
};

// Poster hari ini dan hitung mundurnya, dipakai pop-up akun dan pop-up pengunjung.
const PosterPromo = ({ h3, poster, onGagal }) => (
  <>
    <h2 id="h3-title" className="sr-only">{h3.name}. {t('Paket Imtihan jadi {harga}', { harga: rupiah(h3.price) })}</h2>
    <img src={poster} alt="" width="1080" height="1150" onError={onGagal} className="block h-auto max-w-none -mt-6 -mx-6 w-[calc(100%+3rem)] pt-8 object-cover object-top" style={{ background: LANGIT[h3.name] || '#1a0f2e', maxHeight: 'calc(92dvh - 200px)' }} data-h3-poster/>
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 mt-4">
      <span className="text-sm text-ink-muted">{t('Harga ini berakhir dalam')}</span>
      <span className="text-lg text-gold-100" role="timer"><CampaignCountdown compact endsAt={h3.endsAt}/></span>
    </div>
  </>
);

// Selama jendela terbuka: halaman di belakangnya tidak bergulir, Esc menutup, fokus kembali ke asalnya.
export const useJendela = (open, close, box) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const prev = document.body.style.overflow, asal = document.activeElement;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    box.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); asal?.focus?.(); };
  }, [open]);
};

/* Pengunjung halaman depan yang belum masuk (dipasang di pages/landing.jsx). Tidak langsung menyodorkan harga: menunggu 10 detik atau
   satu layar bergulir, dan tidak menimpa jendela lain atau orang yang sedang mengetik. Penandanya sama dengan pop-up akun, jadi
   sesudah masuk tidak ditawari lagi di hari yang sama. Pengunjung dari link mitra punya harga sendiri. */
const TUNGGU_MS = 10000;
// Jendela masuk dan menu tidak semuanya memakai aria-modal, jadi dilihat juga apakah tengah layar tertutup lapisan fixed.
const adaJendela = () => {
  if (document.querySelector('[aria-modal="true"]')) return true;
  for (let el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2); el; el = el.parentElement) if (getComputedStyle(el).position === 'fixed') return true;
  return false;
};
export const H3GuestOffer = () => {
  const { session } = window.useAuth();
  const h3 = window.useFlashPromo();
  const [siap, setSiap] = useState(false);
  const [closed, setClosed] = useState(false);
  const box = useRef(null);
  const poster = h3?.h3 ? posterH3(h3) : null;
  const key = poster ? h3SeenKey(h3) : '';
  const wants = !!poster && !session && !closed && !window.readAffiliateRef?.() && read(key) !== '1';
  const open = wants && siap;
  const close = () => { try { localStorage.setItem(key, '1'); } catch {} setClosed(true); };
  useEffect(() => {
    if (!wants || siap) return undefined;
    const mulai = Date.now();
    const jam = setInterval(() => {
      if (Date.now() - mulai < TUNGGU_MS && window.scrollY < window.innerHeight) return;
      if (document.hidden || adaJendela() || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
      setSiap(true);
    }, 500);
    return () => clearInterval(jam);
  }, [wants, siap]);
  useJendela(open, close, box);
  if (!open) return null;
  const ambil = () => { window.logFunnel?.('click_pay', 'h3_guest'); close(); window.navigate(window.DIRECT_PAY_PATH); };
  // Sama dengan tombol "Coba 1 menit" di hero: masuk dengan Google, lalu kembali ke /mulai.
  const coba = () => {
    window.logFunnel?.('starter', 'h3_guest'); close();
    try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/mulai', at: Date.now() })); } catch {}
    window.navigate('/mulai');
  };
  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="h3-title" data-h3-guest>
      <div className="absolute inset-0 bg-black/70" onClick={close}/>
      <div ref={box} tabIndex={-1} className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-gold-500/30 p-6 outline-none" style={{ background: 'var(--bg-1, #0f1311)', paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
        <button type="button" onClick={close} aria-label={t('Tutup')} className="absolute z-10 top-0.5 right-1 w-10 h-10 rounded-xl grid place-items-center text-white hover:bg-white/15"><Icon name="x" className="w-5 h-5"/></button>
        <PosterPromo h3={h3} poster={poster} onGagal={() => setClosed(true)}/>
        <button type="button" onClick={ambil} className="btn btn-gold w-full justify-center text-base py-3.5 mt-3" data-h3-guest-pay>{t('Ambil promo {harga}', { harga: rupiah(h3.price) })}</button>
        <button type="button" onClick={coba} className="btn btn-ghost w-full justify-center text-base py-3 mt-2.5" data-h3-guest-try>{t('Coba gratis dulu')}</button>
        <button type="button" onClick={close} className="block mx-auto mt-2 px-4 py-2 text-sm text-ink-muted hover:text-ink">{t('Nanti saja')}</button>
      </div>
    </div>, document.body);
};

const H3Offer = () => {
  const { session, profile, canUpgrade } = window.useAuth();
  const offer = window.useWelcomeOffer();
  const ai = window.useAiStatus();
  const path = String(window.useRoute() || '');
  const [closed, setClosed] = useState('');
  const [gagal, setGagal] = useState(false);
  const box = useRef(null);
  const h3 = offer?.h3 ? offer : null;
  // Kunci yang sama dipakai tawaran setelah onboarding, jadi yang baru melihat harga ini di sana tidak ditawari dua kali di hari yang sama.
  const key = h3 ? h3SeenKey(h3) : '';
  // Akun tanpa batas AI tidak butuh token.
  const wants = !!h3 && !!session?.code && !!profile?.onboarded && !ai.unlimited && closed !== key && read(key) !== '1'
    && !window.readUpgradeOffer?.() && !QUIET.test(path);
  // Status AI bisa lambat di HP: giliran diminta dulu supaya tidak didahului pop-up lain, tampilnya menunggu statusnya.
  const open = usePopupTurn('h3', wants) && !ai.loading;
  const close = () => { try { localStorage.setItem(key, '1'); } catch {} setClosed(key); };

  useEffect(() => { if (open) window.logFunnel?.('paywall', 'h3_offer'); }, [open]);
  useJendela(open, close, box);

  if (!open) return null;
  const n = Number(h3.tokens).toLocaleString('id-ID');
  const poster = gagal ? null : posterH3(h3);
  const bayar = (sumber, tujuan) => () => { window.logFunnel?.('click_pay', sumber); close(); window.navigate(tujuan); };
  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="h3-title" data-h3-popup>
      <div className="absolute inset-0 bg-black/70" onClick={close}/>
      <div ref={box} tabIndex={-1} className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-gold-500/30 p-6 outline-none" style={{ background: 'var(--bg-1, #0f1311)', paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
        <button type="button" onClick={close} aria-label={t('Tutup')} className={`absolute z-10 w-10 h-10 rounded-xl grid place-items-center ${poster ? 'top-0.5 right-1 text-white hover:bg-white/15' : 'top-4 right-4 text-ink-muted hover:text-ink hover:bg-white/5'}`}><Icon name="x" className="w-5 h-5"/></button>
        {poster ? <>
          <PosterPromo h3={h3} poster={poster} onGagal={() => setGagal(true)}/>
          {!canUpgrade && <p className="text-sm text-ink leading-relaxed mt-1.5">{t('Pernah membeli? Tetap boleh ambil, tokennya ditambahkan ke saldomu.')}</p>}
        </> : <>
          <p className="text-sm font-semibold text-gold-200 pr-10">{h3.name}</p>
          <h2 id="h3-title" className="font-display text-[28px] font-semibold text-ink leading-tight text-balance mt-1 pr-8">{t('Paket Imtihan jadi {harga}', { harga: rupiah(h3.price) })} <s className="text-lg font-normal text-ink-muted whitespace-nowrap">{rupiah(h3.normal)}</s></h2>
          <p className="text-ink leading-relaxed mt-3">
            {canUpgrade
              ? t('Library semua maddah selamanya, plus {n} token AI untuk talkhis, kuis, dan latihan.', { n })
              : t('Kamu yang sudah pernah membeli juga boleh ambil. {n} token langsung ditambahkan ke saldomu.', { n })}
            {Number(h3.refill) > 0 && <> {t('Bulan depan diisi ulang jadi {n} token.', { n: Number(h3.refill).toLocaleString('id-ID') })}</>}
          </p>
          <div className="mt-5 rounded-2xl bg-gold-500/10 px-4 py-3.5">
            <div className="text-[13px] text-ink-muted">{t('Harga ini berakhir dalam')}</div>
            <div className="text-2xl text-gold-100 mt-0.5" role="timer"><CampaignCountdown compact endsAt={h3.endsAt}/></div>
            <div className="text-[13px] text-ink-muted mt-1">{t('sampai {waktu} · satu kali per akun', { waktu: window.offerEndLabel(h3.endsAt) })}</div>
          </div>
        </>}
        <button type="button" onClick={bayar('h3_popup', window.DIRECT_PAY_PATH)} className={`btn btn-gold w-full justify-center text-base py-3.5 ${poster ? 'mt-3' : 'mt-5'}`} data-h3-pay>{t('Bayar {harga} sekarang', { harga: rupiah(h3.price) })}</button>
        {h3.plus && <PlusButton h3={h3} onTake={bayar('h3_popup_plus', window.DIRECT_PAY_PLUS_PATH)}/>}
        <PurchaseNote className="text-center mt-3"/>
        <button type="button" onClick={close} className="block mx-auto mt-1 px-4 py-2 text-sm text-ink-muted hover:text-ink">{t('Nanti saja')}</button>
      </div>
    </div>
  );
};

export default H3Offer;
