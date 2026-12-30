/* Tips cara menjawab dan menghafal satu soal muraja'ah (murni, tanpa AI, tanpa token). Tesnya scripts/tips-jawab.test.mjs.
   Tipsnya mengikuti kata perintah soalnya (عرّف, اذكر, علّل, …), karena bentuk jawaban ujian Azhar ditentukan kata itu.
   Soal tahriri yang dibuat sesudah 30 Des 2026 juga membawa tips menghafal sendiri dari AI (essays[].tips); itu yang dipakai.
   Semua teks di sini kunci terjemahan (src/i18n/murajaah.js). */

import { jawabanArab, perBagian, soalArab } from './hafalan-arab.js';

const HARAKAT = /[ً-ْٰـ]/g;
// Kata perintah harus berdiri di awal kata: "معرفة" bukan عرّف, "زوجها" bukan soal alasan.
const kata = (ar, id) => new RegExp(`(?:^|[\\s«"“'(،؛:.\\-])[وف]?(?:${ar})|\\b(?:${id})`, 'i');
const PERINTAH = {
  banding: kata('قارن|وازن|فرق|الفرق|الفروق', 'bandingkan|perbandingan|perbedaan|beda|bedakan'),
  definisi: kata('عرف|ما معنى|ما المراد|المراد ب|ما المقصود|ما تعريف|تعريف', 'definisi|definisikan|pengertian|apa itu|apa yang dimaksud|makna|arti'),
  dalil: kata('استدل|دلل|(?:ال|ب|بال)?(?:دليل|أدلة)', 'dalil|dalilnya|dalilkan'),
  alasan: kata('علل|لماذا|لم سمي|ما السبب|ما سبب|ما علة|ما الحكمة', 'mengapa|kenapa|alasan|sebab|hikmah'),
  sebut: kata('اذكر|أذكر|عدد|ما هي|ما أقسام|ما أنواع|ما شروط|ما أركان|كم', 'sebutkan|sebut|berapa|apa saja'),
  jelas: kata('اشرح|بين|وضح|تكلم|تحدث|ناقش|فصل', 'jelaskan|terangkan|uraikan'),
};

/* Jenis perintah satu soal, atau null. Kata yang muncul paling awal yang menentukan, kecuali: "sebutkan perbedaan" tetap
   membandingkan, dan "sebutkan … dengan dalilnya" tetap soal dalil. */
export const jenisPerintah = (soal) => {
  const s = String(soal || '').replace(HARAKAT, '');
  const di = Object.fromEntries(Object.entries(PERINTAH).map(([k, re]) => [k, s.search(re)]).filter(([, i]) => i >= 0));
  if ('banding' in di) return 'banding';
  const awal = Object.keys(di).sort((a, b) => di[a] - di[b])[0] || null;
  return awal !== 'definisi' && 'dalil' in di ? 'dalil' : awal;
};

export const TIPS = {
  definisi: {
    jawab: 'Tulis makna bahasanya dulu, lalu makna istilahnya. Kalau waktunya cukup, tambah satu contoh.', pembuka: '… لغةً: … ، واصطلاحًا: …',
    hafal: ['Pegang satu kata kunci dari makna bahasanya. Makna istilahnya biasanya masih nyambung ke kata itu.', 'Hafalkan sepotong-sepotong: baca satu potong, tutup, sebut, lalu sambung ke potongan berikutnya.'],
  },
  sebut: {
    jawab: 'Tulis jumlahnya di kalimat pertama, lalu beri nomor satu per satu supaya tidak ada yang kelewat.', pembuka: 'وهي على النحو الآتي: أولًا: … ثانيًا: …',
    hafal: ['Rangkai kata kunci tiap poin jadi satu kalimat pendek buatanmu sendiri.'], hafalN: 'Ingat angkanya dulu: ada {n} poin. Lalu hafalkan satu kata kunci untuk tiap poin.',
  },
  banding: {
    jawab: 'Bandingkan dari sisi yang sama: definisinya, hukumnya, lalu contohnya. Jangan menjelaskan satu-satu tanpa membandingkan.', pembuka: 'والفرق بينهما من وجوه: أولًا: …',
    hafal: ['Cari satu pembeda yang paling utama dulu. Pembeda lainnya lebih mudah diingat dari situ.', 'Buat tabel dua kolom di kertas dari ingatan, lalu cocokkan dengan jawaban di atas.'],
  },
  dalil: {
    jawab: 'Tulis hukumnya, lalu dalilnya, lalu jelaskan kenapa dalil itu menunjukkan hukum tersebut.', pembuka: 'والدليل على ذلك: …',
    hafal: ['Pasangkan satu hukum dengan satu dalil. Hafalkan potongan awal dalilnya dulu sebagai pancingan.', 'Sebut hukumnya, lalu ingat dalilnya tanpa melihat. Kalau sudah lancar, balik urutannya.'],
  },
  alasan: {
    jawab: 'Langsung tulis sebabnya, lalu kaitkan lagi ke yang ditanyakan. Jangan berhenti di hukumnya saja.', pembuka: '… وذلك لأنَّ …',
    hafal: ['Hafalkan berpasangan: hukumnya apa, sebabnya apa.', 'Tanya diri sendiri "kenapa begitu?" sampai sebabnya keluar tanpa melihat.'],
  },
  jelas: {
    jawab: 'Mulai dengan satu kalimat inti, uraikan poinnya satu per satu, lalu tutup dengan contoh.', pembuka: 'وبيان ذلك أنَّ …',
    hafal: ['Ceritakan ulang dengan bahasamu sendiri dulu. Setelah paham alurnya, baru hafalkan redaksi Arabnya.'], hafalN: 'Ingat urutannya: {n} poin dari awal sampai akhir. Sebut kata pertama tiap poin sebelum membaca isinya.',
  },
  kuis: {
    jawab: 'Jawab dalam hati dulu sebelum melihat pilihannya, supaya tidak terkecoh pilihan yang mirip.',
    hafal: ['Baca soal dan jawabannya sebagai satu kalimat utuh, lalu sebut lagi tanpa melihat.', 'Ingat alasannya, bukan cuma jawabannya. Di ujian soalnya bisa dibalik.'],
  },
  benar: {
    jawab: 'Cek kata yang sering ditukar di soal: hukumnya, jumlahnya, dan nama tokohnya.',
    hafal: ['Baca kalimatnya dua kali, lalu sebut lagi tanpa melihat.'],
  },
  salah: {
    jawab: 'Kalau pernyataannya salah, tulis juga pembetulannya. Cukup ganti bagian yang keliru.',
    hafal: ['Cari satu kata yang membuat kalimatnya keliru, lalu hafalkan penggantinya.'], hafalBeda: 'Yang ditukar di sini: {salah} → {benar}',
  },
};

