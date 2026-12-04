import test from 'node:test';
import assert from 'node:assert/strict';
import { selectReminderTargets, reminderCampaign } from '../api/_lib/checkout-reminder.js';

const NOW = Date.parse('2026-12-02T12:00:00Z');
const ago = (h) => new Date(NOW - h * 3600e3).toISOString();
const row = (o) => ({ id: 'id' + Math.random(), plan: 'imtihan', amount: 199000, email: 'a@x.id', name: 'Ahmad', member_code: 'M1', created_at: ago(5), reminded_at: null, ...o });

test('mengingatkan tagihan 3-36 jam yang belum dibayar', () => {
  const t = selectReminderTargets({ pending: [row({ created_at: ago(5) })], now: NOW });
  assert.equal(t.length, 1);
});

test('terlalu baru atau terlalu lama dilewati', () => {
  const t = selectReminderTargets({ pending: [row({ created_at: ago(1) }), row({ email: 'b@x.id', created_at: ago(48) })], now: NOW });
  assert.equal(t.length, 0);
});

test('yang sudah membayar sejak itu dilewati (lewat email atau kode member)', () => {
  const pending = [row({ email: 'a@x.id' }), row({ email: 'b@x.id', member_code: 'M2' })];
  const t = selectReminderTargets({ pending, paid: [{ email: 'A@x.id' }, { email: 'zz@x.id', member_code: 'M2' }], now: NOW });
  assert.equal(t.length, 0);
});

test('yang berhenti berlangganan dilewati', () => {
  assert.equal(selectReminderTargets({ pending: [row()], optouts: [{ email: 'A@X.id' }], now: NOW }).length, 0);
});

test('sudah diingatkan, plan tidak dijual, atau email rusak dilewati', () => {
  const t = selectReminderTargets({ pending: [row({ reminded_at: ago(1) }), row({ email: 'c@x.id', plan: 'talkhis_1' }), row({ email: 'bukan-email' })], now: NOW });
  assert.equal(t.length, 0);
});

test('satu email dapat satu pengingat, memakai tagihan terbaru, semua id ditandai', () => {
  const old = row({ id: 'old', amount: 99000, plan: 'token', created_at: ago(20) });
  const fresh = row({ id: 'new', created_at: ago(6) });
  const t = selectReminderTargets({ pending: [old, fresh], now: NOW });
  assert.equal(t.length, 1);
  assert.equal(t[0].latest.id, 'new');
  assert.deepEqual(t[0].ids.sort(), ['new', 'old']);
});

test('isi email menyebut paket, harga, dan tautan gabung sesuai paket', () => {
  const c = reminderCampaign({ plan: 'token', amount: 99000 });
  assert.match(c.body, /Paket Token AI/);
  assert.match(c.body, /99\.000/);
  assert.match(c.cta_url, /^https:\/\/.+\/#\/gabung\?plan=token$/);
  assert.match(c.subject, /\{nama\}/);
});
