/* Klik link mitra: dicatat sekali per orang, hanya untuk mitra yang aktif, dan tampil di dasbor mitra serta Admin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungKlik, affiliateStats } from '../api/_lib/affiliates.js';
import { keTabel } from '../api/_lib/funnel-simpan.js';
import { mitraFollowUpMessage } from '../src/mitra-messages.js';

const baris = (slug, visitor) => ({ ...keTabel('mitra', slug), visitor });

// Menjalankan fn dengan Supabase tiruan. jawab(url, opsi) → isi jawaban.
const tiruan = async (jawab, fn) => {
  const asli = globalThis.fetch, lama = [process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY];
  process.env.SUPABASE_URL = 'https://tiruan.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'tiruan';
  globalThis.fetch = async (u, o = {}) => { const d = jawab(decodeURIComponent(String(u)), o); return d instanceof Response ? d : Response.json(d); };
  try { return await fn(); } finally {
    globalThis.fetch = asli;
    ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].forEach((k, i) => { if (lama[i] === undefined) delete process.env[k]; else process.env[k] = lama[i]; });
  }
};

test('orang yang sama di hari lain dihitung satu, dan catatan lain tidak ikut', () => {
  const rows = [baris('ahmad-kmm', 'a'), baris('ahmad-kmm', 'a'), baris('ahmad-kmm', 'b'), baris('kmm-1', 'a'), { event: 'visit', detail: '', visitor: 'c' }, { event: 'visit', detail: 'asal__ig', visitor: 'd' }];
  assert.deepEqual(hitungKlik(rows), { 'ahmad-kmm': 2, 'kmm-1': 1 });
  assert.deepEqual(hitungKlik(null), {});
});

test('dasbor mitra: lebih dari 1.000 baris tetap terhitung semua, dan gagal dibaca tidak tampil sebagai nol', async () => {
  const semua = Array.from({ length: 1500 }, (_, i) => baris('ahmad', `v${i}`));
  const jawab = (u) => {
    if (!u.includes('/funnel_events')) return [];
    assert.match(u, /detail=eq\.mitra__ahmad&/);
    const dari = Number(u.match(/offset=(\d+)/)[1]);
    return semua.slice(dari, dari + 1000);
  };
  assert.equal((await tiruan(jawab, () => affiliateStats('ahmad'))).klik, 1500);
  assert.equal((await tiruan((u) => (u.includes('/funnel_events') ? [] : []), () => affiliateStats('ahmad'))).klik, 0);
  const gagal = await tiruan((u) => (u.includes('/funnel_events') ? new Response('', { status: 500 }) : []), () => affiliateStats('ahmad'));
  assert.deepEqual([gagal.klik, gagal.signups, gagal.sold], [null, 0, 0]);
});

test('server: hanya kode mitra aktif yang disimpan, link sendiri tidak dihitung', async () => {
  const simpan = [];
  const jawab = (u, o) => {
    if (u.includes('/auth/v1/user')) return { id: 'u1', email: 'uji@x.test', user_metadata: {} };
    if (u.includes('/funnel_events')) { simpan.push(JSON.parse(o.body)[0]); return new Response('', { status: 201 }); }
    if (u.includes('/affiliates')) return /slug=eq\.(ahmad-kmm|kmm-1)&status=eq\.approved/.test(u) ? [{ slug: u.match(/slug=eq\.([a-z0-9-]+)/)[1], member_code: 'MSR-PEMILIK', status: 'approved' }] : [];
    if (u.includes('/members')) return [{ code: 'MSR-PEMILIK' }];
    return [];
  };
  await tiruan(jawab, async () => {
    const { default: handler } = await import('../api/login.js');
    const kirim = async (detail, headers = {}) => {
      const res = { statusCode: 200, setHeader() {}, status(s) { this.statusCode = s; return this; }, json(d) { this.isi = d; return this; }, end() { return this; } };
      await handler({ method: 'POST', query: { action: 'track' }, url: '/api/login?action=track', headers: { 'x-forwarded-for': '10.2.0.1', ...headers }, body: { event: 'mitra', detail, visitor: 'abcdefghijkl1234' } }, res);
      return res.statusCode;
    };
    assert.deepEqual([await kirim('ahmad-kmm'), await kirim('kmm-1')], [200, 200]);
    assert.deepEqual(simpan.map(r => [r.event, r.detail, r.member_code]), [['visit', 'mitra__ahmad-kmm', null], ['visit', 'mitra__kmm-1', null]]);
    assert.equal(await kirim('tidak-ada'), 200);
    assert.equal(await kirim('ahmad-kmm', { authorization: 'Bearer uji' }), 200);
    assert.equal(simpan.length, 2, 'kode asing dan link sendiri tidak disimpan');
    for (const aneh of ['', 'ab', 'Ahmad', 'a__b', 'x'.repeat(40)]) assert.equal(await kirim(aneh), 400, aneh);
  });
});

test('pesan pengingat ke mitra menyebut komisinya, pesan ke peserta lomba tidak', () => {
  const isi = { name: 'Ahmad', url: 'https://talqeeh.id/ajak/ahmad', discount: 54000, base: 199000, commission: 20000 };
  assert.match(mitraFollowUpMessage(isi), /Anda mendapat Rp20\.000 setiap ada yang membeli/);
  assert.doesNotMatch(mitraFollowUpMessage({ ...isi, commission: 0 }), /Anda mendapat/);
  assert.doesNotMatch(mitraFollowUpMessage({ ...isi, piala: { nama: 'KMM', sampai: '1 Januari' } }), /Anda mendapat/);
});
