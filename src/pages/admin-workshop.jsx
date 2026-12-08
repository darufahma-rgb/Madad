import React, { useState, useEffect, useCallback } from 'react';
/* Talqeeh — Admin: Peserta Workshop "Menuju Imtihan" (halaman /event).
   Lihat pendaftar, tandai lunas pembayaran Pound Mesir, batalkan, dan unduh daftar hadir.
   Server: action event-list & event-set-status di api/admin-members.js (api/_lib/workshop.js). */

const workshopAdminCall = async (action, extra = {}) => {
  const r = await fetch('/api/admin-members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': sessionStorage.getItem('talqee_admin_token') || '' },
    body: JSON.stringify({ action, ...extra }),
  });
  if (r.status === 401) { sessionStorage.removeItem('talqee_admin_token'); window.location.reload(); throw new Error('Sesi admin habis'); }
  let j = null;
  try { j = await r.json(); } catch {}
  if (!j || !j.ok) throw new Error((j && j.error) || `Gagal (status ${r.status})`);
  return j.data;
};

const WS_STATUS = {
  paid:      ['Lunas', 'border-emerald-400/40 text-emerald-200 bg-emerald-500/10'],
  pending:   ['Belum bayar', 'border-amber-400/40 text-amber-200 bg-amber-500/10'],
  cancelled: ['Batal', 'border-white/15 text-ink-muted bg-white/4'],
};
const wsMoney = (r) => (r.currency === 'EGP' ? `${r.amount} LE` : `Rp${Number(r.amount).toLocaleString('id-ID')}`);
const wsTime = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-');
const wsWaLink = (n) => `https://wa.me/${String(n || '').replace(/\D/g, '')}`;
const WS_VIA = { webhook: 'Mayar', status_check: 'Mayar', admin: 'Admin', gratis: 'Kursi gratis' };

const wsCsv = (rows) => {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['No', 'Nama', 'WhatsApp', 'Email', 'Kode member', 'Mata uang', 'Nominal', 'Status', 'Lunas lewat', 'Daftar', 'Lunas', 'Hadir'];
  const body = rows.map((r, i) => [i + 1, r.name, r.whatsapp, r.email, r.member_code || '', r.currency, r.amount, (WS_STATUS[r.status] || [r.status])[0], WS_VIA[r.paid_via] || '', r.created_at, r.paid_at || '', r.attended_at ? 'ya' : '']);
  return [head, ...body].map(line => line.map(esc).join(',')).join('\n');
};

// Testimoni peserta (pop-up setelah acara). Yang dicentang "boleh ditampilkan" bisa dipakai untuk promosi.
const WorkshopTestimonials = () => {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { workshopAdminCall('event-testimonials').then(setData).catch(e => setErr(e.message)); }, []);
  if (err) return <p className="text-sm text-rose-300">{err}</p>;
  if (!data) return <p className="text-sm text-ink-muted">Memuat testimoni…</p>;
  if (!data.ready) return <p className="text-sm text-amber-300">Kolom testimoni belum ada. Jalankan <code>migrations/event_testimonial.sql</code> di Supabase SQL Editor.</p>;
  const rows = data.rows || [];
  const avg = rows.length ? (rows.reduce((t, r) => t + (r.testimonial_rating || 0), 0) / rows.length).toFixed(1) : '-';
  const copyAll = () => navigator.clipboard?.writeText(rows.filter(r => r.testimonial_public).map(r => `"${r.testimonial}" — ${r.name} (${'★'.repeat(r.testimonial_rating || 0)})`).join('\n\n'));
  return (
    <div data-ws-testi>
      <div className="flex flex-wrap items-center gap-3 mb-3 text-sm text-ink-muted">
        <span><b className="text-ink">{rows.length}</b> testimoni · rata-rata <b className="text-gold-300">{avg} ★</b> · {rows.filter(r => r.testimonial_public).length} boleh ditampilkan</span>
        {rows.some(r => r.testimonial_public) && <button onClick={copyAll} className="btn btn-ghost text-xs px-3 py-1.5">Salin yang boleh ditampilkan</button>}
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {rows.map(r => (
          <div key={r.id} className="card-glass p-4">
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-semibold text-ink">{r.name}</div>
              <div className="text-gold-300 text-sm" aria-label={`${r.testimonial_rating} bintang`}>{'★'.repeat(r.testimonial_rating || 0)}<span className="text-white/20">{'★'.repeat(5 - (r.testimonial_rating || 0))}</span></div>
            </div>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed whitespace-pre-line">{r.testimonial}</p>
            <div className="text-[11px] text-ink-soft mt-2">{new Date(r.testimonial_at).toLocaleString('id-ID')} · {r.testimonial_public ? <span className="text-emerald-300">boleh ditampilkan</span> : 'hanya untuk internal'}</div>
          </div>
        ))}
        {!rows.length && <p className="text-sm text-ink-muted">Belum ada testimoni.</p>}
      </div>
    </div>
  );
};

