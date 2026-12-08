/* Admin → Challenge: periksa kiriman challenge story/reels, setujui (token hadiah otomatis) atau tolak dengan catatan. */
import React, { useState, useEffect } from 'react';

const adminCall = async (action, extra = {}) => {
  const r = await fetch('/api/admin-members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': sessionStorage.getItem('talqee_admin_token') || '' },
    body: JSON.stringify({ action, ...extra }),
  });
  let j = null;
  try { j = await r.json(); } catch {}
  if (!j || !j.ok) throw new Error((j && j.error) || `Gagal (status ${r.status})`);
  return j.data;
};

const AdminChallenge = () => {
  const [status, setStatus] = useState('pending');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState(null);
  const load = () => { setErr(''); adminCall('challenge-list', { status }).then(setData).catch(e => setErr(e.message)); };
  useEffect(() => { setData(null); load(); }, [status]);

  const review = async (row, approve) => {
    let reason = '';
    if (!approve) {
      reason = window.prompt('Alasan menolak (dilihat peserta):', 'Postingan tidak ditemukan atau belum tag @talqeeh.') || '';
      if (!reason) return;
    } else if (!window.confirm(`Setujui @${row.ig_username} dan beri ${Number(data?.challenge?.tokens || 25000).toLocaleString('id-ID')} token?`)) return;
    setBusyId(row.id);
    try { await adminCall('challenge-review', { id: row.id, approve, reason }); load(); }
    catch (e) { window.alert(e.message); }
    setBusyId(null);
  };

  const c = data?.counts || {};
  return (
    <div className="space-y-5" data-admin-challenge>
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Challenge story & reels</h2>
        <p className="text-sm text-ink-muted mt-1">Halaman <code>/challenge</code> · hadiah {Number(data?.challenge?.tokens || 25000).toLocaleString('id-ID')} token per akun · tag {data?.challenge?.handle || '@talqeeh'}</p>
      </div>
      <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1">
        {[['pending', 'Perlu diperiksa'], ['approved', 'Disetujui'], ['rejected', 'Ditolak']].map(([id, label]) => (
          <button key={id} onClick={() => setStatus(id)} className={`text-xs px-3 py-1.5 rounded-lg ${status === id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>
            {label}{c[id] != null ? ` (${c[id]})` : ''}
          </button>
        ))}
      </div>
      {err && <p className="text-sm text-rose-300">{err}</p>}
      {!data && !err && <p className="text-sm text-ink-muted">Memuat…</p>}
      {data && !data.ready && <p className="text-sm text-amber-300">Tabel belum ada. Jalankan <code>migrations/challenge_submissions.sql</code> di Supabase SQL Editor.</p>}
      {data?.ready && (
        <div className="grid md:grid-cols-2 gap-3">
          {data.rows.map(r => (
            <div key={r.id} className="card-glass p-4" data-challenge-row>
              <div className="flex items-baseline justify-between gap-2">
                <a href={`https://www.instagram.com/${r.ig_username}/`} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-300 underline">@{r.ig_username}</a>
                <span className="text-xs rounded-full px-2 py-0.5 border border-white/15 text-ink-muted">{r.kind === 'reels' ? 'Reels' : 'Story'}</span>
              </div>
              <div className="text-sm text-ink mt-1">{r.name || '-'} <span className="text-ink-soft">· {r.email || r.member_code}</span></div>
              {r.link && <a href={r.link} target="_blank" rel="noopener noreferrer" className="block text-xs text-emerald-300 underline break-all mt-1">{r.link}</a>}
              {r.note && <div className="text-xs text-ink-muted mt-1">Catatan: {r.note}</div>}
              <div className="text-[11px] text-ink-soft mt-1">Dikirim {new Date(r.created_at).toLocaleString('id-ID')}{r.reviewed_at ? ` · diperiksa ${new Date(r.reviewed_at).toLocaleString('id-ID')}` : ''}</div>
              {r.reject_reason && <div className="text-xs text-rose-300 mt-1">Ditolak: {r.reject_reason}</div>}
              {r.status === 'pending' && (
                <div className="flex gap-2 mt-3">
                  <button disabled={busyId === r.id} onClick={() => review(r, true)} className="btn btn-primary text-xs px-4 py-2 disabled:opacity-50">Setujui & beri token</button>
                  <button disabled={busyId === r.id} onClick={() => review(r, false)} className="btn btn-ghost text-xs px-4 py-2 disabled:opacity-50">Tolak</button>
                </div>
              )}
            </div>
          ))}
          {!data.rows.length && <p className="text-sm text-ink-muted">Tidak ada kiriman di sini.</p>}
        </div>
      )}
      <p className="text-xs text-ink-soft">Cek tiap akun di Instagram: story atau reels-nya tentang Talqeeh dan menandai @talqeeh. Story hilang dalam 24 jam, jadi periksa yang "Perlu diperiksa" setiap hari.</p>
    </div>
  );
};

window.AdminChallenge = AdminChallenge;
