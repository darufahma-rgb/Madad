/* Foto profil akun Google. Metadata akun di Supabase bisa diubah pemiliknya sendiri, jadi hanya alamat foto milik
   Google yang diterima: alamat lain bisa dipakai untuk melacak admin yang membuka daftar member. */
const HOST = /^lh[3-6]\.googleusercontent\.com$/;

export const fotoGoogle = (metadata) => {
  const alamat = metadata?.avatar_url || metadata?.picture;
  if (typeof alamat !== 'string' || alamat.length > 600) return null;
  try {
    const u = new URL(alamat);
    return u.protocol === 'https:' && HOST.test(u.host) && !u.username ? u.href : null;
  } catch { return null; }
};

/* Minta ukuran yang pas (dua kali lipat supaya tajam di layar HP), bukan selalu 96px. */
export const ukuranFoto = (alamat, px) => String(alamat || '').replace(/=s\d+(-c)?$/, `=s${Math.min(512, Math.round(px * 2))}-c`);

/* Foto utuh tanpa potongan kotak, sisi terpanjangnya paling besar 1024px. */
export const fotoPenuh = (alamat) => String(alamat || '').replace(/=s\d+(-c)?$/, '=s1024');
