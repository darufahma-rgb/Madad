/* Piala Talqeeh, lomba antar kekeluargaan (halaman /kompetisi, server api/_lib/kompetisi.js).
   Peserta = baris di tabel affiliates (api/_lib/affiliates.js) yang kode link-nya kode kekeluargaan + nomor: kpj-1, kpj-2, ...
   Nama event, tanggal, hadiah, dan daftar kekeluargaan cukup diubah di sini; halaman dan server membaca berkas yang sama. */

/* Konsep: lomba mengajak teman belajar, terbuka untuk semua Masisir, dengan dua papan skor yang terpisah.
   - Siapa pun boleh ikut dan langsung dapat link sendiri, tanpa batas jumlah per kekeluargaan dan tanpa persetujuan admin.
   - Poin KEKELUARGAAN (`points`) dari teman baru: hasil AI pertama (+1), kembali belajar di hari lain (+1), dan membeli Paket
     Imtihan (+5, sekali per teman). Sekadar daftar = 0 poin. Poin SEMUA peserta satu kekeluargaan dijumlahkan, jadi mengajak
     orang bergabung ke kekeluargaannya memperkuat timnya. Hadiahnya dibagi ke `teamWinners` penyumbang terbanyak di tim juara.
   - Poin PESERTA = semua poin dari temannya sendiri (sama dengan sumbangannya ke tim) + misi (`misi`): mengajak orang ikut lomba
     (+5, setelah 1 temannya nyobain) dan share ke 5 tempat (+2, sekali sehari, screenshot diperiksa otomatis). Share sengaja kecil
     supaya yang menang yang paling banyak mengajak. Juaranya tetap wajib punya `minAgentTried` teman yang nyobain.
   - Selama lomba, hadiah peserta hanya dari lomba; komisi Program Mitra baru berlaku untuk link lomba sesudah lomba selesai
     (masihLomba di bawah, commissionAmount di affiliates.js).
   - Poin kekeluargaan seri: yang lebih dulu mencapai skornya. Poin peserta seri: yang temannya paling banyak nyobain, lalu yang lebih dulu.
   Jumlah hadiah harus sama dengan totalPrize (dites di scripts/kompetisi.test.mjs). */
import { namaUtama } from './termin.js';

export const KOMPETISI = {
  name: 'Piala Talqeeh',
  tagline: 'Lomba belajar antar kekeluargaan Masisir',
  startsAt: '2026-12-21T22:00:00Z',   // 22 Desember 2026, 00.00 Kairo
  endsAt: '2027-01-01T21:59:59Z',     // 1 Januari 2027, 23.59 Kairo
  startLabel: '22 Desember',
  endLabel: '1 Januari',
  resultLabel: '4 Januari',
  totalPrize: 1000000,
  teamPrize: 350000,                  // dibagi rata untuk teamWinners penyumbang poin terbanyak di tim juara umum
  agentPrizes: [200000, 150000, 100000],
  // Bonus peserta tercepat. slots dibagi rata ke tiap babak; tiap babak menghitung teman dari nol dan satu orang menang sekali,
  // supaya yang baru ikut di tengah lomba masih punya kesempatan.
  bonus: { amount: 10000, slots: 20, target: 5, babak: [
    { mulai: '2026-12-21T22:00:00Z', label: '22 Desember' },
    { mulai: '2026-12-26T22:00:00Z', label: '27 Desember' },    // 27 Desember 2026, 00.00 Kairo
  ] },
  /* Hadiah token (di luar totalPrize), masuk otomatis sekali per peserta: setelah `teman` temannya nyobain, dan sekali lagi
     untuk peserta di kekeluargaan juara yang juga mencapai itu, sejak juaraAt (sesudah pengecekan panitia).
     5.000 token = biaya AI paling besar sekitar Rp4.700 pada tarif 175%. */
  token: { teman: 3, jumlah: 5000, juaraAt: '2027-01-04T22:00:00Z' },
  points: { tried: 1, returned: 1, bought: 5 },      // poin kekeluargaan, per teman
  misi: { share: 2, tempat: 5, jedaHari: 3, ajak: 5 },   // poin peserta; grup yang sama paling cepat dipakai lagi setelah jedaHari
  boughtPlans: ['imtihan'],           // plan di payment_checkouts yang memberi poin
  teamWinners: 3,                     // penyumbang poin terbanyak di tim juara yang berbagi teamPrize
  minTeamAgents: 3,                   // kekeluargaan juara minimal punya sekian peserta yang berpoin
  minAgentTried: 10,                  // peserta juara minimal mengajak sekian teman sampai nyobain
  // Pengaman lonjakan: paling banyak sekian akun daftar per peserta per hari (Kairo) yang bisa memberi poin.
  maxSignupsPerDay: 40,
};
/* Semua cara dapat poin sebagai misi, dipakai halaman lomba dan posternya. tim = poinnya juga masuk ke kekeluargaan.
   jumlah = nama kolom di baris peserta (computeBoard) yang menghitung berapa kali misinya selesai. */
