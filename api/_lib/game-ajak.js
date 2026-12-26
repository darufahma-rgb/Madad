/* Ajakan teman di game Talqeeh World (tabel game_ajak dan game_ajak_teman, migrations/game_saves.sql).
   Tiap 3 teman baru yang masuk lewat tautan seorang pemain, ia boleh mengambil satu baju di game. Hadiahnya hanya tampilan
   karakter: tidak memberi token, potongan harga, atau akses apa pun.
   Tautannya memakai kode acak sendiri, bukan kode member, karena kode member tidak boleh tersebar. */
import crypto from 'crypto';
import { sbConfig, sbHeaders } from './member.js';
import { dbJson, dbReason } from './db-text.js';

export const KODE_AJAK = /^[a-z0-9]{8}$/;
export const BARU_MS = 3 * 86400e3;   // akun teman paling lama berumur segini saat ajakannya dicatat, supaya yang dihitung benar-benar teman baru
const HURUF = 'abcdefghjkmnpqrstuvwxyz23456789';
export const kodeBaru = () => Array.from(crypto.randomBytes(8), b => HURUF[b % HURUF.length]).join('');

const minta = (jalur, opts = {}) => {
  const { url, key } = sbConfig();
  return fetch(`${url}/rest/v1/${jalur}`, { ...opts, headers: sbHeaders(key, { Prefer: 'return=representation' }) });
};
// null = tabelnya belum dibuat.
const baris = async (jalur) => {
  const r = await minta(jalur);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`game_ajak ${await dbReason(r)}`);
  return r.json();
};
const en = encodeURIComponent;

/* Tautan dan jumlah teman milik satu pemain. Kodenya dibuat saat pertama kali diminta. */
async function punyaku(kode) {
  const cari = () => baris(`game_ajak?member_code=eq.${en(kode)}&select=kode&limit=1`);
  let ada = await cari();
  for (let i = 0; ada && !ada[0] && i < 3; i++) {
    const r = await minta('game_ajak?select=kode', { method: 'POST', body: dbJson({ member_code: kode, kode: kodeBaru() }) });
    if (r.ok) ada = await r.json();
    else if (r.status === 409) ada = await cari();   // sudah dibuat dari perangkat lain, atau kodenya kebetulan sama
    else throw new Error(`game_ajak ${await dbReason(r)}`);
  }
  if (!ada?.[0]) return { ok: false, status: 'unavailable' };
  const teman = await baris(`game_ajak_teman?pengajak=eq.${en(kode)}&select=member_code&limit=1000`);
  return { ok: true, kode: ada[0].kode, jumlah: teman?.length || 0 };
}

/* Akun yang baru masuk lewat tautan ajakan. Satu akun hanya dihitung sekali, untuk pengajak pertamanya. */
async function datang(kode, ajakan, kini) {
  if (typeof ajakan !== 'string' || !KODE_AJAK.test(ajakan)) return { ok: false, status: 'tidak_sah' };
  const pengajak = await baris(`game_ajak?kode=eq.${ajakan}&select=member_code&limit=1`);
  if (!pengajak) return { ok: false, status: 'unavailable' };
  if (!pengajak[0]) return { ok: false, status: 'tidak_ada' };
  if (pengajak[0].member_code === kode) return { ok: false, status: 'sendiri' };
  const akun = await baris(`members?code=eq.${en(kode)}&select=created_at&limit=1`);
  if (!akun?.[0]?.created_at || kini - new Date(akun[0].created_at) > BARU_MS) return { ok: false, status: 'lama' };
  const r = await minta('game_ajak_teman?select=member_code', { method: 'POST', body: dbJson({ member_code: kode, pengajak: pengajak[0].member_code }) });
  if (r.status === 409) return { ok: false, status: 'sudah' };
  if (!r.ok) throw new Error(`game_ajak_teman ${await dbReason(r)}`);
  return { ok: true, status: 'tercatat' };
}

/* body: { op: 'saya' } → { ok, kode, jumlah }, atau { op: 'datang', ajakan } → { ok, status }. */
export async function gameAjak(member, body, kini = new Date()) {
  if (!member?.code || member.status !== 'active') return { ok: false, status: 'no_member' };
  if (body?.op === 'saya') return punyaku(member.code);
  if (body?.op === 'datang') return datang(member.code, body.ajakan, kini);
  return { ok: false, status: 'tidak_sah' };
}
