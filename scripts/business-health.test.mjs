import test from 'node:test';
import assert from 'node:assert/strict';
import { businessHealth } from '../api/_lib/business-health.js';
test('return requires a later day within seven days; recent accounts not eligible; repeat includes earlier periods',()=>{
 const r=businessHealth({from:'2026-12-01',to:'2026-12-10',signups:[{code:'A',created_at:'2026-12-01'},{code:'B',created_at:'2026-12-09'},{code:'C',created_at:'2026-12-01'}],costs:[{member_code:'A',day:'2026-12-02'},{member_code:'C',day:'2026-12-01'}],payments:[{member_code:'A',amount:10,paid_at:'2026-11-01'},{member_code:'A',amount:10,paid_at:'2026-12-02'},{member_code:'B',amount:10,paid_at:'2026-12-03'},{member_code:'C',amount:0,paid_at:'2026-12-03'}]});
 assert.deepEqual(r,{eligible:2,returned:1,buyers:2,repeat:1});
});
