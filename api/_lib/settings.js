// Pengaturan yang boleh disimpan admin di tabel app_settings.
export const ADMIN_SETTING_KEYS = [
  'platformName', 'tagline', 'whatsapp',
  'mayarLibraryUrl', 'mayarLibraryProductId', 'mayarUrl', 'mayarAiProductId', 'aiPriceLabel', 'aiPriceMonthly',
  'aiModelDefault', 'aiModelStudy', 'aiModelVision', 'aiModelArabic', 'aiModelGrade', 'aiModelChat', 'aiModelPrompt', 'aiModelTranscribe', 'aiModelLiveHear', 'aiModelLiveHearAccurate', 'aiModelLiveTranslate', 'aiModelLiveTranslateAccurate', 'aiModelLiveTalkhis', 'aiModelIlmi', 'aiModelTalkhisStrong',
  'aiMonthlyLimits', 'aiQuotaOverrides', 'aiLiveDailyLimit',
  'aiTokens', // Model token: paket token, token Paket Imtihan, konversi pembelian lama (JSON, lihat api/_lib/tokens.js)
  'imtihanEvent', 'rombonganEvent', 'partnerLinks', // event penjualan (JSON, lihat api/_lib/events.js)
  'affiliateProgram', // Program Mitra (JSON, lihat api/_lib/affiliates.js)
];

// Subset yang dikirim ke semua pengunjung lewat /api/config (product ID sengaja tidak publik).
// aiPriceLabel tidak diambil dari sini lagi — /api/config membentuknya dari aiPriceMonthly.
export const PUBLIC_SETTING_KEYS = ['whatsapp', 'aiPriceMonthly'];

// strict: gagal membaca (jaringan / status bukan 2xx) melempar error, supaya pemanggil bisa membedakan
// "setting belum diisi" dari "Supabase sedang tidak terjangkau".
export const readSettings = async (keys, { strict = false } = {}) => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return {};
  let r;
  try {
    r = await fetch(
      `${url}/rest/v1/app_settings?select=key,value&key=in.(${keys.join(',')})`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } }
    );
  } catch (err) {
    if (strict) throw err;
    return {};
  }
  if (!r.ok) { if (strict) throw new Error(`app_settings ${r.status}`); return {}; }
  const rows = await r.json();
  return Object.fromEntries((Array.isArray(rows) ? rows : []).map(row => [row.key, row.value]));
};
