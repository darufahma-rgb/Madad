import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buangKopTalqeeh } from '../src/kop-talqeeh.js';
import { modelKitab } from '../src/talkhis-cetak.js';
import { FONT_KITAB } from '../src/talkhis-doc.js';

const CATATAN = 'Talkhis ini disusun oleh Talqeeh (talqeeh.id). Nomor halaman (ص) merujuk ke kitab asli. Ini alat bantu\nbelajar, bukan pengganti muqarrar dan bukan terbitan resmi kuliah.';
const KAKI = 'Talkhis ini disusun oleh Talqeeh · talqeeh.id';
const ISI = 'تاريخ الأدب: علم يدرس حياة الأدب وتطوره عبر العصور.';

test('halaman yang hanya memuat kop dan kaki halaman dilaporkan kosong', () => {
  assert.equal(buangKopTalqeeh(`Talqeeh\n${KAKI}\n${CATATAN}`).kosong, true);
  assert.equal(buangKopTalqeeh(`Talqeeh ${KAKI} ${CATATAN.replace('\n', ' ')}`).kosong, true);
  assert.equal(buangKopTalqeeh(`Talqeeh ${KAKI} ٢`).kosong, true);
});

test('isi halaman tetap utuh setelah kop dibuang, dari lapisan teks maupun hasil baca AI', () => {
  const teks = buangKopTalqeeh(`Talqeeh\nتلخيص الأدب (بنات) · الفرقة الرابعة\n${KAKI} ٣\n${ISI}`);
  assert.deepEqual([teks.text, teks.kop, teks.kosong], [ISI, true, false]);
  assert.equal(buangKopTalqeeh(`Talqeeh\nتَلْخِيصُ الأدب · الفرقة الرابعة\n\n${ISI}\n\n[hlm] ٣\n\n[hamisy] ${KAKI}`).text, ISI);
  assert.equal(buangKopTalqeeh(`Talqeeh \u0000 هع\u0000\u0000ار \u0000ال\n${KAKI} ٣\n${ISI}`).text, ISI);
  assert.equal(buangKopTalqeeh(`Talqeeh\n${CATATAN}\n${ISI}\n${KAKI}`).text, ISI);
});

test('halaman ajakan dibuang; teks lain tidak disentuh', () => {
  assert.deepEqual(buangKopTalqeeh('Mau talkhis untuk maddah lain?\nDaftarnya gratis.\ntalqeeh.id').ajakan, true);
  for (const t of [ISI, `Talqeeh\n${ISI}\n٣`, 'Catatan kuliah saya\n12', '']) assert.deepEqual(buangKopTalqeeh(t), { text: t, kop: false, ajakan: false, kosong: false });
});

test('PDF talkhis memakai Noto Naskh statis dari situs sendiri, bukan versi variable Google Fonts', () => {
  assert.doesNotMatch(FONT_KITAB, /Noto/);
  const css = modelKitab({ slug: 'adab-syariah-4', tingkat: 4 }, '## x\n### y', { asal: 'https://contoh.test' }).css;
  for (const f of css.match(/NotoNaskhArabic-\w+\.ttf/g)) {
    const buf = fs.readFileSync(new URL(`../public/assets/fonts/${f}`, import.meta.url));
    const tabel = Array.from({ length: buf.readUInt16BE(4) }, (_, i) => buf.toString('latin1', 12 + i * 16, 16 + i * 16));
    assert.ok(tabel.includes('glyf') && !tabel.includes('fvar'), f);
  }
  assert.equal(css.match(/NotoNaskhArabic-\w+\.ttf/g).length, 2);
});
