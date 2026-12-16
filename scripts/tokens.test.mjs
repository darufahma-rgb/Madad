// Model token (api/_lib/tokens.js): potongan per biaya asli, hitungan untung, konversi pembelian lama, alur saldo.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'http://sb.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';

const {
  DEFAULT_TOKENS, TOKEN_USD, parseTokenConfig, tokensFor, tokenValueIdr, saleMargin, grantsDue, freeGrantDue, rateFor, minRate, tokenGuide, legacyImtihanDays, legacySchedule, packTotal,
  tokensOn, clearTokenCache, tokenState, chargeTokens, ensureGrants,
} = await import('../api/_lib/tokens.js');

const DAY = 86400000;

test('setting kosong atau rusak memakai bawaan', () => {
  assert.deepEqual(parseTokenConfig(''), DEFAULT_TOKENS);
  assert.deepEqual(parseTokenConfig('{bukan json'), DEFAULT_TOKENS);
  const c = parseTokenConfig({ packs: [{ id: 'T50', price: 50000, tokens: 10000 }, { id: 'x', price: 1, tokens: 0 }], grants: { imtihan: '' }, convert: { monthly: 9000, talkhis_1: -5 }, rates: { live: 80, chat: 5 } });
  assert.deepEqual(c.packs, [{ id: 't50', name: 'Paket 1', price: 50000, tokens: 10000, months: 1, refill: 0 }]);
  assert.equal(c.grants.imtihan, DEFAULT_TOKENS.grants.imtihan);   // kosong → bawaan, bukan 0
  assert.equal(c.convert.monthly, 9000);
  assert.equal(c.convert.talkhis_1, DEFAULT_TOKENS.convert.talkhis_1); // negatif ditolak
  assert.equal(c.rates.live, 80);
  assert.equal(c.rates.chat, DEFAULT_TOKENS.rates.chat); // di bawah 10% ditolak
});

test('tambahan token (add-on): bawaan, dimatikan, id tidak boleh sama dengan paket utama, tetap untung', () => {
  assert.deepEqual(parseTokenConfig({}).addons, DEFAULT_TOKENS.addons);
  assert.deepEqual(parseTokenConfig({ addons: [] }).addons, []);
  assert.deepEqual(parseTokenConfig({ addons: [{ id: 't100', price: 20000, tokens: 5000 }, { id: 'a10', price: 10000, tokens: 2500 }, { id: 'x', price: '', tokens: 1 }] }).addons,
    [{ id: 'a10', name: 'Isi ulang 2', price: 10000, tokens: 2500 }]);
  for (const a of DEFAULT_TOKENS.addons) {
    // Tarif 125% (7 Des 2026): kasus terburuk (semua token habis di fitur termurah) tipis di add-on, tapi tetap untung.
    assert.ok(saleMargin({ price: a.price, tokens: a.tokens }).safe, `add-on ${a.id} rugi di kasus terburuk`);
    // Per token tidak lebih murah daripada pembeli paket baru setelah dikurangi nilai Library (Rp63.000) yang sudah dimiliki penambah.
    const best = Math.max(...DEFAULT_TOKENS.packs.map(p => p.tokens / (p.price - 63000)));
    assert.ok(a.tokens / a.price <= best, `isi ulang ${a.id} lebih murah per token daripada paket baru`);
  }
  // Mulai dari Rp60.000, makin besar makin hemat per token, dan yang terbesar cukup untuk dua talkhis (±30.000 token).
  const ladder = [...DEFAULT_TOKENS.addons].sort((a, b) => a.price - b.price);
  assert.equal(ladder[0].price, 60000);
  for (let i = 1; i < ladder.length; i++) assert.ok(ladder[i].price / ladder[i].tokens < ladder[i - 1].price / ladder[i - 1].tokens, 'harga per token harus turun');
  assert.ok(ladder[ladder.length - 1].tokens >= 2 * 30000);
});

