import React, { useState, useEffect } from 'react';
import { usePopupTurn } from '../popup-gate.js';
import { t } from '../i18n.js';
/* Talqeeh — pop-up "Gabung komunitas Talqeeh, dapat 5.000 token".
   Untuk akun yang sudah masuk dan belum pernah mengklaim. Dua langkah: (1) buka grup WhatsApp, (2) isi nomor WhatsApp
   (kalau belum tersimpan) lalu klaim token. Klaim dicek di server (api/_lib/community.js): satu kali per akun dan per
   nomor, batas harian. Muncul paling cepat 20 detik setelah halaman dibuka, tidak menumpuk di atas pop-up lain; kalau
   ditutup muncul lagi 3 hari kemudian (maksimal 3 kali). */

const KEY = 'talqeeh_community_prompt_v1';
const WAIT_MS = 20000, SNOOZE_MS = 3 * 86400e3, MAX_ASKS = 3;
const QUIET = ['/admin', '/event', '/seminar', '/materi-imtihan', '/mulai', '/gabung', '/seribu-menara', '/battle'];
const fmt = (n) => Number(n || 0).toLocaleString('id-ID');

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const write = (patch) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })); } catch {} };
const due = (s, now = Date.now()) => !s.done && (s.asks || 0) < MAX_ASKS && (!s.lastAt || now - s.lastAt >= SNOOZE_MS);

const MESSAGES = {
  invalid: t('Nomornya belum benar. Contoh: 0812 3456 7890'),
  number_used: t('Nomor ini sudah dipakai akun lain untuk klaim. Pakai nomor milikmu sendiri.'),
  cap: t('Kuota hadiah hari ini sudah habis. Coba lagi besok ya.'),
  rate_limited: t('Terlalu sering mencoba. Tunggu sebentar lalu coba lagi.'),
};

