/* Pengingat email untuk pembeli yang menekan "Bayar" tapi tidak menyelesaikan pembayaran.
   Satu email per orang, paling cepat 3 jam setelah tagihan dibuat dan paling lambat 36 jam. Yang sudah membayar sejak
   itu, atau sudah berhenti berlangganan email, dilewati. Dikirim manual dari Admin → Email & Event (tanpa cron).
   Migrasi: migrations/checkout_reminder.sql. */
import { NOT_COUPON } from './talkhis-bank.js';
import { sbConfig, sbHeaders } from './member.js';
import { namaUtama } from '../../src/termin.js';
import { emailConfigured, toMessage, resendBatch, renderEmail } from './email.js';

const MIN_AGE_MS = 3 * 3600e3;
const MAX_AGE_MS = 36 * 3600e3;
const REMIND_PLANS = ['imtihan', 'token', 'library', 'rombongan'];
const BATCH = 50;
const MAX_PER_RUN = 200;
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

const PLAN_LABEL = {
  imtihan: 'Paket Imtihan',
  token: 'Paket Token AI',
  library: 'Talqeeh Library',
  rombongan: 'Paket Rombongan',
};
const siteUrl = () => (process.env.SITE_URL || 'https://talqeeh.id').replace(/\/+$/, '');
const rupiah = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

/* Pilih siapa yang diingatkan. Murni (tanpa jaringan) supaya mudah dites.
   pending: tagihan belum bayar; paid: tagihan lunas sejak jendela dibuka; optouts: email yang berhenti berlangganan. */
export const selectReminderTargets = ({ pending, paid = [], optouts = [], now = Date.now() }) => {
  const paidEmails = new Set(paid.map(p => String(p.email || '').toLowerCase()).filter(Boolean));
  const paidCodes = new Set(paid.map(p => p.member_code).filter(Boolean));
  const out = new Set(optouts.map(o => String(o.email || o).toLowerCase()));
  const byEmail = new Map();
  for (const row of pending) {
    const email = String(row.email || '').trim().toLowerCase();
    const age = now - Date.parse(row.created_at || '');
    if (!EMAIL_RE.test(email) || !REMIND_PLANS.includes(row.plan) || !(age >= MIN_AGE_MS && age <= MAX_AGE_MS)) continue;
    if (row.reminded_at) continue;
    if (paidEmails.has(email) || (row.member_code && paidCodes.has(row.member_code)) || out.has(email)) continue;
    const cur = byEmail.get(email);
    if (!cur) byEmail.set(email, { email, name: row.name || '', latest: row, ids: [row.id] });
    else {
      cur.ids.push(row.id);
      if (Date.parse(row.created_at) > Date.parse(cur.latest.created_at)) cur.latest = row;
    }
  }
  return [...byEmail.values()];
};

export const reminderCampaign = (row) => {
  const label = row.plan === 'imtihan' ? namaUtama() : PLAN_LABEL[row.plan] || 'Talqeeh';
  const reply = process.env.EMAIL_REPLY_TO ? 'Kalau ada kendala saat membayar (QRIS, transfer, atau e-wallet), balas email ini dan kami bantu.' : '';
  return {
    subject: '{nama}, pembayaran Talqeeh-mu belum selesai',
    body: [
      'Halo {nama},',
      `Tadi kamu mulai membayar *${label}* sebesar *${rupiah(row.amount)}* di Talqeeh, tapi pembayarannya belum selesai.`,
      '> Link pembayaran berlaku 24 jam. Kalau sudah kedaluwarsa, tidak apa-apa: tekan tombol di bawah dan tagihan baru dibuat otomatis.',
      '[[tombol]]',
      reply,
      'Kalau kamu sudah membayar, abaikan email ini. Kami hanya mengirim satu pengingat.',
    ].filter(Boolean).join('\n\n'),
    cta_label: 'Lanjutkan pembayaran',
    cta_url: `${siteUrl()}/#/gabung?plan=${row.plan}`,
  };
};

