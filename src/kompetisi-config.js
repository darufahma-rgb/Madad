/* Kompetisi agen antar kekeluargaan (halaman /kompetisi, server api/_lib/kompetisi.js).
   Agen = member Program Mitra (api/_lib/affiliates.js) yang kode tautannya kode kekeluargaan + nomor slot: kpj-1, kpj-2, kpj-3.
   Nama event, tanggal, hadiah, dan daftar kekeluargaan cukup diubah di sini; halaman dan server membaca berkas yang sama. */

/* Konsep: liga mengajak teman belajar.
   - Poin dari teman baru: hasil AI pertama (+1), kembali belajar di hari lain (+1), dan membeli Paket Imtihan (+5, sekali per teman).
     Sekadar daftar = 0 poin (email palsu tidak berguna). Produk lain (token, talkhis satuan) tidak berpoin, sama seperti komisi mitra.
     Agen juara tetap wajib punya `minAgentTried` teman yang nyobain, jadi gelar tidak bisa didapat dari pembelian saja.
   - Tiap kekeluargaan punya `teamSlots` slot agen (dijaga server saat mendaftar dan saat disetujui admin), jadi kekeluargaan
     kecil dan besar berangkat sama. Juara umum = jumlah poin agen-agennya; hadiahnya dibagi rata untuk mereka, bukan ke kas.
   - Seri diputuskan oleh siapa yang lebih dulu mencapai skornya.
   Jumlah hadiah harus sama dengan totalPrize (dites di scripts/kompetisi.test.mjs). */
export const KOMPETISI = {
  name: 'Piala Talqeeh',
  tagline: 'Liga belajar antar kekeluargaan Masisir',
  startsAt: '2026-12-21T22:00:00Z',   // 22 Desember 2026, 00.00 Kairo
  endsAt: '2027-01-10T21:59:59Z',     // 10 Januari 2027, 23.59 Kairo
  startLabel: '22 Desember',
  endLabel: '10 Januari',
  resultLabel: '13 Januari',
  totalPrize: 1000000,
  teamPrize: 350000,                  // dibagi rata untuk agen-agen tim juara umum
  agentPrizes: [200000, 150000, 100000],
  bonus: { amount: 10000, slots: 20, target: 10 },   // 20 agen tercepat dengan 10 teman nyobain
  points: { tried: 1, returned: 1, bought: 5 },
  boughtPlans: ['imtihan'],           // plan di payment_checkouts yang memberi poin
  teamSlots: 3,                       // slot agen per kekeluargaan
  teamTop: 3,                         // agen yang poinnya dijumlahkan (sama dengan teamSlots)
  minTeamAgents: 3,                   // kekeluargaan juara minimal punya sekian agen yang berpoin
  minAgentTried: 10,                  // agen juara minimal mengajak sekian teman sampai nyobain
  // Pengaman lonjakan: paling banyak sekian akun daftar per agen per hari (Kairo) yang bisa memberi poin.
  maxSignupsPerDay: 40,
};
/* 16 kekeluargaan peserta. kode = awalan tautan agen (huruf kecil/angka, tanpa strip).
   Jangan ubah kode yang sudah dipakai agen. */
export const KEKELUARGAAN = [
  { kode: 'kpj', nama: 'KPJ', lengkap: 'Keluarga Pelajar Jakarta' },
  { kode: 'ksw', nama: 'KSW', lengkap: 'Kelompok Studi Walisongo' },
  { kode: 'kmm', nama: 'KMM', lengkap: 'Kesepakatan Mahasiswa Minangkabau' },
  { kode: 'kpmjb', nama: 'KPMJB', lengkap: 'Keluarga Paguyuban Masyarakat Jawa Barat' },
  { kode: 'gamajatim', nama: 'Gamajatim', lengkap: 'Keluarga Masyarakat Jawa Timur' },
  { kode: 'kks', nama: 'KKS', lengkap: 'Kerukunan Keluarga Sulawesi' },
  { kode: 'kma', nama: 'KMA', lengkap: 'Keluarga Mahasiswa Aceh' },
  { kode: 'ikmal', nama: 'IKMAL', lengkap: 'Ikatan Keluarga Mahasiswa Lampung' },
  { kode: 'hmmsu', nama: 'HMMSU', lengkap: 'Himpunan Masyarakat dan Mahasiswa Sumatera Utara' },
  { kode: 'kemass', nama: 'Kemass', lengkap: 'Keluarga Masyarakat Sumatera Selatan' },
  { kode: 'ksmr', nama: 'KSMR', lengkap: 'Kelompok Studi Mahasiswa Riau' },
  { kode: 'kmb', nama: 'KMB', lengkap: 'Keluarga Mahasiswa Banten' },
  { kode: 'kmkm', nama: 'KMKM', lengkap: 'Keluarga Mahasiswa Kalimantan Mesir' },
  { kode: 'kmntb', nama: 'KMNTB', lengkap: 'Keluarga Mahasiswa Nusa Tenggara dan Bali' },
  { kode: 'kmj', nama: 'KMJ', lengkap: 'Keluarga Mahasiswa Jambi' },
  { kode: 'fosgama', nama: 'Fosgama', lengkap: 'Forum Studi Keluarga Madura' },
];

