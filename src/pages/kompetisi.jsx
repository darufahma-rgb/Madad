/* Dauri Talqeeh (/kompetisi): liga mengajak teman belajar, antar kekeluargaan. Konsep & aturan: src/kompetisi-config.js.
   Pendaftaran agen memakai Program Mitra (affiliate-apply) dengan kode tautan berawalan kode kekeluargaan;
   papan skor dihitung server dari data asli (kompetisi-board, api/_lib/kompetisi.js).
   Nama event, tanggal, hadiah, dan daftar kekeluargaan juga ada di berkas konfigurasi itu.
   Tampilan bertema piala dunia: tiap kekeluargaan satu tim dengan jersey (src/kompetisi-art.jsx). Bidang lapangan memakai
   warna tetap (bukan variabel tema) supaya sama di tema gelap dan terang. */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, KEKELUARGAAN, phaseAt } from '../kompetisi-config.js';
import { Jersey, Piala, LingkaranTengah, RUMPUT } from '../kompetisi-art.jsx';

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
    return <p className="text-xl font-bold text-[#ffe7a3]" data-kompetisi-countdown="done">Peluit akhir sudah dibunyikan. Pemenang diumumkan {KOMPETISI.resultLabel}.</p>;
  }
  const parts = splitTime(target - now);
  return (
    <div className="inline-block rounded-lg bg-[#07130d] px-4 py-3 sm:px-6 sm:py-4" data-kompetisi-countdown={phase}>
      <p className="text-sm font-semibold text-[#f6f3e8] mb-1">{phase === 'soon' ? 'Kick-off dalam' : 'Peluit akhir dalam'}</p>
      <div className="flex gap-4 sm:gap-6">
        {['hari', 'jam', 'menit', 'detik'].map((label, i) => (
          <div key={label} className="min-w-[46px] sm:min-w-[60px]">
            <div className="font-display text-4xl sm:text-5xl font-extrabold text-[#f4c95d] tabular-nums leading-none">{String(parts[i]).padStart(2, '0')}</div>
            <div className="text-sm text-[#cfdcd4] mt-1">{label}</div>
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
  [`+${points.tried}`, 'Gol: teman nyobain', 'Dia memakai AI Talqeeh sampai dapat hasil pertamanya.'],
  [`+${points.returned}`, 'Gol kedua: teman balik belajar', 'Dia memakai AI lagi di hari yang lain.'],
  ['0', 'Offside: cuma daftar, atau membeli', 'Daftar tanpa belajar tidak dihitung. Pembelian juga tidak menambah poin.'],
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
const JerseyKu = ({ kode, nama }) => (
  <div className="sm:w-52 shrink-0 flex flex-col items-center justify-center rounded-xl py-5" style={RUMPUT} data-kompetisi-jersey={kode}>
    <Jersey kode={kode} nama={String(nama || '').trim().split(/\s+/)[0] || 'Kamu'} nomor="10" className="w-36 h-36"/>
    <p className="mt-2 font-bold text-[#f6f3e8]">{KEKELUARGAAN.find(k => k.kode === kode)?.nama}</p>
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

  const box = 'rounded-2xl bg-white/[0.05] p-5 sm:p-6';
  if (!signedIn) return (
    <div className={`${box} flex flex-col sm:flex-row gap-6`}>
      {team && <JerseyKu kode={team.kode}/>}
      <div className="self-center">
        <p className="text-xl font-bold text-ink">{team ? `Kamu akan membela ${team.nama}` : 'Masuk dulu pakai Google'}</p>
        <p className="text-ink-muted mt-1 mb-4 leading-relaxed">{team ? 'Masuk pakai Google, lalu lengkapi formulirnya.' : 'Setelah itu pilih kekeluargaanmu dan isi formulir singkat.'} Tautanmu aktif setelah disetujui admin.</p>
        <button onClick={login} className="btn btn-primary px-6 py-3 text-base" data-kompetisi-login>Masuk dengan Google</button>
      </div>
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
      <div className={`${box} flex flex-col sm:flex-row gap-6`} data-kompetisi-agen>
        {team && <JerseyKu kode={team.kode} nama={aff.name}/>}
        <div className="min-w-0 flex-1">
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
      {team && <JerseyKu kode={team.kode} nama={form.name}/>}
      <div className="min-w-0 flex-1 space-y-4">
      <div>
        {aff?.status === 'rejected' && <p className="text-sm text-amber-300 mt-1">Pendaftaran sebelumnya belum disetujui{aff.admin_note ? `: ${aff.admin_note}` : ''}. Perbaiki lalu kirim lagi.</p>}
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
        <div className="mt-1.5 flex items-center rounded-xl bg-white/5 border border-white/10 focus-within:border-emerald-500/50">
          <span className="pl-3.5 text-ink-muted text-sm whitespace-nowrap">talqeeh.id/ajak/{form.kode || '…'}-</span>
          <input value={form.suffix} onChange={set('suffix')} required className="flex-1 min-w-0 bg-transparent px-1 py-3 text-ink outline-none"/>
        </div>
        <span className="text-[11px] text-ink-soft">Huruf kecil, angka, atau strip. Tidak bisa diubah setelah disetujui.</span>
      </label>
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      <button disabled={busy} className="btn btn-primary px-6 py-3 text-sm disabled:opacity-60" data-kompetisi-submit>{busy ? 'Mengirim…' : 'Daftar jadi agen'}</button>
      </div>
    </form>
  );
};

const H2 = ({ children, note }) => (
  <div className="mb-7">
    <h2 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight text-ink">{children}</h2>
    {note && <p className="text-ink-muted mt-2 max-w-2xl leading-relaxed">{note}</p>}
  </div>
);

const CSS = `
@keyframes dauri-masuk { from { opacity: 0; transform: translateY(22px); } }
@keyframes dauri-angkat { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-10px) rotate(2deg); } }
[data-dauri-tim] { animation: dauri-masuk .5s cubic-bezier(.2,.8,.3,1) backwards; animation-delay: calc(var(--i) * 45ms); }
[data-dauri-tim] svg { transition: transform .25s cubic-bezier(.2,.8,.3,1.4); }
[data-dauri-tim]:hover svg { transform: translateY(-6px) rotate(-3deg); }
[data-dauri-tim]:active svg { transform: scale(.95); }
[data-dauri-piala] { animation: dauri-angkat 5s ease-in-out infinite; transform-origin: 50% 100%; }
@media (prefers-reduced-motion: reduce) {
  [data-dauri-tim], [data-dauri-piala] { animation: none; }
  [data-dauri-tim] svg { transition: none; }
}`;

/* Klasemen semua tim, seperti tabel grup: yang belum punya poin tetap tampil di bawah. */
const Klasemen = ({ teams, mine }) => {
  const isi = [...teams, ...KEKELUARGAAN.filter(k => !teams.some(t => t.kode === k.kode)).map(k => ({ ...k, agen: 0, berpoin: 0, poin: 0 }))];
  return (
    <div className="rounded-2xl bg-white/[0.05] overflow-hidden">
      <table className="w-full text-left">
        <thead><tr className="text-sm text-ink-muted">
          <th className="font-medium pl-4 pr-1 py-3 w-10">#</th><th className="font-medium py-3">Tim</th>
          <th className="font-medium py-3 px-2 text-right">Agen</th><th className="font-medium py-3 pl-2 pr-5 text-right">Poin</th>
        </tr></thead>
        <tbody>{isi.map((r, i) => {
          const puncak = i === 0 && r.poin > 0;
          return (
            <tr key={r.kode} className={puncak ? 'bg-[#f4c95d] text-[#1a1405]' : r.kode === mine ? 'bg-emerald-500/15 text-ink' : 'text-ink odd:bg-white/[0.03]'}>
              <td className="pl-4 pr-1 font-bold tabular-nums">{r.poin > 0 ? i + 1 : '–'}</td>
              <td className="py-2">
                <div className="flex items-center gap-3">
                  <Jersey kode={r.kode} className="w-9 h-9 shrink-0"/>
                  <div className="min-w-0 leading-tight"><div className="font-bold">{r.nama}</div>
                    {r.poin > 0 && !r.layak && <div className={`text-[13px] ${puncak ? '' : 'text-ink-muted'}`}>Perlu {minTeamAgents} agen berpoin untuk juara</div>}</div>
                </div>
              </td>
              <td className="px-2 text-right tabular-nums">{r.agen}</td>
              <td className="pl-2 pr-5 text-right font-display text-2xl font-extrabold tabular-nums">{r.poin}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
};

const TopSkor = ({ agents, empty }) => (
  <div className="rounded-2xl bg-white/[0.05] overflow-hidden">
    {agents.length ? <ol>{agents.slice(0, 20).map((r, i) => (
      <li key={`${r.agen}-${i}`} className={`flex items-center gap-3 px-4 py-2.5 ${r.me ? 'bg-emerald-500/15' : 'odd:bg-white/[0.03]'}`}>
        <span className={`w-6 shrink-0 font-bold tabular-nums ${i < 3 ? 'text-gold-400' : 'text-ink-muted'}`}>{i + 1}</span>
        <Jersey kode={KEKELUARGAAN.find(k => k.nama === r.kekeluargaan)?.kode} nomor={i + 1} className="w-11 h-11 shrink-0"/>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate font-bold text-ink">{r.agen}{r.me ? ' (kamu)' : ''}</span>
          <span className="block text-[13px] text-ink-muted">{r.kekeluargaan}, {r.nyobain} nyobain, {r.balik} balik</span>
        </span>
        <span className="font-display text-2xl font-extrabold text-ink tabular-nums">{r.poin}</span>
      </li>
    ))}</ol> : (
      <div className="px-6 py-12 flex flex-col items-center text-center">
        <Jersey nomor="?" className="w-24 h-24"/>
        <p className="mt-4 text-ink font-bold">{empty}</p>
        <p className="mt-1 text-ink-muted">Nama pencetak poin terbanyak akan tampil di sini.</p>
      </div>
    )}
  </div>
);

const Podium = () => {
  const p = KOMPETISI.agentPrizes;
  return (
    <div className="grid grid-cols-3 items-end gap-1.5 sm:gap-2 text-center" data-kompetisi-podium>
      {[[2, p[1], 'h-28 sm:h-36', '#c3ccd1'], [1, p[0], 'h-40 sm:h-52', '#f4c95d'], [3, p[2], 'h-20 sm:h-28', '#d08a4e']].map(([n, uang, tinggi, warna]) => (
        <div key={n}>
          <p className="font-display text-[clamp(14px,4.5vw,18px)] sm:text-[26px] font-extrabold text-ink mb-2">{rp(uang)}</p>
          <div className={`${tinggi} rounded-t-lg flex flex-col items-center justify-center text-[#1a1405]`} style={{ background: warna }}>
            <span className="font-display text-5xl sm:text-7xl font-extrabold leading-none">{n}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

const KompetisiPage = () => {
  const ev = KOMPETISI;
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [board, setBoard] = useState(null);
  // Tim yang dipilih dari deretan jersey; diingat supaya tetap terpilih setelah login Google.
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
    <div className="pb-16" data-kompetisi>
      <style>{CSS}</style>
      <section className="relative overflow-hidden" style={RUMPUT}>
        <div className="container-x relative">
          <div className="pt-10 md:pt-14 grid grid-cols-[1fr_auto] items-center gap-x-3 md:gap-x-10">
            <h1 className="font-display !text-[clamp(44px,15vw,60px)] sm:!text-8xl lg:!text-[132px] leading-[0.9] font-extrabold tracking-tightest text-[#f6f3e8]">Dauri<br/>Talqeeh</h1>
            <div className="md:row-span-2 lg:pr-16"><div className="relative"><LingkaranTengah className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[156px] sm:w-[290px] lg:w-[430px] max-w-none h-auto"/><div className="relative" data-dauri-piala><Piala className="w-[92px] sm:w-44 lg:w-[250px] h-auto"/></div></div></div>
            <div className="col-span-2 md:col-span-1 mt-6">
              <p className="text-2xl sm:text-3xl font-bold text-[#ffe7a3] leading-snug max-w-lg">Ajak temanmu belajar. Bawa kekeluargaanmu jadi juara.</p>
              <p className="mt-3 text-[17px] leading-relaxed text-[#f6f3e8] max-w-xl">Piala antar kekeluargaan Masisir, {ev.startLabel} sampai {ev.endLabel}. Tiap teman yang mulai belajar lewat tautanmu adalah poin untuk timmu. Total hadiah {rp(ev.totalPrize)}.</p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button onClick={goDaftar} className="rounded-lg px-7 py-3.5 text-base font-bold bg-[#f4c95d] text-[#1a1405] hover:bg-[#ffe7a3] active:scale-[.98] transition" data-kompetisi-cta>{board?.me ? 'Buka tautanmu' : 'Daftar jadi agen'}</button>
                <button onClick={() => scrollTo('klasemen')} className="rounded-lg px-7 py-3.5 text-base font-bold bg-[#07130d] text-[#f6f3e8] hover:bg-[#10261c] active:scale-[.98] transition">Lihat klasemen</button>
              </div>
            </div>
          </div>
          <div className="mt-8"><Countdown/></div>

          <div className="mt-10 pt-8 pb-10 md:pb-14 border-t-[3px] border-[#ffffff66]" data-kompetisi-peserta>
            <h2 className="font-display text-3xl md:text-4xl font-extrabold text-[#f6f3e8]">Pilih timmu</h2>
            <div className="mt-5 grid grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-5">
              {KEKELUARGAAN.map((k, i) => (
                <button key={k.kode} type="button" onClick={() => { pilih(k.kode); goDaftar(); }} aria-pressed={timku === k.kode} data-dauri-tim={k.kode} style={{ '--i': i }}
                  className={`rounded-xl py-2 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe7a3] ${timku === k.kode ? 'bg-[#07130d]' : ''}`}>
                  <Jersey kode={k.kode} className="w-full max-w-[104px] mx-auto"/>
                  <span className="block mt-1 text-[13px] sm:text-base font-bold text-[#f6f3e8]">{k.nama}</span>
                </button>
              ))}
              {KEKELUARGAAN.length < 16 && (
                <button type="button" onClick={() => scrollTo('tanya')} data-dauri-tim="lain" style={{ '--i': 15 }} className="rounded-xl py-2 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe7a3]">
                  <Jersey nomor="?" className="w-full max-w-[104px] mx-auto"/>
                  <span className="block mt-1 text-[13px] sm:text-base font-bold text-[#f6f3e8]">Tim lain</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="container-x">
        <section id="daftar" className="pt-14 scroll-mt-20 max-w-4xl">
          <H2>{board?.me ? 'Ruang gantimu' : 'Gabung ke tim'}</H2>
          <AgentPanel me={board?.me} bonusLeft={board?.bonusLeft} onChanged={loadBoard} pilihan={pilihan} onPilih={pilih}/>
        </section>

        <section id="klasemen" className="pt-16 scroll-mt-20" data-kompetisi-klasemen>
          <H2 note={`Poin tim adalah jumlah poin ${teamTop} agen terbaiknya. Diperbarui tiap 5 menit${updated ? `, terakhir ${updated} waktu Kairo` : ''}.`}>Klasemen</H2>
          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-x-8 gap-y-12 items-start">
            <div data-kompetisi-tim>
              {board && !board.ok ? <p className="rounded-2xl bg-white/[0.05] px-5 py-8 text-ink">{empty}</p> : <Klasemen teams={teams} mine={timku}/>}
            </div>
            <div data-kompetisi-agenboard>
              <h3 className="font-display text-2xl font-extrabold text-ink mb-3 lg:mt-1">Top skor agen</h3>
              <TopSkor agents={agents} empty={empty}/>
            </div>
          </div>
        </section>

        <section className="pt-16" data-kompetisi-cara>
          <H2 note="Yang menang bukan yang paling banyak menyebar link, tapi yang paling banyak membuat temannya benar-benar belajar.">Cara mencetak poin</H2>
          <div className="grid md:grid-cols-3 gap-3" data-kompetisi-poin>
            {SCORING.map(([n, title, d], i) => (
              <div key={title} className="rounded-2xl p-5 sm:p-6 flex md:block gap-5" style={i < 2 ? { background: '#0a5f3c', color: '#f6f3e8' } : { background: '#8f1d2c', color: '#f6f3e8' }}>
                <div className={`w-16 md:w-auto shrink-0 font-display text-6xl md:text-8xl font-extrabold leading-none tabular-nums ${i < 2 ? 'text-[#f4c95d]' : 'text-[#f6f3e8]'}`}>{n}</div>
                <div><h3 className="md:mt-5 text-xl font-bold">{title}</h3><p className="mt-1 leading-relaxed">{d}</p></div>
              </div>
            ))}
          </div>
          <ol className="mt-8 grid md:grid-cols-3 gap-x-8 gap-y-5 list-decimal pl-5 marker:font-bold marker:text-ink">
            {STEPS.map(([title, d]) => <li key={title} className="pl-1"><h3 className="font-bold text-ink">{title}</h3><p className="text-ink-muted mt-1 leading-relaxed">{d}</p></li>)}
          </ol>
        </section>

        <section id="hadiah" className="pt-16 scroll-mt-20" data-kompetisi-hadiah>
          <H2 note={`Total ${rp(ev.totalPrize)}, dan hadiah terbesar untuk kekeluargaan.`}>Hadiah</H2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            <div className="rounded-2xl bg-[#f4c95d] text-[#1a1405] p-6 sm:p-8 flex items-center gap-5 sm:gap-8">
              <div className="rounded-xl p-3 sm:p-4 shrink-0" style={{ background: '#0a5f3c' }}><Piala className="w-[clamp(56px,20vw,80px)] sm:w-36 h-auto"/></div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold">Juara umum kekeluargaan</h3>
                <p className="font-display text-[clamp(24px,8.6vw,34px)] sm:text-5xl lg:text-[38px] font-extrabold leading-tight whitespace-nowrap">{rp(ev.teamPrize)}</p>
                <p className="mt-1 leading-relaxed">Masuk ke kas kekeluargaan yang memuncaki klasemen.</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-ink mb-4">Tiga top skor agen</h3>
              <Podium/>
            </div>
          </div>
          <p className="mt-6 text-lg text-ink leading-relaxed">Bonus <b>{rp(bonus.amount)}</b> untuk {bonus.slots} agen tercepat yang mengajak {bonus.target} teman sampai nyobain. Juara juga bisa dapat.</p>
        </section>

        <section className="pt-16 grid lg:grid-cols-2 gap-x-10 gap-y-14">
          <div>
            <H2>Jadwal</H2>
            <dl className="rounded-2xl overflow-hidden">
              {[
                ['Sekarang', 'Pendaftaran dibuka', 'Ajak minimal dua teman sekekeluargaan jadi agen.'],
                [ev.startLabel, 'Kick-off', 'Poin mulai dihitung pukul 00.00 waktu Kairo.'],
                [ev.endLabel, 'Peluit akhir', 'Kompetisi ditutup pukul 23.59 waktu Kairo.'],
                [ev.resultLabel, 'Angkat piala', 'Pemenang diumumkan setelah pengecekan akun.'],
              ].map(([when, judul, what]) => (
                <div key={when} className="flex items-center gap-4 px-5 py-4 bg-white/[0.05] even:bg-white/[0.02]">
                  <dt className="w-28 shrink-0 font-bold text-gold-400">{when}</dt>
                  <dd><span className="block font-bold text-ink">{judul}</span><span className="block text-ink-muted">{what}</span></dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <H2>Aturan main</H2>
            <ul className="list-disc pl-5 space-y-2 text-ink-muted leading-relaxed">{RULES.map(r => <li key={r}>{r}</li>)}</ul>
          </div>
        </section>

        <section id="tanya" className="pt-16 max-w-3xl scroll-mt-20">
          <H2>Tanya jawab</H2>
          <div className="divide-y divide-white/10 rounded-2xl bg-white/[0.04]">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-ink font-medium">
                  {q}<span aria-hidden className="text-ink-soft transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="text-ink-muted mt-2 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
          <button onClick={goDaftar} className="btn btn-primary px-7 py-3.5 text-base font-semibold mt-8">{board?.me ? 'Buka tautanmu' : 'Daftar jadi agen'}</button>
        </section>
      </div>
    </div>
  );
};

Object.assign(window, { KompetisiPage });
