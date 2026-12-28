/* Bagian layar Talqeeh Boardgame yang berdiri sendiri: aturan bergambar, pilihan map, kartu yang berbalik, dan konfeti.
   Angka di aturan diambil dari src/monopoli.js, jadi ikut berubah kalau aturan mainnya diubah. */
import React, { useEffect, useRef, useState } from 'react';
import { t } from './i18n.js';
import * as M from './monopoli.js';
import { PETA, petakPeta, namaKawasan } from './monopoli-peta.js';
import { VERSI } from './monopoli-lembar.js';
import { IKON_KARTU } from './monopoli-ikon.js';
import { KURS, le, rupiah } from './monopoli-uang.js';
import { GambarPohon, IkonPetak, Logo } from './monopoli-art.jsx';
import { KartuKekuatan, LencanaKelas } from './monopoli-karakter.jsx';

export const WARNA_TINGKAT = ['#a9e3c1', '#ffc531', '#ffa98c'];
export const TINGKAT = () => [t('Mudah'), t('Sedang'), t('Sulit')];
export const sampul = (peta) => `/assets/monopoli/sampul-${peta}.webp?v=${VERSI}`;

/* ── Aturan main ── */
const PANGGUNG = { pohon: '#0a6b49', adil: '#ffc531', jalan: '#2f86d1', rumah: '#17a06b', petak: '#e0527f', uang: '#ef7a35' };
const Baris = ({ gambar, judul, children }) => (
  <li className="flex items-start gap-3.5 py-2"><IkonPetak nama={gambar} className="mt-0.5 h-7 w-7 shrink-0"/><p className="min-w-0 text-[15px] leading-snug"><b>{judul}.</b> {children}</p></li>
);
const contohBiaya = (i, lantai, lengkap) => {
  const milik = { [i]: { p: 0, lantai } };
  if (lengkap) M.PETAK.forEach((p, j) => { if (p.kawasan === M.PETAK[i].kawasan) milik[j] ||= { p: 0, lantai: 1 }; });
  return M.biayaMampir({ milik }, i);
};
const HALAMAN = [
  { warna: 'pohon', gambar: ['kitab', 'dadu', 'piala'], judul: () => t('Baca dulu, baru main'), Isi: () => <>
    <p>{t('Materimu dibagi jadi beberapa bab. Sebelum papannya dibuka, kamu membaca ringkasan bab pertama.')}</p>
    <p className="mt-2.5">{t('Soal untuk menyewa rumah dan mendapat bekal diambil dari bab yang baru kamu baca.')}</p>
    <p className="mt-2.5">{t('Tiap ganti putaran kamu ditanya: sudah paham? Kalau sudah, bab berikutnya dibuka. Kalau belum, babnya dibaca lagi.')}</p></> },
  { warna: 'adil', gambar: ['piala', 'markaz', 'uang'], judul: () => t('Tiga jalan jadi juara'), Isi: () => <>
    <p>{t('Semua pemain berangkat dengan bekal {n} LE ({rp}). Yang jalan belakangan dapat sedikit lebih banyak.', { n: le(M.MODAL), rp: rupiah(M.MODAL) })}</p>
    <ol className="mt-2 grid list-decimal gap-1.5 pl-5">
      <li>{t('Kuasai semua tempat di satu sisi papan: langsung menang.')}</li>
      <li>{t('Kuasai tiga kawasan sewarna: langsung menang.')}</li>
      <li>{t('Atau jadi yang paling kaya di putaran terakhir, dihitung dari uang dan nilai rumah belajarmu.')}</li>
    </ol>
    <p className="mt-2 text-[14px]">{t('Harganya dibuat dekat dengan Kairo sekarang: harga tempat kira-kira sewa flat sebulan. 1 LE sekitar Rp{n}.', { n: KURS })}</p>
  </> },
  { warna: 'jalan', gambar: ['dadu', 'pihak'], judul: () => t('Lempar dadunya'), Isi: () => <>
    <p>{t('Tahan tombol Lempar, lalu lepas. Bisa juga diketuk dua kali. Angkanya acak, seperti dua dadu biasa.')}</p>
    <ul className="mt-2 grid list-disc gap-1.5 pl-5">
      <li>{t('Meterannya tenaga lemparanmu. Makin tinggi Kendali dadu karaktermu, makin sering hasilnya ikut: pelan maju sedikit, kencang maju jauh.')}</li>
      <li>{t('Dadu kembar, kamu melempar lagi. Kembar tiga kali berturut-turut, kamu antre di Syu\'un.')}</li>
      <li>{t('Tombol Ganjil dan Genap membuat hasilnya pasti ganjil atau pasti genap. Jatahnya terbatas.')}</li>
    </ul>
    <p className="mt-2.5 rounded-[16px] px-4 py-3 text-[14px]" style={{ background: 'var(--baik)' }}>{t('Permainan ini tanpa taruhan dan tanpa uang sungguhan. Yang menentukan rumahmu tetap jawaban soalnya.')}</p>
  </> },
  { warna: 'rumah', gambar: ['rumah', 'markaz'], judul: () => t('Jawab benar, rumahnya jadi milikmu'), Isi: ({ peta }) => { const p = petakPeta(peta)[1]; return <>
    <p>{t('Berhenti di tempat kosong, pilih tinggi rumahnya, lalu jawab soalnya. 1 lantai soal mudah, 2 lantai sedang, 3 lantai sulit. Salah? Coba lagi waktu singgah berikutnya.')}</p>
    <p className="mt-2">{t('Singgah lagi di rumahmu yang sudah 3 lantai, jadikan markaz.')}</p>
    <table className="mp-tabel mt-3"><caption>{t('Contoh: {nama}, harga {n} LE', { nama: t(p.nama), n: le(p.harga) })}</caption><tbody>
      {[1, 3, 4].map(n => <tr key={n}><th scope="row">{n === M.MARKAZ ? t('markaz') : t('{n} lantai', { n })}</th><td>{t('dibayar {n} LE', { n: le(contohBiaya(1, n)) })}</td></tr>)}
      <tr><th scope="row">{t('1 lantai, tiga tempat di {nama} milikmu', { nama: t(namaKawasan(peta, p.kawasan)) })}</th><td>{t('dibayar {n} LE', { n: le(contohBiaya(1, 1, true)) })}</td></tr>
    </tbody></table>
  </>; } },
  { warna: 'uang', gambar: ['rumah', 'uang'], judul: () => t('Ambil alih rumah lawan'), Isi: () => <>
    <p>{t('Berhenti di rumah lawan, kamu harus patungan. Jawab benar, cukup bayar separuh, dan rumahnya boleh kamu ambil alih kalau uangmu cukup. Pemiliknya dibayar dua kali nilainya.')}</p>
    <p className="mt-2">{t('Cuma markaz yang tidak bisa diambil alih. Jadi kalau ada lawan yang tinggal butuh satu tempat lagi, tempat itu bertanda seru di papan. Buru-buru rebut!')}</p>
  </> },
  { warna: 'petak', gambar: ['tramco', 'daurah', 'kejutan'], judul: () => t('Kenali petak istimewa'), Isi: () => <ul>
    <Baris gambar="mulai" judul={t('Mulai')}>{t('Lewat sini dapat kiriman {n} LE. Berhenti pas di sini, tambah satu lantai di rumahmu.', { n: le(M.BONUS_PUTARAN) })}</Baris>
    <Baris gambar="tramco" judul={t('Mahattah')}>{t('Naik tramco ke petak mana saja, ongkosnya {n} LE.', { n: le(M.ONGKOS_TRAMCO) })}</Baris>
    <Baris gambar="daurah" judul={t('Daurah')}>{t('Adakan daurah di rumahmu, biaya mampirnya berlipat sampai 5 kali.')}</Baris>
    <Baris gambar="syuun" judul={t("Syu'un")}>{t('Berkasmu disuruh balik besok. Keluar dengan jawaban benar atau dadu kembar.')}</Baris>
    <Baris gambar="kejutan" judul={t('Kejutan')}>{t('Kabar khas Masisir: beasiswa, iqamah, karneh gratis numpang, sampai rumah lawan mati listrik.')}</Baris>
    <Baris gambar="kartu" judul={t('Talaqqi')}>{t('Ikut talaqqi: dapat uang saku {n} LE. Jawab benar, dapat satu bekal.', { n: le(M.HADIAH_KARTU) })}</Baris>
    <Baris gambar="kitab" judul={t('Maktabah')}>{t('Fotokopi diktat {n} LE, dapat 1 bantuan.', { n: le(M.PETAK.find(p => p.jenis === 'kitab').harga) })}</Baris>
  </ul> },
  { warna: 'rumah', gambar: ['kekuatan', 'tameng'], judul: () => t('Kekuatan karakter'), Isi: () => <>
    <p>{t('Tiap karakter punya satu kekuatan khas. Dayanya terisi satu ruas tiap kamu menjawab benar. Sesudah {n} ruas, kekuatannya aktif sendiri di kesempatan berikutnya, lalu mengisi lagi dari awal.', { n: M.DAYA_PENUH })}</p>
    <div className="mt-3 grid gap-2">{['nego', 'tameng'].map(k => <KartuKekuatan key={k} kode={k}/>)}</div>
    <p className="mt-3">{t('Mau racik sendiri? Buat Karakterku di lobi: atur tampilannya, lalu pasang {n} kekuatan dari koleksimu. Koleksinya bertambah dari soal yang kamu jawab benar.', { n: M.SLOT })}</p>
  </> },
  { warna: 'adil', gambar: ['kantong', 'kunci', 'toa'], judul: () => t('Karakter dan bekal'), Isi: () => <>
    <p>{t('Tingkat karakter mulai B sampai SS. Yang lebih tinggi terbuka dari jumlah soal yang kamu jawab benar, dan levelnya naik dengan poin ilmu.')}</p>
    <ul className="mp-daftar-tingkat">{Object.entries(M.KEAHLIAN).map(([k, x]) => <li key={k}><LencanaKelas p={{ keahlian: k }}/><b>{t(x.nama)}</b><span>{x.syarat ? t('{n} jawaban benar', { n: x.syarat }) : t('dari awal')}</span></li>)}</ul>
    <ul className="mt-1.5">
      <Baris gambar="bantuan" judul={t('Bantuan')}>{t('Membuang 2 pilihan yang salah.')}</Baris>
      <Baris gambar="karneh" judul={t('Karneh')}>{t('Numpang gratis di rumah lawan, sekali pakai.')}</Baris>
      <Baris gambar="izin" judul={t('Surat izin')}>{t('Menolak satu gangguan: mati listrik atau bongkar lantai.')}</Baris>
    </ul>
    <p className="mt-2">{t('Benar {n} kali beruntun, dapat satu bekal.', { n: M.BERUNTUN })}</p>
  </> },
  { warna: 'pohon', gambar: ['#pohon1', '#pohon3', '#pohon5'], judul: () => t('Tumbuhkan Pohon Talqeeh'), Isi: () => <>
    <p>{t('Talqeeh (تلقيح) artinya penyerbukan, yang membuat tanaman berbuah. Pohon di tengah papan tumbuh setahap tiap ada pemain yang menjawab benar.')}</p>
    <p className="mt-2">{t('Di tahap kelima pohonnya berbuah, dan pemain yang jawabannya membuat itu terjadi memanen {n} LE. Lalu pohonnya tumbuh lagi dari awal.', { n: le(M.PANEN) })}</p>
  </> },
  { warna: 'uang', gambar: ['kitab', 'bantuan'], judul: () => t('Hati-hati di Musim Imtihan'), Isi: () => <>
    <p>{t('Di seperempat putaran terakhir semua biaya mampir dua kali lipat, jadi yang tertinggal pun masih bisa membalik keadaan.')}</p>
    <p className="mt-2">{t('Kalau uangmu kurang saat harus membayar, rumahmu yang paling murah ditutup dan kembali separuh harganya. Kalau tetap kurang, kekeluargaan patungan {n} LE sekali. Sesudah itu kamu keluar.', { n: le(M.TALANGAN) })}</p>
  </> },
];
export const JUMLAH_ATURAN = HALAMAN.length;
export const Aturan = ({ peta, akhir, onSelesai }) => {
  const [n, setN] = useState(0), { warna, gambar, judul, Isi } = HALAMAN[n], habis = n === HALAMAN.length - 1;
  return (
    <div className="mp-aturan" data-aturan={n + 1}>
      <div className="mp-panggung" style={{ background: PANGGUNG[warna], color: warna === 'adil' ? '#07382a' : '#fff6df' }} aria-hidden="true">{gambar.map((x, i) => (x[0] === '#' ? <GambarPohon key={x} tahap={+x.slice(-1)} className="mp-loncat"/> : <IkonPetak key={`${n}-${x}`} nama={x} className="mp-loncat" style={{ animationDelay: `${i * 70}ms` }}/>))}</div>
      <div className="mp-aturan-isi" aria-live="polite"><h2 className="mp-h mb-3 text-[26px] leading-tight">{judul()}</h2><Isi peta={peta}/></div>
      <div className="mp-aturan-kaki flex items-center gap-2.5">
        {n > 0 ? <button type="button" className="mp-btn polos" onClick={() => setN(n - 1)}>{t('Kembali')}</button> : <button type="button" className="mp-btn polos" data-lewati-aturan onClick={onSelesai}>{t('Lewati')}</button>}
        <p className="flex-1 text-center text-sm font-bold" style={{ color: 'var(--redup)' }}>{t('{n} dari {m}', { n: n + 1, m: HALAMAN.length })}</p>
        <button type="button" className="mp-btn hijau" data-aturan-lanjut onClick={() => (habis ? onSelesai() : setN(n + 1))}>{habis ? akhir : t('Lanjut')}</button>
      </div>
    </div>
  );
};

