import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMarketMap } from '../api/_lib/market-map.js';

test('peta pasar: dikelompokkan per fakultas × tingkat × banin/banat, kandidat = skor tertinggi', () => {
  const P = (code, faculty, level, gender) => ({ member_code: code, profile: { faculty, level, gender } });
  const profiles = [
    ...Array.from({ length: 20 }, (_, i) => P(`s${i}`, 'syariah', '2', 'banin')),
    ...Array.from({ length: 8 }, (_, i) => P(`d${i}`, 'dirasat', '3', 'banat')),
    P('u1', 'umum', '1', 'banin'), P('x1', 'syariah', 'mustawa', 'banin'),
  ];
  const paidCodes = new Set(['s0', 's1', 's2', 's3', 'd0']);
  const bank = [{ fakultas: 'syariah', tingkat: '2', tahun: '2023' }, { fakultas: 'syariah', tingkat: '2', tahun: '2024' }, { fakultas: 'syariah', tingkat: '2', tahun: '2025' }];
  const m = buildMarketMap({ profiles, paidCodes, bank, jadwal: [{ faculty: 'syariah', level: '2', gender: 'banin' }] });
  assert.equal(m.total, 28); assert.equal(m.paid, 5); assert.equal(m.unmapped, 2);
  const top = m.rows[0];
  assert.deepEqual([top.faculty, top.level, top.gender, top.users, top.paid, top.conv, top.bankSheets, top.bankYears, top.hasJadwal, top.candidate], ['syariah', '2', 'banin', 20, 4, 20, 3, 3, true, 1]);
  assert.equal(m.rows[1].bankYears, 0);
  assert.equal(m.rows[1].candidate, 2);
});
