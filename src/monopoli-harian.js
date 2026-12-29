/* Misi harian dan istiqamah Talqeeh Boardgame, tanpa React dan tanpa DOM (diuji di scripts/monopoli-harian.test.mjs).

   Tiap hari (menurut jam perangkat) ada tiga misi kecil. Misinya ditentukan tanggalnya, bukan undian, dan hadiahnya tetap serta
   ditulis di depan. Kalau ada soal yang salah di hari sebelumnya ("utang"), misi ketiga selalu membetulkannya.

   Istiqamah: hari dihitung begitu satu misi selesai. Bolong sehari dimaafkan. Lebih dari itu hitungannya mulai lagi dari hari
   pertama, tetapi yang sudah didapat tidak pernah diambil.

   Yang disimpan di tabungan: harian = { tgl, misi: [[jenis, target]], h, sudah: [bool], akhir, deret, terbaik }. */
import * as M from './monopoli.js';

export const POIN_MISI = 20, POIN_LENGKAP = 30;
export const POIN_LUNAS = 10;   // ditambahkan ke 10 poin yang biasa, jadi soal yang dulu salah nilainya dobel
export const HADIAH_HARI = [10, 15, 20, 25, 30, 40, 100];   // hari ke-1 sampai ke-7, lalu berulang

/* ── Tanggal ── 'YYYY-MM-DD' menurut jam perangkat. */
export const hariIni = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
const nomor = (tgl) => { const x = /^(\d{4})-(\d\d)-(\d\d)$/.exec(tgl || ''); return x ? Date.UTC(+x[1], x[2] - 1, +x[3]) / 864e5 : NaN; };
export const selisih = (a, b) => nomor(b) - nomor(a);

/* ── Utang: soal yang salah di hari sebelumnya (M.utang) ── */
// Per materi, yang terbanyak dulu: [{ id, judul, n }]. Hanya soal yang masih ada di materinya.
export const daftarUtang = (ingatSemua, materi, hari) => materi.map(m => ({ id: m.id, judul: m.judul, n: m.soal.filter((_, i) => M.utang(ingatSemua?.[m.id]?.[i], hari)).length })).filter(x => x.n).sort((a, b) => b.n - a.n);
export const jumlahUtang = (daftar) => daftar.reduce((n, x) => n + x.n, 0);

/* ── Tiga misi untuk satu hari ── `n`: jumlah utang yang ada. */
const SOAL = [['benar', 5], ['benar', 6], ['benar', 8]];
const PAPAN = [['bangun', 2], ['deret', 3], ['daya', 1], ['bangun', 3], ['selesai', 1]];
const UTANG_MAKS = 3;
export const misiUntuk = (hari, n = 0) => {
  const d = nomor(hari) || 0, papan = PAPAN[d % PAPAN.length], cadangan = PAPAN[(d + 2) % PAPAN.length];
  return [SOAL[d % SOAL.length], papan, n > 0 ? ['utang', Math.min(UTANG_MAKS, n)] : cadangan[0] === papan[0] ? ['selesai', 1] : cadangan];
};

const KOSONG = { benar: 0, deret: 0, kini: 0, bangun: 0, daya: 0, selesai: 0, utang: 0 };
const sah = (x) => Array.isArray(x?.misi) && x.misi.length === 3 && x.misi.every(m => Array.isArray(m) && Object.hasOwn(KOSONG, m[0]) && m[1] > 0) && Array.isArray(x.sudah);
/* Tabungan dengan misi untuk `hari`. Ganti hari = misi dan hitungan baru. `n`: utang yang masih ada; kalau tinggal sedikit karena
   materinya dihapus, target misi utangnya ikut turun atau misinya diganti, jadi tidak pernah mustahil. */
export const segar = (t, hari, n = 0) => {
  const x = t.harian;
  if (!sah(x) || x.tgl !== hari) return { ...t, harian: { akhir: x?.akhir || null, deret: x?.deret || 0, terbaik: x?.terbaik || 0, tgl: hari, misi: misiUntuk(hari, n), h: { ...KOSONG }, sudah: [false, false, false] } };
  const [jenis, target] = x.misi[2], sanggup = (x.h?.utang || 0) + n;
  if (jenis !== 'utang' || x.sudah[2] || sanggup >= target) return t;
  return { ...t, harian: { ...x, misi: [x.misi[0], x.misi[1], sanggup ? ['utang', sanggup] : misiUntuk(hari)[2]] } };
};