/* ── Kartu Talaqqi dan Kejutan: berbalik di tengah papan saat baru disinggahi ── */
export const KartuTiba = ({ tiba, ruang }) => {   // ruang: { atas, bawah, kiri, kanan } yang tertutup panel
  const ilmu = tiba.jenis === 'kartu', k = ilmu ? { gambar: 'ilmu', teks: 'Satu ilmu dari materimu.', uang: tiba.uang } : M.KEJUTAN[tiba.nomor];
  return (
    <div className="mp-kartu-ruang" aria-hidden="true" style={{ top: ruang.atas + 6, bottom: ruang.bawah + 6, left: ruang.kiri || 0, right: ruang.kanan || 0 }}>
      <div className="mp-balik" data-kartu-tiba={tiba.jenis}>
        <div className="mp-muka belakang"><Logo gelap/></div>
        <div className="mp-muka depan" style={ilmu ? { '--wk': '#2f86d1' } : { '--wk': '#ffc531', '--tk': '#07382a' }}>
          <div className="atas"><b className="judul">{ilmu ? t('Talaqqi') : t('Kejutan')}</b><IkonPetak nama={IKON_KARTU[k.gambar] || k.gambar} className="gambar"/></div>
          <span className="teks">{t(k.teks)}</span>
          <b className="jumlah" style={k.uang < 0 ? { color: 'var(--merah)' } : undefined}>{k.karneh ? t('+{n} karneh', { n: k.karneh }) : k.aksi ? t('Pilih rumah lawan') : k.bantuan ? t('+{n} bantuan', { n: k.bantuan }) : `${k.uang > 0 ? '+' : '−'}${le(Math.abs(k.uang))} LE`}</b>
        </div>
      </div>
    </div>
  );
};

