import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanUsername, validUsername, validLink, submitChallenge, CHALLENGE } from '../api/_lib/challenge.js';

test('challenge: hadiah 25.000 token, tag @talqeeh', () => {
  assert.equal(CHALLENGE.tokens, 25000);
  assert.equal(CHALLENGE.handle, '@talqeeh');
});

test('username Instagram dirapikan dan dicek', () => {
  assert.equal(cleanUsername(' @Daru.Fahma '), 'daru.fahma');
  assert.equal(cleanUsername('https://www.instagram.com/talqeeh/'), 'talqeeh');
  assert.equal(validUsername('daru.fahma'), true);
  assert.equal(validUsername('ada spasi'), false);
  assert.equal(validUsername(''), false);
});

test('link harus link Instagram; kosong boleh (story)', () => {
  assert.equal(validLink(''), true);
  assert.equal(validLink('https://www.instagram.com/reel/C1abcDEF/'), true);
  assert.equal(validLink('https://instagram.com/stories/talqeeh/3312'), true);
  assert.equal(validLink('https://tiktok.com/@x/video/1'), false);
  assert.equal(validLink('instagram.com/reel/x'), false);
});

test('kiriman dicek sebelum menyentuh database', async () => {
  const m = { code: 'M1', status: 'active' };
  assert.match((await submitChallenge(null, {})).error, /Masuk/);
  assert.match((await submitChallenge(m, { ig_username: 'ada spasi' })).error, /username/);
  assert.match((await submitChallenge(m, { ig_username: 'daru', kind: 'reels' })).error, /link reels/);
  assert.match((await submitChallenge(m, { ig_username: 'daru', kind: 'story', link: 'https://x.com/a' })).error, /link Instagram/);
});
