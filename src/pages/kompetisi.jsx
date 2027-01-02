/* Piala Talqeeh (/kompetisi): lomba mengajak teman belajar, antar kekeluargaan. Konsep & aturan: src/kompetisi-config.js.
   Terbuka untuk semua Masisir: pendaftaran (affiliate-apply) langsung aktif dan server memberi kode link ksw-1, ksw-2, ...;
   papan skor dihitung server dari data asli (kompetisi-board, api/_lib/kompetisi.js).
   Nama event, tanggal, hadiah, dan daftar kekeluargaan juga ada di berkas konfigurasi itu.
   Tampilannya mengikuti poster lomba: langit pixel hijau, tanah emas, kartu krem, tokoh pixel (src/kompetisi-art.jsx).
   Warnanya tetap di tema gelap maupun terang; variabel tema diganti khusus di dalam .piala (lihat CSS di bawah). */
import React, { useState, useEffect } from 'react';
import { KOMPETISI, KEKELUARGAAN, daftarMisi, phaseAt, babakAt, nomorPeserta, pesertaPiala, masihLomba } from '../kompetisi-config.js';
import { Regu, useLebar, Kerumunan, PodiumJuara, Umbul, Langit } from '../kompetisi-art.jsx';
import { HeirSpriteStyles } from '../components/heir-sprites.jsx';
import { MisiPeserta, simpanAjak, bacaAjak } from '../kompetisi-misi.jsx';
import { PapanSkor, PAPAN_CSS } from '../kompetisi-papan.jsx';
import { ShareKlasemen } from '../kompetisi-klasemen.jsx';
import { MateriShare } from '../kompetisi-materi.jsx';
import { AjakanPiala } from '../piala-ajakan.jsx';
import { KartuGrup } from '../piala-grup.jsx';
import { namaUtama } from '../termin.js';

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

/* Papan jadwal: hitung mundur di atas garis waktu lomba (mulai sampai selesai). Garisnya terisi selama lomba berjalan. */
const Jadwal = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const { phase, target } = phaseAt(now);
  const parts = splitTime(target - now);
  const mulai = Date.parse(KOMPETISI.startsAt), jalan = Math.min(1, Math.max(0, (now - mulai) / (Date.parse(KOMPETISI.endsAt) - mulai))) * 100;
  return (
    <div className="relative overflow-hidden rounded-2xl px-4 py-5 sm:p-7 text-[#ffffff]" data-kompetisi-countdown={phase}>
      <Langit gelap/>
      <div className="relative">
        {phase === 'done'
          ? <p className="text-xl font-bold text-center text-balance">Arena sudah ditutup. Pemenang diumumkan {KOMPETISI.resultLabel}.</p>
          : <>
            <p className="text-center text-lg sm:text-xl font-bold">{phase === 'soon' ? 'Arena dibuka dalam' : 'Arena ditutup dalam'}</p>
            <div className="mt-3.5 grid grid-cols-4 gap-2 sm:gap-3">
              {['hari', 'jam', 'menit', 'detik'].map((label, i) => (
                <div key={label} className="rounded-xl bg-[#f8efda] pt-3 pb-2.5 text-center text-[#0a2419]" style={{ boxShadow: '0 4px 0 #b98a3a' }}>
                  <div className="font-display text-[40px] sm:text-[52px] font-extrabold tabular-nums tracking-tight leading-none">{String(parts[i]).padStart(2, '0')}</div>
                  <div className="mt-1 text-sm font-semibold text-[#085c3d]">{label}</div>
                </div>
              ))}
            </div>
          </>}
        <div className="mt-6 flex items-end justify-between gap-3">
          {[['Mulai', KOMPETISI.startLabel], ['Selesai', KOMPETISI.endLabel]].map(([ket, tgl], i) => (
            <p key={ket} className={i ? 'text-right' : ''}><span className="block text-sm text-[#d5e0d8]">{ket}</span><b className="block text-lg sm:text-xl font-extrabold leading-tight text-[#fbd56f]">{tgl}</b></p>
          ))}
        </div>
        <div aria-hidden className="relative mt-3 h-3">
          <span className="absolute inset-x-0 top-1 h-1 bg-[#ffffff]/25"/>
          <span className="absolute left-0 top-1 h-1 bg-[#fbd56f]" style={{ width: `${jalan}%` }}/>
          <span className="absolute left-0 top-0 h-3 w-3 bg-[#fbd56f]"/>
          <span className={`absolute right-0 top-0 h-3 w-3 ${phase === 'done' ? 'bg-[#fbd56f]' : 'bg-[#9db8aa]'}`}/>
        </div>
      </div>
    </div>
  );
};

const { points, misi, bonus, token, teamWinners, minTeamAgents, minAgentTried } = KOMPETISI;
// Bagian tiap penerima hadiah juara umum, dibulatkan ke bawah ke ribuan untuk teks "sekitar".
const teamShare = Math.floor(KOMPETISI.teamPrize / teamWinners / 1000) * 1000;
const hadiahToken = `${token.jumlah.toLocaleString('id-ID')} token`;
const slotBabak = Math.floor(bonus.slots / bonus.babak.length);

// Kotak angka di HP: poin, jumlah teman, dan nomor langkah.
const KEPING = 'h-[54px] w-[54px] shrink-0 flex-col items-center justify-center rounded-xl bg-[#0c2a1f] font-extrabold leading-none text-[#fbd56f]';

