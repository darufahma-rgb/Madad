/* Paket Termin: satu paket utama per termin kuliah. BELUM DIJADWALKAN: Paket Belajar 2027 (Rp199.000) dipakai sampai 30 Juni 2027, dan
   sesudahnya pun harganya tidak berganti sendiri. Untuk memakainya, isi TERMIN_MULAI dengan tanggal yang diputuskan.
   Dipakai bersama oleh server (api/_lib) dan halaman (src), supaya harga dan tanggalnya tidak pernah berbeda.
   Sebelum tanggal itu semua harga dan paket lama berlaku apa adanya. Sesudahnya:
   - Paket Termin menggantikan Paket Imtihan (plan 'imtihan' yang sama, jadi mitra, Rombongan, dan catatan lama tetap jalan);
   - Paket 2 Termin dan Perpanjang Termin dijual sebagai plan 'token';
   - selama paketnya aktif, semua Bank Talkhis terbuka (api/_lib/termin.js).
   Pembelian lama tidak berubah: isinya tersimpan di tagihannya, atau di cfg.grantsLama untuk tagihan lama tanpa catatan isi. */

export const TERMIN_MULAI = Date.parse('2030-01-31T22:00:00Z');
export const terminOn = (now = Date.now()) => now >= TERMIN_MULAI;

export const HARGA_LAMA = 199000;

/* Paket Imtihan bernama Paket Belajar 2027 sejak 1 Januari 2027 pukul 00.00 Kairo (05.00 WIB), begitu Promo Akhir Tahun selesai, untuk semua
   pelajar dan bukan cuma menjelang imtihan (kode paketnya tetap 'imtihan'). Semua tokennya masuk sekaligus,
   tanpa isi ulang bulan depan, dan sama banyak di harga mana pun (normal, mitra, kupon, bonus). Tagihan dan tawaran yang dibuat sebelum
   waktu itu tetap memakai isi lama yang dijanjikan (ISI_LAMA). */
export const LANGSUNG_MULAI = Date.parse('2026-12-31T22:00:00Z');
export const langsungOn = (now = Date.now()) => now >= LANGSUNG_MULAI;
export const NAMA_LANGSUNG = 'Paket Belajar 2027';
// Harga normalnya dijanjikan tetap sampai akhir 30 Juni 2027 (Kairo). Tulisan janjinya hilang sendiri sesudah itu.
export const HARGA_TETAP_SAMPAI = Date.parse('2027-06-30T21:00:00Z');
export const hargaTetap = (now = Date.now()) => now >= LANGSUNG_MULAI && now < HARGA_TETAP_SAMPAI && !terminOn(now);
export const ISI_LAMA = { imtihan: 75000, imtihanMonths: 2, imtihanRefill: 35000 };
export const ISI_LANGSUNG = { imtihan: 100000, imtihanMonths: 1, imtihanRefill: 0 };
const isiLamaPersis = (tokens, months, refill) => Number(tokens) === ISI_LAMA.imtihan && Number(months) === ISI_LAMA.imtihanMonths && Number(refill) === ISI_LAMA.imtihanRefill;
const paketLangsung = (p) => ({
  ...p, ...(p.name === 'Paket Imtihan' ? { name: NAMA_LANGSUNG } : {}),
  ...(isiLamaPersis(p.tokens, p.months, p.refill) ? { tokens: ISI_LANGSUNG.imtihan, months: ISI_LANGSUNG.imtihanMonths, refill: ISI_LANGSUNG.imtihanRefill } : {}),
});
/* Setting token yang masih berisi angka lama → isi baru. Angka lain yang diatur admin dipakai apa adanya. grantsAwal = isi untuk tagihan
   dari sebelum LANGSUNG_MULAI yang tidak mencatat isinya sendiri. */
export const katalogLangsung = (cfg, now = Date.now()) => {
  if (!langsungOn(now)) return cfg;
  const g = cfg.grants;
  return {
    ...cfg, packs: cfg.packs.map(paketLangsung), grantsAwal: { ...ISI_LAMA },
    grants: isiLamaPersis(g.imtihan, g.imtihanMonths, g.imtihanRefill) ? { ...g, ...ISI_LANGSUNG } : g,
  };
};
export const TERMIN_BULAN = 5;

// Semua token masuk sekaligus saat lunas (refill 0): pembeli memakainya menjelang imtihan, bukan dicicil per bulan. months = masa Bank Talkhis.
export const PAKET_TERMIN = { id: 'termin1', name: 'Paket Termin', price: 149000, tokens: 100000, months: 5, refill: 0 };
export const PAKET_DUA_TERMIN = { id: 'termin2', name: 'Paket 2 Termin', price: 249000, tokens: 200000, months: 10, refill: 0 };
// Untuk yang sudah punya Library.
export const PERPANJANG_TERMIN = { id: 'perpanjang', name: 'Perpanjang Termin', price: 99000, tokens: 80000, months: 5, refill: 0 };
export const ISI_ULANG_TERMIN = { id: 'r60', name: 'Isi Ulang Token', price: 60000, tokens: 35000 };

