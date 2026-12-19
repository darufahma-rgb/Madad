import React, { useState, useEffect } from 'react';
import { talkhisHtml, bacaKiri } from '../talkhis-doc.js';
import { baganHtml, isBagan } from '../bagan-doc.js';
import { kelasMahad } from '../talkhis-jenjang.js';
/* Talqeeh — Admin: Bank Talkhis. Tempel/unggah markdown talkhis (hasil tab Talkhis AI Partner atau file .md),
   isi keterangan maddahnya, lalu terbitkan ke #/bank-talkhis. Server: api/admin-members.js action talkhis-bank. */

const call = async (extra) => {
  const r = await fetch('/api/admin-members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': sessionStorage.getItem('talqee_admin_token') || '' },
    body: JSON.stringify({ action: 'talkhis-bank', ...extra }),
  });
  if (r.status === 401) { sessionStorage.removeItem('talqee_admin_token'); window.location.reload(); throw new Error('Sesi admin habis'); }
  let j = null;
  try { j = await r.json(); } catch {}
  if (!j || !j.ok) throw new Error((j && j.error) || `Gagal (status ${r.status})`);
  return j.data;
};

// Harga bawaan per talkhis. Samakan dengan DEFAULT_PRICE di api/_lib/talkhis-bank.js.
const DEFAULT_PRICE = 20000;
const EMPTY = { title: '', maddah: '', fakultas: 'syariah', tingkat: '', fashl: '', tahun: '', kitab: '', halaman: '', slug: '', body_md: '', bagan_md: '', status: 'draft', price: DEFAULT_PRICE };
const FAKULTAS = [['ushuluddin', 'Ushuluddin'], ['syariah', 'Syariah'], ['lughah', "Lughah 'Arabiyah"], ['dirasat', 'Dirasat Islamiyah'], ['dakwah', 'Dakwah'], ['mahad', "Ma'had (Bu'uts)"], ['umum', 'Umum']];
const inputCls = 'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:border-emerald-400/50';
const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-[11px] text-ink-muted mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[10px] text-ink-soft mt-1">{hint}</span>}
  </label>
);

