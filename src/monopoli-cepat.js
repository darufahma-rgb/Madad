/* Soal cepat untuk membangun di Talqeeh Boardgame: benar/salah atau lengkapi kalimat, dibaca dan dijawab dalam beberapa detik. Murni
   tanpa layar. Nomor soalnya tetap nomor soal materinya, jadi pengulangan soal yang salah dan bab yang dipelajari ikut berjalan.
   Bahannya, berurutan: `quick` ("… [[jawaban|pengecoh|pengecoh]] …") dari paket bawaan (arena-cepat.js) atau dari AI, soal benar/salah
   dari AI, lalu soal pilihan ganda biasa untuk materi yang tersimpan sebelum ada `quick`. */
const LUBANG = /\[\[([^[\]]+)\]\]/;
export const bacaCepat = (s) => {
  const m = String(s || '').match(LUBANG); if (!m) return null;
  const isi = m[1].split('|').map(x => x.trim()).filter(Boolean); if (isi.length < 2 || new Set(isi).size !== isi.length) return null;
  return { depan: s.slice(0, m.index), belakang: s.slice(m.index + m[0].length), isi };
};
// "الكلية (menyebut keseluruhan)" → artinya di depan, Arabnya kecil di bawahnya.
const pisah = (o) => { const m = String(o).match(/^(.*?)\s*\(([^)]+)\)\s*$/); return m && m[1] ? { teks: m[2], kecil: m[1] } : { teks: String(o), kecil: '' }; };
const kocok = (x, acak) => { const a = [...x]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* `tingkat` 1: benar/salah. 2: lengkapi dengan dua pilihan. 3: lengkapi dengan tiga pilihan.
   Hasil: { cepat: 'bs' | 'lengkapi', tanya, arab, depan, belakang, isi, kunci, options: [{ teks, kecil }], answer, explanation, hint }.
   `isi`: yang ditulis di lubangnya pada soal benar/salah. `kunci`: isi yang benar, null untuk pernyataan utuh dari AI. */
export const soalCepat = (q, tingkat = 1, acak = Math.random) => {
  const x = bacaCepat(q.quick), dasar = { tanya: '', arab: '', explanation: q.explanation || '', hint: q.hint || '' };
  if (!x && q.type === 'tf') { const arti = q.questionTranslation || ''; return { ...dasar, cepat: 'bs', arab: arti ? q.question : '', depan: arti || q.question, belakang: '', isi: null, kunci: null, options: [], answer: q.answer }; }
  const pilihan = x ? x.isi.map(teks => ({ teks, kecil: '' })) : q.options.map(pisah), benar = x ? 0 : q.answer, kunci = pilihan[benar];
  const bentuk = { ...dasar, depan: x ? x.depan : '', belakang: x ? x.belakang : '', kunci, ...(!x && { tanya: q.questionTranslation || q.question, arab: q.questionTranslation ? q.question : '' }) };
  const pengecoh = kocok(pilihan.filter((_, i) => i !== benar), acak);
  if (tingkat <= 1) { const betul = acak() < 0.5; return { ...bentuk, cepat: 'bs', isi: betul ? kunci : pengecoh[0], options: [], answer: betul ? 0 : 1 }; }
  const options = kocok([kunci, ...pengecoh.slice(0, tingkat === 2 ? 1 : 2)], acak);
  return { ...bentuk, cepat: 'lengkapi', isi: null, options, answer: options.indexOf(kunci) };
};
