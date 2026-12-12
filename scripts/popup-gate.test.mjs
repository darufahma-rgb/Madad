// Pengatur pop-up otomatis (src/popup-gate.js): paling banyak satu per kunjungan, prioritas tertinggi menang.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestPopup, withdrawPopup, claimPopup, popupGranted, POPUP_PRIORITY, _resetPopupGate } from '../src/popup-gate.js';

const wait = (ms) => new Promise(r => setTimeout(r, ms));

test('beberapa pop-up mengajukan diri → hanya yang paling dekat ke pembelian yang tampil', async () => {
  _resetPopupGate();
  requestPopup('community', POPUP_PRIORITY.community);
  requestPopup('tokenNews', POPUP_PRIORITY.tokenNews);
  requestPopup('coupon', POPUP_PRIORITY.coupon);
  assert.equal(popupGranted(), null, 'menunggu jeda singkat dulu supaya yang datang belakangan tetap ikut dibandingkan');
  await wait(1700);
  assert.equal(popupGranted(), 'tokenNews');
});

test('setelah satu pop-up dapat giliran, yang datang belakangan tidak ikut muncul di kunjungan yang sama', async () => {
  _resetPopupGate();
  requestPopup('coupon', POPUP_PRIORITY.coupon);
  await wait(1700);
  requestPopup('offer', POPUP_PRIORITY.offer);
  await wait(1700);
  assert.equal(popupGranted(), 'coupon');
});

test('yang sudah tidak memenuhi syarat sebelum giliran dibagi tidak dipilih', async () => {
  _resetPopupGate();
  requestPopup('offer', POPUP_PRIORITY.offer);
  requestPopup('community', POPUP_PRIORITY.community);
  withdrawPopup('offer');
  await wait(1700);
  assert.equal(popupGranted(), 'community');
});

test('undangan mitra (datang dari tautan) langsung mengambil giliran, kecuali giliran sudah terpakai', async () => {
  _resetPopupGate();
  assert.equal(claimPopup('mitra'), true);
  assert.equal(popupGranted(), 'mitra');
  requestPopup('tokenNews', POPUP_PRIORITY.tokenNews);
  await wait(1700);
  assert.equal(popupGranted(), 'mitra');
  _resetPopupGate();
  requestPopup('coupon', POPUP_PRIORITY.coupon);
  await wait(1700);
  assert.equal(claimPopup('mitra'), false);
});

test('urutan prioritas: harga khusus > kabar token > kupon > testimoni > pengumuman > komunitas', () => {
  const p = POPUP_PRIORITY;
  assert.ok(p.mitra > p.offer && p.offer > p.tokenNews && p.tokenNews > p.coupon && p.coupon > p.testimonial && p.testimonial > p.tokenAnnounce && p.tokenAnnounce > p.community);
});
