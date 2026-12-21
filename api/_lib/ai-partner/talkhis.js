/* Talkhis otomatis: muqarrar → peta mabahits → talkhis Arab per judul → cek kelengkapan → lengkapi.

   Alur (tiap langkah = satu request < 60 detik, diminta berurutan oleh browser):
   1. map    — materi dibaca per bagian (Gemini). AI menyebut tiap judul beserta kalimat pembukanya (anchor);
               server mencari anchor itu di teks asli, jadi tiap judul punya potongan sumber yang pasti
               (dari anchor-nya sampai anchor judul berikutnya). Seluruh teks muqarrar terbagi habis ke judul.
   2. edit   — pengguna merapikan daftar: ganti judul, gabung ke judul sebelumnya, lewati.
   3. write  — talkhis Arab satu judul (Gemini Flash, model hemat), HANYA dari potongan sumbernya. Terpotong batas waktu →
               disimpan sebagian, browser meminta lanjutan (mode continue, tidak dihitung sebagai tulis baru).
   4. check  — AI pemeriksa (Gemini) membandingkan talkhis dengan sumbernya: skor cakupan, poin yang terlewat,
               dan klaim yang tidak didukung sumber.
   5. write mode complete — menulis ulang talkhis dengan menambahkan poin yang terlewat & membetulkan yang salah.
      Bertingkat: lengkapi pertama model hemat, dicek lagi; yang masih lemah dilengkapi model kuat talkhis (models.talkhisStrong, needsStrongComplete).

   Biaya dijaga dengan: 1 kuota "talkhis" per muqarrar (saat pemetaan mulai), jumlah judul maksimal, dan batas
   tulis/cek per judul. Data disimpan di kolom study_sets.talkhis (jsonb). */
import crypto from 'crypto';
import { splitChunks } from './chunks.js';
import { isTalkhisMd } from '../../../src/talkhis-doc.js';
import { buildReadingGuide, readingPrompt, READING_FORMAT, readingKey, readingSegments } from './guided-reading.js';
import { planReservation } from './talkhis-fee.js';
import { BAGAN_PROMPT, MAX_BAGANS, cleanBagan } from './talkhis-bagan.js';

export const TALKHIS_MAP_CHUNK = 30000;    // karakter per langkah pemetaan
export const TALKHIS_MAX_TOPICS = 40;
const TOPIC_MIN_CHARS = 500;               // judul yang lebih pendek digabung ke judul sebelumnya
const TOPIC_MAX_CHARS = 14000;             // ±7 halaman; lebih panjang → dipecah (١)، (٢) supaya talkhisnya muat
const WRITE_TOKENS = 4000;
// Tulis satu judul (bertahap): dulu 52 dtk karena batas fungsi 60 dtk; draf dengan jatah berpikir bisa belum menulis apa pun saat itu.
const WRITE_TIME_MS = 150000;
// Draf oleh Gemini Flash diberi jatah berpikir supaya memeriksa dulu semua poin sumber sebelum menulis (±$0,003/judul).
const DRAFT_THINKING = 1536;
export const MAX_WRITES = 3;               // tulis + lengkapi model hemat + lengkapi model kuat (bila masih kurang)
/* Lengkapi bertingkat: lengkapi pertama selalu model hemat. Model kuat (Gemini 3.7 Flash) hanya untuk judul yang setelah itu masih lemah
   (skor < ESCALATE_SCORE atau ada poin yang salah), dan paling banyak STRONG_PER_SET judul per muqarrar, supaya biaya
   terburuk satu muqarrar tetap terbatas (±$2,7 untuk 40 judul). */
export const ESCALATE_SCORE = 85;
export const STRONG_PER_SET = 15;
export const needsStrongComplete = (topic, strongUsed = 0) =>
  (topic?.completes || 0) >= 1 && !!topic?.coverage && strongUsed < STRONG_PER_SET
  && (topic.coverage.score < ESCALATE_SCORE || (topic.coverage.wrong || []).length > 0);
export const MAX_CHECKS = 3;
const MAX_CONTINUES = 3;
export const TRIAL_TOPICS = 2;             // akun coba gratis: 2 judul pertama yang ditulis

/* ── Pencarian anchor di teks asli (tanpa harakat, huruf alif/ya/ta marbuthah disamakan) ── */
const HARAKAT = /[ً-ٰٟـۖ-ۭ]/;
const foldChar = (c) => ({ 'إ': 'ا', 'أ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي' }[c] || c.toLowerCase());

// Teks yang dinormalkan + posisi asli tiap karakternya.
const buildIndex = (text) => {
  let norm = '';
  const pos = [];
  let space = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (HARAKAT.test(c)) continue;
    if (/[\p{L}\p{N}]/u.test(c)) { norm += foldChar(c); pos.push(i); space = false; }
    else if (!space) { norm += ' '; pos.push(i); space = true; }
  }
  return { norm, pos };
};
const normalize = (s) => buildIndex(String(s || '')).norm.trim();

// Posisi anchor di teks asli, mencari mulai dari `from`. null kalau tidak ketemu.
const locate = (index, anchor, from) => {
  const words = normalize(anchor).split(' ').filter(Boolean);
  if (words.length < 2) return null;
  const startNorm = index.pos.findIndex(p => p >= from);
  if (startNorm < 0) return null;
  // Coba anchor penuh, lalu dipendekkan (AI kadang menambah/mengubah kata di ujung).
  for (const n of [words.length, 8, 6, 4].filter((n, i, a) => n <= words.length && a.indexOf(n) === i)) {
    if (n < 3 && words.length >= 3) continue;
    const needle = words.slice(0, n).join(' ');
    const at = index.norm.indexOf(needle, startNorm);
    if (at >= 0) return index.pos[at];
  }
  return null;
};

// Mundur ke awal baris supaya potongan tidak mulai di tengah kalimat; baris pendek tepat di atasnya
// (biasanya baris judul, mis. "باب ..." di atas kalimat pembuka) ikut masuk ke judul ini.
const lineStart = (text, at) => {
  const nl = at > 0 ? text.lastIndexOf('\n', at - 1) : -1;
  let start = nl >= 0 ? (at - nl < 200 ? nl + 1 : at) : (at < 200 ? 0 : at);
  if (start > 0 && start === nl + 1) {
    const prevNl = text.lastIndexOf('\n', start - 2);
    const prev = text.slice(prevNl + 1, start - 1).trim();
    if (prev && prev.length <= 60 && !/[.:،؛]$/.test(prev)) start = prevNl + 1;
  }
  return start;
};

/* Lam-alif yang terbalik: "ال" + ligatur "لأ/لإ/لآ/لا" yang isinya terbalik menghasilkan urutan yang tidak pernah ada
   dalam ejaan Arab — األعراف (الأعراف)، اإلمام (الإمام)، اآلن (الآن)، االستدالل (الاستدلال). Dua alif berturut-turut
   sebelum lam selalu salah baca, jadi aman dibetulkan otomatis. */
const fixReversedLamAlef = (t) => String(t || '')
  .replace(/ا([أإآ])([\u064B-\u0652]*)ل/g, 'ال$1$2')
  .replace(/اال/g, 'الا');
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
// Nama bab & judul dari AI (yang kadang menyalin teks PDF apa adanya) dibetulkan dulu.
const clipName = (s, n) => fixReversedLamAlef(clip(s, n));
const newId = () => crypto.randomBytes(5).toString('hex');

/* ── Prompt ── */

