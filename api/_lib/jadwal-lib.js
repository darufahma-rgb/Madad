/* Pustaka jadwal imtihan bersama (lihat src/jadwal-lib.js). Satu baris app_settings per slot
   (tahun ajaran + fashl + banin/banat + fakultas + tingkat [+ jurusan]) berisi versi-versi jadwal (terbaru di depan):
   { exams, photo (URL foto asli di bucket publik jadwal-imtihan), at, by }, plus jumlah pemakai.
   Unggahan baru untuk slot yang sama menjadi versi terbaru (jadwal kampus bisa direvisi); 5 versi terakhir disimpan. */
import crypto from 'crypto';
import { sbConfig, sbHeaders } from './member.js';
import { cleanExams } from '../../src/imtihan-plan.js';
import { cleanSlot, slotComplete, slotKey } from '../../src/jadwal-lib.js';

const BUCKET = 'jadwal-imtihan';
const MAX_VERSIONS = 5;
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const read = async (key) => {
  const { url, key: k } = sbConfig();
  const r = await fetch(`${url}/rest/v1/app_settings?select=value&key=eq.${key}`, { headers: sbHeaders(k) });
  if (!r.ok) return null;
  try { return JSON.parse((await r.json())?.[0]?.value || 'null'); } catch { return null; }
};
const write = async (key, value) => {
  const { url, key: k } = sbConfig();
  const r = await fetch(`${url}/rest/v1/app_settings?on_conflict=key`, {
    method: 'POST', headers: sbHeaders(k, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ key, value: JSON.stringify(value) }]),
  });
  return r.ok;
};

const uploadPhoto = async (slotK, base64, mime) => {
  const ext = IMAGE_TYPES[mime];
  if (!ext || !base64) return '';
  const buf = Buffer.from(String(base64), 'base64');
  if (buf.length < 100 || buf.length > 3 * 1024 * 1024) return '';
  const { url, key } = sbConfig();
  const auth = { Authorization: `Bearer ${key}`, apikey: key };
  await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true, file_size_limit: 3 * 1024 * 1024 }),
  }).catch(() => {});
  const path = `${slotK}/${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  const r = await fetch(`${url}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST', headers: { ...auth, 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000' }, body: buf,
  }).catch(() => null);
  return r?.ok ? `${url}/storage/v1/object/public/${BUCKET}/${path}` : '';
};

const examsOnly = (raw) => cleanExams(raw).filter(e => e.date).map(({ maddah, date, kind }) => ({ maddah, date, kind })).slice(0, 20);

// Tampilan publik: versi terbaru (tanpa kode pengunggah), jumlah versi, jumlah pemakai.
const publicView = (slot, rec) => {
  const v = rec?.versions?.[0];
  return v ? { slot, exams: v.exams, photo: v.photo || '', at: v.at, uses: rec.uses || 0, versions: rec.versions.length } : null;
};

export async function getJadwalLib(body) {
  const slot = cleanSlot(body?.slot);
  if (!slotComplete(slot)) return { ok: false, error: 'Lengkapi tahun, fashl, banin/banat, fakultas, dan tingkat.' };
  const rec = await read(slotKey(slot));
  return { ok: true, jadwal: publicView(slot, rec) };
}

export async function saveJadwalLib(member, body) {
  const slot = cleanSlot(body?.slot);
  if (!slotComplete(slot)) return { ok: false, error: 'Lengkapi tahun, fashl, banin/banat, fakultas, dan tingkat.' };
  const exams = examsOnly(body?.exams);
  if (!exams.length) return { ok: false, error: 'Jadwalnya masih kosong.' };
  const key = slotKey(slot);
  const rec = (await read(key)) || { slot, versions: [], uses: 0 };
  const sig = (xs) => JSON.stringify(xs.map(e => [e.maddah, e.date, e.kind]).sort());
  // Jadwal yang sama persis dengan versi terbaru tidak disimpan ulang (cukup dihitung sebagai pemakai).
  if (rec.versions[0] && sig(rec.versions[0].exams) === sig(exams)) {
    rec.uses = (rec.uses || 0) + 1;
    await write(key, rec);
    return { ok: true, saved: false, jadwal: publicView(slot, rec) };
  }
  const photo = await uploadPhoto(key, body?.photo_base64, body?.mime_type);
  rec.slot = slot;
  rec.versions = [{ exams, photo, at: new Date().toISOString(), by: member.code }, ...rec.versions].slice(0, MAX_VERSIONS);
  rec.uses = (rec.uses || 0) + 1;
  if (!(await write(key, rec))) return { ok: false, error: 'Jadwal belum bisa disimpan. Coba lagi sebentar.' };
  return { ok: true, saved: true, jadwal: publicView(slot, rec) };
}

// Dipakai seseorang (tanpa mengubah isinya) → jumlah pemakai bertambah.
export async function useJadwalLib(body) {
  const slot = cleanSlot(body?.slot);
  if (!slotComplete(slot)) return { ok: false };
  const key = slotKey(slot);
  const rec = await read(key);
  if (!rec?.versions?.length) return { ok: false };
  rec.uses = (rec.uses || 0) + 1;
  await write(key, rec);
  return { ok: true, uses: rec.uses };
}
