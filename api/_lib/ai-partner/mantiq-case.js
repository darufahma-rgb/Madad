/* Talqeeh — Lab Mantiq, "Kasusmu": pengguna menulis qiyas atau qadhiyyah sendiri (Arab atau Indonesia),
   AI menyusunnya ke bentuk baku. Kesimpulan logisnya (syakl, syarat intaj, natijah) TIDAK diambil dari AI:
   browser memeriksanya ulang dengan src/mantiq-engine.js, jadi AI hanya menerjemahkan bentuk dan menjelaskan.
   Khusus pelanggan AI Partner; tokennya dipotong seperti aksi AI lain (COST_KIND 'mantiq-case' → 'grade'). */
import { JSON_TEXT, STUDY_LANGUAGE } from './prompts.js';
import { callAIJson } from '../ai.js';
import { resolveModels, TASK_THINKING } from '../models.js';

const SYSTEM = `Kamu asisten ilmu mantiq untuk mahasiswa Al-Azhar. Pengguna menulis satu kasus: qiyas iqtirani, qiyas istitsna'i, atau satu qadhiyyah. Bisa dalam bahasa Arab atau Indonesia, bisa tidak rapi.
Tugasmu HANYA menyusun kasus itu ke bentuk baku mantiq (mengikuti kitab mantiq yang umum diajarkan di Al-Azhar, seperti Sullam al-Munawraq dan syarahnya) dan menjelaskannya. Jangan memutuskan sah tidaknya qiyas dengan menebak; tetap isi bidangnya, karena akan diperiksa ulang oleh mesin.

Balas HANYA JSON dengan bentuk:
{
  "tipe": "iqtirani" | "istitsnai" | "qadhiyyah" | "bukan",
  "premis": [ { "ar": "kalimat Arab baku", "id": "terjemah Indonesia", "q": "A|E|I|O", "s": "maudhu'", "p": "mahmul" } ],
  "istitsnai": { "jenis": "muttashilah|haqiqiyyah|jam|khulw", "kubra_ar": "...", "kubra_id": "...", "a_ar": "muqaddam dalam bentuk tetap", "a_id": "...", "b_ar": "tali dalam bentuk tetap", "b_id": "...", "a_neg_ar": "muqaddam dalam bentuk tiada", "a_neg_id": "...", "b_neg_ar": "tali dalam bentuk tiada", "b_neg_id": "...", "sisi": "a|b", "wadh": true|false },
  "penjelasan": "penjelasan singkat bahasa Indonesia, 2-5 kalimat, untuk mahasiswa",
  "catatan": "peringatan kalau ada (kalimat ambigu, muhmalah dianggap juz'iyyah, qadhiyyah syakhshiyyah, dst.) atau string kosong"
}

Aturan:
- A = موجبة كلية (كل ...)، E = سالبة كلية (لا شيء من ...)، I = موجبة جزئية (بعض ...)، O = سالبة جزئية (بعض ... ليس ...).
- "s" dan "p" ditulis dalam bahasa Arab, TANPA harakat dan TANPA "ال", satu atau dua kata. Had yang diulang di dua muqaddimah (had awsath) HARUS ditulis persis sama di keduanya. Kalau pengguna menulis dalam bahasa Indonesia, terjemahkan had-nya ke istilah Arab yang lazim.
- Qadhiyyah muhmalah dianggap juz'iyyah; qadhiyyah syakhshiyyah (tentang satu orang, misalnya زيد) dianggap kulliyyah, dan sebutkan di "catatan".
- tipe "iqtirani": "premis" berisi tepat 2 qadhiyyah sesuai urutan pengguna (sughra lalu kubra kalau bisa dikenali). "istitsnai" diisi null.
- tipe "istitsnai": "premis" berisi []. Isi objek "istitsnai". "sisi" dan "wadh" menyatakan apa yang dilakukan sughra («لكن ...»): menetapkan (wadh true) atau meniadakan (wadh false) muqaddam (a) atau tali (b). Bentuk "a_ar"/"b_ar" kalimat tetap, "a_neg_ar"/"b_neg_ar" kalimat tiada.
- tipe "qadhiyyah": "premis" berisi tepat 1 qadhiyyah. "istitsnai" null.
- tipe "bukan": kalau tulisan pengguna bukan kasus mantiq; "premis" [] dan jelaskan di "penjelasan".
- Jangan menulis natijah di "penjelasan" kalau ragu; mesin yang menghitungnya.

Untuk "penjelasan" dan "catatan":
${STUDY_LANGUAGE}
${JSON_TEXT}`;

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const HARAKAT = /[ً-ْٰـ]/g;
const had = (v) => str(v, 40).replace(HARAKAT, '').replace(/^ال/, '').replace(/\s+/g, ' ');

export const cleanMantiqCase = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const tipe = ['iqtirani', 'istitsnai', 'qadhiyyah', 'bukan'].includes(raw.tipe) ? raw.tipe : 'bukan';
  const premis = (Array.isArray(raw.premis) ? raw.premis : []).slice(0, 2).map(p => ({
    ar: str(p?.ar, 300), id: str(p?.id, 300), q: ['A', 'E', 'I', 'O'].includes(p?.q) ? p.q : null, s: had(p?.s), p: had(p?.p),
  })).filter(p => p.q && p.s && p.p);
  const x = raw.istitsnai && typeof raw.istitsnai === 'object' ? raw.istitsnai : null;
  const istitsnai = x && ['muttashilah', 'haqiqiyyah', 'jam', 'khulw'].includes(x.jenis) && ['a', 'b'].includes(x.sisi) && typeof x.wadh === 'boolean'
    ? Object.fromEntries([['jenis', x.jenis], ['sisi', x.sisi], ['wadh', x.wadh],
      ...['kubra_ar', 'kubra_id', 'a_ar', 'a_id', 'b_ar', 'b_id', 'a_neg_ar', 'a_neg_id', 'b_neg_ar', 'b_neg_id'].map(k => [k, str(x[k], 300)])])
    : null;
  const out = { tipe, premis, istitsnai, penjelasan: str(raw.penjelasan, 1500), catatan: str(raw.catatan, 600) };
  if (tipe === 'iqtirani' && premis.length !== 2) out.tipe = 'bukan';
  if (tipe === 'qadhiyyah' && premis.length !== 1) out.tipe = 'bukan';
  if (tipe === 'istitsnai' && !istitsnai) out.tipe = 'bukan';
  return out;
};

export async function handleMantiqCase(ctx, body, res, { takeQuota, quotaExceeded }) {
  const teks = str(body.text, 1500);
  if (teks.length < 8) return res.status(400).json({ ok: false, error: 'Tulis kasusnya dulu, minimal satu kalimat.' });
  const over = await takeQuota(ctx, 'grade');
  if (over) return quotaExceeded(res, 'grade', over, ctx);
  const model = (await resolveModels()).grade;
  const data = cleanMantiqCase(await callAIJson({
    system: SYSTEM, messages: [{ role: 'user', content: `Kasus pengguna:\n${teks}` }],
    maxTokens: 1500, temperature: 0.1, model, thinking: TASK_THINKING.grade,
  }));
  if (!data) throw new Error('AI gagal membaca kasusnya');
  return res.status(200).json({ ok: true, data });
}
