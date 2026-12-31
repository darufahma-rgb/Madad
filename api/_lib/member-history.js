/* Riwayat anggota untuk admin: dari mana tokennya, dan apa yang sudah dibayar (Admin → anggota → Riwayat).
   Dua sumber: buku token (ai_token_ledger) dan tagihan lunas (payment_checkouts, termasuk penjualan manual lewat
   "Beri akses" dengan paid_via = 'admin'). Tujuannya supaya admin tidak bingung: token ini dibeli, hadiah, atau gratis,
   dan paketnya dibayar berapa. */
import { NOT_COUPON, talkhisTitles } from './talkhis-bank.js';
import { sbConfig, sbHeaders } from './member.js';
import { WELCOME_OFFER, BONUS } from './offer.js';
import { terminOn, HARGA_TEMAN } from '../../src/termin.js';
import { LIONTIN } from '../../src/monopoli-liontin.js';
import { DADU } from '../../src/monopoli-isi-dadu.js';

export const PLAN_LABELS = {
  library: 'Library', library_ai: 'Library + AI Partner', ai: 'AI Partner', imtihan: 'Paket Imtihan', rombongan: 'Paket Rombongan',
  talkhis_1: 'Talkhis 1 muqarrar', talkhis_3: 'Talkhis 3 muqarrar', token: 'Paket Token', talkhis_bank: 'Beli talkhis (Bank Talkhis)',
};
// Paket yang boleh dicatat sebagai penjualan manual (harus ada di daftar plan tabel payment_checkouts).
export const MANUAL_PLANS = ['imtihan', 'library', 'library_ai', 'ai', 'token'];

/* Alasan di buku token → kelompok yang mudah dipahami. Alasan admin ditulis 'admin', 'admin:hadiah:catatan' atau 'admin:jual:catatan'. */
export const classifyLedger = (reason, delta = 0, ref = '') => {
  const r = String(reason || '');
  const note = (r.split(':').slice(2).join(':') || '').trim();
  if (r === 'spend:boardgame') return { group: 'spend', label: `Belanja di Boardgame · ${String(ref || '').replace(/^game:/, '').replace(/barang:liontin(\w+)/, (_, k) => `andalan ${LIONTIN[k]?.nama || k}`).replace(/barang:dadu(\w+)/, (_, k) => `dadu ${DADU[k]?.nama || k}`).replace(':', ' ')}` };
  if (r === 'admin:refund') return { group: 'refund', label: 'Ditarik · uang dikembalikan' };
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
  if (r === 'free') return { group: 'free', label: ref === 'community:join' ? 'Gratis · gabung komunitas' : String(ref || '').startsWith('murajaah:') ? "Hadiah · coba Muraja'ah" : String(ref || '').startsWith('piala:') ? 'Hadiah · Piala Talqeeh' : 'Gratis · token pendaftaran' };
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
    // talkhis_id (migrations/talkhis_bank.sql) supaya talkhis yang dibeli terlihat; tanpa kolom itu baca seperti dulu.
    get(`payment_checkouts?member_code=eq.${c}&or=(status.eq.paid,paid_via.eq.refund)&select=id,plan,amount,status,paid_at,paid_via,created_at,talkhis_id&order=paid_at.desc&limit=100`)
      .then(rows => rows ?? get(`payment_checkouts?member_code=eq.${c}&or=(status.eq.paid,paid_via.eq.refund)&select=id,plan,amount,status,paid_at,paid_via,created_at&order=paid_at.desc&limit=100`)),
  ]);
  const titles = await talkhisTitles((pays || []).filter(p => p.plan === 'talkhis_bank').map(p => p.talkhis_id));
  const payments = (pays || []).map(p => ({
    id: p.id, plan: p.plan, amount: p.amount, at: p.paid_at || p.created_at,
    label: p.plan === 'talkhis_bank' && titles[p.talkhis_id] ? `Beli talkhis: ${titles[p.talkhis_id]}` : PLAN_LABELS[p.plan] || p.plan,
    refunded: p.paid_via === 'refund', refundable: p.paid_via !== 'refund' && p.amount > 0,
    via: p.paid_via === 'refund' ? 'Sudah dikembalikan' : p.paid_via === 'admin' ? 'Manual (dicatat admin)' : p.paid_via === 'kupon_grupwa' ? 'Kupon GRUPWA' : 'Online (Mayar)',
  }));
  const totals = {};
  const rows = (ledger || []).map(x => {
    const k = classifyLedger(x.reason, x.delta, x.ref);
    totals[k.group] = (totals[k.group] || 0) + x.delta;
    return { id: x.id, at: x.created_at, delta: x.delta, ...k };
  });
  return {
    code, payments, paidTotal: payments.reduce((n, p) => n + (p.refunded ? 0 : p.amount || 0), 0),
    totals, tokens: rows.slice(0, 120), ledgerMissing: ledger === null, paymentsMissing: pays === null,
  };
}

