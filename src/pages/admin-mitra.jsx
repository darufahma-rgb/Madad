import React, { useState, useEffect } from 'react';
import { terminOn, hargaUtama, namaUtama, POTONGAN_TEMAN } from '../termin.js';
import { mitraWelcomeMessage, mitraFollowUpMessage, mitraUrl, waLink } from '../mitra-messages.js';
import { AdminMisi } from '../kompetisi-misi.jsx';
import { AdminPiala } from '../piala-admin.jsx';
import { pesertaPiala, masihLomba, kekeluargaanOf, KOMPETISI } from '../kompetisi-config.js';
/* Talqeeh — Admin: Program Mitra. Atur komisi & potongan, setujui pendaftar, lihat penjualan per mitra, dan tandai
   komisi sudah ditransfer. Server: action affiliate-* & save-settings (affiliateProgram) di api/admin-members.js. */

const mitraAdminCall = async (action, extra = {}) => {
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

const STATUS_LABEL = {
  pending:   ['Menunggu', 'border-amber-400/40 text-amber-200'],
  approved:  ['Aktif', 'border-emerald-400/40 text-emerald-200'],
  rejected:  ['Ditolak', 'border-rose-400/40 text-rose-200'],
  suspended: ['Nonaktif', 'border-white/20 text-ink-muted'],
};
const FILTERS = [['all', 'Semua'], ['pending', 'Menunggu'], ['approved', 'Aktif'], ['diam', 'Linknya belum dibuka'], ['unpaid', 'Ada komisi belum dibayar'], ['piala', 'Peserta Piala'], ['rejected', 'Ditolak'], ['suspended', 'Nonaktif']];

const MiniInput = ({ label, value, onChange, hint, mono }) => (
  <label className="block">
    <span className="block text-[11px] text-ink-muted mb-1">{label}</span>
    <input value={value} onChange={e => onChange(e.target.value)}
      className={`w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:border-emerald-400/50 ${mono ? 'font-mono' : ''}`}/>
    {hint && <span className="block text-[10px] text-ink-soft mt-1">{hint}</span>}
  </label>
);

const ProgramCard = ({ program, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState({ open: program.open, amount: String(program.amount), discount: String(program.discount) });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await mitraAdminCall('save-settings', { row: { affiliateProgram: { open: form.open, amount: form.amount, discount: form.discount } } });
      toast.push('Pengaturan mitra disimpan.');
      onSaved();
    } catch (e) {
      toast.push(e.message);
    } finally {
      setBusy(false);
    }
  };
  // Sejak Paket Termin server membatasi potongan pembeli Rp20.000 (POTONGAN_TEMAN).
  const example = Math.max(0, (window.IMTIHAN_PRICE_IDR || hargaUtama()) - Math.min(Number(form.discount) || 0, terminOn() ? POTONGAN_TEMAN : Infinity));
  const exampleFee = Math.min(example, Number(form.amount) || 0);
  return (
    <div className="card-glass p-5 space-y-4">
      <div>
        <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Program Mitra</div>
        <p className="text-[11px] text-ink-soft leading-relaxed">
          Mitra daftar di <span className="font-mono">#/mitra</span>, kamu setujui di bawah, lalu mereka membagikan <span className="font-mono">#/gabung?ref=kode</span>.
          Komisi rupiah tetap dicatat per tagihan Paket Imtihan saat tagihan dibuat; paket token tidak diberi komisi, dan tagihan lewat tautan kekeluargaan juga tidak.
          Butuh <span className="font-mono">migrations/mitra.sql</span> sekali di Supabase.
        </p>
      </div>
      <div className="grid sm:grid-cols-3 gap-3 items-end">
        <MiniInput label="Komisi mitra per penjualan (Rp)" value={form.amount} mono onChange={v => setForm(f => ({ ...f, amount: v.replace(/\D/g, '') }))} hint="1.000–100.000. Bisa diganti per mitra."/>
        <MiniInput label="Potongan untuk pembeli (Rp)" value={form.discount} mono onChange={v => setForm(f => ({ ...f, discount: v.replace(/\D/g, '') }))} hint="0–100.000, dibulatkan ke ribuan."/>
        <label className="flex items-center gap-2 text-sm text-ink pb-2">
          <input type="checkbox" checked={form.open} onChange={e => setForm(f => ({ ...f, open: e.target.checked }))}/>
          Program dibuka
        </label>
      </div>
      <p className="text-[11px] text-ink-muted">
        Contoh {namaUtama()}: pembeli bayar {formatRupiah(example)}, komisi mitra {formatRupiah(exampleFee)}, masuk ke kamu {formatRupiah(example - exampleFee)} (sebelum potongan Mayar).
        Saat ditutup, pendaftaran baru, potongan, dan komisi baru berhenti; komisi yang sudah tercatat tetap ada.
      </p>
      <button onClick={save} disabled={busy} className={`btn btn-primary text-sm px-5 py-2 ${busy ? 'opacity-60' : ''}`}>{busy ? 'Menyimpan…' : 'Simpan pengaturan'}</button>
    </div>
  );
};

