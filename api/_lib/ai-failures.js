/* Catatan kegagalan AI (tabel ai_failures, migrations/admin_reports.sql) dan laporannya di Admin → Kendala & Keluhan.
   Yang tercatat di ai_cost_log hanya panggilan yang BERHASIL; tanpa catatan ini kegagalan (timeout, model sibuk, hasil ditolak
   pemeriksaan mutu, OCR tak terbaca) baru ketahuan dari WhatsApp. Pencatatan tidak pernah melempar error dan tidak boleh
   memperlambat jawaban ke pengguna. */
import { sbConfig, sbHeaders } from './member.js';
import { fetchAnalyticsRows } from './analytics-rows.js';

export const FAILURE_REASONS = {
  timeout: 'Waktu habis / terputus', kuota: 'Kuota atau token', model: 'Model AI gagal atau sibuk', mutu_ditolak: 'Hasil ditolak pemeriksaan mutu',
  ocr_kosong: 'OCR: foto tak terbaca', ocr_berulang: 'OCR: pengulangan tanpa ujung', lainnya: 'Lainnya',
};

export const classifyFailure = (input) => {
  const m = String(input?.message ?? input ?? '').toLowerCase();
  if (/timeout|timed out|abort|time limit|batas waktu|terputus|stall|etimedout|terpotong|deadline/.test(m)) return 'timeout';
  if (/quota|kuota|token.*habis|insufficient|credit|payment required|\b402\b|\b429\b|rate.?limit/.test(m)) return 'kuota';
  if (/openrouter|model|overload|unavailable|bad gateway|upstream|\b5\d\d\b|json|parse|tidak valid|ai gagal|empty|kosong/.test(m)) return 'model';
  return 'lainnya';
};

let tableMissing = false;
export const recordFailure = async ({ code, kind, detail, reason, message }) => {
  if (tableMissing) return;
  try {
    const { url, key } = sbConfig();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const r = await fetch(`${url}/rest/v1/ai_failures`, {
      method: 'POST', signal: controller.signal, headers: sbHeaders(key, { Prefer: 'return=minimal' }),
      body: JSON.stringify({
        member_code: code ? String(code).slice(0, 40) : null, kind: String(kind || 'other').slice(0, 30),
        detail: detail ? String(detail).slice(0, 40) : null, reason: String(reason || classifyFailure(message)).slice(0, 30),
        message: message ? String(message?.message ?? message).slice(0, 300) : null,
      }),
    });
    clearTimeout(timer);
    if (r.status === 404 || (r.status === 400 && /ai_failures|relation/i.test(await r.text().catch(() => '')))) tableMissing = true;
  } catch { /* diam: pencatatan tidak boleh mengganggu pengguna */ }
};

/* Ringkasan: per jenis fitur berapa yang gagal dibanding yang berhasil (ai_cost_log), per kelas alasan, dan daftar terbaru. */
export const summarizeFailures = (failures, successKinds, { recent = 40 } = {}) => {
  const byKind = {}, byReason = {};
  for (const f of failures) {
    (byKind[f.kind] ||= { kind: f.kind, failures: 0, success: 0, reasons: {} }).failures++;
    byKind[f.kind].reasons[f.reason] = (byKind[f.kind].reasons[f.reason] || 0) + 1;
    byReason[f.reason] = (byReason[f.reason] || 0) + 1;
  }
  for (const k of successKinds) (byKind[k.kind] ||= { kind: k.kind, failures: 0, success: 0, reasons: {} }).success = k.n;
  const kinds = Object.values(byKind).map(x => ({ ...x, rate: x.failures + x.success ? x.failures / (x.failures + x.success) : 0 }))
    .sort((a, b) => b.failures - a.failures || b.rate - a.rate);
  return {
    total: failures.length, kinds, reasons: Object.entries(byReason).map(([reason, n]) => ({ reason, label: FAILURE_REASONS[reason] || reason, n })).sort((a, b) => b.n - a.n),
    recent: failures.slice(-recent).reverse().map(f => ({ at: f.at, code: f.member_code, kind: f.kind, detail: f.detail, reason: f.reason, label: FAILURE_REASONS[f.reason] || f.reason, message: f.message })),
  };
};

export async function buildFailureReport({ days = 14 } = {}) {
  const { url, key } = sbConfig();
  const from = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
  const read = async (path) => { const r = await fetch(`${url}/rest/v1/${path}`, { headers: sbHeaders(key) }); return r.ok ? r.json() : null; };
  const [fails, okRows] = await Promise.all([
    fetchAnalyticsRows(`ai_failures?select=at,member_code,kind,detail,reason,message&day=gte.${from}&order=at.asc,id.asc`, read),
    fetchAnalyticsRows(`ai_cost_log?select=kind&day=gte.${from}&order=at.asc,id.asc`, read),
  ]);
  if (fails.missing) return { missing: true, days };
  const counts = {};
  for (const r of okRows.rows) counts[r.kind] = (counts[r.kind] || 0) + 1;
  return { days, ...summarizeFailures(fails.rows, Object.entries(counts).map(([kind, n]) => ({ kind, n }))) };
}
