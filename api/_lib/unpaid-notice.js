/* Pesan di akun untuk pembeli yang membuat tagihan tapi belum menyelesaikan pembayarannya (src/components/unpaid-notice.jsx).
   Satu pesan per orang: tagihan terbarunya dalam 7 hari, paling cepat 30 menit setelah dibuat (supaya tidak menyela yang sedang
   membayar), dan tidak ada pembayaran apa pun sesudahnya. Hanya membaca payment_checkouts, tanpa migrasi baru. */
import { sbConfig, sbHeaders } from './member.js';
import { checkoutBlockReason, refreshCheckout } from './payments.js';

const MIN_AGE_MS = 30 * 60e3;
const MAX_AGE_MS = 7 * 86400e3;
const LINK_LIFE_MS = 23 * 3600e3;   // link Mayar berlaku 24 jam; disisakan 1 jam supaya tidak mati saat sedang dibayar
// Paket yang masih dijual. Paket lama (AI bulanan, tambahan talkhis) tidak diingatkan karena sudah tidak bisa dibeli.
export const NOTICE_PLANS = ['imtihan', 'token', 'library', 'rombongan', 'talkhis_bank'];
const FIELDS = 'id,mayar_id,link,plan,amount,email,name,auth_user_id,member_code,status,checked_at,created_at,paid_at,paid_via,talkhis_id';

const linkAlive = (c, now) => c.status === 'pending' && !!c.link && !!c.mayar_id && now - Date.parse(c.created_at) < LINK_LIFE_MS;

/* Tagihan yang perlu diingatkan, atau null. Murni (tanpa jaringan) supaya mudah dites.
   rows: semua tagihan orang ini (lunas maupun belum) dari beberapa hari terakhir. */
export const pickUnpaid = (rows, member, now = Date.now()) => {
  const list = Array.isArray(rows) ? rows : [];
  const open = list.filter(c => c.status !== 'paid' && c.paid_via !== 'refund' && Number(c.amount) > 0 && now - Date.parse(c.created_at) <= MAX_AGE_MS)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const last = open[0];
  if (!last || !NOTICE_PLANS.includes(last.plan) || now - Date.parse(last.created_at) < MIN_AGE_MS) return null;
  if (checkoutBlockReason(last.plan, member)) return null;   // sudah punya Library: paket ini tidak bisa dibeli lagi
  const paid = list.filter(c => c.status === 'paid');
  if (paid.some(p => Number(p.amount) > 0 && Date.parse(p.paid_at || p.created_at) >= Date.parse(last.created_at))) return null;
  // Talkhis yang sama sudah didapat (dibeli lebih dulu atau lewat kupon gratis).
  if (last.plan === 'talkhis_bank' && (!last.talkhis_id || paid.some(p => p.talkhis_id === last.talkhis_id))) return null;
  // Ketukan ganda bisa meninggalkan baris tanpa link: pakai saudaranya yang link-nya masih hidup.
  const same = open.filter(c => c.plan === last.plan && c.amount === last.amount && (c.talkhis_id || null) === (last.talkhis_id || null));
  return same.find(c => linkAlive(c, now)) || last;
};

const get = async (path) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) });
  return r.ok ? (await r.json()) || [] : null;
};

/* { ok, notice: { id, plan, amount, link, createdAt, talkhis? } | null, paid? }. link & amount hanya ada selama tagihannya masih
   bisa dibayar: harga tagihan yang sudah mati bisa berbeda dengan harga sekarang. */
export async function unpaidNotice(user, member, now = Date.now()) {
  const from = new Date(now - MAX_AGE_MS - 86400e3).toISOString();
  const rows = await get(`payment_checkouts?auth_user_id=eq.${encodeURIComponent(user.id)}&created_at=gte.${from}&select=${FIELDS}&order=created_at.desc&limit=60`);
  const c = pickUnpaid(rows, member, now);
  if (!c) return { ok: true, notice: null };
  let alive = linkAlive(c, now);
  if (alive) {
    // Sudah dibayar tapi belum tercatat (webhook terlewat): aktifkan sekarang, jangan menagih orang yang sudah bayar.
    const status = await refreshCheckout(c).catch(err => { console.warn('[unpaid-notice]', err.message); return 'pending'; });
    if (status === 'paid') return { ok: true, notice: null, paid: true };
    alive = status === 'pending';
  }
  let talkhis = null;
  if (c.plan === 'talkhis_bank') {
    const row = (await get(`talkhis_bank?id=eq.${encodeURIComponent(c.talkhis_id)}&status=eq.published&select=slug,maddah&limit=1`))?.[0];
    if (!row) return { ok: true, notice: null };
    talkhis = { slug: row.slug, maddah: row.maddah };
  }
  return { ok: true, notice: { id: c.id, plan: c.plan, amount: alive ? c.amount : null, link: alive ? c.link : null, createdAt: c.created_at, ...(talkhis ? { talkhis } : {}) } };
}
