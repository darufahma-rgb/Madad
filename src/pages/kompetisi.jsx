/* Halaman kompetisi agen antar kekeluargaan (/kompetisi).
   Pendaftaran agen memakai Program Mitra (affiliate-apply) dengan kode tautan berawalan kode kekeluargaan;
   papan skor dihitung server dari data asli (kompetisi-board, api/_lib/kompetisi.js).
   Nama event, tanggal, hadiah, dan daftar kekeluargaan ada di src/kompetisi-config.js. */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, KEKELUARGAAN, phaseAt } from '../kompetisi-config.js';

const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
const slugify = (name) => String(name || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 13).replace(/-+$/, '');

const api = async (action, body, authed) => {
  try {
    const opts = { method: 'POST', body: JSON.stringify(body || {}) };
    const r = authed && window.authFetch
      ? await window.authFetch(`/api/login?action=${action}`, opts)
      : await fetch(`/api/login?action=${action}`, { ...opts, headers: { 'Content-Type': 'application/json' } });
    return (await r.json().catch(() => null)) || { ok: false };
  } catch { return { ok: false, error: 'Tidak bisa terhubung. Cek koneksimu.' }; }
};

const splitTime = (ms) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(t / 86400), Math.floor((t % 86400) / 3600), Math.floor((t % 3600) / 60), t % 60];
};

