/* Talqeeh Boardgame (halaman /battle), dulu Arena Imtihan. Aturannya di src/monopoli.js, gambarnya di src/monopoli-art.jsx.
   Soalnya dari paket bawaan (gratis, tanpa masuk) atau dari muqarrar yang diunggah sendiri (member Library ke atas, memakai
   token AI). Muqarrar yang sudah jadi soal disimpan di perangkat, jadi main lagi tidak menyusun soal ulang.
   Mode duel yang lama tetap ada di /battle/duel (battle-page.jsx). */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { t, uiLang } from '../i18n.js';
import * as M from '../monopoli.js';
import { PRESETS } from '../arena-paket.js';
import { bacaBerkas, generateAiQuiz } from '../arena-materi.js';
import { Papan, Tokoh3d, Wajah, LambangKeluarga, namaKarakter, GayaMonopoli, IkonPetak, Merek } from '../monopoli-art.jsx';
import { Aturan, PilihMap, KartuTiba, Konfeti, TentangPohon, JUMLAH_ATURAN, siapkanKartu, sampul, WARNA_TINGKAT, TINGKAT as namaTingkat } from '../monopoli-layar.jsx';
import { PanelPemain, Pelat, Bulat, TombolZoom, Lempar, PilihTempat, namaLantai, LembarRumah, LembarIlmu, LembarPeringkat, LembarTokoh, LembarMenu } from '../monopoli-hud.jsx';
import { PilihKarakter, PilihBarang, BEKAL } from '../monopoli-karakter.jsx';
import { Semarak, ucapanBot, diumumkan, suaraSemarak } from '../monopoli-semarak.jsx';
import { putarMusik, hentiMusik, redupMusik } from '../monopoli-pemutar.js';
import { PilihBekal, isiTalkhis } from '../monopoli-bekal.jsx';
import { le, rupiah } from '../monopoli-uang.js';
import { petaAda, petakPeta, namaKawasan } from '../monopoli-peta.js';
import { potong } from '../monopoli-lembar.js';
import { petaTim } from '../kompetisi-art.jsx';
import { KEKELUARGAAN } from '../kompetisi-config.js';
import { namaPelajar } from '../syahadah.js';
import { predikat as hitungPredikat, kodeSyahadah, gambarSyahadahPapan, siapkanGambar } from '../syahadah-boardgame.js';

/* ── Simpanan di perangkat (didaftarkan sebagai data akun di src/auth.jsx) ── */
const KUNCI = { materi: 'talqeeh_monopoli_materi', ingat: 'talqeeh_monopoli_ingat', main: 'talqeeh_monopoli_main', atur: 'talqeeh_monopoli_atur', tokoh: 'talqeeh_monopoli_tokoh' };
const MATERI_MAKS = 6;
const baca = (k, cadangan) => { try { return JSON.parse(localStorage.getItem(k)) ?? cadangan; } catch { return cadangan; } };
const tulis = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const BAWAAN = PRESETS.map(M.materiPaket);

/* ── Bunyi pendek 8-bit ── */
let ac = null;
const NADA = { benar: [523, 659, 784], salah: [220, 175], langkah: [440], dadu: [310, 250, 340, 270, 225, 300, 210], hadiah: [784, 988, 1175], beli: [392, 523], menang: [523, 659, 784, 1047], giliran: [587, 698], markaz: [523, 659, 784, 1047, 1319], rebut: [330, 440, 554, 740], awas: [880, 660, 880, 660], lagi: [659, 880, 1175], koin: [988, 1319], bayar: [392, 294] };
const bunyi = (nama, bisu) => {
  if (bisu) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    NADA[nama].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), mulai = ac.currentTime + i * 0.09;
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(['langkah', 'dadu'].includes(nama) ? 0.022 : 0.045, mulai); g.gain.exponentialRampToValueAtTime(0.0001, mulai + 0.13);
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
// `untuk`: apa yang didapat kalau jawabannya benar.
const LembarSoal = ({ soal, pemain, tingkat, untuk, onBantuan, onJawab, onSelesai }) => {
  const [pilih, setPilih] = useState(null);
  const [buang, setBuang] = useState([]);
  const [petunjuk, setPetunjuk] = useState(false);
  const sudah = pilih != null, benar = pilih === soal.answer;
  const bagian = soal.options.map(pisahArti), adaArti = bagian.every(x => x[1]);
  return (
    <div data-soal>
      <p className="text-sm font-bold" style={{ color: '#46606f' }}>{TINGKAT[tingkat - 1]}. {untuk}</p>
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
          <button type="button" autoFocus className="mp-btn hijau mt-4 w-full" data-jalan onClick={() => onSelesai(benar)}>{t('Lanjut')}</button>
        </div>
      )}
    </div>
  );
};

