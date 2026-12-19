/* Misi peserta Piala Talqeeh: kartu di halaman /kompetisi (MisiPeserta) dan riwayatnya di Admin > Mitra (AdminMisi).
   Screenshot diperiksa otomatis di server saat dikirim: tanggal file aslinya, lalu isinya dibaca AI.
   Server: kompetisi-misi-me & kompetisi-misi-kirim (api/login.js), kompetisi-misi-list & -review (api/admin-members.js). */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, cairoDay, phaseAt } from './kompetisi-config.js';

const { misi } = KOMPETISI;
const KUNCI_AJAK = 'piala_ajak';

// Kode peserta yang mengajak (?ajak=ksw-1), disimpan supaya tidak hilang saat login Google.
export const simpanAjak = (path) => {
  const kode = new URLSearchParams(String(path || '').split('?')[1] || '').get('ajak') || '';
  if (/^[a-z0-9]{2,10}-[1-9]\d{0,2}$/.test(kode)) { try { localStorage.setItem(KUNCI_AJAK, kode); } catch {} }
};
export const bacaAjak = () => { try { return localStorage.getItem(KUNCI_AJAK) || ''; } catch { return ''; } };

/* Tanggal screenshot dari file aslinya, dibaca sebelum diperkecil (memperkecil membuang metadatanya): EXIF di dalam file,
   lalu tanggal di nama file (Screenshot_20261223-...), lalu tanggal file di HP. */
const tglSah = (y, m, d) => (+m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 ? `${y}-${m}-${d}` : '');
export const tanggalFile = async (file) => {
  let isi = '';
  try { isi = new TextDecoder('latin1').decode(await file.slice(0, 262144).arrayBuffer()); } catch {}
  const exif = isi.match(/(20\d\d):(\d\d):(\d\d) \d\d:\d\d:\d\d/), nama = String(file.name || '').match(/(?:^|\D)(20[2-9]\d)[-_.]?(\d\d)[-_.]?(\d\d)(?!\d)/);
  return (exif && tglSah(exif[1], exif[2], exif[3])) || (nama && tglSah(nama[1], nama[2], nama[3])) || cairoDay(file.lastModified || Date.now());
};

// Screenshot diperkecil di browser: JPEG, sisi terpanjang 1280 px, di bawah 650 KB.
const kecilkan = (file) => new Promise((resolve, reject) => {
  const src = URL.createObjectURL(file), img = new Image();
  const gagal = () => { URL.revokeObjectURL(src); reject(new Error(`${file.name || 'Gambar'} tidak bisa dibuka. Pakai screenshot JPG atau PNG.`)); };
  img.onerror = gagal;
  img.onload = () => {
    const c = document.createElement('canvas');
    let sisi = 1280, mutu = 0.75, hasil = '';
    for (let i = 0; i < 5; i++) {
      const r = Math.min(1, sisi / Math.max(img.width, img.height));
      c.width = Math.max(1, Math.round(img.width * r)); c.height = Math.max(1, Math.round(img.height * r));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
      hasil = c.toDataURL('image/jpeg', mutu);
      if (hasil.length * 0.75 < 650 * 1024) { URL.revokeObjectURL(src); resolve(hasil); return; }
      sisi *= 0.8; mutu -= 0.08;
    }
    gagal();
  };
  img.src = src;
});

const Poin = ({ n }) => <span className="shrink-0 rounded-md bg-emerald-500/15 px-2.5 py-1 text-[15px] font-extrabold text-emerald-400">+{n}</span>;
const input = 'w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/60';

