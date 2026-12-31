// Program Mitra: aturan murni di api/_lib/affiliates.js (tanpa Supabase).
import './jam-lama.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAffiliateProgram, AFFILIATE_DEFAULTS, slugFromName, slugAllowed, affiliatePrice,
  canBeReferred, validateApplication, summarizeSales, commissionAmount, commissionLabel, affiliateDiscount,
} from '../api/_lib/affiliates.js';

test('pengaturan program: kosong → bawaan, angka di luar batas ditolak', () => {
  assert.deepEqual(validateAffiliateProgram('').value, AFFILIATE_DEFAULTS);
  assert.deepEqual(AFFILIATE_DEFAULTS, { open: true, amount: 20000, discount: 54000 });
  assert.deepEqual(validateAffiliateProgram({ open: false, amount: '20400', discount: '30400' }).value, { open: false, amount: 20000, discount: 30000 });
  // Pengaturan lama berbentuk persen: persennya diabaikan, komisi jadi rupiah bawaan.
  assert.deepEqual(validateAffiliateProgram({ open: true, percent: 15, discount: 10000 }).value, { open: true, amount: 20000, discount: 10000 });
  assert.ok(validateAffiliateProgram({ amount: 0 }).error);
  assert.ok(validateAffiliateProgram({ amount: 150000 }).error);
  assert.ok(validateAffiliateProgram({ discount: 150000 }).error);
  assert.ok(validateAffiliateProgram('{rusak').error);
});

test('kode tautan dari nama, kode cadangan & bentuk aneh ditolak', () => {
  assert.equal(slugFromName('Ahmad Fauzi'), 'ahmad-fauzi');
  assert.equal(slugFromName('  Zahrā  Al-Mișrī '), 'zahra-al-misri');
  assert.equal(slugFromName('محمد'), '');
  assert.ok(slugAllowed('ahmad-kmm'));
  assert.ok(!slugAllowed('ab'));
  assert.ok(!slugAllowed('talqeeh'));
  assert.ok(!slugAllowed('ahmad--kmm'));
  assert.ok(!slugAllowed('Ahmad'));
});

test('harga & komisi bawaan: 199rb − 54rb = 145rb, mitra Rp20.000, Talqeeh Rp125.000', () => {
  const program = AFFILIATE_DEFAULTS;
  const price = affiliatePrice(199000, affiliateDiscount({}, program));
  assert.equal(price, 145000);
  assert.equal(price - commissionAmount({}, program), 125000);
  assert.equal(commissionLabel({}, program), 'Rp20.000');
});

test('hanya akun yang belum membeli yang bisa diajak', () => {
  assert.ok(canBeReferred({ status: 'active', tier: 'free' }));
  assert.ok(canBeReferred({ status: 'active', tier: 'library', member_type: 'trial' }));
  assert.ok(!canBeReferred({ status: 'active', tier: 'library' }));
  assert.ok(!canBeReferred({ status: 'disabled', tier: 'free' }));
  assert.ok(!canBeReferred(null));
});

test('formulir pendaftaran mitra', () => {
  const ok = validateApplication({ name: 'Ahmad Fauzi', whatsapp: '0812-3456-7890', payout: 'DANA 081234567890 a.n. Ahmad', channel: 'Grup angkatan & story IG' });
  assert.deepEqual(ok.value, { name: 'Ahmad Fauzi', whatsapp: '6281234567890', payout: 'DANA 081234567890 a.n. Ahmad', channel: 'Grup angkatan & story IG', slug: 'ahmad-fauzi' });
  assert.equal(validateApplication({ ...ok.value, slug: 'Ahmad-KMM' }).value.slug, 'ahmad-kmm');
  assert.ok(validateApplication({ ...ok.value, whatsapp: '123' }).error);
  assert.ok(validateApplication({ ...ok.value, payout: 'dana' }).error);
  assert.ok(validateApplication({ ...ok.value, channel: 'grup' }).error);
  assert.ok(validateApplication({ ...ok.value, slug: 'admin' }).error);
  assert.ok(validateApplication({ name: 'محمد', whatsapp: '6281234567890', payout: 'DANA 0812345678', channel: 'grup angkatan kami' }).error);
});

test('ringkasan penjualan mitra', () => {
  const s = summarizeSales(7, [
    { amount: 189000, affiliate_commission: 28350, affiliate_paid_at: '2026-11-01T00:00:00Z', paid_at: '2026-10-30T00:00:00Z' },
    { amount: 189000, affiliate_commission: 28350, affiliate_paid_at: null, paid_at: '2026-11-05T00:00:00Z' },
  ]);
  assert.equal(s.signups, 7);
  assert.equal(s.sold, 2);
  assert.equal(s.earned, 56700);
  assert.equal(s.paid, 28350);
  assert.equal(s.unpaid, 28350);
  assert.equal(s.sales[1].paidOut, false);
});

test('mitra khusus: komisi & potongan sendiri, kosong = ikut program', () => {
  const program = { open: true, amount: 20000, discount: 30000 };
  const khusus = { commission_amount: 25000, buyer_discount: 40000 };
  const biasa = { commission_amount: null, buyer_discount: null };
  assert.equal(commissionAmount(khusus, program), 25000);
  assert.equal(affiliateDiscount(khusus, program), 40000);
  assert.equal(commissionAmount(biasa, program), 20000);
  assert.equal(affiliateDiscount(biasa, program), 30000);
  // Harga lewat tautan mitra sama untuk semua: potongan khusus yang lebih kecil dari bawaan program diabaikan.
  assert.equal(affiliateDiscount({ ...biasa, buyer_discount: 0 }, program), 30000);
  assert.equal(affiliatePrice(199000, affiliateDiscount({ ...biasa, buyer_discount: 30000 }, AFFILIATE_DEFAULTS)), 145000);
});