export const mapPrompt = (step, total, prevBab, prevTitle) => `Kamu menyusun فهرس المباحث (daftar pembahasan) dari muqarrar kuliah Al-Azhar untuk dibuatkan talkhis.
Yang dikirim adalah BAGIAN ${step} DARI ${total} dari muqarrar.${prevTitle ? `
Bagian sebelumnya berakhir di tengah pembahasan «${prevTitle}»${prevBab ? ` (dalam «${prevBab}»)` : ''}. Jangan ulangi judul itu; mulai dari judul BARU pertama di bagian ini.` : ''}

Tugas: sebut setiap mabhats (pembahasan) di bagian ini SESUAI URUTAN, dari awal sampai akhir, tanpa ada yang terlewat.
- "bab": nama كتاب/باب/فصل induknya dalam bahasa Arab (sama persis untuk judul-judul di bawah induk yang sama). Kosongkan kalau tidak ada.
- "title": judul mabhats dalam bahasa Arab, ringkas (2–8 kata), memakai istilah muqarrar. Kalau muqarrar punya judul sendiri, pakai judul itu.
- "anchor": 6–12 kata PERTAMA dari mabhats itu, disalin PERSIS dari teks (huruf yang sama, boleh tanpa harakat). Biasanya baris judulnya atau kalimat pertamanya. Ini dipakai untuk menemukan posisinya, jadi jangan diparafrase.
Teks berasal dari PDF dan bisa berisi salah baca: pasangan huruf terbalik (الزاكة = الزكاة، عىل = على، ابب = باب، امجلهور = الجمهور، يف = في، األعراف = الأعراف، اإلمام = الإمام) atau spasi di tengah kata (س نة = سنة). "bab" dan "title" WAJIB ditulis dengan ejaan Arab yang benar, bukan disalin dengan kesalahannya. Hanya "anchor" yang disalin persis seperti di teks.
Ukuran mabhats: satu pokok bahasan yang utuh, kira-kira 1–6 halaman. Jangan memecah tiap paragraf jadi judul; jangan pula menggabung beberapa bab jadi satu judul.
Pengantar, daftar isi, dan muqaddimah umum boleh dijadikan satu judul "مقدمة" kalau ada isinya; lewati halaman sampul/daftar isi yang tanpa isi ilmu.
Balas HANYA JSON: {"items":[{"bab":"...","title":"...","anchor":"..."}]}`;

const WRITE_PRINCIPLES = `Kamu penulis talkhis (تلخيص) muqarrar Al-Azhar untuk mahasiswa yang menghafal menjelang imtihan tahriri. Tulis SELURUHNYA dalam bahasa Arab fushah.

Prinsip:
- LENGKAP: setiap ta'rif, pembagian, syarat, rukun, hukum, masalah ijma' dan khilaf, pendapat beserta pemiliknya, dalil, angka/ukuran, pengecualian, dan faidah yang ada di sumber HARUS masuk. Yang diringkas adalah redaksinya, bukan isinya.
- Teks sumber berasal dari PDF dan bisa berisi salah baca: pasangan huruf terbalik (الزاكة = الزكاة، عىل = على، ابب = باب، امجلهور = الجمهور، يف = في، هللا = الله، األعراف = الأعراف، اإلمام = الإمام) atau spasi di tengah kata (س نة = سنة). Tulis selalu dengan ejaan yang benar, termasuk di dalam kutipan nash.
- SETIA SUMBER: gunakan HANYA isi sumber yang diberikan. Jangan menambah pendapat, dalil, nama ulama, atau hukum dari luar. Kalau sumber tidak menyebut yang rajih, jangan mengarang tarjih.
- PADAT: kalimat pendek, buang pengulangan dan uraian panjang; kira-kira 25–40% panjang sumber.
- Harakat lengkap pada nash (ayat, hadits, matan, ta'rif istilahi) dan pada istilah kunci.`;

const FORMAT_POIN = `Format (markdown, ikuti persis karena Talqeeh menampilkannya dengan gaya talkhisan):
- Jangan menulis ulang judul mabhats (sudah ditampilkan). Pakai sub-judul "#### " hanya untuk bagian yang memang ada di sumber, urut sesuai sumber, misalnya: #### النَّصّ ، #### غَرِيبُ الْأَلْفَاظِ ، #### التَّعْرِيفُ ، #### الْأَقْسَامُ ، #### الْمَسَائِلُ ، #### الْفَوَائِدُ.
- Nash yang dikutip (ayat, hadits, matan, ta'rif yang disebut kitab) ditulis di baris sendiri diawali "> " dan disalin kata per kata dari sumber.
- Setiap poin satu baris diawali "- ". Label poin ditebalkan lalu titik dua: "- **تَعْرِيفُ الزَّكَاةِ لُغَةً:** النَّمَاءُ وَالتَّطْهِيرُ."
- Kata gharib/mufradat: "- (اللَّفْظُ): مَعْنَاهُ." — lafaznya di dalam kurung di awal poin.
- Ijma': "- **أَجْمَعُوا عَلَى** ...".
- Khilaf: "- **اخْتَلَفُوا فِي ...:**" lalu pendapat-pendapatnya bernomor dengan indentasi 2 spasi:
  "  1. الْحَنَفِيَّةُ: ... ، وَدَلِيلُهُمْ: ..."
  "  2. الْجُمْهُورُ: ... ، وَدَلِيلُهُمْ: ..."
  lalu "  - **الرَّاجِحُ:** ... لِأَنَّ ..." bila sumber menyebutnya.
- Pembagian/syarat/rukun: poin berlabel lalu butir bernomor berindentasi 2 spasi.
- Gunakan "←" untuk sebab-akibat atau konsekuensi hukum.
- Tanpa tabel, tanpa pembuka atau penutup basa-basi, tanpa bahasa Indonesia.
- Terakhir, tambahkan "#### مَا يُتَوَقَّعُ فِي الِامْتِحَانِ" berisi 2–4 poin: bentuk soal yang paling mungkin dari mabhats ini (عَرِّفْ، اذْكُرْ، بَيِّنْ، قَارِنْ، مَا الدَّلِيلُ...) beserta poin jawaban yang wajib ditulis — diambil dari isi sumber.`;

/* Gaya keluaran talkhis yang bisa dipilih pengguna (t.style). Isi dan prinsipnya sama; yang berbeda hanya bentuk tulisannya. */
const FORMAT_PARAGRAF = `Format (markdown, ikuti persis karena Talqeeh menampilkannya dengan gaya talkhisan):
- Jangan menulis ulang judul mabhats (sudah ditampilkan). Pakai sub-judul "#### " untuk tiap bagian yang memang ada di sumber, urut sesuai sumber (mis. #### التَّعْرِيفُ ، #### الْأَقْسَامُ ، #### الْخِلَافُ).
- Di bawah tiap sub-judul tulis PARAGRAF prosa Arab yang padat dan bersambung, gaya syarh ringkas: kalimat utuh yang saling terhubung (فَـ، ثُمَّ، وَأَمَّا ... فَـ، لِأَنَّ). Satu paragraf 2–5 kalimat. Jangan memakai daftar berpoin "- " kecuali untuk pembagian yang lebih dari tiga bagian.
- Istilah kunci, nama pendapat, dan hukum ditebalkan dengan **...**.
- Nash yang dikutip (ayat, hadits, matan, ta'rif yang disebut kitab) ditulis di baris sendiri diawali "> " dan disalin kata per kata dari sumber.
- Khilaf ditulis dalam paragraf: sebut tiap pendapat beserta pemilik dan dalilnya, lalu yang rajih bila sumber menyebutnya.
- Tanpa tabel, tanpa pembuka atau penutup basa-basi, tanpa bahasa Indonesia.
- Terakhir, tambahkan "#### مَا يُتَوَقَّعُ فِي الِامْتِحَانِ" berisi 2–4 poin "- ": bentuk soal yang paling mungkin dari mabhats ini beserta poin jawaban yang wajib ditulis — diambil dari isi sumber.`;

