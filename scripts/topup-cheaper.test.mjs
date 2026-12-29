import test from 'node:test';
import assert from 'node:assert/strict';
import { topupCheaper, bestTopup } from '../src/token-nudge.js';
import { priceAngles, valueStack } from '../src/offer-value.js';
import { DEFAULT_TOKENS } from '../api/_lib/tokens.js';

test('tulisan "lebih hemat" di toko token mengikuti harga yang tampil', () => {
  const { addons, packs } = DEFAULT_TOKENS;
  // Harga katalog: semua isi ulang lebih murah per token daripada paket, walau isi ulang bulanan paket dihitung penuh.
  assert.equal(topupCheaper(addons, packs), true);
  // Paket dengan harga khusus (Rp149.000 = 100.000 token) lebih murah: klaimnya hilang.
  const promo = packs.map(p => (p.id === 't199' ? { ...p, price: 149000, tokens: 100000 } : p));
  assert.equal(topupCheaper(addons, promo), false);
  // Satu isi ulang saja yang lebih mahal sudah cukup untuk tidak mengklaim.
  assert.equal(topupCheaper([...addons, { price: 100000, tokens: 10000 }], packs), false);
  assert.equal(topupCheaper([], packs), false);
  assert.equal(topupCheaper(addons, []), false);
});

test('isi ulang paling hemat: hematnya dihitung dari harga isi ulang lain', () => {
  // 140.000 token dengan harga Isi Ulang Ringan (Rp60.000 per 35.000) = Rp240.000.
  assert.deepEqual(bestTopup(DEFAULT_TOKENS.addons), { id: 'r199', saving: 41000, ref: 'Isi Ulang Ringan' });
  assert.equal(bestTopup([DEFAULT_TOKENS.addons[0]]), null);
  assert.equal(bestTopup([{ id: 'a', price: 10000, tokens: 1000 }, { id: 'b', price: 20000, tokens: 2000 }]), null);
});

test('sudut pandang harga Paket Imtihan memakai angka asli dan tidak dibulatkan ke arah yang menguntungkan kita', () => {
  const [small, pack] = DEFAULT_TOKENS.packs;
  const guide = { chat: 180, generate: 1056, ocr: 200, talkhis: 27000 };
  const a = priceAngles({ pack, small, price: 199000, guide });
  assert.equal(a.perDay, 3400);              // 199.000 / 60 = 3.317, dibulatkan ke atas
  assert.equal(a.gap, 99000);
  assert.equal(a.times, 3);                  // 110.000 / 35.000 = 3,14, dibulatkan ke bawah
  // Materi yang dijanjikan benar-benar muat di token bulan pertama, sesudah 100 tanya tutor dan 1 talkhis.
  assert.ok(a.sets >= 1 && a.sets * (30 * 200 + 3 * 1056) + 100 * 180 + 27000 <= pack.tokens);
  // Paket kecil lebih mahal atau isinya sama: tidak ada klaim kelipatan.
  assert.equal(priceAngles({ pack, small, price: 90000, guide }).times, null);
  assert.equal(priceAngles({ pack: small, small, price: 199000, guide }).perDay, null);
  assert.equal(priceAngles({ pack: small, small, price: 199000, guide }).sets, 0);
  assert.equal(valueStack({ pack, addons: DEFAULT_TOKENS.addons, libraryPrice: 63000, price: 199000 }).saving, 39000);
});
