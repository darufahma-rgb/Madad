import test from 'node:test';
import assert from 'node:assert/strict';
import { currentTerm, tahunOptions, cleanSlot, slotComplete, slotKey, slotId, facultiesFor, majorsFor, slotLabel, examsSig } from '../src/jadwal-lib.js';

test('tahun ajaran & fashl berjalan', () => {
  assert.deepEqual(currentTerm(new Date('2026-12-13')), { tahun: '2026/2027', fashl: 'awwal' });
  assert.deepEqual(currentTerm(new Date('2027-01-20')), { tahun: '2026/2027', fashl: 'awwal' });
  assert.deepEqual(currentTerm(new Date('2027-05-10')), { tahun: '2026/2027', fashl: 'tsani' });
  assert.deepEqual(currentTerm(new Date('2027-09-01')), { tahun: '2027/2028', fashl: 'awwal' });
  assert.deepEqual(tahunOptions(new Date('2026-12-13')), ['2025/2026', '2026/2027', '2027/2028']);
});

test('slot dibersihkan & kuncinya stabil, beda untuk banin/banat', () => {
  const s = cleanSlot({ tahun: '2026/2027', fashl: 'awwal', gender: 'banin', faculty: 'syariah', level: 2, major: 'wal_qanun', x: 1 });
  assert.ok(slotComplete(s));
  assert.equal(slotKey(s), slotKey({ ...s }));
  assert.notEqual(slotKey(s), slotKey({ ...s, gender: 'banat' }));
  assert.notEqual(slotKey(s), slotKey({ ...s, major: '' }));
  assert.match(slotKey(s), /^jadwalLib_[0-9a-z]+_26ai2$/);
  assert.equal(slotId(cleanSlot({ ...s, major: '' })).endsWith('|-'), true);
  assert.equal(cleanSlot({ tahun: '2026/2030' }).tahun, '');
  assert.equal(cleanSlot({ level: '9' }).level, '');
  assert.equal(cleanSlot({ faculty: 'x;drop' }).faculty, '');
  assert.ok(!slotComplete(cleanSlot({ tahun: '2026/2027', fashl: 'awwal', gender: 'banin', faculty: 'syariah' })));
});

test('fakultas & jurusan per banin/banat & tingkat', () => {
  const F = [{ id: 'syariah', label: 'Syariah', forGender: 'banin', majorsStartLevel: 1, majors: [{ id: 'islamiyah', label: 'Islamiyah' }] },
    { id: 'dirasat', label: 'Dirasat', forGender: 'banat', majorsStartLevel: 3, majors: [{ id: 'q', label: 'Q' }] }, { id: 'quran', label: 'Quran', forGender: 'all' }];
  assert.deepEqual(facultiesFor(F, 'banat').map(f => f.id), ['dirasat', 'quran']);
  assert.equal(majorsFor(F[1], '2').length, 0);
  assert.equal(majorsFor(F[1], '3').length, 1);
  assert.equal(slotLabel({ tahun: '2026/2027', fashl: 'awwal', gender: 'banin', faculty: 'syariah', level: '2', major: 'islamiyah' }, F), 'Syariah · Islamiyah · Tingkat 2 · Banin · Fashl Awwal 2026/2027');
});

test('sidik jari jadwal tidak tergantung urutan', () => {
  const a = [{ maddah: 'A', date: '2027-01-02' }, { maddah: 'B', date: '2027-01-05', kind: 'syafawi' }];
  assert.equal(examsSig(a), examsSig([...a].reverse()));
  assert.notEqual(examsSig(a), examsSig([{ ...a[0], date: '2027-01-03' }, a[1]]));
});