const FORMAT_TANYA = `Format (markdown, ikuti persis karena Talqeeh menampilkannya dengan gaya talkhisan):
- Jangan menulis ulang judul mabhats (sudah ditampilkan). Susun SELURUH isi sumber sebagai rangkaian SOAL-JAWAB gaya imtihan tahriri Al-Azhar, urut sesuai sumber.
- Tiap soal ditulis sebagai sub-judul: "#### س: ..." diawali kata kerja soal (عَرِّفْ، اُذْكُرْ، بَيِّنْ، عَلِّلْ، قَارِنْ بَيْنَ، مَا الدَّلِيلُ عَلَى، مَا حُكْمُ).
- Jawabannya di bawahnya, diawali "ج:" lalu ringkas dan lengkap: kalau jawabannya bercabang, pakai poin "- " berlabel tebal seperti "- **الْقَوْلُ الْأَوَّلُ:** ...".
- Nash yang dikutip ditulis di baris sendiri diawali "> " dan disalin kata per kata dari sumber.
- Setiap ta'rif, pembagian, syarat, hukum, khilaf, dan dalil di sumber harus tertanya: lebih baik banyak soal pendek daripada satu soal yang menelan semuanya. Biasanya 4–10 soal per mabhats.
- Tanpa tabel, tanpa pembuka atau penutup basa-basi, tanpa bahasa Indonesia, dan tanpa bagian "ما يتوقع في الامتحان" (seluruh talkhis sudah berbentuk soal).`;

/* Gaya malzamah Azhar (ملخص شامل): bagian bernomor أولًا/ثانيًا, poin bertingkat, dan tabel untuk perbandingan. */
const FORMAT_MULAKHKHAS = `Format (markdown, ikuti persis karena Talqeeh menampilkannya dengan gaya ملخص شامل):
- Jangan menulis ulang judul mabhats (sudah ditampilkan). Bagi isi sumber menjadi bagian-bagian urut sesuai sumber, tiap bagian memakai sub-judul bernomor urut: "#### أَوَّلًا: ..." ، "#### ثَانِيًا: ..." ، "#### ثَالِثًا: ..." dan seterusnya. Nama bagian jelas dan khusus, mis. "#### أَوَّلًا: تَعْرِيفُ الْقَوَاعِدِ".
- Di bawah sub-judul boleh ada 1–2 kalimat pengantar yang berisi ilmu dari sumber (bukan basa-basi), lalu poin-poinnya.
- Poin utama bernomor: "1. **الْعُنْوَانُ:** شَرْحُهُ بِجُمْلَةٍ أَوْ جُمْلَتَيْنِ." Rincian di bawahnya diawali "- " dengan indentasi 3 spasi, dan rincian dari rincian itu (contoh, dalil) diawali "- " dengan indentasi 6 spasi. Paling dalam tiga tingkat. Label selalu ditebalkan lalu titik dua.
- Penjelasan harus bisa dipahami tanpa membuka kitab: sebut alasan (لِأَنَّ) dan contoh ("- **مِثَالٌ:** ...") bila ada di sumber.
- Syarh ta'rif: tiap qayd satu rincian, "- **(الْقَيْدُ):** قَيْدٌ يُخْرِجُ ...".
- Khilaf: tiap pendapat satu rincian berlabel pemiliknya, dalilnya di tingkat bawahnya, lalu "- **الرَّاجِحُ:** ..." hanya bila sumber menyebutnya.
- TABEL: bila sumber membandingkan dua hal atau lebih dari beberapa segi (perbedaan istilah, mazhab, kitab dan pengarangnya), tulis sebagai tabel markdown: baris pertama judul kolom dengan kolom pertama "وَجْهُ الْمُقَارَنَةِ" (atau nama yang sesuai), baris kedua "|---|---|", lalu satu segi per baris. Paling banyak 5 kolom, isi sel singkat, tanpa "|" dan tanpa poin di dalam sel. Isi yang sudah ada di tabel tidak diulang sebagai poin. Jangan membuat tabel untuk isi yang bukan perbandingan.
- Nash yang dikutip (ayat, hadits, matan, ta'rif yang disebut kitab) ditulis di baris sendiri diawali "> " dan disalin kata per kata dari sumber. Potongan nash yang pendek boleh di dalam poin, diapit «...».
- Tanpa garis pemisah, tanpa pembuka atau penutup basa-basi, tanpa bahasa Indonesia.
- Terakhir, tambahkan "#### مَا يُتَوَقَّعُ فِي الِامْتِحَانِ" (tanpa nomor urut) berisi 2–4 poin "- ": bentuk soal yang paling mungkin dari mabhats ini beserta poin jawaban yang wajib ditulis — diambil dari isi sumber.`;

export const TALKHIS_STYLES = ['poin', 'mulakhkhas', 'paragraf', 'tanya'];
const FORMATS = { poin: FORMAT_POIN, mulakhkhas: FORMAT_MULAKHKHAS, paragraf: FORMAT_PARAGRAF, tanya: FORMAT_TANYA };
export const writePrompt = (style = 'poin') => WRITE_PRINCIPLES + '\n\n' + (FORMATS[style] || FORMAT_POIN);


const sourceMessage = (set, topic, src) =>
  `المقرر: ${set.title}\n${topic.bab ? `الباب: ${topic.bab}\n` : ''}المبحث: ${topic.title}\n\nنص المصدر (لخِّص هذا فقط):\n${src}`;

export const CHECK_PROMPT = `Kamu pemeriksa talkhis muqarrar Al-Azhar. Bandingkan TALKHIS dengan SUMBER-nya.
Periksa dua hal:
1. Poin ilmu di SUMBER yang tidak ada di TALKHIS: ta'rif, pembagian, syarat/rukun, hukum, masalah ijma'/khilaf, pendapat & pemiliknya, dalil, angka/ukuran, pengecualian. Abaikan contoh tambahan, pengulangan, dan gaya bahasa.
2. Isi TALKHIS yang tidak didukung SUMBER atau bertentangan dengannya (pendapat salah pemilik, angka salah, dalil yang tidak ada di sumber, tarjih karangan sendiri).
"score": 0–100 = seberapa lengkap TALKHIS mencakup poin penting SUMBER (100 = tidak ada yang terlewat).
"missing" dan "wrong": masing-masing maksimal 8 butir, tiap butir satu kalimat Arab singkat yang menyebut poinnya dengan jelas (supaya bisa dilengkapi). Kosongkan kalau tidak ada.
Balas HANYA JSON: {"score":0,"missing":["..."],"wrong":["..."]}`;

