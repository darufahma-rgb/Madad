/* Piala Talqeeh (/kompetisi): liga mengajak teman belajar, antar kekeluargaan. Konsep & aturan: src/kompetisi-config.js.
   Pendaftaran agen memakai Program Mitra (affiliate-apply); server memberi kode tautan kekeluargaan + nomor slot (ksw-1);
   papan skor dihitung server dari data asli (kompetisi-board, api/_lib/kompetisi.js).
   Nama event, tanggal, hadiah, dan daftar kekeluargaan juga ada di berkas konfigurasi itu.
   Tampilan segaya Majelis Waris: tokoh pixel, panggung hijau tua, dan perabot kayu (src/kompetisi-art.jsx).
   Bidang panggung memakai warna tetap; bagian lain mengikuti tema aplikasi. */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, KEKELUARGAAN, phaseAt, nomorSlot } from '../kompetisi-config.js';
import { Regu, Lambang, TokohTim, Kerumunan, PodiumJuara, Umbul, Lantai, PANGGUNG } from '../kompetisi-art.jsx';
import { HeirSpriteStyles } from '../components/heir-sprites.jsx';
import { MisiAgen, simpanAjak, bacaAjak } from '../kompetisi-misi.jsx';

const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;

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
    return <p className="text-xl font-bold text-[#e9c46a]" data-kompetisi-countdown="done">Arena sudah ditutup. Pemenang diumumkan {KOMPETISI.resultLabel}.</p>;
  }
  const parts = splitTime(target - now);
  return (
    <div data-kompetisi-countdown={phase}>
      <p className="font-semibold text-[#ffffff]">{phase === 'soon' ? 'Arena dibuka dalam' : 'Sisa waktu'}</p>
      <div className="mt-2 flex gap-5 sm:gap-7">
        {['hari', 'jam', 'menit', 'detik'].map((label, i) => (
          <div key={label}>
            <div className="font-display text-4xl sm:text-5xl font-extrabold text-[#e9c46a] tabular-nums leading-none min-w-[1.25em]">{String(parts[i]).padStart(2, '0')}</div>
            <div className="text-sm text-[#b9c7bd] mt-1">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const { points, misi, bonus, teamSlots, minTeamAgents, minAgentTried } = KOMPETISI;
// Bagian tiap agen tim juara, dibulatkan ke bawah ke ribuan untuk teks "sekitar".
const teamShare = Math.floor(KOMPETISI.teamPrize / teamSlots / 1000) * 1000;

const STEPS = [
  ['Daftar dan pilih kekeluargaan', `Tiap kekeluargaan punya ${teamSlots} slot agen. Masuk pakai Google, isi formulir singkat, lalu kamu dapat tautan sendiri setelah disetujui.`],
  ['Ajak teman yang butuh', 'Kirim tautanmu ke teman sekelas atau serumah yang lagi kesulitan dengan muqarrarnya. Nyobainnya gratis.'],
  ['Temani sampai mereka bisa', 'Bantu mereka memakai materinya sendiri. Poin kekeluargaanmu naik waktu mereka mulai belajar, bukan waktu mereka sekadar daftar.'],
  ['Kerjakan misi harian', `Share ke ${misi.tempat} tempat tiap hari dan ajak agen lain. Misi menambah poin agenmu sendiri.`],
];

const MISI = [
  [`+${misi.share}`, `Share ke ${misi.tempat} tempat`, 'Sekali sehari. Unggah screenshot hari itu, diperiksa otomatis dan poinnya langsung masuk.'],
  [`+${misi.ajak}`, 'Ajak agen lain', 'Poin masuk setelah dia disetujui dan 1 temannya nyobain.'],
];
const SCORING = [
  [`+${points.tried}`, 'Teman nyobain', 'Dia memakai AI Talqeeh sampai dapat hasil pertamanya.'],
  [`+${points.returned}`, 'Teman balik belajar', 'Dia memakai AI lagi di hari yang lain.'],
  [`+${points.bought}`, 'Teman beli Paket Imtihan', 'Dihitung sekali per teman, setelah pembayarannya lunas.'],
  ['0', 'Cuma daftar', 'Akun yang belum dipakai belajar belum memberi poin.'],
];

// Contoh hitungan di bawah daftar poin; ikut berubah kalau nilai poinnya diubah.
const CONTOH = { nyobain: 10, balik: 6, beli: 2 };
const contohPoin = CONTOH.nyobain * points.tried + CONTOH.balik * points.returned + CONTOH.beli * points.bought;

const RULES = [
  'Yang dihitung hanya akun baru yang dibuat lewat tautanmu selama kompetisi. Pemakaian AI dan pembayarannya juga harus selama kompetisi.',
  `Poin pembelian hanya dari Paket Imtihan, ${points.bought} poin sekali per teman. Token dan talkhis satuan tidak memberi poin.`,
  `Poin agen hanya dari misi: share ke ${misi.tempat} tempat (${misi.share} poin, sekali sehari) dan mengajak agen lain (${misi.ajak} poin per agen). Screenshot harus diambil di hari yang sama dan memperlihatkan tautanmu. Screenshot lama, editan, atau milik orang lain tidak diterima, dan poin dari kiriman curang dibatalkan.`,
  'Jangan memaksa teman membeli. Membeli dengan akun sendiri atau akun ganda dicoret.',
  `Tiap kekeluargaan diwakili paling banyak ${teamSlots} agen, siapa cepat dia dapat. Poin kekeluargaan adalah jumlah poin dari teman yang diajak semua agennya.`,
  `Hadiah juara umum dibagi rata untuk ${teamSlots} agen tim juara.`,
  'Kalau poin kekeluargaan seri, yang lebih dulu mencapainya yang menang. Kalau poin agen seri, yang temannya paling banyak nyobain yang menang, lalu yang lebih dulu mencapainya.',
  `Syarat juara: ${minTeamAgents} agen di tim itu semuanya berpoin, dan agen juara mengajak minimal ${minAgentTried} teman sampai nyobain. Hadiah yang tidak ada pemenang memenuhi syaratnya tidak dibagikan.`,
  `Satu orang satu akun. Akun palsu dan akun ganda dicoret. Lebih dari ${KOMPETISI.maxSignupsPerDay} pendaftar sehari dari satu agen tidak otomatis diberi poin dan dicek panitia.`,
  `Grup yang sama maksimal dipakai sekali dalam ${misi.jedaHari} hari, dan ikuti aturan adminnya. Spam atau janji palsu tentang Talqeeh bisa didiskualifikasi.`,
  'Panitia memeriksa semua calon pemenang sebelum pengumuman. Keputusan panitia final.',
];

const FAQ = [
  ['Apa bedanya poin agen dan poin kekeluargaan?', 'Poin kekeluargaan datang dari temanmu yang belajar, dan menentukan juara umum. Poin agen datang dari misimu sendiri, dan menentukan tiga agen terbaik.'],
  ['Siapa yang boleh ikut?', 'Masisir yang punya akun Talqeeh. Kamu mewakili kekeluargaanmu sendiri, dan tiap kekeluargaan punya ' + teamSlots + ' slot agen.'],
  ['Slot timku sudah penuh, gimana?', 'Slotnya dibuka lagi kalau ada agen yang mundur atau pendaftarannya ditolak. Sementara itu kamu bisa membantu membagikan tautan agen timmu.'],
  ['Temanku harus bayar?', 'Tidak. Temanmu bisa daftar dan nyobain gratis, dan kekeluargaanmu tetap dapat poin. Jatah gratisnya terbatas, jadi sarankan dia langsung memakai materi yang memang sedang dipelajari.'],
  ['Kalau temanku membeli paket?', `Kekeluargaanmu dapat ${points.bought} poin kalau dia membeli Paket Imtihan dan pembayarannya lunas selama kompetisi. Agen juga terdaftar di Program Mitra, jadi komisinya dihitung terpisah di sana.`],
  ['Kekeluargaanku kecil, bisa menang?', `Bisa. Semua tim cuma boleh punya ${teamSlots} agen, jadi jumlah anggota kekeluargaan tidak berpengaruh.`],
  ['Aku baru ikut di tengah jalan, masih sempat?', 'Masih. Agen bisa mendaftar selama slot timnya masih ada, tapi poin baru dihitung setelah tautanmu aktif.'],
  ['Kekeluargaanku belum ada di pilihan', 'Hubungi admin Talqeeh supaya ditambahkan sebelum kamu mendaftar. Jangan memilih kekeluargaan lain, karena kodenya tidak bisa diganti setelah disetujui.'],
  ['Kapan hadiah dibayar?', `Pemenang diumumkan ${KOMPETISI.resultLabel}. Semua hadiah, termasuk bagian tiap agen tim juara, ditransfer ke DANA atau rekening yang diisi saat daftar.`],
];
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const inputCls = 'mt-1.5 w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/60';

/* Panel agen: login → formulir pendaftaran (Program Mitra) → menunggu persetujuan → tautan + skor sendiri. */
const KartuKu = ({ kode, nama, nomor }) => (
  <div className="relative w-full sm:w-52 shrink-0 self-center rounded-xl overflow-hidden text-center pt-5" style={{ background: PANGGUNG }} data-kompetisi-kartu={kode}>
    <Lantai className="h-24"/>
    <div className="relative"><Regu kode={kode} besar/></div>
    <div className="relative px-3 pt-3 pb-4 leading-tight">
      <p className="text-xl font-extrabold text-[#ffffff] truncate">{String(nama || '').trim().split(/\s+/)[0] || 'Kamu'}</p>
      <p className="mt-0.5 font-bold text-[#e9c46a]">{nomor ? `Agen ${nomor} ` : ''}{KEKELUARGAAN.find(k => k.kode === kode)?.nama}</p>
    </div>
  </div>
);

const AgentPanel = ({ me, misiSiap, bonusLeft = 0, onChanged, pilihan, onPilih, sisaSlot }) => {
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ kode: '', name: '', whatsapp: '', payout: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  const load = async () => {
    const d = await api('affiliate-me', {}, true);
    setData(d);
    if (d?.suggestedName) setForm(f => (f.name ? f : { ...f, name: d.suggestedName }));
  };
  useEffect(() => { if (signedIn) load(); }, [signedIn]);
  useEffect(() => { if (pilihan) setForm(f => ({ ...f, kode: pilihan })); }, [pilihan]);

  const login = () => {
    try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/kompetisi', at: Date.now() })); } catch {}
    window.dispatchEvent(new CustomEvent('talqeeh:open-login', { detail: { keepPlan: false } }));
  };
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const team = KEKELUARGAAN.find(k => k.kode === form.kode);

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!team) { setErr('Pilih kekeluargaanmu dulu.'); return; }
    setBusy(true);
    const d = await api('affiliate-apply', {
      name: form.name, whatsapp: form.whatsapp, payout: form.payout, tim: team.kode, ajak: bacaAjak(),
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
        <p className="text-xl font-bold text-ink">{!team ? 'Masuk dulu pakai Google' : sisaSlot(team.kode) === 0 ? `Slot ${team.nama} sudah penuh` : `Kamu mewakili ${team.nama}`}</p>
        <p className="text-ink-muted mt-1 mb-4 leading-relaxed">{team && sisaSlot(team.kode) === 0 ? `${teamSlots} agennya sudah lengkap. Kalau kamu salah satunya, masuk untuk membuka tautanmu.`
          : `${team ? 'Masuk pakai Google, lalu lengkapi formulirnya.' : 'Setelah itu pilih kekeluargaanmu dan isi formulir singkat.'} Tautanmu aktif setelah disetujui admin.`}</p>
        <button onClick={login} className="btn btn-primary !px-6 !py-3.5 !text-base" data-kompetisi-login>Masuk dengan Google</button>
      </div>
    </div>
  );
  if (!data) return <div className={box}><p className="text-ink-muted text-sm">Memuat…</p></div>;
  if (!data.ok) return <div className={box}><p className="text-sm text-rose-300">{data.status === 'not_ready' ? 'Pendaftaran agen belum dibuka.' : 'Gagal memuat. Muat ulang halaman ini.'}</p></div>;

  const aff = data.affiliate;
  if (aff && aff.status === 'approved') {
    const link = `https://talqeeh.id/ajak/${aff.slug}`;
    const team = KEKELUARGAAN.find(k => aff.slug.startsWith(`${k.kode}-`));
    const share = `Lagi belajar buat imtihan? Coba Talqeeh. Foto atau unggah diktatmu, nanti dibantu jadi ringkasan, flashcard, dan latihan soal. Gratis buat nyobain: ${link}${team ? `\n\nAku lagi ikut Piala Talqeeh mewakili ${team.nama}. Kalau kamu nyobain lewat tautan ini, kekeluargaanku dapat poin 🙏` : ""}`;
    const inTeam = !!team;
    const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
    return (<>
      <div className={`${box} flex flex-col sm:flex-row gap-6`} data-kompetisi-agen>
        {team && <KartuKu kode={team.kode} nama={aff.name} nomor={nomorSlot(aff.slug)}/>}
        <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="font-semibold text-ink">Tautan agenmu</div>
          {me && me.poin > 0 && <div className="text-sm text-ink-muted">Agen peringkat <b className="text-emerald-400">#{me.rank}</b> · <b className="text-ink">{me.poin}</b> poin</div>}
        </div>
        <div className="mt-2 flex gap-2">
          <input readOnly value={link} className={`${inputCls} mt-0 text-sm`} onFocus={(e) => e.target.select()}/>
          <button onClick={copy} className="btn btn-ghost px-4 text-sm shrink-0">{copied ? 'Tersalin' : 'Salin'}</button>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener" className="btn btn-primary !px-6 !py-3.5 !text-base mt-3 inline-flex">Share ke WhatsApp</a>
        {me && <p className="mt-5 text-ink">Sumbanganmu untuk {me.kekeluargaan}: <b className="text-emerald-400">{me.poinTim} poin</b></p>}
        {me && <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-center">
          {[['Daftar', me.daftar, 0], ['Nyobain', me.nyobain, points.tried], ['Balik belajar', me.balik, points.returned], ['Beli paket', me.beli || 0, points.bought]].map(([l, n, nilai]) => (
            <div key={l} className="rounded-lg bg-white/[0.06] py-3"><div className="font-display text-2xl font-extrabold text-ink">{n}</div><div className="mt-1 text-[13px] text-ink-muted">{l}</div>{nilai > 0 && <div className={`text-[13px] font-semibold ${n ? 'text-emerald-400' : 'text-ink-muted'}`}>{n ? `+${n * nilai} poin` : `+${nilai} per teman`}</div>}</div>
          ))}
        </div>}
        {me && <div className="mt-4 space-y-1.5 text-sm text-ink-muted" data-kompetisi-saran>
          {me.poinTim > 0 && me.teamRank > 0 && <p>{me.kekeluargaan} sekarang di peringkat <b className="text-ink">#{me.teamRank}</b>.</p>}
          {me.poin > 0 && me.rank > 1 && <p>{me.gap > 0 ? `Agen di atasmu unggul ${me.gap} poin.` : "Poin agenmu sama dengan agen di atasmu. Tambah teman yang nyobain untuk menyalip."}</p>}
          {me.daftar > me.nyobain && <p>{me.daftar - me.nyobain} temanmu sudah daftar tapi belum nyobain. Temani mereka mencoba, poinnya masuk ke kekeluargaanmu.</p>}
          {me.bonus ? <p className="text-emerald-300">Kamu masuk daftar penerima bonus {rp(bonus.amount)}, menunggu pengecekan panitia.</p>
            : me.nyobain < bonus.target && bonusLeft > 0 && <p>{bonus.target - me.nyobain} teman lagi sampai nyobain untuk bonus {rp(bonus.amount)}. Sisa {bonusLeft} tempat.</p>}
        </div>}
        {!inTeam && <p className="text-xs text-amber-300 mt-3">Kode tautanmu belum berawalan kode kekeluargaan, jadi belum masuk papan skor. Hubungi admin Talqeeh untuk dipindahkan.</p>}
        </div>
      </div>
      {inTeam && nomorSlot(aff.slug) && <MisiAgen slug={aff.slug} me={me} siap={misiSiap} api={api}/>}
    </>);
  }
  if (aff && aff.status === 'pending') return (
    <div className={box}>
      <div className="font-semibold text-ink">Pendaftaranmu sedang diperiksa</div>
      <p className="text-sm text-ink-muted mt-1">Tautanmu nanti: <b className="text-ink">talqeeh.id/ajak/{aff.slug}</b>. Biasanya disetujui dalam 1×24 jam, lalu tautanmu muncul di sini.</p>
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
          {KEKELUARGAAN.map(k => <option key={k.kode} value={k.kode} disabled={sisaSlot(k.kode) === 0}>{k.nama}, {k.lengkap}{sisaSlot(k.kode) === 0 ? ' (penuh)' : ''}</option>)}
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
      {team && sisaSlot(team.kode) !== 0 && <p className="text-sm text-ink-muted leading-relaxed" data-kompetisi-nomor>Tautanmu dibuat otomatis: <b className="text-ink">talqeeh.id/ajak/{team.kode}-1</b>{Array.from({ length: teamSlots - 1 }, (_, i) => `${i === teamSlots - 2 ? ' atau' : ','} -${i + 2}`).join('')}, sesuai slot yang kosong.</p>}
      {team && sisaSlot(team.kode) === 0 && <p className="text-sm text-amber-300">{teamSlots} slot agen {team.nama} sudah terisi. Kalau ada yang mundur, slotnya dibuka lagi.</p>}
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      <button disabled={busy || (team && sisaSlot(team.kode) === 0)} className="btn btn-primary !px-6 !py-3.5 !text-base disabled:opacity-60" data-kompetisi-submit>{busy ? 'Mengirim…' : 'Daftar jadi agen'}</button>
      </div>
    </form>
  );
};

const H2 = ({ children, note }) => (
  <div className="mb-7">
    <h2 className="font-display !text-[32px] md:!text-5xl font-extrabold tracking-tight leading-tight text-ink">{children}</h2>
    {note && <p className="text-ink-muted mt-2 max-w-2xl leading-relaxed">{note}</p>}
  </div>
);

const CSS = `
@keyframes dauri-masuk { from { opacity: 0; transform: translateY(16px); } }
.dauri-naik { animation: dauri-masuk .55s cubic-bezier(.2,.8,.3,1) backwards; animation-delay: calc(var(--i, 0) * 60ms); }
[data-dauri-tim] .dauri-tokoh { transition: transform .18s steps(3, end); }
[data-dauri-tim]:hover .dauri-tokoh, [data-dauri-tim][aria-pressed="true"] .dauri-tokoh { transform: translateY(-6px); }
[data-dauri-tim]:focus-visible { outline: 2px solid #3ecf8e; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .dauri-naik { animation: none; } [data-dauri-tim] .dauri-tokoh { transition: none; } }`;

/* Papan skor: tim yang sudah punya agen; baris kosong mengisi sampai 5 supaya bentuk papannya tetap terlihat sebelum arena dibuka. */
const Baris = ({ no, kode, nama, ket, nilai, juara, aku, tim }) => (
  <li className={`flex items-center gap-3 sm:gap-4 rounded-lg px-3 sm:px-4 py-1.5 min-h-[60px] ${juara ? 'bg-[#3ecf8e] text-[#04150d]' : aku ? 'bg-emerald-500/20 text-ink' : 'bg-white/[0.05] text-ink'} ${nama ? '' : 'opacity-60'}`} data-dauri-baris={nama ? kode || 'agen' : 'kosong'}>
    <span className="w-6 text-lg font-extrabold text-center tabular-nums">{no}</span>
    {tim && nama ? <Lambang kode={kode} size={46}/>
      : <span className="relative block shrink-0"><TokohTim kode={kode} size={44} dim={!nama}/><Lambang kode={kode} size={24} className="absolute -right-2 -bottom-0.5"/></span>}
    <span className="min-w-0 flex-1 leading-tight">
      <span className="block truncate text-[17px] font-bold">{nama || 'Belum terisi'}</span>
      {ket && <span className={`block mt-0.5 text-[13px] ${juara ? '' : 'text-ink-muted'}`}>{ket}</span>}
    </span>
    <span className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums">{nilai}</span>
  </li>
);
const kosong = (n, mulai) => Array.from({ length: Math.max(0, n) }, (_, i) => <Baris key={`kosong-${i}`} no={mulai + i + 1} nilai="0"/>);

const Klasemen = ({ teams, mine }) => {
  const isi = teams.filter(r => r.agen > 0 || r.poin > 0);
  return <ol className="space-y-1.5">
    {isi.map((r, i) => <Baris key={r.kode} tim no={i + 1} kode={r.kode} nama={r.nama} nilai={r.poin} juara={i === 0 && r.poin > 0} aku={r.kode === mine}
      ket={`${r.agen} dari ${teamSlots} agen${r.poin > 0 && !r.layak ? `, perlu ${minTeamAgents} agen berpoin untuk juara` : ''}`}/>)}
    {kosong(5 - isi.length, isi.length)}
  </ol>;
};

const TopSkor = ({ agents }) => (
  <ol className="space-y-1.5">
    {agents.slice(0, 20).map((r, i) => <Baris key={`${r.agen}-${i}`} no={i + 1} kode={KEKELUARGAAN.find(k => k.nama === r.kekeluargaan)?.kode} nama={`${r.agen}${r.me ? ' (kamu)' : ''}`}
      nilai={r.poin} juara={i === 0} aku={r.me} ket={`${r.kekeluargaan}, ${r.nyobain} teman nyobain`}/>)}
    {kosong(5 - agents.length, agents.length)}
  </ol>
);

const DaftarPoin = ({ isi, className }) => (
  <div className={`grid gap-x-10 gap-y-7 ${className}`}>
    {isi.map(([n, title, d]) => (
      <div key={title} className="flex md:block items-start gap-5">
        <div className={`font-display w-[88px] md:w-auto shrink-0 text-5xl md:text-7xl font-extrabold leading-none ${n !== '0' ? 'text-emerald-400' : 'text-rose-300'}`}>{n}</div>
        <div className="md:pt-4"><h4 className="text-lg font-bold text-ink">{title}</h4><p className="mt-1 text-ink-muted leading-relaxed">{d}</p></div>
      </div>
    ))}
  </div>
);

const KompetisiPage = () => {
  const ev = KOMPETISI;
  useEffect(() => { simpanAjak(window.location.hash); }, []);
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [board, setBoard] = useState(null);
  // Tim yang dipilih dari deretan tokoh tim; diingat supaya tetap terpilih setelah login Google.
  const [pilihan, setPilihan] = useState(() => { try { const k = sessionStorage.getItem('dauri_tim'); return KEKELUARGAAN.some(x => x.kode === k) ? k : ''; } catch { return ''; } });
  const loadBoard = async () => setBoard(await api('kompetisi-board', {}, signedIn));
  useEffect(() => { loadBoard(); }, [signedIn]);
  const agents = board?.ok ? board.agents.filter(r => r.poin > 0) : [];
  const berjalan = agents.length > 0 || (board?.ok && board.teams.some(r => r.poin > 0));
  const teams = board?.ok ? board.teams : [];
  const updated = board?.updatedAt ? new Date(board.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) : '';
  const empty = !board ? 'Memuat papan skor…' : !board.ok ? 'Papan skor belum bisa dimuat. Coba lagi sebentar.'
    : phaseAt(Date.now()).phase === 'soon' ? `Poin mulai dihitung ${ev.startLabel}.` : 'Belum ada poin. Jadilah yang pertama.';
  const goDaftar = () => scrollTo('daftar');
  // Sisa slot agen satu tim; null selama papan skor belum termuat (server tetap memeriksa saat mendaftar).
  const sisaSlot = (kode) => (board?.ok ? Math.max(0, teamSlots - (board.terisi?.[kode] || 0)) : null);
  const pilih = (kode) => { setPilihan(kode); try { sessionStorage.setItem('dauri_tim', kode); } catch {} };
  const timku = board?.me ? KEKELUARGAAN.find(k => k.nama === board.me.kekeluargaan)?.kode : pilihan;

  useEffect(() => {
    const prev = document.title;
    document.title = `${ev.name}: ${ev.tagline} | Talqeeh`;
    return () => { document.title = prev; };
  }, []);

  return (
    <div className="pb-20" data-kompetisi>
      <style>{CSS}</style><HeirSpriteStyles/>
      <section className="relative overflow-hidden" style={{ background: PANGGUNG }}>
        <Umbul/>
        <div className="container-x relative"><div className="pt-8 pb-8 lg:pt-12 lg:pb-12 flex flex-col-reverse lg:grid lg:grid-cols-[1fr_1.1fr] gap-x-10 gap-y-7 lg:items-center">
          <div>
            <h1 className="dauri-naik font-display !text-[clamp(44px,14.5vw,64px)] sm:!text-7xl lg:!text-[88px] !leading-[0.98] font-extrabold text-[#ffffff]">Piala<br/><span className="text-[#3ecf8e]">Talqeeh</span></h1>
            <p className="dauri-naik mt-4 max-w-md text-xl lg:text-2xl font-bold text-[#ffffff] leading-snug" style={{ '--i': 1 }}>Ajak temanmu belajar. Bawa kekeluargaanmu jadi juara.</p>
            <p className="dauri-naik mt-2 max-w-lg text-[17px] leading-relaxed text-[#d5e0d8]" style={{ '--i': 2 }}>{ev.startLabel} sampai {ev.endLabel}. Total hadiah {rp(ev.totalPrize)}.</p>
            <div className="dauri-naik mt-6 flex flex-col sm:flex-row gap-3" style={{ '--i': 3 }}>
              <button onClick={goDaftar} className="btn btn-primary !px-7 !py-4 !text-base !font-bold" data-kompetisi-cta>{board?.me ? 'Buka tautanmu' : 'Daftar jadi agen'}</button>
              <button onClick={() => scrollTo('klasemen')} className="rounded-lg px-7 py-4 text-base leading-none font-semibold text-[#ffffff] bg-[#1d4034] hover:bg-[#265343] transition">Lihat papan skor</button>
            </div>
            <div className="dauri-naik mt-8" style={{ '--i': 4 }}><Countdown/></div>
          </div>
          <Kerumunan/>
        </div></div>
      </section>

      <div className="container-x">
        <section className="pt-14" data-kompetisi-perolehan>
          <H2 note="Ada dua papan skor: satu untuk kekeluargaan, satu untuk agen.">Cara dapat poin</H2>
          <h3 className="text-2xl font-bold text-ink">Poin kekeluargaan</h3>
          <p className="mt-1 mb-6 text-ink-muted">Dari teman yang kamu ajak. Menentukan juara umum, hadiahnya {rp(ev.teamPrize)}.</p>
          <div data-kompetisi-poin><DaftarPoin isi={SCORING} className="md:grid-cols-2 lg:grid-cols-4"/></div>
          <p className="mt-8 rounded-xl bg-emerald-500/15 px-5 py-4 text-[17px] text-ink leading-relaxed" data-kompetisi-contoh>Contoh: {CONTOH.nyobain} teman nyobain, {CONTOH.balik} balik belajar, dan {CONTOH.beli} beli Paket Imtihan. Kamu menyumbang <b className="text-emerald-400">{contohPoin} poin</b> untuk kekeluargaanmu.</p>
          <h3 className="mt-12 text-2xl font-bold text-ink">Poin agen</h3>
          <p className="mt-1 mb-6 text-ink-muted">Dari misimu sendiri. Menentukan tiga agen terbaik, hadiahnya sampai {rp(ev.agentPrizes[0])}.</p>
          <div data-kompetisi-misi><DaftarPoin isi={MISI} className="md:grid-cols-2"/></div>
        </section>

        <section className="pt-20" data-kompetisi-peserta>
          <H2 note={`Tiap kekeluargaan cuma punya ${teamSlots} slot agen. Ketuk timmu untuk mendaftar.`}>Siapa yang kamu wakili?</H2>
          <div className="relative rounded-2xl overflow-hidden px-2 py-5 sm:px-5 sm:py-7 grid grid-cols-4 lg:grid-cols-8 gap-x-1 gap-y-5 sm:gap-y-7" style={{ background: PANGGUNG }}>
            <Lantai className="h-full"/>
            {KEKELUARGAAN.map((k, i) => (
              <button key={k.kode} type="button" title={k.lengkap} onClick={() => { pilih(k.kode); goDaftar(); }}
                aria-pressed={timku === k.kode} data-dauri-tim={k.kode} style={{ '--i': i * 0.6 }} className="dauri-naik relative rounded-xl py-1 text-center">
                <Regu kode={k.kode}/>
                <span className={`inline-block mt-2 px-1.5 sm:px-2.5 py-1 rounded-md text-[13px] sm:text-[15px] leading-tight font-bold ${timku === k.kode ? 'bg-[#3ecf8e] text-[#04150d]' : 'text-[#ffffff]'}`}>{k.nama}</span>
                {sisaSlot(k.kode) != null && <span className={`block mt-0.5 text-xs sm:text-[13px] ${sisaSlot(k.kode) ? 'text-[#b9c7bd]' : 'text-[#e9c46a]'}`} data-dauri-slot={sisaSlot(k.kode)}>{sisaSlot(k.kode) ? `${sisaSlot(k.kode)} slot lagi` : 'Penuh'}</span>}
              </button>
            ))}
          </div>
        </section>

        <p className="mt-3 text-sm text-ink-muted">Logo milik kekeluargaan masing-masing.</p>

        <section id="daftar" className="pt-16 scroll-mt-16">
          <H2>{board?.me ? 'Markasmu' : 'Daftar jadi agen'}</H2>
          <AgentPanel me={board?.me} misiSiap={!!board?.misiSiap} bonusLeft={board?.bonusLeft} onChanged={loadBoard} pilihan={pilihan} onPilih={pilih} sisaSlot={sisaSlot}/>
        </section>

        <section id="klasemen" className="pt-20 scroll-mt-12" data-kompetisi-klasemen>
          <H2 note={berjalan ? `Poin kekeluargaan dari teman yang belajar, poin agen dari misi. Diperbarui tiap 5 menit${updated ? `, terakhir ${updated} waktu Kairo` : ''}.` : `${empty} Poin kekeluargaan dari teman yang belajar, poin agen dari misi.`}>Papan skor</H2>
          {(!board || board.ok) && <div className="grid lg:grid-cols-2 gap-x-8 gap-y-10 items-start">
            <div data-kompetisi-tim><h3 className="text-xl font-bold text-ink mb-3">Kekeluargaan</h3><Klasemen teams={teams} mine={timku}/></div>
            <div data-kompetisi-agenboard><h3 className="text-xl font-bold text-ink mb-3">Agen teratas</h3><TopSkor agents={agents}/></div>
          </div>}
        </section>

        <section className="pt-20" data-kompetisi-cara>
          <H2>Cara ikut</H2>
          <ol className="rounded-2xl text-[#ffffff] p-6 sm:p-8 grid md:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-6" style={{ background: PANGGUNG }}>
            {STEPS.map(([title, d]) => <li key={title}><h3 className="text-lg font-bold">{title}</h3><p className="text-[#d5e0d8] mt-1 leading-relaxed">{d}</p></li>)}
          </ol>
        </section>

        <section id="hadiah" className="pt-20 scroll-mt-12" data-kompetisi-hadiah>
          <H2 note={`Total ${rp(ev.totalPrize)}, semuanya untuk agen.`}>Hadiah</H2>
          <div className="relative rounded-2xl overflow-hidden px-4 pt-7 pb-6 sm:px-8 sm:pt-9 sm:pb-9 grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-10 lg:items-end" style={{ background: PANGGUNG }}>
            <Lantai className="h-32"/>
            <div className="relative lg:self-center">
              <h3 className="text-xl font-bold text-[#ffffff]">Juara umum kekeluargaan</h3>
              <p className="font-display text-[clamp(44px,14vw,76px)] font-extrabold leading-tight text-[#3ecf8e] whitespace-nowrap">{rp(ev.teamPrize)}</p>
              <p className="text-[17px] text-[#d5e0d8] leading-relaxed">Dibagi rata untuk {teamSlots} agen tim juara, sekitar <b className="text-[#ffffff]">{rp(teamShare)} per orang</b>.</p>
              <p className="mt-5 text-[17px] text-[#ffffff] leading-relaxed max-w-md">Bonus <b>{rp(bonus.amount)}</b> untuk {bonus.slots} agen tercepat yang mengajak {bonus.target} teman sampai nyobain. Juara juga bisa dapat.</p>
            </div>
            <div className="relative" data-kompetisi-podium>
              <h3 className="text-xl font-bold text-[#ffffff] text-center mb-5">Tiga agen terbaik</h3>
              <PodiumJuara hadiah={KOMPETISI.agentPrizes.map(rp)}/>
            </div>
          </div>
        </section>

        <section className="pt-20">
          <H2>Jadwal</H2>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-7">
            {[
              ['Sekarang', 'Pendaftaran dibuka', `Ajak dua teman sekekeluargaan supaya ${teamSlots} slot timmu lengkap.`],
              [ev.startLabel, 'Arena dibuka', 'Poin mulai dihitung pukul 00.00 waktu Kairo.'],
              [ev.endLabel, 'Hari terakhir', 'Kompetisi ditutup pukul 23.59 waktu Kairo.'],
              [ev.resultLabel, 'Penobatan juara', 'Pemenang diumumkan setelah pengecekan akun.'],
            ].map(([when, judul, what]) => (
              <div key={when}>
                <dt className="font-display text-2xl font-extrabold text-emerald-400 whitespace-nowrap">{when}</dt>
                <dd className="mt-1"><span className="block font-bold text-ink">{judul}</span><span className="block mt-0.5 text-ink-muted leading-relaxed">{what}</span></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="pt-20 grid lg:grid-cols-2 gap-x-14 gap-y-16">
          <div>
            <H2>Aturan main</H2>
            <ul className="list-disc pl-5 space-y-2.5 text-ink-muted leading-relaxed marker:text-emerald-400">{RULES.map(r => <li key={r}>{r}</li>)}</ul>
          </div>
          <div id="tanya" className="scroll-mt-12">
            <H2>Tanya jawab</H2>
            <div className="space-y-1.5">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group rounded-lg bg-white/[0.05] px-5 py-4">
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-ink font-semibold">
                    {q}<span aria-hidden className="text-2xl leading-none text-emerald-400 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="text-ink-muted mt-2 leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
            <button onClick={goDaftar} className="btn btn-primary !px-7 !py-4 !text-base !font-bold mt-8">{board?.me ? 'Buka tautanmu' : 'Daftar jadi agen'}</button>
          </div>
        </section>
      </div>
    </div>
  );
};

Object.assign(window, { KompetisiPage });
