/* Papan skor Piala Talqeeh (/kompetisi): podium tiga teratas, lalu lintasan kejar-kejaran. Tokoh tiap tim berlari sejauh poinnya
   dibanding pemimpin, dan tiap baris menulis berapa lagi untuk menyalip yang di atasnya. Hitungannya susunPapan() dan kejaran()
   di kompetisi-config.js. Sebelum ada poin, tim diurutkan menurut jumlah peserta. */
import React, { useEffect, useRef, useState } from 'react';
import { KOMPETISI, KEKELUARGAAN, kejaran, susunKlasemen, susunPapan } from './kompetisi-config.js';
import { Kayu, Lambang, Langit, Panji, Regu, TokohTim, useLebar, warnaTim } from './kompetisi-art.jsx';

const { teamWinners, minTeamAgents, minAgentTried, teamPrize, agentPrizes, token } = KOMPETISI;
const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
const kodeDari = (nama) => KEKELUARGAAN.find(k => k.nama === nama)?.kode;

export const PAPAN_CSS = `
.papan-isi, .papan-lari { transition: none; }
.papan-jalan .papan-isi { transition: width 1.1s steps(22, end); }
.papan-jalan .papan-lari { transition: left 1.1s steps(22, end); }
@keyframes papan-naik { from { transform: translateY(28px); } }
.papan-jalan .papan-podium { animation: papan-naik .5s steps(8, end) backwards; animation-delay: var(--tunda, 0ms); }
@media (prefers-reduced-motion: reduce) { .papan-jalan .papan-isi, .papan-jalan .papan-lari { transition: none; } .papan-jalan .papan-podium { animation: none; } }`;

/* Naik atau turun dibanding kunjungan sebelumnya, disimpan di perangkat ini saja. Kunjungan yang berjarak kurang dari 6 jam dianggap
   satu kunjungan, supaya panahnya tidak hilang saat halaman dimuat ulang. */
const KUNCI = 'piala_posisi', JEDA = 6 * 3600e3;
const bacaGerak = (baris) => {
  try {
    const kini = Object.fromEntries(baris.map(r => [r.kode, r.pos]));
    const s = JSON.parse(localStorage.getItem(KUNCI) || 'null');
    const lama = !s ? null : Date.now() - s.at > JEDA ? s.kini : s.lama;
    localStorage.setItem(KUNCI, JSON.stringify({ at: s && Date.now() - s.at <= JEDA ? s.at : Date.now(), kini, lama }));
    return lama ? Object.fromEntries(baris.filter(r => lama[r.kode]).map(r => [r.kode, lama[r.kode] - r.pos])) : {};
  } catch { return {}; }
};

const Panah = ({ n }) => !n ? null : (
  <span className={`inline-flex shrink-0 items-center gap-1 text-sm font-bold ${n > 0 ? 'text-emerald-400' : 'text-rose-300'}`}>
    <svg viewBox="0 0 10 8" aria-hidden className={`w-2.5 ${n > 0 ? '' : 'rotate-180'}`} fill="currentColor"><path d="M5 0l5 8H0z"/></svg>
    <span className="sr-only">{n > 0 ? 'naik' : 'turun'} </span>{Math.abs(n)}
  </span>
);

