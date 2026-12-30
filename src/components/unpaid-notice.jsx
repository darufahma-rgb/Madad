/* Talqeeh — pesan untuk pembeli yang pembayarannya belum selesai (api/_lib/unpaid-notice.js).
   Pop-up muncul sekali per tagihan; sesudah itu pesannya tetap ada sebagai kartu di Beranda sampai dibayar, ditutup, atau 7 hari. */
import React, { useState, useEffect, useRef } from 'react';
import { usePopupTurn } from '../popup-gate.js';
import { t, addDict } from '../i18n.js';

addDict('ms', {
  'Pembayaranmu belum selesai': 'Pembayaran anda belum selesai',
  'Halo {nama}, kamu sempat mau ambil {paket}, tapi pembayarannya belum selesai. Ada kendala waktu bayar? Kami siap bantu.': 'Hai {nama}, anda tadi mahu mengambil {paket}, tetapi pembayarannya belum selesai. Ada masalah semasa membayar? Kami sedia membantu.',
  'Halo, kamu sempat mau ambil {paket}, tapi pembayarannya belum selesai. Ada kendala waktu bayar? Kami siap bantu.': 'Hai, anda tadi mahu mengambil {paket}, tetapi pembayarannya belum selesai. Ada masalah semasa membayar? Kami sedia membantu.',
  'Tagihanmu masih bisa dibayar sampai {waktu}.': 'Bil anda masih boleh dibayar sehingga {waktu}.',
  'Tagihan yang lama sudah tidak berlaku. Tekan tombol di bawah untuk membuat yang baru.': 'Bil lama sudah tidak sah. Tekan butang di bawah untuk membuat yang baharu.',
  'Ada kendala? Chat admin': 'Ada masalah? Chat admin',
  'Sudah bayar tapi belum aktif? Chat admin, nanti kami cek.': 'Sudah bayar tetapi belum aktif? Chat admin, kami akan semak.',
  'Talkhis {maddah}': 'Talkhis {maddah}',
});
addDict('en', {
  'Pembayaranmu belum selesai': 'Your payment is not finished',
  'Halo {nama}, kamu sempat mau ambil {paket}, tapi pembayarannya belum selesai. Ada kendala waktu bayar? Kami siap bantu.': 'Hi {nama}, you started buying {paket}, but the payment was not finished. Did something go wrong? We are happy to help.',
  'Halo, kamu sempat mau ambil {paket}, tapi pembayarannya belum selesai. Ada kendala waktu bayar? Kami siap bantu.': 'Hi, you started buying {paket}, but the payment was not finished. Did something go wrong? We are happy to help.',
  'Tagihanmu masih bisa dibayar sampai {waktu}.': 'You can still pay this invoice until {waktu}.',
  'Tagihan yang lama sudah tidak berlaku. Tekan tombol di bawah untuk membuat yang baru.': 'The old invoice has expired. Press the button below to create a new one.',
  'Ada kendala? Chat admin': 'Need help? Chat admin',
  'Sudah bayar tapi belum aktif? Chat admin, nanti kami cek.': 'Already paid but not active? Chat admin and we will check.',
  'Talkhis {maddah}': '{maddah} talkhis',
});

const SEEN_KEY = 'talqeeh_unpaid_seen', HIDE_KEY = 'talqeeh_unpaid_hide';
// Tidak memotong orang yang sedang membayar, belajar, latihan, atau ikut lomba.
const QUIET = /^\/(admin|onboarding|welcome|gabung|rombongan|panitia|seminar|event|materi-imtihan|mulai|ai-partner\/|battle|game|seribu-menara|syafawi|tahriri|siap-imtihan|presentasi|kompetisi|piala)/;
const LINK_LIFE_MS = 23 * 3600e3;

const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, v) => { try { localStorage.setItem(key, v); } catch {} };

