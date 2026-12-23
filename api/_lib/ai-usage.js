import { fetchAnalyticsRows } from './analytics-rows.js';
// Admin → Pemakaian AI: siapa yang memakai AI dan menghabiskan biaya, dari tabel ai_cost_log (satu baris per panggilan model).
// Dihitung di server; browser admin hanya menerima ringkasan per member + aktivitas terbaru.
import { sbConfig, sbHeaders } from './member.js';
import { modelPrices, priceOf } from './analytics.js';
import { FEATURES } from './features.js';
import { trackingFor, sourceOfMember } from './member-history.js';
import { getTokenConfig } from './tokens.js';

const RANGES = { '1h': 3600e3, today: null, '24h': 86400e3, '7d': 7 * 86400e3, '30d': 30 * 86400e3 };
const FEED_SIZE = 300;

const get = async (path) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) });
  if (!r.ok) return null;
  return r.json();
};

const fetchAll = async (path) => {
  const result = await fetchAnalyticsRows(path, get);
  if (result.incomplete) throw new Error('Data pemakaian AI terputus; muat ulang untuk angka lengkap.');
  return result.missing ? null : result.rows;
};

// Awal hari ini menurut waktu Kairo (dianggap UTC+3; selisih satu jam saat musim dingin tidak masalah untuk tampilan admin).
const startOfTodayCairo = () => {
  const now = new Date(Date.now() + 3 * 3600e3);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 3 * 3600e3);
};

/* Laporan per hari (hari Kairo, UTC+3 seperti startOfTodayCairo): berapa orang memakai AI, total biaya, rata-rata per orang,
   dan biaya tiap orang dalam rupiah. Admin dan sistem tidak dihitung. rows: baris ai_cost_log yang sudah punya _cost (USD). */
export const cairoDay = (iso) => new Date(Date.parse(iso) + 3 * 3600e3).toISOString().slice(0, 10);
export const summarizeDaily = (rows, usdRate, info = {}) => {
  const days = new Map();
  for (const x of rows) {
    if (!x.member_code || x.member_code === 'ADMIN' || x.member_code === 'system') continue;
    const k = cairoDay(x.at);
    let d = days.get(k);
    if (!d) days.set(k, d = { day: k, calls: 0, cost: 0, people: new Map() });
    d.calls++; d.cost += x._cost || 0;
    const p = d.people.get(x.member_code) || { code: x.member_code, calls: 0, cost: 0 };
    p.calls++; p.cost += x._cost || 0;
    d.people.set(x.member_code, p);
  }
  const idr = (usd) => Math.round(usd * usdRate);
  return [...days.values()].sort((a, b) => (a.day < b.day ? 1 : -1)).map(d => {
    const people = [...d.people.values()].sort((a, b) => b.cost - a.cost)
      .map(p => {
        const i = info[p.code] || {};
        // berbayar = punya Paket Imtihan / AI Partner aktif / tier selain gratis; trial dipisah.
        const type = i.trial ? 'trial' : (i.imtihan || i.ai || (i.tier && i.tier !== 'free')) ? 'berbayar' : 'gratis';
        return { code: p.code, name: i.name || '', email: i.email || '', type, calls: p.calls, costIdr: idr(p.cost) };
      });
    return { day: d.day, users: people.length, calls: d.calls, costIdr: idr(d.cost), avgIdr: people.length ? idr(d.cost / people.length) : 0,
      medianIdr: people.length ? people[Math.floor(people.length / 2)].costIdr : 0, people };
  });
};

