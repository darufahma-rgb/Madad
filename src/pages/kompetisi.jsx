/* Dauri Talqeeh (/kompetisi): liga mengajak teman belajar, antar kekeluargaan. Konsep & aturan: src/kompetisi-config.js.
   Pendaftaran agen memakai Program Mitra (affiliate-apply) dengan kode tautan berawalan kode kekeluargaan;
   papan skor dihitung server dari data asli (kompetisi-board, api/_lib/kompetisi.js).
   Nama event, tanggal, hadiah, dan daftar kekeluargaan juga ada di berkas konfigurasi itu. */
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

const { points, bonus, teamTop, minTeamAgents, minAgentTried } = KOMPETISI;

const STEPS = [
  ['Daftar dan pilih kekeluargaan', 'Masuk pakai Google lalu isi formulir singkat. Setelah disetujui, kamu dapat tautan sendiri.'],
  ['Ajak teman yang butuh', 'Kirim tautanmu ke teman sekelas atau serumah yang lagi kesulitan dengan muqarrarnya. Nyobainnya gratis.'],
  ['Temani sampai mereka bisa', 'Bantu mereka memakai materinya sendiri. Poinmu naik waktu mereka belajar, bukan waktu mereka sekadar daftar.'],
];

const SCORING = [
  [`+${points.tried}`, 'Teman nyobain', 'Dia memakai AI Talqeeh sampai dapat hasil pertamanya.'],
  [`+${points.returned}`, 'Teman balik belajar', 'Dia memakai AI lagi di hari yang lain.'],
  ['0', 'Cuma daftar, atau membeli', 'Daftar tanpa belajar tidak dihitung. Pembelian juga tidak menambah poin.'],
];

const RULES = [
  'Yang dihitung hanya akun baru yang dibuat lewat tautanmu selama kompetisi, dan pemakaian AI selama kompetisi.',
  `Poin kekeluargaan adalah jumlah poin ${teamTop} agen terbaiknya. Agen lain tetap berguna, karena siapa pun bisa masuk ${teamTop} besar.`,
  'Kalau skornya seri, yang lebih dulu mencapai skor itu yang menang.',
  `Syarat juara: kekeluargaan punya minimal ${minTeamAgents} agen yang berpoin, dan agen juara mengajak minimal ${minAgentTried} teman sampai nyobain. Hadiah yang tidak ada pemenang memenuhi syaratnya tidak dibagikan.`,
  `Satu orang satu akun. Akun palsu dan akun ganda dicoret. Lebih dari ${KOMPETISI.maxSignupsPerDay} pendaftar sehari dari satu agen tidak otomatis diberi poin dan dicek panitia.`,
  'Share cukup sekali per grup dan ikuti aturan adminnya. Spam atau janji palsu tentang Talqeeh bisa didiskualifikasi.',
  'Panitia memeriksa semua calon pemenang sebelum pengumuman. Keputusan panitia final.',
];

const FAQ = [
  ['Siapa yang boleh ikut?', 'Masisir yang punya akun Talqeeh. Kamu mewakili kekeluargaanmu sendiri, dan satu kekeluargaan boleh punya banyak agen.'],
  ['Temanku harus bayar?', 'Tidak. Temanmu bisa daftar dan nyobain gratis. Jatah gratisnya terbatas, jadi sarankan dia langsung memakai materi yang memang sedang dipelajari.'],
  ['Kalau temanku membeli paket?', 'Tidak ada pengaruhnya ke poin, supaya tidak ada yang merasa dipaksa membeli. Agen juga terdaftar di Program Mitra, jadi pembelian lewat tautanmu dihitung terpisah di sana.'],
  ['Kekeluargaanku kecil, bisa menang?', `Bisa. Yang dijumlahkan cuma ${teamTop} agen terbaik, jadi lima agen yang serius bisa mengalahkan tim yang jauh lebih ramai.`],
  ['Aku baru ikut di tengah jalan, masih sempat?', 'Masih. Agen bisa mendaftar selama kompetisi berlangsung, tapi poin baru dihitung setelah tautanmu aktif.'],
  ['Kekeluargaanku belum ada di pilihan', 'Hubungi admin Talqeeh supaya ditambahkan sebelum kamu mendaftar. Jangan memilih kekeluargaan lain, karena kodenya tidak bisa diganti setelah disetujui.'],
  ['Kapan hadiah dibayar?', `Pemenang diumumkan ${KOMPETISI.resultLabel}. Hadiah agen ditransfer ke DANA atau rekening yang diisi saat daftar, dan hadiah juara umum diserahkan ke kas kekeluargaan.`],
];
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const inputCls = 'mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/50';

