// Semua fitur belajar memakai aturan bahasa yang sama; hasil yang seluruhnya Arab tidak ikut.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../api/_lib/ai-partner/prompts.js';

test('penjelasan untuk pelajar memuat aturan bahasa belajar', () => {
  const all = {
    ringkasan: P.summaryPrompt('id'), dwibahasa: P.summaryPrompt('id+ar'), kuliah: P.lectureTalkhisPrompt('id'),
    flashcards: P.PROMPTS.flashcards, quiz: P.PROMPTS.quiz, tf: P.PROMPTS.tf, mindmap: P.PROMPTS.mindmap, essays: P.PROMPTS.essays,
    nilai: P.GRADE_PROMPT, irab: P.IRAB_PROMPT, tutor: P.tutorSystem('x', 'y'), tanya: P.promptChatSystem(), syafawi: P.syafawiSystem('x', 'y'),
    laporanSyafawi: P.SYAFAWI_REPORT_PROMPT, laporanTahriri: P.TAHRIRI_REPORT_PROMPT,
  };
  for (const [nama, p] of Object.entries(all)) assert.equal(p.split(P.STUDY_LANGUAGE).length, 2, nama);
});

test('hasil berbahasa Arab penuh tidak memuat aturan bahasa Indonesia', () => {
  for (const p of [P.summaryPrompt('ar'), P.lectureTalkhisPrompt('ar'), P.FLASHCARDS_AR, P.TASYKIL_PROMPT, P.OCR_PROMPT]) assert.ok(!p.includes(P.STUDY_LANGUAGE));
});

test('hasil JSON yang tampil sebagai teks pendek diminta tanpa markdown; jawaban model tahriri tetap markdown', () => {
  for (const k of ['flashcards', 'quiz', 'tf', 'glossary', 'mindmap']) assert.ok(P.PROMPTS[k].includes(P.JSON_TEXT), k);
  assert.ok(P.GRADE_PROMPT.includes(P.JSON_TEXT));
  assert.ok(!P.PROMPTS.essays.includes(P.JSON_TEXT));
});
