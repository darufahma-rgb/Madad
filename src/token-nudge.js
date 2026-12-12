/* Aturan pengingat token (TokenNudge di pages/ai-partner-shared.jsx): kapan mengajak beli paket / isi ulang. Murni, dites. */
export const FREE_LOW = 600;     // akun gratis: ±1 kali membuat ringkasan/kuis lagi (token gratis awal 2.000)
export const PAID_LOW = 5000;    // pembeli: sama dengan batas "Hampir habis" di TokenMeter
const DAY = 86400e3;
const PAUSE = { free_empty: DAY, paid_empty: DAY, free_low: 2 * DAY, paid_low: 3 * DAY };

// null = tidak perlu diingatkan.
export const nudgeKind = ({ balance, hasLibrary }) => {
  const b = Number(balance);
  if (!Number.isFinite(b)) return null;
  if (hasLibrary) return b <= 0 ? 'paid_empty' : b < PAID_LOW ? 'paid_low' : null;
  return b <= 0 ? 'free_empty' : b < FREE_LOW ? 'free_low' : null;
};

/* state: { at, kind } pengingat terakhir untuk akun ini. Jenis yang lebih mendesak (habis) tidak ikut jeda jenis "menipis". */
export const nudgeDue = (state, kind, now = Date.now()) => {
  if (!kind) return false;
  if (!state?.at) return true;
  const escalated = kind.endsWith('_empty') && !String(state.kind || '').endsWith('_empty');
  return escalated || now - state.at >= PAUSE[kind];
};

const key = (code) => `talqeeh_token_nudge:${code}`;
export const readNudge = (code) => { try { return JSON.parse(localStorage.getItem(key(code)) || 'null'); } catch { return null; } };
export const writeNudge = (code, kind) => { try { localStorage.setItem(key(code), JSON.stringify({ at: Date.now(), kind })); } catch {} };
