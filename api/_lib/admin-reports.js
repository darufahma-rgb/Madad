/* Laporan admin: keuangan & kewajiban token, pembeli Paket Imtihan, kohort pendaftar, dan kanal akuisisi.
   Semua penghitungan inti berupa fungsi murni (diuji di scripts/admin-reports.test.mjs); builder di bawahnya hanya mengambil
   data (dengan pembacaan halaman yang tidak memotong diam-diam) lalu memanggil fungsi itu. Definisi ditulis di komentar tiap fungsi
   supaya angka di layar bisa dijelaskan. */
import { NOT_COUPON } from './talkhis-bank.js';
import { sbConfig, sbHeaders } from './member.js';
import { fetchAnalyticsRows } from './analytics-rows.js';
import { TOKEN_USD, getTokenConfig, minRate } from './tokens.js';

const DAY = 86400000;
const day = (x) => String(x || '').slice(0, 10);
const ms = (x) => Date.parse(`${day(x)}T00:00:00Z`);
const inRange = (d, from, to) => day(d) >= from && day(d) <= to;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const uniq = (xs) => [...new Set(xs)];

/* ── Keuangan ──
   Pemasukan = tagihan lunas di rentang. Biaya AI = jumlah cost_usd di rentang × kurs. Laba kotor = pemasukan − biaya AI, BELUM
   dipotong biaya Mayar dan komisi mitra. Kewajiban token = saldo token positif yang beredar; nilai terburuknya = seandainya semua
   dipakai di fitur dengan tarif terendah. Per paket: pembeli di rentang itu dan biaya AI mereka di rentang yang sama (perkiraan:
   biaya sebelum membeli ikut terhitung). */
export const computeFinance = ({ payments = [], costs = [], members = [], usdRate = 16500, minRateValue = 1, from, to }) => {
  const paid = payments.filter(p => p.paid_at && Number(p.amount) > 0);
  const inWin = paid.filter(p => inRange(p.paid_at, from, to));
  const costsIn = costs.filter(c => inRange(c.day, from, to));
  const revenue = sum(inWin.map(p => Number(p.amount) || 0));
  const aiUsd = sum(costsIn.map(c => Number(c.cost_usd) || 0));
  const aiIdr = Math.round(aiUsd * usdRate);
  const costByMember = {};
  for (const c of costsIn) costByMember[c.member_code] = (costByMember[c.member_code] || 0) + (Number(c.cost_usd) || 0);
  const plans = {};
  for (const p of inWin) {
    const k = p.plan || 'lainnya';
    const g = plans[k] ||= { plan: k, count: 0, revenue: 0, buyers: new Set() };
    g.count++; g.revenue += Number(p.amount) || 0; if (p.member_code) g.buyers.add(p.member_code);
  }
  const byPlan = Object.values(plans).map(g => {
    const aiIdrPlan = Math.round(sum([...g.buyers].map(c => costByMember[c] || 0)) * usdRate);
    return { plan: g.plan, count: g.count, buyers: g.buyers.size, revenue: g.revenue, aiIdr: aiIdrPlan, gross: g.revenue - aiIdrPlan, margin: g.revenue ? (g.revenue - aiIdrPlan) / g.revenue : null };
  }).sort((a, b) => b.revenue - a.revenue);
  const positive = members.filter(m => Number(m.ai_tokens) > 0);
  const tok = (list) => sum(list.map(m => Number(m.ai_tokens) || 0));
  const paidTier = positive.filter(m => m.tier && m.tier !== 'free');
  const freeTier = positive.filter(m => !m.tier || m.tier === 'free');
  const worst = (tokens) => Math.round((tokens * TOKEN_USD * usdRate) / (minRateValue || 1));
  const grantedPaid = sum(members.filter(m => m.tier && m.tier !== 'free').map(m => Number(m.ai_tokens_granted) || 0));
  const remainPaid = sum(members.filter(m => m.tier && m.tier !== 'free').map(m => Math.max(0, Number(m.ai_tokens) || 0)));
  return {
    from, to, revenue, transactions: inWin.length, aiUsd, aiIdr, gross: revenue - aiIdr, margin: revenue ? (revenue - aiIdr) / revenue : null, byPlan,
    liability: {
      holders: positive.length, tokens: tok(positive), worstIdr: worst(tok(positive)),
      paid: { holders: paidTier.length, tokens: tok(paidTier), worstIdr: worst(tok(paidTier)) },
      free: { holders: freeTier.length, tokens: tok(freeTier), worstIdr: worst(tok(freeTier)) },
      // Dari token yang pernah didapat anggota berbayar, berapa persen sudah terpakai (selebihnya masih beredar).
      utilization: grantedPaid ? Math.max(0, Math.min(1, 1 - remainPaid / grantedPaid)) : null,
      top: [...positive].sort((a, b) => b.ai_tokens - a.ai_tokens).slice(0, 8).map(m => ({ code: m.code, name: m.name || '', tier: m.tier || '', tokens: m.ai_tokens, worstIdr: worst(m.ai_tokens) })),
    },
  };
};