test('token dipotong sebesar biaya asli, dibulatkan ke atas', () => {
  assert.equal(tokensFor(0.01), 100);        // satu pesan tutor ±$0,01
  assert.equal(tokensFor(0.0064), 64);       // satu menit Live Caption
  assert.equal(tokensFor(0.00001), 1);       // tidak pernah gratis
  assert.equal(tokensFor(2.7), 27000);       // talkhis muqarrar terbesar
  // Biaya tidak dilaporkan (respons terputus) → taksiran harga Sonnet dari jumlah token model.
  assert.equal(tokensFor(undefined, { tokensIn: 10000, tokensOut: 1000 }), 450);
  assert.equal(tokensFor(null, null), 1);
  // Nilai token yang dipotong tidak pernah di bawah biaya AI-nya.
  for (const cost of [0.00037, 0.0123, 0.5, 1.99]) assert.ok(tokensFor(cost) * TOKEN_USD >= cost);
});

test('tiap paket untung walau semua tokennya terpakai', () => {
  assert.equal(tokenValueIdr(35000), 33000);
  for (const p of DEFAULT_TOKENS.packs) {
    const m = saleMargin({ price: p.price, tokens: p.tokens });
    assert.ok(m.safe && m.percent >= 35, `paket ${p.id}: sisa ${m.percent}%`);
  }
  // Paket Imtihan harga kupon (termurah yang dijual) tetap untung.
  assert.equal(saleMargin({ price: 149000, tokens: DEFAULT_TOKENS.grants.imtihan }).profit, 78286);
  assert.equal(saleMargin({ price: 30000, tokens: 60000 }).safe, false);
});

test('tarif per fitur: dipotong sesuai persen biaya asli, kasus terburuk ikut tarif terendah', () => {
  const cfg = parseTokenConfig({ rates: { live: 80, talkhis: 120 } });
  assert.equal(rateFor('live', cfg), 0.8);
  assert.equal(rateFor('battle_quiz', parseTokenConfig({ rates: { game: 50 } })), 0.5);
  assert.equal(rateFor('entah', cfg), 1);
  assert.equal(tokensFor(0.0064, null, 0.8), 52);
  assert.equal(tokensFor(1, null, 1.2), 12000);
  assert.equal(minRate(cfg), 0.8);
  assert.equal(tokenValueIdr(35000, cfg), 72188); // 35.000 token semuanya untuk Live Caption
  assert.equal(tokenGuide(cfg).livePerMinute, 60);
  assert.equal(tokenGuide().talkhis, 26300);
});

test('masa Paket Imtihan lama: 4 bulan sebelum 5 Nov 2026, 2 bulan sesudahnya', () => {
  assert.equal(legacyImtihanDays('2026-10-20T00:00:00Z'), 120);
  assert.equal(legacyImtihanDays('2026-11-06T00:00:00Z'), 60);
});

test('token dari pembelian: baru, member lama diisi ulang tiap bulan, hadiah Library', () => {
  const start = Date.parse('2026-11-20T00:00:00Z');
  const iso = (t) => new Date(t).toISOString();
  const old = '2026-10-01T00:00:00Z'; // Paket Imtihan 4 bulan
  const rows = [
    { ref: 'a', plan: 'token', paidAt: iso(start + DAY), tokens: 35000 },
    { ref: 'b', plan: 'imtihan', paidAt: iso(start + DAY), createdAt: iso(start + DAY) }, // pembeli baru
    { ref: 'c', plan: 'imtihan', paidAt: old, createdAt: old },                            // member lama, 120 hari
    { ref: 'd', plan: 'ai', paidAt: iso(start - 40 * DAY), createdAt: iso(start - 40 * DAY) }, // sudah habis
    { ref: 'e', plan: 'talkhis_3', paidAt: iso(start - 2 * DAY) },
    { ref: 'g', plan: 'library', paidAt: iso(start - 3 * DAY) },
  ];
  const at = (days) => grantsDue(rows, { start, now: Date.parse(old) + days * DAY, paidLibrary: true });
  // Hari ke-55 sejak bayar = bulan ke-2 dari 4.
  assert.deepEqual(at(55), [
    { ref: 'a', amount: 35000, reason: 'buy' },
    { ref: 'month:b:1', amount: 75000, reason: 'buy' },
    { ref: 'reset:c:2', amount: 60000, reason: 'reset:2/4', topup: true },
    { ref: 'e', amount: 60000, reason: 'convert' },
  ]); // sudah membeli paket baru → tanpa hadiah Library
  const legacyOnly = rows.filter(r => !['a', 'b'].includes(r.ref));
  assert.deepEqual(grantsDue(legacyOnly, { start, now: Date.parse(old) + 55 * DAY, paidLibrary: true }).map(g => g.ref), ['reset:c:2', 'e', 'gift:library']);
  assert.equal(at(95).find(g => g.ref.startsWith('reset:c')).ref, 'reset:c:4');   // bulan terakhir
  assert.equal(at(121).find(g => g.ref.startsWith('reset:c')), undefined);       // masa paket habis
  // Sudah tercatat → tidak diberi lagi.
  const have = new Set(['a', 'month:b:1', 'reset:c:2', 'e']);
  assert.deepEqual(grantsDue(rows, { start, now: Date.parse(old) + 55 * DAY, paidLibrary: true, have }), []);
  // Akses lama dari admin tanpa tagihan: satu kali isi ulang.
  assert.deepEqual(grantsDue([], { start, subActive: true }), [{ ref: 'legacy:sub', amount: 60000, reason: 'reset:1/1', topup: true }]);
  assert.deepEqual(grantsDue([], { start, subActive: false, paidLibrary: false }), []);
  assert.deepEqual(grantsDue([], { start, paidLibrary: true }), [{ ref: 'gift:library', amount: 6000, reason: 'gift' }]);
});

