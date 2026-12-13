import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, stepsFor, readiness, doneCounts, overdue, cleanExams, addDays, daysBetween } from '../src/imtihan-plan.js';

const today = '2027-01-01';
const ex = [
  { id: 'a', maddah: 'Ushul Fiqh', date: '2027-01-20', kind: 'tahriri' },
  { id: 'b', maddah: 'Nahwu', date: '2027-01-23', kind: 'syafawi' },
  { id: 'c', maddah: 'Tafsir', date: '2027-01-26', kind: 'tahriri' },
];

test('stepsFor: peta dulu, simulasi terakhir, urutan pahami→hafal→uji', () => {
  const s = stepsFor(12);
  assert.equal(s.length, 12); assert.equal(s[0], 'peta'); assert.equal(s.at(-1), 'simulasi');
  const order = s.slice(1, -1).map(x => ({ pahami: 0, hafal: 1, uji: 2 })[x]);
  assert.deepEqual(order, [...order].sort());
  assert.deepEqual(stepsFor(2), ['peta', 'simulasi']);
});

test('persiapan 2 minggu: mulai 14 hari sebelum imtihan pertama, semua sesi terjadwal sebelum imtihannya', () => {
  const p = buildPlan(ex, 14, today);
  assert.equal(p.start, '2027-01-06');
  assert.equal(p.short, false);
  for (const e of ex) {
    const mine = p.tasks.filter(t => t.examId === e.id && !['ringan'].includes(t.step));
    assert.ok(mine.every(t => t.date < e.date), e.maddah);
    assert.ok(mine.some(t => t.step === 'murajaah' && t.date === addDays(e.date, -1)));
    assert.ok(mine.some(t => t.step === 'simulasi'));
    assert.equal(mine.filter(t => t.step !== 'murajaah').length, 7);
  }
  // maksimal 3 sesi sehari
  const per = {}; for (const t of p.tasks) per[t.date] = (per[t.date] || 0) + 1;
  assert.ok(Object.values(per).every(n => n <= 3));
});

test('imtihan pertama lebih dulu disiapkan: sesi Ushul Fiqh selesai sebelum H-1-nya', () => {
  const p = buildPlan(ex, 14, today);
  const u = p.tasks.filter(t => t.examId === 'a');
  assert.ok(u.find(t => t.step === 'simulasi').date < '2027-01-19');
});

test('waktu kurang dari pilihan (1 bulan tapi imtihan 6 hari lagi): mulai hari ini, sesi dipangkas, peta & simulasi tetap', () => {
  const p = buildPlan([{ id: 'a', maddah: 'Ushul', date: '2027-01-07' }, { id: 'b', maddah: 'Nahwu', date: '2027-01-08' }], 30, today);
  assert.equal(p.start, today); assert.equal(p.short, true);
  const a = p.tasks.filter(t => t.examId === 'a' && t.step !== 'murajaah');
  const b = p.tasks.filter(t => t.examId === 'b' && t.step !== 'murajaah' && t.step !== 'ringan');
  assert.ok(a.length >= 1 && b.length >= 1);
  assert.ok(a.every(t => t.date < '2027-01-06'));
  assert.ok(b.every(t => t.date < '2027-01-07'));
  assert.ok(a.some(t => t.step === 'simulasi') && b.some(t => t.step === 'simulasi'));
});

test('hari imtihan: muraja\'ah ringan untuk mata kuliah berikutnya', () => {
  const p = buildPlan(ex, 7, today);
  const d = p.tasks.filter(t => t.date === '2027-01-20');
  assert.deepEqual(d.map(t => [t.step, t.examId]), [['ringan', 'b']]);
});

test('menyusun ulang: langkah yang sudah dikerjakan tidak diulang', () => {
  const p = buildPlan(ex, 14, today);
  const done = Object.fromEntries(p.tasks.filter(t => t.examId === 'a').slice(0, 3).map(t => [t.id, true]));
  const counts = doneCounts(p.tasks, done);
  assert.equal(counts.a, 3);
  const p2 = buildPlan(ex, 14, '2027-01-10', counts);
  assert.equal(p2.tasks.filter(t => t.examId === 'a' && t.step !== 'murajaah').length, 4);
  assert.ok(!p2.tasks.some(t => t.examId === 'a' && t.step === 'peta'));
});

test('readiness & overdue', () => {
  const p = buildPlan(ex, 14, today);
  const first = p.tasks.filter(t => t.examId === 'a');
  const done = { [first[0].id]: true };
  assert.ok(readiness(p.tasks, done).a > 0);
  assert.equal(readiness(p.tasks, done).b, 0);
  assert.ok(overdue(p.tasks, done, '2027-01-08').every(t => t.date < '2027-01-08' && !done[t.id]));
});

test('cleanExams & jadwal kosong/lewat', () => {
  const c = cleanExams([{ maddah: ' Fiqh ', date: '2027-02-01', kind: 'x' }, { maddah: '', date: '2027-02-01' }, { maddah: 'Hadits', date: '1/2/2027' }]);
  assert.equal(c.length, 2); assert.equal(c[0].kind, 'tahriri'); assert.equal(c[1].date, '');
  assert.equal(buildPlan([{ id: 'x', maddah: 'Lama', date: '2026-12-01' }], 14, today).tasks.length, 0);
  assert.equal(daysBetween('2027-01-01', '2027-01-31'), 30);
});

import { isTaskFree } from '../src/imtihan-plan.js';
test('akun gratis: peta selalu terbuka, 2 hari pertama terbuka, sisanya terkunci', () => {
  const p = buildPlan(ex, 14, today);
  const free = p.tasks.filter(t => isTaskFree(t, p.start));
  assert.ok(free.length > 0 && free.length < p.tasks.length);
  assert.ok(p.tasks.filter(t => t.step === 'peta').every(t => isTaskFree(t, p.start)));
  assert.ok(p.tasks.filter(t => t.date >= addDays(p.start, 2) && t.step !== 'peta').every(t => !isTaskFree(t, p.start)));
});