const Editor = ({ id, onDone }) => {
  const toast = useToast();
  const [row, setRow] = useState(id ? null : EMPTY);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);   // null | 'full' | 'bagan'
  useEffect(() => {
    if (!id) return;
    call({ op: 'get', id }).then(d => setRow({ ...EMPTY, ...d.item, tingkat: d.item.tingkat || '', fashl: d.item.fashl || '', bagan_md: d.item.bagan_md || '' })).catch(e => toast.push(e.message));
  }, [id]);
  if (!row) return <div className="card-glass p-6"><Skeleton lines={6}/></div>;
  const set = (k) => (v) => setRow(r => ({ ...r, [k]: v }));
  // File berformat bagan (ada blok :::tree/:::boxes/:::side) otomatis masuk ke kolom versi bagan.
  const loadFile = async (f, key) => {
    if (!f) return;
    const text = (await f.text()).replace(/^﻿/, '');
    const k = key || (isBagan(text) ? 'bagan_md' : 'body_md');
    setRow(r => ({ ...r, [k]: text, title: r.title || f.name.replace(/\.md$/i, '').replace(/[-_]+/g, ' ') }));
    if (k === 'bagan_md' && !key) toast.push('File berformat bagan → dimasukkan ke Versi bagan.');
  };
  const togglePreview = (k) => setPreview(p => (p === k ? null : k));
  const save = async (status) => {
    setBusy(true);
    try {
      await call({ op: 'save', id, row: { ...row, status } });
      toast.push(status === 'published' ? 'Talkhis diterbitkan.' : 'Draf disimpan.');
      onDone();
    } catch (e) { toast.push(e.message); }
    finally { setBusy(false); }
  };
  const topics = (row.body_md.match(/^###\s/gm) || []).length;
  return (
    <div className="card-glass p-5 space-y-4" data-admin-talkhis-editor>
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs uppercase tracking-wider text-gold-400">{id ? 'Ubah talkhis' : 'Talkhis baru'}</div>
        <button onClick={onDone} className="text-xs text-ink-muted hover:text-ink">Tutup</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Maddah"><input className={inputCls} value={row.maddah} onChange={e => set('maddah')(e.target.value)} placeholder="Tafsir Ayat Ahkam"/></Field>
        <Field label="Judul" hint="Mis. bagian/bab yang dicakup."><input className={inputCls} value={row.title} onChange={e => set('title')(e.target.value)} placeholder="Bagian 1: Surat Luqman – Al-Ahzab"/></Field>
        <Field label="Fakultas">
          <select className={inputCls} value={row.fakultas} onChange={e => set('fakultas')(e.target.value)}>{FAKULTAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tingkat"><select className={inputCls} value={row.tingkat} onChange={e => set('tingkat')(e.target.value)}><option value="">—</option>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{row.fakultas === 'mahad' ? kelasMahad(n) : n}</option>)}</select></Field>
          <Field label="Fashl"><select className={inputCls} value={row.fashl} onChange={e => set('fashl')(e.target.value)}><option value="">—</option><option value="awwal">Awwal</option><option value="tsani">Tsani</option></select></Field>
        </div>
        <Field label="Kitab / diktat"><input className={inputCls} value={row.kitab} onChange={e => set('kitab')(e.target.value)} placeholder="Ahkam al-Qur'an, al-Jashshash"/></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tahun ajaran"><input className={inputCls} value={row.tahun} onChange={e => set('tahun')(e.target.value)} placeholder="2025/2026"/></Field>
          <Field label="Halaman"><input className={inputCls} value={row.halaman} onChange={e => set('halaman')(e.target.value)} placeholder="ص ٣–٥٤"/></Field>
        </div>
        <Field label="Kode tautan" hint="Kosong = dibuat dari maddah + judul."><input className={`${inputCls} font-mono`} value={row.slug} onChange={e => set('slug')(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}/></Field>
        <Field label="Harga (Rp)" hint="Harga untuk akun gratis. Member Paket Imtihan/berbayar membayar Rp5.000 (atau harga ini kalau lebih murah). Isi 0 = gratis untuk semua akun yang masuk.">
          <input className={inputCls} inputMode="numeric" value={row.price} onChange={e => set('price')(e.target.value.replace(/\D/g, ''))} placeholder={String(DEFAULT_PRICE)} data-admin-talkhis-price/>
        </Field>
      </div>
      <Field label={`Isi talkhis (markdown) · ${topics} pembahasan · ${row.body_md.length.toLocaleString('id-ID')} huruf`} hint="Salin dari tab Talkhis AI Partner (Salin → markdown) atau pilih file .md. Yang belum membeli hanya melihat daftar isi + pembahasan pertama.">
        <textarea className={`${inputCls} font-mono h-56`} dir="auto" value={row.body_md} onChange={e => set('body_md')(e.target.value)}/>
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs px-3 py-2 rounded-lg border border-white/15 text-ink-muted hover:bg-white/5 cursor-pointer">
          Pilih file .md<input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="hidden" onChange={e => { loadFile(e.target.files?.[0]); e.target.value = ''; }}/>
        </label>
        <button type="button" onClick={() => togglePreview('full')} className="text-xs px-3 py-2 rounded-lg border border-white/15 text-ink-muted hover:bg-white/5">{preview === 'full' ? 'Sembunyikan pratinjau' : 'Pratinjau'}</button>
      </div>
      {preview === 'full' && <div className="rounded-xl border border-white/10 p-4 max-h-[60vh] overflow-y-auto"><div className="tk-body" dir={bacaKiri(row.body_md) ? 'ltr' : 'rtl'} dangerouslySetInnerHTML={{ __html: talkhisHtml(row.body_md, undefined, { ltr: bacaKiri(row.body_md) }) }}/></div>}
      <Field label={`Versi bagan (opsional) · ${row.bagan_md.length.toLocaleString('id-ID')} huruf`} hint="Talkhis ringkas berbentuk pohon & kotak (blok :::tree / :::boxes / :::side). Terbuka bersama isi lengkap dengan harga yang sama. Kosongkan kalau tidak ada.">
        <textarea className={`${inputCls} font-mono h-40`} dir="auto" value={row.bagan_md} onChange={e => set('bagan_md')(e.target.value)} data-admin-talkhis-bagan/>
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs px-3 py-2 rounded-lg border border-white/15 text-ink-muted hover:bg-white/5 cursor-pointer">
          Pilih file bagan .md<input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="hidden" onChange={e => { loadFile(e.target.files?.[0], 'bagan_md'); e.target.value = ''; }}/>
        </label>
        {row.bagan_md.trim() && <button type="button" onClick={() => togglePreview('bagan')} className="text-xs px-3 py-2 rounded-lg border border-white/15 text-ink-muted hover:bg-white/5">{preview === 'bagan' ? 'Sembunyikan pratinjau bagan' : 'Pratinjau bagan'}</button>}
        <span className="flex-1"/>
        <button onClick={() => save('draft')} disabled={busy} className="btn btn-ghost text-sm px-4 py-2">Simpan draf</button>
        <button onClick={() => save('published')} disabled={busy} className="btn btn-primary text-sm px-4 py-2">{busy ? 'Menyimpan…' : 'Terbitkan'}</button>
      </div>
      {preview === 'bagan' && <div className="rounded-xl border border-white/10 p-4 max-h-[60vh] overflow-y-auto"><div className="bg-body" dir={bacaKiri(row.bagan_md) ? 'ltr' : 'rtl'} dangerouslySetInnerHTML={{ __html: baganHtml(row.bagan_md) }}/></div>}
    </div>
  );
};

const AdminTalkhisBank = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(undefined);   // undefined = tidak mengedit, null = baru, id = ubah
  const load = () => call({ op: 'list' }).then(d => { setData(d); setError(''); }).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  const remove = async (x) => {
    if (!window.confirm(`Hapus talkhis "${x.maddah} — ${x.title}" dari bank? Tidak bisa dikembalikan.`)) return;
    try { await call({ op: 'delete', id: x.id }); toast.push('Talkhis dihapus.'); load(); } catch (e) { toast.push(e.message); }
  };
  const togglePublish = async (x) => {
    try {
      const full = (await call({ op: 'get', id: x.id })).item;
      await call({ op: 'save', id: x.id, row: { ...full, status: x.status === 'published' ? 'draft' : 'published' } });
      toast.push(x.status === 'published' ? 'Ditarik jadi draf.' : 'Diterbitkan.'); load();
    } catch (e) { toast.push(e.message); }
  };
  if (error) return <div className="card-glass p-6 text-sm text-amber-300">{error}</div>;
  if (!data) return <div className="card-glass p-6"><Skeleton lines={4}/></div>;
  if (!data.available) return <div className="card-glass p-6 text-sm text-amber-300">Bank Talkhis belum siap. Jalankan <span className="font-mono">migrations/talkhis_bank.sql</span> sekali di Supabase SQL Editor.</div>;
  const done = () => { setEditing(undefined); load(); };
  return (
    <div className="space-y-4">
      <div className="card-glass p-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <div className="text-xs uppercase tracking-wider text-gold-400 mb-1">Bank Talkhis</div>
          <p className="text-[11px] text-ink-soft leading-relaxed">Tampil di <span className="font-mono">#/bank-talkhis</span>. Semua orang membaca daftar isi + pembahasan pertama. Isi lengkap & PDF dibeli per talkhis: akun gratis sesuai harganya, member berbayar Rp5.000. Periksa isinya dulu sebelum diterbitkan.</p>
          {data.coupon && <p className="text-[11px] text-ink-muted mt-1" data-admin-talkhis-kupon>Kupon <span className="font-mono">{data.coupon.code}</span>: {data.coupon.used ?? '?'} dari {data.coupon.limit} orang sudah memakai{data.coupon.used >= data.coupon.limit ? ' (habis, sisanya membeli)' : ''}.</p>}
          {data.priceReady === false && <p className="text-[11px] text-amber-300 mt-1">Penjualan talkhis belum aktif: jalankan lagi <span className="font-mono">migrations/talkhis_bank.sql</span> di Supabase SQL Editor (menambah kolom harga & pencatatan pembelian).</p>}
        </div>
        {editing === undefined && <button onClick={() => setEditing(null)} className="btn btn-primary text-sm px-4 py-2">+ Talkhis baru</button>}
      </div>
      {editing !== undefined && <Editor key={editing || 'new'} id={editing} onDone={done}/>}
      <div className="card-glass divide-y divide-white/5">
        {!data.items.length && <div className="p-5 text-sm text-ink-muted">Belum ada talkhis.</div>}
        {data.items.map(x => (
          <div key={x.id} className="p-4 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <div className="text-sm text-ink font-semibold">{x.maddah} <span className="font-normal text-ink-muted">· {x.title}</span></div>
              <div className="text-[11px] text-ink-soft mt-0.5">{x.topics} pembahasan · {Number(x.price) > 0 ? `Rp${Number(x.price).toLocaleString('id-ID')}` : 'Gratis'} · <span className="font-mono">/bank-talkhis/{x.slug}</span></div>
            </div>
            <span className={`text-[11px] px-2 py-0.5 rounded-full border ${x.status === 'published' ? 'border-emerald-400/40 text-emerald-200' : 'border-white/20 text-ink-muted'}`}>{x.status === 'published' ? 'Terbit' : 'Draf'}</span>
            <button onClick={() => setEditing(x.id)} className="text-xs text-emerald-300 hover:text-emerald-200">Ubah</button>
            <button onClick={() => togglePublish(x)} className="text-xs text-ink-muted hover:text-ink">{x.status === 'published' ? 'Tarik' : 'Terbitkan'}</button>
            {x.status === 'published' && <a href={`/#/bank-talkhis/${x.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-ink-muted hover:text-ink">Lihat</a>}
            <button onClick={() => remove(x)} className="text-xs text-rose-300 hover:text-rose-200">Hapus</button>
          </div>
        ))}
      </div>
    </div>
  );
};

Object.assign(window, { AdminTalkhisBank });
