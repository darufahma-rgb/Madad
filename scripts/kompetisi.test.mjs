// Piala Talqeeh (/kompetisi): hitungan papan skor murni di src/kompetisi-config.js dan bentuk publiknya.
import './jam-lama.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { computeBoard, susunKlasemen, susunPapan, kekeluargaanOf, nomorPeserta, pesertaPiala, masihLomba, publicName, phaseAt, daftarMisi, KOMPETISI, KEKELUARGAAN } from '../src/kompetisi-config.js';
import { susunMateri, timBerposter } from '../src/kompetisi-caption.js';
import { publicBoard, kodePeserta, readBoardData, cekKiriman, nilaiBacaan, tandaiUlang, kirimMisi, pengajakOf, catatPengajak, penerimaToken, bagiToken } from '../api/_lib/kompetisi.js';
import { commissionAmount, affiliateDiscount, AFFILIATE_DEFAULTS } from '../api/_lib/affiliates.js';

const EV = { ...KOMPETISI, startsAt: '2026-12-21T22:00:00Z', endsAt: '2027-01-10T21:59:59Z', maxSignupsPerDay: 3 };
const LIST = [{ kode: 'kpj', nama: 'KPJ' }, { kode: 'kmm', nama: 'KMM' }];
const akun = (code, slug, at = '2026-12-22T08:00:00Z') => ({ code, affiliate_slug: slug, created_at: at });
const pakai = (member_code, at) => ({ member_code, at });

test('hadiah: jumlahnya sama dengan total yang diumumkan', () => {
  const { teamPrize, agentPrizes, bonus, totalPrize } = KOMPETISI;
  assert.equal(teamPrize + agentPrizes.reduce((a, b) => a + b, 0) + bonus.amount * bonus.slots, totalPrize);
});

test('hadiah juara umum: bagian tiap penyumbang teratas di atas Rp100.000', () => {
  assert.ok(KOMPETISI.teamPrize / KOMPETISI.teamWinners > 100000);
  assert.ok(KOMPETISI.teamWinners <= KOMPETISI.minTeamAgents);   // tim juara selalu punya cukup penerima
});

test('komisi: selama lomba peserta nol, sesudah lomba sama dengan mitra lain', () => {
  const akhir = Date.parse(KOMPETISI.endsAt);
  const saat = (now) => [{ slug: 'kpj-12' }, { slug: 'ahmad-1' }, { slug: 'kpj-12', commission_amount: 5000 }].map(a => commissionAmount(a, AFFILIATE_DEFAULTS, now));
  assert.deepEqual(saat(akhir), [0, 20000, 5000]);
  assert.deepEqual(saat(akhir + 1000), [20000, 20000, 5000]);
  assert.deepEqual([masihLomba('kpj-12', akhir), masihLomba('kpj-12', akhir + 1000), masihLomba('ahmad', akhir)], [true, false, false]);
});

test('komisi: peserta lomba nol, mitra biasa tetap, potongan pembelinya sama', () => {
  const komisi = (a) => commissionAmount(a, AFFILIATE_DEFAULTS, Date.parse(KOMPETISI.startsAt));
  assert.deepEqual([komisi({ slug: 'kpj-12' }), komisi({ slug: 'ahmad-1' }), komisi({ slug: 'kmm-2026' }), komisi({ slug: 'kpj-12', commission_amount: 5000 })], [0, 20000, 20000, 5000]);
  assert.equal(affiliateDiscount({ slug: 'kpj-12' }, AFFILIATE_DEFAULTS), 54000);
});

// Meniru tabel affiliates di Supabase: menyaring menurut awalan kode dan status yang diminta.
const denganTabel = async (rows, fn, ubah = []) => {
  const asli = globalThis.fetch, env = { ...process.env };
  process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
  globalThis.fetch = async (u, o) => {
    if (o?.method === 'PATCH') { ubah.push([decodeURIComponent(u.split('/rest/v1/')[1]), JSON.parse(o.body)]); return { ok: true, status: 204 }; }
    const q = new URL(u).searchParams, sl = q.get('slug') || 'like.*', st = q.get('status');
    return { ok: true, status: 200, json: async () => (u.includes('/affiliates?') ? rows.filter(r => (sl.startsWith('eq.') ? r.slug === sl.slice(3) : r.slug.startsWith(sl.slice(5, -1))) && (!st || st.includes(r.status))) : []) };
  };
  try { return await fn(); } finally { globalThis.fetch = asli; process.env = env; }
};
const mitra = (slug, status = 'approved') => ({ slug, status, name: slug, member_code: slug.toUpperCase() });
const KPJ = KEKELUARGAAN.find(k => k.kode === 'kpj');

