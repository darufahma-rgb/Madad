/* Dauri Talqeeh (/kompetisi): liga mengajak teman belajar, antar kekeluargaan. Konsep & aturan: src/kompetisi-config.js.
   Pendaftaran agen memakai Program Mitra (affiliate-apply) dengan kode tautan berawalan kode kekeluargaan;
   papan skor dihitung server dari data asli (kompetisi-board, api/_lib/kompetisi.js).
   Nama event, tanggal, hadiah, dan daftar kekeluargaan juga ada di berkas konfigurasi itu.
   Tampilan bertema panggung adu pintar: tiap kekeluargaan satu tim ber-almamater (src/kompetisi-art.jsx). Bidang panggung memakai
   warna tetap (bukan variabel tema) supaya sama di tema gelap dan terang. */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, KEKELUARGAAN, phaseAt } from '../kompetisi-config.js';
import { KartuTim, Lencana, Penantang, Piala, Panggung, MALAM } from '../kompetisi-art.jsx';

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
    return <p className="text-xl font-bold text-[#ffe08a]" data-kompetisi-countdown="done">Arena sudah ditutup. Pemenang diumumkan {KOMPETISI.resultLabel}.</p>;
  }
  const parts = splitTime(target - now);
  return (
    <div className="inline-block rounded-lg bg-[#111a44] px-5 py-3 sm:px-7 sm:py-4 text-center" data-kompetisi-countdown={phase}>
      <p className="text-sm font-semibold text-[#ffffff] mb-1">{phase === 'soon' ? 'Arena dibuka dalam' : 'Sisa waktu'}</p>
      <div className="flex gap-4 sm:gap-6">
        {['hari', 'jam', 'menit', 'detik'].map((label, i) => (
          <div key={label} className="min-w-[46px] sm:min-w-[60px]">
            <div className="font-display text-4xl sm:text-5xl font-extrabold text-[#ffc72c] tabular-nums leading-none">{String(parts[i]).padStart(2, '0')}</div>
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

const inputCls = 'mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/50';

/* Panel agen: login → formulir pendaftaran (Program Mitra) → menunggu persetujuan → tautan + skor sendiri. */
const KartuKu = ({ kode, nama }) => (
  <div className="w-44 sm:w-52 mx-auto sm:mx-0 shrink-0 self-center rounded-xl overflow-hidden" style={{ background: MALAM }} data-kompetisi-kartu={kode}>
    <KartuTim kode={kode} className="block w-full h-auto"/>
    <div className="px-3 py-3 text-center leading-tight">
      <p className="text-lg font-extrabold text-[#ffc72c] truncate">{String(nama || '').trim().split(/\s+/)[0] || 'Kamu'}</p>
      <p className="font-bold text-[#ffffff]">{KEKELUARGAAN.find(k => k.kode === kode)?.nama}</p>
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

  const box = 'rounded-2xl bg-white/[0.05] p-5 sm:p-6';
  if (!signedIn) return (
    <div className={`${box} flex flex-col sm:flex-row gap-6`}>
      {team && <KartuKu kode={team.kode}/>}
      <div className="self-center">
        <p className="text-xl font-bold text-ink">{team ? `Kamu mewakili ${team.nama}` : 'Masuk dulu pakai Google'}</p>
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
        {team && <KartuKu kode={team.kode} nama={aff.name}/>}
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
      {team && <KartuKu kode={team.kode} nama={form.name}/>}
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
@keyframes dauri-sorot { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
[data-dauri-tim] { animation: dauri-masuk .5s cubic-bezier(.2,.8,.3,1) backwards; animation-delay: calc(var(--i) * 45ms); }
[data-dauri-tim] { transition: transform .2s ease-out; }
[data-dauri-tim]:hover { transform: translateY(-6px); }
[data-dauri-tim]:active { transform: scale(.96); }
[data-dauri-lampu] { transform-origin: 50% 0; animation: dauri-sorot 7s ease-in-out infinite alternate; }
[data-dauri-lampu="b"] { animation-duration: 9s; animation-direction: alternate-reverse; }
[data-dauri-naik] { animation: dauri-masuk .8s cubic-bezier(.2,.8,.3,1) backwards; }
@media (prefers-reduced-motion: reduce) {
  [data-dauri-tim], [data-dauri-lampu], [data-dauri-naik] { animation: none; transition: none; }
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
            <tr key={r.kode} className={puncak ? 'bg-[#ffc72c] text-[#1a1405]' : r.kode === mine ? 'bg-emerald-500/15 text-ink' : 'text-ink odd:bg-white/[0.03]'}>
              <td className="pl-4 pr-1 font-bold tabular-nums">{r.poin > 0 ? i + 1 : '–'}</td>
              <td className="py-2">
                <div className="flex items-center gap-3">
                  <Lencana kode={r.kode} className="w-9 h-9 shrink-0"/>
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
        <Lencana kode={KEKELUARGAAN.find(k => k.nama === r.kekeluargaan)?.kode} className="w-9 h-9 shrink-0"/>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate font-bold text-ink">{r.agen}{r.me ? ' (kamu)' : ''}</span>
          <span className="block text-[13px] text-ink-muted">{r.kekeluargaan}, {r.nyobain} nyobain, {r.balik} balik</span>
        </span>
        <span className="font-display text-2xl font-extrabold text-ink tabular-nums">{r.poin}</span>
      </li>
    ))}</ol> : (
      <div className="px-6 py-12 flex flex-col items-center text-center">
        <Lencana className="w-24 h-24">?</Lencana>
        <p className="mt-4 text-ink font-bold">{empty}</p>
        <p className="mt-1 text-ink-muted">Agen dengan poin terbanyak akan tampil di sini.</p>
      </div>
    )}
  </div>
);

const Podium = () => {
  const p = KOMPETISI.agentPrizes;
  return (
    <div className="grid grid-cols-3 items-end gap-1.5 sm:gap-2 text-center" data-kompetisi-podium>
      {[[2, p[1], 'h-28 sm:h-36', '#c3ccd1'], [1, p[0], 'h-40 sm:h-52', '#ffc72c'], [3, p[2], 'h-20 sm:h-28', '#d08a4e']].map(([n, uang, tinggi, warna]) => (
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
  // Tim yang dipilih dari deretan kartu tim; diingat supaya tetap terpilih setelah login Google.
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
      <section className="relative overflow-hidden" style={{ background: MALAM }}>
        <div className="relative overflow-hidden">
          <Panggung className="absolute inset-0 w-full h-full"/>
          <div className="container-x relative"><div className="relative pt-12 md:pt-16 pb-10 text-center">
            <h1 className="font-display !text-[clamp(50px,17.500vw,72px)] sm:!text-8xl lg:!text-[128px] leading-[0.88] font-extrabold uppercase tracking-tightest text-[#ffffff]">Dauri<br/><span className="text-[#ffc72c]">Talqeeh</span></h1>
            <p className="mt-5 mx-auto max-w-xl text-2xl sm:text-3xl font-bold text-[#ffffff] leading-snug">Ajak temanmu belajar. Bawa kekeluargaanmu jadi juara.</p>
            <p className="mt-3 mx-auto max-w-xl text-[17px] leading-relaxed text-[#dbe2fa]">Adu pengaruh baik antar kekeluargaan Masisir, {ev.startLabel} sampai {ev.endLabel}. Tiap teman yang mulai belajar lewat tautanmu adalah poin untuk timmu. Total hadiah {rp(ev.totalPrize)}.</p>
            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
              <button onClick={goDaftar} className="rounded-lg px-7 py-3.5 text-base font-bold bg-[#ffc72c] text-[#1a1405] hover:bg-[#ffe08a] active:scale-[.98] transition" data-kompetisi-cta>{board?.me ? 'Buka tautanmu' : 'Daftar jadi agen'}</button>
              <button onClick={() => scrollTo('klasemen')} className="rounded-lg px-7 py-3.5 text-base font-bold bg-[#24336f] text-[#ffffff] hover:bg-[#31448f] active:scale-[.98] transition">Lihat papan skor</button>
            </div>
            <div className="relative mt-8 flex items-end justify-center gap-0 lg:block">
              <div data-dauri-naik className="hidden lg:block absolute bottom-[-40px] left-[-30px]"><Penantang jas="#2456e6" aksen="#ffc72c" className="w-[330px] h-auto"/></div>
              <Countdown/>
              <div data-dauri-naik className="hidden lg:block absolute bottom-[-40px] right-[-30px]"><Penantang putri jas="#e02d45" aksen="#ffe08a" className="w-[330px] h-auto"/></div>
            </div>
          </div></div>
        </div>
        <div className="relative bg-[#0d1538]">
          <div className="container-x"><div className="pt-9 pb-12 md:pb-14" data-kompetisi-peserta>
            <h2 className="font-display text-3xl md:text-4xl font-extrabold text-[#ffffff]">Siapa yang kamu wakili?</h2>
            <div className="mt-5 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3">
              {KEKELUARGAAN.map((k, i) => (
                <button key={k.kode} type="button" onClick={() => { pilih(k.kode); goDaftar(); }} aria-pressed={timku === k.kode} data-dauri-tim={k.kode} style={{ '--i': i }}
                  className={`rounded-lg overflow-hidden text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe08a] ${timku === k.kode ? 'bg-[#ffc72c] text-[#1a1405]' : 'bg-[#24336f] text-[#ffffff]'}`}>
                  <KartuTim kode={k.kode} className="block w-full h-auto"/>
                  <span className="block py-2 text-sm sm:text-base font-extrabold">{k.nama}</span>
                </button>
              ))}
              {KEKELUARGAAN.length < 16 && (
                <button type="button" onClick={() => scrollTo('tanya')} data-dauri-tim="lain" style={{ '--i': 15 }} className="rounded-lg overflow-hidden text-center bg-[#24336f] text-[#ffffff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe08a]">
                  <KartuTim className="block w-full h-auto"/>
                  <span className="block py-2 text-sm sm:text-base font-extrabold">Tim lain?</span>
                </button>
              )}
            </div>
          </div></div>
        </div>
      </section>

      <div className="container-x">
        <section id="daftar" className="pt-14 scroll-mt-20 max-w-4xl">
          <H2>{board?.me ? 'Markasmu' : 'Masuk ke arena'}</H2>
          <AgentPanel me={board?.me} bonusLeft={board?.bonusLeft} onChanged={loadBoard} pilihan={pilihan} onPilih={pilih}/>
        </section>

        <section id="klasemen" className="pt-16 scroll-mt-20" data-kompetisi-klasemen>
          <H2 note={`Poin tim adalah jumlah poin ${teamTop} agen terbaiknya. Diperbarui tiap 5 menit${updated ? `, terakhir ${updated} waktu Kairo` : ''}.`}>Papan skor</H2>
          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-x-8 gap-y-12 items-start">
            <div data-kompetisi-tim>
              {board && !board.ok ? <p className="rounded-2xl bg-white/[0.05] px-5 py-8 text-ink">{empty}</p> : <Klasemen teams={teams} mine={timku}/>}
            </div>
            <div data-kompetisi-agenboard>
              <h3 className="font-display text-2xl font-extrabold text-ink mb-3 lg:mt-1">Agen teratas</h3>
              <TopSkor agents={agents} empty={empty}/>
            </div>
          </div>
        </section>

        <section className="pt-16" data-kompetisi-cara>
          <H2 note="Yang menang bukan yang paling banyak menyebar link, tapi yang paling banyak membuat temannya benar-benar belajar.">Cara mengumpulkan poin</H2>
          <div className="grid md:grid-cols-3 gap-3" data-kompetisi-poin>
            {SCORING.map(([n, title, d], i) => (
              <div key={title} className="rounded-2xl p-5 sm:p-6 flex md:block gap-5" style={i < 2 ? { background: '#1d45c4', color: '#ffffff' } : { background: '#a3161f', color: '#ffffff' }}>
                <div className={`w-16 md:w-auto shrink-0 font-display text-6xl md:text-8xl font-extrabold leading-none tabular-nums ${i < 2 ? 'text-[#ffc72c]' : 'text-[#ffffff]'}`}>{n}</div>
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
            <div className="rounded-2xl bg-[#ffc72c] text-[#1a1405] p-6 sm:p-8 flex items-center gap-5 sm:gap-8">
              <div className="rounded-xl p-3 sm:p-4 shrink-0" style={{ background: MALAM }}><Piala className="w-[clamp(56px,20vw,80px)] sm:w-36 h-auto"/></div>
              <div>
                <h3 className="text-lg sm:text-xl font-bold">Juara umum kekeluargaan</h3>
                <p className="font-display text-[clamp(24px,8.6vw,34px)] sm:text-5xl lg:text-[38px] font-extrabold leading-tight whitespace-nowrap">{rp(ev.teamPrize)}</p>
                <p className="mt-1 leading-relaxed">Masuk ke kas kekeluargaan di puncak papan skor.</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-ink mb-4">Tiga agen terbaik</h3>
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
                [ev.startLabel, 'Arena dibuka', 'Poin mulai dihitung pukul 00.00 waktu Kairo.'],
                [ev.endLabel, 'Hari terakhir', 'Kompetisi ditutup pukul 23.59 waktu Kairo.'],
                [ev.resultLabel, 'Penobatan juara', 'Pemenang diumumkan setelah pengecekan akun.'],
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
