/* Asal pengunjung: link promosi memakai ?dari=<kode> (talqeeh.id/bank-talkhis/ulum-hadis?dari=wa_syariah1). Dipakai halaman
   (src/funnel.jsx), halaman bagikan di server (api/login.js), dan pembuat link di Admin (src/admin-asal.jsx).
   Yang dicatat hanya kodenya, bukan alamat halaman asalnya. */

// Huruf kecil, angka, dan garis bawah tunggal, paling panjang 20 huruf. Tidak bisa dipakai → ''.
export const rapiAsal = (v) => String(v || '').slice(0, 60).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+/, '').slice(0, 20).replace(/_+$/, '');

// Tanpa ?dari=: ditebak dari situs sebelumnya, atau dari browser bawaan aplikasinya. Login Google dan halaman bayar bukan asal.
const SITUS = [
  [/(^|\.)instagram\.com$/, 'ig'], [/(^|\.)tiktok\.com$/, 'tiktok'], [/(^|\.)whatsapp\.com$|^com\.whatsapp/, 'wa'],
  [/(^|\.)(facebook\.com|fb\.me)$/, 'fb'], [/(^|\.)(t\.me|telegram\.org)$|^org\.telegram/, 'telegram'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
  [/^(www\.)?google\.[a-z.]+$|^(www\.)?bing\.com$|^duckduckgo\.com$|^com\.google\.android\.googlequicksearchbox$/, 'pencarian'],
];
export const tebakAsal = ({ rujukan = '', ua = '' } = {}) => {
  let host = '';
  try { host = new URL(rujukan).hostname.toLowerCase(); } catch {}
  const kena = host && SITUS.find(([re]) => re.test(host));
  if (kena) return kena[1];
  if (/Instagram/i.test(ua)) return 'ig';
  if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return 'tiktok';
  return /FBAN|FBAV/.test(ua) ? 'fb' : '';
};

// Menempelkan kode asal ke alamat tujuan, sebelum tanda #.
export const denganAsal = (tujuan, dari) => {
  const kode = rapiAsal(dari);
  if (!kode) return tujuan;
  const i = tujuan.indexOf('#'), depan = i < 0 ? tujuan : tujuan.slice(0, i);
  return `${depan}${depan.includes('?') ? '&' : '?'}dari=${kode}${i < 0 ? '' : tujuan.slice(i)}`;
};

// Nama yang tampil di Admin. Kode lain (mis. wa_syariah1) tampil apa adanya.
export const NAMA_ASAL = { wa: 'WhatsApp', ig: 'Instagram', tiktok: 'TikTok', fb: 'Facebook', telegram: 'Telegram', youtube: 'YouTube', pencarian: 'Google dan mesin pencari', email: 'Email', status_wa: 'Status WhatsApp' };
