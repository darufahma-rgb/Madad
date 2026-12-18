// Dauri Talqeeh (/kompetisi): hitungan papan skor murni di src/kompetisi-config.js dan bentuk publiknya.
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBoard, kekeluargaanOf, nomorSlot, publicName, phaseAt, KOMPETISI, KEKELUARGAAN } from '../src/kompetisi-config.js';
import { publicBoard, fullTeam, takeSlot, readBoardData } from '../api/_lib/kompetisi.js';

const EV = { ...KOMPETISI, startsAt: '2026-12-21T22:00:00Z', endsAt: '2027-01-10T21:59:59Z', maxSignupsPerDay: 3 };
const LIST = [{ kode: 'kpj', nama: 'KPJ' }, { kode: 'kmm', nama: 'KMM' }];
const akun = (code, slug, at = '2026-12-22T08:00:00Z') => ({ code, affiliate_slug: slug, created_at: at });
const pakai = (member_code, at) => ({ member_code, at });

test('hadiah: jumlahnya sama dengan total yang diumumkan', () => {
  const { teamPrize, agentPrizes, bonus, totalPrize } = KOMPETISI;
  assert.equal(teamPrize + agentPrizes.reduce((a, b) => a + b, 0) + bonus.amount * bonus.slots, totalPrize);
});

test('slot: semua agen yang muat di slot ikut dijumlahkan, dan bagian tiap agen juara di atas Rp100.000', () => {
  const { teamSlots, teamTop, minTeamAgents, teamPrize } = KOMPETISI;
  assert.equal(teamTop, teamSlots);
  assert.ok(minTeamAgents <= teamSlots);
  assert.ok(teamPrize / teamSlots > 100000);
});

// Meniru tabel affiliates di Supabase: menyaring menurut awalan kode dan status yang diminta.
const denganTabel = async (rows, fn, ubah = []) => {
  const asli = globalThis.fetch, env = { ...process.env };
  process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY = 'uji';
  globalThis.fetch = async (u, o) => {
    if (o?.method === 'PATCH') { ubah.push([decodeURIComponent(u.split('/rest/v1/')[1]), JSON.parse(o.body)]); return { ok: true, status: 204 }; }
    const q = new URL(u).searchParams, awal = (q.get('slug') || 'like.*').slice(5, -1), st = q.get('status');
    return { ok: true, status: 200, json: async () => (u.includes('/affiliates?') ? rows.filter(r => r.slug.startsWith(awal) && (!st || st.includes(r.status))) : []) };
  };
  try { return await fn(); } finally { globalThis.fetch = asli; process.env = env; }
};
const mitra = (slug, status = 'approved') => ({ slug, status, name: slug, member_code: slug.toUpperCase() });
const SEBELUM = Date.parse('2026-12-20T00:00:00Z');

const KPJ = KEKELUARGAAN.find(k => k.kode === 'kpj');

test('nomor slot: urut dari 1, yang menunggu ikut menempati, penuh setelah 3', async () => {
  const ambil = (rows, siapa = 'BARU') => denganTabel(rows, () => takeSlot(KPJ, siapa));
  assert.equal(await ambil([]), 'kpj-1');
  assert.equal(await ambil([mitra('kpj-1'), mitra('kpj-3', 'pending')]), 'kpj-2');
  const penuh = [mitra('kpj-1'), mitra('kpj-2', 'pending'), mitra('kpj-3')];
  assert.equal(await ambil(penuh), null);
  assert.equal(await ambil(penuh, 'KPJ-2'), 'kpj-2');                       // mengirim ulang formulirnya sendiri
  assert.equal(await ambil([mitra('kpj-1', 'suspended')]), 'kpj-2');        // nomor yang benar-benar kosong didahulukan
  assert.deepEqual([nomorSlot('ksw-2'), nomorSlot('ksw-2-3f9a'), nomorSlot('ahmad')], [2, null, null]);
});

