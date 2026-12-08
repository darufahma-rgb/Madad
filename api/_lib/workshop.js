/* Pendaftaran workshop "Menuju Imtihan: Belajar Efektif dengan AI" (halaman /event).
   - Pendaftar wajib login Google, jadi setiap pendaftar punya akun Talqeeh (akun gratis dibuat otomatis).
   - Bayar Rupiah lewat Mayar dan lunas otomatis. Bayar Pound Mesir dicatat menunggu, lalu ditandai lunas oleh admin.
   - Tiket workshop TIDAK mengaktifkan Library: tabelnya terpisah dari payment_checkouts. Peserta yang lunas mendapat
     token latihan (WORKSHOP.practiceTokens) sekali, supaya sesi praktik tidak terhenti karena token habis.
   - Kuota: kursi dipegang pendaftar lunas, dan pendaftar belum bayar selama HOLD_MS. Kalau penuh, pendaftaran ditutup.
   Tabel: migrations/event_registrations.sql. Selama tabel belum ada, semua fungsi mengembalikan "belum siap". */
import { sbConfig, sbHeaders } from './member.js';
import { mayarRequest, isPaidRequest, mayarConfigured, MayarError } from './payments.js';
import { grantTokens, tokensOn } from './tokens.js';

export const WORKSHOP = {
  slug: 'menuju-imtihan',
  name: 'Menuju Imtihan: Belajar Efektif dengan AI',
  quota: 50,
  price: { IDR: 120000, EGP: 360 },
  // Pendaftaran ditutup saat acara mulai: Senin 7 Desember 2026, 14.00 waktu Kairo (UTC+2).
  closesAt: '2026-12-07T12:00:00Z',
  // Grup WhatsApp peserta. Hanya dikirim ke pendaftar yang SUDAH LUNAS (lihat publicRow), tidak pernah ke halaman publik.
  groupUrl: 'https://chat.whatsapp.com/HIuG5NRzFIACV1VXofRI5s',
  // Token latihan untuk tiap peserta lunas, diberikan sekali per akun. Pada tarif fitur 200%, 10.000 token = paling banyak $0,50 biaya AI.
  practiceTokens: 10000,
};

/* Beri token latihan kepada peserta yang sudah lunas. Aman dipanggil berulang: pemberian dicatat dengan ref unik per
   akun, jadi tidak pernah dobel. Tidak pernah melempar error (pendaftaran tidak boleh gagal karena token). */
export async function grantPracticeTokens(rows) {
  try {
    const paid = (Array.isArray(rows) ? rows : [rows]).filter(r => r && r.status === 'paid' && r.member_code);
    if (!paid.length || !WORKSHOP.practiceTokens || !(await tokensOn())) return 0;
    const done = await Promise.all(paid.map(r => grantTokens(r.member_code, WORKSHOP.practiceTokens, 'workshop', `workshop:${WORKSHOP.slug}`)));
    return done.filter(Boolean).length;
  } catch (err) {
    console.warn('[workshop] token latihan gagal:', err.message);
    return 0;
  }
}

const HOLD_MS = 24 * 3600 * 1000;         // lama kursi dipegang pendaftar yang belum bayar
const LINK_TTL_MS = 24 * 3600 * 1000;     // masa berlaku tautan bayar Mayar
const STATUS_CHECK_GAP_MS = 8000;
const FIELDS = 'id,event_slug,auth_user_id,member_code,email,name,whatsapp,currency,amount,status,mayar_id,link,link_at,checked_at,held_at,paid_at,paid_via,note,created_at';
const PAY_TITLE = 'Talqeeh Workshop Menuju Imtihan';

const sb = () => {
  const { url, key } = sbConfig();
  return { url, h: (extra) => sbHeaders(key, extra) };
};

// null = tabel belum ada / server belum siap; array = hasil.
async function select(query) {
  const { url, h } = sb();
  if (!url) return null;
  const r = await fetch(`${url}/rest/v1/event_registrations?${query}`, { headers: h() }).catch(() => null);
  if (!r || !r.ok) return null;
  return r.json().catch(() => null);
}

