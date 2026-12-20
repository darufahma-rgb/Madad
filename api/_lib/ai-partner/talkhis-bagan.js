/* Versi bagan (تلخيص مشجّر) untuk talkhis buatan pengguna: talkhis satu judul → pohon, kotak, tabel.
   Sintaksnya sama dengan versi bagan Bank Talkhis (src/bagan-doc.js), jadi tampilan dan PDF-nya dipakai bersama.
   Sumbernya talkhis yang sudah ditulis & dicek (bukan muqarrar lagi): lebih pendek, jadi lebih murah. */
import { isBagan, parseList } from '../../../src/bagan-doc.js';

export const MAX_BAGANS = 3;   // per judul, dihitung ulang bila talkhisnya ditulis ulang

export const BAGAN_PROMPT = `Kamu penyusun تلخيص مشجّر (talkhis berbentuk bagan) untuk mahasiswa Al-Azhar yang muraja'ah malam sebelum imtihan. Ubah TALKHIS satu mabhats berikut menjadi versi bagan yang jauh lebih ringkas (±40–50% panjangnya). Tulis SELURUHNYA dalam bahasa Arab fushah.

ISI:
- HANYA dari talkhis yang diberikan. Jangan menambah pendapat, dalil, nama, angka, atau contoh dari luar, dan jangan menukar pemilik pendapat.
- Urutan bahasan sama dengan talkhis. Semua ta'rif, pembagian, syarat, rukun, hukum, khilaf beserta pemiliknya, dan angka tetap ada; yang dibuang adalah uraian panjang dan pengulangan.
- Ayat, hadits, dan ta'rif istilahi disalin sesuai talkhis. Nash yang panjang cukup potongan yang menjadi syahid, diakhiri "...".
- Bagian "ما يتوقع في الامتحان" tidak usah dimasukkan.

FORMAT (ikuti persis, karena ditampilkan otomatis sebagai bagan):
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
- Wajib ada minimal satu blok pohon atau kotak. Jangan memaksa semua isi menjadi bagan: ta'rif dan poin tunggal tetap satu baris.
Balas HANYA bagannya, tanpa pembuka, penutup, pagar kode, atau bahasa Indonesia.`;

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
