/* Talqeeh: memuat halaman saat dibuka (daftar halamannya di src/halaman.jsx).
   Kalau unduhannya gagal: dicoba sekali lagi, lalu
   - internet nyala → kemungkinan besar situs baru ganti versi, jadi halaman dimuat ulang (paling banyak sekali per 10 menit)
   - internet mati  → tampil pesan dengan tombol "Coba lagi"; begitu internet nyala, dicoba sendiri. */
import React, { useEffect, useState } from 'react';
import { t } from './i18n.js';

const KUNCI_MUAT_ULANG = 'talqeeh_muat_ulang'; // sama dengan yang dipakai index.html
const JEDA_MUAT_ULANG = 10 * 60 * 1000;

const tunggu = (ms) => new Promise((ok) => setTimeout(ok, ms));

/* window.segarkanBerkas (index.html) membuang simpanan browser yang isinya HTML, bukan berkas yang diminta. */
const segarkan = () => Promise.race([window.segarkanBerkas?.() || Promise.resolve(), tunggu(4000)]);
const muatUlang = () => segarkan().finally(() => window.location.reload());

export const muatUlangSekali = () => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KUNCI_MUAT_ULANG) || 0) < JEDA_MUAT_ULANG) return false;
    sessionStorage.setItem(KUNCI_MUAT_ULANG, String(Date.now()));
  } catch { return false; }
  muatUlang();
  return true;
};

/* Satu unduhan dipakai bersama; yang gagal boleh dicoba lagi. Hasilnya { jalan(), siap() }. */
const pemuat = new WeakMap();
export const buatPemuat = (muat) => {
  if (pemuat.has(muat)) return pemuat.get(muat);
  let janji = null, siap = false;
  const p = {
    siap: () => siap,
    jalan: () => (janji ||= muat()
      .catch(async () => { await Promise.all([segarkan(), tunggu(800)]); return muat(); })
      .then((m) => { siap = true; return m; }, (e) => { janji = null; throw e; })),
  };
  pemuat.set(muat, p);
  return p;
};

/* Layar pembuka (splash di index.html) ditahan sampai halaman pertama siap, supaya tidak berkedip kosong dulu. */
let pertama = null;
export const halamanPertama = () => Promise.race([pertama || Promise.resolve(), tunggu(8000)]);

const Balok = ({ className }) => <div className={`rounded-xl animate-pulse ${className}`} style={{ background: 'rgba(var(--fg, 255,255,255),0.06)' }}/>;

const Kerangka = () => (
  <div className="container-x py-10 md:py-16 min-h-[75vh] muat-kerangka" role="status" aria-label={t('Memuat...')} data-muat>
    <Balok className="h-9 w-2/3 max-w-md"/>
    <Balok className="h-4 w-full max-w-xl mt-5"/>
    <Balok className="h-4 w-4/5 max-w-lg mt-3"/>
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mt-10">
      {[0, 1, 2, 3].map((i) => <Balok key={i} className="h-28 md:h-36"/>)}
    </div>
  </div>
);

const Gagal = ({ onUlang, sibuk }) => (
  <div className="container-x py-16 min-h-[75vh] flex flex-col items-center justify-center text-center" role="alert" data-muat-gagal>
    <h2 className="font-display text-2xl font-semibold text-ink">{t('Halaman ini belum bisa dibuka')}</h2>
    <p className="text-sm text-ink-muted leading-relaxed mt-2 max-w-sm">{t('Sambungan internetmu mungkin terputus. Cek dulu, lalu coba lagi.')}</p>
    <button onClick={onUlang} disabled={sibuk} className="btn btn-primary text-sm px-6 py-3 mt-6">{sibuk ? t('Memuat...') : t('Coba lagi')}</button>
  </div>
);

const pakaiPemuat = (p, { diam }) => {
  const [, segarkan] = useState(0);
  const [gagal, setGagal] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const coba = (olehPengguna) => {
    const janji = p.jalan();
    if (!diam && !pertama) pertama = janji.catch(() => {});
    setSibuk(true);
    return janji.then(() => segarkan((n) => n + 1), (e) => {
      console.error('Talqeeh: halaman gagal dimuat', e);
      if (diam || (!olehPengguna && muatUlangSekali())) return;
      // Sudah dicoba dan internetnya nyala: mulai dari awal supaya dapat versi terbaru.
      if (olehPengguna && navigator.onLine !== false) { muatUlang(); return; }
      setGagal(true);
    }).finally(() => setSibuk(false));
  };
  const siap = p.siap();
  useEffect(() => { if (!siap) coba(false); }, []);
  useEffect(() => {
    if (siap || !gagal) return undefined;
    const nyala = () => coba(true);
    window.addEventListener('online', nyala);
    return () => window.removeEventListener('online', nyala);
  }, [siap, gagal]);
  return { siap, gagal, sibuk, ulang: () => coba(true) };
};

/* Halaman: menampilkan kerangka sampai berkasnya siap, lalu komponen bernama itu (yang ditaruh berkasnya di window). */
export const halaman = (nama, muat) => {
  const p = buatPemuat(muat);
  const Halaman = (props) => {
    const { siap, gagal, sibuk, ulang } = pakaiPemuat(p, { diam: false });
    if (siap) return React.createElement(window[nama], props);
    return gagal ? <Gagal onUlang={ulang} sibuk={sibuk}/> : <Kerangka/>;
  };
  Halaman.displayName = `Halaman(${nama})`;
  return Halaman;
};

/* Pelengkap: jendela atau kartu yang boleh menyusul. Sebelum siap (atau kalau gagal) tidak menampilkan apa-apa. */
export const pelengkap = (nama, muat) => {
  const p = buatPemuat(muat);
  const Pelengkap = (props) => (pakaiPemuat(p, { diam: true }).siap ? React.createElement(window[nama], props) : null);
  Pelengkap.displayName = `Pelengkap(${nama})`;
  return Pelengkap;
};
