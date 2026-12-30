/* Muraja'ah: satu antrean ulang dari semua materi pengguna (murni, tanpa AI, tanpa jaringan).
   Dipakai server (api/_lib/ai-partner/ulang.js) dan halaman /murajaah; tesnya scripts/ulang.test.mjs.

   Bahan: flashcard, kuis, benar/salah, mufradat, dan soal tahriri yang sudah ada di tiap materi (study_sets).
   Tiap bahan punya kotak 1–5: sudah hafal = naik satu, belum = kembali ke 1. Jaraknya sama dengan tab Flashcard.
   - Flashcard: kotak & jadwalnya di kartunya sendiri (box, due), jadi tab Flashcard dan Muraja'ah selalu sejalan.
   - Yang lain: progress.ulang = { kunci: [kotak, jatuhTempo, terakhir] } (menit sejak 1970). Kuncinya dari isi soalnya, jadi
     soal yang dibuat ulang tidak mewarisi catatan soal lama.
   Tanggal ujian memendekkan jaraknya (paling jauh separuh sisa hari), dan menjelang ujian semuanya diputar lagi. */

export const SELA_HARI = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 14 };
export const KOTAK_KUAT = 4;
export const HARI_AKHIR = 3;              // H-3: yang belum kuat diulang tiap hari; H-1 dan hari H: semuanya
const HARI = 86400000, JAM = 3600000, MENIT = 60000;

const huruf = (v) => /[\p{L}\p{N}]/u.test(String(v || ''));
const daftar = (v) => (Array.isArray(v) ? v : []);
const angka = (iso) => { const n = Date.parse(iso); return Number.isFinite(n) ? n : 0; };
const tanggal = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? Date.parse(`${iso}T00:00:00Z`) : NaN);

// Kunci pendek dari isi soal (cyrb53, basis 36).
export const kunciTeks = (s) => {
  const x = String(s || '').replace(/\s+/g, ' ').trim();
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < x.length; i++) { const c = x.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
};

/* Sisa hari ke ujian (0 = hari ini, negatif = sudah lewat, null = belum ada tanggal). */
export const sisaHari = (ujian, hariIni) => {
  const n = (tanggal(ujian) - tanggal(hariIni)) / HARI;
  return Number.isFinite(n) ? Math.round(n) : null;
};

/* Materi dengan maddah yang sama satu kelompok (satu ujian). Materi tanpa maddah berdiri sendiri. */
export const grupDari = (set) => (set.maddah_id && set.maddah_id !== 'mandiri' ? String(set.maddah_id) : `s:${set.id}`);

/* Tanggal ujian satu kelompok. ujian: { idMaddah | idMateri | 'mandiri': 'YYYY-MM-DD' }. Tanggal untuk maddahnya sendiri menang;
   selain itu yang terdekat dan belum lewat; kalau semuanya sudah lewat, yang terakhir. */
export const ujianGrup = (grup, sets, ujian, hariIni) => {
  const u = ujian || {}, lepas = grup.startsWith('s:');
  if (!lepas && sisaHari(u[grup], hariIni) >= 0 && sisaHari(u[grup], hariIni) !== null) return u[grup];
  const semua = [lepas ? null : u[grup], ...sets.map(s => u[s.id])].filter(x => sisaHari(x, hariIni) !== null);
  if (!semua.length && lepas && sisaHari(u.mandiri, hariIni) !== null) semua.push(u.mandiri);
  semua.sort();
  return semua.find(x => sisaHari(x, hariIni) >= 0) || semua.at(-1) || null;
};

