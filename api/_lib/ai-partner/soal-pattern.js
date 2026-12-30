/* Pola Soal Imtihan (action 'soal-pattern'). Mengelompokkan soal Bank Soal satu maddah ke topik/bab muqarrar.
   AI hanya memberi daftar nomor soal per topik; frekuensi, tahun, dan jenis soal dihitung di src/soal-pattern.js dari soal asli.
   Hasil disimpan per maddah di app_settings dan dipakai bersama semua pengguna, dianalisis ulang hanya kalau soal maddah itu berubah.
   Analisis pola tidak memotong token pengguna (milik bersama, sekali per maddah). Op 'match' (pola × materi pengguna) memakai
   token seperti fitur AI lain karena membaca materi miliknya sendiri. */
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
  const r = await fetch(`${url}/rest/v1/bank_soal?status=eq.approved&maddah_nama=eq.${encodeURIComponent(maddah)}&select=id,maddah_nama,fakultas,tingkat,tahun,fashl,soal,arti_soal&order=approved_at.desc&limit=400`, { headers: sbHeaders(key) });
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


// Pola satu maddah (dari cache, atau dianalisis bila belum ada / soalnya berubah).
const loadPattern = async (maddah) => {
  const all = bankQuestions(await fetchRows(maddah));
  if (all.length < 3) return { few: true, questions: all, pattern: null };
  const questions = all.slice(0, MAX_QUESTIONS);
  const sig = questionsSig(questions);
  const k = patternKey(maddah);
  let pattern = await readCache(k);
  if (!pattern || pattern.sig !== sig) {
    if (!building.has(maddah)) building.set(maddah, analyze(maddah, questions).finally(() => building.delete(maddah)));
    pattern = await building.get(maddah);
    await writeCache(k, pattern);
  }
  return { few: false, questions, pattern };
};

/* Pola × materi pengguna (op 'match'): tiap topik yang sering keluar dicari di materi yang ia unggah —
   ada / sebagian / belum ada, plus di bagian mana. Disimpan di study_sets.progress.pola supaya tidak dianalisis ulang. */
const MATCH_PROMPT = `Kamu dosen Al-Azhar. Kamu diberi daftar TOPIK yang sering keluar di imtihan satu mata kuliah, dan MATERI (diktat/muqarrar) milik seorang mahasiswa.
Untuk tiap topik, tentukan apakah topik itu dibahas di materi ini:
- "ada": dibahas jelas (ada definisi/penjelasan pokoknya).
- "sebagian": hanya disinggung atau baru sebagian sub-bahasannya.
- "tidak": tidak ditemukan di materi ini.
where: untuk "ada"/"sebagian", tulis judul bab/sub-bab atau kutipan pendek (maks 12 kata, bahasa aslinya) dari materi yang menunjukkan letaknya, supaya mahasiswa bisa mencarinya. Untuk "tidak", kosongkan.
Jangan mengarang letak yang tidak ada di materi. Jawab HANYA JSON: {"matches":[{"id":"t1","status":"ada","where":"…"}]}`;

export const cleanMatches = (raw, topicCount) => {
  const out = {};
  for (const m of Array.isArray(raw?.matches) ? raw.matches : []) {
    const n = Number(String(m?.id || '').replace(/\D/g, ''));
    if (!Number.isInteger(n) || n < 1 || n > topicCount || out[n - 1]) continue;
    const status = ['ada', 'sebagian', 'tidak'].includes(m.status) ? m.status : 'tidak';
    out[n - 1] = { status, where: status === 'tidak' ? '' : String(m.where || '').trim().slice(0, 140) };
  }
  return out;
};

const matchMaterial = async (set, pattern, sample) => {
  const topics = pattern.topics.filter(t => !t.other);
  const list = topics.map((t, n) => `t${n + 1}: ${t.name}${t.name_ar ? ` (${t.name_ar})` : ''}${t.note ? ` — ${t.note}` : ''}`).join('\n');
  const model = (await resolveModels()).default;
  const ai = await callAIJson({
    system: MATCH_PROMPT,
    messages: [{ role: 'user', content: `TOPIK (mata kuliah ${pattern.maddah}):\n${list}\n\nMATERI (judul: ${set.title}):\n<<<\n${sample(set.content || '')}\n>>>` }],
    maxTokens: 2500, temperature: 0.1, model, timeLimitMs: 45000,
  });
  const byIndex = cleanMatches(ai, topics.length);
  // Disimpan per nama topik (urutan topik bisa berubah saat pola dianalisis ulang).
  return Object.fromEntries(topics.map((t, n) => [t.name, byIndex[n] || { status: 'tidak', where: '' }]));
};

// Soal yang dikirim ke halaman (ringkas, tanpa jawaban resminya: itu khusus member): cukup untuk ditampilkan, dilatih di simulasi tahriri, dan ditanyakan ke AI Partner.
const slim = (q) => ({ key: q.key, origin: 'bank', rowId: q.rowId, i: q.i, soal_ar: q.soal_ar, soal_id: q.soal_id, maddah: q.maddah, tahun: q.tahun, fashl: q.fashl });

export async function handleSoalPattern(ctx, body, res, deps = {}) {
  const maddah = String(body.maddah || '').trim().slice(0, 160);
  if (!maddah) return res.status(400).json({ ok: false, error: 'Pilih mata kuliah dulu' });
  const locked = ctx.tier !== 'pro';
  if (body.op === 'match') {
    if (locked) return res.status(403).json({ ok: false, error: 'upgrade', feature: 'pola_materi', message: 'Mencocokkan pola soal dengan materimu khusus member AI Partner.' });
    const set = await deps.getOwnedSet(ctx.code, body.set_id, 'id,title,content,progress');
    if (!set) return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
    const { few, questions, pattern } = await loadPattern(maddah);
    if (few) return res.status(200).json({ ok: true, data: { maddah, few: true, questions: questions.map(slim), pattern: null } });
    const saved = set.progress?.pola;
    let match = saved && saved.maddah === maddah && saved.sig === pattern.sig && !body.refresh ? saved.match : null;
    if (!match) {
      match = await matchMaterial(set, pattern, deps.sample);
      await deps.updateSet(ctx.code, set.id, { progress: { ...(set.progress || {}), pola: { maddah, sig: pattern.sig, at: new Date().toISOString(), match } } });
    }
    return res.status(200).json({ ok: true, data: { maddah, pattern, questions: questions.map(slim), match, locked: false } });
  }
  const { few, questions, pattern } = await loadPattern(maddah);
  if (few) return res.status(200).json({ ok: true, data: { maddah, few: true, questions: questions.map(slim), pattern: null } });
  return res.status(200).json({ ok: true, data: { maddah, pattern, questions: questions.map(slim), locked } });
}
