import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

process.env.SUPABASE_URL = 'https://uji.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'kunci-uji';
const G = await import('../api/_lib/piala-grup.js');
const LINK = 'https://chat.whatsapp.com/ContohKodeGrup12345', MAIN = Date.parse('2027-01-06T10:00:00Z');

// Database tiruan: peserta Piala Boardgame, mitra/peserta lomba lama, dan link yang tersimpan.
const pasang = ({ peserta = [], mitra = [], gagal } = {}) => {
  const db = { simpan: [] };
  globalThis.fetch = async (url, o = {}) => {
    const u = String(url), kode = decodeURIComponent((u.match(/member_code=eq\.([^&]+)/) || [])[1] || ''); let out = [];
    if (gagal) return new Response('{}', { status: 500 });
    if (u.includes('/app_settings')) { if (o.method === 'POST') { db.simpan.push(...JSON.parse(o.body)); return new Response('', { status: 201 }); } out = db.simpan.slice(-1); }
    else if (u.includes('/piala_peserta')) out = peserta.filter(x => x.member_code === kode);
    else if (u.includes('/affiliates')) out = mitra.filter(x => x.member_code === kode);
    return new Response(JSON.stringify(out), { status: 200 });
  };
  return db;
};

test('hanya link undangan grup WhatsApp yang diterima', () => {
  assert.equal(G.rapikanLink(`  ${LINK}?mode=ac_t `), LINK); assert.equal(G.rapikanLink('chat.whatsapp.com/invite/ContohKodeGrup12345'), LINK);
  for (const x of ['', null, 'https://wa.me/628123', 'https://chat.whatsapp.com.jahat.id/ContohKodeGrup12345', 'https://jahat.id/?x=chat.whatsapp.com/ContohKodeGrup12345', 'javascript:alert(1)', 'https://chat.whatsapp.com/pendek']) assert.equal(G.rapikanLink(x), null, String(x));
});

test('link hanya dikirim ke peserta: Piala Boardgame dan lomba kekeluargaan, bukan akun lain, yang gugur, atau mitra biasa', async () => {
  const db = pasang({ peserta: [{ member_code: 'A', gugur: false }, { member_code: 'B', gugur: true }], mitra: [{ member_code: 'C', slug: 'kmm-3', status: 'approved' }, { member_code: 'D', slug: 'toko-kitab', status: 'approved' }, { member_code: 'E', slug: 'kmm-4', status: 'rejected' }, { member_code: 'B', slug: 'ksw-1', status: 'approved' }] });
  assert.deepEqual(await G.pialaGrupSimpan({ link: LINK }), { ok: true, link: LINK }); assert.equal(db.simpan[0].key, 'pialaGrup');
  const link = async (code, now = MAIN) => (await G.pialaGrup({ code }, now)).link;
  assert.equal(await link('A'), LINK); assert.equal(await link('C'), LINK);
  for (const x of ['B', 'D', 'E', 'Z']) assert.equal(await link(x), null, x);
  assert.equal(await link('A', Date.parse('2027-01-20T10:00:00Z')), null, 'Piala sudah selesai');
});

test('admin: link salah ditolak, link kosong mematikan pengumuman, gagal simpan dilaporkan', async () => {
  const db = pasang({ peserta: [{ member_code: 'A', gugur: false }] });
  assert.equal((await G.pialaGrupSimpan({ link: 'https://t.me/grup' })).ok, false); assert.equal(db.simpan.length, 0);
  assert.deepEqual(await G.pialaGrupSimpan({ link: ' ' }), { ok: true, link: null }); assert.equal(db.simpan[0].value, ''); assert.equal((await G.pialaGrup({ code: 'A' }, MAIN)).link, null);
  pasang({ gagal: true }); assert.equal((await G.pialaGrupSimpan({ link: LINK })).ok, false);
});

test('link grupnya tidak pernah ditulis di kode, karena repo ini terbuka', () => {
  for (const f of ['api/_lib/piala-grup.js', 'src/piala-grup.jsx', 'src/piala-admin.jsx', 'src/piala-config.js']) assert.doesNotMatch(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /chat\.whatsapp\.com\/[A-Za-z0-9]{15,}/, f);
});
