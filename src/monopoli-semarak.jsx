/* Pengumuman besar di tengah papan Talqeeh Boardgame (markaz berdiri, rumah diambil alih, tinggal satu lagi menang, dan
   seterusnya) dan ucapan pendek lawan komputer. Kejadiannya dihitung oleh kejadian() di monopoli.js. */
import React, { useEffect } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { petakPeta, namaKawasan } from './monopoli-peta.js';
import { IkonPetak, Merek, Potret, Tokoh3d, Wajah } from './monopoli-art.jsx';
import { warnaTim } from './kompetisi-art.jsx';

// `lama`: berapa milidetik tampil. `suara`: nama bunyinya di pages/monopoli.jsx. `pose`: kartu karakternya, bukan bidaknya.
const RAGAM = {
  markaz: { warna: 'emas', lama: 1900, suara: 'markaz', ikon: 'markaz', judul: () => t('Markaz!'), isi: (x, n) => t('{nama} mendirikan markaz di {tempat}. Tidak bisa diambil alih lagi.', n) },
  rebut: { warna: 'merah', lama: 1900, suara: 'rebut', ikon: 'rumah', judul: () => t('Ambil alih!'), isi: (x, n) => t('{nama} mengambil alih {tempat} dari {dari}.', n) },
  kawasan: { warna: 'emas', lama: 1700, suara: 'markaz', ikon: 'piala', judul: () => t('Satu kawasan!'), isi: (x, n) => t('{nama} menguasai {kawasan}. Biaya mampirnya dua kali lipat.', n) },
  daurah: { warna: 'hijau', lama: 1600, suara: 'koin', ikon: 'daurah', judul: (x) => t('Daurah {n}x!', { n: x.kali }), isi: (x, n) => t('{tempat} ramai. Biaya mampirnya {kali} kali lipat.', n) },
  awas: { warna: 'merah', lama: 2000, suara: 'awas', ikon: null, judul: () => t('Awas!'), isi: (x, n) => (x.cara === 'baris' ? t('{nama} tinggal butuh {tempat} untuk menguasai satu sisi papan dan menang.', n) : t('{nama} tinggal butuh {tempat} untuk menguasai tiga kawasan dan menang.', n)), aku: (x, n) => t('Kamu tinggal butuh {tempat} untuk menang!', n), judulAku: () => t('Satu lagi!') },
  lagi: { warna: 'hijau', lama: 1100, suara: 'lagi', ikon: 'dadu', judul: () => t('Lempar lagi!'), isi: (x, n) => t('Dadu {nama} kembar, jadi boleh melempar lagi.', n) },
  panen: { warna: 'emas', lama: 1500, suara: 'markaz', ikon: 'uang', judul: () => t('Panen!'), isi: (x, n) => t('Pohon Talqeeh berbuah. {nama} memanen {panen} LE.', n) },
  ngebut: { warna: 'merah', lama: 1700, suara: 'salah', ikon: 'syuun', judul: () => t('Kembar tiga kali!'), isi: (x, n) => t('{nama} disuruh antre di Syu\'un.', n) },
  musim: { warna: 'merah', lama: 2200, suara: 'awas', ikon: 'kitab', judul: () => t('Musim Imtihan!'), isi: () => t('Putaran-putaran terakhir. Semua biaya mampir dua kali lipat.') },
  talang: { warna: 'hijau', lama: 2000, suara: 'koin', ikon: 'uang', judul: () => t('Ditalangi!'), isi: (x, n) => t('Uang {nama} habis. Kekeluargaan patungan {uang} LE, cuma sekali ini.', n) },
  bangkrut: { warna: 'merah', lama: 1900, suara: 'salah', ikon: null, pose: 'sedih', judul: () => t('Kehabisan uang!'), isi: (x, n) => t('{nama} keluar dari permainan.', n) },
  menang: { warna: 'emas', lama: 3000, suara: 'menang', ikon: 'piala', pose: 'menang', judul: (x) => (x.cara === 'baris' ? t('Satu sisi papan!') : t('Tiga kawasan!')), isi: (x, n) => t('{nama} menang mendadak!', n) },
};
export const diumumkan = (x) => !!RAGAM[x.jenis];
export const suaraSemarak = (x) => RAGAM[x.jenis].suara;