test('kode peserta: nomor berikutnya tanpa batas, nomor lama tidak dipakai ulang, mendaftar ulang tetap kodenya', async () => {
  const ubah = [], ambil = (rows, siapa = 'BARU') => denganTabel(rows, () => kodePeserta(KPJ, siapa), ubah);
  assert.equal(await ambil([]), 'kpj-1');
  assert.equal(await ambil([mitra('kpj-1'), mitra('kpj-3', 'suspended'), mitra('kpj-ahmad')]), 'kpj-4');
  assert.equal(await ambil(Array.from({ length: 120 }, (_, i) => mitra(`kpj-${i + 1}`))), 'kpj-121');
  assert.equal(await ambil([mitra('kpj-1'), mitra('kpj-2', 'pending')], 'KPJ-2'), 'kpj-2');
  assert.deepEqual(ubah, []);
  assert.deepEqual(['ksw-2', 'ksw-120', 'ksw-0', 'ksw-2-3f9a', 'kmm-2026', 'ahmad'].map(nomorPeserta), [2, 120, null, null, null, null]);
  assert.deepEqual(['ksw-120', 'ahmad-1', 'ksw-ahmad'].map(pesertaPiala), [true, false, false]);
});

test('papan skor: hanya peserta aktif dengan kode kekeluargaan', async () => {
  const d = await denganTabel([mitra('kpj-a'), mitra('kpj-b', 'pending'), mitra('ksw-c', 'suspended'), mitra('ahmad')], () => readBoardData());
  assert.deepEqual(d.agents.map(a => a.slug), ['kpj-a']);
});

test('kekeluargaan: kode unik, dan tautan terpanjang muat di batas 24 huruf', () => {
  assert.equal(new Set(KEKELUARGAAN.map(k => k.kode)).size, KEKELUARGAAN.length);
  for (const k of KEKELUARGAAN) {
    assert.equal(kekeluargaanOf(`${k.kode}-ahmad`)?.nama, k.nama);
    assert.ok(`${k.kode}-${'a'.repeat(13)}`.length <= 24);
  }
  assert.equal(kekeluargaanOf('ahmad', LIST), null);
});

test('nama publik dipendekkan', () => {
  assert.equal(publicName('Ahmad Fauzi Rahman'), 'Ahmad F.');
  assert.equal(publicName('Lulu'), 'Lulu');
  assert.equal(publicName(''), 'Peserta');
});

test('poin: nyobain 1, balik di hari lain +1; sekadar daftar 0; hanya akun baru dan pemakaian dalam periode', () => {
  const board = computeBoard({
    agents: [{ slug: 'kpj-ahmad', name: 'Ahmad Fauzi' }, { slug: 'kmm-lulu', name: 'Lulu' }, { slug: 'budi', name: 'Budi' }],
    members: [akun('A1', 'kpj-ahmad'), akun('A2', 'kpj-ahmad'), akun('LAMA', 'kpj-ahmad', '2026-12-01T10:00:00Z'), akun('L1', 'kmm-lulu'), akun('L2', 'kmm-lulu'), akun('B1', 'budi')],
    uses: [
      pakai('A1', '2026-12-22T09:00:00Z'), pakai('A1', '2026-12-22T10:00:00Z'),   // hari yang sama: tetap 1
      pakai('LAMA', '2026-12-23T09:00:00Z'), pakai('B1', '2026-12-23T09:00:00Z'),
      pakai('L1', '2026-12-22T09:00:00Z'), pakai('L1', '2026-12-25T09:00:00Z'),   // balik di hari lain: 2
      pakai('L2', '2027-01-11T09:00:00Z'),                                        // setelah ditutup: 0
    ],
  }, EV, LIST);
  assert.deepEqual(board.agents.map(r => [r.agen, r.daftar, r.nyobain, r.balik, r.poinTim, r.poin]), [['Lulu', 2, 1, 1, 2, 2], ['Ahmad F.', 2, 1, 0, 1, 1]]);
});

test('poin: teman membeli Paket Imtihan +5, sekali per teman, hanya akun baru dan pembayaran dalam periode', () => {
  const lunas = (member_code, paid_at) => ({ member_code, paid_at });
  const [r, b] = computeBoard({
    agents: [{ slug: 'kpj-1', name: 'Ahmad' }, { slug: 'kmm-1', name: 'Budi' }],
    members: [akun('A1', 'kpj-1'), akun('A2', 'kpj-1'), akun('LAMA', 'kpj-1', '2026-12-01T10:00:00Z'), akun('B1', 'kmm-1')],
    uses: [pakai('A1', '2026-12-22T09:00:00Z')],
    buys: [lunas('A1', '2026-12-23T09:00:00Z'), lunas('A1', '2026-12-24T09:00:00Z'),   // dua kali beli: tetap sekali
      lunas('A2', '2026-12-23T09:00:00Z'),                                              // beli tanpa memakai AI: 5
      lunas('LAMA', '2026-12-23T09:00:00Z'), lunas('B1', '2027-01-11T09:00:00Z')],
  }, EV, LIST).agents;
  assert.deepEqual([r.agen, r.nyobain, r.beli, r.poinTim, r.layak], ['Ahmad', 1, 2, 11, false]);
  assert.deepEqual([b.beli, b.poinTim], [0, 0]);
});

