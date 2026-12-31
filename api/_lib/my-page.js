/* Tautan untuk pelajar Malaysia (talqeeh.id/my dan talqeeh.id/my/<kode mitra>): pratinjau WhatsApp berbahasa Melayu, lalu
   pengunjung diteruskan ke Talqeeh dalam Bahasa Melayu (?lang=ms dibaca src/i18n.js). Dengan kode mitra yang aktif, alurnya sama
   dengan /ajak/<kode>: harga khusus dan penandaan mitra lewat ref.
   Murni, supaya mudah dites; pembacaan mitra dan harga ada di api/login.js (handleMyPage). */
import { hargaUtama, namaUtama } from '../../src/termin.js';

const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;

export const myPage = ({ affiliate = null, base = hargaUtama(), discount = 0, coba = false } = {}) => {
  const img = 'https://talqeeh.id/assets/og-my.jpg';
  if (!affiliate) {
    return {
      title: 'Talqeeh: muqarrar Al-Azhar, kini dalam Bahasa Melayu',
      desc: 'Talkhis, kuiz, kad imbasan dan AI yang membaca muqarrar anda sendiri. Cuba percuma, log masuk dengan Google.',
      target: '/?lang=ms', img,
    };
  }
  const nama = String(affiliate.name || '').trim().slice(0, 40);
  const dari = nama ? ` daripada ${nama}` : '';
  const ref = encodeURIComponent(affiliate.slug);
  const hemat = !coba && discount > 0;
  return {
    title: hemat ? `🎁 Jemputan${dari}: ${namaUtama()} Talqeeh jadi ${rp(base - discount)}` : `Jemputan${dari}: cuba Talqeeh percuma`,
    desc: hemat
      ? `Jimat ${rp(discount)} (harga biasa ${rp(base)}) melalui pautan ini. Talkhis, kuiz, kad imbasan dan latihan syafawi daripada muqarrar anda sendiri, dalam Bahasa Melayu.`
      : 'Talkhis, kuiz, kad imbasan dan latihan syafawi daripada muqarrar anda sendiri, dalam Bahasa Melayu.',
    target: `/?lang=ms#/${coba ? 'mulai' : 'gabung'}?ref=${ref}`, img,
  };
};