/* ── Pembeli Paket Imtihan ──
   Satu baris per pembeli (tagihan lunas imtihan/rombongan). Terpakai = token diterima − saldo sekarang. Penanda:
   belum_dipakai (≥3 hari sejak beli, belum ada pemakaian), hampir_habis (sisa < 10%), diam (≥7 hari tanpa pemakaian), minus (saldo < 0),
   tidak_puas (rating 👎 lebih banyak dari 👍). */
export const summarizeBuyers = ({ buyers = [], members = {}, costs = [], feedback = [], now = Date.now() }) => {
  const costBy = {};
  for (const c of costs) {
    const x = costBy[c.member_code] ||= { last: '', usd: 0, kinds: {} };
    if (day(c.day) > x.last) x.last = day(c.day);
    x.usd += Number(c.cost_usd) || 0;
    x.kinds[c.kind] = (x.kinds[c.kind] || 0) + (Number(c.cost_usd) || 0);
  }
  const fb = {};
  for (const f of feedback) { const x = fb[f.member_code] ||= { up: 0, down: 0 }; if (f.rating > 0) x.up++; else if (f.rating < 0) x.down++; }
  return buyers.map(b => {
    const m = members[b.code] || {};
    const granted = Number(m.ai_tokens_granted) || 0, balance = Number(m.ai_tokens);
    const hasBalance = Number.isFinite(balance);
    const used = hasBalance ? Math.max(0, granted - balance) : null;
    const c = costBy[b.code] || { last: '', usd: 0, kinds: {} };
    const daysSince = Math.floor((now - Date.parse(b.paid_at)) / DAY);
    const idle = c.last ? Math.floor((now - ms(c.last)) / DAY) : null;
    const f = fb[b.code] || { up: 0, down: 0 };
    const flags = [];
    if (!c.last && daysSince >= 3) flags.push('belum_dipakai');
    if (hasBalance && granted > 0 && balance < 0) flags.push('minus');
    else if (hasBalance && granted > 0 && balance / granted < 0.1) flags.push('hampir_habis');
    if (c.last && idle >= 7) flags.push('diam');
    if (f.down > f.up) flags.push('tidak_puas');
    const top = Object.entries(c.kinds).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
    return { code: b.code, name: m.name || '', email: m.email || '', wa: m.whatsapp || '', paidAt: b.paid_at, amount: b.amount, plan: b.plan, daysSince,
      granted, balance: hasBalance ? balance : null, used, usedPct: granted > 0 && used != null ? used / granted : null, lastActive: c.last || null, idleDays: idle,
      costUsd: c.usd, topKinds: top, up: f.up, down: f.down, flags };
  }).sort((a, b) => b.flags.length - a.flags.length || b.daysSince - a.daysSince);
};

/* ── Belum selesai bayar ──
   Satu baris per orang (kode member, atau email bila belum punya akun) yang membuat tagihan (pending/kedaluwarsa) di rentang
   dan TIDAK membayar apa pun sesudahnya. Bahan untuk disapa lewat WhatsApp: "ada kendala waktu bayar?". Nomor WA dari members. */
