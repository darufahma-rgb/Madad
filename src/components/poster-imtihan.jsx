/* Talqeeh — pop-up poster "بالتوفيق والنجاح" untuk yang menempuh imtihan Termin 1, sekali per akun di tiap perangkat, sampai masa
   hadiahnya berakhir (src/hadiah-murajaah.js). Tombolnya ke Muraja'ah; tokennya diberikan server setelah hafalannya ditandai. */
import React, { useEffect, useRef, useState } from 'react';
import { usePopupTurn } from '../popup-gate.js';
import { t, addDict } from '../i18n.js';
import { HADIAH_MURAJAAH, hadiahBerlaku } from '../hadiah-murajaah.js';
import { QUIET, useJendela } from './h3-offer.jsx';

addDict('ms', {
  "Coba Muraja'ah, dapat {n} token gratis": "Cuba Muraja'ah, dapat {n} token percuma",
  'Baca dan tandai {n} hafalan, tokennya langsung masuk. Berlaku sampai 18 Januari.': 'Baca dan tandakan {n} hafalan, token terus masuk. Sah hingga 18 Januari.',
  "Mulai muraja'ah": "Mula muraja'ah",
  'Poster: semoga sukses imtihan Termin 1 Universitas Al-Azhar, Kairo': 'Poster: semoga berjaya imtihan Penggal 1 Universiti Al-Azhar, Kaherah',
});
addDict('en', {
  "Coba Muraja'ah, dapat {n} token gratis": "Try Muraja'ah, get {n} free tokens",
  'Baca dan tandai {n} hafalan, tokennya langsung masuk. Berlaku sampai 18 Januari.': 'Read and mark {n} items and the tokens are added right away. Until 18 January.',
  "Mulai muraja'ah": 'Start review',
  'Poster: semoga sukses imtihan Termin 1 Universitas Al-Azhar, Kairo': 'Poster: good luck in the Term 1 exams at Al-Azhar University, Cairo',
});

const kunci = (code) => `talqeeh_poster_imtihan_t1_${code}`;
const sudahLihat = (code) => { try { return localStorage.getItem(kunci(code)) === '1'; } catch { return false; } };

const PosterImtihan = () => {
  const { session, profile } = window.useAuth();
  const ai = window.useAiStatus();
  const path = String(window.useRoute() || '');
  const [tutup, setTutup] = useState(false);
  const [tampil, setTampil] = useState(false);
  const box = useRef(null);
  const code = session?.code;
  const sudahDapat = (ai.tokens?.news || []).some(n => n.id === HADIAH_MURAJAAH.ref);
  const wants = !!code && !!profile?.onboarded && !tutup && (tampil || (hadiahBerlaku() && !sudahLihat(code) && !sudahDapat))
    && !window.readUpgradeOffer?.() && !QUIET.test(path) && !path.startsWith('/murajaah');
  const open = usePopupTurn('posterImtihan', wants) && !ai.loading;
  const close = () => setTutup(true);

  // Dicatat begitu tampil, jadi memuat ulang halaman tidak memunculkannya lagi.
  useEffect(() => {
    if (!open) return;
    setTampil(true);
    try { localStorage.setItem(kunci(code), '1'); } catch {}
    window.logFunnel?.('visit', 'poster_imtihan_tampil');
  }, [open]);
  useJendela(open, close, box);

  if (!open) return null;
  const n = HADIAH_MURAJAAH.tokens.toLocaleString('id-ID');
  const mulai = () => { window.logFunnel?.('visit', 'poster_imtihan_murajaah'); close(); window.navigate('/murajaah'); };
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="poster-imtihan-judul" data-poster-imtihan>
      <div className="absolute inset-0 bg-black/75" onClick={close}/>
      {/* Lebarnya mengikuti tinggi layar supaya posternya selalu utuh bersama tombolnya. */}
      <div ref={box} tabIndex={-1} className="relative max-h-[96dvh] overflow-y-auto rounded-[22px] outline-none" style={{ width: 'min(100%, 26rem, max(17rem, calc((96dvh - 218px) * 0.75)))', background: 'var(--bg-1, #0f1311)' }}>
        <button type="button" onClick={close} aria-label={t('Tutup')} className="absolute z-10 top-2 right-2 w-10 h-10 rounded-full grid place-items-center hover:brightness-125" style={{ background: 'rgba(0,0,0,0.45)', color: '#fff' }}><Icon name="x" className="w-5 h-5"/></button>
        <img src="/assets/semangat-imtihan.webp" width="960" height="1280" alt={t('Poster: semoga sukses imtihan Termin 1 Universitas Al-Azhar, Kairo')} className="block w-full h-auto" style={{ background: '#1aa7d4' }}/>
        <div className="px-4 pt-3.5 pb-2 text-center">
          <h2 id="poster-imtihan-judul" className="font-semibold text-ink text-base leading-snug text-balance">{t("Coba Muraja'ah, dapat {n} token gratis", { n })}</h2>
          <p className="text-[13px] text-ink-muted leading-snug mt-1">{t('Baca dan tandai {n} hafalan, tokennya langsung masuk. Berlaku sampai 18 Januari.', { n: HADIAH_MURAJAAH.minimal })}</p>
          <button type="button" onClick={mulai} className="btn btn-primary w-full justify-center text-base py-3 mt-3" data-poster-imtihan-mulai>{t("Mulai muraja'ah")}</button>
          <button type="button" onClick={close} className="px-4 py-2 text-sm text-ink-muted hover:text-ink">{t('Nanti saja')}</button>
        </div>
      </div>
    </div>
  );
};

export default PosterImtihan;
