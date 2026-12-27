import React from 'react';
/* Ajakan ikut workshop "Menuju Imtihan" di header, beranda, dan landing. Halaman lengkapnya src/pages/event-imtihan.jsx;
   dipisah supaya halaman lain tidak ikut mengunduh halaman acaranya. */
export const EVENT_PROMO = {
  name: 'Menuju Imtihan: Belajar Efektif dengan AI',
  day: 'Senin',
  date: '7 Desember 2026',
  // Ajakan (banner, menu, pop-up) berhenti sendiri saat pendaftaran ditutup: 7 Desember 2026, 14.00 waktu Kairo.
  closesAt: '2026-12-07T12:00:00Z',
};
export const eventPromoLive = () => Date.now() < Date.parse(EVENT_PROMO.closesAt);

const WorkshopBanner = () => {
  if (!eventPromoLive()) return null;
  return (
    <div className="container-x pt-4 md:pt-6">
      <a href="/event" onClick={(e) => { e.preventDefault(); navigate('/event'); }}
        className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/15 px-4 md:px-5 py-3 transition">
        <span className="min-w-0">
          <span className="block text-[11px] uppercase tracking-wider text-gold-400">Workshop · {EVENT_PROMO.day}, {EVENT_PROMO.date}</span>
          <span className="block text-sm md:text-base font-semibold text-ink leading-snug">{EVENT_PROMO.name}</span>
        </span>
        <span className="flex-shrink-0 inline-flex items-center gap-1.5 text-xs md:text-sm font-semibold text-emerald-200">
          Daftar <Icon name="arrowRight" className="w-4 h-4"/>
        </span>
      </a>
    </div>
  );
};

// Catatan: nama EventBanner sudah dipakai banner event penjualan di layout.jsx, jadi di sini memakai Workshop*.
/* Tombol "Daftar" di header saat halaman event dibuka: langsung menggulir ke kotak pendaftaran. */
const WorkshopHeaderButton = ({ className = '' }) => {
  const path = useRoute();
  if (!String(path || '').startsWith('/event') || !eventPromoLive()) return null;
  const go = () => document.getElementById('daftar')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return (
    <button onClick={go} className={`btn btn-primary whitespace-nowrap text-sm py-2 px-4 ${className}`}>
      Daftar <Icon name="arrowRight" className="w-4 h-4"/>
    </button>
  );
};

Object.assign(window, { WorkshopBanner, WorkshopHeaderButton });