/* Kata yang diganti dari pernyataan keliru ke pembetulannya, atau null kalau berubah banyak (tidak lagi berupa kunci). */
export const bedaKata = (salah, benar) => {
  const pecah = (s) => String(s || '').replace(/[.,،؛:؟?!()«»"]/g, ' ').split(/\s+/).filter(Boolean);
  const polos = (w) => w.replace(HARAKAT, '');
  const a = pecah(salah), b = pecah(benar);
  let i = 0, j = 0;
  while (i < Math.min(a.length, b.length) && polos(a[i]) === polos(b[i])) i++;
  while (j < Math.min(a.length, b.length) - i && polos(a[a.length - 1 - j]) === polos(b[b.length - 1 - j])) j++;
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
  return x.length && y.length && x.length <= 4 && y.length <= 4 && i + j > 0 ? { salah: x.join(' '), benar: y.join(' ') } : null;
};

/* { jawab, pembuka?, hafal, nilai } atau null. hafal: kunci terjemahan (nilai = isian {n}, {salah}, {benar}), kecuali
   khusus = true: tips dari AI yang sudah berbahasa pengguna. */
export const tipsSoal = (p) => {
  // Kuis dan kartu yang sudah jadi soal ujian berbahasa Arab dijawab seperti soal tahriri.
  const ujian = p.jenis === 'tahriri' || (['kuis', 'kartu'].includes(p.jenis) && !!p.soal_arab);
  const jenis = ujian ? jenisPerintah(soalArab(p)) || jenisPerintah(p.soal_id) || 'jelas' : p.jenis === 'kuis' ? 'kuis' : p.jenis === 'bs' ? (p.answer ? 'benar' : 'salah')
    : p.jenis === 'kartu' ? jenisPerintah(p.q) : null;
  const x = TIPS[jenis];
  if (!x) return null;
  const dasar = { jawab: x.jawab, pembuka: ujian ? x.pembuka : undefined };
  if (p.jenis === 'tahriri' && p.tips) return { ...dasar, hafal: p.tips, khusus: true, nilai: {} };
  const beda = x.hafalBeda && p.tashwib ? bedaKata(p.statement, p.tashwib) : null;
  if (beda) return { ...dasar, hafal: x.hafalBeda, nilai: beda };
  // Yang dihitung = yang tampil bernomor: bagiannya kalau jawabannya dibagi per bagian, selain itu kalimatnya.
  const arab = ujian ? jawabanArab(p).baris : [], bagian = perBagian(arab).length;
  const n = bagian > 1 ? bagian : arab.length || (p.poin || []).length;
  const pilihan = [...(x.hafalN && n >= 2 ? [x.hafalN] : []), ...x.hafal];
  // Bergantian menurut soalnya, supaya tidak membaca kalimat yang sama terus.
  const no = [...String(p.k || '')].reduce((s, c) => s + c.charCodeAt(0), 0);
  return { ...dasar, hafal: pilihan[no % pilihan.length], nilai: { n } };
};