/* Podium: balok makin tinggi makin dekat ke juara. isi = paling banyak tiga baris; tempat yang kosong mengajak orang merebutnya. */
const Podium = ({ isi, gambar, kosong, kaki, tinggi }) => (
  <ol className="mx-auto grid w-full max-w-[560px] grid-cols-3 items-end [clip-path:inset(-40px_-20px_0_-20px)]" data-papan-podium>
    {[1, 0, 2].map(i => {
      const r = isi[i];
      return (
        <li key={i} className="papan-podium min-w-0 text-center" style={{ order: [2, 1, 3][i], '--tunda': `${[360, 180, 0][i]}ms` }}>
          <div className="flex justify-center">{gambar(r, i)}</div>
          <Kayu tinggi={tinggi[i]}>
            <div className="w-full min-w-0 px-1 leading-none">
              <span className="sr-only">Posisi {i + 1}: </span>
              {r ? <>
                <b className={`block font-display font-extrabold tabular-nums tracking-tight text-[#fbd56f] ${i ? 'text-[26px] sm:text-4xl' : 'text-4xl sm:text-6xl'}`}>{r.nilai}</b>
                <b className="mt-1 sm:mt-1.5 block truncate text-xs min-[360px]:text-sm sm:text-lg text-[#ffffff]">{r.nama}</b>
              </> : <b className="block px-1 text-[13px] sm:text-[15px] leading-tight text-[#ffffff] text-balance">{kosong[i]}</b>}
              {kaki && r && <span className="mt-1 block text-[13px] sm:text-sm text-[#f3dfb4]">{kaki[i]}</span>}
            </div>
          </Kayu>
        </li>
      );
    })}
  </ol>
);

// Lintasan: batang berwarna tim, tokohnya berlari di ujung.
const Lintasan = ({ kode, persen, jalan, lebar }) => {
  const p = jalan ? persen : 0, tebal = lebar ? 'h-3' : 'h-2';
  return (
    <span aria-hidden className={`relative mt-1 block ${lebar ? 'h-[34px]' : 'h-2'}`}>
      <span className={`absolute inset-x-0 bottom-0 block bg-[#0c2a1f]/15 ${tebal}`}/>
      <span className={`papan-isi absolute bottom-0 left-0 block ${tebal}`} style={{ width: `${p}%`, background: warnaTim(kode), boxShadow: p ? `inset 0 0 0 ${lebar ? 2 : 1}px #0a2419` : 'none' }}/>
      {lebar && <span className="papan-lari absolute bottom-[3px] block" style={{ left: `calc((100% - 26px) * ${p / 100})` }}><TokohTim kode={kode} size={32}/></span>}
    </span>
  );
};

/* Saingan di dalam satu kekeluargaan: urutan penyumbang poinnya. Garis setelah penerima hadiah juara umum. */
const Warga = ({ tim }) => (
  <div className="px-4 pb-4 text-ink sm:px-5" data-kompetisi-warga={tim.kode}>
    <p className="text-sm leading-relaxed text-ink-muted">Kalau {tim.nama} juara, {teamWinners} teratas berbagi {rp(teamPrize)}. Yang lain dapat {token.jumlah.toLocaleString('id-ID')} token asal {token.teman} temannya nyobain.</p>
    <ol className="mt-2">
      {(tim.warga || []).map((w, i) => (
        <li key={i} className={`flex items-baseline gap-3 py-1.5 ${i === teamWinners ? 'mt-1.5 border-t-2 border-dashed border-[#0c7a50]/50 pt-3' : ''} ${w.me ? 'font-bold' : ''}`}>
          <b className="w-5 text-center tabular-nums">{i + 1}</b><span className="min-w-0 flex-1 truncate">{w.agen}{w.me ? ' (kamu)' : ''}</span><b className={`tabular-nums ${w.poin ? 'text-emerald-400' : 'text-ink-muted'}`}>{w.poin} poin</b>
        </li>
      ))}
    </ol>
    {tim.agen > 10 && <p className="mt-1 text-sm text-ink-muted">dan {tim.agen - 10} peserta lain</p>}
  </div>
);