/* ── Supabase tiruan ── */
const fake = (state) => async (url, opts = {}) => {
  const u = new URL(url);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
  const body = opts.body ? JSON.parse(opts.body) : {};
  const path = u.pathname.replace('/rest/v1/', '');
  if (path === 'app_settings') return json(Object.entries(state.settings).map(([key, value]) => ({ key, value })));
  if (path === 'rpc/charge_ai_tokens') {
    if (state.down) return json({ message: 'down' }, 500);
    state.balance -= Math.max(0, body.p_amount);
    return json([{ balance: state.balance, granted: state.granted }]);
  }
  if (path === 'rpc/grant_ai_tokens') {
    if (!state.refs.has(body.p_ref)) { state.refs.add(body.p_ref); state.balance += body.p_amount; state.granted += body.p_amount; }
    return json([{ balance: state.balance, granted: state.granted }]);
  }
  if (path === 'rpc/consume_ai_quota') { if ((state.capLeft ?? 1) <= 0) return json(false); state.capLeft = (state.capLeft ?? 1) - 1; return json(true); }
  if (path === 'rpc/topup_ai_tokens') {
    if (!state.refs.has(body.p_ref)) { state.refs.add(body.p_ref); const d = Math.max(0, body.p_target - state.balance); state.balance += d; state.granted += d; }
    return json([{ balance: state.balance, granted: state.granted }]);
  }
  if (path === 'members') return json(state.members || []);
  if (path === 'payment_checkouts') return json(state.checkouts);
  if (path === 'ai_subscriptions') return json(state.subs || []);
  if (path === 'group_codes') return json([]);
  if (path === 'ai_token_ledger') return json([...state.refs].map(ref => ({ ref })));
  return json([], 404);
};

test('jadwal isi ulang member lama: bulan ke berapa, kapan isi ulang berikutnya', () => {
  const start = Date.parse('2026-11-20T00:00:00Z');
  const old = '2026-10-01T00:00:00Z'; // Paket Imtihan 4 bulan → berakhir 29 Jan 2027
  const rows = [{ plan: 'imtihan', paidAt: old, createdAt: old }, { plan: 'token', paidAt: old }];
  const at = (days) => legacySchedule(rows, { start, now: Date.parse(old) + days * DAY });
  assert.deepEqual(at(55), {
    target: 60000, first: 60000, cycle: 2, cycles: 4, legacy: true, cycleStart: '2026-10-31T00:00:00.000Z',
    nextResetAt: '2026-11-30T00:00:00.000Z', endsAt: '2027-01-29T00:00:00.000Z',
  });
  assert.equal(at(100).cycle, 4);
  assert.equal(at(100).nextResetAt, null); // bulan terakhir
  assert.equal(at(121), null);             // sudah habis
  // Dibeli setelah model token berlaku → paket bulanan baru (bukan member lama), bulan 1 dari 2.
  const baru = legacySchedule([{ plan: 'imtihan', paidAt: '2026-11-25T00:00:00Z' }], { start, now: Date.parse('2026-11-26T00:00:00Z') });
  assert.equal(baru.legacy, false); assert.equal(baru.cycle, 1); assert.equal(baru.target, 35000);
  // Paket sekali (Rp100rb) tidak punya jadwal.
  assert.equal(legacySchedule([{ plan: 'token', paidAt: '2026-11-25T00:00:00Z', tokens: 35000, months: 1 }], { start, now: Date.parse('2026-11-26T00:00:00Z') }), null);
  // AI 30 hari lama: satu bulan, tanpa isi ulang berikutnya.
  const ai = legacySchedule([{ plan: 'ai', paidAt: '2026-11-10T00:00:00Z' }], { start, now: Date.parse('2026-11-21T00:00:00Z') });
  assert.equal(ai.cycles, 1);
  assert.equal(ai.nextResetAt, null);
});