/* Semua bahan ulang satu materi: [{ k, jenis, i, kotak, tempo, terakhir, pernah, lemah, isi }]. */
export const bahanDari = (set) => {
  const p = set.progress && typeof set.progress === 'object' ? set.progress : {};
  const catat = p.ulang && typeof p.ulang === 'object' ? p.ulang : {};
  const arab = p.jawaban_arab || {}, arabLama = p.ulang_arab || {}, soalArab = p.soal_arab || {};   // api/_lib/ai-partner/hafalan.js
  const barisArab = (x) => x.map(([ar, id, bag]) => (bag ? { ar, id, bag } : { ar, id }));
  const out = [], ada = new Set();
  const tambah = (jenis, i, teks, isi, awal) => {
    const k = `${jenis[0]}${kunciTeks(teks)}`;
    if (ada.has(k)) return;                 // soal kembar: cukup sekali
    ada.add(k);
    const c = Array.isArray(catat[k]) ? catat[k] : null;
    if (daftar(arab[k]).length) isi = { ...isi, arab: barisArab(arab[k]) };
    else if (daftar(arabLama[k]).length) isi = { ...isi, arab_lama: barisArab(arabLama[k]) };
    if (huruf(soalArab[k])) isi = { ...isi, soal_arab: String(soalArab[k]) };
    // Catatan muraja'ah menang atas bukti lama, kecuali bukti itu lebih baru (mis. tahriri yang baru saja dinilai AI).
    const st = c && c[2] * MENIT >= (awal?.terakhir || 0) ? { kotak: c[0], tempo: c[1] * MENIT, terakhir: c[2] * MENIT } : awal;
    const kotak = Math.min(5, Math.max(1, st?.kotak || 1));
    out.push({ k, jenis, i, kotak, tempo: st?.tempo || 0, terakhir: st?.terakhir || 0, pernah: !!st, lemah: !!st && kotak === 1, isi });
  };

  daftar(set.flashcards).forEach((c, i) => {
    if (!huruf(c?.q) || !huruf(c?.a)) return;
    tambah('kartu', i, c.q, { q: c.q, a: c.a, source: c.source }, c.due ? { kotak: c.box || 1, tempo: angka(c.due), terakhir: Number(c.last) || 0 } : null);
  });

  // Kuis dan benar/salah yang pernah dikerjakan penuh: yang salah = lemah, sisanya pernah benar sekali (entah kapan, jadi perlu dicek lagi).
  const pernahKuis = (salah, dikerjakan, i) => (salah.includes(i) ? { kotak: 1, tempo: 0, terakhir: 0 } : dikerjakan ? { kotak: 2, tempo: 0, terakhir: 0 } : null);
  daftar(set.quiz).forEach((q, i) => {
    if (!huruf(q?.question) || !Array.isArray(q.options) || !(q.options.length > q.answer)) return;
    tambah('kuis', i, q.question, { question: q.question, options: q.options, answer: q.answer, explanation: q.explanation, source: q.source }, pernahKuis(daftar(p.quiz_wrong), set.quiz_best_score != null, i));
  });
  daftar(p.tf_quiz).forEach((q, i) => {
    if (!huruf(q?.statement) || typeof q.answer !== 'boolean') return;
    tambah('bs', i, q.statement, { statement: q.statement, answer: q.answer, tashwib: q.tashwib, arti: q.arti, explanation: q.explanation, source: q.source }, pernahKuis(daftar(p.tf_wrong), p.tf_best != null, i));
  });

  // Kata yang sudah jadi flashcard tidak ditanyakan dua kali.
  const kartu = new Set(daftar(set.flashcards).map(c => String(c?.q || '').trim()));
  daftar(set.glossary).forEach((g, i) => {
    if (!huruf(g?.ar) || !huruf(g?.makna) || kartu.has(String(g.ar).trim())) return;
    tambah('mufradat', i, g.ar, { ar: g.ar, makna: g.makna, jenis: g.jenis, contoh: g.contoh }, null);
  });

  const nilai = new Map();
  daftar(set.essay_attempts).forEach(a => { if (Number.isInteger(a?.index)) nilai.set(a.index, a); });
  daftar(set.essays).forEach((e, i) => {
    if (!huruf(e?.soal_ar) || !daftar(e.poin).some(huruf)) return;
    const a = nilai.get(i), at = angka(a?.at), baik = Number(a?.skor) >= 7;
    tambah('tahriri', i, e.soal_ar, { soal_ar: e.soal_ar, soal_id: e.soal_id, poin: e.poin.filter(huruf), jawaban_model: e.jawaban_model, hafalan: e.hafalan, rujukan: e.rujukan, tips: e.tips },
      a ? { kotak: baik ? 3 : 1, tempo: baik ? at + 3 * HARI : at, terakhir: at } : null);
  });
  return out;
};

