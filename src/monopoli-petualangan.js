/* Mode petualangan Talqeeh Boardgame, tanpa React dan tanpa DOM (diuji di scripts/monopoli-petualangan.test.mjs).

   Dua puluh tahap di empat kota, urut. Tiap tahap satu permainan biasa di map kotanya dengan lawan yang sudah ditentukan dan tiga
   misi: misi pertama harus selesai supaya tahap berikutnya terbuka, dua lainnya menambah bintang. Tujuannya mengumpulkan delapan
   bekal perjalanan, lalu jadi Rahhalah (sebutan pengembara ilmu).

   Hadiah tiap tahap tetap dan ditulis sebelum dimainkan, jadi tidak ada undian. Bekalnya barang bawaan (BARANG di monopoli.js) yang
   dipakai di semua mode.

   Yang disimpan hanya misi yang pernah selesai: tabungan.rihlah = { [id tahap]: [bool, bool, bool] }. Tahap yang terbuka, bintang,
   dan bekalnya dihitung dari situ. Di permainan: s.rihlah = { id, h: hitungan sejauh ini }. */
import * as M from './monopoli.js';
import { dibeli } from './monopoli-harga.js';

const tahap = (nama, cerita, ronde, lawan, lv, misi, hadiah) => ({ nama, cerita, ronde, lawan, lv, misi, hadiah });
export const WILAYAH = [
  { peta: 'kairo', nama: 'Kairo Siang', tahap: [
    tahap('Baru sampai', 'Koper masih berat. Kenalan dulu sama jalanan Darrasah.', 6, ['maba'], 1, [['benar', 3], ['deret', 2], ['juara']], { barang: 'termos' }),
    tahap('Cari flat', "Teman sekamar sudah ada, tinggal rumahnya. Coba cari di Hay 'Asyir.", 6, ['maba'], 1, [['tempat', 2], ['benar', 4], ['juara']], { poin: 40 }),
    tahap('Talaqqi pertama', 'Duduk di Husein, kitab di pangkuan. Jangan sampai ada yang lewat.', 8, ['thalib'], 1, [['deret', 3], ['benar', 5], ['juara']], { poin: 50 }),
    tahap('Rumah belajar', 'Rumahmu ramai dipakai mudzakarah. Waktunya nambah lantai.', 8, ['maba', 'thalib'], 2, [['tinggi', 3], ['benar', 6], ['kaya', 42000]], { poin: 60 }),
    tahap("Antrean Syu'un", 'Berkas iqamah harus beres hari ini, dan antreannya sudah panjang.', 8, ['mulazim'], 2, [['juara'], ['benar', 6], ['tempat', 3]], { barang: 'stempel' }),
  ] },
  { peta: 'malam', nama: 'Kairo Malam', tahap: [
    tahap('Sesudah Isya', 'Kairo baru hidup kalau malam. Lampu nyala, warung teh penuh.', 8, ['thalib'], 3, [['benar', 5], ['tempat', 3], ['juara']], { poin: 60 }),
    tahap('Pasar fanus', 'Gang di belakang Husein penuh lampu gantung. Satu bisa jadi punyamu.', 8, ['thalib', 'maba'], 3, [['tempat', 3], ['deret', 3], ['juara']], { barang: 'fanus' }),
    tahap('Begadang bahts', 'Besok setoran bahts, dan daftar pustakanya masih kosong.', 8, ['bahits'], 4, [['deret', 4], ['benar', 6], ['daya', 2]], { poin: 70 }),
    tahap('Pohon berbuah', 'Pohon Talqeeh tumbuh dari tiap jawaban benar. Panen dulu, baru pulang.', 10, ['mulazim', 'thalib'], 4, [['panen', 1], ['benar', 7], ['juara']], { poin: 80 }),
    tahap('Tuan rumah', 'Pengurus mencari penjaga wisma baru. Tunjukkan rumahmu paling siap.', 10, ['mulazim'], 6, [['juara'], ['tinggi', 4], ['tempat', 4]], { barang: 'kunciwisma' }),
  ] },
  { peta: 'iskandariyah', nama: 'Iskandariyah', tahap: [
    tahap('Kereta pagi', 'Tiga jam dari Ramses, sudah bau laut. Hujannya juga sudah menunggu.', 8, ['thalib', 'mulazim'], 6, [['tempat', 3], ['benar', 6], ['juara']], { poin: 80 }),
    tahap('Hujan di Corniche', 'Ombaknya sampai ke trotoar. Cari tempat berteduh yang murah.', 8, ['mulazim'], 6, [['deret', 4], ['benar', 6], ['kaya', 50000]], { poin: 80 }),
    tahap('Musim dingin', 'Angin laut menembus jaket tipis. Orang sini tahu toko yang bagus.', 10, ['bahits', 'thalib'], 7, [['tinggi', 4], ['benar', 7], ['juara']], { barang: 'jaket' }),
    tahap('Tawar-menawar', 'Rumah yang kamu mau sudah ada yang punya. Masih bisa dilobi.', 10, ['azhariy', 'maba'], 7, [['benar', 7], ['rebut', 1], ['juara']], { poin: 90 }),
    tahap('Penjaga mercusuar', 'Dari menara Qaitbay semua jalan kelihatan. Penjaganya mau menguji kamu.', 10, ['azhariy', 'bahits'], 8, [['juara'], ['tempat', 4], ['benar', 8]], { barang: 'suar' }),
  ] },
  { peta: 'gurun', nama: 'Gurun', tahap: [
    tahap('Kaki piramida', 'Unta, pasir, dan penjual suvenir yang tidak kenal menyerah.', 10, ['bahits', 'mulazim'], 9, [['benar', 7], ['tempat', 4], ['juara']], { poin: 90 }),
    tahap('Oasis Siwa', 'Sepuluh jam naik bus, lalu muncul kebun kurma di tengah gurun.', 10, ['azhariy'], 10, [['kaya', 50000], ['deret', 5], ['tinggi', 4]], { poin: 100 }),
    tahap('Kafilah Sinai', 'Kafilahnya berangkat subuh. Yang siap bekalnya boleh ikut.', 10, ['azhariy', 'thalib'], 11, [['tempat', 4], ['benar', 8], ['juara']], { barang: 'pelana' }),
    tahap('Malam di Dahab', 'Langitnya penuh bintang, dan semua ingin main satu putaran lagi.', 10, ['syaikh', 'bahits'], 12, [['benar', 8], ['panen', 1], ['juara']], { poin: 120 }),
    tahap('Puncak Jabal Musa', 'Mendaki dari tengah malam, mengejar matahari terbit. Satu ujian lagi.', 12, ['syaikh', 'azhariy'], 13, [['juara'], ['benar', 10], ['tepat', 80]], { barang: 'petarihlah' }),
  ] },
];
// Semua tahap berurutan: { id, wilayah, nomor, peta, ... }.
export const TAHAP = WILAYAH.flatMap((w, i) => w.tahap.map((x, n) => ({ ...x, id: `${w.peta}-${n + 1}`, wilayah: i, nomor: n + 1, peta: w.peta })));
const urutan = (id) => TAHAP.findIndex(x => x.id === id);
export const tahapDari = (id) => TAHAP[urutan(id)] || null;
export const POIN_BINTANG = 15;   // tiap bintang yang baru didapat