async function patch(id, body, extraFilter = '') {
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/event_registrations?id=eq.${encodeURIComponent(id)}${extraFilter}&select=${FIELDS}`, {
    method: 'PATCH', headers: h({ Prefer: 'return=representation' }), body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`event_registrations patch ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const holding = (row, now = Date.now()) =>
  row.status === 'paid' || (row.status === 'pending' && now - Date.parse(row.held_at || row.created_at) < HOLD_MS);

// Kursi terpakai sekarang (tidak menghitung baris exceptId). null = tabel belum siap.
async function seatsTaken(exceptId = null) {
  const rows = await select(`event_slug=eq.${WORKSHOP.slug}&status=in.(pending,paid)&select=id,status,held_at,created_at&limit=1000`);
  if (!rows) return null;
  return rows.filter(r => r.id !== exceptId && holding(r)).length;
}

export const workshopClosed = (now = Date.now()) => now >= Date.parse(WORKSHOP.closesAt);

const publicRow = (row) => row && ({
  id: row.id, status: row.status, currency: row.currency, amount: row.amount, name: row.name, whatsapp: row.whatsapp,
  link: row.status === 'pending' && row.currency === 'IDR' && row.link && Date.now() - Date.parse(row.link_at || row.created_at) < LINK_TTL_MS ? row.link : null,
  seatHeld: holding(row), paidAt: row.paid_at || null,
  groupUrl: row.status === 'paid' && /^https:\/\/chat\.whatsapp\.com\//.test(WORKSHOP.groupUrl || '') ? WORKSHOP.groupUrl : null,
});

export async function getMyRegistration(authUserId) {
  const rows = await select(`event_slug=eq.${WORKSHOP.slug}&auth_user_id=eq.${encodeURIComponent(authUserId)}&select=${FIELDS}&limit=1`);
  return rows ? rows[0] || null : null;
}

// Info publik untuk halaman event: dibuka atau tidak, dan sisa kursi.
export async function workshopInfo() {
  const taken = await seatsTaken();
  if (taken == null) return { ready: false };
  const left = Math.max(0, WORKSHOP.quota - taken);
  return { ready: true, closed: workshopClosed(), full: left === 0, left, quota: WORKSHOP.quota, mayar: mayarConfigured() };
}

const cleanName = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 80);
const cleanWa = (v) => String(v || '').replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '').slice(0, 18);

async function createPaymentLink(row, appOrigin) {
  const request = {
    name: PAY_TITLE,
    amount: row.amount,
    email: row.email,
    description: `${WORKSHOP.name} untuk ${row.email}`,
    expiredAt: new Date(Date.now() + LINK_TTL_MS).toISOString(),
    extraData: { workshopId: row.id, event: WORKSHOP.slug },
  };
  const redirectUrl = appOrigin ? `${appOrigin}/event?reg=${row.id}` : null;
  let data;
  try {
    data = await mayarRequest('/payments/create', { method: 'POST', body: redirectUrl ? { ...request, redirectUrl } : request });
  } catch (err) {
    if (!(redirectUrl && err instanceof MayarError && err.status === 400)) throw err;
    data = await mayarRequest('/payments/create', { method: 'POST', body: request });
  }
  if (!data?.id || !data?.link) throw new Error('Mayar tidak mengembalikan link pembayaran');
  const [saved] = await patch(row.id, { mayar_id: data.id, link: data.link, link_at: new Date().toISOString() });
  return saved;
}

/* Daftar atau perbarui pendaftaran. Kembalian { ok, status, registration }.
   status: registered | paid | invalid | closed | full | not_ready | payment_unavailable */
