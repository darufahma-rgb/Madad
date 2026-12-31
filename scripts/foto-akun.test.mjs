/* Foto profil Google di menu akun dan daftar member Admin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fotoGoogle, ukuranFoto, fotoPenuh } from '../src/foto-google.js';

process.env.SUPABASE_URL = 'https://db.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'kunci-uji';
const { fotoMember } = await import('../api/_lib/foto-member.js');
const G = 'https://lh3.googleusercontent.com/a/ACg8uji=s96-c';

test('hanya alamat foto milik Google yang diterima', () => {
  assert.equal(fotoGoogle({ avatar_url: G }), G);
  assert.equal(fotoGoogle({ picture: G }), G);
  for (const buruk of ['http://lh3.googleusercontent.com/a/x', 'https://pelacak.test/a.png', 'https://lh3.googleusercontent.com.pelacak.test/a',
    'https://lh3.googleusercontent.com@pelacak.test/a', 'https://a@lh3.googleusercontent.com/a', 'https://lh3.googleusercontent.com:8443/a',
    'javascript:alert(1)', 'data:image/png;base64,AA', 'bukan alamat', '', 7, { a: 1 }, G + 'x'.repeat(700)]) {
    assert.equal(fotoGoogle({ avatar_url: buruk }), null, String(buruk).slice(0, 60));
  }
  for (const kosong of [undefined, null, {}]) assert.equal(fotoGoogle(kosong), null);
});

test('ukuran foto mengikuti lingkarannya', () => {
  assert.equal(ukuranFoto(G, 36), 'https://lh3.googleusercontent.com/a/ACg8uji=s72-c');
  assert.equal(ukuranFoto('https://lh3.googleusercontent.com/a/tanpa', 36), 'https://lh3.googleusercontent.com/a/tanpa');
});

test('foto penuh tidak dipotong kotak', () => {
  assert.equal(fotoPenuh(G), 'https://lh3.googleusercontent.com/a/ACg8uji=s1024');
  assert.equal(fotoPenuh('https://lh3.googleusercontent.com/a/tanpa'), 'https://lh3.googleusercontent.com/a/tanpa');
});

test('semua halaman akun dibaca, dan hanya id serta alamat foto yang keluar', async () => {
  const akun = Array.from({ length: 1657 }, (_, i) => ({ id: `u${i}`, email: `u${i}@x.test`, user_metadata: i % 50 ? { avatar_url: G, full_name: 'Rahasia' } : {} }));
  const minta = [];
  const ambil = async (alamat, { headers }) => {
    minta.push(alamat); assert.equal(headers.apikey, 'kunci-uji');
    const hal = Number(new URL(alamat).searchParams.get('page'));
    return Response.json({ users: akun.slice((hal - 1) * 1000, hal * 1000) });
  };
  const foto = await fotoMember({ ambil });
  assert.equal(minta.length, 2);
  assert.equal(Object.keys(foto).length, akun.filter(a => a.user_metadata.avatar_url).length);
  assert.equal(foto.u1656, G); assert.equal(foto.u0, undefined);
  assert.doesNotMatch(JSON.stringify(foto), /x\.test|Rahasia/);
});

test('server membatasi isi halaman lebih kecil dari yang diminta: tetap lengkap', async () => {
  const ambil = async (alamat) => {
    const hal = Number(new URL(alamat).searchParams.get('page'));
    return Response.json({ users: Array.from({ length: 450 }, (_, i) => ({ id: `u${i}`, user_metadata: { picture: G } })).slice((hal - 1) * 200, hal * 200) });
  };
  assert.equal(Object.keys(await fotoMember({ ambil })).length, 450);
});

test('Supabase Auth gagal → pesan galat, bukan daftar kosong yang dikira benar', async () => {
  await assert.rejects(fotoMember({ ambil: async () => new Response('{}', { status: 500 }) }), /500/);
});

test('foto member hanya untuk admin yang sudah masuk', () => {
  const kode = fs.readFileSync(new URL('../api/admin-members.js', import.meta.url), 'utf8');
  assert.ok(kode.indexOf('if (!verifyToken(token))') < kode.indexOf("action === 'member-photos'"));
});
