/* Bank Talkhis (migrations/talkhis_bank.sql): talkhis muqarrar yang diterbitkan admin.
   Semua orang membaca daftar isi + pembahasan pertama. Isi lengkap & PDF: akun yang sudah membeli talkhis itu (plan
   'talkhis_bank', api/_lib/payments.js), atau semua akun yang masuk kalau harganya 0. Member berbayar (Paket Imtihan,
   paket token, Library) membeli dengan harga member (MEMBER_PRICE). Siapa yang boleh membaca diputuskan api/login.js
   (handleTalkhisBank).
   Isinya markdown talkhis biasa (src/talkhis-doc.js), sama dengan yang dihasilkan tab Talkhis AI Partner, plus versi bagan
   opsional (bagan_md, src/bagan-doc.js) yang terbuka bersama isi lengkapnya. */
import { sbConfig, sbHeaders } from './member.js';

export const FAKULTAS = ['ushuluddin', 'syariah', 'lughah', 'dirasat', 'dakwah', 'mahad', 'umum'];
const PREVIEW_MAX = 6000;
const PREVIEW_MIN = 2500;
const BODY_MAX = 600000;
// Harga bawaan per talkhis. Samakan dengan DEFAULT_PRICE di src/pages/admin-talkhis-bank.jsx.
export const DEFAULT_PRICE = 20000;
export const PRICE_MAX = 1000000;
export const priceOf = (row) => {
  const n = Number(row?.price);
  return Number.isInteger(n) && n >= 0 && n <= PRICE_MAX ? n : DEFAULT_PRICE;
};
// Harga untuk member berbayar: Rp5rb per talkhis (tidak pernah lebih mahal dari harga biasanya; talkhis gratis tetap gratis).
export const MEMBER_PRICE = 5000;
/* Kupon grup WhatsApp: membuka talkhis mana pun tanpa bayar, hanya untuk COUPON_LIMIT akun pertama yang memakainya (gratis
   maupun berbayar). Akun sesudahnya membeli dengan harga biasa (priceFor). */
export const TALKHIS_COUPON = 'GRUPWA';
export const COUPON_LIMIT = 50;
// Klaim kupon tercatat sebagai tagihan lunas Rp0 (grantFreeTalkhis). Tempelkan ke kueri payment_checkouts yang menghitung pembeli.
export const NOT_COUPON = '&or=(paid_via.is.null,paid_via.neq.kupon_grupwa)';
export const priceFor = (row, paidMember) => {
  const p = priceOf(row);
  return paidMember && p > 0 ? Math.min(p, MEMBER_PRICE) : p;
};
const BASE_FIELDS = 'id,slug,title,maddah,fakultas,tingkat,kitab,tahun,fashl,halaman,topics,published_at';
/* Judul talkhis untuk tagihan 'talkhis_bank' di Admin ("Ulum Hadis — Talkhis lengkap"). Email Mayar tidak bisa dipakai untuk
   ini: kolom "Nama" di sana nama pelanggan Mayar, terkunci dari tagihan pertama pembeli (18 Des 2026: talkhis Rp5.000
   tampil sebagai "Paket Imtihan"). Gagal membaca → peta kosong, Admin tetap tampil dengan label umum. */
