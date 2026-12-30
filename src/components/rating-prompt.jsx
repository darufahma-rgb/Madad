/* Talqeeh — rating kepuasan (bintang 1-5) dan kotak aspirasi untuk semua pengguna (api/_lib/ratings.js).
   Muncul sendiri sekali untuk yang belum mengisi; kalau ditutup, muncul lagi seminggu kemudian (maksimal 3 kali).
   Bisa juga dibuka kapan saja dari menu "Beri rating & aspirasi" lewat openRating(). */
import React, { useState, useEffect, useRef } from 'react';
import { usePopupTurn } from '../popup-gate.js';
import { t, addDict } from '../i18n.js';

addDict('ms', {
  'Masukan': 'Maklum balas',
  'Beri rating & aspirasi': 'Beri penilaian & cadangan',
  'Seberapa puas kamu pakai Talqeeh?': 'Sejauh mana anda berpuas hati menggunakan Talqeeh?',
  'Sangat tidak puas': 'Sangat tidak puas hati', 'Kurang puas': 'Kurang puas hati', 'Cukup puas': 'Agak puas hati', 'Puas': 'Puas hati', 'Sangat puas': 'Sangat puas hati',
  'Pilih bintangnya': 'Pilih bintang', '{n} bintang': '{n} bintang',
  'Sampaikan aspirasimu (boleh dikosongkan)': 'Sampaikan cadangan anda (boleh dikosongkan)',
  'Fitur yang kamu harapkan, hal yang menyulitkan, atau saran apa pun…': 'Ciri yang anda harapkan, perkara yang menyukarkan, atau apa-apa cadangan…',
  'Pilih bintang 1 sampai 5 dulu, ya.': 'Sila pilih 1 hingga 5 bintang dahulu.',
  'Kirim': 'Hantar', 'Mengirim…': 'Menghantar…', 'Nanti saja': 'Nanti sahaja', 'Tutup': 'Tutup',
  'Terima kasih, masukanmu sudah kami terima.': 'Terima kasih, maklum balas anda telah kami terima.',
  'Tim Talqeeh membaca setiap aspirasi yang masuk.': 'Pasukan Talqeeh membaca setiap cadangan yang diterima.',
  'Tidak bisa terhubung. Cek koneksimu lalu coba lagi.': 'Tidak dapat disambung. Semak sambungan anda dan cuba lagi.',
});
addDict('en', {
  'Masukan': 'Feedback',
  'Beri rating & aspirasi': 'Rate & share ideas',
  'Seberapa puas kamu pakai Talqeeh?': 'How satisfied are you with Talqeeh?',
  'Sangat tidak puas': 'Very dissatisfied', 'Kurang puas': 'Dissatisfied', 'Cukup puas': 'Fairly satisfied', 'Puas': 'Satisfied', 'Sangat puas': 'Very satisfied',
  'Pilih bintangnya': 'Choose a star', '{n} bintang': '{n} stars',
  'Sampaikan aspirasimu (boleh dikosongkan)': 'Share your ideas (optional)',
  'Fitur yang kamu harapkan, hal yang menyulitkan, atau saran apa pun…': 'Features you would like, anything that is difficult, or any suggestion…',
  'Pilih bintang 1 sampai 5 dulu, ya.': 'Please choose 1 to 5 stars first.',
  'Kirim': 'Send', 'Mengirim…': 'Sending…', 'Nanti saja': 'Maybe later', 'Tutup': 'Close',
  'Terima kasih, masukanmu sudah kami terima.': 'Thank you, we have received your feedback.',
  'Tim Talqeeh membaca setiap aspirasi yang masuk.': 'The Talqeeh team reads every idea we receive.',
  'Tidak bisa terhubung. Cek koneksimu lalu coba lagi.': 'Could not connect. Check your connection and try again.',
});

const KEY = 'talqeeh_rating_v1', EVENT = 'talqeeh:open-rating';
const WAIT_MS = 8000, SNOOZE_MS = 7 * 86400e3, MAX_ASKS = 3, MAX_TEXT = 1500;
// Tidak memotong orang yang sedang belajar, latihan, membayar, atau ikut lomba.
const QUIET = /^\/(admin|onboarding|welcome|gabung|rombongan|panitia|seminar|event|materi-imtihan|mulai|ai-partner\/|battle|game|seribu-menara|syafawi|tahriri|siap-imtihan|presentasi|kompetisi|piala)/;
const HINT = ['Pilih bintangnya', 'Sangat tidak puas', 'Kurang puas', 'Cukup puas', 'Puas', 'Sangat puas'];

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const write = (patch) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })); } catch {} };
// Catatan per akun: dua orang yang memakai HP yang sama tetap ditanya masing-masing.
const due = (code, now = Date.now()) => { const s = read()[code] || {}; return !s.done && (s.asks || 0) < MAX_ASKS && (!s.lastAt || now - s.lastAt >= SNOOZE_MS); };
const mark = (code, patch) => write({ [code]: { ...(read()[code] || {}), ...patch } });

const call = async (action, body) => {
  try {
    const r = await window.authFetch(`/api/login?action=${action}`, { method: 'POST', body: JSON.stringify(body || {}) });
    return (await r.json().catch(() => null)) || { ok: false };
  } catch { return { ok: false }; }
};