const Pelari = ({ r, kode, satuan, jalan, aku, gerak, ket, panah }) => {
  const lebar = useLebar();
  return <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
    <span className="w-5 sm:w-6 shrink-0 text-center font-display text-xl sm:text-2xl font-extrabold tabular-nums">{r.pos}</span>
    <Lambang kode={kode} size={lebar ? 46 : 36}/>
    <span className="min-w-0 flex-1">
      <span className="flex items-baseline gap-2">
        <b className="min-w-0 truncate text-base sm:text-[17px]">{r.nama}</b><Panah n={gerak}/>
        <span className="ml-auto shrink-0 whitespace-nowrap text-[13px] sm:text-sm text-ink-muted"><b className="font-display text-xl sm:text-2xl leading-none font-extrabold tabular-nums text-emerald-400">{r.nilai}</b> {satuan}</span>
      </span>
      <Lintasan kode={kode} persen={r.persen} jalan={jalan} lebar={lebar}/>
      <span className="mt-1 sm:mt-1.5 block text-[13px] sm:text-sm leading-snug text-ink-muted">{aku && <b className="text-emerald-400">{aku}. </b>}{ket}</span>
    </span>
    {panah}
  </div>;
};
const barisCls = (aku) => `rounded-lg bg-[#f8efda] text-ink ${aku ? 'ring-[3px] sm:ring-4 ring-[#fbd56f]' : ''}`;
const kalimatKejar = (r, satuan) => <><b className="text-ink">{r.kejar.kurang} {satuan}</b> lagi salip {r.kejar.nama.replace(/ /g, '\u00a0')}</>;

/* Di HP cukup lima teratas (ditambah baris sendiri kalau di luar lima besar); sisanya dibuka dengan tombol. */
const BATAS_HP = 5;
const usePangkas = (baris, milikku) => {
  const lebar = useLebar(), [semua, setSemua] = useState(false);
  const pangkas = !lebar && !semua && baris.length > BATAS_HP + 1;
  return [pangkas ? baris.filter((r, i) => i < BATAS_HP || milikku(r)) : baris, pangkas ? () => setSemua(true) : null];
};
const LihatSemua = ({ onClick, children }) => onClick && <button type="button" onClick={onClick} className="mt-2 min-h-[46px] w-full rounded-lg bg-[#0a2419] text-[15px] font-bold text-[#fbd56f]">{children}</button>;

const ketTim = (r, { adaPoin, satuan, baris }) => {
  if (r.kejar) return kalimatKejar(r, satuan);
  const lawan = baris[1], unggul = lawan ? r.nilai - lawan.nilai : 0;
  if (adaPoin && !r.layak) return `Memimpin, tapi baru sah juara kalau ${minTeamAgents} pesertanya berpoin. Sekarang ${r.berpoin || 0}.`;
  if (!lawan) return 'Belum ada lawan';
  return unggul ? `Memimpin ${unggul} ${satuan} di depan ${lawan.nama}` : `Sama kuat dengan ${lawan.nama}`;
};

