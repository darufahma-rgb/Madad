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

test('pesan follow up mitra: singkat, tautan, nomor admin, situs', () => {
  const m = mitraFollowUpMessage({ name: 'tiara sabilah', url, discount: 54000, base: 199000 });
  assert.match(m, /^Assalamu'alaikum Tiara,/);
  assert.ok(m.split('\n').includes(url));
  assert.match(m, /Rp145\.000 \(normal Rp199\.000\)/);
  assert.match(m, /talqeeh\.id\nAdmin: \+62 813 1150 6025/);
  assert.doesNotMatch(m, /kompetisi|komisi/);
});

test('pesan follow up peserta Piala: ajak kumpulkan poin untuk kekeluargaan', () => {
  const m = mitraFollowUpMessage({ name: 'Dwi Muhammad Basit', url, discount: 54000, piala: { nama: 'KPMJB', sampai: '1 Januari' } });
  assert.match(m, /mewakili KPMJB/);
  assert.match(m, /menambah poin untuk KPMJB/);
  assert.match(m, /sampai 1 Januari/);
  assert.match(m, /talqeeh\.id\/kompetisi\nAdmin: \+62 813 1150 6025/);
  assert.ok(m.split('\n').includes(url));
  assert.doesNotMatch(m, /Rp145/);
});

test('wa.me: nomor 08 jadi 628, tanpa nomor = pilih kontak', () => {
  assert.equal(waLink('hai', '0812-345'), 'https://wa.me/62812345?text=hai');
  assert.equal(waLink('a b'), 'https://wa.me/?text=a%20b');
});
