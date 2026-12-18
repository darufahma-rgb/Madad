/* Kompetisi agen antar kekeluargaan (halaman /kompetisi, server api/_lib/kompetisi.js).
   Agen = member Program Mitra (api/_lib/affiliates.js) yang kode tautannya diawali kode kekeluargaan, mis. kpj-ahmad.
   Nama event, tanggal, hadiah, dan daftar kekeluargaan cukup diubah di sini; halaman dan server membaca berkas yang sama. */

export const KOMPETISI = {
  name: 'Dauri Talqeeh',
  tagline: 'Liga agen antar kekeluargaan Masisir',
  startsAt: '2026-12-21T22:00:00Z',   // 22 Desember 2026, 00.00 Kairo
  endsAt: '2027-01-10T21:59:59Z',     // 10 Januari 2027, 23.59 Kairo
  startLabel: '22 Desember',
  endLabel: '10 Januari',
  resultLabel: '13 Januari',
  totalPrize: 1000000,
  prizes: [400000, 250000, 150000],
  bonus: { amount: 10000, slots: 20, target: 10 },   // target = jumlah teman yang sudah nyobain
  points: { signup: 1, tryout: 3, purchase: 5 },
  // Pengaman lonjakan: paling banyak sekian akun daftar per agen per hari (Kairo) yang diberi poin.
  maxSignupsPerDay: 40,
};

/* 16 kekeluargaan peserta. kode = awalan tautan agen (huruf kecil/angka, tanpa strip).
   Baru 15 dan masih perlu dikonfirmasi panitia; lengkapi sebelum kompetisi dibuka. Jangan ubah kode yang sudah dipakai agen. */
export const KEKELUARGAAN = [
  { kode: 'kpj', nama: 'KPJ' },
  { kode: 'ksw', nama: 'KSW' },
  { kode: 'kmm', nama: 'KMM' },
  { kode: 'kpmjb', nama: 'KPMJB' },
  { kode: 'gamajatim', nama: 'Gamajatim' },
  { kode: 'kks', nama: 'KKS' },
  { kode: 'kma', nama: 'KMA' },
  { kode: 'ikmal', nama: 'IKMAL' },
  { kode: 'hmmsu', nama: 'HMMSU' },
  { kode: 'kemass', nama: 'Kemass' },
  { kode: 'ksmr', nama: 'KSMR' },
  { kode: 'kmb', nama: 'KMB' },
  { kode: 'kmkm', nama: 'KMKM' },
  { kode: 'kmntb', nama: 'KMNTB' },
  { kode: 'kmj', nama: 'KMJ' },
];

const KODE_RE = /^[a-z0-9]{2,10}$/;
export const kekeluargaanOf = (slug, list = KEKELUARGAAN) => {
  const kode = String(slug || '').split('-')[0];
  return KODE_RE.test(kode) ? list.find(k => k.kode === kode) || null : null;
};

// "Ahmad Fauzi Rahman" → "Ahmad F." (nama di papan skor publik dipendekkan).
export const publicName = (name) => {
  const parts = String(name || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!parts.length) return 'Agen';
  return parts.length === 1 ? parts[0].slice(0, 20) : `${parts[0].slice(0, 20)} ${parts[1][0].toUpperCase()}.`;
};

export const poinOf = (r, p = KOMPETISI.points) =>
  (r.daftar || 0) * p.signup + (r.nyobain || 0) * p.tryout + (r.beli || 0) * p.purchase;

// Tanggal Kairo (UTC+2) untuk batas harian.
const cairoDay = (iso) => new Date(Date.parse(iso) + 2 * 3600e3).toISOString().slice(0, 10);

/* Hitung papan skor dari data mentah (murni, dites di scripts/kompetisi.test.mjs).
   agents: [{ slug, name }] (mitra disetujui), members: [{ code, affiliate_slug, created_at }],
   triedCodes: Set kode member yang punya hasil AI, purchases: [{ affiliate_slug, paid_at }]. */
export const computeBoard = ({ agents, members, triedCodes, purchases }, ev = KOMPETISI, list = KEKELUARGAAN) => {
  const s = Date.parse(ev.startsAt), e = Date.parse(ev.endsAt);
  const inWindow = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) && t >= s && t <= e; };
  const rows = new Map();
  for (const a of agents || []) {
    const team = kekeluargaanOf(a.slug, list);
    if (!team) continue;
    rows.set(a.slug, { slug: a.slug, agen: publicName(a.name), kekeluargaan: team.nama, kode: team.kode, daftar: 0, nyobain: 0, beli: 0, _perDay: {} });
  }
  for (const m of members || []) {
    const r = rows.get(m.affiliate_slug);
    if (!r || !inWindow(m.created_at)) continue;
    const day = cairoDay(m.created_at);
    r._perDay[day] = (r._perDay[day] || 0) + 1;
    if (r._perDay[day] > ev.maxSignupsPerDay) continue;   // lonjakan tidak diberi poin, dicek manual
    r.daftar += 1;
    if (triedCodes && triedCodes.has(m.code)) r.nyobain += 1;
  }
  for (const p of purchases || []) {
    const r = rows.get(p.affiliate_slug);
    if (r && inWindow(p.paid_at)) r.beli += 1;
  }
  const out = [...rows.values()].map(({ _perDay, ...r }) => ({
    ...r, poin: poinOf(r, ev.points), bonus: r.nyobain >= ev.bonus.target,
    lonjakan: Object.values(_perDay).some(n => n > ev.maxSignupsPerDay),
  }));
  out.sort((a, b) => b.poin - a.poin || b.nyobain - a.nyobain || a.agen.localeCompare(b.agen));
  const teams = {};
  for (const r of out) {
    const t = teams[r.kode] || (teams[r.kode] = { kode: r.kode, nama: r.kekeluargaan, poin: 0, agen: 0 });
    t.poin += r.poin; t.agen += 1;
  }
  return { agents: out, teams: Object.values(teams).sort((a, b) => b.poin - a.poin) };
};

export const phaseAt = (now, ev = KOMPETISI) => {
  const s = Date.parse(ev.startsAt), e = Date.parse(ev.endsAt);
  if (now < s) return { phase: 'soon', target: s };
  if (now <= e) return { phase: 'live', target: e };
  return { phase: 'done', target: e };
};
