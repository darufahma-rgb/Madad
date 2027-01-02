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

/* Bar pengingat di bawah header (TokenBar): tetap tampil selama tokennya habis/menipis, di semua halaman kecuali yang punya tujuan sendiri.
   `tutup`: jenis yang sudah ditutup di kunjungan ini; begitu "menipis" berubah jadi "habis", barnya muncul lagi. */
export const barTampil = ({ kind, path, tutup }) => !!kind && tutup !== kind
  && !/^\/(admin|onboarding|gabung|promo|panitia|seminar|event|battle|main|kompetisi|piala|rombongan|challenge)/.test(String(path || ''));

const key = (code) => `talqeeh_token_nudge:${code}`;
export const readNudge = (code) => { try { return JSON.parse(localStorage.getItem(key(code)) || 'null'); } catch { return null; } };
export const writeNudge = (code, kind) => { try { localStorage.setItem(key(code), JSON.stringify({ at: Date.now(), kind })); } catch {} };

/* Benarkah isi ulang lebih hemat per token daripada paket? Dihitung dari harga yang sedang tampil (harga khusus ikut),
   dan isi ulang bulanan paket dihitung penuh, supaya tulisan "lebih hemat" tidak pernah keliru saat harga berubah. */
export const topupCheaper = (addons = [], packs = []) => {
  const perToken = (p) => {
    const n = (Number(p?.tokens) || 0) + Math.max(0, (Number(p?.months) || 1) - 1) * (Number(p?.refill) || 0);
    return n > 0 && Number(p?.price) > 0 ? Number(p.price) / n : null;
  };
  const a = addons.map(perToken).filter(Boolean), b = packs.map(perToken).filter(Boolean);
  return a.length > 0 && b.length > 0 && Math.max(...a) < Math.min(...b);
};

/* Isi ulang yang paling murah per token, dan hematnya dibanding membeli jumlah yang sama dengan harga isi ulang termahal per token.
   Dibulatkan ke bawah ke ribuan. Kosong kalau tidak ada bedanya. */
export const bestTopup = (addons = []) => {
  const list = addons.filter(a => a?.tokens > 0 && a.price > 0).sort((a, b) => a.price / a.tokens - b.price / b.tokens);
  if (list.length < 2) return null;
  const best = list[0], ref = list[list.length - 1];
  const saving = Math.floor((ref.price / ref.tokens * best.tokens - best.price) / 1000) * 1000;
  return saving > 0 ? { id: best.id, saving, ref: ref.name } : null;
};
