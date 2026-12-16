/* Talqeeh — Pemeriksa Qiyas Iqtirani Hamli (tanpa AI).
   Sah/tidaknya qiyas dihitung langsung dari maknanya: semua kemungkinan isi tiga himpunan (asghar, awsath, akbar)
   dicoba, dengan anggapan setiap had punya anggota (sebagaimana ulama mantiq). Natijah = qadhiyyah terkuat yang
   pasti benar setiap kali kedua muqaddimah benar. Syarat tiap syakl ditampilkan untuk menjelaskan hasilnya. */

export const JENIS = {
  A: { nama: 'موجبة كلية', latin: 'Mujabah kulliyyah', sur: 'كلّ', kayf: 'ijab', kamm: 'kulli' },
  E: { nama: 'سالبة كلية', latin: 'Salibah kulliyyah', sur: 'لا شيء', kayf: 'salb', kamm: 'kulli' },
  I: { nama: 'موجبة جزئية', latin: 'Mujabah juz\'iyyah', sur: 'بعض', kayf: 'ijab', kamm: 'juzi' },
  O: { nama: 'سالبة جزئية', latin: 'Salibah juz\'iyyah', sur: 'بعض ... ليس', kayf: 'salb', kamm: 'juzi' },
};

// ---------- Kalimat qadhiyyah ----------
const bare = (t) => String(t || '').trim().replace(/^ال/, '');
const def = (t) => 'ال' + bare(t);
// Potongan kalimat supaya tiap had bisa diwarnai: [teks, 's'|'p'|null].
export const kalimatBagian = (q, s, p) => {
  if (q === 'A') return [['كلُّ '], [bare(s), 's'], [' '], [bare(p), 'p']];
  if (q === 'E') return [['لا شيءَ مِنَ '], [def(s), 's'], [' بِ'], [bare(p), 'p']];
  if (q === 'I') return [['بعضُ '], [def(s), 's'], [' '], [bare(p), 'p']];
  return [['بعضُ '], [def(s), 's'], [' ليسَ بِ'], [bare(p), 'p']];
};
export const kalimat = (q, s, p) => kalimatBagian(q, s, p).map(x => x[0]).join('');

// ---------- Semantik: 3 had → 7 wilayah Venn (bit 1 = S, 2 = M, 4 = P) ----------
const BIT = { S: 1, M: 2, P: 4 };
const holds = (q, x, y, regions) => {
  const bx = BIT[x], by = BIT[y];
  if (q === 'A') return !regions.some(r => (r & bx) && !(r & by));
  if (q === 'E') return !regions.some(r => (r & bx) && (r & by));
  if (q === 'I') return regions.some(r => (r & bx) && (r & by));
  return regions.some(r => (r & bx) && !(r & by));
};
const MODELS = [];
for (let mask = 1; mask < 128; mask++) {
  const regions = [1, 2, 3, 4, 5, 6, 7].filter(r => mask & (1 << (r - 1)));
  if (['S', 'M', 'P'].every(t => regions.some(r => r & BIT[t]))) MODELS.push(regions);
}

// Muqaddimah dalam peran: { q, s: 'S'|'M'|'P', p: ... }
export const natijahSah = (sughra, kubra) => {
  const ok = MODELS.filter(m => holds(sughra.q, sughra.s, sughra.p, m) && holds(kubra.q, kubra.s, kubra.p, m));
  return ['A', 'E', 'I', 'O'].filter(q => ok.every(m => holds(q, 'S', 'P', m)));
};
// Natijah terkuat: kulliyyah didahulukan atas juz'iyyah.
const terkuat = (list) => (list.includes('A') ? 'A' : list.includes('E') ? 'E' : list.includes('I') ? 'I' : list.includes('O') ? 'O' : null);

const POS = { 1: [['S', 'M'], ['M', 'P']], 2: [['S', 'M'], ['P', 'M']], 3: [['M', 'S'], ['M', 'P']], 4: [['M', 'S'], ['P', 'M']] };
export const SYAKL_NAMA = { 1: 'الشكل الأول', 2: 'الشكل الثاني', 3: 'الشكل الثالث', 4: 'الشكل الرابع' };
export const SYAKL_LETAK = {
  1: 'Awsath jadi mahmul di sughra dan maudhu\' di kubra.',
  2: 'Awsath jadi mahmul di kedua muqaddimah.',
  3: 'Awsath jadi maudhu\' di kedua muqaddimah.',
  4: 'Awsath jadi maudhu\' di sughra dan mahmul di kubra (kebalikan syakl pertama).',
};

