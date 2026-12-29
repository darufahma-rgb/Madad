/* Talqeeh — ajakan untuk pembeli: ambil link sendiri, bagikan ke teman, dapat komisi (api/_lib/buyer-invite.js).
   Pop-up muncul sekali per akun; sesudah itu tetap ada sebagai kartu di Beranda dan di halaman Jadi Mitra. */
import React, { useState, useEffect, useRef } from 'react';
import { usePopupTurn } from '../popup-gate.js';
import { buyerCaption, mitraUrl, waLink } from '../mitra-messages.js';
import { t, addDict, uiLang } from '../i18n.js';

addDict('ms', {
  'Ajak temanmu, kamu dapat {komisi}': 'Ajak kawan anda, anda dapat {komisi}',
  'Lewat link-mu, temanmu dapat Paket Imtihan {harga} (normal {normal}). Kamu dapat {komisi} tiap ada yang membeli.': 'Melalui pautan anda, kawan anda dapat Paket Imtihan {harga} (biasa {normal}). Anda dapat {komisi} setiap kali ada yang membeli.',
  'Kamu dapat {komisi} tiap ada teman yang membeli Paket Imtihan lewat link-mu.': 'Anda dapat {komisi} setiap kali kawan membeli Paket Imtihan melalui pautan anda.',
  'Berlaku juga untuk teman yang sudah pernah membeli. Namamu tampil di link ini.': 'Kawan yang pernah membeli juga boleh menggunakannya. Nama anda dipaparkan pada pautan ini.',
  'Ambil link saya': 'Dapatkan pautan saya',
  'Menyiapkan link…': 'Menyediakan pautan…',
  'Link-mu sudah aktif': 'Pautan anda sudah aktif',
  'Lihat komisi dan isi rekening': 'Lihat komisen dan isi akaun',
  'Link belum bisa dibuat. Coba lagi sebentar.': 'Pautan belum dapat dibuat. Cuba lagi sebentar.',
  'Rekeningmu belum diisi. Isi supaya admin bisa mengirim komisimu.': 'Akaun anda belum diisi. Isi supaya admin boleh menghantar komisen anda.',
  'Simpan rekening': 'Simpan akaun',
  'Rekening tersimpan.': 'Akaun disimpan.',
});
addDict('en', {
  'Ajak temanmu, kamu dapat {komisi}': 'Invite a friend and get {komisi}',
  'Lewat link-mu, temanmu dapat Paket Imtihan {harga} (normal {normal}). Kamu dapat {komisi} tiap ada yang membeli.': 'With your link, friends get Paket Imtihan for {harga} (normally {normal}). You get {komisi} for each purchase.',
  'Kamu dapat {komisi} tiap ada teman yang membeli Paket Imtihan lewat link-mu.': 'You get {komisi} each time a friend buys Paket Imtihan with your link.',
  'Berlaku juga untuk teman yang sudah pernah membeli. Namamu tampil di link ini.': 'Friends who have bought before can use it too. Your name is shown on this link.',
  'Ambil link saya': 'Get my link',
  'Menyiapkan link…': 'Preparing your link…',
  'Link-mu sudah aktif': 'Your link is active',
  'Lihat komisi dan isi rekening': 'See commissions and add your account',
  'Link belum bisa dibuat. Coba lagi sebentar.': 'The link could not be created. Try again shortly.',
  'Rekeningmu belum diisi. Isi supaya admin bisa mengirim komisimu.': 'You have not added a payout account yet. Add one so the admin can send your commission.',
  'Simpan rekening': 'Save account',
  'Rekening tersimpan.': 'Account saved.',
});

const SEEN_KEY = 'talqeeh_ajak_seen', HIDE_KEY = 'talqeeh_ajak_hide';
// Hanya di halaman santai: tidak memotong yang sedang belajar, latihan, atau membayar.
const CALM = /^\/(dashboard|library|kurasah|ai-partner)?\/?(\?|$)/;

// Spasi tetap: "Rp 20.000" tidak terpotong ke baris berikutnya.
const rupiah = (n) => window.formatRupiah(n).replace(/\s/g, '\u00a0');
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, v) => { try { localStorage.setItem(key, v); } catch {} };

const call = async (action, body = {}) => {
  const r = await window.authFetch(`/api/login?action=${action}`, { method: 'POST', body: JSON.stringify(body) });
  return r.json();
};

