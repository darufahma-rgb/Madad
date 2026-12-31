/* Masa aktif Paket Termin sebuah akun (src/termin.js): dari tagihan lunas dan kode rombongan yang dipakainya. Selama aktif, semua
   Bank Talkhis terbuka (api/login.js, handleTalkhisBank). Sebelum Paket Termin berlaku tidak membaca database sama sekali. */
import { sbConfig, sbHeaders } from './member.js';
import { getTokenConfig, tokensStart, purchasesSince, purchaseRows, terminUntilOf } from './tokens.js';
import { terminOn } from '../../src/termin.js';

const HIT_MS = 5 * 60 * 1000;
const cache = new Map(); // code → { at, until }; hanya yang aktif, supaya paket yang baru lunas langsung terbaca
export const clearTerminCache = () => cache.clear();

// Waktu berakhirnya (ms) selama masih aktif, atau null. Gagal membaca → error (pemanggil yang memutuskan).
export async function terminUntil(code, now = Date.now()) {
  if (!code || !terminOn(now)) return null;
  const hit = cache.get(code);
  if (hit && now - hit.at < HIT_MS && hit.until > now) return hit.until;
  const start = await tokensStart();
  if (start == null) return null;
  const { url, key } = sbConfig();
  const h = { headers: sbHeaders(key) };
  const c = encodeURIComponent(code), since = purchasesSince(start, now);
  const get = async (path) => {
    const r = await fetch(`${url}/rest/v1/${path}`, h);
    if (!r.ok) throw new Error(`termin ${r.status}`);
    return r.json();
  };
  const [checkouts, groups, cfg] = await Promise.all([
    get(`payment_checkouts?member_code=eq.${c}&status=eq.paid&plan=in.(imtihan,rombongan,token)&paid_at=gte.${since}&select=id,plan,paid_at,paid_via,created_at,tokens,token_months,token_refill`),
    get(`group_codes?redeemed_by=eq.${c}&redeemed_at=gte.${since}&select=code,redeemed_at,created_at`).catch(() => []),
    getTokenConfig(),
  ]);
  const until = terminUntilOf(purchaseRows(checkouts, groups), { start, cfg });
  if (!(until > now)) { cache.delete(code); return null; }
  cache.set(code, { at: now, until });
  return until;
}