// Dharb muntij tiap syakl, dihitung dari semantik (bukan hafalan).
export const DHARB = Object.fromEntries([1, 2, 3, 4].map(k => {
  const list = [];
  for (const a of 'AIEO') for (const b of 'AIEO') {
    const [[s1, p1], [s2, p2]] = POS[k];
    const n = terkuat(natijahSah({ q: a, s: s1, p: p1 }, { q: b, s: s2, p: p2 }));
    if (n) list.push({ sughra: a, kubra: b, natijah: n });
  }
  return [k, list];
}));

// Syarat intaj tiap syakl, sebagaimana di kitab mantiq.
const syaratOf = (k, a, b) => {
  const J = (q) => JENIS[q];
  if (k === 1) return [
    { teks: 'Sughra harus mujabah (ijab ash-shughra)', ok: J(a).kayf === 'ijab' },
    { teks: 'Kubra harus kulliyyah (kulliyyat al-kubra)', ok: J(b).kamm === 'kulli' }];
  if (k === 2) return [
    { teks: 'Kedua muqaddimah harus berbeda kayf: satu mujabah, satu salibah', ok: J(a).kayf !== J(b).kayf },
    { teks: 'Kubra harus kulliyyah', ok: J(b).kamm === 'kulli' }];
  if (k === 3) return [
    { teks: 'Sughra harus mujabah', ok: J(a).kayf === 'ijab' },
    { teks: 'Salah satu muqaddimah harus kulliyyah', ok: J(a).kamm === 'kulli' || J(b).kamm === 'kulli' }];
  // Rincian syarat syakl keempat diperselisihkan antar kitab; yang pasti: pasangannya harus salah satu dharb yang menghasilkan natijah.
  return [{ teks: 'Pasangannya harus salah satu dari lima dharb muntij syakl keempat (lihat tabel)', ok: DHARB[4].some(d => d.sughra === a && d.kubra === b) }];
};

// Analisis dua muqaddimah yang ditulis pengguna: { q, s, p } dengan s/p berupa teks had.
export const periksa = (m1, m2) => {
  const norm = (t) => bare(t).replace(/\s+/g, ' ');
  const a = { ...m1, s: norm(m1.s), p: norm(m1.p) }, b = { ...m2, s: norm(m2.s), p: norm(m2.p) };
  if (!a.s || !a.p || !b.s || !b.p) return { ok: false, error: 'kosong' };
  if (a.s === a.p || b.s === b.p) return { ok: false, error: 'sama' };
  const shared = [a.s, a.p].filter(t => t === b.s || t === b.p);
  if (shared.length !== 1) return { ok: false, error: shared.length ? 'dua' : 'tanpa' };
  const awsath = shared[0];
  const asghar = a.s === awsath ? a.p : a.s;
  const akbar = b.s === awsath ? b.p : b.s;
  const role = (t, x) => (t === awsath ? 'M' : x);
  const sughra = { q: a.q, s: role(a.s, 'S'), p: role(a.p, 'S') };
  const kubra = { q: b.q, s: role(b.s, 'P'), p: role(b.p, 'P') };
  const k = sughra.p === 'M' ? (kubra.s === 'M' ? 1 : 2) : (kubra.s === 'M' ? 3 : 4);
  const sah = natijahSah(sughra, kubra);
  const n = terkuat(sah);
  const syarat = syaratOf(k, a.q, b.q);
  const umum = [];
  if (JENIS[a.q].kayf === 'salb' && JENIS[b.q].kayf === 'salb') umum.push({ id: 'Tidak ada natijah dari dua salibah.', ar: 'لا إنتاج عن سالبتين' });
  if (JENIS[a.q].kamm === 'juzi' && JENIS[b.q].kamm === 'juzi') umum.push({ id: "Tidak ada natijah dari dua juz'iyyah.", ar: 'لا إنتاج عن جزئيتين' });
  return {
    ok: true, syakl: k, had: { asghar, awsath, akbar }, sughra: a, kubra: b, syarat, umum,
    muntij: !!n,
    natijah: n ? { q: n, teks: kalimat(n, asghar, akbar) } : null,
    lemah: n && sah.length > 1 ? sah.filter(q => q !== n) : [],
  };
};

