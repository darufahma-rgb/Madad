/* Challenge upload story/reels Talqeeh (/challenge): posting di Instagram dengan tag @talqeeh, kirim buktinya di sini,
   admin memeriksa, lalu token hadiah masuk ke akun. Server: api/_lib/challenge.js. */
import React, { useState, useEffect } from 'react';

const call = async (action, body) => {
  try {
    const r = await window.authFetch(`/api/login?action=${action}`, { method: 'POST', body: JSON.stringify(body || {}) });
    return (await r.json().catch(() => null)) || { ok: false };
  } catch { return { ok: false, error: 'Tidak bisa terhubung. Cek koneksimu.' }; }
};

const IDEAS = [
  ['Tunjukkan cara belajarmu', 'Rekam layar saat membuat ringkasan, talkhis, atau kuis dari diktatmu sendiri.'],
  ['Sebelum dan sesudah', 'Muqarrar tebal → talkhis rapi atau peta konsep dalam beberapa menit.'],
  ['Ceritakan manfaatnya', 'Satu fitur Talqeeh yang paling membantumu menjelang imtihan, dan kenapa.'],
];

const STATUS = {
  pending: ['Sedang diperiksa admin', 'border-amber-400/40 bg-amber-500/10 text-amber-100', 'Biasanya selesai dalam 1×24 jam. Jangan hapus story atau reels-mu sebelum disetujui.'],
  approved: ['Disetujui', 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100', 'Token hadiah sudah masuk ke akunmu. Terima kasih sudah ikut challenge!'],
  rejected: ['Belum bisa disetujui', 'border-rose-400/40 bg-rose-500/10 text-rose-100', 'Perbaiki sesuai catatan admin, lalu kirim lagi.'],
};

const ChallengePage = () => {
  const { authStatus, session } = window.useAuth();
  const signedIn = authStatus === 'member' || !!session;
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ ig_username: '', kind: 'story', link: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = async () => setData(await call('challenge-me'));
  useEffect(() => { if (signedIn) load(); }, [signedIn]);

  const login = () => {
    try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/challenge', at: Date.now() })); } catch {}
    window.dispatchEvent(new CustomEvent('talqeeh:open-login', { detail: { keepPlan: false } }));
  };
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const d = await call('challenge-submit', form);
    setBusy(false);
    if (!d?.ok) { setErr(d?.error || 'Gagal mengirim.'); return; }
    load();
  };

  const ch = data?.challenge || { tokens: 25000, handle: '@talqeeh' };
  const tokens = Number(ch.tokens || 25000).toLocaleString('id-ID');
  const sub = data?.submission;
  const canSubmit = signedIn && data?.ready && (!sub || sub.status === 'rejected') && ch.open !== false;
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="container-x py-10 md:py-14" data-challenge>
      <div className="max-w-3xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Challenge Talqeeh</div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">
          Upload story atau reels, dapat <span className="text-emerald-300">{tokens} token</span>
        </h1>
        <p className="text-ink-muted mt-3 max-w-2xl">Ceritakan cara kamu belajar pakai Talqeeh di Instagram. Setelah diperiksa admin, {tokens} token langsung masuk ke akunmu.</p>

        <div className="grid md:grid-cols-3 gap-3 mt-8">
          {[
            ['1', 'Posting', `Upload story atau reels tentang Talqeeh, lalu tag ${ch.handle}.`],
            ['2', 'Kirim bukti', 'Isi username Instagram dan link postinganmu di halaman ini.'],
            ['3', 'Dapat token', `Admin memeriksa, lalu ${tokens} token masuk ke akunmu.`],
          ].map(([n, t, d]) => (
            <div key={n} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-200 font-bold flex items-center justify-center mb-2">{n}</div>
              <div className="font-semibold text-ink">{t}</div>
              <div className="text-sm text-ink-muted mt-1 leading-relaxed">{d}</div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 mt-6">
          <div className="font-semibold text-ink mb-2">Ide konten</div>
          <ul className="space-y-2">
            {IDEAS.map(([t, d]) => <li key={t} className="text-sm text-ink-muted"><b className="text-ink">{t}.</b> {d}</li>)}
          </ul>
        </div>

        <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-5 mt-4 text-sm text-ink-muted leading-relaxed">
          <div className="font-semibold text-ink mb-1.5">Syarat</div>
          <ul className="list-disc pl-5 space-y-1">
            <li>Tag <b className="text-ink">{ch.handle}</b> di story atau reels-mu, dan akun Instagram-mu tidak dikunci (supaya admin bisa melihatnya).</li>
            <li>Story: jangan dihapus sebelum disetujui. Reels: tetap tayang minimal 7 hari.</li>
            <li>Satu hadiah per akun Talqeeh, dan satu akun Instagram hanya untuk satu akun Talqeeh.</li>
            <li>Konten harus tentang Talqeeh dan sopan. Admin berhak menolak kiriman yang tidak sesuai.</li>
          </ul>
        </div>

        <div className="mt-8" id="kirim">
          {!signedIn && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-ink mb-4">Masuk dulu supaya tokennya masuk ke akunmu.</p>
              <button onClick={login} className="btn btn-primary px-6 py-3 text-sm">Masuk dengan Google</button>
            </div>
          )}
          {signedIn && !data && <p className="text-ink-muted">Memuat…</p>}
          {signedIn && data && !data.ok && <p className="text-rose-300">Gagal memuat. Muat ulang halaman ini.</p>}
          {signedIn && data?.ok && !data.ready && <p className="text-amber-300">Challenge belum dibuka. Coba lagi nanti.</p>}

          {sub && STATUS[sub.status] && (
            <div className={`rounded-2xl border p-5 mb-4 ${STATUS[sub.status][1]}`} data-challenge-status={sub.status}>
              <div className="font-semibold">{STATUS[sub.status][0]}</div>
              <div className="text-sm opacity-90 mt-1">{STATUS[sub.status][2]}</div>
              {sub.status === 'rejected' && sub.reject_reason && <div className="text-sm mt-2"><b>Catatan admin:</b> {sub.reject_reason}</div>}
              <div className="text-xs opacity-75 mt-2">@{sub.ig_username} · {sub.kind === 'reels' ? 'Reels' : 'Story'}{sub.link ? ` · ${sub.link}` : ''}</div>
            </div>
          )}

          {canSubmit && (
            <form onSubmit={submit} className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.05] p-5 space-y-4" data-challenge-form>
              <div className="font-semibold text-ink">Kirim bukti postinganmu</div>
              <div className="grid sm:grid-cols-2 gap-3">
                {[['story', 'Story'], ['reels', 'Reels']].map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setForm(f => ({ ...f, kind: id }))} aria-pressed={form.kind === id}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold ${form.kind === id ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>{label}</button>
                ))}
              </div>
              <label className="block">
                <span className="text-sm text-ink">Username Instagram</span>
                <input value={form.ig_username} onChange={set('ig_username')} placeholder="@usernamekamu" required data-challenge-ig
                  className="mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/50"/>
              </label>
              <label className="block">
                <span className="text-sm text-ink">Link {form.kind === 'reels' ? 'reels (wajib)' : 'story (opsional)'}</span>
                <input value={form.link} onChange={set('link')} placeholder={form.kind === 'reels' ? 'https://www.instagram.com/reel/…' : 'https://www.instagram.com/stories/…'} data-challenge-link
                  className="mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/50"/>
                <span className="text-[11px] text-ink-soft">Di Instagram: buka postinganmu → ⋯ / bagikan → Salin tautan.</span>
              </label>
              <label className="block">
                <span className="text-sm text-ink">Catatan untuk admin (opsional)</span>
                <input value={form.note} onChange={set('note')} placeholder="Mis. jam posting story" maxLength={300}
                  className="mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/50"/>
              </label>
              {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
              <button disabled={busy} className="btn btn-primary px-6 py-3 text-sm disabled:opacity-60" data-challenge-submit>{busy ? 'Mengirim…' : `Kirim dan klaim ${tokens} token`}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { ChallengePage });
