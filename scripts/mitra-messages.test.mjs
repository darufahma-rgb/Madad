// Naskah WhatsApp Program Mitra (src/mitra-messages.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mitraCaptions, mitraWelcomeMessage, mitraFollowUpMessage, waLink } from '../src/mitra-messages.js';

const url = 'https://talqeeh.id/ajak/mumtazbismillah';

test('caption menyebut harga khusus dan tautan di baris sendiri', () => {
  const caps = mitraCaptions({ url, discount: 54000, base: 199000 });
  assert.equal(caps.length, 3);
  for (const c of caps) {
    assert.ok(c.text.split('\n').includes(url), c.id);
    assert.match(c.text, /145rb \(normalnya 199rb\)/);
  }
  assert.doesNotMatch(mitraCaptions({ url, discount: 0 })[0].text, /normalnya/);
});

test('pesan pembuka admin ke mitra', () => {
  const m = mitraWelcomeMessage({ name: 'Lulu Mumtaz', url, discount: 54000, base: 199000, commission: 20000, payout: 'DANA 0823' });
  assert.match(m, /^assalamualaikum lulu,/);
  assert.match(m, /kamu dapet 20rb tiap ada yang beli/);
  assert.match(m, /transfer ke DANA 0823/);
  assert.ok(m.split('\n').includes(url));
});

test('pesan follow up: tautan, progres, dan caption grup', () => {
  const m = mitraFollowUpMessage({ name: 'Tiara Sabilah', url, discount: 54000, commission: 20000, signups: 3, sold: 2, unpaid: 40000 });
  assert.match(m, /^assalamualaikum tiara,/);
  assert.ok(m.split('\n').includes(url));
  assert.match(m, /3 akun daftar dan 2 beli paket imtihan, komisi kamu 40rb/);
  const kosong = mitraFollowUpMessage({ name: 'Alex', url, discount: 54000, commission: 0 });
  assert.match(kosong, /belum dipakai/);
  assert.doesNotMatch(kosong, /kamu dapet/);
});

test('wa.me: nomor 08 jadi 628, tanpa nomor = pilih kontak', () => {
  assert.equal(waLink('hai', '0812-345'), 'https://wa.me/62812345?text=hai');
  assert.equal(waLink('a b'), 'https://wa.me/?text=a%20b');
});
