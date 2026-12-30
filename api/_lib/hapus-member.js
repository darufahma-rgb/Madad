/* Akun yang pernah membayar tidak boleh dihapus dari Admin: tagihannya tertinggal di kode lama, jadi saat orangnya masuk lagi ia
   mendapat akun gratis kosong (terjadi pada satu pembeli Paket Imtihan, Des 2026). Akun seperti itu cukup dinonaktifkan. Berlaku juga
   untuk yang aktif dari kode Paket Rombongan (dibayari temannya).
   request(path) → { status, data }. Mengembalikan null kalau boleh dihapus, atau { status, error }. */
export async function tolakHapusPembeli(request, codes) {
  const pembeli = new Set();
  // 100 kode sekali baca, supaya alamat permintaannya tidak terlalu panjang dan hasilnya tidak terpotong 1.000 baris.
  for (let i = 0; i < codes.length; i += 100) {
    const inList = `(${codes.slice(i, i + 100).map(c => `"${c}"`).join(',')})`;
    const r = await request(`payment_checkouts?member_code=in.${inList}&status=eq.paid&amount=gt.0&select=member_code&limit=1000`).catch(() => null);
    if (!r || r.status >= 400 || !Array.isArray(r.data)) return { status: 503, error: 'Riwayat pembayaran tidak bisa dibaca, jadi belum ada yang dihapus. Coba lagi sebentar.' };
    for (const row of r.data) pembeli.add(row.member_code);
    const g = await request(`group_codes?redeemed_by=in.${inList}&select=redeemed_by&limit=1000`).catch(() => null);
    if (g?.status === 404) continue;   // tabelnya belum ada: Paket Rombongan belum pernah dijual (migrations/paket_rombongan.sql)
    if (!g || g.status >= 400 || !Array.isArray(g.data)) return { status: 503, error: 'Riwayat kode rombongan tidak bisa dibaca, jadi belum ada yang dihapus. Coba lagi sebentar.' };
    for (const row of g.data) pembeli.add(row.redeemed_by);
  }
  if (!pembeli.size) return null;
  const contoh = [...pembeli].slice(0, 5).join(', ');
  const lain = pembeli.size > 5 ? ` dan ${pembeli.size - 5} lainnya` : '';
  return {
    status: 409,
    error: codes.length === 1
      ? 'Member ini pernah membayar, jadi tidak bisa dihapus. Nonaktifkan saja (Disable), atau catat refund-nya dulu di Riwayat kalau dia batal beli.'
      : `Belum ada yang dihapus. ${pembeli.size} member pernah membayar: ${contoh}${lain}. Lepas centangnya, atau nonaktifkan saja (Disable).`,
  };
}
