import React, { useState, useEffect, useMemo } from 'react';
import { talkhisHtml, talkhisDocHtml } from '../talkhis-doc.js';
/* Talqeeh — Bank Talkhis (#/bank-talkhis, #/bank-talkhis/<kode>).
   Talkhis muqarrar yang diterbitkan admin. Pengunjung membaca daftar isi + pembahasan pertama; isi lengkap & PDF
   untuk akun yang sudah masuk (akun gratis pun boleh). Server: api/login.js action talkhis-bank. */

const FAKULTAS_LABEL = { ushuluddin: 'Ushuluddin', syariah: 'Syariah', lughah: "Lughah 'Arabiyah", dirasat: 'Dirasat Islamiyah', dakwah: 'Dakwah', umum: 'Umum' };
const FASHL_LABEL = { awwal: 'Fashl Awwal', tsani: 'Fashl Tsani' };
const tingkatLabel = (t) => (t ? `Tingkat ${t}` : '');
const metaLine = (x) => [FAKULTAS_LABEL[x.fakultas] || 'Umum', tingkatLabel(x.tingkat), FASHL_LABEL[x.fashl], x.tahun].filter(Boolean).join(' · ');

const callBank = async (body) => {
  const send = window.authFetch || ((url, opts) => fetch(url, { ...opts, headers: { 'Content-Type': 'application/json' } }));
  const r = await send('/api/login?action=talkhis-bank', { method: 'POST', body: JSON.stringify(body) });
  return r.json();
};

// Halaman terakhir PDF unduhan: ajakan + tautan promo (sama dengan versi bagikan talkhis).
const PDF_PROMO = `<div style="break-before:page;direction:ltr;text-align:center;font-family:system-ui,sans-serif;padding-top:60px">
<div style="font-size:24px;font-weight:700;color:#0f5f46">Mau talkhis seperti ini untuk maddah lain?</div>
<p style="font-size:14px;color:#444;max-width:440px;margin:12px auto;text-align:center">Unggah muqarrar atau diktatmu sendiri di Talqeeh. AI menyusunkan ringkasan, talkhis, flashcard, kuis, i'rab, dan latihan syafawi dari bab yang kamu pilih.</p>
<div style="display:inline-block;margin-top:10px;border:2px solid #0f5f46;border-radius:14px;padding:12px 22px;font-size:18px;font-weight:700;color:#0f5f46">talqeeh.id/promo</div>
<p style="font-size:12px;color:#777;text-align:center;margin-top:14px">Talkhis lain gratis dibaca di talqeeh.id/bank-talkhis</p></div>`;