export const summarizeUnpaid = ({ checkouts = [], paid = [], members = {} }) => {
  const key = (x) => x.member_code || (x.email ? `email:${String(x.email).toLowerCase()}` : '');
  const lastPaid = {};
  for (const p of paid) {
    for (const k of [p.member_code, p.email ? `email:${String(p.email).toLowerCase()}` : null]) {
      if (k && (!lastPaid[k] || p.paid_at > lastPaid[k])) lastPaid[k] = p.paid_at;
    }
  }
  const by = {};
  for (const c of checkouts) {
    const k = key(c);
    if (!k || !(Number(c.amount) > 0)) continue;
    const email = c.email ? `email:${String(c.email).toLowerCase()}` : null;
    const paidAfter = [lastPaid[c.member_code], email && lastPaid[email]].some(t => t && t >= c.created_at);
    if (paidAfter) continue;
    const x = by[k] ||= { key: k, code: c.member_code || '', email: c.email || '', name: c.name || '', tries: 0, plans: [], last: null };
    x.tries++;
    if (!x.plans.includes(c.plan)) x.plans.push(c.plan);
    if (!x.last || c.created_at > x.last.at) x.last = { id: c.id, at: c.created_at, plan: c.plan, amount: Number(c.amount), status: c.status };
  }
  return Object.values(by).map(x => {
    const m = members[x.code] || {};
    return { ...x, name: m.name || x.name, email: m.email || x.email, wa: m.whatsapp || '', tier: m.tier || '' };
  }).sort((a, b) => (a.last.at < b.last.at ? 1 : -1));
};

export async function buildUnpaid({ days = 7 } = {}) {
  const from = new Date(Date.now() - days * DAY).toISOString();
  const [co, pd] = await Promise.all([
    rows(`payment_checkouts?status=in.(pending,expired)&paid_via=is.null&created_at=gte.${from}&amount=gt.0&select=id,plan,amount,status,email,name,member_code,created_at&order=created_at.desc,id.desc${NOT_COUPON}`),
    rows(`payment_checkouts?status=eq.paid&paid_at=gte.${from}&select=member_code,email,paid_at&order=paid_at.asc,id.asc`),
  ]);
  if (co.missing) return { missing: true };
  const codes = uniq(co.rows.map(c => c.member_code).filter(Boolean));
  const mem = codes.length ? await chunked(codes, 50, async (l) => (await rows(`members?code=in.(${l})&select=code,name,email,whatsapp,tier&order=code.asc`)).rows) : [];
  return { days, unpaid: summarizeUnpaid({ checkouts: co.rows, paid: pd.missing ? [] : pd.rows, members: Object.fromEntries(mem.map(m => [m.code, m])) }) };
}

/* ── Pelanggan setia ──
   Akun yang membayar minimal `min` kali (semua paket, tagihan lunas dengan nominal > 0; kupon gratis tidak dihitung), urut dari
   yang paling sering lalu paling besar belanjanya. Bonus = token dari admin lewat tombol "Kasih bonus" (ref 'bonus-setia:*' di
   buku token), supaya terlihat siapa yang sudah dan kapan terakhir diberi. */
export const LOYAL_REF = 'bonus-setia';
export const summarizeLoyal = ({ payments = [], members = {}, bonuses = [], min = 2 }) => {
  const by = {};
  for (const p of payments) {
    if (!p.member_code || !(Number(p.amount) > 0)) continue;
    const x = by[p.member_code] ||= { code: p.member_code, count: 0, total: 0, plans: {}, first: null, last: null };
    x.count++; x.total += Number(p.amount);
    x.plans[p.plan] = (x.plans[p.plan] || 0) + 1;
    if (!x.first || p.paid_at < x.first) x.first = p.paid_at;
    if (!x.last || p.paid_at > x.last) x.last = p.paid_at;
  }
  const bonusBy = {};
  for (const b of bonuses) {
    const x = bonusBy[b.member_code] ||= { count: 0, tokens: 0, last: null };
    x.count++; x.tokens += Number(b.delta) || 0;
    if (!x.last || b.created_at > x.last) x.last = b.created_at;
  }
  return Object.values(by).filter(x => x.count >= min).map(x => {
    const m = members[x.code] || {};
    const bonus = bonusBy[x.code] || { count: 0, tokens: 0, last: null };
    return { ...x, name: m.name || '', email: m.email || '', wa: m.whatsapp || '', tier: m.tier || '', balance: Number.isFinite(Number(m.ai_tokens)) ? Number(m.ai_tokens) : null,
      bonus, boughtSinceBonus: bonus.last ? x.last > bonus.last : true };
  }).sort((a, b) => b.count - a.count || b.total - a.total);
};