test('nomor slot dipakai ulang: teman dan komisi agen lama dipindah ke kode arsip sebelum nomornya lepas', async () => {
  const ubah = [];
  const rows = [mitra('kpj-1'), mitra('kpj-2', 'suspended'), mitra('kpj-3')];
  assert.equal(await denganTabel(rows, () => takeSlot(KPJ, 'BARU'), ubah), 'kpj-2');
  const arsip = ubah[0][1].affiliate_slug;
  assert.match(arsip, /^kpj-2-[0-9a-f]{4}$/);
  assert.equal(kekeluargaanOf(arsip)?.kode, 'kpj');
  assert.deepEqual(ubah, [
    ['members?affiliate_slug=eq.kpj-2', { affiliate_slug: arsip }],
    ['payment_checkouts?affiliate_slug=eq.kpj-2', { affiliate_slug: arsip }],
    ['affiliates?member_code=eq.KPJ-2&status=in.(rejected,suspended)', { slug: arsip }],
  ]);
});

test('persetujuan admin: paling banyak 3 agen disetujui per kekeluargaan', async () => {
  const cek = (rows, slug, o) => denganTabel(rows, async () => (await fullTeam(slug, { now: SEBELUM, ...o }))?.nama || null);
  const dua = [mitra('kpj-a'), mitra('kpj-b', 'pending'), mitra('kpj-c', 'rejected'), mitra('kpj-d', 'suspended')];
  assert.equal(await cek([...dua, mitra('kpj-e')], 'kpj-b'), null);                  // yang ketiga boleh
  const tiga = [...dua, mitra('kpj-e'), mitra('kpj-f')];
  assert.equal(await cek(tiga, 'kpj-b', { exceptCode: 'KPJ-B' }), 'KPJ');
  assert.equal(await cek(tiga, 'kpj-a', { exceptCode: 'KPJ-A' }), null);             // sudah disetujui: dirinya tidak dihitung
  assert.equal(await cek(tiga, 'ksw-1'), null);
  assert.equal(await cek(tiga, 'ahmad'), null);                                      // mitra biasa tidak terikat slot
  assert.equal(await cek(tiga, 'kpj-baru', { now: Date.parse('2027-01-12T00:00:00Z') }), null);   // selesai: tidak dibatasi
});

test('slot penuh: kode yang cuma mirip awalannya tidak dihitung', async () => {
  const rows = [mitra('kmm-a'), mitra('kmmx-b'), mitra('kmmuslim'), mitra('kmm-c')];
  assert.equal(await denganTabel(rows, () => fullTeam('kmm-d', { now: SEBELUM })), null);
});

test('papan skor: slot terpakai mencakup pendaftar yang menunggu, agen hanya yang disetujui', async () => {
  const d = await denganTabel([mitra('kpj-a'), mitra('kpj-b', 'pending'), mitra('ksw-c', 'pending'), mitra('ahmad')], () => readBoardData());
  assert.deepEqual(d.terisi, { kpj: 2, ksw: 1 });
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
  assert.equal(publicName(''), 'Agen');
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
  assert.deepEqual(board.agents.map(r => [r.agen, r.daftar, r.nyobain, r.balik, r.poin]), [['Lulu', 2, 1, 1, 2], ['Ahmad F.', 2, 1, 0, 1]]);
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
  assert.deepEqual([r.agen, r.nyobain, r.beli, r.poin, r.layak], ['Ahmad', 1, 2, 11, false]);
  assert.deepEqual([b.beli, b.poin], [0, 0]);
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
    assert.equal(computeBoard(await readBoardData()).agents[0].poin, 5);
    const q = url.find(u => u.includes('/payment_checkouts?'));
    for (const syarat of ['member_code=in.("A1")', 'plan=in.(imtihan)', 'status=eq.paid', 'amount=gt.0']) assert.ok(q.includes(syarat), syarat);
  } finally { globalThis.fetch = asli; process.env = env; }
});

test('"hari lain" memakai tanggal Kairo, bukan UTC', () => {
  const hitung = (a, b) => computeBoard({ agents: [{ slug: 'kpj-a', name: 'A' }], members: [akun('M', 'kpj-a')], uses: [pakai('M', a), pakai('M', b)] }, EV, LIST).agents[0].balik;
  assert.equal(hitung('2026-12-22T21:30:00Z', '2026-12-22T22:30:00Z'), 1);   // 23.30 lalu 00.30 Kairo
  assert.equal(hitung('2026-12-22T22:30:00Z', '2026-12-23T01:00:00Z'), 0);   // 00.30 lalu 03.00 Kairo
});

