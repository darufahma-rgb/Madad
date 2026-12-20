/* Versi bagan (تلخيص مشجّر) untuk talkhis buatan pengguna: talkhis satu judul (tab Talkhis) atau talkhisan kuliah (Live Caption) → pohon, kotak, tabel.
   Sintaksnya sama dengan versi bagan Bank Talkhis (src/bagan-doc.js), jadi tampilan dan PDF-nya dipakai bersama.
   Sumbernya talkhis yang sudah ditulis & dicek (bukan muqarrar lagi): lebih pendek, jadi lebih murah. */
import { isBagan, parseList } from '../../../src/bagan-doc.js';

export const MAX_BAGANS = 3;   // per judul, dihitung ulang bila talkhisnya ditulis ulang

const BAGAN_FORMAT = `FORMAT (ikuti persis, karena ditampilkan otomatis sebagai bagan):
- Jangan menulis ulang judul mabhats. Subjudul bila perlu: "### عنوان". Jangan memakai "#" atau "##".
- Ta'rif satu baris: "**المصطلح**: التعريف".
- Poin sebab-akibat atau pasangan: "- السبب ← النتيجة".
- Pembagian dengan 2–5 cabang → pohon. Keterangan singkat ditulis sesudah " | "; anak cabang diindentasi 2 spasi, paling dalam 2 tingkat:
:::tree أقسام الشيء
- القسم الأول | تعريفه باختصار
  - فرع
- القسم الثاني | تعريفه باختصار
:::
- Lebih dari 5 butir (syarat, sebab, hukum) atau butir yang butuh rincian dan dalil → kotak:
:::boxes شروط الشيء
- الشرط الأول | دليله أو مثاله
  - تفصيل
- الشرط الثاني | دليله أو مثاله
:::
- Daftar pendek tanpa rincian → kurung samping:
:::side فوائد الشيء
- فائدة
- فائدة
:::
- Perbandingan dua hal atau lebih (mazhab, istilah) → tabel markdown, paling banyak 4 kolom, baris kedua "|---|---|".
- Setiap blok ":::" WAJIB ditutup dengan baris ":::" sendiri. Isi blok hanya baris "- ". Label maksimal 8 kata.
- Wajib ada minimal satu blok pohon atau kotak. Jangan memaksa semua isi menjadi bagan: ta'rif dan poin tunggal tetap satu baris.`;

export const BAGAN_PROMPT = `Kamu penyusun تلخيص مشجّر (talkhis berbentuk bagan) untuk mahasiswa Al-Azhar yang muraja'ah malam sebelum imtihan. Ubah TALKHIS satu mabhats berikut menjadi versi bagan yang jauh lebih ringkas (±40–50% panjangnya). Tulis SELURUHNYA dalam bahasa Arab fushah.

ISI:
- HANYA dari talkhis yang diberikan. Jangan menambah pendapat, dalil, nama, angka, atau contoh dari luar, dan jangan menukar pemilik pendapat.
- Urutan bahasan sama dengan talkhis. Semua ta'rif, pembagian, syarat, rukun, hukum, khilaf beserta pemiliknya, dan angka tetap ada; yang dibuang adalah uraian panjang dan pengulangan.
- Ayat, hadits, dan ta'rif istilahi disalin sesuai talkhis. Nash yang panjang cukup potongan yang menjadi syahid, diakhiri "...".
- Bagian "ما يتوقع في الامتحان" tidak usah dimasukkan.

${BAGAN_FORMAT}
Balas HANYA bagannya, tanpa pembuka, penutup, pagar kode, atau bahasa Indonesia.`;

/* Talkhisan kuliah dari Live Caption: bahasanya mengikuti talkhisannya, dan yang ditekankan duktur wajib ada. */
const KULIAH_LANG = {
  id: 'Tulis dalam bahasa Indonesia, istilah Arab tetap ditulis dengan huruf Arab seperti di talkhisan (contoh label: "Tashawwur (تَصَوُّر)"). Contoh di bagian FORMAT berbahasa Arab hanya untuk menunjukkan bentuknya; panah sebab-akibat ditulis "→".',
  ar: 'Tulis SELURUHNYA dalam bahasa Arab fushah.',
  'id+ar': 'Tulis dwibahasa: label dalam bahasa Arab seperti di talkhisan, keterangan sesudah " | " berisi artinya dalam bahasa Indonesia. Contoh di bagian FORMAT hanya untuk menunjukkan bentuknya.',
};
export const lectureBaganPrompt = (lang = 'id') => `Kamu penyusun تلخيص مشجّر (talkhis berbentuk bagan) untuk mahasiswa Al-Azhar yang muraja'ah malam sebelum imtihan. Ubah TALKHISAN KULIAH berikut menjadi versi bagan yang jauh lebih ringkas (±40–50% panjangnya).
BAHASA: ${KULIAH_LANG[lang] || KULIAH_LANG.id}

ISI:
- HANYA dari talkhisan yang diberikan. Jangan menambah pendapat, dalil, nama, angka, atau contoh dari luar, dan jangan menukar pemilik pendapat.
- Urutan bahasan sama dengan talkhisan. Semua ta'rif, pembagian, syarat, rukun, hukum, khilaf beserta pemiliknya, dalil, dan istilah tetap ada; yang dibuang adalah uraian panjang dan pengulangan. Hal yang sama di beberapa bagian cukup ditulis sekali.
- Yang ditekankan duktur WAJIB ada semuanya: kumpulkan di satu blok ":::side" atau ":::boxes" berjudul sama dengan judul bagiannya.
- Ayat, hadits, dan ta'rif istilahi disalin sesuai talkhisan. Nash yang panjang cukup potongan yang menjadi syahid, diakhiri "...".

${BAGAN_FORMAT}
Balas HANYA bagannya, tanpa pembuka, penutup, atau pagar kode.`;

