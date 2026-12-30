// Token hadiah untuk yang mencoba Muraja'ah (api/_lib/hadiah-murajaah.js). Jalankan: node --test scripts/hadiah-murajaah.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { beriHadiahMurajaah, cukupDicoba, tawaranMurajaah } from '../api/_lib/hadiah-murajaah.js';
import { HADIAH_MURAJAAH, hadiahBerlaku } from '../src/hadiah-murajaah.js';

const now = Date.parse('2027-01-02T08:00:00Z');
const siapkan = (ubah = {}) => {
  const buku = new Map();
  let kuota = 0;
  const deps = {
    tokensOn: async () => true,
    sudah: async (code) => buku.has(code),
    kuota: async () => { kuota++; return true; },
    beri: async (code) => { buku.set(code, (buku.get(code) || 0) + HADIAH_MURAJAAH.tokens); return { balance: 7000, granted: HADIAH_MURAJAAH.tokens }; },
    ...ubah,
  };
  return { buku, deps, kuota: () => kuota, beri: (x = {}) => beriHadiahMurajaah('MSR-1', { ditandai: 5, tersedia: 20, now, deps, ...x }) };
};

test('lima hafalan ditandai → 5.000 token, sekali saja per akun', async () => {
  const s = siapkan();
  assert.equal(await s.beri({ ditandai: 4 }), null);
  assert.deepEqual(await s.beri(), { status: 'ok', tokens: 5000, balance: 7000 });
  assert.equal(await s.beri({ ditandai: 10 }), null);
  assert.equal(s.buku.get('MSR-1'), 5000);
  assert.equal(s.kuota(), 1, 'jatah harian tidak terpakai oleh yang belum atau sudah dapat');
});

test('materi yang isinya kurang dari lima tetap bisa dapat', () => {
  assert.equal(cukupDicoba(2, 3), false);
  assert.equal(cukupDicoba(3, 3), true);
  assert.equal(cukupDicoba(0, 0), false);
});

test('berhenti sendiri sesudah 18 Januari waktu Kairo', async () => {
  assert.equal(hadiahBerlaku(Date.parse('2027-01-18T21:00:00Z')), true);
  const lewat = Date.parse('2027-01-18T22:00:00Z');
  assert.equal(hadiahBerlaku(lewat), false);
  const s = siapkan();
  assert.equal(await s.beri({ now: lewat }), null);
  assert.equal(await tawaranMurajaah('MSR-1', { now: lewat, deps: s.deps }), null);
});

test('jatah hari itu penuh, atau pemberiannya gagal: tidak dianggap sudah dapat', async () => {
  const penuh = siapkan({ kuota: async () => false });
  assert.deepEqual(await penuh.beri(), { status: 'penuh' });
  assert.equal((await tawaranMurajaah('MSR-1', { now, deps: penuh.deps })).tokens, 5000);
  assert.deepEqual(await siapkan({ beri: async () => null }).beri(), { status: 'gagal' });
  assert.deepEqual(await siapkan({ beri: async () => ({ balance: 0, missing: true }) }).beri(), { status: 'gagal' });
});

test('database bermasalah tidak menggagalkan muraja\'ah', async () => {
  const s = siapkan({ sudah: async () => { throw new Error('500'); } });
  assert.equal(await s.beri(), null);
  assert.equal(await tawaranMurajaah('MSR-1', { now, deps: s.deps }), null);
  assert.equal(await siapkan({ tokensOn: async () => false }).beri(), null);
});