test('data pembelian: hanya Paket Imtihan lunas berbayar milik akun yang diajak', async () => {
  const asli = globalThis.fetch, env = { ...process.env }, url = [];
  process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
  globalThis.fetch = async (u) => {
    url.push(decodeURIComponent(u));
    const rows = u.includes('/affiliates?') ? [mitra('kpj-1')] : u.includes('/members?') ? [akun('A1', 'kpj-1')] : u.includes('/payment_checkouts?') ? [{ member_code: 'A1', paid_at: '2026-12-23T09:00:00Z' }] : [];
    return { ok: true, status: 200, json: async () => rows };
  };
  try {
    assert.equal(computeBoard(await readBoardData()).agents[0].poinTim, 5);
    const q = url.find(u => u.includes('/payment_checkouts?'));
    for (const syarat of ['member_code=in.("A1")', 'plan=in.(imtihan)', 'status=eq.paid', 'amount=gt.0']) assert.ok(q.includes(syarat), syarat);
  } finally { globalThis.fetch = asli; process.env = env; }
});

test('"hari lain" memakai tanggal Kairo, bukan UTC', () => {
  const hitung = (a, b) => computeBoard({ agents: [{ slug: 'kpj-a', name: 'A' }], members: [akun('M', 'kpj-a')], uses: [pakai('M', a), pakai('M', b)] }, EV, LIST).agents[0].balik;
  assert.equal(hitung('2026-12-22T21:30:00Z', '2026-12-22T22:30:00Z'), 1);   // 23.30 lalu 00.30 Kairo
  assert.equal(hitung('2026-12-22T22:30:00Z', '2026-12-23T01:00:00Z'), 0);   // 00.30 lalu 03.00 Kairo
});

test('juara umum: poin semua peserta dijumlahkan, dan urutan penyumbangnya tercatat', () => {
  const ev = { ...EV, minTeamAgents: 2, maxSignupsPerDay: 40 };
  const agents = [], members = [], uses = [];
  const agen = (slug, n) => { agents.push({ slug, name: slug }); for (let i = 0; i < n; i++) { members.push(akun(`${slug}${i}`, slug)); uses.push(pakai(`${slug}${i}`, '2026-12-22T09:00:00Z')); } };
  ['kpj-a', 'kpj-b', 'kpj-c', 'kpj-d'].forEach(s => agen(s, 2));
  agen('kmm-a', 3); agen('kmm-b', 2); agen('kmm-c', 0);
  const { teams, agents: urut } = computeBoard({ agents, members, uses }, ev, LIST);
  assert.deepEqual(teams.map(t => [t.nama, t.poin, t.agen, t.berpoin, t.layak]), [['KPJ', 8, 4, 4, true], ['KMM', 5, 3, 2, true]]);
  assert.deepEqual(['kmm-a', 'kmm-b', 'kmm-c'].map(s => urut.find(r => r.slug === s).urutTim), [1, 2, undefined]);
});

test('seri kekeluargaan: yang lebih dulu mencapai skornya di atas', () => {
  const board = computeBoard({
    agents: [{ slug: 'kpj-a', name: 'Aa' }, { slug: 'kmm-z', name: 'Zz' }],
    members: [akun('A', 'kpj-a'), akun('Z', 'kmm-z')],
    uses: [pakai('A', '2026-12-24T09:00:00Z'), pakai('Z', '2026-12-23T09:00:00Z')],
  }, EV, LIST);
  assert.deepEqual(board.teams.map(t => t.nama), ['KMM', 'KPJ']);
});

test('bonus: hanya agen tercepat yang mencapai target, sesuai jumlah slot', () => {
  const ev = { ...EV, bonus: { amount: 1, slots: 1, target: 2 } };
  const board = computeBoard({
    agents: [{ slug: 'kpj-a', name: 'A' }, { slug: 'kmm-b', name: 'B' }],
    members: [akun('A1', 'kpj-a'), akun('A2', 'kpj-a'), akun('A3', 'kpj-a'), akun('B1', 'kmm-b'), akun('B2', 'kmm-b')],
    uses: [pakai('A1', '2026-12-22T09:00:00Z'), pakai('A2', '2026-12-26T09:00:00Z'), pakai('A3', '2026-12-26T10:00:00Z'), pakai('B1', '2026-12-23T09:00:00Z'), pakai('B2', '2026-12-24T09:00:00Z')],
  }, ev, LIST);
  assert.deepEqual(board.agents.map(r => [r.agen, r.poinTim, r.bonus]), [['A', 3, false], ['B', 2, true]]);
  assert.deepEqual(board.bonusLeft, [0]);
});