test('Paket Imtihan Rp199rb: 75.000 di bulan pertama, bulan kedua diisi ulang sampai 35.000', () => {
  const start = Date.parse('2026-11-20T00:00:00Z');
  const paid = Date.parse('2026-11-25T00:00:00Z');
  const rows = [
    { ref: 'imt', plan: 'imtihan', paidAt: new Date(paid).toISOString(), tokens: 75000, months: 2, refill: 35000 },
    { ref: 'pak', plan: 'token', paidAt: new Date(paid).toISOString(), tokens: 75000, months: 2, refill: 35000 },
    { ref: 'kcl', plan: 'token', paidAt: new Date(paid).toISOString(), tokens: 35000, months: 1, refill: 0 },
  ];
  const at = (days, have = new Set()) => grantsDue(rows, { start, now: paid + days * DAY, have });
  assert.deepEqual(at(3), [
    { ref: 'month:imt:1', amount: 75000, reason: 'buy' },
    { ref: 'month:pak:1', amount: 75000, reason: 'buy' },
    { ref: 'kcl', amount: 35000, reason: 'buy' },
  ]);
  assert.deepEqual(at(35, new Set(['month:imt:1', 'month:pak:1', 'kcl'])), [
    { ref: 'month:imt:2', amount: 35000, reason: 'month:2/2', topup: true },
    { ref: 'month:pak:2', amount: 35000, reason: 'month:2/2', topup: true },
  ]);
  assert.deepEqual(at(61, new Set(['month:imt:1', 'month:pak:1', 'kcl', 'month:imt:2', 'month:pak:2'])), []); // paket selesai
  // Pembeli Paket Imtihan yang sudah menerima tokennya sekaligus (sebelum ada isi ulang) tidak diberi lagi, tapi tetap dapat bulan ke-2.
  const old = [{ ref: 'lama', plan: 'imtihan', paidAt: new Date(paid).toISOString() }];
  assert.deepEqual(grantsDue(old, { start, now: paid + 3 * DAY, have: new Set(['lama']) }), []);
  assert.deepEqual(grantsDue(old, { start, now: paid + 35 * DAY, have: new Set(['lama']) }), [{ ref: 'month:lama:2', amount: 35000, reason: 'month:2/2', topup: true }]);
  // Jadwal untuk admin.
  const sch = legacySchedule(rows, { start, now: paid + 3 * DAY });
  assert.equal(sch.first, 75000); assert.equal(sch.target, 35000); assert.equal(sch.cycle, 1); assert.equal(sch.cycles, 2); assert.equal(sch.legacy, false);
  // Total paling banyak = 75.000 + 35.000.
  assert.equal(packTotal(DEFAULT_TOKENS.packs.find(p => p.id === 't199')), 110000);
});

test('token gratis: sekali per akun, bisa dimatikan', () => {
  assert.equal(freeGrantDue(new Set()), true);
  assert.equal(freeGrantDue(new Set(['free:welcome'])), false);
  assert.equal(freeGrantDue(new Set(), parseTokenConfig({ grants: { free: 0 } })), false);
  assert.equal(freeGrantDue(new Set(), parseTokenConfig({ limits: { freeDaily: 0 } })), false);
  // 2.000 token gratis (tarif 200%) paling mahal ±Rp1.650 per akun.
  assert.equal(tokenValueIdr(DEFAULT_TOKENS.grants.free), 1886);
});