/* ── Hitungan selama main ── Dari pemilik akun (pemain pertama), dibandingkan antara dua keadaan permainan. `tempat`, `tinggi`,
   `kaya`, dan `deret` menyimpan yang tertinggi, jadi misinya tetap selesai walau rumahnya nanti diambil orang. */
const KOSONG = { tempat: 0, tinggi: 0, kaya: 0, deret: 0, kini: 0, rebut: 0, panen: 0, daya: 0 };
// `t`: tabungannya, untuk tahu apakah bekal tahap ini sudah dibeli duluan.
export const mulaiTahap = (s, id, t) => (tahapDari(id) ? { ...s, rihlah: { id, ...(bekalGanti(t, id) ? { ganti: true } : {}), h: { ...KOSONG } } } : s);
export const catat = (a, b) => {
  if (!b.rihlah || a === b) return b;
  const h = { ...KOSONG, ...b.rihlah.h }, x = a.pemain[0], y = b.pemain[0], punya = Object.values(b.milik).filter(m => m.p === 0);
  if (y.jawab > x.jawab) h.kini = y.benar > x.benar ? h.kini + 1 : 0;
  h.deret = Math.max(h.deret, h.kini); h.tempat = Math.max(h.tempat, punya.length); h.tinggi = Math.max(h.tinggi, ...punya.map(m => m.lantai));
  h.kaya = Math.max(h.kaya, M.kekayaan(b, 0));
  for (const k of M.kejadian(a, b)) if (k.siapa === 0 && (k.jenis === 'rebut' || k.jenis === 'panen')) h[k.jenis] += 1;
  h.daya += M.dayaAktif(a, b).filter(d => d.siapa === 0).length;
  return { ...b, rihlah: { ...b.rihlah, h } };
};