export const daftarMisi = (ev = KOMPETISI) => [
  { id: 'nyobain', poin: ev.points.tried, per: 'teman', jumlah: 'nyobain', tim: true, judul: 'Ajak teman nyobain', cara: 'Kirim linkmu. Poin masuk setelah dia dapat hasil pertamanya dari AI Talqeeh, gratis.' },
  { id: 'balik', poin: ev.points.returned, per: 'teman', jumlah: 'balik', tim: true, judul: 'Ajak dia balik belajar', cara: 'Dia memakai AI Talqeeh lagi di hari yang lain.' },
  { id: 'beli', poin: ev.points.bought, per: 'teman', jumlah: 'beli', tim: true, judul: `Temanmu beli ${namaUtama()}`, cara: 'Dihitung sekali per teman, setelah pembayarannya lunas.' },
  { id: 'share', poin: ev.misi.share, per: 'hari', jumlah: 'share', tim: false, judul: `Share linkmu ke ${ev.misi.tempat} tempat`, cara: 'Boleh grup, status, story, atau chat. Unggah screenshot hari itu di halaman ini.' },
  { id: 'ajak', poin: ev.misi.ajak, per: 'orang', jumlah: 'ajak', tim: false, judul: 'Ajak orang ikut lomba', cara: 'Poin masuk setelah dia daftar dari link ajakanmu dan 1 temannya nyobain.' },
];
/* 16 kekeluargaan peserta. kode = awalan link peserta (huruf kecil/angka, tanpa strip).
   Jangan ubah kode yang sudah dipakai peserta. daerah = cakupan daerah asal warganya. */
export const KEKELUARGAAN = [
  { kode: 'kpj', daerah: 'Jakarta', nama: 'KPJ', lengkap: 'Keluarga Pelajar Jakarta' },
  { kode: 'ksw', daerah: 'Jawa Tengah dan Yogyakarta', nama: 'KSW', lengkap: 'Kelompok Studi Walisongo' },
  { kode: 'kmm', daerah: 'Sumatera Barat', nama: 'KMM', lengkap: 'Kesepakatan Mahasiswa Minangkabau' },
  { kode: 'kpmjb', daerah: 'Jawa Barat', nama: 'KPMJB', lengkap: 'Keluarga Paguyuban Masyarakat Jawa Barat' },
  { kode: 'gamajatim', daerah: 'Jawa Timur', nama: 'Gamajatim', lengkap: 'Keluarga Masyarakat Jawa Timur' },
  { kode: 'kks', daerah: 'Sulawesi', nama: 'KKS', lengkap: 'Kerukunan Keluarga Sulawesi' },
  { kode: 'kma', daerah: 'Aceh', nama: 'KMA', lengkap: 'Keluarga Mahasiswa Aceh' },
  { kode: 'ikmal', daerah: 'Lampung', nama: 'IKMAL', lengkap: 'Ikatan Keluarga Mahasiswa Lampung' },
  { kode: 'hmmsu', daerah: 'Sumatera Utara', nama: 'HMMSU', lengkap: 'Himpunan Mahasiswa dan Masyarakat Sumatera Utara' },
  { kode: 'kemass', daerah: 'Sumatera Selatan, Bengkulu, dan Bangka Belitung', nama: 'Kemass', lengkap: 'Keluarga Masyarakat Sumatera Selatan' },
  { kode: 'ksmr', daerah: 'Riau dan Kepulauan Riau', nama: 'KSMR', lengkap: 'Kelompok Studi Mahasiswa Riau' },
  { kode: 'kmb', daerah: 'Banten', nama: 'KMB', lengkap: 'Keluarga Mahasiswa Banten' },
  { kode: 'kmkm', daerah: 'Kalimantan', nama: 'KMKM', lengkap: 'Keluarga Mahasiswa Kalimantan Mesir' },
  { kode: 'kmntb', daerah: 'Nusa Tenggara dan Bali', nama: 'KMNTB', lengkap: 'Keluarga Mahasiswa Nusa Tenggara dan Bali' },
  { kode: 'kmj', daerah: 'Jambi', nama: 'KMJ', lengkap: 'Keluarga Mahasiswa Jambi' },
  { kode: 'fosgama', daerah: 'Madura', nama: 'Fosgama', lengkap: 'Forum Studi Keluarga Madura' },
];