const completeAsk = (cov) => `هذا تلخيصك السابق لهذا المبحث. راجعه على نص المصدر وأعد كتابته كاملًا بالتنسيق نفسه:
- احتفظ بكل ما هو صحيح.${cov?.missing?.length ? `
- أضف هذه النقاط الناقصة في مواضعها المناسبة:
${cov.missing.map(m => `  • ${m}`).join('\n')}` : ''}${cov?.wrong?.length ? `
- صحِّح هذه الأخطاء وفق المصدر أو احذفها:
${cov.wrong.map(m => `  • ${m}`).join('\n')}` : ''}
- لا تضف شيئًا من خارج المصدر.
اكتب التلخيص الكامل المعدَّل فقط.`;

/* Latihan per judul (untuk PDF & dibaca di tab Talkhis): soal tahriri + benar/salah, HANYA dari isi talkhis judul itu. */
export const EXERCISE_PROMPT = `Kamu pembuat soal latihan imtihan Al-Azhar. Dari TALKHIS satu mabhats berikut, buat latihan berbahasa Arab fushah.
- "tahriri": 2–3 soal tulis gaya imtihan Azhar, diawali kata kerja soal (عَرِّفْ، اذْكُرْ، بَيِّنْ، عَلِّلْ، قَارِنْ بَيْنَ، مَا الدَّلِيلُ عَلَى). Tiap soal punya "a": 2–5 poin jawaban singkat yang wajib ada.
- "tf": 4–5 pernyataan untuk dijawab صح أو خطأ, kira-kira separuh benar dan separuh salah. Pernyataan yang salah dibuat masuk akal (mis. pendapat ditukar pemiliknya, angka diubah, syarat dibalik) dan "fix" berisi pembetulannya dalam satu kalimat; untuk pernyataan benar "fix" kosong.
Semua soal dan jawaban HANYA dari isi talkhis; jangan menambah informasi dari luar. Beri harakat pada istilah kunci.
Balas HANYA JSON: {"tahriri":[{"q":"...","a":["...","..."]}],"tf":[{"s":"...","ok":true,"fix":""}]}`;

/* Terjemah talkhis satu judul ke bahasa Indonesia (tab Talkhis → Terjemah). Model hemat; hasil disimpan per judul. */
// Versi format terjemah. Terjemah lama (tanpa fmt / fmt lain) boleh diterjemahkan ulang tanpa memakai jatah ulang.
export const TRANSLATE_FMT = 2;
export const TRANSLATE_PROMPT = `Kamu penerjemah talkhis muqarrar Al-Azhar untuk mahasiswa Indonesia. Terjemahkan TALKHIS berbahasa Arab berikut ke bahasa Indonesia yang enak dibaca di HP dan mudah dipahami, tanpa mengurangi isinya.

FORMAT (Markdown, wajib diikuti):
- Bab (## ﴿ … ﴾) → "## " + nama bab. Judul mabhats (###) → "### " + judul Indonesia. Pakai huruf biasa (awal kata kapital), JANGAN huruf kapital semua, tanpa garis bawah atau hiasan.
- Tiap bagian (التعريف، المسائل، الغريب، الفوائد، ما يتوقع في الامتحان, dan sejenisnya) → "#### " + nama bagian yang singkat dalam bahasa Indonesia, mis. Definisi, Masalah-masalah, Kosakata sulit, Faedah, Perkiraan soal imtihan.
- Isi bagian berupa poin "- ": satu gagasan per poin, kalimat pendek (±25 kata). Pendapat ulama/mazhab: "- **Jumhur:** …", "- **Hanafiyah:** …". Perbedaan pendapat bernomor tetap "1.", "2.".
- Kutipan (baris ">", biasanya ta'rif/nash) → tulis satu kutipan "> …" berisi HANYA terjemah Indonesia yang mengalir sebagai satu kalimat utuh. Jangan menyalin teks Arabnya dan jangan menyelipkan potongan Arab di dalamnya (teks Arabnya sudah ada di talkhis Arab).
- Tabel tetap tabel Markdown dengan baris dan kolom yang sama; isi selnya diterjemahkan.
- Bagian perkiraan soal imtihan: tanda "←" di Arab dipisah jelas: "- **Soal:** … → Jawaban: …".
- Cetak tebal hanya untuk istilah kunci atau label ("**Jumhur:**"), jangan satu kalimat penuh.
- Mulai langsung dari judul pertama, tanpa pengantar seperti "Ringkasan:" atau "Pembahasan:".

ISI:
- Setia pada isi: jangan menambah, membuang, atau meringkas poin; urutan poin sama. Susun kalimat yang natural dalam bahasa Indonesia baku (bukan kata per kata) yang mudah dipahami mahasiswa.
- Istilah penting: terjemah Indonesia dulu, lalu istilah Arabnya dalam kurung hanya pada kemunculan pertama, mis. "analogi (القياس)". Jangan menaruh teks Arab panjang di tengah kalimat.
- Ayat Al-Qur'an dan hadits yang dikutip: biarkan teks Arabnya di baris sendiri, lalu terjemahannya di baris berikutnya dalam tanda kutip.
- Nama ulama, kitab, dan mazhab ditulis dengan ejaan Indonesia yang lazim (mis. Imam Syafi'i, Hanafiyah, Jumhur).
Balas HANYA terjemahannya dalam Markdown.`;
export const MAX_TRANSLATES = 3;
// Kunci isi: terjemah lama tidak berlaku bila talkhisnya ditulis ulang atau dilanjutkan.
export const translationKey = (topic) => `${topic.writes || 0}.${topic.continues || 0}.${String(topic.text || '').length}`;

const CONTINUE_ASK = 'تَوَقَّفَ تلخيصك قبل أن يكتمل. أكمِل مباشرةً من بعد السطر الأخير بالتنسيق نفسه، دون تكرار ما كُتب. إن كان التلخيص قد اكتمل فاكتب فقط: [تم]';

/* ── Data ── */

export const cleanTalkhis = (t) => (t && typeof t === 'object' && Array.isArray(t.topics) ? t : null);

// Bentuk yang dikirim ke browser: tanpa catatan pemetaan mentah.
export const publicTalkhis = (t) => {
  if (!t) return null;
  const { raw, ...rest } = t;
  return rest;
};

/* Materi yang sudah berbentuk talkhis punya daftar judul sendiri ("## " bab, "### " pembahasan): dibaca langsung, tanpa AI, jadi
   urutannya persis dan tidak ada yang terlewat. null = bukan talkhis, dipetakan AI seperti biasa. */
