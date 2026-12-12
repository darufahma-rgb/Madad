/* Pop-up testimoni untuk peserta workshop "Menuju Imtihan" (api/login?action=event-testimoni-status / event-testimoni).
   Muncul sekali untuk peserta yang hadir (atau lunas dan tidak ditandai "tidak jadi") dan belum mengisi. "Nanti saja" menunda
   sehari. Mengisi → bonus token sekali (server yang memberi, tidak bisa dobel). */
import React, { useState, useEffect } from 'react';
import { usePopupTurn } from '../popup-gate.js';
import { createPortal } from 'react-dom';

const SNOOZE_KEY = 'talqeeh_testi_snooze_v1';
const snoozed = () => { try { return Number(localStorage.getItem(SNOOZE_KEY) || 0) > Date.now(); } catch { return false; } };
const snooze = (ms) => { try { localStorage.setItem(SNOOZE_KEY, String(Date.now() + ms)); } catch {} };

const call = async (action, body) => {
  try {
    const r = await window.authFetch(`/api/login?action=${action}`, { method: 'POST', body: JSON.stringify(body || {}) });
    return (await r.json().catch(() => null)) || { ok: false };
  } catch { return { ok: false, error: 'Tidak bisa terhubung. Cek koneksimu.' }; }
};

const STAR_HINT = ['', 'Kurang', 'Cukup', 'Baik', 'Bagus sekali', 'Luar biasa'];

const EventTestimonialPopup = () => {
  const [state, setState] = useState(null);   // { show, name, bonus }
  const [want, setWant] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [pub, setPub] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  // Lewat pengatur pop-up (popup-gate.js): satu pop-up otomatis per kunjungan.
  const open = usePopupTurn('testimonial', want && !!state);

  useEffect(() => {
    if (snoozed()) return undefined;
    let live = true;
    // Ditunda sebentar supaya tidak bertabrakan dengan pop-up lain saat halaman baru terbuka.
    const t = setTimeout(async () => {
      const d = await call('event-testimoni-status');
      if (live && d?.ok && d.show) { setState(d); setWant(true); }
    }, 5000);
    return () => { live = false; clearTimeout(t); };
  }, []);

  if (!open || !state) return null;
  const close = () => { if (!done) snooze(24 * 3600 * 1000); setWant(false); };
  const bonus = Number(state.bonus || 8000).toLocaleString('id-ID');
  const submit = async () => {
    setErr('');
    if (!rating) { setErr('Pilih bintang dulu, ya.'); return; }
    if (text.trim().length < 20) { setErr('Tulis minimal 20 huruf, ya.'); return; }
    setBusy(true);
    const d = await call('event-testimoni', { rating, text, public: pub });
    setBusy(false);
    if (!d?.ok) { setErr(d?.error || 'Gagal mengirim. Coba lagi.'); return; }
    setDone(d);
    window.refreshAiStatus?.();
  };

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-3 sm:p-6" style={{ background: 'rgba(0,0,0,0.62)' }} onClick={close} data-testi-popup>
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#121513] shadow-2xl p-5 sm:p-7 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Testimoni workshop">
        {done ? (
          <div className="text-center py-2" data-testi-done>
            <div className="text-4xl mb-2" aria-hidden="true">🎉</div>
            <h2 className="font-display text-2xl font-semibold text-ink">Jazakallah khairan!</h2>
            <p className="text-ink-muted mt-2">
              {done.bonus > 0 ? <>Bonus <b className="text-emerald-300">{done.bonus.toLocaleString('id-ID')} token</b> sudah masuk ke akunmu.</>
                : done.already ? 'Bonus token untuk testimoni ini sudah pernah kamu terima.'
                : done.note || 'Testimonimu sudah tersimpan.'}
            </p>
            <button onClick={() => setWant(false)} className="btn btn-primary px-6 py-2.5 text-sm mt-5">Tutup</button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-gold-400 mb-1">Workshop Menuju Imtihan</div>
                <h2 className="font-display text-2xl font-semibold text-ink leading-tight">Bagaimana workshop kemarin{state.name ? `, ${String(state.name).split(' ')[0]}` : ''}?</h2>
              </div>
              <button onClick={close} aria-label="Tutup" className="w-9 h-9 rounded-lg text-ink-soft hover:bg-white/5 flex-shrink-0">✕</button>
            </div>
            <p className="text-sm text-ink-muted mt-2">Tulis testimoni singkat dan dapatkan <b className="text-emerald-300">bonus {bonus} token</b> untuk belajar di Talqeeh.</p>

            <div className="mt-5" role="radiogroup" aria-label="Nilai workshop">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} bintang`} data-testi-star={n}
                    onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
                    className="text-4xl leading-none transition-transform hover:scale-110" style={{ color: (hover || rating) >= n ? '#e8c46a' : 'rgba(255,255,255,0.18)' }}>★</button>
                ))}
                <span className="text-sm text-ink-muted ms-2">{STAR_HINT[hover || rating] || ''}</span>
              </div>
            </div>

            <label className="block mt-4">
              <span className="text-sm text-ink">Apa yang paling bermanfaat buatmu?</span>
              <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 1200))} rows={4} data-testi-text
                placeholder="Contoh: Saya jadi tahu cara pakai AI untuk menguji diri, bukan cuma minta jawaban. Sesi praktiknya paling membantu…"
                className="mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-sm text-ink outline-none focus:border-emerald-500/50 resize-y"/>
              <span className="text-[11px] text-ink-soft">{text.trim().length < 20 ? `Minimal 20 huruf (${text.trim().length}/20)` : `${text.length}/1200`}</span>
            </label>

            <label className="flex items-start gap-2.5 mt-3 text-sm text-ink-muted cursor-pointer">
              <input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} className="mt-1 accent-emerald-500"/>
              <span>Boleh ditampilkan di website dan promosi Talqeeh beserta namaku.</span>
            </label>

            {err && <p className="text-sm text-rose-300 mt-3" role="alert">{err}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <button onClick={submit} disabled={busy} className="btn btn-primary px-6 py-2.5 text-sm disabled:opacity-60" data-testi-submit>
                {busy ? 'Mengirim…' : `Kirim & dapat ${bonus} token`}
              </button>
              <button onClick={close} className="text-sm text-ink-soft hover:text-ink">Nanti saja</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
};

Object.assign(window, { EventTestimonialPopup });