// Satu permintaan per akun per kunjungan, dipakai bersama oleh pop-up dan kartu Beranda.
const store = { code: null, notice: null, subs: new Set() };
const emit = () => store.subs.forEach(fn => fn());
const load = async (code) => {
  if (store.code === code) return;
  store.code = code; store.notice = null;
  try {
    const r = await window.authFetch('/api/login?action=unpaid-notice', { method: 'POST', body: '{}' });
    const d = await r.json();
    if (store.code !== code) return;
    if (d?.paid) { window.dispatchEvent(new Event('talqeeh:ai-status-changed')); window.refreshMemberSession?.(); }
    store.notice = d?.ok && d.notice?.id ? d.notice : null;
    emit();
  } catch { if (store.code === code) store.code = null; }
};

const useUnpaid = () => {
  const code = window.useAuth?.()?.session?.code;
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force(x => x + 1);
    // Sudah dibayar dari halaman mana pun → pesannya hilang.
    const paid = () => { store.notice = null; emit(); };
    store.subs.add(fn);
    window.addEventListener('talqeeh:checkout-paid', paid);
    if (code) load(code);
    return () => { store.subs.delete(fn); window.removeEventListener('talqeeh:checkout-paid', paid); };
  }, [code]);
  const n = code && store.code === code ? store.notice : null;
  return n && read(HIDE_KEY) !== n.id ? n : null;
};

/* Isi pesan dan tujuan tombolnya. Tagihan yang masih hidup dibuka langsung dengan harga saat dibuat; yang sudah mati, atau yang
   kalah murah dari harga khusus akun ini, dibuat ulang di halaman paketnya supaya harganya selalu yang berlaku sekarang. */
const useUnpaidView = (n) => {
  const auth = window.useAuth?.();
  const offer = window.useWelcomeOffer?.();
  const settings = window.useAppSettings?.();
  if (!n) return null;
  const paket = n.plan === 'talkhis_bank' ? t('Talkhis {maddah}', { maddah: n.talkhis?.maddah || '' }).trim() : t(window.PLAN_LABELS?.[n.plan] || 'Paket Talqeeh');
  const until = Date.parse(n.createdAt) + LINK_LIFE_MS;
  const cheaper = n.plan === 'imtihan' && offer?.price > 0 && offer.price < n.amount;
  const alive = !!n.link && until > Date.now() && !cheaper;
  const nama = String(auth?.session?.name || '').trim().split(/\s+/)[0];
  const page = n.plan === 'talkhis_bank' ? `/bank-talkhis/${n.talkhis?.slug}` : `/gabung?plan=${n.plan}`;
  const harga = alive ? window.formatRupiah(n.amount) : '';
  const pesanAdmin = `Assalamu'alaikum admin Talqeeh, saya mau ambil ${paket}${harga ? ` (${harga})` : ''} tapi pembayarannya belum selesai. Akun saya: ${auth?.session?.email || '-'}. Kendalanya: `;
  const adminWa = String(settings?.whatsapp || '').replace(/\D/g, '') || window.DEFAULT_ADMIN_WA;
  return {
    teks: nama
      ? t('Halo {nama}, kamu sempat mau ambil {paket}, tapi pembayarannya belum selesai. Ada kendala waktu bayar? Kami siap bantu.', { nama, paket })
      : t('Halo, kamu sempat mau ambil {paket}, tapi pembayarannya belum selesai. Ada kendala waktu bayar? Kami siap bantu.', { paket }),
    status: alive
      ? t('Tagihanmu masih bisa dibayar sampai {waktu}.', { waktu: window.offerEndLabel(new Date(until).toISOString()) })
      : t('Tagihan yang lama sudah tidak berlaku. Tekan tombol di bawah untuk membuat yang baru.'),
    harga,
    wa: `https://wa.me/${adminWa}?text=${encodeURIComponent(pesanAdmin)}`,
    bayar: () => {
      window.logFunnel?.('click_pay', 'unpaid_notice');
      if (alive) {
        // Disimpan supaya lunasnya terdeteksi otomatis saat pembeli kembali dari Mayar.
        window.savePendingCheckout?.({ id: n.id, link: n.link, plan: n.plan, amount: n.amount, at: Date.parse(n.createdAt), ...(n.plan === 'talkhis_bank' ? { returnTo: page } : {}) });
        window.location.href = n.link;
        return;
      }
      if (window.readPendingCheckout?.()?.id === n.id) window.savePendingCheckout?.(null);
      window.navigate(page);
    },
  };
};

