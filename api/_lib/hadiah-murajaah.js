/* Token hadiah untuk yang mencoba Muraja'ah (src/hadiah-murajaah.js). Diberikan server sendiri saat catatan muraja'ah tersimpan,
   jadi tidak ada tombol klaim. Pagarnya: harus benar-benar menandai hafalan, satu kali per akun (ref unik di ai_token_ledger),
   dan batas penerima per hari. Kalau batas hari itu penuh, akun yang sama mendapatkannya saat muraja'ah lagi di hari lain.
   Dicatat dengan alasan 'free' supaya akunnya tetap dihitung akun gratis. */
import { sbConfig, sbHeaders, consumeQuota } from './member.js';
import { tokensOn, grantTokens } from './tokens.js';
import { HADIAH_MURAJAAH, hadiahBerlaku } from '../../src/hadiah-murajaah.js';

export const BATAS_HARIAN = 150;

const realDeps = {
  tokensOn,
  sudah: async (code) => {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/ai_token_ledger?member_code=eq.${encodeURIComponent(code)}&ref=eq.${encodeURIComponent(HADIAH_MURAJAAH.ref)}&select=id&limit=1`, { headers: sbHeaders(key) });
    if (!r.ok) throw new Error(`ai_token_ledger ${r.status}`);
    return (await r.json()).length > 0;
  },
  kuota: () => consumeQuota('TOKEN-MURAJAAH', 'murajaah_grant', BATAS_HARIAN),
  beri: (code) => grantTokens(code, HADIAH_MURAJAAH.tokens, 'free', HADIAH_MURAJAAH.ref),
};

/* Hafalan yang benar-benar ditandai di materi ini, dan target yang harus dicapai. Materi yang isinya kurang dari lima tetap
   bisa dapat, asal semuanya ditandai. */
export const cukupDicoba = (ditandai, tersedia) => ditandai > 0 && ditandai >= Math.min(HADIAH_MURAJAAH.minimal, tersedia);

// Tawaran untuk halaman Muraja'ah: { tokens, minimal, sampai }, atau null (sudah dapat, sudah berakhir, atau tidak terbaca).
export async function tawaranMurajaah(code, { now = Date.now(), deps = realDeps } = {}) {
  if (!code || !hadiahBerlaku(now)) return null;
  try {
    if (!(await deps.tokensOn()) || (await deps.sudah(code))) return null;
    const { tokens, minimal, sampai } = HADIAH_MURAJAAH;
    return { tokens, minimal, sampai };
  } catch (err) { console.warn('[hadiah-murajaah] status gagal:', err.message); return null; }
}

// Dipanggil sesudah catatannya tersimpan. status: ok | penuh | gagal; null = tidak ada yang perlu diberi. Tidak pernah melempar error.
export async function beriHadiahMurajaah(code, { ditandai, tersedia, now = Date.now(), deps = realDeps }) {
  if (!cukupDicoba(ditandai, tersedia) || !(await tawaranMurajaah(code, { now, deps }))) return null;
  try {
    if (!(await deps.kuota())) return { status: 'penuh' };
    const st = await deps.beri(code);
    return !st || st.missing ? { status: 'gagal' } : { status: 'ok', tokens: HADIAH_MURAJAAH.tokens, balance: st.balance };
  } catch (err) { console.warn('[hadiah-murajaah] pemberian gagal:', err.message); return { status: 'gagal' }; }
}
