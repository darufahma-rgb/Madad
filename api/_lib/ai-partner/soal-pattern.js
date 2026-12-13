/* Pola Soal Imtihan (action 'soal-pattern'). Mengelompokkan soal Bank Soal satu maddah ke topik/bab muqarrar.
   AI hanya memberi daftar nomor soal per topik; frekuensi, tahun, dan jenis soal dihitung di src/soal-pattern.js dari soal asli.
   Hasil disimpan per maddah di app_settings dan dipakai bersama semua pengguna, dianalisis ulang hanya kalau soal maddah itu berubah.
   Tidak memotong token pengguna (analisisnya milik bersama, sekali per maddah). */
import { sbConfig, sbHeaders } from '../member.js';
import { callAIJson } from '../ai.js';
import { resolveModels } from '../models.js';
import { bankQuestions } from '../../../src/tahriri-utils.js';
import { questionsSig, patternKey, clusterInput, buildPattern } from '../../../src/soal-pattern.js';

const MAX_QUESTIONS = 160;   // cukup untuk 6–8 tahun satu maddah; lebih dari itu diambil yang terbaru
const building = new Map();  // maddah → Promise (dua permintaan bersamaan tidak memanggil AI dua kali di instance yang sama)

const PROMPT = `Kamu dosen Al-Azhar yang hafal muqarrar. Tugasmu: mengelompokkan soal-soal imtihan tahun-tahun lalu SATU mata kuliah ke dalam topik (bab/mabhats muqarrar), supaya mahasiswa tahu bab mana yang paling sering diujikan.

Aturan:
- Topik = bab/pokok bahasan muqarrar (mis. "Al-Hukm asy-Syar'i", "Qiyas", "Syuruth ash-Shalah"), BUKAN jenis soal (jangan "soal definisi", "soal perbandingan").
- Buat 4–12 topik. Soal yang membahas hal yang sama dari tahun berbeda HARUS masuk topik yang sama.
- Setiap nomor soal (q1, q2, …) masuk tepat SATU topik. Jangan mengarang nomor.
- name: nama topik dalam bahasa Indonesia, singkat (maks 6 kata), istilah Arab ditulis latin.
- name_ar: nama bab dalam bahasa Arab (maks 6 kata).
- note: satu kalimat bahasa Indonesia tentang apa yang biasanya ditanyakan dari topik ini.
- Jawab HANYA JSON: {"topics":[{"name":"…","name_ar":"…","note":"…","ids":["q1","q4"]}]}`;

const fetchRows = async (maddah) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/bank_soal?status=eq.approved&maddah_nama=eq.${encodeURIComponent(maddah)}&select=id,maddah_nama,fakultas,tingkat,tahun,fashl,soal,arti_soal,jawaban&order=approved_at.desc&limit=400`, { headers: sbHeaders(key) });
  if (!r.ok) throw new Error(`Bank Soal gagal dimuat (${r.status})`);
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
};

const readCache = async (k) => {
  const { url, key } = sbConfig();
  const r = await fetch(`${url}/rest/v1/app_settings?select=value&key=eq.${k}`, { headers: sbHeaders(key) });
  if (!r.ok) return null;
  const rows = await r.json();
  try { return rows?.[0]?.value ? JSON.parse(rows[0].value) : null; } catch { return null; }
};

const writeCache = async (k, value) => {
  const { url, key } = sbConfig();
  await fetch(`${url}/rest/v1/app_settings?on_conflict=key`, {
    method: 'POST', headers: sbHeaders(key, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ key: k, value: JSON.stringify(value) }]),
  }).catch(err => console.warn('[soal-pattern] cache gagal disimpan:', err.message));
};

const analyze = async (maddah, questions) => {
  const model = (await resolveModels()).default;
  const ai = await callAIJson({
    system: PROMPT,
    messages: [{ role: 'user', content: `Mata kuliah: ${maddah}\nJumlah soal: ${questions.length}\n\n${clusterInput(questions)}` }],
    maxTokens: 4000, temperature: 0.1, model, timeLimitMs: 50000,
  });
  if (!Array.isArray(ai?.topics) || !ai.topics.length) throw new Error('AI belum berhasil memetakan topik. Coba lagi sebentar lagi.');
  return buildPattern(questions, ai, { maddah, model });
};

// Soal yang dikirim ke halaman (ringkas): cukup untuk ditampilkan, dilatih di simulasi tahriri, dan ditanyakan ke AI Partner.
const slim = (q) => ({ key: q.key, origin: 'bank', rowId: q.rowId, i: q.i, soal_ar: q.soal_ar, soal_id: q.soal_id, ref: q.ref, maddah: q.maddah, tahun: q.tahun, fashl: q.fashl });

export async function handleSoalPattern(ctx, body, res) {
  const maddah = String(body.maddah || '').trim().slice(0, 160);
  if (!maddah) return res.status(400).json({ ok: false, error: 'Pilih mata kuliah dulu' });
  const all = bankQuestions(await fetchRows(maddah));
  if (all.length < 3) return res.status(200).json({ ok: true, data: { maddah, few: true, questions: all.map(slim), pattern: null } });
  const questions = all.slice(0, MAX_QUESTIONS);
  const sig = questionsSig(questions);
  const k = patternKey(maddah);
  let pattern = await readCache(k);
  if (!pattern || pattern.sig !== sig) {
    if (!building.has(maddah)) building.set(maddah, analyze(maddah, questions).finally(() => building.delete(maddah)));
    pattern = await building.get(maddah);
    await writeCache(k, pattern);
  }
  return res.status(200).json({ ok: true, data: { maddah, pattern, questions: questions.map(slim), locked: ctx.tier !== 'pro' } });
}
