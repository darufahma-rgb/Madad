import test from 'node:test';
import assert from 'node:assert/strict';
import { nomorSoal, waktuUjian, bobotSoal } from '../src/kertas-ujian.js';

test('nomor soal memakai urutan Arab, lalu angka setelah soal kesepuluh', () => {
  assert.equal(nomorSoal(0), 'السؤال الأول');
  assert.equal(nomorSoal(9), 'السؤال العاشر');
  assert.equal(nomorSoal(10), 'السؤال (١١)');
});

test('waktu dan bobot di kepala kertas', () => {
  assert.equal(waktuUjian(45), '٤٥ دقيقة');
  assert.equal(waktuUjian(0), 'غير محدد');
  assert.equal(bobotSoal({ soal_ar: 'x' }), '(١٠ درجات)');
  assert.equal(bobotSoal({ origin: 'bank' }), '', 'soal Bank Soal punya bobot sendiri');
});