test('bonus per babak: hitungan mulai dari nol, pemenang babak pertama tidak menang lagi', () => {
  const ev = { ...EV, maxSignupsPerDay: 40, bonus: { amount: 1, slots: 2, target: 2, babak: [{ mulai: EV.startsAt }, { mulai: '2026-12-31T22:00:00Z' }] } };
  const members = [], uses = [];
  const coba = (slug, ...tgl) => tgl.forEach((t, i) => { const k = `${slug}${t}${i}`; members.push(akun(k, slug)); uses.push(pakai(k, `${t}T09:00:00Z`)); });
  coba('kpj-1', '2026-12-23', '2026-12-23', '2027-01-01', '2027-01-01');   // menang babak 1, cepat lagi di babak 2
  coba('kpj-2', '2026-12-24', '2026-12-24');                               // kalah cepat di babak 1
  coba('kmm-1', '2026-12-30', '2027-01-02');                               // satu di tiap babak: belum cukup
  coba('kmm-2', '2027-01-03', '2027-01-03');
  const b = computeBoard({ agents: ['kpj-1', 'kpj-2', 'kmm-1', 'kmm-2'].map(slug => ({ slug, name: slug })), members, uses }, ev, LIST);
  assert.deepEqual(b.agents.filter(r => r.bonus).map(r => r.slug).sort(), ['kmm-2', 'kpj-1']);
  assert.deepEqual([b.bonusLeft, b.agents.find(r => r.slug === 'kmm-1').bonusTeman], [[0, 0], [1, 1]]);
});

test('hadiah token: 3 teman nyobain, sekali lagi untuk tim juara setelah pengumuman; lonjakan menunggu; yang sudah dapat dilewati', async () => {
  const r = (slug, nyobain, lonjakan = false) => ({ slug, kode: slug.split('-')[0], nyobain, lonjakan });
  const agents = ['kpj-1', 'kpj-2', 'kmm-1', 'kmm-2'].map(slug => ({ slug, member_code: slug.toUpperCase() }));
  const board = { agents: [r('kpj-1', 3), r('kpj-2', 2), r('kmm-1', 9, true), r('kmm-2', 4)], teams: [{ kode: 'kmm', layak: false }, { kode: 'kpj', layak: true }] };
  const selama = Date.parse('2026-12-25T00:00:00Z'), sesudah = Date.parse(KOMPETISI.token.juaraAt);
  assert.deepEqual(penerimaToken(agents, board, selama), [['KPJ-1', 'piala:teman'], ['KMM-2', 'piala:teman']]);
  assert.deepEqual(penerimaToken(agents, board, sesudah), [['KPJ-1', 'piala:teman'], ['KPJ-1', 'piala:juara'], ['KMM-2', 'piala:teman']]);
  const asli = globalThis.fetch, env = { ...process.env }, beri = [];
  process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
  globalThis.fetch = async (u, o = {}) => {
    if (u.includes('/rpc/grant_ai_tokens')) { const x = JSON.parse(o.body); beri.push([x.p_code, x.p_amount, x.p_ref]); return { ok: true, status: 200, json: async () => [{ balance: 1, granted: 1 }] }; }
    const rows = u.includes('ai_token_ledger') ? [{ member_code: 'KPJ-1', ref: 'piala:teman' }] : u.includes('app_settings') ? [{ key: 'aiTokensStart', value: '2026-12-01T00:00:00Z' }] : [];
    return { ok: true, status: 200, json: async () => rows };
  };
  try { assert.equal(await bagiToken(agents, board, selama), 1); } finally { globalThis.fetch = asli; process.env = env; }
  assert.deepEqual(beri, [['KMM-2', KOMPETISI.token.jumlah, 'piala:teman']]);
});

test('lonjakan: pendaftar di atas batas harian tidak diberi poin dan ditandai', () => {
  const members = Array.from({ length: 5 }, (_, i) => akun(`X${i}`, 'kpj-ahmad', `2026-12-22T1${i}:00:00Z`));
  const uses = members.map(m => pakai(m.code, '2026-12-22T18:00:00Z'));
  const [r] = computeBoard({ agents: [{ slug: 'kpj-ahmad', name: 'Ahmad' }], members, uses }, EV, LIST).agents;
  assert.deepEqual([r.daftar, r.poinTim, r.lonjakan], [3, 3, true]);
});

test('papan publik: tanpa kode tautan dan tanda lonjakan; posisi sendiri ikut dikirim', () => {
  const board = computeBoard({
    agents: [{ slug: 'kpj-a', name: 'A' }, { slug: 'kmm-b', name: 'B' }],
    members: [akun('A1', 'kpj-a'), akun('B1', 'kmm-b')],
    uses: [pakai('A1', '2026-12-22T09:00:00Z'), pakai('A1', '2026-12-23T09:00:00Z'), pakai('B1', '2026-12-22T09:00:00Z')],
  }, EV, LIST);
  const pub = publicBoard(board, 'kmm-b');
  assert.ok(!/slug|lonjakan|kmm-b/.test(JSON.stringify(pub)));
  assert.deepEqual([pub.me.rank, pub.me.teamRank, pub.me.gap], [2, 2, 1]);
  assert.equal(pub.agents[1].me, true);
  // Jumlah pembelian (dan balik, yang membuatnya bisa dihitung) hanya dikirim ke agennya sendiri.
  assert.ok(pub.agents.every(r => !('beli' in r) && !('balik' in r) && !('poinTim' in r) && !('urutTim' in r)));
  assert.deepEqual([pub.me.beli, pub.me.balik], [0, 0]);
  assert.equal(publicBoard(board).me, null);
});