const WhatsappPrompt = () => {
  const auth = window.useAuth?.();
  const path = window.useRoute?.();
  const member = auth?.authStatus === 'member';
  const quiet = QUIET.some(q => String(path || '').startsWith(q));
  const [want, setWant] = useState(false);       // memenuhi syarat & belum ditutup di kunjungan ini
  const [info, setInfo] = useState(null);       // { link, tokens, hasWhatsapp }
  const [joined, setJoined] = useState(false);  // sudah menekan tombol buka grup
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reward, setReward] = useState(null);
  // Lewat pengatur pop-up (popup-gate.js): tampil hanya bila tidak ada pop-up otomatis lain di kunjungan ini.
  const open = usePopupTurn('community', want && !!info);
  // Dihitung sebagai "sudah ditawarkan" hanya saat benar-benar tampil (bukan saat kalah giliran).
  useEffect(() => { if (open) write({ asks: (read().asks || 0) + 1, lastAt: Date.now() }); }, [open]);

  useEffect(() => {
    if (!member || quiet || !due(read())) { setWant(false); return undefined; }
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (document.querySelector('[role="dialog"]')) return; // jangan menumpuk di atas pop-up lain
      try {
        const res = await window.authFetch('/api/login?action=community', { method: 'POST', body: '{}' });
        const d = await res.json();
        if (cancelled || !d.ok) return;
        if (d.claimed) { write({ done: true }); return; }
        setInfo(d); setWant(true);
      } catch {}
    }, WAIT_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [member, quiet]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setWant(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const claim = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const res = await window.authFetch('/api/login?action=community', { method: 'POST', body: JSON.stringify({ claim: true, whatsapp: value }) });
      const d = await res.json();
      if (d.ok) {
        write({ done: true }); setReward(d.status === 'already' ? 0 : d.tokens || info.tokens);
        window.loadAiStatus?.({ force: true });
        setTimeout(() => setWant(false), 2600);
      } else setError(MESSAGES[d.status] || t('Belum berhasil. Coba lagi sebentar.'));
    } catch { setError(t('Belum berhasil. Cek koneksimu lalu coba lagi.')); }
    setBusy(false);
  };

  if (!open || !info) return null;
  const tokens = fmt(info.tokens);
  const needNumber = !info.hasWhatsapp;
  const ready = joined && (!needNumber || value.replace(/\D/g, '').length >= 9);
  return (
    <div className="fixed inset-0 z-[170] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="community-title" data-community>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setWant(false)}/>
      <div className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-white/10 bg-[#0f1311] p-6 shadow-2xl">
        <button onClick={() => setWant(false)} aria-label={t("Tutup")} className="absolute top-3 right-3 w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 grid place-items-center">
          <Icon name="x" className="w-4 h-4"/>
        </button>
        {reward != null ? (
          <div className="py-6 text-center" data-community-done>
            <div className="text-3xl mb-2">🎉</div>
            <div className="font-display text-xl font-semibold text-ink">{reward ? t('+{n} token masuk', { n: fmt(reward) }) : t('Kamu sudah klaim')}</div>
            <p className="text-sm text-ink-muted mt-1">{t("Selamat datang di komunitas Talqeeh.")}</p>
          </div>
        ) : (
          <form onSubmit={claim}>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-300 mb-3">{t("+{n} token gratis", { n: tokens })}</div>
            <h2 id="community-title" className="font-display text-2xl font-semibold text-ink leading-tight">{t("Gabung komunitas Talqeeh")}</h2>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">
              {t("Tempat Masisir belajar bareng: kabar imtihan, bahas soal, workshop, dan tanya jawab langsung. Gabung, lalu klaim {n} token tambahan.", { n: tokens })}
            </p>
            <ol className="mt-4 space-y-3">
              <li className="flex gap-3 items-start">
                <span className="w-6 h-6 rounded-full bg-gold-500/20 border border-gold-500/40 text-gold-200 text-xs font-bold grid place-items-center flex-shrink-0">1</span>
                <div className="flex-1">
                  <a href={info.link} target="_blank" rel="noopener noreferrer" onClick={() => setJoined(true)} data-community-join
                    className="btn btn-gold w-full py-2.5 text-sm justify-center"><Icon name="users" className="w-4 h-4"/> {t("Gabung grup WhatsApp")}</a>
                </div>
              </li>
              <li className={`flex gap-3 items-start ${joined ? '' : 'opacity-50'}`}>
                <span className="w-6 h-6 rounded-full bg-gold-500/20 border border-gold-500/40 text-gold-200 text-xs font-bold grid place-items-center flex-shrink-0">2</span>
                <div className="flex-1">
                  {needNumber && (
                    <label className="block mb-2">
                      <span className="text-xs text-ink-muted">{t("Nomor WhatsApp yang kamu pakai di grup")}</span>
                      <input value={value} onChange={e => setValue(e.target.value)} disabled={!joined} inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0812 3456 7890" data-community-input
                        className="mt-1 w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-ink text-base focus:outline-none focus:border-emerald-400/60"/>
                    </label>
                  )}
                  <button type="submit" disabled={busy || !ready} className="btn btn-primary w-full py-2.5 text-sm justify-center disabled:opacity-50" data-community-claim>
                    {busy ? t('Memeriksa…') : t('Saya sudah gabung, klaim {n} token', { n: tokens })}
                  </button>
                </div>
              </li>
            </ol>
            {error && <div className="mt-3 text-xs text-rose-300" data-community-error>{error}</div>}
            <p className="text-[11px] text-ink-soft mt-4 leading-relaxed">
              {t("Nomor WhatsApp dipakai tim untuk mencocokkan keanggotaan grup dan mengabari hal penting, tidak dibagikan ke pihak lain. Satu hadiah per akun dan per nomor.")}
            </p>
            <button type="button" onClick={() => setWant(false)} className="mt-2 text-xs text-ink-muted hover:text-ink" data-community-later>{t("Nanti saja")}</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default WhatsappPrompt;
