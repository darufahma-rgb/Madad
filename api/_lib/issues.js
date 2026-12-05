/* Catatan keluhan pengguna (tabel member_issues): keluhan yang masuk lewat WhatsApp dicatat admin supaya terlihat polanya
   ("minggu ini 5 keluhan talkhis") dan tidak hanya tersimpan di kepala. Admin → Kendala & Keluhan. */
import { sbConfig, sbHeaders } from './member.js';

export const ISSUE_CATEGORIES = {
  pdf_ocr: 'PDF / OCR / teks berantakan', talkhis: 'Talkhis', token_bayar: 'Token atau pembayaran', kupon_ig: 'Kupon Instagram',
  tampilan: 'Tampilan / tombol tidak jalan', jawaban_ai: 'Jawaban AI salah / kurang', lainnya: 'Lainnya',
};

const read = async (path) => { const { url, key } = sbConfig(); const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) }); return r.ok ? r.json() : null; };

// Anggota dari email, kode member, atau nomor WA; null bila tidak ketemu (keluhan tetap dicatat dengan kontaknya).
export const findMember = async (raw) => {
  const q = String(raw || '').trim();
  if (!q) return null;
  const enc = encodeURIComponent;
  let filter;
  if (q.includes('@')) filter = `email=eq.${enc(q.toLowerCase())}`;
  else if (/^[A-Za-z0-9-]{3,40}$/.test(q) && /[A-Za-z]/.test(q)) filter = `code=eq.${enc(q.toUpperCase())}`;
  else { const wa = q.replace(/\D/g, ''); if (wa.length < 8) return null; filter = `whatsapp=ilike.*${wa.replace(/^(62|0)/, '')}`; }
  const list = await read(`members?${filter}&select=code,name,email,whatsapp&limit=2`);
  return Array.isArray(list) && list.length === 1 ? list[0] : null;
};

export async function addIssue({ contact, category, note }) {
  const cat = Object.prototype.hasOwnProperty.call(ISSUE_CATEGORIES, category) ? category : null;
  const text = String(note || '').trim().slice(0, 1000);
  if (!cat) return { ok: false, error: 'Pilih kategori keluhan' };
  if (text.length < 5) return { ok: false, error: 'Tulis keluhannya (minimal beberapa kata)' };
  const member = await findMember(contact);
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/member_issues`, {
    method: 'POST', headers: sbHeaders(key, { Prefer: 'return=minimal' }),
    body: JSON.stringify({ member_code: member?.code || null, contact: String(contact || '').trim().slice(0, 120) || null, category: cat, note: text }),
  });
  if (!r.ok) return { ok: false, error: r.status === 404 || r.status === 400 ? 'Tabel keluhan belum ada. Jalankan migrations/admin_reports.sql di Supabase.' : `Gagal menyimpan (${r.status})` };
  return { ok: true, member: member ? { code: member.code, name: member.name } : null };
}

export async function updateIssue({ id, status }) {
  if (!Number.isInteger(Number(id)) || !['open', 'resolved'].includes(status)) return { ok: false, error: 'Data tidak valid' };
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/member_issues?id=eq.${Number(id)}`, {
    method: 'PATCH', headers: sbHeaders(key, { Prefer: 'return=minimal' }),
    body: JSON.stringify({ status, resolved_at: status === 'resolved' ? new Date().toISOString() : null }),
  });
  return r.ok ? { ok: true } : { ok: false, error: `Gagal memperbarui (${r.status})` };
}

// Ringkasan: yang masih terbuka, jumlah per kategori (30 hari), dan daftar terbaru dengan nama anggota.
export const summarizeIssues = (rows, names = {}, now = Date.now()) => {
  const recent = rows.filter(x => now - Date.parse(x.created_at) <= 30 * 86400e3);
  const byCategory = {};
  for (const x of recent) byCategory[x.category] = (byCategory[x.category] || 0) + 1;
  return {
    open: rows.filter(x => x.status === 'open').length,
    byCategory: Object.entries(byCategory).map(([category, n]) => ({ category, label: ISSUE_CATEGORIES[category] || category, n })).sort((a, b) => b.n - a.n),
    list: rows.slice(0, 80).map(x => ({ id: x.id, at: x.created_at, resolvedAt: x.resolved_at, category: x.category, label: ISSUE_CATEGORIES[x.category] || x.category, note: x.note, status: x.status,
      code: x.member_code, name: names[x.member_code]?.name || '', contact: x.contact || names[x.member_code]?.email || '' })),
  };
};

export async function buildIssues() {
  const rows = await read('member_issues?select=id,created_at,resolved_at,member_code,contact,category,note,status&order=created_at.desc&limit=300');
  if (rows === null) return { missing: true };
  const codes = [...new Set(rows.map(r => r.member_code).filter(Boolean))].slice(0, 80);
  const names = {};
  if (codes.length) for (const m of (await read(`members?code=in.(${codes.map(c => `"${String(c).replace(/"/g, '')}"`).join(',')})&select=code,name,email`)) || []) names[m.code] = m;
  return summarizeIssues(rows, names);
}
