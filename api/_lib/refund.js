/* Refund (Admin → anggota → Riwayat → Refund). Pembelian di Talqeeh final (src/pages/aturan-pembelian.jsx): ini hanya untuk
   pengecualiannya, yaitu terbayar dua kali atau aksesnya tidak bisa diaktifkan. Uangnya dikembalikan admin sendiri di luar Talqeeh; di sini paketnya dicabut dan
   pembayarannya keluar dari omzet. Tagihannya menjadi status 'expired' dengan paid_via 'refund': semua hitungan omzet, pembeli,
   komisi mitra, dan pemberian token hanya membaca status 'paid', jadi ikut berhenti sendiri (termasuk isi ulang bulan berikutnya). */
import { sbConfig, sbHeaders } from './member.js';
import { chargeTokens, tokensStart } from './tokens.js';
import { PLAN_LABELS } from './member-history.js';

export const REFUND_VIA = 'refund';
const REFUND_REASON = 'admin:refund';
const OPENS_LIBRARY = ['library', 'library_ai', 'imtihan', 'rombongan', 'token'];
const HAD_SUBSCRIPTION = ['ai', 'library_ai', 'imtihan', 'rombongan'];   // sebelum model token, paket ini membuka langganan AI
const MANUAL_WINDOW_MS = 2 * 60 * 1000;   // token penjualan manual dicatat beberapa detik sebelum tagihannya
const UUID = /^[0-9a-f-]{36}$/i;

const call = async (method, path, body, prefer) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { method, headers: sbHeaders(key, prefer ? { Prefer: prefer } : undefined), ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!r.ok) throw Object.assign(new Error(`${path.split('?')[0]} ${r.status}`), { status: r.status });
  return r.status === 204 || prefer === 'return=minimal' ? null : r.json();
};
const get = (path) => call('GET', path);
const enc = encodeURIComponent;

/* Token yang ditarik = token dari pembelian ini dikurangi pemakaian sejak token itu masuk, dan tidak pernah melebihi saldo:
   token dari pembelian lain, hadiah, atau yang gratis tidak ikut ditarik. Murni (dites). */
export const tokensToPull = ({ checkout, ledger, balance }) => {
  const own = (x) => {
    const ref = String(x.ref || '');
    if (ref === `checkout:${checkout.id}` || ref.startsWith(`month:checkout:${checkout.id}:`) || ref.startsWith(`reset:checkout:${checkout.id}:`)) return true;
    return checkout.paid_via === 'admin' && String(x.reason || '').startsWith('admin:jual')
      && Math.abs(Date.parse(x.created_at) - Date.parse(checkout.created_at)) <= MANUAL_WINDOW_MS;
  };
  const grants = ledger.filter(x => x.delta > 0 && own(x));
  if (!grants.length) return { given: 0, used: 0, pull: 0 };
  const given = grants.reduce((n, x) => n + x.delta, 0);
  const since = Math.min(...grants.map(x => Date.parse(x.created_at)));
  const used = Math.min(given, ledger.filter(x => x.delta < 0 && String(x.reason || '').startsWith('spend') && Date.parse(x.created_at) >= since).reduce((n, x) => n - x.delta, 0));
  return { given, used, pull: Math.max(0, Math.min(given - used, Number(balance) || 0)) };
};

/* Akses member ikut dicabut hanya kalau pembelian ini yang membukanya: activateLibrary menulis nomor tagihannya di catatan anggota.
   'pilih' = tidak bisa dipastikan (penjualan manual, member lama), jadi admin yang menentukan. */
export const libraryAfter = ({ checkout, member, otherPaid, viaGroupCode }) => {
  if (!member || member.tier === 'free' || !OPENS_LIBRARY.includes(checkout.plan)) return 'tetap';
  if (otherPaid || viaGroupCode) return 'punya_lain';
  const notes = String(member.notes || '');
  return [checkout.mayar_id, checkout.id].some(x => x && notes.includes(x)) ? 'cabut' : 'pilih';
};

