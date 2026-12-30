// Memecah teks soal ujian (Arab atau terjemahan) menjadi baris bertipe,
// supaya halaman Bank Soal bisa menebalkan judul soal dan menipiskan isinya.
//   heading: "السؤال الأول: [٣٠ درجة]", "Soal Pertama", "I- Comprehension"
//   item:    "(أ) ...", "ب- ...", "١. ...", "(a) ...", "2. ..."
//   text:    baris biasa
// Nilai soal ("[٣٠ درجة]", "(20 nilai)", "[30 Poin]") dipisah ke `marks`.

const MARK = /[[(]\s*[0-9٠-٩]+\s*(?:درجة|درجات|درجتان|nilai|poin|derajat|marks?)\s*[\])]/gi;

const HEADING_ALWAYS = [
  /^(?:السؤال|سؤال)\s/,
  /^س\s*[0-9٠-٩]+\s*[:：]/,
  /^soal\s+(?:ke-?\s*)?(?:pertama|kedua|ketiga|keempat|kelima|keenam|[0-9]+)\b/i,
  /^[IVX]+\s*[-.]\s*\S/,
  /^(?:questions|answer the following|read the following|choose the)\b/i,
  /^[A-D]\)\s*(?:vocabulary|grammar)\b/i,
];

// Urutan bagian (أولًا / Pertama): judul kalau sisanya pendek, butir kalau panjang.
export const ORDINAL = /^((?:أولًا|أولا|ثانيًا|ثانيا|ثالثًا|ثالثا|رابعًا|رابعا|خامسًا|خامسا|pertama|kedua|ketiga|keempat|kelima)\s*[:：])\s*/i;

const ITEM = new RegExp(
  '^(' +
    '\\(\\s*[^\\s()]{1,3}\\s*\\)' +            // (أ) (١) (a) (1)
    '|هـ\\s*[)\\-–.]?' +                       // هـ- هـ
    '|[أبجدوزحطيكلمن]\\s*[)\\-–.ـ]' +          // أ- ب) ج. أـ
    '|[a-hA-H]\\s*[).]' +                       // a. b)
    '|[0-9٠-٩]{1,2}\\s*[)\\-–.ـ](?![0-9٠-٩])' + // ١- 2. 3) ١ـ
    '|[-•*]' +                                  // - butir
  ')\\s+',
);

const clean = (line) => line
  .replace(/\r/g, '')
  .replace(/^#{1,6}\s*/, '')
  .replace(/^\*\*(.+)\*\*$/, '$1')
  .trim();

export function parseSoalLines(raw) {
  if (!raw) return [];
  const out = [];
  for (const rawLine of String(raw).split('\n')) {
    let line = clean(rawLine);
    // Baris kosong, pemisah, dan kurung jawaban kosong "( )" tidak ditampilkan.
    if (!line || /^-{3,}$/.test(line) || /^\(\s*\)\s*\.?$/.test(line)) continue;

    const marks = [];
    line = line.replace(MARK, (m) => { marks.push(m.replace(/^[[(]\s*|\s*[\])]$/g, '')); return ''; })
      .replace(/\s{2,}/g, ' ').replace(/\s+([:.،,])$/, '$1').trim();
    line = line.replace(/\*\*/g, '').trim();
    if (!line && marks.length && out.length) { out[out.length - 1].marks.push(...marks); continue; }

    if (HEADING_ALWAYS.some((re) => re.test(line))) { out.push({ type: 'heading', text: line, marks }); continue; }

    const ord = line.match(ORDINAL);
    if (ord) {
      const rest = line.slice(ord[0].length);
      if (rest.length <= 60) out.push({ type: 'heading', text: line, marks });
      else out.push({ type: 'item', marker: ord[1], text: rest, marks });
      continue;
    }

    const it = line.match(ITEM);
    if (it && line.length > it[0].length) {
      const marker = /^[-*]$/.test(it[1]) ? '•' : it[1].replace(/\s+/g, '').replace(/^هـ$/, 'هـ-').replace(/^([^ه])ـ$/, '$1-');
      out.push({ type: 'item', marker, text: line.slice(it[0].length), marks });
      continue;
    }

    out.push({ type: 'text', text: line, marks });
  }
  return out;
}

// Jumlah soal (blok [SOAL_ARAB]) dalam satu baris bank_soal.
export function countSoalBlocks(raw) {
  if (!raw) return 0;
  const n = String(raw).split('[SOAL_ARAB]').slice(1).filter((b) => b.trim()).length;
  return n || 1;
}

/* Satu kartu per lembar ujian (baris bank_soal). Maddah, tahun, dan fashl yang sama bisa punya lembar berbeda di tiap
   fakultas dan tingkat, jadi tidak digabung. lembar = nomor urut, hanya bila lima-limanya benar-benar sama. */
export function kartuLembar(rows) {
  const kunci = (r) => [r.fakultas, r.tingkat, r.maddah_nama, r.tahun, r.fashl].join('|');
  const jumlah = {}, ke = {};
  for (const r of rows) jumlah[kunci(r)] = (jumlah[kunci(r)] || 0) + 1;
  return rows.map((r) => {
    const k = kunci(r);
    ke[k] = (ke[k] || 0) + 1;
    return { ...r, jumlahSoal: countSoalBlocks(r.soal), lembar: jumlah[k] > 1 ? ke[k] : 0 };
  });
}