export async function registerWorkshop({ user, member, name, whatsapp, currency, appOrigin }) {
  const cur = currency === 'EGP' ? 'EGP' : currency === 'IDR' ? 'IDR' : null;
  const nm = cleanName(name), wa = cleanWa(whatsapp);
  if (!cur || nm.length < 3 || wa.replace(/\D/g, '').length < 8) return { ok: false, status: 'invalid' };

  let row = await getMyRegistration(user.id);
  if (row === null && (await seatsTaken()) == null) return { ok: false, status: 'not_ready' };
  if (row?.status === 'paid') return { ok: true, status: 'paid', registration: publicRow(row) };
  if (workshopClosed()) return { ok: false, status: 'closed' };

  // Kursi: pendaftar baru, atau pendaftar lama yang pegangannya sudah lewat, harus masih kebagian.
  if (!row || !holding(row)) {
    const taken = await seatsTaken(row?.id || null);
    if (taken == null) return { ok: false, status: 'not_ready' };
    if (taken >= WORKSHOP.quota) return { ok: false, status: 'full' };
  }

  const fields = { name: nm, whatsapp: wa, currency: cur, amount: WORKSHOP.price[cur], member_code: member?.code || row?.member_code || null };
  if (row) {
    const reset = row.currency !== cur || row.status === 'cancelled' || !holding(row);
    [row] = await patch(row.id, {
      ...fields, status: 'pending',
      ...(reset ? { held_at: new Date().toISOString(), mayar_id: null, link: null, link_at: null } : {}),
    });
  } else {
    const { url, h } = sb();
    const r = await fetch(`${url}/rest/v1/event_registrations?select=${FIELDS}`, {
      method: 'POST', headers: h({ Prefer: 'return=representation' }),
      body: JSON.stringify({ event_slug: WORKSHOP.slug, auth_user_id: user.id, email: user.email, ...fields }),
    });
    if (r.status === 409) row = await getMyRegistration(user.id);       // permintaan paralel dari akun yang sama
    else if (!r.ok) throw new Error(`event_registrations insert ${r.status}: ${(await r.text()).slice(0, 200)}`);
    else row = (await r.json())[0];
    if (!row) return { ok: false, status: 'not_ready' };
  }

  if (cur === 'IDR') {
    const fresh = row.link && Date.now() - Date.parse(row.link_at || row.created_at) < LINK_TTL_MS;
    if (!fresh) {
      if (!mayarConfigured()) return { ok: true, status: 'payment_unavailable', registration: publicRow(row) };
      row = await createPaymentLink(row, appOrigin);
    }
  }
  return { ok: true, status: 'registered', registration: publicRow(row) };
}

async function markPaid(row, via) {
  const claimed = await patch(row.id, { status: 'paid', paid_at: new Date().toISOString(), paid_via: via }, '&status=eq.pending');
  if (claimed[0]) await grantPracticeTokens(claimed[0]);
  return claimed[0] || null;
}

// Dipanggil halaman event saat peserta kembali dari Mayar: tanya Mayar apakah sudah dibayar.
export async function refreshRegistration(row) {
  if (!row || row.status !== 'pending' || row.currency !== 'IDR' || !row.mayar_id) return row;
  if (row.checked_at && Date.now() - Date.parse(row.checked_at) < STATUS_CHECK_GAP_MS) return row;
  await patch(row.id, { checked_at: new Date().toISOString() });
  const data = await mayarRequest(`/payments/${encodeURIComponent(row.mayar_id)}`);
  if (!isPaidRequest(data)) return row;
  return (await markPaid(row, 'status_check')) || { ...row, status: 'paid' };
}

export const publicRegistration = publicRow;

/* Webhook Mayar: cocokkan payment.received dengan pendaftaran workshop. Kembalian null kalau bukan pembayaran
   workshop (atau tabel belum ada), supaya alur pembayaran lain tidak terganggu. */
