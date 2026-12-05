import test from 'node:test';
import assert from 'node:assert/strict';
import { looksSymbolGarbage } from '../src/garbled-symbols.js';

test('teks simbol dari font rusak terdeteksi', () => {
  const bad = '% §t� q¿˜Þ��É sÉ ˆÞ˜� q¿,r��˜, 1447¸BA qsÉ yÕ˜Ôx, gð˜� sÉ §t� q¿ÞÀÔ˜ q¿BzB�ˆB�ÔBx )ˆBzBÉ(A / qsBÉ yBÔB˜BÔBx';
  assert.equal(looksSymbolGarbage(bad), true);
});
test('teks normal dan Arab tidak ikut terdeteksi', () => {
  assert.equal(looksSymbolGarbage('Berdasarkan teks muqarrar pada bab ini, apakah poin utama yang ditegaskan penulis kitab?'), false);
  assert.equal(looksSymbolGarbage('الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين إياك نعبد وإياك نستعين'), false);
  assert.equal(looksSymbolGarbage("L'étudiant a lu le résumé de la leçon avec soin, puis il a rédigé une réponse claire pour son professeur avant la fin du cours de grammaire."), false);
});