export const talkhisLabel = (row) => [String(row?.maddah || '').trim(), String(row?.title || '').trim()].filter(Boolean).join(' — ');
export async function talkhisTitles(ids) {
  const list = [...new Set((ids || []).filter(v => /^[0-9a-f-]{36}$/i.test(String(v || ''))))].slice(0, 300);
  if (!list.length) return {};
  try {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/talkhis_bank?id=in.(${list.join(',')})&select=id,maddah,title`, { headers: sbHeaders(key) });
    if (!r.ok) return {};
    const rows = await r.json();
    return Object.fromEntries((Array.isArray(rows) ? rows : []).map(row => [row.id, talkhisLabel(row)]).filter(([, v]) => v));
  } catch { return {}; }
}
/* Kolom price dan bagan_md ditambahkan belakangan. Sebelum migrasinya dijalankan, baca tanpa kolom itu (harga bawaan, tanpa
   versi bagan). Dicoba lagi tiap 5 menit, supaya setelah migrasi dijalankan kolomnya terbaca tanpa menunggu server dimulai ulang. */
const OPTIONAL = ['price', 'bagan_md'];
const COL_RETRY_MS = 5 * 60 * 1000;
const missingAt = {};
const colOn = (c) => !missingAt[c] || Date.now() - missingAt[c] > COL_RETRY_MS;
const missingCol = (err) => (/42703|does not exist|PGRST204|Could not find/i.test(err?.text || '')
  ? OPTIONAL.find(c => new RegExp(`\\b${c}\\b`).test(err.text)) : null);
const missingPrice = (err) => missingCol(err) === 'price';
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
  // Pembahasan pertama yang terlalu pendek (mis. muqaddimah singkat) → lanjut ke pembahasan berikutnya sampai ±2.500 huruf.
  // Hanya untuk talkhis yang cukup panjang; talkhis pendek tetap berhenti di pembahasan kedua.
  const min = text.length >= PREVIEW_MIN * 4 ? PREVIEW_MIN : 0;
  let topics = 0, end = text.length, pos = 0;
  for (const line of lines) {
    if (/^###\s/.test(line) && ++topics >= 2 && pos >= min) { end = pos; break; }
    pos += line.length + 1;
  }
  if (!topicCount(text)) end = Math.ceil(text.length / 4);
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

// Potong di baris kosong terakhir sebelum batas, supaya tabel/daftar/blok tidak terbelah.
const cutAtBlank = (text, max) => {
  if (text.length <= max) return text.trim();
  const head = text.slice(0, max);
  const at = head.lastIndexOf('\n\n');
  return (at > max / 3 ? head.slice(0, at) : head.slice(0, head.lastIndexOf('\n'))).trim();
};

/* Contoh dari tengah talkhis untuk calon pembeli: satu pembahasan (###) utuh dari pertengahan, beserta judul babnya,
   supaya terlihat kedalaman isinya (bukan cuma muqaddimah). Hanya kalau ada minimal 4 pembahasan. */
const SAMPLE_MAX = 5000;
export const sampleOf = (md) => {
  const lines = String(md || '').replace(/\r/g, '').split('\n');
  const tops = [];
  let chapter = '';
  lines.forEach((l, i) => {
    if (/^##\s/.test(l)) chapter = l.replace(/^##\s+/, '').replace(/^﴿\s*|\s*﴾$/g, '').trim();
    else if (/^###\s/.test(l)) tops.push({ i, chapter });
  });
  if (tops.length < 4) return null;
  const textOf = (k) => {
    const from = tops[k].i;
    let to = lines.length;
    for (let j = from + 1; j < lines.length; j++) if (/^#{2,3}\s/.test(lines[j])) { to = j; break; }
    return lines.slice(from, to).join('\n');
  };
  // Dari pertengahan, ambil pembahasan pertama yang cukup berisi (±1.800 huruf); kalau tidak ada, yang terpanjang.
  const mid = Math.floor(tops.length / 2);
  const cand = tops.slice(mid, mid + 5).map((_, d) => mid + d);
  const k = cand.find(c => textOf(c).length >= 1800) ?? cand.reduce((a, b) => (textOf(b).length > textOf(a).length ? b : a));
  return { chapter: tops[k].chapter, no: k + 1, md: cutAtBlank(textOf(k), SAMPLE_MAX) };
};

/* Cuplikan versi bagan: bagian (##) dari awal sampai ±2.500 huruf (paling banyak 6.000), dipotong hanya di batas
   bagian sehingga blok pohon/kotak tetap utuh. */
const BAGAN_PREVIEW_MAX = 6000;
export const baganPreviewOf = (bagan) => {
  const lines = String(bagan || '').replace(/\r/g, '').split('\n');
  const starts = [];
  lines.forEach((l, i) => { if (/^##\s/.test(l)) starts.push(i); });
  if (starts.length < 2) return cutAtBlank(lines.join('\n'), BAGAN_PREVIEW_MAX);
  const upto = (n) => lines.slice(0, starts[n] ?? lines.length).join('\n').trim();
  let n = 1, out = upto(1);
  while (n < starts.length && out.length < PREVIEW_MIN) {
    const next = upto(n + 1);
    if (next.length > BAGAN_PREVIEW_MAX) break;
    out = next; n++;
  }
  // Bagian terakhir yang hanya judul bab (#) tanpa isi dibuang.
  return out.replace(/\n+#\s[^\n]*$/, '').trim();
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
  const rawPrice = String(raw.price ?? '').replace(/\D/g, '');
  const price = rawPrice === '' ? DEFAULT_PRICE : Number(rawPrice);
  if (!Number.isInteger(price) || price > PRICE_MAX) return { error: 'Harga tidak valid. Isi dalam rupiah, 0 untuk gratis.' };
  if (price > 0 && price < 1000) return { error: 'Harga minimal Rp1.000 (atau 0 untuk gratis).' };
  const bagan = String(raw.bagan_md ?? '').replace(/\r/g, '').replace(/^﻿/, '').trim();
  if (bagan.length > BODY_MAX) return { error: 'Versi bagan terlalu panjang. Pecah jadi beberapa bagian.' };
  if (bagan && bagan.length < 200) return { error: 'Versi bagan terlalu pendek. Kosongkan kalau tidak ada.' };
  return { value: {
    slug, title, maddah, fakultas, tingkat, fashl, status, price, bagan_md: bagan || null,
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
const notReady = (err) => !missingCol(err) && missingTable(err.status, err.text);
// Baca dengan kolom opsional yang diminta; kolom yang belum ada → ulangi tanpa kolom itu.
const read = async (pathFor, want = ['price']) => {
  for (;;) {
    const cols = want.filter(colOn);
    try { return await db(pathFor([BASE_FIELDS, ...cols].join(','))); }
    catch (err) {
      const c = missingCol(err);
      if (!c || !cols.includes(c)) throw err;
      missingAt[c] = Date.now();
    }
  }
};

/* ── Publik ── */
// Daftar talkhis (tanpa isi) disimpan 60 detik di memori fungsi.
let listCache = { at: 0, out: null };
export async function listPublished() {
  try {
    if (listCache.out && Date.now() - listCache.at < 60 * 1000) return listCache.out;
    const rows = await read(f => `talkhis_bank?status=eq.published&select=${f}&order=published_at.desc&limit=300`) || [];
    const out = { ok: true, items: rows.map(r => ({ ...r, price: priceOf(r) })) };
    listCache = { at: Date.now(), out };
    return out;
  } catch (err) {
    if (notReady(err)) return { ok: true, items: [] };
    throw err;
  }
}

/* Cache baris talkhis di memori fungsi, supaya isi talkhis (ratusan KB) tidak ditarik dari Supabase setiap kali dibuka.
   Dalam ROW_FRESH_MS baris dipakai langsung; sesudahnya cukup dicek updated_at-nya (beberapa byte) dan isinya diambil ulang
   hanya kalau admin mengubahnya. Talkhis yang ditarik/dihapus ketahuan pada pengecekan itu. */
const ROW_FRESH_MS = 60 * 1000;
const ROW_CACHE_MAX = 40;
const rowCache = new Map(); // slug → { at, row }
const remember = (s, row) => {
  rowCache.delete(s);
  rowCache.set(s, { at: Date.now(), row });
  while (rowCache.size > ROW_CACHE_MAX) rowCache.delete(rowCache.keys().next().value);
  return row;
};
export const clearRowCache = () => { rowCache.clear(); listCache = { at: 0, out: null }; };

// Baris talkhis yang terbit (beserta isinya), atau null.
export async function getPublishedRow(slug) {
  const s = slugify(slug);
  if (s.length < 3) return null;
  try {
    const hit = rowCache.get(s);
    if (hit && Date.now() - hit.at < ROW_FRESH_MS) return hit.row;
    if (hit) {
      const cur = (await db(`talkhis_bank?slug=eq.${enc(s)}&status=eq.published&select=updated_at&limit=1`))?.[0];
      if (!cur) { rowCache.delete(s); return null; }
      if (cur.updated_at === hit.row.updated_at) return remember(s, hit.row);
    }
    const row = (await read(f => `talkhis_bank?slug=eq.${enc(s)}&status=eq.published&select=${f},updated_at,body_md&limit=1`, OPTIONAL))?.[0];
    if (!row) { rowCache.delete(s); return null; }
    return remember(s, { ...row, price: priceOf(row) });
  } catch (err) {
    if (notReady(err)) return null;
    throw err;
  }
}

/* Yang dikirim ke pembaca: isi lengkap (full) atau cuplikan. locked = ada isi yang belum ditampilkan.
   Versi bagan hanya dikirim kalau full; pembaca lain cukup tahu bahwa versi itu ada (hasBagan). */
/* have = updated_at salinan lengkap yang sudah tersimpan di browser pembaca. Kalau sama dan pembaca boleh membaca isi
   lengkap, isi tidak dikirim ulang (cached: true) dan browser memakai salinannya sendiri. */
export function entryView(row, { full = false, have = null } = {}) {
  const { body_md, bagan_md, ...meta } = row;
  const preview = full ? null : previewOf(body_md);
  const hasBagan = !!String(bagan_md || '').trim();
  const cached = full && !!have && !!row.updated_at && have === row.updated_at;
  return {
    ok: true, item: meta, toc: tocOf(body_md), md: cached ? null : (full ? body_md : preview), cached,
    locked: !full && preview.length < body_md.trim().length,
    hasBagan, bagan: full && hasBagan && !cached ? bagan_md : null,
    // Pratinjau untuk yang belum membuka: contoh dari tengah talkhis + awal versi bagan.
    sample: full ? null : sampleOf(body_md),
    baganPreview: !full && hasBagan ? baganPreviewOf(bagan_md) : null,
  };
}

/* ── Kupon ── */
// Akun yang pernah memakai kupon, urut dari klaim pertamanya (satu akun dihitung sekali walau membuka banyak talkhis).
export async function couponHolders() {
  const ids = new Set(), page = 1000;
  for (let from = 0; ; from += page) {
    const rows = await db(`payment_checkouts?paid_via=eq.kupon_grupwa&status=eq.paid&select=auth_user_id&order=created_at.asc,id.asc&limit=${page}&offset=${from}`) || [];
    for (const r of rows) if (r.auth_user_id) ids.add(r.auth_user_id);
    if (rows.length < page) return [...ids];
  }
}
// Akun ini masih boleh memakai kupon: sudah termasuk 50 akun pertama, atau kuotanya belum habis.
export const couponAllows = (holders, userId) => {
  const i = holders.indexOf(userId);
  return (i < 0 ? holders.length : i) < COUPON_LIMIT;
};
// Batalkan klaim yang baru dicatat (dua orang berebut kuota terakhir di saat bersamaan).
export const revokeCoupon = (userId, talkhisId) => db(`payment_checkouts?paid_via=eq.kupon_grupwa&amount=eq.0&auth_user_id=eq.${enc(userId)}&talkhis_id=eq.${enc(talkhisId)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });

/* ── Admin ── */
export async function adminTalkhisBank(body = {}) {
  const op = String(body.op || '');
  try {
    if (op === 'list') {
      const rows = await read(f => `talkhis_bank?select=${f},status,updated_at&order=updated_at.desc&limit=500`) || [];
      const used = await couponHolders().then(h => h.length).catch(() => null);
      return { ok: true, available: true, priceReady: colOn('price'), coupon: { code: TALKHIS_COUPON, used, limit: COUPON_LIMIT }, items: rows.map(r => ({ ...r, price: priceOf(r) })) };
    }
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
      const write = (val) => (id
        ? db(`talkhis_bank?id=eq.${enc(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(val) })
        : db('talkhis_bank', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(val) }));
      try {
        let rows;
        try { rows = await write(v); }
        catch (err) {
          // Kolom bagan belum ada dan memang tidak diisi → simpan tanpa kolom itu.
          if (missingCol(err) !== 'bagan_md' || v.bagan_md) throw err;
          const { bagan_md, ...rest } = v;
          rows = await write(rest);
        }
        clearRowCache();
        return { ok: true, item: rows?.[0] || null };
      } catch (err) {
        if (err.status === 409) return { ok: false, error: `Kode tautan "${v.slug}" sudah dipakai talkhis lain.` };
        if (missingPrice(err)) return { ok: false, error: 'Kolom harga belum ada. Jalankan lagi migrations/talkhis_bank.sql di Supabase.' };
        if (missingCol(err) === 'bagan_md') return { ok: false, error: 'Kolom versi bagan belum ada. Jalankan lagi migrations/talkhis_bank.sql di Supabase.' };
        throw err;
      }
    }
    if (op === 'delete') {
      await db(`talkhis_bank?id=eq.${enc(body.id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      clearRowCache();
      return { ok: true };
    }
    return { ok: false, error: 'Perintah tidak dikenal.' };
  } catch (err) {
    if (notReady(err)) return op === 'list' ? { ok: true, available: false, items: [] } : { ok: false, error: 'Jalankan migrations/talkhis_bank.sql dulu di Supabase.' };
    throw err;
  }
}