/* ── Kohort pendaftar per minggu (Senin–Minggu, UTC) ──
   Per kelompok orang yang SAMA diikuti: aktif7 = ada pemakaian AI dalam 7 hari sejak daftar; kembali7 = ada pemakaian pada hari setelah
   hari daftar sampai hari ke-7; beli30 = ada pembayaran positif dalam 30 hari sejak daftar (matured30 false = belum final, angka bisa naik).
   Angka yang belum berarti (kelompok belum 7 hari) ditandai null supaya tidak terbaca sebagai nol. */
export const mondayOf = (iso) => { const d = new Date(`${day(iso)}T00:00:00Z`); const wd = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - wd * DAY).toISOString().slice(0, 10); };
export const computeCohorts = ({ members = [], costs = [], payments = [], now = Date.now(), weeks = 8 }) => {
  const costDays = {};
  for (const c of costs) (costDays[c.member_code] ||= new Set()).add(day(c.day));
  const pays = {};
  for (const p of payments) if (p.member_code && Number(p.amount) > 0 && p.paid_at) (pays[p.member_code] ||= []).push(ms(p.paid_at));
  const thisMonday = mondayOf(new Date(now).toISOString());
  const starts = Array.from({ length: weeks }, (_, i) => new Date(ms(thisMonday) - (weeks - 1 - i) * 7 * DAY).toISOString().slice(0, 10));
  return starts.map(start => {
    const end = new Date(ms(start) + 6 * DAY).toISOString().slice(0, 10);
    const group = members.filter(m => m.created_at && inRange(m.created_at, start, end));
    const age = (now - (ms(end) + DAY)) / DAY;    // umur kelompok sejak hari terakhir mendaftar
    const stat = (test) => group.filter(test).length;
    const created = (m) => ms(m.created_at);
    const active7 = (m) => [...(costDays[m.code] || [])].some(d => ms(d) >= created(m) && ms(d) <= created(m) + 7 * DAY);
    const back7 = (m) => [...(costDays[m.code] || [])].some(d => ms(d) > created(m) && ms(d) <= created(m) + 7 * DAY);
    const buy30 = (m) => (pays[m.code] || []).some(t => t >= created(m) && t <= created(m) + 30 * DAY + DAY - 1);
    const n = group.length;
    return { start, end, size: n,
      // Kelompok yang belum 7 hari: null (belum berarti). Pembelian 30 hari ditampilkan sejauh ini bila kelompok ≥ 7 hari; matured30 false = belum final.
      active7: age >= 7 ? stat(active7) : null, back7: age >= 7 ? stat(back7) : null, buy30: age >= 7 ? stat(buy30) : null,
      matured7: age >= 7, matured30: age >= 30 };
  });
};

/* ── Kanal akuisisi ──
   Satu kanal per akun, urutan prioritas: workshop (peserta lunas) > mitra (affiliate_slug) > tautan kerja sama/kekeluargaan (partner_slug)
   > kupon Instagram > diberi admin > organik. Iklan dilacak dengan membuat tautan mitra/kerja sama khusus tiap kampanye: slug-nya muncul
   sebagai kanal sendiri di rincian. */