export const KULIAH_BAGAN_MAX = 14000;   // per potongan; pembagiannya di src/talkhis-kuliah.js
export async function handleLiveBagan(ctx, body, res, { consumeQuota, resolveModels, requestAI }) {
  const teks = typeof body.talkhis === 'string' ? body.talkhis.trim() : '';
  if (teks.length < 40) return res.status(400).json({ ok: false, error: 'Buat talkhisan kuliahnya dulu.' });
  if (teks.length > KULIAH_BAGAN_MAX) return res.status(400).json({ ok: false, error: 'Talkhisan terlalu panjang untuk satu bagan.' });
  if (!(await consumeQuota(ctx.code, 'talkhis_bagan', 120))) return res.status(429).json({ ok: false, error: 'Batas wajar pembuatan bagan hari ini tercapai. Lanjutkan besok, ya.' });
  const judul = typeof body.title === 'string' ? body.title.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
  const out = await requestAI({
    system: lectureBaganPrompt(body.lang),
    messages: [{ role: 'user', content: `${judul ? `Kuliah: ${judul}\n\n` : ''}TALKHISAN:\n${teks}` }],
    maxTokens: 5000, model: (await resolveModels()).default, temperature: 0.2,
  });
  const text = cleanBagan(out?.text, { truncated: !!out?.truncated });
  if (!text) throw new Error('AI gagal membuat bagan yang valid');
  return res.status(200).json({ ok: true, data: text, partial: !!out.truncated });
}

const leaves = (kids) => kids.reduce((n, k) => n + (k.kids.length ? leaves(k.kids) : 1), 0);
const depth = (kids) => (kids.length ? 1 + Math.max(...kids.map(k => depth(k.kids))) : 0);
const flat = (kids) => kids.flatMap(k => [{ ...k, kids: [] }, ...flat(k.kids)]);
const print = (kids, pad = '') => kids.flatMap(k => [
  `${pad}- ${k.label}${k.detail ? ` | ${k.detail.replace(/\s*\n\s*/g, '، ')}` : ''}`, ...print(k.kids, `${pad}  `),
]);

/* Blok yang tidak muat digambar dipindah ke bentuk yang muat, tanpa membuang butir: pohon yang terlalu lebar/dalam dan
   kurung samping yang bercabang menjadi kotak; kotak hanya menampilkan satu tingkat rincian, jadi yang lebih dalam diratakan. */
const blockMd = (kind, title, body) => {
  const items = parseList(body.map(l => l.replace(/^(\s*)\d+[.)]\s+/, '$1- ')));
  if (!items.length) return [title, ...body].filter(l => l.trim());
  let k = kind;
  if (k === 'tree' && (items.length > 5 || leaves(items) > 9 || depth(items) > 3)) k = 'boxes';
  if (k === 'side' && depth(items) > 1) k = 'boxes';
  const rows = k === 'boxes' ? items.map(x => ({ ...x, kids: flat(x.kids) })) : items;
  return ['', `:::${k} ${title}`.trim(), ...print(rows), ':::', ''];
};

/* Rapikan keluaran AI menjadi markdown bagan yang pasti bisa digambar. '' = tidak ada bagannya. */
export const cleanBagan = (raw, { truncated = false } = {}) => {
  const src = String(raw || '').replace(/\r/g, '').split('\n').filter(l => !/^\s*```/.test(l));
  // Terpotong: baris terakhir belum tentu utuh.
  if (truncated && src.length > 1) src.pop();
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const open = src[i].match(/^\s*:::\s*(tree|boxes|side)\b\s*(.*)$/);
    if (open) {
      const body = [];
      // Blok yang lupa ditutup berakhir di blok, judul, atau tabel berikutnya.
      while (i + 1 < src.length && !/^\s*(:::|#{1,6}\s|\|)/.test(src[i + 1])) body.push(src[++i]);
      if (i + 1 < src.length && /^\s*:::\s*$/.test(src[i + 1])) i++;
      out.push(...blockMd(open[1], open[2].replace(/:::\s*$/, '').trim(), body));
      continue;
    }
    if (/^\s*(:::.*|-{3,}|\*{3,})\s*$/.test(src[i])) continue;
    // Nama bab & judul dipasang saat dirangkai; judul dari AI selalu tingkat subjudul.
    out.push(src[i].replace(/^\s*#{1,6}\s+/, '### '));
  }
  const md = out.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 30000);
  return isBagan(md) ? md : '';
};
