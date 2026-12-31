/* Pengumuman grup WhatsApp untuk akun yang terdaftar di Piala Talqeeh. Server (api/_lib/piala-grup.js) hanya mengirim link-nya ke
   peserta, jadi akun lain tidak melihat apa pun. Pop-up muncul sekali; kartunya tetap ada di Beranda sampai peserta masuk grup,
   dan selalu ada di halaman Piala. Kalau admin mengganti link-nya, pengumumannya muncul lagi. */
import React, { useEffect, useRef, useState } from 'react';
import { usePopupTurn } from './popup-gate.js';
import { t, addDict } from './i18n.js';
import { QUIET, useJendela } from './components/h3-offer.jsx';

addDict('ms', {
  'Masuk grup peserta Piala Talqeeh': 'Sertai kumpulan peserta Piala Talqeeh',
  'Kamu sudah terdaftar. Info jadwal, maddah yang dibuka, dan pengumuman juara dikirim di grup WhatsApp ini.': 'Anda sudah berdaftar. Maklumat jadual, maddah yang dibuka, dan pengumuman juara dihantar dalam kumpulan WhatsApp ini.',
  'Masuk grup WhatsApp': 'Sertai kumpulan WhatsApp', 'Aku sudah masuk': 'Saya sudah masuk', 'Foto grup Piala Talqeeh': 'Gambar kumpulan Piala Talqeeh',
});
addDict('en', {
  'Masuk grup peserta Piala Talqeeh': 'Join the Talqeeh Cup participants group',
  'Kamu sudah terdaftar. Info jadwal, maddah yang dibuka, dan pengumuman juara dikirim di grup WhatsApp ini.': 'You are registered. The schedule, newly opened subjects, and the winners are announced in this WhatsApp group.',
  'Masuk grup WhatsApp': 'Join the WhatsApp group', 'Aku sudah masuk': 'I have joined', 'Foto grup Piala Talqeeh': 'Talqeeh Cup group photo',
});

const FOTO = '/assets/piala/foto-grup.webp';
const baca = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, tulis = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const kunciMasuk = (code) => `talqeeh_grup_piala_${code}`, kunciLihat = (code) => `talqeeh_grup_piala_lihat_${code}`;

// Satu permintaan per akun per kunjungan, dipakai bersama pop-up dan kartunya.
const toko = { code: null, link: null, subs: new Set() }, kabari = () => toko.subs.forEach(f => f());
const muat = async (code) => {
  toko.code = code;
  try {
    const d = await (await window.authFetch('/api/login?action=piala-grup', { method: 'POST', body: '{}' })).json();
    if (toko.code === code) { toko.link = d?.ok ? d.link || null : null; kabari(); }
  } catch { if (toko.code === code) toko.code = null; }
};
// Dipanggil sesudah mendaftar, supaya link-nya langsung muncul.
export const segarkanGrup = () => { if (toko.code) muat(toko.code); };

const useGrup = () => {
  const code = window.useAuth?.()?.session?.code || null, [, ulang] = useState(0);
  useEffect(() => {
    const f = () => ulang(n => n + 1); toko.subs.add(f);
    if (code && toko.code !== code) { toko.link = null; muat(code); }
    return () => { toko.subs.delete(f); };
  }, [code]);
  const link = code && toko.code === code ? toko.link : null;
  return { code, link, masuk: !!link && baca(kunciMasuk(code)) === link, tandai: () => { tulis(kunciMasuk(code), link); kabari(); } };
};

const Tombol = ({ g, dari, onMasuk, className = '' }) => (
  <a href={g.link} target="_blank" rel="noopener noreferrer" className={`btn btn-primary justify-center px-6 py-3.5 text-base ${className}`} data-grup-piala-masuk
    onClick={() => { window.logFunnel?.('arena', `piala_grup_${dari}`); g.tandai(); onMasuk?.(); }}>{t('Masuk grup WhatsApp')}</a>
);

/* `tetap`: di halaman Piala, kartunya tidak hilang sesudah peserta masuk grup. `krem`: halaman Piala lama, yang warnanya selalu terang. */
export const KartuGrup = ({ tetap, krem, className = '' }) => {
  const g = useGrup();
  if (!g.link || (g.masuk && !tetap)) return null;
  return (
    <section className={`flex flex-col gap-4 rounded-2xl p-5 text-left md:flex-row md:items-center md:gap-6 ${krem ? 'piala-gelap bg-[#0a2e22] text-[#ffffff]' : 'bg-emerald-400/10 text-ink'} ${className}`} data-grup-piala>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <img src={FOTO} alt="" width="480" height="480" loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl md:h-24 md:w-24"/>
        <div className="min-w-0"><h2 className="font-display text-lg font-semibold leading-tight md:text-xl">{t('Masuk grup peserta Piala Talqeeh')}</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed opacity-80">{t('Kamu sudah terdaftar. Info jadwal, maddah yang dibuka, dan pengumuman juara dikirim di grup WhatsApp ini.')}</p></div>
      </div>
      <div className="flex shrink-0 flex-col gap-1"><Tombol g={g} dari={krem ? 'kompetisi' : tetap ? 'halaman' : 'beranda'}/>
        {!tetap && <button type="button" onClick={g.tandai} className="px-4 py-2 text-sm text-ink-muted hover:text-ink" data-grup-piala-sudah>{t('Aku sudah masuk')}</button>}</div>
    </section>
  );
};

const PopupGrup = () => {
  const g = useGrup(), { profile } = window.useAuth(), path = String(window.useRoute() || ''), box = useRef(null);
  const [tutup, setTutup] = useState(false), [tampil, setTampil] = useState(false);
  const mau = !!g.link && !!profile?.onboarded && !tutup && (tampil || (!g.masuk && baca(kunciLihat(g.code)) !== g.link)) && !window.readUpgradeOffer?.() && !QUIET.test(path) && !/^\/(piala|kompetisi)/.test(path);
  const buka = usePopupTurn('pialaGrup', mau), selesai = () => setTutup(true);
  useEffect(() => { if (buka) { setTampil(true); tulis(kunciLihat(g.code), g.link); } }, [buka]);
  useJendela(buka, selesai, box);
  if (!buka) return null;
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="grup-piala-judul" data-grup-piala-popup>
      <div className="absolute inset-0 bg-black/75" onClick={selesai}/>
      <div ref={box} tabIndex={-1} className="relative max-h-[94dvh] w-full max-w-sm overflow-y-auto rounded-[22px] p-6 text-center outline-none" style={{ background: 'var(--bg-1, #0f1311)', outline: 'none', borderRadius: 22 }}>
        <img src={FOTO} alt={t('Foto grup Piala Talqeeh')} width="480" height="480" className="mx-auto h-auto w-full max-w-[220px] rounded-2xl"/>
        <h2 id="grup-piala-judul" className="mt-5 font-display text-xl font-semibold leading-tight text-ink text-balance">{t('Masuk grup peserta Piala Talqeeh')}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{t('Kamu sudah terdaftar. Info jadwal, maddah yang dibuka, dan pengumuman juara dikirim di grup WhatsApp ini.')}</p>
        <Tombol g={g} dari="popup" onMasuk={selesai} className="mt-5 w-full"/>
        <button type="button" onClick={selesai} className="mt-1 px-4 py-2.5 text-sm text-ink-muted hover:text-ink">{t('Nanti saja')}</button>
      </div>
    </div>
  );
};
export default PopupGrup;
