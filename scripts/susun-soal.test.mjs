/* "Buat soal imtihan" di Muraja'ah: kabar soal ke berapa yang sedang ditulis, batang kemajuannya, dan soal yang tetap tersimpan
   walau halamannya ditinggal atau dua penyusunan berjalan bersamaan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { hitungSoal, kabarSoal } from '../api/_lib/ai-partner/essays.js';
import { BATAS_SUSUN, bacaSusun, catatSusun, cekSusun, lupakanSusun, persenSoal, tahapSoal } from '../src/susun-soal.js';

const TOPIK = ['الإجماع', 'القياس', 'الاستحسان', 'العرف', 'الاستصحاب', 'المصلحة', 'الذرائع', 'التعارض', 'الاجتهاد', 'التقليد', 'الفتوى', 'النسخ', 'العموم', 'الخصوص', 'المطلق', 'المقيد', 'الأمر', 'النهي', 'الحقيقة', 'المجاز'];
const soal = (i) => ({ soal_ar: `عَرِّفْ ${TOPIK[i]} لُغَةً وَاصْطِلَاحًا`, soal_id: `Definisikan ${i}`, jenis: "ta'rif", poin: ['Poin pertama.', 'Poin kedua.', 'Poin ketiga.'], hafalan: Array.from({ length: 6 }, (_, k) => ({ bag: 'التَّعْرِيفُ', ar: `هَذَا تَعْرِيفٌ وَاضِحٌ رَقْمُهُ ${TOPIK[k]}.`, id: `Kalimat ${k}.` })), rujukan: '> نص\n↳ teks', tips: 'Ingat kata kuncinya.' });
const lima = (dari) => JSON.stringify(Array.from({ length: 5 }, (_, i) => soal(dari + i)));

test('server menghitung soal yang sedang ditulis dari JSON yang belum lengkap', () => {
  const teks = lima(0), awalKe = (n) => teks.split('"soal_ar"').slice(0, n).join('"soal_ar"').length;
  assert.deepEqual(hitungSoal(''), { soal: 0, isi: 0, beres: false });
  assert.deepEqual(hitungSoal('[{'), { soal: 0, isi: 0, beres: false });
  assert.equal(hitungSoal(teks.slice(0, awalKe(3) + 12)).soal, 3);
  assert.deepEqual(hitungSoal(teks), { soal: 5, isi: 0.95, beres: true });
  assert.equal(hitungSoal(teks.slice(0, -1)).beres, false, 'daftar hafalan yang tertutup bukan akhir soal');
  assert.equal(hitungSoal('```json\n' + teks + '\n```').beres, true);
});

test('kabarnya hanya dikirim saat berubah, dan batangnya tidak pernah mundur', () => {
  const kabar = [], terima = kabarSoal(x => kabar.push(x));
  for (const p of lima(0).match(/[\s\S]{1,7}/g)) terima(p);
  assert.deepEqual([...new Set(kabar.map(x => x.soal))].filter(Boolean), [1, 2, 3, 4, 5]);
  assert.equal(kabar.at(-1).beres, true);
  const persen = kabar.map(persenSoal);
  assert.ok(persen.every((p, i) => p < 1 && (!i || p >= persen[i - 1])), persen.join(' '));
  assert.equal(persenSoal({ soal: 0 }), 0);
  assert.ok(persenSoal({ soal: 7, isi: 0.95 }) < 0.97, 'lebih dari lima soal tetap di bawah selesai');
  assert.deepEqual([{ soal: 0 }, { soal: 2 }, { soal: 5, beres: true }, { soal: 2, tunggu: true }].map(tahapSoal), ['baca', 'tulis', 'simpan', 'tunggu']);
});

test('pekerjaan yang ditinggal dikenali lagi sampai batas waktu server, hanya untuk akun yang sama', () => {
  const isi = new Map(), asli = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => isi.get(k) ?? null, setItem: (k, v) => isi.set(k, v), removeItem: k => isi.delete(k) } });
  try {
    const kerja = { owner: 'A', id: 's1', judul: 'Ushul', mulai: 1000, imtihan: 5 };
    assert.equal(bacaSusun('A', 2000), null);
    catatSusun(kerja);
    assert.deepEqual(bacaSusun('A', 2000), kerja);
    assert.equal(bacaSusun('B', 2000), null);
    assert.equal(bacaSusun('A', 1000 + BATAS_SUSUN), null);
    lupakanSusun(); assert.equal(bacaSusun('A', 2000), null);
    isi.set('talqeeh_ulang_susun', '{rusak'); assert.equal(bacaSusun('A', 2000), null);

    const grup = (n) => [{ materi: [{ id: 's0', imtihan: 9 }] }, { materi: [{ id: 's1', imtihan: n }] }];
    assert.equal(cekSusun(kerja, grup(5), 60000), null);
    assert.deepEqual(cekSusun(kerja, grup(10), 60000), { jadi: 5 });
    assert.deepEqual(cekSusun(kerja, grup(5), 1000 + BATAS_SUSUN), { habis: true });
    assert.equal(cekSusun(kerja, null, 60000), null, 'daftarnya gagal dimuat: tetap ditunggu');
  } finally { if (asli) Object.defineProperty(globalThis, 'localStorage', asli); else delete globalThis.localStorage; }
});

/* Server sungguhan (api/ai-partner.js) dengan database dan AI tiruan. AI-nya menulis bertahap dan menunggu `lepas` per permintaan. */
const pasang = async (fn) => {
  const asli = globalThis.fetch, env = {};
  for (const [k, v] of Object.entries({ OPENROUTER_API_KEY: 'uji', SUPABASE_URL: 'https://db.invalid', SUPABASE_SERVICE_ROLE_KEY: 'uji' })) { env[k] = process.env[k]; process.env[k] = v; }
  const db = { set: { id: 's1', title: 'Ushul', content: 'نص المادة. '.repeat(30), progress: { ulang: { a: 1 } }, essays: [soal(0)], essay_attempts: [{ index: 0, skor: 8 }] } };
  const ai = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), json = (x) => new Response(JSON.stringify(x));
    if (u.startsWith('http://127.0.0.1')) return asli(url, init);
    if (u.includes('/chat/completions')) {
      const minta = { stream: JSON.parse(init.body).stream === true }; ai.push(minta);
      const teks = await new Promise(r => { minta.jawab = r; });
      if (teks instanceof Error) return new Response(JSON.stringify({ error: { message: teks.message } }), { status: 429 });
      if (!minta.stream) return json({ choices: [{ message: { content: teks }, finish_reason: 'stop' }] });
      return new Response(new ReadableStream({ async start(c) {
        for (const x of teks.match(/[\s\S]{1,200}/g)) { c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ choices: [{ delta: { content: x } }] })}\n\n`)); await new Promise(r => setTimeout(r, 1)); }
        c.close();
      } }));
    }
    if (u.includes('/auth/v1/user')) return json({ id: 'u1', email: 'uji@contoh.id' });
    if (u.includes('/rest/v1/members')) return json([{ code: 'UJI', status: 'active', email: 'uji@contoh.id', tier: 'library' }]);
    if (u.includes('/rest/v1/ai_subscriptions')) return json([{ expires_at: null }]);
    if (u.includes('/rest/v1/study_sets')) { if (init.method === 'PATCH') { Object.assign(db.set, JSON.parse(init.body)); return new Response(null, { status: 204 }); } return json([structuredClone(db.set)]); }
    if (u.includes('/rpc/consume_ai_quota')) return json(true);
    return json([]);
  };
  // Timer pembersih milik modul server tidak menahan proses tes.
  const interval = globalThis.setInterval;
  globalThis.setInterval = (...a) => { const id = interval(...a); id.unref?.(); return id; };
  const { default: handler } = await import('../api/ai-partner.js').finally(() => { globalThis.setInterval = interval; });
  const srv = http.createServer((req, res) => {
    req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (x) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(x)); return res; };
    handler(req, res);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const kirim = (isi, signal) => fetch(`http://127.0.0.1:${srv.address().port}/?action=generate`, { method: 'POST', signal, headers: { Authorization: 'Bearer x', 'Content-Type': 'application/json' }, body: JSON.stringify({ set_id: 's1', kind: 'essays', more: true, ...isi }) });
  const sampai = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 5)); assert.ok(f(), 'ditunggu terlalu lama'); };
  try { await fn({ db, ai, kirim, sampai }); }
  finally { srv.closeAllConnections?.(); srv.close(); globalThis.fetch = asli; for (const [k, v] of Object.entries(env)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
};
const baris = (teks) => teks.trim().split('\n').map(x => JSON.parse(x));

test('bertahap: kabar pertama datang sebelum AI menulis, lalu soal 1 sampai 5, dan hasilnya sama dengan yang biasa', () => pasang(async ({ db, ai, kirim, sampai }) => {
  const r = await kirim({ stream: true });
  assert.match(r.headers.get('content-type'), /ndjson/);
  const baca = r.body.getReader();
  assert.deepEqual(baris(new TextDecoder().decode((await baca.read()).value)), [{ t: 'maju', soal: 0 }]);
  await sampai(() => ai.length === 1); ai[0].jawab(lima(1));
  let sisa = ''; for (;;) { const { value, done } = await baca.read(); if (done) break; sisa += new TextDecoder().decode(value, { stream: true }); }
  const pesan = baris(sisa), akhir = pesan.at(-1);
  assert.deepEqual([...new Set(pesan.filter(x => x.t === 'maju').map(x => x.soal))].filter(Boolean), [1, 2, 3, 4, 5]);
  assert.equal(akhir.t, 'done'); assert.equal(akhir.ok, true); assert.equal(akhir.data.length, 6);
  assert.equal(db.set.essays.length, 6); assert.equal(db.set.essay_attempts.length, 1, 'nilai lama tidak hilang');

  const biasa = kirim({}); await sampai(() => ai.length === 2); assert.equal(ai[1].stream, false); ai[1].jawab(lima(6));
  assert.equal((await (await biasa).json()).data.length, 11);
}));

test('halaman ditutup di tengah: soalnya tetap ditulis dan tersimpan', () => pasang(async ({ db, ai, kirim, sampai }) => {
  const henti = new AbortController(), r = await kirim({ stream: true }, henti.signal);
  await r.body.getReader().read(); await sampai(() => ai.length === 1);
  henti.abort(); await new Promise(x => setTimeout(x, 30));
  ai[0].jawab(lima(1)); await sampai(() => db.set.essays.length === 6);
}));

test('dua penyusunan bersamaan: yang selesai belakangan tidak menimpa soal dan catatan hafalan yang sudah tersimpan', () => pasang(async ({ db, ai, kirim, sampai }) => {
  const a = kirim({ stream: true }).then(r => r.text()); await sampai(() => ai.length === 1);
  const b = kirim({ stream: true }).then(r => r.text()); await sampai(() => ai.length === 2);
  ai[0].jawab(lima(1)); await a; assert.equal(db.set.essays.length, 6);
  db.set.progress = { ...db.set.progress, ulang: { a: 1, b: 2 } };
  ai[1].jawab(lima(6)); await b;
  assert.equal(db.set.essays.length, 11); assert.deepEqual(db.set.progress.ulang, { a: 1, b: 2 }); assert.equal(db.set.progress.essays, true);
}));

test('jawaban AI yang rusak diminta ulang tanpa kabar bertahap, layarnya tetap di tahap terakhir', () => pasang(async ({ db, ai, kirim, sampai }) => {
  const a = kirim({ stream: true }).then(r => r.text()); await sampai(() => ai.length === 1);
  ai[0].jawab(lima(1).replace('"jenis"', 'jenis"')); await sampai(() => ai.length === 2); ai[1].jawab(lima(1));
  const pesan = baris(await a); assert.equal(pesan.at(-1).t, 'done'); assert.equal(pesan.at(-2).beres, true); assert.equal(db.set.essays.length, 6);
}));

test('AI gagal: penyebabnya dikabarkan lewat stream, soal lama utuh', () => pasang(async ({ db, ai, kirim, sampai }) => {
  const a = kirim({ stream: true }).then(r => r.text()); await sampai(() => ai.length === 1);
  ai[0].jawab(new Error('Rate limit exceeded'));
  const akhir = baris(await a).at(-1);
  assert.equal(akhir.t, 'error'); assert.match(akhir.error, /sibuk/); assert.equal(db.set.essays.length, 1);
}));

test('tanpa "more" soalnya diganti dan nilai lama dikosongkan, seperti sebelumnya', () => pasang(async ({ db, ai, kirim, sampai }) => {
  const a = kirim({ more: false }); await sampai(() => ai.length === 1); ai[0].jawab(lima(1)); await a;
  assert.equal(db.set.essays.length, 5); assert.deepEqual(db.set.essay_attempts, []);
}));