test('token gratis lewat ensureGrants: dibatasi per hari, tidak dobel', async () => {
  const state = { settings: { aiTokensStart: new Date(Date.now() - DAY).toISOString() }, balance: 0, granted: 0, refs: new Set(), checkouts: [], capLeft: 1 };
  globalThis.fetch = fake(state);
  clearTokenCache();
  assert.equal(await ensureGrants('F1', { welcome: true }), true);
  assert.equal(state.balance, 2000);
  assert.equal(await ensureGrants('F1', { welcome: true }), false); // sudah pernah
  assert.equal(state.balance, 2000);
  const other = { ...state, balance: 0, granted: 0, refs: new Set(), capLeft: 0 };
  globalThis.fetch = fake(other);
  assert.equal(await ensureGrants('F2', { welcome: true }), false); // batas hari ini penuh
  assert.equal(other.balance, 0);
  globalThis.fetch = fake({ ...other, refs: new Set() });
  assert.equal(await ensureGrants('F3'), false); // tanpa welcome (mis. dari Beranda) → tidak diberi
});

test('isi ulang bulanan lewat ensureGrants: tidak menumpuk, hadiah Library sekali', async () => {
  const paid = new Date(Date.now() - 40 * DAY).toISOString(); // bulan ke-2 dari Paket Imtihan 4 bulan
  const state = {
    settings: { aiTokensStart: new Date(Date.now() - DAY).toISOString() }, balance: 0, granted: 0, refs: new Set(),
    checkouts: [{ id: 'old', plan: 'imtihan', paid_at: paid, created_at: '2026-10-01T00:00:00Z', tokens: null }],
    members: [{ status: 'active', tier: 'library', member_type: 'berbayar' }],
  };
  globalThis.fetch = fake(state);
  clearTokenCache();
  await ensureGrants('L1', { force: true });
  assert.equal(state.balance, 66000); // isi ulang ke 60.000, lalu hadiah Library 6.000
  assert.ok(state.refs.has('reset:checkout:old:2') && state.refs.has('gift:library'));
  await ensureGrants('L1', { force: true });
  assert.equal(state.balance, 66000);
});

test('migrasi belum dijalankan → model token mati', async () => {
  globalThis.fetch = fake({ settings: {} });
  clearTokenCache();
  assert.equal(await tokensOn(), false);
});

test('alur saldo: paket masuk sekali, dipotong sesuai biaya, gangguan tidak menggagalkan AI', async () => {
  const state = {
    settings: { aiTokensStart: new Date(Date.now() - DAY).toISOString() }, balance: 0, granted: 0, refs: new Set(), down: false,
    checkouts: [{ id: 'c1', plan: 'token', paid_at: new Date().toISOString(), tokens: 35000 }],
  };
  globalThis.fetch = fake(state);
  clearTokenCache();
  assert.equal(await tokensOn(), true);

  await ensureGrants('M1', { force: true });
  await ensureGrants('M1', { force: true }); // dipanggil lagi → tidak dobel
  assert.deepEqual(await tokenState('M1'), { balance: 35000, granted: 35000 });

  assert.deepEqual(await chargeTokens('M1', tokensFor(0.0123), 'spend:chat'), { balance: 34877, granted: 35000 });
  // Pemakaian terakhir boleh membuat saldo sedikit minus; pemakaian berikutnya ditolak di pintu masuk API.
  assert.equal((await chargeTokens('M1', 35000, 'spend:talkhis')).balance, -123);

  state.down = true;
  assert.equal(await chargeTokens('M1', 10, 'spend:chat'), null);
  assert.equal(await tokenState('M1'), null);
});

test('panduan token menyertakan perkiraan harakat dan terjemah per 1.000 huruf, ikut tarif fitur', () => {
  const g = tokenGuide();
  assert.equal(g.harakatPer1000, 370);   // 210 × tarif 175%
  assert.equal(g.terjemahPer1000, 140);  // 80 × tarif 175%
  const half = tokenGuide(parseTokenConfig({ rates: { analyze: 100 } }));
  assert.equal(half.harakatPer1000, 210);
});

test('token berbayar vs gratis: hanya pembelian, jatah paket, konversi, dan penjualan admin yang dihitung berbayar', async () => {
  const { isPaidReason } = await import('../api/_lib/tokens.js');
  for (const r of ['buy', 'month:2/2', 'reset:1/1', 'convert', 'admin:jual', 'admin:jual:transfer']) assert.equal(isPaidReason(r), true, r);
  for (const r of ['free', 'workshop', 'workshop-bonus', 'gift', 'admin', 'admin:hadiah', '', null]) assert.equal(isPaidReason(r), false, String(r));
});

