/* Progres game Talqeeh World per akun (tabel game_saves, migrations/game_saves.sql).
   Server hanya menyimpan dan menjaga urutan. Penggabungan dua perangkat dikerjakan di browser (src/game-progres.js).
   Tiap baris punya nomor `rev`. Browser mengirim rev yang terakhir ia lihat; kalau di sini sudah lebih baru, kirimannya
   ditolak dan isi terbaru dikembalikan, supaya digabung dulu. Jadi HP dan laptop tidak pernah saling menimpa.
   Nilai game dihitung di browser dan bisa diakali, jadi jangan dipakai untuk memberi token atau hadiah. */
import { sbConfig, sbHeaders } from './member.js';
import { dbJson, dbReason } from './db-text.js';

export const MAKS_BYTE = 200_000;   // simpanan pemain yang sudah lama main hanya beberapa puluh KB
const KOLOM = 'rev,data,updated_at';

const minta = (jalur, opts = {}) => {
  const { url, key } = sbConfig();
  return fetch(`${url}/rest/v1/game_saves${jalur}`, { ...opts, headers: sbHeaders(key, { Prefer: 'return=representation' }) });
};
const isi = (row) => ({ rev: row?.rev || 0, data: row?.data || null, at: row?.updated_at || null });

const baca = async (kode) => {
  const r = await minta(`?member_code=eq.${encodeURIComponent(kode)}&select=${KOLOM}&limit=1`);
  if (r.status === 404) return null;   // tabel belum dibuat
  if (!r.ok) throw new Error(`game_saves ${await dbReason(r)}`);
  return isi((await r.json())[0]);
};

/* body: { op: 'get', kode } atau { op: 'put', kode, rev, data }.
   Kembalian: { ok: true, kode, rev, data?, at } atau { ok: false, status: 'no_member' | 'akun_lain' | 'unavailable' | 'tidak_sah' | 'beda', … }.
   'beda' = sudah ada simpanan yang lebih baru; rev, data, dan at terbaru ikut dikirim. */
export async function gameSave(member, body, kini = new Date()) {
  if (!member?.code || member.status !== 'active') return { ok: false, status: 'no_member' };
  const kode = member.code;
  // Browser bisa masih memegang data akun sebelumnya saat pengguna baru saja berganti akun Google.
  if (body?.kode !== kode) return { ok: false, status: 'akun_lain' };

  if (body.op === 'get') {
    const ada = await baca(kode);
    return ada ? { ok: true, kode, ...ada } : { ok: false, status: 'unavailable' };
  }
  if (body.op !== 'put') return { ok: false, status: 'tidak_sah' };

  const { rev, data } = body;
  if (!Number.isInteger(rev) || rev < 0 || !data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, status: 'tidak_sah' };
  if (Buffer.byteLength(JSON.stringify(data)) > MAKS_BYTE) return { ok: false, status: 'tidak_sah' };

  const at = kini.toISOString();
  const r = rev === 0
    ? await minta(`?select=${KOLOM}`, { method: 'POST', body: dbJson({ member_code: kode, rev: 1, data, updated_at: at }) })
    : await minta(`?member_code=eq.${encodeURIComponent(kode)}&rev=eq.${rev}&select=${KOLOM}`, { method: 'PATCH', body: dbJson({ rev: rev + 1, data, updated_at: at }) });
  if (r.status === 404) return { ok: false, status: 'unavailable' };
  if (r.ok) {
    const [row] = await r.json();
    if (row) return { ok: true, kode, rev: row.rev, at: row.updated_at };
  } else if (r.status !== 409) throw new Error(`game_saves ${await dbReason(r)}`);
  // 409 (barisnya sudah ada) atau tidak ada baris dengan rev itu: perangkat lain menyimpan lebih dulu.
  const ada = await baca(kode);
  return ada ? { ok: false, status: 'beda', kode, ...ada } : { ok: false, status: 'unavailable' };
}