const readLedger = async (code) => {
  const rows = [];
  for (let offset = 0; offset < 50000; offset += 1000) {
    const page = await get(`ai_token_ledger?member_code=eq.${enc(code)}&select=delta,reason,ref,created_at&order=id.asc&limit=1000&offset=${offset}`);
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
};
// Tabel kode rombongan belum ada (404) = Paket Rombongan belum pernah dijual.
const groupCodes = (filter) => get(`group_codes?${filter}`).catch(err => { if (err.status === 404) return []; throw err; });

export async function refundPreview(id) {
  if (!UUID.test(String(id || ''))) return { error: 'Tagihan tidak dikenal' };
  const [checkout] = await get(`payment_checkouts?id=eq.${id}&select=id,mayar_id,plan,amount,status,paid_via,paid_at,created_at,member_code,affiliate_slug,affiliate_commission,affiliate_paid_at&limit=1`);
  if (!checkout) return { error: 'Tagihan tidak ditemukan' };
  if (checkout.paid_via === REFUND_VIA) return { error: 'Pembelian ini sudah pernah di-refund' };
  if (checkout.status !== 'paid' || !(checkout.amount > 0)) return { error: 'Hanya pembelian yang sudah lunas yang bisa di-refund' };
  // Pembelian sebelum model token: langganan AI lamanya tetap berjalan dan memicu isi ulang baru (legacy:sub di tokens.js).
  if (HAD_SUBSCRIPTION.includes(checkout.plan) && Date.parse(checkout.paid_at) < (await tokensStart())) {
    return { error: 'Pembelian ini dari sebelum sistem token, jadi tidak bisa di-refund otomatis.' };
  }
  const code = checkout.member_code || '';
  const [members, ledger, others, redeemed, seats] = await Promise.all([
    get(`members?code=eq.${enc(code)}&select=code,name,tier,notes,ai_tokens&limit=1`),
    readLedger(code),
    get(`payment_checkouts?member_code=eq.${enc(code)}&status=eq.paid&amount=gt.0&plan=in.(${OPENS_LIBRARY.join(',')})&id=neq.${id}&select=id&limit=1`),
    groupCodes(`redeemed_by=eq.${enc(code)}&select=code&limit=1`),
    checkout.plan === 'rombongan' ? groupCodes(`checkout_id=eq.${id}&select=code,redeemed_at`) : [],
  ]);
  const member = members[0] || null;
  const usedSeats = seats.filter(s => s.redeemed_at).length;
  if (usedSeats) return { error: `${usedSeats} teman sudah menukar kode dari Paket Rombongan ini, jadi tidak bisa di-refund otomatis.` };
  return {
    id, plan: checkout.plan, label: PLAN_LABELS[checkout.plan] || checkout.plan, amount: checkout.amount,
    member: member ? { code: member.code, name: member.name, balance: Number(member.ai_tokens) || 0 } : null,
    tokens: tokensToPull({ checkout, ledger, balance: member?.ai_tokens }),
    library: libraryAfter({ checkout, member, otherPaid: others.length > 0, viaGroupCode: redeemed.length > 0 }),
    unusedCodes: seats.length,
    commission: checkout.affiliate_slug && checkout.affiliate_commission > 0
      ? { slug: checkout.affiliate_slug, amount: checkout.affiliate_commission, paid: !!checkout.affiliate_paid_at } : null,
    was: { paid_via: checkout.paid_via, notes: member?.notes ?? null },
  };
}

/* Semua atau tidak sama sekali: kalau akses atau tokennya gagal dicabut, tagihannya dikembalikan jadi lunas.
   revokeLibrary hanya dipakai kalau pratinjaunya 'pilih'. */
export async function refundCheckout({ id, revokeLibrary = false }) {
  const plan = await refundPreview(id);
  if (plan.error) return plan;
  // Klaim dulu: dua klik bersamaan tidak menarik token dua kali.
  const claimed = await call('PATCH', `payment_checkouts?id=eq.${id}&status=eq.paid&select=id`, { status: 'expired', paid_via: REFUND_VIA }, 'return=representation');
  if (!claimed?.length) return { error: 'Pembelian ini baru saja di-refund' };
  const revoke = plan.library === 'cabut' || (plan.library === 'pilih' && revokeLibrary === true);
  const memberPath = plan.member ? `members?code=eq.${enc(plan.member.code)}` : null;
  let revoked = false;
  try {
    if (revoke) {
      await call('PATCH', memberPath, { tier: 'free', notes: `Akun gratis · refund ${plan.label} ${new Date().toISOString().slice(0, 10)}` }, 'return=minimal');
      revoked = true;
    }
    if (plan.tokens.pull > 0) {
      const st = await chargeTokens(plan.member.code, plan.tokens.pull, REFUND_REASON);
      if (!st || st.missing) throw new Error('token gagal ditarik');
    }
  } catch (err) {
    console.error('[refund]', id, err.message);
    if (revoked) await call('PATCH', memberPath, { tier: 'library', notes: plan.was.notes }, 'return=minimal').catch(e => console.error('[refund:pulih-akses]', id, e.message));
    await call('PATCH', `payment_checkouts?id=eq.${id}`, { status: 'paid', paid_via: plan.was.paid_via }, 'return=minimal').catch(e => console.error('[refund:pulih-tagihan]', id, e.message));
    return { error: 'Refund gagal dicatat dan sudah dibatalkan, jadi tidak ada yang berubah. Coba lagi sebentar.' };
  }
  let warning = null;
  if (plan.unusedCodes) {
    await call('DELETE', `group_codes?checkout_id=eq.${id}&redeemed_at=is.null`, null, 'return=minimal')
      .catch(() => { warning = 'Kode rombongannya gagal dihapus. Kabari pembelinya supaya tidak dibagikan.'; });
  }
  return { ok: true, amount: plan.amount, pulled: plan.tokens.pull, libraryRevoked: revoked, codesRemoved: warning ? 0 : plan.unusedCodes, warning };
}
