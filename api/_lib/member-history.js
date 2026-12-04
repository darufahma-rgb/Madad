/* Riwayat anggota untuk admin: dari mana tokennya, dan apa yang sudah dibayar (Admin → anggota → Riwayat).
   Dua sumber: buku token (ai_token_ledger) dan tagihan lunas (payment_checkouts, termasuk penjualan manual lewat
   "Beri akses" dengan paid_via = 'admin'). Tujuannya supaya admin tidak bingung: token ini dibeli, hadiah, atau gratis,
   dan paketnya dibayar berapa. */
import { sbConfig, sbHeaders } from './member.js';

export const PLAN_LABELS = {
  library: 'Library', library_ai: 'Library + AI Partner', ai: 'AI Partner', imtihan: 'Paket Imtihan', rombongan: 'Paket Rombongan',
  talkhis_1: 'Talkhis 1 muqarrar', talkhis_3: 'Talkhis 3 muqarrar', token: 'Paket Token',
};
// Paket yang boleh dicatat sebagai penjualan manual (harus ada di daftar plan tabel payment_checkouts).
export const MANUAL_PLANS = ['imtihan', 'library', 'library_ai', 'ai', 'token'];

/* Alasan di buku token → kelompok yang mudah dipahami. Alasan admin ditulis 'admin', 'admin:hadiah:catatan' atau 'admin:jual:catatan'. */
export const classifyLedger = (reason, delta = 0, ref = '') => {
  const r = String(reason || '');
  const note = (r.split(':').slice(2).join(':') || '').trim();
  if (delta < 0 || r.startsWith('spend')) return { group: 'spend', label: 'Dipakai' + (r.includes(':') ? ` · ${r.split(':')[1]}` : '') };
  if (r.startsWith('admin')) {
    const kind = r.split(':')[1];
    return kind === 'jual'
      ? { group: 'admin_sale', label: 'Diberikan admin · penjualan manual', note }
      : { group: 'admin_gift', label: 'Diberikan admin · hadiah/kompensasi', note };
  }
  if (r === 'buy') return { group: 'buy', label: 'Dibeli (online)' };
  if (r === 'convert') return { group: 'convert', label: 'Konversi paket lama' };
  if (r.startsWith('reset') || r.startsWith('month')) return { group: 'refill', label: 'Isi ulang bulanan' };
  if (r === 'gift') return { group: 'gift', label: 'Hadiah Library' };
  if (r === 'workshop') return { group: 'workshop', label: 'Token latihan workshop' };
  if (r === 'free') return { group: 'free', label: ref === 'community:join' ? 'Gratis · gabung komunitas' : 'Gratis · token pendaftaran' };
  return { group: 'other', label: r || 'Lainnya' };
};

const get = async (path) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) });
  return r.ok ? r.json() : null;
};

export async function buildMemberHistory(code) {
  const c = encodeURIComponent(String(code || '').slice(0, 40));
  const [ledger, pays] = await Promise.all([
    get(`ai_token_ledger?member_code=eq.${c}&select=id,delta,reason,ref,created_at&order=created_at.desc&limit=300`),
    get(`payment_checkouts?member_code=eq.${c}&status=eq.paid&select=id,plan,amount,paid_at,paid_via,created_at&order=paid_at.desc&limit=100`),
  ]);
  const payments = (pays || []).map(p => ({
    id: p.id, plan: p.plan, label: PLAN_LABELS[p.plan] || p.plan, amount: p.amount, at: p.paid_at || p.created_at,
    via: p.paid_via === 'admin' ? 'Manual (dicatat admin)' : 'Online (Mayar)',
  }));
  const totals = {};
  const rows = (ledger || []).map(x => {
    const k = classifyLedger(x.reason, x.delta, x.ref);
    totals[k.group] = (totals[k.group] || 0) + x.delta;
    return { id: x.id, at: x.created_at, delta: x.delta, ...k };
  });
  return {
    code, payments, paidTotal: payments.reduce((n, p) => n + (p.amount || 0), 0),
    totals, tokens: rows.slice(0, 120), ledgerMissing: ledger === null, paymentsMissing: pays === null,
  };
}
