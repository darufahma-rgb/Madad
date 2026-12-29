/* Pengumuman besar di tengah papan Talqeeh Boardgame (markaz berdiri, rumah diambil alih, tinggal satu lagi menang, dan
   seterusnya) dan ucapan pendek lawan komputer. Kejadiannya dihitung oleh kejadian() di monopoli.js. */
import React, { useEffect } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { petakPeta, namaKawasan } from './monopoli-peta.js';
import { IkonPetak, Potret, Wajah } from './monopoli-art.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { DADU, gambarDadu } from './monopoli-isi-dadu.js';
import { KARTU, LIONTIN, gambarLiontin } from './monopoli-liontin.js';
import { BEKAL } from './monopoli-karakter.jsx';
import { le } from './monopoli-uang.js';

// Teks menurut jalan menangnya (`jenis` dari M.cekMenang dan M.ancaman).
const AWAS = {
  baris: (n) => t('{nama} tinggal butuh {tempat} untuk menguasai satu sisi papan dan menang.', n), kawasan: (n) => t('{nama} tinggal butuh {tempat} untuk punya dua warna penuh dan menang.', n),
  warna: (n) => t('{nama} tinggal butuh satu tempat di {kawasan} untuk punya kelima warna dan menang.', n), markaz: (n) => t('{nama} tinggal butuh satu markaz lagi untuk menang.', n),
};
const MENANG = { baris: () => t('Satu sisi papan!'), warna: () => t('Kelima warna!'), kawasan: () => t('Dua warna penuh!'), markaz: () => t('Tiga markaz!') };
// `lama`: berapa milidetik tampil. `suara`: nama bunyinya di pages/monopoli.jsx. `pose`: gaya karakternya; tanpa pemain, yang tampil `ikon`.
const RAGAM = {
  markaz: { warna: 'emas', lama: 1900, suara: 'markaz', pose: 'menang', judul: () => t('Markaz!'), isi: (x, n) => t('{nama} mendirikan markaz di {tempat}. Tidak bisa diambil alih lagi.', n) },
  rebut: { warna: 'merah', lama: 1900, suara: 'rebut', pose: 'menang', judul: () => t('Ambil alih!'), isi: (x, n) => t('{nama} mengambil alih {tempat} dari {dari}.', n) },
  tukar: { warna: 'merah', lama: 1900, suara: 'rebut', pose: 'menang', judul: () => t('Tukar rumah!'), isi: (x, n) => t('{nama} menukar rumahnya dengan {tempat} punya {dari}.', n) },
  jemput: { warna: 'merah', lama: 2000, suara: 'awas', pose: 'sedih', judul: () => t('Ditahan!'), isi: (x, n) => t("{nama} dipanggil ke Syu'un.", n), aku: () => t("Kamu dipanggil ke Syu'un. Jawab soal atau bayar buat keluar.") },
  kawasan: { warna: 'emas', lama: 1700, suara: 'markaz', pose: 'menang', judul: () => t('Satu warna penuh!'), isi: (x, n) => t('{nama} menguasai {kawasan}. Biaya mampirnya dua kali lipat.', n) },
  istimewa: { warna: 'hijau', lama: 2100, suara: 'lagi', pose: 'menang', judul: (x) => t(M.ISTIMEWA[x.kawasan].nama), isi: (x, n) => `${t('{nama} punya dua tempat di {kawasan}.', n)} ${t(M.ISTIMEWA[x.kawasan].ket)}`, aku: (x, n) => `${t('Kamu punya dua tempat di {kawasan}.', n)} ${t(M.ISTIMEWA[x.kawasan].ket)}` },
  daurah: { warna: 'hijau', lama: 1600, suara: 'koin', judul: (x) => t('Daurah {n}x!', { n: x.kali }), isi: (x, n) => t('{tempat} ramai. Biaya mampirnya {kali} kali lipat.', n) },
  awas: { warna: 'merah', lama: 2000, suara: 'awas', judul: () => t('Awas!'), isi: (x, n) => AWAS[x.cara](n), aku: (x, n) => (x.cara === 'warna' ? t('Kamu tinggal butuh satu tempat di {kawasan} untuk menang!', n) : x.cara === 'markaz' ? t('Kamu tinggal butuh satu markaz lagi untuk menang!') : t('Kamu tinggal butuh {tempat} untuk menang!', n)), judulAku: () => t('Satu lagi!') },
  lagi: { warna: 'hijau', lama: 1100, suara: 'lagi', pose: 'menang', judul: () => t('Lempar lagi!'), isi: (x, n) => t('Dadu {nama} kembar, jadi boleh melempar lagi.', n) },
  panen: { warna: 'emas', lama: 1500, suara: 'markaz', pose: 'menang', judul: () => t('Panen!'), isi: (x, n) => t('Pohon Talqeeh berbuah. {nama} memanen {panen} LE.', n) },
  ngebut: { warna: 'merah', lama: 1700, suara: 'salah', pose: 'sedih', judul: () => t('Kembar tiga kali!'), isi: (x, n) => t('{nama} disuruh antre di Syu\'un.', n) },
  musim: { warna: 'merah', lama: 2200, suara: 'awas', ikon: 'kitab', judul: () => t('Musim Imtihan!'), isi: () => t('Putaran-putaran terakhir. Semua biaya mampir dua kali lipat.') },
  talang: { warna: 'hijau', lama: 2000, suara: 'koin', judul: () => t('Ditalangi!'), isi: (x, n) => t('Uang {nama} habis. Kekeluargaan patungan {uang} LE, cuma sekali ini.', n) },
  bangkrut: { warna: 'merah', lama: 1900, suara: 'salah', pose: 'sedih', judul: () => t('Kehabisan uang!'), isi: (x, n) => t('{nama} keluar dari permainan.', n) },
  menang: { warna: 'emas', lama: 3000, suara: 'menang', pose: 'menang', judul: (x) => MENANG[x.cara](), isi: (x, n) => t('{nama} menang mendadak!', n) },
};
export const diumumkan = (x) => !!RAGAM[x.jenis];
export const suaraSemarak = (x) => RAGAM[x.jenis].suara;