/* Panel agen: login → formulir pendaftaran (Program Mitra) → menunggu persetujuan → tautan + skor sendiri. */
const AgentPanel = ({ me, bonusLeft = 0, onChanged }) => {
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
      <p className="text-sm text-ink-muted mt-1 mb-4">Masuk pakai Google dulu, lalu pilih kekeluargaanmu. Tautanmu aktif setelah disetujui admin.</p>
      <button onClick={login} className="btn btn-primary px-6 py-3 text-sm" data-kompetisi-login>Masuk dengan Google</button>
    </div>
  );
  if (!data) return <div className={box}><p className="text-ink-muted text-sm">Memuat…</p></div>;
  if (!data.ok) return <div className={box}><p className="text-sm text-rose-300">{data.status === 'not_ready' ? 'Pendaftaran agen belum dibuka.' : 'Gagal memuat. Muat ulang halaman ini.'}</p></div>;

  const aff = data.affiliate;
  if (aff && aff.status === 'approved') {
    const link = `https://talqeeh.id/ajak/${aff.slug}`;
    const team = KEKELUARGAAN.find(k => aff.slug.startsWith(`${k.kode}-`));
    const share = `Lagi belajar buat imtihan? Coba Talqeeh. Foto atau unggah diktatmu, nanti dibantu jadi ringkasan, flashcard, dan latihan soal. Gratis buat nyobain: ${link}${team ? `\n\nAku lagi ikut Dauri Talqeeh mewakili ${team.nama}. Kalau kamu nyobain lewat tautan ini, kekeluargaanku dapat poin 🙏` : ""}`;
    const inTeam = !!team;
    const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
    return (
      <div className={box} data-kompetisi-agen>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="font-semibold text-ink">Tautan agenmu</div>
          {me && me.poin > 0 && <div className="text-sm text-ink-muted">Peringkat <b className="text-gold-300">#{me.rank}</b> · <b className="text-ink">{me.poin}</b> poin</div>}
        </div>
        <div className="mt-2 flex gap-2">
          <input readOnly value={link} className={`${inputCls} mt-0 text-sm`} onFocus={(e) => e.target.select()}/>
          <button onClick={copy} className="btn btn-ghost px-4 text-sm shrink-0">{copied ? 'Tersalin' : 'Salin'}</button>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener" className="btn btn-primary px-5 py-3 text-sm mt-3 inline-flex">Share ke WhatsApp</a>
        {me && <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          {[['Daftar', me.daftar], ['Nyobain', me.nyobain], ['Balik belajar', me.balik]].map(([l, n]) => (
            <div key={l} className="rounded-xl border border-white/10 bg-black/20 py-2"><div className="font-display text-xl font-bold text-ink">{n}</div><div className="text-[11px] text-ink-muted">{l}</div></div>
          ))}
        </div>}
        {me && <div className="mt-4 space-y-1.5 text-sm text-ink-muted" data-kompetisi-saran>
          {me.poin > 0 && me.teamRank > 0 && <p>{me.kekeluargaan} sekarang di peringkat <b className="text-ink">#{me.teamRank}</b>.{me.rank > 1 ? ` Agen di atasmu unggul ${me.gap} poin.` : ""}</p>}
          {me.daftar > me.nyobain && <p>{me.daftar - me.nyobain} temanmu sudah daftar tapi belum nyobain. Temani mereka mencoba, poinnya langsung masuk.</p>}
          {me.bonus ? <p className="text-emerald-300">Kamu masuk daftar penerima bonus {rp(bonus.amount)}, menunggu pengecekan panitia.</p>
            : me.nyobain < bonus.target && bonusLeft > 0 && <p>{bonus.target - me.nyobain} teman lagi sampai nyobain untuk bonus {rp(bonus.amount)}. Sisa {bonusLeft} tempat.</p>}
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

const H2 = ({ children, note }) => (
  <div className="mb-6">
    <h2 className="font-display text-3xl md:text-4xl font-bold text-ink">{children}</h2>
    {note && <p className="text-ink-muted mt-2 max-w-2xl leading-relaxed">{note}</p>}
  </div>
);

const BoardRow = ({ rank, name, tag, sub, poin, me }) => (
  <li className={`flex items-center gap-3 px-4 py-3 border-b border-white/5 last:border-0 ${me ? 'bg-emerald-500/10' : ''}`}>
    <span className={`w-7 shrink-0 font-display font-bold tabular-nums ${rank === 1 ? 'text-gold-300' : 'text-ink-muted'}`}>{rank}</span>
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-2"><span className="truncate text-ink font-medium">{name}</span>{tag && <span className="shrink-0 text-xs text-emerald-200">{tag}</span>}{me && <span className="shrink-0 text-xs text-ink-muted">(kamu)</span>}</span>
      <span className="block text-xs text-ink-muted">{sub}</span>
    </span>
    <span className="font-display text-lg font-bold text-ink tabular-nums">{poin}</span>
  </li>
);

const Board = ({ title, note, rows, empty, ...rest }) => (
  <div {...rest}>
    <h3 className="font-semibold text-ink text-lg">{title}</h3>
    <p className="text-sm text-ink-muted mb-3">{note}</p>
    <div className="rounded-2xl border border-white/10 bg-black/30 overflow-hidden">
      {rows.length ? <ol>{rows}</ol> : <p className="px-4 py-8 text-center text-sm text-ink-muted">{empty}</p>}
    </div>
  </div>
);

const KompetisiPage = () => {
  const ev = KOMPETISI;
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [board, setBoard] = useState(null);
  const loadBoard = async () => setBoard(await api('kompetisi-board', {}, signedIn));
  useEffect(() => { loadBoard(); }, [signedIn]);
  const agents = board?.ok ? board.agents.filter(r => r.poin > 0) : [];
  const teams = board?.ok ? board.teams.filter(r => r.poin > 0) : [];
  const updated = board?.updatedAt ? new Date(board.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) : '';
  const empty = !board ? 'Memuat papan skor…' : !board.ok ? 'Papan skor belum bisa dimuat. Coba lagi sebentar.'
    : phaseAt(Date.now()).phase === 'soon' ? `Poin mulai dihitung ${ev.startLabel}.` : 'Belum ada poin. Jadilah yang pertama.';
  const goDaftar = () => scrollTo('daftar');

  useEffect(() => {
    const prev = document.title;
    document.title = `${ev.name}: ${ev.tagline} | Talqeeh`;
    return () => { document.title = prev; };
  }, []);

  return (
    <div className="pb-16" data-kompetisi>
      <section className="relative overflow-hidden border-b border-white/10 py-10 md:py-16">
        <div aria-hidden className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(60% 80% at 85% 0%, rgba(62,207,142,0.18), transparent 60%), radial-gradient(50% 70% at 0% 100%, rgba(201,168,106,0.16), transparent 60%)' }}/>
        <div className="container-x relative grid lg:grid-cols-[1.15fr_1fr] gap-10 items-center">
          <div>
            <p className="text-gold-300 font-medium">{ev.startLabel} sampai {ev.endLabel}</p>
            <h1 className="font-display text-[44px] leading-[1.02] sm:text-6xl md:text-7xl font-bold text-ink mt-2 tracking-tight">{ev.name}</h1>
            <p className="text-xl sm:text-2xl text-ink mt-4 leading-snug">Ajak temanmu belajar. Bawa kekeluargaanmu jadi juara.</p>
            <p className="text-ink-muted mt-3 leading-relaxed max-w-xl">Dauri artinya liga. Tiap teman yang mulai belajar lewat tautanmu menambah poin untukmu dan kekeluargaanmu. Total hadiah <b className="text-emerald-300">{rp(ev.totalPrize)}</b>.</p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button onClick={goDaftar} className="btn btn-primary px-6 py-3.5 text-base font-semibold" data-kompetisi-cta>{board?.me ? "Buka tautanmu" : "Daftar jadi agen"}</button>
              <button onClick={() => scrollTo('klasemen')} className="btn btn-ghost px-6 py-3.5 text-base">Lihat klasemen</button>
            </div>
          </div>
          <div className="lg:justify-self-end"><Countdown/></div>
        </div>
      </section>

      <div className="container-x">
        <section className="pt-12" data-kompetisi-cara>
          <H2 note="Yang menang bukan yang paling banyak menyebar link, tapi yang paling banyak membuat temannya benar-benar belajar.">Cara mengumpulkan poin</H2>
          <div className="grid lg:grid-cols-2 gap-8">
            <ol className="space-y-5">
              {STEPS.map(([title, d], i) => (
                <li key={title} className="flex gap-4">
                  <span className="w-9 h-9 shrink-0 rounded-full bg-emerald-500/20 text-emerald-200 font-bold flex items-center justify-center">{i + 1}</span>
                  <div><div className="font-semibold text-ink">{title}</div><p className="text-sm text-ink-muted mt-1 leading-relaxed">{d}</p></div>
                </li>
              ))}
            </ol>
            <div className="rounded-2xl bg-white/[0.04] px-5" data-kompetisi-poin>
              {SCORING.map(([n, title, d], i) => (
                <div key={title} className={`flex gap-4 py-4 ${i ? 'border-t border-white/10' : ''}`}>
                  <span className={`w-12 shrink-0 font-display text-3xl font-bold tabular-nums ${n === '0' ? 'text-ink-muted' : 'text-gold-300'}`}>{n}</span>
                  <div><div className="font-semibold text-ink">{title}</div><p className="text-sm text-ink-muted mt-0.5 leading-relaxed">{d}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="daftar" className="pt-14 scroll-mt-20 max-w-2xl">
          <AgentPanel me={board?.me} bonusLeft={board?.bonusLeft} onChanged={loadBoard}/>
        </section>

        <section id="hadiah" className="pt-14 scroll-mt-20">
          <H2 note={`Total ${rp(ev.totalPrize)}, dan hadiah terbesar untuk kekeluargaan.`}>Hadiah</H2>
          <div className="grid lg:grid-cols-2 gap-4" data-kompetisi-hadiah>
            <div className="rounded-2xl border border-gold-500/40 bg-gold-500/[0.10] p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="text-lg font-semibold text-ink">Juara umum kekeluargaan</div>
                <p className="text-sm text-ink-muted mt-1 leading-relaxed">Untuk kekeluargaan dengan jumlah poin {teamTop} agen terbaik paling tinggi. Masuk ke kas kekeluargaan.</p>
              </div>
              <div className="font-display text-5xl sm:text-6xl font-bold text-gold-300">{rp(ev.teamPrize)}</div>
            </div>
            <div className="rounded-2xl bg-white/[0.04] p-6">
              <div className="text-lg font-semibold text-ink">Agen terbaik</div>
              <ul className="mt-2">
                {ev.agentPrizes.map((n, i) => (
                  <li key={n} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="text-ink-muted">Juara {i + 1}</span><span className="font-display text-2xl font-bold text-ink">{rp(n)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 pt-4 border-t border-white/10 flex items-baseline justify-between gap-4">
                <p className="text-sm text-ink-muted leading-relaxed">Bonus untuk {bonus.slots} agen tercepat yang mengajak {bonus.target} teman sampai nyobain. Juara juga bisa dapat.</p>
                <span className="font-display text-2xl font-bold text-emerald-300 whitespace-nowrap">{rp(bonus.amount)}</span>
              </div>
            </div>
          </div>
        </section>

        <section id="klasemen" className="pt-14 scroll-mt-20" data-kompetisi-klasemen>
          <H2 note={`Dihitung dari data asli, diperbarui tiap 5 menit${updated ? `. Terakhir ${updated} waktu Kairo` : ''}.`}>Klasemen</H2>
          <div className="grid lg:grid-cols-2 gap-8 items-start">
            <Board data-kompetisi-tim title="Kekeluargaan" note={`Jumlah poin ${teamTop} agen terbaik`} empty={empty}
              rows={teams.map((r, i) => <BoardRow key={r.kode} rank={i + 1} name={r.nama} me={false} poin={r.poin}
                sub={r.layak ? `${r.berpoin} agen berpoin` : `${r.berpoin} agen berpoin, butuh ${minTeamAgents} untuk syarat juara`}/>)}/>
            <Board data-kompetisi-agenboard title="Agen" note="Poin dari teman yang diajak" empty={empty}
              rows={agents.slice(0, 20).map((r, i) => <BoardRow key={`${r.agen}-${i}`} rank={i + 1} name={r.agen} tag={r.kekeluargaan} me={r.me} poin={r.poin}
                sub={`${r.nyobain} nyobain, ${r.balik} balik belajar`}/>)}/>
          </div>
        </section>

        <section className="pt-14 grid lg:grid-cols-2 gap-10">
          <div>
            <H2>Jadwal</H2>
            <dl className="space-y-4">
              {[
                ['Sekarang', 'Pendaftaran agen dibuka. Ajak minimal dua teman sekekeluargaan jadi agen.'],
                [ev.startLabel, 'Kompetisi dimulai dan poin mulai dihitung.'],
                [ev.endLabel, 'Kompetisi ditutup pukul 23.59 waktu Kairo.'],
                [ev.resultLabel, 'Pemenang diumumkan setelah pengecekan akun.'],
              ].map(([when, what]) => (
                <div key={when} className="flex gap-4"><dt className="w-28 shrink-0 font-semibold text-gold-300">{when}</dt><dd className="text-ink">{what}</dd></div>
              ))}
            </dl>
          </div>
          <div>
            <H2>Aturan main</H2>
            <ul className="list-disc pl-5 space-y-2 text-ink-muted leading-relaxed">{RULES.map(r => <li key={r}>{r}</li>)}</ul>
          </div>
        </section>

        <section className="pt-14 max-w-3xl">
          <H2>Tanya jawab</H2>
          <div className="divide-y divide-white/10 rounded-2xl bg-white/[0.03]">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-ink font-medium">
                  {q}<span aria-hidden className="text-ink-soft transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
          <button onClick={goDaftar} className="btn btn-primary px-7 py-3.5 text-base font-semibold mt-8">{board?.me ? "Buka tautanmu" : "Daftar jadi agen"}</button>
        </section>
      </div>
    </div>
  );
};

Object.assign(window, { KompetisiPage });