/* Papan skor kompetisi agen (/kompetisi). Data asli dari Supabase:
   mitra disetujui (affiliates), akun yang ditandai ke mitra (members.affiliate_slug), pemakaian AI (ai_cost_log),
   dan Paket Imtihan yang lunas (payment_checkouts). Aturan hitungnya di src/kompetisi-config.js.
   Tidak butuh tabel baru. Hasil di-cache 5 menit supaya halaman publik tidak membebani database. */
import crypto from 'crypto';
import { sbConfig, sbHeaders } from './member.js';
import { KOMPETISI, KEKELUARGAAN, computeBoard, kekeluargaanOf, phaseAt } from '../../src/kompetisi-config.js';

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

/* Pemeriksaan saat admin menyetujui agen atau mengganti kodenya: kekeluargaan dari `slug` kalau agen yang disetujui sudah
   memenuhi slot, selain itu null. Setelah kompetisi selesai batasnya tidak berlaku. */
export async function fullTeam(slug, { exceptCode = null, now = Date.now(), ev = KOMPETISI } = {}) {
  const team = kekeluargaanOf(slug);
  if (!team || phaseAt(now, ev).phase === 'done') return null;
  const rows = await getAll(`affiliates?slug=like.${team.kode}*&status=eq.approved&select=slug,member_code&order=slug.asc`);
  return rows.filter(a => kekeluargaanOf(a.slug)?.kode === team.kode && a.member_code !== exceptCode).length >= ev.teamSlots ? team : null;
}

async function ubahBaris(path, body) {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { method: 'PATCH', headers: sbHeaders(key, { Prefer: 'return=minimal' }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`kompetisi ubah ${path.split('?')[0]} ${r.status}`);
}

/* Nomor slot yang diberikan ke pendaftar: kode tautan "<kode>-1" sampai "<kode>-3", atau null kalau slotnya penuh.
   Nomor milik agen yang ditolak/dinonaktifkan boleh dipakai lagi, tapi akun dan komisi yang menempel ke kode itu
   dipindah dulu ke kode arsip agen lamanya (mis. ksw-1-3f9a), supaya penggantinya mulai dari nol.
   Kolom slug unik di database, jadi dua pendaftar bersamaan tidak bisa mendapat nomor yang sama (pemanggil mengulang saat 409). */
export async function takeSlot(team, memberCode, ev = KOMPETISI) {
  const rows = await getAll(`affiliates?slug=like.${team.kode}-*&select=slug,member_code,status&order=slug.asc`);
  const aktif = rows.filter(a => a.member_code !== memberCode && (a.status === 'approved' || a.status === 'pending'));
  if (aktif.length >= ev.teamSlots) return null;
  const nomor = Array.from({ length: ev.teamSlots }, (_, i) => `${team.kode}-${i + 1}`);
  const mine = rows.find(a => a.member_code === memberCode)?.slug;
  if (nomor.includes(mine)) return mine;
  const kosong = nomor.find(s => !rows.some(a => a.slug === s));
  if (kosong) return kosong;
  const slug = nomor.find(s => !aktif.some(a => a.slug === s));
  const lama = rows.find(a => a.slug === slug).member_code;
  const arsip = `${slug}-${crypto.createHash('sha256').update(String(lama)).digest('hex').slice(0, 4)}`;
  // Data dulu, baru barisnya: kalau terputus di tengah, nomornya belum lepas dan bisa diulang dengan kode arsip yang sama.
  await ubahBaris(`members?affiliate_slug=eq.${slug}`, { affiliate_slug: arsip });
  await ubahBaris(`payment_checkouts?affiliate_slug=eq.${slug}`, { affiliate_slug: arsip });
  await ubahBaris(`affiliates?member_code=eq.${encodeURIComponent(lama)}&status=in.(rejected,suspended)`, { slug: arsip });
  return slug;
}

export async function readBoardData(ev = KOMPETISI) {
  const all = (await getAll('affiliates?status=in.(approved,pending)&select=slug,name,status&order=slug.asc'))
    .filter(a => kekeluargaanOf(a.slug, KEKELUARGAAN));
  const terisi = {};   // slot terpakai per kode kekeluargaan
  for (const a of all) { const { kode } = kekeluargaanOf(a.slug, KEKELUARGAAN); terisi[kode] = (terisi[kode] || 0) + 1; }
  const agents = all.filter(a => a.status === 'approved');
  if (!agents.length) return { agents: [], members: [], uses: [], buys: [], terisi };
  const slugs = agents.map(a => a.slug);
  const inList = (arr) => `(${arr.map(s => `"${String(s).replace(/"/g, '')}"`).join(',')})`;
  const members = [];
  for (let i = 0; i < slugs.length; i += 100) {
    members.push(...await getAll(`members?affiliate_slug=in.${encodeURIComponent(inList(slugs.slice(i, i + 100)))}&created_at=gte.${ev.startsAt}&created_at=lte.${ev.endsAt}&select=code,affiliate_slug,created_at&order=created_at.asc,code.asc`));
  }
  const codes = members.map(m => m.code);
  const uses = [], buys = [];
  for (let i = 0; i < codes.length; i += 100) {
    uses.push(...await getAll(`ai_cost_log?member_code=in.${encodeURIComponent(inList(codes.slice(i, i + 100)))}&at=gte.${ev.startsAt}&at=lte.${ev.endsAt}&select=member_code,at&order=at.asc,id.asc`));
    // Dicocokkan lewat akun pembeli, jadi pembayaran yang dicatat admin manual ikut terhitung. Yang gratis (Rp0) tidak.
    buys.push(...await getAll(`payment_checkouts?member_code=in.${encodeURIComponent(inList(codes.slice(i, i + 100)))}&plan=in.(${ev.boughtPlans.join(',')})&status=eq.paid&amount=gt.0&paid_at=gte.${ev.startsAt}&paid_at=lte.${ev.endsAt}&select=member_code,paid_at&order=paid_at.asc,id.asc`));
  }
  return { agents, members, uses, buys, terisi };
}
// Papan skor lengkap (dengan slug & tanda lonjakan) untuk server; publicBoard() membuang yang tidak perlu publik.
export async function getBoard() {
  if (cache.value && Date.now() - cache.at < CACHE_MS) return cache.value;
  const data = await readBoardData();
  cache = { at: Date.now(), value: { ...computeBoard(data), terisi: data.terisi, updatedAt: new Date().toISOString() } };
  return cache.value;
}

export const publicBoard = (board, mySlug = null) => {
  const i = mySlug ? board.agents.findIndex(r => r.slug === mySlug) : -1;
  const clean = ({ slug, lonjakan, kode, ...r }) => r;
  // Jumlah pembelian hanya untuk agennya sendiri (me). balik ikut dibuang: tanpa itu pembelian bisa dihitung dari selisih poin.
  const umum = ({ beli, balik, ...r }) => r;
  const mine = i >= 0 ? board.agents[i] : null;
  const ti = mine ? board.teams.findIndex(t => t.kode === mine.kode) : -1;
  return {
    agents: board.agents.slice(0, 50).map(r => ({ ...umum(clean(r)), me: r === mine })),
    teams: board.teams.map((t, n) => ({ ...t, me: n === ti })),
    bonusLeft: board.bonusLeft,
    terisi: board.terisi || {},
    updatedAt: board.updatedAt,
    me: mine ? { ...clean(mine), rank: i + 1, teamRank: ti + 1, gap: i > 0 ? board.agents[i - 1].poin - mine.poin : 0 } : null,
  };
};
