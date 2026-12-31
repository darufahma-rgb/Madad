/* Piala Talqeeh Boardgame (/piala): pilih jurusan, main maddahnya di Talqeeh Boardgame, lalu lihat papan skornya. Aturan, tanggal, dan
   maddahnya di src/piala-config.js; server api/_lib/piala.js; permainannya src/monopoli-piala.jsx. */
import React, { useEffect, useState } from 'react';
import { GELOMBANG, JURUSAN, PIALA, babakPiala, finalTerbuka, idFinal, jurusanDari, maddahJurusan, sudahBuka, totalHadiah } from '../piala-config.js';
import { alamatKartu } from '../monopoli-lembar.js';
import { sampul } from '../sampul-game.jsx';
import { KartuGrup, segarkanGrup } from '../piala-grup.jsx';

const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`, ribu = (n) => Number(n).toLocaleString('id-ID');
const TOKOH = { syariah: 'mulazim-putra', ushuluddin: 'azhariy-putra', lughah: 'thalib-putri' };
const SIMPAN = 'talqeeh_piala_pilihan';
const bacaPilihan = () => { try { return JSON.parse(sessionStorage.getItem(SIMPAN)) || {}; } catch { return {}; } };
const api = async (aksi, isi, masuk) => {
  const opsi = { method: 'POST', body: JSON.stringify(isi || {}) }, url = `/api/login?action=${aksi}`;
  try { return (await (await (masuk && window.authFetch ? window.authFetch(url, opsi) : fetch(url, { ...opsi, headers: { 'Content-Type': 'application/json' } }))).json()) || { ok: false }; } catch { return { ok: false }; }
};
const keBagian = (id) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });

const H2 = ({ children, note }) => <div className="mb-6 md:mb-8"><h2 className="font-display text-[1.75rem] md:text-4xl font-semibold leading-tight text-ink text-balance">{children}</h2>{note && <p className="mt-2 max-w-2xl text-[15px] md:text-base leading-relaxed text-ink-muted">{note}</p>}</div>;
const Lipat = ({ judul, children }) => (
  <details className="group border-b border-white/10">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold leading-snug text-ink [&::-webkit-details-marker]:hidden">{judul}<span aria-hidden="true" className="text-2xl leading-none text-emerald-400 transition-transform group-open:rotate-45">+</span></summary>
    <div className="pb-4 pr-8 text-[15px] leading-relaxed text-ink-muted">{children}</div>
  </details>
);

/* ── Daftar ── Tokoh per jurusan jadi tombol pilihannya. Yang belum masuk diminta masuk dulu; pilihannya diingat. */
const Daftar = ({ masuk, papan, aku, onSelesai, onBatal }) => {
  const [p, setP] = useState(() => (aku ? { jurusan: aku.jurusan, tingkat: aku.tingkat } : bacaPilihan())), [sibuk, setSibuk] = useState(false), [galat, setGalat] = useState('');
  const pilih = (x) => { setGalat(''); setP(a => { const b = { ...a, ...x }; try { sessionStorage.setItem(SIMPAN, JSON.stringify(b)); } catch {} return b; }); };
  const kirim = async () => {
    if (!p.jurusan || !p.tingkat) return setGalat(!p.jurusan ? 'Pilih jurusanmu dulu.' : 'Pilih tingkatmu dulu.');
    if (!masuk) { try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/piala', at: Date.now() })); } catch {} window.dispatchEvent(new CustomEvent('talqeeh:open-login', { detail: { keepPlan: false } })); return; }
    setSibuk(true); const d = await api('piala-daftar', p, true); setSibuk(false);
    if (d.ok) { window.logFunnel?.('arena', 'piala_daftar'); return onSelesai(); }
    setGalat(d.error || 'Belum bisa menyambung. Cek internetmu, lalu coba lagi.');
  };
  return (
    <div data-piala-daftar>
      <div role="radiogroup" aria-label="Jurusan" className="grid grid-cols-3 gap-2.5 md:gap-5">{JURUSAN.map(j => {
        const ya = p.jurusan === j.kode, n = papan?.[j.kode]?.jumlah || 0;
        return (
          <button key={j.kode} type="button" role="radio" aria-checked={ya} data-jurusan={j.kode} onClick={() => pilih({ jurusan: j.kode })}
            className={`group flex flex-col items-center overflow-hidden rounded-2xl px-1.5 pt-3 pb-4 text-center transition-colors md:px-5 md:pt-6 md:pb-6 ${ya ? 'bg-emerald-400/20 ring-2 ring-emerald-400' : 'bg-white/5 hover:bg-white/10'}`}>
            <img src={alamatKartu(TOKOH[j.kode], ya ? 'menang' : 'biasa')} alt="" width="400" height="400" className="h-28 w-full object-contain transition-transform duration-200 group-hover:-translate-y-1 md:h-52"/>
            <b className="mt-2 block text-[15px] font-semibold leading-tight text-ink md:text-2xl">{j.nama}</b>
            <span className="mt-1 block text-[13px] leading-snug text-ink-muted md:text-[15px]">{n ? `${n} peserta` : 'Jadi yang pertama'}</span>
          </button>
        );
      })}</div>
      <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div role="radiogroup" aria-label="Tingkat"><p className="mb-2 text-[15px] font-semibold text-ink">Tingkatmu sekarang</p>
          <div className="flex gap-2">{[1, 2, 3, 4].map(n => <button key={n} type="button" role="radio" aria-checked={p.tingkat === n} aria-label={`Tingkat ${n}`} data-tingkat={n} onClick={() => pilih({ tingkat: n })} className={`h-12 w-14 rounded-xl text-lg font-semibold transition-colors ${p.tingkat === n ? 'bg-emerald-400 text-black' : 'bg-white/5 text-ink hover:bg-white/10'}`}>{n}</button>)}</div>
        </div>
        <div className="flex gap-2.5">
          {onBatal && <button type="button" className="btn btn-ghost px-5 py-3.5 text-base" onClick={onBatal}>Batal</button>}
          <button type="button" className="btn btn-gold flex-1 px-8 py-3.5 text-base md:flex-none" data-piala-ikut disabled={sibuk} onClick={kirim}>{sibuk ? 'Mendaftarkan…' : aku ? 'Simpan pilihan' : masuk ? 'Ikut Piala' : 'Masuk dan ikut Piala'}</button>
        </div>
      </div>
      {galat ? <p role="alert" className="mt-3 text-[15px] font-medium text-rose-300">{galat}</p> : <p className="mt-3 text-sm leading-relaxed text-ink-muted">Gratis, akun Talqeeh gratis juga boleh. Di papan skor namamu disingkat, misalnya Ahmad F.</p>}
    </div>
  );
};

/* ── Punyaku: posisi, jatah hari ini, dan maddahnya ── */
const Maddah = ({ m, maju, now, babak, sisa }) => {
  const buka = sudahBuka(m, now) && babak === 'main', n = maju?.jawab || 0, tamat = (maju?.benar || 0) >= PIALA.soalMaddah;
  return (
    <li className={`flex flex-col rounded-2xl p-5 ${buka ? 'bg-emerald-400/10' : 'bg-white/5'}`} data-maddah={m.id} data-buka={buka || undefined}>
      <h3 className={`text-lg font-semibold leading-snug ${buka ? 'text-ink' : 'text-ink-muted'}`}>{m.judul}</h3>
      <p className="mt-1 text-sm text-ink-muted">{buka ? `${maju?.benar || 0} dari ${PIALA.soalMaddah} soal sudah benar` : babak === 'main' || babak === 'daftar' ? `Dibuka ${m.buka.label}` : 'Kualifikasi sudah ditutup'}</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true"><span className="block h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, (maju?.benar || 0) / PIALA.soalMaddah * 100)}%` }}/></div>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
        {buka && <a href={`#/battle?piala=${m.id}`} className={`btn ${tamat || !sisa ? 'btn-ghost' : 'btn-gold'} px-5 py-3 text-[15px]`} data-main-piala={m.id}>{tamat ? 'Main lagi buat latihan' : n ? 'Lanjut main' : 'Mulai main'}</a>}
        <a href={`#/bank-talkhis/${m.id}`} className="text-[15px] font-medium text-emerald-400 underline-offset-4 hover:underline">Buka talkhisnya</a>
      </div>
    </li>
  );
};
const Punyaku = ({ aku, now, babak, onGanti }) => {
  const j = jurusanDari(aku.jurusan), lolos = aku.finalis || aku.juara, kurang = Math.max(0, PIALA.poinFinalis - aku.poin);
  return (
    <div data-piala-aku>
      <div className="flex flex-col gap-5 rounded-2xl bg-emerald-400/10 p-5 md:flex-row md:items-center md:gap-8 md:p-7">
        <img src={alamatKartu(TOKOH[j.kode], aku.poin ? 'menang' : 'biasa')} alt="" width="400" height="400" className="hidden h-36 w-36 object-contain md:block"/>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-semibold leading-tight text-ink md:text-3xl">{aku.juara ? `Kamu juara ${aku.juara} jurusan ${j.nama}` : aku.pos && aku.poin ? `Kamu di urutan ${aku.pos}, jurusan ${j.nama}` : `Kamu terdaftar di jurusan ${j.nama}`}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted md:text-base">{aku.gugur ? 'Akunmu tidak bisa ikut Piala lagi. Hubungi panitia kalau ini keliru.' : babak === 'daftar' ? `Maddah pertama dibuka ${PIALA.startLabel} pukul 00.00 waktu Kairo.`
            : babak === 'main' ? <>{aku.sisa ? `Hari ini masih ${aku.sisa} soal lagi yang dihitung.` : 'Jatah soal hari ini sudah habis, lanjut lagi besok.'} {kurang > 0 && `Kumpulkan ${kurang} poin lagi supaya bisa masuk final.`}</>
            : aku.juara ? 'Selamat! Panitia akan menghubungimu soal hadiahnya.' : lolos ? `Kamu masuk final. Datang ${PIALA.finalLabel} pukul ${j.jam} waktu Kairo.` : 'Kualifikasinya sudah selesai. Terima kasih sudah ikut.'}</p>
          {lolos && !aku.juara && finalTerbuka(j.kode, now) && <a href={`#/battle?piala=${idFinal(j.kode)}`} className="btn btn-gold mt-4 px-7 py-3.5 text-base" data-masuk-final>Masuk ruang final</a>}
        </div>
        <p className="shrink-0 md:text-right"><b className="block font-display text-5xl font-semibold leading-none tabular-nums text-ink md:text-6xl">{ribu(aku.poin)}</b><span className="mt-1 block text-[15px] text-ink-muted">poin</span></p>
      </div>
      {(babak === 'daftar' || babak === 'main' || (lolos && babak === 'jeda')) && <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">{maddahJurusan(aku.jurusan).map(m => <Maddah key={m.id} m={m} maju={aku.maju?.[m.id]} now={now} babak={babak} sisa={aku.sisa}/>)}</ul>}
      {aku.bisaGanti && ['daftar', 'main'].includes(babak) && <p className="mt-4 text-[15px] text-ink-muted">Salah pilih jurusan? <button type="button" className="font-medium text-emerald-400 underline-offset-4 hover:underline" data-ganti-jurusan onClick={onGanti}>Ganti</button> sebelum kamu menjawab soal pertama.</p>}
    </div>
  );
};

/* ── Papan skor ── */
const Papan = ({ papan, awal, babak }) => {
  const [pilih, setPilih] = useState(null), kode = pilih || awal || JURUSAN[0].kode, x = papan?.[kode], berpoin = (x?.baris || []).filter(b => b.poin > 0);
  return (
    <div data-piala-papan>
      <div role="tablist" aria-label="Jurusan" className="mb-5 flex gap-2">{JURUSAN.map(j => <button key={j.kode} type="button" role="tab" aria-selected={j.kode === kode} data-papan={j.kode} onClick={() => setPilih(j.kode)} className={`min-h-[44px] flex-1 rounded-xl px-2 text-[15px] font-semibold leading-tight transition-colors sm:flex-none sm:px-6 ${j.kode === kode ? 'bg-emerald-400 text-black' : 'bg-white/5 text-ink hover:bg-white/10'}`}>{j.nama}</button>)}</div>
      {!papan ? <p className="py-8 text-ink-muted" role="status">Memuat papan skor…</p> : !berpoin.length ? (
        <p className="rounded-2xl bg-white/5 px-5 py-8 text-center text-base leading-relaxed text-ink-muted">{babak === 'daftar' ? `Papannya mulai terisi ${PIALA.startLabel}.` : 'Belum ada yang dapat poin di jurusan ini.'} {x?.jumlah ? `${x.jumlah} orang sudah terdaftar.` : 'Jadilah yang pertama.'}</p>
      ) : (
        <ol className="overflow-hidden rounded-2xl bg-white/5">{berpoin.map(b => (
          <li key={b.pos} data-aku={b.aku || undefined} className={`flex items-center gap-3 px-4 py-3 md:gap-5 md:px-6 ${b.aku ? 'bg-emerald-400/20' : b.finalis ? 'bg-white/5' : ''}`}>
            <span className={`w-8 shrink-0 font-display text-xl font-semibold tabular-nums ${b.finalis ? 'text-gold-400' : 'text-ink-muted'}`}>{b.pos}</span>
            <span className="min-w-0 flex-1"><b className="block truncate text-base font-semibold text-ink">{b.nama}{b.aku && ' (kamu)'}</b><small className="block text-sm text-ink-muted">Tingkat {b.tingkat}, {b.benar} soal benar{b.juara ? `, juara ${b.juara}` : ''}</small></span>
            <b className="shrink-0 font-display text-xl font-semibold tabular-nums text-ink">{ribu(b.poin)}</b>
          </li>
        ))}</ol>
      )}
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">Nomor berwarna emas = posisi yang masuk final kalau kualifikasi ditutup sekarang. Nilai seri dimenangkan yang lebih dulu mencapainya.</p>
    </div>
  );
};

const LANGKAH = [
  ['Pilih jurusanmu', `Tiap jurusan punya 4 maddah. Satu maddah dibuka tiap 3 hari, jadi mulainya bareng-bareng.`],
  ['Main dan jawab soalnya', `Baca ringkasannya, lempar dadu, lalu jawab. Benar di percobaan pertama dapat ${PIALA.poin.pertama} poin.`],
  ['Masuk final', `${PIALA.finalis} teratas tiap jurusan main live di satu papan online, ${PIALA.finalLabel}.`],
];
const ATURAN = [
  ['Cara menghitung poin', <ul className="list-disc space-y-1.5 pl-5" key="a"><li>Benar di percobaan pertama: {PIALA.poin.pertama} poin.</li><li>Pernah salah, lalu benar di hari lain: {PIALA.poin.ulang} poin.</li><li>Tiap soal memberi poin sekali saja.</li><li>Yang dihitung paling banyak {PIALA.maksSehari} soal sehari. Sesudah itu kamu masih bisa main buat latihan.</li></ul>],
  ['Apa karakter dan barang berbayar menambah poin?', 'Tidak. Poin Piala cuma dari jawaban benar. Dadu, karakter, andalan, dan uang di papan tidak dihitung, dan di final semua pemain memakai perlengkapan yang sama.'],
  ['Kalau finalis tidak datang?', 'Ruang final terbuka 20 menit sebelum jamnya. Permainan jalan dengan finalis yang hadir, minimal 2 orang.'],
  ['Apa yang bisa membuat gugur?', 'Memakai lebih dari satu akun, meminta orang lain menjawabkan, atau mengakali permainannya. Panitia memeriksa akun juara sebelum hadiahnya dikirim.'],
  ['Maddahnya beda tingkat dengan kelasku, tidak apa-apa?', 'Tidak apa-apa. Semua peserta satu jurusan mengerjakan 4 maddah yang sama, dan ringkasannya selalu dibaca dulu sebelum soalnya keluar.'],
  ['Jurusanku belum ada', "Piala kali ini baru untuk Syariah, Ushuluddin, dan Lughah 'Arabiyah. Dirasat Islamiyah, Dakwah, dan Ma'had menyusul kalau talkhisnya sudah cukup."],
];

/* ── Penentuan juara ── Angkanya dari PIALA, sama dengan yang dipakai server (urutkanPiala dan nilaiFinal). */
const CONTOH = { benar: 9, urutan: 2 };
const JUARA = [
  ['Kumpulkan poin', `${PIALA.startLabel} sampai ${PIALA.endLabel}`, `Langsung benar dapat ${PIALA.poin.pertama} poin. Pernah salah lalu benar di hari lain dapat ${PIALA.poin.ulang} poin.`],
  [`Masuk ${PIALA.finalis} besar jurusanmu`, `Minimal ${PIALA.poinFinalis} poin`, `${PIALA.finalis} peserta dengan poin tertinggi di tiap jurusan masuk final. Kalau seri, yang lebih dulu mencapai poinnya.`],
  ['Raih nilai final tertinggi', `Final ${PIALA.finalLabel}`, `Tiap jawaban benar ${PIALA.poin.final} poin, ditambah bonus urutan di papan: ${PIALA.poin.papan.slice(0, 3).map((n, i) => `urutan ${i + 1} dapat ${n}`).join(', ')}. Kalau seri, yang urutan papannya lebih depan.`],
];
const Penentuan = () => (
  <div data-piala-juara>
    <ol className="divide-y divide-white/10 rounded-2xl bg-white/5 px-5 md:px-8">{JUARA.map(([a, b, c]) => (
      <li key={a} className="grid gap-x-10 gap-y-1.5 py-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:py-6"><div><h3 className="text-lg font-semibold leading-snug text-ink md:text-xl">{a}</h3><p className="mt-0.5 text-[15px] font-medium text-emerald-400">{b}</p></div><p className="text-[15px] leading-relaxed text-ink-muted md:text-base">{c}</p></li>
    ))}</ol>
    <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-ink-muted">Contoh: {CONTOH.benar} jawaban benar dan urutan {CONTOH.urutan} di papan final = {CONTOH.benar * PIALA.poin.final} + {PIALA.poin.papan[CONTOH.urutan - 1]} = <b className="font-semibold text-ink">{CONTOH.benar * PIALA.poin.final + PIALA.poin.papan[CONTOH.urutan - 1]} poin</b>. Di final semua pemain memakai perlengkapan yang sama.</p>
  </div>
);

const PialaPage = () => {
  const { authStatus, session } = window.useAuth ? window.useAuth() : {}, masuk = authStatus === 'member' || !!session;
  const [d, setD] = useState(null), [ganti, setGanti] = useState(false), [now, setNow] = useState(Date.now), babak = babakPiala(now), aku = d?.aku;
  const muat = async () => { const x = await api('piala-papan', {}, masuk); setD(a => (x.ok || !a ? x : a)); };
  useEffect(() => { if (authStatus !== 'loading') muat(); }, [masuk, authStatus]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30e3), lihat = () => { if (!document.hidden) { setNow(Date.now()); muat(); } }; document.addEventListener('visibilitychange', lihat); return () => { clearInterval(id); document.removeEventListener('visibilitychange', lihat); }; }, [masuk]);
  useEffect(() => { const lama = document.title; document.title = 'Piala Talqeeh Boardgame | Talqeeh'; return () => { document.title = lama; }; }, []);
  const terbuka = ['daftar', 'main'].includes(babak);
  return (
    <div className="pb-24" data-piala={babak}>
      <section className="container-x !pt-6 md:!pt-14">
        <div className="grid items-center gap-7 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          <div>
            <h1 className="font-display text-[2.35rem] font-semibold leading-[1.05] text-ink text-balance md:text-6xl">Piala Talqeeh Boardgame</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted md:text-lg">Lomba main papan pakai materi jurusanmu. Jawab soalnya, kumpulkan poin, lalu berebut {rp(PIALA.hadiah)} buat juara tiap jurusan. {PIALA.startLabel} sampai {PIALA.finalLabel}, gratis.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button type="button" className="btn btn-gold px-8 py-3.5 text-base" data-piala-utama onClick={() => keBagian(aku || terbuka ? 'ikut' : 'papan')}>{aku ? 'Lihat maddahmu' : terbuka ? 'Pilih jurusanmu' : 'Lihat papan skor'}</button>
              {(aku || terbuka) && <button type="button" className="btn btn-ghost px-6 py-3.5 text-base" onClick={() => keBagian('papan')}>Papan skor</button>}
            </div>
          </div>
          <img src={sampul('lebar')} alt="Talqeeh Boardgame, permainan papan keliling Kairo" width="1672" height="941" fetchpriority="high" className="h-auto w-full rounded-2xl"/>
        </div>
      </section>

      <section id="ikut" className="container-x scroll-mt-20 !pt-14 md:!pt-20">
        {masuk && !d ? <p className="py-8 text-ink-muted" role="status">Memuat…</p> : aku && !ganti ? <><Punyaku aku={aku} now={now} babak={babak} onGanti={() => setGanti(true)}/><KartuGrup tetap className="mt-4"/></> : terbuka ? (d?.belum ? <><H2>Pendaftarannya segera dibuka</H2><p className="text-base text-ink-muted">Mampir lagi sebentar lagi, ya.</p></> : <>
          <H2 note={babak === 'daftar' ? `Daftar dari sekarang, mainnya mulai ${PIALA.startLabel}.` : undefined}>Kamu jurusan apa?</H2>
          <Daftar key={aku ? 'ganti' : 'baru'} masuk={masuk} papan={d?.papan} aku={aku} onBatal={aku ? () => setGanti(false) : null} onSelesai={() => { setGanti(false); muat(); segarkanGrup(); }}/>
        </>) : <><H2>Kualifikasinya sudah ditutup</H2><p className="text-base text-ink-muted">Final tiap jurusan dimainkan {PIALA.finalLabel}. Lihat siapa saja yang lolos di papan skor.</p></>}
      </section>

      <section className="container-x !pt-16 md:!pt-24">
        <H2>Cara mainnya</H2>
        <ol className="grid gap-7 md:grid-cols-3 md:gap-10">{LANGKAH.map(([a, b]) => <li key={a}><h3 className="text-xl font-semibold text-ink">{a}</h3><p className="mt-1.5 text-base leading-relaxed text-ink-muted">{b}</p></li>)}</ol>
      </section>

      <section id="juara" className="container-x scroll-mt-20 !pt-16 md:!pt-24"><H2 note="Tiap jurusan punya juaranya sendiri. Yang paling menentukan jawaban benarmu.">Siapa yang jadi juara?</H2><Penentuan/></section>

      <section id="papan" className="container-x scroll-mt-20 !pt-16 md:!pt-24"><H2>Papan skor</H2>{d && !d.ok ? <p role="alert" className="text-base text-ink-muted">Papan skornya belum bisa dimuat. <button type="button" className="font-medium text-emerald-400 underline-offset-4 hover:underline" onClick={muat}>Coba lagi</button></p> : <Papan papan={d?.papan} awal={aku?.jurusan} babak={babak}/>}</section>

      <section className="container-x !pt-16 md:!pt-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div data-piala-hadiah>
            <H2 note={`Total hadiah uang ${rp(totalHadiah())}.`}>Hadiah tiap jurusan</H2>
            <dl className="space-y-3">{[['Juara 1', rp(PIALA.hadiah)], ...PIALA.token.map((n, i) => [`Juara ${i + 2}`, `${ribu(n)} token Talqeeh`])].map(([a, b], i) => <div key={a} className={`flex items-baseline justify-between gap-4 rounded-2xl px-5 ${i ? 'bg-white/5 py-3.5' : 'bg-gold-500/20 py-5'}`}><dt className={i ? 'text-base text-ink-muted' : 'text-lg font-semibold text-ink'}>{a}</dt><dd className={`text-right font-display font-semibold text-ink ${i ? 'text-lg' : 'text-3xl md:text-4xl'}`}>{b}</dd></div>)}</dl>
          </div>
          <div data-piala-jadwal>
            <H2 note="Semua jam memakai waktu Kairo.">Jadwal</H2>
            <dl className="space-y-3.5">{[...GELOMBANG.map((g, i) => [g.label, i ? `Maddah ke-${i + 1} dibuka` : 'Maddah pertama dibuka, poin mulai dihitung']), [PIALA.endLabel, 'Kualifikasi ditutup pukul 23.59'], [PIALA.finalLabel, `Final: ${JURUSAN.map(j => `${j.nama} ${j.jam}`).join(', ')}`]].map(([a, b]) => <div key={a} className="grid grid-cols-[7rem_1fr] gap-4 text-base"><dt className="font-semibold text-ink">{a}</dt><dd className="leading-relaxed text-ink-muted">{b}</dd></div>)}</dl>
          </div>
        </div>
      </section>

      <section className="container-x !pt-16 md:!pt-24"><H2>Aturan dan tanya jawab</H2><div className="max-w-3xl">{ATURAN.map(([a, b]) => <Lipat key={a} judul={a}>{b}</Lipat>)}</div>
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink-muted">Diadakan oleh Talqeeh. Ini lomba belajar, bukan kegiatan resmi Al-Azhar.</p>
      </section>
    </div>
  );
};

Object.assign(window, { PialaPage });
export default PialaPage;
