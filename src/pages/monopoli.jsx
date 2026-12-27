/* Talqeeh Boardgame (halaman /battle), dulu Arena Imtihan. Aturannya di src/monopoli.js, gambarnya di src/monopoli-art.jsx.
   Soalnya dari paket bawaan (gratis, tanpa masuk) atau dari muqarrar yang diunggah sendiri (member Library ke atas, memakai
   token AI). Muqarrar yang sudah jadi soal disimpan di perangkat, jadi main lagi tidak menyusun soal ulang.
   Mode duel yang lama tetap ada di /battle/duel (battle-page.jsx). */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n.js';
import * as M from '../monopoli.js';
import { PRESETS } from '../arena-paket.js';
import { KHATAM_HALAMAN } from '../monopoli-gaya.js';
import { bacaBerkas, generateAiQuiz } from '../arena-materi.js';
import { Papan, TombolBesar, Tokoh3d, Wajah, GayaMonopoli, IkonPetak, Merek } from '../monopoli-art.jsx';
import { Aturan, PilihMap, KartuTiba, Konfeti, InfoPohon, TentangPohon, JUMLAH_ATURAN, siapkanKartu, sampul, TINGKAT as namaTingkat, WARNA_TINGKAT } from '../monopoli-layar.jsx';
import { PETA, petaAda, petakPeta, namaKawasan } from '../monopoli-peta.js';
import { potong } from '../monopoli-lembar.js';
import { petaTim } from '../kompetisi-art.jsx';
import { KEKELUARGAAN } from '../kompetisi-config.js';
import { namaPelajar, gambarSyahadah } from '../syahadah.js';

/* ── Simpanan di perangkat (didaftarkan sebagai data akun di src/auth.jsx) ── */
const KUNCI = { materi: 'talqeeh_monopoli_materi', ingat: 'talqeeh_monopoli_ingat', main: 'talqeeh_monopoli_main', atur: 'talqeeh_monopoli_atur' };
const MATERI_MAKS = 6;
const baca = (k, cadangan) => { try { return JSON.parse(localStorage.getItem(k)) ?? cadangan; } catch { return cadangan; } };
const tulis = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const BAWAAN = PRESETS.map(M.materiPaket);

/* ── Bunyi pendek 8-bit ── */
let ac = null;
const NADA = { benar: [523, 659, 784], salah: [220, 175], langkah: [440], beli: [392, 523], menang: [523, 659, 784, 1047], giliran: [587, 698] };
const bunyi = (nama, bisu) => {
  if (bisu) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    NADA[nama].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), mulai = ac.currentTime + i * 0.09;
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(nama === 'langkah' ? 0.02 : 0.045, mulai); g.gain.exponentialRampToValueAtTime(0.0001, mulai + 0.13);
      o.connect(g).connect(ac.destination); o.start(mulai); o.stop(mulai + 0.14);
    });
  } catch {}
};

/* ── Teks campuran Arab dan Latin ── */
const ARAB = /[\u0600-\u06FF]/;
const Teks = ({ children, besar }) => {
  const s = String(children || '');
  if (!ARAB.test(s)) return <>{s}</>;
  const arab = (s.match(/[\u0621-\u064A]/g) || []).length, latin = (s.match(/[a-zA-Z]/g) || []).length;
  if (arab >= latin * 2) return <span dir="rtl" lang="ar" className="block font-arabic" style={{ fontSize: besar ? 23 : 19, lineHeight: 1.85, fontWeight: 600 }}>{s}</span>;
  return <>{s.split(/([\u0600-\u06FF][\u0600-\u06FF\s.،:؛«»]*[\u0600-\u06FF])/g).map((x, i) => (ARAB.test(x) ? <bdi key={i} lang="ar" className="font-arabic" style={{ fontSize: '1.2em', fontWeight: 600 }}>{x}</bdi> : x))}</>;
};
const pisahArti = (o) => { const m = String(o).match(/^(.*?)\s*\(([^)]+)\)\s*$/); return m && m[1] ? [m[1], m[2]] : [String(o), '']; };

const Lembar = ({ label, onTutup, children }) => {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const on = (e) => { if (e.key === 'Escape') onTutup?.(); };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  }, []);
  return (
    <div className="mp-lembar" onClick={() => onTutup?.()}>
      <div role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref} style={{ outline: 'none' }} onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  );
};

/* ── Lembar soal ── */
const TINGKAT = namaTingkat();
const LembarSoal = ({ soal, pemain, kartu, antre, onBantuan, onJawab, onSelesai }) => {
  const [pilih, setPilih] = useState(null);
  const [buang, setBuang] = useState([]);
  const [petunjuk, setPetunjuk] = useState(false);
  const sudah = pilih != null, benar = pilih === soal.answer;
  const bagian = soal.options.map(pisahArti), adaArti = bagian.every(x => x[1]);
  const langkah = benar ? kartu.langkah : antre ? 0 : 1;
  return (
    <div data-soal>
      <p className="text-sm font-bold" style={{ color: '#46606f' }}>{TINGKAT[kartu.tingkat - 1]}, {antre ? t("benar = keluar dari Syu'un") : t('benar = maju {n} petak', { n: kartu.langkah })}</p>
      <h2 className="mt-2 text-lg font-bold leading-snug"><Teks besar>{soal.question}</Teks></h2>
      {soal.questionTranslation && <p className="mt-1.5 text-[15px] leading-snug" style={{ color: '#46606f' }}>{soal.questionTranslation}</p>}
      <div className="mt-4 grid gap-2">
        {soal.options.map((o, i) => {
          const kunci = sudah && i === soal.answer, salah = sudah && i === pilih && !benar, mati = buang.includes(i);
          return (
            <button key={i} type="button" disabled={sudah || mati} data-opsi={i} onClick={() => { setPilih(i); onJawab(i === soal.answer); }}
              className="mp-pilih !py-2.5" style={{ opacity: mati ? 0.35 : 1, borderColor: kunci ? '#0c7a50' : salah ? '#b3261e' : undefined, background: kunci ? '#d3f7e0' : salah ? '#f8d5cf' : undefined }}>
              <span className="min-w-0 flex-1 text-base font-semibold leading-snug"><Teks>{adaArti ? bagian[i][0] : o}</Teks>
                {adaArti && <span className="block text-sm font-normal" style={{ color: '#46606f' }}>{bagian[i][1]}</span>}</span>
              {kunci && <b className="shrink-0 text-sm" style={{ color: '#085c3d' }}>{t('Benar')}</b>}{salah && <b className="shrink-0 text-sm" style={{ color: '#8a1f16' }}>{t('Pilihanmu')}</b>}
            </button>
          );
        })}
      </div>
      {!sudah && (
        <div className="mt-3 flex flex-wrap gap-2">
          {soal.options.length > 2 && <button type="button" className="mp-btn polos kecil" disabled={pemain.bantuan < 1 || buang.length > 0} onClick={() => { onBantuan(); setBuang(M.buangDua(soal)); }}>{t('Buang 2 pilihan ({n})', { n: pemain.bantuan })}</button>}
          {soal.hint && !petunjuk && <button type="button" className="mp-btn polos kecil" onClick={() => setPetunjuk(true)}>{t('Lihat petunjuk')}</button>}
          {petunjuk && <p className="w-full rounded-lg p-3 text-[15px] leading-snug" style={{ background: '#fff0bf' }}><Teks>{soal.hint}</Teks></p>}
        </div>
      )}
      {sudah && (
        <div className="mt-4" aria-live="polite">
          <p className="mp-h text-xl" style={{ color: benar ? '#085c3d' : '#8a1f16' }}>{benar ? t('Benar!') : t('Belum tepat. Soal ini akan muncul lagi.')}</p>
          {soal.explanation && <p className="mt-1 text-[15px] leading-relaxed"><Teks>{soal.explanation}</Teks></p>}
          {soal.examTip && (
            <div className="mt-3 rounded-lg p-3" style={{ background: '#e3f3fa' }}>
              <p className="text-sm font-bold">{t('Cara menjawabnya di lembar ujian')}</p>
              <p className="mt-1 text-[15px] leading-relaxed"><Teks>{soal.examTip.replace(/^Jawaban model imtihan:\s*/i, '')}</Teks></p>
              {soal.examTipTranslation && <p className="mt-1 text-sm" style={{ color: '#46606f' }}>{soal.examTipTranslation}</p>}
            </div>
          )}
          <button type="button" autoFocus className="mp-btn hijau mt-4 w-full" data-jalan onClick={() => onSelesai(benar)}>{langkah ? t('Jalan {n} petak', { n: langkah }) : t("Tetap di Syu'un")}</button>
        </div>
      )}
    </div>
  );
};

