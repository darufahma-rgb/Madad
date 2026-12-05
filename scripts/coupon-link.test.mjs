import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'http://localhost';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
const { couponLinkToken, couponLinkValid } = await import('../api/_lib/offer.js');

test('token tautan kupon terikat ke satu akun', () => {
  const t = couponLinkToken('MSR-E9EV-KMJ7');
  assert.match(t, /^[0-9a-f]{24}$/);
  assert.equal(couponLinkValid('msr-e9ev-kmj7', t), true);
  assert.equal(couponLinkValid('MSR-LAIN', t), false);
  assert.equal(couponLinkValid('MSR-E9EV-KMJ7', 'x'.repeat(24)), false);
  assert.equal(couponLinkValid('MSR-E9EV-KMJ7', ''), false);
});
