import test from 'node:test';
import assert from 'node:assert/strict';
import { isHeadingOnly, isTalkhisMd } from '../src/talkhis-doc.js';
import { babTalkhis } from '../src/talkhis-cetak.js';
import { buildReadingGuide, readingPrompt, readingSegments } from '../api/_lib/ai-partner/guided-reading.js';
import { handleTalkhis, headingItems, topicSource } from '../api/_lib/ai-partner/talkhis.js';

const isi = 'شرح مفصل للمسألة مع أمثلتها. '.repeat(25);
const MD = `## ﴿ الْبَابُ الْأَوَّلُ ﴾

### الْمَبْحَثُ الْأَوَّلُ

#### التَّعْرِيفُ (ص ٤)

1. **لُغَةً:** ${isi}
2. **اصْطِلَاحًا:** ${isi}

| الوجه | البيان |
|---|---|
| الأول | واضح |

### الْمَبْحَثُ الثَّانِي

${isi}

## ﴿ الْبَابُ الثَّانِي ﴾

### الْمَبْحَثُ الثَّالِثُ

${isi}`;

test('bab talkhis dikenali; muqarrar biasa tidak', () => {
  assert.ok(isTalkhisMd(MD));
  assert.ok(babTalkhis(MD).every(b => isTalkhisMd(b.teks)));
  assert.ok(!isTalkhisMd('الباب الأول\n\n### عنوان'));
  assert.ok(!isTalkhisMd('[[PDF 1]]\nنص المقرر'));
  assert.equal(headingItems('نص المقرر بلا عناوين'), null);
  assert.ok(isHeadingOnly('## باب\n\n### مبحث'));
  assert.ok(!isHeadingOnly('### مبحث\nنص'));
  assert.ok(!isHeadingOnly(''));
});

test('pemetaan talkhis memakai judulnya sendiri: tanpa AI, urut, dan tidak ada teks yang hilang', async () => {
  let saved;
  const tolak = async () => { throw new Error('AI tidak boleh dipanggil'); };
  const res = { status(c) { assert.equal(c, 200); return this; }, json: d => d };
  const out = await handleTalkhis({ code: 'm', tier: 'pro' }, { op: 'map', set_id: 's' }, res, {
    getOwnedSet: async () => ({ id: 's', title: 'x', content: MD, talkhis: null }), saveTalkhis: async (_c, _i, t) => { saved = t; },
    takeQuota: async () => null, resolveModels: tolak, callAIJson: tolak,
  });
  assert.equal(out.talkhis.stage, 'outline');
  assert.deepEqual(saved.topics.map(x => [x.bab, x.title]), [['الْبَابُ الْأَوَّلُ', 'الْمَبْحَثُ الْأَوَّلُ'], ['الْبَابُ الْأَوَّلُ', 'الْمَبْحَثُ الثَّانِي'], ['الْبَابُ الثَّانِي', 'الْمَبْحَثُ الثَّالِثُ']]);
  assert.equal(saved.topics.map(x => MD.slice(x.start, x.end)).join(''), MD);
  assert.ok(topicSource(MD, saved.topics[2]).startsWith('## ﴿ الْبَابُ الثَّانِي ﴾'));
});

test('judul dibaca bersama isinya, dan baris poin terjemahan dipertahankan', () => {
  const seg = readingSegments(MD);
  assert.ok(seg.every(s => !isHeadingOnly(MD.slice(s.start, s.end))));
  assert.ok(MD.slice(seg[0].start, seg[0].end).includes('#### التَّعْرِيفُ (ص ٤)\n\n1. '));
  const raw = { intro: 'Inti', sections: seg.map(s => ({ id: s.start, text: '- satu\n- dua' })) };
  assert.equal(buildReadingGuide(raw, seg, true).sections[0].text, '- satu\n- dua');
  assert.equal(buildReadingGuide(raw, seg).sections[0].text, '- satu - dua');
  assert.notEqual(readingPrompt(MD), readingPrompt('نص المقرر'));
});