/* ── Panel bawah ── */
// Judul, isi, dan tombol untuk petak yang baru disinggahi.
const ceritaTiba = (s, kartuIlmu, manusia) => {
  const x = s.tiba, p = s.pemain[s.giliran], nama = x.petak != null && t(petakPeta(s.peta)[x.petak].nama);
  const kurang = x.sebab === 'uang' && t('Uangnya belum cukup.');
  const tutup = x.tutup?.length > 0 && <span className="block">{t('Uang tidak cukup, jadi {n} rumah belajar ditutup.', { n: x.tutup.length })}</span>;
  const keluar = x.bangkrut && <b className="block">{t('{nama} kehabisan uang dan keluar dari permainan.', { nama: p.nama })}</b>;
  return {
    antre: () => [t("Masih antre di Syu'un"), t('Jawabannya belum benar. Coba lagi giliran depan.')],
    mulai: () => [t('Mulai'), t('Istirahat sebentar di garis awal.')],
    kosong: () => (x.selesai ? [nama, t('Rumah belajar dibuka. Yang singgah membayar {n} LE.', { n: M.biayaMampir(s, x.petak) })]
      : [nama, x.sebab === 'salah' ? t('Tempat ini masih kosong. Jawab benar dulu untuk membuka rumah belajar.') : <>{t('Tempat ini masih kosong. Buka rumah belajar seharga {n} LE?', { n: x.harga })} {kurang}</>, t('Buka, {n} LE', { n: x.harga })]),
    punyaku: () => (x.selesai ? [nama, t('Lantainya bertambah. Yang singgah membayar {n} LE.', { n: M.biayaMampir(s, x.petak) })]
      : [nama, x.sebab === 'penuh' ? t('Rumah belajar ini sudah penuh, 3 lantai.') : x.sebab === 'salah' ? t('Rumah belajar sendiri. Jawab benar dulu untuk menambah lantai.') : <>{t('Rumah belajar sendiri. Tambah satu lantai seharga {n} LE?', { n: x.harga })} {kurang}</>, t('Tambah lantai, {n} LE', { n: x.harga })]),
    mampir: () => [nama, <>{t('Singgah di rumah belajar {nama}. Bayar {n} LE.', { nama: s.pemain[x.pemilik].nama, n: x.dibayar })}{tutup}{keluar}</>],
    kartu: () => [t('Kartu Ilmu'), <>{kartuIlmu && manusia ? <span className="mb-1.5 block max-h-[34dvh] overflow-y-auto rounded-lg p-2.5" style={{ background: '#dff2ff', color: '#12384a' }}><b className="block"><Teks>{kartuIlmu.judul}</Teks></b>{kartuIlmu.arab && <Teks>{kartuIlmu.arab}</Teks>}<Teks>{kartuIlmu.isi}</Teks></span> : null}<b>{t('Dapat {n} LE.', { n: x.uang })}</b></>],
    kejutan: () => { const k = M.KEJUTAN[x.nomor]; return [t('Kejutan'), <>{t(k.teks)} <b>{k.bantuan ? t('Dapat 1 bantuan.') : k.uang > 0 ? t('Dapat {n} LE.', { n: k.uang }) : t('Bayar {n} LE.', { n: -k.uang })}</b>{tutup}{keluar}</>]; },
    kitab: () => (x.selesai ? [t('Toko Kitab'), t('Diktat terbeli. Bantuan bertambah 1.')] : [t('Toko Kitab'), <>{t('Beli diktat untuk dapat 1 bantuan "buang 2 pilihan"?')} {kurang}</>, t('Beli, {n} LE', { n: x.harga })]),
    ahwah: () => [t('Ahwah'), t('Minum teh na\'na\' dulu. Dapat 1 bantuan.')],
    syuun: () => [t("Syu'un"), t('Urusan berkas: «bukroh!» Giliran depan harus jawab benar dulu baru bisa jalan.')],
  }[x.jenis]();
};
const Kabar = ({ p, foto, judul, children, aksi }) => (
  <>
    <div className="flex items-start gap-3" aria-live="polite">
      <span className="mp-wajah mp-wajah-besar"><Wajah foto={foto} rupa={p.rupa} size={56}/></span>
      <div className="min-w-0 flex-1"><h2 className="mp-h text-xl leading-tight">{judul}</h2><div className="mt-1 text-[15px] leading-snug">{children}</div></div>
    </div>
    {aksi && <div className="mt-3.5 flex gap-2.5">{aksi}</div>}
  </>
);

