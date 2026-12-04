import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchAnalyticsRows } from '../api/_lib/analytics-rows.js';
test('reads beyond 20,000 rows without losing recent activation/cost records', async () => {
 const result = await fetchAnalyticsRows('ai_cost_log?select=id', async path => {
  const offset = Number(new URLSearchParams(path.split('?')[1]).get('offset'));
  return Array.from({length: Math.min(1000, Math.max(0, 21001-offset))}, (_,i)=>({id:offset+i}));
 });
 assert.equal(result.rows.length,21001);
 assert.equal(result.missing,false);
});
test('partial page failure must not become a complete metric', async () => {
 const result = await fetchAnalyticsRows('x?select=id', async path => path.includes('offset=0') ? Array(1000).fill({id:1}) : null);
 assert.equal(result.missing,true);
 assert.equal(result.incomplete,true);
});
