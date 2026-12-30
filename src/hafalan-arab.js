/* Jawaban Arab yang siap ditulis di lembar ujian: [{ ar, id }] per kalimat (murni, tanpa AI). Dipakai Muraja'ah dan Latihan
   Tahriri; tesnya scripts/hafalan-arab.test.mjs. Sumbernya berurutan:
   1. arab / hafalan: jawaban lengkap per kalimat yang memang disusun untuk dihafal (api/_lib/ai-partner/hafalan.js);
   2. arab_lama: versi pendeknya, dari sebelum jawabannya dibuat lengkap;
   3. jawaban_model soal tahriri lama: pasangan kutipan "> Arab" dan "↳ terjemah" yang sudah tersimpan. */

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

export const MAKS_ARAB = 6;          // soal per permintaan 'ulang-arab': jawabannya panjang, jadi tidak sekaligus banyak

const isi = (x) => Array.isArray(x) && x.length > 0;
// Sudah punya jawaban Arab yang lengkap. Soal yang hafalannya masih versi pendek (tanpa rujukan) boleh dibuatkan lagi.
export const arabSiap = (p) => isi(p?.arab) || (isi(p?.hafalan) && p.rujukan != null);

/* Soalnya dalam bahasa Arab, seperti di lembar ujian, atau '' kalau yang ada baru bahasa Indonesia (kuis dan flashcard).
   soal_arab: versi lembar ujian dari pertanyaan Indonesia itu (aksi 'ulang-arab'). */
export const soalArab = (p) => {
  if (p?.jenis === 'tahriri') return p.soal_ar || '';
  const s = p?.soal_arab || { bs: p?.statement, kartu: p?.q, kuis: p?.question, mufradat: p?.ar }[p?.jenis];
  return kebanyakanArab(s) ? s : '';
};
// Bentuknya memang soal ujian (bukan mufradat atau kartu hafalan biasa).
export const soalImtihan = (p) => !!soalArab(p) && (['tahriri', 'bs', 'kuis'].includes(p.jenis) || !!p.soal_arab);
// Masih ada yang perlu dibuatkan: soal Arabnya, atau jawaban Arab yang lengkap. Mufradat dan pernyataan sudah Arab.
export const perluArab = (p) => ['kartu', 'kuis', 'tahriri'].includes(p?.jenis)
  && (!soalArab(p) || (!arabSiap(p) && !(p.jenis === 'kartu' && kebanyakanArab(p.a))));

/* { baris, lengkap }: baris = [{ ar, id, bag? }]. */
export const jawabanArab = (p) => ({ baris: [p?.arab, p?.hafalan, p?.arab_lama].find(isi) || pasanganModel(p?.jawaban_model), lengkap: arabSiap(p) });

/* Baris dikelompokkan per bagian (التعريف، الدليل، …): [{ bag, baris }]. Tanpa bag = satu kelompok tanpa judul. */
export const perBagian = (baris) => baris.reduce((out, x) => { if (x.bag || !out.length) out.push({ bag: x.bag || '', baris: [] }); out.at(-1).baris.push(x); return out; }, []);