const fetchAll = async (path) => {
  const rows = [];
  for (let offset = 0; offset < 100000; offset += 1000) {
    const page = await get(`${path}&limit=1000&offset=${offset}`);
    if (page === null) return offset ? rows : null;
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
};

/* Ringkasan pelacakan untuk SEMUA anggota (tabel admin): pembayaran lunas dan token yang masuk, per anggota.
   { [kode]: { paid, online, manual, plans: [paket...], last, tok: { buy, admin_gift, admin_sale, free, ... } } } */
const aggregate = (pays, grants) => {
  const map = {};
  const of = (code) => (map[code] ||= { paid: 0, online: 0, manual: 0, plans: [], last: null, tok: {} });
  for (const p of pays || []) {
    const m = of(p.member_code);
    m.paid += p.amount || 0;
    if (p.paid_via === 'admin') m.manual += p.amount || 0; else m.online += p.amount || 0;
    const label = PLAN_LABELS[p.plan] || p.plan;
    if (!m.plans.includes(label)) m.plans.push(label);
    if (!m.last || (p.paid_at || '') > m.last) m.last = p.paid_at;
    // Paket Imtihan yang dibayar tepat di harga kupon Instagram: tanda bahwa kuponnya benar-benar dipakai saat membeli.
    const hargaKupon = terminOn(Date.parse(p.paid_at || '')) ? [HARGA_TEMAN] : [WELCOME_OFFER.price, BONUS.game.price, BONUS.story.price];
    if (p.plan === 'imtihan' && hargaKupon.includes(p.amount)) m.couponPaid = true;
  }
  for (const g of grants || []) {
    const k = classifyLedger(g.reason, g.delta, g.ref).group;
    const m = of(g.member_code);
    m.tok[k] = (m.tok[k] || 0) + g.delta;
  }
  return map;
};

export async function buildTracking() {
  const [pays, grants] = await Promise.all([
    fetchAll(`payment_checkouts?status=eq.paid&member_code=not.is.null&select=member_code,plan,amount,paid_via,paid_at&order=paid_at.asc${NOT_COUPON}`),
    fetchAll('ai_token_ledger?delta=gt.0&select=member_code,delta,reason,ref'),
  ]);
  return { map: aggregate(pays, grants), paymentsMissing: pays === null, ledgerMissing: grants === null };
}

// Sama seperti buildTracking tapi hanya untuk sebagian anggota (laporan Pemakaian AI). Hasil disimpan sebentar supaya
// penyegaran otomatis tiap 15 detik tidak mengulang kueri yang sama.
let trackCache = { at: 0, key: '', map: {} };
export async function trackingFor(codes) {
  const list = [...new Set((codes || []).filter(Boolean))].sort();
  const key = list.join(',');
  if (key && trackCache.key === key && Date.now() - trackCache.at < 60000) return trackCache.map;
  const pays = [], grants = [];
  for (let i = 0; i < list.length; i += 60) {
    const inList = list.slice(i, i + 60).map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
    const [p, g] = await Promise.all([
      fetchAll(`payment_checkouts?status=eq.paid&member_code=in.(${inList})&select=member_code,plan,amount,paid_via,paid_at${NOT_COUPON}`),
      fetchAll(`ai_token_ledger?delta=gt.0&member_code=in.(${inList})&select=member_code,delta,reason,ref`),
    ]);
    pays.push(...(p || [])); grants.push(...(g || []));
  }
  const map = aggregate(pays, grants);
  trackCache = { at: Date.now(), key, map };
  return map;
}

/* Dari mana akses anggota ini? (sama dengan lencana di tabel Member Access.) m: { tier, member_type, notes }, t: hasil aggregate. */
export const sourceOfMember = (m, t) => {
  if (m?.tier === 'free') return 'free';
  if (t?.online > 0) return 'online';
  if (t?.manual > 0) return 'manual';
  if (m?.member_type === 'trial') return 'trial';
  if (t?.tok?.admin_gift || t?.tok?.admin_sale || /admin/i.test(m?.notes || '')) return 'admin';
  return 'legacy';
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const sbPost = async (path, body) => {
  const { url, key } = sbConfig();
  return fetch(`${url}/rest/v1/${path}`, { method: 'POST', headers: sbHeaders(key, { Prefer: 'return=minimal' }), body: JSON.stringify(body) });
};

/* Catat pembayaran yang sudah terjadi (lewat WA/transfer, atau member lama) TANPA menambah token.
   entries: [{ target (email atau kode), plan, amount, date? (YYYY-MM-DD), note? }]. Mengembalikan hasil per baris.
   Aman diulang: pembayaran yang sama (anggota + paket + jumlah + tanggal) dilewati. */
export async function recordPayments(entries) {
  const results = [];
  for (const raw of (Array.isArray(entries) ? entries : []).slice(0, 300)) {
    const target = String(raw?.target || '').trim();
    const plan = String(raw?.plan || '');
    const amount = Number(raw?.amount);
    const date = raw?.date ? String(raw.date) : new Date().toISOString().slice(0, 10);
    const out = { target, plan, amount };
    if (!target) { results.push({ ...out, ok: false, error: 'Email/kode kosong' }); continue; }
    if (!MANUAL_PLANS.includes(plan)) { results.push({ ...out, ok: false, error: 'Paket tidak dikenal' }); continue; }
    if (!(Number.isInteger(amount) && amount >= 1000 && amount <= 100000000)) { results.push({ ...out, ok: false, error: 'Jumlah tidak valid (minimal Rp1.000)' }); continue; }
    if (!DATE_RE.test(date) || Date.parse(date) > Date.now() + 86400000 || Date.parse(date) < Date.parse('2019-01-01')) { results.push({ ...out, ok: false, error: 'Tanggal tidak valid (YYYY-MM-DD)' }); continue; }
    const isEmail = target.includes('@');
    const filter = isEmail ? `email=eq.${encodeURIComponent(target.toLowerCase())}` : `code=eq.${encodeURIComponent(target.toUpperCase())}`;
    const member = (await get(`members?${filter}&select=code,name,email&limit=1`))?.[0];
    if (!member) { results.push({ ...out, ok: false, error: 'Anggota tidak ditemukan' }); continue; }
    const paidAt = `${date}T12:00:00Z`;
    const dup = await get(`payment_checkouts?member_code=eq.${encodeURIComponent(member.code)}&plan=eq.${plan}&amount=eq.${amount}&paid_via=eq.admin&paid_at=eq.${encodeURIComponent(paidAt)}&select=id&limit=1`);
    if (dup?.length) { results.push({ ...out, ok: true, code: member.code, name: member.name, skipped: true }); continue; }
    const r = await sbPost('payment_checkouts', {
      plan, amount, library_amount: plan === 'library' ? amount : 0, ai_amount: plan === 'library' ? 0 : amount,
      email: member.email || '', name: member.name || null, member_code: member.code, status: 'paid', paid_via: 'admin', paid_at: paidAt,
    });
    results.push(r.ok ? { ...out, ok: true, code: member.code, name: member.name } : { ...out, ok: false, error: `Gagal menyimpan (${r.status})` });
  }
  return { results, total: results.length, success: results.filter(r => r.ok).length, skipped: results.filter(r => r.skipped).length };
}
