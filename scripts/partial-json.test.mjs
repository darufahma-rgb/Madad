// I'rab bertahap: hasil sementara dari JSON yang masih mengalir (src/partial-json.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partialJson, partialString } from '../src/partial-json.js';

const full = '{"teks":"مُلَخَّصُ أُصُولِ الْفِقْهِ","terjemah_harfiyah":"ringkasan ushul fikih","terjemah_bebas":"Ringkasan Ushul Fikih","irab":[{"kata":"مُلَخَّصُ","irab":"خَبَرٌ","penjelasan":"khabar"},{"kata":"أُصُولِ","irab":"مُضَافٌ إِلَيْهِ","penjelasan":"mudhaf ilaih"}],"mufradat":[],"catatan":""}';

test('terjemah terbaca walau kutip penutupnya belum datang', () => {
  const cut = full.slice(0, full.indexOf('Ringkasan Ushul') + 9);
  assert.equal(partialString(cut, 'terjemah_harfiyah'), 'ringkasan ushul fikih');
  assert.equal(partialString(cut, 'terjemah_bebas'), 'Ringkasan');
  assert.equal(partialJson(cut), null);
});

test("i'rab muncul kata demi kata", () => {
  const one = full.slice(0, full.indexOf('},{') + 1);
  const p = partialJson(one);
  assert.equal(p.irab.length, 1);
  assert.equal(p.terjemah_bebas, 'Ringkasan Ushul Fikih');
  assert.equal(partialJson(full).irab.length, 2);
});