const ID_PATTERN = /^[A-Za-z0-9_-]{6,80}$/;
export async function matchWorkshopWebhook(data) {
  const ids = [...new Set([
    data.productId, data.paymentLinkId, data.paymentRequestId, data.paymentLinkTransactionId,
    data.transactionId, data.id, data.extraData?.workshopId,
  ].filter(v => typeof v === 'string' && ID_PATTERN.test(v)))];
  if (!ids.length) return null;
  const list = ids.map(v => `"${v}"`).join(',');
  const uuids = ids.filter(v => /^[0-9a-f-]{36}$/i.test(v)).map(v => `"${v}"`).join(',');
  const filter = [`mayar_id.in.(${list})`, uuids && `id.in.(${uuids})`].filter(Boolean).join(',');
  const rows = await select(`event_slug=eq.${WORKSHOP.slug}&or=(${filter})&select=${FIELDS}&limit=1`);
  const row = rows && rows[0];
  if (!row || row.currency !== 'IDR') return null;
  if (Number.isFinite(data.amount) && data.amount < row.amount) return { handledAs: 'workshop_amount_mismatch', memberCode: row.member_code };
  if (row.status === 'pending') await markPaid(row, 'webhook');
  return { handledAs: 'workshop', memberCode: row.member_code };
}

/* ── Admin ── */

export async function listRegistrations() {
  // Kolom attended_at (migrations/event_attendance.sql) dicoba dulu; belum ada → daftar tetap tampil tanpa check-in.
  const q = `event_slug=eq.${WORKSHOP.slug}&order=created_at.asc&limit=1000`;
  let attendance = true;
  let rows = await select(`${q}&select=${FIELDS},attended_at`);
  if (!rows) { attendance = false; rows = await select(`${q}&select=${FIELDS}`); }
  if (!rows) return { ready: false, rows: [], summary: null };
  const paid = rows.filter(r => r.status === 'paid');
  // Admin membuka daftar peserta = semua yang lunas dipastikan sudah menerima token latihan (termasuk yang lunas sebelum fitur ini ada).
  await grantPracticeTokens(paid);
  return {
    ready: true,
    attendance,
    rows: rows.map(r => ({ ...r, seat_held: holding(r) })),
    summary: {
      attended: rows.filter(r => r.status !== 'cancelled' && r.attended_at).length,
      quota: WORKSHOP.quota,
      paid: paid.length,
      holding: rows.filter(r => r.status === 'pending' && holding(r)).length,
      pending: rows.filter(r => r.status === 'pending').length,
      cancelled: rows.filter(r => r.status === 'cancelled').length,
      free: paid.filter(r => r.paid_via === 'gratis').length,
      idr: paid.filter(r => r.currency === 'IDR' && r.paid_via !== 'gratis').reduce((a, r) => a + r.amount, 0),
      egp: paid.filter(r => r.currency === 'EGP' && r.paid_via !== 'gratis').reduce((a, r) => a + r.amount, 0),
    },
  };
}

// Admin menandai lunas (mis. pembayaran Pound Mesir), mengembalikan ke menunggu, atau membatalkan.
// free = true: kursi gratis (undangan/sponsor). Dicatat sebagai lunas dengan paid_via 'gratis', tidak dihitung sebagai pemasukan.
export async function setRegistrationStatus(id, status, note, free = false) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || '')) || !['paid', 'pending', 'cancelled'].includes(status)) return { ok: false, error: 'Permintaan tidak valid' };
  const rows = await select(`id=eq.${id}&event_slug=eq.${WORKSHOP.slug}&select=${FIELDS}&limit=1`);
  if (!rows) return { ok: false, error: 'Tabel pendaftaran belum ada. Jalankan migrations/event_registrations.sql.' };
  const row = rows[0];
  if (!row) return { ok: false, error: 'Pendaftar tidak ditemukan' };
  if (status === 'paid' && row.status !== 'paid') {
    const taken = await seatsTaken(row.id);
    if (taken != null && taken >= WORKSHOP.quota) return { ok: false, error: `Kuota ${WORKSHOP.quota} kursi sudah penuh.` };
  }
  const now = new Date().toISOString();
  const body = status === 'paid'
    ? { status, paid_at: row.paid_at || now, paid_via: free ? 'gratis' : (row.paid_via === 'gratis' ? 'admin' : row.paid_via || 'admin') }
    : status === 'pending' ? { status, paid_at: null, paid_via: null, held_at: now }
      : { status, paid_at: null, paid_via: null };
  const [saved] = await patch(row.id, { ...body, ...(typeof note === 'string' ? { note: note.trim().slice(0, 200) } : {}) });
  await grantPracticeTokens(saved);
  return { ok: true, row: { ...saved, seat_held: holding(saved) } };
}