// Target bertingkat: yang terdekat bisa dicapai semua orang.
const TARGET = [
  [token.teman, hadiahToken, 'Untuk semua peserta, tanpa rebutan. Masuk otomatis ke akunmu.'],
  [bonus.target, rp(bonus.amount), `Untuk ${slotBabak} peserta tercepat. Dibuka ${bonus.babak.length} kali: ${bonus.babak.map(b => b.label).join(' dan ')}.`],
  [minAgentTried, `Sampai ${rp(KOMPETISI.agentPrizes[0])}`, 'Mulai boleh bersaing jadi tiga peserta terbaik.'],
];
const TargetTeman = () => (<>
  <p className="md:hidden rounded-t-2xl bg-[#f8efda] px-4 pt-4 text-[17px] font-extrabold leading-snug text-ink">Kalau temanmu nyobain, kamu dapat</p>
  <ol className="grid md:grid-cols-3 md:gap-4 max-md:rounded-b-2xl max-md:bg-[#f8efda] max-md:px-4 max-md:pb-1.5 max-md:divide-y max-md:divide-[#0a2419]/10" data-kompetisi-target>
    {TARGET.map(([n, hadiah, d]) => (
      <li key={n} className="relative max-md:min-h-[78px] max-md:py-3 max-md:pl-[66px] md:rounded-2xl md:bg-[#f8efda] md:p-6">
        <span aria-hidden className={`${KEPING} absolute left-0 top-3 flex md:hidden`}><span className="text-xl">{n}</span><span className="mt-0.5 text-xs font-semibold">teman</span></span>
        <p className="font-bold text-ink max-md:sr-only">{n} teman nyobain</p>
        <p className="md:mt-0.5 font-display text-[21px] md:text-[28px] font-extrabold leading-tight tracking-tight text-emerald-400">{hadiah}</p>
        <p className="mt-0.5 md:mt-1.5 text-sm md:text-base text-ink-muted leading-snug md:leading-relaxed">{d}</p>
      </li>
    ))}
  </ol>
</>);
// Kemajuan peserta sendiri ke tiap target.
const TargetKu = ({ me, sisa }) => {
  const b = babakAt(Date.now()), diBabak = me.bonusTeman?.[b] ?? me.nyobain;
  const isi = [
    [token.teman, hadiahToken, me.nyobain, 'Tercapai. Tokennya masuk otomatis ke akunmu.'],
    ...(me.bonus || sisa?.[b] > 0 ? [[bonus.target, me.bonus ? rp(bonus.amount) : `${rp(bonus.amount)}, sisa ${sisa[b]} tempat`, me.bonus ? bonus.target : diBabak, 'Kamu masuk daftar penerima, menunggu pengecekan panitia.']] : []),
    [minAgentTried, 'Boleh bersaing jadi tiga peserta terbaik', me.nyobain, 'Tercapai. Kejar poin terbanyak.'],
  ];
  return (
    <ul className="mt-5 space-y-3.5" data-kompetisi-targetku>
      {isi.map(([n, hadiah, punya, selesai]) => (
        <li key={n}>
          <div className="flex items-baseline justify-between gap-3"><b className="text-ink">{hadiah}</b><span className="shrink-0 tabular-nums text-ink-muted">{Math.min(punya, n)} dari {n} teman</span></div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#0c2a1f]/15"><div className="h-full rounded-full bg-[#0c7a50]" style={{ width: `${Math.min(100, punya / n * 100)}%` }}/></div>
          {punya >= n && <p className="mt-1 text-sm text-emerald-400">{selesai}</p>}
        </li>
      ))}
    </ul>
  );
};

const STEPS = [
  ['Daftar dan pilih kekeluargaan', 'Semua Masisir boleh ikut. Masuk pakai Google, isi formulir singkat, dan linkmu langsung jadi.'],
  ['Ajak teman yang butuh', 'Kirim linkmu ke teman sekelas atau serumah yang lagi kesulitan dengan muqarrarnya. Nyobainnya gratis.'],
  ['Ajak orang gabung ke timmu', 'Yang kamu ajak ikut lomba juga dapat link sendiri dan bisa mengajak lagi. Makin banyak yang ikut, makin besar peluang timmu.'],
  ['Kerjakan misi harian', `Share ke ${misi.tempat} tempat tiap hari untuk tambahan poin pesertamu.`],
];

// Contoh hitungan di bawah daftar poin; ikut berubah kalau nilai poinnya diubah.
const CONTOH = { nyobain: 10, balik: 6, beli: 2 };
const contohPoin = CONTOH.nyobain * points.tried + CONTOH.balik * points.returned + CONTOH.beli * points.bought;