const Countdown = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const { phase, target } = phaseAt(now);
  if (phase === 'done') {
    return <div className="text-gold-300 font-semibold" data-kompetisi-countdown="done">Kompetisi selesai. Pemenang diumumkan {KOMPETISI.resultLabel}.</div>;
  }
  const parts = splitTime(target - now);
  return (
    <div data-kompetisi-countdown={phase}>
      <div className="text-[11px] uppercase tracking-[0.2em] text-ink-muted mb-2">{phase === 'soon' ? 'Dimulai dalam' : 'Berakhir dalam'}</div>
      <div className="flex gap-2">
        {['Hari', 'Jam', 'Menit', 'Detik'].map((label, i) => (
          <div key={label} className="w-[68px] sm:w-20 rounded-xl border border-white/10 bg-black/30 py-2.5 text-center">
            <div className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">{String(parts[i]).padStart(2, '0')}</div>
            <div className="text-[10px] uppercase tracking-wider text-ink-soft mt-0.5">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const PODIUM = [
  { rank: 2, h: 'h-28 sm:h-32', ring: 'border-slate-300/40 bg-slate-300/[0.07]', text: 'text-slate-200' },
  { rank: 1, h: 'h-36 sm:h-44', ring: 'border-gold-400/60 bg-gold-500/[0.12]', text: 'text-gold-300' },
  { rank: 3, h: 'h-24 sm:h-28', ring: 'border-amber-700/50 bg-amber-700/[0.10]', text: 'text-amber-500' },
];

const STEPS = [
  ['Daftar jadi agen', 'Masuk pakai Google, pilih kekeluargaanmu, isi formulir singkat di halaman ini.'],
  ['Share tautanmu', 'Bagikan ke grup, status, dan teman. Ajak mereka nyobain Talqeeh gratis, bukan disuruh beli.'],
  ['Kumpulkan poin', 'Tiap teman yang daftar dan nyobain lewat tautanmu jadi poin. Papan skor diperbarui otomatis.'],
];

const RULES = [
  'Hanya akun baru yang dibuat selama kompetisi yang dihitung. Akun yang sudah ada tidak bisa pindah tautan.',
  'Poin terbesar dari teman yang benar-benar nyobain, yaitu sudah dapat hasil AI pertama.',
  'Akun palsu, email acak, atau banyak akun dari satu orang akan dicoret. Pendaftar di atas 40 akun per hari per agen dicek manual dulu. Keputusan panitia final.',
  'Share cukup sekali per grup dan ikuti aturan admin grup. Spam bisa didiskualifikasi.',
  'Agen tidak bisa mendaftar lewat tautannya sendiri.',
];

const FAQ = [
  ['Siapa yang boleh jadi agen?', 'Masisir yang punya akun Talqeeh. Pilih kekeluargaanmu waktu daftar, supaya poinmu juga tercatat untuk kekeluargaanmu.'],
  ['Teman yang aku ajak harus bayar?', 'Tidak. Daftar dan nyobain gratis. Kalau temanmu memutuskan membeli Paket Imtihan lewat tautanmu, kamu dapat poin tambahan.'],
  ['Apa arti "nyobain"?', 'Temanmu sudah mengunggah materi atau bertanya, dan mendapat hasil AI pertama di Talqeeh.'],
  ['Kapan hadiah dibayar?', `Pemenang diumumkan ${KOMPETISI.resultLabel} setelah pengecekan akun, lalu hadiah ditransfer ke DANA atau rekening yang kamu isi saat daftar mitra.`],
  ['Di mana lihat poinku?', 'Di halaman ini, setelah kamu masuk. Papan skor diperbarui otomatis tiap 5 menit. Angka kecil di bawah poin: daftar · nyobain · beli.'],
];

const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const inputCls = 'mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/50';

/* Panel agen: login → formulir pendaftaran (Program Mitra) → menunggu persetujuan → tautan + skor sendiri. */
const AgentPanel = ({ me, onChanged }) => {
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ kode: '', name: '', whatsapp: '', payout: '', suffix: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  const load = async () => {
    const d = await api('affiliate-me', {}, true);
    setData(d);
    if (d?.suggestedName) setForm(f => (f.name ? f : { ...f, name: d.suggestedName, suffix: f.suffix || slugify(d.suggestedName) }));
  };
  useEffect(() => { if (signedIn) load(); }, [signedIn]);

  const login = () => {
    try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/kompetisi', at: Date.now() })); } catch {}
    window.dispatchEvent(new CustomEvent('talqeeh:open-login', { detail: { keepPlan: false } }));
  };
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value, ...(k === 'name' && !f.suffixTouched ? { suffix: slugify(e.target.value) } : {}), ...(k === 'suffix' ? { suffixTouched: true } : {}) }));
  const team = KEKELUARGAAN.find(k => k.kode === form.kode);
  const slug = `${form.kode}-${slugify(form.suffix)}`;

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!team) { setErr('Pilih kekeluargaanmu dulu.'); return; }
    setBusy(true);
    const d = await api('affiliate-apply', {
      name: form.name, whatsapp: form.whatsapp, payout: form.payout, slug,
      channel: `Agen ${KOMPETISI.name} dari ${team.nama}: share ke grup dan teman.`,
    }, true);
    setBusy(false);
    if (!d?.ok) { setErr(d?.error || 'Gagal mendaftar. Coba lagi.'); return; }
    load(); onChanged && onChanged();
  };

  const box = 'rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.05] p-5';
  if (!signedIn) return (
    <div className={box}>
      <div className="font-semibold text-ink">Daftar jadi agen</div>
      <p className="text-sm text-ink-muted mt-1 mb-4">Masuk pakai Google dulu, lalu isi formulir singkat. Tautan agenmu langsung jadi setelah disetujui admin.</p>
      <button onClick={login} className="btn btn-primary px-6 py-3 text-sm" data-kompetisi-login>Masuk dengan Google</button>
    </div>
  );
  if (!data) return <div className={box}><p className="text-ink-muted text-sm">Memuat…</p></div>;
  if (!data.ok) return <div className={box}><p className="text-sm text-rose-300">{data.status === 'not_ready' ? 'Pendaftaran agen belum dibuka.' : 'Gagal memuat. Muat ulang halaman ini.'}</p></div>;

  const aff = data.affiliate;
  if (aff && aff.status === 'approved') {
    const link = `https://talqeeh.id/ajak/${aff.slug}`;
    const share = `Lagi siapin imtihan? Coba Talqeeh, teman belajar AI khusus Masisir. Foto diktatmu, langsung jadi ringkasan, talkhis, flashcard, sampai kuis. Daftar pakai Google, gratis buat nyobain: ${link}`;
    const inTeam = KEKELUARGAAN.some(k => aff.slug.startsWith(`${k.kode}-`));
    const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
    return (
      <div className={box} data-kompetisi-agen>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="font-semibold text-ink">Tautan agenmu</div>
          {me && <div className="text-sm text-ink-muted">Peringkat <b className="text-gold-300">#{me.rank}</b> · <b className="text-ink">{me.poin}</b> poin</div>}
        </div>
        <div className="mt-2 flex gap-2">
          <input readOnly value={link} className={`${inputCls} mt-0 text-sm`} onFocus={(e) => e.target.select()}/>
          <button onClick={copy} className="btn btn-ghost px-4 text-sm shrink-0">{copied ? 'Tersalin' : 'Salin'}</button>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener" className="btn btn-primary px-5 py-3 text-sm mt-3 inline-flex">Share ke WhatsApp</a>
        {me && <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          {[['Daftar', me.daftar], ['Nyobain', me.nyobain], ['Beli', me.beli]].map(([l, n]) => (
            <div key={l} className="rounded-xl border border-white/10 bg-black/20 py-2"><div className="font-display text-xl font-bold text-ink">{n}</div><div className="text-[11px] text-ink-muted">{l}</div></div>
          ))}
        </div>}
        {!inTeam && <p className="text-xs text-amber-300 mt-3">Kode tautanmu belum berawalan kode kekeluargaan, jadi belum masuk papan skor. Hubungi admin Talqeeh untuk dipindahkan.</p>}
      </div>
    );
  }
  if (aff && aff.status === 'pending') return (
    <div className={box}>
      <div className="font-semibold text-ink">Pendaftaranmu sedang diperiksa</div>
      <p className="text-sm text-ink-muted mt-1">Kode tautan: <b className="text-ink">{aff.slug}</b>. Biasanya disetujui dalam 1×24 jam, lalu tautanmu muncul di sini.</p>
    </div>
  );
  if (aff && aff.status === 'suspended') return <div className={box}><p className="text-sm text-ink-muted">Akun agenmu sedang dinonaktifkan. Hubungi admin Talqeeh.</p></div>;

  return (
    <form onSubmit={submit} className={`${box} space-y-4`} data-kompetisi-form>
      <div>
        <div className="font-semibold text-ink">Daftar jadi agen</div>
        {aff?.status === 'rejected' && <p className="text-sm text-amber-300 mt-1">Pendaftaran sebelumnya belum disetujui{aff.admin_note ? `: ${aff.admin_note}` : ''}. Perbaiki lalu kirim lagi.</p>}
      </div>
      <label className="block">
        <span className="text-sm text-ink">Kekeluargaan</span>
        <select value={form.kode} onChange={set('kode')} required className={inputCls} data-kompetisi-kekeluargaan>
          <option value="" disabled>Pilih kekeluargaanmu</option>
          {KEKELUARGAAN.map(k => <option key={k.kode} value={k.kode}>{k.nama}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="text-sm text-ink">Nama lengkap</span>
        <input value={form.name} onChange={set('name')} required minLength={3} maxLength={60} className={inputCls}/>
      </label>
      <label className="block">
        <span className="text-sm text-ink">Nomor WhatsApp</span>
        <input value={form.whatsapp} onChange={set('whatsapp')} required inputMode="tel" placeholder="6281234567890 atau 201xxxxxxxxx" className={inputCls}/>
      </label>
      <label className="block">
        <span className="text-sm text-ink">DANA atau rekening untuk hadiah</span>
        <input value={form.payout} onChange={set('payout')} required placeholder="Contoh: DANA 0812xxxx a.n. Ahmad" className={inputCls}/>
      </label>
      <label className="block">
        <span className="text-sm text-ink">Kode tautan</span>
        <div className="mt-1.5 flex items-center rounded-xl bg-white/5 border border-white/10 focus-within:border-emerald-500/50">
          <span className="pl-3.5 text-ink-muted text-sm whitespace-nowrap">talqeeh.id/ajak/{form.kode || '…'}-</span>
          <input value={form.suffix} onChange={set('suffix')} required className="flex-1 min-w-0 bg-transparent px-1 py-3 text-ink outline-none"/>
        </div>
        <span className="text-[11px] text-ink-soft">Huruf kecil, angka, atau strip. Tidak bisa diubah setelah disetujui.</span>
      </label>
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      <button disabled={busy} className="btn btn-primary px-6 py-3 text-sm disabled:opacity-60" data-kompetisi-submit>{busy ? 'Mengirim…' : 'Daftar jadi agen'}</button>
    </form>
  );
};

const KompetisiPage = () => {
  const ev = KOMPETISI;
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [board, setBoard] = useState(null);
  const loadBoard = async () => setBoard(await api('kompetisi-board', {}, signedIn));
  useEffect(() => { loadBoard(); }, [signedIn]);
  const rows = board?.ok ? board.agents : [];
  const teams = board?.ok ? board.teams.filter(t => t.poin > 0) : [];
  const updated = board?.updatedAt ? new Date(board.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) : '';
  const goDaftar = () => scrollTo('daftar');

  useEffect(() => {
    const prev = document.title;
    document.title = `${ev.name}: ${ev.tagline} | Talqeeh`;
    return () => { document.title = prev; };
  }, []);

  return (
    <div className="pb-16" data-kompetisi>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div aria-hidden className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(60% 80% at 85% 0%, rgba(62,207,142,0.18), transparent 60%), radial-gradient(50% 70% at 0% 100%, rgba(201,168,106,0.16), transparent 60%)' }}/>
        <div className="container-x relative py-10 md:py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-gold-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"/> {ev.startLabel} – {ev.endLabel}
            </div>
            <h1 className="font-display text-[44px] leading-[1.02] sm:text-6xl md:text-7xl font-bold text-ink mt-4 tracking-tight">{ev.name}</h1>
            <p className="text-lg sm:text-xl text-ink-muted mt-3">{ev.tagline}. Ajak teman nyobain Talqeeh, kumpulkan poin, rebut hadiah.</p>
            <div className="mt-5 flex items-baseline gap-2 flex-wrap">
              <span className="text-sm text-ink-muted">Total hadiah</span>
              <span className="font-display text-4xl sm:text-5xl font-bold text-emerald-300">{rp(ev.totalPrize)}</span>
            </div>
            <div className="mt-6"><Countdown/></div>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button onClick={goDaftar} className="btn btn-primary px-6 py-3.5 text-base font-semibold" data-kompetisi-cta>Daftar jadi agen</button>
              <button onClick={() => scrollTo('hadiah')} className="btn btn-ghost px-6 py-3.5 text-base">Lihat hadiah dan aturan</button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-x">
        {/* Daftar agen */}
        <section id="daftar" className="pt-10 scroll-mt-20 max-w-2xl">
          <AgentPanel me={board?.me} onChanged={loadBoard}/>
        </section>

        {/* Hadiah */}
        <section id="hadiah" className="pt-12 scroll-mt-20">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Hadiah</div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-ink">Podium agen terbaik</h2>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end mt-8 max-w-2xl" data-kompetisi-podium>
            {PODIUM.map(p => (
              <div key={p.rank} className="text-center">
                <div className={`font-display text-lg sm:text-2xl font-bold ${p.text}`}>{rp(ev.prizes[p.rank - 1])}</div>
                <div className="text-[11px] sm:text-xs text-ink-muted mb-2">Juara {p.rank}</div>
                <div className={`${p.h} rounded-t-2xl border ${p.ring} flex items-start justify-center pt-3`}>
                  <span className={`font-display text-4xl sm:text-5xl font-bold ${p.text}`}>{p.rank}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 max-w-2xl rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 sm:p-5 flex items-center gap-4">
            <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-300 whitespace-nowrap">{rp(ev.bonus.amount)}</div>
            <div className="text-sm text-ink-muted leading-relaxed">
              <b className="text-ink">Bonus target</b> untuk {ev.bonus.slots} agen pertama yang mengajak {ev.bonus.target} teman sampai nyobain Talqeeh. Juara juga tetap bisa dapat.
            </div>
          </div>
        </section>

        {/* Cara ikut */}
        <section className="pt-14">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Cara ikut</div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-ink">Tiga langkah jadi agen</h2>
          <div className="grid md:grid-cols-3 gap-3 mt-6">
            {STEPS.map(([title, d], i) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-200 font-bold flex items-center justify-center mb-3">{i + 1}</div>
                <div className="font-semibold text-ink">{title}</div>
                <div className="text-sm text-ink-muted mt-1 leading-relaxed">{d}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 max-w-2xl" data-kompetisi-poin>
            {[['Teman daftar', ev.points.signup], ['Teman nyobain', ev.points.tryout], ['Teman beli', ev.points.purchase]].map(([label, n], i) => (
              <div key={label} className="rounded-xl border border-white/10 bg-black/20 p-3 text-center">
                <div className="font-display text-2xl font-bold text-gold-300">{i ? '+' : ''}{n}</div>
                <div className="text-[11px] sm:text-xs text-ink-muted">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Klasemen */}
        <section id="klasemen" className="pt-14 scroll-mt-20">
          <div className="flex items-end justify-between gap-3 flex-wrap">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Klasemen</div>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-ink">Papan skor agen</h2>
            </div>
            <div className="text-xs text-ink-soft">{updated ? `Diperbarui ${updated} Kairo, otomatis tiap 5 menit` : 'Diperbarui otomatis tiap 5 menit'}</div>
          </div>
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 overflow-hidden" data-kompetisi-klasemen>
            <div className="grid grid-cols-[40px_1fr_auto] sm:grid-cols-[56px_1fr_auto] px-4 py-2.5 text-[11px] uppercase tracking-wider text-ink-soft border-b border-white/10">
              <span>#</span><span>Agen</span><span className="text-right">Poin</span>
            </div>
            {!board && <div className="px-4 py-8 text-center text-sm text-ink-muted">Memuat papan skor…</div>}
            {board && rows.length === 0 && (
              <div className="px-4 py-8 text-center">
                <div className="text-ink font-semibold">{board.ok ? `Poin mulai dihitung ${ev.startLabel}` : 'Papan skor belum bisa dimuat'}</div>
                <div className="text-sm text-ink-muted mt-1">Daftar jadi agen sekarang supaya namamu ada di papan skor sejak hari pertama.</div>
              </div>
            )}
            {rows.slice(0, 20).map((r, i) => (
              <div key={`${r.agen}-${i}`} className={`${r.me ? 'ring-1 ring-inset ring-emerald-400/50 ' : ''}grid grid-cols-[40px_1fr_auto] sm:grid-cols-[56px_1fr_auto] items-center px-4 py-3 border-b border-white/5 last:border-0 ${i < 3 ? 'bg-gold-500/[0.05]' : ''}`}>
                <span className={`font-display font-bold tabular-nums ${i === 0 ? 'text-gold-300' : i < 3 ? 'text-ink' : 'text-ink-muted'}`}>{i + 1}</span>
                <span className="min-w-0 flex items-center gap-2">
                  <span className="truncate text-ink font-medium">{r.agen}</span>
                  <span className="shrink-0 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-200">{r.kekeluargaan}</span>
                </span>
                <span className="text-right"><span className="font-display text-lg font-bold text-ink tabular-nums">{r.poin}</span><span className="block text-[10px] text-ink-soft tabular-nums">{r.daftar}·{r.nyobain}·{r.beli}</span></span>
              </div>
            ))}
          </div>
          {teams.length > 0 && (
            <div className="mt-4 flex gap-2 flex-wrap" data-kompetisi-tim>
              {teams.slice(0, 16).map((tm, i) => (
                <span key={tm.kode} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-ink-muted">
                  <b className="text-ink">{i + 1}. {tm.nama}</b> {tm.poin} poin
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Jadwal */}
        <section className="pt-14">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Jadwal</div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-ink">Timeline kompetisi</h2>
          <ol className="mt-6 relative border-l border-white/10 ml-2 space-y-5 max-w-2xl">
            {[
              ['Sekarang', 'Pendaftaran agen dibuka'],
              [ev.startLabel, 'Kompetisi dimulai, poin mulai dihitung'],
              [ev.endLabel, 'Kompetisi ditutup pukul 23.59 Kairo'],
              [ev.resultLabel, 'Pengecekan akun dan pengumuman pemenang'],
            ].map(([when, what]) => (
              <li key={when} className="pl-5 relative">
                <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400"/>
                <div className="text-sm font-semibold text-gold-300">{when}</div>
                <div className="text-ink">{what}</div>
              </li>
            ))}
          </ol>
        </section>

        {/* Aturan */}
        <section className="pt-14">
          <div className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-5 max-w-3xl">
            <div className="font-semibold text-ink mb-2">Aturan main</div>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-muted leading-relaxed">
              {RULES.map(r => <li key={r}>{r}</li>)}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="pt-14 max-w-3xl">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Tanya jawab</div>
          <div className="mt-2 divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.02]">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-ink font-medium">
                  {q}<span className="text-ink-soft transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA akhir */}
        <section className="pt-14">
          <div className="rounded-3xl border border-emerald-500/30 p-6 sm:p-8 text-center"
            style={{ background: 'linear-gradient(135deg, rgba(62,207,142,0.12), rgba(201,168,106,0.10))' }}>
            <div className="font-display text-2xl sm:text-3xl font-bold text-ink">Fastabiqul khairat antar kekeluargaan</div>
            <p className="text-ink-muted mt-2">Bantu teman siap imtihan, bawa nama kekeluargaanmu ke puncak klasemen.</p>
            <button onClick={goDaftar} className="btn btn-primary px-7 py-3.5 text-base font-semibold mt-5">Daftar jadi agen</button>
          </div>
        </section>
      </div>
    </div>
  );
};

Object.assign(window, { KompetisiPage });