// Nomor peserta dari kode link: "ksw-12" → 12. Kode lain → null (paling banyak 3 angka, supaya kode mitra "kmm-2026" tidak ikut).
export const nomorPeserta = (slug) => Number(/^[a-z0-9]+-([1-9]\d{0,2})$/.exec(String(slug || ''))?.[1]) || null;

const KODE_RE = /^[a-z0-9]{2,10}$/;
export const kekeluargaanOf = (slug, list = KEKELUARGAAN) => {
  const kode = String(slug || '').split('-')[0];
  return KODE_RE.test(kode) ? list.find(k => k.kode === kode) || null : null;
};

// Kode link ini milik peserta lomba (kode kekeluargaan + nomor), bukan mitra biasa.
export const pesertaPiala = (slug) => !!(kekeluargaanOf(slug) && nomorPeserta(slug));

// "Ahmad Fauzi Rahman" → "Ahmad F." (nama di papan skor publik dipendekkan).
export const publicName = (name) => {
  const parts = String(name || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!parts.length) return 'Peserta';
  return parts.length === 1 ? parts[0].slice(0, 20) : `${parts[0].slice(0, 20)} ${parts[1][0].toUpperCase()}.`;
};

// Tanggal Kairo (UTC+2) untuk batas harian dan "hari lain".
export const cairoDay = (ms) => new Date(ms + 2 * 3600e3).toISOString().slice(0, 10);

// Skor lebih tinggi dulu; kalau seri, yang lebih dulu mencapai skornya.
const byScore = (a, b) => b.poin - a.poin || a._at - b._at;
const byAgent = (a, b) => b.poin - a.poin || b.nyobain - a.nyobain || a._at - b._at || a.agen.localeCompare(b.agen);

/* Hitung papan skor dari data mentah (murni, dites di scripts/kompetisi.test.mjs).
   agents: [{ slug, name, member_code, invited_by }] (peserta aktif), members: [{ code, affiliate_slug, created_at }],
   uses: [{ member_code, at }] = tiap hasil AI yang berhasil, buys: [{ member_code, paid_at }] = Paket Imtihan yang lunas,
   misi: [{ member_code, day, submitted_at }] = misi share yang disetujui. Semua hanya dihitung selama periode kompetisi.
   Hasil per peserta: `poin` = poin peserta (poinTim + misi), `poinTim` = yang disumbangkan ke kekeluargaan, `urutTim` = peringkat sumbangannya di tim. */
