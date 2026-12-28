// Kemajuan menyusun soal dari materi: hitungan di server (battle-quiz.js), kabar bertahapnya, dan persen di layar (src/susun-maju.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungMaju, handleBattleQuiz } from '../api/_lib/ai-partner/battle-quiz.js';
import { KIRA, majukan, sisaDetik, tahapKe } from '../src/susun-maju.js';

const HASIL = {
  maddah: 'Fiqh',
  summary: Array.from({ length: 6 }, (_, i) => ({ heading: `Bab ${i + 1}`, arabic: '', body: 'Thaharah menurut bahasa artinya bersih.' })),
  terms: Array.from({ length: 6 }, (_, i) => ({ term: `istilah ${i}`, def: 'arti' })),
  flashcards: Array.from({ length: 6 }, (_, i) => ({ q: `tanya ${i}`, a: 'jawab' })),
  quiz: Array.from({ length: 24 }, (_, i) => ({ level: 1 + (i % 4), bab: 1 + (i % 6), question: `ما تعريفُ الطهارةِ؟ ${i}`, questionTranslation: 'Apa itu thaharah?', options: ['a', 'b', 'c', 'd'].map(x => ({ ar: `${x}${i}`, id: x })), answer: i % 4, explanation: 'e', hint: 'h', examTip: 't', examTipTranslation: 'tt' })),
};

test('server menghitung bab, kartu, dan soal yang sudah ditulis', () => {
  const teks = JSON.stringify(HASIL);
  assert.deepEqual(hitungMaju(''), { ringkasan: 0, kartu: 0, soal: 0 });
  assert.deepEqual(hitungMaju(teks), { ringkasan: 6, kartu: 12, soal: 24 });
  assert.deepEqual(hitungMaju(teks.slice(0, teks.indexOf('"Bab 3"'))), { ringkasan: 3, kartu: 0, soal: 0 });
});

test('batangnya naik terus, tidak pernah mundur, dan baru 100% sesudah selesai', () => {
  let p = { persen: 0, tahap: 'baca', n: 0, total: 0 }; const lihat = [];
  const kabar = [{ n: 1, total: 40 }, { n: 40, total: 40 }, { tahap: 'scan', n: 1, total: 5 }, { tahap: 'ai', n: 0, total: 0 }, { ringkasan: 1 }, { ringkasan: 6 }, { kartu: 12 }, { soal: 1 }, { soal: 12 }, { soal: 24 }, { soal: 27 }];
  kabar.forEach((k, i) => { p = majukan(p, k, 1000 * i); lihat.push(p.persen); });
  assert.deepEqual(lihat, [...lihat].sort((a, b) => a - b)); assert.ok(p.persen < 1); assert.equal(tahapKe(p), 2);
  assert.ok(majukan(p, { tahap: 'baca', n: 0, total: 9 }).persen >= p.persen);
  p = majukan(p, { tahap: 'usai' }); assert.equal(p.persen, 1); assert.equal(tahapKe(p), 3);
});

test('sisa waktunya dari kecepatan menulis yang sebenarnya', () => {
  assert.equal(sisaDetik(null, 0, 0), null); assert.equal(sisaDetik({ soal: 1, saat: 0 }, 2, 3000), null);
  assert.equal(sisaDetik({ soal: 1, saat: 0 }, 11, 20000), (KIRA.soal - 11) * 2);
  assert.equal(sisaDetik({ soal: 1, saat: 0 }, 27, 20000), 0);
});

test('battle-quiz bertahap: kabarnya berurutan dan hasil akhirnya sama dengan yang biasa', async () => {
  const asli = globalThis.fetch, teks = JSON.stringify(HASIL), kunci = {};
  for (const [k, v] of Object.entries({ OPENROUTER_API_KEY: 'uji', SUPABASE_URL: 'https://db.invalid', SUPABASE_SERVICE_ROLE_KEY: 'uji' })) { kunci[k] = process.env[k]; process.env[k] = v; }
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/chat/completions')) {
      if (!JSON.parse(init.body).stream) return new Response(JSON.stringify({ choices: [{ message: { content: teks }, finish_reason: 'stop' }] }));
      const potong = teks.match(/[\s\S]{1,300}/g).map(x => `data: ${JSON.stringify({ choices: [{ delta: { content: x } }] })}\n\n`);
      return new Response(new ReadableStream({ start(c) { const e = new TextEncoder(); potong.forEach(x => c.enqueue(e.encode(x))); c.close(); } }));
    }
    return new Response(JSON.stringify(u.includes('/rpc/') ? true : []));
  };
  try {
    const ctx = { code: 'UJI', tier: 'pro', memberTier: 'library' }, body = { title: 'Fiqh', text: 'الطهارة لغة النظافة. '.repeat(40) };
    const kabar = []; let akhir = null, biasa = null;
    const openStream = () => ({ maju: (x) => kabar.push(x), done: (x) => { akhir = x; }, fail: assert.fail });
    const res = { status: (c) => { assert.equal(c, 200); return res; }, json: (x) => { biasa = x; return res; } };
    await handleBattleQuiz(ctx, { ...body, stream: true }, res, { openStream });
    assert.ok(kabar.length > 10); assert.deepEqual(kabar.at(-1), { ringkasan: 6, kartu: 12, soal: 24 }); assert.ok(kabar.every((x, i) => !i || x.soal >= kabar[i - 1].soal));
    assert.equal(akhir.ok, true); assert.equal(akhir.data.quiz.length, 24); assert.equal(biasa, null);
    await handleBattleQuiz(ctx, body, res, { openStream: assert.fail });
    assert.deepEqual(biasa.data.quiz.map(q => q.question), akhir.data.quiz.map(q => q.question));
  } finally { globalThis.fetch = asli; for (const [k, v] of Object.entries(kunci)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
});
