/* Talqeeh Boardgame (halaman /battle), dulu Arena Imtihan. Aturannya di src/monopoli.js, gambarnya di src/monopoli-art.jsx.
   Soalnya dari paket bawaan (gratis, tanpa masuk) atau dari muqarrar yang diunggah sendiri (member Library ke atas, memakai
   token AI). Muqarrar yang sudah jadi soal disimpan di perangkat, jadi main lagi tidak menyusun soal ulang.
   Mode duel yang lama tetap ada di /battle/duel (battle-page.jsx). */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { t, uiLang } from '../i18n.js';
import * as M from '../monopoli.js';
import * as P from '../monopoli-petualangan.js';
import * as H from '../monopoli-harian.js';
import { KabarHarian } from '../monopoli-harian.jsx';
import { KabarMisi, LembarMisi } from '../monopoli-rihlah.jsx';
import { PRESETS } from '../arena-paket.js';
import { bacaBerkas, artikanBacaan, generateAiQuiz } from '../arena-materi.js';
import { Papan, Wajah, namaKarakter, GayaMonopoli, hurufGame, IkonPetak, Logo } from '../monopoli-art.jsx';
import { Aturan, JUMLAH_ATURAN } from '../monopoli-aturan.jsx';
import { LAPIS_MUAT, Muat } from '../monopoli-muat.jsx';
import { SampulGame, sampul } from '../sampul-game.jsx';
import { bekalLobi, sudahMuat, tandaiMuat } from '../monopoli-muat.js';
import { alamat, alamatDada, alamatWajah } from '../monopoli-lembar.js';
import { cerita as ceritaTempat } from '../monopoli-cerita.js';
import { adaTempat, adeganUntuk } from '../monopoli-adegan.js';
import { KartuTiba, LayarAdegan, TentangPohon, WARNA_TINGKAT, TINGKAT as namaTingkat, PilihKabar, akibatKabar } from '../monopoli-layar.jsx';
import { PanelPemain, PilihGiliran, Pelat, Bulat, Lempar, PilihTempat, namaLantai } from '../monopoli-hud.jsx';
import { Kepala, InfoTempat, LembarHarga, LembarRumah, LembarIlmu, LembarPeringkat, LembarTokoh, LembarMenu } from '../monopoli-menu.jsx';
import { BEKAL, idKarakter } from '../monopoli-karakter.jsx';
import { lukisSendiri, rupaSendiri } from '../monopoli-sendiri.js';
import { rapikanRupa } from '../monopoli-rupa.js';
import { TombolChat, useChatBaru } from '../monopoli-obrolan.jsx';
import { Panggung, Lembar, useUkuran, masukLayar } from '../monopoli-panggung.jsx';
import { Bulat as TombolBulat, Lobi, Jumpa, Juara, Latar, Ruas, Skala } from '../monopoli-lobi.jsx';
import * as B from '../monopoli-bab.js';
import { HalamanBaca, TanyaPaham, kartuBab } from '../monopoli-baca.jsx';
import { LembarCepat, LembarSoal, Teks } from '../monopoli-soal.jsx';
import { soalCepat } from '../monopoli-cepat.js';
import { SAMBUNG, babMurajaah, muatHurufAyat, soalAyat } from '../monopoli-quran.js';
import { BALASAN, EMOT, KabarDaya, Semarak, ucapanBot, diumumkan, suaraSemarak } from '../monopoli-semarak.jsx';
import { bukaMusik, putarMusik, hentiMusik, redupMusik } from '../monopoli-pemutar.js';
import { serukan, siapkanSeruan, seruanSemarak, seruanEmot, seruanTiba } from '../monopoli-ucap.js';
import { PilihBekal, isiTalkhis } from '../monopoli-bekal.jsx';
import { Proses } from '../monopoli-proses.jsx';
import * as R from '../monopoli-ruang.js';
import { KARTU, koleksiLiontin, liontinKu, liontinLawan } from '../monopoli-liontin.js';
import { daduKu, koleksiDadu } from '../monopoli-isi-dadu.js';
import { AmbilKartu, LayarLiontin } from '../monopoli-liontin.jsx';
import { MasukRuang, kodeDiAlamat, useRuang } from '../monopoli-ruang.jsx';
import { useToko } from '../monopoli-toko.jsx';
import { LayarCoba, PUTARAN_COBA, cobaDiAlamat, kabarPotongan, mintaTiket, tombolPotongan, usePotongan } from '../monopoli-coba.jsx';
import { terminOn } from '../termin.js';
import { LayarPiala, batasPiala, kePiala, kirimUrutanFinal, pialaDiAlamat, setarakan, soalPiala } from '../monopoli-piala.jsx';
import { AjakanPiala } from '../piala-ajakan.jsx';
import { TawaranPembahasan, hargaTawaran } from '../monopoli-tawaran.jsx';
import { majukan } from '../susun-maju.js';
import { le } from '../monopoli-uang.js';
import { PETA, petaAda, petakPeta } from '../monopoli-peta.js';
import { petaTim, warnaTim } from '../kompetisi-art.jsx';
import { KEKELUARGAAN } from '../kompetisi-config.js';
import { namaPelajar } from '../syahadah.js';
import { predikat as hitungPredikat, kodeSyahadah, gambarSyahadahPapan, siapkanGambar } from '../syahadah-boardgame.js';

/* ── Simpanan di perangkat (didaftarkan sebagai data akun di src/auth.jsx) ── */
const KUNCI = { materi: 'talqeeh_monopoli_materi', ingat: 'talqeeh_monopoli_ingat', main: 'talqeeh_monopoli_main', atur: 'talqeeh_monopoli_atur', tokoh: 'talqeeh_monopoli_tokoh', ruang: 'talqeeh_monopoli_ruang' };
const MATERI_MAKS = 6;
const baca = (k, cadangan) => { try { return JSON.parse(localStorage.getItem(k)) ?? cadangan; } catch { return cadangan; } };
const tulis = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const BAWAAN = [...PRESETS.map(M.materiPaket), ...SAMBUNG];

/* ── Bunyi pendek 8-bit ── */
let ac = null;
const NADA = { benar: [523, 659, 784], salah: [220, 175], langkah: [440], dadu: [310, 250, 340, 270, 225, 300, 210], kocok: [205, 260, 190, 245], hadiah: [784, 988, 1175], beli: [392, 523], menang: [523, 659, 784, 1047], giliran: [587, 698], markaz: [523, 659, 784, 1047, 1319], rebut: [330, 440, 554, 740], awas: [880, 660, 880, 660], lagi: [659, 880, 1175], koin: [988, 1319], bayar: [392, 294], daya: [440, 587, 740, 988, 1319, 1760], emot: [880, 1319], muncul: [294, 440, 587] };
const bunyi = (nama, bisu) => {
  if (bisu) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    NADA[nama].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), mulai = ac.currentTime + i * 0.09;
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(['langkah', 'dadu', 'kocok'].includes(nama) ? 0.022 : 0.045, mulai); g.gain.exponentialRampToValueAtTime(0.0001, mulai + 0.13);
      o.connect(g).connect(ac.destination); o.start(mulai); o.stop(mulai + 0.14);
    });
  } catch {}
};

const TINGKAT = namaTingkat();

/* ── Adegan ── */
// Adegan untuk petak yang baru disinggahi: { kunci, apa } (lihat adeganUntuk di monopoli-adegan.js), atau null.
const cariAdegan = (s, giliran) => {
  const x = s.tiba, p = petakPeta(s.peta)[s.pemain[s.giliran].pos]; if (!x || x.jenis === 'timbang') return null;
  if (x.jenis === 'kejutan') { if (x.tumpuk || x.sakti) return null; const pilih = x.dua && x.selesai ? x.pilihanku : null; return pilih == null && x.selesai && x.dua ? null : { kunci: `${giliran}|k${x.nomor}|${pilih ?? ''}`, apa: { kejutan: x.nomor, pilih } }; }
  return adaTempat(p.nama) ? { kunci: `${giliran}|${p.nama}`, apa: { tempat: p.nama } } : null;
};
// Judul dan kalimatnya di pita bawah.
const tulisanAdegan = (s, { tempat, kejutan, pilih }) => {
  const malam = !!adeganUntuk({ tempat, kejutan, pilih })?.malam; if (tempat) return { judul: t(tempat), teks: ceritaTempat(tempat), malam };
  const k = M.KEJUTAN[kejutan]; return pilih == null ? { judul: t('Kejutan'), teks: t(k.teks), malam } : { judul: t(k.pilihan[pilih].teks), teks: t(k.pilihan[pilih].hasil), malam };
};

