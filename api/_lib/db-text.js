/* Teks yang aman disimpan ke Postgres. Dua hal membuat SELURUH baris ditolak (400), bukan hanya karakternya:
   - \u0000, sering ikut dari PDF yang font-nya tanpa peta Unicode (22P05);
   - separuh emoji, akibat teks dipotong dengan slice() tepat di tengahnya (22P02).
   Karakter kontrol lain ikut dibuang karena tidak terlihat dan tidak berguna; pindah halaman (\f) dijadikan baris baru. */
const CONTROL = /[\u0000-\u0008\u000E-\u001F]/g;
const HALF_PAIR = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

export const dbText = (s) => s.replace(CONTROL, '').replace(/[\u000B\u000C]/g, '\n').replace(HALF_PAIR, '');

// Pengganti JSON.stringify untuk body yang ditulis ke Supabase: semua teks di dalamnya dibersihkan, sedalam apa pun.
export const dbJson = (value) => JSON.stringify(value, (_, v) => (typeof v === 'string' ? dbText(v) : v));

// Alasan penolakan Supabase untuk log. `details` sengaja tidak dicatat: bisa memuat isi materi pengguna.
export const dbReason = async (r) => {
  const e = await r.json().catch(() => null);
  return [r.status, e?.code, String(e?.message || '').slice(0, 120)].filter(Boolean).join(' ');
};
