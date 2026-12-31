/* Talqeeh — Muqaranah, diskusi AI di dalam halaman (pengganti "salin prompt ke ChatGPT").
   Mas'alah dikirim browser (pustaka bawaan atau buatan pengguna), AI hanya bersandar pada isinya.
   Lima op: 'sebab' (sebab khilaf), 'tahriri' (contoh jawaban imtihan), 'soal' (3 soal latihan, JSON),
   'nilai' (menilai jawaban latihan), 'tanya' (pertanyaan bebas). Khusus pelanggan AI Partner;
   token dipotong lewat COST_KIND 'muqaranah-ai' → 'chat'. */
import { namaUtama } from '../../../src/termin.js';
import { JSON_TEXT, STUDY_LANGUAGE } from './prompts.js';
import { callAI, callAIJson } from '../ai.js';
import { resolveModels, TASK_THINKING } from '../models.js';
import { opinionsForKasus } from './muqaranah-kasus.js';

export const MUQARANAH_OPS = ['sebab', 'tahriri', 'soal', 'nilai', 'tanya', 'kasus'];

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

// Ringkas mas'alah jadi teks konteks; dibatasi supaya biaya per panggilan tetap kecil.
export const entryContext = (e) => {
  if (!e || typeof e !== 'object') return '';
  const views = (Array.isArray(e.views) ? e.views : []).slice(0, 6).map((v, i) => [
    `${i + 1}. ${str(v?.scholar, 80)}${v?.scholarArabic ? ` (${str(v.scholarArabic, 80)})` : ''} — ${str(v?.school, 60)}`,
    `   Qaul: ${str(v?.position, 700)}`,
    v?.evidence?.arabic ? `   Dalil: ${str(v.evidence.arabic, 600)}` : '',
    v?.evidence?.translation ? `   Terjemah dalil: ${str(v.evidence.translation, 500)}` : '',
    v?.reasoning ? `   Wajh istidlal: ${str(v.reasoning, 700)}` : '',
    v?.source ? `   Rujukan: ${str(v.source, 160)}` : '',
  ].filter(Boolean).join('\n')).join('\n\n');
  const out = [
    `Mas'alah: ${str(e.title, 160)}${e.titleArabic ? ` (${str(e.titleArabic, 160)})` : ''}`,
    e.question ? `Tashwir al-mas'alah: ${str(e.question, 800)}` : '',
    views ? `Aqwal al-'ulama':\n${views}` : '',
    e.notes ? `Titik perbedaan (catatan penyusun): ${str(e.notes, 900)}` : '',
  ].filter(Boolean).join('\n\n');
  return out.slice(0, 9000);
};

const BASE = `Kamu pendamping belajar fiqh muqaran dan ushul untuk mahasiswa Al-Azhar. Bersandarlah pada mas'alah yang diberikan; boleh menambah penjelasan umum yang masyhur di kitab-kitab mu'tamad, tapi jangan mengarang nama kitab, nomor halaman, atau riwayat. Kalau ragu, katakan ragu.
Kutip ayat, hadits, dan kaidah dengan teks Arab berharakat lalu terjemahnya. Pakai istilah lazim: mawdhi' al-khilaf, sabab al-khilaf, thamarat al-khilaf, wajh al-istidlal. Sebut ulama dan kitab dengan transliterasi yang benar. Bersikap adil kepada semua madzhab; jangan merendahkan pendapat mana pun.
Teks Arab panjang ditulis di baris sendiri diawali "> ", lalu terjemahnya di baris berikutnya diawali "↳ ".
${STUDY_LANGUAGE}
Format: Markdown ringkas (judul ##, poin -, cetak tebal **). Jangan membuka dengan basa-basi.`;

const PROMPTS = {
  sebab: `Jelaskan mas'alah ini untuk mahasiswa yang baru membacanya:
## Mawdhi' al-khilaf — di titik mana persisnya mereka berbeda (satu-dua kalimat), dan apakah khilafnya lafzhi atau haqiqi.
## Sabab al-khilaf — akar perbedaannya: perbedaan memahami nash, kehujjahan dalil, kaidah ushul, atau ta'arudh al-adillah. Hubungkan tiap sebab dengan qaul yang lahir darinya.
## Thamarat al-khilaf — akibat praktisnya, dengan satu-dua contoh.
## Cara mengingatnya — satu kalimat kunci per qaul.
Jangan men-tarjih.`,
  tahriri: `Tulis contoh jawaban tahriri imtihan Al-Azhar untuk soal tentang mas'alah ini.
Mulai dengan soalnya sendiri dalam bahasa Arab (gaya «اذكر الخلاف في ... مع ذكر الأدلة»), lalu jawaban dalam bahasa Arab fushha yang tersusun seperti jawaban mahasiswa yang mumtaz: تحرير محل النزاع، المذاهب، الأدلة مع وجه الدلالة، المناقشة singkat bila ada, lalu الترجيح hanya bila memang masyhur dirajihkan, dengan catatan bahwa tarjih mengikuti muqarrar dan duktur.
Setelah itu bagian "## Catatan (Indonesia)" berisi 3-5 tips: apa yang wajib ada supaya nilainya penuh, dan kesalahan yang sering terjadi.`,
  tanya: `Jawab pertanyaan mahasiswa tentang mas'alah ini secara jelas dan ringkas (maksimal ±250 kata kecuali memang perlu). Kalau pertanyaannya di luar mas'alah ini, jawab singkat lalu arahkan kembali. Jangan men-tarjih kecuali diminta, dan kalau diminta, sebutkan bahwa tarjih mengikuti muqarrar dan gurunya.`,
};

