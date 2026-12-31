/* Paket Rombongan dari membeli sampai teman menukar kode, dengan database tiruan yang meniru PostgREST (filter, kolom unik,
   kolom yang tidak ada ditolak) dan Mayar tiruan. */
import './jam-lama.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.SUPABASE_URL = 'https://db.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
process.env.MAYAR_API_KEY = 'test-only';
const { createCheckout, fulfillCheckout, listGroupCodes, redeemGroupCode } = await import('../api/_lib/payments.js');

const json = (v, status = 200) => new Response(JSON.stringify(v), { status });
const EVENT = { enabled: true, name: 'Rombongan Imtihan', startsAt: new Date(Date.now() - 86400000).toISOString(), endsAt: new Date(Date.now() + 86400000).toISOString(), sizes: [{ seats: 3, price: 447000 }, { seats: 5, price: 695000 }] };

const cocok = (row, k, f) => {
  const v = row[k] ?? null;
  if (f === 'is.null') return v === null;
  if (f === 'not.is.null') return v !== null;
  const [, op, isi] = f.match(/^(eq|gte|in)\.(.*)$/) || [];
  if (op === 'eq') return String(v) === isi;
  if (op === 'gte') return String(v) >= isi;
  if (op === 'in') return isi.slice(1, -1).split(',').map(x => x.replace(/"/g, '')).includes(String(v));
  throw new Error(`filter belum ditiru: ${k}=${f}`);
};

const dunia = (t, { gagal = () => false } = {}) => {
  const db = {
    app_settings: [{ key: 'aiTokensStart', value: '2026-11-01T00:00:00Z' }, { key: 'rombonganEvent', value: JSON.stringify(EVENT) }],
    payment_checkouts: [], group_codes: [], ai_token_ledger: [], ai_subscriptions: [],
    members: [{ code: 'MSR-BELI-0001', name: 'Pembeli', email: 'beli@x.test', status: 'active', tier: 'free', member_type: 'berbayar', auth_user_id: 'u-beli', created_at: new Date().toISOString(), ai_tokens: 0 }],
  };
  let id = 0;
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (url, o = {}) => {
    const u = new URL(String(url)), method = o.method || 'GET', isi = o.body ? JSON.parse(o.body) : null;
    if (u.pathname.endsWith('/payments/create')) return json({ statusCode: 200, data: { id: `inv-${++id}`, link: `https://bayar.test/${id}`, transactionId: 't' } });
    const rpc = u.pathname.match(/\/rpc\/(\w+)$/)?.[1];
    if (rpc) {
      const m = db.members.find(x => x.code === isi.p_code);
      if (rpc === 'grant_ai_tokens' && m && !db.ai_token_ledger.some(l => l.member_code === m.code && l.ref === isi.p_ref)) {
        db.ai_token_ledger.push({ member_code: m.code, delta: isi.p_amount, reason: isi.p_reason, ref: isi.p_ref }); m.ai_tokens += isi.p_amount;
      }
      return json(m ? [{ balance: m.ai_tokens, granted: m.ai_tokens }] : []);
    }
    const nama = u.pathname.split('/').pop(), tabel = db[nama];
    if (!tabel) return json({ code: 'PGRST205', message: `tabel ${nama} tidak ada` }, 404);
    if (gagal({ nama, method, isi })) return json({ message: 'gangguan' }, 500);
    const filter = [...u.searchParams].filter(([k]) => !['select', 'limit', 'order', 'offset', 'or', 'on_conflict'].includes(k));
    const kena = tabel.filter(r => filter.every(([k, f]) => cocok(r, k, f)));
    if (method === 'GET') return json(kena);
    if (method === 'PATCH') {
      if (nama === 'group_codes' && isi.redeemed_email && tabel.some(r => r.redeemed_email === isi.redeemed_email)) return json({ code: '23505' }, 409);
      kena.forEach(r => Object.assign(r, isi)); return json(kena);
    }
    if (method === 'DELETE') { db[nama] = tabel.filter(r => !kena.includes(r)); return json(kena); }
    const baru = (Array.isArray(isi) ? isi : [isi]).map(r => ({ created_at: new Date().toISOString(), ...(nama === 'payment_checkouts' ? { id: `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}`, status: 'pending', link: null } : {}), ...(nama === 'members' ? { tier: 'library', member_type: 'berbayar', ai_tokens: 0 } : {}), ...r }));
    tabel.push(...baru); return json(baru, 201);
  });
  const beli = (seats) => createCheckout({ user: { id: 'u-beli', email: 'beli@x.test' }, member: db.members[0], plan: 'rombongan', seats });
  const tukar = (n, code) => redeemGroupCode({ user: { id: `u-teman-${n}`, email: `teman${n}@x.test`, name: `Teman ${n}` }, code });
  return { db, beli, tukar };
};
const token = (db, code) => db.ai_token_ledger.filter(l => l.member_code === code).reduce((n, l) => n + l.delta, 0);

test('beli untuk 3 orang → pembeli aktif, 2 kode, tiap teman dapat Paket Imtihan penuh', async t => {
  const { db, beli, tukar } = dunia(t);
  const r = await beli(3);
  assert.deepEqual([r.ok, r.checkout.amount, db.payment_checkouts[0].seats], [true, 447000, 3]);
  assert.equal((await fulfillCheckout(r.checkout, { via: 'webhook' })).memberCode, 'MSR-BELI-0001');
  assert.equal(db.payment_checkouts[0].status, 'paid');
  const penuh = token(db, 'MSR-BELI-0001');
  assert.ok(db.members[0].tier === 'library' && penuh > 0);

  const kode = await listGroupCodes('u-beli');
  assert.equal(kode.length, 2);
  for (const k of kode) assert.match(k.code, /^RMB-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  const a = await tukar(1, kode[0].code.toLowerCase()), b = await tukar(2, kode[1].code);
  for (const x of [a, b]) {
    assert.equal(x.ok, true);
    assert.equal(db.members.find(m => m.code === x.memberCode).tier, 'library');
    assert.equal(token(db, x.memberCode), penuh, 'token teman sama banyak dengan pembeli');
  }
  assert.ok((await listGroupCodes('u-beli')).every(k => k.redeemedAt && k.redeemedBy.includes('•••')));
});

test('kode tidak bisa dipakai dua kali, oleh pembelinya, atau dua kode oleh satu akun', async t => {
  const { beli, tukar } = dunia(t);
  await fulfillCheckout((await beli(3)).checkout, { via: 'webhook' });
  const [a, b] = await listGroupCodes('u-beli');
  assert.equal((await redeemGroupCode({ user: { id: 'u-beli', email: 'BELI@x.test' }, code: a.code })).status, 'own_code');
  assert.equal((await tukar(1, a.code)).ok, true);
  assert.equal((await tukar(2, a.code)).status, 'code_used');
  assert.equal((await tukar(1, b.code)).status, 'already_redeemed');
  assert.equal((await tukar(3, 'RMB-ABCD-EFGH')).status, 'invalid_code');
});

test('kabar bayar datang dua kali → kode dan token tidak dobel', async t => {
  const { db, beli } = dunia(t);
  const { checkout } = await beli(5);
  await fulfillCheckout(checkout, { via: 'webhook' });
  const penuh = token(db, 'MSR-BELI-0001');
  assert.equal((await fulfillCheckout(checkout, { via: 'status_check' })).already, true);
  assert.deepEqual([db.group_codes.length, token(db, 'MSR-BELI-0001')], [4, penuh]);
});

test('kode gagal dibuat → tagihan kembali pending, lalu berhasil saat dicoba lagi', async t => {
  let rusak = true;
  const { db, beli } = dunia(t, { gagal: ({ nama, method }) => rusak && nama === 'group_codes' && method === 'POST' });
  const { checkout } = await beli(3);
  await assert.rejects(fulfillCheckout(checkout, { via: 'webhook' }));
  assert.equal(db.payment_checkouts[0].status, 'pending');
  rusak = false;
  await fulfillCheckout(checkout, { via: 'webhook' });
  assert.deepEqual([db.payment_checkouts[0].status, db.group_codes.length], ['paid', 2]);
});

test('penukaran terputus di tengah → kodenya dilepas dan bisa dipakai lagi', async t => {
  let rusak = true;
  const { db, beli, tukar } = dunia(t, { gagal: ({ nama, method, isi }) => rusak && nama === 'group_codes' && method === 'PATCH' && isi.redeemed_by });
  await fulfillCheckout((await beli(3)).checkout, { via: 'webhook' });
  const [k] = await listGroupCodes('u-beli');
  await assert.rejects(tukar(1, k.code));
  assert.equal(db.group_codes.find(g => g.code === k.code).redeemed_at, null);
  rusak = false;
  const r = await tukar(1, k.code);
  assert.ok(r.ok && token(db, r.memberCode) > 0);
});

test('tagihan yang dipakai ulang harus untuk jumlah orang yang sama', async t => {
  const { db, beli } = dunia(t);
  const a = await beli(3), b = await beli(3);
  assert.deepEqual([b.reused, b.checkout.id], [true, a.checkout.id]);
  db.payment_checkouts[0].seats = 2;   // harga sama, tapi dulu dijual untuk 2 orang
  assert.notEqual((await beli(3)).checkout.id, a.checkout.id);
});

test('SQL-nya menyediakan semua kolom yang dipakai kode, terkunci dari publik, dan tidak mempersempit daftar paket', () => {
  const sql = fs.readFileSync(new URL('../migrations/paket_rombongan.sql', import.meta.url), 'utf8');
  for (const k of ['code', 'checkout_id', 'seat_no', 'buyer_email', 'redeemed_by', 'redeemed_email', 'redeemed_at', 'created_at']) assert.match(sql, new RegExp(`^  ${k} `, 'm'));
  assert.match(sql, /add column if not exists seats int/);
  assert.match(sql, /enable row level security;\nrevoke all on public\.group_codes from anon, authenticated;/);
  const plans = fs.readFileSync(new URL('../api/_lib/payments.js', import.meta.url), 'utf8').match(/CHECKOUT_PLANS = \[([^\]]*)\]/)[1].match(/'[a-z_0-9]+'/g);
  const daftar = sql.match(/check \(plan in \(([^)]*)\)\)/)[1];
  for (const p of plans) assert.ok(daftar.includes(p), p);
});
