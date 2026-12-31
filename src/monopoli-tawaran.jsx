/* Tawaran paket utama di akhir ronde kualifikasi Piala: di kartu hasil (TawaranPanggung) dan di halaman pembahasan (TawaranPembahasan).
   Hanya untuk akun yang belum berlangganan, dan tidak ada di final. Yang ditulis cuma yang benar: jumlah salahnya dari ronde itu, dan harganya
   harga yang akan ditagih ke akun ini. Potongan mainnya sama dengan talqeeh.id/main (monopoli-coba.jsx), sekali per akun. */
import React from 'react';
import { t, addDict } from './i18n.js';
import { HARGA_MAIN } from './bonus-harga.js';
import { HARGA_LAMA } from './termin.js';

addDict('ms', {
  'Kamu salah {n} soal {maddah}': 'Anda salah {n} soalan {maddah}', 'Kamu salah {n} soal': 'Anda salah {n} soalan',
  'Semua jawabanmu benar!': 'Semua jawapan anda betul!',
  'Ronde ini selesai': 'Pusingan ini selesai',
  'Paket Imtihan {harga}': 'Paket Imtihan {harga}',
  'berlaku 24 jam': 'sah 24 jam',
  'Ambil': 'Ambil', 'Lihat': 'Lihat', 'Sebentar…': 'Sebentar…',
  'Unggah muqarrarmu, lalu AI menjelaskan bagian yang belum kamu paham dan menyusun soal latihan berbahasa Arab dari isinya.': 'Muat naik muqarrar anda, kemudian AI menerangkan bahagian yang belum anda faham dan menyusun soalan latihan berbahasa Arab daripada isinya.',
  'Ambil harga {harga}': 'Ambil harga {harga}',
  'Lihat Paket Imtihan': 'Lihat Paket Imtihan',
  'Harga ini hadiah main Piala, berlaku 24 jam sejak diambil. Tanpa membeli pun kamu tetap bisa ikut Piala sampai selesai.': 'Harga ini hadiah bermain Piala, sah 24 jam sejak diambil. Tanpa membeli pun anda tetap boleh menyertai Piala hingga selesai.',
  'Tanpa membeli pun kamu tetap bisa ikut Piala sampai selesai.': 'Tanpa membeli pun anda tetap boleh menyertai Piala hingga selesai.',
});
addDict('en', {
  'Kamu salah {n} soal {maddah}': 'You missed {n} in {maddah}', 'Kamu salah {n} soal': 'You missed {n} questions',
  'Semua jawabanmu benar!': 'All your answers were correct!',
  'Ronde ini selesai': 'Round finished',
  'Paket Imtihan {harga}': 'Paket Imtihan {harga}',
  'berlaku 24 jam': 'for 24 hours',
  'Ambil': 'Get it', 'Lihat': 'See it', 'Sebentar…': 'One moment…',
  'Unggah muqarrarmu, lalu AI menjelaskan bagian yang belum kamu paham dan menyusun soal latihan berbahasa Arab dari isinya.': 'Upload your course book, and the AI explains the parts you have not understood and writes Arabic practice questions from it.',
  'Ambil harga {harga}': 'Get it for {harga}',
  'Lihat Paket Imtihan': 'See Paket Imtihan',
  'Harga ini hadiah main Piala, berlaku 24 jam sejak diambil. Tanpa membeli pun kamu tetap bisa ikut Piala sampai selesai.': 'This price is a reward for playing the Cup, valid for 24 hours once claimed. You can finish the Cup without buying anything.',
  'Tanpa membeli pun kamu tetap bisa ikut Piala sampai selesai.': 'You can finish the Cup without buying anything.',
});

const rp = (n) => `Rp${n.toLocaleString('id-ID')}`;

/* Harga yang ditawarkan. `berlaku`: harga khusus termurah akun ini sekarang (kupon, atau ajakan mitra), atau null. `buka`: potongan mainnya
   masih bisa diambil. Potongan main tidak ditawarkan ke yang harganya sudah sama atau lebih murah. */
export const hargaTawaran = ({ berlaku = null, buka = false } = {}) => {
  const kini = Math.min(berlaku?.price || HARGA_LAMA, HARGA_LAMA), klaim = !!buka && HARGA_MAIN < kini;
  return { klaim, harga: klaim ? HARGA_MAIN : kini, normal: HARGA_LAMA };
};
export const kepalaTawaran = (s, judul) => {
  const salah = s.salah?.length || 0, jawab = s.pemain[0].jawab;
  return salah ? (judul ? t('Kamu salah {n} soal {maddah}', { n: salah, maddah: judul }) : t('Kamu salah {n} soal', { n: salah })) : jawab ? t('Semua jawabanmu benar!') : t('Ronde ini selesai');
};

const Harga = ({ x }) => <>{x.harga < x.normal && <><s className="opacity-70">{rp(x.normal)}</s>{' '}</>}<b>{rp(x.harga)}</b></>;

// Satu baris di kartu hasil; tombol Main lagi tetap yang utama di bawahnya.
export const TawaranPanggung = ({ x, s }) => (
  <div className="tawar" data-tawaran-piala={x.harga} role={x.galat ? 'alert' : undefined}>
    <p>{x.galat ? <b>{x.galat}</b> : <><b>{kepalaTawaran(s)}</b><span>{t('Paket Imtihan {harga}', { harga: '' }).trim()} <Harga x={x}/>{x.klaim && <>, {t('berlaku 24 jam')}</>}</span></>}</p>
    <button type="button" data-ambil-tawaran disabled={x.sibuk} onClick={x.ambil}>{x.sibuk ? t('Sebentar…') : x.klaim ? t('Ambil') : t('Lihat')}</button>
  </div>
);

export const TawaranPembahasan = ({ x, s, judul }) => (
  <section className="mp-gelap rounded-2xl p-5 text-[#ffffff]" data-tawaran-piala={x.harga}>
    <h2 className="mp-h text-[22px] leading-tight">{kepalaTawaran(s, judul)}</h2>
    <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed">{t('Unggah muqarrarmu, lalu AI menjelaskan bagian yang belum kamu paham dan menyusun soal latihan berbahasa Arab dari isinya.')}</p>
    <p className="mt-3 text-lg leading-snug">{t('Paket Imtihan {harga}', { harga: '' }).trim()} <Harga x={x}/></p>
    <button type="button" className="mp-btn hijau mt-3 max-sm:w-full" data-ambil-tawaran disabled={x.sibuk} onClick={x.ambil}>{x.sibuk ? t('Sebentar…') : x.klaim ? t('Ambil harga {harga}', { harga: rp(x.harga) }) : t('Lihat Paket Imtihan')}</button>
    {x.galat && <p role="alert" className="mt-3 text-[15px] font-semibold leading-snug">{x.galat}</p>}
    <p className="mt-3 max-w-2xl text-sm leading-relaxed opacity-90">{x.klaim ? t('Harga ini hadiah main Piala, berlaku 24 jam sejak diambil. Tanpa membeli pun kamu tetap bisa ikut Piala sampai selesai.') : t('Tanpa membeli pun kamu tetap bisa ikut Piala sampai selesai.')}</p>
  </section>
);