/* ── Penjelasan Pohon Talqeeh ── */
export const TentangPohon = ({ s }) => {
  const n = M.tahapPohon(s), sisa = n === M.TAHAP_BUAH ? M.TAHAP_BUAH : M.TAHAP_BUAH - n;
  return (
    <div className="flex gap-4">
      <GambarPohon tahap={n} className="h-28 w-28 shrink-0"/>
      <div className="min-w-0">
        <h2 className="mp-h text-[22px] leading-tight">{t('Pohon Talqeeh')}</h2>
        <p className="mt-2 text-[15px] leading-relaxed">{t('Tumbuh setahap tiap ada pemain yang menjawab benar.')} <b>{sisa === 1 ? t('Jawaban benar berikutnya memanen {u} LE.', { u: le(M.PANEN) }) : t('{n} jawaban benar lagi berbuah, dan yang menjawabnya dapat {u} LE.', { n: sisa, u: le(M.PANEN) })}</b></p>
      </div>
    </div>
  );
};

/* ── Konfeti sekali jalan di halaman hasil ── */
export const Konfeti = () => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, g = el.getContext('2d');
    if (!g || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight; el.width = w * dpr; el.height = h * dpr; g.scale(dpr, dpr);
    const WARNA = ['#0a6b49', '#fff6df', '#ef7a35', '#17a06b', '#2f86d1', '#e0527f'], r = Math.random;
    const isi = Array.from({ length: w < 700 ? 120 : 200 }, (_, i) => { const kiri = i % 2; return { x: kiri ? -10 : w + 10, y: h * (0.35 + r() * 0.2), vx: (kiri ? 1 : -1) * (w * 0.25 + r() * w * 0.75), vy: -h * (0.45 + r() * 0.75), u: 6 + r() * 7, p: r() * 6, vp: (r() - 0.5) * 14, c: WARNA[i % 6], bulat: i % 5 === 0 }; });
    let id, lalu = performance.now(), umur = 0;
    const gerak = (kini) => {
      const d = Math.min(0.04, (kini - lalu) / 1000); lalu = kini; umur += d; g.clearRect(0, 0, w, h);
      g.globalAlpha = Math.max(0, Math.min(1, 4.2 - umur));
      for (const k of isi) {
        k.vy += h * 1.15 * d; k.vx *= 1 - 1.4 * d; k.vy = Math.min(k.vy, h * 0.34); k.x += k.vx * d; k.y += k.vy * d; k.p += k.vp * d;
        g.save(); g.translate(k.x, k.y); g.rotate(k.p); g.scale(1, Math.abs(Math.cos(k.p * 1.7)) * 0.85 + 0.15); g.fillStyle = k.c;
        if (k.bulat) { g.beginPath(); g.arc(0, 0, k.u * 0.5, 0, 7); g.fill(); } else g.fillRect(-k.u / 2, -k.u * 0.35, k.u, k.u * 0.7);
        g.restore();
      }
      if (umur < 4.2) id = requestAnimationFrame(gerak); else g.clearRect(0, 0, w, h);
    };
    id = requestAnimationFrame(gerak); return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} aria-hidden="true" data-konfeti className="pointer-events-none absolute inset-0 z-[5] h-full w-full"/>;
};
