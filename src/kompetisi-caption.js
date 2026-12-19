/* Poster Piala Talqeeh yang bisa diunduh di /kompetisi, beserta caption-nya (murni, dites di scripts/kompetisi.test.mjs).
   Gambarnya di public/assets/piala/; kalau satu gambar diganti, naikkan VERSI supaya browser tidak memakai yang lama. */
import { KOMPETISI, KEKELUARGAAN } from './kompetisi-config.js';

const VERSI = 1;
const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;

/* Kekeluargaan yang keberatan logonya dipakai: tulis kodenya di sini, posternya hilang dari halaman lomba. */
export const TANPA_POSTER = [];
export const timBerposter = (tanpa = TANPA_POSTER) => KEKELUARGAAN.filter(k => !tanpa.includes(k.kode));

/* Daftar poster. slug = kode link peserta (ksw-1) kalau yang membuka sudah ikut lomba: caption-nya memakai link dia sendiri,
   jadi ajakannya tercatat. Belum ikut: alamat umum. tim = baris KEKELUARGAAN untuk poster kekeluargaan. */
export const susunMateri = ({ slug = '', tim = null, ev = KOMPETISI } = {}) => {
  const lomba = `https://talqeeh.id/kompetisi${slug ? `?ajak=${slug}` : ''}`;
  const belajar = slug ? `https://talqeeh.id/ajak/${slug}` : 'https://talqeeh.id';
  const jadwal = `${ev.startLabel} sampai ${ev.endLabel}`;
  const poster = (id, label, guna, caption) => ({ id, label, guna, caption: caption.join('\n'), file: `${id}.png`, src: `/assets/piala/${id}.png?v=${VERSI}` });
  return [
    tim && { ...poster(`tim-${tim.kode}`, `Poster ${tim.nama}`, `Untuk grup ${tim.nama}. Ajak warganya ikut lomba dan bela timmu.`, [
      `*${tim.nama}, berani rebut ${ev.name}?* 🏆`, '',
      `Ajak teman belajar, poin semua peserta ${tim.nama} dijumlahkan. Kalau ${tim.nama} juara umum, hadiahnya ${rp(ev.teamPrize)}.`, '',
      `Lombanya ${jadwal}. Daftarnya gratis, semua warga ${tim.nama} boleh ikut:`, lomba,
    ]), id: 'tim' },
    poster('utama', 'Poster lomba', 'Untuk grup umum Masisir dan story.', [
      `*${ev.name}: adu kompak ngajak teman belajar* 🏆`, '',
      `Lomba antar kekeluargaan Masisir, ${jadwal}. Total hadiah ${rp(ev.totalPrize)}.`, '',
      'Semua boleh ikut. Daftar, dapat link sendiri, lalu ajak temanmu nyobain Talqeeh. Poin satu kekeluargaan dijumlahkan.', '',
      'Bela kekeluargaanmu di sini:', lomba,
    ]),
    poster('cara-ikut', 'Cara ikut', 'Kirim ke yang tanya aturan atau cara dapat poin.', [
      `*Cara ikut ${ev.name}* 🏆`, '',
      '1. Daftar dan pilih kekeluargaanmu. Linkmu langsung jadi.',
      '2. Ajak teman nyobain Talqeeh lewat linkmu, gratis.',
      '3. Ajak orang sekekeluargaanmu ikut lomba juga.',
      `4. Share linkmu ke ${ev.misi.tempat} tempat tiap hari.`, '',
      `Kalau ${ev.token.teman} temanmu nyobain, kamu langsung dapat ${ev.token.jumlah.toLocaleString('id-ID')} token.`, '',
      'Daftar dan aturan lengkap:', lomba,
    ]),
    poster('belajar', 'Ajak belajar', 'Untuk teman yang lagi siap-siap imtihan. Kalau dia nyobain dari linkmu, kamu dapat poin.', [
      '*Persiapan imtihan? Talqeeh aja!* 📚', '',
      'Foto atau unggah diktatmu, nanti dibantu jadi ringkasan, flashcard, dan latihan soal.', '',
      'Daftar dan nyobainnya gratis:', belajar,
    ]),
  ].filter(Boolean);
};
