/* Naskah WhatsApp Program Mitra: dipakai di Admin → Mitra (pesan admin ke mitra) dan dasbor #/mitra (caption siap
   sebar). Huruf kecil, gaya obrolan. Tautan selalu di baris sendiri supaya pratinjau WhatsApp (talqeeh.id/ajak/…) muncul. */

import { hargaUtama, namaUtama } from './termin.js';

const rp = (n) => `${Math.round((Number(n) || 0) / 1000)}rb`;

// Harga Paket Imtihan lewat tautan mitra. base = harga normal yang berlaku.
const offerLine = ({ discount, base }) => (discount > 0
  ? `${namaUtama().toLowerCase()} jadi ${rp(base - discount)} (normalnya ${rp(base)})`
  : 'bisa langsung coba gratis dulu');

// Tautan mitra: /ajak/<kode> berbahasa Indonesia, /my/<kode> berbahasa Melayu. Harga dan penandaan mitranya sama.
export const mitraUrl = (origin, slug, lang = 'id') => `${origin}/${lang === 'ms' ? 'my' : 'ajak'}/${slug}`;

const rpMs = (n) => `Rp${Math.round(Number(n) || 0).toLocaleString('id-ID')}`;
const offerLineMs = ({ discount, base }) => (discount > 0
  ? `${namaUtama().replace('Paket', 'Pakej')} jadi ${rpMs(base - discount)} (harga biasa ${rpMs(base)})`
  : 'boleh cuba percuma dahulu');
const captionsMs = (o) => [
  {
    id: 'singkat',
    label: 'Ringkas',
    text: `Tengah bersiap untuk imtihan? Cuba Talqeeh: talkhis, kuiz, kad imbasan dan latihan syafawi terus daripada muqarrar sendiri.\n\nMelalui pautan saya, ${offerLineMs(o)}:\n${o.url}`,
  },
  {
    id: 'lengkap',
    label: 'Lengkap',
    text: `Untuk kawan-kawan yang tengah bersiap untuk imtihan, saya nak kongsi Talqeeh.\n\nMuat naik muqarrar sendiri, nanti dapat ringkasan, talkhis, kad imbasan, kuiz, i'rab dan latihan syafawi dengan suara. Semuanya boleh guna Bahasa Melayu.\n\nMelalui pautan saya, ${offerLineMs(o)}:\n${o.url}\n\nKlik sahaja, kemudian log masuk dengan Google.`,
  },
  {
    id: 'grup',
    label: 'Kumpulan kuliah',
    text: `Assalamualaikum semua, perkongsian untuk persediaan imtihan 📚\n\nTalqeeh ialah aplikasi belajar untuk pelajar Al-Azhar: muat naik muqarrar atau rakaman kuliah, nanti dapat ringkasan, talkhis, kuiz dan simulasi syafawi. Ada dalam Bahasa Melayu.\n\nMelalui pautan ini, ${offerLineMs(o)}:\n${o.url}`,
  },
];

// Caption untuk disebar mitra ke teman/pengikut/grup. lang 'ms' = untuk mitra Malaysia.
export const mitraCaptions = ({ url, discount = 0, base = hargaUtama(), lang = 'id' }) => (lang === 'ms' ? captionsMs({ url, discount, base }) : [
  {
    id: 'singkat',
    label: 'Singkat',
    text: `lagi siap-siap imtihan? coba talqeeh, AI partner yang bikin ringkasan, talkhis, flashcard, sampai latihan syafawi dari diktat kita sendiri\n\nlewat link aku, ${offerLine({ discount, base })}:\n${url}`,
  },
  {
    id: 'lengkap',
    label: 'Lengkap',
    text: `buat yang lagi siap-siap imtihan, aku mau share talqeeh\n\nini AI partner yang bisa bikin ringkasan, talkhis, flashcard, kuis, i'rab, sampai latihan syafawi pakai suara, langsung dari diktat kita sendiri\n\nlewat link aku, ${offerLine({ discount, base })}:\n${url}\n\ntinggal klik, masuk pakai google${discount > 0 ? ', harga khususnya langsung aktif 🎁' : ''}`,
  },
  {
    id: 'grup',
    label: 'Grup angkatan',
    text: `assalamualaikum teman-teman, info buat persiapan imtihan 📚\n\ntalqeeh itu AI partner buat pelajar azhar: upload diktat atau rekaman kuliah, nanti dibikinin ringkasan, talkhis, flashcard, kuis, i'rab, sampai simulasi syafawi\n\n${discount > 0 ? `pakai link ini ${offerLine({ discount, base })}` : 'cobain lewat link ini'}:\n${url}`,
  },
]);