// code: bila diisi, daftar aktivitas hanya berisi panggilan member itu (ringkasan tetap untuk semua orang).
export async function buildAiUsage(range, code) {
  const r = Object.prototype.hasOwnProperty.call(RANGES, range) ? range : 'today';
  const now = new Date();
  const calendarDays = r === '7d' ? 7 : r === '30d' ? 30 : null;
  const since = calendarDays
    ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - calendarDays + 1))
    : r === 'today' ? startOfTodayCairo() : new Date(Date.now() - RANGES[r]);
  const rows = await fetchAll(
    `ai_cost_log?select=id,at,member_code,kind,detail,model,cost_usd,tokens_in,tokens_out,estimated&at=gte.${since.toISOString()}&order=at.desc,id.desc`);
  if (rows === null) return { error: 'Tabel ai_cost_log belum ada. Jalankan migrations/ai_cost_log.sql di Supabase.' };

  // Panggilan yang terputus tidak punya biaya pasti dari OpenRouter → hitung dari token × harga model.
  const prices = rows.some(x => x.cost_usd === null) ? await modelPrices() : {};
  const costOf = (x) => {
    if (x.cost_usd !== null && x.cost_usd !== undefined) return Number(x.cost_usd) || 0;
    const p = priceOf(prices, x.model) || { in: 3, out: 15 };
    return ((x.tokens_in || 0) * p.in + (x.tokens_out || 0) * p.out) / 1e6;
  };

  const users = new Map();
  const features = new Map(); // kind → { calls, cost, users: Map(code → { calls, cost, lastAt }) }
  let total = 0;
  for (const x of rows) {
    const c = costOf(x);
    x._cost = c;
    total += c;
    let u = users.get(x.member_code);
    if (!u) users.set(x.member_code, u = { code: x.member_code, cost: 0, calls: 0, tokens: 0, byKind: {}, lastAt: x.at, firstAt: x.at });
    u.cost += c;
    u.calls++;
    u.tokens += (x.tokens_in || 0) + (x.tokens_out || 0);
    u.byKind[x.kind] = (u.byKind[x.kind] || 0) + c;
    if (x.member_code !== 'ADMIN' && x.member_code !== 'system') {
      let f = features.get(x.kind);
      if (!f) features.set(x.kind, f = { kind: x.kind, calls: 0, cost: 0, users: new Map() });
      f.calls++; f.cost += c;
      const fu = f.users.get(x.member_code) || { code: x.member_code, calls: 0, cost: 0, lastAt: x.at };
      fu.calls++; fu.cost += c; if (x.at > fu.lastAt) fu.lastAt = x.at;
      f.users.set(x.member_code, fu);
    }
    if (x.at > u.lastAt) u.lastAt = x.at;
    if (x.at < u.firstAt) u.firstAt = x.at;
  }

  // Nama, email, tier, dan status langganan untuk member yang muncul.
  const codes = [...users.keys()].filter(c => c && c !== 'ADMIN' && c !== 'system');
  const info = {};
  const nowIso = new Date().toISOString();
  for (let i = 0; i < codes.length; i += 80) {
    const list = codes.slice(i, i + 80).map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
    const [members, subs, imtihan] = await Promise.all([
      // ai_tokens: saldo token (model token); kalau kolomnya belum ada, ambil tanpa saldo.
      get(`members?select=code,name,email,whatsapp,created_at,notes,tier,member_type,ai_tokens,ai_tokens_granted&code=in.(${list})`)
        .then(r => r ?? get(`members?select=code,name,email,whatsapp,created_at,notes,tier,member_type,ai_tokens&code=in.(${list})`))
        .then(r => r ?? get(`members?select=code,name,email,tier,member_type&code=in.(${list})`)),
      get(`ai_subscriptions?select=member_code,expires_at,status&member_code=in.(${list})&status=eq.active`),
      get(`payment_checkouts?select=member_code&plan=eq.imtihan&status=eq.paid&member_code=in.(${list})&paid_at=gte.${new Date(Date.now() - 120 * 86400e3).toISOString()}`),
    ]);
    for (const m of members || []) info[m.code] = { name: m.name || '', email: m.email || '', wa: m.whatsapp || '', since: m.created_at || null, notes: m.notes || '', memberType: m.member_type || '', tier: m.tier || 'library', trial: m.member_type === 'trial', tokens: m.ai_tokens ?? null, granted: m.ai_tokens_granted ?? null };
    for (const s of subs || []) if (!s.expires_at || s.expires_at > nowIso) (info[s.member_code] ||= {}).ai = true;
    for (const p of imtihan || []) (info[p.member_code] ||= {}).imtihan = true;
  }

  // Siapa mereka sebenarnya: pembayaran & asal token tiap pemakai (dari tagihan lunas dan buku token), serta kurs untuk biaya dalam rupiah.
  const trk = await trackingFor(codes).catch(() => ({}));
  const usdRate = (await getTokenConfig().catch(() => null))?.usdRate || 16500;
  const profile = (u) => {
    const i = info[u.code] || {}, t = trk[u.code] || {};
    return {
      src: sourceOfMember({ tier: i.tier, member_type: i.memberType, notes: i.notes }, t),
      paid: t.paid || 0, paidOnline: t.online || 0, paidManual: t.manual || 0, plans: t.plans || [], tokSrc: t.tok || {},
      costIdr: Math.round(u.cost * usdRate),
    };
  };

  const round = (n) => +n.toFixed(5);
  const top = [...users.values()]
    .map(u => ({ ...u, ...(info[u.code] || {}), ...profile(u), cost: round(u.cost), byKind: Object.fromEntries(Object.entries(u.byKind).map(([k, v]) => [k, round(v)])) }))
    .sort((a, b) => b.cost - a.cost);

  // Laporan per fitur: berapa orang dan siapa saja yang memakainya (8 teratas per fitur; sisanya dihitung di jumlah).
  const byFeature = [...features.values()].map(f => ({
    kind: f.kind, calls: f.calls, cost: round(f.cost), users: f.users.size,
    top: [...f.users.values()].sort((a, b) => b.calls - a.calls || b.cost - a.cost).slice(0, 8)
      .map(u => ({ code: u.code, name: info[u.code]?.name || '', email: info[u.code]?.email || '', calls: u.calls, cost: round(u.cost), lastAt: u.lastAt })),
  })).sort((a, b) => b.users - a.users || b.calls - a.calls);

  // Fitur non-AI (feature_usage): hitungannya per hari, jadi rentang jam dibulatkan ke hari.
  let pages = null;
  const useRows = await fetchAll(`feature_usage?select=day,member_code,feature,kind&day=gte.${since.toISOString().slice(0, 10)}`);
  if (useRows) {
    const byFeat = new Map();
    for (const x of useRows) {
      if (x.member_code === 'ADMIN' || x.member_code === 'system') continue;
      let f = byFeat.get(x.feature);
      if (!f) byFeat.set(x.feature, f = { feature: x.feature, users: new Map() });
      const u = f.users.get(x.member_code) || { code: x.member_code, days: 0, lastDay: x.day };
      u.days++; if (x.day > u.lastDay) u.lastDay = x.day;
      f.users.set(x.member_code, u);
    }
    const missing = [...byFeat.values()].flatMap(f => [...f.users.keys()]).filter(c => !info[c]);
    for (let i = 0; i < missing.length; i += 80) {
      const list = [...new Set(missing)].slice(i, i + 80).map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
      for (const m of (await get(`members?select=code,name,email&code=in.(${list})`)) || []) info[m.code] = { ...(info[m.code] || {}), name: m.name || '', email: m.email || '' };
    }
    pages = [...byFeat.values()].map(f => ({
      feature: f.feature, label: FEATURES[f.feature] || f.feature, users: f.users.size,
      days: [...f.users.values()].reduce((n, u) => n + u.days, 0),
      top: [...f.users.values()].sort((a, b) => b.days - a.days || (a.lastDay < b.lastDay ? 1 : -1)).slice(0, 8)
        .map(u => ({ code: u.code, name: info[u.code]?.name || '', email: info[u.code]?.email || '', days: u.days, lastDay: u.lastDay })),
    })).sort((a, b) => b.users - a.users || b.days - a.days);
  }

  const focus = code ? String(code) : '';
  const feed = (focus ? rows.filter(x => x.member_code === focus) : rows).slice(0, FEED_SIZE).map(x => ({
    id: x.id, at: x.at, code: x.member_code, name: info[x.member_code]?.name || '',
    kind: x.kind, detail: x.detail, model: x.model, cost: round(x._cost),
    tokens_in: x.tokens_in, tokens_out: x.tokens_out, estimated: x.estimated,
  }));

  return {
    range: r, since: since.toISOString(), generatedAt: nowIso,
    usdRate, total: round(total), calls: rows.length, users: top.filter(u => u.code !== 'ADMIN' && u.code !== 'system').length,
    capped: false, top, byFeature, pages, feed, daily: summarizeDaily(rows, usdRate, info),
  };
}
