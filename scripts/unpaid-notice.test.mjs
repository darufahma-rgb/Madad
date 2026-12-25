// Pesan di akun untuk yang belum selesai bayar (api/_lib/unpaid-notice.js).
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'http://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.MAYAR_API_KEY = 'm';
const { pickUnpaid, unpaidNotice } = await import('../api/_lib/unpaid-notice.js');

const NOW = Date.now();
const ago = (h) => new Date(NOW - h * 3600e3).toISOString();
const free = { code: 'TQ1', status: 'active', tier: 'free' };
const lib = { code: 'TQ1', status: 'active', tier: 'library' };
let seq = 0;
const bill = (x = {}) => ({ id: `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`, mayar_id: `m${seq}`, link: `https://bayar.test/${seq}`, plan: 'imtihan', amount: 149000,
  auth_user_id: 'u1', email: 'a@b.test', status: 'pending', created_at: ago(5), paid_at: null, talkhis_id: null, ...x });
const pick = (rows, member = free) => pickUnpaid(rows, member, NOW);

test('mengingatkan tagihan terbaru yang berumur 30 menit sampai 7 hari', () => {
  const lama = bill({ created_at: ago(50) }), baru = bill({ plan: 'token', amount: 100000 });
  assert.equal(pick([lama, baru]).id, baru.id);
  assert.equal(pick([bill({ created_at: ago(0.2) })]), null, 'masih mungkin sedang membayar');
  assert.equal(pick([lama, bill({ created_at: ago(0.2) })]), null, 'baru mencoba lagi: jangan disela dengan tagihan lama');
  assert.equal(pick([bill({ created_at: ago(24 * 8) })]), null);
  assert.equal(pick([]), null);
  assert.equal(pick(null), null);
});

test('yang sudah membayar apa pun sesudahnya tidak ditagih lagi; pembayaran sebelumnya tidak menghalangi', () => {
  const belum = bill({ plan: 'token', amount: 100000 });
  assert.equal(pick([belum, bill({ status: 'paid', paid_at: ago(4), created_at: ago(4.1) })]), null);
  assert.equal(pick([belum, bill({ status: 'paid', plan: 'library', paid_at: ago(40), created_at: ago(41) })], lib).id, belum.id);
});

test('paket yang tidak bisa dibeli lagi dilewati', () => {
  assert.equal(pick([bill()], lib), null, 'sudah punya Library');
  assert.equal(pick([bill({ plan: 'talkhis_1' })], lib), null);
  assert.equal(pick([bill({ plan: 'library_ai' })]), null);
  assert.equal(pick([bill({ amount: 0 })]), null);
});

test('talkhis yang sudah didapat lewat kupon gratis tidak ditagih', () => {
  const t1 = bill({ plan: 'talkhis_bank', amount: 20000, talkhis_id: 't1' });
  const gratis = (id) => bill({ plan: 'talkhis_bank', amount: 0, talkhis_id: id, status: 'paid', paid_at: ago(1), created_at: ago(1) });
  assert.equal(pick([t1]).id, t1.id);
  assert.equal(pick([t1, gratis('t1')]), null);
  assert.equal(pick([t1, gratis('t2')]).id, t1.id);
});

test('sisa ketukan ganda tanpa link: dipakai tagihan kembarannya yang link-nya hidup', () => {
  const jadi = bill({ created_at: ago(5.001) }), kosong = bill({ link: null, mayar_id: null });
  assert.equal(pick([kosong, jadi]).id, jadi.id);
  assert.equal(pick([kosong, { ...jadi, amount: 199000 }]).id, kosong.id);
});

const pakai = async (jawab, fn) => {
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o = {}) => { const [status, body] = jawab(decodeURIComponent(String(u)), o); return new Response(JSON.stringify(body), { status }); };
  try { return await fn(); } finally { globalThis.fetch = real; }
};
const minta = (rows, extra = () => null) => pakai((u, o) => extra(u, o) || (o.method === 'PATCH' ? [200, [{}]] : u.includes('payment_checkouts?') ? [200, rows] : [200, { statusCode: 200, data: { status: 'unpaid' } }]),
  () => unpaidNotice({ id: 'u1' }, free, NOW));

test('tagihan yang masih hidup membawa link & harga; yang mati tidak (harganya bisa sudah berubah)', async () => {
  const hidup = bill(), mati = bill({ created_at: ago(30) });
  const a = (await minta([hidup])).notice;
  assert.deepEqual([a.id, a.link, a.amount], [hidup.id, hidup.link, 149000]);
  const b = (await minta([mati])).notice;
  assert.deepEqual([b.id, b.link, b.amount], [mati.id, null, null]);
  assert.equal('email' in a, false);
});

test('Mayar tidak bisa dihubungi: pesannya tetap tampil', async () => {
  const r = await minta([bill()], u => (u.includes('mayar') && !u.includes('sb.test') ? [500, { messages: 'gangguan' }] : null));
  assert.ok(r.notice.link);
});

test('talkhis: menyertakan alamat halamannya; yang sudah tidak terbit dilewati', async () => {
  const b = bill({ plan: 'talkhis_bank', amount: 20000, talkhis_id: 't1' });
  const dgn = (rows) => minta([b], u => (u.includes('/talkhis_bank?') ? [200, rows] : null));
  assert.deepEqual((await dgn([{ slug: 'ulum-hadis', maddah: 'Ulumul Hadits' }])).notice.talkhis, { slug: 'ulum-hadis', maddah: 'Ulumul Hadits' });
  assert.equal((await dgn([])).notice, null);
});

test('gagal membaca tagihan: diam saja', async () => {
  assert.deepEqual(await minta([], u => (u.includes('payment_checkouts?') ? [500, {}] : null)), { ok: true, notice: null });
});