const sb = async (method, path, body, prefer) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: sbHeaders(key, prefer ? { Prefer: prefer } : {}),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  return { ok: r.ok, status: r.status, data };
};

const MIGRATION_HINT = 'Kolom pengingat belum ada. Jalankan migrations/checkout_reminder.sql di Supabase SQL Editor.';

export async function findReminderTargets(now = Date.now()) {
  const from = new Date(now - MAX_AGE_MS).toISOString();
  const to = new Date(now - MIN_AGE_MS).toISOString();
  const plans = REMIND_PLANS.join(',');
  const pending = await sb('GET', `payment_checkouts?status=eq.pending&reminded_at=is.null&plan=in.(${plans})&created_at=gte.${from}&created_at=lte.${to}&select=id,plan,amount,email,name,member_code,created_at,reminded_at&order=created_at.asc&limit=1000`);
  if (!pending.ok) return { error: pending.status === 400 ? MIGRATION_HINT : `Gagal membaca tagihan (${pending.status})` };
  const [paid, optouts] = await Promise.all([
    sb('GET', `payment_checkouts?status=eq.paid&paid_at=gte.${from}&select=email,member_code&limit=2000${NOT_COUPON}`),
    sb('GET', 'email_optouts?select=email&limit=20000'),
  ]);
  if (!paid.ok) return { error: `Gagal membaca pembayaran (${paid.status})` };
  return { targets: selectReminderTargets({ pending: pending.data || [], paid: paid.data || [], optouts: optouts.ok ? optouts.data || [] : [], now }) };
}

export const maskEmail = (e) => String(e).replace(/^(.{2}).*(@.*)$/, '$1•••$2');

/* Admin: hitung & pratinjau tanpa mengirim. */
export async function previewReminders() {
  const found = await findReminderTargets();
  if (found.error) return { ok: false, error: found.error };
  const t = found.targets;
  const sample = t[0] ? renderEmail(reminderCampaign(t[0].latest), { email: 'contoh@talqeeh.id', name: 'Ahmad' }) : null;
  return {
    ok: true,
    data: {
      configured: emailConfigured(),
      count: t.length,
      value: t.reduce((s, x) => s + (Number(x.latest.amount) || 0), 0),
      sample: t.slice(0, 5).map(x => ({ email: maskEmail(x.email), plan: x.latest.plan, amount: x.latest.amount })),
      subject: sample?.subject || null,
      html: sample?.html || null,
    },
  };
}

/* Kirim pengingat. Aman dipanggil berulang: tagihan yang sudah diingatkan ditandai reminded_at. */
export async function sendReminders({ limit = MAX_PER_RUN } = {}) {
  if (!emailConfigured()) return { ok: false, error: 'Email belum disiapkan: isi RESEND_API_KEY dan EMAIL_FROM di Vercel, lalu deploy ulang.' };
  const found = await findReminderTargets();
  if (found.error) return { ok: false, error: found.error };
  const targets = found.targets.slice(0, Math.min(limit, MAX_PER_RUN));
  let sent = 0, failed = 0, stopped = null;
  for (let i = 0; i < targets.length; i += BATCH) {
    const chunk = targets.slice(i, i + BATCH);
    const r = await resendBatch(chunk.map(t => toMessage(reminderCampaign(t.latest), { email: t.email, name: t.name })));
    if (!r.ok) {
      if (r.quota) { stopped = 'quota'; break; }
      failed += chunk.length;
      continue;
    }
    const ids = chunk.flatMap(t => t.ids);
    const mark = await sb('PATCH', `payment_checkouts?id=in.(${ids.join(',')})`, { reminded_at: new Date().toISOString() }, 'return=minimal');
    if (!mark.ok) return { ok: false, error: `Email terkirim tapi gagal menandai (${mark.status}). Hentikan dan cek agar tidak terkirim ganda.`, data: { sent: sent + chunk.length } };
    sent += chunk.length;
  }
  return { ok: true, data: { found: found.targets.length, sent, failed, stopped } };
}
