/* Gangguan server Mayar saat membuat tagihan (kasus nyata 21 Des 2026: 13x HTTP 500 "Cannot read properties of null (reading 'incr')").
   Talqeeh mencoba ulang otomatis, dan kalau Mayar tetap gangguan pembeli diberi tahu, bukan dapat galat umum. */
import './jam-lama.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
process.env.SUPABASE_URL = 'https://db.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only';
process.env.MAYAR_API_KEY = 'test-only';
const { default: handler } = await import('../api/login.js');
const { withMayarRetry, isTransientMayarError, isMayarOutage, MayarError } = await import('../api/_lib/payments.js');

const json = (v, status = 200) => new Response(JSON.stringify(v), { status });
const crash = () => json({ statusCode: 500, messages: "Cannot read properties of null (reading 'incr')" }, 500);
const okInvoice = () => json({ statusCode: 200, data: { id: 'inv', link: 'https://bayar.test/inv', transactionId: 'trx' } });
let n = 0;

// pendingReplies: jawaban berturut-turut untuk pencarian tagihan pending; habis → kosong.
// mayarList: daftar tagihan yang ada di Mayar, dibaca saat link-nya tidak sampai. oldRow: baris tagihan lain yang sudah ada di Talqeeh.
const buy = async (t, mayarReplies, pendingReplies = [], { mayarList = () => [], oldRow = null } = {}) => {
  const id = `user-${++n}`;
  const row = { code: `MSR-TEST-${n}`, name: 'Tes', email: 'tes@contoh.test', status: 'active', tier: 'free', member_type: null, auth_user_id: id };
  const sent = { checkout: null, mayarCalls: 0, deleted: [], lookups: [], listed: 0, body: null };
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const u = String(url), method = init.method || 'GET';
    if (u.includes('/auth/v1/user')) return json({ id, email: row.email });
    if (u.includes('/payments/create')) { sent.body = JSON.parse(init.body); return (mayarReplies[sent.mayarCalls++] || mayarReplies.at(-1))(); }
    if (u.includes('api.mayar.id') && u.includes('/payments?')) { sent.listed++; return json({ statusCode: 200, data: mayarList(sent) }); }
    if (u.includes('api.mayar.id') && u.includes('/payments/')) { const pid = u.split('/').pop(); return json({ statusCode: 200, data: { id: pid, link: pid, linkUrl: `https://bayar.test/pl/${pid}` } }); }
    if (u.includes('/app_settings')) return json([{ key: 'aiTokensStart', value: '2026-11-01T00:00:00Z' }]);
    if (u.includes('/members?')) return json([row]);
    if (u.includes('/payment_checkouts')) {
      if (method === 'POST') { sent.checkout = { id: '00000000-0000-4000-8000-000000000001', status: 'pending', ...JSON.parse(init.body) }; return json([sent.checkout]); }
      if (method === 'PATCH' && oldRow && u.includes(`id=eq.${oldRow.id}`)) {
        sent.patched = u;
        if (!u.includes(`auth_user_id=eq.${oldRow.auth_user_id || id}&`)) return json([]);
        Object.assign(oldRow, JSON.parse(init.body)); return json([oldRow]);
      }
      if (method === 'PATCH') { Object.assign(sent.checkout, JSON.parse(init.body)); return json([sent.checkout]); }
      if (method === 'DELETE') { sent.deleted.push(u); return new Response(null, { status: 204 }); }
      if (u.includes('status=eq.pending') && u.includes('amount=eq.')) { sent.lookups.push(u); return json(pendingReplies[sent.lookups.length - 1] || []); }
      return json([]);
    }
    return json([]);
  });
  const realTimeout = setTimeout;
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => (ms < 5000 ? (fn(), 0) : realTimeout(fn, ms).unref()));   // jeda coba ulang tanpa menunggu
  t.mock.method(console, 'error', () => {});
  const out = {};
  const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(v) { out.body = v; return this; }, end() {} };
  const req = Object.assign(Readable.from([JSON.stringify({ plan: 'token', pack: 't100' })]), { method: 'POST', query: { action: 'checkout' }, headers: { authorization: 'Bearer tes', host: 'localhost' } });
  await handler(req, res);
  return { code: out.code, ...out.body, sent };
};

