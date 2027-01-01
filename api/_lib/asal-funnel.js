/* Hasil per asal pengunjung untuk Admin. Dua catatan dari src/funnel.jsx: 'asal' (pengunjung datang dengan kode ini) dan
   'asal_akun' (akun yang masuk sesudah datang dengan kode ini, sekali per kedatangan).
   - daftar: akun baru yang dibuat pada atau sesudah hari ia datang, dihitung ke kedatangan pertamanya.
   - beli dan total: pembayaran bernominal, dihitung ke kedatangan terakhir sebelum membayar.
   rows: funnel_events { day, event, detail, visitor, member_code } urut lama ke baru; signups: members; bayar: tagihan lunas. */
const tgl = (v) => String(v || '').slice(0, 10);
const besok = (hari) => new Date(Date.parse(`${hari}T00:00:00Z`) + 86400e3).toISOString().slice(0, 10);

export function asalFunnel(rows, signups, bayar, from, to) {
  const hasil = {}, akun = {}, bertanda = new Set();
  const baris = (k) => (hasil[k] ||= { orang: new Set(), daftar: new Set(), beli: new Set(), total: 0 });
  for (const r of rows) {
    if (!r.detail) continue;
    if (r.event === 'asal') { baris(r.detail).orang.add(r.visitor); bertanda.add(r.visitor); }
    if (r.event === 'asal_akun' && r.member_code) (akun[r.member_code] ||= []).push({ kode: r.detail, hari: tgl(r.day) });
  }
  for (const m of signups) {
    const a = akun[m.code]?.[0];
    if (a && a.hari <= besok(tgl(m.created_at))) baris(a.kode).daftar.add(m.code);
  }
  for (const c of bayar) {
    const hari = tgl(c.paid_at);
    if (!(Number(c.amount) > 0) || hari < from || hari > to) continue;
    const a = (akun[c.member_code] || []).filter(x => x.hari <= hari).pop();
    if (a) { const b = baris(a.kode); b.beli.add(c.member_code); b.total += Number(c.amount); }
  }
  const semua = new Set(rows.filter(r => r.event === 'visit').map(r => r.visitor));
  return {
    daftar: Object.entries(hasil).map(([kode, b]) => ({ kode, orang: b.orang.size, daftar: b.daftar.size, beli: b.beli.size, total: b.total }))
      .sort((a, b) => b.orang - a.orang || b.total - a.total).slice(0, 40),
    tanpa: [...semua].filter(v => !bertanda.has(v)).length,
  };
}
