/* Laporan biaya talkhis per judul (Admin → Pemakaian AI), dari ai_cost_log (kind 'talkhis').
   Dasar untuk menetapkan harga tetap per judul (fixed.talkhisTopic): berapa biaya AI sebenarnya, bukan perkiraan dari komentar kode.
   Satu baris log = satu panggilan AI. detail: 'map' (pemetaan), 'new' (tulis judul), 'complete' (lengkapi), 'continue' (lanjutan bila terpotong),
   'check' (cek kelengkapan), 'exercise' / 'translate' / 'bagan' (fitur tambahan, tidak termasuk harga per judul). Jumlah judul = jumlah 'new'
   (menulis ulang sebuah judul dari awal ikut terhitung, jadi biaya per judul sedikit di bawah kenyataan bila ada yang ditulis ulang). */
import { sbConfig, sbHeaders } from './member.js';
import { fetchAnalyticsRows } from './analytics-rows.js';
import { TOKEN_USD } from './tokens.js';

const CORE = ['new', 'complete', 'continue', 'check'];
const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))] : 0);

/* rate = tarif fitur talkhis (1 = biaya asli, 2 = 200%), price = harga tetap saat ini (token per judul).
   Kembalian per anggota: biaya inti per judul (USD & token pada tarif itu), dan ringkasan seluruh anggota. */
export const summarizeTalkhisCost = (rows, { rate = 1, price = 0, minTopics = 3 } = {}) => {
  const by = new Map();
  for (const r of rows || []) {
    const code = r.member_code;
    if (!code || code === 'ADMIN' || code === 'system') continue;
    const m = by.get(code) || { code, calls: 0, estimated: 0, usd: {}, n: {} };
    const d = String(r.detail || 'other');
    const c = Number(r.cost_usd);
    m.calls++;
    if (r.estimated || !Number.isFinite(c)) m.estimated++;
    m.usd[d] = (m.usd[d] || 0) + (Number.isFinite(c) ? c : 0);
    m.n[d] = (m.n[d] || 0) + 1;
    by.set(code, m);
  }
  const toTok = (usd) => Math.round((usd / TOKEN_USD) * rate);
  const members = [...by.values()].map(m => {
    const topics = m.n.new || 0;
    const core = CORE.reduce((n, k) => n + (m.usd[k] || 0), 0);
    const perTopicUsd = topics ? core / topics : 0;
    return {
      code: m.code, topics, calls: m.calls, estimated: m.estimated, completes: m.n.complete || 0, checks: m.n.check || 0,
      mapUsd: m.usd.map || 0, coreUsd: core, extraUsd: (m.usd.exercise || 0) + (m.usd.translate || 0) + (m.usd.bagan || 0),
      totalUsd: Object.values(m.usd).reduce((a, b) => a + b, 0), perTopicUsd, perTopicTokens: toTok(perTopicUsd),
    };
  }).filter(m => m.topics > 0).sort((a, b) => b.topics - a.topics);
  const basis = members.filter(m => m.topics >= minTopics).map(m => m.perTopicTokens).sort((a, b) => a - b);
  const p50 = pct(basis, 0.5), p90 = pct(basis, 0.9), max = basis.length ? basis[basis.length - 1] : 0;
  return {
    members, sample: basis.length, topicsTotal: members.reduce((n, m) => n + m.topics, 0),
    costUsd: members.reduce((n, m) => n + m.coreUsd, 0),
    perTopicTokens: { p50, p90, max },
    // Usulan: 1,3 × persentil ke-90 supaya yang berat pun tetap tertutup, dibulatkan ke 100 token.
    suggestedPrice: Math.ceil((p90 * 1.3) / 100) * 100, currentPrice: price,
    // Berapa persen anggota (dengan cukup judul) yang biaya intinya per judul masih di bawah harga tetap saat ini.
    coveredPct: basis.length ? Math.round((basis.filter(t => t <= price).length / basis.length) * 100) : null,
    rate,
  };
};

export async function buildTalkhisCost({ days = 60, rate = 1, price = 0 } = {}) {
  const { url, key } = sbConfig();
  const from = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
  const res = await fetchAnalyticsRows(
    `ai_cost_log?select=member_code,detail,cost_usd,estimated&kind=eq.talkhis&day=gte.${from}&order=at.asc,id.asc`,
    async (path) => { const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) }); return r.ok ? r.json() : null; },
  );
  if (res.incomplete) throw new Error('Data biaya talkhis terputus. Muat ulang.');
  if (res.missing) return { missing: true, days };
  return { days, ...summarizeTalkhisCost(res.rows, { rate, price }) };
}
