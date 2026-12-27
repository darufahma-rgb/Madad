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
import { Papan, Tokoh3d, Wajah, GayaMonopoli, IkonPetak, Merek } from '../monopoli-art.jsx';
import { Aturan, PilihMap, KartuTiba, Konfeti, TentangPohon, JUMLAH_ATURAN, siapkanKartu, sampul, TINGKAT as namaTingkat } from '../monopoli-layar.jsx';
import { BilahAtas, PapanPohon, Lencana, Lawan, TombolZoom, MenuGiliran, PilihTempat, namaLantai, LembarRumah, LembarIlmu, LembarPeringkat, LembarTokoh, LembarMenu } from '../monopoli-hud.jsx';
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
const KUNCI = { materi: 'talqeeh_monopoli_materi', ingat: 'talqeeh_monopoli_ingat', main: 'talqeeh_monopoli_main', atur: 'talqeeh_monopoli_atur' };
const MATERI_MAKS = 6;
const baca = (k, cadangan) => { try { return JSON.parse(localStorage.getItem(k)) ?? cadangan; } catch { return cadangan; } };
const tulis = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const BAWAAN = PRESETS.map(M.materiPaket);

/* ── Bunyi pendek 8-bit ── */
let ac = null;
const NADA = { benar: [523, 659, 784], salah: [220, 175], langkah: [440], beli: [392, 523], menang: [523, 659, 784, 1047], giliran: [587, 698], markaz: [523, 659, 784, 1047, 1319], rebut: [330, 440, 554, 740], awas: [880, 660, 880, 660], lagi: [659, 880, 1175], koin: [988, 1319], bayar: [392, 294] };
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
  const tempat = (i) => t(petakPeta(s.peta)[i].nama);
  const kurang = x.sebab === 'uang' && t('Uangnya belum cukup.');
  const tutup = x.tutup?.length > 0 && <span className="block">{t('Uang tidak cukup, jadi {n} rumah belajar ditutup.', { n: x.tutup.length })}</span>;
  const keluar = x.bangkrut && <b className="block">{t('{nama} kehabisan uang dan keluar dari permainan.', { nama: p.nama })}</b>;
  return {
    antre: () => [t("Masih antre di Syu'un"), t('Jawabannya belum benar. Coba lagi giliran depan.')],
    mulai: () => [t('Mulai'), x.selesai ? t('{tempat} sekarang {l}.', { tempat: tempat(x.kena), l: namaLantai(s.milik[x.kena].lantai) }) : x.pilih ? t('Pas di garis awal! Boleh menambah satu lantai di rumahmu yang mana saja.') : t('Rebahan sebentar di garis awal.')],
    tramco: () => [t('Mahattah'), x.pilih ? t('Tramco siap berangkat. Mau turun di mana? Ongkosnya {n} LE.', { n: le(x.harga) }) : x.sebab === 'salah' ? t('Tramconya sudah jalan. Jawab benar dulu kalau mau naik.') : t('Uang receh buat ongkosnya tidak ada.')],
    daurah: () => [t('Daurah'), x.selesai ? t('Daurahnya di {tempat}. Yang numpang di sana sekarang bayar {n} LE.', { tempat: tempat(x.kena), n: le(M.biayaMampir(s, x.kena)) }) : x.pilih ? t('Adakan daurah di salah satu rumahmu. Biaya mampirnya jadi {n} kali lipat.', { n: x.kali }) : x.sebab === 'salah' ? t('Jawab benar dulu kalau mau mengadakan daurah.') : t('Belum ada rumah belajar untuk tempat daurahnya.')],
    kosong: () => (x.selesai ? [nama, t('Mabruk, rumah belajarmu dibuka! Yang numpang belajar patungan {n} LE.', { n: le(M.biayaMampir(s, x.petak)) })]
      : [nama, x.sebab === 'salah' ? t('Flat di sini masih kosong. Jawab benar dulu kalau mau menyewanya.') : <>{t('Flat di sini masih kosong. Mau sewa berapa lantai buat rumah belajar?')} {kurang}</>]),
    punyaku: () => (x.selesai ? [nama, t('Sekarang {l}. Yang numpang belajar patungan {n} LE.', { l: namaLantai(x.jadi), n: le(M.biayaMampir(s, x.petak)) })]
      : [nama, x.sebab === 'penuh' ? t('Markazmu sudah berdiri di sini. Aman, tidak bisa diambil alih.') : x.sebab === 'salah' ? t('Rumah belajar sendiri. Jawab benar dulu untuk menambah lantai.') : <>{x.pilihan?.[0]?.lantai === M.MARKAZ ? t('Rumahmu sudah 3 lantai. Jadikan markaz supaya tidak bisa diambil alih?') : t('Rumah belajar sendiri. Mau ditambah lantainya?')} {kurang}</>]),
    mampir: () => [nama, x.selesai ? t(p.jenis === 'aku' ? 'Rumah ini sekarang punyamu. Yang numpang belajar patungan {n} LE.' : 'Rumah ini sekarang punya {nama}. Yang numpang belajar patungan {n} LE.', { nama: p.nama, n: le(M.biayaMampir(s, x.petak)) })
      : <>{x.karneh ? t('Tunjukkan karneh Azhar, numpang di rumah {nama} gratis.', { nama: s.pemain[x.pemilik].nama }) : x.padam ? t('Rumah {nama} lagi mati listrik, jadi numpangnya gratis.', { nama: s.pemain[x.pemilik].nama }) : t('Numpang belajar di rumah {nama}. Patungan {n} LE.', { nama: s.pemain[x.pemilik].nama, n: le(x.dibayar) })}{tutup}{x.talang && <span className="block">{t('Uangnya habis, jadi ditalangi kekeluargaan.')}</span>}{keluar}
        {manusia && x.rebut && <span className="block">{x.rebut.boleh ? t('Mau diambil alih? Pemiliknya dibayar dua kali nilainya.') : t('Ambil alih butuh {n} LE.', { n: le(x.rebut.harga) })}</span>}</>],
    kartu: () => [t('Talaqqi'), <>{kartuIlmu && manusia ? <span className="mb-1.5 block max-h-[34dvh] overflow-y-auto rounded-lg p-2.5" style={{ background: '#dff2ff', color: '#12384a' }}><b className="block"><Teks>{kartuIlmu.judul}</Teks></b>{kartuIlmu.arab && <Teks>{kartuIlmu.arab}</Teks>}<Teks>{kartuIlmu.isi}</Teks></span> : null}<b>{t('Dapat uang saku {n} LE.', { n: le(x.uang) })}</b></>],
    kejutan: () => { const k = M.KEJUTAN[x.nomor]; return [t('Kejutan'), <>{t(k.teks)} <b>{k.aksi ? (x.selesai ? (x.aksi === 'padam' ? t('{tempat} mati listrik.', { tempat: tempat(x.kena) }) : t('{tempat} berkurang satu lantai.', { tempat: tempat(x.kena) })) : x.sebab ? t('Belum ada rumah lawan yang bisa dipilih.') : '') : k.karneh ? t('Dapat 1 karneh.') : k.bantuan ? t('Dapat 1 bantuan.') : k.uang > 0 ? t('Dapat {n} LE.', { n: le(k.uang) }) : t('Bayar {n} LE.', { n: le(-k.uang) })}</b>{tutup}{keluar}</>]; },
    kitab: () => (x.selesai ? [t('Maktabah'), t('Diktat sudah di tangan. Bantuan bertambah 1.')] : [t('Maktabah'), <>{t('Fotokopi diktat dulu? Dapat 1 bantuan "buang 2 pilihan".')} {kurang}</>, t('Fotokopi, {n} LE', { n: le(x.harga) })]),
    syuun: () => [t("Syu'un"), t('Ngurus berkas, kata petugasnya: «bukroh!» Giliran depan harus jawab benar dulu baru bisa jalan.')],
  }[x.jenis]();
};
const Kabar = ({ p, foto, judul, children, tengah, aksi }) => (
  <>
    <div className="flex items-start gap-3" aria-live="polite">
      <span className="mp-wajah mp-wajah-besar"><Wajah foto={foto} rupa={p.rupa} size={44}/></span>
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
  const [wajah, setWajah] = useState([]);
  const [seluruh, setSeluruh] = useState(false);
  const [tingkat, setTingkat] = useState(1);
  const [ruang, setRuang] = useState({ atas: 140, bawah: 160 });
  const ingat = useRef(ingatAwal), atas = useRef(null), bawah = useRef(null);
  const p = s.pemain[s.giliran], manusia = p.jenis !== 'bot', jalan = posisi[s.giliran] !== p.pos;
  const kartu = useMemo(() => M.kartuSoal(s), [s.ronde, s.giliran, s.ekstra]), kunciGiliran = `${s.ronde}-${s.giliran}-${s.ekstra || 0}`;
  const [pesta, setPesta] = useState([]), [ucap, setUcap] = useState(null), [incar, setIncar] = useState(-1);   // antrean pengumuman, ucapan bot, dan petak yang sedang dipilih
  // Semua perubahan permainan lewat sini, supaya kejadian besarnya ikut diumumkan.
  const maju = (b) => { if (b === s) return; const k = M.kejadian(s, b).filter(diumumkan), u = ucapanBot(s, b); if (k.length) setPesta(a => [...a, ...k]); if (u) setUcap(u); setS(b); };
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
  // Pion berjalan petak demi petak; kalau naik tramco, jalannya lebih cepat.
  useEffect(() => {
    if (!jalan) return;
    const id = setTimeout(() => { bunyi('langkah', bisu); setPosisi(a => a.map((x, i) => (i === s.giliran ? (x + 1) % N : x))); }, s.jalan?.tramco ? 95 : manusia ? 270 : 270 * Math.max(cepat, 0.5));
    return () => clearTimeout(id);
  }, [posisi, s, bisu, cepat]);

  // Giliran lawan komputer.
  useEffect(() => {
    if (manusia || jalan || umum || s.fase === 'selesai') return;
    let id; const b = s.fase === 'tiba' && M.botTiba(s);
    if (s.fase === 'pilih') id = setTimeout(() => { const k = M.pilihBot(s); maju(M.jawab(s, k, Math.random() < M.PELUANG_BOT[k.tingkat - 1])); }, 950 * cepat);
    else if (b) id = setTimeout(() => { bunyi('beli', bisu); maju(b); }, 1000 * cepat);
    else id = setTimeout(() => maju(M.lanjut(s)), 1500 * cepat);
    return () => clearTimeout(id);
  }, [s, jalan, umum, cepat, bisu]);
  useEffect(() => { if (s.fase === 'tiba' && !jalan) { const x = s.tiba; if (x.dibayar) bunyi('bayar', bisu); else if (x.uang > 0) bunyi('koin', bisu); setIncar(x.pilih ? Math.max(M.botPilih(s), x.pilih.petak[0]) : -1); } }, [s, jalan]);
  useEffect(() => { if (manusia && s.fase === 'pilih') bunyi('giliran', bisu); }, [kunciGiliran]);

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
    maju(benar || s.giliran ? lanjut : { ...lanjut, salah: [...new Set([...(s.salah || []), soal.i])] });
    setSoal(null);
  };

  const memilih = manusia && s.fase === 'pilih' && !jalan, tuju = {};
  if (memilih && !p.antre) for (const k of kartu) tuju[(p.pos + k.langkah) % N] = `+${k.langkah}`;
  const tujuan = memilih && !p.antre ? (p.pos + kartu[tingkat].langkah) % N : -1;
  // Memilih tempat: tujuan tramco, tempat daurah, atau rumah lawan yang kena kartu.
  const bidik = manusia && s.fase === 'tiba' && !jalan && !s.tiba.selesai && s.tiba.pilih, diincar = bidik && bidik.petak.includes(incar) ? incar : -1;
  if (bidik) for (const i of bidik.petak) tuju[i] = bidik.aksi === 'tramco' || !s.milik[i] ? '' : le(M.biayaMampir(s, i));
  const tanda = {};
  if (s.daurah && s.milik[s.daurah.petak]) tanda[s.daurah.petak] = { teks: `${s.daurah.kali}x`, latar: '#ffd23e' };
  for (const i of Object.keys(s.milik)) if (M.padam(s, i)) tanda[i] = { teks: t('Gratis'), latar: '#d3f7e0' };
  const awas = M.ancaman(s); for (const x of awas) tanda[x.petak] = { teks: '!', latar: '#e8402c', huruf: '#ffffff', awas: true };
  for (const i of Object.keys(tanda)) if (tuju[i]) tanda[i].naik = true;   // label langkah atau biaya sudah ada di bawahnya
  const fokus = [diincar >= 0 ? diincar : posisi[s.giliran]]; if (tujuan >= 0) fokus.push(tujuan);
  const [judul, cerita, labelAmbil] = s.fase === 'tiba' ? ceritaTiba(s, daftar.length ? daftar[(s.tiba.nomor || 0) % daftar.length] : null, manusia) : [];
  const panen = s.jalan?.panen && <span className="mp-panen" data-panen><Merek nama="panen" className="h-8 w-8 shrink-0"/><b>{t('Pohon Talqeeh berbuah! Panen {n} LE.', { n: le(M.PANEN) })}</b></span>;
  const aku = s.pemain[0], beli = (b) => { bunyi('beli', bisu); maju(b); }, bisaPilih = s.fase === 'tiba' && (s.tiba.boleh || !!bidik || (!s.tiba.selesai && !!s.tiba.rebut?.boleh));

  return createPortal(
    <div className="mp fixed inset-0 z-[105] select-none overflow-hidden" data-monopoli-main data-peta-main={petaAda(s.peta)} style={{ touchAction: 'manipulation' }}>
      <Papan s={s} posisi={posisi} tuju={tuju} pilih={bidik ? diincar : tujuan} tanda={tanda} fokus={fokus} seluruh={seluruh} sisa={{ atas: ruang.atas, bawah: ruang.bawah + (memilih ? 46 : 0), ...(window.innerWidth < 760 && !seluruh && { kiri: 14, kanan: 66 }) }} onPetak={i => (bidik && bidik.petak.includes(i) ? setIncar(i) : setLihat(i))} onTokoh={lihatTokoh} onWajah={setWajah} kendali={kendali}/>
      {s.fase === 'tiba' && !jalan && ['kartu', 'kejutan'].includes(s.tiba.jenis) && !s.tiba.selesai && <KartuTiba key={kunciGiliran} tiba={s.tiba} ruang={ruang}/>}

      <header ref={atas} className="mp-atas">
        <BilahAtas aku={aku} foto={wajah[0]} onTokoh={setTokoh} onMenu={() => setBuka('menu')}/>
        <PapanPohon s={s} onBuka={() => setBuka('pohon')}/>
        <div className="mp-sisi kiri">
          <Lencana data-seluruh aria-pressed={seluruh} gambar={<IkonPetak nama="peta" className="h-11 w-11"/>} label={seluruh ? t('Dekati') : t('Peta')} onClick={() => setSeluruh(!seluruh)}/>
          <TombolZoom onZum={k => kendali.current?.zum(k)}/>
          {s.pemain.some(x => x.jenis === 'bot') && <Lencana aria-pressed={!!atur.cepat} aria-label={t('Percepat giliran lawan')} gambar={<b className="mp-kali">{atur.cepat ? '2x' : '1x'}</b>} label={t('Percepat')} onClick={() => setAtur({ cepat: !atur.cepat })}/>}
          <Lencana data-musik aria-pressed={!!atur.musik} aria-label={t('Musik latar')} gambar={<IkonPetak nama="musik" className="h-11 w-11" style={atur.musik ? undefined : { filter: 'grayscale(1)', opacity: 0.75 }}/>} label={t('Musik')} onClick={() => setAtur({ musik: !atur.musik })}/>
        </div>
        <Lawan s={s} wajah={wajah} awas={awas} ucap={!jalan && ucap} onTokoh={setTokoh}/>
      </header>

      <section ref={bawah} className="mp-bawah" data-panel data-memilih={memilih || undefined}>
        {memilih ? (
          <MenuGiliran s={s} materi={materi} ingat={ingat.current} kartu={kartu} tingkat={tingkat} tujuan={tujuan} petak={petak} onTingkat={i => { setTingkat(i); setSeluruh(false); }} onJawab={() => bukaSoal(kartu[tingkat])} onBuka={setBuka}/>
        ) : jalan ? <Kabar p={p} foto={wajah[s.giliran]} judul={s.jalan?.tramco ? t('Tramco berangkat!') : s.jalan?.benar ? t('Benar!') : t('Belum tepat')}>{s.jalan?.tramco ? t('{nama} turun di {tempat}.', { nama: p.nama, tempat: t(petak[p.pos].nama) }) : t('{nama} maju {n} petak.', { nama: p.nama, n: s.jalan?.langkah || 1 })}{s.jalan?.lewatMulai && <> <b>{t('Lewat Mulai, kiriman dari rumah masuk {n} LE.', { n: le(M.BONUS_PUTARAN) })}</b></>}{panen}</Kabar>
          : s.fase === 'tiba' ? (
            <Kabar p={p} foto={wajah[s.giliran]} judul={judul} tengah={bidik && <PilihTempat s={s} bidik={bidik} incar={diincar} petak={petak} onIncar={setIncar}/>} aksi={manusia && <>
              {s.tiba.boleh && (s.tiba.pilihan ? s.tiba.pilihan.map((x, i) => <button key={x.lantai} type="button" className="mp-btn hijau rapat flex-1" data-ambil={i === s.tiba.pilihan.filter(q => q.harga <= p.uang).length - 1 ? '' : undefined} data-bangun={x.lantai} disabled={x.harga > p.uang} onClick={() => beli(M.ambil(s, x.lantai))}><span>{namaLantai(x.lantai)}<small>{le(x.harga)} LE</small></span></button>)
                : <button type="button" className="mp-btn hijau flex-1" data-ambil onClick={() => beli(M.ambil(s))}>{labelAmbil}</button>)}
              {!s.tiba.selesai && s.tiba.rebut?.boleh && <button type="button" className="mp-btn flex-1" data-rebut onClick={() => beli(M.rebut(s))}>{t('Ambil alih, {n} LE', { n: le(s.tiba.rebut.harga) })}</button>}
              {bidik && <button type="button" className="mp-btn hijau flex-1" data-bidik disabled={diincar < 0} onClick={() => beli(M.pilihPetak(s, diincar))}>{{ tramco: t('Naik tramco'), daurah: t('Adakan di sini'), padam: t('Matikan listriknya'), bongkar: t('Bongkar lantainya'), bangun: t('Tambah lantai') }[bidik.aksi]}</button>}
              <button type="button" className={`mp-btn ${bisaPilih ? 'polos' : 'hijau flex-1'} ${s.tiba.pilihan?.length > 1 && s.tiba.boleh ? 'rapat' : ''}`} data-lanjut onClick={() => maju(M.lanjut(s))}>{bisaPilih ? t('Lewati') : s.menang ? t('Lihat hasilnya') : s.lagi && !p.keluar && !p.antre ? t('Main lagi!') : t('Selesai giliran')}</button>
            </>}>{panen}{cerita}</Kabar>
          ) : <Kabar p={p} foto={wajah[s.giliran]} judul={p.nama}>{t('sedang menjawab soal…')}</Kabar>}
      </section>
      {umum && <Semarak key={`${umum.jenis}-${umum.siapa}-${umum.petak}-${pesta.length}`} x={umum} s={s} cepat={atur.cepat} onSelesai={() => setPesta(a => (a[0] === umum ? a.slice(1) : a))}/>}
      {soal && <Lembar label={t('Soal')}><LembarSoal key={kunciGiliran} soal={soal.q} pemain={p} kartu={soal.kartu} antre={p.antre} onBantuan={() => setS(M.pakaiBantuan(s))} onJawab={catat} onSelesai={selesaiSoal}/></Lembar>}
      {lihat != null && !soal && <Lembar label={t(petak[lihat].nama)} onTutup={() => setLihat(null)}><InfoPetak s={s} i={lihat}/><button type="button" className="mp-btn mt-4 w-full" onClick={() => setLihat(null)}>{t('Tutup')}</button></Lembar>}
      {tokoh != null && !soal && <Lembar label={t('Info {nama}', { nama: s.pemain[tokoh].nama })} onTutup={() => setTokoh(null)}><LembarTokoh s={s} n={tokoh}/><button type="button" className="mp-btn mt-4 w-full" data-tutup onClick={() => setTokoh(null)}>{t('Tutup')}</button></Lembar>}
      {buka === 'aturan' && !soal && <Lembar label={t('Aturan main')} onTutup={tutup}><Aturan peta={petaAda(s.peta)} akhir={t('Lanjut main')} onSelesai={tutup}/></Lembar>}
      {buka && buka !== 'aturan' && !soal && <Lembar label={{ menu: t('Menu'), rumah: t('Rumahku'), ilmu: t('Ilmuku'), peringkat: t('Peringkat'), pohon: t('Pohon Talqeeh') }[buka]} onTutup={tutup}>
        {buka === 'menu' ? <LembarMenu atur={atur} setAtur={setAtur} onAturan={() => setBuka('aturan')} onKeluar={onKeluar}/> : buka === 'rumah' ? <LembarRumah s={s} siapa={manusia ? s.giliran : 0}/>
          : buka === 'ilmu' ? <LembarIlmu materi={materi} ingat={ingat.current} daftar={daftar} Teks={Teks}/> : buka === 'peringkat' ? <LembarPeringkat s={s}/> : <TentangPohon s={s}/>}
        <button type="button" className="mp-btn mt-4 w-full" data-tutup onClick={tutup}>{t('Tutup')}</button>
      </Lembar>}
    </div>, document.body);
};