/* ── Panel bawah ── */
// Judul, isi, dan tombol untuk petak yang baru disinggahi. `manusia`: yang jalan bukan komputer.
const ceritaTiba = (s, kartuIlmu, manusia) => {
  const x = s.tiba, p = s.pemain[s.giliran], nama = x.petak != null && t(petakPeta(s.peta)[x.petak].nama), salah = x.sebab === 'salah', pemilik = x.pemilik != null && s.pemain[x.pemilik].nama;
  const tempat = (i) => t(petakPeta(s.peta)[i].nama);
  const kurang = x.sebab === 'uang' && t('Uangnya belum cukup.');
  const tutup = x.tutup?.length > 0 && <span className="block">{t('Uang tidak cukup, jadi {n} rumah belajar ditutup.', { n: x.tutup.length })}</span>;
  const keluar = x.bangkrut && <b className="block">{t('{nama} kehabisan uang dan keluar dari permainan.', { nama: p.nama })}</b>;
  const harga = (n, lunas) => <b className="mp-harga block w-fit" data-lunas={lunas || undefined}>{le(n)} LE</b>;
  return {
    antre: () => [t("Masih antre di Syu'un"), x.benar === false ? t('Jawabannya belum benar. Coba lagi giliran depan.') : t('Dadunya belum kembar. Coba lagi giliran depan.')],
    mulai: () => [t('Mulai'), x.selesai ? t('{tempat} sekarang {l}.', { tempat: tempat(x.kena), l: namaLantai(s.milik[x.kena].lantai) }) : x.pilih ? t('Pilih rumah yang mau ditambah satu lantai.') : x.tanya ? t('Pas di garis awal! Jawab benar, lalu tambah satu lantai di rumahmu yang mana saja.') : salah ? t('Belum tepat, jadi lantainya belum bisa ditambah.') : t('Rebahan sebentar di garis awal.')],
    tramco: () => [t('Mahattah'), x.pilih ? t('Tramco siap berangkat. Mau turun di mana? Ongkosnya {n} LE.', { n: le(x.harga) }) : x.tanya ? t('Jawab benar, tramco mengantarmu ke petak mana saja. Ongkosnya {n} LE.', { n: le(x.harga) }) : salah ? t('Belum tepat, tramconya keburu jalan.') : t('Uang receh buat ongkosnya tidak ada.')],
    daurah: () => [t('Daurah'), x.selesai ? t('Daurahnya di {tempat}. Yang numpang di sana sekarang bayar {n} LE.', { tempat: tempat(x.kena), n: le(M.biayaMampir(s, x.kena)) }) : x.pilih ? t('Adakan daurah di salah satu rumahmu. Biaya mampirnya jadi {n} kali lipat.', { n: x.kali }) : x.tanya ? t('Jawab benar, lalu adakan daurah di rumahmu. Biaya mampirnya jadi {n} kali lipat.', { n: x.kali }) : salah ? t('Belum tepat, daurahnya batal.') : t('Belum ada rumah belajar untuk tempat daurahnya.')],
    kosong: () => (x.selesai ? [nama, t('Mabruk, rumah belajarmu dibuka! Yang numpang belajar patungan {n} LE.', { n: le(M.biayaMampir(s, x.petak)) })]
      : [nama, salah ? t('Belum tepat, jadi flatnya belum bisa disewa.') : <>{t('Masih kosong! Pilih tinggi rumahnya, lalu jawab soalnya.')} {kurang}</>]),
    punyaku: () => (x.selesai ? [nama, t('Sekarang {l}. Yang numpang belajar patungan {n} LE.', { l: namaLantai(x.jadi), n: le(M.biayaMampir(s, x.petak)) })]
      : [nama, x.sebab === 'penuh' ? t('Markazmu sudah berdiri di sini. Aman, tidak bisa diambil alih.') : salah ? t('Belum tepat, jadi lantainya belum bisa ditambah.') : <>{x.pilihan?.[0]?.lantai === M.MARKAZ ? t('Rumahmu sudah 3 lantai. Jadikan markaz supaya tidak bisa diambil alih?') : t('Rumah belajar sendiri. Mau ditambah lantainya?')} {kurang}</>]),
    mampir: () => [nama, x.selesai ? t(p.jenis === 'aku' ? 'Rumah ini sekarang punyamu. Yang numpang belajar patungan {n} LE.' : 'Rumah ini sekarang punya {nama}. Yang numpang belajar patungan {n} LE.', { nama: p.nama, n: le(M.biayaMampir(s, x.petak)) })
      : !x.lunas ? <>{t('Numpang belajar di rumah {nama}.', { nama: pemilik })}{harga(x.harga)}{manusia && <span className="block">{x.tanya && s.milik[x.petak].lantai < M.MARKAZ ? t('Jawab benar: bayar separuh, dan rumahnya boleh diambil alih.') : t('Jawab benar: bayar separuh.')}</span>}</>
      : <>{x.karneh ? t('Tunjukkan karneh Azhar, numpang di rumah {nama} gratis.', { nama: pemilik }) : x.padam ? t('Rumah {nama} lagi mati listrik, jadi numpangnya gratis.', { nama: pemilik }) : <>{t('Patungan ke {nama}.', { nama: pemilik })}{x.benar ? ` ${t('Jawabannya benar, cukup separuh.')}` : ''}{harga(x.dibayar, true)}</>}{tutup}{x.talang && <span className="block">{t('Uangnya habis, jadi ditalangi kekeluargaan.')}</span>}{keluar}
        {manusia && x.tanya && <span className="block">{t('Jawab benar kalau mau mengambil alih rumahnya.')}</span>}{manusia && x.rebut && <span className="block">{x.rebut.boleh ? t('Mau diambil alih? Pemiliknya dibayar dua kali nilainya.') : t('Ambil alih butuh {n} LE.', { n: le(x.rebut.harga) })}</span>}</>],
    kartu: () => [t('Talaqqi'), <>{kartuIlmu && manusia && x.tanya ? <span className="mb-1.5 block max-h-[30dvh] overflow-y-auto rounded-lg p-2.5" style={{ background: '#dff2ff', color: '#12384a' }}><b className="block"><Teks>{kartuIlmu.judul}</Teks></b>{kartuIlmu.arab && <Teks>{kartuIlmu.arab}</Teks>}<Teks>{kartuIlmu.isi}</Teks></span> : null}<b>{t('Dapat uang saku {n} LE.', { n: le(x.uang) })}</b> {x.tanya ? t('Jawab benar, dapat satu bekal.') : x.benar === false ? t('Belum tepat, bekalnya lain kali.') : ''}</>],
    kejutan: () => { const k = M.KEJUTAN[x.nomor]; return [t('Kejutan'), <>{t(k.teks)} <b>{k.aksi ? (x.ditolak ? t('{nama} menunjukkan surat izin, jadi tidak kena.', { nama: s.pemain[s.milik[x.kena].p].nama }) : x.selesai ? (x.aksi === 'padam' ? t('{tempat} mati listrik.', { tempat: tempat(x.kena) }) : t('{tempat} berkurang satu lantai.', { tempat: tempat(x.kena) })) : x.sebab ? t('Belum ada rumah lawan yang bisa dipilih.') : '') : k.karneh ? t('Dapat 1 karneh.') : k.bantuan ? t('Dapat 1 bantuan.') : k.uang > 0 ? t('Dapat {n} LE.', { n: le(k.uang) }) : t('Bayar {n} LE.', { n: le(-k.uang) })}</b>{tutup}{keluar}</>]; },
    kitab: () => (x.selesai ? [t('Maktabah'), t('Diktat sudah di tangan. Bantuan bertambah 1.')] : [t('Maktabah'), <>{t('Fotokopi diktat dulu? Dapat 1 bantuan "buang 2 pilihan".')} {kurang}</>, t('Fotokopi, {n} LE', { n: le(x.harga) })]),
    syuun: () => [t("Syu'un"), <>{x.ngebut && <b className="block">{t('Kembar tiga kali berturut-turut, disuruh antre dulu.')}</b>}{t('Ngurus berkas, kata petugasnya: «bukroh!» Keluarnya dengan jawaban benar atau dadu kembar.')}</>],
  }[x.jenis]();
};
// Yang didapat kalau jawabannya benar, ditulis di atas soalnya.
const untukApa = (s, lantai) => {
  const x = s.tiba; if (s.fase === 'lempar') return t("Benar = keluar dari Syu'un dan boleh melempar.");
  if (lantai) return x.jenis === 'kosong' ? t('Benar = sewa {l} di {tempat}.', { l: namaLantai(lantai), tempat: t(petakPeta(s.peta)[x.petak].nama) }) : t('Benar = {tempat} jadi {l}.', { l: namaLantai(lantai), tempat: t(petakPeta(s.peta)[x.petak].nama) });
  return { mampir: x.lunas ? t('Benar = boleh mengambil alih.') : t('Benar = cukup bayar separuh.'), kartu: t('Benar = dapat satu bekal.'), tramco: t('Benar = naik tramco.'), daurah: t('Benar = daurah di rumahmu.'), mulai: t('Benar = tambah satu lantai.') }[x.jenis];
};
const Kabar = ({ p, judul, children, tengah, aksi }) => (
  <>
    <div className="flex items-start gap-3" aria-live="polite">
      <span className="mp-wajah mp-wajah-besar"><Wajah p={p}/></span>
      <div className="min-w-0 flex-1"><h2 className="mp-h text-lg leading-tight">{judul}</h2><div className="mt-0.5 text-sm leading-snug">{children}</div></div>
    </div>
    {tengah}{aksi && <div className="mt-2.5 flex gap-2">{aksi}</div>}
  </>
);

