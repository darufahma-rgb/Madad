import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { namaPelajar, muatkan, gambarSyahadah } from '../src/syahadah.js';
import { predikat, kodeSyahadah, gambarSyahadahPapan, KIRI, LEBAR_KOLOM } from '../src/syahadah-boardgame.js';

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

test('Boardgame: predikat dari persen benar, minimal enam jawaban', () => {
  const nama = (b, j) => predikat(b, j).nama;
  assert.equal(nama(12, 12), 'Mumtaz'); assert.equal(nama(8, 10), 'Jayyid Jiddan'); assert.equal(nama(7, 10), 'Jayyid'); assert.equal(nama(5, 10), 'Maqbul');
  assert.equal(nama(4, 10), null); assert.equal(nama(5, 5), null, 'lima soal belum cukup'); assert.deepEqual(predikat(0, 0), { persen: 0, nama: null, bintang: 0 });
});

test('Boardgame: kode syahadah tetap untuk permainan yang sama dan beda untuk yang lain', () => {
  const a = kodeSyahadah('nahwu', 8, 12, 1000);
  assert.match(a, /^TBG-[0-9A-Z]{7}$/); assert.equal(kodeSyahadah('nahwu', 8, 12, 1000), a); assert.notEqual(kodeSyahadah('nahwu', 8, 12, 1001), a);
});

test('Boardgame: syahadah memuat nama, materi, hasil, dan penegasan bukan ijazah; nama panjang tetap muat', () => {
  const tulis = (s, x = {}) => Object.entries(x).reduce((a, [k, v]) => a.replace(`{${k}}`, v), s);
  for (const nama of ['Ahmad Fauzi', 'Muhammad Abdurrahman '.repeat(4).trim(), 'أحمد فوزي']) for (const [benar, jawab] of [[10, 12], [2, 12]]) {
    const k = kanvas(), hasil = predikat(benar, jawab);
    assert.equal(gambarSyahadahPapan(k.canvas, { nama, materi: "Bab Fa'il (Nahwu)", hasil, benar, jawab, urutan: 1, pemain: 4, tanggal: '27 Desember 2026', kode: 'TBG-0000001', t: tulis }), true);
    const ada = (q) => k.teks.find(x => x.s.includes(q));
    for (const q of [nama, "Bab Fa'il", `${benar} dari ${jawab}`, 'Urutan 1', '27 Desember 2026', 'TBG-0000001', 'bukan ijazah']) assert.ok(ada(q), `${q} tidak tertulis`);
    assert.ok(ada(hasil.nama || 'SYAHADAH KEIKUTSERTAAN'));
    const n = ada(nama); k.ctx.font = n.font; assert.ok(k.ctx.measureText(nama).width <= LEBAR_KOLOM, 'nama keluar kolom'); assert.equal(n.x, KIRI);
  }
});
