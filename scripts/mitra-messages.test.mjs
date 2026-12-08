// Naskah WhatsApp Program Mitra (src/mitra-messages.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mitraCaptions, mitraWelcomeMessage, waLink } from '../src/mitra-messages.js';

const url = 'https://talqeeh.id/ajak/mumtazbismillah';

test('caption menyebut harga khusus dan tautan di baris sendiri', () => {
  const caps = mitraCaptions({ url, discount: 30000, base: 199000 });
  assert.equal(caps.length, 3);
  for (const c of caps) {
    assert.ok(c.text.split('\n').includes(url), c.id);
    assert.match(c.text, /169rb \(normalnya 199rb\)/);
  }
  assert.doesNotMatch(mitraCaptions({ url, discount: 0 })[0].text, /normalnya/);
});

test('pesan pembuka admin ke mitra', () => {
  const m = mitraWelcomeMessage({ name: 'Lulu Mumtaz', url, discount: 30000, base: 199000, commission: 20000, payout: 'DANA 0823' });
  assert.match(m, /^assalamualaikum lulu,/);
  assert.match(m, /kamu dapet 20rb tiap ada yang beli/);
  assert.match(m, /transfer ke DANA 0823/);
  assert.ok(m.split('\n').includes(url));
});

test('wa.me: nomor 08 jadi 628, tanpa nomor = pilih kontak', () => {
  assert.equal(waLink('hai', '0812-345'), 'https://wa.me/62812345?text=hai');
  assert.equal(waLink('a b'), 'https://wa.me/?text=a%20b');
});