/* ── Permainan ── */
const Permainan = ({ awal, materi, ingatAwal, atur, setAtur, onKeluar, onSelesai }) => {
  const [s, setS] = useState(awal);
  const [posisi, setPosisi] = useState(() => awal.pemain.map(p => p.pos));
  const [soal, setSoal] = useState(null);
  const [lihat, setLihat] = useState(null);
  const lebar = window.innerWidth >= 760, [seluruh, setSeluruh] = useState(lebar);
  const [guling, setGuling] = useState(null);   // dadu yang sedang berguling di papan
  const [ruang, setRuang] = useState({ atas: 140, bawah: 160 });
  const ingat = useRef(ingatAwal), atas = useRef(null), bawah = useRef(null);
  const p = s.pemain[s.giliran], manusia = p.jenis !== 'bot', jalan = !!guling || posisi[s.giliran] !== p.pos;
  const kunciGiliran = `${s.ronde}-${s.giliran}-${s.ekstra || 0}`;
  const [pesta, setPesta] = useState([]), [ucap, setUcap] = useState(null), [incar, setIncar] = useState(-1);   // antrean pengumuman, ucapan bot, dan petak yang sedang dipilih
  // Semua perubahan permainan lewat sini, supaya kejadian besarnya ikut diumumkan.
  const maju = (b) => { if (b === s) return; const k = M.kejadian(s, b).filter(diumumkan), u = ucapanBot(s, b); if (k.length) setPesta(a => [...a, ...k]); if (u) setUcap(u); if (b.dadu && b.dadu !== s.dadu && s.fase === 'lempar') { setGuling(b.dadu); bunyi('dadu', atur.bisu); } if (b.tiba?.hadiah && !s.tiba?.hadiah) setTimeout(() => bunyi('hadiah', atur.bisu), 350); setS(b); };
  const umum = !jalan && pesta[0];
  const daftar = useMemo(() => M.daftarKartu(materi), [materi]);
  const cepat = atur.cepat ? 0.35 : 1, bisu = atur.bisu, N = M.PETAK.length, petak = petakPeta(s.peta);
  const [tokoh, setTokoh] = useState(null), kendali = useRef(null);   // tokoh yang sedang dilihat infonya, dan zoom papannya
  const lihatTokoh = (n) => (n === 'duktur' ? setBuka('aturan') : setTokoh(n));
  const [buka, setBuka] = useState(null), tutup = () => setBuka(null);   // lembar menu: menu, rumah, ilmu, peringkat, aturan, pohon

  // Tersimpan tiap langkah, jadi permainan bisa dilanjutkan kapan saja.
  useEffect(() => { tulis(KUNCI.main, s.fase === 'selesai' ? null : s); if (s.fase === 'selesai') onSelesai(s, ingat.current); }, [s]);
  useEffect(siapkanKartu, []);
  useEffect(() => {
    const kunci = [document.documentElement, document.body], lama = kunci.map(x => x.style.overflow); kunci.forEach(x => { x.style.overflow = 'hidden'; });
    // Kamera hanya memakai ruang di antara papan acara dan panel bawah; stiker dan kartu lawan ada di pinggir.
    const ro = new ResizeObserver(() => { if (bawah.current) setRuang({ atas: atas.current.offsetHeight, bawah: bawah.current.offsetHeight }); });
    ro.observe(bawah.current); ro.observe(atas.current);
    return () => { kunci.forEach((x, i) => { x.style.overflow = lama[i]; }); ro.disconnect(); };
  }, []);

  useEffect(() => { if (!umum) return; bunyi(suaraSemarak(umum), bisu); if (!bisu) { try { navigator.vibrate?.(umum.jenis === 'menang' ? [60, 40, 120] : 45); } catch {} } }, [umum]);
  // Musik latar: satu lagu per map, lebih cepat di Musim Imtihan.
  const musim = M.musimImtihan(s); useEffect(() => { if (atur.musik) putarMusik(petaAda(s.peta), musim); else hentiMusik(); }, [atur.musik, s.peta, musim]);
  useEffect(() => hentiMusik, []); useEffect(() => redupMusik(!!umum), [!!umum]);
  useEffect(() => { if (!ucap || jalan) return; const id = setTimeout(() => setUcap(null), 2400); return () => clearTimeout(id); }, [ucap, jalan]);
  useEffect(() => { if (!guling) return; const id = setTimeout(() => setGuling(null), manusia || !atur.cepat ? 1350 : 1050); return () => clearTimeout(id); }, [guling]);
  // Pion berjalan petak demi petak sesudah dadunya berhenti; kalau naik tramco, jalannya lebih cepat.
  useEffect(() => {
    if (!jalan || guling) return;
    const id = setTimeout(() => { bunyi('langkah', bisu); setPosisi(a => a.map((x, i) => (i === s.giliran ? (x + 1) % N : x))); }, s.jalan?.cepat ? 95 : manusia ? 230 : 230 * Math.max(cepat, 0.5));
    return () => clearTimeout(id);
  }, [posisi, s, guling, bisu, cepat]);

  // Giliran lawan komputer.
  useEffect(() => {
    if (manusia || jalan || umum || s.fase === 'selesai') return;
    const id = setTimeout(() => { const b = M.langkahBot(s, Math.random); if (Object.values(b.milik).some((m, i) => m !== Object.values(s.milik)[i]) && b.fase === 'tiba') bunyi('beli', bisu); maju(b); }, (s.fase === 'lempar' ? 800 : s.tiba.selesai || !(s.tiba.tanya || s.tiba.pilih) ? 1500 : 1050) * cepat);
    return () => clearTimeout(id);
  }, [s, jalan, umum, cepat, bisu]);
  useEffect(() => { if (s.fase === 'tiba' && !jalan) { const x = s.tiba; if (x.dibayar) bunyi('bayar', bisu); else if (x.uang > 0 && x.benar == null) bunyi('koin', bisu); setIncar(x.pilih ? Math.max(M.botPilih(s), x.pilih.petak[0]) : -1); } }, [s, jalan]);
  useEffect(() => { if (manusia && s.fase === 'lempar') bunyi('giliran', bisu); }, [kunciGiliran]);

  const bukaSoal = (lantai) => { const tingkat = M.tingkatSoal(s, lantai), i = M.pilihSoal(materi.soal, ingat.current, tingkat); setSoal({ i, tingkat, lantai, untuk: untukApa(s, lantai), q: M.acakPilihan(materi.soal[i]) }); };
  const catat = (benar) => {
    bunyi(benar ? 'benar' : 'salah', bisu);
    const lama = ingat.current[soal.i], baru = M.catatSoal(ingat.current, soal.i, benar);
    // Jawaban teman yang ikut main di HP ini tidak mengubah penguasaan pemilik akun, hanya mencegah soalnya langsung terulang.
    if (s.giliran) baru[soal.i] = { ...baru[soal.i], k: lama?.k ?? 1 };
    ingat.current = baru;
    tulis(KUNCI.ingat, { ...baca(KUNCI.ingat, {}), [materi.id]: baru });
  };
  const selesaiSoal = (benar) => {
    const lanjut = M.jawab(s, benar, soal.lantai); if (benar && lanjut.tiba?.selesai) bunyi('beli', bisu);
    maju(benar || s.giliran ? lanjut : { ...lanjut, salah: [...new Set([...(s.salah || []), soal.i])] });
    setSoal(null);
  };

  const memilih = manusia && s.fase === 'lempar' && !jalan, tuju = {}, dapat = s.dadu && jalan && !s.jalan?.tramco ? s.dadu[0] + s.dadu[1] : 0, tujuan = jalan && !guling ? p.pos : -1;
  // Di papan ditulis dadu berapa untuk sampai ke tiap petak.
  if (memilih) for (let n = 2; n <= 12; n++) tuju[(p.pos + n) % N] = String(n); else if (tujuan >= 0) tuju[tujuan] = '';
  // Memilih tempat: tujuan tramco, tempat daurah, atau rumah lawan yang kena kartu.
  const bidik = manusia && s.fase === 'tiba' && !jalan && !s.tiba.selesai && s.tiba.pilih, diincar = bidik && bidik.petak.includes(incar) ? incar : -1;
  if (bidik) for (const i of bidik.petak) tuju[i] = bidik.aksi === 'tramco' || !s.milik[i] ? '' : le(M.biayaMampir(s, i));
  const tanda = {};
  if (s.daurah && s.milik[s.daurah.petak]) tanda[s.daurah.petak] = { teks: `${s.daurah.kali}x`, latar: '#ffd23e' };
  for (const i of Object.keys(s.milik)) if (M.padam(s, i)) tanda[i] = { teks: t('Gratis'), latar: '#d3f7e0' };
  const awas = M.ancaman(s); for (const x of awas) tanda[x.petak] = { teks: '!', latar: '#e8402c', huruf: '#ffffff', awas: true };
  for (const i of Object.keys(tanda)) if (tuju[i]) tanda[i].naik = true;   // label langkah atau biaya sudah ada di bawahnya
  const fokus = [diincar >= 0 ? diincar : posisi[s.giliran]]; if (memilih || guling) fokus.push((posisi[s.giliran] + 7) % N); else if (tujuan >= 0) fokus.push(tujuan);
  const [judul, cerita, labelAmbil] = s.fase === 'tiba' ? ceritaTiba(s, daftar.length ? daftar[(s.tiba.nomor || 0) % daftar.length] : null, manusia) : [];
  const beli = (b) => { bunyi('beli', bisu); maju(b); }, x = s.tiba, utang = x?.jenis === 'mampir' && !x.lunas, bisaPilih = s.fase === 'tiba' && (x.boleh || !!x.tanya || !!bidik || (!x.selesai && !!x.rebut?.boleh));
  const hadiah = (x?.hadiah || (memilih && s.hadiahBaru)) && <span className="mp-hadiah" data-hadiah={x?.hadiah || s.hadiahBaru}><IkonPetak nama={BEKAL[x?.hadiah || s.hadiahBaru][0]} className="h-8 w-8"/>{t('Dapat bekal: {nama}', { nama: BEKAL[x?.hadiah || s.hadiahBaru][1]() })}</span>;
  const naikPanel = memilih || lebar ? 0 : ruang.bawah;
  // Di laptop papannya sebesar mungkin; hanya kalau pionnya di pojok bawah, papannya naik supaya tidak tertutup panel.
  const pojok = [21, 22, 23, 0, 1, 2, 3].includes(posisi[s.giliran]);
  const sisa = lebar && seluruh ? { atas: 30, bawah: !pojok ? 176 : memilih ? 208 : ruang.bawah, kiri: 60, kanan: 60 } : { atas: ruang.atas + (lebar ? 0 : 8), bawah: ruang.bawah + (memilih || lebar ? 0 : 62) };

  return createPortal(
    <div className="mp fixed inset-0 z-[105] select-none overflow-hidden" data-monopoli-main data-peta-main={petaAda(s.peta)} style={{ touchAction: 'manipulation' }}>
      <Papan s={s} posisi={posisi} tuju={tuju} pilih={bidik ? diincar : tujuan} tanda={tanda} fokus={fokus} seluruh={seluruh} sisa={sisa} onPetak={i => (bidik && bidik.petak.includes(i) ? setIncar(i) : setLihat(i))} onTokoh={lihatTokoh} kendali={kendali}/>
      {s.fase === 'tiba' && !jalan && ['kartu', 'kejutan'].includes(s.tiba.jenis) && !s.tiba.selesai && s.tiba.benar == null && <KartuTiba key={kunciGiliran} tiba={s.tiba} ruang={ruang}/>}

      <header ref={atas} className="mp-atas">
        <Pelat s={s} onBuka={() => setBuka('pohon')}/>
        <div className="mp-sisi kiri">
          <Bulat data-seluruh aria-pressed={seluruh} aria-label={seluruh ? t('Dekati') : t('Lihat seluruh papan')} onClick={() => setSeluruh(!seluruh)}><IkonPetak nama="peta" className="h-8 w-8"/></Bulat>
          <TombolZoom onZum={k => kendali.current?.zum(k)}/>
        </div>
        <div className="mp-sisi kanan">
          <Bulat data-menu aria-label={t('Menu')} onClick={() => setBuka('menu')}><span className="garis" aria-hidden="true"><i/><i/><i/></span></Bulat>
          {s.pemain.some(x => x.jenis === 'bot') && <Bulat data-cepat aria-pressed={!!atur.cepat} aria-label={t('Percepat giliran lawan')} onClick={() => setAtur({ cepat: !atur.cepat })}>{atur.cepat ? '2x' : '1x'}</Bulat>}
          <Bulat data-musik aria-pressed={!!atur.musik} aria-label={t('Musik latar')} onClick={() => setAtur({ musik: !atur.musik })}><IkonPetak nama="musik" className="h-8 w-8" style={atur.musik ? undefined : { filter: 'grayscale(1) brightness(1.7)' }}/></Bulat>
        </div>
      </header>
      <PanelPemain s={s} awas={awas} ucap={!jalan && ucap} naik={naikPanel} onTokoh={setTokoh}/>
      {!!dapat && !guling && !umum && <div className="mp-angka-dadu" data-dadu={s.dadu.join('+')} style={{ top: ruang.atas + 26 }} role="status"><b>{dapat}</b>{s.dadu[0] === s.dadu[1] && <span>{s.lagi ? t('Kembar, main lagi!') : t('Kembar!')}</span>}</div>}

      <section ref={bawah} className="mp-bawah" data-panel data-memilih={memilih || undefined}>
        {memilih ? (
          <>{hadiah && <div className="flex justify-center pb-1">{hadiah}</div>}<Lempar key={kunciGiliran} s={s} onLempar={(u, pihak) => maju(M.lempar(s, u, pihak))} onSoal={() => bukaSoal()}/></>
        ) : jalan ? <Kabar p={p} judul={guling ? t('{nama} melempar dadu', { nama: p.nama }) : s.jalan?.tramco ? t('Tramco berangkat!') : s.tiba?.ngebut ? t("Disuruh antre ke Syu'un!") : t('{nama} maju {n} petak', { nama: p.nama, n: s.jalan?.langkah || 0 })}>{guling ? t('Dapat berapa, ya?') : s.jalan?.tramco ? t('{nama} turun di {tempat}.', { nama: p.nama, tempat: t(petak[p.pos].nama) }) : t('Menuju {tempat}.', { tempat: t(petak[p.pos].nama) })}{s.jalan?.lewatMulai && !guling && <> <b>{t('Lewat Mulai, kiriman dari rumah masuk {n} LE.', { n: le(M.kiriman(s, s.giliran)) })}</b></>}</Kabar>
          : s.fase === 'tiba' ? (
            <Kabar p={p} judul={judul} tengah={<>{bidik && <PilihTempat s={s} bidik={bidik} incar={diincar} petak={petak} onIncar={setIncar}/>}
              {manusia && x.tanya?.pilihan && <div className="mt-2.5 flex gap-2" data-pilih-lantai>{x.pilihan.map((q, i) => <button key={q.lantai} type="button" className="mp-tingkat" data-ambil={i === x.pilihan.filter(a => a.harga <= p.uang).length - 1 ? '' : undefined} data-bangun={q.lantai} disabled={q.harga > p.uang} style={{ background: WARNA_TINGKAT[q.tingkat - 1] }} onClick={() => bukaSoal(q.lantai)}><IkonPetak nama={q.lantai === M.MARKAZ ? 'markaz' : 'rumah'} className="h-10 w-10" style={{ transform: `scale(${0.72 + Math.min(q.lantai, 3) * 0.12})` }}/><b>{namaLantai(q.lantai)}</b><span className="harga">{le(q.harga)} LE</span><span>{t('soal {x}', { x: TINGKAT[q.tingkat - 1].toLowerCase() })}</span></button>)}</div>}</>} aksi={manusia && <>
              {x.tanya?.tingkat && <button type="button" className="mp-btn hijau flex-1" data-tanya onClick={() => bukaSoal()}>{t('Jawab soal')}</button>}
              {utang && p.karneh > 0 && <button type="button" className="mp-btn rapat" data-karneh onClick={() => beli(M.bayarSaja(s, true))}><IkonPetak nama="karneh" className="h-7 w-7"/>{t('Karneh')}</button>}
              {utang && <button type="button" className="mp-btn polos rapat" data-bayar onClick={() => maju(M.bayarSaja(s))}>{t('Bayar saja')}</button>}
              {x.boleh && <button type="button" className="mp-btn hijau flex-1" data-ambil onClick={() => beli(M.ambil(s))}>{labelAmbil}</button>}
              {!x.selesai && x.rebut?.boleh && <button type="button" className="mp-btn flex-1" data-rebut onClick={() => beli(M.rebut(s))}>{t('Ambil alih, {n} LE', { n: le(x.rebut.harga) })}</button>}
              {bidik && <button type="button" className="mp-btn hijau flex-1" data-bidik disabled={diincar < 0} onClick={() => beli(M.pilihPetak(s, diincar))}>{{ tramco: t('Naik tramco'), daurah: t('Adakan di sini'), padam: t('Matikan listriknya'), bongkar: t('Bongkar lantainya'), bangun: t('Tambah lantai') }[bidik.aksi]}</button>}
              {!utang && <button type="button" className={`mp-btn ${bisaPilih ? 'polos' : 'hijau flex-1'} ${x.tanya?.pilihan ? 'flex-1 rapat' : ''}`} data-lanjut onClick={() => maju(M.lanjut(s))}>{bisaPilih ? t('Lewati') : s.menang ? t('Lihat hasilnya') : s.lagi && !p.keluar && !p.antre ? t('Lempar lagi!') : t('Selesai giliran')}</button>}
            </>}>{cerita}{hadiah}</Kabar>
          ) : <Kabar p={p} judul={p.nama}>{p.antre ? t("Lagi antre di Syu'un.") : t('sedang membidik dadunya…')}</Kabar>}
      </section>
      {umum && <Semarak key={`${umum.jenis}-${umum.siapa}-${umum.petak}-${pesta.length}`} x={umum} s={s} cepat={atur.cepat} onSelesai={() => setPesta(a => (a[0] === umum ? a.slice(1) : a))}/>}
      {soal && <Lembar label={t('Soal')}><LembarSoal key={kunciGiliran} soal={soal.q} pemain={p} tingkat={soal.tingkat} untuk={soal.untuk} onBantuan={() => setS(M.pakaiBantuan(s))} onJawab={catat} onSelesai={selesaiSoal}/></Lembar>}
      {lihat != null && !soal && <Lembar label={t(petak[lihat].nama)} onTutup={() => setLihat(null)}><InfoPetak s={s} i={lihat}/><button type="button" className="mp-btn mt-4 w-full" onClick={() => setLihat(null)}>{t('Tutup')}</button></Lembar>}
      {tokoh != null && !soal && <Lembar label={t('Info {nama}', { nama: s.pemain[tokoh].nama })} onTutup={() => setTokoh(null)}><LembarTokoh s={s} n={tokoh}/><button type="button" className="mp-btn mt-4 w-full" data-tutup onClick={() => setTokoh(null)}>{t('Tutup')}</button></Lembar>}
      {buka === 'aturan' && !soal && <Lembar label={t('Aturan main')} onTutup={tutup}><Aturan peta={petaAda(s.peta)} akhir={t('Lanjut main')} onSelesai={tutup}/></Lembar>}
      {buka && buka !== 'aturan' && !soal && <Lembar label={{ menu: t('Menu'), rumah: t('Rumahku'), ilmu: t('Ilmuku'), peringkat: t('Peringkat'), pohon: t('Pohon Talqeeh') }[buka]} onTutup={tutup}>
        {buka === 'menu' ? <LembarMenu atur={atur} setAtur={setAtur} onBuka={setBuka} onAturan={() => setBuka('aturan')} onKeluar={onKeluar}/> : buka === 'rumah' ? <LembarRumah s={s} siapa={manusia ? s.giliran : 0}/>
          : buka === 'ilmu' ? <LembarIlmu materi={materi} ingat={ingat.current} daftar={daftar} Teks={Teks}/> : buka === 'peringkat' ? <LembarPeringkat s={s}/> : <TentangPohon s={s}/>}
        <button type="button" className="mp-btn mt-4 w-full" data-tutup onClick={tutup}>{t('Tutup')}</button>
      </Lembar>}
    </div>, document.body);
};