test('juara umum: hanya agen terbaik yang dijumlahkan, jadi banyak agen kecil tidak otomatis menang', () => {
  const ev = { ...EV, teamTop: 2, minTeamAgents: 2, maxSignupsPerDay: 40 };
  const agents = [], members = [], uses = [];
  const agen = (slug, n) => { agents.push({ slug, name: slug }); for (let i = 0; i < n; i++) { members.push(akun(`${slug}${i}`, slug)); uses.push(pakai(`${slug}${i}`, '2026-12-22T09:00:00Z')); } };
  ['kpj-a', 'kpj-b', 'kpj-c', 'kpj-d'].forEach(s => agen(s, 2));
  agen('kmm-a', 3); agen('kmm-b', 2); agen('kmm-c', 0);
  const { teams } = computeBoard({ agents, members, uses }, ev, LIST);
  assert.deepEqual(teams.map(t => [t.nama, t.poin, t.agen, t.berpoin, t.layak]), [['KMM', 5, 3, 2, true], ['KPJ', 4, 4, 4, true]]);
});

test('seri: yang lebih dulu mencapai skornya di atas', () => {
  const board = computeBoard({
    agents: [{ slug: 'kpj-a', name: 'Aa' }, { slug: 'kmm-z', name: 'Zz' }],
    members: [akun('A', 'kpj-a'), akun('Z', 'kmm-z')],
    uses: [pakai('A', '2026-12-24T09:00:00Z'), pakai('Z', '2026-12-23T09:00:00Z')],
  }, EV, LIST);
  assert.deepEqual(board.agents.map(r => r.agen), ['Zz', 'Aa']);
  assert.deepEqual(board.teams.map(t => t.nama), ['KMM', 'KPJ']);
});

test('bonus: hanya agen tercepat yang mencapai target, sesuai jumlah slot', () => {
  const ev = { ...EV, bonus: { amount: 1, slots: 1, target: 2 } };
  const board = computeBoard({
    agents: [{ slug: 'kpj-a', name: 'A' }, { slug: 'kmm-b', name: 'B' }],
    members: [akun('A1', 'kpj-a'), akun('A2', 'kpj-a'), akun('A3', 'kpj-a'), akun('B1', 'kmm-b'), akun('B2', 'kmm-b')],
    uses: [pakai('A1', '2026-12-22T09:00:00Z'), pakai('A2', '2026-12-26T09:00:00Z'), pakai('A3', '2026-12-26T10:00:00Z'), pakai('B1', '2026-12-23T09:00:00Z'), pakai('B2', '2026-12-24T09:00:00Z')],
  }, ev, LIST);
  assert.deepEqual(board.agents.map(r => [r.agen, r.poin, r.bonus]), [['A', 3, false], ['B', 2, true]]);
  assert.equal(board.bonusLeft, 0);
});

test('lonjakan: pendaftar di atas batas harian tidak diberi poin dan ditandai', () => {
  const members = Array.from({ length: 5 }, (_, i) => akun(`X${i}`, 'kpj-ahmad', `2026-12-22T1${i}:00:00Z`));
  const uses = members.map(m => pakai(m.code, '2026-12-22T18:00:00Z'));
  const [r] = computeBoard({ agents: [{ slug: 'kpj-ahmad', name: 'Ahmad' }], members, uses }, EV, LIST).agents;
  assert.deepEqual([r.daftar, r.poin, r.lonjakan], [3, 3, true]);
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
  assert.ok(pub.agents.every(r => !('beli' in r) && !('balik' in r)));
  assert.deepEqual([pub.me.beli, pub.me.balik], [0, 0]);
  assert.equal(publicBoard(board).me, null);
});

test('fase hitung mundur', () => {
  assert.equal(phaseAt(Date.parse('2026-12-20T00:00:00Z'), EV).phase, 'soon');
  assert.equal(phaseAt(Date.parse('2027-01-01T00:00:00Z'), EV).phase, 'live');
  assert.equal(phaseAt(Date.parse('2027-01-12T00:00:00Z'), EV).phase, 'done');
});
