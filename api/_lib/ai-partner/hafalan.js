/* Soal berbahasa Arab seperti di lembar ujian dan jawaban Arabnya yang lengkap tapi mudah dihafal: susunannya mengikuti perintah soal seperti jawaban tahriri Al-Azhar, dipecah per
   kalimat berharakat dan per bagian (bag), plus artinya.
   - Soal tahriri baru membawanya sendiri (essays[].hafalan, dibuat bersama soalnya).
   - Kartu, kuis, dan soal tahriri lama: aksi 'ulang-arab' membuatnya dari jawaban yang sudah ada DAN materinya, lalu disimpan
     di progress.jawaban_arab = { kunci: [[ar, id, bag?], …] } dan progress.soal_arab = { kunci: soal Arab } untuk kartu dan kuis
     yang pertanyaannya masih Indonesia (progress.ulang_arab = versi pendek 30 Des 2026, hanya dibaca). Memakai token; aksi 'ulang' sendiri tetap gratis. */
import { bahanDari, jawabanKuis } from '../../../src/ulang-mesin.js';
import { arabSiap, kebanyakanArab, MAKS_ARAB, perluArab as perlu, soalArab } from '../../../src/hafalan-arab.js';
import { joinSegments, normalizeText, scoreSegments, spreadSample } from './chunks.js';
import { contohLembarNote, HAFALAN_PROMPT } from './prompts.js';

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

// Soal ujian dari AI: seluruhnya Arab, dan ayat/hadits yang dikutip harus ada di sumbernya. '' kalau tidak layak.
export const bersihSoal = (raw, sumber) => {
  const s = typeof raw === 'string' ? rapi(raw) : '';
  return s.length >= 6 && s.length <= 600 && !/[A-Za-z]/.test(s) && kebanyakanArab(s) && kutipanSah(s, normalizeText(sumber)) ? s : '';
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

const uraian = ({ jenis, isi }) => {
  if (jenis === 'tahriri') return { soal: isi.soal_ar, jawaban: [...isi.poin, isi.jawaban_model].filter(Boolean).join('\n') };
  if (jenis === 'kartu') return { soal: isi.q, jawaban: isi.a };
  if (jenis === 'kuis') { const { jawaban, lain } = jawabanKuis(isi); return { soal: isi.question, jawaban: [jawaban, ...lain, isi.explanation].filter(Boolean).join('\n') }; }
  return null;
};
const poin = (b) => ({ ...b.isi, jenis: b.jenis });
export const perluArab = (b) => perlu(poin(b));

/* Jawaban: data = { kunci: baris jawaban }, soal = { kunci: soal Arab }. lembarAsli(judul, isi) = lembar imtihan asli yang
   maddahnya cocok (Bank Soal), hanya untuk ditiru bentuk soalnya. */
export async function handleUlangArab(ctx, body, res, { getOwnedSet, updateSet, takeQuota, quotaExceeded, resolveModels, callAIJson, chargeOnSuccess, lembarAsli = async () => [] }) {
  const KOLOM = 'id,title,content,flashcards,quiz,quiz_best_score,glossary,essays,essay_attempts,progress';
  const set = await getOwnedSet(ctx.code, body.set_id, KOLOM);
  if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  const bahan = new Map(bahanDari(set).map(b => [b.k, b]));
  const minta = [...new Set((Array.isArray(body.k) ? body.k : []).filter(k => typeof k === 'string'))].map(k => bahan.get(k)).filter(Boolean);
  // Yang sudah pernah dibuat (mis. dari HP lain) dikembalikan tanpa memanggil AI.
  const data = Object.fromEntries(minta.filter(b => b.isi.arab?.length).map(b => [b.k, b.isi.arab]));
  const soal = Object.fromEntries(minta.filter(b => b.isi.soal_arab).map(b => [b.k, b.isi.soal_arab]));
  const kerja = minta.filter(perluArab).slice(0, MAKS_ARAB);
  if (!kerja.length) return res.status(200).json({ ok: true, data, soal });

  const over = await takeQuota(ctx, 'generate');
  if (over) return quotaExceeded(res, 'generate', over, ctx);
  const model = (await resolveModels()).default;

  const baru = await chargeOnSuccess(async () => {
    const tugas = kerja.map((b, i) => { const u = uraian(b), p = poin(b); return { no: i + 1, jenis: b.jenis === 'tahriri' ? 'tahriri' : 'singkat', tulis: [...(soalArab(p) ? [] : ['soal_ar']), ...(arabSiap(p) ? [] : ['hafalan'])], soal: String(u.soal).slice(0, 600), jawaban: String(u.jawaban).slice(0, 2500) }; });
    const contoh = tugas.some(x => x.tulis.includes('soal_ar')) ? contohLembarNote(await lembarAsli(set.title, set.content)) : '';
    const raw = await callAIJson({ system: HAFALAN_PROMPT + contoh, messages: [{ role: 'user', content: JSON.stringify({ materi: materiUntuk(set.content, tugas), soal: tugas }) }], maxTokens: 14000, temperature: 0.2, model, thinking: 2048, minItems: Math.ceil(kerja.length / 2) });
    const hasil = {}, soalBaru = {};
    for (const x of Array.isArray(raw) ? raw : []) {
      const b = kerja[Number(x?.no) - 1], tg = tugas[Number(x?.no) - 1];
      if (!b) continue;
      const sumber = `${tg.soal}\n${tg.jawaban}\n${set.content || ''}`;
      const baris = tg.tulis.includes('hafalan') ? bersihHafalan(x.hafalan, sumber) : [], ar = tg.tulis.includes('soal_ar') ? bersihSoal(x.soal_ar, sumber) : '';
      if (baris.length) hasil[b.k] = baris;
      if (ar) soalBaru[b.k] = ar;
    }
    if (!Object.keys(hasil).length && !Object.keys(soalBaru).length) throw new Error('AI gagal membuat jawaban Arab yang valid');
    // Dibaca ulang sebelum disimpan: pengguna bisa saja menandai hafalan selama AI bekerja.
    const kini = (await getOwnedSet(ctx.code, set.id, 'id,progress'))?.progress || {};
    const simpan = { ...(kini.jawaban_arab || {}), ...Object.fromEntries(Object.entries(hasil).map(([k, v]) => [k, v.map(x => (x.bag ? [x.ar, x.id, x.bag] : [x.ar, x.id]))])) };
    const hidup = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => bahan.has(k)).slice(-MAKS_SIMPAN));
    await updateSet(ctx.code, set.id, { progress: { ...kini, jawaban_arab: hidup(simpan), soal_arab: hidup({ ...(kini.soal_arab || {}), ...soalBaru }) } });
    return { hasil, soalBaru };
  });
  return res.status(200).json({ ok: true, data: { ...data, ...baru.hasil }, soal: { ...soal, ...baru.soalBaru } });
}