const KET = {
  mulai: () => `${t('Tiap lewat sini, kiriman dari rumah masuk {n} LE.', { n: le(M.BONUS_PUTARAN) })} ${t('Berhenti pas di sini sesudah jawab benar, kamu boleh menambah satu lantai di rumahmu yang mana saja.')}`, kartu: () => t('Ikut talaqqi: dapat uang saku {n} LE. Jawab benar, dapat satu bekal.', { n: le(M.HADIAH_KARTU) }),
  kitab: () => t('Fotokopi diktat {n} LE, dapat 1 bantuan.', { n: le(M.PETAK.find(p => p.jenis === 'kitab').harga) }), kejutan: () => t('Kabar khas Masisir. Bisa dapat uang, bisa juga keluar uang.'),
  tramco: () => t('Jawab benar, lalu naik tramco ke petak mana saja. Ongkosnya {n} LE.', { n: le(M.ONGKOS_TRAMCO) }), daurah: () => t('Jawab benar, lalu adakan daurah di salah satu rumahmu. Biaya mampirnya berlipat, makin sering makin ramai, sampai 5 kali.'), syuun: () => t('Antre berkas. Keluar kalau jawab benar atau dadunya kembar, paling lama {n} giliran.', { n: M.ANTRE_MAKS }),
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
          <p className="mt-2 text-[15px] leading-relaxed">{m ? t('Rumah belajar {nama}, {l}. Yang numpang belajar patungan {b} LE.', { nama: s.pemain[m.p].nama, l: namaLantai(m.lantai), b: le(M.biayaMampir(s, i)) }) : t('Sewa flat {n} LE ({rp}). Yang numpang belajar patungan {b} LE.', { n: le(p.harga), rp: rupiah(p.harga), b: le(M.biayaMampir(kosong, i)) })} {m?.lantai === M.MARKAZ ? t('Markaz tidak bisa diambil alih.') : <>{m && m.p !== s.giliran && `${t('Ambil alih {n} LE.', { n: le(M.hargaRebut(s, i)) })} `}{t('Tambah lantai {n} LE. Kuasai tiga tempat di kawasan ini, biayanya jadi dua kali lipat.', { n: le(M.biayaLantai(i)) })}</>}</p>
        </> : <p className="mt-2 text-[15px] leading-relaxed">{KET[p.jenis]()}</p>}
      </div>
    </div>
  );
};

