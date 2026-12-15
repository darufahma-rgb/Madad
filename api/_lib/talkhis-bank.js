/* Bank Talkhis (migrations/talkhis_bank.sql): talkhis muqarrar yang diterbitkan admin.
   Pengunjung tanpa akun membaca daftar isi + judul pertama; isi lengkap untuk akun yang sudah masuk (gratis pun boleh).
   Isinya markdown talkhis biasa (src/talkhis-doc.js), sama dengan yang dihasilkan tab Talkhis AI Partner. */
import { sbConfig, sbHeaders } from './member.js';

export const FAKULTAS = ['ushuluddin', 'syariah', 'lughah', 'dirasat', 'dakwah', 'umum'];
const PREVIEW_MAX = 6000;
const BODY_MAX = 600000;
const LIST_FIELDS = 'id,slug,title,maddah,fakultas,tingkat,kitab,tahun,fashl,halaman,topics,published_at';
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const enc = encodeURIComponent;
const missingTable = (status, text) => status === 404 || /PGRST205|does not exist|Could not find/i.test(text || '');

export const slugify = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');

// Judul bab (##) dan judul pembahasan (###) untuk daftar isi.
export const tocOf = (md) => {
  const out = [];
  for (const line of String(md || '').replace(/\r/g, '').split('\n')) {
    const h = line.match(/^(#{2,3})\s+(.*\S)\s*$/);
    if (h) out.push({ level: h[1].length, text: h[2].replace(/^﴿\s*|\s*﴾$/g, '') });
  }
  return out;
};
export const topicCount = (md) => tocOf(md).filter(h => h.level === 3).length;

/* Cuplikan untuk pengunjung: sampai judul pembahasan (###) kedua, paling banyak PREVIEW_MAX huruf dan dipotong di akhir
   baris, supaya tabel/daftar tidak terbelah di tengah. Tanpa judul ### → seperempat isi. */
export const previewOf = (md) => {
  const text = String(md || '').replace(/\r/g, '');
  const lines = text.split('\n');
  let topics = 0, end = text.length, pos = 0;
  for (const line of lines) {
    if (/^###\s/.test(line) && ++topics === 2) { end = pos; break; }
    pos += line.length + 1;
  }
  if (topics < 2 && !topicCount(text)) end = Math.ceil(text.length / 4);
  let cut = text.slice(0, Math.min(end, PREVIEW_MAX));
  if (cut.length < text.length && cut.length >= PREVIEW_MAX) {
    const nl = cut.lastIndexOf('\n');
    if (nl > 0) cut = cut.slice(0, nl);
  }
  // Judul bab/bagian di ujung cuplikan tanpa isi di bawahnya dibuang.
  const out = cut.trim().split('\n');
  while (out.length > 1 && /^#{1,4}\s/.test(out[out.length - 1]) || out.length > 1 && !out[out.length - 1].trim()) out.pop();
  return out.join('\n').trim();
};

// Data dari form admin → baris yang siap disimpan, atau { error }.
export const validateEntry = (raw = {}) => {
  const title = clip(raw.title, 200);
  const maddah = clip(raw.maddah, 120);
  const body = String(raw.body_md ?? '').replace(/\r/g, '').trim();
  if (title.length < 3) return { error: 'Judul minimal 3 huruf.' };
  if (maddah.length < 2) return { error: 'Isi nama maddah.' };
  if (body.length < 200) return { error: 'Isi talkhis terlalu pendek. Tempel markdown talkhisnya.' };
  if (body.length > BODY_MAX) return { error: 'Isi talkhis terlalu panjang. Pecah jadi beberapa bagian.' };
  const slug = slugify(raw.slug || `${maddah} ${title}`);
  if (slug.length < 3) return { error: 'Kode tautan tidak valid. Pakai huruf latin dan angka.' };
  const fakultas = FAKULTAS.includes(raw.fakultas) ? raw.fakultas : 'umum';
  const t = Number(raw.tingkat);
  const tingkat = Number.isInteger(t) && t >= 1 && t <= 6 ? t : null;
  const fashl = raw.fashl === 'awwal' || raw.fashl === 'tsani' ? raw.fashl : null;
  const status = raw.status === 'published' ? 'published' : 'draft';
  return { value: {
    slug, title, maddah, fakultas, tingkat, fashl, status,
    kitab: clip(raw.kitab, 200) || null, tahun: clip(raw.tahun, 20) || null, halaman: clip(raw.halaman, 60) || null,
    body_md: body, topics: topicCount(body),
  } };
};

const db = async (path, init = {}) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: sbHeaders(key, init.headers || {}) });
  const text = await r.text();
  if (!r.ok) { const err = new Error(text || `status ${r.status}`); err.status = r.status; err.text = text; throw err; }
  return text ? JSON.parse(text) : null;
};
const notReady = (err) => missingTable(err.status, err.text);

/* ── Publik ── */
export async function listPublished() {
  try {
    return { ok: true, items: await db(`talkhis_bank?status=eq.published&select=${LIST_FIELDS}&order=published_at.desc&limit=300`) || [] };
  } catch (err) {
    if (notReady(err)) return { ok: true, items: [] };
    throw err;
  }
}

export async function getPublished(slug, { full = false } = {}) {
  const s = slugify(slug);
  if (s.length < 3) return { ok: false, status: 'not_found' };
  let row;
  try {
    row = (await db(`talkhis_bank?slug=eq.${enc(s)}&status=eq.published&select=${LIST_FIELDS},body_md&limit=1`))?.[0];
  } catch (err) {
    if (notReady(err)) return { ok: false, status: 'not_found' };
    throw err;
  }
  if (!row) return { ok: false, status: 'not_found' };
  const { body_md, ...meta } = row;
  const preview = full ? null : previewOf(body_md);
  return { ok: true, item: meta, toc: tocOf(body_md), md: full ? body_md : preview, locked: !full && preview.length < body_md.trim().length };
}

/* ── Admin ── */
export async function adminTalkhisBank(body = {}) {
  const op = String(body.op || '');
  try {
    if (op === 'list') return { ok: true, available: true, items: await db(`talkhis_bank?select=${LIST_FIELDS},status,updated_at&order=updated_at.desc&limit=500`) || [] };
    if (op === 'get') {
      const row = (await db(`talkhis_bank?id=eq.${enc(body.id)}&select=*&limit=1`))?.[0];
      return row ? { ok: true, item: row } : { ok: false, error: 'Talkhis tidak ditemukan.' };
    }
    if (op === 'save') {
      const out = validateEntry(body.row);
      if (out.error) return { ok: false, error: out.error };
      const now = new Date().toISOString();
      const v = { ...out.value, updated_at: now };
      const id = /^[0-9a-f-]{36}$/i.test(String(body.id || '')) ? body.id : null;
      const prev = id ? (await db(`talkhis_bank?id=eq.${enc(id)}&select=status,published_at&limit=1`))?.[0] : null;
      if (v.status === 'published') v.published_at = prev?.published_at || now;
      try {
        const rows = id
          ? await db(`talkhis_bank?id=eq.${enc(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(v) })
          : await db('talkhis_bank', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(v) });
        return { ok: true, item: rows?.[0] || null };
      } catch (err) {
        if (err.status === 409) return { ok: false, error: `Kode tautan "${v.slug}" sudah dipakai talkhis lain.` };
        throw err;
      }
    }
    if (op === 'delete') {
      await db(`talkhis_bank?id=eq.${enc(body.id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      return { ok: true };
    }
    return { ok: false, error: 'Perintah tidak dikenal.' };
  } catch (err) {
    if (notReady(err)) return op === 'list' ? { ok: true, available: false, items: [] } : { ok: false, error: 'Jalankan migrations/talkhis_bank.sql dulu di Supabase.' };
    throw err;
  }
}