export const CONTOH_QIYAS = [
  { label: 'Syakl 1', m1: { q: 'A', s: 'إنسان', p: 'حيوان' }, m2: { q: 'A', s: 'حيوان', p: 'جسم' } },
  { label: 'Syakl 2', m1: { q: 'A', s: 'إنسان', p: 'حيوان' }, m2: { q: 'E', s: 'حجر', p: 'حيوان' } },
  { label: 'Syakl 3', m1: { q: 'A', s: 'إنسان', p: 'حيوان' }, m2: { q: 'A', s: 'إنسان', p: 'ناطق' } },
  { label: 'Syakl 4', m1: { q: 'A', s: 'إنسان', p: 'حيوان' }, m2: { q: 'A', s: 'ناطق', p: 'إنسان' } },
  { label: 'Tidak muntij', m1: { q: 'A', s: 'حيوان', p: 'جسم' }, m2: { q: 'I', s: 'جسم', p: 'أبيض' } },
  { label: 'Alam itu hadits', m1: { q: 'A', s: 'عالم', p: 'متغير' }, m2: { q: 'A', s: 'متغير', p: 'حادث' } },
];

// ---------- Tanaqudh dan 'aks mustawi ----------
export const naqidh = (q) => ({ A: 'O', O: 'A', E: 'I', I: 'E' })[q];
// 'Aks mustawi: tukar maudhu' dan mahmul; hasilnya qadhiyyah terkuat yang pasti benar bila asalnya benar (null = tidak punya 'aks lazim).
export const aksMustawi = (q) => {
  const ok = MODELS.filter(m => holds(q, 'S', 'P', m));
  return terkuat(['A', 'E', 'I', 'O'].filter(x => ok.every(m => holds(x, 'P', 'S', m))));
};

// ---------- Qiyas istitsna'i ----------
// Kubra syarthiyyah (dua sisi: muqaddam = a, tali = b), sughra menetapkan (wadh') atau meniadakan (raf') satu sisi.
// Natijah dihitung dari semua kemungkinan benar/salah kedua sisi yang dibolehkan jenis syarthiyyah-nya.
export const SYARTHIYYAH = {
  muttashilah: { ar: 'شرطية متصلة', latin: 'Syarthiyyah muttashilah', boleh: (a, b) => !a || b },
  haqiqiyyah: { ar: 'منفصلة حقيقية', latin: 'Munfashilah haqiqiyyah', boleh: (a, b) => a !== b },
  jam: { ar: 'مانعة الجمع', latin: "Mani'at al-jam'", boleh: (a, b) => !(a && b) },
  khulw: { ar: 'مانعة الخلو', latin: "Mani'at al-khuluww", boleh: (a, b) => a || b },
};
// sisi: 'a' | 'b'; wadh: true (ditetapkan) | false (ditiadakan). Hasil: { sisi, wadh } atau null (tidak muntij).
export const natijahIstitsnai = (jenis, sisi, wadh) => {
  const ok = [[true, true], [true, false], [false, true], [false, false]]
    .filter(([a, b]) => SYARTHIYYAH[jenis].boleh(a, b))
    .filter(([a, b]) => (sisi === 'a' ? a : b) === wadh);
  const lain = sisi === 'a' ? 'b' : 'a';
  const nilai = ok.map(([a, b]) => (lain === 'a' ? a : b));
  return ok.length && nilai.every(v => v === nilai[0]) ? { sisi: lain, wadh: nilai[0] } : null;
};

// ---------- Hukum murabba' at-taqabul ----------
// Diketahui qadhiyyah `dari` (maudhu' dan mahmul tetap) benar atau salah: bagaimana qadhiyyah `ke`?
// Dihitung dari semua model dua had (S dan P tidak kosong). Hasil: 'benar' | 'salah' | 'majhul'.
export const hukumTaqabul = (dari, nilai, ke) => {
  const ok = MODELS.filter(m => holds(dari, 'S', 'P', m) === nilai);
  const v = ok.map(m => holds(ke, 'S', 'P', m));
  return v.every(Boolean) ? 'benar' : v.every(x => !x) ? 'salah' : 'majhul';
};
