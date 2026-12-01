import React, { useState, useEffect } from 'react';
/* Talqeeh — pop-up meminta nomor WhatsApp.
   Untuk akun yang sudah masuk dan belum punya nomor. Nomor dipakai untuk kabar penting (kelas, workshop, pembayaran)
   dan bantuan dari tim; tidak dibagikan. Muncul paling cepat 20 detik setelah halaman dibuka, tidak menumpuk di atas
   pop-up lain, dan kalau ditutup baru muncul lagi 3 hari kemudian (maksimal 3 kali, lalu berhenti).
   Penyimpanan di server: action `whatsapp` di api/login.js. Nomor tidak dikirim balik ke browser. */

const KEY = 'talqeeh_wa_prompt_v1';
const WAIT_MS = 20000, SNOOZE_MS = 3 * 86400e3, MAX_ASKS = 3;
const QUIET = ['/admin', '/event', '/seminar', '/materi-imtihan', '/mulai', '/gabung'];

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const write = (patch) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })); } catch {} };

export const dueWhatsappPrompt = (state, now = Date.now()) =>
  !state.done && (state.asks || 0) < MAX_ASKS && (!state.lastAt || now - state.lastAt >= SNOOZE_MS);

const WhatsappPrompt = () => {
  const auth = window.useAuth?.();
  const path = window.useRoute?.();
  const member = auth?.authStatus === 'member';
  const quiet = QUIET.some(q => String(path || '').startsWith(q));
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!member || quiet || !dueWhatsappPrompt(read())) { setOpen(false); return undefined; }
    let cancelled = false;
    const timer = setTimeout(async () => {
      // Tunggu pop-up lain (pengumuman token, undangan workshop) selesai dulu.
      if (document.querySelector('[role="dialog"]')) return;
      try {
        const res = await window.authFetch('/api/login?action=whatsapp', { method: 'POST', body: '{}' });
        const d = await res.json();
        if (cancelled || !d.ok) return;
        if (d.has) { write({ done: true }); return; }
        if (!document.querySelector('[role="dialog"]')) { write({ asks: (read().asks || 0) + 1, lastAt: Date.now() }); setOpen(true); }
      } catch {}
    }, WAIT_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [member, quiet]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const res = await window.authFetch('/api/login?action=whatsapp', { method: 'POST', body: JSON.stringify({ whatsapp: value }) });
      const d = await res.json();
      if (d.ok) { write({ done: true }); setSaved(true); setTimeout(() => setOpen(false), 1600); }
      else setError(d.status === 'invalid' ? 'Nomornya belum benar. Contoh: 0812 3456 7890' : 'Belum berhasil menyimpan. Coba lagi sebentar.');
    } catch { setError('Belum berhasil menyimpan. Cek koneksimu lalu coba lagi.'); }
    setBusy(false);
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[170] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="wa-prompt-title" data-wa-prompt>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)}/>
      <div className="relative w-full sm:max-w-md rounded-t-[24px] sm:rounded-[24px] border border-white/10 bg-[#0f1311] p-6 shadow-2xl">
        <button onClick={() => setOpen(false)} aria-label="Tutup" className="absolute top-3 right-3 w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-white/5 grid place-items-center">
          <Icon name="x" className="w-4 h-4"/>
        </button>
        {saved ? (
          <div className="py-6 text-center" data-wa-saved>
            <div className="text-3xl mb-2">✅</div>
            <div className="font-display text-xl font-semibold text-ink">Nomormu tersimpan</div>
            <p className="text-sm text-ink-muted mt-1">Terima kasih. Kami akan kabari seperlunya saja.</p>
          </div>
        ) : (
          <form onSubmit={save}>
            <div className="text-xs uppercase tracking-[0.16em] text-gold-300 mb-2">Satu hal kecil</div>
            <h2 id="wa-prompt-title" className="font-display text-2xl font-semibold text-ink leading-tight">Boleh minta nomor WhatsApp-mu?</h2>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">
              Supaya kamu tidak ketinggalan kabar penting: jadwal kelas dan workshop, status pembayaran, dan kalau ada yang perlu dibantu langsung oleh tim. Tidak dipakai untuk spam dan tidak dibagikan ke pihak lain.
            </p>
            <label className="block mt-4">
              <span className="text-xs text-ink-muted">Nomor WhatsApp aktif</span>
              <input value={value} onChange={e => setValue(e.target.value)} inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0812 3456 7890" data-wa-input
                className="mt-1 w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-ink text-base focus:outline-none focus:border-emerald-400/60"/>
            </label>
            {error && <div className="mt-2 text-xs text-rose-300" data-wa-error>{error}</div>}
            <div className="mt-4 flex gap-2.5">
              <button type="submit" disabled={busy || value.replace(/\D/g, '').length < 9} className="btn btn-primary flex-1 py-3 text-sm disabled:opacity-50" data-wa-save>{busy ? 'Menyimpan…' : 'Simpan nomor'}</button>
              <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost px-5 py-3 text-sm" data-wa-later>Nanti</button>
            </div>
            <p className="text-[11px] text-ink-soft mt-3">Pakai kode negara bila bukan nomor Indonesia, misalnya +20 untuk Mesir.</p>
          </form>
        )}
      </div>
    </div>
  );
};

export default WhatsappPrompt;