test('gambar klasemen: urut poin, atau jumlah peserta sebelum ada poin; kalimatnya sesuai selisih', () => {
  const t = (nama, poin, agen = 3) => ({ kode: nama.toLowerCase(), nama, poin, agen });
  assert.equal(susunKlasemen([]), null);
  assert.equal(susunKlasemen([t('KMA', 0, 0)]), null);
  const awal = susunKlasemen([t('KMA', 0, 2), t('KSW', 0, 7)]);
  assert.deepEqual([awal.satuan, awal.baris.map(r => r.nama), awal.kalimat], ['peserta', ['KSW', 'KMA'], `Poin mulai dihitung ${KOMPETISI.startLabel}. Timmu sudah daftar?`]);
  const penuh = susunKlasemen(['A', 'B', 'C', 'D', 'E', 'F'].map((n, i) => t(n, 20 - i * 4)));
  assert.deepEqual([penuh.satuan, penuh.baris.length, penuh.kalimat], ['poin', 5, 'A unggul 4 poin dari B. Kejar!']);
  assert.match(susunKlasemen([t('A', 9), t('B', 9)]).kalimat, /sama kuat, 9 poin/);
  assert.match(susunKlasemen([t('A', 9), t('B', 0)]).kalimat, /memimpin sendirian/);
});

test('fase hitung mundur', () => {
  assert.equal(phaseAt(Date.parse('2026-12-20T00:00:00Z'), EV).phase, 'soon');
  assert.equal(phaseAt(Date.parse('2027-01-01T00:00:00Z'), EV).phase, 'live');
  assert.equal(phaseAt(Date.parse('2027-01-12T00:00:00Z'), EV).phase, 'done');
});

const agenA = { slug: 'kpj-1', name: 'Aa', member_code: 'A' }, agenB = { slug: 'kmm-1', name: 'Bb', member_code: 'B', invited_by: 'A' };
const share = (member_code, day) => ({ member_code, day, submitted_at: `${day}T18:00:00Z` });

test('misi share: +2 per hari yang disetujui ke poin agen saja, sekali sehari, hanya dalam periode', () => {
  const b = computeBoard({ agents: [agenA], members: [], uses: [], misi: [share('A', '2026-12-22'), share('A', '2026-12-22'), share('A', '2026-12-23'), share('A', '2026-12-21'), share('A', '2027-01-11'), share('LAIN', '2026-12-22')] }, EV, LIST);
  assert.deepEqual([b.agents[0].share, b.agents[0].poin, b.agents[0].poinTim, b.teams[0].poin], [2, 4, 0, 0]);
});

test('misi ajak: +5 baru masuk setelah agen yang diajak punya teman yang nyobain; mengajak diri sendiri tidak dihitung', () => {
  const hitung = (uses, b = agenB) => computeBoard({ agents: [agenA, b], members: [akun('T', 'kmm-1')], uses }, EV, LIST).agents.find(r => r.agen === 'Aa');
  assert.deepEqual([hitung([]).poin, hitung([pakai('T', '2026-12-22T09:00:00Z')]).poin], [0, 5]);
  assert.equal(computeBoard({ agents: [agenA, agenB], members: [akun('T', 'kmm-1')], uses: [pakai('T', '2026-12-22T09:00:00Z')] }, EV, LIST).teams.find(x => x.nama === 'KPJ').poin, 0);
  assert.equal(computeBoard({ agents: [{ ...agenB, invited_by: 'B' }], members: [akun('T', 'kmm-1')], uses: [pakai('T', '2026-12-22T09:00:00Z')] }, EV, LIST).agents[0].poin, 1);   // hanya dari temannya yang nyobain
});

test('seri poin agen: yang temannya lebih banyak nyobain di atas, meski lebih lambat', () => {
  const b = computeBoard({ agents: [agenA, { ...agenB, invited_by: null }], members: [akun('T', 'kmm-1'), akun('U', 'kmm-1')], uses: [pakai('T', '2026-12-25T09:00:00Z'), pakai('U', '2026-12-25T10:00:00Z')], misi: [share('A', '2026-12-22')] }, EV, LIST);
  assert.deepEqual(b.agents.map(r => [r.agen, r.poin]), [['Bb', 2], ['Aa', 2]]);
});

const JPG = (n) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2000, n)]).toString('base64');
const HARI = '2026-12-23';
const BACAAN = { tempat: [...['Grup A', 'Grup B', 'Grup C'].map(nama => ({ gambar: 1, jenis: 'grup', nama, aplikasi: 'WhatsApp' })), { gambar: 2, jenis: 'status', nama: '', aplikasi: 'WhatsApp' }, { gambar: 3, jenis: 'story', nama: 'x', aplikasi: 'Instagram' }], kode: ['kpj-1'], tanggal_lain: [], editan: [] };

test('poin peserta: mengajak lebih menentukan daripada share tiap hari', () => {
  const hari = Array.from({ length: 20 }, (_, i) => new Date(Date.parse('2026-12-22T12:00:00Z') + i * 864e5).toISOString().slice(0, 10));
  const members = Array.from({ length: 21 }, (_, i) => akun(`T${i}`, 'kmm-1', `2026-12-${22 + (i % 7)}T08:00:00Z`));
  const uses = members.flatMap(m => [pakai(m.code, '2026-12-29T09:00:00Z'), pakai(m.code, '2026-12-30T09:00:00Z')]);
  const b = computeBoard({ agents: [agenA, { ...agenB, invited_by: null }], members, uses, misi: hari.map(d => share('A', d)) }, EV, LIST);
  assert.deepEqual(b.agents.map(r => [r.agen, r.poin]), [['Bb', 42], ['Aa', 40]]);
});