export const computeBoard = ({ agents, members, uses, buys, misi }, ev = KOMPETISI, list = KEKELUARGAAN) => {
  const s = Date.parse(ev.startsAt), e = Date.parse(ev.endsAt);
  const babak = (ev.bonus.babak || [{ mulai: ev.startsAt }]).map(b => Date.parse(b.mulai));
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
  // Misi share: sekali per hari Kairo. Misi ajak: dihitung sejak teman pertama orang yang diajak nyobain.
  const hariAwal = cairoDay(s), hariAkhir = cairoDay(e);
  const shareOf = new Map();   // member_code → Map(hari → waktu kirim)
  for (const m of misi || []) {
    if (!(m.day >= hariAwal && m.day <= hariAkhir)) continue;
    if (!shareOf.has(m.member_code)) shareOf.set(m.member_code, new Map());
    shareOf.get(m.member_code).set(m.day, Date.parse(m.submitted_at) || Date.parse(m.day));
  }
  const ajakOf = new Map();    // member_code pengajak → [waktu]
  for (const a of agents || []) {
    const tried = rows.get(a.slug)?._tried;
    if (!a.invited_by || a.invited_by === a.member_code || !tried?.length) continue;
    ajakOf.set(a.invited_by, [...(ajakOf.get(a.invited_by) || []), Math.min(...tried)]);
  }
  const kodeOf = new Map((agents || []).map(a => [a.slug, a.member_code]));
  const ranked = [...rows.values()].map(r => {
    const share = [...(shareOf.get(kodeOf.get(r.slug))?.values() || [])], ajak = ajakOf.get(kodeOf.get(r.slug)) || [];
    const poinTim = r._tried.length * ev.points.tried + r._returned.length * ev.points.returned + r._bought.length * ev.points.bought;
    const perBabakTried = babak.map((b, n) => r._tried.filter(t => t >= b && t < (babak[n + 1] ?? Infinity)).sort((x, y) => x - y));
    const timAt = Math.max(0, ...r._tried, ...r._returned, ...r._bought);
    return {
      ...r, nyobain: r._tried.length, balik: r._returned.length, beli: r._bought.length, share: share.length, ajak: ajak.length,
      poin: poinTim + share.length * ev.misi.share + ajak.length * ev.misi.ajak,
      poinTim,
      _at: Math.max(timAt, ...share, ...ajak),
      _timAt: timAt,
      bonusTeman: perBabakTried.map(t => t.length),
      _bonusAt: perBabakTried.map(t => t[ev.bonus.target - 1] || null),
      lonjakan: Object.values(r._perDay).some(n => n > ev.maxSignupsPerDay),
    };
  }).sort(byAgent);
  // Bonus: di tiap babak, sekian peserta TERCEPAT yang mencapai target dengan teman yang nyobain di babak itu.
  const bonus = new Set(), bonusLeft = [], perBabak = Math.floor(ev.bonus.slots / babak.length);
  babak.forEach((_, n) => {
    const menang = ranked.filter(r => r._bonusAt[n] && !bonus.has(r.slug)).sort((a, b) => a._bonusAt[n] - b._bonusAt[n]).slice(0, perBabak);
    menang.forEach(r => bonus.add(r.slug));
    bonusLeft.push(perBabak - menang.length);
  });

  const teams = {};
  for (const r of [...ranked].sort((a, b) => b.poinTim - a.poinTim || a._timAt - b._timAt)) {
    const t = teams[r.kode] || (teams[r.kode] = { kode: r.kode, nama: r.kekeluargaan, poin: 0, agen: 0, berpoin: 0, _at: 0 });
    t.agen += 1;
    if (!r.poinTim) continue;
    t.berpoin += 1;
    r.urutTim = t.berpoin;   // sudah urut sumbangan poin
    t.poin += r.poinTim; t._at = Math.max(t._at, r._timAt);
  }
  return {
    agents: ranked.map(({ _perDay, _tried, _returned, _bought, _at, _timAt, _bonusAt, ...r }) => ({ ...r, bonus: bonus.has(r.slug), layak: r.nyobain >= ev.minAgentTried })),
    teams: Object.values(teams).sort((a, b) => byScore(a, b) || a.nama.localeCompare(b.nama))
      .map(({ _at, ...t }) => ({ ...t, layak: t.berpoin >= ev.minTeamAgents })),
    bonusLeft,   // sisa tempat bonus per babak
  };
};

