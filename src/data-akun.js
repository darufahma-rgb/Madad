/* Pemilik data belajar yang tersimpan di browser ini (dipakai src/auth.jsx).
   Saat akun lain masuk, data pemilik sebelumnya dititipkan per akun: akun yang baru masuk mulai kosong, dan pemiliknya
   mendapat datanya lagi kalau masuk kembali di browser yang sama. Tidak langsung dihapus karena sebagian hanya ada di sini
   (percakapan Tanya AI, draf Live Caption, progres game yang belum terkirim).
   Pemiliknya dicatat setiap kali berhasil masuk, bukan saat keluar, karena sesi juga bisa berakhir tanpa tombol keluar. */

const KUNCI_PEMILIK = 'talqeeh_pemilik_data';
const AWALAN = 'talqeeh_titip:';        // + kode member
const MAKS_TITIP = 3;                   // akun yang dititipkan sekaligus; yang paling lama dihapus lebih dulu
const UMUR_TITIP = 30 * 86400e3;        // tidak diambil selama ini: dihapus

export const pemilikData = (gudang) => gudang.getItem(KUNCI_PEMILIK) || null;

const semuaKunci = (gudang) => Array.from({ length: gudang.length }, (_, i) => gudang.key(i)).filter(Boolean);
const bacaTitipan = (gudang, kunci) => {
  try { const v = JSON.parse(gudang.getItem(kunci)); return v?.isi && typeof v.isi === 'object' ? v : null; } catch { return null; }
};

/* lama: pemilik data yang ada sekarang (null = belum pernah ada akun, datanya ikut akun yang masuk).
   milikAkun(kunci): true kalau kunci itu data akun, bukan setelan perangkat. Tidak pernah melempar galat: masuk akun tidak boleh gagal karena ini. */
export function gantiPemilik(gudang, lama, baru, milikAkun, kini = Date.now()) {
  const taruh = (k, v) => { try { gudang.setItem(k, v); return true; } catch { return false; } };
  const isi = {};
  if (lama && lama !== baru) {
    for (const k of semuaKunci(gudang).filter(milikAkun)) { isi[k] = gudang.getItem(k); gudang.removeItem(k); }
  }

  const titipan = bacaTitipan(gudang, AWALAN + baru);
  gudang.removeItem(AWALAN + baru);
  taruh(KUNCI_PEMILIK, baru);
  if (titipan && kini - titipan.at <= UMUR_TITIP) {
    for (const [k, v] of Object.entries(titipan.isi)) if (milikAkun(k) && gudang.getItem(k) === null) taruh(k, v);
  }

  const lain = semuaKunci(gudang).filter(k => k.startsWith(AWALAN) && k !== AWALAN + lama)
    .map(k => [k, bacaTitipan(gudang, k)?.at || 0]).sort((a, b) => a[1] - b[1]);
  const buang = () => { const x = lain.shift(); if (x) gudang.removeItem(x[0]); return !!x; };
  while (lain.length && kini - lain[0][1] > UMUR_TITIP) buang();
  if (!Object.keys(isi).length) return;
  while (lain.length >= MAKS_TITIP) buang();
  const teks = JSON.stringify({ at: kini, isi });
  while (!taruh(AWALAN + lama, teks) && buang());   // penyimpanan penuh: korbankan titipan yang lebih lama dulu
}