const PapanTim = ({ papan, timku, jalan, onPilih }) => {
  const { baris, kosong, satuan, adaPoin } = papan;
  const [gerak, setGerak] = useState({});
  const urutan = baris.map(r => r.kode).join();
  useEffect(() => { if (adaPoin) setGerak(bacaGerak(baris)); }, [urutan, adaPoin]);
  const lebar = useLebar(), [tampil, buka] = usePangkas(baris, r => r.kode === timku);
  const naik = baris.filter(r => !adaPoin || r.nilai > 0).slice(0, 3);
  return (
    <div className="grid items-start gap-x-10 gap-y-5 sm:gap-y-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="lg:sticky lg:top-24">
        <Podium isi={naik} kosong={['Rebut posisi 1', 'Posisi 2 kosong', 'Posisi 3 kosong']} kaki={lebar ? [satuan, satuan, satuan] : null} tinggi={lebar ? [164, 130, 112] : [92, 72, 60]}
          gambar={(r, i) => (r ? <Regu kode={r.kode} besar={lebar && i === 0}/> : <Panji kode="" tiang className={`mb-1 opacity-45 ${i ? 'w-[62px] sm:w-[92px]' : 'w-[72px] sm:w-[116px]'}`}/>)}/>
        <p className="mt-2.5 sm:mt-4 text-center text-sm sm:text-[15px] leading-relaxed text-[#ffffff] text-balance">Juara umum membawa pulang <b className="text-[#fbd56f]">{rp(teamPrize)}</b></p>
      </div>
      <div className="min-w-0">
        {baris.length > 0 && <>
          <h3 className="text-lg sm:text-xl font-bold leading-snug text-[#ffffff]">{adaPoin ? 'Siapa paling depan?' : 'Siapa paling banyak pasukannya?'}</h3>
          <p className="mb-2.5 sm:mb-3 mt-0.5 text-sm sm:text-base text-[#d5e0d8]">Ketuk satu tim untuk lihat saingan di dalamnya.{Object.values(gerak).some(Boolean) ? ' Panah: naik turun sejak kunjungan terakhirmu.' : ''}</p>
          <ol className="space-y-1.5 sm:space-y-2">
            {tampil.map(r => (
              <li key={r.kode}><details className={`group ${barisCls(r.kode === timku)}`} data-papan-tim={r.kode}>
                <summary className="cursor-pointer list-none rounded-lg px-2.5 py-2 sm:px-4 sm:py-3 [&::-webkit-details-marker]:hidden">
                  <Pelari r={r} kode={r.kode} satuan={satuan} jalan={jalan} aku={r.kode === timku && 'Timmu'} gerak={gerak[r.kode]} ket={ketTim(r, papan)}
                    panah={<svg viewBox="0 0 12 8" aria-hidden className="w-3 shrink-0 transition-transform group-open:rotate-180"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2"/></svg>}/>
                </summary>
                <Warga tim={r}/>
              </details></li>
            ))}
          </ol>
          <LihatSemua onClick={buka}>Lihat semua {baris.length} tim</LihatSemua>
        </>}
        {kosong.length > 0 && (
          <div className={baris.length ? 'mt-5 sm:mt-7' : ''} data-papan-kosong={kosong.length}>
            <h3 className="text-lg sm:text-xl font-bold leading-snug text-[#ffffff]">{baris.length ? `${kosong.length} kekeluargaan belum punya wakil` : 'Belum ada yang turun ke arena'}</h3>
            <p className="mt-0.5 text-sm sm:text-base text-[#d5e0d8]">Ketuk logonya dan jadi peserta pertamanya.</p>
            <ul className="mt-3 sm:mt-4 grid grid-cols-5 gap-x-0 gap-y-1.5 sm:gap-x-2 sm:gap-y-4 sm:grid-cols-6">
              {kosong.map(k => <li key={k.kode}><button type="button" onClick={() => onPilih(k.kode)} title={k.lengkap} className="w-full rounded-lg py-1 text-center text-xs sm:text-sm font-bold text-[#ffffff] hover:text-[#fbd56f]"><Lambang kode={k.kode} size={lebar ? 48 : 38} className="mx-auto"/><span className="mt-1 sm:mt-1.5 block">{k.nama}</span></button></li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

const PapanPeserta = ({ agents, jalan }) => {
  const baris = kejaran(agents.slice(0, 20).map(r => ({ ...r, nama: r.agen, nilai: r.poin })));
  const batas = baris[2], lebar = useLebar(), [tampil, buka] = usePangkas(baris, r => r.me);
  return (
    <div className="grid items-start gap-x-10 gap-y-5 sm:gap-y-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="lg:sticky lg:top-24">
        <Podium isi={baris.slice(0, 3)} kosong={agentPrizes.map(n => `${rp(n)} belum ada yang punya`)} kaki={agentPrizes.map(rp)} tinggi={lebar ? [164, 130, 112] : [104, 86, 76]}
          gambar={(r, i) => <span className="relative block"><TokohTim kode={r ? kodeDari(r.kekeluargaan) : ''} size={lebar ? (i ? 76 : 104) : i ? 52 : 66} dim={!r} bob={!!r && i === 0}/>{r && <Lambang kode={kodeDari(r.kekeluargaan)} size={lebar ? 34 : 26} className="absolute -right-3.5 sm:-right-4 bottom-1"/>}</span>}/>
        <p className="mt-2.5 sm:mt-4 text-center text-sm sm:text-[15px] leading-relaxed text-[#ffffff] text-balance">Hadiahnya sah kalau minimal {minAgentTried} temannya nyobain</p>
      </div>
      <div className="min-w-0">
        <h3 className="text-lg sm:text-xl font-bold leading-snug text-[#ffffff]">{baris.length ? 'Berburu tiga besar' : 'Tiga hadiah ini belum bertuan'}</h3>
        <p className="mb-2.5 sm:mb-3 mt-0.5 text-sm sm:text-base leading-relaxed text-[#d5e0d8]">{baris.length ? 'Poin dari teman ditambah misi.' : `Poin dari teman ditambah misi, mulai dihitung ${KOMPETISI.startLabel}. Yang paling rajin mengajak naik ke podium.`}</p>
        <ol className="space-y-1.5 sm:space-y-2">
          {tampil.map((r, i) => (
            <li key={`${r.agen}-${i}`}>
              {i === 3 && <p className="pb-1.5 pt-2 sm:pb-3 sm:pt-4 text-sm sm:text-base font-bold text-[#fbd56f]">Batas hadiah: {batas.nilai} poin</p>}
              <div className={`px-2.5 py-2 sm:px-4 sm:py-3 ${barisCls(r.me)}`} data-papan-peserta={r.pos}>
                <Pelari r={r} kode={kodeDari(r.kekeluargaan)} satuan="poin" jalan={jalan} aku={r.me && 'Kamu'}
                  ket={<>{r.kekeluargaan}. {r.kejar ? kalimatKejar(r, 'poin') : 'Memimpin sekarang'}{i < 3 && !r.layak ? `, belum ${minAgentTried} teman nyobain` : ''}</>}/>
              </div>
            </li>
          ))}
        </ol>
        <LihatSemua onClick={buka}>Lihat semua {baris.length} peserta</LihatSemua>
      </div>
    </div>
  );
};

// Posisi tim (atau peserta) yang sedang melihat, dengan satu langkah berikutnya.
const Posisiku = ({ papan, timku, me, tab, onIkut }) => {
  const tim = papan.baris.find(r => r.kode === timku), nama = KEKELUARGAAN.find(k => k.kode === timku)?.nama;
  const lebar = useLebar();
  let judul, ket;
  if (tab === 'peserta' && me?.poin > 0) {
    judul = `Kamu di posisi ${me.rank}`;
    ket = me.rank === 1 ? 'Semua orang sedang mengejarmu. Jangan berhenti mengajak.' : `Kurang ${me.gap + 1} poin untuk naik satu posisi.`;
  } else if (tim) {
    judul = papan.baris.length > 1 ? `${tim.nama} di posisi ${tim.pos} dari ${papan.baris.length} tim` : `${tim.nama} tim pertama di arena`;
    ket = tim.kejar ? `Kurang ${tim.kejar.kurang} ${papan.satuan} untuk menyalip ${tim.kejar.nama}.` : papan.baris.length > 1 ? `${papan.baris[1].nama} tepat di belakangmu.` : 'Belum ada lawan. Tambah pasukan sebelum yang lain datang.';
  } else if (nama) { judul = `${nama} belum punya wakil`; ket = 'Daftar sekarang dan jadi peserta pertamanya.'; }
  else { judul = 'Timmu di posisi berapa?'; ket = 'Ikut lomba dan bawa nama kekeluargaanmu naik.'; }
  return (
    <div className="relative mt-4 sm:mt-8 flex items-center justify-between gap-3 sm:gap-4 rounded-xl bg-[#fbd56f] p-3 sm:p-5 text-[#0a2419] sm:px-7" data-papan-posisiku>
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">{timku && <Lambang kode={timku} size={lebar ? 58 : 38}/>}<div className="min-w-0"><p className="text-[15px] font-extrabold leading-tight sm:text-2xl sm:leading-snug">{judul}</p><p className="mt-0.5 text-[13px] leading-snug sm:text-base sm:leading-relaxed">{ket}</p></div></div>
      <button type="button" onClick={onIkut} className="shrink-0 rounded-lg bg-[#0c2a1f] px-4 py-3.5 text-sm sm:px-7 sm:py-4 sm:text-base font-bold text-[#ffffff] hover:bg-[#14402f]">{me ? 'Ajak teman' : 'Ikut lomba'}</button>
    </div>
  );
};

// Satu kalimat besar di atas papan: persaingan paling panas di tab yang dibuka.
const kabar = (papan, teams, agents, tab) => {
  if (!papan.baris.length) return 'Arena masih kosong. Siapa berani duluan?';
  if (!papan.adaPoin && !agents.length) return `Semua mulai dari nol, ${KOMPETISI.startLabel}`;
  if (tab === 'tim') return susunKlasemen(teams).kalimat;
  const [a, b] = agents;
  if (!a) return 'Podium peserta masih kosong. Siapa duluan?';
  if (!b) return `${a.agen} memimpin sendirian. Siapa berani nyusul?`;
  return a.poin > b.poin ? `${a.agen} unggul ${a.poin - b.poin} poin dari ${b.agen}` : `${a.agen} dan ${b.agen} sama-sama ${a.poin} poin`;
};

export const PapanSkor = ({ board, timku, onIkut, onPilih }) => {
  const [tab, setTab] = useState('tim');
  const [jalan, setJalan] = useState(false);
  const ref = useRef(null);
  // Balapan dimulai saat papannya terlihat dan datanya sudah ada.
  useEffect(() => {
    if (!board || jalan) return undefined;
    if (!window.IntersectionObserver) { setJalan(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setJalan(true); }, { threshold: 0.05 });
    io.observe(ref.current); return () => io.disconnect();
  }, [board, jalan]);
  const papan = susunPapan(board?.teams);
  const agents = (board?.agents || []).filter(r => r.poin > 0);
  const geser = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const t = tab === 'tim' ? 'peserta' : 'tim'; setTab(t); document.getElementById(`papan-tab-${t}`)?.focus();
  };
  return (
    <div ref={ref} className={`relative overflow-clip rounded-2xl px-3 py-4 sm:p-9 ${jalan ? 'papan-jalan' : ''}`} data-papan-skor>
      <Langit gelap/>
      <div className="relative">
        <p className="mx-auto max-w-3xl text-center font-display text-[22px] font-extrabold leading-tight tracking-tight text-[#fbd56f] text-balance sm:text-[40px]" data-papan-kabar>
          {!board ? 'Memuat papan skor…' : kabar(papan, board.teams, agents, tab)}</p>
        <div role="tablist" aria-label="Papan skor" onKeyDown={geser} className="mx-auto mb-5 mt-3 sm:mb-8 sm:mt-6 grid max-w-[440px] grid-cols-2 gap-1 rounded-xl bg-[#0a2419] p-1">
          {[['tim', 'Kekeluargaan'], ['peserta', 'Peserta']].map(([id, label]) => (
            <button key={id} id={`papan-tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="papan-panel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}
              className={`min-h-[44px] sm:min-h-[48px] rounded-lg text-[15px] sm:text-base font-bold ${tab === id ? 'bg-[#f8efda] text-[#0a2419]' : 'text-[#ffffff] hover:text-[#fbd56f]'}`}>{label}</button>
          ))}
        </div>
        {board && <div id="papan-panel" role="tabpanel" aria-labelledby={`papan-tab-${tab}`}>
          {tab === 'tim' ? <PapanTim papan={papan} timku={timku} jalan={jalan} onPilih={onPilih}/> : <PapanPeserta agents={agents} jalan={jalan}/>}
          <Posisiku papan={papan} timku={timku} me={board.me} tab={tab} onIkut={onIkut}/>
        </div>}
      </div>
    </div>
  );
};
