/* Mode Imtihan (action 'imtihan-parse'): membaca jadwal imtihan dari foto/scan atau teks tempelan menjadi daftar
   { maddah, date (YYYY-MM-DD, Masehi), kind }. Rencana belajarnya disusun di browser (src/imtihan-plan.js) tanpa AI. */
import { requestAI, parseJsonReply } from '../ai.js';
import { resolveModels, TASK_DEFAULTS } from '../models.js';
import { consumeQuota } from '../member.js';
import { cleanExams } from '../../../src/imtihan-plan.js';

const DAILY_LIMIT = 6;   // per akun per hari (foto jadwal jarang dibaca berkali-kali)

const prompt = (today) => `Ini jadwal imtihan (ujian) mahasiswa Universitas Al-Azhar atau kampus Islam lain. Hari ini ${today}.
Ambil SETIAP mata kuliah yang diujikan beserta tanggalnya. Aturan:
- maddah: nama mata kuliah persis seperti tertulis (Arab atau latin), tanpa nomor/kode.
- date: tanggal ujian dalam kalender MASEHI format YYYY-MM-DD. Kalau tahun tidak tertulis, pakai tanggal terdekat SETELAH hari ini. Kalau tertulis Hijriah, konversikan ke Masehi. Kalau tanggal tidak terbaca, isi "".
- kind: "syafawi" kalau ujian lisan/شفوي, "tahriri" kalau ujian tulis/تحريري, "keduanya" kalau keduanya; bawaan "tahriri".
- Abaikan jam, ruang, nama dosen, dan baris yang bukan ujian.
Jawab HANYA JSON: {"exams":[{"maddah":"…","date":"YYYY-MM-DD","kind":"tahriri"}]}
Kalau isinya bukan jadwal ujian, jawab {"exams":[]}.`;

export async function handleImtihanParse(ctx, body, res) {
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 6000) : '';
  const img = typeof body.foto_base64 === 'string' ? body.foto_base64 : '';
  const mime = typeof body.mime_type === 'string' ? body.mime_type : '';
  if (!text && !(img && mime.startsWith('image/'))) return res.status(400).json({ ok: false, error: 'Kirim foto jadwal atau tempel teks jadwalnya.' });
  if (img.length > 3_500_000) return res.status(400).json({ ok: false, error: 'Foto terlalu besar' });
  if (!(await consumeQuota(ctx.code, 'imtihan_parse', DAILY_LIMIT))) {
    return res.status(429).json({ ok: false, error: `Jadwal sudah dibaca ${DAILY_LIMIT} kali hari ini. Isi atau perbaiki jadwalnya manual dulu, ya.` });
  }
  const today = typeof body.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);
  const models = await resolveModels();
  const model = img ? models.vision || TASK_DEFAULTS.vision : models.default;
  const content = img
    ? [{ type: 'image_url', image_url: { url: `data:${mime};base64,${img}` } }, { type: 'text', text: prompt(today) }]
    : `${prompt(today)}\n\nJADWAL:\n<<<\n${text}\n>>>`;
  const out = await requestAI({ model, maxTokens: 2000, temperature: 0, messages: [{ role: 'user', content }], timeLimitMs: 45000 });
  let data = null;
  try { data = parseJsonReply(out.text); } catch { data = null; }
  const exams = cleanExams(data?.exams);
  if (!exams.length) return res.status(200).json({ ok: false, empty: true, error: 'Jadwal imtihan belum terbaca dari situ. Coba foto yang lebih jelas, atau isi manual.' });
  return res.status(200).json({ ok: true, data: { exams } });
}