/* ── Permainan ── */
const Permainan = ({ awal, materi, ingatAwal, atur, setAtur, onKeluar, onSelesai }) => {
  const [s, setS] = useState(awal);
  const [posisi, setPosisi] = useState(() => awal.pemain.map(p => p.pos));
  const [soal, setSoal] = useState(null);
  const [lihat, setLihat] = useState(null);
  const [wajah, setWajah] = useState([]);
  const [seluruh, setSeluruh] = useState(false);
  const [tingkat, setTingkat] = useState(1);
  const [ruang, setRuang] = useState({ atas: 210, bawah: 220 });
  const ingat = useRef(ingatAwal), atas = useRef(null), bawah = useRef(null);
  const p = s.pemain[s.giliran], manusia = p.jenis !== 'bot', jalan = posisi[s.giliran] !== p.pos;
  const kartu = useMemo(() => M.kartuSoal(s), [s.ronde, s.giliran]);
  const daftar = useMemo(() => M.daftarKartu(materi), [materi]);
  const cepat = atur.cepat ? 0.35 : 1, bisu = atur.bisu, N = M.PETAK.length, petak = petakPeta(s.peta);
  const [aturan, setAturan] = useState(false), [pohon, setPohon] = useState(false);

  // Tersimpan tiap langkah, jadi permainan bisa dilanjutkan kapan saja.
  useEffect(() => { tulis(KUNCI.main, s.fase === 'selesai' ? null : s); if (s.fase === 'selesai') onSelesai(s, ingat.current); }, [s]);
  useEffect(siapkanKartu, []);
  useEffect(() => {
    const lama = document.body.style.overflow; document.body.style.overflow = 'hidden';
    // Kamera hanya memakai ruang yang tidak tertutup info pemain dan panel; di layar lebar info pemain ada di pinggir.
    const ro = new ResizeObserver(() => { if (bawah.current) setRuang({ atas: window.innerWidth < 760 ? atas.current.offsetHeight : 128, bawah: bawah.current.offsetHeight }); });
    ro.observe(bawah.current); ro.observe(atas.current);
    return () => { document.body.style.overflow = lama; ro.disconnect(); };
  }, []);

  // Pion berjalan petak demi petak.
  useEffect(() => {
    if (!jalan) return;
    const id = setTimeout(() => { bunyi('langkah', bisu); setPosisi(a => a.map((x, i) => (i === s.giliran ? (x + 1) % N : x))); }, manusia ? 270 : 270 * Math.max(cepat, 0.5));
    return () => clearTimeout(id);
  }, [posisi, s, bisu, cepat]);

  // Giliran lawan komputer.
  useEffect(() => {
    if (manusia || jalan || s.fase === 'selesai') return;
    let id;
    if (s.fase === 'pilih') id = setTimeout(() => { const k = M.pilihBot(s); setS(M.jawab(s, k, Math.random() < M.PELUANG_BOT[k.tingkat - 1])); }, 950 * cepat);
    else if (M.botAmbil(s)) id = setTimeout(() => { bunyi('beli', bisu); setS(M.ambil(s)); }, 800 * cepat);
    else id = setTimeout(() => setS(M.lanjut(s)), 1500 * cepat);
    return () => clearTimeout(id);
  }, [s, jalan, cepat, bisu]);
  useEffect(() => { if (manusia && s.fase === 'pilih') bunyi('giliran', bisu); }, [s.giliran, s.ronde]);

  const bukaSoal = (k) => { const i = M.pilihSoal(materi.soal, ingat.current, k.tingkat); setSeluruh(false); setSoal({ i, kartu: k, q: M.acakPilihan(materi.soal[i]) }); };
  const catat = (benar) => {
    bunyi(benar ? 'benar' : 'salah', bisu);
    const lama = ingat.current[soal.i], baru = M.catatSoal(ingat.current, soal.i, benar);
    // Jawaban teman yang ikut main di HP ini tidak mengubah penguasaan pemilik akun, hanya mencegah soalnya langsung terulang.
    if (s.giliran) baru[soal.i] = { ...baru[soal.i], k: lama?.k ?? 1 };
    ingat.current = baru;
    tulis(KUNCI.ingat, { ...baca(KUNCI.ingat, {}), [materi.id]: baru });
  };
  const selesaiSoal = (benar) => {
    const lanjut = M.jawab(s, soal.kartu, benar);
    setS(benar || s.giliran ? lanjut : { ...lanjut, salah: [...new Set([...(s.salah || []), soal.i])] });
    setSoal(null);
  };

  const memilih = manusia && s.fase === 'pilih' && !jalan, tuju = {};
  if (memilih && !p.antre) for (const k of kartu) tuju[(p.pos + k.langkah) % N] = `+${k.langkah}`;
  const tujuan = memilih && !p.antre ? (p.pos + kartu[tingkat].langkah) % N : -1;
  const fokus = [posisi[s.giliran]]; if (tujuan >= 0) fokus.push(tujuan);
  const [judul, cerita, labelAmbil] = s.fase === 'tiba' ? ceritaTiba(s, daftar.length ? daftar[(s.tiba.nomor || 0) % daftar.length] : null, manusia) : [];
  const panen = s.jalan?.panen && <span className="mp-panen" data-panen><Merek nama="panen" className="h-9 w-9 shrink-0"/><b>{t('Pohon Talqeeh berbuah! Panen {n} LE.', { n: M.PANEN })}</b></span>;
  const aku = s.pemain[0], tempat = tujuan >= 0 && petak[tujuan];

  return createPortal(
    <div className="mp fixed inset-0 z-[105] select-none overflow-hidden" data-monopoli-main data-peta-main={petaAda(s.peta)} data-gelap={PETA[petaAda(s.peta)].lampu === 1 || undefined} style={{ touchAction: 'manipulation' }}>
      <Papan s={s} posisi={posisi} tuju={tuju} pilih={tujuan} fokus={fokus} seluruh={seluruh} sisa={{ atas: ruang.atas, bawah: ruang.bawah + (memilih ? 44 : 0) }} onPetak={setLihat} onWajah={setWajah}/>
      {s.fase === 'tiba' && !jalan && ['kartu', 'kejutan'].includes(s.tiba.jenis) && <KartuTiba key={`${s.ronde}-${s.giliran}`} tiba={s.tiba} ruang={ruang}/>}

      <header ref={atas} className="mp-atas">
        <div className="mp-pil mx-auto max-w-[760px]" data-pemain="0">
          <span className="mp-foto"><Wajah foto={wajah[0]} rupa={aku.rupa} size={56} dim={aku.keluar}/></span>
          <IkonPetak nama="uang" className="h-9 w-9 shrink-0"/>
          <b className="min-w-0 flex-1 whitespace-nowrap text-xl leading-none">{aku.keluar ? t('Keluar') : aku.uang}<span className="ml-1 text-sm">LE</span></b>
          {s.pemain.some(x => x.jenis === 'bot') && <button type="button" aria-pressed={!!atur.cepat} aria-label={t('Percepat giliran lawan')} className="mp-ikonbtn" onClick={() => setAtur({ cepat: !atur.cepat })}>{atur.cepat ? '2x' : '1x'}</button>}
          <button type="button" aria-pressed={!bisu} aria-label={t('Suara')} className="mp-ikonbtn" onClick={() => setAtur({ bisu: !bisu })}><IkonPetak nama={bisu ? 'bisu' : 'suara'} className="h-7 w-7"/></button>
          <button type="button" className="mp-ikonbtn !w-auto px-2.5" data-keluar onClick={onKeluar}>{t('Keluar')}</button>
        </div>
        <div className="mt-3 flex items-start justify-between gap-2 sm:mx-auto sm:max-w-[1100px]">
          <ul className="grid gap-1.5">
            {s.pemain.map((x, i) => i > 0 && (
              <li key={i} data-pemain={i} className="mp-stiker mp-lawan" data-giliran={i === s.giliran || undefined} style={{ opacity: x.keluar ? 0.55 : 1 }}>
                <span className="mp-wajah"><Wajah foto={wajah[i]} rupa={x.rupa} size={38} dim={x.keluar}/></span>
                <span className="min-w-0"><span className="block truncate font-semibold">{x.nama}</span><b className="block whitespace-nowrap">{x.keluar ? t('Keluar') : `${x.uang} LE`}</b></span>
              </li>
            ))}
          </ul>
          <div className="mp-tengah"><div className="mp-putaran">
            <p>{t('Putaran {n} dari {m}', { n: s.ronde, m: s.rondeMaks })}</p>
            <div className="mp-bar"><div style={{ width: `${s.ronde / s.rondeMaks * 100}%` }}/></div>
            </div>
            <InfoPohon s={s} onBuka={() => setPohon(true)}/>
            <button type="button" data-lihat-aturan className="mp-aturanbtn" onClick={() => setAturan(true)}>{t('Baca aturan')}</button>
          </div>
          <div className="grid justify-items-end gap-2">
            <div className="mp-stiker"><IkonPetak nama="kitab" className="mx-auto mt-1 h-9 w-9"/><b>{M.dikuasai(materi.soal, ingat.current)}/{materi.soal.length}<span className="block font-semibold">{t('dikuasai')}</span></b></div>
            <button type="button" aria-pressed={seluruh} data-seluruh className="mp-stiker" onClick={() => setSeluruh(!seluruh)}><IkonPetak nama="peta" className="mx-auto mt-1 h-9 w-9"/><b>{seluruh ? t('Dekati') : t('Peta')}</b></button>
          </div>
        </div>
      </header>

      <section ref={bawah} className="mp-bawah" data-panel>
        {memilih ? (
          <div data-pilih-kartu>
            <div className="grid grid-cols-[1fr_162px_1fr] items-start gap-1">
              <p className="text-[15px] font-bold leading-snug">{p.jenis === 'aku' ? t('Giliranmu') : t('Giliran {nama}', { nama: p.nama })}<span className="block mp-redup text-sm font-semibold">{t('{n} bantuan', { n: p.bantuan })}</span></p>
              <TombolBesar data-jawab onClick={() => bukaSoal(kartu[tingkat])}>{t('Jawab')}</TombolBesar>
              <p className="text-right text-[15px] font-bold leading-snug">{p.antre ? t("Antre di Syu'un") : t(tempat.nama)}<span className="block mp-redup text-sm font-semibold">{p.antre ? t('Benar = keluar') : s.milik[tujuan] ? t('milik {nama}', { nama: s.pemain[s.milik[tujuan].p].nama }) : tempat.kawasan ? `${tempat.harga} LE` : ''}</span></p>
            </div>
            <div role="radiogroup" aria-label={t('Tingkat soal')} className="mt-3 grid grid-cols-3 gap-2.5">
              {kartu.map((k, i) => (
                <button key={i} type="button" role="radio" aria-checked={tingkat === i} data-kartu={k.tingkat} className="mp-tingkat" style={{ background: WARNA_TINGKAT[i] }} onClick={() => { setTingkat(i); setSeluruh(false); }}>
                  <b>{TINGKAT[i]}</b><span className="text-sm font-semibold">{p.antre ? t('soal') : t('maju {n}', { n: k.langkah })}</span>
                </button>
              ))}
            </div>
          </div>
        ) : jalan ? <Kabar p={p} foto={wajah[s.giliran]} judul={s.jalan?.benar ? t('Benar!') : t('Belum tepat')}>{t('{nama} maju {n} petak.', { nama: p.nama, n: s.jalan?.langkah || 1 })}{s.jalan?.lewatMulai && <> <b>{t('Lewat Mulai, dapat {n} LE.', { n: M.BONUS_PUTARAN })}</b></>}{panen}</Kabar>
          : s.fase === 'tiba' ? (
            <Kabar p={p} foto={wajah[s.giliran]} judul={judul} aksi={manusia && <>
              {s.tiba.boleh && <button type="button" className="mp-btn hijau flex-1" data-ambil onClick={() => { bunyi('beli', bisu); setS(M.ambil(s)); }}>{labelAmbil}</button>}
              <button type="button" className={`mp-btn flex-1 ${s.tiba.boleh ? 'polos' : 'hijau'}`} data-lanjut onClick={() => setS(M.lanjut(s))}>{s.tiba.boleh ? t('Lewati') : t('Selesai giliran')}</button>
            </>}>{panen}{cerita}</Kabar>
          ) : <Kabar p={p} foto={wajah[s.giliran]} judul={p.nama}>{t('sedang menjawab soal…')}</Kabar>}
      </section>
      {soal && <Lembar label={t('Soal')}><LembarSoal key={`${s.ronde}-${s.giliran}`} soal={soal.q} pemain={p} kartu={soal.kartu} antre={p.antre} onBantuan={() => setS(M.pakaiBantuan(s))} onJawab={catat} onSelesai={selesaiSoal}/></Lembar>}
      {lihat != null && !soal && <Lembar label={t(petak[lihat].nama)} onTutup={() => setLihat(null)}><InfoPetak s={s} i={lihat}/><button type="button" className="mp-btn mt-4 w-full" onClick={() => setLihat(null)}>{t('Tutup')}</button></Lembar>}
      {pohon && !soal && <Lembar label={t('Pohon Talqeeh')} onTutup={() => setPohon(false)}><TentangPohon s={s}/><button type="button" className="mp-btn mt-4 w-full" onClick={() => setPohon(false)}>{t('Tutup')}</button></Lembar>}
      {aturan && !soal && <Lembar label={t('Aturan main')} onTutup={() => setAturan(false)}><Aturan peta={petaAda(s.peta)} akhir={t('Lanjut main')} onSelesai={() => setAturan(false)}/></Lembar>}
    </div>, document.body);
};