test('paid OCR eligibility filters the ledger before limiting results and rechecks after a purchase', async (t) => {
  const { hasPaidTokens } = await import('../api/_lib/tokens.js');
  const ledger = Array.from({ length: 501 }, () => ({ reason: 'gift' }));
  t.mock.method(globalThis, 'fetch', async input => {
    const query = new URL(input).searchParams;
    assert.equal(query.get('delta'), 'gt.0');
    const filter = query.get('or');
    const prefixes = [...filter.matchAll(/reason\.like\.([^*,]+)\*/g)].map(match => match[1]);
    return Response.json(ledger.filter(row => prefixes.some(prefix => row.reason.startsWith(prefix))).slice(0, Number(query.get('limit'))));
  });
  assert.equal(await hasPaidTokens('test-ocr-paid-after-gifts'), false);
  ledger.push({ reason: 'buy' });
  assert.equal(await hasPaidTokens('test-ocr-paid-after-gifts'), true);
});

test('batas pemakaian harian: bawaan 25.000, bisa diatur, hari dihitung waktu Kairo', async () => {
  const { cairoDayStart } = await import('../api/_lib/tokens.js');
  assert.equal(parseTokenConfig({}).limits.dailySpend, 25000);
  assert.equal(parseTokenConfig({ limits: { dailySpend: 0 } }).limits.dailySpend, 0);
  assert.equal(parseTokenConfig({ limits: { dailySpend: 40000 } }).limits.dailySpend, 40000);
  // 23.30 Kairo tanggal 7 dan 00.30 Kairo tanggal 8
  assert.equal(cairoDayStart(Date.parse('2026-12-07T21:30:00Z')), '2026-12-06T22:00:00.000Z');
  assert.equal(cairoDayStart(Date.parse('2026-12-07T22:30:00Z')), '2026-12-07T22:00:00.000Z');
});

/* 15 Des 2026: satu tagihan Paket Imtihan dibuat dengan judul lama "AI Partner 60 hari". Bacaan setting yang gagal sesaat
   dulu disimpan 60 detik sebagai "model token mati". */
test('bacaan setting gagal sesaat tidak mematikan model token', async () => {
  const realFetch = globalThis.fetch, realNow = Date.now;
  const start = new Date(realNow() - DAY).toISOString();
  const ok = () => new Response(JSON.stringify([{ key: 'aiTokensStart', value: start }]), { status: 200 });
  try {
    // Gagal sekali lalu berhasil → dicoba ulang, model token tetap hidup.
    let calls = 0;
    globalThis.fetch = async () => { calls++; if (calls === 1) throw new TypeError('fetch failed'); return ok(); };
    clearTokenCache();
    assert.equal(await tokensOn(), true);
    assert.equal(calls, 2);
    // Cache kedaluwarsa lalu Supabase tidak terjangkau sama sekali → pakai setting terakhir yang berhasil dibaca.
    let t = realNow() + 61000;
    Date.now = () => t;
    globalThis.fetch = async () => new Response('{}', { status: 503 });
    assert.equal(await tokensOn(), true);
    // Begitu terjangkau lagi, setting dibaca ulang (bacaan gagal tidak disimpan ke cache).
    calls = 0;
    globalThis.fetch = async () => { calls++; return new Response('[]', { status: 200 }); };
    assert.equal(await tokensOn(), false);
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = realFetch; Date.now = realNow; clearTokenCache();
  }
});

test('tagihan baru: setting belum pernah terbaca → tokensOnStrict menolak, bukan diam-diam model lama', async () => {
  const { tokensOnStrict, TokenSettingsUnavailable } = await import('../api/_lib/tokens.js');
  const realFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
    clearTokenCache();
    await assert.rejects(tokensOnStrict(), TokenSettingsUnavailable);
    assert.equal(await tokensOn(), false); // pemanggil lain tetap jalan seperti dulu
    globalThis.fetch = async () => new Response(JSON.stringify([{ key: 'aiTokensStart', value: new Date(Date.now() - DAY).toISOString() }]), { status: 200 });
    assert.equal(await tokensOnStrict(), true);
  } finally {
    globalThis.fetch = realFetch; clearTokenCache();
  }
});
