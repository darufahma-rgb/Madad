/* Admin → Kepuasan & Aspirasi: rata-rata bintang, sebarannya, dan aspirasi yang ditulis pengguna (api/_lib/ratings.js). */
import React, { useState, useEffect } from 'react';

const adminCall = async (action, extra = {}) => {
  const r = await fetch('/api/admin-members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': sessionStorage.getItem('talqee_admin_token') || '' },
    body: JSON.stringify({ action, ...extra }),
  });
  const j = await r.json().catch(() => null);
  if (!j?.ok) throw new Error(j?.error || `Gagal (status ${r.status})`);
  return j.data;
};
const angka = (v) => Number(v || 0).toLocaleString('id-ID');

const AdminRatings = () => {
  const [bintang, setBintang] = useState(0);
  const [aspirasi, setAspirasi] = useState(false);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    setErr('');
    adminCall('rating-list', { bintang, aspirasi }).then(d => live && setData(d)).catch(e => live && setErr(e.message));
    return () => { live = false; };
  }, [bintang, aspirasi]);

  const r = data?.ringkas;
  return (
    <div className="space-y-5" data-admin-ratings>
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Kepuasan & aspirasi</h2>
        <p className="text-sm text-ink-muted mt-1">Jawaban atas pertanyaan "Seberapa puas kamu pakai Talqeeh?". Kalau seseorang mengisi lebih dari sekali, yang dihitung jawaban terbarunya.</p>
      </div>
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      {!data && !err && <p className="text-sm text-ink-muted">Memuat…</p>}
      {data && !data.ready && <p className="text-sm text-amber-300">Tabel belum ada. Jalankan <code>migrations/user_ratings.sql</code> di Supabase SQL Editor.</p>}
      {data?.ready && <>
        <div className="card-glass p-5 grid sm:grid-cols-[auto_1fr] gap-x-10 gap-y-5 items-center">
          <div>
            <div className="font-display text-5xl font-semibold text-ink tabular-nums">{r.rata == null ? '-' : r.rata.toLocaleString('id-ID', { minimumFractionDigits: 1 })}<span className="text-xl text-ink-muted"> dari 5</span></div>
            <p className="text-sm text-ink-muted mt-1">{angka(r.orang)} orang mengisi{r.puas == null ? '' : `, ${Math.round(r.puas * 100)}% memberi 4 atau 5`}</p>
          </div>
          <div className="space-y-1">
            {[5, 4, 3, 2, 1].map(n => (
              <button key={n} type="button" onClick={() => setBintang(b => (b === n ? 0 : n))} aria-pressed={bintang === n}
                className={`w-full flex items-center gap-3 rounded-lg px-2 py-1 text-sm text-ink hover:bg-white/5 ${bintang === n ? 'bg-white/10' : ''}`}>
                <span className="w-16 text-left">{n} bintang</span>
                <span className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden"><span className="block h-full" style={{ width: `${r.orang ? (r.sebaran[n] / r.orang) * 100 : 0}%`, background: '#d9a93a' }}/></span>
                <span className="w-10 text-right tabular-nums">{angka(r.sebaran[n])}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink">
          <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={aspirasi} onChange={e => setAspirasi(e.target.checked)} className="accent-emerald-500"/> Hanya yang menulis aspirasi</label>
          {bintang > 0 && <button type="button" onClick={() => setBintang(0)} className="text-emerald-300 underline">Tampilkan semua bintang</button>}
        </div>
        <ul className="space-y-2">
          {data.list.map(x => (
            <li key={x.id} className="card-glass p-4" data-rating-row>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-sm text-ink"><b>{x.name || 'Tanpa nama'}</b> <span className="text-ink-muted">{x.email}</span></span>
                <span className="text-sm text-ink-muted"><b className="text-ink">{x.rating} bintang</b>, {new Date(x.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              {x.aspirasi && <p className="mt-2 text-ink whitespace-pre-wrap break-words">{x.aspirasi}</p>}
            </li>
          ))}
        </ul>
        {!data.list.length && <p className="text-sm text-ink-muted">Belum ada jawaban di sini.</p>}
        {data.list.length === 200 && <p className="text-sm text-ink-muted">Menampilkan 200 jawaban terbaru.</p>}
      </>}
    </div>
  );
};

window.AdminRatings = AdminRatings;
