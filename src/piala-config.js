/* Piala Talqeeh Boardgame (halaman /piala, server api/_lib/piala.js): lomba main Talqeeh Boardgame per jurusan kuliah.
   Nama, tanggal, hadiah, poin, dan maddahnya cukup diubah di sini; halaman, game, dan server membaca berkas yang sama.

   Konsep:
   - Kualifikasi: main kapan saja dari HP masing-masing. Yang dihitung cuma jawaban, bukan uang di papan, jadi dadu, karakter, dan
     barang berbayar tidak menambah poin. Tiap soal memberi poin sekali: penuh kalau benar di percobaan pertama, sebagian kalau
     benar di hari lain sesudah pernah salah. Satu maddah dibuka tiap beberapa hari, dan jumlah soal yang dihitung sehari dibatasi.
   - Final: sekian peserta teratas tiap jurusan main live di satu papan online dengan perlengkapan yang sama. Soalnya khusus final.
   - Kunci jawaban hanya ada di server (tabel piala_materi). Isi soalnya tidak ditaruh di repo ini, karena repo-nya terbuka. */
import { cairoDay, publicName } from './kompetisi-config.js';
export { cairoDay, publicName };

export const PIALA = {
  musim: '2027-01',
  name: 'Piala Talqeeh',
  startsAt: '2027-01-04T22:00:00Z',   // 5 Januari 2027, 00.00 Kairo
  endsAt: '2027-01-16T21:59:59Z',     // 16 Januari 2027, 23.59 Kairo
  startLabel: '5 Januari', endLabel: '16 Januari', finalLabel: '18 Januari',
  hadiah: 200000,                     // juara 1 tiap jurusan
  token: [20000, 15000, 10000],       // juara 2, 3, 4 tiap jurusan
  poin: { pertama: 10, ulang: 4, final: 10, papan: [30, 20, 10, 0] },   // papan = tambahan menurut urutan di papan final
  maksSehari: 20,                     // soal yang dihitung per hari (Kairo)
  soalMaddah: 20,                     // jumlah soal tiap maddah kualifikasi
  finalis: 4,
  poinFinalis: 100,                   // finalis minimal punya poin sekian
  jendelaFinal: { sebelum: 20 * 60e3, sesudah: 3 * 3600e3 },   // ruang final terbuka selama ini di sekitar jamnya
};
export const totalHadiah = (p = PIALA) => p.hadiah * JURUSAN.length;

export const JURUSAN = [
  { kode: 'syariah', nama: 'Syariah', finalAt: '2027-01-18T18:00:00Z', jam: '20.00' },
  { kode: 'ushuluddin', nama: 'Ushuluddin', finalAt: '2027-01-18T18:45:00Z', jam: '20.45' },
  { kode: 'lughah', nama: "Lughah 'Arabiyah", finalAt: '2027-01-18T19:30:00Z', jam: '21.30' },
];
export const jurusanDari = (kode) => JURUSAN.find(j => j.kode === kode) || null;

