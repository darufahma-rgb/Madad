/* Papan skor kompetisi agen (/kompetisi). Data asli dari Supabase:
   mitra disetujui (affiliates), akun yang ditandai ke mitra (members.affiliate_slug), pemakaian AI (ai_cost_log),
   dan tagihan lunas lewat tautan mitra (payment_checkouts). Aturan hitungnya di src/kompetisi-config.js.
   Tidak butuh tabel baru. Hasil di-cache 5 menit supaya halaman publik tidak membebani database. */
import { sbConfig, sbHeaders } from './member.js';
import { KOMPETISI, KEKELUARGAAN, computeBoard, kekeluargaanOf } from '../../src/kompetisi-config.js';

const CACHE_MS = 5 * 60 * 1000;
let cache = { at: 0, value: null };

async function getAll(path, max = 20000) {
  const { url, key } = sbConfig();
  if (!url) return [];
  const out = [];
  for (let from = 0; from < max; from += 1000) {
    const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key, { Range: `${from}-${from + 999}`, 'Range-Unit': 'items' }) });
    if (!r.ok) throw new Error(`kompetisi ${path.split('?')[0]} ${r.status}`);
    const rows = await r.json();
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

export async function readBoardData(ev = KOMPETISI) {
  const agents = (await getAll('affiliates?status=eq.approved&select=slug,name&order=slug.asc'))
    .filter(a => kekeluargaanOf(a.slug, KEKELUARGAAN));
  if (!agents.length) return { agents: [], members: [], triedCodes: new Set(), purchases: [] };
  const slugs = agents.map(a => a.slug);
  const inList = (arr) => `(${arr.map(s => `"${String(s).replace(/"/g, '')}"`).join(',')})`;
  const members = [];
  for (let i = 0; i < slugs.length; i += 100) {
    members.push(...await getAll(`members?affiliate_slug=in.${encodeURIComponent(inList(slugs.slice(i, i + 100)))}&created_at=gte.${ev.startsAt}&created_at=lte.${ev.endsAt}&select=code,affiliate_slug,created_at&order=created_at.asc`));
  }
  const codes = members.map(m => m.code);
  const triedCodes = new Set();
  for (let i = 0; i < codes.length; i += 100) {
    const rows = await getAll(`ai_cost_log?member_code=in.${encodeURIComponent(inList(codes.slice(i, i + 100)))}&select=member_code&order=member_code.asc`, 10000);
    for (const r of rows) triedCodes.add(r.member_code);
  }
  const purchases = [];
  for (let i = 0; i < slugs.length; i += 100) {
    purchases.push(...await getAll(`payment_checkouts?status=eq.paid&affiliate_slug=in.${encodeURIComponent(inList(slugs.slice(i, i + 100)))}&paid_at=gte.${ev.startsAt}&paid_at=lte.${ev.endsAt}&select=affiliate_slug,paid_at&order=paid_at.asc`));
  }
  return { agents, members, triedCodes, purchases };
}

// Papan skor lengkap (dengan slug & tanda lonjakan) untuk server; publicBoard() membuang yang tidak perlu publik.
export async function getBoard() {
  if (cache.value && Date.now() - cache.at < CACHE_MS) return cache.value;
  const board = computeBoard(await readBoardData());
  cache = { at: Date.now(), value: { ...board, updatedAt: new Date().toISOString() } };
  return cache.value;
}

export const publicBoard = (board, mySlug = null) => ({
  agents: board.agents.slice(0, 50).map(({ slug, lonjakan, kode, ...r }) => ({ ...r, me: !!mySlug && slug === mySlug })),
  teams: board.teams,
  updatedAt: board.updatedAt,
  me: mySlug ? (() => {
    const i = board.agents.findIndex(r => r.slug === mySlug);
    if (i < 0) return null;
    const { lonjakan, kode, ...r } = board.agents[i];
    return { ...r, rank: i + 1 };
  })() : null,
});
