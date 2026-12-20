import test from 'node:test';
import assert from 'node:assert/strict';
import { bagianBagan, baganKuliah, gabungBagan, pisahBagan, untukCetak } from '../src/talkhis-kuliah.js';
import { handleLiveBagan, lectureBaganPrompt, KULIAH_BAGAN_MAX } from '../api/_lib/ai-partner/talkhis-bagan.js';
import { talkhisDocHtml } from '../src/talkhis-doc.js';
import { baganDocHtml } from '../src/bagan-doc.js';
import { modelPengguna } from '../src/talkhis-cetak.js';

const TREE = ':::tree Pembagian ilmu\n- Tashawwur | memahami tanpa menghukumi\n- Tashdiq | memahami disertai hukum\n:::';
const MD = "## Inti Kuliah\n- **Ilmu** terbagi dua\n↳ terjemah\n## Penjelasan Materi\n### Tashawwur\n- isi\n## Muraja'ah Cepat\n1. Apa itu ilmu?";

test('potongan bagan: soal muraja\'ah dibuang, isi lain utuh, tiap potongan muat di server', () => {
  assert.deepEqual(bagianBagan(MD), [MD.slice(0, MD.indexOf('\n## Muraja'))]);
  assert.deepEqual(bagianBagan('## الشَّرْحُ\n- أ\n## أَسْئِلَةُ الْمُرَاجَعَةِ\n- ب'), ['## الشَّرْحُ\n- أ']);
  const panjang = Array.from({ length: 12 }, (_, i) => `### bahasan${i}\n${`- poin${i} `.repeat(300)}\n`).join('') + `### raksasa\n${'x'.repeat(21000)}\n### ekor\n- akhir`;
  const parts = bagianBagan(panjang);
  assert.ok(parts.length > 3);
  assert.ok(parts.every(p => p.length <= KULIAH_BAGAN_MAX));
  assert.equal(parts.join('').replace(/\s/g, ''), panjang.replace(/\s/g, ''));
  assert.deepEqual(bagianBagan(''), []);
});

test('bagan ikut tersimpan di ringkasan lalu dipisahkan lagi', () => {
  assert.deepEqual(pisahBagan(gabungBagan(MD, TREE)), { teks: MD, bagan: TREE });
  assert.equal(gabungBagan(MD, ''), MD);
  assert.deepEqual(pisahBagan(MD), { teks: MD, bagan: '' });
});

const jalan = async (body, jawab = TREE, kuota = true) => {
  const c = { ai: 0 };
  const res = { status(n) { this.code = n; return this; }, json(b) { this.body = b; return this; } };
  await handleLiveBagan({ code: 'A' }, body, res, {
    consumeQuota: async (_c, k) => { c.kuota = k; return kuota; }, resolveModels: async () => ({ default: 'hemat' }),
    requestAI: async (o) => { c.ai++; c.o = o; return { text: jawab }; },
  });
  return { res, c };
};

test('op bagan Live Caption: bahasa ikut talkhisan, model hemat, masukan & kuota dijaga', async () => {
  const a = await jalan({ talkhis: MD, lang: 'id', title: 'Mantiq' });
  assert.deepEqual(a.res.body, { ok: true, data: TREE, partial: false });
  assert.equal(a.c.o.model, 'hemat');
  assert.equal(a.c.kuota, 'talkhis_bagan');
  assert.match(a.c.o.system, /bahasa Indonesia, istilah Arab/);
  assert.match(a.c.o.messages[0].content, /Kuliah: Mantiq/);
  for (const t of ['', 'x'.repeat(KULIAH_BAGAN_MAX + 1), null]) { const r = await jalan({ talkhis: t }); assert.equal(r.res.code, 400); assert.equal(r.c.ai, 0); }
  const h = await jalan({ talkhis: MD }, TREE, false);
  assert.equal(h.res.code, 429); assert.equal(h.c.ai, 0);
  await assert.rejects(jalan({ talkhis: MD }, 'maaf'), /bagan/);
});

test('prompt bagan kuliah: tiga bahasa, penekanan duktur wajib, format bagan lengkap', () => {
  for (const l of ['id', 'ar', 'id+ar', 'zz']) {
    const p = lectureBaganPrompt(l);
    assert.match(p, /ditekankan duktur WAJIB/);
    for (const k of ['tree', 'boxes', 'side']) assert.match(p, new RegExp(`^:::${k} `, 'm'));
  }
  assert.match(lectureBaganPrompt('ar'), /SELURUHNYA dalam bahasa Arab/);
});

test('PDF kuliah berbahasa Indonesia: kiri ke kanan, sampul, terjemah menempel di poinnya', () => {
  const md = untukCetak(MD), arah = { ltr: true, bahasa: 'id' };
  const m = modelPengguna('منطق', md, { asal: 'https://x', jumlah: false });
  assert.doesNotMatch(m.sampul, /عَدَدُ الْمَبَاحِثِ/);
  const full = talkhisDocHtml('منطق', md, { ...arah, ...m }, false);
  assert.match(full, /<html lang="id" dir="ltr">/);
  assert.match(full, /Daftar isi/);
  assert.match(full, /<div class="tk-cont">↳ terjemah<\/div>/);
  const bg = baganKuliah('منطق', TREE);
  const b = baganDocHtml('منطق', '', bg, { ...arah, ...modelPengguna('منطق', bg, { asal: 'https://x', bagan: true, warna: true }) }, false);
  assert.match(b, /<html lang="id" dir="ltr">/);
  assert.match(b, /تَلْخِيصٌ مُشَجَّرٌ/);
  assert.match(baganDocHtml('منطق', '', bg, { ltr: false }, false), /dir="rtl"/);
});
