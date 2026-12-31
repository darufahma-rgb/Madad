/* Foto profil Google semua akun untuk daftar member di Admin: { [auth_user_id]: alamat foto }.
   Hanya id dan alamat foto yang keluar; email dan metadata lain dari Supabase Auth tidak diteruskan. */
import { sbConfig, sbHeaders } from './member.js';
import { fotoGoogle } from '../../src/foto-google.js';

const PER_HALAMAN = 1000;

export const fotoMember = async ({ ambil = fetch, maks = 30 } = {}) => {
  const { url, key } = sbConfig();
  const foto = {};
  let penuh = 0;   // isi satu halaman menurut server, kalau-kalau batasnya lebih kecil dari yang diminta
  for (let hal = 1; hal <= maks; hal++) {
    const r = await ambil(`${url}/auth/v1/admin/users?page=${hal}&per_page=${PER_HALAMAN}`, { headers: sbHeaders(key) });
    if (!r.ok) throw new Error(`Foto member belum bisa dimuat (${r.status})`);
    const users = (await r.json())?.users;
    if (!Array.isArray(users) || !users.length) break;
    for (const u of users) { const f = fotoGoogle(u.user_metadata); if (f) foto[u.id] = f; }
    penuh ||= users.length;
    if (users.length < penuh) break;
  }
  return foto;
};