const KET = {
  mulai: () => t('Tiap melewati petak ini dapat {n} LE.', { n: M.BONUS_PUTARAN }), kartu: () => t('Baca satu kartu dari materimu, dapat {n} LE.', { n: M.HADIAH_KARTU }),
  kitab: () => t('Beli diktat {n} LE untuk dapat 1 bantuan "buang 2 pilihan".', { n: 40 }), kejutan: () => t('Bisa dapat uang, bisa juga keluar uang.'),
  ahwah: () => t('Istirahat dan dapat 1 bantuan.'), syuun: () => t('Giliran depan harus jawab benar dulu baru bisa jalan.'),
};
const InfoPetak = ({ s, i }) => {
  const p = petakPeta(s.peta)[i], m = s.milik[i], kosong = { ...s, milik: { ...s.milik, [i]: { p: -1, lantai: 1 } } };
  return (
    <div className="flex gap-4">
      <IkonPetak nama={p.gambar} className="h-20 w-20 shrink-0"/>
      <div className="min-w-0">
        <h2 className="mp-h text-[22px] leading-tight">{t(p.nama)}</h2>
        {p.kawasan ? <>
          <p className="mt-0.5 font-bold" style={{ color: '#46606f' }}>{t(namaKawasan(s.peta, p.kawasan))}</p>
          <p className="mt-2 text-[15px] leading-relaxed">{m ? t('Rumah belajar {nama}, {n} lantai. Yang singgah membayar {b} LE.', { nama: s.pemain[m.p].nama, n: m.lantai, b: M.biayaMampir(s, i) }) : t('Buka {n} LE. Yang singgah membayar {b} LE.', { n: p.harga, b: M.biayaMampir(kosong, i) })} {t('Tambah lantai {n} LE. Kuasai tiga tempat di kawasan ini, biayanya jadi dua kali lipat.', { n: M.biayaLantai(i) })}</p>
        </> : <p className="mt-2 text-[15px] leading-relaxed">{KET[p.jenis]()}</p>}
      </div>
    </div>
  );
};