export const Semarak = ({ x, s, cepat, onSelesai }) => {
  const r = RAGAM[x.jenis], p = x.siapa != null && s.pemain[x.siapa], aku = p && p.jenis === 'aku', petak = petakPeta(s.peta);
  const n = { nama: p?.nama, dari: x.dari != null && s.pemain[x.dari].nama, tempat: x.petak != null && t(petak[x.petak].nama), kawasan: x.kawasan && t(namaKawasan(s.peta, x.kawasan)), kali: x.kali, uang: M.TALANGAN.toLocaleString('id-ID'), panen: M.PANEN.toLocaleString('id-ID') };
  useEffect(() => { const id = setTimeout(onSelesai, r.lama * (cepat ? 0.7 : 1)); return () => clearTimeout(id); }, [x]);
  return (
    <button type="button" className="mp-semarak" data-semarak={x.jenis} data-warna={r.warna} aria-live="assertive" onClick={onSelesai}>
      <span className="sinar" aria-hidden="true"/>
      <span className="tokoh" aria-hidden="true">{p ? <Potret p={p} pose={r.pose}/> : <IkonPetak nama={r.ikon} className="besar-ikon"/>}</span>
      <span className="isi">
        <b className="besar">{(aku && r.judulAku || r.judul)(x)}</b>
        <span className="kecil">{(aku && r.aku || r.isi)(x, n)}</span>
      </span>
    </button>
  );
};

/* Lencana kecil di atas papan saat kekuatan satu karakter aktif. `x`: { siapa, kode } dari M.dayaAktif. Permainannya tidak berhenti. */
export const KabarDaya = ({ x, s, cepat, onSelesai }) => {
  const p = s.pemain[x.siapa], dadu = x.dadu && { ...DADU[x.kode], gambar: gambarDadu(x.kode) }, kartu = !dadu && x.pegang && KARTU[x.kode], k = dadu || kartu || (x.pegang ? { ...LIONTIN[x.kode], gambar: gambarLiontin(x.kode) } : M.KEKUATAN[x.kode]), aku = p.jenis === 'aku';
  const dapat = x.uang ? `+${le(x.uang)} LE` : x.bekal ? `+1 ${BEKAL[x.bekal][1]()}` : '';
  useEffect(() => { const id = setTimeout(onSelesai, (cepat ? 1500 : 2300) * (x.pegang ? 0.7 : 1)); return () => clearTimeout(id); }, [x]);
  return (
    <div className="mp-kabar-daya" data-daya-aktif={x.kode} data-pegang={x.pegang || undefined} role="status" style={{ '--w': warnaTim(p.rupa.kode) }}>
      <span className="foto"><Wajah p={p} muka="berbinar"/></span><span className="teks"><i>{dadu ? (aku ? t('Bonus dadumu') : t('Bonus dadu {nama}', { nama: p.nama })) : kartu ? (aku ? t('Kartumu terpakai') : t('Kartu {nama}', { nama: p.nama })) : x.pegang ? (aku ? t('Andalanmu terpakai') : t('Andalan {nama}', { nama: p.nama })) : aku ? t('Kekuatanmu aktif!') : t('Kekuatan {nama}', { nama: p.nama })}</i><b>{t(k.nama)}{dapat && <u>{dapat}</u>}</b></span><span className="lambang"><IkonPetak nama={k.gambar}/></span>
    </div>
  );
};

