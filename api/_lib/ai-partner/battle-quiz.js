/* Soal & intisari Arena Imtihan untuk muqarrar yang diunggah sendiri (halaman /battle).
   Dulu soalnya dibuat di browser dari kalimat pertama tiap paragraf — sering mengambil sampul, muqaddimah, atau
   daftar isi, dan pertanyaannya tidak seperti soal ujian. Sekarang AI membaca cuplikan merata dari seluruh materi
   lalu menyusun intisari bahasan dan soal pilihan ganda bergaya imtihan Al-Azhar.

   Akses: member paket Library ke atas. Kuota harian sendiri ("battle_quiz"): satu kali per muqarrar yang diunggah. */
import { callAIJson } from '../ai.js';
import { resolveModels } from '../models.js';
import { consumeQuota, sbConfig, sbHeaders } from '../member.js';
import { spreadSample } from './chunks.js';
import { shuffleQuizOptions, stripTfMarks } from './sanitize.js';

/* Soal benar/salah tampil di game sebagai dua pilihan tetap: ✓ صواب lalu ✗ خطأ (tidak diacak). */
export const TF_OPTIONS = ['صواب (Benar)', 'خطأ (Salah)'];

const DAILY_LIMIT = { pro: 10, trial: 3 };
const SAMPLE_CHARS = 24000;
const MAX_INPUT = 200000;

