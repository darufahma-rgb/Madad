/* Dauri Talqeeh (/kompetisi): liga mengajak teman belajar, antar kekeluargaan. Konsep & aturan: src/kompetisi-config.js.
   Pendaftaran agen memakai Program Mitra (affiliate-apply) dengan kode tautan berawalan kode kekeluargaan;
   papan skor dihitung server dari data asli (kompetisi-board, api/_lib/kompetisi.js).
   Nama event, tanggal, hadiah, dan daftar kekeluargaan juga ada di berkas konfigurasi itu.
   Tampilan bertema panggung adu pintar: gambar panggung, podium, dan lencana tim hasil render 3D sendiri
   (public/assets/dauri). Seluruh halaman memakai warna panggung yang tetap, sama di tema gelap dan terang. */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, KEKELUARGAAN, phaseAt } from '../kompetisi-config.js';
import { Lencana, MALAM } from '../kompetisi-art.jsx';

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
    return <p className="text-xl font-bold text-[#ffd257]" data-kompetisi-countdown="done">Arena sudah ditutup. Pemenang diumumkan {KOMPETISI.resultLabel}.</p>;
  }
  const parts = splitTime(target - now);
  return (
    <div data-kompetisi-countdown={phase}>
      <p className="font-semibold text-[#ffffff]">{phase === 'soon' ? 'Arena dibuka dalam' : 'Sisa waktu'}</p>
      <div className="mt-2 flex gap-5 sm:gap-7">
        {['hari', 'jam', 'menit', 'detik'].map((label, i) => (
          <div key={label}>
            <div className="dauri-judul text-5xl sm:text-6xl text-[#ffc72c] tabular-nums min-w-[1.05em]">{String(parts[i]).padStart(2, '0')}</div>
            <div className="text-sm text-[#c9d2f0] mt-1">{label}</div>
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

const inputCls = 'mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-[#ffc72c]';

/* Panel agen: login → formulir pendaftaran (Program Mitra) → menunggu persetujuan → tautan + skor sendiri. */
const KartuKu = ({ kode, nama }) => (
  <div className="w-full sm:w-56 shrink-0 self-center flex sm:flex-col items-center gap-4 sm:gap-2 sm:text-center" data-kompetisi-kartu={kode}>
    <Lencana kode={kode} className="w-24 sm:w-44"/>
    <div className="min-w-0">
      <p className="dauri-judul text-3xl sm:text-4xl text-[#ffc72c] truncate">{String(nama || '').trim().split(/\s+/)[0] || 'Kamu'}</p>
      <p className="mt-1 text-lg font-bold text-ink">{KEKELUARGAAN.find(k => k.kode === kode)?.nama}</p>
    </div>
  </div>
);

const AgentPanel = ({ me, bonusLeft = 0, onChanged, pilihan, onPilih }) => {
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
  useEffect(() => { if (pilihan) setForm(f => ({ ...f, kode: pilihan })); }, [pilihan]);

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

  const box = 'rounded-lg bg-[#0f1640] p-5 sm:p-8';
  if (!signedIn) return (
    <div className={`${box} flex flex-col sm:flex-row gap-6`}>
      {team && <KartuKu kode={team.kode}/>}
      <div className="self-center">
        <p className="text-xl font-bold text-ink">{team ? `Kamu mewakili ${team.nama}` : 'Masuk dulu pakai Google'}</p>
        <p className="text-ink-muted mt-1 mb-4 leading-relaxed">{team ? 'Masuk pakai Google, lalu lengkapi formulirnya.' : 'Setelah itu pilih kekeluargaanmu dan isi formulir singkat.'} Tautanmu aktif setelah disetujui admin.</p>
        <button onClick={login} className="dauri-tombol" data-kompetisi-login>Masuk dengan Google</button>
      </div>
    </div>
  );
  if (!data) return <div className={box}><p className="text-ink-muted text-sm">Memuat…</p></div>;
  if (!data.ok) return <div className={box}><p className="text-sm text-[#ffb3bd]">{data.status === 'not_ready' ? 'Pendaftaran agen belum dibuka.' : 'Gagal memuat. Muat ulang halaman ini.'}</p></div>;

  const aff = data.affiliate;
  if (aff && aff.status === 'approved') {
    const link = `https://talqeeh.id/ajak/${aff.slug}`;
    const team = KEKELUARGAAN.find(k => aff.slug.startsWith(`${k.kode}-`));
    const share = `Lagi belajar buat imtihan? Coba Talqeeh. Foto atau unggah diktatmu, nanti dibantu jadi ringkasan, flashcard, dan latihan soal. Gratis buat nyobain: ${link}${team ? `\n\nAku lagi ikut Dauri Talqeeh mewakili ${team.nama}. Kalau kamu nyobain lewat tautan ini, kekeluargaanku dapat poin 🙏` : ""}`;
    const inTeam = !!team;
    const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
    return (
      <div className={`${box} flex flex-col sm:flex-row gap-6`} data-kompetisi-agen>
        {team && <KartuKu kode={team.kode} nama={aff.name}/>}
        <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="font-semibold text-ink">Tautan agenmu</div>
          {me && me.poin > 0 && <div className="text-sm text-ink-muted">Peringkat <b className="text-[#ffc72c]">#{me.rank}</b> · <b className="text-ink">{me.poin}</b> poin</div>}
        </div>
        <div className="mt-2 flex gap-2">
          <input readOnly value={link} className={`${inputCls} mt-0 text-sm`} onFocus={(e) => e.target.select()}/>
          <button onClick={copy} className="dauri-tombol dauri-tombol-biru !px-4 !text-sm shrink-0 mt-0">{copied ? 'Tersalin' : 'Salin'}</button>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener" className="dauri-tombol mt-3 inline-block">Share ke WhatsApp</a>
        {me && <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          {[['Daftar', me.daftar], ['Nyobain', me.nyobain], ['Balik belajar', me.balik]].map(([l, n]) => (
            <div key={l} className="rounded-lg bg-[#1a2359] py-3"><div className="dauri-judul text-3xl text-ink">{n}</div><div className="mt-1 text-[13px] text-ink-muted">{l}</div></div>
          ))}
        </div>}
        {me && <div className="mt-4 space-y-1.5 text-sm text-ink-muted" data-kompetisi-saran>
          {me.poin > 0 && me.teamRank > 0 && <p>{me.kekeluargaan} sekarang di peringkat <b className="text-ink">#{me.teamRank}</b>.{me.rank > 1 ? ` Agen di atasmu unggul ${me.gap} poin.` : ""}</p>}
          {me.daftar > me.nyobain && <p>{me.daftar - me.nyobain} temanmu sudah daftar tapi belum nyobain. Temani mereka mencoba, poinnya langsung masuk.</p>}
          {me.bonus ? <p className="text-[#8ff0c0]">Kamu masuk daftar penerima bonus {rp(bonus.amount)}, menunggu pengecekan panitia.</p>
            : me.nyobain < bonus.target && bonusLeft > 0 && <p>{bonus.target - me.nyobain} teman lagi sampai nyobain untuk bonus {rp(bonus.amount)}. Sisa {bonusLeft} tempat.</p>}
        </div>}
        {!inTeam && <p className="text-xs text-[#ffd98a] mt-3">Kode tautanmu belum berawalan kode kekeluargaan, jadi belum masuk papan skor. Hubungi admin Talqeeh untuk dipindahkan.</p>}
        </div>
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
    <form onSubmit={submit} className={`${box} flex flex-col sm:flex-row gap-6`} data-kompetisi-form>
      {team && <KartuKu kode={team.kode} nama={form.name}/>}
      <div className="min-w-0 flex-1 space-y-4">
      <div>
        {aff?.status === 'rejected' && <p className="text-sm text-[#ffd98a] mt-1">Pendaftaran sebelumnya belum disetujui{aff.admin_note ? `: ${aff.admin_note}` : ''}. Perbaiki lalu kirim lagi.</p>}
      </div>
      <label className="block">
        <span className="text-sm text-ink">Kekeluargaan</span>
        <select value={form.kode} onChange={(e) => { set('kode')(e); onPilih && onPilih(e.target.value); }} required className={inputCls} data-kompetisi-kekeluargaan>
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
        <div className="mt-1.5 flex items-center rounded-xl bg-white/5 border border-white/10 focus-within:border-[#ffc72c]">
          <span className="pl-3.5 text-ink-muted text-sm whitespace-nowrap">talqeeh.id/ajak/{form.kode || '…'}-</span>
          <input value={form.suffix} onChange={set('suffix')} required className="flex-1 min-w-0 bg-transparent px-1 py-3 text-ink outline-none"/>
        </div>
        <span className="text-[13px] text-ink-muted">Huruf kecil, angka, atau strip. Tidak bisa diubah setelah disetujui.</span>
      </label>
      {err && <p className="text-sm text-[#ffb3bd]" role="alert">{err}</p>}
      <button disabled={busy} className="dauri-tombol disabled:opacity-60" data-kompetisi-submit>{busy ? 'Mengirim…' : 'Daftar jadi agen'}</button>
      </div>
    </form>
  );
};

const H2 = ({ children, note }) => (
  <div className="mb-8">
    <h2 className="dauri-judul text-[clamp(40px,11vw,52px)] md:text-7xl text-ink">{children}</h2>
    {note && <p className="text-[17px] text-ink-muted mt-3 max-w-2xl leading-relaxed">{note}</p>}
  </div>
);

const CSS = `
@font-face { font-family: 'Anton'; src: url('/assets/fonts/Anton-Regular.woff2') format('woff2'); font-display: swap; }
[data-kompetisi] { --c-white: 255 255 255; --c-ink: 244 246 255; --c-ink-muted: 183 193 229; --c-ink-soft: 150 161 204; --fg: 255,255,255; background: ${MALAM}; color: #f4f6ff; color-scheme: dark; }
.dauri-judul { font-family: 'Anton', Impact, 'DM Sans', sans-serif; font-weight: 400; letter-spacing: .005em; line-height: 1.08; text-transform: uppercase; }
.dauri-uang { text-transform: none; }
.dauri-pudar { -webkit-mask-image: radial-gradient(closest-side, #000 62%, transparent); mask-image: radial-gradient(closest-side, #000 62%, transparent); }
.dauri-tombol { border-radius: 6px; padding: 14px 28px; font-size: 16px; line-height: 1.25; font-weight: 700; background: #ffc72c; color: #1a1405; transition: background .15s, transform .15s; }
.dauri-tombol:hover { background: #ffd966; } .dauri-tombol:active { transform: scale(.97); }
.dauri-tombol-biru { background: #2747c9; color: #fff; } .dauri-tombol-biru:hover { background: #3a5ce6; }
[data-kompetisi] :is(button, a, summary):focus-visible { outline: 2px solid #ffe08a; outline-offset: 3px; }
@keyframes dauri-masuk { from { opacity: 0; transform: translateY(22px); } }
@keyframes dauri-dekat { from { transform: scale(1.07); } }
.dauri-panggung img { transform-origin: 70% 45%; animation: dauri-dekat 2.4s cubic-bezier(.16,.8,.3,1) backwards; }
.dauri-naik { animation: dauri-masuk .7s cubic-bezier(.2,.8,.3,1) backwards; animation-delay: calc(var(--i, 0) * 70ms); }
[data-dauri-tim] .dauri-lencana { transition: transform .25s cubic-bezier(.2,.8,.3,1.3); }
[data-dauri-tim]:hover .dauri-lencana, [data-dauri-tim][aria-pressed="true"] .dauri-lencana { transform: translateY(-5px) scale(1.07); }
[data-dauri-tim]:active .dauri-lencana { transform: scale(.95); }
@media (prefers-reduced-motion: reduce) { .dauri-panggung img, .dauri-naik { animation: none; } [data-dauri-tim] .dauri-lencana { transition: none; } }`;

/* Papan skor: tim yang sudah punya agen; baris kosong mengisi sampai 5 supaya bentuk papannya tetap terlihat sebelum arena dibuka. */
const Baris = ({ no, kode, nama, ket, nilai, juara, aku }) => (
  <li className={`flex items-center gap-3 sm:gap-4 rounded-md px-3 sm:px-4 py-2 ${juara ? 'bg-[#ffc72c] text-[#1a1405]' : aku ? 'bg-[#2747c9] text-[#ffffff]' : 'bg-[#0f1640] text-ink'} ${nama ? '' : 'opacity-60'}`} data-dauri-baris={nama ? kode || 'agen' : 'kosong'}>
    <span className="dauri-judul w-7 text-2xl text-center tabular-nums">{no}</span>
    <Lencana kode={kode} className="w-11 sm:w-12 shrink-0"/>
    <span className="min-w-0 flex-1 leading-tight">
      <span className="block truncate text-lg font-bold">{nama || 'Belum terisi'}</span>
      {ket && <span className={`block text-[14px] ${juara ? '' : aku ? 'text-[#dbe2fa]' : 'text-ink-muted'}`}>{ket}</span>}
    </span>
    <span className="dauri-judul text-3xl sm:text-4xl tabular-nums">{nilai}</span>
  </li>
);
const kosong = (n, mulai) => Array.from({ length: Math.max(0, n) }, (_, i) => <Baris key={`kosong-${i}`} no={mulai + i + 1} nilai="0"/>);

const Klasemen = ({ teams, mine }) => {
  const isi = teams.filter(r => r.agen > 0 || r.poin > 0);
  return <ol className="space-y-1.5">
    {isi.map((r, i) => <Baris key={r.kode} no={i + 1} kode={r.kode} nama={r.nama} nilai={r.poin} juara={i === 0 && r.poin > 0} aku={r.kode === mine}
      ket={`${r.agen} agen${r.poin > 0 && !r.layak ? `, perlu ${minTeamAgents} agen berpoin untuk juara` : ''}`}/>)}
    {kosong(5 - isi.length, isi.length)}
  </ol>;
};

const TopSkor = ({ agents }) => (
  <ol className="space-y-1.5">
    {agents.slice(0, 20).map((r, i) => <Baris key={`${r.agen}-${i}`} no={i + 1} kode={KEKELUARGAAN.find(k => k.nama === r.kekeluargaan)?.kode} nama={`${r.agen}${r.me ? ' (kamu)' : ''}`}
      nilai={r.poin} juara={i === 0} aku={r.me} ket={`${r.kekeluargaan}, ${r.nyobain} nyobain, ${r.balik} balik`}/>)}
    {kosong(5 - agents.length, agents.length)}
  </ol>
);

/* Podium hasil render; angka dan hadiah ditulis sebagai teks di atas gambarnya. Letak dalam persen dari gambar. */
const Podium = () => {
  const p = KOMPETISI.agentPrizes;
  return (
    <div className="relative" data-kompetisi-podium>
      <img src="/assets/dauri/podium.webp" alt="" width="1200" height="900" loading="lazy" className="dauri-pudar block w-full h-auto"/>
      {[[1, p[0], 50, 47], [2, p[1], 26.5, 56.5], [3, p[2], 73.5, 63.5]].map(([n, uang, x, y]) => (
        <div key={n} className="absolute text-center -translate-x-1/2 -translate-y-full" style={{ left: `${x}%`, top: `${y - 5}%` }}>
          <span className="sr-only">Juara {n}: </span><span className="dauri-judul dauri-uang text-[clamp(17px,5.1vw,30px)] lg:text-[clamp(20px,2vw,30px)] text-[#ffffff] whitespace-nowrap">{rp(uang)}</span>
        </div>
      ))}
      {[[1, 50, 51], [2, 26.5, 60], [3, 73.5, 66]].map(([n, x, y]) => <span key={n} aria-hidden className="dauri-judul absolute -translate-x-1/2 text-[#1a1405] text-[clamp(30px,9vw,56px)] lg:text-[clamp(40px,4.4vw,64px)]" style={{ left: `${x}%`, top: `${y}%`, lineHeight: 1 }}>{n}</span>)}
    </div>
  );
};

const KompetisiPage = () => {
  const ev = KOMPETISI;
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [board, setBoard] = useState(null);
  // Tim yang dipilih dari deretan lencana; diingat supaya tetap terpilih setelah login Google.
  const [pilihan, setPilihan] = useState(() => { try { const k = sessionStorage.getItem('dauri_tim'); return KEKELUARGAAN.some(x => x.kode === k) ? k : ''; } catch { return ''; } });
  const loadBoard = async () => setBoard(await api('kompetisi-board', {}, signedIn));
  useEffect(() => { loadBoard(); }, [signedIn]);
  const agents = board?.ok ? board.agents.filter(r => r.poin > 0) : [];
  const teams = board?.ok ? board.teams : [];
  const updated = board?.updatedAt ? new Date(board.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) : '';
  const empty = !board ? 'Memuat papan skor…' : !board.ok ? 'Papan skor belum bisa dimuat. Coba lagi sebentar.'
    : phaseAt(Date.now()).phase === 'soon' ? `Poin mulai dihitung ${ev.startLabel}.` : 'Belum ada poin. Jadilah yang pertama.';
  const goDaftar = () => scrollTo('daftar');
  const pilih = (kode) => { setPilihan(kode); try { sessionStorage.setItem('dauri_tim', kode); } catch {} };
  const timku = board?.me ? KEKELUARGAAN.find(k => k.nama === board.me.kekeluargaan)?.kode : pilihan;

  useEffect(() => {
    const prev = document.title;
    document.title = `${ev.name}: ${ev.tagline} | Talqeeh`;
    return () => { document.title = prev; };
  }, []);

  return (
    <div className="pb-20 overflow-hidden" data-kompetisi>
      <style>{CSS}</style>
      <section className="relative overflow-hidden">
        <picture className="dauri-panggung absolute inset-x-0 top-0 h-[480px] sm:h-[620px] lg:h-full overflow-hidden">
          <source media="(min-width: 1024px)" srcSet="/assets/dauri/panggung-lebar.webp"/>
          <img src="/assets/dauri/panggung-tinggi.webp" alt="" fetchpriority="high" className="w-full h-full object-cover object-[50%_42%] lg:object-[70%_40%]"/>
        </picture>
        <div aria-hidden className="absolute inset-x-0 top-0 h-[480px] sm:h-[620px] lg:hidden" style={{ background: `linear-gradient(to bottom, transparent 48%, ${MALAM} 84%)` }}/>
        <div aria-hidden className="absolute inset-0 hidden lg:block" style={{ background: `linear-gradient(to right, ${MALAM} 12%, rgba(6,8,25,.82) 36%, transparent 58%), linear-gradient(to bottom, transparent 78%, ${MALAM})` }}/>
        <div className="container-x relative"><div className="pt-[292px] sm:pt-[420px] lg:pt-10 pb-12 lg:pb-20">
          <h1 className="dauri-judul dauri-naik !text-[clamp(64px,23vw,104px)] sm:!text-[120px] lg:!text-[136px] !leading-[1] text-[#ffffff]">Dauri<br/><span className="text-[#ffc72c]">Talqeeh</span></h1>
          <p className="dauri-naik mt-4 max-w-md text-2xl lg:text-[28px] font-bold text-[#ffffff] leading-snug" style={{ '--i': 1 }}>Ajak temanmu belajar. Bawa kekeluargaanmu jadi juara.</p>
          <p className="dauri-naik mt-3 max-w-lg text-[17px] leading-relaxed text-[#d3dbf8]" style={{ '--i': 2 }}>{ev.startLabel} sampai {ev.endLabel}. Total hadiah {rp(ev.totalPrize)}.</p>
          <div className="dauri-naik mt-6 flex flex-col sm:flex-row gap-3" style={{ '--i': 3 }}>
            <button onClick={goDaftar} className="dauri-tombol" data-kompetisi-cta>{board?.me ? 'Buka tautanmu' : 'Daftar jadi agen'}</button>
            <button onClick={() => scrollTo('klasemen')} className="dauri-tombol dauri-tombol-biru">Lihat papan skor</button>
          </div>
          <div className="dauri-naik mt-9" style={{ '--i': 4 }}><Countdown/></div>
        </div></div>
      </section>

      <div className="container-x">
        <section className="pt-8" data-kompetisi-peserta>
          <H2 note="Ketuk lencana kekeluargaanmu untuk mulai mendaftar.">Siapa yang kamu wakili?</H2>
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-5 sm:gap-x-4 lg:gap-y-8">
            {[...KEKELUARGAAN, ...(KEKELUARGAAN.length < 16 ? [{ kode: 'lain', nama: 'Tim lain?' }] : [])].map((k, i) => (
              <button key={k.kode} type="button" onClick={k.kode === 'lain' ? () => scrollTo('tanya') : () => { pilih(k.kode); goDaftar(); }}
                aria-pressed={k.kode === 'lain' ? undefined : timku === k.kode} data-dauri-tim={k.kode} style={{ '--i': i * 0.6 }} className="dauri-naik text-center">
                <Lencana kode={k.kode} className="w-full max-w-[128px] mx-auto"/>
                <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[15px] sm:text-lg font-bold ${timku === k.kode ? 'bg-[#ffc72c] text-[#1a1405]' : 'text-ink'}`}>{k.nama}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="daftar" className="pt-20 scroll-mt-10">
          <H2>{board?.me ? 'Markasmu' : 'Masuk ke arena'}</H2>
          <AgentPanel me={board?.me} bonusLeft={board?.bonusLeft} onChanged={loadBoard} pilihan={pilihan} onPilih={pilih}/>
        </section>

        <section id="klasemen" className="pt-24 scroll-mt-10" data-kompetisi-klasemen>
          <H2 note={agents.length ? `Poin tim adalah jumlah poin ${teamTop} agen terbaiknya. Diperbarui tiap 5 menit${updated ? `, terakhir ${updated} waktu Kairo` : ''}.` : `${empty} Poin tim adalah jumlah poin ${teamTop} agen terbaiknya.`}>Papan skor</H2>
          {(!board || board.ok) && <div className="grid lg:grid-cols-2 gap-x-8 gap-y-12 items-start">
            <div data-kompetisi-tim><h3 className="text-2xl font-bold text-ink mb-4">Kekeluargaan</h3><Klasemen teams={teams} mine={timku}/></div>
            <div data-kompetisi-agenboard><h3 className="text-2xl font-bold text-ink mb-4">Agen teratas</h3><TopSkor agents={agents}/></div>
          </div>}
        </section>

        <section className="pt-24" data-kompetisi-cara>
          <H2 note="Yang menang bukan yang paling banyak menyebar link, tapi yang paling banyak membuat temannya benar-benar belajar.">Cara mengumpulkan poin</H2>
          <div className="grid md:grid-cols-3 gap-x-10 gap-y-8" data-kompetisi-poin>
            {SCORING.map(([n, title, d], i) => (
              <div key={title} className="flex md:block items-start gap-5">
                <div className={`dauri-judul w-[88px] md:w-auto shrink-0 text-[84px] md:text-[168px] !leading-[1] ${i < 2 ? 'text-[#ffc72c]' : 'text-[#ff4b4b]'}`}>{n}</div>
                <div className="pt-2 md:pt-3"><h3 className="text-2xl font-bold text-ink">{title}</h3><p className="mt-1.5 text-[17px] text-ink-muted leading-relaxed">{d}</p></div>
              </div>
            ))}
          </div>
          <ol className="mt-12 rounded-lg bg-[#1b36ad] text-[#ffffff] p-6 sm:p-8 grid md:grid-cols-3 gap-x-10 gap-y-6">
            {STEPS.map(([title, d]) => <li key={title}><h3 className="text-xl font-bold">{title}</h3><p className="text-[#dbe2fa] mt-1.5 leading-relaxed">{d}</p></li>)}
          </ol>
        </section>

        <section id="hadiah" className="pt-24 scroll-mt-10 grid grid-cols-1 lg:grid-cols-[1fr_1.25fr] gap-x-10 gap-y-8 lg:items-center" data-kompetisi-hadiah>
          <div>
            <H2 note={`Total ${rp(ev.totalPrize)}, dan hadiah terbesar untuk kekeluargaan.`}>Hadiah</H2>
            <h3 className="text-2xl font-bold text-ink">Juara umum kekeluargaan</h3>
            <p className="dauri-judul dauri-uang text-[clamp(60px,19vw,96px)] text-[#ffc72c] whitespace-nowrap">{rp(ev.teamPrize)}</p>
            <p className="mt-1 text-[17px] text-ink-muted leading-relaxed">Masuk ke kas kekeluargaan di puncak papan skor.</p>
            <p className="mt-6 text-[17px] text-ink leading-relaxed max-w-md">Bonus <b>{rp(bonus.amount)}</b> untuk {bonus.slots} agen tercepat yang mengajak {bonus.target} teman sampai nyobain. Juara juga bisa dapat.</p>
          </div>
          <div className="-mx-5 sm:mx-0"><h3 className="text-2xl font-bold text-ink text-center">Tiga agen terbaik</h3><Podium/></div>
        </section>

        <section className="pt-24">
          <H2>Jadwal</H2>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8">
            {[
              ['Sekarang', 'Pendaftaran dibuka', 'Ajak minimal dua teman sekekeluargaan jadi agen.'],
              [ev.startLabel, 'Arena dibuka', 'Poin mulai dihitung pukul 00.00 waktu Kairo.'],
              [ev.endLabel, 'Hari terakhir', 'Kompetisi ditutup pukul 23.59 waktu Kairo.'],
              [ev.resultLabel, 'Penobatan juara', 'Pemenang diumumkan setelah pengecekan akun.'],
            ].map(([when, judul, what]) => (
              <div key={when}>
                <dt className="dauri-judul text-4xl text-[#ffc72c] whitespace-nowrap">{when}</dt>
                <dd className="mt-2"><span className="block text-lg font-bold text-ink">{judul}</span><span className="block mt-1 text-ink-muted leading-relaxed">{what}</span></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="pt-24 grid lg:grid-cols-2 gap-x-14 gap-y-16">
          <div>
            <H2>Aturan main</H2>
            <ul className="list-disc pl-5 space-y-3 text-[#d3dbf8] leading-relaxed marker:text-[#ffc72c]">{RULES.map(r => <li key={r}>{r}</li>)}</ul>
          </div>
          <div id="tanya" className="scroll-mt-10">
            <H2>Tanya jawab</H2>
            <div className="space-y-1.5">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group rounded-md bg-[#0f1640] px-5 py-4">
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-ink font-bold">
                    {q}<span aria-hidden className="text-2xl leading-none text-[#ffc72c] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="text-[#d3dbf8] mt-2 leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
            <button onClick={goDaftar} className="dauri-tombol mt-8">{board?.me ? 'Buka tautanmu' : 'Daftar jadi agen'}</button>
          </div>
        </section>
      </div>
    </div>
  );
};

Object.assign(window, { KompetisiPage });