const Actions = ({ v, onPay }) => (
  <div className="flex flex-col sm:flex-row gap-2">
    <button type="button" onClick={() => { onPay?.(); v.bayar(); }} className="btn btn-gold flex-1 justify-center text-sm py-3" data-unpaid-pay>{t('Lanjutkan pembayaran')}{v.harga ? ` · ${v.harga}` : ''}</button>
    <a href={v.wa} target="_blank" rel="noopener noreferrer" className="btn btn-ghost flex-1 justify-center text-sm py-3" data-unpaid-wa>{t('Ada kendala? Chat admin')}</a>
  </div>
);

const UnpaidNotice = () => {
  const n = useUnpaid();
  const v = useUnpaidView(n);
  const path = String(window.useRoute?.() || '');
  // Pengguna yang masih mengisi onboarding tidak disela.
  const siap = !!window.useAuth?.()?.profile?.onboarded && !window.readUpgradeOffer?.();
  const [closed, setClosed] = useState(null);
  const box = useRef(null);
  const turn = usePopupTurn('unpaid', !!n && siap && closed !== n.id && read(SEEN_KEY) !== n.id && !QUIET.test(path));
  const open = turn && !!v;
  const close = () => { if (n) { write(SEEN_KEY, n.id); setClosed(n.id); } };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const prev = document.body.style.overflow, asal = document.activeElement;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    box.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); asal?.focus?.(); };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="unpaid-title" data-unpaid-popup>
      <div className="absolute inset-0 bg-black/70" onClick={close}/>
      <div ref={box} tabIndex={-1} className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-white/10 p-6 outline-none" style={{ background: 'var(--bg-1, #0f1311)', paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}>
        <h2 id="unpaid-title" className="font-display text-2xl font-semibold text-ink leading-tight text-balance pr-10">{t('Pembayaranmu belum selesai')}</h2>
        <button type="button" onClick={close} aria-label={t('Tutup')} className="absolute top-4 right-4 w-10 h-10 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 grid place-items-center"><Icon name="x" className="w-5 h-5"/></button>
        <p className="text-ink leading-relaxed mt-3">{v.teks}</p>
        <p className="text-sm text-ink-muted leading-relaxed mt-2 mb-5">{v.status}</p>
        <Actions v={v} onPay={close}/>
        <p className="text-[13px] text-ink-muted text-center mt-4">{t('Sudah bayar tapi belum aktif? Chat admin, nanti kami cek.')}</p>
        <button type="button" onClick={close} className="block mx-auto mt-2 px-4 py-2 text-sm text-ink-muted hover:text-ink">{t('Nanti saja')}</button>
      </div>
    </div>
  );
};

// Kartu di Beranda: pesan yang sama, tetap ada setelah pop-up ditutup.
export const UnpaidCard = ({ className = '' }) => {
  const n = useUnpaid();
  const v = useUnpaidView(n);
  if (!v) return null;
  const hide = () => { write(HIDE_KEY, n.id); emit(); };
  return (
    <section className={`card-glass relative p-5 ${className}`} style={{ border: '1px solid rgba(201,168,106,0.45)' }} aria-labelledby="unpaid-card-title" data-unpaid-card>
      <h2 id="unpaid-card-title" className="text-base font-semibold text-ink pr-10">{t('Pembayaranmu belum selesai')}</h2>
      <button type="button" onClick={hide} aria-label={t('Tutup')} className="absolute top-3 right-3 w-10 h-10 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 grid place-items-center"><Icon name="x" className="w-4 h-4"/></button>
      <p className="text-sm text-ink-muted leading-relaxed mt-1.5 mb-4 max-w-2xl">{v.teks} {v.status}</p>
      <div className="max-w-xl"><Actions v={v}/></div>
    </section>
  );
};

export default UnpaidNotice;