/* Kuis dibaca sebagai tanya-jawab: cukup jawaban benarnya. Pilihan yang merujuk pilihan lain ("semua benar", "A dan B")
   tidak bermakna sendirian, jadi pilihan lainnya ikut dikembalikan. */
const MERUJUK = /(semua|seluruh|keduanya|tidak ada)\b.*\b(benar|salah|jawaban|pilihan|di atas)|\b[A-D]\s*(dan|&|,)\s*[A-D]\b|(كل|جميع|لا شيء)\s*(مما|ما)\s*سبق|ما\s*سبق/i;
export const jawabanKuis = ({ options, answer }) => {
  const jawaban = String(options[answer] ?? '');
  return { jawaban, lain: MERUJUK.test(jawaban) ? options.filter((_, i) => i !== answer).map(String) : [] };
};

/* Perlu diulang sekarang? Bahan yang belum pernah dicoba dihitung terpisah ("baru"). */
export const jatuhTempo = (b, sisa, now) => {
  if (!b.pernah || (sisa !== null && sisa < 0)) return false;
  if (b.tempo <= now) return true;
  if (sisa === null || sisa > HARI_AKHIR || now - b.terakhir < 12 * JAM) return false;
  return sisa <= 1 || b.kotak < KOTAK_KUAT;
};

/* Keadaan sesudah dijawab. */
export const jadwalBerikut = (kotak, benar, sisa, now) => {
  const baru = benar ? Math.min(5, (kotak || 1) + 1) : 1;
  let sela = SELA_HARI[baru];
  if (sisa !== null && sisa >= 0) sela = Math.min(sela, Math.max(1, Math.floor(sisa / 2)));
  return { kotak: baru, tempo: now + sela * HARI, terakhir: now };
};

export const hitung = (bahan, sisa, now) => {
  const h = { total: bahan.length, kuat: 0, sedang: 0, lemah: 0, baru: 0, perlu: 0 };
  for (const b of bahan) {
    if (!b.pernah) h.baru++; else if (b.kotak >= KOTAK_KUAT) h.kuat++; else if (b.kotak >= 2) h.sedang++; else h.lemah++;
    if (jatuhTempo(b, sisa, now)) h.perlu++;
  }
  return h;
};

/* Makin besar makin didahulukan: pernah salah → hampir lupa → belum pernah dicoba, ditambah dekatnya ujian. */
export const bobot = (b, sisa, now) => {
  const dekat = sisa !== null && sisa >= 0 ? 60 / (1 + sisa / 3) : 0;
  if (!b.pernah) return 20 + dekat;
  if (!jatuhTempo(b, sisa, now)) return -b.kotak + dekat / 100;
  return (b.lemah ? 100 : 60 + Math.min(20, Math.max(0, now - b.tempo) / HARI)) + dekat;
};

const acak = (a, rand) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Pilih isi satu sesi. bahan: [{ ...bahan, grup, sisa }]. semua: ikutkan yang belum waktunya (ulang satu maddah, latihan tambahan).
   Isinya terutama soal model ujian: flashcard dan mufradat bersama-sama paling banyak seperempat sesi, tahriri paling banyak dua
   perlima (jawabannya panjang). Yang soalnya sudah berbahasa Arab seperti di lembar ujian didahulukan; yang masih Indonesia (indo)
   mengisi sisanya. Kalau bahan lainnya habis, batasnya tidak berlaku. imtihan: khusus soal ujian, jadi tahriri tidak dibatasi. */