test('kiriman misi: 1-5 screenshot JPEG, semua file bertanggal hari ini', () => {
  assert.equal(cekKiriman({ photos: [JPG(1)], dates: [HARI] }, HARI).photos.length, 1);
  for (const b of [{ photos: [], dates: [] }, { photos: Array(6).fill(JPG(1)), dates: Array(6).fill(HARI) }, { photos: [Buffer.alloc(3000).toString('base64')], dates: [HARI] },
    { photos: [JPG(1)] }, { photos: [JPG(1)], dates: ['ngawur'] }, { photos: [JPG(1)], dates: ['2026-99-99'] }, null]) assert.ok(cekKiriman(b, HARI).error);
  assert.match(cekKiriman({ photos: [JPG(1), JPG(2)], dates: [HARI, '2026-12-20'] }, HARI).error, /ke-2 bertanggal 20 Desember.*23 Desember/);
});

test('bacaan AI: lolos kalau 5 tempat berbeda terbukti dengan tautan sendiri', () => {
  assert.deepEqual(nilaiBacaan(BACAAN, 'kpj-1').places, ['Grup A', 'Grup B', 'Grup C', 'Status WhatsApp', 'Story Instagram']);
  assert.ok(nilaiBacaan({ ...BACAAN, kode: ['https://talqeeh.id/ajak/KPJ-1'] }, 'kpj-1').places);
  const tolak = (x, re) => assert.match(nilaiBacaan(x, 'kpj-1').error, re);
  tolak({ ...BACAAN, tempat: [...BACAAN.tempat.slice(1), { jenis: 'grup', nama: 'grup b!' }] }, /Baru 4 tempat/);
  tolak({ ...BACAAN, kode: [] }, /tidak terlihat/);
  tolak({ ...BACAAN, kode: ['kpj-1', 'ksw-23'] }, /peserta lain \(ksw-23\)/);
  tolak({ ...BACAAN, tanggal_lain: [2] }, /gambar 2 bukan dari hari ini/);
  tolak({ ...BACAAN, editan: [1, 3] }, /Gambar 1, 3/);
  for (const rusak of [null, {}, [], { tempat: 'x', kode: 'kpj-1' }]) assert.ok(nilaiBacaan(rusak, 'kpj-1').error);
});

test('tempat yang dipakai lagi dalam 3 hari ditandai, kecuali status dan story', () => {
  const r = (day, places, status = 'approved') => ({ member_code: 'A', day, places, status });
  const ulang = (rows) => tandaiUlang(rows)[0].ulang;
  assert.deepEqual(ulang([r('2026-12-25', ['Grup  a', 'Status WA', 'X']), r('2026-12-23', ['grup A', 'status wa'])]), ['Grup  a']);
  assert.deepEqual(ulang([r('2026-12-26', ['Grup A']), r('2026-12-23', ['Grup A'])]), []);
  assert.deepEqual(ulang([r('2026-12-25', ['Grup A']), r('2026-12-24', ['Grup A'], 'rejected')]), []);
});

// Supabase tiruan untuk kirimMisi: mencatat permintaan dan menjawab menurut `isi`.
const denganDb = async (isi, fn) => {
  const asli = globalThis.fetch, env = { ...process.env }, log = [];
  process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
  globalThis.fetch = async (u, o = {}) => {
    const m = o.method || 'GET', url = decodeURIComponent(u); log.push([m, url]);
    if (isi.status) return { ok: false, status: isi.status, json: async () => ({}) };
    const rows = url.includes('/storage/') ? {} : m === 'GET' ? (url.includes('hashes=ov') ? isi.kembar || [] : url.includes('day=lt') ? isi.dekat || [] : isi.lama || []) : isi.simpan || [JSON.parse(o.body)];
    return { ok: true, status: 200, json: async () => rows };
  };
  try { return [await fn(), log]; } finally { globalThis.fetch = asli; process.env = env; }
};
const AGEN = { slug: 'kpj-1', status: 'approved', member_code: 'A' }, LIVE = Date.parse('2026-12-22T22:30:00Z');   // 23 Des 00.30 Kairo
const kirim = (isi, { agen = AGEN, now = LIVE, photos = [JPG(1)], dates = photos.map(() => HARI), baca = async () => BACAAN } = {}) => denganDb(isi, () => kirimMisi(agen, { photos, dates }, now, baca));

test('kirim misi: lolos pemeriksaan langsung disetujui untuk tanggal Kairo', async () => {
  const [d, log] = await kirim({});
  assert.deepEqual([d.ok, d.hariIni.status, d.hariIni.foto], [true, 'approved', 1]);
  assert.ok(log[0][1].includes('day=eq.2026-12-23'));
  assert.equal(log.filter(([m, u]) => m === 'POST' && u.includes('/storage/v1/object/kompetisi-misi/2026-12-23/')).length, 1);
});

