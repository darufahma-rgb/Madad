/* Grup WhatsApp peserta Piala Talqeeh. Link-nya disimpan admin (Admin > Mitra > Piala Boardgame) di app_settings, bukan di kode,
   karena repo ini terbuka. Server hanya mengirimnya ke akun yang terdaftar: peserta Piala Boardgame (piala_peserta) dan peserta
   lomba antar kekeluargaan (tabel affiliates). Tampilannya di src/piala-grup.jsx. */
import { sbConfig, sbHeaders } from './member.js';
import { readSettings } from './settings.js';
import { getAffiliateByMember } from './affiliates.js';
import { PIALA, babakPiala } from '../../src/piala-config.js';
import { pesertaPiala } from '../../src/kompetisi-config.js';

const KUNCI = 'pialaGrup';

// Hanya link undangan grup WhatsApp yang diterima; buntut seperti ?mode=... dibuang. Selain itu → null.
export const rapikanLink = (teks) => {
  const kode = /^(?:https?:\/\/)?chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9_-]{15,40})\/?(?:[?#].*)?$/.exec(String(teks || '').trim())?.[1];
  return kode ? `https://chat.whatsapp.com/${kode}` : null;
};

let simpanan = { at: 0, link: null };
export const linkGrup = async (umur = 60e3) => {
  if (Date.now() - simpanan.at > umur) simpanan = { at: Date.now(), link: rapikanLink((await readSettings([KUNCI], { strict: true }))[KUNCI]) };
  return simpanan.link;
};

// → { ok, link }. link null: grupnya belum diatur, akun ini bukan peserta, atau Piala-nya sudah selesai.
export async function pialaGrup(member, now = Date.now()) {
  if (babakPiala(now) === 'usai') return { ok: true, link: null };
  const link = await linkGrup(); if (!link) return { ok: true, link: null };
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/piala_peserta?musim=eq.${PIALA.musim}&member_code=eq.${encodeURIComponent(member.code)}&select=gugur`, { headers: sbHeaders(key) });
  const orang = r.ok ? (await r.json())?.[0] : null;
  if (orang) return { ok: true, link: orang.gugur ? null : link };
  const a = await getAffiliateByMember(member.code).catch(() => null);
  return { ok: true, link: a?.status === 'approved' && pesertaPiala(a.slug) ? link : null };
}

// Admin: link kosong = pengumumannya dimatikan.
export async function pialaGrupSimpan({ link } = {}) {
  const rapi = rapikanLink(link);
  if (!rapi && String(link || '').trim()) return { ok: false, error: 'Link grupnya tidak valid. Contoh: https://chat.whatsapp.com/ABC123…' };
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/app_settings?on_conflict=key`, { method: 'POST', headers: sbHeaders(key, { Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify([{ key: KUNCI, value: rapi || '', updated_at: new Date().toISOString() }]) });
  if (!r.ok) return { ok: false, error: 'Link grupnya gagal disimpan. Coba lagi.' };
  simpanan = { at: Date.now(), link: rapi };
  return { ok: true, link: rapi };
}