const SYSTEM = `Kamu penguji (mushahhih) ujian Universitas Al-Azhar yang menyusun latihan imtihan dari muqarrar mahasiswa Indonesia.
Kamu menerima cuplikan merata dari satu muqarrar (bisa berisi sisa sampul, muqaddimah, daftar isi, nomor halaman, atau teks OCR yang kurang rapi).

Langkah:
1. Kenali maddah dan bab-bab inti muqarrar. ABAIKAN sampul, identitas penulis/kampus, muqaddimah umum, daftar isi, ucapan terima kasih, dan nomor halaman.
2. Tulis intisari pembahasan: poin-poin inti yang benar-benar diajarkan (ta'rif, pembagian/taqsimat, syarat & rukun, hukum dan dalilnya, khilaf & tarjih, contoh/tathbiq, kaidah).
   Intisari ini DIBACA mahasiswa sebagai bab-bab sebelum soalnya keluar, jadi isinya harus memuat semua fakta yang ditanyakan di soal.
3. Susun soal yang biasa keluar di imtihan Al-Azhar untuk bab-bab itu: ta'rif istilah, menyebut aqsam/syarat, membedakan dua istilah (al-farq), menentukan hukum/kaidah pada contoh, siapa yang berpendapat apa dan alasannya, tathbiq kaidah pada contoh baru, dan (untuk nahwu/sharf/balaghah) menentukan i'rab atau jenis uslub pada contoh.

Aturan soal (format seperti lembar soal imtihan Al-Azhar di bank soal):
- Soal ditulis dalam bahasa Arab fushah ala lembar ujian (mis. «ما تعريفُ الفاعلِ اصطلاحًا؟»، «بِمَ يُعرَبُ ما تحته خطٌّ في قوله...؟»، «ما الفرقُ بين...؟»), kalimat pendek dan jelas, harakat pada istilah kunci, contoh, ayat, dan kata yang rawan salah baca. "questionTranslation" = terjemah Indonesia yang natural (bukan kata per kata).
- Tiap pilihan berupa objek {"ar":"...","id":"..."}: "ar" bahasa Arab singkat (maks 120 karakter), "id" artinya dalam bahasa Indonesia singkat TANPA tanda kurung.
- "bab": nomor poin summary (mulai dari 1) yang memuat jawaban soal itu. Setiap poin summary punya minimal 3 soal dengan level yang beragam, dan setiap soal bisa dijawab oleh orang yang baru membaca poin itu.
- Setiap soal HARUS bisa dijawab dari isi materi; jangan menanyakan hal di luar materi atau info sampul/halaman.
- Jangan membuat soal "apa poin utama paragraf ini" atau menyalin kalimat materi mentah-mentah sebagai soal.
- Panjang dan tingkat rincian keempat pilihan (juga terjemahnya) harus setara — jangan membuat jawaban benar paling panjang atau paling lengkap.
- 4 pilihan, satu benar. Pengecoh harus masuk akal dan diambil dari konsep lain di materi yang sama (bukan pilihan generik yang bisa dipakai di soal mana pun). Hindari "semua benar"/"semua salah".
- "explanation" dan "hint" dalam bahasa Indonesia (istilah Arab boleh huruf Arab).
- Tingkat kesulitan HARUS terasa naik ("level" 1–4), seperti tangga persiapan imtihan:
  1 (Mubtadi'): ta'rif lughatan/ishthilahan, istilah kunci, hukum asal. Pengecoh: istilah lain dari bab yang sama.
  2 (Mutawassith): pembagian (aqsam), syarat & rukun, kaidah pokok, contoh standar dari materi. Pengecoh: anggota pembagian yang bersebelahan.
  3 (Mutaqaddim): al-farq bayna dua istilah, khilaf ulama beserta ta'lil/dalilnya, mengenali kaidah pada contoh. Pengecoh SANGAT mirip — beda satu syarat atau satu qayd.
  4 (Ujian akhir): tathbiq kaidah pada contoh BARU yang tidak ada di materi, gabungan dua kaidah, soal «mana yang TIDAK…», atau i'rab/hukum lengkap beserta alasannya — persis tipe soal utama di kurrasah imtihan. Semua pengecoh harus masuk akal bagi mahasiswa yang belajar setengah-setengah.
- Pilih soal yang benar-benar membantu lulus imtihan: bab dan kaidah yang paling sering keluar, bukan detail remeh.
- MATERI CAMPURAN: jika materi terdiri dari beberapa bagian bertanda «=== Materi: … ===», ambil soal dari SEMUA bagian secara seimbang di setiap level, dan selang-seling topiknya (jangan mengelompokkan soal satu materi berurutan). Sebut nama bab/materinya di soal bila perlu supaya jelas konteksnya.
- Jika diberikan CONTOH LEMBAR SOAL IMTIHAN ASLI dari bank soal: tiru gaya kalimat perintahnya (عرِّف، اذكر، بيِّن، علِّل، وضِّح مع التمثيل، أعرب، ما الفرق بين، ما حكم … مع الدليل) dan prioritaskan bab/poin yang pernah keluar di sana selama poin itu ada di MATERI. Soal esai diubah menjadi pilihan ganda yang menguji poin yang sama. Jangan menyalin soal yang tidak bisa dijawab dari materi.
- "explanation": kenapa jawaban itu benar menurut materi (maks 400 karakter). "hint": petunjuk tanpa membocorkan jawaban (maks 160 karakter).
- "examTip": jawaban versi lembar ujian tahriri dalam bahasa Arab fushah yang mudah dihafal (1–2 kalimat, maks 220 karakter); "examTipTranslation": terjemah Indonesianya.

SOAL BENAR/SALAH (صح أم خطأ) — bagian tetap di hampir setiap lembar imtihan Al-Azhar («ضع علامة (✓) أمام العبارة الصحيحة وعلامة (✗) أمام العبارة الخطأ مع تصويب الخطأ»):
- 6–8 dari seluruh soal berbentuk benar/salah: {"type":"tf"}, tanpa "options". Sebar di level 1–3 (boleh 1 di level 4), jangan berurutan semua.
- "statement": SATU kalimat pernyataan Arab fushah ala lembar soal, tanpa nomor dan tanpa "( )". "answer": true/false. Sekitar separuhnya salah.
- Pernyataan benar = parafrase kalimat materi (bukan salinan persis). Pernyataan salah = kalimat materi yang diubah SATU unsur saja, seperti kebiasaan duktur: membalik hukum (يجوز↔لا يجوز، يصح↔لا يصح)، menukar pemilik pendapat (الجمهور↔الحنفية، اتفق↔اختلف)، mengubah jumlah atau urutan (ثلاثة↔أربعة، قبل↔بعد)، menukar ta'rif dua istilah yang berpasangan, memberi contoh yang salah, atau menambah pembatas keliru (فقط، مطلقًا، دائمًا). Kesalahannya harus nyata menurut materi, bukan beda redaksi.
- "examTip" untuk soal benar/salah: untuk pernyataan SALAH tulis tashwib-nya (kalimat yang benar, Arab); untuk pernyataan BENAR tulis alasannya singkat dalam Arab. "questionTranslation": terjemah pernyataan. "explanation": unsur apa yang diubah dan mana yang benar menurut materi.

Balas HANYA JSON valid:
{"maddah":"...","summary":[{"heading":"...","arabic":"...","body":"..."}],
 "terms":[{"term":"...","def":"..."}],
 "flashcards":[{"q":"...","a":"..."}],
 "quiz":[{"level":1,"bab":1,"question":"(Arab)","questionTranslation":"...","options":[{"ar":"...","id":"..."},{"ar":"...","id":"..."},{"ar":"...","id":"..."},{"ar":"...","id":"..."}],"answer":0,"explanation":"...","hint":"...","examTip":"(Arab)","examTipTranslation":"..."},
  {"level":2,"bab":1,"type":"tf","statement":"(Arab)","questionTranslation":"...","answer":false,"explanation":"...","hint":"...","examTip":"(tashwib Arab)","examTipTranslation":"..."}]}
Jumlah: summary 5–6 poin (body 350–700 karakter, satu fakta per baris dipisah \\n, arabic boleh kosong), terms 6–8, flashcards 6–8, quiz 22–26 dengan 5–7 soal untuk SETIAP level 1, 2, 3, dan 4 (termasuk 6–8 soal benar/salah).`;

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/* ── Referensi dari bank soal ──
   Lembar soal imtihan asli (tabel bank_soal, status approved) dengan nama maddah paling cocok dengan judul/isi
   materi dikirim ke AI sebagai contoh gaya & bab yang sering keluar. Daftar disimpan 10 menit per instance. */
