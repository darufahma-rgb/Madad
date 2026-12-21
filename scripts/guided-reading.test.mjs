import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReadingGuide, readingSegments } from '../api/_lib/ai-partner/guided-reading.js';
import { handleTalkhis } from '../api/_lib/ai-partner/talkhis.js';

test('each source paragraph is paired separately while wrapped lines stay together', () => {
  const source = 'الفقرة الأولى\r\nتكملة الفقرة\r\n \r\nالفقرة الثانية';
  assert.deepEqual(readingSegments(source).map(s => source.slice(s.start, s.end)), ['الفقرة الأولى\r\nتكملة الفقرة', 'الفقرة الثانية']);
});

test('a long scanned paragraph is split at sentences and example markers, offsets intact', () => {
  const pad = ' وهذا كلام يشرح القاعدة بتفصيل يطول حتى يتضح المعنى للطالب المبتدئ في هذا الفن';
  const source = 'القاعدة الرابعة: الأصل العدم' + pad.repeat(3) + '.\nالأول: الوطء، إذا اختلف الزوجان في حصوله' + pad.repeat(2)
    + '.\nالثاني: خيار الشرط، إذا ادعى أحدهما شرطه' + pad.repeat(2) + '.\nالثالث: أكل طعام الغير' + pad + '.';
  const pieces = readingSegments(source, '', { split: true }).map(s => source.slice(s.start, s.end));
  assert.ok(pieces.length >= 4, `dapat ${pieces.length} potongan`);
  assert.ok(pieces[1].startsWith('الأول:') && pieces.some(p => p.startsWith('الثاني:')) && pieces.some(p => p.startsWith('الثالث:')));
  assert.equal(pieces.join('\n'), source);
  assert.equal(readingSegments(source).length, 1);   // tanpa split (talkhis Markdown) tetap satu
});

test('guided reading follows exact source offsets and retains unreadable pages in place', () => {
  const source = 'Definisi\n[[PDF 8 | belum terbaca | upload-1]]\n\n[[PDF 9 | mungkin terpotong]]\nSyarat dan pengecualian';
  const segments = readingSegments(source, '[[PDF 7]]\n');
  assert.deepEqual(segments.map(s => s.page), [7, 8, 9]);
  const [first, , last] = segments;
  const guide = buildReadingGuide({ intro: 'Inti', sections: [
    { id: last.start, text: 'Syarat dan pengecualian' }, { id: first.start, text: 'Definisi' },
  ] }, segments);
  assert.deepEqual(guide.sections.map(s => s.text), ['Definisi', '', 'Syarat dan pengecualian']);
  assert.equal(source.slice(last.start, last.end).trim(), 'Syarat dan pengecualian');
  assert.equal(guide.sections[1].status, 'belum terbaca');
  assert.equal(guide.sections[2].status, 'mungkin terpotong');
  assert.equal(buildReadingGuide({ intro: 'Inti', sections: [{ id: first.start, text: 'Definisi' }] }, segments), null);
});

test('the Talkhis endpoint generates from original source once and reuses the saved guide', async () => {
  const content = 'Definisi dari muqarrar.';
  const set = { id: 'set', content, talkhis: { stage: 'outline', topics: [{ id: 'topic', start: 0, end: content.length, text: '', reading_guide: { key: 'legacy', intro: 'Format lama' } }] } };
  let calls = 0;
  let quota = 0;
  const deps = {
    getOwnedSet: async () => structuredClone(set),
    consumeQuota: async () => { quota++; return true; },
    resolveModels: async () => ({ default: 'test' }),
    callAIJson: async ({ messages }) => {
      calls++;
      assert.deepEqual(JSON.parse(messages[0].content), [{ id: 0, text: content }]);
      return { intro: 'Inti', sections: [{ id: 0, text: 'Penjelasan' }] };
    },
    saveTalkhis: async (_, id, talkhis) => { assert.equal(id, set.id); set.talkhis = structuredClone(talkhis); },
  };
  const response = { status(code) { assert.equal(code, 200); return this; }, json: data => data };
  const read = () => handleTalkhis({ code: 'member', tier: 'pro' }, { op: 'guided-reading', set_id: set.id, topic_id: 'topic' }, response, deps);
  const first = await read();
  assert.equal(first.talkhis.topics[0].reading_guide.sections[0].text, 'Penjelasan');
  assert.equal(first.talkhis.topics[0].reading_guide.format, 'arab-id-paragraph-short');
  assert.deepEqual(await read(), first);
  assert.equal(calls, 1);
  assert.equal(quota, 1);
});