/* ── Hasil akhir ── */
/* Syahadah atas nama pemain. Namanya bisa dibetulkan dulu, dan gambarnya langsung ikut berubah. */
const Syahadah = ({ s, materi, hasil, saat, nama, onNama }) => {
  const kanvas = useRef(null), aku = s.pemain[0], [gambar, setGambar] = useState(null), [bagi, setBagi] = useState(false), bersih = nama.replace(/\s+/g, ' ').trim();
  useEffect(() => { let batal = false; siapkanGambar(namaKarakter(aku)).then(g => !batal && setGambar(g)); try { setBagi(!!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch {} return () => { batal = true; }; }, []);
  useEffect(() => {
    if (!gambar) return;
    const tanggal = new Date(saat).toLocaleDateString(uiLang() === 'en' ? 'en-GB' : uiLang() === 'ms' ? 'ms-MY' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    gambarSyahadahPapan(kanvas.current, { nama: bersih || t('Namamu di sini'), materi: materi.bawaan || !materi.maddah || materi.judul.toLowerCase().includes(materi.maddah.split(' (')[0].toLowerCase()) ? materi.judul : `${materi.judul}, ${materi.maddah.split(' (')[0]}`, hasil, benar: aku.benar, jawab: aku.jawab, urutan: M.peringkat(s).indexOf(0) + 1, pemain: s.pemain.length, tanggal, kode: kodeSyahadah(s.materi, aku.benar, aku.jawab, saat), gambar, t });
  }, [gambar, bersih]);
  const berkas = (kirim) => kanvas.current.toBlob(async (b) => {
    if (kirim) { try { await navigator.share({ files: [new File([b], 'Syahadah-Talqeeh.png', { type: 'image/png' })] }); } catch {} return; }
    const a = document.createElement('a'), u = URL.createObjectURL(b); a.download = 'Syahadah-Talqeeh.png'; a.href = u; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  }, 'image/png');
  return (
    <section className="mp-kartu p-4 sm:p-5" data-syahadah>
      <h2 className="mp-h text-[22px]">{t('Syahadahmu sudah jadi')}</h2>
      <canvas ref={kanvas} width="1600" height="1130" role="img" aria-label={t('Syahadah atas nama {nama}', { nama: bersih || t('Namamu di sini') })} className="mp-syahadah mt-3"/>
      <label className="mt-4 block text-[15px] font-bold" htmlFor="mp-nama-syahadah">{t('Nama di syahadah')}</label>
      <input id="mp-nama-syahadah" type="text" autoComplete="name" maxLength={60} value={nama} placeholder={t('Tulis nama lengkapmu')} onChange={e => onNama(e.target.value)} className="mp-isian mt-1.5"/>
      <div className="mt-3 grid gap-2.5 sm:flex">
        <button type="button" className="mp-btn hijau" data-unduh-syahadah disabled={!gambar || !bersih} onClick={() => berkas(false)}>{t('Unduh syahadah')}</button>
        {bagi && <button type="button" className="mp-btn" disabled={!gambar || !bersih} onClick={() => berkas(true)}>{t('Bagikan')}</button>}
      </div>
    </section>
  );
};
const Hasil = ({ s, materi, ingat, saat, nama, poin, onKarakter, onNama, member, onLagi, onGanti }) => {
  const urut = M.peringkat(s), aku = s.pemain[0], hasil = hitungPredikat(aku.benar, aku.jawab), { persen } = hasil, juara = urut[0] === 0, manusia = s.pemain[urut[0]].jenis !== 'bot';
  const pesan = `${t('Aku baru main Talqeeh Boardgame, benar {b} dari {j} soal.', { b: aku.benar, j: aku.jawab })} ${t('Muraja\'ah buat imtihan sambil keliling Darrasah sampai Hay Sabi\', gratis tanpa daftar:')} https://www.talqeeh.id/#/battle`;
  return (
    <div className="grid gap-5" data-monopoli-hasil>
      {manusia && <Konfeti/>}
      <section className="mp-langit mp-khatam relative overflow-hidden rounded-2xl px-4 pt-7 text-center text-[#ffffff]">
        <div className="mp-sinar" aria-hidden="true"/>
        <h1 className="mp-judul relative text-[clamp(28px,8vw,48px)]">{juara ? t('Kamu juaranya!') : t('{nama} juaranya', { nama: s.pemain[urut[0]].nama })}</h1>
        {s.menang && <p className="relative mt-2 text-[15px] font-semibold">{s.menang.jenis === 'baris' ? t('Menang mendadak: satu sisi papan dikuasai di putaran {n}.', { n: s.ronde }) : t('Menang mendadak: tiga kawasan dikuasai di putaran {n}.', { n: s.ronde })}</p>}
        <div className="relative mx-auto mt-5 flex max-w-[560px] items-end justify-center gap-2">
          {urut.map((i, n) => (
            <div key={i} className="min-w-0 flex-1">
              {!n && <span aria-hidden="true" className="mp-piala mx-auto block" style={potong('kartu', 'menang')}/>}
              <div className="flex justify-center"><Tokoh3d p={s.pemain[i]} size={n ? 88 : 128} dim={s.pemain[i].keluar}/></div>
              <div className="flex flex-col justify-center px-0.5" style={{ height: 104 - n * 14, background: ['#ffc21f', '#8fd3ff', '#ffb37a', '#d9e6ee'][n], color: '#12384a', borderRadius: '14px 14px 0 0', boxShadow: 'inset 0 6px 0 rgba(255,255,255,.5)' }}><b className="mt-2 truncate text-[15px]">{s.pemain[i].nama}</b><span className="whitespace-nowrap text-[13px] sm:text-sm">{le(M.kekayaan(s, i))} LE</span></div>
            </div>
          ))}
        </div>
      </section>
      <section className="mp-kartu p-5">
        <div className="flex items-center gap-3.5"><Merek nama="wajah" className="mp-duktur h-16 w-16"/><div className="min-w-0 flex-1"><p className="font-arabic text-xl font-bold leading-snug" lang="ar" dir="rtl" style={{ color: 'var(--aksen)', textAlign: 'left' }}>{persen >= 65 ? 'أحسنت، بارك الله فيك' : `لا بأس، ${aku.rupa.putri ? 'حاولي' : 'حاول'} مرة أخرى`}</p>
        <h2 className="mp-h text-[22px] leading-tight">{t('Benar {b} dari {j} soal', { b: aku.benar, j: aku.jawab })}</h2></div></div>
        <p className="mt-3 text-[15px] leading-relaxed">{t('{n} dari {m} soal materi ini sudah kamu kuasai.', { n: M.dikuasai(materi.soal, ingat), m: materi.soal.length })} {hasil.nama ? t('Predikatmu {p}.', { p: hasil.nama }) : t('Jawab benar minimal 50% supaya syahadahmu ada predikatnya.')}</p>
        <div className="mt-4 flex items-center gap-3 rounded-xl p-3" style={{ background: 'var(--baik)' }} data-poin-baru={poin}><IkonPetak nama={M.KEAHLIAN[aku.keahlian]?.gambar || 'kitab'} className="h-11 w-11 shrink-0"/><p className="min-w-0 flex-1 text-[15px] leading-snug"><b>{t('+{n} poin ilmu', { n: poin })}</b><span className="block">{t('Pakai buat menaikkan level karaktermu.')}</span></p><button type="button" className="mp-btn kecil" onClick={onKarakter}>{t('Naikkan')}</button></div>
        <div className="mt-4 grid gap-2.5 sm:flex sm:flex-wrap">
          <button type="button" className="mp-btn hijau" onClick={onLagi}>{t('Main lagi')}</button>
          <button type="button" className="mp-btn polos" onClick={onGanti}>{t('Ganti materi')}</button>
          <a className="mp-btn polos" href={`https://wa.me/?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noopener noreferrer" onClick={() => window.logFunnel?.('arena', 'share')}>{t('Ajak teman lewat WhatsApp')}</a>
        </div>
      </section>
      <Syahadah s={s} materi={materi} hasil={hasil} saat={saat} nama={nama} onNama={onNama}/>
      {s.salah?.length > 0 && (
        <section className="mp-kartu p-5">
          <h2 className="mp-h text-[22px]">{t('Pelajari lagi {n} soal ini', { n: s.salah.length })}</h2>
          <ol className="mt-2 divide-y divide-[color:var(--tepi)]">
            {s.salah.map(i => materi.soal[i]).filter(Boolean).map((q, n) => (
              <li key={n} className="py-3.5 text-[15px] leading-relaxed"><b><Teks>{q.question}</Teks></b>{q.questionTranslation && <span className="block" style={{ color: 'var(--redup)' }}>{q.questionTranslation}</span>}
                <p className="mt-1.5 rounded-lg p-2.5 font-semibold" style={{ background: 'var(--baik)' }}><Teks>{q.options[q.answer]}</Teks></p>{q.explanation && <p className="mt-1.5"><Teks>{q.explanation}</Teks></p>}</li>
            ))}
          </ol>
        </section>
      )}
      {!member && (
        <section className="mp-gelap mp-khatam rounded-2xl p-5 text-[#ffffff]">
          <h2 className="mp-h text-[22px]">{t('Mau main pakai muqarrarmu sendiri?')}</h2>
          <p className="mt-1 text-[15px] leading-relaxed">{t('Unggah PDF muqarrarmu, lalu AI menyusun soal imtihan berbahasa Arab dari isinya.')}</p>
          <button type="button" className="mp-btn hijau mt-4 max-sm:w-full" onClick={() => { window.logFunnel?.('arena', 'cta'); window.logFunnel?.('view_join', 'arena'); window.navigate?.('/gabung?plan=imtihan'); }}>{t('Lihat Paket Imtihan')}</button>
        </section>
      )}
    </div>
  );
};

/* ── Halaman awal: susunan dan warnanya sama dengan Talqeeh World (seribu-menara.jsx) ── */
const Bagian = ({ judul, children, ...x }) => <section {...x}><h2 className="mb-3 text-lg font-semibold text-ink">{judul}</h2>{children}</section>;
const Pilihan = ({ label, nilai, daftar, onPilih }) => (
  <div role="group" aria-label={label}><p className="mb-1.5 text-sm text-ink-muted">{label}</p>
    <div className="flex flex-wrap gap-2">{daftar.map(([v, teks]) => <button key={v} type="button" aria-pressed={nilai === v} className="mp-opsi" onClick={() => onPilih(v)}>{teks}</button>)}</div></div>
);

const NAMA_BOT = [['Ahmad', 'Umar', 'Hasan', 'Yusuf'], ['Fatimah', 'Aisyah', 'Zainab', 'Maryam']];
const susunPemain = (atur, namaku, tabungan) => {
  const warna = (kode) => { const { colors } = petaTim(kode, true); return [colors.r, colors.v]; };
  const lain = M.pilihBeda(KEKELUARGAAN.map(k => k.kode).filter(k => k !== atur.kode).sort(() => Math.random() - 0.5).map(kode => ({ kode, warna: warna(kode) })), warna(atur.kode), atur.lawan);
  const aku = namaku.split(' ')[0] || t('Kamu'), bot = NAMA_BOT.map(x => x.filter(n => n.toLowerCase() !== aku.toLowerCase()));
  const ahli = Object.keys(M.KEAHLIAN), punyaku = ahli.includes(atur.keahlian) ? atur.keahlian : M.KEAHLIAN_AWAL, sisa = ahli.filter(k => k !== punyaku), lv = tabungan.lv?.[punyaku] || 1, barang = M.BARANG[atur.barang] ? atur.barang : M.BARANG_AWAL, lainBarang = Object.keys(M.BARANG).filter(k => k !== barang), geser = Math.floor(Math.random() * 5);
  return [{ nama: aku, rupa: { kode: atur.kode, putri: atur.putri }, jenis: 'aku', keahlian: punyaku, lv, barang },
    ...Array.from({ length: atur.lawan }, (_, i) => {
      const putri = !!((i + (atur.putri ? 0 : 1)) % 2);
      return { nama: atur.teman ? t('Teman {n}', { n: i + 1 }) : bot[+putri][i], rupa: { kode: lain[i], putri }, jenis: atur.teman ? 'teman' : 'bot', keahlian: sisa[(i + geser) % 5], lv: Math.min(M.LEVEL_MAKS, Math.max(1, lv + [0, -1, 1][i])), barang: lainBarang[i] };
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
  const [bekal, setBekal] = useState(null);     // layar pilihan materi sebelum main: { awal: null | 'pdf' | 'talqeeh' }
  const [tabungan, setTabungan] = useState(() => ({ poin: 0, lv: {}, ...baca(KUNCI.tokoh, {}) })), simpanTabungan = (x) => { tulis(KUNCI.tokoh, x); setTabungan(x); }, karakter = useRef(null);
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
    setBekal(b => b || { awal: m.id.startsWith('talkhis-') ? 'talqeeh' : 'pdf' });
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
    setGagal({ pesan: ai.error || t('AI belum bisa menyusun soal dari materi ini.'), ulang: { id, judul, teks, kuis, campur } }); setBekal(b => b || { awal: 'pdf' });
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

  // Talkhis dari Bank Talkhis yang sudah terbuka di akunnya dijadikan soal.
  const dariTalkhis = async (x) => {
    if (!wajibMember()) return;
    setGagal(null); setKabar(''); setProses({ judul: x.maddah, pesan: t('Membuka talkhisnya.') });
    try {
      const isi = await isiTalkhis(x.slug);
      if (isi.terkunci) { setProses(null); setGagal({ pesan: t('Talkhis {nama} belum terbuka di akunmu. Buka dulu di Bank Talkhis, lalu balik ke sini.', { nama: x.maddah }), slug: x.slug }); return; }
      await susun({ id: `talkhis-${x.slug}`, judul: x.maddah, teks: isi.teks });
    } catch (err) { setProses(null); setGagal({ pesan: err.message, ulang: null }); }
  };

  // Materi kiriman dari AI Partner, dashboard, dan Metode Belajar (tombol "Uji di Talqeeh Boardgame").
  useEffect(() => {
    let kiriman = null;
    try { kiriman = JSON.parse(sessionStorage.getItem('talqeeh_battle_custom_import') || 'null'); sessionStorage.removeItem('talqeeh_battle_custom_import'); } catch {}
    if (!kiriman?.text || !wajibMember()) return;
    const id = kiriman.setId ? `set-${kiriman.setId}` : `set-${Date.now()}`, judul = kiriman.title || 'Muqarrar';
    if (sendiri.some(m => m.id === id)) { setPilih(id); return; }
    if (window.looksSymbolGarbage?.(kiriman.text.slice(0, 30000))) {
      setGagal({ pesan: t('Materi "{title}" tersimpan dengan teks rusak (huruf Arabnya tidak terbaca dari PDF). Buat ulang materinya dengan mengunggah PDF-nya lagi.', { title: judul }), ulang: null }); setBekal({ awal: 'pdf' });
      return;
    }
    // Soal yang sudah pernah disusun untuk materi ini di mode duel dipakai lagi.
    const lama = kiriman.setId && baca(`talqeeh_arena_quiz:${kiriman.setId}`, null)?.data;
    if (lama?.quiz?.length >= 8) return simpanMateri({ ...M.materiAi({ id, judul, data: lama, tanggal: Date.now() }), campur: !!kiriman.mixed });
    susun({ id, judul, teks: kiriman.text, kuis: kiriman.quiz, campur: !!kiriman.mixed });
  }, []);

  // Tombol Mulai main membuka pilihan materi dulu, lalu aturan (sekali saja), lalu papannya.
  // Pertama kali main, aturannya ditampilkan dulu; setelah itu langsung masuk papan. `paham` 2 = aturan dengan dadu.
  const mulaiMain = (m = materi) => { setBekal(null); setGagal(null); setKabar(''); if (atur.paham === 2) bukaPapan(m); else setAturan({ materi: m }); };
  const tutupAturan = () => { const m = aturan.materi; setAturan(null); setAtur({ paham: 2 }); if (m) bukaPapan(m); };
  const bukaPapan = (m) => {
    window.logFunnel?.('arena', 'play'); window.markMethod?.('retrieval-practice'); if (m.campur) window.markMethod?.('interleaving');
    setHasil(null); setSimpanan(null);
    setMain({ s: M.mulai({ materi: m.id, peta, pemain: susunPemain(atur, namaku, tabungan), rondeMaks: M.RONDE[atur.ronde] || M.RONDE.sedang }), materi: m });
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
          <span className="min-w-0 flex-1"><b className="block truncate text-base">{m.judul}</b><span className="block text-sm" style={{ color: 'var(--redup)' }}>{t('{n} soal, {k} sudah dikuasai', { n: m.soal.length, k: n })}</span></span>
        </button>
        {!m.bawaan && <button type="button" className="mp-btn polos kecil !min-h-0 !shadow-none" aria-label={t('Hapus {judul}', { judul: m.judul })} onClick={() => hapus(m)}>{t('Hapus')}</button>}
      </div>
    );
  };

  return (
    <div className="mp mp-app min-h-screen pb-24 pt-5 lg:pt-12" data-monopoli><div className="container-x">
      <GayaMonopoli/>
      {hasil ? <div className="mx-auto max-w-[960px]"><Hasil s={hasil.s} materi={hasil.materi} ingat={hasil.ingat} saat={hasil.saat} poin={hasil.poin} onKarakter={() => { setHasil(null); setTimeout(() => karakter.current?.scrollIntoView({ block: 'start' }), 60); }} nama={atur.namaSyahadah ?? namaku} onNama={v => setAtur({ namaSyahadah: v })} member={member} onLagi={() => mulaiMain(hasil.materi)} onGanti={() => { setHasil(null); setBekal({ awal: null }); }}/></div> : <>
        <div className="lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-10">
          <img key={peta} src={sampul(peta)} alt="Talqeeh Boardgame" width="1600" height="900" fetchpriority="high" className="h-auto w-full rounded-2xl"/>
          <div>
            <h1 className="mt-6 font-display text-[1.75rem] font-semibold leading-tight text-ink md:text-4xl lg:mt-0">{t('Lempar dadunya, keliling Kairo sambil muraja\'ah')}</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-muted md:text-base">{t('Bidik dadumu, singgah di tempat yang akrab buat Masisir, lalu jawab soal imtihan untuk menyewa rumah belajar. Dirikan markaz, ambil alih rumah lawan, dan kuasai satu sisi papan untuk menang mendadak.')}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {materiSimpanan && <button type="button" className="btn btn-gold px-6 py-3" data-lanjutkan onClick={() => setMain({ s: simpanan, materi: materiSimpanan })}>{t('Lanjutkan')}</button>}
              <button type="button" className={`btn ${materiSimpanan ? 'btn-ghost px-5' : 'btn-gold px-6'} py-3`} disabled={!!proses} data-mulai onClick={() => setBekal({ awal: null })}>{materiSimpanan ? t('Main baru') : t('Main sekarang')}</button>
              <button type="button" className="btn btn-ghost px-5 py-3" disabled={!!proses} data-main-pdf onClick={() => setBekal({ awal: 'pdf' })}>{t('Main dari PDF')}</button>
            </div>
            {materiSimpanan && <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">{t('Permainanmu belum selesai')}. {t('Putaran {n} dari {m}', { n: simpanan.ronde, m: simpanan.rondeMaks })}, {materiSimpanan.judul}.</p>}
            <p className={`${materiSimpanan ? 'mt-1' : 'mt-3'} text-[13px] leading-relaxed text-ink-muted`}>{t('Soal bawaannya gratis, tanpa daftar.')}</p>
          </div>
        </div>

        <div className="mt-10 grid gap-10 lg:mt-14 lg:gap-12">
          <Bagian judul={t('Pilih map')}><PilihMap nilai={peta} onPilih={v => setAtur({ peta: v })}/></Bagian>
          <div ref={karakter} className="scroll-mt-24"><Bagian judul={t('Pilih karaktermu')}><div className="mb-4"><Pilihan label={t('Putra atau putri')} nilai={!!atur.putri} daftar={[[false, t('Putra')], [true, t('Putri')]]} onPilih={v => setAtur({ putri: v })}/></div><PilihKarakter atur={atur} tabungan={tabungan} onPilih={k => setAtur({ keahlian: k })} onNaik={k => simpanTabungan(M.naikLevel(tabungan, k))}/></Bagian></div>
          <Bagian judul={t('Barang bawaan')}><PilihBarang nilai={atur.barang} onPilih={k => setAtur({ barang: k })}/></Bagian>
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <Bagian judul={t('Kekeluargaanmu')}>
              <p className="text-sm leading-relaxed text-ink-muted">{t('Warnanya dipakai di atap rumah belajarmu.')}</p>
              <div className="mt-4 grid grid-cols-4 gap-2" role="radiogroup" aria-label={t('Kekeluargaanmu')}>
                {KEKELUARGAAN.map(k => (
                  <button key={k.kode} type="button" role="radio" aria-checked={atur.kode === k.kode} data-tokoh={k.kode} aria-label={k.lengkap} className="mp-pilih !flex-col !gap-1 !px-1 !py-2" onClick={() => setAtur({ kode: k.kode })}>
                    <LambangKeluarga kode={k.kode} size={56}/><span className="w-full truncate text-center text-xs font-medium">{k.nama}</span>
                  </button>
                ))}
              </div>
            </Bagian>
            <div className="grid content-start gap-10">
              <Bagian judul={t('Materi muraja\'ahmu')}>
                <div className="flex items-center gap-3" data-materi-kini={materi.id}>{materi.bawaan ? <Merek nama="lambang" className="h-12 w-12 shrink-0"/> : <IkonPetak nama="kitab" className="h-12 w-12 shrink-0"/>}
                  <span className="min-w-0 flex-1"><b className="block text-base font-semibold leading-tight">{materi.judul}</b><span className="mt-0.5 block text-sm text-ink-muted">{t('{n} soal, {k} sudah dikuasai', { n: materi.soal.length, k: M.dikuasai(materi.soal, ingatSemua[materi.id]) })}</span></span></div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-ghost" data-ganti-materi onClick={() => setBekal({ awal: null })}>{t('Ganti materi')}</button>
                  {(materi.ringkas.length > 0 || materi.istilah.length > 0) && <button type="button" className="btn btn-ghost" onClick={() => setBacaan(materi)}>{t('Baca ringkasannya dulu')}</button>}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{t('Bisa dari PDF muqarrarmu sendiri, atau dari materi yang ada di Talqeeh.')}</p>
              </Bagian>
              <Bagian judul={t('Atur permainannya')}>
                <div className="grid gap-4">
                  <Pilihan label={t('Main lawan')} nilai={!!atur.teman} daftar={[[false, t('Komputer')], [true, t('Teman di HP ini')]]} onPilih={v => setAtur({ teman: v })}/>
                  <Pilihan label={t('Jumlah lawan')} nilai={atur.lawan} daftar={[1, 2, 3].map(n => [n, String(n)])} onPilih={v => setAtur({ lawan: v })}/>
                  <Pilihan label={t('Lama main')} nilai={atur.ronde} daftar={[['singkat', t('{n} putaran', { n: 8 })], ['sedang', t('{n} putaran', { n: 12 })], ['panjang', t('{n} putaran', { n: 18 })]]} onPilih={v => setAtur({ ronde: v })}/>
                  <Pilihan label={t('Musik latar')} nilai={!!atur.musik} daftar={[[false, t('Mati')], [true, t('Nyala')]]} onPilih={v => setAtur({ musik: v })}/>
                </div>
                <button type="button" className="btn btn-gold mt-6 px-6 py-3" disabled={!!proses} data-mulai-bawah onClick={() => setBekal({ awal: null })}>{t('Mulai main')}</button>
              </Bagian>
            </div>
          </div>
          <Bagian judul={t('Baru pertama main?')}>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">{t('Duktur Talqeeh menjelaskan aturannya di {n} halaman pendek bergambar.', { n: JUMLAH_ATURAN })}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-ghost" data-buka-aturan onClick={() => setAturan({})}>{t('Pelajari aturannya')}</button>
              <a href="#/battle/duel" className="btn btn-ghost">{t('Main mode duel yang lama')}</a>
            </div>
          </Bagian>
        </div>
      </>}

      {main && <Permainan key={main.s.materi + main.s.ronde} awal={main.s} materi={main.materi} ingatAwal={ingatSemua[main.materi.id] || {}} atur={atur} setAtur={setAtur}
        onKeluar={() => { setMain(null); setIngatSemua(baca(KUNCI.ingat, {})); setSimpanan(M.bacaSimpanan(baca(KUNCI.main, null))); }}
        onSelesai={(s, ingat) => { bunyi('menang', atur.bisu); const poin = M.poinMain(s.pemain[0].benar, M.peringkat(s)[0] === 0); simpanTabungan({ ...tabungan, poin: (tabungan.poin || 0) + poin }); setHasil({ s, materi: main.materi, ingat, poin, saat: Date.now() }); setIngatSemua(baca(KUNCI.ingat, {})); setMain(null); window.scrollTo(0, 0); }}/>}
      <input ref={input} type="file" accept=".pdf,.docx,.pptx,.txt,.md,application/pdf" className="hidden" onChange={unggah} aria-label={t('Unggah PDF')}/>
      {bekal && createPortal(<div className="mp mp-app relative z-[105]"><Lembar label={t('Pilih materinya')} onTutup={() => setBekal(null)}>
        <PilihBekal key={bekal.awal || 'asal'} awal={bekal.awal} sendiri={sendiri} bawaan={BAWAAN} materi={materi} member={member} sibuk={!!proses} baris={baris} onAsal={(x) => { setGagal(null); setKabar(''); if (x === 'talqeeh' && !materi.bawaan && !materi.id.startsWith('talkhis-')) setPilih(BAWAAN[0].id); if (x === 'pdf' && (materi.bawaan || materi.id.startsWith('talkhis-'))) { const m = sendiri.find(q => !q.id.startsWith('talkhis-')); if (m) setPilih(m.id); } }}
          onUnggah={() => { if (wajibMember()) input.current?.click(); }} onTalkhis={dariTalkhis} onMulai={() => mulaiMain()} pesan={<>
            {gagal && <div role="alert" className="mt-3 rounded-xl p-3 text-[15px] leading-snug" style={{ background: 'var(--buruk)' }}>{gagal.pesan}{gagal.slug && <a className="mp-btn polos kecil mt-2.5 w-full" href={`#/bank-talkhis/${gagal.slug}`}>{t('Buka di Bank Talkhis')}</a>}{gagal.ulang && <button type="button" className="mp-btn polos kecil mt-2.5 w-full" onClick={() => susun(gagal.ulang)}>{t('Coba susun lagi')}</button>}</div>}
            {kabar && <p role="status" className="mt-3 rounded-xl p-3 text-[15px] font-semibold leading-snug" style={{ background: 'var(--baik)' }}>{kabar}</p>}</>}/>
      </Lembar></div>, document.body)}
      {aturan && createPortal(<div className="mp mp-app relative z-[105]"><Lembar label={t('Aturan main')} onTutup={() => setAturan(null)}><Aturan peta={peta} akhir={aturan.materi ? t('Mulai main') : t('Sudah paham')} onSelesai={tutupAturan}/></Lembar></div>, document.body)}
      {bacaan && createPortal(<div className="mp mp-app relative z-[105]"><Lembar label={bacaan.judul} onTutup={() => setBacaan(null)}>
        <h2 className="mp-h text-[22px] leading-tight">{bacaan.judul}</h2>
        {bacaan.ringkas.map((r, i) => <div key={i} className="mt-4 text-[15px] leading-relaxed"><h3 className="text-base font-extrabold">{r.heading}</h3>{r.arabic && <Teks>{r.arabic}</Teks>}<p className="mt-1"><Teks>{r.body}</Teks></p></div>)}
        {bacaan.istilah.length > 0 && <><h3 className="mt-5 mp-h text-xl">{t('Istilah penting')}</h3><dl className="mt-1 divide-y divide-[color:var(--tepi)]">{bacaan.istilah.map((x, i) => <div key={i} className="py-2.5 text-[15px] leading-relaxed"><dt className="font-bold"><Teks>{x.term}</Teks></dt><dd><Teks>{x.def}</Teks></dd></div>)}</dl></>}
        <button type="button" className="mp-btn hijau mt-5 w-full" onClick={() => setBacaan(null)}>{t('Sudah baca')}</button>
      </Lembar></div>, document.body)}
      {proses && createPortal(<div className="mp mp-app relative z-[105]"><Lembar label={t('Materimu sedang dibaca')}>
        <div className="flex items-center gap-4"><Merek nama="wajah" className="mp-duktur h-20 w-20"/><div className="min-w-0"><h2 className="mp-h text-[22px] leading-tight">{t('Materimu sedang dibaca')}</h2><p className="mt-1 truncate text-[15px]" style={{ color: 'var(--redup)' }}>{proses.judul}</p></div></div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-[color:var(--tepi)]"><div className="h-full w-1/3 rounded-full" style={{ background: '#c9a86a', animation: 'mp-jalan 1.6s ease-in-out infinite' }}/></div>
        <p role="status" className="mt-3 text-[15px] leading-relaxed">{proses.pesan} {t('Jangan tutup halaman ini dulu, ya.')}</p>
      </Lembar></div>, document.body)}
    </div></div>
  );
};

Object.assign(window, { MonopoliPage });
export default MonopoliPage;