// Nomor slot dari kode tautan: "ksw-2" → 2. Kode lain (mis. arsip agen yang sudah diganti) → null.
export const nomorSlot = (slug) => Number(/^[a-z0-9]+-([1-9])$/.exec(String(slug || ''))?.[1]) || null;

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

// Tanggal Kairo (UTC+2) untuk batas harian dan "hari lain".
const cairoDay = (ms) => new Date(ms + 2 * 3600e3).toISOString().slice(0, 10);

// Skor lebih tinggi dulu; kalau seri, yang lebih dulu mencapai skornya.
const byScore = (a, b) => b.poin - a.poin || a._at - b._at;

/* Hitung papan skor dari data mentah (murni, dites di scripts/kompetisi.test.mjs).
   agents: [{ slug, name }] (mitra disetujui), members: [{ code, affiliate_slug, created_at }],
   uses: [{ member_code, at }] = tiap hasil AI yang berhasil, buys: [{ member_code, paid_at }] = Paket Imtihan yang lunas. Semua hanya dihitung selama periode kompetisi. */
export const computeBoard = ({ agents, members, uses, buys }, ev = KOMPETISI, list = KEKELUARGAAN) => {
  const s = Date.parse(ev.startsAt), e = Date.parse(ev.endsAt);
  const inWindow = (t) => Number.isFinite(t) && t >= s && t <= e;
  const usedAt = new Map();
  for (const u of uses || []) {
    const t = Date.parse(u.at);
    if (!inWindow(t)) continue;
    if (!usedAt.has(u.member_code)) usedAt.set(u.member_code, []);
    usedAt.get(u.member_code).push(t);
  }
  const boughtAt = new Map();   // pembelian pertama tiap teman
  for (const b of buys || []) {
    const t = Date.parse(b.paid_at);
    if (inWindow(t)) boughtAt.set(b.member_code, Math.min(t, boughtAt.get(b.member_code) ?? Infinity));
  }
  const rows = new Map();
  for (const a of agents || []) {
    const team = kekeluargaanOf(a.slug, list);
    if (!team) continue;
    rows.set(a.slug, { slug: a.slug, agen: publicName(a.name), kekeluargaan: team.nama, kode: team.kode, daftar: 0, _perDay: {}, _tried: [], _returned: [], _bought: [] });
  }
  const fresh = (members || []).map(m => ({ ...m, t: Date.parse(m.created_at) })).filter(m => inWindow(m.t)).sort((a, b) => a.t - b.t);
  for (const m of fresh) {
    const r = rows.get(m.affiliate_slug);
    if (!r) continue;
    const day = cairoDay(m.t);
    r._perDay[day] = (r._perDay[day] || 0) + 1;
    if (r._perDay[day] > ev.maxSignupsPerDay) continue;   // lonjakan tidak diberi poin, dicek manual
    r.daftar += 1;
    if (boughtAt.has(m.code)) r._bought.push(boughtAt.get(m.code));
    const times = (usedAt.get(m.code) || []).sort((a, b) => a - b);
    if (!times.length) continue;
    r._tried.push(times[0]);
    const again = times.find(t => cairoDay(t) !== cairoDay(times[0]));
    if (again) r._returned.push(again);
  }
  const ranked = [...rows.values()].map(r => ({
    ...r, nyobain: r._tried.length, balik: r._returned.length, beli: r._bought.length,
    poin: r._tried.length * ev.points.tried + r._returned.length * ev.points.returned + r._bought.length * ev.points.bought,
    _at: Math.max(0, ...r._tried, ...r._returned, ...r._bought),
    _bonusAt: [...r._tried].sort((a, b) => a - b)[ev.bonus.target - 1] || null,
    lonjakan: Object.values(r._perDay).some(n => n > ev.maxSignupsPerDay),
  })).sort((a, b) => byScore(a, b) || a.agen.localeCompare(b.agen));
  // Bonus: sekian agen TERCEPAT yang mencapai target.
  const bonus = new Set(ranked.filter(r => r._bonusAt).sort((a, b) => a._bonusAt - b._bonusAt).slice(0, ev.bonus.slots).map(r => r.slug));

  const teams = {};
  for (const r of ranked) {
    const t = teams[r.kode] || (teams[r.kode] = { kode: r.kode, nama: r.kekeluargaan, poin: 0, agen: 0, berpoin: 0, _at: 0 });
    t.agen += 1;
    if (!r.poin) continue;
    t.berpoin += 1;
    if (t.berpoin <= ev.teamTop) { t.poin += r.poin; t._at = Math.max(t._at, r._at); }   // ranked sudah urut skor
  }
  return {
    agents: ranked.map(({ _perDay, _tried, _returned, _bought, _at, _bonusAt, ...r }) => ({ ...r, bonus: bonus.has(r.slug), layak: r.nyobain >= ev.minAgentTried })),
    teams: Object.values(teams).sort((a, b) => byScore(a, b) || a.nama.localeCompare(b.nama))
      .map(({ _at, ...t }) => ({ ...t, layak: t.berpoin >= ev.minTeamAgents })),
    bonusLeft: Math.max(0, ev.bonus.slots - bonus.size),
  };
};
export const phaseAt = (now, ev = KOMPETISI) => {
  const s = Date.parse(ev.startsAt), e = Date.parse(ev.endsAt);
  if (now < s) return { phase: 'soon', target: s };
  if (now <= e) return { phase: 'live', target: e };
  return { phase: 'done', target: e };
};