export const headingItems = (content) => {
  if (!isTalkhisMd(content)) return null;
  const items = [];
  let bab = '', babAt = null;
  for (const m of content.matchAll(/^(##|###) +(.+?)\s*$/gm)) {
    const name = m[2].replace(/\*\*/g, '').replace(/^﴿\s*|\s*﴾$/g, '').trim();
    if (m[1] === '##') { bab = name; babAt = m.index; continue; }
    // Judul pertama sebuah bab mulai dari baris nama babnya.
    items.push({ bab, title: name, at: babAt ?? m.index });
    babAt = null;
  }
  return items.length ? items : null;
};

// Ubah hasil pemetaan semua bagian menjadi daftar judul dengan batas sumber yang pasti.
export const buildTopics = (content, raw) => {
  const index = buildIndex(content);
  const found = [];
  let from = 0;
  for (const part of raw) {
    const items = Array.isArray(part.items) ? part.items : [];
    items.forEach((it, k) => {
      const title = clip(it.title, 80);
      if (!title) return;
      if (Number.isInteger(it.at)) { found.push({ bab: clip(it.bab, 80), title, start: it.at }); from = it.at + 1; return; }
      let at = locate(index, it.anchor, from);
      // Anchor tidak ketemu: perkirakan dari urutannya di dalam bagian itu.
      if (at == null) at = Math.max(from, Math.round(part.start + ((k + 0.5) / Math.max(1, items.length)) * (part.end - part.start)));
      at = Math.max(from, lineStart(content, at));
      found.push({ bab: clip(it.bab, 80), title, start: at });
      from = at + 1;
    });
  }
  if (!found.length) found.push({ bab: '', title: 'المادة كاملة', start: 0 });
  found[0].start = 0;
  // Batas: dari awal judul sampai awal judul berikutnya.
  let topics = found.map((t, i) => ({ ...t, end: i + 1 < found.length ? found[i + 1].start : content.length }))
    .filter(t => t.end > t.start);
  // Judul berurutan yang sama → satu.
  topics = topics.reduce((acc, t) => {
    const prev = acc[acc.length - 1];
    if (prev && normalize(prev.title) === normalize(t.title)) { prev.end = t.end; return acc; }
    acc.push(t); return acc;
  }, []);
  // Terlalu pendek → gabung ke sebelumnya (atau ke berikutnya untuk yang pertama).
  for (let i = 0; i < topics.length && topics.length > 1;) {
    if (topics[i].end - topics[i].start >= TOPIC_MIN_CHARS) { i++; continue; }
    if (i > 0) { topics[i - 1].end = topics[i].end; topics.splice(i, 1); }
    else { topics[1].start = topics[0].start; topics.splice(0, 1); }
  }
  // Terlalu panjang → pecah di batas paragraf.
  const split = [];
  for (const t of topics) {
    const len = t.end - t.start;
    if (len <= TOPIC_MAX_CHARS) { split.push(t); continue; }
    const pieces = splitChunks(content.slice(t.start, t.end), Math.ceil(len / Math.ceil(len / TOPIC_MAX_CHARS)) + 500);
    let cursor = t.start;
    pieces.forEach((p, k) => {
      const head = p.slice(0, 40);
      const at = k === 0 ? t.start : Math.max(cursor, content.indexOf(head, cursor));
      split.push({ ...t, title: `${t.title} (${(k + 1).toLocaleString('ar-EG')})`, start: at < 0 ? cursor : at, end: t.end });
      cursor = (at < 0 ? cursor : at) + 1;
    });
  }
  for (let i = 0; i < split.length - 1; i++) split[i].end = split[i + 1].start;
  // Terlalu banyak judul → gabungkan pasangan bersebelahan (dalam bab yang sama) yang paling pendek.
  while (split.length > TALKHIS_MAX_TOPICS) {
    let best = -1, size = Infinity;
    for (let i = 1; i < split.length; i++) {
      const s = (split[i].end - split[i - 1].start) + (split[i].bab === split[i - 1].bab ? 0 : 1e9);
      if (s < size) { size = s; best = i; }
    }
    split[best - 1].end = split[best].end;
    split[best - 1].title = `${split[best - 1].title} — ${split[best].title}`.slice(0, 120);
    split.splice(best, 1);
  }
  return split.map(t => ({
    id: newId(), bab: t.bab, title: t.title, start: t.start, end: t.end,
    status: 'empty', text: '', writes: 0, checks: 0, continues: 0, partial: false, coverage: null, model: null, skip: false,
  }));
};

export const topicSource = (content, topic) => content.slice(topic.start, topic.end).trim();

/* ── Handler ── */

/* deps: fungsi dari api/ai-partner.js (supaya kuota, tier, dan penyimpanan memakai aturan yang sama). */
export async function handleTalkhis(ctx, body, res, deps) {
  const { getOwnedSet, saveTalkhis, takeQuota, quotaExceeded, upgradeRequired, getTrialSetId, trialGateOpen, trialGateClosed,
    consumeQuota, resolveModels, requestAI, callAIJson, runAI, sendResult, findSharedTalkhis, talkhisFee } = deps;
  const op = String(body.op || '');
  const set = await getOwnedSet(ctx.code, body.set_id, 'id,title,content,talkhis');
  if (!set) {
    // Kolom talkhis belum ada (migrasi belum dijalankan) membuat query di atas gagal; bedakan dari materi yang memang tidak ada.
    if (await getOwnedSet(ctx.code, body.set_id, 'id')) {
      return res.status(503).json({ ok: false, error: 'Fitur talkhis belum aktif di server (migrasi database belum dijalankan).' });
    }
    return res.status(404).json({ ok: false, error: 'Materi tidak ditemukan' });
  }
  let t = cleanTalkhis(set.talkhis);
  const trial = ctx.tier !== 'pro';
  if (trial) {
    const tr = await getTrialSetId(ctx.code);
    if (tr.setId !== set.id) return upgradeRequired(res, 'trial_set', 'Coba gratis hanya berlaku untuk materi pertamamu. Berlangganan untuk membuat talkhis di materi ini.');
  }
  const done = (data = {}) => res.status(200).json({ ok: true, talkhis: publicTalkhis(t), ...data });
  const topicOf = () => t?.topics.find(x => x.id === body.topic_id);

  /* Pemetaan: satu bagian per request. Kuota diambil di langkah pertama. */
  if (op === 'map') {
    const chunks = splitChunks(set.content, TALKHIS_MAP_CHUNK);
    if (!t) {
      // Teks persis sama dengan materi sumbangan yang sudah diterima: pakai talkhisnya, tanpa AI dan tanpa memotong jatah.
      const shared = findSharedTalkhis ? await findSharedTalkhis(set.content) : null;
      if (shared) {
        t = shared;
        await saveTalkhis(ctx.code, set.id, t);
        return done({ shared: true });
      }
      if (trial) {
        if (!(await trialGateOpen())) return trialGateClosed(res);
      } else {
        const over = await takeQuota(ctx, 'talkhis');
        if (over) return quotaExceeded(res, 'talkhis', over, ctx);
      }
      t = { v: 1, stage: 'map', map_step: 0, map_steps: chunks.length, raw: [], topics: [], created_at: new Date().toISOString() };
    }
    if (t.stage !== 'map') return done();
    const ready = t.map_step === 0 ? headingItems(set.content) : null;
    if (ready) {
      t = { ...t, map_step: t.map_steps, raw: [], stage: 'outline', topics: buildTopics(set.content, [{ start: 0, end: set.content.length, items: ready }]) };
      await saveTalkhis(ctx.code, set.id, t);
      return done();
    }
    // Posisi tiap bagian di teks asli (untuk perkiraan bila anchor tidak ketemu).
    let cursor = 0;
    const spans = chunks.map(c => {
      const head = c.slice(0, 60);
      const at = Math.max(cursor, set.content.indexOf(head, cursor));
      cursor = at + c.length;
      return { start: at, end: Math.min(set.content.length, at + c.length) };
    });
    const step = t.map_step;
    const last = t.raw[t.raw.length - 1]?.items?.slice(-1)[0];
    const models = await resolveModels();
    const out = await callAIJson({
      system: mapPrompt(step + 1, chunks.length, last?.bab, last?.title),
      messages: [{ role: 'user', content: `${set.title}\n\nالجزء ${step + 1}:\n${chunks[step]}` }],
      maxTokens: 3000, model: models.default, temperature: 0,
    });
    const items = (Array.isArray(out?.items) ? out.items : []).slice(0, 60)
      .map(it => ({ bab: clipName(it?.bab, 80), title: clipName(it?.title, 80), anchor: clip(it?.anchor, 160) }))
      .filter(it => it.title);
    t.raw.push({ ...spans[step], items });
    t.map_step = step + 1;
    if (t.map_step >= chunks.length) {
      t.topics = buildTopics(set.content, t.raw);
      t.raw = [];
      t.stage = 'outline';
    }
    await saveTalkhis(ctx.code, set.id, t);
    return done();
  }

  if (!t || t.stage === 'map') return res.status(400).json({ ok: false, error: 'Petakan mabahits dulu.' });

  /* Pesan (bayar di muka) harga tetap judul-judul yang akan ditulis. Tanpa AI. Judul yang sudah dibayar tidak dipotong lagi
     saat ditulis/dicek/dilengkapi, jadi "Tulis semua" pasti bisa selesai. partial: pesan sebanyak saldo mampu (dari judul pertama). */
  if (op === 'reserve') {
    const per = trial || !talkhisFee ? 0 : await talkhisFee.per();
    if (!(per > 0)) return done({ reserved: 0, fee: 0, metered: false });
    const balance = await talkhisFee.balance();
    if (balance == null) return res.status(503).json({ ok: false, error: 'Tidak bisa memeriksa saldo token sekarang. Coba lagi sebentar.' });
    const plan = planReservation(t, { per, balance, partial: body.partial === true, limit: Math.max(0, Math.floor(Number(body.limit) || 0)),
      ids: Array.isArray(body.ids) ? body.ids.slice(0, 80).map(String) : null });
    if (!plan.ok) {
      return res.status(429).json({ ok: false, error: 'quota', scope: 'tokens', tokens: { balance: plan.balance }, need: plan.need, per, count: plan.count, affordable: plan.affordable,
        message: `Talkhis ${plan.count} judul butuh ${plan.need.toLocaleString('id-ID')} token (${per.toLocaleString('id-ID')} per judul), yang bisa dipakai sekarang ${plan.balance.toLocaleString('id-ID')} (saldo, dibatasi batas pemakaian harian). Isi token dulu, atau tulis sebagian judul saja.` });
    }
    if (!plan.count) return done({ reserved: 0, fee: 0, metered: true });
    const after = await talkhisFee.charge(plan.fee);
    // Potongan gagal dicatat → jangan menandai lunas, supaya judul tidak ditulis gratis saat database bermasalah.
    if (!after) return res.status(503).json({ ok: false, error: 'Pembayaran token belum tercatat. Coba lagi sebentar.' });
    const ids = new Set(plan.ids);
    t.topics.forEach(x => { if (ids.has(x.id)) x.paid = true; });
    await saveTalkhis(ctx.code, set.id, t);
    return done({ reserved: plan.count, fee: plan.fee, per, balance: Math.max(0, after.balance), metered: true });
  }

  /* Gaya tulisan talkhis (poin / paragraf / soal-jawab) untuk judul yang ditulis berikutnya. Tanpa AI. */
  if (op === 'style') {
    if (!TALKHIS_STYLES.includes(body.style)) return res.status(400).json({ ok: false, error: 'Gaya tidak dikenal' });
    t.style = body.style;
    await saveTalkhis(ctx.code, set.id, t);
    return done();
  }

  /* Merapikan daftar judul (tanpa AI). */
  if (op === 'edit') {
    const i = t.topics.findIndex(x => x.id === body.topic_id);
    if (i < 0) return res.status(404).json({ ok: false, error: 'Judul tidak ditemukan' });
    const topic = t.topics[i];
    if (body.edit === 'rename') {
      const title = clip(body.title, 120);
      if (!title) return res.status(400).json({ ok: false, error: 'Judul kosong' });
      topic.title = title;
    } else if (body.edit === 'rename-bab') {
      // Semua judul berurutan yang ada di bab yang sama dengan judul ini ikut diganti.
      const bab = clip(body.title, 80).replace(/^﴿\s*|\s*﴾$/g, '');
      if (!bab) return res.status(400).json({ ok: false, error: 'Nama bab kosong' });
      const old = topic.bab || '';
      let a = i, b = i;
      while (a > 0 && (t.topics[a - 1].bab || '') === old) a--;
      while (b < t.topics.length - 1 && (t.topics[b + 1].bab || '') === old) b++;
      for (let k = a; k <= b; k++) t.topics[k].bab = bab;
    } else if (body.edit === 'skip') {
      topic.skip = !topic.skip;
    } else if (body.edit === 'skip-bab') {
      // Lewati (atau pakai lagi) semua judul berurutan dalam bab yang sama dengan judul ini.
      const want = body.skip !== false;
      const bab = topic.bab || '';
      let a = i, b = i;
      while (a > 0 && (t.topics[a - 1].bab || '') === bab) a--;
      while (b < t.topics.length - 1 && (t.topics[b + 1].bab || '') === bab) b++;
      for (let k = a; k <= b; k++) t.topics[k].skip = want;
    } else if (body.edit === 'merge-prev') {
      if (i === 0) return res.status(400).json({ ok: false, error: 'Judul pertama tidak bisa digabung ke atas' });
      const prev = t.topics[i - 1];
      if (topic.end - prev.start > TOPIC_MAX_CHARS * 1.6) return res.status(400).json({ ok: false, error: 'Gabungannya terlalu panjang untuk satu talkhis.' });
      // Talkhis yang sudah ada tidak berlaku lagi karena sumbernya berubah; jatah tulis tetap terhitung.
      prev.end = topic.end;
      delete prev.reading_guide;
      prev.status = 'empty'; prev.text = ''; prev.coverage = null; prev.partial = false; prev.continues = 0; prev.translation = null; prev.bagan = null;
      prev.writes = Math.max(prev.writes, topic.writes);
      prev.checks = Math.max(prev.checks, topic.checks);
      t.topics.splice(i, 1);
    } else return res.status(400).json({ ok: false, error: 'Perubahan tidak dikenal' });
    await saveTalkhis(ctx.code, set.id, t);
    return done();
  }

  // Petakan ulang dari awal (pelanggan saja; pemetaan berikutnya memakai kuota baru).
  if (op === 'reset') {
    if (trial) return upgradeRequired(res, 'talkhis_reset', 'Coba gratis hanya bisa memetakan sekali. Berlangganan untuk memetakan ulang.');
    await saveTalkhis(ctx.code, set.id, null);
    t = null;
    return done();
  }

  const topic = topicOf();
  if (!topic) return res.status(404).json({ ok: false, error: 'Judul tidak ditemukan' });
  const src = topicSource(set.content, topic);
  if (op === 'guided-reading') {
    const source = set.content.slice(topic.start, topic.end);
    const key = readingKey(source);
    if (topic.reading_guide?.key === key) return done({ topic_id: topic.id });
    if (topic.skip) return res.status(400).json({ ok: false, error: 'Aktifkan kembali judul ini dulu.' });
    const segments = readingSegments(source, set.content.slice(0, topic.start), { split: !isTalkhisMd(set.content) });
    const readable = segments.filter(s => s.status !== 'belum terbaca');
    if (!readable.length) return res.status(400).json({ ok: false, error: 'Teks sumber bagian ini belum terbaca.' });
    if (trial && !(await trialGateOpen())) return trialGateClosed(res);
    if (!(await consumeQuota(ctx.code, 'talkhis_guide', trial ? 2 : 40))) return res.status(429).json({ ok: false, error: 'Batas Baca Terarah hari ini tercapai.' });
    const models = await resolveModels();
    const input = readable.map(s => ({ id: s.start, text: source.slice(s.start, s.end) }));
    const raw = await callAIJson({ system: readingPrompt(set.content),
      messages: [{ role: 'user', content: JSON.stringify(input) }], model: models.default, maxTokens: 12000, temperature: 0.2 });
    const guide = buildReadingGuide(raw, segments, isTalkhisMd(set.content));
    if (!guide) return res.status(502).json({ ok: false, error: 'Penjelasan belum mencakup semua bagian sumber. Coba lagi.' });
    const fresh = await getOwnedSet(ctx.code, set.id, 'id,content,talkhis');
    t = cleanTalkhis(fresh?.talkhis);
    const current = topicOf();
    if (!current || current.skip || current.start !== topic.start || current.end !== topic.end || readingKey(fresh.content.slice(current.start, current.end)) !== key) {
      return res.status(409).json({ ok: false, error: 'Bagian muqarrar berubah. Buka ulang materi lalu coba lagi.' });
    }
    if (current.reading_guide?.key !== key) {
      current.reading_guide = { ...guide, key, format: READING_FORMAT };
      await saveTalkhis(ctx.code, set.id, t);
    }
    return done({ topic_id: topic.id });
  }
  const models = await resolveModels();

  /* Menulis: baru, melengkapi (pakai hasil cek), atau melanjutkan yang terpotong. */
  if (op === 'write') {
    const mode = ['new', 'complete', 'continue'].includes(body.mode) ? body.mode : 'new';
    if (mode === 'continue') {
      if (!topic.partial || !topic.text) return res.status(400).json({ ok: false, error: 'Talkhis ini sudah lengkap.' });
      if (topic.continues >= MAX_CONTINUES) return res.status(400).json({ ok: false, error: 'Talkhis ini terlalu panjang untuk dilanjutkan lagi.' });
    } else {
      if (topic.writes >= MAX_WRITES) {
        return res.status(429).json({ ok: false, error: `Judul ini sudah ditulis ${MAX_WRITES}x. Talkhis yang ada tetap bisa dicek dan diunduh.` });
      }
      if (mode === 'complete' && (!topic.text || !topic.coverage)) return res.status(400).json({ ok: false, error: 'Cek kelengkapannya dulu.' });
      if (trial) {
        const written = t.topics.filter(x => x.writes > 0).length;
        if (topic.writes === 0 && written >= TRIAL_TOPICS) {
          return upgradeRequired(res, 'talkhis_trial', `Coba gratis bisa membuat talkhis ${TRIAL_TOPICS} judul. Berlangganan AI Partner untuk men-talkhis seluruh muqarrar.`);
        }
        if (!(await trialGateOpen())) return trialGateClosed(res);
        if (!(await consumeQuota(ctx.code, 'talkhis_trial', 6))) {
          return upgradeRequired(res, 'talkhis_trial', 'Jatah coba talkhis gratis sudah terpakai. Berlangganan AI Partner untuk melanjutkan.');
        }
      } else if (!(await consumeQuota(ctx.code, 'talkhis_write', 120))) {
        return res.status(429).json({ ok: false, error: 'Batas wajar talkhis hari ini tercapai. Lanjutkan besok, ya.' });
      }
    }
    // Judul yang ditulis satu per satu (tanpa "Tulis semua"): harga tetapnya dipotong saat pertama kali ditulis, lalu langkah lain gratis.
    if (!trial && mode === 'new' && !topic.text && !topic.paid && talkhisFee) {
      const per = await talkhisFee.per();
      if (per > 0) {
        const balance = await talkhisFee.balance();
        if (balance == null) return res.status(503).json({ ok: false, error: 'Tidak bisa memeriksa saldo token sekarang. Coba lagi sebentar.' });
        if (balance < per) {
          return res.status(429).json({ ok: false, error: 'quota', scope: 'tokens', tokens: { balance: Math.max(0, balance) }, need: per, per, count: 1,
            message: `Judul ini butuh ${per.toLocaleString('id-ID')} token, yang bisa dipakai sekarang ${Math.max(0, balance).toLocaleString('id-ID')} (saldo, dibatasi batas pemakaian harian). Isi token, atau lanjutkan besok.` });
        }
        const after = await talkhisFee.charge(per);
        if (!after) return res.status(503).json({ ok: false, error: 'Pembayaran token belum tercatat. Coba lagi sebentar.' });
        topic.paid = true;
        await saveTalkhis(ctx.code, set.id, t);   // disimpan sekarang: kalau AI gagal, percobaan berikutnya tidak membayar lagi
      }
    }
    const base = [{ role: 'user', content: sourceMessage(set, topic, src) }];
    const messages = mode === 'new' ? base
      : mode === 'complete' ? [...base, { role: 'assistant', content: topic.text }, { role: 'user', content: completeAsk(topic.coverage) }]
      : [...base, { role: 'assistant', content: topic.text }, { role: 'user', content: CONTINUE_ASK }];
    /* Draf & lengkapi pertama memakai model hemat; Sonnet hanya untuk judul yang masih lemah setelah itu (lihat
       needsStrongComplete). Dulu tiap lengkapi memakai Sonnet: 69% biaya talkhis di ai_cost_log Okt–Nov 2026.
       Lanjutan memakai model yang sama dengan tulisan yang dilanjutkan. */
    const strong = mode === 'complete' && needsStrongComplete(topic, t.strong_used || 0);
    // Tulisan lama dengan peran 'arabic' (Sonnet) dilanjutkan oleh model kuat talkhis yang baru.
    const prevRole = topic.write_role === 'arabic' ? 'talkhisStrong' : (topic.write_role || 'default');
    const role = mode === 'continue' ? prevRole : strong ? 'talkhisStrong' : 'default';
    const writeModel = models[role] || models.default;
    const { out, stream, failed } = await runAI(body, res, {
      system: writePrompt(t.style), messages, maxTokens: WRITE_TOKENS, model: writeModel, timeLimitMs: WRITE_TIME_MS,
      thinking: DRAFT_THINKING,
    });
    if (failed) return;
    let text;
    if (mode === 'continue') {
      const finished = /^\s*\[تم\]\s*$/.test(out.text);
      const more = out.text.replace(/\[تم\]\s*$/, '').trim();
      text = finished || !more ? topic.text : `${topic.text.trimEnd()}\n${more}`;
      topic.continues += 1;
      topic.partial = !finished && !!out.truncated && topic.continues < MAX_CONTINUES;
    } else {
      text = out.text.trim();
      topic.writes += 1;
      topic.completes = mode === 'complete' ? (topic.completes || 0) + 1 : 0;
      if (strong) t.strong_used = (t.strong_used || 0) + 1;
      topic.write_role = role;
      topic.continues = 0;
      topic.partial = !!out.truncated;
      topic.coverage = null;
      topic.exercises = null; // isi berubah → latihan lama tidak berlaku
      topic.translation = null; topic.tr_count = 0;
      topic.bagan = null; topic.bagan_count = 0;
    }
    // Baris terakhir yang terpotong dibuang supaya lanjutan mulai dari baris utuh.
    if (topic.partial) { const cut = text.lastIndexOf('\n'); if (cut > text.length * 0.5) text = text.slice(0, cut).trimEnd(); }
    topic.text = text.slice(0, 40000);
    topic.status = 'done';
    topic.model = out.model;
    await saveTalkhis(ctx.code, set.id, t);
    return sendResult(res, stream, { talkhis: publicTalkhis(t), topic_id: topic.id });
  }

  /* Latihan (tahriri + benar/salah) dari isi talkhis judul ini. Model hemat; dibatasi per judul & per hari. */
  if (op === 'exercise') {
    if (!topic.text) return res.status(400).json({ ok: false, error: 'Tulis talkhisnya dulu.' });
    if ((topic.ex_count || 0) >= 3) return res.status(429).json({ ok: false, error: 'Latihan judul ini sudah dibuat ulang beberapa kali.' });
    if (!(await consumeQuota(ctx.code, 'talkhis_ex', 300))) return res.status(429).json({ ok: false, error: 'Batas wajar pembuatan latihan hari ini tercapai.' });
    const r = await callAIJson({
      system: EXERCISE_PROMPT,
      messages: [{ role: 'user', content: `المبحث: ${topic.title}\n\nالتلخيص:\n${topic.text}` }],
      maxTokens: 2200, model: models.default, temperature: 0.3,
    });
    const tahriri = (Array.isArray(r?.tahriri) ? r.tahriri : [])
      .map(q => ({ q: clip(q?.q, 300), a: (Array.isArray(q?.a) ? q.a : []).map(s => clip(s, 240)).filter(Boolean).slice(0, 6) }))
      .filter(q => q.q && q.a.length).slice(0, 4);
    const tf = (Array.isArray(r?.tf) ? r.tf : [])
      .map(s => ({ s: clip(s?.s, 300), ok: s?.ok === true || s?.ok === 'true', fix: clip(s?.fix, 240) }))
      .filter(s => s.s).slice(0, 6);
    if (!tahriri.length && !tf.length) throw new Error('AI gagal membuat latihan yang valid');
    topic.exercises = { tahriri, tf, at: new Date().toISOString() };
    topic.ex_count = (topic.ex_count || 0) + 1;
    await saveTalkhis(ctx.code, set.id, t);
    return done({ topic_id: topic.id });
  }

  /* Terjemah talkhis judul ini ke bahasa Indonesia. Terjemah yang masih cocok dengan isinya dipakai lagi tanpa AI. */
  if (op === 'translate') {
    if (!topic.text || topic.partial) return res.status(400).json({ ok: false, error: 'Selesaikan talkhis judul ini dulu.' });
    const key = translationKey(topic);
    // Terjemah lama (format sebelum TRANSLATE_FMT) boleh dibuat ulang atas permintaan pemakai, tanpa menambah hitungan ulang.
    const legacy = !!topic.translation?.text && topic.translation.fmt !== TRANSLATE_FMT;
    const redo = body.refresh === true && legacy;
    if (!redo && topic.translation?.key === key && topic.translation.text) return done({ topic_id: topic.id });
    if (!redo && (topic.tr_count || 0) >= MAX_TRANSLATES) return res.status(429).json({ ok: false, error: 'Judul ini sudah diterjemahkan beberapa kali.' });
    if (trial && !(await trialGateOpen())) return trialGateClosed(res);
    if (!(await consumeQuota(ctx.code, 'talkhis_tr', 300))) return res.status(429).json({ ok: false, error: 'Batas wajar terjemah talkhis hari ini tercapai. Lanjutkan besok, ya.' });
    const out = await requestAI({
      system: TRANSLATE_PROMPT,
      messages: [{ role: 'user', content: `المبحث: ${topic.title}\n\nالتلخيص:\n${topic.text}` }],
      maxTokens: 6000, model: models.default, temperature: 0.2,
    });
    const text = String(out?.text || '').trim();
    if (!text) throw new Error('AI gagal menerjemahkan');
    topic.translation = { text: text.slice(0, 40000), key, fmt: TRANSLATE_FMT, partial: !!out.truncated, model: out.model || null, at: new Date().toISOString() };
    if (!redo) topic.tr_count = (topic.tr_count || 0) + 1;
    await saveTalkhis(ctx.code, set.id, t);
    return done({ topic_id: topic.id });
  }

  /* Versi bagan talkhis judul ini (pohon, kotak, tabel). Yang masih cocok dengan isinya dipakai lagi tanpa AI, kecuali diminta ulang. */
  if (op === 'bagan') {
    if (!topic.text || topic.partial) return res.status(400).json({ ok: false, error: 'Selesaikan talkhis judul ini dulu.' });
    const key = translationKey(topic);
    if (body.refresh !== true && topic.bagan?.key === key && topic.bagan.text) return done({ topic_id: topic.id });
    if ((topic.bagan_count || 0) >= MAX_BAGANS) return res.status(429).json({ ok: false, error: 'Bagan judul ini sudah dibuat beberapa kali.' });
    if (trial && !(await trialGateOpen())) return trialGateClosed(res);
    if (!(await consumeQuota(ctx.code, 'talkhis_bagan', 120))) return res.status(429).json({ ok: false, error: 'Batas wajar pembuatan bagan hari ini tercapai. Lanjutkan besok, ya.' });
    const out = await requestAI({
      system: BAGAN_PROMPT,
      messages: [{ role: 'user', content: `المبحث: ${topic.title}\n\nالتلخيص:\n${topic.text}` }],
      maxTokens: 5000, model: models.default, temperature: 0.2,
    });
    const text = cleanBagan(out?.text, { truncated: !!out?.truncated });
    if (!text) throw new Error('AI gagal membuat bagan yang valid');
    topic.bagan = { text, key, partial: !!out.truncated, model: out.model || null, at: new Date().toISOString() };
    topic.bagan_count = (topic.bagan_count || 0) + 1;
    await saveTalkhis(ctx.code, set.id, t);
    return done({ topic_id: topic.id });
  }

  /* Cek kelengkapan terhadap sumber. */
  if (op === 'check') {
    if (!topic.text) return res.status(400).json({ ok: false, error: 'Tulis talkhisnya dulu.' });
    if (topic.checks >= MAX_CHECKS) return res.status(429).json({ ok: false, error: 'Judul ini sudah dicek berkali-kali. Tulis ulang dulu kalau mau dicek lagi.' });
    if (trial && !(await trialGateOpen())) return trialGateClosed(res);
    const r = await callAIJson({
      system: CHECK_PROMPT,
      messages: [{ role: 'user', content: `SUMBER:\n${src}\n\n=====\nTALKHIS:\n${topic.text}` }],
      maxTokens: 1500, model: models.default, temperature: 0, thinking: 1024,
    });
    const list = (v) => (Array.isArray(v) ? v : []).map(s => clip(s, 220)).filter(Boolean).slice(0, 8);
    const score = Math.max(0, Math.min(100, Math.round(Number(r?.score) || 0)));
    topic.coverage = { score, missing: list(r?.missing), wrong: list(r?.wrong), at: new Date().toISOString() };
    topic.checks += 1;
    await saveTalkhis(ctx.code, set.id, t);
    return done({ topic_id: topic.id });
  }

  return res.status(400).json({ ok: false, error: 'Perintah talkhis tidak dikenal' });
}

// Status kelengkapan satu judul (dipakai juga di browser dengan aturan yang sama).
export const topicState = (x) => {
  if (x.skip) return 'skip';
  if (!x.text) return 'empty';
  if (x.partial) return 'partial';
  if (!x.coverage) return 'unchecked';
  return x.coverage.score >= 90 && !x.coverage.missing.length && !x.coverage.wrong.length ? 'complete' : 'incomplete';
};