/* Kemajuan tiap misi di permainan `s`: [{ jenis, n, target, selesai }]. Juara dan ketepatan baru dinilai di akhir. */
export const misiKini = (s) => {
  const x = tahapDari(s?.rihlah?.id); if (!x) return [];
  const p = s.pemain[0], h = { ...KOSONG, ...s.rihlah.h }, usai = s.fase === 'selesai';
  return x.misi.map(([jenis, target = 1]) => {
    if (jenis === 'juara') { const n = usai && M.peringkat(s)[0] === 0 ? 1 : 0; return { jenis, n, target, selesai: !!n, akhir: true }; }
    if (jenis === 'tepat') { const n = p.jawab ? Math.round(p.benar / p.jawab * 100) : 0; return { jenis, n, target, selesai: usai && n >= target, akhir: true }; }
    const n = jenis === 'benar' ? p.benar : h[jenis] || 0; return { jenis, n: Math.min(n, target), target, selesai: n >= target };
  });
};
// Misi yang baru selesai di antara dua keadaan.
export const misiBaru = (a, b) => { const lama = misiKini(a); return misiKini(b).filter((m, i) => m.selesai && !lama[i]?.selesai); };

/* ── Kemajuan yang tersimpan ── */
const misiPernah = (t, id) => { const x = t?.rihlah?.[id]; return [0, 1, 2].map(i => Array.isArray(x) && x[i] === true); };
export const bintang = (t, id) => misiPernah(t, id).filter(Boolean).length;
export const misiTahap = misiPernah;
export const lolos = (t, id) => misiPernah(t, id)[0];
export const terbuka = (t, id) => { const i = urutan(id); return i === 0 || (i > 0 && lolos(t, TAHAP[i - 1].id)); };
export const jumlahBintang = (t) => TAHAP.reduce((n, x) => n + bintang(t, x.id), 0);
// Tahap yang harus dimainkan sekarang: yang pertama belum lolos. Semua sudah lolos → null.
export const berikutnya = (t) => TAHAP.find(x => !lolos(t, x.id)) || null;
export const tamat = (t) => !berikutnya(t);

/* ── Bekal perjalanan ── */
export const BEKAL_RIHLAH = TAHAP.filter(x => x.hadiah.barang).map(x => ({ kode: x.hadiah.barang, tahap: x.id }));
export const asalBarang = (kode) => tahapDari(BEKAL_RIHLAH.find(x => x.kode === kode)?.tahap);
export const punyaBarang = (t, kode) => { if (!Object.hasOwn(M.BARANG, kode || '')) return false; const x = asalBarang(kode); return !x || lolos(t, x.id) || dibeli(t, 'barang', kode); };
export const barangKu = (t, kode) => (punyaBarang(t, kode) ? kode : M.BARANG_AWAL);
export const barangTerbuka = (t) => Object.keys(M.BARANG).filter(k => punyaBarang(t, k));
// Untuk jadi Rahhalah yang dihitung hanya bekal dari tahap yang lolos; yang dibeli bisa dipakai, tapi tidak menambah hitungan ini.
export const bekalTerkumpul = (t) => BEKAL_RIHLAH.filter(x => lolos(t, x.tahap)).length;
export const POIN_GANTI = 100;   // hadiah tahap yang bekalnya sudah dibeli duluan
export const bekalGanti = (t, id) => { const k = tahapDari(id)?.hadiah.barang; return !!k && !lolos(t, id) && dibeli(t, 'barang', k); };

/* Menutup satu permainan petualangan. Misi yang pernah selesai tidak hilang, jadi bintangnya bisa dikejar di permainan lain; tetapi
   tahapnya baru lolos kalau misi pertamanya selesai. Hadiah tahap diberikan sekali, saat pertama kali lolos. */
export const tutupTahap = (t, s) => {
  const x = tahapDari(s?.rihlah?.id); if (!x || s.fase !== 'selesai') return null;
  const misi = misiKini(s), dulu = misiPernah(t, x.id), kini = misi.map((m, i) => m.selesai || dulu[i]), pertama = kini[0] && !dulu[0];
  const bintangBaru = kini.filter((v, i) => v && !dulu[i]).length, ganti = pertama && bekalGanti(t, x.id), poin = bintangBaru * POIN_BINTANG + (pertama ? x.hadiah.poin || 0 : 0) + (ganti ? POIN_GANTI : 0);
  const tabungan = { ...t, poin: (t.poin || 0) + poin, rihlah: { ...t.rihlah, [x.id]: kini } };
  return { id: x.id, misi, dulu, lolos: misi[0].selesai, pertama, bintang: kini.filter(Boolean).length, bintangBaru, poin, barang: pertama && (!ganti || tamat(tabungan)) ? x.hadiah.barang || null : null, tamat: pertama && tamat(tabungan), lanjut: kini[0] ? TAHAP[urutan(x.id) + 1]?.id || null : null, tabungan };
};