/* ── Panel bawah ── */
// Judul, isi, dan tombol untuk petak yang baru disinggahi. `manusia`: yang jalan bukan komputer.
const ceritaTiba = (s, kartuIlmu, manusia) => {
  const x = s.tiba, p = s.pemain[s.giliran], nama = x.petak != null && t(petakPeta(s.peta)[x.petak].nama), salah = x.sebab === 'salah', pemilik = x.pemilik != null && s.pemain[x.pemilik].nama;
  const tempat = (i) => t(petakPeta(s.peta)[i].nama);
  const kurang = x.sebab === 'uang' && t('Uangnya belum cukup.');
  const tutup = x.tutup?.length > 0 && <span className="block">{t('Uang tidak cukup, jadi {n} rumah belajar ditutup.', { n: x.tutup.length })}</span>;
  const keluar = x.bangkrut && <b className="block">{t('{nama} kehabisan uang dan keluar dari permainan.', { nama: p.nama })}</b>;
  const ramai = x.ramai && <span className="block">{t('Rumahnya lagi ramai, jadi biayanya dua kali lipat.')}</span>, nego = x.nego && !x.selesai && x.tanya && <b className="block">{t('Nego Kilat aktif: harganya tinggal separuh.')}</b>, kupon = x.kupon && !x.selesai && x.tanya && <b className="block">{t('Kupon Sewa terpakai di sini: harganya tinggal separuh.')}</b>;
  const murah = !x.selesai && x.kristal && <b className="block">{t('Kornisy Nil: harganya 10% lebih murah.')}</b>;
  const harga = (n, lunas) => <b className="mp-harga block w-fit" data-lunas={lunas || undefined}>{le(n)} LE</b>;
  return {
    timbang: () => [t('Dadumu {n}', { n: s.dadu[0] + s.dadu[1] }), <>{t('Turunnya di {tempat}.', { tempat: tempat((p.pos + s.dadu[0] + s.dadu[1]) % M.PETAK.length) })} {manusia ? t('Lempar ulang cuma bisa sekali.') : ''}</>],
    antre: () => [t("Masih antre di Syu'un"), x.benar === false ? t('Jawabannya belum benar. Coba lagi giliran depan.') : t('Dadunya belum kembar. Coba lagi giliran depan.')],
    mulai: () => [t('Mulai'), x.selesai ? t('{tempat} sekarang {l}.', { tempat: tempat(x.kena), l: namaLantai(s.milik[x.kena].lantai) }) : x.pilih ? t('Pilih rumah yang mau ditambah satu lantai.') : x.tanya ? t('Pas di garis awal! Jawab benar, lalu tambah satu lantai di rumahmu yang mana saja.') : salah ? t('Belum tepat, jadi lantainya belum bisa ditambah.') : t('Rebahan sebentar di garis awal.')],
    tramco: () => [t('Mahattah'), x.pilih ? t('Tramco siap berangkat. Mau turun di mana? Ongkosnya {n} LE.', { n: le(x.harga) }) : x.tanya ? t('Jawab benar, tramco mengantarmu ke petak mana saja. Ongkosnya {n} LE.', { n: le(x.harga) }) : salah ? t('Belum tepat, tramconya keburu jalan.') : t('Uang receh buat ongkosnya tidak ada.')],
    daurah: () => [t('Daurah'), x.selesai ? t('Daurahnya di {tempat}. Yang numpang di sana sekarang bayar {n} LE.', { tempat: tempat(x.kena), n: le(M.biayaMampir(s, x.kena)) }) : x.pilih ? t('Adakan daurah di salah satu rumahmu. Biaya mampirnya jadi {n} kali lipat.', { n: x.kali }) : x.tanya ? t('Jawab benar, lalu adakan daurah di rumahmu. Biaya mampirnya jadi {n} kali lipat.', { n: x.kali }) : salah ? t('Belum tepat, daurahnya batal.') : t('Belum ada rumah belajar untuk tempat daurahnya.')],
    kosong: () => (x.selesai ? [nama, t('Mabruk, rumah belajarmu dibuka! Yang numpang belajar patungan {n} LE.', { n: le(M.biayaMampir(s, x.petak)) })]
      : [nama, salah ? t('Belum tepat, jadi flatnya belum bisa disewa.') : <>{t('Masih kosong! Pilih tinggi rumahnya, lalu jawab soalnya.')} {kurang}{nego}{kupon}{murah}</>]),
    punyaku: () => (x.selesai ? [nama, t('Sekarang {l}. Yang numpang belajar patungan {n} LE.', { l: namaLantai(x.jadi), n: le(M.biayaMampir(s, x.petak)) })]
      : [nama, x.sebab === 'penuh' ? t('Markazmu sudah berdiri di sini. Aman, tidak bisa diambil alih.') : salah ? t('Belum tepat, jadi lantainya belum bisa ditambah.') : <>{x.pilihan?.[0]?.lantai === M.MARKAZ ? t('Rumahmu sudah 3 lantai. Jadikan markaz supaya tidak bisa diambil alih?') : t('Rumah belajar sendiri. Mau ditambah lantainya?')} {kurang}{nego}{kupon}{murah}</>]),
    mampir: () => [nama, x.selesai ? t(p.jenis === 'aku' ? 'Rumah ini sekarang punyamu. Yang numpang belajar patungan {n} LE.' : 'Rumah ini sekarang punya {nama}. Yang numpang belajar patungan {n} LE.', { nama: p.nama, n: le(M.biayaMampir(s, x.petak)) })
      : !x.lunas ? <>{t('Numpang belajar di rumah {nama}.', { nama: pemilik })}{ramai}{harga(x.harga)}{x.marmer && <b className="block">{t('Pelataran Azhar: biayanya 30% lebih murah.')}</b>}{manusia && <span className="block">{x.tanya && s.milik[x.petak].lantai < M.MARKAZ ? t('Jawab benar: bayar separuh, dan rumahnya boleh diambil alih.') : t('Jawab benar: bayar separuh.')}</span>}</>
      : <>{x.karneh ? t('Tunjukkan karneh Azhar, numpang di rumah {nama} gratis.', { nama: pemilik }) : x.tamu ? t('Jadi tamu kehormatan di rumah {nama}, numpangnya gratis.', { nama: pemilik }) : x.padam ? t('Rumah {nama} lagi mati listrik, jadi numpangnya gratis.', { nama: pemilik }) : <>{t('Patungan ke {nama}.', { nama: pemilik })}{x.benar ? ` ${t('Jawabannya benar, cukup separuh.')}` : ''}{ramai}{harga(x.dibayar, true)}</>}{x.tameng && <b className="block">{t('Rumahnya dikunci ganda, jadi tidak bisa diambil alih kali ini.')}</b>}{tutup}{x.talang && <span className="block">{t('Uangnya habis, jadi ditalangi kekeluargaan.')}</span>}{keluar}
        {manusia && x.tanya && <span className="block">{t('Jawab benar kalau mau mengambil alih rumahnya.')}</span>}{manusia && x.rebut && <span className="block">{x.rebut.boleh ? t('Mau diambil alih? Pemiliknya dibayar dua kali nilainya.') : t('Ambil alih butuh {n} LE.', { n: le(x.rebut.harga) })}</span>}</>],
    kartu: () => [t('Talaqqi'), <>{kartuIlmu && manusia && x.tanya ? <span className="mb-1.5 mt-1 block max-h-[30cqh] overflow-y-auto rounded-[16px] px-3.5 py-2.5" style={{ scrollbarWidth: 'thin', scrollbarColor: '#d9c793 transparent', background: '#fff' }}><b className="block"><Teks>{kartuIlmu.judul}</Teks></b>{kartuIlmu.arab && <Teks>{kartuIlmu.arab}</Teks>}<Teks>{kartuIlmu.isi}</Teks></span> : null}<b>{t('Dapat uang saku {n} LE.', { n: le(x.uang) })}</b> {x.tanya ? t('Jawab benar, dapat satu bekal.') : x.benar === false ? t('Belum tepat, bekalnya lain kali.') : ''}</>],
    kejutan: () => { if (x.tumpuk) return [t('Kejutan'), t('{nama} lagi memilih satu dari tiga kartu…', { nama: p.nama })]; if (x.sakti) return ceritaSakti(s, manusia, tempat); const k = M.KEJUTAN[x.nomor]; if (k.pilihan) { const o = k.pilihan[x.pilihanku]; return [t('Kejutan'), o ? <>{t(o.hasil)} <b>{akibatKabar(o).join(', ')}</b>{tutup}{keluar}</> : t(k.teks)]; } return [t('Kejutan'), <>{t(k.teks)} <b>{k.aksi ? (x.ditolak ? t('{nama} menunjukkan surat izin, jadi tidak kena.', { nama: s.pemain[s.milik[x.kena].p].nama }) : x.selesai ? (x.aksi === 'padam' ? t('{tempat} mati listrik.', { tempat: tempat(x.kena) }) : t('{tempat} berkurang satu lantai.', { tempat: tempat(x.kena) })) : x.sebab ? t('Belum ada rumah lawan yang bisa dipilih.') : '') : k.karneh ? t('Dapat 1 karneh.') : k.bantuan ? t('Dapat 1 bantuan.') : k.uang > 0 ? t('Dapat {n} LE.', { n: le(k.uang) }) : t('Bayar {n} LE.', { n: le(-k.uang) })}</b>{tutup}{keluar}</>]; },
    kitab: () => (x.selesai ? [t('Maktabah'), t('Diktat sudah di tangan. Bantuan bertambah 1.')] : [t('Maktabah'), <>{t('Fotokopi diktat dulu? Dapat 1 bantuan "buang 2 pilihan".')} {kurang}</>, t('Fotokopi, {n} LE', { n: le(x.harga) })]),
    syuun: () => [t("Syu'un"), <>{x.ngebut && <b className="block">{t('Kembar tiga kali berturut-turut, disuruh antre dulu.')}</b>}{x.bebas ? t('Kartu Bebas Antre terpakai, jadi langsung lolos.') : x.kenal ? t('Petugasnya kenal {nama}, jadi tidak perlu antre.', { nama: p.nama }) : t('Ngurus berkas, kata petugasnya: «bukroh!» Keluarnya dengan jawaban benar, dadu kembar, atau bayar {n} LE.', { n: le(M.biayaTebus(s)) })}</>],
  }[x.jenis]();
};
// Kartu Khusus yang baru diambil dari petak Kejutan, dan akibatnya.
const ceritaSakti = (s, manusia, tempat) => {
  const x = s.tiba, k = KARTU[x.sakti], aku = manusia && s.pemain[s.giliran].jenis === 'aku', lawan = x.sasaran != null && s.pemain[x.sasaran].nama, kena = x.kena != null && tempat(x.kena);
  const isi = { terbang: () => t('Pilih mau turun di mana.'), tukang: () => (x.selesai ? t('{tempat} sekarang {l}.', { tempat: kena, l: namaLantai(s.milik[x.kena].lantai) }) : t('Pilih rumah yang mau ditambah satu lantai.')),
    tukar: () => (x.ditolak ? t('Rumahnya digembok baja, jadi tidak bisa ditukar.') : x.selesai ? t('{milik} ditukar dengan {tempat}.', { milik: tempat(x.milikku), tempat: kena }) : t('Yang kamu lepas: {tempat}. Pilih rumah gantinya.', { tempat: tempat(x.milikku) })),
    jemput: () => (x.ditolak === 'bebas' ? t('{nama} punya kartu Bebas Antre, jadi lolos.', { nama: lawan }) : x.ditolak ? t('{nama} menunjukkan surat izin, jadi tidak kena.', { nama: lawan }) : t("{nama} ditahan di Syu'un.", { nama: lawan })),
    tantang: () => (x.benar ? t('Dapat {n} LE.', { n: le(M.TANTANGAN) }) : x.benar === false ? t('Belum tepat, hadiahnya lain kali.') : ''), }[x.sakti];
  return [t(k.nama), <>{(x.kena == null || k.simpan) && x.benar == null && `${t(k.ket)} `}{isi && <b>{isi()}</b>}{k.simpan && aku && <b>{t('Kartunya masuk ke tasmu.')}</b>}</>];
};
// Yang didapat kalau jawabannya benar, ditulis di atas soalnya.
const untukApa = (s, lantai) => {
  const x = s.tiba; if (s.fase === 'lempar') return t("Benar = keluar dari Syu'un dan boleh melempar."); if (x.sakti) return t('Benar = dapat {n} LE.', { n: le(M.TANTANGAN) });
  if (lantai) return x.jenis === 'kosong' ? t('Benar = sewa {l} di {tempat}.', { l: namaLantai(lantai), tempat: t(petakPeta(s.peta)[x.petak].nama) }) : t('Benar = {tempat} jadi {l}.', { l: namaLantai(lantai), tempat: t(petakPeta(s.peta)[x.petak].nama) });
  return { mampir: x.lunas ? t('Benar = boleh mengambil alih.') : t('Benar = cukup bayar separuh.'), kartu: t('Benar = dapat satu bekal.'), tramco: t('Benar = naik tramco.'), daurah: t('Benar = daurah di rumahmu.'), mulai: t('Benar = tambah satu lantai.') }[x.jenis];
};
const Kabar = ({ p, judul, children, tengah, aksi }) => (
  <>
    <div className="kabar-isi flex items-start gap-3" aria-live="polite">
      <span className="mp-wajah mp-wajah-besar" style={{ '--w': warnaTim(p.rupa.kode) }}><Wajah p={p}/></span>
      <div className="min-w-0 flex-1"><h2 className="mp-h text-lg leading-tight">{judul}</h2><div className="kabar-teks mt-0.5 text-sm leading-snug">{children}</div></div>
    </div>
    {tengah}{aksi && <div className="mp-aksi">{aksi}</div>}
  </>
);

/* ── Permainan ──
   `ruang` (monopoli-ruang.js) hanya ada kalau main bareng online: langkah di HP ini dikirim ke yang lain, dan langkah mereka diambil dari
   antreannya satu per satu sesudah animasi yang sebelumnya selesai. */
