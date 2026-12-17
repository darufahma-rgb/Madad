import test from 'node:test';
import assert from 'node:assert/strict';
import { entryContext, cleanSoal, handleMuqaranahAi, MUQARANAH_OPS } from '../api/_lib/ai-partner/muqaranah-ai.js';

const ENTRY = {
  title: 'Hukum Qunut dalam Shalat Shubuh', question: 'Apakah qunut Shubuh disyariatkan terus-menerus?',
  views: [
    { scholar: "Imam Asy-Syafi'i", school: "Syafi'iyah", position: 'Sunnah ab\'adh', evidence: { arabic: 'مَا زَالَ رَسُولُ اللَّهِ يَقْنُتُ فِي الْفَجْرِ', translation: 'Rasulullah terus berqunut pada Subuh' }, reasoning: 'Hadits Anas', source: 'Al-Umm' },
    { scholar: 'Imam Abu Hanifah', school: 'Hanafiyah', position: 'Tidak disyariatkan selain nawazil' },
  ],
  notes: 'Perbedaan menilai hadits Anas.',
};

const fakeRes = () => { const r = { code: 0, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };
const deps = { takeQuota: async () => null, quotaExceeded: () => { throw new Error('tidak boleh'); } };

test('muqaranah-ai: konteks memuat mas\'alah, qaul, dalil, dan dibatasi panjangnya', () => {
  const k = entryContext(ENTRY);
  assert.match(k, /Hukum Qunut/);
  assert.match(k, /Asy-Syafi'i/);
  assert.match(k, /يَقْنُتُ/);
  assert.match(k, /Titik perbedaan/);
  const besar = { ...ENTRY, views: Array.from({ length: 20 }, () => ({ ...ENTRY.views[0], position: 'x'.repeat(5000) })) };
  assert.ok(entryContext(besar).length <= 9000);
  assert.equal(entryContext(null), '');
});

test('muqaranah-ai: soal dibersihkan, maksimal 3, yang kosong dibuang', () => {
  const s = cleanSoal({ soal: [{ q: 'a', kunci: 'b' }, { q: '', kunci: 'c' }, { q: 'd', kunci: 'e' }, { q: 'f', kunci: 'g' }, { q: 'h', kunci: 'i' }] });
  assert.equal(s.length, 3);
  assert.deepEqual(s[0], { q: 'a', kunci: 'b' });
  assert.deepEqual(cleanSoal(null), []);
});

test('muqaranah-ai: masukan salah ditolak sebelum memanggil AI atau memotong kuota', async () => {
  let kuota = 0;
  const d = { ...deps, takeQuota: async () => { kuota++; return null; } };
  for (const body of [
    { op: 'apa', entry: ENTRY },
    { op: 'sebab', entry: {} },
    { op: 'tanya', entry: ENTRY, question: 'a' },
    { op: 'nilai', entry: ENTRY, soal: [{ q: 'a', kunci: 'b' }], answers: [''] },
  ]) {
    const res = fakeRes();
    await handleMuqaranahAi({}, body, res, d);
    assert.equal(res.code, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(res.body.ok, false);
  }
  assert.equal(kuota, 0);
  assert.deepEqual(MUQARANAH_OPS, ['sebab', 'tahriri', 'soal', 'nilai', 'tanya', 'kasus']);
});

