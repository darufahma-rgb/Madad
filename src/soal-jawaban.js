// Memecah jawaban soal ujian supaya halaman soal bisa menampilkannya ringkas.
import { parseSoalLines, ORDINAL } from './soal-format.js';

const KEPALA = /^(Terjemah|Kata kunci|Cara hafal|Catatan)\s*:\s*/i;
const NAMA = { terjemah: 'terjemah', 'kata kunci': 'kunci', 'cara hafal': 'hafal', catatan: 'catatan' };

// "Terjemah: … Kata kunci: … Cara hafal: … Catatan: … Rujukan: …" jadi bagian-bagiannya.
// Teks yang susunannya lain (draf lama) menghasilkan null, supaya tetap ditampilkan apa adanya.
export function pecahPenjelasan(teks) {
  if (!teks || typeof teks !== 'string') return null;
  const isi = { terjemah: [], kunci: [], hafal: [], catatan: [] };
  let kini = null;
  for (const baris of teks.replace(/\r/g, '').replace(/\*\*/g, '').split('\n')) {
    const m = baris.trim().match(KEPALA);
    if (m) { kini = NAMA[m[1].toLowerCase()]; isi[kini].push(baris.trim().slice(m[0].length)); continue; }
    if (!kini) { if (baris.trim()) return null; continue; }
    isi[kini].push(baris);
  }
  const satu = (k) => isi[k].join('\n').trim();
  if (!satu('terjemah')) return null;

  const kunci = []; const sisaKunci = [];
  for (const b of isi.kunci) {
    const l = b.replace(/^\s*[-•*]\s*/, '').trim();
    if (!l) continue;
    const m = l.match(/^(.+?)\s*(?:—|–|=|:)\s+(.+)$/);
    if (m && /[؀-ۿ]/.test(m[1])) kunci.push({ ar: m[1], arti: m[2] });
    else sisaKunci.push(l);
  }
  const [catatan, ...rujukan] = satu('catatan').split(/\s*Rujukan:\s*/);
  return {
    terjemah: satu('terjemah'),
    kunci,
    hafal: satu('hafal'),
    catatan: [sisaKunci.join('\n'), catatan].filter(Boolean).join('\n').trim(),
    rujukan: rujukan.join(' ').trim(),
  };
}

// Baris jawaban. Urutan bagian (أولًا …) selalu satu gaya, dan butir pendek yang berurutan (soal benar/salah, pilihan ganda) digabung jadi satu deret.
export function barisJawaban(teks, batas = 26) {
  const out = [];
  for (const l of parseSoalLines(teks)) {
    const ord = l.type === 'heading' ? l.text.match(ORDINAL) : null;
    if (ord) { out.push({ ...l, type: 'urut', marker: ord[1], text: l.text.slice(ord[0].length) }); continue; }
    if (l.type === 'item' && ORDINAL.test(`${l.marker} `)) { out.push({ ...l, type: 'urut' }); continue; }
    const pendek = l.type === 'item' && !l.marks.length && /^[0-9٠-٩]/.test(l.marker)
      && l.text.replace(/[ً-ْ]/g, '').length <= batas;
    const akhir = out[out.length - 1];
    if (!pendek) out.push(l);
    else if (akhir?.type === 'deret') akhir.butir.push(l);
    else out.push({ type: 'deret', butir: [l] });
  }
  return out;
}

/* Status jawaban satu nomor dari balasan server (api/_lib/jawaban-soal.js):
   'muat' | 'gagal' | 'ada' | 'terkunci' (jawabannya ada, pembacanya belum member) | 'kosong'. */
export const statusJawaban = (kunci, id, i) => {
  if (!kunci) return 'muat';
  if (kunci.gagal) return 'gagal';
  if (!kunci.ada?.[id]?.[i]) return 'kosong';
  return kunci.member ? 'ada' : 'terkunci';
};
export const isiJawaban = (kunci, id, i) => ({ jawaban: kunci?.data?.[id]?.jawaban?.[i] || '', penjelasan: kunci?.data?.[id]?.penjelasan?.[i] || '' });
