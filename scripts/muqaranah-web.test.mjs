import test from 'node:test';
import assert from 'node:assert/strict';
import { situsDiizinkan, kutipanAda, teksHtml, ambilHalaman } from '../api/_lib/ai-partner/muqaranah-web.js';
import { opinionsForKasus } from '../api/_lib/ai-partner/muqaranah-kasus.js';
import { handleMuqaranahAi } from '../api/_lib/ai-partner/muqaranah-ai.js';

const HTML = '<html><head><meta charset="utf-8"><title>المغني لابن قدامة</title></head><body><p>مسألة: وقال أحمد بن حنبل: يَنْقُضُ الوُضُوءَ أكلُ لحمِ الجَزُور.</p><p>وقال أبو حنيفة ومالك والشافعي: لا ينقض الوضوء أكل لحم الإبل.</p></body></html>';
const URL_OK = 'https://shamela.ws/book/8463/100';

test('muqaranah-web: hanya https di situs ilmiah yang diizinkan', () => {
  assert.ok(situsDiizinkan(URL_OK));
  assert.ok(situsDiizinkan('https://www.islamweb.net/ar/fatwa/123'));
  assert.equal(situsDiizinkan('http://shamela.ws/book/1'), false);
  assert.equal(situsDiizinkan('https://shamela.ws.jahat.com/x'), false);
  assert.equal(situsDiizinkan('https://localhost/x'), false);
  assert.equal(situsDiizinkan('https://user:pw@dorar.net/x'), false);
});

test('muqaranah-web: kutipan dicocokkan tanpa harakat, kutipan karangan ditolak', () => {
  const teks = teksHtml(HTML);
  assert.ok(kutipanAda(teks, 'وقال أحمد بن حنبل: ينقض الوضوء أكل لحم الجزور'));
  assert.equal(kutipanAda(teks, 'وقال أحمد بن حنبل: لا ينقض الوضوء أكل لحم الجزور أبدا'), false);
  assert.equal(kutipanAda(teks, 'قال أحمد'), false); // terlalu pendek
});

test('muqaranah-web: halaman yang dialihkan ke situs lain tidak dipakai', async () => {
  const f = async () => ({ ok: true, url: 'https://jahat.example/x', headers: new Headers({ 'content-type': 'text/html' }), arrayBuffer: async () => new TextEncoder().encode(HTML).buffer });
  assert.equal(await ambilHalaman(URL_OK, f), null);
  assert.equal(await ambilHalaman('https://jahat.example/x', f), null);
});

test('muqaranah-kasus: sumber web lolos hanya kalau kutipannya ada di halaman yang diambil server', async () => {
  const deps = {
    resolveModels: async () => ({ ilmi: 'm', chat: 'm', grade: 'm' }),
    fetch: async (url) => ({ ok: true, url, headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }), arrayBuffer: async () => new TextEncoder().encode(HTML).buffer }),
    requestAI: async ({ system, plugins }) => {
      if (plugins) return { text: JSON.stringify({ masalah_id: 'Makan daging unta', aqwal: [
        { madzhab: 'hanbali', qaul: 'Membatalkan wudhu.', url: URL_OK, quote: 'وقال أحمد بن حنبل: ينقض الوضوء أكل لحم الجزور' },
        { madzhab: 'hanafi', qaul: 'Tidak membatalkan.', url: URL_OK, quote: 'وقال أبو حنيفة: ينقض الوضوء أكل لحم الإبل' },        // tidak ada di halaman
        { madzhab: 'syafii', qaul: 'Tidak membatalkan.', url: 'https://contoh-palsu.com/x', quote: 'وقال أبو حنيفة ومالك والشافعي: لا ينقض الوضوء أكل لحم الإبل' }, // situs tak diizinkan
      ] }) };
      return { text: JSON.stringify({ supported: [0] }) };
    },
  };
  const r = await opinionsForKasus({ kasus: 'Batalkah wudhu karena makan daging unta?', pustaka: false }, deps);
  assert.equal(r.found, true);
  assert.deepEqual(r.aqwal.map(a => a.madzhab), ['hanbali']);
  assert.equal(r.aqwal[0].ref.source_type, 'web');
  assert.equal(r.aqwal[0].ref.host, 'shamela.ws');
});

test('muqaranah-ai: tanya kasus ditolak untuk akun tanpa Paket Imtihan, tanpa memotong kuota', async () => {
  let kuota = 0;
  const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await handleMuqaranahAi({}, { op: 'kasus', kasus: 'Hukum shalat Jumat bagi musafir' }, res, {
    takeQuota: async () => { kuota++; return null; }, quotaExceeded: () => {},
    library: { imtihan: async () => false, activeBooks: async () => 1, deps: {} },
  });
  assert.equal(res.code, 403);
  assert.equal(res.body.imtihanOnly, true);
  assert.equal(kuota, 0);
});

test('muqaranah-web: kutipan yang sedikit berbeda tetap ketemu, yang ditampilkan teks asli halaman', async () => {
  const { cariKutipan } = await import('../api/_lib/ai-partner/muqaranah-web.js');
  const { menyebutMadzhab } = await import('../api/_lib/ai-partner/muqaranah-kasus.js');
  const halaman = 'باب الانتصار. وقال الشافعي رحمه الله: ومن لطمه رجل فله أن يقتص منه بمثلها إذا أمكن المماثلة، وليس له أن يزيد عليه. ثم قال غيره كلاما آخر.';
  const cek = s => menyebutMadzhab(s, 'syafii');
  // AI menyalin tanpa harakat dan sedikit berbeda (فله → له), nama imam ada di kalimat yang sama.
  const t1 = cariKutipan(halaman, 'وقال الشافعي: ومن لطمه رجل له أن يقتص منه بمثلها إذا أمكن المماثلة', cek);
  assert.ok(t1 && t1.includes('فله أن يقتص'));
  // AI hanya menyalin bagian hukumnya; nama imam ada sebelumnya → teks yang ditampilkan diperluas sampai nama imam.
  const t2 = cariKutipan(halaman, 'ومن لطمه رجل فله أن يقتص منه بمثلها إذا أمكن المماثلة', cek);
  assert.ok(t2 && t2.startsWith('وقال الشافعي'));
  // Negasi dibuang AI (maknanya terbalik) → ditolak.
  assert.equal(cariKutipan(halaman, 'وقال الشافعي ومن لطمه رجل فله أن يقتص منه بمثلها وله أن يزيد عليه', cek), null);
  // Madzhab lain tidak disebut di sekitar kutipan → ditolak.
  assert.equal(cariKutipan(halaman, 'ومن لطمه رجل فله أن يقتص منه بمثلها إذا أمكن المماثلة', s => menyebutMadzhab(s, 'hanafi')), null);
  // Kutipan karangan → ditolak.
  assert.equal(cariKutipan(halaman, 'وقال الشافعي يحرم ضرب المعتدي مطلقا ولو بمثل ما ضرب', cek), null);
});