// Panitia mencatat peserta yang sudah hadir. Semua pendaftar yang tidak dibatalkan bisa di-check-in (yang belum lunas atau bayar Pound tetap ditandai hadir; pelunasannya diurus terpisah).
export async function setAttendance(id, attended) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return { ok: false, error: 'Permintaan tidak valid' };
  const rows = await select(`id=eq.${id}&event_slug=eq.${WORKSHOP.slug}&select=id,name,status&limit=1`);
  if (!rows) return { ok: false, error: 'Tabel pendaftaran belum ada. Jalankan migrations/event_registrations.sql.' };
  if (!rows[0]) return { ok: false, error: 'Pendaftar tidak ditemukan' };
  if (rows[0].status === 'cancelled') return { ok: false, error: 'Pendaftaran ini sudah dibatalkan.' };
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/event_registrations?id=eq.${encodeURIComponent(id)}&select=id,attended_at`, {
    method: 'PATCH', headers: h({ Prefer: 'return=representation' }), body: JSON.stringify({ attended_at: attended ? new Date().toISOString() : null }),
  });
  if (!r.ok) {
    const t = await r.text();
    return { ok: false, error: /attended_at/.test(t) ? 'Kolom daftar hadir belum ada. Jalankan migrations/event_attendance.sql di Supabase.' : 'Gagal menyimpan kehadiran.' };
  }
  const saved = (await r.json())?.[0];
  return { ok: true, row: saved };
}

/* Check-in panitia (halaman /panitia, dijaga PIN): semua pendaftar yang tidak dibatalkan (lunas, belum bayar, dan yang
   membayar Pound), dengan detail yang dibutuhkan panitia di meja registrasi: kontak, status dan nominal bayar. PIN 4 digit
   lemah, jadi PIN sebaiknya diganti (env PANITIA_PIN) dan tebakan salahnya dibatasi di login.js. */
export async function listCheckin() {
  const q = `event_slug=eq.${WORKSHOP.slug}&status=in.(paid,pending)&order=name.asc&limit=1000`;
  const base = 'id,name,email,whatsapp,status,currency,amount,paid_via,paid_at,created_at,note,member_code';
  // Kolom opsional dicoba bertahap: attended_at (event_attendance.sql), joined_group_at (event_group.sql), declined_at (event_declined.sql).
  let attendance = true, group = true, declined = true;
  let rows = await select(`${q}&select=${base},attended_at,joined_group_at,declined_at`);
  if (!rows) { declined = false; rows = await select(`${q}&select=${base},attended_at,joined_group_at`); }
  if (!rows) { group = false; rows = await select(`${q}&select=${base},attended_at`); }
  if (!rows) { attendance = false; rows = await select(`${q}&select=${base}`); }
  if (!rows) return { ready: false, attendance: false, group: false, declined: false, rows: [], attended: 0 };
  const bonus = await bonusStatus(rows);
  // member_code tidak dikirim ke halaman panitia; cukup penanda bonus token sudah diberikan atau belum.
  const out = rows.map(({ member_code, ...r }) => ({ ...r, attended_at: r.attended_at || null, joined_group_at: r.joined_group_at || null, declined_at: r.declined_at || null, bonus_given: !!bonus[r.id], has_account: !!member_code }));
  return { ready: true, attendance, group, declined, rows: out, attended: out.filter(r => r.attended_at).length, bonusTokens: WORKSHOP_BONUS_TOKENS, bonusEnabled: true, tokenPinRequired: !!process.env.PANITIA_TOKEN_PIN };
}

// Panitia menandai pendaftar yang sudah masuk grup WhatsApp event. Semua pendaftar yang tidak dibatalkan bisa ditandai.
export async function setGroupJoined(id, joined) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return { ok: false, error: 'Permintaan tidak valid' };
  const rows = await select(`id=eq.${id}&event_slug=eq.${WORKSHOP.slug}&select=id,status&limit=1`);
  if (!rows) return { ok: false, error: 'Tabel pendaftaran belum ada. Jalankan migrations/event_registrations.sql.' };
  if (!rows[0]) return { ok: false, error: 'Pendaftar tidak ditemukan' };
  if (rows[0].status === 'cancelled') return { ok: false, error: 'Pendaftaran ini sudah dibatalkan.' };
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/event_registrations?id=eq.${encodeURIComponent(id)}&select=id,joined_group_at`, {
    method: 'PATCH', headers: h({ Prefer: 'return=representation' }), body: JSON.stringify({ joined_group_at: joined ? new Date().toISOString() : null }),
  });
  if (!r.ok) {
    const text = await r.text();
    return { ok: false, error: /joined_group_at/.test(text) ? 'Kolom penanda grup belum ada. Jalankan migrations/event_group.sql di Supabase.' : 'Gagal menyimpan penanda grup.' };
  }
  return { ok: true, row: (await r.json())?.[0] };
}

