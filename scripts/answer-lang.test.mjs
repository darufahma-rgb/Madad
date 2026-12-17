import test from 'node:test';
import assert from 'node:assert/strict';
import { withAiContext, answerLangNote } from '../api/_lib/ai-cost.js';
import { learnerContext } from '../api/_lib/ai-partner/prompts.js';

test('bahasa jawaban: catatan hanya untuk ms/en, judul format tidak diterjemahkan', () => {
  assert.equal(answerLangNote(), '');
  assert.equal(withAiContext({ lang: null }, () => answerLangNote()), '');
  const ms = withAiContext({ lang: 'ms' }, () => answerLangNote());
  assert.match(ms, /Bahasa Melayu Malaysia/);
  assert.match(ms, /jangan diterjemahkan/);
  const en = withAiContext({ lang: 'en' }, () => answerLangNote());
  assert.match(en, /English/);
  assert.equal(withAiContext({ lang: 'fr' }, () => answerLangNote()), '');
});

test('profil non-Azhar: negara kampus, jenjang pesantren, kegiatan masuk ke konteks AI', () => {
  assert.match(learnerContext({ school: 'kampus_luar', studyCountry: 'Yaman' }), /Kampusnya di Yaman/);
  assert.doesNotMatch(learnerContext({ school: 'kampus_luar', studyCountry: 'Negara lain' }), /Kampusnya/);
  assert.match(learnerContext({ school: 'pesantren', pesantrenLevel: 'wustha' }), /setingkat SMP/);
  assert.match(learnerContext({ school: 'umum', activity: 'pekerja' }), /bekerja/);
  // Isian yang tidak cocok dengan tempat belajarnya diabaikan.
  assert.doesNotMatch(learnerContext({ school: 'azhar', activity: 'pekerja' }), /bekerja/);
});