/* Isi gambar klasemen yang dibagikan (murni, dites): 5 tim teratas menurut poin, atau menurut jumlah peserta selama belum
   ada poin. teams = keluaran computeBoard (sudah urut poin). null kalau belum ada tim yang ikut. */
export const susunKlasemen = (teams, ev = KOMPETISI) => {
  const ikut = (teams || []).filter(t => t.agen > 0);
  if (!ikut.length) return null;
  const adaPoin = ikut.some(t => t.poin > 0);
  const urut = adaPoin ? ikut : [...ikut].sort((a, b) => b.agen - a.agen || a.nama.localeCompare(b.nama));
  const baris = urut.slice(0, 5).map(t => ({ kode: t.kode, nama: t.nama, nilai: adaPoin ? t.poin : t.agen, ket: adaPoin ? `${t.agen} peserta` : 'Sudah siap bertanding' }));
  const [a, b] = baris, selisih = b ? a.nilai - b.nilai : 0;
  const kalimat = !adaPoin ? `Poin mulai dihitung ${ev.startLabel}. Timmu sudah daftar?`
    : !b || !b.nilai ? `${a.nama} memimpin sendirian. Siapa berani nyusul?`
    : selisih ? `${a.nama} unggul ${selisih} poin dari ${b.nama}. Kejar!` : `${a.nama} dan ${b.nama} sama kuat, ${a.nilai} poin!`;
  return { baris, satuan: adaPoin ? 'poin' : 'peserta', kalimat };
};
/* Isi papan skor di halaman lomba (murni, dites). Tiap baris tahu berapa lagi untuk menyalip yang di atasnya: selisih + 1, karena
   poin yang sama dimenangkan yang lebih dulu. persen = jarak tempuh dibanding pemimpin. Baris masuk harus sudah terurut. */
export const kejaran = (baris) => baris.map((r, i) => {
  const atas = baris[i - 1], puncak = baris[0]?.nilai || 0;
  return { ...r, pos: i + 1, persen: puncak ? Math.round(r.nilai / puncak * 100) : 0, kejar: atas ? { nama: atas.nama, kurang: atas.nilai - r.nilai + 1 } : null };
});
// Sebelum ada poin, tim diurutkan menurut jumlah peserta. kosong = kekeluargaan yang belum punya satu pun peserta.
export const susunPapan = (teams, list = KEKELUARGAAN) => {
  const ikut = (teams || []).filter(t => t.agen > 0);
  const adaPoin = ikut.some(t => t.poin > 0);
  const urut = adaPoin ? ikut : [...ikut].sort((a, b) => b.agen - a.agen || a.nama.localeCompare(b.nama));
  return {
    adaPoin, satuan: adaPoin ? 'poin' : 'peserta',
    baris: kejaran(urut.map(t => ({ ...t, nilai: adaPoin ? t.poin : t.agen }))),
    kosong: list.filter(k => !ikut.some(t => t.kode === k.kode)),
  };
};
// Babak bonus yang sedang berjalan (0 = pertama; sebelum lomba juga 0).
export const babakAt = (now, ev = KOMPETISI) => Math.max(0, ev.bonus.babak.filter(b => now >= Date.parse(b.mulai)).length - 1);

export const phaseAt = (now, ev = KOMPETISI) => {
  const s = Date.parse(ev.startsAt), e = Date.parse(ev.endsAt);
  if (now < s) return { phase: 'soon', target: s };
  if (now <= e) return { phase: 'live', target: e };
  return { phase: 'done', target: e };
};

// Link peserta yang lombanya belum selesai. Sesudah selesai, link yang sama jadi link Program Mitra biasa: dapat komisi.
export const masihLomba = (slug, now = Date.now(), ev = KOMPETISI) => pesertaPiala(slug) && phaseAt(now, ev).phase !== 'done';