const Permainan = ({ awal, materi, ingatAwal, atur: aturku, setAtur, ruang, onKeluar, onSelesai, onArti, onHarian }) => {
  const [s, setS] = useState(awal), atur = ruang ? { ...aturku, cepat: false } : aturku; useRuang(ruang);
  const [undian, setUndian] = useState(() => !!ruang && ruang.game.n === 1), undi = !!s.undi || undian;
  const [posisi, setPosisi] = useState(() => awal.pemain.map(p => p.pos));
  const [soal, setSoal] = useState(null);
  const [lihat, setLihat] = useState(null);
  const layar = useUkuran(), pendek = layar.h < 560;   // `pendek`: HP yang dimiringkan
  const [guling, setGuling] = useState(null);   // dadu yang sedang berguling di papan
  const ingat = useRef(ingatAwal);
  const p = s.pemain[s.giliran], manusia = !['bot', 'jauh'].includes(p.jenis), jalan = !!guling || posisi[s.giliran] !== p.pos;
  const kunciGiliran = `${s.ronde}-${s.giliran}-${s.ekstra || 0}`;
  const [pesta, setPesta] = useState([]), [daya, setDaya] = useState([]), [ucap, setUcap] = useState(null), [incar, setIncar] = useState(-1);   // antrean pengumuman, kekuatan yang aktif, ucapan bot, dan petak yang sedang dipilih
  // Emotikon yang sedang tampil dan perasaan pemain sesudah kejadian terakhir, menurut nomor pemainnya.
  const [emot, setEmot] = useState({}), [rasa, setRasa] = useState({}), jam = useRef([]), nanti = (f, ms) => jam.current.push(setTimeout(f, ms)); useEffect(() => () => jam.current.forEach(clearTimeout), []);
  // Dadu dikocok di tengah papan: pemain selama menahan tombolnya, lawan komputer sebentar sebelum melempar.
  const jedaLempar = useRef(0), kocokan = manusia ? 0 : atur.cepat ? 0.3 : 0.55, gemeretak = useRef(0), kocok = (mulai) => { clearInterval(gemeretak.current); kendali.current?.kocok?.(mulai); if (mulai) { bunyi('kocok', atur.bisu); gemeretak.current = setInterval(() => bunyi('kocok', atur.bisu), 380); } }; useEffect(() => () => clearInterval(gemeretak.current), []);
  // Seruan amiyah Mesir dengan suara putra atau putri menurut karakternya (monopoli-ucap.js). Bisa dimatikan sendiri di menu.
  const seru = (kata, i, penting) => serukan(kata, s.pemain[i ?? s.giliran], { bisu: atur.bisu || atur.seruan === false, penting });
  useEffect(() => { if (!atur.bisu && atur.seruan !== false) siapkanSeruan(s.pemain); }, [atur.bisu, atur.seruan]);
  const sementara = (atur, i, isi, ms) => { atur(a => ({ ...a, [i]: isi })); nanti(() => atur(a => { if (a[i] !== isi) return a; const { [i]: _, ...b } = a; return b; }), ms); };
  const kirimEmot = (i, e) => { sementara(setEmot, i, { teks: e.teks(), muka: e.muka }, 2400); kendali.current?.emot?.(i, e.muka, e.gerak); bunyi('emot', bisu); const k = seruanEmot(e.kode); if (k) seru(k, i, true); };
  const terimaEmot = useRef(null); terimaEmot.current = (i, kode) => { if (Object.hasOwn(EMOT, kode)) kirimEmot(i, EMOT[kode]); }; useEffect(() => { if (ruang) ruang.onEmot = (i, kode) => terimaEmot.current(i, kode); }, []);
  // Pesan chat tampil sebentar di samping pemainnya.
  useChatBaru(ruang, (baru) => { for (const c of baru) { const k = ruang.game?.kursi.indexOf(c.id) ?? -1; if (k >= 0 && !ruang.dibisukan.has(c.id)) sementara(setEmot, ruang.layarDari(k), { teks: c.teks, muka: 'senang', chat: c.no }, 5200); } });
  const emotKu = (e) => { kirimEmot(0, e); window.logFunnel?.('arena', 'emot'); if (ruang) return ruang.emot(e.kode); const bot = s.pemain.map((x, i) => i).filter(i => s.pemain[i].jenis === 'bot' && !s.pemain[i].keluar); if (bot.length) nanti(() => kirimEmot(bot[Math.floor(Math.random() * bot.length)], BALASAN[e.balas]), 1100); };
  const catatRasa = (a, b) => b.pemain.forEach((x, i) => { const y = a.pemain[i], beda = x.uang - y.uang, r = x.benar > y.benar ? 'berbinar' : x.jawab > y.jawab ? 'sedih' : beda >= 1500 ? 'senang' : beda <= -4000 ? 'kaget' : beda <= -1500 ? 'kesal' : null; if (r) sementara(setRasa, i, r, 2800); });
  // Semua perubahan permainan lewat sini, supaya kejadian besarnya ikut diumumkan.
  const [kabarMisi, setKabarMisi] = useState([]), misi = P.misiKini(s);   // misi petualangan yang baru selesai, dan kemajuan semuanya
  // Kabar soal lama hanya tampil kalau tidak ada kabar lain, supaya misi yang selesai tidak menunggu lama.
  const kabariHarian = (kabar) => { if (kabar.length) setKabarMisi(a => { const b = [...a, ...kabar.map(harian => ({ harian }))]; return b.filter((x, i) => x.harian?.jenis !== 'lunas' || i === b.length - 1); }); };
  const terapkan = (mentah) => { if (mentah === s) return; const b = P.catat(s, mentah), jadi = P.misiBaru(s, b).filter(m => !m.akhir); if (jadi.length) setKabarMisi(a => [...a, ...jadi]); kabariHarian(onHarian((t, hari, n) => H.catatLangkah(t, s, b, hari, n))); catatRasa(s, b); const k = M.kejadian(s, b).filter(diumumkan), u = ucapanBot(s, b), d = [...M.dayaAktif(s, b), ...M.nyalaBaru(s, b).map(x => ({ ...x, pegang: true }))]; if (d.length) setDaya(a => [...a, ...d]); if (k.length) setPesta(a => [...a, ...k]); if (u) setUcap(u); const ulang = b.ulang !== s.ulang; if (b.dadu && ((b.dadu !== s.dadu && s.fase === 'lempar') || ulang)) { setGuling([...b.dadu]); jedaLempar.current = kocokan || (ulang ? 0.3 : 0); if (manusia && s.ronde % 2 === 1 && !s.ekstra) seru('yalla'); if (kocokan) bunyi('kocok', atur.bisu); nanti(() => bunyi('dadu', atur.bisu), kocokan * 1000 + 380); } if (b.tiba?.hadiah && !s.tiba?.hadiah) setTimeout(() => bunyi('hadiah', atur.bisu), 350); setS(b); };
  const maju = (b) => { terapkan(b); if (b !== s) ruang?.langkah(b); };
  /* Adegan di tengah papan: tiap Kejutan, hasil pilihannya, dan tiap tempat waktu pertama kali disinggahi pemain di HP ini. Selama
     diputar, panel, giliran komputer, dan uangnya menunggu. Kejutan lawan ikut diputar kecuali lawannya dipercepat. */
  const [siap3d, setSiap3d] = useState(false), buku = useRef(false), singgahi = useRef(new Set()), adegan = undi || jalan || s.fase !== 'tiba' ? null : cariAdegan(s, kunciGiliran), [ditonton, setDitonton] = useState(() => (awal.fase === 'tiba' ? cariAdegan(awal, `${awal.ronde}-${awal.giliran}-${awal.ekstra || 0}`)?.kunci : null));
  const nonton = !!adegan && adegan.kunci !== ditonton && siap3d && atur.adegan !== false && !ruang?.beku && !buku.current && (adegan.apa.tempat ? manusia && !singgahi.current.has(adegan.kunci.split('|')[1]) : manusia || (!atur.cepat && adegan.apa.pilih == null));
  useEffect(() => {
    if (!nonton) return; const { kunci, apa } = adegan, usai = () => { if (apa.tempat) singgahi.current.add(apa.tempat); setDitonton(kunci); };
    kendali.current.adegan(apa, s.giliran, usai, n => bunyi(n, atur.bisu)); const id = setTimeout(() => kendali.current?.lewati(), 9000), jaga = setTimeout(usai, 9600); return () => { clearTimeout(id); clearTimeout(jaga); };
  }, [nonton && adegan.kunci]);
  const umum = !jalan && !nonton && pesta[0], kabarDaya = !jalan && !nonton && !umum && daya[0];
  // Belajarnya per bab: dibaca dulu, lalu tiap ganti putaran ditanya sudah paham atau belum (monopoli-bab.js).
  const bab = useMemo(() => (awal.belajar ? B.daftarBab(materi, awal.rondeMaks) : []), [materi]), adaBab = bab.length > 0 && !!s.belajar, tenang = !jalan && !nonton && !umum && !kabarDaya && !undi;
  // Main online: bacaannya terbuka selagi yang lain jalan, dan tetap terbuka walau papannya berubah di belakangnya.
  const putaranku = ruang && s.fase !== 'selesai' ? { ...s, fase: 'lempar' } : s, belajar = adaBab && (B.harusBaca(putaranku) || B.harusTanya(putaranku)); buku.current = belajar && (tenang || (!!ruang && buku.current));
  const membaca = buku.current && B.harusBaca(putaranku), ditanya = buku.current && !membaca;
  const daftar = useMemo(() => (adaBab ? kartuBab(s, bab) : M.daftarKartu(materi)), [materi, s.belajar?.bab, s.belajar?.paham.length]);
  const cepat = atur.cepat ? 0.35 : 1, bisu = atur.bisu, N = M.PETAK.length, petak = petakPeta(s.peta);
  const [tokoh, setTokoh] = useState(null), lihatTokoh = (n, tab) => setTokoh({ n, tab: typeof tab === 'string' ? tab : undefined }), kendali = useRef(null);   // tokoh yang sedang dilihat infonya, dan zoom papannya
  // Lembar yang terbuka: menu, rumah, harga, ilmu, peringkat, aturan, bab, pohon. Yang dibuka dari menu punya panah kembali.
  const [buka, setBuka] = useState(null), [dariMenu, setDariMenu] = useState(false), tutup = () => { setBuka(null); setDariMenu(false); }, penonton = manusia ? s.giliran : 0;

  // Tersimpan tiap langkah, jadi permainan bisa dilanjutkan kapan saja.
  useEffect(() => { if (ruang) tulis(KUNCI.ruang, { ...baca(KUNCI.ruang, {}), waktu: Date.now(), g: ruang.game?.g, belajar: s.belajar, salah: s.salah }); else if (!materi.piala) tulis(KUNCI.main, s.fase === 'selesai' ? null : s); if (s.fase === 'selesai') onSelesai(s, ingat.current); }, [s]);

  useEffect(() => { if (!umum) return; bunyi(suaraSemarak(umum), bisu); const k = seruanSemarak(umum); if (k) seru(k.kata, k.siapa, true); if (!bisu) { try { navigator.vibrate?.(umum.jenis === 'menang' ? [60, 40, 120] : 45); } catch {} } }, [umum]);
  useEffect(() => { if (kabarDaya?.pegang) bunyi('koin', bisu); else if (kabarDaya) { bunyi('daya', bisu); seru('gamid', kabarDaya.siapa); } }, [kabarDaya]);
  // Musik latar: satu lagu per map, lebih cepat di Musim Imtihan.
  const musim = M.musimImtihan(s); useEffect(() => { if (atur.musik) putarMusik(petaAda(s.peta), musim); else hentiMusik(); }, [atur.musik, s.peta, musim]);
  useEffect(() => hentiMusik, []); useEffect(() => redupMusik(!!umum), [!!umum]);
  useEffect(() => { if (!ucap || jalan || nonton) return; kendali.current?.emot?.(ucap.siapa, ucap.muka); const id = setTimeout(() => setUcap(null), 2400); return () => clearTimeout(id); }, [ucap, jalan, nonton]);
  useEffect(() => { if (!guling) return; const id = setTimeout(() => setGuling(null), 1350 + jedaLempar.current * 1000); return () => clearTimeout(id); }, [guling]);
  // Pion berjalan petak demi petak sesudah dadunya berhenti; kalau naik tramco, jalannya lebih cepat.
  useEffect(() => {
    if (!jalan || guling) return;
    const id = setTimeout(() => { bunyi('langkah', bisu); setPosisi(a => a.map((x, i) => (i === s.giliran ? (x + 1) % N : x))); }, s.jalan?.cepat ? 95 : manusia ? 230 : 230 * Math.max(cepat, 0.5));
    return () => clearTimeout(id);
  }, [posisi, s, guling, bisu, cepat]);

  // Yang dipanggil ke Syu'un oleh kartu pemain lain pindah tanpa berjalan.
  useEffect(() => { setPosisi(a => (a.some((x, i) => i !== s.giliran && x !== s.pemain[i].pos) ? a.map((x, i) => (i === s.giliran ? x : s.pemain[i].pos)) : a)); }, [s]);

  // Giliran lawan komputer.
  const peran = !ruang ? (manusia ? 'aku' : 'bot') : jalan || nonton || umum || undi ? '' : ruang.jalankan(s);   // online: 'bot' dan 'wakil' hanya di HP pemimpinnya
  useEffect(() => {
    if (!['bot', 'wakil'].includes(peran) || jalan || nonton || umum || (belajar && !ruang) || undi || s.fase === 'selesai') return;
    const id = setTimeout(() => { const b = peran === 'wakil' ? R.langkahWakil(s, Math.random) : M.langkahBot(s, Math.random); if (Object.values(b.milik).some((m, i) => m !== Object.values(s.milik)[i]) && b.fase === 'tiba') bunyi('beli', bisu); maju(b); }, (s.fase === 'lempar' ? 800 : s.tiba.dua ? 2200 : s.tiba.selesai || !(s.tiba.tanya || s.tiba.pilih) ? 1500 : 1050) * cepat);
    return () => clearTimeout(id);
  }, [s, jalan, nonton, umum, belajar, undi, cepat, bisu, peran]);
  // Langkah dari HP lain, satu per satu. Kalau ketinggalan jauh, papannya langsung ke keadaan terakhir tanpa animasi.
  useEffect(() => {
    if (!ruang || jalan || nonton || umum || undi) return; const x = ruang.ambil(); if (!x) return;
    const b = { ...x.s, belajar: s.belajar, salah: s.salah }; setSoal(null); if (!x.lompat) return terapkan(b);
    setGuling(null); setPesta([]); setPosisi(b.pemain.map(q => q.pos)); setDitonton(b.fase === 'tiba' ? cariAdegan(b, `${b.ronde}-${b.giliran}-${b.ekstra || 0}`)?.kunci : null); setS(b);
  });
  useEffect(() => { ruang?.kabari(membaca || ditanya ? 'baca' : soal ? 'soal' : 'main'); }, [membaca, ditanya, !!soal]);
  // Giliranku tidak boleh menahan yang lain terlalu lama: kalau waktunya habis, dilewatkan. Soal yang sudah dijawab tetap dihitung.
  const terjawab = useRef(null), sisaWaktu = ruang && peran === 'aku' ? Math.ceil(ruang.sisaWaktu / 1000) : null, habis = sisaWaktu != null && sisaWaktu <= 0;
  useEffect(() => { if (!habis) return; if (soal && terjawab.current != null) return selesaiSoal(terjawab.current); setSoal(null); maju(R.langkahWakil(s, Math.random)); }, [habis]);
  useEffect(() => { if (ruang && peran === 'aku' && s.fase === 'lempar' && !bisu) { try { navigator.vibrate?.(60); } catch {} } }, [peran, kunciGiliran]);
  useEffect(() => { if (s.fase === 'tiba' && !jalan && !nonton) { const x = s.tiba, k = seruanTiba(s); if (k) seru(k.kata, k.siapa); if (x.dibayar) bunyi('bayar', bisu); else if (x.uang > 0 && x.benar == null) bunyi('koin', bisu); setIncar(x.pilih ? Math.max(M.botPilih(s), x.pilih.petak[0]) : -1); } }, [s, jalan, nonton]);
  useEffect(() => { if (manusia && s.fase === 'lempar' && !undi && !belajar) bunyi('giliran', bisu); }, [kunciGiliran, undi, belajar]);

  const bukaSoal = (lantai) => { terjawab.current = null; const tingkat = M.tingkatSoal(s, lantai), dariBab = adaBab ? B.soalBab(s, bab) : null, i = M.pilihSoal(materi.soal, ingat.current, tingkat, Math.random, batasPiala(materi, ingat.current, dariBab) || dariBab, H.hariIni()); const cepat = !!lantai || s.tiba?.jenis === 'mulai', q = materi.soal[i]; setSoal({ i, tingkat, lantai, untuk: untukApa(s, lantai), lama: !materi.piala && !s.giliran && M.utang(ingat.current[i], H.hariIni()), q: materi.piala ? soalPiala(materi, i, cepat) : materi.sambung ? soalAyat(q, tingkat, cepat) : cepat ? soalCepat(q, tingkat) : M.acakPilihan(q) }); };   // membangun: soal cepat
  const catat = (benar) => {
    terjawab.current = benar;
    bunyi(benar ? 'benar' : 'salah', bisu); seru(benar ? 'bravo' : 'maalesh', (s.giliran + 1) % s.pemain.length, true);   // yang menyemangati pemain sesudahnya
    const lama = ingat.current[soal.i], baru = M.catatSoal(ingat.current, soal.i, benar, H.hariIni());
    // Jawaban teman yang ikut main di HP ini tidak mengubah penguasaan pemilik akun, hanya mencegah soalnya langsung terulang.
    if (s.giliran) baru[soal.i] = { t: baru[soal.i].t, k: lama?.k ?? 1, ...(lama?.s && { s: lama.s }) };
    ingat.current = baru;
    if (!materi.pinjam) tulis(KUNCI.ingat, { ...baca(KUNCI.ingat, {}), [materi.id]: baru });   // materi kiriman teman tidak disimpan
    if (benar && soal.lama) kabariHarian(onHarian(H.catatLunas));
  };
  const selesaiSoal = (benar) => {
    const lanjut = M.jawab(B.catatBelajar(s, soal.i, benar), benar, soal.lantai); if (benar && lanjut.tiba?.selesai) { bunyi('beli', bisu); seru('mabruk', (s.giliran + 1) % s.pemain.length); }
    maju(benar || s.giliran ? lanjut : { ...lanjut, salah: [...new Set([...(s.salah || []), soal.i])] });
    setSoal(null);
  };

  const memilih = manusia && s.fase === 'lempar' && !jalan && !undi && !belajar, tuju = {}, dapat = s.dadu && jalan && !s.jalan?.tramco ? s.dadu[0] + s.dadu[1] : 0, tujuan = jalan && !guling ? p.pos : -1;
  const timbang = s.fase === 'tiba' && s.tiba.jenis === 'timbang' && !guling && (p.pos + s.dadu[0] + s.dadu[1]) % N; if (timbang !== false) tuju[timbang] = '';
  if (tujuan >= 0) tuju[tujuan] = '';
  // Memilih tempat: tujuan tramco, tempat daurah, atau rumah lawan yang kena kartu.
  const bidik = manusia && s.fase === 'tiba' && !jalan && !nonton && !s.tiba.selesai && s.tiba.pilih, diincar = bidik && bidik.petak.includes(incar) ? incar : -1;
  if (bidik) for (const i of bidik.petak) tuju[i] = bidik.aksi === 'tramco' || !s.milik[i] ? '' : `${le(M.biayaMampir(s, i))} LE`;
  const tanda = {};
  if (s.daurah && s.milik[s.daurah.petak]) tanda[s.daurah.petak] = { teks: `${s.daurah.kali}x`, latar: '#ffc531' };
  for (const i of Object.keys(s.milik)) if (M.padam(s, i)) tanda[i] = { teks: t('Gratis'), latar: '#a9e3c1' };
  const awas = M.ancaman(s); for (const x of awas) tanda[x.petak] = { teks: '!', latar: '#cf3d2b', huruf: '#ffffff', awas: true };
  for (const i of Object.keys(tanda)) if (tuju[i]) tanda[i].naik = true;   // label biaya sudah ada di bawahnya
  const fokus = [diincar >= 0 ? diincar : posisi[s.giliran]]; if (memilih || guling) fokus.push((posisi[s.giliran] + 7) % N); else if (tujuan >= 0) fokus.push(tujuan); else if (timbang !== false) fokus.push(timbang);
  const [judul, cerita, labelAmbil] = s.fase === 'tiba' ? ceritaTiba(s, daftar.length ? daftar[(s.tiba.nomor || 0) % daftar.length] : null, manusia) : [];
  const beliTebus = () => { bunyi('bayar', bisu); maju(M.tebus(s)); }, beli = (b) => { bunyi('beli', bisu); seru('mabruk', (s.giliran + 1) % s.pemain.length); maju(b); }, x = s.tiba, utang = x?.jenis === 'mampir' && !x.lunas, bisaPilih = s.fase === 'tiba' && (x.boleh || !!x.tanya || !!bidik || (!x.selesai && !!x.rebut?.boleh));
  const hadiah = (x?.hadiah || (memilih && s.hadiahBaru)) && <span className="mp-hadiah" data-hadiah={x?.hadiah || s.hadiahBaru}><IkonPetak nama={BEKAL[x?.hadiah || s.hadiahBaru][0]} className="h-6 w-6"/>{t('Dapat bekal: {nama}', { nama: BEKAL[x?.hadiah || s.hadiahBaru][1]() })}</span>;
  // Seluruh papan selalu kelihatan dan memenuhi layar; pemain dan tombolnya di sudut yang kosong.
  const sisa = pendek ? { atas: 4, bawah: 4, kiri: layar.w < 740 ? 64 : 20, kanan: layar.w < 740 ? 76 : 28 } : { atas: 16, bawah: 14, kiri: 24, kanan: 24 };
  const langkah = {}; if (memilih && !p.antre) for (let i = 2; i <= 12; i++) langkah[(p.pos + i) % N] = i;
  // Kartu Talaqqi atau Kejutan tampil di tengah; kalau pemainnya harus memilih, kartunya di kiri dan pilihannya di kanan.
  const kartu = s.fase === 'tiba' && !jalan && !nonton && ['kartu', 'kejutan'].includes(x.jenis) && !x.tumpuk && (x.sakti ? x.kena == null : !x.selesai) && x.benar == null, mengambil = manusia && s.fase === 'tiba' && !jalan && !nonton && !!x.tumpuk, W = layar.w / 2;
  const ruangKartu = !manusia ? { atas: pendek ? 24 : 120, bawah: pendek ? 24 : 170 } : pendek ? { atas: 60, bawah: 40, kiri: W - 224, kanan: W + 58 } : { atas: 140, bawah: 120, kiri: W - 350, kanan: W + 90 };
  const kepala = { onTutup: tutup, onBalik: dariMenu ? () => setBuka('menu') : undefined };
  // Yang sedang dilakukan teman yang dapat giliran, di HP-nya sendiri.
  const tunggu = p.jenis !== 'jauh' || jalan || nonton || ruang.beku ? null : ruang.terputus(s.giliran) ? t('Sambungannya putus. Sebentar lagi gilirannya dijalankan komputer.') : { baca: t('Lagi baca materinya…'), belum: t('Lagi baca materinya…'), soal: t('Lagi jawab soal…') }[ruang.sedang(s.giliran)];
  const mode = memilih ? 'lempar' : jalan || !manusia ? 'pita' : 'kartu';

  return (
    <div className="absolute inset-0 select-none overflow-hidden" data-monopoli-main data-peta-main={petaAda(s.peta)} style={{ touchAction: 'manipulation', '--alas': PETA[petaAda(s.peta)].latar, '--tua': PETA[petaAda(s.peta)].tua }} data-undi={undi || undefined} data-nonton={nonton || undefined} data-online={ruang?.kode} data-langkah={ruang?.game?.n}>
      <Papan s={s} posisi={posisi} tuju={tuju} pilih={bidik ? diincar : timbang !== false ? timbang : tujuan} tanda={tanda} langkah={langkah} fokus={fokus} seluruh sisa={sisa} kocokan={kocokan || undefined} onPetak={i => (bidik && bidik.petak.includes(i) ? setIncar(i) : setLihat(i))} onTokoh={lihatTokoh} kendali={kendali} nonton={nonton} onSiap3d={setSiap3d}/>
      {nonton && <LayarAdegan key={adegan.kunci} {...tulisanAdegan(s, adegan.apa)} onLewati={() => kendali.current?.lewati()}/>}
      {kartu && <KartuTiba key={kunciGiliran} tiba={x} ruang={ruangKartu}/>}

      <header className="mp-atas">
        <Pelat s={s} bab={adaBab ? [(s.belajar.bab ?? bab.length - 1) + 1, bab.length] : null} onBab={() => setBuka('bab')} onPohon={() => setBuka('pohon')} misi={misi.length ? [misi.filter(m => m.selesai).length, misi.length] : null} onMisi={() => setBuka('misi')} menu={<Bulat data-menu aria-label={t('Menu')} onClick={() => setBuka('menu')}><IkonPetak nama="menu"/></Bulat>}>
          {!ruang && s.pemain.some(x => x.jenis === 'bot') && <Bulat data-cepat aria-pressed={!!atur.cepat} aria-label={t('Percepat giliran lawan')} onClick={() => setAtur({ cepat: !atur.cepat })}>{atur.cepat ? '2x' : '1x'}</Bulat>}
          {ruang && <TombolChat ruang={ruang} giliranku={memilih}/>}
          <Bulat data-seluruh aria-label={t('Lihat seluruh papan')} onClick={() => kendali.current?.pas()}><IkonPetak nama="peta"/></Bulat>
        </Pelat>
      </header>
      <PanelPemain s={s} awas={awas} ucap={{ ...(!jalan && ucap ? { [ucap.siapa]: ucap } : {}), ...emot }} rasa={rasa} putus={ruang && !ruang.beku ? i => ruang.terputus(i) : undefined} onTokoh={lihatTokoh} onEmot={undi ? null : emotKu}/>
      {ruang && (ruang.beku && s.fase !== 'selesai' ? <p className="mp-sambung" role="status">{t('Sambunganmu putus, lagi nyambung ulang…')}</p> : sisaWaktu != null && sisaWaktu <= 20 && <p className="mp-sambung" role="status" data-sisa={sisaWaktu}>{t('Giliranmu dilewati dalam {n} detik', { n: Math.max(0, sisaWaktu) })}</p>)}
      {!!dapat && !guling && !umum && <div className="mp-angka-dadu" data-dadu={s.dadu.join('+')} role="status"><b>{dapat}</b>{s.dadu[0] === s.dadu[1] && <span>{s.lagi ? t('Kembar, main lagi!') : t('Kembar!')}</span>}</div>}

      {!undi && !nonton && !(mengambil && !umum && !kabarDaya) && <section className="mp-bawah" data-panel data-mode={mode} data-kartu={kartu || undefined} data-guling={guling ? '' : undefined} data-beku={ruang?.beku || undefined}>
        {memilih ? (
          <div className="mp-lempar-luar">{hadiah}<Lempar key={kunciGiliran} s={s} onLempar={(u, pihak) => maju(M.lempar(s, M.tenagaAcak(s, u, Math.random), pihak))} onSoal={() => bukaSoal()} onTebus={() => beliTebus()} onKocok={kocok}/></div>
        ) : jalan ? <Kabar p={p} judul={guling ? t('{nama} melempar dadu', { nama: p.nama }) : s.jalan?.tramco ? t('Tramco berangkat!') : s.tiba?.ngebut && !s.tiba.kenal ? t("Disuruh antre ke Syu'un!") : t('{nama} maju {n} petak', { nama: p.nama, n: s.jalan?.langkah || 0 })}>{guling ? t('Dapat berapa, ya?') : s.jalan?.tramco ? t('{nama} turun di {tempat}.', { nama: p.nama, tempat: t(petak[p.pos].nama) }) : t('Menuju {tempat}.', { tempat: t(petak[p.pos].nama) })}{s.jalan?.lewatMulai && !guling && <> <b>{t('Lewat Mulai, kiriman dari rumah masuk {n} LE.', { n: le(s.jalan.dikirim ?? M.kiriman(s, s.giliran)) })}</b></>}</Kabar>
          : s.fase === 'tiba' ? (
            <Kabar p={p} judul={judul} tengah={<>{manusia && x.dua && !x.selesai && <PilihKabar s={s} onPilih={i => maju(M.pilihKabar(s, i))}/>}{bidik && <PilihTempat s={s} bidik={bidik} incar={diincar} petak={petak} onIncar={setIncar}/>}
              {manusia && x.tanya?.pilihan && <div className="mt-2.5 flex gap-2" data-pilih-lantai>{x.pilihan.map((q, i) => <button key={q.lantai} type="button" className="mp-tingkat" data-ambil={i === x.pilihan.filter(a => a.harga <= p.uang).length - 1 ? '' : undefined} data-bangun={q.lantai} disabled={q.harga > p.uang} style={{ background: WARNA_TINGKAT[q.tingkat - 1] }} onClick={() => bukaSoal(q.lantai)}><IkonPetak nama={q.lantai === M.MARKAZ ? 'markaz' : 'rumah'} className="mb-1 h-8 w-8" style={{ transform: `scale(${0.7 + Math.min(q.lantai, 3) * 0.13})` }}/><b>{namaLantai(q.lantai)}</b><span className="harga">{le(q.harga)} LE</span><span>{t('soal {x}', { x: TINGKAT[q.tingkat - 1].toLowerCase() })}</span></button>)}</div>}</>} aksi={manusia && <>
              {x.tanya?.tingkat && <button type="button" className="mp-btn hijau flex-1" data-tanya onClick={() => bukaSoal()}>{t('Jawab soal')}</button>}
              {utang && p.karneh > 0 && <button type="button" className="mp-btn rapat" data-karneh onClick={() => beli(M.bayarSaja(s, true))}><IkonPetak nama="karneh" className="h-6 w-6"/>{t('Karneh')}</button>}
              {utang && <button type="button" className="mp-btn polos rapat" data-bayar onClick={() => maju(M.bayarSaja(s))}>{t('Bayar saja')}</button>}
              {x.boleh && <button type="button" className="mp-btn hijau flex-1" data-ambil onClick={() => beli(M.ambil(s))}>{labelAmbil}</button>}
              {!x.selesai && x.rebut?.boleh && <button type="button" className="mp-btn flex-1" data-rebut onClick={() => beli(M.rebut(s))}>{t('Ambil alih, {n} LE', { n: le(x.rebut.harga) })}</button>}
              {bidik && <button type="button" className="mp-btn hijau flex-1" data-bidik disabled={diincar < 0} onClick={() => beli(M.pilihPetak(s, diincar))}>{{ tramco: t('Naik tramco'), daurah: t('Adakan di sini'), padam: t('Matikan listriknya'), bongkar: t('Bongkar lantainya'), bangun: t('Tambah lantai'), tukang: t('Tambah lantai gratis'), tukar: t('Tukar rumahnya') }[bidik.aksi]}</button>}
              {x.jenis === 'timbang' && <><button type="button" className="mp-btn hijau flex-1" data-lanjut onClick={() => maju(M.terimaDadu(s))}>{t('Maju {n} petak', { n: s.dadu[0] + s.dadu[1] })}</button><button type="button" className="mp-btn flex-1" data-lempar-ulang onClick={() => maju(M.ulangDadu(s, Math.random()))}>{t('Lempar ulang')}</button></>}
              {!utang && x.jenis !== 'timbang' && !x.tumpuk && !(x.dua && !x.selesai) && <button type="button" className={`mp-btn ${bisaPilih ? 'polos' : 'hijau flex-1'} ${x.tanya?.pilihan ? 'flex-1 rapat' : ''}`} data-lanjut onClick={() => maju(M.lanjut(s))}>{bisaPilih ? t('Lewati') : s.menang ? t('Lihat hasilnya') : s.lagi && !p.keluar && !p.antre ? t('Lempar lagi!') : t('Selesai giliran')}</button>}
            </>}>{cerita}{hadiah}{tunggu && <span className="block" data-tunggu>{tunggu}</span>}</Kabar>
          ) : <Kabar p={p} judul={p.nama}>{tunggu ? <span data-tunggu>{tunggu}</span> : p.antre ? t("Lagi antre di Syu'un.") : t('siap-siap melempar dadu…')}</Kabar>}
      </section>}
      {undi && <PilihGiliran s={s} bisu={bisu} bunyi={bunyi} nomorku={undian ? (s.pemain.length - s.duluan) % s.pemain.length : null} onPilih={k => (undian ? setUndian(false) : setS(a => M.tentukanGiliran(a, k)))}/>}
      {mengambil && !umum && !kabarDaya && !soal && !ruang?.beku && <AmbilKartu key={kunciGiliran} n={x.tumpuk.length} onAmbil={k => { bunyi('muncul', bisu); maju(M.ambilKartu(s, k)); }}/>}
      {kabarDaya && <KabarDaya key={`${kabarDaya.pegang ? 'p' : 'd'}${kabarDaya.n}`} x={kabarDaya} s={s} cepat={atur.cepat} onSelesai={() => setDaya(a => a.slice(1))}/>}
      {kabarMisi[0] && !umum && !jalan && !nonton && !soal && !kabarDaya && React.createElement(kabarMisi[0].harian ? KabarHarian : KabarMisi, { key: kabarMisi[0].harian ? `h-${kabarMisi[0].harian.jenis}-${kabarMisi.length}` : kabarMisi[0].jenis, k: kabarMisi[0].harian, m: kabarMisi[0], onSelesai: () => setKabarMisi(a => a.slice(1)) })}
      {umum && <Semarak key={`${umum.jenis}-${umum.siapa}-${umum.petak}-${pesta.length}`} x={umum} s={s} cepat={atur.cepat} onSelesai={() => setPesta(a => (a[0] === umum ? a.slice(1) : a))}/>}
      {soal && <Lembar label={t('Soal')} jenis={soal.q.cepat ? 'cepat' : 'soal'}>{React.createElement(soal.q.cepat ? LembarCepat : LembarSoal, { key: kunciGiliran, soal: soal.q, pemain: p, tingkat: soal.tingkat, untuk: soal.untuk, lama: soal.lama, onBantuan: () => { const b = M.pakaiBantuan(s); setS(b); if (b !== s) ruang?.langkah(b); }, onJawab: catat, onSelesai: selesaiSoal })}</Lembar>}
      {membaca && <HalamanBaca judul={materi.judul} bab={bab} n={s.belajar.bab} paham={s.belajar.paham} ulang={s.belajar.ulang > 0} onSelesai={() => setS(a => B.sudahBaca(a))} onKeluar={onKeluar} onArti={onArti}/>}
      {ditanya && !soal && <Lembar label={t('Sudah paham bab ini?')} jenis="paham"><TanyaPaham p={s.pemain[0]} putaran={s.ronde - 1} bab={bab} belajar={s.belajar} soal={materi.soal} onJawab={(sudah) => { bunyi(sudah ? 'markaz' : 'giliran', bisu); setS(a => ({ ...a, belajar: B.jawabPaham(ruang ? { ...a, fase: 'lempar' } : a, sudah, bab.length).belajar })); }}/></Lembar>}
      {buka === 'bab' && adaBab && !soal && !membaca && !ditanya && <HalamanBaca bebas judul={materi.judul} bab={bab} n={s.belajar.bab ?? 0} paham={s.belajar.paham} onSelesai={tutup} onKeluar={tutup} onArti={onArti}/>}
      {buka === 'bab' && materi.sambung && !soal && <HalamanBaca bebas murajaah judul={materi.judul} bab={babMurajaah(materi)} n={0} onSelesai={tutup} onKeluar={tutup}/>}
      {buka === 'aturan' && !soal && <Lembar label={t('Aturan main')} jenis="aturan" onTutup={tutup}><Aturan peta={petaAda(s.peta)} akhir={t('Lanjut main')} onSelesai={tutup}/></Lembar>}
      {buka && !['aturan', 'bab'].includes(buka) && !soal && <Lembar jenis={['menu', 'pohon', 'misi'].includes(buka) ? 'rangka-pas' : 'rangka'} label={{ menu: t('Menu'), rumah: t('Rumahku'), harga: t('Daftar harga'), ilmu: t('Ilmuku'), peringkat: t('Peringkat'), pohon: t('Pohon Talqeeh'), misi: t('Misi') }[buka]} onTutup={tutup}>
        {buka === 'menu' ? <LembarMenu s={s} siapa={penonton} murajaah={!!materi.sambung} bab={adaBab ? [(s.belajar.bab ?? bab.length - 1) + 1, bab.length] : null} ilmu={[M.dikuasai(materi.soal, ingat.current), materi.soal.length]} atur={atur} setAtur={setAtur} onBuka={k => { setDariMenu(true); setBuka(k); }} onTokoh={lihatTokoh} onSeluruh={() => { tutup(); kendali.current?.pas(); }} onZum={k => kendali.current?.zum(k)} onKeluar={onKeluar} onTutup={tutup}/>
          : buka === 'rumah' ? <LembarRumah s={s} siapa={penonton} onLihat={setLihat} {...kepala}/> : buka === 'harga' ? <LembarHarga s={s} siapa={penonton} onLihat={setLihat} {...kepala}/>
          : buka === 'ilmu' ? <LembarIlmu materi={materi} ingat={ingat.current} daftar={daftar} Teks={Teks} {...kepala}/> : buka === 'peringkat' ? <LembarPeringkat s={s} onTokoh={lihatTokoh} {...kepala}/> : buka === 'misi' ? <><Kepala judul={t(P.tahapDari(s.rihlah.id).nama)} {...kepala}/><LembarMisi s={s}/></> : <><Kepala judul={t('Pohon Talqeeh')} {...kepala}/><div className="mp-isi"><TentangPohon s={s}/></div></>}
      </Lembar>}
      {tokoh && !soal && <Lembar jenis="rangka" label={t('Info {nama}', { nama: s.pemain[tokoh.n].nama })} onTutup={() => setTokoh(null)}><LembarTokoh key={tokoh.n} s={s} n={tokoh.n} awal={tokoh.tab} muka={rasa[tokoh.n]} onLihat={setLihat} onTutup={() => setTokoh(null)}/></Lembar>}
      {lihat != null && !soal && <Lembar jenis="rangka-pas" label={t(petak[lihat].nama)} onTutup={() => setLihat(null)}><InfoTempat s={s} i={lihat} siapa={penonton} onLihat={setLihat} onTutup={() => setLihat(null)}/></Lembar>}
    </div>
  );
};