export const classifyChannel = (m, { workshopCodes = new Set() } = {}) => {
  if (workshopCodes.has(m.code)) return { channel: 'workshop', label: 'Workshop' };
  if (m.affiliate_slug) return { channel: 'mitra', label: 'Mitra', slug: m.affiliate_slug };
  if (m.partner_slug) return { channel: 'kerja_sama', label: 'Tautan kerja sama / kekeluargaan', slug: m.partner_slug };
  if (m.offer_coupon_at) return { channel: 'kupon_ig', label: 'Kupon Instagram' };
  if (/admin/i.test(m.notes || '')) return { channel: 'admin', label: 'Diberi admin' };
  return { channel: 'organik', label: 'Organik / langsung' };
};
export const computeChannels = ({ members = [], payments = [], workshopCodes = new Set(), from, to }) => {
  const rev = {};
  for (const p of payments) if (p.member_code && Number(p.amount) > 0) { const x = rev[p.member_code] ||= { amount: 0, n: 0 }; x.amount += Number(p.amount); x.n++; }
  const rows = {}, slugs = {};
  for (const m of members.filter(m => m.created_at && inRange(m.created_at, from, to))) {
    const c = classifyChannel(m, { workshopCodes });
    const g = rows[c.channel] ||= { channel: c.channel, label: c.label, signups: 0, buyers: 0, revenue: 0 };
    g.signups++;
    const r = rev[m.code];
    if (r) { g.buyers++; g.revenue += r.amount; }
    if (c.slug) {
      const s = slugs[`${c.channel}:${c.slug}`] ||= { channel: c.channel, slug: c.slug, signups: 0, buyers: 0, revenue: 0 };
      s.signups++; if (r) { s.buyers++; s.revenue += r.amount; }
    }
  }
  const list = Object.values(rows).map(g => ({ ...g, buyRate: g.signups ? g.buyers / g.signups : null })).sort((a, b) => b.signups - a.signups);
  return { channels: list, slugs: Object.values(slugs).sort((a, b) => b.signups - a.signups).slice(0, 15), total: list.reduce((n, g) => n + g.signups, 0) };
};

/* ── Pengambil data ── */
const reader = () => { const { url, key } = sbConfig(); return async (path) => { const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) }); return r.ok ? r.json() : null; }; };
const rows = async (path) => { const r = await fetchAnalyticsRows(path, reader()); if (r.incomplete) throw new Error('Pengambilan data terputus. Muat ulang.'); return r; };
const inList = (codes) => codes.map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
const chunked = async (codes, size, fn) => { const out = []; for (let i = 0; i < codes.length; i += size) out.push(...(await fn(inList(codes.slice(i, i + size))))); return out; };
const dateRange = (days) => ({ from: new Date(Date.now() - (days - 1) * DAY).toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) });

export async function buildFinance({ days = 30 } = {}) {
  const { from, to } = dateRange(days);
  const cfg = await getTokenConfig().catch(() => null);
  const [pay, cost, mem] = await Promise.all([
    rows(`payment_checkouts?status=eq.paid&paid_at=gte.${from}T00:00:00Z&select=member_code,plan,amount,paid_at&order=paid_at.asc,id.asc${NOT_COUPON}`),
    rows(`ai_cost_log?day=gte.${from}&select=member_code,day,cost_usd&order=at.asc,id.asc`),
    rows('members?select=code,name,tier,ai_tokens,ai_tokens_granted&order=code.asc'),
  ]);
  if (pay.missing || mem.missing) return { missing: true, days };
  return { days, ...computeFinance({ payments: pay.rows, costs: cost.missing ? [] : cost.rows, members: mem.rows, usdRate: cfg?.usdRate || 16500, minRateValue: cfg ? minRate(cfg) : 1, from, to }) };
}

export async function buildBuyers() {
  const pay = await rows('payment_checkouts?status=eq.paid&plan=in.(imtihan,rombongan)&member_code=not.is.null&select=member_code,plan,amount,paid_at&order=paid_at.desc,id.desc');
  if (pay.missing) return { missing: true };
  const seen = new Set();
  const buyers = pay.rows.filter(p => (seen.has(p.member_code) ? false : seen.add(p.member_code))).map(p => ({ code: p.member_code, plan: p.plan, amount: p.amount, paid_at: p.paid_at }));
  const codes = buyers.map(b => b.code);
  const from = new Date(Date.now() - 90 * DAY).toISOString().slice(0, 10);
  const [mem, cost, fb] = await Promise.all([
    chunked(codes, 50, async (l) => (await rows(`members?code=in.(${l})&select=code,name,email,whatsapp,ai_tokens,ai_tokens_granted&order=code.asc`)).rows),
    chunked(codes, 25, async (l) => (await rows(`ai_cost_log?member_code=in.(${l})&day=gte.${from}&select=member_code,day,kind,cost_usd&order=at.asc,id.asc`)).rows),
    chunked(codes, 50, async (l) => { const r = await rows(`ai_feedback?member_code=in.(${l})&select=member_code,rating&order=updated_at.asc`); return r.missing ? [] : r.rows; }),
  ]);
  const members = Object.fromEntries(mem.map(m => [m.code, m]));
  return { buyers: summarizeBuyers({ buyers, members, costs: cost, feedback: fb }) };
}

