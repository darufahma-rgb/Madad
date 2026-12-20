import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBagan, BAGAN_PROMPT, MAX_BAGANS } from '../api/_lib/ai-partner/talkhis-bagan.js';
import { handleTalkhis, translationKey } from '../api/_lib/ai-partner/talkhis.js';
import { baganHtml, isBagan } from '../src/bagan-doc.js';
import { modelPengguna } from '../src/talkhis-cetak.js';

const TREE = ':::tree أقسام الماء\n- طهور | يرفع الحدث\n- طاهر\n- نجس\n:::';

test('bersihkan bagan: pagar kode, tingkat judul, dan garis dirapikan', () => {
  const md = cleanBagan('```markdown\n# باب\n## عنوان\n---\n' + TREE + '\n```');
  assert.equal(md, '### باب\n### عنوان\n\n' + TREE);
  assert.ok(isBagan(md));
});

test('bersihkan bagan: blok yang lupa ditutup tidak menelan isi sesudahnya', () => {
  const md = cleanBagan(':::tree أ\n- ب\n- ج\n### التالي\n- نقطة\n:::side د\n- هـ\n| و | ز |\n|---|---|\n| 1 | 2 |');
  assert.equal((md.match(/^:::$/gm) || []).length, 2);
  const html = baganHtml(md);
  assert.match(html, /<h4 class="bg-sh">التالي<\/h4>/);
  assert.match(html, /<table/);
});

test('bersihkan bagan: pohon terlalu lebar jadi kotak tanpa kehilangan butir', () => {
  const items = Array.from({ length: 7 }, (_, i) => `${i + 1}. شرط${i}\n  - فرع${i}\n    - أعمق${i}`).join('\n');
  const md = cleanBagan(`:::tree الشروط\n${items}\n:::`);
  assert.match(md, /^:::boxes الشروط$/m);
  const html = baganHtml(md);
  for (let i = 0; i < 7; i++) for (const s of ['شرط', 'فرع', 'أعمق']) assert.ok(html.includes(s + i), s + i);
});

test('bersihkan bagan: kurung samping bercabang jadi kotak, tanpa bagan = kosong', () => {
  const md = cleanBagan(':::side أ\n- ب\n  - ج\n:::');
  assert.match(md, /^:::boxes أ$/m);
  assert.ok(baganHtml(md).includes('ج'));
  assert.equal(cleanBagan('- نقطة\n- نقطة'), '');
  assert.equal(cleanBagan(''), '');
});

test('bersihkan bagan: terpotong membuang baris terakhir dan tetap tertutup', () => {
  const md = cleanBagan(':::boxes أ\n- ب | ج\n- نص مق', { truncated: true });
  assert.equal(md, ':::boxes أ\n- ب | ج\n:::');
});

test('contoh format di prompt benar-benar bisa digambar', () => {
  for (const k of ['tree', 'boxes', 'side']) assert.match(BAGAN_PROMPT, new RegExp(`^:::${k} `, 'm'));
});

const SET = '11111111-1111-4111-8111-111111111111';
const topik = () => ({ id: 't1', title: 'باب', start: 0, end: 50, text: 'تلخيص', writes: 1, continues: 0, checks: 0 });
const jalan = async (topic, body = {}, jawab = TREE) => {
  const calls = { ai: 0 };
  const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  const t = { v: 1, stage: 'outline', topics: [topic] };
  let err = null;
  await handleTalkhis({ code: 'A', tier: 'pro' }, { op: 'bagan', set_id: SET, topic_id: 't1', ...body }, res, {
    getOwnedSet: async () => ({ id: SET, title: 'x', content: 'ن'.repeat(50), talkhis: t }),
    saveTalkhis: async (_c, _i, v) => { calls.saved = v; },
    consumeQuota: async () => true, resolveModels: async () => ({ default: 'hemat' }),
    requestAI: async (o) => { calls.ai++; calls.model = o.model; return { text: jawab, truncated: false, model: o.model }; },
  }).catch(e => { err = e; });
  return { res, calls, err };
};

test('op bagan: dibuat sekali dengan model hemat, dipakai lagi tanpa AI, bisa dibuat ulang sampai batas', async () => {
  const a = await jalan(topik());
  assert.equal(a.res.code, 200);
  assert.equal(a.calls.model, 'hemat');
  const x = a.calls.saved.topics[0];
  assert.equal(x.bagan.key, translationKey(x));
  assert.equal(x.bagan.text, TREE);
  assert.equal((await jalan(x)).calls.ai, 0);
  assert.equal((await jalan(x, { refresh: true })).calls.ai, 1);
  const habis = await jalan({ ...topik(), bagan_count: MAX_BAGANS });
  assert.equal(habis.res.code, 429);
  assert.equal(habis.calls.ai, 0);
});

test('op bagan: talkhis yang berubah dibuatkan baru, yang kosong/terpotong ditolak, hasil rusak tidak disimpan', async () => {
  assert.equal((await jalan({ ...topik(), text: 'تلخيص أطول', bagan: { text: TREE, key: translationKey(topik()) } })).calls.ai, 1);
  for (const p of [{ text: '' }, { partial: true }]) assert.equal((await jalan({ ...topik(), ...p })).res.code, 400);
  const rusak = await jalan(topik(), {}, 'عذرا');
  assert.match(rusak.err.message, /bagan/);
  assert.equal(rusak.calls.saved, undefined);
});

test('PDF bagan buatan pengguna: sampul musyajjar, jumlah judul, dan warna', () => {
  const md = `# باب\n\n## أ\n\n${TREE}\n\n## ب\n\n${TREE}`;
  const m = modelPengguna('نحو.pdf', md, { asal: 'https://x', bagan: true, warna: true });
  assert.match(m.sampul, /تَلْخِيصٌ مُشَجَّرٌ/);
  assert.match(m.sampul, /عَدَدُ الْمَبَاحِثِ: ٢/);
  assert.match(m.css, /تلخيص مشجر:/);
  assert.match(m.css, /\.bg-fasl \{ background: #0f4c3a/);
  assert.doesNotMatch(modelPengguna('نحو', md, { asal: 'https://x', bagan: true }).css, /#0f4c3a/);
});