// Tanggal buka tiap gelombang, tanggal Kairo. Maddah ke-n tiap jurusan dibuka di gelombang ke-n.
export const GELOMBANG = [
  { hari: '2027-01-05', label: '5 Januari' }, { hari: '2027-01-08', label: '8 Januari' },
  { hari: '2027-01-11', label: '11 Januari' }, { hari: '2027-01-14', label: '14 Januari' },
];
// id = kunci di tabel piala_materi, sama dengan alamat talkhisnya di Bank Talkhis.
const maddah = (jurusan, daftar) => daftar.map(([id, judul, tingkat], i) => ({ id, jurusan, judul, tingkat, buka: GELOMBANG[i] }));
export const MADDAH = [
  ...maddah('syariah', [
    ['tarikh-tasyri', "Tarikh Tasyri' Islami", 1],
    ['qadhaya-muamalat', "Qadhaya Mu'amalat Mu'ashirah", 2],
    ['ahwal-mawaris-3', 'Ahwal Syakhshiyyah: Mawaris & Washaya', 3],
    ['qawaid-fiqhiyah-syariah-4', 'Qawaid Fiqhiyah', 4],
  ]),
  ...maddah('ushuluddin', [
    ['ulum-quran', 'Ulumul Quran', 1],
    ['falsafah-ammah', 'Falsafah Ammah', 2],
    ['dakhil-tafsir-3', 'Dakhil fi at-Tafsir', 3],
    ['tarikh-sunnah', 'Tarikh as-Sunnah', 1],
  ]),
  ...maddah('lughah', [
    ['ilmu-lughah-1', 'Ilmu Lughah', 1],
    ['arudh-qafiyah-1', 'Arudh & Qafiyah', 1],
    ['tarikh-adab-abbasi-3', 'Tarikh Adab Abbasi', 3],
    ['adab-andalusi-3', 'Adab Andalus', 3],
  ]),
];
export const maddahDari = (id) => MADDAH.find(m => m.id === id) || null;
export const maddahJurusan = (kode) => MADDAH.filter(m => m.jurusan === kode);
export const idFinal = (jurusan) => `final-${jurusan}`;
// Jurusan dari id materi final, atau null kalau bukan.
export const jurusanFinal = (id) => JURUSAN.find(j => idFinal(j.kode) === id) || null;
export const sudahBuka = (m, now) => cairoDay(now) >= m.buka.hari;

/* Babak lombanya pada waktu `now`: 'daftar' (sebelum mulai), 'main', 'jeda' (menunggu final), 'final' (hari final), 'usai'. */
export const babakPiala = (now, p = PIALA) => {
  if (now < Date.parse(p.startsAt)) return 'daftar';
  if (now <= Date.parse(p.endsAt)) return 'main';
  const jam = JURUSAN.map(j => Date.parse(j.finalAt));
  if (now < Math.min(...jam) - p.jendelaFinal.sebelum) return 'jeda';
  return now <= Math.max(...jam) + p.jendelaFinal.sesudah ? 'final' : 'usai';
};
export const finalTerbuka = (jurusan, now, p = PIALA) => { const t = Date.parse(jurusanDari(jurusan)?.finalAt || ''); return now >= t - p.jendelaFinal.sebelum && now <= t + p.jendelaFinal.sesudah; };

/* Urutan papan skor (murni, dites). baris: [{ member_code, nama, jurusan, tingkat, poin, benar, poin_at, gugur, juara }].
   Poin sama: yang lebih dulu mencapainya. finalis = masuk sekian besar dan poinnya cukup. */
export const urutkanPiala = (baris, p = PIALA) => Object.fromEntries(JURUSAN.map(j => [j.kode, baris.filter(b => b.jurusan === j.kode && !b.gugur)
  .sort((a, b) => b.poin - a.poin || (Date.parse(a.poin_at) || Infinity) - (Date.parse(b.poin_at) || Infinity) || String(a.member_code).localeCompare(String(b.member_code)))
  .map((b, i) => ({ ...b, pos: i + 1, finalis: i < p.finalis && b.poin >= p.poinFinalis }))]));

/* Nilai final: jawaban benar + tambahan menurut urutan di papan. Seri: yang urutan papannya lebih depan. `bentrok` = dua orang
   melapor di urutan yang sama, jadi panitia perlu membetulkannya dulu. */
export const nilaiFinal = (finalis, p = PIALA) => {
  const ikut = finalis.filter(f => f.final_urutan != null || f.final_poin > 0), letak = ikut.map(f => f.final_urutan).filter(n => n != null);
  return {
    bentrok: new Set(letak).size !== letak.length, belum: ikut.filter(f => f.final_urutan == null).length,
    urut: ikut.map(f => ({ ...f, nilai: (f.final_poin || 0) + (p.poin.papan[(f.final_urutan || 0) - 1] || 0) })).sort((a, b) => b.nilai - a.nilai || (a.final_urutan ?? 9) - (b.final_urutan ?? 9)),
  };
};
