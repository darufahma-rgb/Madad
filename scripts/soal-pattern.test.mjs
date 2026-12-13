import test from 'node:test';
import assert from 'node:assert/strict';
import { soalType, questionsSig, patternKey, clusterInput, buildPattern, patternStats } from '../src/soal-pattern.js';

const Q = (k, ar, tahun) => ({ key: k, soal_ar: ar, tahun });
const qs = [
  Q('bank:1:0', 'عرّف الحكم الشرعي لغة واصطلاحا', '2023'),
  Q('bank:1:1', 'قارن بين الواجب والفرض عند الحنفية', '2023'),
  Q('bank:2:0', 'عرف الحكم الشرعي وبين أقسامه', '2024'),
  Q('bank:2:1', 'اذكر أقسام الحكم الوضعي مع التمثيل', '2024'),
  Q('bank:3:0', 'استدل على حجية القياس', '2025'),
];

test('jenis soal dari kata kerja, tahan harakat', () => {
  assert.equal(soalType('عَرِّفِ الحُكْمَ'), 'definisi');
  assert.equal(soalType('قارن بين كذا وكذا'), 'banding');
  assert.equal(soalType('استدل على حجية القياس'), 'dalil');
  assert.equal(soalType('اذكر أقسام'), 'sebut');
  assert.equal(soalType('اشرح العبارة'), 'jelas');
  assert.equal(soalType('علل ذلك'), 'alasan');
  assert.equal(soalType('كلام بلا فعل أمر'), 'lain');
});

test('sidik jari berubah saat soal bertambah, tidak tergantung urutan', () => {
  assert.equal(questionsSig(qs), questionsSig([...qs].reverse()));
  assert.notEqual(questionsSig(qs), questionsSig(qs.slice(1)));
});

test('kunci cache aman untuk REST', () => {
  assert.match(patternKey('أصول الفقه'), /^soalPattern_[0-9a-z]+$/);
  assert.equal(patternKey(' Ushul '), patternKey('ushul'));
});

test('input AI pakai nomor pendek', () => {
  assert.match(clusterInput(qs), /^q1: عرّف/);
  assert.match(clusterInput(qs), /\nq5: استدل/);
});

test('buildPattern: id asal/ganda diabaikan, sisa jadi Topik lain', () => {
  const p = buildPattern(qs, { topics: [
    { name: 'Hukum syar\'i', ids: ['q1', 'q3', 'q3', 'q99'] },
    { name: 'Kosong', ids: ['qx'] },
    { name: 'Hukum wadh\'i', ids: ['Q4', 'q1'] },
  ] }, { maddah: 'Ushul' });
  assert.deepEqual(p.topics.map(t => t.name), ['Hukum syar\'i', 'Hukum wadh\'i', 'Topik lain']);
  assert.deepEqual(p.topics[0].keys, ['bank:1:0', 'bank:2:0']);
  assert.deepEqual(p.topics[1].keys, ['bank:2:1']);
  assert.deepEqual(p.topics[2].keys, ['bank:1:1', 'bank:3:0']);
  assert.equal(p.sig, questionsSig(qs));
});

test('patternStats: frekuensi & tahun dihitung dari soal asli, topik panas di atas', () => {
  const p = buildPattern(qs, { topics: [{ name: 'Qiyas', ids: ['q5'] }, { name: 'Hukum', ids: ['q1', 'q3'] }] });
  const s = patternStats(p, qs);
  assert.equal(s.total, 5);
  assert.deepEqual(s.years, ['2025', '2024', '2023']);
  assert.equal(s.topics[0].name, 'Hukum');
  assert.equal(s.topics[0].yearCount, 2);
  assert.equal(s.topics[0].hot, true);
  assert.equal(s.topics[0].mainType, 'definisi');
  assert.equal(s.topics.at(-1).other, true);
  assert.equal(s.topics.find(t => t.name === 'Qiyas').hot, false);
  assert.equal(s.types[0].id, 'definisi');
});

test('topik yang soalnya sudah hilang dari bank dibuang', () => {
  const p = buildPattern(qs, { topics: [{ name: 'Hukum', ids: ['q1'] }] });
  const s = patternStats(p, qs.slice(1));
  assert.ok(!s.topics.some(t => t.name === 'Hukum'));
});

import { withMatch, missingHot } from '../src/soal-pattern.js';
import { cleanMatches } from '../api/_lib/ai-partner/soal-pattern.js';

test('cleanMatches: id t1.., status asal jadi tidak, letak dikosongkan bila tidak ada', () => {
  const m = cleanMatches({ matches: [
    { id: 't1', status: 'ada', where: 'الباب الأول: الحكم' },
    { id: 't2', status: 'mungkin', where: 'x' },
    { id: 't9', status: 'ada' }, { id: 't1', status: 'tidak' },
    { id: 't3', status: 'tidak', where: 'karangan' },
  ] }, 3);
  assert.deepEqual(m[0], { status: 'ada', where: 'الباب الأول: الحكم' });
  assert.deepEqual(m[1], { status: 'tidak', where: '' });
  assert.deepEqual(m[2], { status: 'tidak', where: '' });
  assert.equal(Object.keys(m).length, 3);
});

test('withMatch & missingHot', () => {
  const p = buildPattern(qs, { topics: [{ name: 'Hukum', ids: ['q1', 'q3'] }, { name: 'Qiyas', ids: ['q5'] }] });
  const rows = withMatch(patternStats(p, qs).topics, { Hukum: { status: 'tidak', where: '' }, Qiyas: { status: 'ada', where: 'القياس' } });
  assert.deepEqual(rows.map(r => r.name), ['Hukum', 'Qiyas']);
  assert.equal(rows[1].match.where, 'القياس');
  assert.deepEqual(missingHot(rows).map(r => r.name), ['Hukum']);
});