const FormShare = ({ api, onDone }) => {
  const [foto, setFoto] = useState([]);   // [{ src, tgl }]
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const hariIni = cairoDay(Date.now());
  const pilih = async (e) => {
    const files = [...e.target.files].slice(0, 5 - foto.length); e.target.value = '';
    if (!files.length) return;
    setErr(''); setBusy('foto');
    try { const baru = await Promise.all(files.map(async (f) => ({ tgl: await tanggalFile(f), src: await kecilkan(f) }))); setFoto(f => [...f, ...baru].slice(0, 5)); } catch (x) { setErr(x.message); }
    setBusy('');
  };
  const kirim = async (e) => {
    e.preventDefault(); setErr('');
    if (!foto.length) { setErr('Unggah minimal 1 screenshot.'); return; }
    setBusy('kirim');
    const d = await api('kompetisi-misi-kirim', { photos: foto.map(f => f.src.split(',')[1]), dates: foto.map(f => f.tgl) }, true);
    setBusy('');
    if (!d?.ok) { setErr(d?.error || 'Gagal mengirim. Coba lagi.'); return; }
    onDone(d.hariIni);
  };
  return (
    <form onSubmit={kirim} className="mt-4 space-y-4" data-misi-form>
      <div>
        <p className="text-ink">Unggah screenshot buktinya</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">
          <li>Diambil hari ini, paling banyak 5 gambar.</li>
          <li>Nama grup atau kontaknya dan linkmu ikut terlihat.</li>
          <li>Satu gambar boleh memuat beberapa tempat.</li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          {foto.map((f, i) => (
            <span key={i} className="relative block w-16">
              <img src={f.src} alt={`Screenshot ${i + 1}`} className={`h-24 w-full rounded-lg object-cover ${f.tgl === hariIni ? '' : 'opacity-40'}`}/>
              {f.tgl !== hariIni && <span className="mt-1 block text-xs leading-tight text-rose-300">Bukan hari ini</span>}
              <button type="button" aria-label={`Hapus screenshot ${i + 1}`} onClick={() => setFoto(x => x.filter((_, n) => n !== i))} className="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-rose-500 text-base font-bold leading-none text-[#ffffff]">×</button>
            </span>
          ))}
          {foto.length < 5 && (
            <label className="grid h-24 min-w-[4rem] cursor-pointer place-items-center rounded-lg border border-dashed border-white/25 px-4 text-sm text-ink-muted hover:border-emerald-500/60 focus-within:border-emerald-500/60">
              {busy === 'foto' ? 'Memuat…' : foto.length ? 'Tambah' : 'Pilih gambar'}
              <input type="file" accept="image/*" multiple onChange={pilih} disabled={!!busy} className="sr-only" data-misi-foto/>
            </label>
          )}
        </div>
      </div>
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      <button disabled={!!busy} className="btn btn-primary !px-6 !py-3.5 !text-base disabled:opacity-60" data-misi-kirim>{busy === 'kirim' ? 'Memeriksa screenshot…' : 'Kirim misi hari ini'}</button>
    </form>
  );
};