const BankTalkhisList = () => {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [fak, setFak] = useState('');
  useEffect(() => {
    window.logFunnel?.('visit', 'bank_talkhis');
    callBank({ op: 'list' }).then(d => d.ok ? setItems(d.items || []) : setError(d.error || 'Gagal memuat.')).catch(() => setError('Gagal memuat. Periksa koneksi.'));
  }, []);
  const facs = useMemo(() => [...new Set((items || []).map(x => x.fakultas))], [items]);
  const shown = (items || []).filter(x => (!fak || x.fakultas === fak) && (!q || `${x.title} ${x.maddah} ${x.kitab || ''}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="container-x py-8 md:py-12 max-w-5xl">
      <div className="text-xs uppercase tracking-[0.2em] text-gold-300 mb-2">Gratis untuk semua akun</div>
      <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink">Bank Talkhis</h1>
      <p className="text-ink-muted mt-2 max-w-2xl">Talkhis muqarrar Al-Azhar yang sudah diperiksa, disusun per maddah. Baca di sini atau unduh PDF-nya. Tetap cocokkan dengan muqarrar-mu sebelum dihafal.</p>
      <div className="flex flex-wrap gap-2 mt-6">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari maddah atau kitab…" aria-label="Cari talkhis"
          className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-emerald-400/50"/>
        {facs.length > 1 && (
          <select value={fak} onChange={e => setFak(e.target.value)} aria-label="Fakultas" className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-ink">
            <option value="">Semua fakultas</option>
            {facs.map(f => <option key={f} value={f}>{FAKULTAS_LABEL[f] || f}</option>)}
          </select>
        )}
      </div>
      {error && <div className="mt-6 text-sm text-amber-300">{error}</div>}
      {!items && !error && <div className="grid sm:grid-cols-2 gap-3 mt-6">{[0, 1, 2, 3].map(i => <div key={i} className="h-32 rounded-2xl bg-white/[0.03] border border-white/5 animate-pulse"/>)}</div>}
      {items && !shown.length && <div className="mt-10 text-center text-sm text-ink-muted">{items.length ? 'Tidak ada talkhis yang cocok.' : 'Talkhis pertama sedang disiapkan. Cek lagi sebentar lagi ya.'}</div>}
      <div className="grid sm:grid-cols-2 gap-3 mt-6" data-bank-talkhis-list>
        {shown.map(x => (
          <button key={x.slug} onClick={() => navigate(`/bank-talkhis/${x.slug}`)}
            className="text-left rounded-2xl border border-white/10 bg-white/[0.02] hover:border-emerald-400/40 hover:bg-white/[0.04] p-5 transition">
            <div className="text-[11px] uppercase tracking-wider text-ink-soft">{metaLine(x)}</div>
            <div className="font-display text-lg font-semibold text-ink mt-1 leading-snug">{x.maddah}</div>
            <div className="text-sm text-ink-muted mt-0.5">{x.title}</div>
            <div className="flex items-center justify-between mt-4 text-xs">
              <span className="text-emerald-300 font-semibold">{x.topics} pembahasan{x.halaman ? <> · <bdi>{x.halaman}</bdi></> : ''}</span>
              <span className="text-ink-soft">Baca →</span>
            </div>
          </button>
        ))}
      </div>
      <div className="mt-10 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] p-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 text-sm text-ink-muted"><b className="text-ink">Maddah-mu belum ada?</b> Unggah muqarrar atau diktatmu ke AI Partner, talkhisnya jadi dalam beberapa menit.</div>
        <button onClick={() => navigate('/ai-partner')} className="btn btn-gold text-sm px-4 py-2.5 justify-center">Bikin talkhis sendiri</button>
      </div>
    </div>
  );
};

const BankTalkhisRead = ({ slug }) => {
  const { session } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setData(null); setError('');
    callBank({ op: 'get', slug }).then(d => {
      if (!d.ok) { setError(d.status === 'not_found' ? 'Talkhis ini tidak ditemukan atau sudah ditarik.' : (d.error || 'Gagal memuat.')); return; }
      setData(d);
      window.logFunnel?.('visit', d.locked ? 'bank_talkhis_preview' : 'bank_talkhis_full');
    }).catch(() => setError('Gagal memuat. Periksa koneksi.'));
  }, [slug, session?.code]);
  const html = useMemo(() => (data?.md ? talkhisHtml(data.md) : ''), [data?.md]);
  const topics = (data?.toc || []).filter(h => h.level === 3);
  const download = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    const x = data.item;
    w.document.open();
    w.document.write(talkhisDocHtml(`${x.maddah} — ${x.title}`, data.md, { layout: 'ringkas', after: PDF_PROMO }));
    w.document.close();
    window.logFunnel?.('click_pay', 'bank_talkhis_pdf');
  };
  const join = () => { window.logFunnel?.('view_join', 'bank_talkhis'); window.dispatchEvent(new CustomEvent('talqeeh:open-login')); };
  return (
    <div className="container-x py-6 md:py-10 max-w-4xl">
      <button onClick={() => navigate('/bank-talkhis')} className="text-sm text-ink-muted hover:text-ink">← Bank Talkhis</button>
      {error && <div className="mt-8 text-center text-sm text-amber-300">{error}</div>}
      {!data && !error && <div className="mt-6 h-64 rounded-2xl bg-white/[0.03] animate-pulse"/>}
      {data && (
        <>
          <div className="mt-4">
            <div className="text-[11px] uppercase tracking-wider text-ink-soft">{metaLine(data.item)}</div>
            <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink mt-1 leading-tight">{data.item.maddah}</h1>
            <div className="text-ink-muted mt-1">{data.item.title}{data.item.kitab ? ` · ${data.item.kitab}` : ''}{data.item.halaman ? <> · <bdi>{data.item.halaman}</bdi></> : ''}</div>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {!data.locked && <button onClick={download} className="btn btn-gold text-sm px-4 py-2.5" data-bank-talkhis-pdf>Unduh PDF</button>}
              <span className="text-xs text-ink-soft">{topics.length} pembahasan · disusun dengan Talqeeh, cocokkan dengan muqarrar sebelum dihafal</span>
            </div>
          </div>
          {data.locked && topics.length > 1 && (
            <details className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <summary className="cursor-pointer text-sm text-ink">Daftar isi ({topics.length} pembahasan)</summary>
              <ol className="tk-mini mt-3">{topics.map((h, i) => <li key={i}>{h.text}</li>)}</ol>
            </details>
          )}
          <div className="relative mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4 md:p-6">
            <div className="tk-body" dir="rtl" dangerouslySetInnerHTML={{ __html: html }}/>
            {data.locked && <div className="absolute inset-x-0 bottom-0 h-32 rounded-b-2xl pointer-events-none" style={{ background: 'linear-gradient(transparent, var(--bg-0, #0c0c0c))' }}/>}
          </div>
          {data.locked && (
            <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-5 text-center" data-bank-talkhis-gate>
              <div className="font-display text-xl font-semibold text-ink">Baca {topics.length - 1} pembahasan lainnya, gratis</div>
              <p className="text-sm text-ink-muted mt-1.5 max-w-md mx-auto">Masuk dengan Google untuk membuka talkhis lengkap dan mengunduh PDF-nya. Tidak perlu bayar.</p>
              <button onClick={join} className="btn btn-gold text-sm px-5 py-3 mt-4 justify-center">Masuk & baca lengkap</button>
            </div>
          )}
          {!data.locked && (
            <div className="mt-6 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] p-5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 text-sm text-ink-muted"><b className="text-ink">Ujikan dirimu:</b> unggah bab ini ke AI Partner untuk kuis, flashcard, dan latihan syafawi dari teks aslinya.</div>
              <button onClick={() => navigate('/ai-partner')} className="btn btn-primary text-sm px-4 py-2.5 justify-center">Buka AI Partner</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const BankTalkhisPage = () => {
  const path = useRoute();
  const slug = path.replace(/^\/bank-talkhis\/?/, '').split('?')[0];
  return slug ? <BankTalkhisRead slug={decodeURIComponent(slug)}/> : <BankTalkhisList/>;
};

Object.assign(window, { BankTalkhisPage });