// Satu permintaan per akun per kunjungan, dipakai bersama oleh pop-up, kartu Beranda, dan halaman Jadi Mitra.
const store = { code: null, invite: null, done: false, subs: new Set() };
const emit = () => store.subs.forEach(fn => fn());
const load = async (code) => {
  if (store.code === code) return;
  store.code = code; store.invite = null; store.done = false;
  try {
    const d = await call('buyer-invite');
    if (store.code !== code) return;
    store.invite = d?.ok && d.invite?.state ? d.invite : null;
    store.done = true;
    emit();
  } catch { if (store.code === code) { store.code = null; store.done = true; emit(); } }
};

const useInvite = () => {
  const session = window.useAuth?.()?.session;
  const code = session && session.tier !== 'free' ? session.code : null;
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force(x => x + 1);
    store.subs.add(fn);
    if (code) load(code);
    return () => { store.subs.delete(fn); };
  }, [code]);
  return { code, invite: code && store.code === code ? store.invite : null };
};

const Body = ({ invite, code, showMitra = true, onGo, onActive }) => {
  const toast = window.useToast();
  const [busy, setBusy] = useState(false);
  const komisi = rupiah(invite.commission);
  const url = invite.slug ? mitraUrl(window.location.origin, invite.slug, uiLang()) : '';
  const ambil = async () => {
    if (busy) return;
    setBusy(true);
    const d = await call('buyer-invite', { start: true }).catch(() => null);
    setBusy(false);
    if (!d?.ok || !d.invite?.slug) { toast.push(t('Link belum bisa dibuat. Coba lagi sebentar.')); return; }
    if (store.code === code) { store.invite = d.invite; emit(); }
    onActive?.();
  };
  const salin = () => (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
    .then(() => toast.push(t('Tautan disalin.'))).catch(() => toast.push(t('Gagal menyalin. Salin manual ya.')));
  return (
    <>
      <p className="text-sm text-ink-muted leading-relaxed max-w-2xl">
        {invite.discount > 0
          ? t('Lewat link-mu, temanmu dapat Paket Imtihan {harga} (normal {normal}). Kamu dapat {komisi} tiap ada yang membeli.', { harga: rupiah(Math.max(0, invite.base - invite.discount)), normal: rupiah(invite.base), komisi })
          : t('Kamu dapat {komisi} tiap ada teman yang membeli Paket Imtihan lewat link-mu.', { komisi })}
      </p>
      {invite.state === 'new' ? (
        <button type="button" onClick={ambil} disabled={busy} className={`btn btn-gold w-full sm:w-auto justify-center text-sm px-6 py-3 mt-4 ${busy ? 'opacity-60 cursor-wait' : ''}`} data-ajak-ambil>
          {busy ? t('Menyiapkan link…') : t('Ambil link saya')}
        </button>
      ) : (
        <div className="mt-4 max-w-xl">
          <div className="text-xs text-emerald-300 mb-1.5" role="status">{t('Link-mu sudah aktif')}</div>
          <div className="font-mono text-sm text-ink bg-white/5 border border-white/10 rounded-xl px-4 py-3 break-all select-all" data-ajak-link>{url}</div>
          <div className="flex flex-col sm:flex-row gap-2 mt-2">
            <a href={waLink(buyerCaption({ url, discount: invite.discount, base: invite.base, lang: uiLang() }))} target="_blank" rel="noopener noreferrer" className="btn btn-gold flex-1 justify-center text-sm py-3" data-ajak-wa>{t('Bagikan ke WhatsApp')}</a>
            <button type="button" onClick={salin} className="btn btn-ghost flex-1 justify-center text-sm py-3">{t('Salin')}</button>
          </div>
          {showMitra && <button type="button" onClick={() => { onGo?.(); window.navigate('/mitra'); }} className="mt-2 py-2 text-sm text-emerald-300 hover:text-emerald-200 underline underline-offset-2">{t('Lihat komisi dan isi rekening')}</button>}
        </div>
      )}
      <p className="text-[13px] text-ink-muted leading-relaxed mt-3">{t('Berlaku juga untuk teman yang sudah pernah membeli. Namamu tampil di link ini.')}</p>
    </>
  );
};

const judul = (invite) => t('Ajak temanmu, kamu dapat {komisi}', { komisi: rupiah(invite.commission) });
const CloseButton = ({ onClick, className = 'top-3 right-3' }) => (
  <button type="button" onClick={onClick} aria-label={t('Tutup')} className={`absolute ${className} w-10 h-10 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 grid place-items-center`}><Icon name="x" className="w-4 h-4"/></button>
);

const BuyerInvite = () => {
  const { invite, code } = useInvite();
  const path = String(window.useRoute?.() || '');
  const siap = !!window.useAuth?.()?.profile?.onboarded && !window.readUpgradeOffer?.();
  // Yang sudah punya link tidak perlu pop-up; tapi setelah "Ambil link saya" ditekan, pop-up tetap terbuka menampilkan link-nya.
  const [opened, setOpened] = useState(null);
  const [closed, setClosed] = useState(null);
  const box = useRef(null);
  const wants = !!invite && siap && invite.commission > 0 && closed !== code && CALM.test(path) && (opened === code || (invite.state === 'new' && read(SEEN_KEY) !== code));
  // Selama Harga Spesial H-3, harga temannya bukan Rp145.000 lagi dan pop-up harga itu yang didahulukan; ajakan yang dibuka sendiri tetap jalan.
  const h3On = !!window.useAppSettings?.()?.flashPromo?.h3;
  const open = usePopupTurn('buyerInvite', wants && (!h3On || opened === code));
  const close = () => { write(SEEN_KEY, code); setClosed(code); };

  useEffect(() => {
    if (!open) return undefined;
    setOpened(code);
    write(SEEN_KEY, code);
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const prev = document.body.style.overflow, asal = document.activeElement;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    box.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); asal?.focus?.(); };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ajak-title" data-ajak-popup>
      <div className="absolute inset-0 bg-black/70" onClick={close}/>
      <div ref={box} tabIndex={-1} className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-white/10 p-6 outline-none" style={{ background: 'var(--bg-1, #0f1311)', paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}>
        <h2 id="ajak-title" className="font-display text-2xl font-semibold text-ink leading-tight text-balance pr-10 mb-3">{judul(invite)}</h2>
        <CloseButton onClick={close} className="top-4 right-4"/>
        <Body invite={invite} code={code} onGo={close}/>
        <button type="button" onClick={close} className="block mx-auto mt-2 px-4 py-2 text-sm text-ink-muted hover:text-ink">{invite.state === 'new' ? t('Nanti saja') : t('Tutup')}</button>
      </div>
    </div>
  );
};