export async function buildLoyal() {
  const pay = await rows(`payment_checkouts?status=eq.paid&member_code=not.is.null&amount=gt.0&select=member_code,plan,amount,paid_at&order=paid_at.asc,id.asc${NOT_COUPON}`);
  if (pay.missing) return { missing: true };
  const counts = {};
  for (const p of pay.rows) counts[p.member_code] = (counts[p.member_code] || 0) + 1;
  const codes = Object.keys(counts).filter(c => counts[c] >= 2);
  if (!codes.length) return { loyal: [] };
  const [mem, bon] = await Promise.all([
    chunked(codes, 50, async (l) => (await rows(`members?code=in.(${l})&select=code,name,email,whatsapp,tier,ai_tokens&order=code.asc`)).rows),
    chunked(codes, 50, async (l) => { const r = await rows(`ai_token_ledger?member_code=in.(${l})&ref=like.${LOYAL_REF}:*&select=member_code,delta,created_at&order=id.asc`); return r.missing ? [] : r.rows; }),
  ]);
  return { loyal: summarizeLoyal({ payments: pay.rows, members: Object.fromEntries(mem.map(m => [m.code, m])), bonuses: bon }) };
}

export async function buildCohorts() {
  const weeks = 8;
  const from = new Date(Date.now() - (weeks * 7 + 7) * DAY).toISOString().slice(0, 10);
  const [mem, cost, pay] = await Promise.all([
    rows(`members?created_at=gte.${from}T00:00:00Z&select=code,created_at&order=created_at.asc,code.asc`),
    rows(`ai_cost_log?day=gte.${from}&select=member_code,day&order=at.asc,id.asc`),
    rows(`payment_checkouts?status=eq.paid&paid_at=gte.${from}T00:00:00Z&select=member_code,amount,paid_at&order=paid_at.asc,id.asc${NOT_COUPON}`),
  ]);
  if (mem.missing) return { missing: true };
  return { cohorts: computeCohorts({ members: mem.rows, costs: cost.missing ? [] : cost.rows, payments: pay.missing ? [] : pay.rows, weeks }) };
}

export async function buildChannels({ days = 90 } = {}) {
  const { from, to } = dateRange(days);
  const [mem, pay, ev] = await Promise.all([
    rows(`members?created_at=gte.${from}T00:00:00Z&select=code,created_at,notes,partner_slug,affiliate_slug,offer_coupon_at&order=created_at.asc,code.asc`),
    rows(`payment_checkouts?status=eq.paid&paid_at=gte.${from}T00:00:00Z&select=member_code,amount,paid_at&order=paid_at.asc,id.asc${NOT_COUPON}`),
    rows(`event_registrations?status=eq.paid&member_code=not.is.null&select=member_code&order=created_at.asc`),
  ]);
  if (mem.missing) {
    // Kolom opsional (mitra, kerja sama, kupon) belum ada: ulangi dengan kolom dasar.
    const base = await rows(`members?created_at=gte.${from}T00:00:00Z&select=code,created_at,notes&order=created_at.asc,code.asc`);
    return { from, to, ...computeChannels({ members: base.rows, payments: pay.missing ? [] : pay.rows, workshopCodes: new Set((ev.missing ? [] : ev.rows).map(r => r.member_code)), from, to }), partial: true };
  }
  return { from, to, ...computeChannels({ members: mem.rows, payments: pay.missing ? [] : pay.rows, workshopCodes: new Set((ev.missing ? [] : ev.rows).map(r => r.member_code)), from, to }) };
}
