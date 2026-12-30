/* Jawaban Arab lengkap yang mudah dihafal: susunannya mengikuti perintah soal seperti jawaban tahriri Al-Azhar, dipecah per
   kalimat berharakat dan per bagian (bag), plus artinya.
   - Soal tahriri baru membawanya sendiri (essays[].hafalan, dibuat bersama soalnya).
   - Kartu, kuis, dan soal tahriri lama: aksi 'ulang-arab' membuatnya dari jawaban yang sudah ada DAN materinya, lalu disimpan
     di progress.jawaban_arab = { kunci: [[ar, id, bag?], …] } (progress.ulang_arab = versi pendek 30 Des 2026, hanya dibaca). Memakai token; aksi 'ulang' sendiri tetap gratis. */
import { bahanDari, jawabanKuis } from '../../../src/ulang-mesin.js';
import { arabSiap, kebanyakanArab, MAKS_ARAB } from '../../../src/hafalan-arab.js';
import { joinSegments, normalizeText, scoreSegments, spreadSample } from './chunks.js';
import { HAFALAN_PROMPT } from './prompts.js';

export { MAKS_ARAB };
const MAKS_SIMPAN = 100;            // soal per materi
const MAKS_MATERI = 24000;          // karakter materi per permintaan

/* Ayat dan hadits tidak boleh dari ingatan AI: teks di dalam ﴿ ﴾, { }, dan « » harus ada di sumbernya, dan kalimat yang
   mengaku firman/sabda wajib memakai tanda kutip itu. Yang tidak lolos dibuang satu kalimat. */
const KUTIPAN = /[﴿{«]([^﴾}»]*)[﴾}»]/g;
const MENGUTIP = /(قال|قول|يقول)\s*(ه)?\s*(تعالي|عز وجل|سبحانه|الله|رسول الله|النبي|صلي الله)/;
export const kutipanSah = (ar, sumber) => {
  const kutipan = [...String(ar).matchAll(KUTIPAN)].map(m => normalizeText(m[1])).filter(Boolean);
  if (!kutipan.length) return !MENGUTIP.test(normalizeText(ar));
  return kutipan.every(k => ` ${sumber} `.includes(` ${k} `));
};

const MAKS_BARIS = 18;
const rapi = (x) => String(x || '').replace(/^\s*[\d٠-٩]+\s*[-.)]\s*/, '').replace(/\s+/g, ' ').trim();
const judul = (x) => { const b = rapi(x).replace(/\s*[:：]\s*$/, ''); return b.length <= 60 && !/[A-Za-z]/.test(b) && kebanyakanArab(b) ? b : ''; };
/* [{ ar, id, bag? }]. bag hanya ditulis di kalimat pertama bagiannya, juga kalau kalimat pertama yang asli terbuang. */
export const bersihHafalan = (raw, sumber) => {
  const s = normalizeText(sumber);
  let bag = '', tampil = '';
  return (Array.isArray(raw) ? raw : [])
    .map(x => { bag = judul(x?.bag) || bag; return { ar: rapi(x?.ar), id: String(x?.id || '').replace(/\s+/g, ' ').trim().slice(0, 400), bag }; })
    .filter(x => x.ar.length <= 600 && !/[A-Za-z]/.test(x.ar) && kebanyakanArab(x.ar) && kutipanSah(x.ar, s))
    .slice(0, MAKS_BARIS)
    .map(({ ar, id, bag: b }) => { const baru = b && b !== tampil; tampil = b; return baru ? { ar, id, bag: b } : { ar, id }; });
};

/* Jawaban model (dipakai simulasi dan penilai tahriri) = jawaban lengkap yang sama, dalam markdown "> Arab" + "↳ arti". */
export const modelDariHafalan = (baris) => baris.map(x => `${x.bag ? `**${x.bag}**\n\n` : ''}> ${x.ar}${x.id ? `\n↳ ${x.id}` : ''}`).join('\n\n');

/* Potongan materi untuk soal-soal yang dikerjakan: tiap soal bergiliran mengambil potongan yang paling cocok dengannya. */
export const materiUntuk = (content, tugas, batas = MAKS_MATERI) => {
  const teks = String(content || '');
  if (teks.length <= batas) return teks;
  const pilih = new Set();
  let segs = [], pakai = 0;
  const urut = tugas.map(t => {
    const r = scoreSegments(teks, `${t.soal}\n${t.jawaban}`, 2400);
    segs = r.segs;
    return r.scores.map((skor, i) => ({ i, skor })).filter(x => x.skor > 0).sort((a, b) => b.skor - a.skor);
  });
  for (let n = 0; n < 4; n++) for (const u of urut) {
    const x = u[n];
    if (!x || pilih.has(x.i) || pakai + segs[x.i].length > batas) continue;
    pilih.add(x.i); pakai += segs[x.i].length;
  }
  return pilih.size ? joinSegments(segs, [...pilih].sort((a, b) => a - b)) : spreadSample(teks, batas);
};

