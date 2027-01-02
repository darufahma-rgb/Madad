// Pengingat token (src/token-nudge.js): kapan mengajak beli paket / isi ulang.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nudgeKind, nudgeDue, barTampil, FREE_LOW, PAID_LOW } from '../src/token-nudge.js';

const DAY = 86400e3;

test('akun gratis: token gratis hampir/sudah habis → ajak ambil paket; masih banyak → diam', () => {
  assert.equal(nudgeKind({ balance: 2000, hasLibrary: false }), null);
  assert.equal(nudgeKind({ balance: FREE_LOW - 1, hasLibrary: false }), 'free_low');
  assert.equal(nudgeKind({ balance: 0, hasLibrary: false }), 'free_empty');
  assert.equal(nudgeKind({ balance: -50, hasLibrary: false }), 'free_empty');
});

test('pembeli: token menipis/habis → ajak isi ulang', () => {
  assert.equal(nudgeKind({ balance: 40000, hasLibrary: true }), null);
  assert.equal(nudgeKind({ balance: PAID_LOW - 1, hasLibrary: true }), 'paid_low');
  assert.equal(nudgeKind({ balance: 0, hasLibrary: true }), 'paid_empty');
  assert.equal(nudgeKind({ balance: undefined, hasLibrary: true }), null);
});

test('jeda: habis sekali sehari, menipis tiap 2–3 hari; habis tidak ikut tertahan jeda "menipis"', () => {
  const now = 10 * DAY;
  assert.equal(nudgeDue(null, 'paid_low', now), true);
  assert.equal(nudgeDue({ at: now - DAY, kind: 'paid_low' }, 'paid_low', now), false);
  assert.equal(nudgeDue({ at: now - 3 * DAY, kind: 'paid_low' }, 'paid_low', now), true);
  assert.equal(nudgeDue({ at: now - 2 * DAY, kind: 'free_low' }, 'free_low', now), true);
  assert.equal(nudgeDue({ at: now - 3600e3, kind: 'paid_low' }, 'paid_empty', now), true, 'baru habis → langsung diingatkan');
  assert.equal(nudgeDue({ at: now - 3600e3, kind: 'paid_empty' }, 'paid_empty', now), false);
  assert.equal(nudgeDue({ at: now - DAY, kind: 'paid_empty' }, 'paid_empty', now), true);
  assert.equal(nudgeDue(null, null, now), false);
});

test('bar token: menetap selama habis, tidak mengganggu halaman bayar dan game, dan muncul lagi saat menipis berubah jadi habis', () => {
  assert.equal(barTampil({ kind: 'paid_empty', path: '/dashboard', tutup: null }), true);
  assert.equal(barTampil({ kind: null, path: '/dashboard', tutup: null }), false);
  for (const path of ['/gabung?plan=imtihan', '/battle', '/admin', '/onboarding', '/kompetisi']) assert.equal(barTampil({ kind: 'paid_empty', path, tutup: null }), false, path);
  assert.equal(barTampil({ kind: 'paid_low', path: '/maddah', tutup: 'paid_low' }), false);
  assert.equal(barTampil({ kind: 'paid_empty', path: '/maddah', tutup: 'paid_low' }), true);
});