const BANK_TTL_MS = 10 * 60 * 1000;
let bankCache = { at: 0, rows: [] };
const words = (t) => new Set(String(t || '').toLowerCase().normalize('NFKD').replace(/[ً-ْ]/g, '')
  .replace(/[^a-zء-ي0-9]+/g, ' ').split(' ').filter(w => w.length >= 3 && !['dan', 'fiqh', 'the', 'kitab', 'untuk'].includes(w)));

async function bankRows() {
  if (Date.now() - bankCache.at < BANK_TTL_MS) return bankCache.rows;
  try {
    const { url, key } = sbConfig();
    const r = await fetch(`${url}/rest/v1/bank_soal?status=eq.approved&select=maddah_nama,tahun,soal&order=approved_at.desc&limit=300`, { headers: sbHeaders(key) });
    const rows = r.ok ? (await r.json()).filter(x => str(x?.soal, 40).length >= 40) : [];
    // Hasil kosong tidak disimpan, supaya soal yang baru disetujui langsung terpakai.
    bankCache = { at: rows.length ? Date.now() : 0, rows };
  } catch {
    bankCache = { at: Date.now() - BANK_TTL_MS + 60000, rows: bankCache.rows };
  }
  return bankCache.rows;
}

// Dua lembar soal paling cocok (nama maddah vs judul + awal materi); kosong kalau tidak ada yang mirip.
export async function pickBankReferences(title, text, limit = 2) {
  const rows = await bankRows();
  if (!rows.length) return [];
  const target = words(`${title} ${String(text).slice(0, 3000)}`);
  const scored = rows.map(row => {
    const name = [...words(row.maddah_nama)];
    const hit = name.filter(w => target.has(w)).length;
    return { row, score: name.length ? hit / name.length : 0 };
  }).filter(x => x.score >= 0.5).sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ row }) => ({ maddah: str(row.maddah_nama, 120), tahun: str(row.tahun, 20), soal: str(row.soal, 1500) }));
}

/* Pilihan {ar, id} → "عربي (arti)": game menampilkan bagian dalam kurung terakhir sebagai label "arti" kecil
   (parseOptionTranslation di battle-page.jsx), jadi kurung di dalam arti dibuang supaya tidak terpotong. */
const optionText = (o) => {
  if (typeof o === 'string') return str(o, 300);
  const ar = str(o?.ar, 200);
  const id = str(o?.id, 160).replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
  if (!ar) return id;
  return id ? `${ar} (${id})` : ar;
};

