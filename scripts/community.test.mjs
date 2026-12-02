import test from 'node:test';
import assert from 'node:assert/strict';
import { communityStatus, claimCommunity, COMMUNITY } from '../api/_lib/community.js';

const member = { code: 'TQ1', status: 'active' };
const mk = (o = {}) => {
  const s = { saved: null, granted: 0, ...o };
  return {
    s,
    deps: {
      tokensOn: async () => s.on !== false,
      claimed: async () => !!s.claimed,
      whatsappOf: async () => s.wa || '',
      saveWhatsapp: async (_, wa) => { s.saved = wa; return true; },
      numberUsedByOther: async () => !!s.used,
      underCap: async () => s.cap !== false,
      grant: async () => { s.granted++; return { balance: 7000 }; },
    },
  };
};

test('klaim berhasil: nomor dirapikan, tersimpan, token diberikan sekali', async () => {
  const { s, deps } = mk();
  const r = await claimCommunity(member, '0812 3456 7890', deps);
  assert.deepEqual([r.ok, r.status, r.tokens], [true, 'ok', COMMUNITY.tokens]);
  assert.equal(s.saved, '6281234567890'); assert.equal(s.granted, 1);
});

test('sudah pernah klaim → tidak diberi lagi', async () => {
  const { s, deps } = mk({ claimed: true });
  assert.equal((await claimCommunity(member, '0812 3456 7890', deps)).status, 'already');
  assert.equal(s.granted, 0);
});

test('nomor tidak valid, nomor sudah dipakai akun lain, dan batas harian menolak klaim', async () => {
  for (const [opt, input, status] of [[{}, 'abc', 'invalid'], [{ used: true }, '0812 3456 7890', 'number_used'], [{ cap: false }, '0812 3456 7890', 'cap']]) {
    const { s, deps } = mk(opt);
    assert.equal((await claimCommunity(member, input, deps)).status, status);
    assert.equal(s.granted, 0);
  }
});

test('nomor yang sudah tersimpan di akun tidak perlu diisi lagi', async () => {
  const { s, deps } = mk({ wa: '6281234567890' });
  assert.equal((await communityStatus(member, deps)).hasWhatsapp, true);
  assert.equal((await claimCommunity(member, '', deps)).status, 'ok');
  assert.equal(s.granted, 1);
});

test('model token tidak berlaku → tidak ada pop-up dan tidak ada klaim; bukan anggota ditolak', async () => {
  const off = mk({ on: false }).deps;
  assert.equal((await communityStatus(member, off)).claimed, true);
  assert.equal((await claimCommunity(member, '0812 3456 7890', off)).status, 'unavailable');
  assert.equal((await claimCommunity({ code: 'X', status: 'blocked' }, '0812 3456 7890', mk().deps)).status, 'no_member');
});

test('tautan grup hanya untuk grup WhatsApp', () => {
  assert.match(COMMUNITY.link, /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/);
});