export const pilihSesi = (bahan, { jumlah = 20, semua = false, imtihan = false, now = Date.now(), rand = Math.random } = {}) => {
  const layak = acak(bahan.filter(b => (semua ? true : !(b.sisa !== null && b.sisa < 0) && (!b.pernah || jatuhTempo(b, b.sisa, now)))), rand)
    .map(b => ({ b, w: bobot(b, b.sisa, now) })).sort((x, y) => y.w - x.w).map(x => x.b);
  const batas = { tahriri: imtihan ? Infinity : Math.max(1, Math.floor(jumlah * 0.4)), hafalan: Math.max(1, Math.floor(jumlah / 4)) };
  const pakai = {}, terpilih = [], cadangan = [];
  for (const b of [...layak.filter(x => !x.indo), ...layak.filter(x => x.indo)]) {
    if (terpilih.length >= jumlah) break;
    const j = b.jenis === 'kartu' || b.jenis === 'mufradat' ? 'hafalan' : b.jenis;
    pakai[j] = (pakai[j] || 0) + 1;
    (pakai[j] > (batas[j] ?? Infinity) ? cadangan : terpilih).push(b);
  }
  while (terpilih.length < jumlah && cadangan.length) terpilih.push(cadangan.shift());
  return selang(acak(terpilih, rand));
};

/* Diselang-seling: maddah yang sama tidak berurutan selama masih ada maddah lain. */
export const selang = (list) => {
  const tumpuk = new Map();
  for (const b of list) { if (!tumpuk.has(b.grup)) tumpuk.set(b.grup, []); tumpuk.get(b.grup).push(b); }
  const out = [];
  let terakhir = null;
  while (out.length < list.length) {
    const isi = [...tumpuk.entries()].filter(([, v]) => v.length).sort((a, b) => b[1].length - a[1].length);
    const [g, v] = isi.find(([x]) => x !== terakhir) || isi[0];
    out.push(v.shift());
    terakhir = g;
  }
  return out;
};

/* Terapkan hasil satu materi. hasil: [{ k, benar, at }] (urut waktu). Kembali patch untuk study_sets, atau null kalau tidak ada
   yang berubah. Hasil yang terkirim dua kali diabaikan (at tidak lebih baru dari catatannya). */
export const terapkan = (set, hasil, sisa) => {
  const bahan = new Map(bahanDari(set).map(b => [b.k, b]));
  const p = set.progress && typeof set.progress === 'object' ? set.progress : {};
  const kartu = daftar(set.flashcards).slice();
  // Catatan soal yang sudah tidak ada (dibuat ulang) ikut dibuang di sini.
  const ulang = Object.fromEntries(Object.entries(p.ulang || {}).filter(([k]) => bahan.has(k)));
  let n = 0, kartuBerubah = false, progresBerubah = false;
  for (const h of [...hasil].sort((a, b) => a.at - b.at)) {
    const b = bahan.get(h.k);
    if (!b) continue;
    const menit = Math.floor(h.at / MENIT);
    if (b.jenis === 'kartu' ? h.at <= b.terakhir : b.cap !== undefined ? h.at <= b.cap : ulang[h.k] && menit <= ulang[h.k][2]) continue;
    const st = jadwalBerikut(b.kotak, h.benar, sisa, h.at);
    Object.assign(b, st, { pernah: true, cap: h.at });
    n++;
    if (b.jenis === 'kartu') {
      kartu[b.i] = { ...kartu[b.i], box: st.kotak, due: new Date(st.tempo).toISOString(), last: h.at };
      kartuBerubah = true;
      continue;
    }
    ulang[h.k] = [st.kotak, Math.floor(st.tempo / MENIT), menit];
    progresBerubah = true;
  }
  if (!n) return null;
  const patch = { diterapkan: n };
  if (kartuBerubah) patch.flashcards = kartu;
  // quiz_wrong dan tf_wrong milik tab Kuis: di muraja'ah jawabannya langsung tampil, jadi tidak ada jawaban yang salah.
  if (progresBerubah) patch.progress = { ...p, ulang };
  return patch;
};