test('kirim misi ditolak: bukan agen, di luar periode, sudah disetujui, screenshot lama, tidak lolos AI, AI mati, tabel belum ada', async () => {
  const tolak = async (isi, o) => { const [d, log] = await kirim(isi, o); assert.equal(d.ok, false); assert.ok(d.error); assert.ok(!log.some(([m]) => m !== 'GET')); return d; };
  await tolak({}, { agen: null });
  await tolak({}, { agen: { ...AGEN, status: 'pending' } });
  await tolak({}, { agen: { ...AGEN, slug: 'ahmad' } });
  await tolak({}, { now: Date.parse('2026-12-21T21:00:00Z') });
  await tolak({}, { now: Date.parse('2027-01-10T22:00:00Z') });
  await tolak({}, { photos: [JPG(1), JPG(1)] });
  await tolak({ lama: [{ id: 'x', status: 'approved', photos: [] }] });
  await tolak({ kembar: [{ id: 'y' }] });
  await tolak({}, { dates: ['2026-12-22'] });
  await tolak({}, { baca: async () => ({ ...BACAAN, kode: [] }) });
  assert.match((await tolak({}, { baca: async () => { throw new Error('mati'); } })).error, /sibuk/);
  assert.match((await tolak({ dekat: [{ member_code: 'A', day: '2026-12-21', status: 'approved', places: ['grup a', 'Status WhatsApp'] }] })).error, /^Grup A sudah dipakai/);
  assert.equal((await tolak({ status: 404 })).status, 'not_ready');
});

test('mengirim lagi setelah dibatalkan: foto lama dihapus; kalau keburu disetujui di tab lain, foto baru yang dihapus', async () => {
  const lama = [{ id: 'x', status: 'rejected', photos: ['2026-12-23/lama.jpg'] }];
  const [ok, log] = await kirim({ lama });
  assert.equal(ok.ok, true);
  assert.ok(log.some(([m, u]) => m === 'PATCH' && u.includes('id=eq.x&status=neq.approved')));
  assert.equal(log.at(-1)[0], 'DELETE');
  assert.equal((await kirim({ lama, simpan: [] }))[0].ok, false);
});

test('pengajak: hanya agen aktif lain', async () => {
  const cari = (slug, siapa) => denganTabel([mitra('kpj-1'), mitra('kpj-2', 'pending')], () => pengajakOf(slug, siapa));
  assert.deepEqual([await cari('kpj-1', 'BARU'), await cari('kpj-1', 'KPJ-1'), await cari('kpj-2', 'BARU'), await cari('ahmad', 'BARU'), await cari('', 'BARU')], ['KPJ-1', null, null, null, null]);
});

test('pengajak: link lomba didahulukan, kalau tidak ada dipakai link belajar yang membawanya', async () => {
  const asli = globalThis.fetch, env = { ...process.env };
  process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
  const catat = async (slug, tanda) => {
    let hasil = null;
    globalThis.fetch = async (u, o = {}) => {
      if (o.method === 'PATCH') { hasil = JSON.parse(o.body).invited_by; return { ok: true, status: 204 }; }
      const s = /slug=eq\.([a-z0-9-]+)/.exec(u)?.[1];
      return { ok: true, status: 200, json: async () => (u.includes('/members?') ? [{ affiliate_slug: tanda }] : [{ slug: s, member_code: s.toUpperCase() }]) };
    };
    await catatPengajak(slug, 'BARU');
    return hasil;
  };
  try {
    assert.deepEqual([await catat('kpj-1', 'kmm-2'), await catat('', 'kmm-2'), await catat('', 'ahmad'), await catat('', null)], ['KPJ-1', 'KMM-2', null, null]);
  } finally { globalThis.fetch = asli; process.env = env; }
});

test('warga: saingan satu kekeluargaan urut sumbangan poin, tanpa rincian yang membocorkan pembelian', () => {
  const agents = Array.from({ length: 12 }, (_, i) => ({ slug: `kpj-${i + 1}`, name: `P${i + 1}` }));
  const members = [akun('A1', 'kpj-5'), akun('A2', 'kpj-5'), akun('B1', 'kpj-9')];
  const pub = publicBoard(computeBoard({ agents, members, uses: members.map(m => pakai(m.code, '2026-12-22T09:00:00Z')) }, EV, LIST), 'kpj-9');
  const { warga } = pub.teams[0];
  assert.equal(warga.length, 10);
  assert.deepEqual(warga.slice(0, 3).map(w => [w.agen, w.poin, w.me]), [['P5', 2, false], ['P9', 1, true], [warga[2].agen, 0, false]]);
  assert.ok(pub.agents.every(r => !('nyobain' in r) && !('daftar' in r)));
});