// Panitia menandai pendaftar yang memastikan tidak jadi hadir (dari pesan konfirmasi). Status bayar tidak berubah.
export async function setDeclined(id, declined) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return { ok: false, error: 'Permintaan tidak valid' };
  const rows = await select(`id=eq.${id}&event_slug=eq.${WORKSHOP.slug}&select=id,status&limit=1`);
  if (!rows) return { ok: false, error: 'Tabel pendaftaran belum ada. Jalankan migrations/event_registrations.sql.' };
  if (!rows[0]) return { ok: false, error: 'Pendaftar tidak ditemukan' };
  if (rows[0].status === 'cancelled') return { ok: false, error: 'Pendaftaran ini sudah dibatalkan.' };
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/event_registrations?id=eq.${encodeURIComponent(id)}&select=id,declined_at`, {
    method: 'PATCH', headers: h({ Prefer: 'return=representation' }), body: JSON.stringify({ declined_at: declined ? new Date().toISOString() : null }),
  });
  if (!r.ok) {
    const text = await r.text();
    return { ok: false, error: /declined_at/.test(text) ? 'Kolom penanda tidak jadi belum ada. Jalankan migrations/event_declined.sql di Supabase.' : 'Gagal menyimpan penanda tidak jadi.' };
  }
  return { ok: true, row: (await r.json())?.[0] };
}

/* ── Bonus token dari panitia ──
   Panitia (PIN panitia; ditambah PIN token kalau env PANITIA_TOKEN_PIN diisi) bisa menambah token sebanyak WORKSHOP_BONUS_TOKENS ke pendaftar event ini.
   Hanya untuk pendaftar event (bukan sembarang akun), satu kali per orang (ref unik di ai_token_ledger), dan pendaftar harus
   sudah punya akun Talqeeh (member_code, atau akun dengan email pendaftarannya). */
export const WORKSHOP_BONUS_TOKENS = 30000;
const bonusRef = () => `workshop-bonus:${WORKSHOP.slug}`;

async function memberCodeOf(row) {
  if (row.member_code) return row.member_code;
  if (!row.email) return null;
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/members?email=eq.${encodeURIComponent(String(row.email).toLowerCase())}&select=code&limit=1`, { headers: h() }).catch(() => null);
  if (!r || !r.ok) return null;
  return (await r.json().catch(() => []))?.[0]?.code || null;
}

async function bonusGiven(codes) {
  const list = [...new Set(codes.filter(Boolean))];
  if (!list.length) return new Set();
  const { url, h } = sb();
  const inList = list.map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
  const r = await fetch(`${url}/rest/v1/ai_token_ledger?ref=eq.${encodeURIComponent(bonusRef())}&member_code=in.(${encodeURIComponent(inList)})&select=member_code`, { headers: h() }).catch(() => null);
  if (!r || !r.ok) return new Set();
  return new Set((await r.json().catch(() => [])).map(x => x.member_code));
}