/* Emotikon yang bisa dikirim pemain: ekspresi wajahnya, gerakan badannya di papan, kata-katanya, dan balasan lawan komputer. */
export const EMOT = {
  salam: { muka: 'senang', gerak: 'lambai', teks: () => t('Ahlan!'), balas: 'salam' }, mabruk: { muka: 'berbinar', gerak: 'tepuk', teks: () => t('Mabruk!'), balas: 'syukron' }, mikir: { muka: 'mikir', gerak: 'mikir', teks: () => t('Bentar, mikir…'), balas: 'ayo' },
  kaget: { muka: 'kaget', gerak: 'kaget', teks: () => t('Ya salam!'), balas: 'hehe' }, sedih: { muka: 'sedih', gerak: 'sedih', teks: () => t('Yah…'), balas: 'semangat' }, kesal: { muka: 'kesal', gerak: 'kepal', teks: () => t('Awas, ya!'), balas: 'coba' },
};
export const BALASAN = {
  salam: { muka: 'senang', gerak: 'lambai', teks: () => t('Ahlan bik!') }, syukron: { muka: 'senang', gerak: 'syukur', teks: () => t('Syukron!') }, ayo: { muka: 'kesal', gerak: 'tunjuk', teks: () => t('Yalla, cepetan!') },
  hehe: { muka: 'senang', gerak: 'tepuk', teks: () => t('Hehe!') }, semangat: { muka: 'berbinar', gerak: 'kepal', teks: () => t('Semangat!') }, coba: { muka: 'mikir', gerak: 'garuk', teks: () => t('Coba aja…') },
};
for (const daftar of [EMOT, BALASAN]) for (const k of Object.keys(daftar)) daftar[k].kode = k;   // untuk seruannya di monopoli-ucap.js

/* Ucapan bot sesudah satu langkah: { siapa, teks, muka } atau null. Tanpa undian, dipilih dari nomor putaran supaya tidak itu-itu saja. */
export const ucapanBot = (a, b) => {
  const bot = (i) => b.pemain[i]?.jenis === 'bot', pilih = (...d) => d[(b.ronde + b.giliran + b.kartu) % d.length], x = b.tiba, g = b.giliran;
  for (const k of M.kejadian(a, b)) {
    if (k.jenis === 'rebut') return bot(k.siapa) ? { siapa: k.siapa, muka: 'berbinar', teks: pilih(t('Afwan, kubeli ya!'), t('Ini jadi punyaku ya, akhi.')) } : bot(k.dari) ? { siapa: k.dari, muka: 'kaget', teks: pilih(t('Loh, rumahku!'), t('Awas, nanti kubalas!')) } : null;
    if (k.jenis === 'tukar') return bot(k.siapa) ? { siapa: k.siapa, muka: 'berbinar', teks: t('Tukeran ya, akhi!') } : bot(k.dari) ? { siapa: k.dari, muka: 'kaget', teks: t('Loh, rumahku!') } : null;
    if (k.jenis === 'jemput') return bot(k.siapa) ? { siapa: k.siapa, muka: 'kesal', teks: t('Aduh, kok aku…') } : null;
    if (k.jenis === 'markaz' && bot(k.siapa)) return { siapa: k.siapa, muka: 'berbinar', teks: t('Mabruk buat aku!') };
    if (k.jenis === 'lagi' && bot(k.siapa)) return { siapa: k.siapa, muka: 'senang', teks: pilih(t('Lanjut lagi!'), t('Semalam habis muraja\'ah nih.')) };
  }
  if (b.fase !== 'tiba') return null;
  if (x.jenis === 'mampir' && x.dibayar && !a.tiba?.dibayar) return bot(x.pemilik) ? { siapa: x.pemilik, muka: 'senang', teks: pilih(t('Ahlan wa sahlan!'), t('Syukron, sering-sering ya!')) } : bot(g) && x.dibayar >= 3000 ? { siapa: g, muka: 'kaget', teks: pilih(t('Ya salam, mahal juga…'), t('Uang bulananku…')) } : null;
  return bot(g) && x.benar === false && a.tiba?.benar == null ? { siapa: g, muka: 'sedih', teks: pilih(t('Yah, salah.'), t('Lupa muraja\'ah bab ini.')) } : null;
};