test('papan skor tetap jalan sebelum migrasi misi, tetapi galat database lain tidak disembunyikan', async () => {
  const asli = globalThis.fetch, env = { ...process.env };
  process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
  const coba = (tabel) => { globalThis.fetch = async (u) => {
    if (u.includes('kompetisi_misi')) return { ok: tabel === 200, status: tabel, json: async () => [] };
    if (u.includes('invited_by') && tabel !== 200) return { ok: false, status: 400, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => (u.includes('/affiliates?') ? [mitra('kpj-1')] : []) };
  }; return readBoardData(); };
  try {
    const belum = await coba(404);
    assert.deepEqual([belum.misiSiap, belum.agents.length], [false, 1]);
    assert.equal((await coba(200)).misiSiap, true);
    await assert.rejects(coba(500));
  } finally { globalThis.fetch = asli; process.env = env; }
});

test('papan skor: jarak ke tim di atas, urutan sebelum ada poin, dan tim yang belum punya wakil', () => {
  const t = (kode, poin, agen) => ({ kode, nama: kode.toUpperCase(), poin, agen });
  const p = susunPapan([t('ksw', 20, 3), t('kma', 15, 2), t('kpj', 15, 1), t('kmb', 0, 4)]);
  assert.deepEqual(p.baris.map(r => [r.kode, r.pos, r.persen, r.kejar?.nama || null, r.kejar?.kurang || 0]),
    [['ksw', 1, 100, null, 0], ['kma', 2, 75, 'KSW', 6], ['kpj', 3, 75, 'KMA', 1], ['kmb', 4, 0, 'KPJ', 16]]);
  assert.equal(p.kosong.length, KEKELUARGAAN.length - 4);
  const awal = susunPapan([t('kma', 0, 2), t('ksw', 0, 7), t('kpj', 0, 0)]);
  assert.equal(awal.satuan, 'peserta');
  assert.deepEqual(awal.baris.map(r => [r.kode, r.nilai]), [['ksw', 7], ['kma', 2]]);
  assert.equal(susunPapan(undefined).kosong.length, KEKELUARGAAN.length);
});

test('daftar misi: jumlah semua misi sama dengan poin di papan skor', () => {
  const pakai = (code, at) => ({ member_code: code, at });
  const { agents } = computeBoard({
    agents: [{ slug: 'kpj-1', name: 'Ahmad', member_code: 'P1' }, { slug: 'kpj-2', name: 'Budi', member_code: 'P2', invited_by: 'P1' }],
    members: [akun('A', 'kpj-1'), akun('B', 'kpj-1'), akun('C', 'kpj-2')],
    uses: [pakai('A', '2026-12-22T09:00:00Z'), pakai('A', '2026-12-23T09:00:00Z'), pakai('B', '2026-12-22T09:00:00Z'), pakai('C', '2026-12-22T09:00:00Z')],
    buys: [{ member_code: 'B', paid_at: '2026-12-23T10:00:00Z' }],
    misi: [{ member_code: 'P1', day: '2026-12-22', submitted_at: '2026-12-22T10:00:00Z' }],
  }, EV, LIST);
  const r = agents.find(a => a.slug === 'kpj-1'), misi = daftarMisi(EV), nilai = (list) => list.reduce((n, m) => n + r[m.jumlah] * m.poin, 0);
  assert.ok(misi.every(m => r[m.jumlah] > 0));
  assert.equal(nilai(misi), r.poin);
  assert.equal(nilai(misi.filter(m => m.tim)), r.poinTim);
});

test('poster dan caption: link peserta sendiri, gambar tersedia, dan tim bisa dilepas', () => {
  const ada = (m) => fs.existsSync(new URL(`../public${m.src.split('?')[0]}`, import.meta.url));
  for (const tim of KEKELUARGAAN) for (const m of susunMateri({ tim })) assert.ok(ada(m), m.src);
  const tim = KEKELUARGAAN.find(k => k.kode === 'ksw');
  const punya = susunMateri({ slug: 'ksw-1', tim });
  assert.deepEqual(punya.map(m => m.id), ['tim', 'nomor-1', 'utama', 'misi', 'cara-ikut', 'belajar']);
  assert.ok(punya.slice(0, 5).every(m => m.caption.endsWith('https://talqeeh.id/kompetisi?ajak=ksw-1')));
  assert.ok(punya[5].caption.endsWith('https://talqeeh.id/ajak/ksw-1'));
  const umum = susunMateri();
  assert.deepEqual(umum.map(m => m.caption.split('\n').pop()), ['https://talqeeh.id/kompetisi', 'https://talqeeh.id/kompetisi', 'https://talqeeh.id/kompetisi', 'https://talqeeh.id/kompetisi', 'https://talqeeh.id']);
  // Link di caption lomba juga diakui pemeriksa misi share.
  const tempat = ['A', 'B', 'C', 'D', 'E'].map(nama => ({ jenis: 'grup', nama }));
  for (const kode of ['ksw-1', 'talqeeh.id/ajak/ksw-1', 'talqeeh.id/kompetisi?ajak=ksw-1']) assert.equal(nilaiBacaan({ kode: [kode], tempat }, 'ksw-1').places?.length, 5);
  assert.ok(nilaiBacaan({ kode: ['kompetisi?ajak=kma-2'], tempat }, 'ksw-1').error);
  assert.equal(timBerposter(['ksw']).some(k => k.kode === 'ksw'), false);
});
