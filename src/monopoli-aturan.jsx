/* Aturan main Talqeeh Boardgame: satu karakter pemandu di kiri, paling banyak tiga poin pendek di kanan, dan tombolnya selalu kelihatan.
   Semua angka diambil dari src/monopoli.js, jadi ikut berubah kalau aturan mainnya diubah. */
import React, { useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { WARNA_KAWASAN, namaKawasan, petakPeta } from './monopoli-peta.js';
import { alamatKartu, namaTokoh } from './monopoli-lembar.js';
import { le, rupiah } from './monopoli-uang.js';
import { gambarDadu } from './monopoli-isi-dadu.js';
import { KARTU, LIONTIN, SLOT_LIONTIN, gambarLiontin } from './monopoli-liontin.js';
import { GambarPohon, IkonPetak } from './monopoli-art.jsx';
import { LencanaKelas } from './monopoli-karakter.jsx';

// Biaya mampir di petak `i` kalau rumahnya setinggi `lantai`; `lengkap`: sekawasan milik satu orang.
const contohBiaya = (i, lantai, lengkap) => {
  const milik = { [i]: { p: 0, lantai } };
  if (lengkap) M.PETAK.forEach((p, j) => { if (p.kawasan === M.PETAK[i].kawasan) milik[j] ||= { p: 0, lantai: 1 }; });
  return M.biayaMampir({ milik }, i);
};
const Gambar = ({ nama }) => (nama[0] === '#' ? <GambarPohon tahap={+nama.slice(1)}/> : <IkonPetak nama={nama}/>);
const Poin = ({ isi }) => <ul className="poin">{isi.map(([gambar, judul, teks]) => <li key={judul}><span className="ubin"><Gambar nama={gambar}/></span><p><b>{judul}</b><span>{teks}</span></p></li>)}</ul>;
const Catatan = ({ children }) => <p className="catatan">{children}</p>;

// `pemandu`: [karakter, putri]. `benda`: gambar yang melayang di atasnya.
const HALAMAN = [
  { warna: '#0a6b49', pemandu: ['thalib', false], benda: ['kitab', 'dadu'], judul: () => t('Baca dulu, baru main'), Isi: () => <><Poin isi={[
    ['kitab', t('Baca ringkasannya'), t('Materimu dibagi jadi beberapa bab. Bab pertama dibaca sebelum papannya dibuka.')],
    ['pensil', t('Jawab dari bacaanmu'), t('Soal untuk menyewa rumah dan mendapat bekal diambil dari bab itu.')],
    ['buku', t('Ditanya tiap ganti putaran'), t('Sudah paham, bab berikutnya dibuka. Belum paham, babnya dibaca lagi.')],
  ]}/><Catatan>{t('Modal awal {n} LE, {rp}.', { n: le(M.MODAL), rp: rupiah(M.MODAL) })}</Catatan></> },
  { warna: '#c98a12', pemandu: ['syaikh', false], benda: ['piala', 'uang'], judul: () => t('Empat jalan jadi juara'), Isi: () => <Poin isi={[
    ['daurah', t('Kuasai satu sisi papan'), t('Semua tempat di satu sisi jadi milikmu: langsung menang.')],
    ['rumah', t('Kumpulkan warnanya'), t('Punya satu tempat di kelima warna, atau dua warna penuh: langsung menang.')],
    ['markaz', t('Dirikan tiga markaz'), t('Tiga markaz berdiri, langsung menang.')],
    ['uang', t('Jadi yang paling kaya'), t('Kalau sampai putaran terakhir, yang dihitung uang dan nilai rumahmu.')],
  ]}/> },
  { warna: '#2673b8', pemandu: ['maba', false], benda: ['dadu', 'pihak'], judul: () => t('Lempar dadunya'), Isi: () => <><Poin isi={[
    ['dadu', t('Tahan, lalu lepas'), t('Angkanya acak. Makin tinggi Kendali dadu karaktermu, makin sering tenaga lemparanmu ikut.')],
    ['paket', t('Dadu kembar'), t('Kamu melempar lagi. Kembar tiga kali berturut-turut, kamu antre di Syu\'un.')],
    ['pihak', t('Ganjil atau Genap'), t('Dua tombol yang membuat hasilnya pasti ganjil atau genap. Jatahnya terbatas.')],
  ]}/><Catatan>{t('Permainan ini tanpa taruhan dan tanpa uang sungguhan.')}</Catatan></> },
  { warna: '#12805a', pemandu: ['mulazim', true], benda: ['rumah', 'markaz'], judul: () => t('Jawab benar, rumahnya jadi milikmu'), Isi: ({ peta }) => { const p = petakPeta(peta)[1]; return <><Poin isi={[
    ['rumah', t('Pilih tinggi rumahnya'), t('1 lantai soal mudah, 2 lantai sedang, 3 lantai sulit. Salah? Coba lagi waktu singgah berikutnya.')],
    ['markaz', t('Naikkan jadi markaz'), t('Singgah lagi di rumahmu yang sudah 3 lantai.')],
  ]}/><div className="harga"><p>{t('Biaya mampir di {nama}, dalam LE', { nama: t(p.nama) })}</p><dl>{[[t('{n} lantai', { n: 1 }), contohBiaya(1, 1)], [t('Sekawasan'), contohBiaya(1, 1, true)], [t('{n} lantai', { n: 3 }), contohBiaya(1, 3)], [t('Markaz'), contohBiaya(1, M.MARKAZ)]].map(([k, n]) => <div key={k}><dt>{k}</dt><dd>{le(n)}</dd></div>)}</dl></div></>; } },
  { warna: '#2673b8', pemandu: ['azhariy', true], benda: ['kekuatan', 'gembok'], judul: () => t('Tiap warna punya efek'), Isi: ({ peta }) => <><p className="antar">{t('Punya {n} tempat sewarna, efeknya aktif. Punya ketiganya, biaya mampirnya juga dua kali lipat.', { n: M.ISTIMEWA_MULAI })}</p>
    <ul className="petak warna">{Object.entries(M.ISTIMEWA).map(([k, x]) => <li key={k} style={{ '--k': WARNA_KAWASAN[k] }}><IkonPetak nama={x.gambar}/><p><b>{t(namaKawasan(peta, k))}</b><span>{t(x.ket)}</span></p></li>)}</ul></> },
  { warna: '#d2622a', pemandu: ['bahits', false], benda: ['kunci', 'uang'], judul: () => t('Ambil alih rumah lawan'), Isi: () => <Poin isi={[
    ['uang', t('Singgah di rumah lawan'), t('Kamu harus patungan. Jawab benar, cukup bayar separuh.')],
    ['kunci', t('Rebut rumahnya'), t('Sesudah jawab benar, bayar dua kali nilainya dan rumahnya jadi milikmu. Markaz tidak bisa direbut.')],
    ['toa', t('Awas tanda seru'), t('Lawan tinggal butuh tempat itu untuk menang. Buru-buru rebut!')],
  ]}/> },
  { warna: '#c2436b', pemandu: ['thalib', true], benda: ['tramco', 'kejutan'], judul: () => t('Kenali petak istimewa'), Isi: () => <ul className="petak">{[
    ['mulai', t('Mulai'), t('Lewat dapat {n} LE. Berhenti pas di sini, tambah satu lantai.', { n: le(M.BONUS_PUTARAN) })],
    ['tramco', t('Mahattah'), t('Naik ke petak mana saja, {n} LE.', { n: le(M.ONGKOS_TRAMCO) })],
    ['daurah', t('Daurah'), t('Biaya mampir rumahmu berlipat.')],
    ['syuun', t("Syu'un"), t('Ditahan di sini sampai bebas.')],
    ['kejutan', t('Kejutan'), t('Ambil satu dari tiga kartu.')],
    ['kartu', t('Talaqqi'), t('Dapat {n} LE. Jawab benar, dapat bekal.', { n: le(M.HADIAH_KARTU) })],
    ['kitab', t('Maktabah'), t('Bayar {n} LE, dapat 1 bantuan.', { n: le(M.PETAK.find(p => p.jenis === 'kitab').harga) })],
  ].map(([gambar, judul, teks]) => <li key={gambar}><IkonPetak nama={gambar}/><p><b>{judul}</b><span>{teks}</span></p></li>)}</ul> },
  { warna: '#b23a2c', pemandu: ['bahits', false], benda: ['kejutan', 'syuun'], judul: () => t("Kartu tertutup dan Syu'un"), Isi: () => <Poin isi={[
    ['kejutan', t('Ambil satu dari tiga kartu'), t('Isinya kartu khusus atau kabar: tukar rumah, tramco gratis, sampai menahan lawan.')],
    [KARTU.bebas.gambar, t('Ada kartu yang disimpan'), t('Bebas Antre, Gembok Baja, dan Kupon Sewa terpakai sendiri saat dibutuhkan.')],
    ['syuun', t("Syu'un itu penjaranya"), t('Keluar dengan jawaban benar, dadu kembar, atau bayar {n} LE.', { n: le(M.TEBUS) })],
  ]}/> },
  { warna: '#c98a12', pemandu: ['azhariy', true], benda: ['liontin-sabit', 'dadu-kayu'], judul: () => t('Andalan dan dadu'), Isi: () => <Poin isi={[
    [gambarLiontin('sabit'), t('Pilih {n} andalan', { n: SLOT_LIONTIN }), t('Dipilih sebelum papannya dibuka, jadi sesuaikan dengan caramu main.')],
    [gambarLiontin('pena'), t('Terpakai sendiri'), t('Contohnya {nama}: {ket}', { nama: t(LIONTIN.pena.nama), ket: t(LIONTIN.pena.ket) })],
    [gambarDadu('kayu'), t('Pilih dadunya juga'), t('Angkanya sama acaknya. Yang beda gaya mendarat dan bonus kecilnya.')],
  ]}/> },
  { warna: '#12805a', pemandu: ['azhariy', false], benda: ['kekuatan', 'tameng'], judul: () => t('Kekuatan karakter'), Isi: () => { const k = M.KEKUATAN.tameng; return <Poin isi={[
    ['kekuatan', t('Terisi dari jawaban benar'), t('Sesudah {n} jawaban benar, kekuatan khas karaktermu aktif sendiri.', { n: M.DAYA_PENUH })],
    [k.gambar, t('Contohnya {nama}', { nama: t(k.nama) }), t(k.ket)],
    ['sendiri', t('Racik Karakterku'), t('Buat di lobi, lalu pasang {n} kekuatan dari koleksimu.', { n: M.SLOT })],
  ]}/>; } },
  { warna: '#c98a12', penuh: true, judul: () => t('Tingkat karakter'), Isi: () => <><p className="antar">{t('Yang lebih tinggi terbuka dari jumlah soal yang kamu jawab benar.')}</p>
    <ul className="tingkat">{Object.entries(M.KEAHLIAN).map(([k, x], i) => <li key={k}><span className="foto" data-kelas={M.kelas({ keahlian: k })}><img src={alamatKartu(namaTokoh(k, i % 2 === 1))} alt="" loading="lazy"/><LencanaKelas p={{ keahlian: k }}/></span><b>{t(x.nama)}</b><small>{x.syarat ? t('{n} benar', { n: x.syarat }) : t('dari awal')}</small></li>)}</ul></> },
  { warna: '#2673b8', pemandu: ['mulazim', false], benda: ['ransel', 'karneh'], judul: () => t('Bekal di tasmu'), Isi: () => <><Poin isi={[
    ['bantuan', t('Bantuan'), t('Membuang 2 pilihan yang salah.')],
    ['karneh', t('Karneh'), t('Numpang gratis di rumah lawan, sekali pakai.')],
    ['izin', t('Surat izin'), t('Menolak satu gangguan: mati listrik atau bongkar lantai.')],
  ]}/><Catatan>{t('Benar {n} kali beruntun, dapat satu bekal.', { n: M.BERUNTUN })}</Catatan></> },
  { warna: '#0a6b49', pemandu: ['syaikh', true], benda: ['#5', '#3'], judul: () => t('Tumbuhkan Pohon Talqeeh'), Isi: () => <Poin isi={[
    ['#1', t('Talqeeh artinya penyerbukan'), t('Yang membuat tanaman berbuah, seperti ilmu yang dibagi.')],
    ['#3', t('Tumbuh dari jawaban benar'), t('Satu tahap tiap ada pemain yang menjawab benar.')],
    ['#5', t('Panen di tahap kelima'), t('Yang jawabannya membuat pohonnya berbuah memanen {n} LE.', { n: le(M.PANEN) })],
  ]}/> },
  { warna: '#b23a2c', pemandu: ['bahits', true], benda: ['kitab', 'celengan'], judul: () => t('Hati-hati di Musim Imtihan'), Isi: () => <Poin isi={[
    ['syuun', t('Biaya mampir dua kali lipat'), t('Berlaku di seperempat putaran terakhir, jadi yang tertinggal masih bisa membalik keadaan.')],
    ['celengan', t('Uangmu kurang?'), t('Rumahmu yang paling murah ditutup, dan separuh harganya kembali.')],
    ['pihak', t('Patungan kekeluargaan'), t('Masih kurang juga, kamu dibantu {n} LE sekali saja. Sesudah itu kamu keluar.', { n: le(M.TALANGAN) })],
  ]}/> },
];
export const JUMLAH_ATURAN = HALAMAN.length;
export const Aturan = ({ peta, akhir, onSelesai }) => {
  const [n, setN] = useState(0), { warna, pemandu, benda = [], penuh, judul, Isi } = HALAMAN[n], habis = n === HALAMAN.length - 1;
  return (
    <div className="mp-buku" data-aturan={n + 1} data-penuh={penuh || undefined} style={{ '--wp': warna }}>
      {!penuh && <div className="panggung" aria-hidden="true" key={n}>
        <span className="benda satu"><Gambar nama={benda[0]}/></span><span className="benda dua"><Gambar nama={benda[1]}/></span>
        <img src={alamatKartu(namaTokoh(...pemandu))} alt=""/>
      </div>}
      <div className="isi" aria-live="polite"><h2>{judul()}</h2><Isi peta={peta}/></div>
      <div className="kaki">
        {n > 0 ? <button type="button" className="mp-btn polos kecil" onClick={() => setN(n - 1)}>{t('Kembali')}</button> : <button type="button" className="mp-btn polos kecil" data-lewati-aturan onClick={onSelesai}>{t('Lewati')}</button>}
        <p className="titik" role="img" aria-label={t('{n} dari {m}', { n: n + 1, m: HALAMAN.length })}>{HALAMAN.map((_, i) => <i key={i} data-kini={i === n || undefined}/>)}</p>
        <button type="button" className="mp-btn hijau kecil" data-aturan-lanjut onClick={() => (habis ? onSelesai() : setN(n + 1))}>{habis ? akhir : t('Lanjut')}</button>
      </div>
    </div>
  );
};