export const Semarak = ({ x, s, cepat, onSelesai }) => {
  const r = RAGAM[x.jenis], p = x.siapa != null && s.pemain[x.siapa], aku = p && p.jenis === 'aku', petak = petakPeta(s.peta);
  const n = { nama: p?.nama, dari: x.dari != null && s.pemain[x.dari].nama, tempat: x.petak != null && t(petak[x.petak].nama), kawasan: x.kawasan && t(namaKawasan(s.peta, x.kawasan)), kali: x.kali, uang: M.TALANGAN.toLocaleString('id-ID'), panen: M.PANEN.toLocaleString('id-ID') };
  useEffect(() => { const id = setTimeout(onSelesai, r.lama * (cepat ? 0.7 : 1)); return () => clearTimeout(id); }, [x]);
  return (
    <button type="button" className="mp-semarak" data-semarak={x.jenis} data-warna={r.warna} aria-live="assertive" onClick={onSelesai}>
      <span className="pancar" aria-hidden="true"/>
      <span className="isi">
        <span className="tokoh" aria-hidden="true">{p && r.pose ? <Potret p={p} pose={r.pose}/> : p ? <Tokoh3d p={p} size="100%" className="aspect-square"/> : <Merek nama="duktur" className="aspect-square h-full"/>}{r.ikon && <IkonPetak nama={r.ikon} className="benda"/>}</span>
        <b className="besar">{(aku && r.judulAku || r.judul)(x)}</b>
        <span className="kecil">{(aku && r.aku || r.isi)(x, n)}</span>
      </span>
    </button>
  );
};

/* Lencana kecil di atas papan saat kekuatan satu karakter aktif. `x`: { siapa, kode } dari M.dayaAktif. Permainannya tidak berhenti. */
export const KabarDaya = ({ x, s, cepat, onSelesai }) => {
  const p = s.pemain[x.siapa], k = M.KEKUATAN[x.kode];
  useEffect(() => { const id = setTimeout(onSelesai, cepat ? 1500 : 2300); return () => clearTimeout(id); }, [x]);
  return (
    <div className="mp-kabar-daya" data-daya-aktif={x.kode} role="status" style={{ '--w': warnaTim(p.rupa.kode) }}>
      <span className="foto"><Wajah p={p}/></span><span className="teks"><i>{p.jenis === 'aku' ? t('Kekuatanmu aktif!') : t('Kekuatan {nama}', { nama: p.nama })}</i><b>{t(k.nama)}</b></span><span className="lambang"><IkonPetak nama={k.gambar}/></span>
    </div>
  );
};

/* Ucapan bot sesudah satu langkah: { siapa, teks } atau null. Tanpa undian, dipilih dari nomor putaran supaya tidak itu-itu saja. */
export const ucapanBot = (a, b) => {
  const bot = (i) => b.pemain[i]?.jenis === 'bot', pilih = (...d) => d[(b.ronde + b.giliran + b.kartu) % d.length], x = b.tiba, g = b.giliran;
  for (const k of M.kejadian(a, b)) {
    if (k.jenis === 'rebut') return bot(k.siapa) ? { siapa: k.siapa, teks: pilih(t('Afwan, kubeli ya!'), t('Ini jadi punyaku ya, akhi.')) } : bot(k.dari) ? { siapa: k.dari, teks: pilih(t('Loh, rumahku!'), t('Awas, nanti kubalas!')) } : null;
    if (k.jenis === 'markaz' && bot(k.siapa)) return { siapa: k.siapa, teks: t('Mabruk buat aku!') };
    if (k.jenis === 'lagi' && bot(k.siapa)) return { siapa: k.siapa, teks: pilih(t('Lanjut lagi!'), t('Semalam habis muraja\'ah nih.')) };
  }
  if (b.fase !== 'tiba') return null;
  if (x.jenis === 'mampir' && x.dibayar && !a.tiba?.dibayar) return bot(x.pemilik) ? { siapa: x.pemilik, teks: pilih(t('Ahlan wa sahlan!'), t('Syukron, sering-sering ya!')) } : bot(g) && x.dibayar >= 3000 ? { siapa: g, teks: pilih(t('Ya salam, mahal juga…'), t('Uang bulananku…')) } : null;
  return bot(g) && x.benar === false && a.tiba?.benar == null ? { siapa: g, teks: pilih(t('Yah, salah.'), t('Lupa muraja\'ah bab ini.')) } : null;
};