test('Mayar error 500 sekali lalu pulih → tagihan tetap jadi', async t => {
  const r = await buy(t, [crash, okInvoice]);
  assert.equal(r.ok, true);
  assert.equal(r.checkout.link, 'https://bayar.test/inv');
  assert.equal(r.sent.mayarCalls, 2);
});

test('Mayar tetap error 500 → pembeli dapat status payment_provider_down, bukan galat server', async t => {
  const r = await buy(t, [crash]);
  assert.equal(r.code, 200);
  assert.deepEqual([r.ok, r.status], [false, 'payment_provider_down']);
  assert.equal(r.sent.mayarCalls, 3);
});

/* Kasus nyata 25 Des 2026: tombol bayar tertekan 4x hampir bersamaan. Mayar membuat satu tagihan dan menolak sisanya. */
const duplicate = () => json({ statusCode: 429, messages: 'Duplicate request detected. Please wait 1 minute before trying again.' }, 429);
const TWIN = { id: '00000000-0000-4000-8000-0000000000aa', plan: 'token', amount: 100000, status: 'pending', link: 'https://bayar.test/kembar' };

test('ketukan kembar ditolak Mayar → pembeli dapat tagihan yang sudah jadi, baris kosongnya dihapus', async t => {
  // Pencarian pertama kosong (tagihan kembar belum jadi), lalu link-nya muncul saat ditunggu.
  const r = await buy(t, [duplicate], [[], [], [TWIN]]);
  assert.equal(r.ok, true);
  assert.deepEqual([r.checkout.id, r.checkout.link], [TWIN.id, TWIN.link]);
  assert.equal(r.sent.mayarCalls, 1);
  assert.equal(r.sent.deleted.length, 1);
  assert.match(r.sent.deleted[0], /id=eq\.00000000-0000-4000-8000-000000000001&status=eq\.pending&link=is\.null/);
});

test('ditolak karena kembar tapi tagihannya tidak ketemu → diminta tunggu 1 menit, bukan "Mayar gangguan"', async t => {
  const r = await buy(t, [duplicate]);
  assert.deepEqual([r.code, r.ok, r.status], [200, false, 'payment_busy']);
  assert.equal(r.sent.mayarCalls, 1);
  assert.equal(r.sent.deleted.length, 0);
});

test('tagihan pending dicari yang punya link saja', async t => {
  const r = await buy(t, [okInvoice]);
  assert.equal(r.ok, true);
  assert.ok(r.sent.lookups.every(u => u.includes('link=not.is.null')));
});

test('yang diulang hanya gangguan sesaat', async () => {
  assert.equal(isTransientMayarError(new MayarError('Mayar /payments/create: HTTP 502', 502)), true);
  assert.equal(isTransientMayarError(new MayarError('Mayar /payments/create: HTTP 404', 404)), true);
  assert.equal(isTransientMayarError(new MayarError('Mayar /payments/create: Unauthorized', 401)), true);   // kadang sesaat, kuncinya benar
  assert.equal(isTransientMayarError(new MayarError('Mayar /payments/create: Bad Request', 400)), false);
  assert.equal(isTransientMayarError(new MayarError('Duplicate request detected. Please wait 1 minute', 500)), false);
  assert.equal(isMayarOutage(new MayarError('Duplicate request detected. Please wait 1 minute', 429)), false);   // bukan gangguan: ditangani sendiri
  assert.equal(isMayarOutage(Object.assign(new Error('This operation was aborted'), { name: 'AbortError' })), true);
  assert.equal(isMayarOutage(new MayarError('MAYAR_API_KEY belum diisi', 0)), false);
  let calls = 0;
  await assert.rejects(withMayarRetry(async () => { calls++; throw new MayarError('Bad Request', 400); }, { sleep: async () => {} }));
  assert.equal(calls, 1);
  calls = 0;
  assert.equal(await withMayarRetry(async () => { if (++calls < 2) throw new MayarError('Unauthorized', 401); return 'jadi'; }, { sleep: async () => {} }), 'jadi');
  assert.equal(calls, 2);
});

