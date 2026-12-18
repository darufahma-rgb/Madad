/* Misi agen Piala Talqeeh: kartu di halaman /kompetisi (MisiAgen) dan pemeriksaan screenshot di Admin > Mitra (AdminMisi).
   Server: kompetisi-misi-me & kompetisi-misi-kirim (api/login.js), kompetisi-misi-list & -review (api/admin-members.js). */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, phaseAt } from './kompetisi-config.js';

const { misi } = KOMPETISI;
const KUNCI_AJAK = 'piala_ajak';

// Kode agen yang mengajak (?ajak=ksw-1), disimpan supaya tidak hilang saat login Google.
export const simpanAjak = (path) => {
  const kode = new URLSearchParams(String(path || '').split('?')[1] || '').get('ajak') || '';
  if (/^[a-z0-9]{2,10}-[1-9]$/.test(kode)) { try { localStorage.setItem(KUNCI_AJAK, kode); } catch {} }
};
export const bacaAjak = () => { try { return localStorage.getItem(KUNCI_AJAK) || ''; } catch { return ''; } };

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

const FormShare = ({ awal, api, onDone }) => {
  const [tempat, setTempat] = useState(() => Array.from({ length: misi.tempat }, (_, i) => awal?.[i] || ''));
  const [foto, setFoto] = useState([]);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const pilih = async (e) => {
    const files = [...e.target.files].slice(0, 5 - foto.length); e.target.value = '';
    if (!files.length) return;
    setErr(''); setBusy('foto');
    try { const baru = await Promise.all(files.map(kecilkan)); setFoto(f => [...f, ...baru].slice(0, 5)); } catch (x) { setErr(x.message); }
    setBusy('');
  };
  const kirim = async (e) => {
    e.preventDefault(); setErr('');
    if (!foto.length) { setErr('Unggah minimal 1 screenshot.'); return; }
    setBusy('kirim');
    const d = await api('kompetisi-misi-kirim', { places: tempat, photos: foto.map(f => f.split(',')[1]) }, true);
    setBusy('');
    if (!d?.ok) { setErr(d?.error || 'Gagal mengirim. Coba lagi.'); return; }
    onDone(d.hariIni);
  };
  return (
    <form onSubmit={kirim} className="mt-4 space-y-4" data-misi-form>
      <fieldset>
        <legend className="text-sm text-ink">Kamu share ke mana saja hari ini?</legend>
        <div className="mt-1.5 grid sm:grid-cols-2 gap-2">
          {tempat.map((v, i) => <input key={i} value={v} required maxLength={80} aria-label={`Tempat ${i + 1}`} onChange={(e) => setTempat(t => t.map((x, n) => (n === i ? e.target.value : x)))}
            placeholder={['Grup angkatan 2024', 'Grup kekeluargaan', 'Status WhatsApp', 'Story Instagram', 'Chat pribadi ke Ahmad'][i] || `Tempat ${i + 1}`} className={input}/>)}
        </div>
      </fieldset>
      <div>
        <p className="text-sm text-ink">Screenshot buktinya (1 sampai 5 gambar)</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {foto.map((f, i) => (
            <span key={i} className="relative block h-24 w-16">
              <img src={f} alt={`Screenshot ${i + 1}`} className="h-full w-full rounded-lg object-cover"/>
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
      <button disabled={!!busy} className="btn btn-primary !px-6 !py-3.5 !text-base disabled:opacity-60" data-misi-kirim>{busy === 'kirim' ? 'Mengirim…' : 'Kirim misi hari ini'}</button>
    </form>
  );
};

/* Kartu misi untuk agen yang sudah disetujui. `api` = pemanggil /api/login di halaman kompetisi. */
export const MisiAgen = ({ slug, me, siap, api }) => {
  const [data, setData] = useState(null);
  const [ganti, setGanti] = useState(false);
  const [tersalin, setTersalin] = useState(false);
  const { phase } = phaseAt(Date.now());
  useEffect(() => { if (siap) api('kompetisi-misi-me', {}, true).then(setData); }, [siap]);
  if (!siap) return null;
  const h = data?.hariIni, terkirim = (d) => { setGanti(false); setData(x => ({ ...x, hariIni: d, menunggu: (x?.menunggu || 0) + (h?.status === 'pending' ? 0 : 1) })); };
  const tautan = `https://talqeeh.id/kompetisi?ajak=${slug}`;
  const ajakan = `Jadi agen kekeluargaanmu di ${KOMPETISI.name} yuk! Liga belajar antar kekeluargaan Masisir, total hadiah Rp${KOMPETISI.totalPrize.toLocaleString('id-ID')}. Tiap kekeluargaan cuma punya ${KOMPETISI.teamSlots} slot: ${tautan}`;
  const salin = async () => { try { await navigator.clipboard.writeText(tautan); setTersalin(true); setTimeout(() => setTersalin(false), 1500); } catch {} };
  return (
    <div className="mt-4 rounded-2xl bg-white/[0.05] p-5 sm:p-6" data-misi>
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h3 className="text-xl font-bold text-ink">Misi agen</h3>
        {me && <p className="text-sm text-ink-muted"><b className="text-ink">{me.poin}</b> poin agen</p>}
      </div>
      <section className="mt-5" data-misi-share={h?.status || phase}>
        <div className="flex items-start justify-between gap-4">
          <div><h4 className="font-bold text-ink">Share tautanmu ke {misi.tempat} tempat</h4>
            <p className="mt-0.5 text-ink-muted leading-relaxed">Sekali sehari. Boleh grup, status, story, atau chat pribadi. Grup yang sama maksimal sekali dalam {misi.jedaHari} hari.</p></div>
          <Poin n={misi.share}/>
        </div>
        {phase === 'soon' ? <p className="mt-3 text-ink">Misi pertama dibuka {KOMPETISI.startLabel}.</p>
          : phase === 'done' ? <p className="mt-3 text-ink">Misi sudah ditutup.</p>
          : !data ? <p className="mt-3 text-sm text-ink-muted">Memuat…</p>
          : !data.ok ? <p className="mt-3 text-sm text-rose-300">{data.error || 'Misi belum bisa dimuat. Muat ulang halaman ini.'}</p>
          : h?.status === 'approved' ? <p className="mt-3 font-semibold text-emerald-400">Misi hari ini selesai. Lanjut lagi besok.</p>
          : h?.status === 'pending' && !ganti ? <p className="mt-3 text-ink">Kirimanmu sedang diperiksa. <button type="button" onClick={() => setGanti(true)} className="underline underline-offset-2 text-emerald-400">Ganti kiriman</button></p>
          : <>{h?.status === 'rejected' && <p className="mt-3 text-sm text-amber-300">Kiriman hari ini belum diterima{h.alasan ? `: ${h.alasan}` : ''}. Perbaiki dan kirim lagi sebelum pukul 00.00 Kairo.</p>}
            <FormShare awal={h?.tempat} api={api} onDone={terkirim}/></>}
        {data?.ok && (data.disetujui + data.menunggu + data.ditolak) > 0 && <p className="mt-3 text-sm text-ink-muted">{data.disetujui} hari disetujui, {data.menunggu} menunggu diperiksa{data.ditolak ? `, ${data.ditolak} ditolak` : ''}.</p>}
      </section>
      {phase !== 'done' && <section className="mt-6" data-misi-ajak>
        <div className="flex items-start justify-between gap-4">
          <div><h4 className="font-bold text-ink">Ajak agen lain</h4>
            <p className="mt-0.5 text-ink-muted leading-relaxed">Boleh dari kekeluargaan mana pun. Poin masuk setelah dia disetujui dan 1 temannya nyobain.{me?.ajak ? ` Sudah ${me.ajak} agen.` : ''}</p></div>
          <Poin n={misi.ajak}/>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(ajakan)}`} target="_blank" rel="noopener" className="btn btn-ghost px-4 text-sm">Ajak lewat WhatsApp</a>
          <button type="button" onClick={salin} className="btn btn-ghost px-4 text-sm">{tersalin ? 'Tersalin' : 'Salin tautan ajakan'}</button>
        </div>
      </section>}
    </div>
  );
};

/* Admin > Mitra: setujui atau tolak misi share. `call` = mitraAdminCall. */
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
        <span className="text-xs text-ink-muted">Misi {new Date(`${m.day}T12:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}, dikirim {new Date(m.submitted_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })} Kairo{m.status === 'pending' ? '' : m.status === 'approved' ? ' · disetujui' : ' · ditolak'}</span>
      </div>
      <div className="flex gap-2 flex-wrap">{m.photos.map((p, i) => (p
        ? <a key={i} href={p} target="_blank" rel="noopener noreferrer"><img src={p} loading="lazy" alt={`Screenshot ${i + 1} dari ${m.agen}`} className="h-40 w-24 rounded-lg object-cover object-top border border-white/10"/></a>
        : <span key={i} className="grid h-40 w-24 place-items-center rounded-lg border border-white/10 text-center text-xs text-ink-muted">Gambar tidak ada</span>))}</div>
      <ol className="list-decimal pl-5 text-sm text-ink-muted">{m.places.map((p, i) => <li key={i}>{p}{m.ulang.includes(p) && <b className="text-amber-300"> (dipakai lagi dalam {misi.jedaHari} hari)</b>}</li>)}</ol>
      {m.reject_reason && <p className="text-xs text-ink-muted">Alasan ditolak: {m.reject_reason}</p>}
      <div className="flex gap-2 flex-wrap items-center">
        {m.status !== 'approved' && <button type="button" disabled={!!busy} onClick={() => putuskan(m, true)} className="btn btn-primary text-xs px-3 py-1.5">Setujui (+{misi.share})</button>}
        {m.status !== 'rejected' && <>
          <button type="button" disabled={!!busy} onClick={() => putuskan(m, false)} className="text-xs px-3 py-1.5 rounded-lg border border-rose-400/40 text-rose-200 hover:bg-rose-500/10">Tolak</button>
          <input value={alasan[m.id] || ''} maxLength={80} onChange={e => setAlasan(a => ({ ...a, [m.id]: e.target.value }))} placeholder="Alasan kalau ditolak (dibaca agen)" aria-label="Alasan penolakan"
            className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-emerald-400/50"/>
        </>}
      </div>
    </div>
  );
  return (
    <div className="card-glass p-5 space-y-3" data-admin-misi-kartu>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="text-sm text-ink font-medium">Misi agen {KOMPETISI.name}{tunggu.length > 0 && <span className="ml-2 rounded-full border border-amber-400/40 px-2 py-0.5 text-[11px] text-amber-200">{tunggu.length} menunggu</span>}</div>
        <button type="button" onClick={load} className="text-xs text-emerald-300 underline underline-offset-2">Muat ulang</button>
      </div>
      {err && <p className="text-xs text-amber-300" role="alert">{err}</p>}
      {data && !data.siap && <p className="text-xs text-amber-300">Misi belum dibuka. Jalankan <span className="font-mono">migrations/kompetisi_misi.sql</span> sekali di Supabase SQL Editor.</p>}
      {data?.siap && !tunggu.length && <p className="text-xs text-ink-muted">Tidak ada misi yang menunggu diperiksa.</p>}
      {tunggu.map(baris)}
      {selesai.length > 0 && <button type="button" onClick={() => setRiwayat(r => !r)} className="text-xs text-ink-muted underline underline-offset-2">{riwayat ? 'Tutup riwayat' : `Lihat ${selesai.length} yang sudah diperiksa`}</button>}
      {riwayat && selesai.map(baris)}
    </div>
  );
};
