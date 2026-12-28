/* Belajar sambil main di Talqeeh Boardgame, murni tanpa layar. Materinya dibagi jadi beberapa bab. Satu bab dibaca dulu, lalu
   soalnya keluar dari bab itu dan bab-bab yang sudah dipahami. Tiap ganti putaran pemainnya ditanya sudah paham atau belum:
   sudah → bab berikutnya dibaca, belum → bab yang sama dibaca lagi. Sesudah semua babnya dipahami, soalnya campuran.
   Bab paket bawaan sudah ditulis (arena-bab.js). Untuk materi dari AI, poin ringkasannya jadi bab, dan soalnya dipasangkan dengan
   nomor `bab` dari AI atau, untuk materi yang tersimpan sebelum ada nomornya, dengan kata-kata yang sama. */
import { BAB_PAKET } from './arena-bab.js';

export const SOAL_MIN = 3;   // bab yang soalnya kurang dari ini digabung dengan tetangganya
export const babMaks = (rondeMaks) => Math.max(2, Math.floor(rondeMaks * 0.6));   // sisa putarannya buat soal campuran

const HARAKAT = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const UMUM = new Set(['yang', 'dalam', 'adalah', 'dengan', 'untuk', 'atau', 'pada', 'dari', 'jika', 'maka', 'tidak', 'bukan', 'karena', 'menurut', 'hukum', 'kata', 'contoh', 'apa', 'ini', 'itu', 'mana', 'manakah', 'dan', 'oleh', 'juga', 'bisa', 'sebagai', 'antara', 'فيما', 'التي', 'الذي', 'هذا', 'هذه', 'على', 'الى', 'قوله', 'تعالى', 'قولك', 'نحو', 'عند']);
export const kataPenting = (s) => new Set(String(s || '').toLowerCase().replace(HARAKAT, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
  .split(/[^a-z\u0621-\u064A0-9']+/).map(x => x.replace(/^'+|'+$/g, '').replace(/^ال(?=.{3})/, '')).filter(x => x.length >= 3 && !UMUM.has(x)));
const isiSoal = (q) => [q.question, q.questionTranslation, q.explanation, q.options?.[q.answer]].join(' ');
// Makin jarang katanya di bab lain, makin kuat tandanya.
const pencocok = (daftar) => {
  const kata = daftar.map(kataPenting), jumlah = {}; for (const k of kata) for (const x of k) jumlah[x] = (jumlah[x] || 0) + 1;
  return (teks) => { const a = kataPenting(teks), n = Math.sqrt(a.size) || 1; return kata.map(k => { let v = 0; for (const x of a) if (k.has(x)) v += 1 / jumlah[x]; return v / n; }); };
};
const teksBab = (b) => [b.judul, b.arab, b.isi].join(' ');
const terbaik = (nilai) => nilai.reduce((a, v, i) => (v > nilai[a] ? i : a), 0);

const gabung = (a, b) => ({ bagian: [...a.bagian, ...b.bagian], soal: [...a.soal, ...b.soal] });
const rapatkan = (bab, maks) => {
  const x = [...bab];
  while (x.length > 1) {
    const kecil = x.reduce((a, b, i) => (b.soal.length < x[a].soal.length ? i : a), 0);
    if (x[kecil].soal.length >= SOAL_MIN && x.length <= maks) break;
    // Digabung dengan tetangga yang soalnya lebih sedikit, jadi urutan bacanya tetap.
    const kiri = kecil > 0 && (kecil === x.length - 1 || x[kecil - 1].soal.length <= x[kecil + 1].soal.length) ? kecil - 1 : kecil;
    x.splice(kiri, 2, gabung(x[kiri], x[kiri + 1]));
  }
  return x;
};

/* Bab-bab satu materi: [{ judul, bagian: [{ judul, arab, isi }], istilah, soal: [nomor soal] }]. Tiap soal ada di tepat satu bab.
   Materi yang tidak punya bacaan apa-apa → [], dan permainannya berjalan tanpa bab. */
export const daftarBab = (m, rondeMaks = 12) => {
  const tulis = BAB_PAKET[m?.id], semua = (m?.soal || []).map((_, i) => i); if (!semua.length) return [];
  let bab;
  if (tulis) bab = tulis.map(({ soal, ...b }) => ({ bagian: [b], soal: soal.filter(i => semua.includes(i)) }));
  else {
    let bagian = (m.ringkas || []).filter(r => r?.heading && r.body).map(r => ({ judul: r.heading, arab: r.arabic || '', isi: r.body }));
    if (!bagian.length) { const k = [...(m.istilah || []).map(x => [x.term, x.def]), ...(m.kartu || []).map(x => [x.q, x.a])].filter(x => x[0] && x[1]).map(x => ({ judul: x[0], arab: '', isi: x[1] })); bagian = k; }
    if (!bagian.length) return [];
    bab = bagian.map(b => ({ bagian: [b], soal: [] }));
    const nilai = pencocok(bagian.map(teksBab)), penuh = Math.ceil(semua.length / bagian.length * 1.8);
    for (const i of semua) {
      const n = Number(m.soal[i].bab); if (Number.isInteger(n) && n >= 1 && n <= bab.length) { bab[n - 1].soal.push(i); continue; }
      const v = nilai(isiSoal(m.soal[i])), muat = v.map((x, k) => (bab[k].soal.length < penuh ? x : -1)), k = terbaik(muat);
      // Tidak ada kata yang sama sama sekali: masuk ke bab yang soalnya paling sedikit.
      bab[muat[k] > 0 ? k : bab.reduce((a, b, j) => (b.soal.length < bab[a].soal.length ? j : a), 0)].soal.push(i);
    }
  }
  bab = rapatkan(bab, babMaks(rondeMaks)).map(b => ({ ...b, judul: b.bagian[0].judul, istilah: [] }));
  if (m.istilah?.length && (m.ringkas || []).length) { const nilai = pencocok(bab.map(b => b.bagian.map(teksBab).join(' '))); for (const x of m.istilah) if (x?.term && x.def) { const v = nilai(`${x.term} ${x.def}`), k = terbaik(v); if (v[k] > 0) bab[k].istilah.push(x); } }
  return bab;
};

/* Kemajuan belajarnya ikut tersimpan di permainan: s.belajar = { bab: nomor bab yang sedang dipelajari (null = campuran), paham: [bab],
   ronde: putaran terakhir yang sudah ditanyakan, baca: babnya masih harus dibaca, ulang, benar, jawab, keliru: [nomor soal] }. */
const kosong = { benar: 0, jawab: 0, keliru: [] };
export const mulaiBelajar = (s, n, dibaca = false) => (n > 0 ? { ...s, belajar: { bab: 0, paham: [], ronde: s.ronde, baca: !dibaca, ulang: 0, ...kosong } } : s);
export const sudahBaca = (s) => (s.belajar?.baca ? { ...s, belajar: { ...s.belajar, baca: false } } : s);
export const harusBaca = (s) => !!s.belajar?.baca && s.belajar.bab != null && s.fase !== 'selesai';
// Ditanya sekali tiap putaran baru, sebelum ada yang melempar.
export const harusTanya = (s) => !!s.belajar && s.belajar.bab != null && !s.belajar.baca && s.fase === 'lempar' && s.ronde > s.belajar.ronde;
export const jawabPaham = (s, sudah, n) => {
  if (!harusTanya(s)) return s; const b = s.belajar;
  if (!sudah) return { ...s, belajar: { ...b, ronde: s.ronde, baca: true, ulang: b.ulang + 1, ...kosong } };
  const paham = [...b.paham, b.bab], lanjut = Array.from({ length: n }, (_, i) => i).find(i => !paham.includes(i)) ?? null;
  return { ...s, belajar: { bab: lanjut, paham, ronde: s.ronde, baca: lanjut != null, ulang: 0, ...kosong } };
};
export const catatBelajar = (s, i, benar) => (!s.belajar ? s : { ...s, belajar: { ...s.belajar, jawab: s.belajar.jawab + 1, benar: s.belajar.benar + (benar ? 1 : 0), keliru: benar ? s.belajar.keliru : [...new Set([...s.belajar.keliru, i])] } });

/* Soal yang boleh keluar sekarang: { utama: soal bab yang baru dibaca, boleh: ditambah bab yang sudah dipahami }. null = semua soal. */
export const soalBab = (s, bab) => {
  const b = s.belajar; if (!b || b.bab == null || !bab[b.bab]) return null;
  return { utama: new Set(bab[b.bab].soal), boleh: new Set([...b.paham.flatMap(i => bab[i]?.soal || []), ...bab[b.bab].soal]) };
};