/* Bahan yang belum punya jawaban Arab lengkap. Mufradat dan pernyataan sudah Arab, jadi tidak perlu. */
const uraian = ({ jenis, isi }) => {
  if (jenis === 'tahriri') return { soal: isi.soal_ar, jawaban: [...isi.poin, isi.jawaban_model].filter(Boolean).join('\n') };
  if (jenis === 'kartu') return { soal: isi.q, jawaban: isi.a };
  if (jenis === 'kuis') { const { jawaban, lain } = jawabanKuis(isi); return { soal: isi.question, jawaban: [jawaban, ...lain, isi.explanation].filter(Boolean).join('\n') }; }
  return null;
};
export const perluArab = (b) => !arabSiap(b.isi) && !!uraian(b) && !(b.jenis === 'kartu' && kebanyakanArab(b.isi.a));

export async function handleUlangArab(ctx, body, res, { getOwnedSet, updateSet, takeQuota, quotaExceeded, resolveModels, callAIJson, chargeOnSuccess }) {
  const KOLOM = 'id,content,flashcards,quiz,quiz_best_score,glossary,essays,essay_attempts,progress';
  const set = await getOwnedSet(ctx.code, body.set_id, KOLOM);
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const bahan = new Map(bahanDari(set).map(b => [b.k, b]));
  const minta = [...new Set((Array.isArray(body.k) ? body.k : []).filter(k => typeof k === 'string'))].map(k => bahan.get(k)).filter(Boolean);
  // Yang sudah pernah dibuat (mis. dari HP lain) dikembalikan tanpa memanggil AI.
  const data = Object.fromEntries(minta.filter(b => b.isi.arab?.length).map(b => [b.k, b.isi.arab]));
  const kerja = minta.filter(perluArab).slice(0, MAKS_ARAB);
  if (!kerja.length) return res.status(200).json({ ok: true, data });

  const over = await takeQuota(ctx, 'generate');
  if (over) return quotaExceeded(res, 'generate', over, ctx);
  const model = (await resolveModels()).default;

  const baru = await chargeOnSuccess(async () => {
    const tugas = kerja.map((b, i) => { const u = uraian(b); return { no: i + 1, jenis: b.jenis === 'tahriri' ? 'tahriri' : 'singkat', soal: String(u.soal).slice(0, 600), jawaban: String(u.jawaban).slice(0, 2500) }; });
    const raw = await callAIJson({ system: HAFALAN_PROMPT, messages: [{ role: 'user', content: JSON.stringify({ materi: materiUntuk(set.content, tugas), soal: tugas }) }], maxTokens: 14000, temperature: 0.2, model, thinking: 2048, minItems: Math.ceil(kerja.length / 2) });
    const hasil = {};
    for (const x of Array.isArray(raw) ? raw : []) {
      const b = kerja[Number(x?.no) - 1];
      if (!b) continue;
      const baris = bersihHafalan(x.hafalan, `${tugas[Number(x.no) - 1].soal}\n${tugas[Number(x.no) - 1].jawaban}\n${set.content || ''}`);
      if (baris.length) hasil[b.k] = baris;
    }
    if (!Object.keys(hasil).length) throw new Error('AI gagal membuat jawaban Arab yang valid');
    // Dibaca ulang sebelum disimpan: pengguna bisa saja menandai hafalan selama AI bekerja.
    const kini = (await getOwnedSet(ctx.code, set.id, 'id,progress'))?.progress || {};
    const simpan = { ...(kini.jawaban_arab || {}), ...Object.fromEntries(Object.entries(hasil).map(([k, v]) => [k, v.map(x => (x.bag ? [x.ar, x.id, x.bag] : [x.ar, x.id]))])) };
    const hidup = Object.entries(simpan).filter(([k]) => bahan.has(k)).slice(-MAKS_SIMPAN);
    await updateSet(ctx.code, set.id, { progress: { ...kini, jawaban_arab: Object.fromEntries(hidup) } });
    return hasil;
  });
  return res.status(200).json({ ok: true, data: { ...data, ...baru } });
}