/* Kartu misi untuk peserta. `api` = pemanggil /api/login di halaman kompetisi. */
export const MisiPeserta = ({ slug, tim, me, siap, api }) => {
  const [data, setData] = useState(null);
  const [tersalin, setTersalin] = useState(false);
  const { phase } = phaseAt(Date.now());
  useEffect(() => { if (siap) api('kompetisi-misi-me', {}, true).then(setData); }, [siap]);
  if (!siap) return null;
  const h = data?.hariIni, terkirim = (d) => setData(x => ({ ...x, hariIni: d, disetujui: (x?.disetujui || 0) + 1 }));
  const tautan = `https://talqeeh.id/kompetisi?ajak=${slug}`;
  const ajakan = `Ayo ikut ${KOMPETISI.name} dan bela ${tim}! Lomba belajar antar kekeluargaan Masisir, total hadiah Rp${KOMPETISI.totalPrize.toLocaleString('id-ID')}. Semua boleh ikut, dan poin kita dijumlahkan. Daftar di sini: ${tautan}`;
  const salin = async () => { try { await navigator.clipboard.writeText(tautan); setTersalin(true); setTimeout(() => setTersalin(false), 1500); } catch {} };
  return (
    <div className="mt-3 sm:mt-4 rounded-2xl bg-[#f8efda] p-4 sm:p-6" data-misi>
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h3 className="text-xl font-bold text-ink">Misimu</h3>
        {me && <p className="text-sm text-ink-muted"><b className="text-ink">{me.poin}</b> poin peserta</p>}
      </div>
      <section className="mt-3 sm:mt-5" data-misi-share={h?.status || phase}>
        <div className="flex items-start justify-between gap-4">
          <div><h4 className="font-bold text-ink">Share linkmu ke {misi.tempat} tempat</h4>
            <p className="mt-0.5 text-sm sm:text-base text-ink-muted leading-snug sm:leading-relaxed">Sekali sehari. Boleh grup, status, story, atau chat pribadi. Grup yang sama maksimal sekali dalam {misi.jedaHari} hari.</p></div>
          <Poin n={misi.share}/>
        </div>
        {phase === 'soon' ? <p className="mt-3 text-ink">Misi pertama dibuka {KOMPETISI.startLabel}.</p>
          : phase === 'done' ? <p className="mt-3 text-ink">Misi sudah ditutup.</p>
          : !data ? <p className="mt-3 text-sm text-ink-muted">Memuat…</p>
          : !data.ok ? <p className="mt-3 text-sm text-rose-300">{data.error || 'Misi belum bisa dimuat. Muat ulang halaman ini.'}</p>
          : h?.status === 'approved' ? <p className="mt-3 font-semibold text-emerald-400">Misi hari ini selesai, +{misi.share} poin. Lanjut lagi besok.</p>
          : <>{h?.status === 'rejected' && <p className="mt-3 text-sm text-amber-300">Misi hari ini dibatalkan panitia{h.alasan ? `: ${h.alasan}` : ''}. Kamu bisa mengirim lagi sebelum pukul 00.00 Kairo.</p>}
            <FormShare api={api} onDone={terkirim}/></>}
        {data?.ok && data.disetujui > 0 && <p className="mt-3 text-sm text-ink-muted">{data.disetujui} hari selesai, {data.disetujui * misi.share} poin. Papan skor diperbarui tiap 5 menit.</p>}
      </section>
      {phase !== 'done' && <section className="mt-4 sm:mt-6" data-misi-ajak>
        <div className="flex items-start justify-between gap-4">
          <div><h4 className="font-bold text-ink">Ajak teman gabung ke {tim}</h4>
            <p className="mt-0.5 text-sm sm:text-base text-ink-muted leading-snug sm:leading-relaxed">Poin semua peserta {tim} dijumlahkan, jadi makin banyak yang ikut makin kuat. Kamu dapat poin setelah 1 temannya nyobain.{me?.ajak ? ` Sudah ${me.ajak} orang.` : ''}</p></div>
          <Poin n={misi.ajak}/>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(ajakan)}`} target="_blank" rel="noopener" className="btn btn-ghost px-4 text-sm">Ajak lewat WhatsApp</a>
          <button type="button" onClick={salin} className="btn btn-ghost px-4 text-sm">{tersalin ? 'Tersalin' : 'Salin link ajakan'}</button>
        </div>
      </section>}
    </div>
  );
};

/* Admin > Mitra: riwayat misi share yang disetujui otomatis; admin bisa membatalkan. `call` = mitraAdminCall. */
export const AdminMisi = ({ call }) => {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [alasan, setAlasan] = useState({});
  const [busy, setBusy] = useState('');
  const [riwayat, setRiwayat] = useState(false);
  const load = () => call('kompetisi-misi-list').then(d => { setData(d); setErr(''); }).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const putuskan = async (m, approve) => {
    setBusy(m.id); setErr('');
    try { await call('kompetisi-misi-review', { id: m.id, approve, reason: alasan[m.id] || '', submittedAt: m.submitted_at }); await load(); }
    catch (e) { await load(); setErr(e.message); }
    setBusy('');
  };
  const tunggu = (data?.misi || []).filter(m => m.status === 'pending'), selesai = (data?.misi || []).filter(m => m.status !== 'pending');
  const baris = (m) => (
    <div key={m.id} className="rounded-xl border border-white/10 p-4 space-y-3" data-admin-misi={m.status}>
      <div className="flex items-baseline justify-between gap-3 flex-wrap text-sm">
        <span className="text-ink font-medium">{m.agen} <span className="font-mono text-xs text-ink-muted">{m.slug}</span></span>
        <span className="text-xs text-ink-muted">Misi {new Date(`${m.day}T12:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}, dikirim {new Date(m.submitted_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })} Kairo{m.status === 'pending' ? '' : m.status === 'approved' ? ' · disetujui' : ' · dibatalkan'}</span>
      </div>
      <div className="flex gap-2 flex-wrap">{m.photos.map((p, i) => (p
        ? <a key={i} href={p} target="_blank" rel="noopener noreferrer"><img src={p} loading="lazy" alt={`Screenshot ${i + 1} dari ${m.agen}`} className="h-40 w-24 rounded-lg object-cover object-top border border-white/10"/></a>
        : <span key={i} className="grid h-40 w-24 place-items-center rounded-lg border border-white/10 text-center text-xs text-ink-muted">Gambar tidak ada</span>))}</div>
      <ol className="list-decimal pl-5 text-sm text-ink-muted">{m.places.map((p, i) => <li key={i}>{p}{m.ulang.includes(p) && <b className="text-amber-300"> (dipakai lagi dalam {misi.jedaHari} hari)</b>}</li>)}</ol>
      {m.reject_reason && <p className="text-xs text-ink-muted">Alasan: {m.reject_reason}</p>}
      <div className="flex gap-2 flex-wrap items-center">
        {m.status !== 'approved' && <button type="button" disabled={!!busy} onClick={() => putuskan(m, true)} className="btn btn-primary text-xs px-3 py-1.5">Setujui (+{misi.share})</button>}
        {m.status !== 'rejected' && <>
          <button type="button" disabled={!!busy} onClick={() => putuskan(m, false)} className="text-xs px-3 py-1.5 rounded-lg border border-rose-400/40 text-rose-200 hover:bg-rose-500/10">{m.status === 'approved' ? 'Batalkan poinnya' : 'Tolak'}</button>
          <input value={alasan[m.id] || ''} maxLength={80} onChange={e => setAlasan(a => ({ ...a, [m.id]: e.target.value }))} placeholder="Alasan (dibaca peserta)" aria-label="Alasan"
            className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-emerald-400/50"/>
        </>}
      </div>
    </div>
  );
  return (
    <div className="card-glass p-5 space-y-3" data-admin-misi-kartu>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="text-sm text-ink font-medium">Misi peserta {KOMPETISI.name}{tunggu.length > 0 && <span className="ml-2 rounded-full border border-amber-400/40 px-2 py-0.5 text-[11px] text-amber-200">{tunggu.length} menunggu</span>}</div>
        <button type="button" onClick={load} className="text-xs text-emerald-300 underline underline-offset-2">Muat ulang</button>
      </div>
      {err && <p className="text-xs text-amber-300" role="alert">{err}</p>}
      {data && !data.siap && <p className="text-xs text-amber-300">Misi belum dibuka. Jalankan <span className="font-mono">migrations/kompetisi_misi.sql</span> sekali di Supabase SQL Editor.</p>}
      {data?.siap && !tunggu.length && <p className="text-xs text-ink-muted">Screenshot diperiksa otomatis: tanggal filenya, lalu isinya dibaca AI. Kamu hanya perlu membuka riwayat kalau ada yang mencurigakan.</p>}
      {tunggu.map(baris)}
      {selesai.length > 0 && <button type="button" onClick={() => setRiwayat(r => !r)} className="text-xs text-ink-muted underline underline-offset-2">{riwayat ? 'Tutup riwayat' : `Lihat ${selesai.length} kiriman terakhir`}</button>}
      {riwayat && selesai.map(baris)}
    </div>
  );
};