const AdminWorkshop = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('list');   // list | checkin
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    try { setData(await workshopAdminCall('event-list')); setError(''); }
    catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (row, status, free = false) => {
    const ask = free ? `Jadikan ${row.name} KURSI GRATIS? Tercatat lunas tanpa pemasukan.` : status === 'paid' ? `Tandai ${row.name} LUNAS (${wsMoney(row)})?` : status === 'cancelled' ? `Batalkan pendaftaran ${row.name}? Kursinya dilepas.` : `Kembalikan ${row.name} ke "belum bayar"?`;
    if (!window.confirm(ask)) return;
    setBusyId(row.id);
    try {
      const saved = await workshopAdminCall('event-set-status', { id: row.id, status, free });
      setData(d => ({ ...d, rows: d.rows.map(r => (r.id === saved.id ? saved : r)) }));
      toast.push('Tersimpan');
      load();
    } catch (e) { toast.push(e.message); }
    setBusyId(null);
  };

  const attend = async (row, attended) => {
    setBusyId(row.id);
    try {
      const saved = await workshopAdminCall('event-attend', { id: row.id, attended });
      setData(d => ({ ...d, rows: d.rows.map(r => (r.id === row.id ? { ...r, attended_at: saved.attended_at } : r)) }));
    } catch (e) { toast.push(e.message); }
    setBusyId(null);
  };

  const download = () => {
    const blob = new Blob([`﻿${wsCsv(shown)}`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'peserta-workshop-menuju-imtihan.csv'; a.click();
    URL.revokeObjectURL(a.href);
  };

  if (error) return <div className="card-glass p-6 text-sm text-rose-400">{error}</div>;
  if (!data) return <div className="card-glass p-6 text-sm text-ink-muted">Memuat peserta…</div>;
  if (!data.ready) {
    return (
      <div className="card-glass p-6">
        <div className="font-display text-lg font-semibold text-ink mb-1">Tabel pendaftaran belum ada</div>
        <p className="text-sm text-ink-muted">Jalankan <code>migrations/event_registrations.sql</code> di Supabase SQL Editor, lalu muat ulang halaman ini.</p>
      </div>
    );
  }

  const s = data.summary;
  const paidRows = data.rows.filter(r => r.status !== 'cancelled');   // check-in: semua pendaftar yang tidak batal
  const attendedN = paidRows.filter(r => r.attended_at).length;
  const shown = data.rows.filter(r => filter === 'all' || r.status === filter);
  const stats = [
    ['Lunas', `${s.paid} / ${s.quota}`, s.free ? `${s.free} kursi gratis` : null],
    ['Hadir', `${attendedN} / ${paidRows.length}`, data.attendance ? 'dari semua pendaftar' : 'kolom check-in belum ada'],
    ['Belum bayar', `${s.pending}`, `${s.holding} masih memegang kursi`],
    ['Masuk (Rupiah)', `Rp${s.idr.toLocaleString('id-ID')}`],
    ['Masuk (Pound Mesir)', `${s.egp} LE`],
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Peserta Workshop</h2>
        <p className="text-sm text-ink-muted mt-1">Menuju Imtihan: Belajar Efektif dengan AI · Senin, 7 Desember 2026 · halaman <code>/event</code></p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {stats.map(([label, value, sub]) => (
          <div key={label} className="card-glass p-4">
            <div className="text-[11px] uppercase tracking-wider text-gold-400">{label}</div>
            <div className="font-display text-xl font-semibold text-ink mt-1">{value}</div>
            {sub && <div className="text-xs text-ink-muted mt-0.5">{sub}</div>}
          </div>
        ))}
      </div>
      <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1" data-ws-view>
        {[['list', 'Daftar peserta'], ['checkin', 'Check-in hari-H'], ['testi', 'Testimoni']].map(([id, label]) => (
          <button key={id} onClick={() => setView(id)} className={`text-xs px-3 py-1.5 rounded-lg ${view === id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>{label}</button>
        ))}
      </div>
      {view === 'testi' && <WorkshopTestimonials/>}
      {view === 'checkin' && (
        <div data-ws-checkin>
          {!data.attendance && <p className="text-sm text-amber-300 mb-3">Kolom daftar hadir belum ada. Jalankan <code>migrations/event_attendance.sql</code> di Supabase SQL Editor, lalu muat ulang halaman ini.</p>}
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama, email, atau nomor WA" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-ink outline-none mb-3"/>
          <div className="card-glass divide-y divide-white/8">
            {paidRows.filter(r => { const k = q.trim().toLowerCase(); return !k || `${r.name} ${r.email} ${r.whatsapp}`.toLowerCase().includes(k); })
              .sort((a, b) => String(a.name).localeCompare(String(b.name), 'id')).map(r => {
                const here = !!r.attended_at;
                return (
                  <button key={r.id} disabled={busyId === r.id || !data.attendance} onClick={() => attend(r, !here)} className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-white/[0.04] disabled:opacity-60" data-ws-person>
                    <span className={`flex-shrink-0 w-7 h-7 rounded-lg border-2 flex items-center justify-center ${here ? 'bg-emerald-400 border-emerald-400' : 'border-white/30'}`}>
                      {here && <svg viewBox="0 0 12 12" className="w-4 h-4" fill="none" stroke="#06140d" strokeWidth="3"><path d="M2 6.5l2.6 2.6L10 3.4"/></svg>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-ink font-medium truncate">{r.name}</span>
                      <span className="block text-xs text-ink-muted truncate">{r.email} · {r.whatsapp} · {r.paid_via === 'gratis' ? 'KURSI GRATIS' : r.status === 'paid' ? `lunas ${r.currency === 'EGP' ? '(Pound)' : ''}` : 'belum bayar'}</span>
                    </span>
                    <span className="text-xs text-ink-soft whitespace-nowrap">{here ? `hadir ${wsTime(r.attended_at)}` : 'belum hadir'}</span>
                  </button>
                );
              })}
            {!paidRows.length && <div className="px-4 py-5 text-sm text-ink-muted">Belum ada pendaftar.</div>}
          </div>
          <p className="text-xs text-ink-soft mt-3">Semua pendaftar yang tidak batal muncul di sini, termasuk yang belum lunas dan yang bayar Pound. Pelunasan tetap ditandai di tab Daftar peserta.</p>
        </div>
      )}
      {view === 'list' && (<>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-white/10 bg-white/4 p-1 gap-1">
          {[['all', `Semua (${data.rows.length})`], ['paid', `Lunas (${s.paid})`], ['pending', `Belum bayar (${s.pending})`], ['cancelled', `Batal (${s.cancelled})`]].map(([id, label]) => (
            <button key={id} onClick={() => setFilter(id)} className={`text-xs px-3 py-1.5 rounded-lg ${filter === id ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>{label}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="text-xs px-3 py-2 rounded-lg border border-white/10 text-ink-muted hover:text-ink">Muat ulang</button>
          <button onClick={download} disabled={!shown.length} className="text-xs px-3 py-2 rounded-lg border border-white/10 text-ink-muted hover:text-ink disabled:opacity-50">Unduh CSV</button>
        </div>
      </div>
      <p className="text-xs text-ink-soft">Pembayaran Rupiah lewat Mayar lunas sendiri. Pembayaran Pound Mesir ditandai lunas di sini setelah uangnya diterima panitia.</p>

      {shown.length === 0 ? (
        <div className="card-glass p-6 text-sm text-ink-muted">Belum ada pendaftar di daftar ini.</div>
      ) : (
        <div className="card-glass overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-ink-soft border-b border-white/8">
                <th className="px-4 py-3">No</th><th className="px-4 py-3">Peserta</th><th className="px-4 py-3">Bayar</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Daftar</th><th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r, i) => {
                const [label, cls] = WS_STATUS[r.status] || [r.status, ''];
                return (
                  <tr key={r.id} className="border-b border-white/6 last:border-0 align-top">
                    <td className="px-4 py-3 text-ink-muted">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="text-ink font-medium">{r.name}</div>
                      <div className="text-xs text-ink-muted">{r.email}{r.member_code ? ` · ${r.member_code}` : ''}</div>
                      <a href={wsWaLink(r.whatsapp)} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-300 hover:underline">{r.whatsapp}</a>
                    </td>
                    <td className="px-4 py-3 text-ink whitespace-nowrap">{wsMoney(r)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-[11px] px-2 py-0.5 rounded-full border ${cls}`}>{label}</span>
                      {r.status === 'paid' && <div className="text-xs text-ink-muted mt-1">{r.paid_via === 'gratis' ? <b className="text-gold-300">KURSI GRATIS</b> : (WS_VIA[r.paid_via] || '-')} · {wsTime(r.paid_at)}</div>}
                      {r.status === 'pending' && <div className="text-xs text-ink-muted mt-1">{r.seat_held ? 'Kursi dipegang' : 'Kursi dilepas (lewat 24 jam)'}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">{wsTime(r.created_at)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {r.status !== 'cancelled' && r.paid_via !== 'gratis' && <button disabled={busyId === r.id} onClick={() => setStatus(r, 'paid', true)} className="text-xs px-2.5 py-1.5 rounded-lg border border-gold-400/40 text-gold-300 hover:bg-gold-400/10 disabled:opacity-50 mr-1.5">Kursi gratis</button>}
                      {r.status !== 'paid' && <button disabled={busyId === r.id} onClick={() => setStatus(r, 'paid')} className="text-xs px-2.5 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10 disabled:opacity-50 mr-1.5">Tandai lunas</button>}
                      {r.status === 'paid' && <button disabled={busyId === r.id} onClick={() => setStatus(r, 'pending')} className="text-xs px-2.5 py-1.5 rounded-lg border border-white/12 text-ink-muted hover:text-ink disabled:opacity-50 mr-1.5">Batal lunas</button>}
                      {r.status !== 'cancelled' && <button disabled={busyId === r.id} onClick={() => setStatus(r, 'cancelled')} className="text-xs px-2.5 py-1.5 rounded-lg border border-white/12 text-ink-muted hover:text-rose-300 disabled:opacity-50">Batalkan</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      </>)}
    </div>
  );
};

window.AdminWorkshop = AdminWorkshop;