/* Yang bertambah untuk pemilik akun (pemain pertama) di antara dua keadaan permainan. Rumah hasil tukar atau ambil alih tidak
   dihitung membangun. */
const tambahan = (h, a, b) => {
  const x = a.pemain[0], y = b.pemain[0], baru = { ...h };
  if (y.benar > x.benar) baru.benar += y.benar - x.benar;
  if (y.jawab > x.jawab) { baru.kini = y.benar > x.benar ? baru.kini + 1 : 0; baru.deret = Math.max(baru.deret, baru.kini); }
  for (const [i, m] of Object.entries(b.milik)) { const l = a.milik[i]; if (m.p === 0 && (l ? l.p === 0 && m.lantai > l.lantai : true)) baru.bangun += 1; }
  baru.daya += M.dayaAktif(a, b).filter(d => d.siapa === 0).length;
  if (b.fase === 'selesai' && a.fase !== 'selesai') baru.selesai += 1;
  return baru;
};

/* ── Istiqamah ── */
export const HARI = HADIAH_HARI.length;
// Hitungan yang masih berlaku di `hari`: 0 kalau sudah bolong lebih dari sehari.
export const deretKini = (t, hari) => { const x = t?.harian; if (!x?.akhir) return 0; const d = selisih(x.akhir, hari); return d <= 2 ? x.deret || 0 : 0; };
export const sudahHariIni = (t, hari) => !!t?.harian?.akhir && selisih(t.harian.akhir, hari) <= 0;
// Kemarin bolong, dan hari ini masih bisa diteruskan.
export const dimaafkan = (t, hari) => deretKini(t, hari) > 0 && selisih(t.harian.akhir, hari) === 2;
/* Tujuh lampu di lobi: [{ hari, poin, nyala, kini }]. `kini` = lampu yang menyala kalau satu misi hari ini selesai. */
export const lampu = (t, hari) => {
  const n = deretKini(t, hari), sudah = sudahHariIni(t, hari), nyala = sudah ? (n - 1) % HARI + 1 : n % HARI;
  return HADIAH_HARI.map((poin, i) => ({ hari: n - nyala + i + 1, poin, nyala: i < nyala, kini: !sudah && i === nyala }));
};

export const misiKini = (t) => { const x = t?.harian; return sah(x) ? x.misi.map(([jenis, target], i) => ({ jenis, target, n: Math.min(target, x.sudah[i] ? target : x.h?.[jenis] || 0), selesai: !!x.sudah[i] })) : []; };

/* Mencatat dan langsung memberi hadiahnya. Hasil: { t, kabar }, `kabar` = yang baru didapat, urut:
   { jenis: 'misi', misi, poin } · { jenis: 'istiqamah', hari, poin } · { jenis: 'lengkap', poin } · { jenis: 'lunas', poin }. */
const catat = (awal, hari, n, ubah, kabar = []) => {
  const t = segar(awal, hari, n), x = t.harian, h = ubah({ ...KOSONG, ...x.h });
  const sudah = x.misi.map(([jenis, target], i) => !!x.sudah[i] || h[jenis] >= target), baru = sudah.map((v, i) => v && !x.sudah[i]);
  let { akhir, deret, terbaik } = x;
  x.misi.forEach(([jenis, target], i) => { if (baru[i]) kabar.push({ jenis: 'misi', misi: { jenis, target }, poin: POIN_MISI }); });
  if (baru.some(Boolean) && !sudahHariIni(t, hari)) { deret = deretKini(t, hari) + 1; akhir = hari; terbaik = Math.max(terbaik || 0, deret); kabar.push({ jenis: 'istiqamah', hari: deret, poin: HADIAH_HARI[(deret - 1) % HARI] }); }
  if (baru.some(Boolean) && sudah.every(Boolean)) kabar.push({ jenis: 'lengkap', poin: POIN_LENGKAP });
  return { t: { ...t, poin: (t.poin || 0) + kabar.reduce((a, k) => a + k.poin, 0), harian: { ...x, h, sudah, akhir, deret, terbaik } }, kabar };
};
export const catatLangkah = (t, a, b, hari, n = 0) => (a === b ? { t, kabar: [] } : catat(t, hari, n, h => tambahan(h, a, b)));
// Satu utang dibetulkan. `n`: utang yang masih ada sesudahnya.
export const catatLunas = (t, hari, n = 0) => catat(t, hari, n + 1, h => ({ ...h, utang: h.utang + 1 }), [{ jenis: 'lunas', poin: POIN_LUNAS }]);
