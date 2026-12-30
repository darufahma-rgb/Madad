/* Jawaban Arab yang siap ditulis di lembar ujian: [{ ar, id }] per kalimat (murni, tanpa AI). Dipakai Muraja'ah dan Latihan
   Tahriri; tesnya scripts/hafalan-arab.test.mjs. Sumbernya berurutan:
   1. arab / hafalan: kalimat pendek yang memang disusun untuk dihafal (api/_lib/ai-partner/hafalan.js);
   2. jawaban_model soal tahriri lama: pasangan kutipan "> Arab" dan "↳ terjemah" yang sudah tersimpan. */

const HURUF_ARAB = /[ء-ي]/g;
const HURUF_LATIN = /[A-Za-z]/g;
export const kebanyakanArab = (s) => { const x = String(s || ''), a = (x.match(HURUF_ARAB) || []).length; return a >= 2 && a > (x.match(HURUF_LATIN) || []).length; };

const polos = (s) => s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();

export const pasanganModel = (md) => {
  const out = [];
  let dekat = false;                                         // baris sebelumnya juga kutipan: masih satu kutipan
  for (const baris of String(md || '').replace(/\\n/g, '\n').split('\n')) {
    const kutip = baris.match(/^\s*>\s?(.*)$/), arti = baris.match(/^\s*(?:>\s*)?↳\s*(.*)$/), akhir = out.at(-1);
    if (arti) { if (akhir && !akhir.id) akhir.id = polos(arti[1]); dekat = false; continue; }
    const isi = kutip ? polos(kutip[1]) : '';
    if (!isi || !kebanyakanArab(isi)) { dekat = false; continue; }
    if (dekat && !akhir.id) akhir.ar += ' ' + isi; else out.push({ ar: isi, id: '' });
    dekat = true;
  }
  return out;
};

/* { baris, mudah }: mudah = kalimatnya memang disusun ringkas untuk dihafal (bukan kutipan kitab apa adanya). */
export const jawabanArab = (p) => {
  const siap = [p?.arab, p?.hafalan].find(x => Array.isArray(x) && x.length);
  return siap ? { baris: siap, mudah: true } : { baris: pasanganModel(p?.jawaban_model), mudah: false };
};