export const openRating = () => window.dispatchEvent(new Event(EVENT));

const RatingPrompt = () => {
  const auth = window.useAuth?.();
  const path = window.useRoute?.();
  const code = auth?.session?.code;
  const quiet = QUIET.test(String(path || ''));
  const [want, setWant] = useState(false);       // muncul sendiri
  const [manual, setManual] = useState(false);   // dibuka dari menu
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const box = useRef(null);
  const turn = usePopupTurn('rating', want && !quiet);
  const open = manual || turn;

  useEffect(() => {
    if (!code || quiet || !due(code)) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      const d = await call('rating-status');
      if (!live || !d.ok) return;
      if (d.done) mark(code, { done: true }); else if (d.show) setWant(true);
    }, WAIT_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [code, quiet]);

  // Dihitung sudah ditanya hanya saat benar-benar tampil.
  useEffect(() => { if (turn && code) mark(code, { asks: (read()[code]?.asks || 0) + 1, lastAt: Date.now() }); }, [turn]);

  useEffect(() => {
    const buka = () => { setRating(0); setText(''); setErr(''); setSent(false); setManual(true); };
    window.addEventListener(EVENT, buka);
    return () => window.removeEventListener(EVENT, buka);
  }, []);

  const close = () => { setWant(false); setManual(false); };
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const prev = document.body.style.overflow, asal = document.activeElement;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    box.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); asal?.focus?.(); };
  }, [open]);

  if (!open || !code) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!rating) { setErr(t('Pilih bintang 1 sampai 5 dulu, ya.')); return; }
    setBusy(true); setErr('');
    const d = await call('rating-submit', { rating, aspirasi: text });
    setBusy(false);
    if (!d.ok) { setErr(d.error || t('Tidak bisa terhubung. Cek koneksimu lalu coba lagi.')); return; }
    mark(code, { done: true }); setSent(true);
  };
  const nyala = hover || rating;

  return (
    <div className="fixed inset-0 z-[170] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="rating-title" data-rating>
      <div className="absolute inset-0 bg-black/70" onClick={close}/>
      <div ref={box} tabIndex={-1} className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-white/10 p-6 outline-none" style={{ background: 'var(--bg-1, #0f1311)', paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}>
        {sent ? (
          <div className="py-4 text-center" data-rating-done>
            <h2 id="rating-title" className="font-display text-2xl font-semibold text-ink leading-tight text-balance">{t('Terima kasih, masukanmu sudah kami terima.')}</h2>
            <p className="text-ink-muted mt-2">{t('Tim Talqeeh membaca setiap aspirasi yang masuk.')}</p>
            <button type="button" onClick={close} className="btn btn-primary mt-5 px-6 py-3">{t('Tutup')}</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h2 id="rating-title" className="font-display text-2xl font-semibold text-ink leading-tight text-balance pr-10">{t('Seberapa puas kamu pakai Talqeeh?')}</h2>
            <button type="button" onClick={close} aria-label={t('Tutup')} className="absolute top-4 right-4 w-10 h-10 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 grid place-items-center"><Icon name="x" className="w-5 h-5"/></button>
            <fieldset className="mt-5" onMouseLeave={() => setHover(0)}>
              <legend className="sr-only">{t('Seberapa puas kamu pakai Talqeeh?')}</legend>
              <div className="flex justify-between max-w-[300px] mx-auto">
                {[1, 2, 3, 4, 5].map(n => (
                  <label key={n} onMouseEnter={() => setHover(n)} className="cursor-pointer rounded-lg p-1.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-400" data-rating-star={n}>
                    <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); setErr(''); }} aria-label={`${t('{n} bintang', { n })}: ${t(HINT[n])}`} className="sr-only"/>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="w-11 h-11" style={{ fill: nyala >= n ? '#d9a93a' : 'rgba(var(--fg, 255,255,255),0.16)' }}><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>
                  </label>
                ))}
              </div>
              <p className="text-center mt-1 h-6 font-medium text-ink" aria-hidden="true">{t(HINT[nyala])}</p>
            </fieldset>
            <label className="block mt-4">
              <span className="text-ink font-medium">{t('Sampaikan aspirasimu (boleh dikosongkan)')}</span>
              <textarea value={text} onChange={e => setText(e.target.value)} maxLength={MAX_TEXT} rows={4} data-rating-text
                placeholder={t('Fitur yang kamu harapkan, hal yang menyulitkan, atau saran apa pun…')}
                className="mt-2 w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-base text-ink outline-none focus:border-emerald-400/60 resize-y"/>
            </label>
            {err && <p className="mt-3 text-sm text-rose-300" role="alert">{err}</p>}
            <div className="flex items-center gap-3 mt-4">
              <button type="submit" disabled={busy} className="btn btn-primary flex-1 justify-center py-3 disabled:opacity-60" data-rating-submit>{busy ? t('Mengirim…') : t('Kirim')}</button>
              <button type="button" onClick={close} className="px-3 py-3 text-ink-muted hover:text-ink">{t('Nanti saja')}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default RatingPrompt;