const SOAL_SYSTEM = `${BASE}
Buat TEPAT 3 soal latihan pendek tentang mas'alah yang diberikan, bervariasi: (1) siapa berpendapat apa, (2) dalil atau wajh istidlal suatu qaul, (3) sebab khilaf atau thamarat-nya. Soal dalam bahasa Indonesia, boleh memuat istilah atau kutipan Arab. Kunci jawaban ringkas (1-3 kalimat) yang benar menurut mas'alah.
${JSON_TEXT}
Balas HANYA JSON: {"soal":[{"q":"...","kunci":"..."}]}`;

const NILAI_SYSTEM = `${BASE}
Nilai jawaban mahasiswa untuk tiap soal latihan dengan adil dan menyemangati. Untuk tiap soal tulis: "### Soal n — Tepat / Sebagian / Belum tepat", satu-dua kalimat alasannya, dan yang perlu ditambahkan. Tutup dengan "## Yang perlu diulang" (satu-tiga poin). Jangan menghukum perbedaan redaksi kalau maknanya benar.`;

export const cleanSoal = (raw) => {
  const arr = Array.isArray(raw?.soal) ? raw.soal : [];
  return arr.map(s => ({ q: str(s?.q, 400), kunci: str(s?.kunci, 600) })).filter(s => s.q && s.kunci).slice(0, 3);
};

export async function handleMuqaranahAi(ctx, body, res, { takeQuota, quotaExceeded, library }) {
  const op = MUQARANAH_OPS.includes(body.op) ? body.op : null;
  if (!op) return res.status(400).json({ ok: false, error: 'Pilihan diskusi tidak dikenal.' });
  if (op === 'kasus') {
    // Tanya kasus: pendapat madzhab hanya dari kutipan kitab Pustaka Rujukan (lihat muqaranah-kasus.js).
    const kasus = str(body.kasus, 1500);
    if (kasus.length < 10) return res.status(400).json({ ok: false, error: 'Tulis kasusnya dulu, minimal satu kalimat.' });
    if (!library) return res.status(503).json({ ok: false, error: 'Sumber rujukan belum tersedia.' });
    // Khusus Paket Imtihan (atau akun bebas kuota dari admin).
    if (!(await library.imtihan())) return res.status(403).json({ ok: false, imtihanOnly: true, error: `Tanya kasus ke Majelis khusus pemilik ${namaUtama()}.` });
    const over = await takeQuota(ctx, 'chat');
    if (over) return quotaExceeded(res, 'chat', over, ctx);
    const pustaka = (await library.activeBooks().catch(() => 0)) > 0;
    const data = await opinionsForKasus({ kasus, pustaka }, library.deps);
    return res.status(200).json({ ok: true, kasus: data });
  }
  const konteks = entryContext(body.entry);
  if (konteks.length < 40) return res.status(400).json({ ok: false, error: "Isi mas'alah tidak terbaca. Muat ulang halaman lalu coba lagi." });
  const tanya = str(body.question, 600);
  if (op === 'tanya' && tanya.length < 4) return res.status(400).json({ ok: false, error: 'Tulis pertanyaanmu dulu.' });
  const soal = cleanSoal({ soal: body.soal });
  const jawab = (Array.isArray(body.answers) ? body.answers : []).slice(0, 3).map(a => str(a, 800));
  if (op === 'nilai' && (!soal.length || !jawab.some(a => a.length > 1))) return res.status(400).json({ ok: false, error: 'Isi jawabanmu dulu.' });

  const over = await takeQuota(ctx, 'chat');
  if (over) return quotaExceeded(res, 'chat', over, ctx);
  const models = await resolveModels();
  const berat = op === 'tahriri' || op === 'nilai';
  const model = berat ? models.grade : models.chat;
  const thinking = berat ? TASK_THINKING.grade : 0;

  if (op === 'soal') {
    const data = cleanSoal(await callAIJson({
      system: SOAL_SYSTEM, messages: [{ role: 'user', content: konteks }],
      maxTokens: 1200, temperature: 0.5, model,
    }));
    if (!data.length) throw new Error('AI gagal menyusun soal');
    return res.status(200).json({ ok: true, soal: data });
  }

  let user = konteks;
  let system = `${BASE}\n\n${PROMPTS[op] || ''}`;
  if (op === 'tanya') user = `${konteks}\n\nPertanyaan mahasiswa: ${tanya}`;
  if (op === 'nilai') {
    system = NILAI_SYSTEM;
    user = `${konteks}\n\n${soal.map((s, i) => `Soal ${i + 1}: ${s.q}\nKunci: ${s.kunci}\nJawaban mahasiswa: ${jawab[i] || '(kosong)'}`).join('\n\n')}`;
  }
  const text = str(await callAI({
    system, messages: [{ role: 'user', content: user }],
    maxTokens: op === 'tahriri' ? 2600 : 1600, temperature: 0.3, model, thinking,
  }), 12000);
  if (!text) throw new Error('AI tidak memberi jawaban');
  return res.status(200).json({ ok: true, text });
}
