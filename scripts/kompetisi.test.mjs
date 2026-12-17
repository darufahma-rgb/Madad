// Kompetisi agen (/kompetisi): hitungan papan skor murni di src/kompetisi-config.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBoard, kekeluargaanOf, publicName, phaseAt, KOMPETISI } from '../src/kompetisi-config.js';

const EV = { ...KOMPETISI, startsAt: '2026-12-21T22:00:00Z', endsAt: '2027-01-10T21:59:59Z', maxSignupsPerDay: 3 };
const LIST = [{ kode: 'kpj', nama: 'KPJ' }, { kode: 'kmm', nama: 'KMM' }];

test('kode kekeluargaan dibaca dari awalan tautan agen', () => {
  assert.equal(kekeluargaanOf('kpj-ahmad', LIST).nama, 'KPJ');
  assert.equal(kekeluargaanOf('ahmad', LIST), null);
  assert.equal(kekeluargaanOf('xyz-ahmad', LIST), null);
});

test('nama publik dipendekkan', () => {
  assert.equal(publicName('Ahmad Fauzi Rahman'), 'Ahmad F.');
  assert.equal(publicName('Lulu'), 'Lulu');
  assert.equal(publicName(''), 'Agen');
});

test('poin: daftar 1, nyobain +3, beli +5; hanya dalam periode; agen di luar daftar kekeluargaan diabaikan', () => {
  const board = computeBoard({
    agents: [{ slug: 'kpj-ahmad', name: 'Ahmad Fauzi' }, { slug: 'kmm-lulu', name: 'Lulu' }, { slug: 'budi', name: 'Budi' }],
    members: [
      { code: 'A1', affiliate_slug: 'kpj-ahmad', created_at: '2026-12-22T10:00:00Z' },
      { code: 'A2', affiliate_slug: 'kpj-ahmad', created_at: '2026-12-22T11:00:00Z' },
      { code: 'OLD', affiliate_slug: 'kpj-ahmad', created_at: '2026-12-01T10:00:00Z' },
      { code: 'L1', affiliate_slug: 'kmm-lulu', created_at: '2026-12-23T10:00:00Z' },
      { code: 'B1', affiliate_slug: 'budi', created_at: '2026-12-23T10:00:00Z' },
    ],
    triedCodes: new Set(['A1', 'OLD', 'L1']),
    purchases: [{ affiliate_slug: 'kmm-lulu', paid_at: '2026-12-24T10:00:00Z' }, { affiliate_slug: 'kpj-ahmad', paid_at: '2026-11-01T00:00:00Z' }],
  }, EV, LIST);
  assert.deepEqual(board.agents.map(r => [r.agen, r.daftar, r.nyobain, r.beli, r.poin]), [['Lulu', 1, 1, 1, 9], ['Ahmad F.', 2, 1, 0, 5]]);
  assert.deepEqual(board.teams.map(t => [t.nama, t.poin]), [['KMM', 9], ['KPJ', 5]]);
});

test('lonjakan: pendaftar di atas batas harian tidak diberi poin dan ditandai', () => {
  const members = Array.from({ length: 5 }, (_, i) => ({ code: `X${i}`, affiliate_slug: 'kpj-ahmad', created_at: `2026-12-22T1${i}:00:00Z` }));
  const board = computeBoard({ agents: [{ slug: 'kpj-ahmad', name: 'Ahmad' }], members, triedCodes: new Set(), purchases: [] }, EV, LIST);
  assert.equal(board.agents[0].daftar, 3);
  assert.equal(board.agents[0].lonjakan, true);
});

test('bonus target: tercapai saat nyobain >= target', () => {
  const ev = { ...EV, bonus: { ...EV.bonus, target: 1 } };
  const board = computeBoard({ agents: [{ slug: 'kpj-a', name: 'A' }], members: [{ code: 'M', affiliate_slug: 'kpj-a', created_at: '2026-12-25T00:00:00Z' }], triedCodes: new Set(['M']), purchases: [] }, ev, LIST);
  assert.equal(board.agents[0].bonus, true);
});

test('fase hitung mundur', () => {
  assert.equal(phaseAt(Date.parse('2026-12-20T00:00:00Z'), EV).phase, 'soon');
  assert.equal(phaseAt(Date.parse('2027-01-01T00:00:00Z'), EV).phase, 'live');
  assert.equal(phaseAt(Date.parse('2027-01-12T00:00:00Z'), EV).phase, 'done');
});
