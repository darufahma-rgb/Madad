import { readSettings, PUBLIC_SETTING_KEYS } from './_lib/settings.js';
import { mayarConfigured, parseAiPrice } from './_lib/payments.js';
import { getLiveEvents } from './_lib/events.js';
import { sbConfig, sbHeaders } from './_lib/member.js';
import { tokensOn, getTokenConfig, tokenGuide } from './_lib/tokens.js';
import { publicFlashPromo } from './_lib/offer.js';

// Jumlah pengguna untuk bukti sosial di landing ("150+ Masisir sudah pakai Talqeeh").
// Dihitung dari member aktif (gratis + berbayar), dibulatkan ke BAWAH supaya klaimnya selalu benar,
// dan disembunyikan kalau masih sedikit atau gagal dihitung. Disimpan 30 menit per instance.
const USER_COUNT_MIN = 50;
const USER_COUNT_TTL = 30 * 60 * 1000;
let userCountCache = { at: 0, value: null };

export const roundDownUsers = (n) => {
  if (!Number.isFinite(n) || n < USER_COUNT_MIN) return null;
  return n < 1000 ? Math.floor(n / 10) * 10 : Math.floor(n / 100) * 100;
};

const countActiveMembers = async () => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/members?status=eq.active&select=code`, {
    method: 'HEAD',
    headers: sbHeaders(key, { Prefer: 'count=exact', Range: '0-0' }),
    signal: AbortSignal.timeout(1500),
  });
  if (!r.ok) throw new Error(`count ${r.status}`);
  return Number((r.headers.get('content-range') || '').split('/')[1]);
};

const userCount = async () => {
  if (Date.now() - userCountCache.at < USER_COUNT_TTL) return userCountCache.value;
  try {
    userCountCache = { at: Date.now(), value: roundDownUsers(await countActiveMembers()) };
  } catch (err) {
    console.warn('[config] user count unavailable:', err.message);
    userCountCache = { at: Date.now() - USER_COUNT_TTL + 60 * 1000, value: userCountCache.value }; // coba lagi 1 menit lagi
  }
  return userCountCache.value;
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let tokensUnknown = false;
  const [loaded, users, events, tokens] = await Promise.all([
    readSettings(PUBLIC_SETTING_KEYS).catch(err => { console.warn('[config] settings unavailable:', err.message); return {}; }),
    userCount(),
    getLiveEvents().catch(() => ({ imtihan: null, rombongan: null })),
    // Model token: null selama migrations/ai_tokens.sql belum dijalankan (langganan & kuota lama masih berlaku).
    tokensOn().then(async on => (on ? await getTokenConfig() : null)).catch(() => { tokensUnknown = true; return null; }),
  ]);
  let settings = loaded || {};

  // Harga yang ditampilkan = harga yang ditagih server (lihat api/_lib/payments.js).
  const aiPrice = parseAiPrice(settings.aiPriceMonthly);
  settings = {
    whatsapp: settings.whatsapp || '',
    aiPriceMonthly: aiPrice,
    aiPriceLabel: aiPrice ? `Rp ${aiPrice.toLocaleString('id-ID')}` : '',
    payOnline: mayarConfigured(),
    userCount: users, // null = sembunyikan
    // Event penjualan yang sedang berlangsung (Admin → Settings); null = tidak ada. Harga tagihan tetap dari server.
    imtihanEvent: events.imtihan,
    rombonganEvent: events.rombongan,
    // Promo Akhir Tahun (api/_lib/offer.js FLASH_OFFER) selama kampanyenya berjalan; null = tidak ada.
    flashPromo: tokens ? publicFlashPromo(tokens.grants) : null,
    tokens: tokens ? {
      packs: tokens.packs, addons: tokens.addons, freeName: tokens.freeName, ...(tokens.termin ? { termin: tokens.termin } : {}),
      imtihan: tokens.grants.imtihan, imtihanMonths: tokens.grants.imtihanMonths, imtihanRefill: tokens.grants.imtihanRefill,
      free: tokens.grants.free, gift: tokens.grants.gift, legacy: tokens.legacy, guide: tokenGuide(tokens), mawaris: tokens.fixed.mawaris, talkhisTopic: tokens.fixed.talkhisTopic,
    } : null,
  };

  /* Isinya sama untuk semua pengunjung: biarkan CDN Vercel menyimpannya 60 detik (lalu disajikan basi sambil diperbarui).
     Tiap halaman yang dibuka tidak lagi memanggil fungsi server, jadi hemat kuota fungsi, CPU, dan memori. */
  // Setting token gagal dibaca: jangan disimpan CDN, supaya promo dan harga tidak ikut hilang bagi pengunjung berikutnya.
  res.setHeader('Cache-Control', tokensUnknown ? 'no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  res.status(200).json({
    supabaseUrl:     process.env.SUPABASE_URL      || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    settings,
  });
}