/* ── Hasil akhir ── */
/* Syahadah atas nama pemain. Namanya bisa dibetulkan dulu, dan gambarnya langsung ikut berubah. */
const Syahadah = ({ s, materi, hasil, saat, nama, onNama }) => {
  const kanvas = useRef(null), aku = s.pemain[0], [gambar, setGambar] = useState(null), [bagi, setBagi] = useState(false), bersih = nama.replace(/\s+/g, ' ').trim();
  useEffect(() => { let batal = false; const r = rupaSendiri(aku); (r ? lukisSendiri(r).then(g => g.kanvas, () => namaKarakter(aku)) : Promise.resolve(namaKarakter(aku))).then(siapkanGambar).then(g => !batal && setGambar(g)); try { setBagi(!!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch {} return () => { batal = true; }; }, []);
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
const Hasil = ({ s, materi, ingat, saat, nama, onNama, member, potongan, tawaran, onLagi, onLobi }) => {
  const aku = s.pemain[0], hasil = hitungPredikat(aku.benar, aku.jawab), { persen } = hasil;
  const pesan = `${t('Aku baru main Talqeeh Boardgame, benar {b} dari {j} soal.', { b: aku.benar, j: aku.jawab })} ${t('Muraja\'ah buat imtihan sambil keliling Darrasah sampai Hay Sabi\', gratis tanpa daftar:')} https://www.talqeeh.id/#/battle`;
  return (
    <div className="grid gap-5" data-pembahasan>
      {potongan && (
        <section className="mp-gelap rounded-2xl p-5 text-[#ffffff]" data-potongan-main>
          <h2 className="mp-h text-[22px] leading-tight">{kabarPotongan(potongan)}</h2>
          <button type="button" className="mp-btn hijau mt-4 max-sm:w-full" data-ambil-potongan disabled={potongan.sibuk} onClick={potongan.ambil}>{tombolPotongan(potongan)}</button>
          {potongan.galat && <p role="alert" className="mt-3 text-[15px] font-semibold leading-snug">{potongan.galat}</p>}
        </section>
      )}
      <section className="mp-kartu p-5">
        <div className="flex items-center gap-3.5"><span className="mp-wajah !h-16 !w-16" style={{ '--w': warnaTim(aku.rupa.kode) }}><Wajah p={aku}/></span><div className="min-w-0 flex-1"><p className="font-arabic text-xl font-bold leading-snug" lang="ar" dir="rtl" style={{ color: 'var(--aksen)', textAlign: 'left' }}>{persen >= 65 ? 'أحسنت، بارك الله فيك' : `لا بأس، ${aku.rupa.putri ? 'حاولي' : 'حاول'} مرة أخرى`}</p>
        <h2 className="mp-h text-[22px] leading-tight">{t('Benar {b} dari {j} soal', { b: aku.benar, j: aku.jawab })}</h2></div></div>
        <p className="mt-3 text-[15px] leading-relaxed">{t('{n} dari {m} soal materi ini sudah kamu kuasai.', { n: M.dikuasai(materi.soal, ingat), m: materi.soal.length })} {hasil.nama ? t('Predikatmu {p}.', { p: hasil.nama }) : t('Jawab benar minimal 50% supaya syahadahmu ada predikatnya.')}</p>
        <div className="mt-4 grid gap-2.5 sm:flex sm:flex-wrap">
          <button type="button" className="mp-btn hijau" onClick={onLagi}>{t('Main lagi')}</button>
          <button type="button" className="mp-btn polos" data-ke-lobi onClick={onLobi}>{t('Ke lobi')}</button>
          <a className="mp-btn polos" href={`https://wa.me/?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noopener noreferrer" onClick={() => window.logFunnel?.('arena', 'share')}>{t('Ajak teman lewat WhatsApp')}</a>
        </div>
      </section>
      <Syahadah s={s} materi={materi} hasil={hasil} saat={saat} nama={nama} onNama={onNama}/>
      {s.salah?.length > 0 && (
        <section className="mp-kartu p-5">
          <h2 className="mp-h text-[22px]">{t('Pelajari lagi {n} soal ini', { n: s.salah.length })}</h2>
          <ol className="mt-2 divide-y divide-[color:var(--tepi)]">
            {s.salah.map(i => materi.soal[i]).filter(q => q?.options[q.answer]).map((q, n) => (
              <li key={n} className="py-3.5 text-[15px] leading-relaxed"><b><Teks>{q.question}</Teks></b>{q.questionTranslation && <span className="block" style={{ color: 'var(--redup)' }}>{q.questionTranslation}</span>}
                <p className="mt-1.5 rounded-lg p-2.5 font-semibold" style={{ background: 'var(--baik)' }}><Teks>{q.options[q.answer]}</Teks></p>{q.explanation && <p className="mt-1.5"><Teks>{q.explanation}</Teks></p>}</li>
            ))}
          </ol>
        </section>
      )}
      {tawaran && <TawaranPembahasan x={tawaran} s={s} judul={materi.judul}/>}
      {!member && !potongan && !tawaran && (
        <section className="mp-gelap rounded-2xl p-5 text-[#ffffff]">
          <h2 className="mp-h text-[22px]">{t('Mau main pakai muqarrarmu sendiri?')}</h2>
          <p className="mt-1 text-[15px] leading-relaxed">{t('Unggah PDF muqarrarmu, lalu AI menyusun soal imtihan berbahasa Arab dari isinya.')}</p>
          <button type="button" className="mp-btn hijau mt-4 max-sm:w-full" onClick={() => { window.logFunnel?.('arena', 'cta'); window.logFunnel?.('view_join', 'arena'); window.navigate?.('/gabung?plan=imtihan'); }}>{t('Lihat Paket Imtihan')}</button>
        </section>
      )}
    </div>
  );
};

/* ── Pemain ── */
const bibitBaru = () => Math.floor(Math.random() * 2 ** 32);   // untuk kartu tertutup di petak Kejutan
const NAMA_BOT = [['Ahmad', 'Umar', 'Hasan', 'Yusuf'], ['Fatimah', 'Aisyah', 'Zainab', 'Maryam']];
// `tahap`: tahap petualangan, yang menentukan lawan dan levelnya.
const susunPemain = (atur, namaku, tabungan, tahap = null) => {
  const warna = (kode) => { const { colors } = petaTim(kode, true); return [colors.r, colors.v]; };
  const lain = M.pilihBeda(KEKELUARGAAN.map(k => k.kode).filter(k => k !== atur.kode).sort(() => Math.random() - 0.5).map(kode => ({ kode, warna: warna(kode) })), warna(atur.kode), atur.lawan);
  const aku = namaku.split(' ')[0] || t('Kamu'), bot = NAMA_BOT.map(x => x.filter(n => n.toLowerCase() !== aku.toLowerCase()));
  const ahli = Object.keys(M.KEAHLIAN), punyaku = idKarakter(atur.keahlian, tabungan), sendiri = punyaku === 'sendiri', lv = tabungan.lv?.[punyaku] || 1, barang = P.barangKu(tabungan, atur.barang), lainBarang = M.BARANG_BIASA.filter(k => k !== barang), tinggi = sendiri ? ahli.findIndex(k => M.KEAHLIAN[k].tingkat === M.kelas({ lv })) : ahli.indexOf(punyaku);
  // Lawannya tiga karakter yang tingkatnya paling dekat dengan karaktermu, urutannya diacak.
  const sisa = ahli.filter(k => k !== punyaku).map(k => [Math.abs(ahli.indexOf(k) - tinggi) + Math.random() * 0.5, k]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]).sort(() => Math.random() - 0.5);
  return [{ nama: aku, rupa: { kode: atur.kode, putri: atur.putri, ...(sendiri && { sendiri: rapikanRupa(atur.rupa) }) }, jenis: 'aku', keahlian: punyaku, ...(sendiri && { kekuatan: M.pasangan(tabungan, atur.kekuatan) }), lv, barang, liontin: liontinKu(tabungan, atur.liontin), dadu: daduKu(tabungan, atur.dadu) },
    ...Array.from({ length: atur.lawan }, (_, i) => {
      const putri = !!((i + (atur.putri ? 0 : 1)) % 2);
      return { nama: atur.teman ? t('Teman {n}', { n: i + 1 }) : bot[+putri][i], rupa: { kode: lain[i], putri }, jenis: atur.teman ? 'teman' : 'bot', keahlian: tahap ? tahap.lawan[i] : sisa[i], lv: tahap ? tahap.lv : Math.min(M.LEVEL_MAKS, Math.max(1, lv + [0, -1, 1][i])), barang: lainBarang[i], liontin: liontinLawan(i) };
    })];
};

const MonopoliPage = () => {
  const { session, profile, isFree, authStatus } = window.useAuth ? window.useAuth() : {};
  const member = !!session && !isFree, namaku = namaPelajar(session, profile);
  const berlaku = window.useBestOffer ? window.useBestOffer() : null, bonus = window.useBonusOpen ? window.useBonusOpen() : null;
  const [sendiri, setSendiri] = useState(() => baca(KUNCI.materi, []).filter(m => m?.soal?.length));
  const [ingatSemua, setIngatSemua] = useState(() => baca(KUNCI.ingat, {}));
  const [atur, setAturMentah] = useState(() => ({ kode: 'kpj', putri: false, lawan: 2, teman: false, ronde: 'sedang', musik: true, ...baca(KUNCI.atur, {}) }));
  const setAtur = (x) => setAturMentah(a => { const b = { ...a, ...x }; tulis(KUNCI.atur, b); return b; });
  const semua = [...sendiri, ...BAWAAN];
  const [pilih, setPilih] = useState(() => semua[0].id);
  const materi = semua.find(m => m.id === pilih) || semua[0];
  const [main, setMain] = useState(null);       // permainan yang sedang dibuka
  const [hasil, setHasil] = useState(null);
  const [simpanan, setSimpanan] = useState(() => M.bacaSimpanan(baca(KUNCI.main, null)));
  const [proses, setProses] = useState(null);   // kemajuan menyusun materi (susun-maju.js)
  const mulaiProses = (judul, x = {}) => setProses(majukan({ judul, persen: 0, tahap: 'baca' }, x)), maju = (x) => setProses(p => p && majukan(p, x));
  const [gagal, setGagal] = useState(null);     // { pesan, ulang: { id, judul, teks } | null }
  const [kabar, setKabar] = useState('');
  const [aturan, setAturan] = useState(null);   // { materi } = dibuka dari tombol Mulai main, {} = dibaca saja
  const [bekal, setBekal] = useState(null);     // layar pilihan materi sebelum main: { awal: null | 'pdf' | 'talqeeh' }
  const [tabungan, setTabungan] = useState(() => M.rapikanTabungan(baca(KUNCI.tokoh, {}))), tabunganKini = useRef(tabungan), simpanTabungan = (x) => { tabunganKini.current = x; tulis(KUNCI.tokoh, x); setTabungan(x); };
  const simpanBeli = (beli) => simpanTabungan({ ...tabunganKini.current, beli });   // daftar milik akun dari server
  /* Misi harian. `f(tabungan, hari, utang)` mencatat dan memberi hadiahnya; kabarnya dikembalikan ke papan. Poinnya selama satu
     permainan dijumlahkan untuk layar juara. */
  const poinHarian = useRef(0), catatHarian = (f) => { const hari = H.hariIni(), { t: x, kabar } = f(tabunganKini.current, hari, H.jumlahUtang(H.daftarUtang(baca(KUNCI.ingat, {}), semua, hari))); if (x !== tabunganKini.current) simpanTabungan(x); poinHarian.current += kabar.reduce((n, k) => n + k.poin, 0); return kabar; };
  /* Main bareng online. Karcisnya disimpan, jadi halaman yang tertutup atau dimuat ulang bisa masuk lagi ke kursi yang sama. */
  const [ruang, setRuang] = useState(null), [undangan, setUndangan] = useState(kodeDiAlamat), [sambung, setSambung] = useState({});   // sambung: { sibuk, galat }
  const karcis = () => { const k = baca(KUNCI.ruang, null); return k?.kode && Date.now() - k.waktu < 3 * 3600e3 ? k : null; }, kembali = !undangan && !karcis()?.final && karcis()?.kode;
  const materiFinal = useRef(null);   // materi final Piala, selama ruangnya ruang final (monopoli-piala.jsx)
  const namaRuang = atur.namaRuang ?? R.rapikanNama(namaku.split(' ')[0]), ruangKini = useRef(null), aturKini = useRef(atur); aturKini.current = atur;
  const diriRuang = () => { const id = idKarakter(atur.keahlian, tabungan); return { nama: namaRuang, kode: atur.kode, putri: !!atur.putri, keahlian: id, ...(id === 'sendiri' && { rupa: rapikanRupa(atur.rupa), kekuatan: M.pasangan(tabungan, atur.kekuatan) }), lv: tabungan.lv?.[id] || 1, barang: P.barangKu(tabungan, atur.barang), liontin: liontinKu(tabungan, atur.liontin), dadu: daduKu(tabungan, atur.dadu), aturan: { peta: petaAda(atur.peta), ...(materiFinal.current ? { ronde: 'sedang', bot: 0, judul: materiFinal.current.judul } : { ronde: atur.ronde, bot: atur.botRuang || 0, judul: materi.judul }) } }; };
  const kunciDiri = JSON.stringify(diriRuang()); useEffect(() => { if (ruang && !ruang.game) ruang.ubahDiri(diriRuang()); }, [kunciDiri, ruang]);
  const mulaiRuang = useRef(null); mulaiRuang.current = (r, g) => {
    const bab = B.daftarBab(g.materi, g.s.rondeMaks), k = karcis(), lama = k?.g === g.g && k.belajar, s = lama ? { ...r.lokal, belajar: k.belajar, salah: k.salah } : B.mulaiBelajar(r.lokal, bab.length);
    window.logFunnel?.('arena', 'play'); window.markMethod?.('retrieval-practice'); s.pemain.forEach(p => { if (p.keahlian !== 'sendiri') new Image().src = alamatDada(namaKarakter(p)); });
    setBekal(null); setAturan(null); setHasil(null); setMain({ bab, s, materi: g.materi, ruang: r }); setLayar(s.belajar?.baca ? 'baca' : 'jumpa');
  };
  const masukRuang = async (kode, final = null) => {
    masuk(); setSambung({ sibuk: true }); materiFinal.current = final;
    try {
      const client = await window.whenSupabaseReady(), k = karcis(), lama = kode && k?.kode === kode ? k : null, baru = { kode: kode || R.buatKode(), id: lama?.id || R.buatId(), saat: lama?.saat || Date.now(), buat: lama ? !!lama.buat : !kode, ...(final && { final: true }) };
      ruangKini.current?.tutup(); tulis(KUNCI.ruang, { ...lama, ...baru, waktu: Date.now() }); if (!kode) window.logFunnel?.('arena', 'ruang');
      const r = new R.Ruang({ kode: baru.kode, id: baru.id, diri: { ...diriRuang(), saat: baru.saat, buat: baru.buat }, saluran: R.saluranSupabase(client), bawaan: final ? [...BAWAAN, final] : BAWAAN, onAwal: (g) => mulaiRuang.current(r, g) });
      r.final = !!final; r.onChat = () => bunyi('emot', aturKini.current.bisu); ruangKini.current = r; setRuang(r); setSambung({}); window.history.replaceState(null, '', final ? `#/battle?piala=${final.piala.id}` : `#/battle?ruang=${baru.kode}`); if (atur.paham !== 3) setAturan({});
    } catch (err) { console.warn('Ruang main gagal dibuka:', err); setSambung({ galat: t('Belum bisa menyambung. Cek internetmu, lalu coba lagi.') }); }
  };
  const lepasRuang = () => { ruangKini.current?.tutup(); ruangKini.current = null; materiFinal.current = null; setRuang(null); setUndangan(null); tulis(KUNCI.ruang, null); window.history.replaceState(null, '', '#/battle'); };
  const mulaiBareng = () => {
    const final = materiFinal.current, { kursi, pemain: duduk } = R.susunKursi(ruang.siap, final ? 0 : atur.botRuang || 0, warnaTim), pemain = final ? setarakan(duduk) : duduk, m = final || materi; if (kursi.length < 2) return;
    const s = M.tentukanGiliran(M.mulai({ materi: m.id, peta: petaAda(atur.peta), undi: true, bibit: bibitBaru(), kejutan: Math.floor(Math.random() * M.KEJUTAN.length), pemain, rondeMaks: (!final && M.RONDE[atur.ronde]) || M.RONDE.sedang }), Math.floor(Math.random() * pemain.length));
    ruang.mulai({ s, kursi, materi: m });
  };
  const tungguLagi = () => { ruang.usai(); setHasil(null); setLayar('lobi'); };
  useEffect(() => {
    const segar = () => { if (!document.hidden) ruangKini.current?.segar(); }, alamatBaru = () => { const k = kodeDiAlamat(); if (k && k !== ruangKini.current?.kode) setUndangan(k); };
    document.addEventListener('visibilitychange', segar); window.addEventListener('online', segar); window.addEventListener('hashchange', alamatBaru);
    return () => { document.removeEventListener('visibilitychange', segar); window.removeEventListener('online', segar); window.removeEventListener('hashchange', alamatBaru); ruangKini.current?.tutup(); ruangKini.current = null; };
  }, []);
  const formulir = { nama: namaRuang, sibuk: sambung.sibuk, galat: sambung.galat, onNama: v => setAtur({ namaRuang: v }), onBikin: () => masukRuang(null), onMasuk: masukRuang };
  // Yang sedang tampil di panggung mendatar: null (halaman biasa), 'muat', 'lobi', 'baca', 'liontin', 'jumpa', 'main', atau 'juara'.
  const peta = petaAda(atur.peta), input = useRef(null), diriku = namaKarakter({ keahlian: idKarakter(atur.keahlian, tabungan), putri: atur.putri }), kunciMuat = `${peta}-${diriku}`;
  const [idPiala] = useState(pialaDiAlamat), [layar, setLayar] = useState(() => (cobaDiAlamat() ? 'coba' : idPiala ? 'piala' : null)); useEffect(() => { if (layar === 'main') poinHarian.current = 0; }, [layar]); const pintu = () => (sudahMuat(kunciMuat) ? 'lobi' : 'muat'), masuk = (x) => { if (atur.musik) bukaMusik(); setHasil(null); setLayar(pintu()); setTahap(null); setBekal(x || null); masukLayar(); };
  // Halaman loadingnya tetap menutupi lobi sampai panggung 3D-nya kelihatan: '' (tidak ada), 'tunggu', lalu 'pudar'.
  const [tirai, setTirai] = useState('');
  useEffect(() => { if (!tirai) return; const id = setTimeout(() => setTirai(tirai === 'tunggu' ? 'pudar' : ''), tirai === 'tunggu' ? 6000 : 420); return () => clearTimeout(id); }, [tirai]);
  // Lagu lobi untuk semua layar di luar papan; di halaman baca dikecilkan. Papannya punya lagu sendiri (Permainan).
  useEffect(() => { if (layar === 'main') return; if (layar && atur.musik) { putarMusik('lobi'); redupMusik(layar === 'baca'); } else hentiMusik(); }, [layar, atur.musik]);
  useEffect(() => hentiMusik, []);
  // Gambar halaman loadingnya disiapkan selagi pengunjung masih membaca halaman ini.
  useEffect(() => { const id = setTimeout(() => { LAPIS_MUAT.forEach(x => { new Image().src = sampul(x); }); }, 2500); return () => clearTimeout(id); }, []);

  /* Toko di lobi. Mengisi token memakai jendela yang sama dengan bagian lain Talqeeh, di halaman biasa; sesudahnya kembali ke lobi. */
  const [isiToken, setIsiToken] = useState(false), toko = useToko({ akun: session?.code || null, aktif: layar === 'lobi', daftar: tabungan.beli, simpan: simpanBeli }), JendelaToken = window.TokenShopModal;
  const bukaIsiToken = () => { window.logFunnel?.('paywall', 'arena_toko'); if (!member || !JendelaToken) return window.navigate?.('/gabung?plan=imtihan'); setLayar(null); setIsiToken(true); };
  const masukAkun = () => { setLayar(null); window.navigate?.('/gabung?plan=free'); };

  const wajibMember = () => {
    if (member) return true;
    window.logFunnel?.('paywall', 'arena_upload'); setBekal(null); setLayar(null);   // tawarannya tampil di halaman biasa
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
    setLayar(l => l || pintu()); setBekal(b => b || { awal: m.id.startsWith('talkhis-') ? 'talqeeh' : 'pdf' });
  };
  // Bacaan lama yang belum ada artinya diterjemahkan sekali, lalu ikut tersimpan. Materi kiriman teman hanya bisa diterjemahkan pemiliknya.
  const artikan = main && !main.materi.bawaan && !main.materi.pinjam ? async () => {
    const m = main.materi, { data, error } = await artikanBacaan(m.ringkas); if (!data) return error;
    const baru = { ...m, ringkas: data }; setSendiri(a => { const b = a.map(x => (x.id === m.id ? baru : x)); tulis(KUNCI.materi, b); return b; });
    setMain(x => (x?.materi.id === m.id ? { ...x, materi: baru, ...(x.bab && { bab: B.daftarBab(baru, x.s.rondeMaks) }) } : x));
  } : undefined;
  // `kuis`: soal yang sudah ada di AI Partner, dipakai kalau AI gagal menyusun soal baru.
  const susun = async ({ id, judul, teks, kuis = [], campur }) => {
    setLayar(l => l || pintu()); setGagal(null); setKabar('');
    setProses(p => majukan(p || { judul, persen: 0 }, { tahap: 'ai', n: 0, total: 0 }));
    const ai = await generateAiQuiz(judul, teks, maju);
    if (ai.data) { maju({ tahap: 'usai' }); await new Promise(r => setTimeout(r, 700)); }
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
    setGagal(null); setKabar(''); mulaiProses(judul);
    try {
      const teks = await bacaBerkas(file, undefined, maju);
      await susun({ id: `pdf-${Date.now()}`, judul, teks });
    } catch (err) {
      console.warn('Unggah materi monopoli gagal:', err);
      setProses(null); setGagal({ pesan: err.message || t('Berkasnya gagal dibaca.'), ulang: null });
    }
  };

  // Talkhis dari Bank Talkhis yang sudah terbuka di akunnya dijadikan soal.
  const dariTalkhis = async (x) => {
    if (!wajibMember()) return;
    setGagal(null); setKabar(''); mulaiProses(x.maddah);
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
      setGagal({ pesan: t('Materi "{title}" tersimpan dengan teks rusak (huruf Arabnya tidak terbaca dari PDF). Buat ulang materinya dengan mengunggah PDF-nya lagi.', { title: judul }), ulang: null }); setLayar(pintu()); setBekal({ awal: 'pdf' });
      return;
    }
    // Soal yang sudah pernah disusun untuk materi ini di mode duel dipakai lagi.
    const lama = kiriman.setId && baca(`talqeeh_arena_quiz:${kiriman.setId}`, null)?.data;
    if (lama?.quiz?.length >= 8) return simpanMateri({ ...M.materiAi({ id, judul, data: lama, tanggal: Date.now() }), campur: !!kiriman.mixed });
    susun({ id, judul, teks: kiriman.text, kuis: kiriman.quiz, campur: !!kiriman.mixed });
  }, []);

  // Tombol Mulai di lobi membuka pilihan materi, lalu aturan (sekali saja, `paham` 3 = aturan dengan bacaan), perkenalan pemain, dan
  // baru papannya.
  // `tahap`: id tahap petualangan yang mau dimainkan, atau null untuk main biasa.
  const [tahap, setTahap] = useState(null);
  const mulaiMain = (m = materi, id = tahap) => { setBekal(null); setGagal(null); setKabar(''); setTahap(id); if (atur.paham === 3) bukaPapan(m, id); else setAturan({ materi: m, tahap: id }); };
  const tutupAturan = () => { const { materi: m, tahap: id } = aturan; setAturan(null); setAtur({ paham: 3 }); if (m) bukaPapan(m, id); };
  // `coba`: 1 ronde coba dari talqeeh.id/main (monopoli-coba.jsx).
  const bukaPapan = (m, id, coba = false) => {
    const x = P.tahapDari(id), rondeMaks = coba ? PUTARAN_COBA : x ? x.ronde : M.RONDE[atur.ronde] || M.RONDE.sedang, map = x ? x.peta : peta; if (x) window.logFunnel?.('arena', 'rihlah');
    window.logFunnel?.('arena', 'play'); window.markMethod?.('retrieval-practice'); if (m.campur) window.markMethod?.('interleaving');
    const bab = B.daftarBab(m, rondeMaks), pemain = M.setelkan(susunPemain(x || coba ? { ...atur, lawan: x ? x.lawan.length : 1, teman: false } : m.piala ? { ...atur, teman: false } : atur, namaku, tabungan, x)); if (m.piala) pemain.forEach((p, i) => { if (i) p.nama = `${t('Komputer')} ${i}`; }); pemain.forEach(p => { if (p.keahlian !== 'sendiri') new Image().src = alamatDada(namaKarakter(p)); });   // kartu perkenalannya
    setHasil(null); setSimpanan(null); setLayar(bab.length || m.sambung ? 'baca' : 'liontin');
    setMain({ bab: m.sambung ? babMurajaah(m) : bab, s: { ...B.mulaiBelajar(P.mulaiTahap(M.mulai({ materi: m.id, peta: map, undi: true, bibit: bibitBaru(), kejutan: Math.floor(Math.random() * M.KEJUTAN.length), pemain, rondeMaks }), id, tabungan), bab.length), ...(coba && { coba: true }) }, materi: m });
  };
  /* 1 ronde coba: dari layar pembukanya langsung ke halaman loading, bacaan, lalu papan. Lobi, aturan, dan pilihan andalan dilewati. */
  const sesudahMuat = useRef(null), lewatMuat = (f) => { masukLayar(); if (atur.musik) bukaMusik(); if (sudahMuat(kunciMuat)) f(); else { sesudahMuat.current = f; setLayar('muat'); } };
  const mulaiCoba = () => {
    window.history.replaceState(null, '', '#/battle'); window.logFunnel?.('arena', 'coba'); mintaTiket();
    lewatMuat(() => bukaPapan(BAWAAN[0], null, true));
  };
  // Main untuk Piala: `m` dari server, sudah disiapkan layar pembukanya. Finalnya lewat ruang online.
  const mulaiPiala = (m) => { window.logFunnel?.('arena', 'piala'); if (!m.piala.final && !member) mintaTiket(); lewatMuat(() => (m.piala.final ? masukRuang(m.piala.ruang, m) : bukaPapan(m, null))); }, tutupPiala = () => { if (ruang) lepasRuang(); setLayar(null); kePiala(); };
  const potonganMain = usePotongan({ kode: session?.code || null, onPindah: () => { setLayar(null); window.scrollTo(0, 0); }, selesai: !!hasil?.s.coba && !member && !terminOn() }), potongan = hasil?.s.coba && !member && !terminOn() ? potonganMain : null;   // sejak Paket Termin: tanpa potongan main
  // Akhir ronde kualifikasi Piala: paket utama ditawarkan dengan harga yang berlaku untuk akun ini (monopoli-tawaran.jsx).
  const harga = hargaTawaran({ berlaku, buka: bonus?.game && !potonganMain.tutup }), tawaran = hasil?.materi.piala && !hasil.materi.piala.final && !member && !terminOn() ? {
    ...harga, sibuk: potonganMain.sibuk, galat: potonganMain.galat,
    ambil: harga.klaim ? potonganMain.ambil : () => { window.logFunnel?.('arena', 'cta'); window.logFunnel?.('view_join', 'arena'); setLayar(null); window.navigate?.('/gabung?plan=imtihan'); },
  } : null;
  // Peta petualangannya dibuka di tahap `id`, sesudah hasil tahapnya.
  const [petaRihlah, setPetaRihlah] = useState(null), bukaRihlah = (id) => { setHasil(null); setPetaRihlah(id); setLayar('lobi'); };
  useEffect(() => { if (layar !== 'lobi') setPetaRihlah(null); }, [layar]);
  const materiSimpanan = simpanan && semua.find(m => m.id === simpanan.materi);
  useEffect(() => { if (materi.sambung || main?.materi.sambung || materiSimpanan?.sambung || hasil?.materi.sambung) muatHurufAyat(); }, [materi, main?.materi, materiSimpanan, hasil]);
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
          <span className="min-w-0 flex-1"><b className="block text-base leading-tight">{m.judul}</b><span className="block text-sm" style={{ color: 'var(--redup)' }}>{t('{n} soal, {k} sudah dikuasai', { n: m.soal.length, k: n })}</span></span>
        </button>
        {!m.bawaan && <button type="button" className="mp-btn polos kecil !min-h-0 !shadow-none" aria-label={t('Hapus {judul}', { judul: m.judul })} onClick={() => hapus(m)}>{t('Hapus')}</button>}
      </div>
    );
  };

  const lanjutkan = () => { setMain({ s: simpanan, materi: materiSimpanan }); setLayar('main'); masukLayar(); };
  const keLobi = () => { if (main?.ruang) { if (!window.confirm(t('Keluar dari ruang ini? Giliranmu nanti dijalankan komputer.'))) return; lepasRuang(); } setMain(null); setIngatSemua(baca(KUNCI.ingat, {})); setSimpanan(M.bacaSimpanan(baca(KUNCI.main, null))); setLayar('lobi'); };

  return (
    <div className="mp mp-app min-h-screen pb-24 pt-5 lg:pt-12" data-monopoli><div className="container-x">
      <GayaMonopoli/>
      {(undangan || kembali) && !ruang && !layar && <section className="mp-undangan" data-undangan={undangan || kembali}><div><h2>{undangan ? t('Kamu diajak main bareng') : t('Balik ke ruang tadi?')}</h2><p>{t('Ruang {kode}. Pakai HP masing-masing, gratis tanpa daftar.', { kode: undangan || kembali })}</p></div><MasukRuang {...formulir} undangan={undangan || kembali}/></section>}
      {hasil && !layar ? <div className="mx-auto max-w-[960px]"><Hasil s={hasil.s} materi={hasil.materi} ingat={hasil.ingat} saat={hasil.saat} nama={atur.namaSyahadah ?? namaku} onNama={v => setAtur({ namaSyahadah: v })} member={member} potongan={potongan} tawaran={tawaran} onLagi={() => { masukLayar(); if (hasil.materi.piala) setLayar('piala'); else if (ruang) tungguLagi(); else mulaiMain(hasil.materi, hasil.s.rihlah?.id || null); }} onLobi={() => { if (ruang) lepasRuang(); masuk(); }}/></div> : <>
        <div className="lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-10">
          <button type="button" className="block w-full" aria-label={t('Masuk ke lobi')} onClick={() => masuk()}><SampulGame/></button>
          <div>
            <h1 className="mt-6 font-display text-[1.75rem] font-semibold leading-tight text-ink md:text-4xl lg:mt-0">{t('Lempar dadunya, keliling Kairo sambil muraja\'ah')}</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-muted md:text-base">{t('Baca dulu ringkasan materimu, lalu lempar dadu dan jawab soal dari bacaan itu untuk menyewa rumah belajar. Tiap ganti putaran kamu ditanya sudah paham atau belum, sebelum bab berikutnya dibuka.')}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="btn btn-gold px-6 py-3" data-masuk-lobi onClick={() => masuk()}>{t('Main sekarang')}</button>
              <button type="button" className="btn btn-ghost px-5 py-3" data-main-pdf onClick={() => masuk({ awal: 'pdf' })}>{t('Main dari PDF')}</button>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">{t('Soal bawaannya gratis, tanpa daftar.')} {t('Di HP, permainannya tampil miring.')}</p>
          </div>
        </div>
        <AjakanPiala className="mt-10 lg:mt-14"/>
        {!undangan && !kembali && <section className="mp-undangan mt-10 lg:mt-14"><div><h2>{t('Main online bareng teman')}</h2><p>{t('Bikin ruang, kirim tautannya, lalu main di papan yang sama dari HP masing-masing. Sampai 4 orang.')}</p></div><MasukRuang {...formulir}/></section>}
        <section className="mt-10 lg:mt-14">
          <h2 className="mb-3 text-lg font-semibold text-ink">{t('Baru pertama main?')}</h2>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">{t('Aturannya dijelaskan di {n} halaman pendek bergambar.', { n: JUMLAH_ATURAN })}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" data-buka-aturan onClick={() => { masuk(); setAturan({}); }}>{t('Pelajari aturannya')}</button>
            <a href="#/battle/duel" className="btn btn-ghost">{t('Main mode duel yang lama')}</a>
          </div>
        </section>
      </>}
      {isiToken && JendelaToken && <JendelaToken open tokens={null} onClose={() => { setIsiToken(false); setLayar(pintu()); }}/>}
      <input ref={input} type="file" accept=".pdf,.docx,.pptx,.txt,.md,application/pdf" className="hidden" onChange={unggah} aria-label={t('Unggah PDF')}/>

      {layar && <Panggung>
        {layar === 'coba' && <LayarCoba hadiah={!member && !terminOn()} onMulai={mulaiCoba} onTutup={() => { if (window.history.length > 1) window.history.back(); else { window.history.replaceState(null, '', '#/battle'); setLayar(null); } }}/>}
        {layar === 'piala' && <LayarPiala id={idPiala} siap={authStatus !== 'loading'} onMulai={mulaiPiala}/>}
        {(layar === 'muat' || (layar === 'lobi' && tirai)) && <Muat pudar={tirai === 'pudar'} tugas={bekalLobi({ peta, nama: diriku, lembar: [alamat('ikon'), alamat('tokoh'), alamatWajah(diriku), '/assets/talqeeh-logo.png', '/assets/dauri/logo-tim.webp'], huruf: hurufGame })} onSiap={(paksa) => { tandaiMuat(kunciMuat); const lanjut = sesudahMuat.current; if (lanjut) { sesudahMuat.current = null; lanjut(); return; } setTirai(paksa ? '' : 'tunggu'); setLayar(l => (l === 'muat' ? 'lobi' : l)); }}/>}
        {layar === 'lobi' && <Lobi nama={namaku.split(' ').slice(0, 2).join(' ') || t('Kamu')} atur={atur} setAtur={setAtur} tabungan={tabungan} onNaik={k => simpanTabungan(M.naikLevel(tabungan, k))} materi={materi} simpanan={materiSimpanan ? simpanan : null}
          rihlah={petaRihlah} onRihlah={id => { masukLayar(); setTahap(id); setBekal({ awal: null }); }} onMulai={() => { masukLayar(); setTahap(null); setBekal({ awal: null }); }} onLanjut={lanjutkan} onMateri={() => { setTahap(null); setBekal({ awal: materi.bawaan || materi.id.startsWith('talkhis-') ? 'talqeeh' : 'pdf' }); }} onAturan={() => setAturan({})} onKeluar={() => { setBekal(null); setLayar(null); }} onTampil={() => setTirai(x => (x ? 'pudar' : x))}
          ruang={ruang} online={formulir} utang={H.daftarUtang(ingatSemua, semua, H.hariIni())} onPakaiMateri={setPilih} onMulaiRuang={mulaiBareng} onKeluarRuang={lepasRuang} toko={toko} onIsiToken={bukaIsiToken} onMasukAkun={masukAkun} onPiala={() => { window.logFunnel?.('arena', 'piala_lobi'); tutupPiala(); }}/>}
        {layar === 'baca' && main && <HalamanBaca murajaah={!!main.materi.sambung} judul={main.materi.judul} bab={main.bab} n={0} tombol={main.ruang || main.s.coba ? t('Mulai main') : t('Pilih andalan')} onSelesai={() => { setMain(x => ({ ...x, s: B.sudahBaca(x.s) })); setLayar(main.ruang || main.s.coba ? 'jumpa' : 'liontin'); }} onKeluar={keLobi} onArti={artikan}/>}
        {layar === 'liontin' && main && <LayarLiontin s={main.s} tabungan={tabungan} awal={atur.liontin} awalDadu={atur.dadu} Latar={Latar} Skala={Skala} Bulat={TombolBulat} Ruas={Ruas} onBalik={keLobi} onSelesai={(semua, dadu) => { setAtur({ liontin: semua[0], dadu: dadu[0] }); setMain(x => ({ ...x, s: Object.entries(semua).reduce((a, [i, k]) => M.pasangDadu(M.pasangLiontin(a, +i, k), +i, dadu[i]), x.s) })); setLayar('jumpa'); }}/>}
        {layar === 'jumpa' && main && <Jumpa s={main.s} materi={main.materi} onSiap={() => setLayar(l => (l === 'jumpa' ? 'main' : l))}/>}
        {layar === 'main' && main && <Permainan key={main.ruang ? main.ruang.game?.g : main.s.materi + main.s.ronde} ruang={main.ruang} awal={main.ruang ? { ...main.ruang.lokal, belajar: main.s.belajar, salah: main.s.salah } : main.s} materi={main.materi} ingatAwal={main.materi.ingat || ingatSemua[main.materi.id] || {}} atur={atur} setAtur={setAtur} onArti={artikan} onKeluar={keLobi} onHarian={catatHarian}
          onSelesai={(s, ingat) => { bunyi('menang', atur.bisu); if (main.materi.piala?.final) kirimUrutanFinal(M.peringkat(s).indexOf(0) + 1); if (s.coba) window.logFunnel?.('arena', 'coba_usai'); const tabungan = tabunganKini.current, harian = { n: H.misiKini(tabungan).filter(m => m.selesai).length, poin: poinHarian.current }; const aku = s.pemain[0], juara = M.peringkat(s)[0] === 0; serukan(juara ? 'kisibna' : 'maalesh', aku, { bisu: atur.bisu || atur.seruan === false, penting: true }); const catatan = M.catatMain(tabungan, { benar: aku.benar, jawab: aku.jawab, juara, riwayat: { materi: main.materi.judul, peta: petaAda(s.peta), urutan: M.peringkat(s).indexOf(0) + 1, pemain: s.pemain.length, saat: Date.now() } }), dulu = M.koleksi(tabungan).filter(k => k.buka).map(k => k.kode); const terbuka = (x) => Object.keys(M.KEAHLIAN).filter(k => M.bukaKarakter(x, k).buka); const rihlah = P.tutupTahap(catatan, s), terbukaDi = (f) => { const x = (t) => f(t).filter(k => k.buka).map(k => k.kode), lama = x(tabungan); return x(catatan).filter(k => !lama.includes(k)); }; simpanTabungan(rihlah?.tabungan || catatan); setHasil({ s, rihlah, harian, liontin: terbukaDi(koleksiLiontin), dadu: terbukaDi(koleksiDadu), karakter: terbuka(catatan).filter(k => !terbuka(tabungan).includes(k)), materi: main.materi, ingat, baru: M.koleksi(catatan).filter(k => k.buka && !dulu.includes(k.kode)).map(k => k.kode), poin: M.poinMain(aku.benar, juara) + (rihlah?.poin || 0), saat: Date.now() }); setIngatSemua(baca(KUNCI.ingat, {})); if (!main.ruang) setSimpanan(main.materi.piala ? M.bacaSimpanan(baca(KUNCI.main, null)) : null); setMain(null); setLayar('juara'); }}/>}
        {layar === 'juara' && hasil && <Juara piala={hasil.materi.piala} tawaran={tawaran} onPiala={tutupPiala} potongan={potongan} chat={ruang && <TombolChat ruang={ruang} cuplik/>} s={hasil.s} poin={hasil.poin} baru={hasil.baru} karakter={hasil.karakter} liontin={hasil.liontin} dadu={hasil.dadu} rihlah={hasil.rihlah} harian={hasil.harian} onTahap={bukaRihlah} onLagi={() => (hasil.materi.piala ? setLayar('piala') : ruang ? tungguLagi() : mulaiMain(hasil.materi, hasil.s.rihlah?.id || null))} onLobi={() => { if (ruang) lepasRuang(); masuk(); }} onSyahadah={() => { setLayar(null); window.scrollTo(0, 0); }}/>}

        {bekal && <Lembar jenis="lebar" label={t('Pilih materinya')} onTutup={() => setBekal(null)}>
          <PilihBekal key={bekal.awal || 'asal'} awal={bekal.awal} sendiri={sendiri} bawaan={BAWAAN} materi={materi} member={member} sibuk={!!proses} baris={baris} onAsal={(x) => { setGagal(null); setKabar(''); if (x === 'talqeeh' && !materi.bawaan && !materi.id.startsWith('talkhis-')) setPilih(BAWAAN[0].id); if (x === 'pdf' && (materi.bawaan || materi.id.startsWith('talkhis-'))) { const m = sendiri.find(q => !q.id.startsWith('talkhis-')); if (m) setPilih(m.id); } }}
            onUnggah={() => { if (wajibMember()) input.current?.click(); }} onTalkhis={dariTalkhis} tombol={ruang ? t('Pakai materi ini') : undefined} onMulai={() => (ruang ? setBekal(null) : mulaiMain())} pesan={<>
              {gagal && <div role="alert" className="mt-3 rounded-[16px] px-4 py-3 text-[15px] leading-snug" style={{ background: 'var(--buruk)' }}>{gagal.pesan}{gagal.slug && <a className="mp-btn polos kecil mt-2.5 w-full" href={`#/bank-talkhis/${gagal.slug}`}>{t('Buka di Bank Talkhis')}</a>}{gagal.ulang && <button type="button" className="mp-btn polos kecil mt-2.5 w-full" onClick={() => susun(gagal.ulang)}>{t('Coba susun lagi')}</button>}</div>}
              {kabar && <p role="status" className="mt-3 rounded-xl p-3 text-[15px] font-semibold leading-snug" style={{ background: 'var(--baik)' }}>{kabar}</p>}</>}/>
        </Lembar>}
        {aturan && <Lembar jenis="aturan" label={t('Aturan main')} onTutup={() => setAturan(null)}><Aturan peta={peta} akhir={aturan.materi ? t('Mulai main') : t('Sudah paham')} onSelesai={tutupAturan}/></Lembar>}
        {proses && <Lembar label={t('Materimu sedang dibaca')}><Proses p={proses}/></Lembar>}
      </Panggung>}
    </div></div>
  );
};

Object.assign(window, { MonopoliPage });
export default MonopoliPage;