// Penanda "bonus sudah diberikan" untuk daftar check-in panitia: { [registrationId]: true }.
export async function bonusStatus(rows) {
  try {
    const given = await bonusGiven(rows.map(r => r.member_code));
    return Object.fromEntries(rows.filter(r => r.member_code && given.has(r.member_code)).map(r => [r.id, true]));
  } catch { return {}; }
}

export async function grantEventBonus(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return { ok: false, error: 'Permintaan tidak valid' };
  const rows = await select(`id=eq.${id}&event_slug=eq.${WORKSHOP.slug}&select=id,name,email,member_code,status&limit=1`);
  if (!rows) return { ok: false, error: 'Tabel pendaftaran belum ada.' };
  const row = rows[0];
  if (!row) return { ok: false, error: 'Hanya untuk pendaftar event ini.' };
  if (row.status === 'cancelled') return { ok: false, error: 'Pendaftaran ini sudah dibatalkan.' };
  if (!(await tokensOn())) return { ok: false, error: 'Model token belum aktif di server.' };
  const code = await memberCodeOf(row);
  if (!code) return { ok: false, error: `${row.name || 'Peserta ini'} belum punya akun Talqeeh. Minta login dulu di talqeeh.id dengan email pendaftarannya.` };
  if ((await bonusGiven([code])).has(code)) return { ok: false, already: true, error: 'Bonus token untuk peserta ini sudah pernah diberikan.' };
  const st = await grantTokens(code, WORKSHOP_BONUS_TOKENS, 'workshop-bonus', bonusRef());
  if (!st) return { ok: false, error: 'Gagal menambah token. Coba lagi.' };
  const balance = Array.isArray(st) ? st[0]?.balance : st?.balance;
  return { ok: true, amount: WORKSHOP_BONUS_TOKENS, balance: Number.isFinite(balance) ? balance : null };
}

/* ── Sertifikat ──
   Hanya untuk pendaftar yang ditandai HADIR oleh panitia (attended_at). Nomor sertifikat tetap untuk tiap pendaftaran
   (dari id pendaftaran), jadi unduhan ulang menghasilkan nomor yang sama dan bisa dicek panitia. */
export const certificateNumber = (id) => {
  const tail = String(id || '').replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase() || '000000';
  return `AIGYPT/WS-IMT/XII/2026/${tail}`;
};
export async function myCertificate(authUserId) {
  const base = `event_slug=eq.${WORKSHOP.slug}&auth_user_id=eq.${encodeURIComponent(authUserId)}&limit=1`;
  let rows = await select(`${base}&select=id,name,status,attended_at`);
  if (!rows) {
    rows = await select(`${base}&select=id,name,status`);
    if (!rows) return { ok: false, status: 'not_ready' };
    return { ok: true, eligible: false, reason: rows[0] ? 'not_attended' : 'not_registered' };
  }
  const row = rows[0];
  if (!row) return { ok: true, eligible: false, reason: 'not_registered' };
  if (row.status === 'cancelled' || !row.attended_at) return { ok: true, eligible: false, reason: 'not_attended', name: row.name };
  return { ok: true, eligible: true, name: row.name, number: certificateNumber(row.id), attendedAt: row.attended_at };
}

/* ── Testimoni peserta ──
   Peserta yang HADIR (ditandai panitia), atau lunas dan tidak ditandai "tidak jadi", diminta testimoni lewat pop-up.
   Mengisi sekali → bonus WORKSHOP_TESTI_TOKENS token (ref unik, tidak bisa dobel). Kolom: migrations/event_testimonial.sql. */
export const WORKSHOP_TESTI_TOKENS = 8000;
const testiRef = () => `workshop-testi:${WORKSHOP.slug}`;
const TESTI_MIN = 20, TESTI_MAX = 1200;