const KET = {
  mulai: () => `${t('Tiap lewat sini, kiriman dari rumah masuk {n} LE.', { n: le(M.BONUS_PUTARAN) })} ${t('Berhenti pas di sini sesudah jawab benar, kamu boleh menambah satu lantai di rumahmu yang mana saja.')}`, kartu: () => t('Ikut talaqqi: baca satu ilmu dari materimu, dapat uang saku {n} LE.', { n: le(M.HADIAH_KARTU) }),
  kitab: () => t('Fotokopi diktat {n} LE, dapat 1 bantuan.', { n: le(M.PETAK.find(p => p.jenis === 'kitab').harga) }), kejutan: () => t('Kabar khas Masisir. Bisa dapat uang, bisa juga keluar uang.'),
  tramco: () => t('Jawab benar, lalu naik tramco ke petak mana saja. Ongkosnya {n} LE.', { n: le(M.ONGKOS_TRAMCO) }), daurah: () => t('Jawab benar, lalu adakan daurah di salah satu rumahmu. Biaya mampirnya berlipat, makin sering makin ramai, sampai 5 kali.'), syuun: () => t('Giliran depan harus jawab benar dulu baru bisa jalan.'),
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
  useEffect(() => { let batal = false; siapkanGambar(aku.rupa).then(g => !batal && setGambar(g)); try { setBagi(!!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch {} return () => { batal = true; }; }, []);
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
const Hasil = ({ s, materi, ingat, saat, nama, onNama, member, onLagi, onGanti }) => {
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
              <div className="flex justify-center"><Tokoh3d rupa={s.pemain[i].rupa} size={n ? 88 : 128} dim={s.pemain[i].keluar}/></div>
              <div className="flex flex-col justify-center px-1" style={{ height: 96 - n * 16, background: ['#ffc21f', '#8fd3ff', '#ffb37a', '#d9e6ee'][n], color: '#12384a', borderRadius: '14px 14px 0 0', boxShadow: 'inset 0 6px 0 rgba(255,255,255,.5)' }}><b className="mt-2 truncate text-[15px]">{s.pemain[i].nama}</b><span className="text-sm">{le(M.kekayaan(s, i))} LE</span></div>
            </div>
          ))}
        </div>
      </section>
      <section className="mp-kartu p-5">
        <div className="flex items-center gap-3.5"><Merek nama="wajah" className="mp-duktur h-16 w-16"/><div className="min-w-0 flex-1"><p className="font-arabic text-xl font-bold leading-snug" lang="ar" dir="rtl" style={{ color: 'var(--aksen)', textAlign: 'left' }}>{persen >= 65 ? 'أحسنت، بارك الله فيك' : `لا بأس، ${aku.rupa.putri ? 'حاولي' : 'حاول'} مرة أخرى`}</p>
        <h2 className="mp-h text-[22px] leading-tight">{t('Benar {b} dari {j} soal', { b: aku.benar, j: aku.jawab })}</h2></div></div>
        <p className="mt-3 text-[15px] leading-relaxed">{t('{n} dari {m} soal materi ini sudah kamu kuasai.', { n: M.dikuasai(materi.soal, ingat), m: materi.soal.length })} {hasil.nama ? t('Predikatmu {p}.', { p: hasil.nama }) : t('Jawab benar minimal 50% supaya syahadahmu ada predikatnya.')}</p>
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
const susunPemain = (atur, namaku) => {
  const warna = (kode) => { const { colors } = petaTim(kode, true); return [colors.r, colors.v]; };
  const lain = M.pilihBeda(KEKELUARGAAN.map(k => k.kode).filter(k => k !== atur.kode).sort(() => Math.random() - 0.5).map(kode => ({ kode, warna: warna(kode) })), warna(atur.kode), atur.lawan);
  const aku = namaku.split(' ')[0] || t('Kamu'), bot = NAMA_BOT.map(x => x.filter(n => n.toLowerCase() !== aku.toLowerCase()));
  const ahli = Object.keys(M.KEAHLIAN), punyaku = ahli.includes(atur.keahlian) ? atur.keahlian : M.KEAHLIAN_AWAL, sisa = ahli.filter(k => k !== punyaku);
  return [{ nama: aku, rupa: { kode: atur.kode, putri: atur.putri }, jenis: 'aku', keahlian: punyaku },
    ...Array.from({ length: atur.lawan }, (_, i) => {
      const putri = !!((i + (atur.putri ? 0 : 1)) % 2);
      return { nama: atur.teman ? t('Teman {n}', { n: i + 1 }) : bot[+putri][i], rupa: { kode: lain[i], putri }, jenis: atur.teman ? 'teman' : 'bot', keahlian: sisa[i] };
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
  // Pertama kali main, aturannya ditampilkan dulu; setelah itu langsung masuk papan.
  const mulaiMain = (m = materi) => { setBekal(null); setGagal(null); setKabar(''); if (atur.paham) bukaPapan(m); else setAturan({ materi: m }); };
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
          <span className="min-w-0 flex-1"><b className="block truncate text-base">{m.judul}</b><span className="block text-sm" style={{ color: 'var(--redup)' }}>{t('{n} soal, {k} sudah dikuasai', { n: m.soal.length, k: n })}</span></span>
        </button>
        {!m.bawaan && <button type="button" className="mp-btn polos kecil !min-h-0 !shadow-none" aria-label={t('Hapus {judul}', { judul: m.judul })} onClick={() => hapus(m)}>{t('Hapus')}</button>}
      </div>
    );
  };

  return (
    <div className="mp mp-app min-h-screen pb-24 pt-5 lg:pt-12" data-monopoli><div className="container-x">
      <GayaMonopoli/>
      {hasil ? <div className="mx-auto max-w-[960px]"><Hasil s={hasil.s} materi={hasil.materi} ingat={hasil.ingat} saat={hasil.saat} nama={atur.namaSyahadah ?? namaku} onNama={v => setAtur({ namaSyahadah: v })} member={member} onLagi={() => mulaiMain(hasil.materi)} onGanti={() => { setHasil(null); setBekal({ awal: null }); }}/></div> : <>
        <div className="lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-10">
          <img key={peta} src={sampul(peta)} alt="Talqeeh Boardgame" width="1600" height="900" fetchpriority="high" className="h-auto w-full rounded-2xl"/>
          <div>
            <h1 className="mt-6 font-display text-[1.75rem] font-semibold leading-tight text-ink md:text-4xl lg:mt-0">{t('Keliling Kairo sambil muraja\'ah')}</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-muted md:text-base">{t('Jawab soal imtihan untuk jalan di papan, singgah di tempat yang akrab buat Masisir, lalu sewa flat buat rumah belajarmu. Dirikan markaz, ambil alih rumah lawan, dan kuasai satu sisi papan untuk menang mendadak.')}</p>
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
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <Bagian judul={t('Pilih tokohmu')}>
              <Pilihan label={t('Putra atau putri')} nilai={!!atur.putri} daftar={[[false, t('Putra')], [true, t('Putri')]]} onPilih={v => setAtur({ putri: v })}/>
              <div className="mt-4 grid grid-cols-4 gap-2" role="radiogroup" aria-label={t('Pilih tokohmu')}>
                {KEKELUARGAAN.map(k => (
                  <button key={k.kode} type="button" role="radio" aria-checked={atur.kode === k.kode} data-tokoh={k.kode} aria-label={k.lengkap} className="mp-pilih !flex-col !gap-1 !px-1 !py-2" onClick={() => setAtur({ kode: k.kode })}>
                    <Tokoh3d rupa={{ kode: k.kode, putri: atur.putri }} size={74}/><span className="w-full truncate text-center text-xs font-medium">{k.nama}</span>
                  </button>
                ))}
              </div>
            </Bagian>
            <div className="grid content-start gap-10">
              <Bagian judul={t('Pilih keahlianmu')}>
                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t('Pilih keahlianmu')}>
                  {Object.entries(M.KEAHLIAN).map(([k, x]) => (
                    <button key={k} type="button" role="radio" aria-checked={(M.KEAHLIAN[atur.keahlian] ? atur.keahlian : M.KEAHLIAN_AWAL) === k} data-keahlian={k} className="mp-pilih !px-3 !py-2.5" onClick={() => setAtur({ keahlian: k })}>
                      <IkonPetak nama={x.gambar} className="h-10 w-10 shrink-0"/><span className="min-w-0"><b className="block text-[15px] font-semibold leading-tight">{t(x.nama)}</b><span className="mt-0.5 block text-[13px] leading-snug" style={{ color: 'var(--redup)' }}>{t(x.ket)}</span></span>
                    </button>
                  ))}
                </div>
              </Bagian>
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
        onSelesai={(s, ingat) => { bunyi('menang', atur.bisu); setHasil({ s, materi: main.materi, ingat, saat: Date.now() }); setIngatSemua(baca(KUNCI.ingat, {})); setMain(null); window.scrollTo(0, 0); }}/>}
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
