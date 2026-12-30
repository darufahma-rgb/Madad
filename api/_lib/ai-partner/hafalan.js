/* Jawaban Arab yang mudah dihafal: beberapa kalimat pendek berharakat yang bisa langsung ditulis di lembar ujian, plus artinya.
   - Soal tahriri baru membawanya sendiri (essays[].hafalan, dibuat bersama soalnya).
   - Kartu, kuis, dan soal tahriri lama: aksi 'ulang-arab' membuatnya dari jawaban yang SUDAH ada, lalu disimpan di
     progress.ulang_arab = { kunci: [[ar, id], …] }. Memakai token; aksi 'ulang' sendiri tetap gratis. */
import { bahanDari, jawabanKuis } from '../../../src/ulang-mesin.js';
import { kebanyakanArab } from '../../../src/hafalan-arab.js';
import { normalizeText } from './chunks.js';
import { HAFALAN_PROMPT } from './prompts.js';

export const MAKS_ARAB = 10;        // soal per permintaan
const MAKS_SIMPAN = 160;            // soal per materi

/* Ayat dan hadits tidak boleh dari ingatan AI: teks di dalam ﴿ ﴾, { }, dan « » harus ada di sumbernya, dan kalimat yang
   mengaku firman/sabda wajib memakai tanda kutip itu. Yang tidak lolos dibuang satu kalimat. */
const KUTIPAN = /[﴿{«]([^﴾}»]*)[﴾}»]/g;
const MENGUTIP = /(قال|قول|يقول)\s*(ه)?\s*(تعالي|عز وجل|سبحانه|الله|رسول الله|النبي|صلي الله)/;
export const kutipanSah = (ar, sumber) => {
  const kutipan = [...String(ar).matchAll(KUTIPAN)].map(m => normalizeText(m[1])).filter(Boolean);
  if (!kutipan.length) return !MENGUTIP.test(normalizeText(ar));
  return kutipan.every(k => ` ${sumber} `.includes(` ${k} `));
};

export const bersihHafalan = (raw, sumber) => {
  const s = normalizeText(sumber);
  return (Array.isArray(raw) ? raw : [])
    .map(x => ({ ar: String(x?.ar || '').replace(/^\s*[\d٠-٩]+\s*[-.)]\s*/, '').replace(/\s+/g, ' ').trim(), id: String(x?.id || '').replace(/\s+/g, ' ').trim().slice(0, 300) }))
    .filter(x => x.ar.length <= 400 && !/[A-Za-z]/.test(x.ar) && kebanyakanArab(x.ar) && kutipanSah(x.ar, s))
    .slice(0, 8);
};

/* Bahan yang jawabannya belum berbahasa Arab. Mufradat dan pernyataan sudah Arab, jadi tidak perlu. */
const uraian = ({ jenis, isi }) => {
  if (jenis === 'tahriri') return { soal: isi.soal_ar, jawaban: [...isi.poin, isi.jawaban_model].filter(Boolean).join('\n') };
  if (jenis === 'kartu') return { soal: isi.q, jawaban: isi.a };
  if (jenis === 'kuis') { const { jawaban, lain } = jawabanKuis(isi); return { soal: isi.question, jawaban: [jawaban, ...lain, isi.explanation].filter(Boolean).join('\n') }; }
  return null;
};
export const perluArab = (b) => !b.isi.arab?.length && !b.isi.hafalan?.length && !!uraian(b) && !(b.jenis === 'kartu' && kebanyakanArab(b.isi.a));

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
    const tugas = kerja.map((b, i) => { const u = uraian(b); return { no: i + 1, soal: String(u.soal).slice(0, 600), jawaban: String(u.jawaban).slice(0, 2500) }; });
    const raw = await callAIJson({ system: HAFALAN_PROMPT, messages: [{ role: 'user', content: JSON.stringify(tugas) }], maxTokens: 8000, temperature: 0.2, model, thinking: 1024, minItems: Math.ceil(kerja.length / 2) });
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
    const simpan = { ...(kini.ulang_arab || {}), ...Object.fromEntries(Object.entries(hasil).map(([k, v]) => [k, v.map(x => [x.ar, x.id])])) };
    const hidup = Object.entries(simpan).filter(([k]) => bahan.has(k)).slice(-MAKS_SIMPAN);
    await updateSet(ctx.code, set.id, { progress: { ...kini, ulang_arab: Object.fromEntries(hidup) } });
    return hasil;
  });
  return res.status(200).json({ ok: true, data: { ...data, ...baru } });
}
