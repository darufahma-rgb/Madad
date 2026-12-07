/* Harga tetap per judul talkhis (model token). Pengguna melihat harganya sebelum mulai, membayar di muka untuk judul yang akan ditulis,
   lalu seluruh langkah (tulis, lanjutan bila terpotong, cek, lengkapi otomatis) tidak memotong token lagi. Judul yang sudah dibayar
   tetap berlaku (tidak kedaluwarsa) walau prosesnya dihentikan. Perencanaan dipisah sebagai fungsi murni supaya mudah diuji. */

// Judul yang masih perlu dibayar: belum dilewati, belum ada tulisan (tulisan lama dianggap sudah beres), belum dibayar.
export const unpaidTopics = (t) => (t?.topics || []).filter(x => !x.skip && !x.text && !x.paid);

/* Rencana pemesanan. per = token per judul, balance = saldo, partial = boleh memesan sebagian sesuai saldo.
   Kembalian: { ok, ids, count, fee } atau { ok: false, status: 'no_tokens', need, per, count, balance }. */
export const planReservation = (t, { per, balance, partial = false, limit = 0, ids = null }) => {
  // ids: hanya judul-judul ini (mis. satu bab yang dipilih pengguna); null = semua judul yang belum dibayar.
  const pick = Array.isArray(ids) && ids.length ? new Set(ids.map(String)) : null;
  const all = unpaidTopics(t).filter(x => !pick || pick.has(String(x.id)));
  // limit: pemesanan hanya untuk N judul pertama (pengguna memilih jumlah); 0 = semua.
  const list = limit > 0 ? all.slice(0, limit) : all;
  if (!(per > 0) || !list.length) return { ok: true, ids: [], count: 0, fee: 0 };
  const affordable = Math.max(0, Math.floor((Number(balance) || 0) / per));
  const take = partial ? list.slice(0, affordable) : list;
  if (!take.length || (!partial && affordable < list.length)) {
    return { ok: false, status: 'no_tokens', need: per * list.length, per, count: list.length, balance: Math.max(0, Number(balance) || 0), affordable };
  }
  return { ok: true, ids: take.map(x => x.id), count: take.length, fee: per * take.length };
};