// Satu-satunya potongan: lewat tautan teman/mitra, atau kupon dari admin.
export const POTONGAN_TEMAN = 20000;
export const HARGA_TEMAN = PAKET_TERMIN.price - POTONGAN_TEMAN;

// Harga normal paket utama (plan 'imtihan') pada waktu `now`.
export const hargaUtama = (now = Date.now()) => (terminOn(now) ? PAKET_TERMIN.price : HARGA_LAMA);
export const namaUtama = (now = Date.now()) => (terminOn(now) ? PAKET_TERMIN.name : langsungOn(now) ? NAMA_LANGSUNG : 'Paket Imtihan');

/* Setting token lama → katalog Paket Termin. Dipakai sampai admin menyimpan pengaturan sesudah tanggal mulai (skema 'termin'). */
export const katalogTermin = (cfg) => {
  const { imtihan, imtihanMonths, imtihanRefill } = cfg.grants;
  return {
    ...cfg, skema: 'termin', packs: [{ ...PAKET_TERMIN }], addons: [{ ...ISI_ULANG_TERMIN }],
    termin: { dua: { ...PAKET_DUA_TERMIN }, perpanjang: { ...PERPANJANG_TERMIN } },
    grantsLama: { imtihan, imtihanMonths, imtihanRefill },
    grants: { ...cfg.grants, imtihan: PAKET_TERMIN.tokens, imtihanMonths: PAKET_TERMIN.months, imtihanRefill: PAKET_TERMIN.refill },
  };
};

const tokensLangsung = (tk, now) => (!langsungOn(now) ? tk : {
  ...tk, packs: tk.packs.map(paketLangsung), ...(isiLamaPersis(tk.imtihan, tk.imtihanMonths, tk.imtihanRefill) ? ISI_LANGSUNG : {}),
});
/* Token dari /api/config sudah lewat tanggal mulai tapi isinya masih yang lama (jawaban tersimpan di CDN beberapa menit): dilengkapi di sini
   supaya halaman tidak pernah mencampur harga baru dengan paket lama. */
export const tokensTermin = (tk, now = Date.now()) => (!tk?.packs || tk.termin ? tk : !terminOn(now) ? tokensLangsung(tk, now) : {
  ...tk, packs: [{ ...PAKET_TERMIN }], addons: [{ ...ISI_ULANG_TERMIN }], termin: { dua: { ...PAKET_DUA_TERMIN }, perpanjang: { ...PERPANJANG_TERMIN } },
  imtihan: PAKET_TERMIN.tokens, imtihanMonths: PAKET_TERMIN.months, imtihanRefill: PAKET_TERMIN.refill,
});
// Token paling banyak dari satu pembelian: token awal, ditambah isi ulang bulanan kalau admin mengaturnya.
export const totalTermin = (p) => (Number(p?.tokens) || 0) + Math.max(0, (Number(p?.months) || 1) - 1) * (Number(p?.refill) || 0);

const DAY = 86400000;
// 31 hari per bulan, supaya "5 bulan" tidak pernah lebih pendek daripada lima bulan kalender.
export const masaTermin = (months) => months * 31 * DAY;

/* Masa aktif tiap paket termin: [{ paid (ms), months }] → { mulai, akhir } ditambahkan di tiap paket. Perpanjangan sebelum masa
   lama habis disambung di belakangnya, jadi tidak ada hari yang hilang. */
export const rangkaiTermin = (list) => {
  let akhir = 0;
  for (const p of [...list].sort((a, b) => a.paid - b.paid)) {
    p.mulai = Math.max(p.paid, akhir);
    p.akhir = p.mulai + masaTermin(p.months);
    akhir = p.akhir;
  }
  return list;
};

/* Paket yang dipakai halaman sebelum jawaban /api/config datang, atau kalau gagal termuat: sama dengan bentuk `tokens` di api/config.js
   untuk setting bawaan (diuji di scripts/langsung.test.mjs). Tanpa ini halaman sempat menampilkan paket lama (sebelum model token). */
export const KATALOG_AWAL = {
  packs: [{ id: 't100', name: "Paket Muraja'ah", price: 100000, tokens: 35000, months: 1, refill: 0 }, { id: 't199', name: NAMA_LANGSUNG, price: HARGA_LAMA, tokens: 100000, months: 1, refill: 0 }],
  addons: [{ id: 'r60', name: 'Isi Ulang Ringan', price: 60000, tokens: 35000 }, { id: 'r115', name: 'Isi Ulang Sedang', price: 115000, tokens: 75000 }, { id: 'r199', name: 'Isi Ulang Besar', price: 199000, tokens: 140000 }],
  freeName: 'Coba Gratis', ...ISI_LANGSUNG, free: 2000, gift: 6000, legacy: { imtihan: 60000, monthly: 60000 },
  guide: { chat: 180, analyze: 350, generate: 1050, ocr: 110, livePerMinute: 120, transcribePerMinute: 70, talkhis: 26300, ilmi: 5300, harakatPer1000: 370, terjemahPer1000: 140 },
  mawaris: 300, talkhisTopic: 1200,
};