// Pesan dari pembeli ke temannya (components/buyer-invite.jsx).
export const buyerCaption = ({ url, discount = 0, base = hargaUtama(), lang = 'id' }) => (lang === 'ms'
  ? `Saya guna Talqeeh untuk persediaan imtihan. Muat naik muqarrar, nanti dapat ringkasan, talkhis, kad imbasan dan latihan soalan.\n\nMelalui pautan saya, ${offerLineMs({ discount, base })}:\n${url}`
  : `aku pakai talqeeh buat persiapan imtihan. diktat kita diunggah, nanti dibikinin ringkasan, talkhis, flashcard, sama latihan soal\n\nlewat link aku, ${offerLine({ discount, base })}:\n${url}`);

// Pesan pembuka dari admin ke mitra yang baru disetujui, berisi tautan, hitungan komisi, dan satu caption contoh.
export const mitraWelcomeMessage = ({ name, url, discount = 0, base = hargaUtama(), commission = 0, payout }) => {
  const first = String(name || '').trim().split(/\s+/)[0]?.toLowerCase() || '';
  return [
    `assalamualaikum${first ? ` ${first}` : ''}, link mitra talqeeh kamu udah aktif ya`,
    url,
    `siapa aja yang daftar lewat link ini ${discount > 0 ? `dapet harga khusus, ${offerLine({ discount, base })}` : 'tercatat ke kamu'}, dan kamu dapet ${rp(commission)} tiap ada yang beli ${namaUtama().toLowerCase()}. komisinya nanti aku transfer${payout ? ` ke ${String(payout).trim()}` : ''}`,
    'progresnya bisa kamu pantau sendiri di talqeeh.id, menu jadi mitra. di sana juga ada caption siap kirim. ini salah satu contohnya, boleh dipakai atau diubah sesuai gaya kamu:',
    '---',
    mitraCaptions({ url, discount, base })[1].text,
  ].join('\n\n');
};

// Pesan follow up dari admin: singkat dan rapi, hanya tautan, nomor admin, dan situs Talqeeh.
// piala = { nama, sampai } untuk peserta Piala Talqeeh (lihat kompetisi-config.js); kosong = mitra biasa.
export const ADMIN_WA_DISPLAY = '+62 813 1150 6025';
const rupiah = (n) => `Rp${Math.round(Number(n) || 0).toLocaleString('id-ID')}`;
const sapaan = (name) => {
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  return first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : '';
};
export const mitraFollowUpMessage = ({ name, url, discount = 0, base = hargaUtama(), commission = 0, piala = null }) => {
  const nama = sapaan(name);
  const pembuka = piala
    ? `Terima kasih sudah ikut Piala Talqeeh mewakili ${piala.nama}. Berikut tautan pribadi Anda:`
    : 'Berikut tautan mitra Talqeeh Anda:';
  const ajakan = piala
    ? `Setiap teman yang mencoba Talqeeh lewat tautan ini menambah poin untuk ${piala.nama}. Lomba berlangsung sampai ${piala.sampai}, silakan dibagikan ke teman dan grup angkatan.`
    : discount > 0
      ? `Teman yang mendaftar lewat tautan ini mendapat ${namaUtama()} seharga ${rupiah(base - discount)} (normal ${rupiah(base)}). Silakan dibagikan ke teman dan grup angkatan.`
      : 'Silakan dibagikan ke teman dan grup angkatan.';
  const komisi = !piala && commission > 0 ? `Anda mendapat ${rupiah(commission)} setiap ada yang membeli ${namaUtama()} lewat tautan ini.` : '';
  const info = piala ? 'Klasemen dan info lomba: talqeeh.id/kompetisi' : 'Info lengkap: talqeeh.id';
  return [
    `Assalamu'alaikum${nama ? ` ${nama}` : ''},`,
    pembuka,
    url,
    ajakan,
    ...(komisi ? [komisi] : []),
    `${info}\nAdmin: ${ADMIN_WA_DISPLAY}`,
    'Terima kasih.',
  ].join('\n\n');
};

// wa.me: tanpa nomor = pilih kontak sendiri; nomor Indonesia 08… diubah ke 628….
export const waLink = (text, phone) => {
  let p = String(phone || '').replace(/\D/g, '');
  if (p.startsWith('0')) p = `62${p.slice(1)}`;
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
};