// Tautan pendek dengan pratinjau WhatsApp yang menyebut harga khusus (api/login.js → mitra-page).
const linkFor = (slug) => `${window.location.origin}/ajak/${slug}`;

const AffiliateRow = ({ a, program, onChanged }) => {
  const toast = useToast();
  const [open, setOpen] = useState(a.status === 'pending');
  const [edit, setEdit] = useState({ commission_amount: a.commission_amount == null ? '' : String(a.commission_amount), buyer_discount: a.buyer_discount == null ? '' : String(a.buyer_discount), admin_note: a.admin_note || '', slug: a.slug });
  const [busy, setBusy] = useState('');
  const run = async (key, fn, done) => {
    setBusy(key);
    try { await fn(); toast.push(done); onChanged(); }
    catch (e) { toast.push(e.message); }
    finally { setBusy(''); }
  };
  const update = (row, done) => run(Object.keys(row)[0], () => mitraAdminCall('affiliate-update', { code: a.member_code, row }), done);
  const payout = () => {
    if (!window.confirm(`Tandai komisi ${formatRupiah(a.unpaid)} untuk ${a.name} sudah ditransfer ke ${a.payout || 'rekening yang belum diisi mitranya'}?`)) return;
    run('payout', () => mitraAdminCall('affiliate-payout', { code: a.member_code }), 'Komisi ditandai sudah dibayar.');
  };
  const saveEdit = () => {
    const row = {};
    if (edit.commission_amount !== (a.commission_amount == null ? '' : String(a.commission_amount))) row.commission_amount = edit.commission_amount;
    if (edit.buyer_discount !== (a.buyer_discount == null ? '' : String(a.buyer_discount))) row.buyer_discount = edit.buyer_discount;
    if (edit.admin_note !== (a.admin_note || '')) row.admin_note = edit.admin_note;
    if (edit.slug !== a.slug) {
      if (!window.confirm(`Ganti kode tautan "${a.slug}" → "${edit.slug}"? Tautan lama berhenti berlaku; akun & komisi lama ikut pindah.`)) return;
      row.slug = edit.slug;
    }
    if (!Object.keys(row).length) return;
    run('edit', () => mitraAdminCall('affiliate-update', { code: a.member_code, row }), 'Data mitra disimpan.');
  };
  // Tautan ajakan mitra (sama dengan yang tampil di dasbor mitra), untuk dikirim admin ke mitranya.
  const [copied, setCopied] = useState(false);
  const copyLink = async (link = linkFor(a.slug)) => {
    try { await navigator.clipboard.writeText(link); }
    catch { window.prompt('Salin tautan ini:', link); return; }
    setCopied(true);
    toast.push('Tautan mitra disalin.');
    setTimeout(() => setCopied(false), 2000);
  };
  // Pesan pembuka ke mitra: tautan, hitungan komisi, dan contoh caption (src/mitra-messages.js).
  const welcome = () => mitraWelcomeMessage({
    name: a.name, url: linkFor(a.slug), discount: a.discount ?? program?.discount ?? 0,
    base: program?.base || 199000, commission: a.amount ?? program?.amount ?? 0, payout: a.payout,
  });
  // Pengingat singkat: tautan, nomor admin, dan situs; peserta Piala diajak mengumpulkan poin untuk kekeluargaannya.
  const followUp = () => {
    const tim = masihLomba(a.slug) ? kekeluargaanOf(a.slug) : null;
    return mitraFollowUpMessage({
      name: a.name, url: linkFor(a.slug), discount: a.discount ?? program?.discount ?? 0,
      base: program?.base || 199000, commission: a.amount ?? program?.amount ?? 0, piala: tim ? { nama: tim.nama, sampai: KOMPETISI.endLabel } : null,
    });
  };
  const copyWelcome = async () => {
    try { await navigator.clipboard.writeText(welcome()); toast.push('Pesan untuk mitra disalin.'); }
    catch { window.prompt('Salin pesan ini:', welcome()); }
  };
  const [label, tone] = STATUS_LABEL[a.status] || STATUS_LABEL.pending;
  const wa = String(a.whatsapp || '').replace(/\D/g, '');
  return (
    <div className="rounded-xl border border-white/10 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <button type="button" onClick={() => setOpen(o => !o)} className="text-left min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-ink font-medium">{a.name}</span>
            <span className={`text-[11px] px-2 py-0.5 rounded-full border ${tone}`}>{label}</span>
            <span className="font-mono text-xs text-ink-muted">{a.slug}</span>
          </div>
          <div className="text-[11px] text-ink-soft mt-0.5">{a.member_code} · daftar {new Date(a.created_at).toLocaleDateString('id-ID')} · komisi {a.commission}{a.discount != null ? ` · pembeli hemat ${formatRupiah(a.discount)}` : ''}</div>
        </button>
        <div className="flex items-center gap-4 text-xs text-ink-muted tabular-nums flex-wrap">
          {a.status === 'approved' && (
            <button type="button" onClick={() => copyLink()} data-copy-link={a.slug} title={linkFor(a.slug)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/10">
              <Icon name={copied ? 'check' : 'copy'} className="w-3.5 h-3.5"/>{copied ? 'Tersalin' : 'Salin tautan'}
            </button>
          )}
          {a.status === 'approved' && !masihLomba(a.slug) && (
            <button type="button" onClick={() => copyLink(mitraUrl(window.location.origin, a.slug, 'ms'))} data-copy-link-ms={a.slug} title={mitraUrl(window.location.origin, a.slug, 'ms')}
              className="px-2.5 py-1 rounded-lg border border-white/20 text-ink-muted hover:bg-white/5">Tautan Melayu</button>
          )}
          {a.status === 'approved' && wa && (
            <a href={waLink(followUp(), wa)} target="_blank" rel="noopener noreferrer" data-wa-followup={a.slug}
              title={`Kirim pengingat tautan ke WhatsApp ${a.name}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/10">
              <Icon name="messageSquare" className="w-3.5 h-3.5"/>Follow up
            </a>
          )}
          {a.klik != null && <span data-klik={a.slug}><b className="text-ink">{a.klik}</b> klik</span>}
          <span><b className="text-ink">{a.signups}</b> akun</span>
          <span><b className="text-ink">{a.sold}</b> terjual</span>
          <span>belum dibayar <b className="text-gold-200">{formatRupiah(a.unpaid)}</b></span>
        </div>
      </div>
      {open && (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-ink-muted">
            <div>WhatsApp: {wa ? <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline underline-offset-2">{a.whatsapp}</a> : '—'}</div>
            <div>Rekening: <span className="text-ink">{a.payout || 'Belum diisi'}</span></div>
            <div className="sm:col-span-2">Cara mengajak: <span className="text-ink">{a.channel || '—'}</span></div>
            <div>Omzet: <span className="text-ink">{formatRupiah(a.gross)}</span></div>
            <div>Komisi total: <span className="text-ink">{formatRupiah(a.earned)}</span> · sudah dibayar {formatRupiah(a.paid)}</div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {a.status !== 'approved' && <button onClick={() => update({ status: 'approved' }, 'Mitra disetujui.')} disabled={!!busy} className="btn btn-primary text-xs px-3 py-1.5">{a.status === 'suspended' ? 'Aktifkan lagi' : 'Setujui'}</button>}
            {a.status === 'pending' && <button onClick={() => update({ status: 'rejected' }, 'Pendaftaran ditolak.')} disabled={!!busy} className="text-xs px-3 py-1.5 rounded-lg border border-rose-400/40 text-rose-200 hover:bg-rose-500/10">Tolak</button>}
            {a.status === 'approved' && <button onClick={() => update({ status: 'suspended' }, 'Mitra dinonaktifkan.')} disabled={!!busy} className="text-xs px-3 py-1.5 rounded-lg border border-white/20 text-ink-muted hover:bg-white/5">Nonaktifkan</button>}
            {a.status === 'approved' && wa && !masihLomba(a.slug) && (
              <a href={waLink(welcome(), wa)} target="_blank" rel="noopener noreferrer" data-wa-welcome
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/10">
                <Icon name="messageSquare" className="w-3.5 h-3.5"/>Kirim link ke WA {a.name.split(' ')[0]}
              </a>
            )}
            {a.status === 'approved' && !masihLomba(a.slug) && (
              <button type="button" onClick={copyWelcome} className="text-xs px-3 py-1.5 rounded-lg border border-white/20 text-ink-muted hover:bg-white/5">Salin pesannya</button>
            )}
            {a.unpaid > 0 && <button onClick={payout} disabled={!!busy} className="btn btn-gold text-xs px-3 py-1.5">Tandai {formatRupiah(a.unpaid)} sudah ditransfer</button>}
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <MiniInput label="Komisi khusus per penjualan (Rp)" value={edit.commission_amount} mono onChange={v => setEdit(e => ({ ...e, commission_amount: v.replace(/\D/g, '') }))} hint="Kosong = bawaan program."/>
            <MiniInput label="Potongan khusus pembeli (Rp)" value={edit.buyer_discount} mono onChange={v => setEdit(e => ({ ...e, buyer_discount: v.replace(/\D/g, '') }))} hint="Isi hanya kalau lebih besar dari bawaan program. Yang lebih kecil diabaikan."/>
            <MiniInput label="Kode tautan" value={edit.slug} mono onChange={v => setEdit(e => ({ ...e, slug: v.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}/>
            <MiniInput label="Catatan untuk mitra" value={edit.admin_note} onChange={v => setEdit(e => ({ ...e, admin_note: v }))} hint="Tampil di dasbor mitra saat ditolak/nonaktif."/>
          </div>
          <button onClick={saveEdit} disabled={!!busy} className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2">{busy === 'edit' ? 'Menyimpan…' : 'Simpan perubahan'}</button>
        </div>
      )}
    </div>
  );
};

const AdminMitra = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const load = () => mitraAdminCall('affiliate-list').then(d => { setData(d); setError(''); }).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  if (error) return <div className="card-glass p-6 text-sm text-amber-300">{error}</div>;
  if (!data) return <div className="card-glass p-6"><Skeleton lines={4}/></div>;
  const list = data.affiliates.filter(a => (filter === 'all' ? true : filter === 'diam' ? a.status === 'approved' && a.klik === 0 : filter === 'unpaid' ? a.unpaid > 0 : filter === 'piala' ? pesertaPiala(a.slug) : a.status === filter));
  const sum = (k) => data.affiliates.reduce((n, a) => n + (a[k] || 0), 0);
  const pending = data.affiliates.filter(a => a.status === 'pending').length;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {[['Mitra aktif', data.affiliates.filter(a => a.status === 'approved' && !masihLomba(a.slug)).length], ['Menunggu disetujui', pending],
          ['Terjual lewat mitra', sum('sold')], ['Komisi belum dibayar', formatRupiah(sum('unpaid'))]].map(([l, v]) => (
          <div key={l} className="card-glass px-4 py-3"><div className="text-[11px] text-ink-muted">{l}</div><div className="font-display text-xl font-semibold text-ink">{v}</div></div>
        ))}
      </div>
      <AdminPiala call={mitraAdminCall}/>
      <AdminMisi call={mitraAdminCall}/>
      <ProgramCard program={data.program} onSaved={load}/>
      <div className="card-glass p-5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-sm text-ink font-medium">Daftar mitra</div>
          <div className="flex gap-1 flex-wrap">
            {FILTERS.map(([id, l]) => (
              <button key={id} onClick={() => setFilter(id)}
                className={`px-2.5 py-1 rounded-lg text-xs border ${filter === id ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30' : 'text-ink-muted border-transparent hover:bg-white/5'}`}>{l}</button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-ink-soft">Klik = jumlah orang yang membuka link mitra, dihitung sejak 2 Januari 2027. Mitra yang membuka linknya sendiri saat login tidak dihitung.</p>
        {!list.length && <p className="text-xs text-ink-muted">{data.affiliates.length ? 'Tidak ada mitra di filter ini.' : 'Belum ada yang mendaftar. Bagikan tautan talqeeh.id/#/mitra.'}</p>}
        {list.map(a => <AffiliateRow key={`${a.member_code}:${a.status}:${a.unpaid}`} a={a} program={data.program} onChanged={load}/>)}
      </div>
    </div>
  );
};

Object.assign(window, { AdminMitra });