// Kartu di Beranda (bisa ditutup) dan di halaman Jadi Mitra (selalu ada).
export const BuyerInviteCard = ({ className = '', fixed = false, onActive, fallback = null }) => {
  const { invite, code } = useInvite();
  if (fixed && store.done && !(invite?.commission > 0)) return fallback;   // ajakan tidak tersedia: pakai formulir biasa
  if (!invite || !(invite.commission > 0) || (!fixed && read(HIDE_KEY) === code)) return null;
  return (
    <section className={`card-glass relative p-5 ${className}`} aria-labelledby="ajak-card-title" data-ajak-card>
      <h2 id="ajak-card-title" className="text-base font-semibold text-ink pr-10 mb-1.5">{judul(invite)}</h2>
      {!fixed && <CloseButton onClick={() => { write(HIDE_KEY, code); emit(); }}/>}
      <Body invite={invite} code={code} showMitra={!fixed} onActive={onActive}/>
    </section>
  );
};

// Isi rekening komisi di dasbor mitra, selama masih kosong.
export const PayoutForm = ({ onSaved }) => {
  const toast = window.useToast();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    const d = await call('affiliate-payout-set', { payout: value }).catch(() => null);
    setBusy(false);
    if (!d?.ok) { setError(d?.error || t('Tidak bisa terhubung ke server. Cek koneksi lalu coba lagi.')); return; }
    toast.push(t('Rekening tersimpan.'));
    onSaved?.();
  };
  return (
    <form onSubmit={save} className="space-y-2" data-payout-form>
      <p>{t('Rekeningmu belum diisi. Isi supaya admin bisa mengirim komisimu.')}</p>
      <div className="flex flex-col sm:flex-row gap-2 max-w-xl">
        <input value={value} onChange={e => { setValue(e.target.value); setError(''); }} maxLength={120} aria-label={t('Rekening atau e-wallet untuk komisi')} aria-invalid={!!error} aria-describedby={error ? 'payout-error' : undefined}
          placeholder={t('DANA 0812xxxxxxx a.n. Ahmad Fauzi')} className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-ink placeholder:text-ink-soft focus:outline-none focus:border-emerald-400/50"/>
        <button type="submit" disabled={busy} className={`btn btn-primary justify-center px-5 py-3 text-sm ${busy ? 'opacity-60 cursor-wait' : ''}`}>{busy ? t('Menyimpan…') : t('Simpan rekening')}</button>
      </div>
      {error && <p id="payout-error" className="text-rose-300">{error}</p>}
    </form>
  );
};

export default BuyerInvite;