export const cleanBattleQuiz = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const poin = (Array.isArray(raw.summary) ? raw.summary : [])
    .map((s, i) => ({ asal: i + 1, heading: str(s?.heading, 120), arabic: str(s?.arabic, 300), body: str(s?.body, 1000) }))
    .filter(s => s.heading && s.body).slice(0, 8);
  const summary = poin.map(({ asal, ...s }) => s);
  // Nomor babnya mengikuti poin yang tersisa; yang tidak cocok dikosongkan dan dipasangkan sendiri oleh gamenya.
  const nomorBab = (n) => { const k = poin.findIndex(s => s.asal === Math.round(Number(n))); return k < 0 ? {} : { bab: k + 1 }; };
  const terms = (Array.isArray(raw.terms) ? raw.terms : [])
    .map(t => ({ term: str(t?.term, 80), def: str(t?.def, 260) }))
    .filter(t => t.term && t.def).slice(0, 10);
  const flashcards = (Array.isArray(raw.flashcards) ? raw.flashcards : [])
    .map(f => ({ q: str(f?.q, 300), a: str(f?.a, 500) }))
    .filter(f => f.q && f.a).slice(0, 10);
  const items = Array.isArray(raw.quiz) ? raw.quiz : [];
  const extras = (q) => ({
    level: Math.min(4, Math.max(1, Math.round(Number(q.level)) || 2)),
    ...nomorBab(q.bab),
    questionTranslation: str(q.questionTranslation, 700),
    explanation: str(q.explanation, 600),
    hint: str(q.hint, 220),
    examTip: str(q.examTip, 300),
    examTipTranslation: str(q.examTipTranslation, 400),
  });
  const quiz = items.map(q => {
    if (q?.type === 'tf') {
      const statement = stripTfMarks(str(q.statement || q.question, 700));
      if (statement.length < 8 || typeof q.answer !== 'boolean') return null;
      const base = extras(q);
      // Label sebelum titik dua jadi judul kotak "cara jawab" di game (ExamTipBlock).
      const examTip = base.examTip ? `${q.answer ? 'Alasan benar' : 'Tashwib'}: ${base.examTip}` : '';
      return { type: 'tf', question: statement, ...base, examTip, options: [...TF_OPTIONS], answer: q.answer ? 0 : 1 };
    }
    const options = Array.isArray(q?.options) ? q.options.map(optionText) : [];
    if (!str(q?.question, 10) || options.length !== 4 || !options.every(Boolean) || new Set(options).size !== 4
      || !Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) return null;
    return { question: str(q.question, 700), ...extras(q), options, answer: q.answer };
  }).filter(Boolean).slice(0, 28);
  if (quiz.length < 6) return null;
  const mcq = shuffleQuizOptions(quiz.filter(q => q.type !== 'tf'));
  let m = 0;
  return { maddah: str(raw.maddah, 120), summary, terms, flashcards, quiz: quiz.map(q => (q.type === 'tf' ? q : mcq[m++])) };
};

/* Yang sudah ditulis AI sejauh ini, dari JSON yang belum lengkap: bab ringkasan, istilah dan kartu, lalu soal. Untuk batang kemajuan
   di browser (src/susun-maju.js). */
export const hitungMaju = (teks) => { const n = (re) => (teks.match(re) || []).length; return { ringkasan: n(/"heading"\s*:/g), kartu: n(/"(?:term|q)"\s*:/g), soal: n(/"level"\s*:/g) }; };

// Browser yang mengirim `stream: true` menerima kabar kemajuannya selama soalnya disusun, lalu hasil yang sama.
export async function handleBattleQuiz(ctx, body, res, { upgradeRequired, openStream }) {
  if (ctx.memberTier === 'free') {
    return upgradeRequired(res, 'battle_quiz', 'Soal AI dari muqarrar sendiri khusus member paket Library ke atas.');
  }
  const text = str(body?.text, MAX_INPUT);
  if (text.length < 300) return res.status(400).json({ ok: false, error: 'Materi terlalu sedikit untuk dibuatkan soal.' });

  const limit = DAILY_LIMIT[ctx.tier] ?? DAILY_LIMIT.trial;
  if (!(await consumeQuota(ctx.code, 'battle_quiz', limit))) {
    return res.status(429).json({ ok: false, error: 'quota', message: `Jatah ${limit} muqarrar per hari untuk soal AI sudah terpakai. Coba lagi besok.` });
  }

  const title = str(body?.title, 160);
  const refs = await pickBankReferences(title, text).catch(() => []);
  const refBlock = refs.length
    ? `CONTOH LEMBAR SOAL IMTIHAN ASLI (bank soal Talqeeh) — untuk gaya soal & bab yang sering keluar:\n${refs.map((r, i) => `[${i + 1}] ${r.maddah}${r.tahun ? ` (${r.tahun})` : ''}:\n${r.soal}`).join('\n\n')}\n\n`
    : '';
  const model = (await resolveModels()).study;
  const stream = body?.stream === true ? openStream(res) : null; let teks = '', dihitung = 0, kabar = '';
  const catat = stream && ((potongan) => {
    teks += potongan; if (teks.length - dihitung < 160) return; dihitung = teks.length;
    const x = hitungMaju(teks), k = JSON.stringify(x); if (k !== kabar) { kabar = k; stream.maju(x); }
  });
  const data = cleanBattleQuiz(await callAIJson({
    system: SYSTEM,
    messages: [{ role: 'user', content: `${title ? `Judul file: ${title}\n\n` : ''}${refBlock}MATERI (cuplikan merata; bagian yang dilewati ditandai […]):\n${spreadSample(text, SAMPLE_CHARS, 4000)}` }],
    maxTokens: 16000,
    temperature: 0.4,
    model,
  }, catat));
  if (!data) throw new Error('AI gagal menyusun soal dari materi ini');
  const hasil = { ok: true, data: { ...data, bankRefs: refs.length }, model };
  return stream ? stream.done(hasil) : res.status(200).json(hasil);
}