// Aturan main: dua papan yang kebaca sekilas, lalu rincian resminya per topik (ATURAN_DETAIL).
const DIHITUNG = [
  ['Akun baru dari linkmu', 'Dibuat dan dipakai belajar selama lomba.'],
  [`${namaUtama()} yang lunas`, 'Sekali per teman. Token dan talkhis satuan tidak memberi poin.'],
  ['Screenshot dari hari itu', 'Linkmu harus kelihatan di gambarnya.'],
  [`Grup yang sama tiap ${misi.jedaHari} hari`, 'Ikuti juga aturan admin grupnya.'],
];
const DICORET = [
  ['Akun palsu atau akun ganda', 'Satu orang cuma boleh punya satu akun.'],
  ['Beli pakai akun sendiri', 'Yang dihitung cuma pembelian temanmu.'],
  ['Screenshot lama, editan, atau punya orang', 'Poin dari kiriman curang dibatalkan.'],
  ['Spam, maksa beli, atau janji palsu', 'Kamu bisa dikeluarkan dari lomba.'],
];
const ATURAN_DETAIL = [
  ['Syarat jadi juara', [
    `Kekeluargaan juara punya minimal ${minTeamAgents} peserta yang berpoin.`,
    `Peserta terbaik mengajak minimal ${minAgentTried} teman sampai nyobain.`,
    'Hadiah yang tidak ada pemenang memenuhi syaratnya tidak dibagikan.',
  ]],
  ['Kalau poinnya seri', [
    'Kekeluargaan: yang lebih dulu mencapai poin itu yang menang.',
    'Peserta: yang temannya paling banyak nyobain yang menang. Kalau masih sama, yang lebih dulu mencapainya.',
  ]],
  ['Hadiah token', [
    `${hadiahToken} untuk tiap peserta yang ${token.teman} temannya nyobain, sekali per orang.`,
    `Kalau kekeluargaannya juara, peserta itu dapat ${hadiahToken} lagi setelah pengumuman.`,
    'Token dipakai untuk belajar di Talqeeh dan tidak bisa diuangkan.',
  ]],
  [`Bonus ${rp(bonus.amount)}`, [
    `Dibuka ${bonus.babak.length} kali, mulai ${bonus.babak.map(b => b.label).join(' dan ')}. Tiap kali ada ${slotBabak} tempat.`,
    `Dapatnya yang paling cepat ${bonus.target} temannya nyobain. Hitungannya mulai dari nol lagi di pembukaan kedua.`,
    'Satu orang cuma bisa dapat sekali.',
  ]],
  ['Pembagian hadiah juara umum', [
    `Dibagi rata untuk ${teamWinners} peserta yang menyumbang poin terbanyak di kekeluargaan juara.`,
    'Poin kekeluargaan adalah jumlah poin semua pesertanya, tanpa batas jumlah peserta.',
  ]],
  ['Pengecekan panitia', [
    `Lebih dari ${KOMPETISI.maxSignupsPerDay} pendaftar sehari dari satu peserta tidak otomatis dapat poin. Panitia cek dulu.`,
    'Semua calon pemenang diperiksa sebelum pengumuman.',
    'Keputusan panitia final.',
  ]],
];
// Tanda centang dan silang dari kotak pixel, 7 x 7.
const TANDA = { ya: ['6,1', '5,2', '4,3', '3,4', '2,5', '1,4', '0,3'], tidak: ['0,0', '1,1', '2,2', '3,3', '4,4', '5,5', '6,6', '6,0', '5,1', '4,2', '2,4', '1,5', '0,6'] };
const PapanAturan = ({ judul, isi, jenis }) => {
  const ya = jenis === 'ya';
  return (
    <section className={`rounded-2xl p-4 sm:p-7 ${ya ? 'bg-[#f8efda] text-[#0a2419]' : 'bg-[#0c2a1f] text-[#ffffff]'}`} data-kompetisi-aturan={jenis}>
      <h3 className={`font-display text-[22px] sm:text-[32px] font-extrabold leading-tight tracking-tight ${ya ? 'text-[#085c3d]' : 'text-[#fbd56f]'}`}>{judul}</h3>
      <ul className="mt-2.5 space-y-2.5 sm:mt-5 sm:space-y-4">
        {isi.map(([t, d]) => (
          <li key={t} className="flex gap-3 sm:gap-3.5">
            <svg aria-hidden viewBox="-1 -1 9 9" shapeRendering="crispEdges" className="mt-0.5 h-5 w-5 sm:h-6 sm:w-6 shrink-0" fill={ya ? '#0c7a50' : '#f08a7c'}>{TANDA[jenis].map(p => { const [x, y] = p.split(',').map(Number); return <rect key={p} x={Math.max(0, x - .25)} y={Math.max(0, y - .25)} width="1.5" height="1.5"/>; })}</svg>
            <span className="min-w-0 text-sm sm:text-base leading-snug sm:leading-relaxed"><b className="block text-base sm:text-lg leading-snug">{t}</b><span className={ya ? 'text-ink-muted' : 'text-[#d5e0d8]'}>{d}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
};
// Baris yang bisa dibuka, dipakai rincian aturan dan tanya jawab.
const Lipat = ({ judul, children }) => (
  <details className="group rounded-lg bg-[#f8efda] max-md:rounded-none max-md:border-b max-md:border-[#0a2419]/10 max-md:first:rounded-t-2xl max-md:last:rounded-b-2xl max-md:last:border-b-0">
    <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center justify-between gap-3 rounded-lg px-4 py-3.5 sm:px-5 sm:py-4 text-[15px] sm:text-base leading-snug text-ink font-semibold">
      {judul}<span aria-hidden className="text-2xl leading-none text-emerald-400 transition-transform group-open:rotate-45">+</span>
    </summary>
    <div className="px-4 pb-3.5 sm:px-5 sm:pb-4 text-[15px] sm:text-base text-ink-muted leading-relaxed">{children}</div>
  </details>
);

const FAQ = [
  ['Siapa yang boleh ikut?', 'Semua Masisir. Kamu mewakili kekeluargaanmu sendiri, dan linkmu langsung jadi begitu selesai daftar.'],
  ['Gimana caranya kekeluargaanku menang?', 'Kekeluargaan dengan poin terbanyak yang menang. Poin semua pesertanya dijumlahkan, jadi ajak teman belajar lewat linkmu dan ajak orang sekekeluargaanmu ikut lomba juga.'],
  ['Apa bedanya poin peserta dan poin kekeluargaan?', 'Poin dari temanmu yang belajar masuk ke dua-duanya. Di kekeluargaan, poin semua peserta dijumlahkan untuk menentukan juara umum. Poin pesertamu cuma dari ajakanmu sendiri ditambah misi, dan menentukan tiga peserta terbaik.'],
  ['Siapa yang menerima hadiah juara umum?', `${teamWinners} peserta yang menyumbang poin terbanyak di kekeluargaan juara, dibagi rata. Peserta lain di tim itu yang ${token.teman} temannya nyobain dapat ${hadiahToken}.`],
  ['Temanku cuma sedikit, tetap dapat hadiah?', `Tetap. Begitu ${token.teman} temanmu nyobain, kamu langsung dapat ${hadiahToken}. Kalau kekeluargaanmu juara, kamu dapat ${hadiahToken} lagi.`],
  ['Temanku sudah nyobain, kok belum dihitung?', 'Yang dihitung hasil pertama dari AI Talqeeh, misalnya ringkasan, kuis, atau jawaban di AI Partner. Latihan contoh 4 soal dan membaca talkhis belum dihitung. Pastikan dia daftar dengan akun baru lewat linkmu selama lomba. Setelah hasilnya keluar, poinmu masuk sekitar 5 menit kemudian.'],
  ['Temanku harus bayar?', 'Tidak. Temanmu bisa daftar dan nyobain gratis, dan kamu tetap dapat poin. Jatah gratisnya terbatas, jadi sarankan dia langsung memakai materi yang memang sedang dipelajari.'],
  ['Kalau temanku membeli paket?', `Kamu dan kekeluargaanmu dapat ${points.bought} poin kalau dia membeli ${namaUtama()} dan pembayarannya lunas selama lomba. Selama lomba, linkmu tidak memberi komisi uang karena hadiahnya dari lomba ini. Setelah lomba selesai, link yang sama memberi komisi Program Mitra.`],
  ['Kekeluargaanku kecil, bisa menang?', 'Bisa. Yang dihitung teman yang benar-benar belajar, bukan jumlah anggotanya. Tim kecil yang aktif bisa mengalahkan tim besar yang diam.'],
  ['Aku baru ikut di tengah jalan, masih sempat?', `Masih. Bonus peserta tercepat dibuka lagi dari nol mulai ${bonus.babak[1].label}. Pendaftaran dibuka sampai hari terakhir, dan poinmu dihitung sejak linkmu jadi.`],
  ['Kekeluargaanku belum ada di pilihan', 'Hubungi admin Talqeeh supaya ditambahkan sebelum kamu mendaftar. Jangan memilih kekeluargaan lain, karena tidak bisa diganti setelah daftar.'],
  ['Kapan hadiah dibayar?', `Pemenang diumumkan ${KOMPETISI.resultLabel}. Semua hadiah ditransfer ke DANA atau rekening yang diisi saat daftar.`],
];
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const inputCls = 'mt-1.5 w-full rounded-xl bg-[#fffaf0] border border-white/25 px-3.5 py-3 text-ink outline-none focus:border-emerald-500/60';

/* Panel peserta: login → formulir pendaftaran → link + skor sendiri. */
const KartuKu = ({ kode, nama, nomor }) => {
  const lebar = useLebar();
  return <div className="relative flex w-full items-center gap-4 sm:block sm:w-52 shrink-0 self-center rounded-xl overflow-hidden sm:text-center px-4 pt-3 sm:px-0 sm:pt-5" data-kompetisi-kartu={kode}>
    <Langit gelap/>
    <div className="relative"><Regu kode={kode} besar={lebar}/></div>
    <div className="relative min-w-0 pb-3 sm:px-3 sm:pt-3 sm:pb-4 leading-tight">
      <p className="text-xl font-extrabold text-[#ffffff] truncate">{String(nama || '').trim().split(/\s+/)[0] || 'Kamu'}</p>
      <p className="mt-0.5 font-bold text-[#e9c46a]">{nomor ? `Peserta ${nomor} ` : ''}{KEKELUARGAAN.find(k => k.kode === kode)?.nama}</p>
    </div>
  </div>;
};

const AgentPanel = ({ me, misiSiap, bonusLeft, onChanged, pilihan, onPilih }) => {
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
      channel: `Peserta ${KOMPETISI.name} dari ${team.nama}: share ke grup dan teman.`,
    }, true);
    setBusy(false);
    if (!d?.ok) { setErr(d?.error || 'Gagal mendaftar. Coba lagi.'); return; }
    load(); onChanged && onChanged();
  };

  const box = 'rounded-2xl bg-[#f8efda] p-4 sm:p-6';
  if (!signedIn) return (
    <div className={`${box} flex flex-col sm:flex-row gap-4 sm:gap-6`}>
      {team && <KartuKu kode={team.kode}/>}
      <div className="self-center max-sm:w-full">
        <p className="text-xl font-bold text-ink">{team ? `Kamu mewakili ${team.nama}` : 'Masuk dulu pakai Google'}</p>
        <p className="text-ink-muted mt-1 mb-4 leading-relaxed">{team ? 'Masuk pakai Google, lalu lengkapi formulirnya.' : 'Setelah itu pilih kekeluargaanmu dan isi formulir singkat.'} Linkmu langsung jadi setelah daftar.</p>
        <button onClick={login} className="btn btn-primary max-sm:w-full !px-6 !py-4 sm:!py-3.5 !text-base" data-kompetisi-login>Masuk dengan Google</button>
      </div>
    </div>
  );
  if (!data) return <div className={box}><p className="text-ink-muted text-sm">Memuat…</p></div>;
  if (!data.ok) return <div className={box}><p className="text-sm text-rose-300">{data.status === 'not_ready' ? 'Pendaftaran belum dibuka.' : 'Gagal memuat. Muat ulang halaman ini.'}</p></div>;

  const aff = data.affiliate;
  if (aff && aff.status === 'approved') {
    const link = `https://talqeeh.id/ajak/${aff.slug}`;
    const team = KEKELUARGAAN.find(k => aff.slug.startsWith(`${k.kode}-`));
    const share = `Lagi belajar buat imtihan? Coba Talqeeh. Foto atau unggah diktatmu, nanti dibantu jadi ringkasan, flashcard, dan latihan soal. Gratis buat nyobain: ${link}${team && masihLomba(aff.slug) ? `\n\nAku lagi ikut Piala Talqeeh mewakili ${team.nama}. Kalau kamu nyobain lewat link ini, kekeluargaanku dapat poin 🙏` : ""}`;
    const inTeam = !!team;
    const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} };
    return (<>
      <div className={`${box} flex flex-col sm:flex-row gap-4 sm:gap-6`} data-kompetisi-agen>
        {team && <KartuKu kode={team.kode} nama={aff.name} nomor={nomorPeserta(aff.slug)}/>}
        <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="font-semibold text-ink">Link kamu</div>
          {me && me.poin > 0 && <div className="text-sm text-ink-muted">Peserta peringkat <b className="text-emerald-400">#{me.rank}</b> · <b className="text-ink">{me.poin}</b> poin</div>}
        </div>
        <div className="mt-2 flex gap-2">
          <input readOnly value={link} className={`${inputCls} mt-0 text-sm`} onFocus={(e) => e.target.select()}/>
          <button onClick={copy} className="btn btn-ghost px-4 text-sm shrink-0">{copied ? 'Tersalin' : 'Salin'}</button>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener" className="btn btn-primary !px-6 !py-3.5 !text-base mt-3 inline-flex">Share ke WhatsApp</a>
        {pesertaPiala(aff.slug) && !masihLomba(aff.slug) && aff.amount > 0 && (
          <div className="mt-5 rounded-xl bg-[#0c2a1f] p-4 text-[#ffffff]" data-kompetisi-komisi>
            <p className="text-lg font-extrabold leading-snug text-[#fbd56f]">Linkmu sekarang dapat komisi</p>
            <p className="mt-1 leading-relaxed">Lombanya sudah selesai, tapi linkmu tetap aktif. Kamu dapat {rp(aff.amount)} tiap ada yang membeli {namaUtama()} lewat link ini.</p>
            <button type="button" onClick={() => window.navigate('/mitra')} className="mt-3 min-h-[44px] font-bold text-[#ffffff] underline decoration-2 underline-offset-[6px] decoration-[#fbd56f]">Buka dasbor mitra</button>
          </div>
        )}
        {me && <p className="mt-5 text-ink">Sumbanganmu untuk {me.kekeluargaan}: <b className="text-emerald-400">{me.poinTim} poin</b></p>}
        {me && <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-center">
          {[['Daftar', me.daftar, 0], ['Nyobain', me.nyobain, points.tried], ['Balik belajar', me.balik, points.returned], ['Beli paket', me.beli || 0, points.bought]].map(([l, n, nilai]) => (
            <div key={l} className="rounded-lg bg-white/[0.06] py-3"><div className="font-display text-2xl font-extrabold text-ink">{n}</div><div className="mt-1 text-[13px] text-ink-muted">{l}</div>{nilai > 0 && <div className={`text-[13px] font-semibold ${n ? 'text-emerald-400' : 'text-ink-muted'}`}>{n ? `+${n * nilai} poin` : `+${nilai} per teman`}</div>}</div>
          ))}
        </div>}
        {me && <TargetKu me={me} sisa={bonusLeft}/>}
        {me && <div className="mt-4 space-y-1.5 text-sm text-ink-muted" data-kompetisi-saran>
          {me.poinTim > 0 && me.teamRank > 0 && <p>{me.kekeluargaan} sekarang di peringkat <b className="text-ink">#{me.teamRank}</b>.{me.urutTim ? ` Kamu penyumbang poin ke-${me.urutTim} di ${me.kekeluargaan}${me.urutTim <= teamWinners ? ', masuk penerima hadiah kalau timmu juara' : ''}.` : ''}</p>}
          {me.poin > 0 && me.rank > 1 && <p>{me.gap > 0 ? `Peserta di atasmu unggul ${me.gap} poin.` : "Poinmu sama dengan peserta di atasmu. Tambah teman yang nyobain untuk menyalip."}</p>}
          {me.daftar > me.nyobain && <p>{me.daftar - me.nyobain} temanmu sudah daftar tapi belum dihitung nyobain. Latihan contoh 4 soal belum memberi poin. Minta dia buka AI Partner dan pakai AI-nya sampai hasilnya keluar, gratis.</p>}
        </div>}
        {!inTeam && <p className="text-xs text-amber-300 mt-3">Kamu terdaftar di Program Mitra, jadi linkmu belum masuk papan skor. Mau ikut lomba? Hubungi admin Talqeeh.</p>}
        </div>
      </div>
      {inTeam && nomorPeserta(aff.slug) && <MisiPeserta slug={aff.slug} tim={team.nama} me={me} siap={misiSiap} api={api}/>}
    </>);
  }
  if (aff && aff.status === 'suspended') return <div className={box}><p className="text-sm text-ink-muted">Link lombamu sedang dinonaktifkan. Hubungi admin Talqeeh.</p></div>;

  return (
    <form onSubmit={submit} className={`${box} flex flex-col sm:flex-row gap-4 sm:gap-6`} data-kompetisi-form>
      {team && <KartuKu kode={team.kode} nama={form.name}/>}
      <div className="min-w-0 flex-1 space-y-4">
      <div>
        {aff?.status === 'pending' && !nomorPeserta(aff.slug) && <p className="text-sm text-amber-300 mt-1">Kamu punya pendaftaran Program Mitra yang belum disetujui. Kalau ikut lomba, pendaftaran itu diganti.</p>}
      </div>
      <label className="block">
        <span className="text-sm text-ink">Kekeluargaan</span>
        <select value={form.kode} onChange={(e) => { set('kode')(e); onPilih && onPilih(e.target.value); }} required className={inputCls} data-kompetisi-kekeluargaan>
          <option value="" disabled>Pilih kekeluargaanmu</option>
          {KEKELUARGAAN.map(k => <option key={k.kode} value={k.kode} >{k.nama}, {k.daerah}</option>)}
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
      {team && <p className="text-sm text-ink-muted leading-relaxed" data-kompetisi-nomor>{team.nama} itu {team.lengkap}, untuk warga asal {team.daerah}. Linkmu langsung jadi setelah daftar, dan poinmu masuk ke {team.nama}. Kekeluargaan tidak bisa diganti lagi.</p>}
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      <button disabled={busy} className="btn btn-primary max-sm:w-full !px-6 !py-4 sm:!py-3.5 !text-base disabled:opacity-60" data-kompetisi-submit>{busy ? 'Mendaftar…' : 'Ikut lomba'}</button>
      </div>
    </form>
  );
};

const H2 = ({ children, note }) => (
  <div className="mb-3.5 sm:mb-7">
    <h2 className="font-display !text-[26px] sm:!text-[32px] md:!text-5xl font-extrabold tracking-tight leading-tight text-ink">{children}</h2>
    {note && <p className="text-ink-muted mt-1 sm:mt-2 max-w-2xl text-[15px] sm:text-base leading-snug sm:leading-relaxed">{note}</p>}
  </div>
);

const CSS = `
@keyframes dauri-masuk { from { opacity: 0; transform: translateY(16px); } }
.dauri-naik { animation: dauri-masuk .55s cubic-bezier(.2,.8,.3,1) backwards; animation-delay: calc(var(--i, 0) * 60ms); }
[data-dauri-tim] .dauri-tokoh { transition: transform .18s steps(3, end); }
[data-dauri-tim]:hover .dauri-tokoh, [data-dauri-tim][aria-pressed="true"] .dauri-tokoh { transform: translateY(-6px); }
[data-dauri-tim]:focus-visible { outline: 2px solid #3ecf8e; outline-offset: 2px; }
.piala {
  color-scheme: light; background: #e9c46a; color: #0a2419;
  --c-white: 10 36 25; --fg: 10,36,25; --t-1: #0a2419;
  --c-ink: 10 36 25; --c-ink-muted: 48 66 52; --c-ink-soft: 66 82 68;
}
.piala-gelap { color-scheme: dark; --c-white: 255 255 255; --fg: 255,255,255; --t-1: #ffffff; --c-ink: 255 255 255; --c-ink-muted: 213 224 216; }
.piala.piala .text-emerald-400, .piala.piala .text-emerald-300 { color: #085c3d; }
.piala.piala .text-rose-300 { color: #a3231f; }
.piala.piala .text-amber-300 { color: #7a4300; }
.piala.piala .btn-primary { background: #0c2a1f; color: #ffffff; box-shadow: none; }
.piala.piala .btn-primary:hover { background: #14402f; }
.piala.piala .piala-gelap .btn-primary { background: #fbd56f; color: #0a2419; }
.piala :focus-visible { outline: 3px solid #0c7a50; outline-offset: 2px; }
.langit, .langit-gelap { image-rendering: pixelated; background-repeat: repeat-x; }
.langit { background-color: #0a2e22; background-image: url(/assets/dauri/langit.png); background-size: 12px 570px; background-position: 0 100%; }
.langit-gelap { background-color: #166347; background-image: url(/assets/dauri/langit-gelap.png); background-size: 12px 570px; }
@media (min-width: 640px) { .langit, .langit-gelap { background-size: 16px 760px; } }
.piala-umbul { position: relative; display: grid; row-gap: 2px; }
@media (min-width: 1024px) { .piala-umbul { grid-template-columns: 1fr 1fr; --bendera: 8.6%; } }
@keyframes piala-ayun { from { transform: rotate(-2deg); } to { transform: rotate(2deg); } }
.piala-ayun { transform-origin: 50% 0; animation: piala-ayun 2.2s ease-in-out infinite alternate; }
.piala-adegan svg { display: block; width: 100%; height: auto; }
.piala-cap { position: absolute; background: #c98f2c; opacity: .2; -webkit-mask: url(/assets/talqeeh-logo.png) center / contain no-repeat; mask: url(/assets/talqeeh-logo.png) center / contain no-repeat; }
@media (max-width: 639px) { [data-dauri-tim] .dauri-tokoh > span:last-child { display: none; } }
@media (prefers-reduced-motion: reduce) { .dauri-naik, .piala-ayun { animation: none; } [data-dauri-tim] .dauri-tokoh { transition: none; } }`;

/* Semua misi dalam satu daftar, terlihat tanpa login. Peserta juga melihat berapa kali misinya selesai dan poinnya. */
const DaftarMisi = ({ me, onKerjakan }) => (
  <div className="rounded-2xl bg-[#f8efda] px-4 pb-4 sm:px-7 sm:pb-7" data-kompetisi-misi>
    <ol className="divide-y divide-[#0a2419]/10">
      {daftarMisi().map(m => {
        const n = me?.[m.jumlah] || 0;
        return (
          <li key={m.id} className="flex items-start gap-3.5 py-4 sm:items-center sm:gap-5 sm:py-5" data-misi-baris={m.id}>
            <span className="flex h-[62px] w-[78px] sm:h-[74px] sm:w-[96px] shrink-0 flex-col items-center justify-center rounded-xl bg-[#0c2a1f] font-extrabold leading-none text-[#fbd56f]"><span className="text-2xl sm:text-3xl">+{m.poin}</span><span className="mt-1 text-xs font-semibold sm:text-sm">per {m.per}</span></span>
            <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-6">
              <div className="min-w-0">
                <h3 className="text-[17px] sm:text-xl font-extrabold leading-snug text-ink">{m.judul}</h3>
                <p className="mt-0.5 text-[15px] sm:text-base leading-snug text-ink-muted">{m.cara}</p>
              </div>
              <div className="mt-1.5 sm:mt-0 sm:w-44 shrink-0 sm:text-right text-sm sm:text-base leading-snug">
                <p className="font-semibold text-emerald-400">{m.tim ? 'Poin kamu dan tim' : 'Poin kamu'}</p>
                {me && <p className="text-ink" data-misi-selesai={n}>{n ? <><b>{n} {m.per}</b>, +{n * m.poin} poin</> : 'Belum ada'}</p>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
    <button type="button" onClick={onKerjakan} data-tanpa-bilah className="btn btn-primary mt-1 max-sm:w-full !px-8 !py-4 !text-base !font-bold">{me ? 'Kerjakan misinya' : 'Ikut lomba untuk mulai'}</button>
  </div>
);

// Lembar kalender seperti di poster. label = "22 Desember".
const Kalender = ({ label }) => {
  const [tgl, bulan] = label.split(' ');
  return (
    <div className="w-[76px] sm:w-[124px] shrink-0 overflow-hidden rounded-xl bg-[#f8efda] text-center" style={{ boxShadow: '0 5px 0 #b98a3a' }}>
      <div className="bg-[#0c2a1f] py-0.5 sm:py-1.5 text-xs sm:text-lg font-bold leading-tight text-[#e9c46a]">{bulan}</div>
      <div className="pt-1 font-display text-[34px] sm:text-6xl font-extrabold tracking-tight leading-none text-ink">{tgl}</div>
      <div className="pb-1.5 sm:pb-3"/>
    </div>
  );
};

/* Bilah bawah di HP: muncul saat tombol "Ikut lomba" lain tidak terlihat. Hanya untuk yang belum masuk, karena yang sudah
   masuk punya menu bawah aplikasi di tempat yang sama. */
const BilahIkut = ({ onIkut }) => {
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    const terlihat = new Set();
    const io = new IntersectionObserver((es) => { es.forEach(e => (e.isIntersecting ? terlihat.add(e.target) : terlihat.delete(e.target))); setTampil(!terlihat.size); });
    document.querySelectorAll('[data-tanpa-bilah], footer').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div data-kompetisi-bilah={tampil ? 'tampil' : 'sembunyi'} className={`piala-gelap sm:hidden fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 bg-[#0c2a1f] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-[transform,visibility] duration-200 motion-reduce:transition-none ${tampil ? '' : 'invisible translate-y-full'}`}>
      <p className="min-w-0 leading-tight"><span className="block text-[13px] text-[#d5e0d8]">Total hadiah</span><b className="block text-lg font-extrabold text-[#fbd56f]">{rp(KOMPETISI.totalPrize)}</b></p>
      <button type="button" onClick={onIkut} className="btn btn-primary shrink-0 !px-7 !py-3.5 !text-base !font-bold">Ikut lomba</button>
    </div>
  );
};

const KompetisiPage = () => {
  const ev = KOMPETISI;
  const { authStatus, session } = window.useAuth ? window.useAuth() : {};
  const signedIn = authStatus === 'member' || !!session;
  const [board, setBoard] = useState(null);
  // Tim yang dipilih dari deretan tokoh tim, diingat supaya tetap terpilih setelah login Google. Belum memilih: tim pengajaknya (?ajak=).
  const [pilihan, setPilihan] = useState(() => {
    simpanAjak(window.location.hash);
    let k = ''; try { k = sessionStorage.getItem('dauri_tim') || ''; } catch {}
    return [k, bacaAjak().split('-')[0]].find(x => KEKELUARGAAN.some(t => t.kode === x)) || '';
  });
  // Muat ulang yang gagal tidak menghapus papan yang sudah tampil.
  const loadBoard = async () => { const d = await api('kompetisi-board', {}, signedIn); setBoard(b => (d.ok || !b?.ok ? d : b)); };
  useEffect(() => { loadBoard(); }, [signedIn]);
  // Selama lomba berjalan, papan ikut bergerak tanpa dimuat ulang (server menghitung ulang tiap 5 menit).
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden && phaseAt(Date.now()).phase === 'live') loadBoard(); }, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [signedIn]);
  const agents = board?.ok ? board.agents.filter(r => r.poin > 0) : [];
  const berjalan = agents.length > 0 || (board?.ok && board.teams.some(r => r.poin > 0));
  const teams = board?.ok ? board.teams : [];
  const updated = board?.updatedAt ? new Date(board.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) : '';
  const empty = !board ? 'Memuat papan skor…' : !board.ok ? 'Papan skor belum bisa dimuat. Coba lagi sebentar.'
    : phaseAt(Date.now()).phase === 'soon' ? `Poin mulai dihitung ${ev.startLabel}.` : 'Belum ada poin. Jadilah yang pertama.';
  const goDaftar = () => scrollTo('daftar');
  const jumlahPeserta = (kode) => teams.find(t => t.kode === kode)?.agen || 0;
  const pilih = (kode) => { setPilihan(kode); try { sessionStorage.setItem('dauri_tim', kode); } catch {} };
  const timku = board?.me ? KEKELUARGAAN.find(k => k.nama === board.me.kekeluargaan)?.kode : pilihan;

  useEffect(() => {
    const prev = document.title;
    document.title = `${ev.name}: ${ev.tagline} | Talqeeh`;
    return () => { document.title = prev; };
  }, []);

  return (
    <div className="piala pb-20" data-kompetisi>
      <style>{CSS + PAPAN_CSS}</style><HeirSpriteStyles/>
      <section className="relative overflow-hidden">
        <Langit/>
        <Umbul/>
        <div className="relative pt-3 sm:pt-5">
          <img src="/assets/talqeeh-logo.png" alt="Talqeeh" className="dauri-naik mx-auto hidden sm:block h-11 w-auto"/>
          <h1 className="dauri-naik px-3 sm:mt-2"><img src="/assets/dauri/judul-piala.webp" width="1464" height="435" fetchpriority="high" alt={`${ev.name}. Adu kompak ngajak teman belajar`} className="mx-auto h-auto w-full max-w-[460px] sm:max-w-[600px]"/></h1>
          <p className="dauri-naik mt-1 text-center text-base sm:text-xl font-medium text-[#ffffff]" style={{ '--i': 1 }}>Lomba antar kekeluargaan Masisir</p>
        </div>
        <div className="relative mt-5 sm:mt-3">
          <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[62%] w-full"><path d="M0,10V9Q50,-9 100,9V10Z" fill="#e9c46a"/></svg>
          <div className="relative mx-auto max-w-[620px] px-2"><Kerumunan/></div>
        </div>
      </section>

      <section className="relative -mt-px overflow-hidden bg-[#e9c46a]" data-kompetisi-inti>
        <span aria-hidden className="piala-cap inset-y-0 right-0 w-[70%] sm:w-[46%]"/>
        <div className="container-x relative pt-6 sm:pt-5">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-center gap-x-10 gap-y-9">
            <div className="min-w-0">
              <p className="text-lg sm:text-2xl font-semibold text-ink">Total hadiah</p>
              <p className="font-display text-[clamp(40px,14.2vw,84px)] lg:text-[clamp(72px,7.6vw,104px)] font-extrabold leading-none tracking-[-.045em] text-ink whitespace-nowrap">{rp(ev.totalPrize)}</p>
              <p className="mt-2 text-base sm:text-lg leading-relaxed text-ink text-balance">Plus {hadiahToken} untuk semua peserta yang {token.teman} temannya nyobain</p>
              <p className="mt-2 text-[15px] sm:text-base leading-snug text-ink text-balance" data-kompetisi-penyelenggara>Lomba ini diadakan oleh Talqeeh, bukan program resmi kekeluargaan.</p>
              <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-x-7 gap-y-2">
                <button onClick={goDaftar} className="btn btn-primary !px-10 !py-5 !text-lg !font-bold" data-kompetisi-cta data-tanpa-bilah>{board?.me ? 'Buka linkmu' : 'Ikut lomba'}</button>
                <button onClick={() => scrollTo('klasemen')} className="min-h-[48px] self-center px-2 text-base font-bold text-ink underline decoration-2 underline-offset-[6px] decoration-[#0a2419]/35 hover:decoration-[#0a2419]">Lihat papan skor</button>
              </div>
            </div>
            <Jadwal/>
          </div>
        </div>
      </section>

      <div className="container-x">
        {phaseAt(Date.now()).phase === 'done' && <AjakanPiala krem className="mt-8 sm:mt-12"/>}
        <section id="misi" className="pt-10 sm:pt-16 scroll-mt-12" data-kompetisi-perolehan>
          <H2 note={board?.me ? 'Pilih yang paling gampang buatmu dulu. Semua poin dihitung dari linkmu.' : 'Semua poin dihitung dari linkmu. Daftar dulu supaya linkmu jadi, lalu pilih misi yang paling gampang buatmu.'}>Misi untuk dapat poin</H2>
          <DaftarMisi me={board?.me} onKerjakan={goDaftar}/>
          <p className="mt-3.5 sm:mt-6 max-w-3xl text-[15px] sm:text-[17px] text-ink leading-snug sm:leading-relaxed" data-kompetisi-contoh>Contoh: {CONTOH.nyobain} teman nyobain, {CONTOH.balik} balik belajar, dan {CONTOH.beli} beli {namaUtama()}. <b>{contohPoin} poin</b> masuk ke kekeluargaanmu, dan {contohPoin} poin juga ke poin pesertamu. Teman yang cuma daftar belum memberi poin.</p>
        </section>

        <section className="pt-11 sm:pt-20" data-kompetisi-peserta>
          <H2 note="Semua boleh ikut, dan poin satu kekeluargaan dijumlahkan. Cari daerah asalmu, lalu ketuk timmu untuk mendaftar.">Siapa yang kamu wakili?</H2>
          <div className="relative rounded-2xl overflow-hidden px-2 py-3.5 sm:px-5 sm:py-7 grid sm:items-start grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-x-1 gap-y-1 sm:gap-y-7">
            <Langit gelap/>
            {KEKELUARGAAN.map((k, i) => (
              <button key={k.kode} type="button" title={k.lengkap} onClick={() => { pilih(k.kode); goDaftar(); }}
                aria-pressed={timku === k.kode} data-dauri-tim={k.kode} style={{ '--i': i * 0.6 }} className={`dauri-naik relative rounded-xl sm:py-1 sm:text-center max-sm:flex max-sm:items-center max-sm:gap-2.5 max-sm:p-2 max-sm:text-left max-sm:active:bg-[#ffffff]/10 ${timku === k.kode ? 'max-sm:bg-[#ffffff]/10' : ''}`}>
                <span className="block shrink-0"><Regu kode={k.kode}/></span>
                <span className="block min-w-0">
                <span className={`inline-block sm:mt-2 max-sm:-ml-1.5 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md text-[15px] leading-tight font-bold ${timku === k.kode ? 'bg-[#fbd56f] text-[#0a2419]' : 'text-[#ffffff]'}`}>{k.nama}</span>
                <span className="block sm:mt-0.5 sm:px-0.5 text-[13px] sm:text-sm leading-tight text-[#d5e0d8] sm:text-balance" data-dauri-daerah>{k.daerah}</span>
                {jumlahPeserta(k.kode) > 0 && <span className="block mt-0.5 sm:mt-1 text-xs sm:text-sm font-semibold text-[#fbd56f]" data-dauri-peserta={jumlahPeserta(k.kode)}>{jumlahPeserta(k.kode)} peserta</span>}
                </span>
              </button>
            ))}
          </div>
        </section>

        <p className="mt-3 text-sm text-ink-muted">Logo milik kekeluargaan masing-masing, dipakai sebagai penanda asal daerah peserta. Kekeluargaan tidak ikut menyelenggarakan lomba ini.</p>

        <section id="daftar" data-tanpa-bilah className="pt-10 sm:pt-16 scroll-mt-16">
          <H2>{board?.me ? 'Markasmu' : 'Ikut lomba'}</H2>
          {board?.me && <KartuGrup tetap krem className="mb-6"/>}
          <AgentPanel me={board?.me} misiSiap={!!board?.misiSiap} bonusLeft={board?.bonusLeft} onChanged={loadBoard} pilihan={pilihan} onPilih={pilih}/>
        </section>

        <section id="poster" className="pt-11 sm:pt-20 scroll-mt-12" data-kompetisi-poster>
          <H2 note="Ambil posternya, salin caption-nya, lalu sebar ke grup atau story.">Poster dan caption</H2>
          <MateriShare timku={timku} ikut={!!board?.me} signedIn={signedIn} api={api}/>
        </section>

        <section id="klasemen"className="pt-11 sm:pt-20 scroll-mt-12" data-kompetisi-klasemen>
          <H2 note={berjalan ? `Yang paling banyak mengajak teman belajar, paling tinggi poinnya. Diperbarui tiap 5 menit${updated ? `, terakhir ${updated} waktu Kairo` : ''}.` : `${empty} Yang paling banyak mengajak teman belajar, paling tinggi poinnya.`}>Papan skor</H2>
          {(!board || board.ok) && <PapanSkor board={board} timku={timku} onIkut={goDaftar} onPilih={(k) => { pilih(k); goDaftar(); }}/>}
          <ShareKlasemen board={board} signedIn={signedIn} api={api}/>
        </section>

        <section className="pt-11 sm:pt-20" data-kompetisi-cara>
          <H2>Cara ikut</H2>
          <ol className="grid md:grid-cols-2 lg:grid-cols-4 gap-x-10 md:gap-y-7">
            {STEPS.map(([title, d], i) => <li key={title} className="relative max-md:min-h-[54px] max-md:pb-5 max-md:pl-[68px] max-md:last:pb-0">{i < STEPS.length - 1 && <span aria-hidden className="absolute bottom-0 left-[25px] top-[54px] w-1 bg-[#0c2a1f] md:hidden"/>}<span aria-hidden className={`${KEPING} absolute left-0 top-0 flex text-2xl md:hidden`}>{i + 1}</span><h3 className="text-[17px] sm:text-xl font-extrabold leading-snug text-ink">{title}</h3><p className="text-ink-muted mt-0.5 sm:mt-1.5 text-[15px] sm:text-base leading-snug sm:leading-relaxed">{d}</p></li>)}
          </ol>
        </section>

        <section id="hadiah" className="pt-11 sm:pt-20 scroll-mt-12" data-kompetisi-hadiah>
          <H2 note={`Total ${rp(ev.totalPrize)}, ditambah token untuk semua yang ${token.teman} temannya nyobain.`}>Hadiah</H2>
          <div className="mb-4 sm:mb-5"><TargetTeman/></div>
          <div className="relative rounded-2xl overflow-hidden px-4 py-5 sm:px-8 sm:pt-9 sm:pb-9 grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-6 sm:gap-y-10 lg:items-end">
            <Langit gelap/>
            <div className="relative lg:self-center">
              <h3 className="text-xl font-bold text-[#ffffff]">Juara umum kekeluargaan</h3>
              <p className="font-display text-[36px] sm:text-[76px] font-extrabold leading-tight text-[#fbd56f] whitespace-nowrap">{rp(ev.teamPrize)}</p>
              <p className="text-[15px] sm:text-[17px] text-[#ffffff] leading-snug sm:leading-relaxed">Untuk kekeluargaan dengan poin terbanyak. Dibagi rata ke {teamWinners} peserta yang menyumbang poin terbanyak, sekitar <b className="text-[#ffffff]">{rp(teamShare)} per orang</b>.</p>
              <p className="mt-2 sm:mt-5 text-[15px] sm:text-[17px] text-[#ffffff] leading-snug sm:leading-relaxed max-w-md">Peserta lain di tim juara dapat <b>{hadiahToken}</b>, asal {token.teman} temannya nyobain.</p>
            </div>
            <div className="relative" data-kompetisi-podium>
              <h3 className="text-xl font-bold text-[#ffffff] text-center mb-3 sm:mb-5">Tiga peserta terbaik</h3>
              <PodiumJuara hadiah={KOMPETISI.agentPrizes.map(rp)}/>
            </div>
          </div>
        </section>

        <section className="pt-11 sm:pt-20">
          <H2>Jadwal</H2>
          <ul className="grid md:grid-cols-3 gap-x-8 gap-y-3.5 sm:gap-y-6">
            {[
              [ev.startLabel, 'Arena dibuka', 'Poin mulai dihitung pukul 00.00 waktu Kairo. Daftarnya sudah bisa dari sekarang.'],
              [ev.endLabel, 'Hari terakhir', 'Lomba ditutup pukul 23.59 waktu Kairo.'],
              [ev.resultLabel, 'Pengumuman juara', 'Pemenang diumumkan setelah pengecekan akun.'],
            ].map(([label, judul, d]) => (
              <li key={label} className="flex items-center gap-4 sm:gap-5"><Kalender label={label}/><div><h3 className="text-[17px] sm:text-xl font-extrabold leading-snug text-ink">{judul}</h3><p className="mt-0.5 sm:mt-1 text-[15px] sm:text-base text-ink-muted leading-snug sm:leading-relaxed">{d}</p></div></li>
            ))}
          </ul>
        </section>

        <section className="pt-11 sm:pt-20" data-kompetisi-aturan-main>
          <H2 note="Ajak teman yang memang mau belajar, dan main jujur. Sisanya gampang.">Aturan main</H2>
          <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
            <PapanAturan judul="Dihitung" isi={DIHITUNG} jenis="ya"/>
            <PapanAturan judul="Dicoret" isi={DICORET} jenis="tidak"/>
          </div>
          <h3 className="mt-6 sm:mt-9 mb-2.5 sm:mb-3 text-lg sm:text-xl font-extrabold text-ink">Rincian lengkap</h3>
          <div className="grid md:grid-cols-2 gap-x-5 md:gap-y-1.5 items-start">
            {ATURAN_DETAIL.map(([t, isi]) => <Lipat key={t} judul={t}><ul className="space-y-1.5 list-disc pl-5 marker:text-emerald-400">{isi.map(d => <li key={d}>{d}</li>)}</ul></Lipat>)}
          </div>
        </section>

        <section id="tanya" className="pt-11 sm:pt-20 scroll-mt-12">
          <H2>Tanya jawab</H2>
          <div className="grid md:grid-cols-2 gap-x-5 md:gap-y-1.5 items-start">
            {FAQ.map(([q, a]) => <Lipat key={q} judul={q}><p>{a}</p></Lipat>)}
          </div>
          <button onClick={goDaftar} data-tanpa-bilah className="btn btn-primary w-full sm:w-auto !px-10 !py-5 !text-lg !font-bold mt-9">{board?.me ? 'Buka linkmu' : 'Ikut lomba'}</button>
        </section>
      </div>
      {!signedIn && <BilahIkut onIkut={goDaftar}/>}
    </div>
  );
};

Object.assign(window, { KompetisiPage });
