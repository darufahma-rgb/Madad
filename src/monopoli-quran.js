/* Materi gratis "Sambung Ayat" di Talqeeh Boardgame: juz 1 dan juz 30. Tiap soal adalah satu ayat dan lanjutannya di surah yang sama;
   nomornya tetap supaya yang salah bisa diulang, sedangkan pengecohnya diacak lagi tiap kali soalnya keluar. Teksnya selalu potongan
   utuh dari quran-juz.js. Ayat panjang cuma dipotong di tanda waqaf yang boleh berhenti (صلى، قلى، ج، م), supaya maknanya tidak
   terpenggal; ayat yang tidak punya tempat berhenti sependek itu tidak ditanyakan, tetapi tetap ada di halaman murajaahnya.
   Tingkatnya dari pengecohnya:
   1 mudah: diambil dari tempat yang jauh. 2 sedang: dari surah yang sama. 3 sulit: yang paling mirip, tanpa nama surahnya. */
import { SURAH } from './quran-juz.js';
import { t } from './i18n.js';

/* Huruf mushafnya (Amiri Quran): tanda waqaf dan huruf kecilnya duduk di tempat yang benar. Dimuat saat materinya dipakai saja. */
export const muatHurufAyat = () => {
  if (typeof document === 'undefined' || document.getElementById('huruf-ayat')) return;
  document.head.append(Object.assign(document.createElement('link'), { id: 'huruf-ayat', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Amiri+Quran&display=swap' }));
};

const WAQAF = /\s*[\u06D6\u06D7\u06D8\u06DA]/, HURUF = /[\u0621-\u063A\u0641-\u064A\u0671]/g;
export const POLOS = (s) => (String(s).match(HURUF) || []).join('').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');   // hurufnya saja, untuk membandingkan
const panjang = (s) => (String(s).match(HURUF) || []).length;
const AKHIR_MAKS = 130, AWAL_MAKS = 65, PENDEK = 12;

// Tempat berhenti dalam satu ayat: [awal potongan, akhir potongan].
const potong = (a) => { const x = []; let i = 0; while (i < a.length) { const m = a.slice(i).match(WAQAF); if (!m) { x.push([i, a.length]); break; } x.push([i, i + m.index]); i += m.index + m[0].length; while (a[i] === ' ') i++; } return x.filter(([p, q]) => q > p); };
const awal = (a) => {
  const x = potong(a); let n = 0; while (n + 1 < x.length && panjang(a.slice(0, x[n][1])) < PENDEK) n++;
  const s = a.slice(0, x[n][1]); return panjang(s) > AWAL_MAKS ? null : { teks: n + 1 < x.length ? `${s} …` : s, utuh: n + 1 === x.length };
};
const akhir = (a) => {
  const x = potong(a); let n = x.length - 1; if (panjang(a) <= AKHIR_MAKS) n = 0; else while (n > 0 && panjang(a.slice(x[n][0])) < PENDEK) n--;
  const s = a.slice(x[n][0]); return panjang(s) > AKHIR_MAKS ? null : n ? `… ${s}` : s;
};

const AYAT = SURAH.flatMap((s, k) => s.ayat.map((teks, i) => ({ s: k, n: i + 1, teks, awal: awal(teks), akhir: akhir(teks) }))).map((x, i) => ({ ...x, i }));
AYAT.forEach(x => { if (x.awal) { x.awalPolos = POLOS(x.awal.teks); x.kata = POLOS(x.teks.split(' ')[0]); x.rima = POLOS(x.teks).slice(-2); } });
const sebelum = (x) => (x.n > 1 ? AYAT[x.i - 1] : null), sesudah = (x) => (AYAT[x.i + 1]?.s === x.s ? AYAT[x.i + 1] : null);
const alamat = (x, n = x.n) => `${SURAH[x.s].nama} ${n}`;

const buat = (juz, id, judul, jatah) => {
  const milik = AYAT.filter(x => (SURAH[x.s].no < 3) === (juz === 1));
  const pasangan = milik.filter(x => x.akhir && sesudah(x)?.awal), soal = pasangan.map(x => {
    const y = sesudah(x), z = milik.find(q => q.awal && q.awalPolos !== y.awalPolos && q !== x);
    return { ayat: x.i, question: x.akhir, questionTranslation: `QS ${alamat(x)}`, options: [y.awal.teks, z.awal.teks], answer: 0, explanation: y.awal.utuh ? '' : `QS ${alamat(y)}: ${y.teks}`, hint: '', level: 2 };
  });
  // Kartu Talaqqi: ayat pendek dan lanjutannya, urutannya diloncat-loncat.
  const pendek = pasangan.filter(x => panjang(x.teks) + panjang(sesudah(x).teks) < 110), loncat = pendek.length % 37 ? 37 : 41;
  const kartu = pendek.map((_, i) => pendek[(i * loncat) % pendek.length]).map(x => ({ q: `QS ${alamat(x)}-${x.n + 1}`, a: `${x.teks} ${nomorAyat(x.n)} ${sesudah(x).teks} ${nomorAyat(x.n + 1)}` }));
  return { id, judul, maddah: "Al-Qur'an", bawaan: true, sambung: juz, ringkas: [], istilah: [], kartu, soal, jatah };
};
export const nomorAyat = (n) => `\uFD3F${String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])}\uFD3E`;

export const SAMBUNG = [
  buat(30, 'quran-juz-30', 'Sambung Ayat: Juz 30', [[78, 80], [81, 84], [85, 90], [91, 98], [99, 114]]),
  buat(1, 'quran-juz-1', 'Sambung Ayat: Juz 1', [[1, 20], [21, 39], [40, 61], [62, 82], [83, 105], [106, 123], [124, 141]]),
];

const ambil = (daftar, n, acak) => { const a = [...daftar], x = []; while (a.length && x.length < n) x.push(...a.splice(Math.floor(acak() * a.length), 1)); return x; };
/* Pengecoh: awal ayat lain yang pasti bukan lanjutannya. Yang tulisannya sama atau menjadi awalan yang lain dibuang, begitu juga
   lanjutan dari ayat yang bunyinya sama dengan yang ditanyakan (misalnya Al-Kafirun 3 dan 5) dan ayat lain yang tulisannya sama
   dengan lanjutan itu (Al-Infithar 13 = Al-Muthaffifin 22, yang lanjutannya berbunyi sama dengan Al-Muthaffifin 35). */
export const pengecoh = (x, n, tingkat, acak = Math.random) => {
  const y = sesudah(x), juz1 = SURAH[x.s].no < 3, tanya = POLOS(x.akhir), hasil = [];
  const pakai = AYAT.filter(z => z.awal && sebelum(z) && POLOS(sebelum(z).teks).endsWith(tanya)).map(z => z.awalPolos);
  const calon = AYAT.filter(z => z.awal && z !== y && z !== x && (SURAH[z.s].no < 3) === juz1 && !(sebelum(z) && POLOS(sebelum(z).teks).endsWith(tanya)));
  const jauh = (z) => z.s !== x.s || Math.abs(z.n - x.n) > 25;
  const mirip = (z) => (z.kata === y.kata ? 3 : 0) + (z.rima === y.rima ? 2 : 0) + (z.s === x.s ? 2 : 0) + (z.s === x.s && Math.abs(z.n - y.n) <= 4 ? 1.5 : 0) - Math.abs(panjang(z.awal.teks) - panjang(y.awal.teks)) / 20;
  const urut = tingkat >= 3 ? ambil([...calon].sort((a, b) => mirip(b) - mirip(a)).slice(0, 10), 10, acak)
    : tingkat === 2 ? ambil(calon.filter(z => z.s === x.s), 99, acak) : ambil(calon.filter(z => jauh(z) && z.kata !== y.kata), 40, acak);
  for (const z of [...urut, ...ambil(calon, 60, acak)]) {
    if (hasil.length >= n) break;
    if (pakai.some(p => p.startsWith(z.awalPolos) || z.awalPolos.startsWith(p))) continue;
    pakai.push(z.awalPolos); hasil.push(z.awal.teks);
  }
  return hasil;
};

/* Satu soal siap tampil. `cepat`: untuk membangun (LembarCepat): tingkat 1 benar/salah, 2 dua pilihan, 3 tiga pilihan.
   Selain itu empat pilihan (LembarSoal). */
export const soalAyat = (q, tingkat, cepat = false, acak = Math.random) => {
  const x = AYAT[q.ayat], benar = q.options[0], tempat = t('{s} ayat {n}', { s: SURAH[x.s].nama, n: x.n }), sulit = tingkat >= 3;
  const explanation = q.explanation || t('{s} ayat {n} dan {m}.', { s: SURAH[x.s].nama, n: x.n, m: x.n + 1 }), hint = sulit ? tempat : '';
  const kocok = (n) => { const o = ambil([benar, ...pengecoh(x, n, tingkat, acak)], 9, acak); return { options: o, answer: o.indexOf(benar) }; };
  if (!cepat) return { sambung: true, question: q.question, questionTranslation: sulit ? t('Apa lanjutan ayatnya?') : `${tempat}. ${t('Apa lanjutan ayatnya?')}`, explanation, hint, ...kocok(3) };
  const dasar = { sambung: true, arab: '', depan: q.question, belakang: '', kunci: { teks: benar, kecil: '' }, explanation, hint };
  if (tingkat <= 1) { const betul = acak() < 0.5; return { ...dasar, cepat: 'bs', tanya: `${tempat}. ${t('Apakah ini lanjutannya?')}`, isi: { teks: betul ? benar : pengecoh(x, 1, tingkat, acak)[0], kecil: '' }, options: [], answer: betul ? 0 : 1 }; }
  const { options, answer } = kocok(tingkat === 2 ? 1 : 2);
  return { ...dasar, cepat: 'lengkapi', tanya: sulit ? t('Apa lanjutan ayatnya?') : `${tempat}. ${t('Apa lanjutan ayatnya?')}`, isi: null, options: options.map(teks => ({ teks, kecil: '' })), answer };
};

/* Halaman murajaahnya, seluruh juz, dalam bentuk bab untuk HalamanBaca. Satu surah selalu mulai di halaman baru. */
const MUAT_AYAT = 185;
export const babMurajaah = (m) => m.jatah.map(([dari, sampai], k) => {
  const pakai = AYAT.filter(x => (m.sambung === 1 ? (SURAH[x.s].no === 1 ? k === 0 : SURAH[x.s].no === 2 && x.n >= dari && x.n <= sampai) : SURAH[x.s].no >= dari && SURAH[x.s].no <= sampai));
  const hal = []; let kini = null, isi = 0;
  for (const x of pakai) {
    const n = panjang(x.teks);
    if (!kini || kini.s !== x.s || isi + n > MUAT_AYAT) { kini = { jenis: 'ayat', s: x.s, surah: SURAH[x.s].nama, ar: SURAH[x.s].ar, basmalah: x.n === 1 ? SURAH[x.s].basmalah : '', ayat: [] }; isi = 0; hal.push(kini); }
    kini.ayat.push([x.n, x.teks]); isi += n;
  }
  return { judul: m.sambung === 1 ? (k ? t('Al-Baqarah {n} sampai {m}', { n: dari, m: sampai }) : t('Al-Fatihah dan Al-Baqarah 1 sampai {m}', { m: sampai })) : t('{a} sampai {b}', { a: SURAH.find(s => s.no === dari).nama, b: SURAH.find(s => s.no === sampai).nama }), hal, bagian: [], istilah: [], soal: [] };
});