async function myRowForTesti(authUserId) {
  const base = `event_slug=eq.${WORKSHOP.slug}&auth_user_id=eq.${encodeURIComponent(authUserId)}&limit=1`;
  // Kolom testimoni belum ada (migrasi belum dijalankan) → null, pop-up tidak muncul.
  const rows = await select(`${base}&select=id,name,email,member_code,status,attended_at,declined_at,testimonial_at`);
  if (!rows) return { ready: false };
  return { ready: true, row: rows[0] || null };
}
const testiEligible = (row) => !!row && row.status !== 'cancelled' && (!!row.attended_at || (row.status === 'paid' && !row.declined_at));

export async function testimonialState(authUserId) {
  const { ready, row } = await myRowForTesti(authUserId);
  if (!ready) return { ok: true, show: false, reason: 'not_ready' };
  if (!testiEligible(row)) return { ok: true, show: false };
  return { ok: true, show: !row.testimonial_at, done: !!row.testimonial_at, name: row.name, bonus: WORKSHOP_TESTI_TOKENS };
}

export async function submitTestimonial(authUserId, body) {
  const text = String(body?.text || '').replace(/\s+/g, ' ').trim();
  const rating = Math.round(Number(body?.rating));
  if (!(rating >= 1 && rating <= 5)) return { ok: false, error: 'Pilih bintang 1 sampai 5 dulu.' };
  if (text.length < TESTI_MIN) return { ok: false, error: `Tulis testimoni minimal ${TESTI_MIN} huruf, ya.` };
  const { ready, row } = await myRowForTesti(authUserId);
  if (!ready) return { ok: false, error: 'Fitur testimoni belum aktif.' };
  if (!testiEligible(row)) return { ok: false, error: 'Testimoni ini khusus peserta workshop.' };
  let saved = row;
  if (!row.testimonial_at) {
    const { url, h } = sb();
    // testimonial_at=is.null: kirim dua kali (klik ganda) tidak menimpa testimoni pertama.
    const r = await fetch(`${url}/rest/v1/event_registrations?id=eq.${encodeURIComponent(row.id)}&testimonial_at=is.null&select=id,testimonial_at`, {
      method: 'PATCH', headers: h({ Prefer: 'return=representation' }),
      body: JSON.stringify({ testimonial: text.slice(0, TESTI_MAX), testimonial_rating: rating, testimonial_public: body?.public === true, testimonial_at: new Date().toISOString() }),
    }).catch(() => null);
    if (!r || !r.ok) return { ok: false, error: 'Gagal menyimpan testimoni. Coba lagi.' };
    saved = (await r.json().catch(() => []))?.[0] || row;
  }
  // Bonus token sekali per akun (ref unik). Akun belum ada: testimoni tetap tersimpan, panitia bisa memberi token manual.
  const code = await memberCodeOf(row);
  if (!code || !(await tokensOn())) return { ok: true, saved: !!saved, bonus: 0, note: 'Testimoni tersimpan. Bonus token masuk setelah akunmu aktif; hubungi panitia.' };
  const already = (await bonusGivenRef(code, testiRef()));
  const st = already ? null : await grantTokens(code, WORKSHOP_TESTI_TOKENS, 'workshop-testi', testiRef());
  return { ok: true, saved: true, bonus: already ? 0 : (st ? WORKSHOP_TESTI_TOKENS : 0), already, balance: st?.balance ?? null };
}

async function bonusGivenRef(code, ref) {
  const { url, h } = sb();
  const r = await fetch(`${url}/rest/v1/ai_token_ledger?member_code=eq.${encodeURIComponent(code)}&ref=eq.${encodeURIComponent(ref)}&select=id&limit=1`, { headers: h() }).catch(() => null);
  if (!r || !r.ok) return false;
  return ((await r.json().catch(() => [])) || []).length > 0;
}

// Daftar testimoni untuk admin (terbaru dulu). null bila kolom belum ada.
export async function listTestimonials() {
  const rows = await select(`event_slug=eq.${WORKSHOP.slug}&testimonial_at=not.is.null&order=testimonial_at.desc&limit=500&select=id,name,email,testimonial,testimonial_rating,testimonial_public,testimonial_at`);
  return rows;
}
