import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { namaPelajar, muatkan, gambarSyahadah } from '../src/syahadah.js';

// Kanvas tiruan: lebar huruf = 0,6 x ukurannya. Semua yang digambar dicatat.
const kanvas = () => {
  const teks = [], kotak = [];
  const ctx = new Proxy({ font: '' }, {
    get: (o, k) => k in o ? o[k]
      : k === 'measureText' ? (s) => ({ width: s.length * 0.6 * Number(/(\d+)px/.exec(o.font)[1]) })
      : k === 'fillText' ? (s, x, y) => teks.push({ s, x, y, font: o.font })
      : k === 'strokeRect' ? (x, y, w, h) => kotak.push({ x, y, w, h })
      : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {},
  });
  return { canvas: { getContext: () => ctx }, ctx, teks, kotak };
};
const t = (s) => s;

test('nama di syahadah diambil dari akun yang login', () => {
  assert.equal(namaPelajar({ name: '  Ahmad   Fauzi ' }, null), 'Ahmad Fauzi');
  assert.equal(namaPelajar({ name: 'Ahmad' }, { school: 'azhar' }), 'Ahmad');   // profil belajar memang tidak punya nama
  assert.equal(namaPelajar(null, null), '');
});

test('syahadah memuat nama, materi, dan predikat; kotaknya membungkus predikat tanpa menyentuh stempel', () => {
  const k = kanvas();
  assert.equal(gambarSyahadah(k.canvas, { nama: 'Ahmad Fauzi', materi: 'Bab Fa\'il (Nahwu)', predikat: "MUMTAZ MA'A MARTABAH ASY-SYARAF ★★★", t }), true);
  assert.ok(k.teks.some(x => x.s === 'Ahmad Fauzi'));
  assert.ok(k.teks.some(x => x.s === "Bab Fa'il (Nahwu)"));
  const p = k.teks.find(x => x.s.startsWith('PREDIKAT:'));
  k.ctx.font = p.font;
  const lebar = k.ctx.measureText(p.s).width, kotak = k.kotak.at(-1);
  assert.ok(kotak.w >= lebar + 40, 'teks predikat keluar kotak');
  assert.ok(kotak.y + kotak.h < 555, 'kotak menyentuh stempel');
  assert.ok(p.y > kotak.y && p.y < kotak.y + kotak.h);
});

test('nama yang sangat panjang dikecilkan supaya muat', () => {
  const { ctx } = kanvas();
  assert.ok(muatkan(ctx, 'Muhammad Abdurrahman '.repeat(4), 1000, 38) <= 1000);
  assert.ok(/bold \d\dpx/.test(ctx.font));
});

test('Arena Imtihan tidak lagi mengambil nama dari profil belajar', () => {
  const src = fs.readFileSync(new URL('../src/pages/battle-page.jsx', import.meta.url), 'utf8');
  assert.ok(!src.includes('profile?.name') && !src.includes('profile.name'));
});