/* Kasus nyata 29–30 Des 2026: Mayar diam sampai waktu habis, pembeli tidak pernah dapat link. */
const slow = () => { throw Object.assign(new Error('This operation was aborted'), { name: 'AbortError' }); };
const listed = (sent, extra = {}) => ({ id: 'telat', link: 'telat', status: 'unpaid', amount: sent.body.amount, description: sent.body.description, redirectUrl: sent.body.redirectUrl, createdAt: Date.now(), transactions: [], ...extra });

test('Mayar diam tapi tagihannya sudah jadi → link dicari dan dipakai, tidak dibuat dua kali', async t => {
  const r = await buy(t, [slow], [], { mayarList: s => [{ id: 'lain', redirectUrl: 'https://x.test/?checkout=00000000-0000-4000-8000-0000000000ff', amount: 1, description: '-', createdAt: Date.now() }, listed(s)] });
  assert.equal(r.ok, true);
  assert.equal(r.checkout.link, 'https://bayar.test/pl/telat');
  assert.equal(r.sent.mayarCalls, 1);
  assert.equal(r.sent.checkout.mayar_id, 'telat');
});

test('Mayar diam dan tagihannya belum ada → dicoba sekali lagi', async t => {
  const r = await buy(t, [slow, okInvoice]);
  assert.deepEqual([r.ok, r.checkout.link, r.sent.mayarCalls, r.sent.listed], [true, 'https://bayar.test/inv', 2, 1]);
});

test('percobaan kedua ditolak karena kembar → tagihan pertama dicari lagi dan dipakai', async t => {
  const r = await buy(t, [slow, duplicate], [], { mayarList: s => (s.listed > 1 ? [listed(s)] : []) });
  assert.deepEqual([r.ok, r.checkout.link, r.sent.mayarCalls], [true, 'https://bayar.test/pl/telat', 2]);
});

test('Mayar diam terus → pembeli diberi tahu, berhenti setelah dua percobaan', async t => {
  const r = await buy(t, [slow]);
  assert.deepEqual([r.code, r.ok, r.status, r.sent.mayarCalls], [200, false, 'payment_provider_down', 2]);
});

test('Mayar menjawab sukses tanpa link → dicari, bukan galat server', async t => {
  const r = await buy(t, [() => json({ statusCode: 200, data: null })], [], { mayarList: s => [listed(s)] });
  assert.deepEqual([r.ok, r.checkout.link, r.sent.mayarCalls], [true, 'https://bayar.test/pl/telat', 1]);
});

test('menekan bayar lagi dalam 1 menit → tagihan dari percobaan sebelumnya dipakai, baris baru dihapus', async t => {
  const old = { id: '00000000-0000-4000-8000-0000000000bb', plan: 'token', amount: 100000, status: 'pending' };
  const r = await buy(t, [duplicate], [], { oldRow: old, mayarList: s => [listed(s, { redirectUrl: `https://x.test/?checkout=${old.id}` })] });
  assert.deepEqual([r.ok, r.checkout?.id, r.checkout?.link], [true, old.id, 'https://bayar.test/pl/telat']);
  assert.match(r.sent.patched, /auth_user_id=eq\.user-\d+&plan=eq\.[a-z]+&amount=eq\.\d+&status=eq\.pending/);
  assert.equal(r.sent.deleted.length, 1);
});

test('tagihan milik akun lain tidak pernah dipakai', async t => {
  const old = { id: '00000000-0000-4000-8000-0000000000cc', auth_user_id: 'orang-lain', status: 'pending' };
  const r = await buy(t, [duplicate], [], { oldRow: old, mayarList: s => [listed(s, { redirectUrl: `https://x.test/?checkout=${old.id}` })] });
  assert.deepEqual([r.ok, r.status], [false, 'payment_busy']);
  assert.equal(old.link, undefined);
});
