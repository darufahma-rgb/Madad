// Link ajakan untuk pembeli (api/_lib/buyer-invite.js).
import './jam-lama.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'http://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const { inviteState, slugCandidate, buyerInvite, setPayout, BUYER_CHANNEL } = await import('../api/_lib/buyer-invite.js');
const { slugAllowed } = await import('../api/_lib/affiliates.js');
const { kekeluargaanOf, KEKELUARGAAN, KOMPETISI } = await import('../src/kompetisi-config.js');
const { buyerCaption } = await import('../src/mitra-messages.js');

const program = { open: true, amount: 20000, discount: 54000 };
const member = { code: 'TQ1', name: 'Ahmad Fauzi', status: 'active', tier: 'library' };

test('siapa yang ditawari link', () => {
  const st = (x) => inviteState({ paid: true, program, affiliate: null, ...x });
  assert.equal(st(), 'new');
  assert.equal(st({ paid: false }), null);
  assert.equal(st({ program: { ...program, open: false } }), null);
  assert.equal(st({ affiliate: { status: 'approved', slug: 'ahmad' } }), 'active');
  for (const status of ['pending', 'rejected', 'suspended']) assert.equal(st({ affiliate: { status, slug: 'ahmad' } }), null, status);
  const peserta = { status: 'approved', slug: `${KEKELUARGAAN[0].kode}-3` }, akhir = Date.parse(KOMPETISI.endsAt);
  assert.equal(st({ affiliate: peserta, now: akhir }), null, 'peserta Piala punya link lomba');
  assert.equal(st({ affiliate: peserta, now: akhir + 1000 }), 'active', 'sesudah lomba link-nya jadi link mitra');
});

test('kode link selalu sah dan tidak menyerupai kode peserta Piala', () => {
  assert.equal(slugCandidate('Ahmad Fauzi'), 'ahmad-fauzi');
  for (const nama of ['Ahmad Fauzi', 'محمد', 'A', '', null, 'Admin', 'Muhammad Abdurrahman Al-Banjari', `${KEKELUARGAAN[0].kode} 3`]) {
    for (const i of [0, 1, 2]) for (const r of [0, 0.5, 0.9999]) {
      const s = slugCandidate(nama, i, () => r);
      assert.ok(slugAllowed(s), `${nama} → ${s}`);
      assert.equal(kekeluargaanOf(s), null, s);
    }
  }
});

// Tiruan Supabase: tabel affiliates di memori dengan aturan unik yang sama (member_code dan slug).
const pakai = async (rows, fn, { gagal = null } = {}) => {
  const real = globalThis.fetch;
  const J = (status, body) => new Response(JSON.stringify(body), { status });
  globalThis.fetch = async (u, o = {}) => {
    u = decodeURIComponent(String(u));
    if (u.includes('/affiliates')) {
      if (gagal) return J(gagal, {});
      if (o.method === 'POST') {
        const b = JSON.parse(o.body);
        if (rows.some(x => x.slug === b.slug || x.member_code === b.member_code)) return J(409, {});
        rows.push(b); return J(201, [b]);
      }
      const code = u.match(/member_code=eq\.([^&]+)/)?.[1];
      let hit = rows.filter(x => x.member_code === code);
      if (o.method === 'PATCH') { hit = hit.filter(x => x.payout === ''); hit.forEach(x => Object.assign(x, JSON.parse(o.body))); }
      return J(200, hit);
    }
    if (u.includes('/members?')) return J(200, [{ whatsapp: '+62 812-3456-7890' }]);
    return J(200, []);
  };
  try { return await fn(); } finally { globalThis.fetch = real; }
};

test('melihat saja tidak membuat apa pun; menekan tombol langsung mengaktifkan link', async () => {
  const rows = [];
  const lihat = await pakai(rows, () => buyerInvite(member, { paid: true }));
  assert.deepEqual([lihat.invite.state, lihat.invite.slug, rows.length], ['new', null, 0]);
  const d = await pakai(rows, () => buyerInvite(member, { paid: true, start: true }));
  assert.deepEqual(d.invite, { state: 'active', slug: 'ahmad-fauzi', base: d.invite.base, discount: 54000, commission: 20000 });
  assert.deepEqual([rows[0].status, rows[0].whatsapp, rows[0].payout, rows[0].channel], ['approved', '6281234567890', '', BUYER_CHANNEL]);
});

test('ditekan dua kali: tetap satu link; nama yang sama dapat kode lain', async () => {
  const rows = [{ member_code: 'TQ9', slug: 'ahmad-fauzi', status: 'approved' }];
  const [a, b] = await pakai(rows, () => Promise.all([1, 2].map(() => buyerInvite(member, { paid: true, start: true }))));
  assert.equal(rows.filter(x => x.member_code === 'TQ1').length, 1);
  assert.equal(a.invite.slug, b.invite.slug);
  assert.match(a.invite.slug, /^ahmad-fauzi-\d{4}$/);
});

test('akun gratis tidak bisa membuat link, walau memanggil langsung', async () => {
  const rows = [];
  assert.deepEqual(await pakai(rows, () => buyerInvite({ ...member, tier: 'free' }, { paid: false, start: true })), { ok: true, invite: null });
  assert.equal(rows.length, 0);
});

test('yang dinonaktifkan admin tidak bisa mengaktifkan dirinya lagi', async () => {
  const rows = [{ member_code: 'TQ1', slug: 'ahmad', status: 'suspended', payout: 'DANA 1234567' }];
  assert.equal((await pakai(rows, () => buyerInvite(member, { paid: true, start: true }))).invite, null);
  assert.equal(rows[0].status, 'suspended');
});

test('tabel belum siap: ajakan disembunyikan, menekan tombol memberi galat', async () => {
  assert.equal((await pakai([], () => buyerInvite(member, { paid: true }), { gagal: 404 })).invite, null);
  assert.equal((await pakai([], () => buyerInvite(member, { paid: true, start: true }), { gagal: 500 })).ok, false);
});

test('rekening hanya bisa diisi sekali oleh pemiliknya', async () => {
  const rows = [{ member_code: 'TQ1', slug: 'ahmad', status: 'approved', payout: '' }];
  assert.equal((await pakai(rows, () => setPayout(member, 'dana'))).ok, false);
  assert.equal((await pakai(rows, () => setPayout(member, '  DANA 081234567890   a.n. Ahmad '))).payout, 'DANA 081234567890 a.n. Ahmad');
  const lagi = await pakai(rows, () => setPayout(member, 'BCA 1234567890'));
  assert.equal(lagi.ok, false);
  assert.equal(rows[0].payout, 'DANA 081234567890 a.n. Ahmad');
});

test('pesan ke teman memuat harga dan link di baris sendiri', () => {
  const s = buyerCaption({ url: 'https://talqeeh.id/ajak/ahmad', discount: 54000, base: 199000 });
  assert.match(s, /145rb \(normalnya 199rb\)/);
  assert.match(s, /\nhttps:\/\/talqeeh\.id\/ajak\/ahmad$/);
});