/* ── Hasil akhir ── */
const PREDIKAT = [[85, 'Mumtaz', '★★★'], [75, 'Jayyid Jiddan', '★★★'], [65, 'Jayyid', '★★']];
const Hasil = ({ s, materi, ingat, nama, member, onLagi, onGanti }) => {
  const urut = M.peringkat(s), aku = s.pemain[0], persen = aku.jawab ? Math.round(aku.benar / aku.jawab * 100) : 0;
  const predikat = aku.jawab >= 6 && PREDIKAT.find(([n]) => persen >= n), juara = urut[0] === 0, manusia = s.pemain[urut[0]].jenis !== 'bot';
  const unduh = () => {
    const c = document.createElement('canvas');
    if (!gambarSyahadah(c, { nama: nama || 'Thalib Al-Azhar', materi: `${materi.judul}${materi.maddah ? ` (${materi.maddah})` : ''}`, predikat: `${predikat[1].toUpperCase()} ${predikat[2]}`, game: 'boardgame', t })) return;
    const a = document.createElement('a'); a.download = 'Syahadah-Talqeeh.png'; a.href = c.toDataURL('image/png'); a.click();
  };
  const pesan = `${t('Aku baru main Talqeeh Boardgame, benar {b} dari {j} soal.', { b: aku.benar, j: aku.jawab })} ${t('Keliling Mesir sambil jawab soal imtihan, gratis tanpa daftar:')} https://www.talqeeh.id/#/battle`;
  return (
    <div className="grid gap-5" data-monopoli-hasil>
      {manusia && <Konfeti/>}
      <section className="mp-langit mp-khatam relative overflow-hidden rounded-2xl px-4 pt-7 text-center text-[#ffffff]">
        <div className="mp-sinar" aria-hidden="true"/>
        <h1 className="mp-judul relative text-[clamp(28px,8vw,48px)]">{juara ? t('Kamu juaranya!') : t('{nama} juaranya', { nama: s.pemain[urut[0]].nama })}</h1>
        <div className="relative mx-auto mt-5 flex max-w-[560px] items-end justify-center gap-2">
          {urut.map((i, n) => (
            <div key={i} className="min-w-0 flex-1">
              {!n && <span aria-hidden="true" className="mp-piala mx-auto block" style={potong('kartu', 'menang')}/>}
              <div className="flex justify-center"><Tokoh3d rupa={s.pemain[i].rupa} size={n ? 88 : 128} dim={s.pemain[i].keluar}/></div>
              <div className="flex flex-col justify-center px-1" style={{ height: 96 - n * 16, background: ['#ffc21f', '#8fd3ff', '#ffb37a', '#d9e6ee'][n], color: '#12384a', borderRadius: '14px 14px 0 0', boxShadow: 'inset 0 6px 0 rgba(255,255,255,.5)' }}><b className="mt-2 truncate text-[15px]">{s.pemain[i].nama}</b><span className="text-sm">{M.kekayaan(s, i)} LE</span></div>
            </div>
          ))}
        </div>
      </section>
      <section className="mp-kartu p-5">
        <div className="flex items-center gap-3.5"><Merek nama="wajah" className="mp-duktur h-16 w-16"/><div className="min-w-0 flex-1"><p className="font-arabic text-xl font-bold leading-snug" lang="ar" dir="rtl" style={{ color: '#0f6244', textAlign: 'left' }}>{persen >= 65 ? 'أحسنت، بارك الله فيك' : `لا بأس، ${aku.rupa.putri ? 'حاولي' : 'حاول'} مرة أخرى`}</p>
        <h2 className="mp-h text-[22px] leading-tight">{t('Benar {b} dari {j} soal', { b: aku.benar, j: aku.jawab })}</h2></div></div>
        <p className="mt-3 text-[15px] leading-relaxed">{t('{n} dari {m} soal materi ini sudah kamu kuasai.', { n: M.dikuasai(materi.soal, ingat), m: materi.soal.length })} {predikat ? t('Predikatmu {p}.', { p: predikat[1] }) : t('Jawab benar minimal 65% untuk dapat syahadah.')}</p>
        <div className="mt-4 grid gap-2.5 sm:flex sm:flex-wrap">
          <button type="button" className="mp-btn hijau" onClick={onLagi}>{t('Main lagi')}</button>
          {predikat && <button type="button" className="mp-btn" onClick={unduh}>{t('Unduh syahadah')}</button>}
          <button type="button" className="mp-btn polos" onClick={onGanti}>{t('Ganti materi')}</button>
          <a className="mp-btn polos" href={`https://wa.me/?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noopener noreferrer" onClick={() => window.logFunnel?.('arena', 'share')}>{t('Ajak teman lewat WhatsApp')}</a>
        </div>
      </section>
      {s.salah?.length > 0 && (
        <section className="mp-kartu p-5">
          <h2 className="mp-h text-[22px]">{t('Pelajari lagi {n} soal ini', { n: s.salah.length })}</h2>
          <ol className="mt-2 divide-y divide-[#12384a]/15">
            {s.salah.map(i => materi.soal[i]).filter(Boolean).map((q, n) => (
              <li key={n} className="py-3.5 text-[15px] leading-relaxed"><b><Teks>{q.question}</Teks></b>{q.questionTranslation && <span className="block" style={{ color: '#46606f' }}>{q.questionTranslation}</span>}
                <p className="mt-1.5 rounded-lg p-2.5 font-semibold" style={{ background: '#d3f7e0' }}><Teks>{q.options[q.answer]}</Teks></p>{q.explanation && <p className="mt-1.5"><Teks>{q.explanation}</Teks></p>}</li>
            ))}
          </ol>
        </section>
      )}
      {!member && (
        <section className="mp-gelap mp-khatam rounded-2xl p-5 text-[#ffffff]">
          <h2 className="mp-h text-[22px]">{t('Mau main pakai muqarrarmu sendiri?')}</h2>
          <p className="mt-1 text-[15px] leading-relaxed">{t('Unggah PDF muqarrarmu, lalu AI menyusun soal imtihan berbahasa Arab dari isinya.')}</p>
          <button type="button" className="mp-btn mt-4 max-sm:w-full" onClick={() => { window.logFunnel?.('arena', 'cta'); window.logFunnel?.('view_join', 'arena'); window.navigate?.('/gabung?plan=imtihan'); }}>{t('Lihat Paket Imtihan')}</button>
        </section>
      )}
    </div>
  );
};

/* ── Halaman awal ── */
const Bagian = ({ judul, children }) => <section className="mp-kartu p-4 sm:p-6"><h2 className="mb-3 mp-h text-[22px]">{judul}</h2>{children}</section>;
const Pilihan = ({ label, nilai, daftar, onPilih }) => (
  <div role="group" aria-label={label}><p className="mb-1.5 text-[15px] font-bold">{label}</p>
    <div className="flex flex-wrap gap-2">{daftar.map(([v, teks]) => <button key={v} type="button" aria-pressed={nilai === v} className="mp-pilih !w-auto !px-4 !py-2.5 font-bold" onClick={() => onPilih(v)}>{teks}</button>)}</div></div>
);

const NAMA_BOT = [['Ahmad', 'Umar', 'Hasan', 'Yusuf'], ['Fatimah', 'Aisyah', 'Zainab', 'Maryam']];
const susunPemain = (atur, namaku) => {
  const warna = (kode) => { const { colors } = petaTim(kode, true); return [colors.r, colors.v]; };
  const lain = M.pilihBeda(KEKELUARGAAN.map(k => k.kode).filter(k => k !== atur.kode).sort(() => Math.random() - 0.5).map(kode => ({ kode, warna: warna(kode) })), warna(atur.kode), atur.lawan);
  const aku = namaku.split(' ')[0] || t('Kamu'), bot = NAMA_BOT.map(x => x.filter(n => n.toLowerCase() !== aku.toLowerCase()));
  return [{ nama: aku, rupa: { kode: atur.kode, putri: atur.putri }, jenis: 'aku' },
    ...Array.from({ length: atur.lawan }, (_, i) => {
      const putri = !!((i + (atur.putri ? 0 : 1)) % 2);
      return { nama: atur.teman ? t('Teman {n}', { n: i + 1 }) : bot[+putri][i], rupa: { kode: lain[i], putri }, jenis: atur.teman ? 'teman' : 'bot' };
    })];
};

const MonopoliPage = () => {
  const { session, profile, isFree } = window.useAuth ? window.useAuth() : {};
  const member = !!session && !isFree, namaku = namaPelajar(session, profile);
  const [sendiri, setSendiri] = useState(() => baca(KUNCI.materi, []).filter(m => m?.soal?.length));
  const [ingatSemua, setIngatSemua] = useState(() => baca(KUNCI.ingat, {}));
  const [atur, setAturMentah] = useState(() => ({ kode: 'kpj', putri: false, lawan: 2, teman: false, ronde: 'sedang', ...baca(KUNCI.atur, {}) }));
  const setAtur = (x) => setAturMentah(a => { const b = { ...a, ...x }; tulis(KUNCI.atur, b); return b; });
  const semua = [...sendiri, ...BAWAAN];
  const [pilih, setPilih] = useState(() => semua[0].id);
  const materi = semua.find(m => m.id === pilih) || semua[0];
  const [main, setMain] = useState(null);       // permainan yang sedang dibuka
  const [hasil, setHasil] = useState(null);
  const [simpanan, setSimpanan] = useState(() => M.bacaSimpanan(baca(KUNCI.main, null)));
  const [bacaan, setBacaan] = useState(null);
  const [proses, setProses] = useState(null);   // { judul, pesan }
  const [gagal, setGagal] = useState(null);     // { pesan, ulang: { id, judul, teks } | null }
  const [kabar, setKabar] = useState('');
  const [aturan, setAturan] = useState(null);   // { materi } = dibuka dari tombol Mulai main, {} = dibaca saja
  const peta = petaAda(atur.peta), input = useRef(null);

  const wajibMember = () => {
    if (member) return true;
    window.logFunnel?.('paywall', 'arena_upload');
    window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'library' } }));
    return false;
  };
  const simpanMateri = (m) => {
    setSendiri(lama => {
      let baru = [m, ...lama.filter(x => x.id !== m.id)].slice(0, MATERI_MAKS);
      // Penyimpanan browser penuh: yang paling lama dilepas dulu.
      while (!tulis(KUNCI.materi, baru) && baru.length > 1) baru = baru.slice(0, -1);
      return baru;
    });
    setPilih(m.id); setKabar(t('{judul} siap dimainkan, {n} soal.', { judul: m.judul, n: m.soal.length }));
  };
  // `kuis`: soal yang sudah ada di AI Partner, dipakai kalau AI gagal menyusun soal baru.
  const susun = async ({ id, judul, teks, kuis = [], campur }) => {
    setGagal(null); setKabar('');
    setProses({ judul, pesan: t('Menyusun soal imtihan dari isi materimu. Biasanya 1–2 menit.') });
    const ai = await generateAiQuiz(judul, teks);
    setProses(null);
    const data = ai.data || (M.soalSah(kuis).length >= 8 ? { quiz: kuis } : null);
    const m = data && M.materiAi({ id, judul, data, tanggal: Date.now() });
    if (m?.soal.length >= 6) return simpanMateri(campur ? { ...m, campur: true } : m);
    setGagal({ pesan: ai.error || t('AI belum bisa menyusun soal dari materi ini.'), ulang: { id, judul, teks, kuis, campur } });
  };
  const unggah = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file || !wajibMember()) return;
    const judul = file.name.replace(/\.[^/.]+$/, '');
    setGagal(null); setKabar(''); setProses({ judul, pesan: t('Membaca isi berkasmu.') });
    try {
      const teks = await bacaBerkas(file, (pesan) => setProses({ judul, pesan }));
      await susun({ id: `pdf-${Date.now()}`, judul, teks });
    } catch (err) {
      console.warn('Unggah materi monopoli gagal:', err);
      setProses(null); setGagal({ pesan: err.message || t('Berkasnya gagal dibaca.'), ulang: null });
    }
  };

  // Materi kiriman dari AI Partner, dashboard, dan Metode Belajar (tombol "Uji di Talqeeh Boardgame").
  useEffect(() => {
    let kiriman = null;
    try { kiriman = JSON.parse(sessionStorage.getItem('talqeeh_battle_custom_import') || 'null'); sessionStorage.removeItem('talqeeh_battle_custom_import'); } catch {}
    if (!kiriman?.text || !wajibMember()) return;
    const id = kiriman.setId ? `set-${kiriman.setId}` : `set-${Date.now()}`, judul = kiriman.title || 'Muqarrar';
    if (sendiri.some(m => m.id === id)) { setPilih(id); return; }
    if (window.looksSymbolGarbage?.(kiriman.text.slice(0, 30000))) {
      setGagal({ pesan: t('Materi "{title}" tersimpan dengan teks rusak (huruf Arabnya tidak terbaca dari PDF). Buat ulang materinya dengan mengunggah PDF-nya lagi.', { title: judul }), ulang: null });
      return;
    }
    // Soal yang sudah pernah disusun untuk materi ini di mode duel dipakai lagi.
    const lama = kiriman.setId && baca(`talqeeh_arena_quiz:${kiriman.setId}`, null)?.data;
    if (lama?.quiz?.length >= 8) return simpanMateri({ ...M.materiAi({ id, judul, data: lama, tanggal: Date.now() }), campur: !!kiriman.mixed });
    susun({ id, judul, teks: kiriman.text, kuis: kiriman.quiz, campur: !!kiriman.mixed });
  }, []);

  // Pertama kali main, aturannya ditampilkan dulu; setelah itu langsung masuk papan.
  const mulaiMain = (m = materi) => (atur.paham ? bukaPapan(m) : setAturan({ materi: m }));
  const tutupAturan = () => { const m = aturan.materi; setAturan(null); setAtur({ paham: true }); if (m) bukaPapan(m); };
  const bukaPapan = (m) => {
    window.logFunnel?.('arena', 'play'); window.markMethod?.('retrieval-practice'); if (m.campur) window.markMethod?.('interleaving');
    setHasil(null); setSimpanan(null);
    setMain({ s: M.mulai({ materi: m.id, peta, pemain: susunPemain(atur, namaku), rondeMaks: M.RONDE[atur.ronde] || M.RONDE.sedang }), materi: m });
  };
  const materiSimpanan = simpanan && semua.find(m => m.id === simpanan.materi);
  const hapus = (m) => {
    if (!window.confirm(t('Hapus "{judul}" dari daftar? Soalnya harus disusun ulang kalau mau dipakai lagi.', { judul: m.judul }))) return;
    const baru = sendiri.filter(x => x.id !== m.id); tulis(KUNCI.materi, baru); setSendiri(baru);
    if (pilih === m.id) setPilih((baru[0] || BAWAAN[0]).id);
  };

  const baris = (m) => {
    const n = M.dikuasai(m.soal, ingatSemua[m.id]);
    return (
      <div key={m.id} className="flex items-stretch gap-2">
        <button type="button" role="radio" aria-checked={materi.id === m.id} data-materi={m.id} className="mp-pilih min-w-0 flex-1" onClick={() => { setPilih(m.id); setKabar(''); }}>
          <span className="min-w-0 flex-1"><b className="block truncate text-base">{m.judul}</b><span className="block text-sm" style={{ color: '#46606f' }}>{t('{n} soal, {k} sudah dikuasai', { n: m.soal.length, k: n })}</span></span>
        </button>
        {!m.bawaan && <button type="button" className="mp-btn polos kecil !min-h-0 !shadow-none" aria-label={t('Hapus {judul}', { judul: m.judul })} onClick={() => hapus(m)}>{t('Hapus')}</button>}
      </div>
    );
  };

  return (
    <div className="mp mp-halaman" data-monopoli style={{ background: `${KHATAM_HALAMAN}, linear-gradient(${PETA[peta].latar}, color-mix(in srgb, ${PETA[peta].latar} 22%, #fff) 620px, #f1f8fb 1300px)` }}><div className="mx-auto max-w-[1080px] px-3 pb-28 pt-3 sm:px-6 sm:pt-6">
      <GayaMonopoli/>
      {hasil ? <Hasil s={hasil.s} materi={hasil.materi} ingat={hasil.ingat} nama={namaku} member={member} onLagi={() => mulaiMain(hasil.materi)} onGanti={() => setHasil(null)}/> : (
        <div className="grid gap-4 sm:gap-5">
          <section className="mp-sampul">
            <picture key={peta}><source media="(min-width: 640px)" srcSet={sampul(peta, true)}/><img src={sampul(peta)} alt="" width="780" height="980" fetchpriority="high"/></picture>
            <div className="mp-sampul-isi">
              <h1 className="mp-judul">Talqeeh <b>Boardgame</b></h1>
              <p>{t('Jawab soal imtihan, keliling Mesir, buka rumah belajar.')}</p>
            </div>
            <div className="mp-lis" aria-hidden="true"/>
          </section>

          {materiSimpanan && (
            <section className="mp-kartu flex flex-wrap items-center gap-3 p-4" style={{ background: '#e2fbea' }}>
              <p className="min-w-0 flex-1 basis-52 text-[15px] leading-snug"><b className="block text-base">{t('Permainanmu belum selesai')}</b>{t('Putaran {n} dari {m}', { n: simpanan.ronde, m: simpanan.rondeMaks })}, {materiSimpanan.judul}</p>
              <button type="button" className="mp-btn hijau max-sm:w-full" data-lanjutkan onClick={() => setMain({ s: simpanan, materi: materiSimpanan })}>{t('Lanjutkan')}</button>
            </section>
          )}

          <Bagian judul={t('Pilih map')}><PilihMap nilai={peta} onPilih={v => setAtur({ peta: v })}/></Bagian>

          <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
            <Bagian judul={t('Pilih materinya')}>
              <button type="button" className="mp-btn w-full !py-4" disabled={!!proses} data-unggah onClick={() => { if (wajibMember()) input.current?.click(); }}><IkonPetak nama="kitab" className="h-9 w-9 shrink-0"/>{t('Unggah PDF muqarrarmu')}</button>
              <input ref={input} type="file" accept=".pdf,.docx,.pptx,.txt,.md,application/pdf" className="hidden" onChange={unggah} aria-label={t('Unggah PDF muqarrarmu')}/>
              <p className="mt-2.5 text-sm leading-snug" style={{ color: '#46606f' }}>{member ? t('AI menyusun soal dari isinya, memakai token AI-mu. Cukup sekali, setelah itu bisa dimainkan berkali-kali. Word dan PowerPoint juga bisa.') : t('Khusus member. Soal bawaan di bawah ini gratis, langsung main tanpa daftar.')}</p>
              {gagal && <div role="alert" className="mt-3 rounded-lg p-3 text-[15px] leading-snug" style={{ background: '#f8d5cf' }}>{gagal.pesan}{gagal.ulang && <button type="button" className="mp-btn polos kecil mt-2.5 w-full" onClick={() => susun(gagal.ulang)}>{t('Coba susun lagi')}</button>}</div>}
              {kabar && <p role="status" className="mt-3 rounded-lg p-3 text-[15px] font-semibold leading-snug" style={{ background: '#d3f7e0' }}>{kabar}</p>}
              <div role="radiogroup" aria-label={t('Pilih materinya')} className="mt-4 grid gap-2">
                {sendiri.map(baris)}
                {sendiri.length > 0 && <p className="mt-2 text-[15px] font-bold">{t('Soal bawaan')}</p>}
                {BAWAAN.map(baris)}
              </div>
              {(materi.ringkas.length > 0 || materi.istilah.length > 0) && <button type="button" className="mp-btn polos mt-3 w-full" onClick={() => setBacaan(materi)}>{t('Baca ringkasannya dulu')}</button>}
            </Bagian>

            <div className="grid content-start gap-4 sm:gap-5">
              <Bagian judul={t('Pilih tokohmu')}>
                <Pilihan label={t('Putra atau putri')} nilai={!!atur.putri} daftar={[[false, t('Putra')], [true, t('Putri')]]} onPilih={v => setAtur({ putri: v })}/>
                <div className="mt-3 grid grid-cols-4 gap-2" role="radiogroup" aria-label={t('Pilih tokohmu')}>
                  {KEKELUARGAAN.map(k => (
                    <button key={k.kode} type="button" role="radio" aria-checked={atur.kode === k.kode} data-tokoh={k.kode} aria-label={k.lengkap} className="mp-pilih !flex-col !gap-1 !px-1 !py-2" onClick={() => setAtur({ kode: k.kode })}>
                      <Tokoh3d rupa={{ kode: k.kode, putri: atur.putri }} size={74}/><span className="w-full truncate text-center text-xs font-bold">{k.nama}</span>
                    </button>
                  ))}
                </div>
              </Bagian>
              <Bagian judul={t('Atur permainannya')}>
                <div className="grid gap-4">
                  <Pilihan label={t('Main lawan')} nilai={!!atur.teman} daftar={[[false, t('Komputer')], [true, t('Teman di HP ini')]]} onPilih={v => setAtur({ teman: v })}/>
                  <Pilihan label={t('Jumlah lawan')} nilai={atur.lawan} daftar={[1, 2, 3].map(n => [n, String(n)])} onPilih={v => setAtur({ lawan: v })}/>
                  <Pilihan label={t('Lama main')} nilai={atur.ronde} daftar={[['singkat', t('{n} putaran', { n: 8 })], ['sedang', t('{n} putaran', { n: 12 })], ['panjang', t('{n} putaran', { n: 18 })]]} onPilih={v => setAtur({ ronde: v })}/>
                </div>
              </Bagian>
            </div>
          </div>

          <button type="button" className="mp-btn hijau w-full !py-4 !text-xl" disabled={!!proses} data-mulai onClick={() => mulaiMain()}>{t('Mulai main')}</button>
          <section className="mp-kartu flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-6">
            <Merek nama="wajah" className="mp-duktur h-16 w-16"/>
            <div className="min-w-0 flex-1 basis-56"><h2 className="mp-h text-[22px]">{t('Baru pertama main?')}</h2><p className="mt-0.5 text-[15px] leading-snug">{t('Duktur Talqeeh menjelaskan aturannya di {n} halaman pendek bergambar.', { n: JUMLAH_ATURAN })}</p></div>
            <button type="button" className="mp-btn max-sm:w-full" data-buka-aturan onClick={() => setAturan({})}>{t('Pelajari aturannya')}</button>
          </section>
          <p className="text-center text-[15px]"><a href="#/battle/duel" className="inline-block py-2 font-bold underline">{t('Main mode duel yang lama')}</a></p>
        </div>
      )}

      {main && <Permainan key={main.s.materi + main.s.ronde} awal={main.s} materi={main.materi} ingatAwal={ingatSemua[main.materi.id] || {}} atur={atur} setAtur={setAtur}
        onKeluar={() => { setMain(null); setIngatSemua(baca(KUNCI.ingat, {})); setSimpanan(M.bacaSimpanan(baca(KUNCI.main, null))); }}
        onSelesai={(s, ingat) => { bunyi('menang', atur.bisu); setHasil({ s, materi: main.materi, ingat }); setIngatSemua(baca(KUNCI.ingat, {})); setMain(null); window.scrollTo(0, 0); }}/>}
      {aturan && createPortal(<div className="mp relative z-[105]"><Lembar label={t('Aturan main')} onTutup={() => setAturan(null)}><Aturan peta={peta} akhir={aturan.materi ? t('Mulai main') : t('Sudah paham')} onSelesai={tutupAturan}/></Lembar></div>, document.body)}
      {bacaan && createPortal(<div className="mp relative z-[105]"><Lembar label={bacaan.judul} onTutup={() => setBacaan(null)}>
        <h2 className="mp-h text-[22px] leading-tight">{bacaan.judul}</h2>
        {bacaan.ringkas.map((r, i) => <div key={i} className="mt-4 text-[15px] leading-relaxed"><h3 className="text-base font-extrabold">{r.heading}</h3>{r.arabic && <Teks>{r.arabic}</Teks>}<p className="mt-1"><Teks>{r.body}</Teks></p></div>)}
        {bacaan.istilah.length > 0 && <><h3 className="mt-5 mp-h text-xl">{t('Istilah penting')}</h3><dl className="mt-1 divide-y divide-[#12384a]/15">{bacaan.istilah.map((x, i) => <div key={i} className="py-2.5 text-[15px] leading-relaxed"><dt className="font-bold"><Teks>{x.term}</Teks></dt><dd><Teks>{x.def}</Teks></dd></div>)}</dl></>}
        <button type="button" className="mp-btn hijau mt-5 w-full" onClick={() => setBacaan(null)}>{t('Sudah baca')}</button>
      </Lembar></div>, document.body)}
      {proses && createPortal(<div className="mp relative z-[105]"><Lembar label={t('Materimu sedang dibaca')}>
        <div className="flex items-center gap-4"><Merek nama="wajah" className="mp-duktur h-20 w-20"/><div className="min-w-0"><h2 className="mp-h text-[22px] leading-tight">{t('Materimu sedang dibaca')}</h2><p className="mt-1 truncate text-[15px]" style={{ color: '#46606f' }}>{proses.judul}</p></div></div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#dceef5]"><div className="h-full w-1/3 rounded-full" style={{ background: '#17805a', animation: 'mp-jalan 1.6s ease-in-out infinite' }}/></div>
        <p role="status" className="mt-3 text-[15px] leading-relaxed">{proses.pesan} {t('Jangan tutup halaman ini dulu, ya.')}</p>
      </Lembar></div>, document.body)}
    </div></div>
  );
};

Object.assign(window, { MonopoliPage });
export default MonopoliPage;
