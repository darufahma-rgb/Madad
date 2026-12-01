import test from 'node:test';
import assert from 'node:assert/strict';
import { FEATURES, recordFeature } from '../api/_lib/features.js';

test('hanya fitur dalam daftar putih yang dicatat', async () => {
  const calls = [];
  const real = globalThis.fetch;
  process.env.SUPABASE_URL = 'http://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
  globalThis.fetch = async (u, o) => { calls.push([String(u), JSON.parse(o.body)]); return { ok: true }; };
  try {
    assert.equal(await recordFeature('TQ1', 'bank_soal'), true);
    assert.equal(await recordFeature('TQ1', 'mawaris_hitung', 'use'), true);
    assert.equal(await recordFeature('TQ1', 'entah'), false);
    assert.equal(await recordFeature('TQ1', 'bank_soal', 'hapus'), false);
    assert.equal(await recordFeature('', 'bank_soal'), false);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[1][1], { member_code: 'TQ1', feature: 'mawaris_hitung', kind: 'use' });
    assert.match(calls[0][0], /feature_usage\?on_conflict=day,member_code,feature,kind/);
  } finally { globalThis.fetch = real; }
  assert.ok(Object.keys(FEATURES).length > 10);
});
