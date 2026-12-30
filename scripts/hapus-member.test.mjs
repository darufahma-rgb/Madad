/* Akun yang pernah membayar tidak bisa dihapus dari Admin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tolakHapusPembeli } from '../api/_lib/hapus-member.js';

const db = (pembeli, jejak = [], penukar = null) => async (path) => {
  if (path.startsWith('group_codes?')) return penukar ? { status: 200, data: penukar.filter(c => path.includes(`"${c}"`)).map(redeemed_by => ({ redeemed_by })) } : { status: 404, data: null };
  jejak.push(path);
  return { status: 200, data: pembeli.filter(c => path.includes(`"${c}"`)).map(member_code => ({ member_code })) };
};

test('akun yang belum pernah membayar boleh dihapus', async () => {
  const jejak = [];
  assert.equal(await tolakHapusPembeli(db(['MSR-LAIN-0001'], jejak), ['MSR-AAAA-0001', 'MSR-AAAA-0002']), null);
  assert.match(jejak[0], /status=eq\.paid&amount=gt\.0/);   // tagihan gagal dan kupon gratis tidak dihitung
});

test('satu pembeli ditolak, dan hapus massal batal seluruhnya', async () => {
  const satu = await tolakHapusPembeli(db(['MSR-AAAA-0001']), ['MSR-AAAA-0001']);
  assert.equal(satu.status, 409);
  assert.match(satu.error, /pernah membayar.*Disable/);
  const massal = await tolakHapusPembeli(db(['MSR-AAAA-0001']), ['MSR-AAAA-0002', 'MSR-AAAA-0001']);
  assert.equal(massal.status, 409);
  assert.match(massal.error, /Belum ada yang dihapus\. 1 member pernah membayar: MSR-AAAA-0001\./);
});

test('yang aktif dari kode rombongan juga tidak bisa dihapus', async () => {
  assert.equal((await tolakHapusPembeli(db([], [], ['MSR-TEMAN-001']), ['MSR-TEMAN-001'])).status, 409);
  assert.equal(await tolakHapusPembeli(db([], [], ['MSR-TEMAN-001']), ['MSR-AAAA-0002']), null);
});

test('500 kode diperiksa semuanya, termasuk yang terakhir', async () => {
  const kode = Array.from({ length: 500 }, (_, i) => `MSR-UJI-${String(i).padStart(4, '0')}`), jejak = [];
  assert.equal((await tolakHapusPembeli(db([kode[499]], jejak), kode)).status, 409);
  assert.equal(jejak.length, 5);
});

test('riwayat pembayaran tidak terbaca → tidak ada yang dihapus', async () => {
  for (const gagal of [async () => ({ status: 500, data: null }), async () => { throw new Error('putus'); }, async () => ({ status: 200, data: 'rusak' })]) {
    assert.equal((await tolakHapusPembeli(gagal, ['MSR-AAAA-0001'])).status, 503);
  }
});

test('Admin memeriksanya sebelum menghapus apa pun', () => {
  const kode = fs.readFileSync(new URL('../api/admin-members.js', import.meta.url), 'utf8');
  const isi = kode.slice(kode.indexOf('async function deleteMembers'));
  assert.ok(isi.indexOf('tolakHapusPembeli(') > 0 && isi.indexOf('tolakHapusPembeli(') < isi.indexOf("'DELETE'"));
});
