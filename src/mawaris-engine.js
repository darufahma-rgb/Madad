/* Talqeeh — mesin hitung mawaris (faraidh), mazhab Syafi'i.

   Hitungan di sini murni rumus (pecahan eksak), TIDAK memakai AI: satu angka salah dalam warisan itu fatal.
   Dites kasus per kasus di scripts/mawaris.test.mjs.

   Cakupan versi ini: 23 ahli waris, hajb, ashabul furudh, 'ashabah (binafsih, bil ghair, ma'al ghair), 'aul,
   radd (fatwa muta'akhkhirin Syafi'iyyah, tidak kepada suami/istri), Umariyyatain, dan Musytarakah.
   Termasuk kakek bersama saudara kandung/seayah (al-jadd wal ikhwah): muqasamah, mu'addah, dan Akdariyyah.
   Munasakhat (dua kematian) lewat hitungMunasakhat. BELUM dicakup: janin, khuntsa, mafqud, dzawil arham. */

export const HEIRS = [
  { id: 'husband',      label: 'Suami',                          ar: 'الزوج',            gender: 'm', max: 1, group: 'Pasangan' },
  { id: 'wife',         label: 'Istri',                          ar: 'الزوجة',           gender: 'f', max: 4, group: 'Pasangan' },
  { id: 'son',          label: 'Anak laki-laki',                 ar: 'الابن',            gender: 'm', max: 20, group: 'Keturunan' },
  { id: 'daughter',     label: 'Anak perempuan',                 ar: 'البنت',            gender: 'f', max: 20, group: 'Keturunan' },
  { id: 'sonSon',       label: 'Cucu laki-laki (dari anak lk)',  ar: 'ابن الابن',        gender: 'm', max: 20, group: 'Keturunan' },
  { id: 'sonDaughter',  label: 'Cucu perempuan (dari anak lk)',  ar: 'بنت الابن',        gender: 'f', max: 20, group: 'Keturunan' },
  { id: 'father',       label: 'Ayah',                           ar: 'الأب',             gender: 'm', max: 1, group: 'Orang tua' },
  { id: 'mother',       label: 'Ibu',                            ar: 'الأم',             gender: 'f', max: 1, group: 'Orang tua' },
  { id: 'grandfather',  label: 'Kakek (ayah dari ayah)',         ar: 'الجد',             gender: 'm', max: 1, group: 'Orang tua' },
  { id: 'grandmotherM', label: 'Nenek (ibu dari ibu)',           ar: 'أم الأم',          gender: 'f', max: 1, group: 'Orang tua' },
  { id: 'grandmotherP', label: 'Nenek (ibu dari ayah)',          ar: 'أم الأب',          gender: 'f', max: 1, group: 'Orang tua' },
  { id: 'fullBrother',  label: 'Saudara kandung',                ar: 'الأخ الشقيق',      gender: 'm', max: 20, group: 'Saudara' },
  { id: 'fullSister',   label: 'Saudari kandung',                ar: 'الأخت الشقيقة',    gender: 'f', max: 20, group: 'Saudara' },
  { id: 'patBrother',   label: 'Saudara seayah',                 ar: 'الأخ لأب',         gender: 'm', max: 20, group: 'Saudara' },
  { id: 'patSister',    label: 'Saudari seayah',                 ar: 'الأخت لأب',        gender: 'f', max: 20, group: 'Saudara' },
  { id: 'matBrother',   label: 'Saudara seibu',                  ar: 'الأخ لأم',         gender: 'm', max: 20, group: 'Saudara' },
  { id: 'matSister',    label: 'Saudari seibu',                  ar: 'الأخت لأم',        gender: 'f', max: 20, group: 'Saudara' },
  { id: 'fullNephew',   label: 'Anak lk saudara kandung',        ar: 'ابن الأخ الشقيق',  gender: 'm', max: 9, group: 'Kerabat' },
  { id: 'patNephew',    label: 'Anak lk saudara seayah',         ar: 'ابن الأخ لأب',     gender: 'm', max: 9, group: 'Kerabat' },
  { id: 'fullUncle',    label: 'Paman kandung (dari ayah)',      ar: 'العم الشقيق',      gender: 'm', max: 9, group: 'Kerabat' },
  { id: 'patUncle',     label: 'Paman seayah (dari ayah)',       ar: 'العم لأب',         gender: 'm', max: 9, group: 'Kerabat' },
  { id: 'fullCousin',   label: 'Anak lk paman kandung',          ar: 'ابن العم الشقيق',  gender: 'm', max: 9, group: 'Kerabat' },
  { id: 'patCousin',    label: 'Anak lk paman seayah',           ar: 'ابن العم لأب',     gender: 'm', max: 9, group: 'Kerabat' },
];
export const HEIR_BY_ID = Object.fromEntries(HEIRS.map(h => [h.id, h]));
// "a", "a dan b", "a, b, dan c"
export const daftar = (xs) => (xs.length <= 2 ? xs.join(' dan ') : `${xs.slice(0, -1).join(', ')}, dan ${xs[xs.length - 1]}`);
const name = (id) => (id === 'grandmotherM' ? 'nenek dari ibu' : id === 'grandmotherP' ? 'nenek dari ayah' : HEIR_BY_ID[id].label.toLowerCase().replace(/ \(.*\)/, ''));

/* ── Pecahan eksak ── */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
export const frac = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
const div = (a, b) => frac(a.n * b.d, a.d * b.n);
const cmp = (a, b) => a.n * b.d - b.n * a.d;
const ZERO = frac(0), ONE = frac(1);
export const fracText = (f) => (f.d === 1 ? String(f.n) : `${f.n}/${f.d}`);

/* Dasar tiap aturan, ditampilkan di samping alasannya supaya bisa diperiksa ke sumbernya. Nomor hadis hanya
   dicantumkan bila sudah dipastikan; selebihnya cukup nama kitab dan babnya. */
export const DALIL = {
  spouse: 'QS. An-Nisa: 12',
  child: 'QS. An-Nisa: 11',
  parent: 'QS. An-Nisa: 11',
  maternal: 'QS. An-Nisa: 12 (kalalah, saudara seibu)',
  sibling: 'QS. An-Nisa: 176',
  asabah: 'Hadis "Alhiqul faraidha bi ahliha", Shahih al-Bukhari no. 6732',
  ibnMasud: 'Keputusan Nabi ﷺ riwayat Ibnu Mas\'ud: anak perempuan 1/2, cucu perempuan 1/6, sisanya saudari (Shahih al-Bukhari no. 6736)',
  grandmother: 'Hadis bagian nenek seperenam (riwayat Abu Dawud dan at-Tirmidzi) dan ijma\'',
  descendant: 'Ijma\': keturunan dari anak laki-laki menempati kedudukan anak ketika anak tidak ada',
  grandfather: 'Ijma\': kakek menempati kedudukan ayah ketika ayah tidak ada, selain bab kakek bersama saudara',
  takmilah: 'Qiyas pada cucu perempuan bersama anak perempuan: penyempurna dua pertiga',
  umar: 'Keputusan Umar bin al-Khaththab, dipegang jumhur termasuk mazhab Syafi\'i',
  hajb: 'Kaidah hajb: yang lebih dekat menghalangi yang lebih jauh (Minhaj ath-Thalibin, fashl al-hajb)',
};
const DALIL_OF = {
  husband: DALIL.spouse, wife: DALIL.spouse, son: DALIL.child, daughter: DALIL.child, sonSon: DALIL.descendant, sonDaughter: DALIL.descendant,
  father: DALIL.parent, mother: DALIL.parent, grandfather: DALIL.grandfather, grandmotherM: DALIL.grandmother, grandmotherP: DALIL.grandmother,
  fullBrother: DALIL.sibling, fullSister: DALIL.sibling, patBrother: DALIL.sibling, patSister: DALIL.sibling,
  matBrother: DALIL.maternal, matSister: DALIL.maternal,
};

/* Hitung pembagian. input: { deceased: 'm' | 'f', heirs: { [id]: jumlah }, sisa?: 'radd' | 'baitulmal' }.
   `sisa` menentukan nasib sisa harta bila tidak ada 'ashabah: radd (fatwa muta'akhkhirin Syafi'iyyah, bawaan)
   atau baitul mal (pendapat asal mazhab). Ini pilihan pendekatan fikih, jadi dijadikan parameter, bukan ditebak.
   Kembalian (supported): { supported: true, rows, ashl, aul, radd, baitulMal, base, specialCase, notes }.
   rows: satu per jenis ahli waris yang hadir —
     { id, count, status: 'fard' | 'asabah' | 'fard+asabah' | 'mahjub' | 'habis', blockedBy, shareLabel, reason,
       total: pecahan seluruh kelompok, each: pecahan per orang, siham: saham per orang dari `base` } */
function hitungInti(input) {
  const c = {};
  for (const h of HEIRS) c[h.id] = Math.max(0, Math.min(h.max, Math.floor(Number(input?.heirs?.[h.id]) || 0)));
  // Pasangan mengikuti jenis kelamin mayit.
  if (input?.deceased === 'm') c.husband = 0; else c.wife = 0;

  const present = HEIRS.filter(h => c[h.id] > 0).map(h => h.id);
  const sisaRule = input?.sisa === 'baitulmal' ? 'baitulmal' : 'radd';
  if (!present.length) return { supported: true, mazhab: 'syafii', rows: [], ashl: 1, aul: null, radd: false, sisaApplies: false, baitulMal: ONE, base: 1, specialCase: null, notes: [] };

  const maleDesc = c.son > 0 || c.sonSon > 0;
  const anyDesc = maleDesc || c.daughter > 0 || c.sonDaughter > 0;
  const fullSib = c.fullBrother + c.fullSister, patSib = c.patBrother + c.patSister, matSib = c.matBrother + c.matSister;

  // Kakek bersama saudara kandung/seayah (al-jadd wal ikhwah): dihitung dengan aturan tersendiri di bagian 3b.
  const jadd = c.grandfather > 0 && !c.father && !maleDesc && fullSib + patSib > 0;

  /* ── 1. Hajb hirman ── */
  const blocked = {};      // penghalang utama (yang pertama ditemukan)
  const blockers = {};     // semua penghalang, supaya sebabnya lengkap: mis. saudara terhalang ayah DAN anak laki-laki
  const block = (id, by) => {
    if (!(c[id] > 0)) return;
    if (!blocked[id]) blocked[id] = by;
    if (!(blockers[id] ||= []).includes(by)) blockers[id].push(by);
  };
  const live = (id) => c[id] > 0 && !blocked[id];

  if (c.son) { block('sonSon', 'son'); block('sonDaughter', 'son'); }
  if (c.daughter >= 2 && !c.sonSon) block('sonDaughter', 'daughter');
  if (c.father) { block('grandfather', 'father'); block('grandmotherP', 'father'); }
  if (c.mother) { block('grandmotherM', 'mother'); block('grandmotherP', 'mother'); }

  for (const by of ['son', 'sonSon', 'father']) if (c[by]) for (const id of ['fullBrother', 'fullSister', 'patBrother', 'patSister']) block(id, by);
  for (const by of ['son', 'daughter', 'sonSon', 'sonDaughter', 'father', 'grandfather']) if (c[by]) { block('matBrother', by); block('matSister', by); }

  const femaleDescForSisters = c.daughter > 0 || c.sonDaughter > 0;
  // Saudari kandung menjadi 'ashabah ma'al ghair bersama anak/cucu perempuan → menghalangi saudara seayah ke bawah.
  // Bersama kakek, saudara seayah tidak dihalangi di awal: mereka ikut dihitung (mu'addah), baru bagiannya ditentukan.
  const fullSisterAmg = !jadd && live('fullSister') && !c.fullBrother && femaleDescForSisters;
  if (!jadd && live('fullBrother')) { block('patBrother', 'fullBrother'); block('patSister', 'fullBrother'); }
  if (fullSisterAmg) { block('patBrother', 'fullSister'); block('patSister', 'fullSister'); }
  if (!jadd && live('fullSister') && c.fullSister >= 2 && !c.patBrother) block('patSister', 'fullSister');
  const patSisterAmg = !jadd && live('patSister') && !c.patBrother && femaleDescForSisters;

  // Rantai 'ashabah yang lebih jauh: terhalang oleh 'ashabah terdekat yang ada.
  const upper = () => (
    c.son ? 'son' : c.sonSon ? 'sonSon' : c.father ? 'father' : c.grandfather ? 'grandfather'
      : live('fullBrother') ? 'fullBrother' : fullSisterAmg ? 'fullSister'
      : live('patBrother') ? 'patBrother' : patSisterAmg ? 'patSister' : null);
  const chain = ['fullNephew', 'patNephew', 'fullUncle', 'patUncle', 'fullCousin', 'patCousin'];
  chain.forEach((id, i) => {
    const by = upper() || chain.slice(0, i).find(live);
    if (by) block(id, by);
  });

  /* ── 2. Ashabul furudh ── */
  const fard = {};     // id kelompok → { ids, f, label, reason }
  const asabahNote = {};
  // nuqshan: bagian yang turun karena hadirnya ahli waris lain (hajb nuqshan), mis. '1/2' → '1/4'.
  const give = (key, ids, f, label, reason, extra = {}) => { fard[key] = { ids, f, label, reason, ...extra }; };
  const dueDesc = 'karena ada far\' warits';

  let spouseShare = ZERO;
  if (c.husband) { spouseShare = anyDesc ? frac(1, 4) : frac(1, 2); give('husband', ['husband'], spouseShare, fracText(spouseShare), anyDesc ? 'Ada far\' warits (keturunan mayit yang mewarisi).' : 'Tidak ada far\' warits (keturunan mayit yang mewarisi).', anyDesc ? { nuqshan: `Turun dari 1/2 ${dueDesc}.` } : {}); }
  if (c.wife) { spouseShare = anyDesc ? frac(1, 8) : frac(1, 4); give('wife', ['wife'], spouseShare, fracText(spouseShare), (anyDesc ? 'Ada far\' warits (keturunan mayit yang mewarisi).' : 'Tidak ada far\' warits (keturunan mayit yang mewarisi).') + (c.wife > 1 ? ' Dibagi rata antar istri.' : ''), anyDesc ? { nuqshan: `Turun dari 1/4 ${dueDesc}.` } : {}); }

  let specialCase = null;
  if (c.mother) {
    const siblings = fullSib + patSib + matSib;
    if (anyDesc) give('mother', ['mother'], frac(1, 6), '1/6', 'Ada far\' warits (keturunan mayit yang mewarisi).', { nuqshan: `Turun dari 1/3 ${dueDesc}.` });
    else if (siblings >= 2) give('mother', ['mother'], frac(1, 6), '1/6', 'Ada jam\' minal ikhwah, yaitu dua saudara atau lebih, walaupun mereka mahjub.', { nuqshan: 'Turun dari 1/3 karena ada dua saudara atau lebih.' });
    else if (c.father && (c.husband || c.wife)) {
      specialCase = 'umariyyatain';
      give('mother', ['mother'], div(sub(ONE, spouseShare), frac(3)), '1/3 sisa', 'Mas\'alah Umariyyatain (Gharrawain): ibu mendapat sepertiga dari sisa setelah bagian suami/istri.', { dalil: DALIL.umar });
    } else give('mother', ['mother'], frac(1, 3), '1/3', 'Tidak ada far\' warits dan tidak ada jam\' minal ikhwah (dua saudara atau lebih).');
  }

  const grandmothers = ['grandmotherM', 'grandmotherP'].filter(live);
  if (grandmothers.length) give('grandmother', grandmothers, frac(1, 6), '1/6', grandmothers.length > 1 ? 'Seperenam dibagi rata antar nenek.' : 'Tidak ada ibu.');

  for (const id of ['father', 'grandfather']) {
    if (!live(id) || (jadd && id === 'grandfather')) continue;
    if (maleDesc) give(id, [id], frac(1, 6), '1/6', 'Ada far\' warits mudzakkar (keturunan laki-laki).');
    else if (anyDesc) { give(id, [id], frac(1, 6), '1/6 + sisa', 'Hanya ada far\' warits muannats: seperenam fardhan, lalu sisanya ta\'shiban.'); asabahNote[id] = 'plus'; }
  }

  if (c.daughter && !c.son) give('daughter', ['daughter'], c.daughter === 1 ? frac(1, 2) : frac(2, 3), c.daughter === 1 ? '1/2' : '2/3', c.daughter === 1 ? 'Sendirian, tanpa anak laki-laki.' : 'Dua orang atau lebih, tanpa anak laki-laki.');

  if (live('sonDaughter') && !c.sonSon) {
    if (c.daughter === 1) give('sonDaughter', ['sonDaughter'], frac(1, 6), '1/6', 'Bersama satu anak perempuan: penyempurna dua pertiga (takmilah ats-tsulutsain).', { dalil: DALIL.ibnMasud, nuqshan: 'Turun dari 1/2 karena ada satu anak perempuan.' });
    else give('sonDaughter', ['sonDaughter'], c.sonDaughter === 1 ? frac(1, 2) : frac(2, 3), c.sonDaughter === 1 ? '1/2' : '2/3', 'Tidak ada anak; menempati kedudukan anak perempuan.');
  }

  const maternal = ['matBrother', 'matSister'].filter(live);
  if (maternal.length) give('maternal', maternal, matSib === 1 ? frac(1, 6) : frac(1, 3), matSib === 1 ? '1/6' : '1/3', matSib === 1 ? 'Sendirian.' : 'Dua orang atau lebih: dibagi rata, laki-laki sama dengan perempuan.');

  if (!jadd && live('fullSister') && !c.fullBrother && !fullSisterAmg) give('fullSister', ['fullSister'], c.fullSister === 1 ? frac(1, 2) : frac(2, 3), c.fullSister === 1 ? '1/2' : '2/3', c.fullSister === 1 ? 'Sendirian, tanpa saudara kandung laki-laki.' : 'Dua orang atau lebih, tanpa saudara kandung laki-laki.');

  if (!jadd && live('patSister') && !c.patBrother && !patSisterAmg) {
    if (live('fullSister') && c.fullSister === 1) give('patSister', ['patSister'], frac(1, 6), '1/6', 'Bersama satu saudari kandung: penyempurna dua pertiga.', { dalil: DALIL.takmilah, nuqshan: 'Turun dari 1/2 karena ada satu saudari kandung.' });
    else give('patSister', ['patSister'], c.patSister === 1 ? frac(1, 2) : frac(2, 3), c.patSister === 1 ? '1/2' : '2/3', 'Tidak ada saudari kandung; menempati kedudukannya.');
  }

  /* ── 3. 'Ashabah: kelompok terdekat yang ada mengambil sisa ── */
  let asabah = null; // { males, females, kind, reason }
  const pair = (m, f, reason) => ({ males: m, females: f && live(f) ? f : null, kind: f && live(f) ? 'bil ghair' : 'binafsih', reason });
  if (c.son) asabah = pair('son', 'daughter', 'Anak laki-laki adalah penerima sisa (\'ashabah) yang paling dekat.');
  else if (live('sonSon')) asabah = pair('sonSon', 'sonDaughter', 'Tidak ada anak laki-laki; cucu laki-laki mengambil sisa.');
  else if (live('father')) asabah = { males: 'father', females: null, kind: 'binafsih', reason: 'Tidak ada keturunan laki-laki; ayah mengambil sisa.' };
  else if (live('grandfather')) asabah = { males: 'grandfather', females: null, kind: 'binafsih', reason: 'Tidak ada ayah dan keturunan laki-laki; kakek mengambil sisa.' };
  else if (live('fullBrother')) asabah = pair('fullBrother', 'fullSister', 'Saudara kandung mengambil sisa.');
  else if (fullSisterAmg) asabah = { males: null, females: 'fullSister', kind: 'ma\'al ghair', reason: 'Bersama anak/cucu perempuan, saudari kandung menjadi \'ashabah ma\'al ghair.' };
  else if (live('patBrother')) asabah = pair('patBrother', 'patSister', 'Saudara seayah mengambil sisa.');
  else if (patSisterAmg) asabah = { males: null, females: 'patSister', kind: 'ma\'al ghair', reason: 'Bersama anak/cucu perempuan, saudari seayah menjadi \'ashabah ma\'al ghair.' };
  else { const id = chain.find(live); if (id) asabah = { males: id, females: null, kind: 'binafsih', reason: `Tidak ada penerima sisa yang lebih dekat; ${name(id)} mengambil sisa.` }; }

  /* ── 3b. Kakek bersama saudara kandung/seayah (mazhab Zaid bin Tsabit, dipegang Syafi'iyyah) ──
     - Tanpa bagian pasti lain: kakek mengambil yang terbesar dari muqasamah (dihitung seperti saudara laki-laki) atau 1/3 harta.
     - Ada bagian pasti: yang terbesar dari muqasamah atas sisa, 1/3 sisa, atau 1/6 harta. Kalau sisa tidak lebih dari
       1/6, kakek tetap 1/6 (dengan 'aul bila perlu) dan saudara gugur, kecuali pada Akdariyyah.
     - Mu'addah: saudara kandung ikut menghitung saudara seayah di hadapan kakek, lalu mengambil bagian mereka: ada
       saudara kandung laki-laki → seluruh sisa; hanya saudari kandung → sampai 1/2 (satu orang) atau 2/3 (dua atau lebih),
       kelebihannya untuk saudara seayah.
     - Akdariyyah (suami, ibu, kakek, satu saudari): saudari diberi 1/2, terjadi 'aul 6 ke 9, lalu bagian kakek dan
       saudari digabung dan dibagi 2:1. */
  if (jadd) {
    const groups = Object.values(fard);
    const sumF = groups.reduce((x, g) => add(x, g.f), ZERO);
    const rem = sub(ONE, sumF);
    const SIXTH = frac(1, 6);
    const M = c.fullBrother + c.patBrother, F = c.fullSister + c.patSister;
    const sibIds = ['fullBrother', 'fullSister', 'patBrother', 'patSister'].filter(id => c[id] > 0);
    const total = {}, each = {}, info = {};
    const set = (id, t) => { total[id] = t; each[id] = div(t, frac(c[id])); };
    const splitFard = (scale) => { for (const g of groups) { const heads = g.ids.reduce((n, id) => n + c[id], 0); for (const id of g.ids) set(id, mul(div(mul(g.f, scale), frac(heads)), frac(c[id]))); } };
    // Bagi `amount` kepada sekelompok saudara, laki-laki dua bagian dan perempuan satu.
    const splitSib = (amount, male, female) => {
      const unit = div(amount, frac(c[male] * 2 + c[female]));
      if (c[male]) set(male, mul(unit, frac(2 * c[male])));
      if (c[female]) set(female, mul(unit, frac(c[female])));
    };
    const dalilJadd = 'Mazhab Zaid bin Tsabit, dipegang mazhab Syafi\'i (bab al-jadd wal ikhwah dalam kitab-kitab faraidh)';
    const notes = [], steps = [], stages = [];
    let aul = null;
    let ashl = groups.length ? groups.reduce((l, g) => lcm(l, g.f.d), 1) : 1;
    if (groups.length) steps.push(`Bagian pasti: ${groups.map(g => `${g.ids.map(name).join(' dan ')} ${g.label}`).join(', ')}. Sisanya ${fracText(rem)} untuk kakek dan saudara.`);

    const akdariyyah = c.husband && c.mother && !anyDesc && M === 0 && F === 1 && groups.length === 2 && cmp(fard.mother.f, frac(1, 3)) === 0;
    if (akdariyyah) {
      specialCase = 'akdariyyah';
      const sister = sibIds[0];
      splitFard(frac(6, 9));
      set('grandfather', frac(8, 27)); set(sister, frac(4, 27));
      aul = { from: 6, to: 9 }; ashl = 6;
      info.grandfather = { status: 'asabah', shareLabel: 'Muqasamah', reason: 'Akdariyyah: seperenam kakek digabung dengan setengah milik saudari, lalu dibagi dua banding satu.' };
      info[sister] = { status: 'fard', shareLabel: 'Muqasamah', reason: 'Akdariyyah: diberi setengah supaya tidak gugur, lalu digabung dengan bagian kakek dan dibagi dua banding satu.' };
      notes.push('Mas\'alah Akdariyyah. Menurut kaidah biasa, sisa setelah suami (1/2) dan ibu (1/3) hanya 1/6 untuk kakek, dan saudari gugur. Zaid bin Tsabit memberi saudari setengah, sehingga terjadi \'aul dari 6 ke 9; lalu bagian kakek dan saudari (4 dari 9) digabung dan dibagi dua banding satu, dan masalahnya ditashih menjadi 27.');
      steps.push('Akdariyyah: saudari diberi 1/2 dan kakek 1/6. Sahamnya: suami 3, ibu 2, kakek 1, saudari 3; jumlahnya 9, melebihi asal masalah 6, maka terjadi \'aul menjadi 9.');
      steps.push('Bagian kakek dan saudari (1 + 3 = 4 saham) digabung lalu dibagi dua banding satu. Karena 4 tidak habis dibagi 3, ditashih: 9 × 3 = 27.');
      const coins = [{ ids: ['husband'], n: 3 }, { ids: ['mother'], n: 2 }, { ids: ['grandfather'], n: 1 }, { ids: [sister], n: 3 }];
      stages.push({ key: 'ashl', slots: 6, coins, title: 'Asal masalah 6', caption: 'Saudari diberi setengah supaya tidak gugur. Keping yang diminta jadi 9, padahal yang ada hanya 6: kurang 3.' });
      stages.push({ key: 'aul', slots: 9, coins, title: '\'Aul: 6 menjadi 9', caption: 'Harta dibagi menjadi 9 keping. Jumlah keping tiap orang tetap, tetapi tiap keping jadi lebih kecil.' });
    } else if (cmp(rem, SIXTH) <= 0) {
      const claim = add(sumF, SIXTH);
      ashl = lcm(ashl, 6);
      if (cmp(claim, ONE) > 0) { aul = { from: ashl, to: (claim.n * ashl) / claim.d }; splitFard(div(ONE, claim)); set('grandfather', div(SIXTH, claim)); }
      else { splitFard(ONE); set('grandfather', SIXTH); }
      for (const id of sibIds) { set(id, ZERO); info[id] = { status: 'habis', shareLabel: '\'Ashabah', reason: 'Sisa setelah bagian pasti tidak lebih dari seperenam. Kakek mengambil seperenamnya, jadi tidak ada yang tersisa untuk saudara.' }; }
      info.grandfather = { status: 'fard', shareLabel: '1/6', reason: 'Sisa setelah bagian pasti tidak lebih dari seperenam, sedangkan kakek tidak boleh kurang dari seperenam.' };
      steps.push(`Sisa ${fracText(rem)} tidak lebih dari 1/6. Kakek tetap mendapat 1/6${aul ? `, sehingga terjadi 'aul: asal masalah ${aul.from} naik menjadi ${aul.to}` : ''}, dan saudara tidak mendapat bagian.`);
      if (aul) {
        const coins = [...groups.map(g => ({ ids: g.ids, n: (g.f.n * ashl) / g.f.d })), { ids: ['grandfather'], n: ashl / 6 }];
        stages.push({ key: 'ashl', slots: ashl, coins, title: `Asal masalah ${ashl}`, caption: `Keping yang diminta ${aul.to} buah, padahal yang ada hanya ${ashl}: kurang ${aul.to - ashl}.` });
        stages.push({ key: 'aul', slots: aul.to, coins, title: `'Aul: ${aul.from} menjadi ${aul.to}`, caption: `Harta dibagi menjadi ${aul.to} keping, sehingga bagian semua orang berkurang sebanding.` });
      }
    } else {
      const options = [['muqasamah', mul(rem, frac(2, 2 + 2 * M + F))], ['third', div(rem, frac(3))], ...(groups.length ? [['sixth', SIXTH]] : [])];
      const best = options.reduce((a, b) => (cmp(b[1], a[1]) > 0 ? b : a));
      const gf = best[1], sibRem = sub(rem, gf);
      set('grandfather', gf);
      const thirdName = groups.length ? 'sepertiga sisa' : 'sepertiga harta';
      const optText = options.map(([k, v]) => `${k === 'muqasamah' ? 'muqasamah' : k === 'third' ? thirdName : 'seperenam harta'} ${fracText(v)}`).join(', ');
      info.grandfather = {
        status: best[0] === 'muqasamah' ? 'asabah' : 'fard',
        shareLabel: best[0] === 'muqasamah' ? 'Muqasamah' : best[0] === 'third' ? (groups.length ? '1/3 sisa' : '1/3') : '1/6',
        reason: `Kakek mengambil yang terbesar dari: ${optText}.`,
      };
      steps.push(`Pilihan kakek: ${optText}. Yang terbesar ${fracText(gf)}${best[0] === 'muqasamah' ? ' (muqasamah: kakek dihitung seperti seorang saudara laki-laki)' : ''}. Sisa untuk saudara ${fracText(sibRem)}.`);
      const sibReason = 'Bersama kakek, saudara menjadi penerima sisa: mengambil apa yang tersisa setelah bagian kakek, laki-laki dua bagian dan perempuan satu.';
      if (fullSib > 0 && patSib > 0) {
        // Mu'addah
        let fullAmt = sibRem;
        if (!c.fullBrother) { const cap = c.fullSister === 1 ? frac(1, 2) : frac(2, 3); if (cmp(sibRem, cap) > 0) fullAmt = cap; }
        const patAmt = sub(sibRem, fullAmt);
        splitSib(fullAmt, 'fullBrother', 'fullSister');
        if (cmp(patAmt, ZERO) > 0) splitSib(patAmt, 'patBrother', 'patSister'); else for (const id of ['patBrother', 'patSister']) if (c[id]) set(id, ZERO);
        const capText = c.fullBrother ? 'seluruh sisa' : `sampai ${c.fullSister === 1 ? 'setengah' : 'dua pertiga'} harta`;
        for (const id of ['fullBrother', 'fullSister']) if (c[id]) info[id] = { status: 'asabah', shareLabel: '\'Ashabah', reason: `Mu'addah: saudara seayah ikut dihitung di hadapan kakek, lalu saudara kandung mengambil ${capText}.` };
        for (const id of ['patBrother', 'patSister']) if (c[id]) info[id] = cmp(patAmt, ZERO) > 0
          ? { status: 'asabah', shareLabel: '\'Ashabah', reason: 'Mu\'addah: ikut dihitung di hadapan kakek, lalu mendapat kelebihan setelah saudari kandung mengambil haknya.' }
          : { status: 'habis', shareLabel: '\'Ashabah', reason: 'Mu\'addah: ikut dihitung di hadapan kakek untuk mengurangi bagiannya, tetapi bagiannya diambil saudara kandung.' };
        notes.push('Mu\'addah: saudara kandung menghitung saudara seayah bersama mereka di hadapan kakek, supaya bagian muqasamah kakek mengecil. Setelah itu saudara kandung mengambil haknya dari bagian saudara seayah.');
        steps.push(`Mu'addah: saudara kandung mengambil ${fracText(fullAmt)}${cmp(patAmt, ZERO) > 0 ? `, kelebihannya ${fracText(patAmt)} untuk saudara seayah` : ', dan tidak ada yang tersisa untuk saudara seayah'}.`);
      } else {
        if (fullSib > 0) splitSib(sibRem, 'fullBrother', 'fullSister'); else splitSib(sibRem, 'patBrother', 'patSister');
        for (const id of sibIds) info[id] = { status: 'asabah', shareLabel: '\'Ashabah', reason: sibReason };
      }
      splitFard(ONE);
    }
    notes.push('Kakek bersama saudara kandung atau seayah dihitung menurut mazhab Zaid bin Tsabit yang dipegang mazhab Syafi\'i. Dalam mazhab Hanafi, kakek menghalangi saudara seperti ayah.');

    const rows = present.map(id => {
      const g = groups.find(x => x.ids.includes(id));
      const row = { id, count: c[id], blockedBy: null, total: total[id] || ZERO, each: each[id] || ZERO, dalil: g?.dalil || DALIL_OF[id] || DALIL.asabah, nuqshan: g?.nuqshan || null };
      if (blocked[id]) {
        const by = blockers[id].filter(b => !blocked[b]).length ? blockers[id].filter(b => !blocked[b]) : blockers[id];
        return { ...row, status: 'mahjub', blockedBy: by[0], blockedByAll: by, shareLabel: 'Mahjub', reason: `Terhalang oleh ${daftar(by.map(name))}, kerabat yang lebih dekat kepada mayit (hajb hirman).`, dalil: DALIL.hajb, nuqshan: null };
      }
      if (info[id]) return { ...row, ...info[id], dalil: dalilJadd, nuqshan: null };
      return { ...row, status: 'fard', shareLabel: g.label, reason: g.reason };
    });
    const base = rows.reduce((l, r) => (r.each.n ? lcm(l, r.each.d) : l), 1);
    for (const r of rows) r.siham = (r.each.n * base) / r.each.d;
    steps.push(`Hasil: ${rows.filter(r => r.total.n).map(r => `${name(r.id)}${r.count > 1 ? ` (${r.count} orang)` : ''} ${r.siham * r.count}/${base}`).join(', ')}.`);
    const lastStage = stages[stages.length - 1];
    stages.push({
      key: lastStage && base % lastStage.slots === 0 && base !== lastStage.slots ? 'tashih' : 'final', slots: base,
      coins: rows.filter(r => r.total.n).map(r => ({ ids: [r.id], n: r.siham * r.count, per: r.siham, count: r.count })),
      title: lastStage && base % lastStage.slots === 0 && base !== lastStage.slots ? `Tashih: ${lastStage.slots} × ${base / lastStage.slots} = ${base}` : `Pembagian akhir: ${base} keping`,
      caption: akdariyyah ? 'Empat keping milik kakek dan saudari digabung, lalu dibagi dua banding satu. Supaya bulat, tiap keping dipecah menjadi 3: kakek 8, saudari 4.' : 'Keping dibagikan kepada tiap orang: bagian pasti dulu, lalu kakek, lalu saudara.',
    });
    return { supported: true, mazhab: 'syafii', rows, aul, radd: false, sisaApplies: false, baitulMal: ZERO, base, specialCase, notes, steps, stages, ashl: aul ? aul.from : ashl };
  }

  /* ── 4. Jumlahkan: 'aul, sisa, radd ── */
  const groups = Object.values(fard);
  let sum = groups.reduce((s, g) => add(s, g.f), ZERO);
  const ashl = groups.length ? groups.reduce((l, g) => lcm(l, g.f.d), 1) : 0;
  let aul = null, radd = false, baitulMal = ZERO, sisaApplies = false;
  const notes = [];
  const total = {}; // id → pecahan kelompok
  const each = {};  // id → pecahan per orang
  const splitEqual = (ids, f) => {
    const heads = ids.reduce((n, id) => n + c[id], 0);
    for (const id of ids) { each[id] = div(f, frac(heads)); total[id] = mul(each[id], frac(c[id])); }
  };

  let remainder = sub(ONE, sum);
  // Musytarakah: sisa habis, saudara kandung 'ashabah, dan ada dua saudara seibu atau lebih.
  const musytarakah = asabah && asabah.males === 'fullBrother' && cmp(remainder, ZERO) === 0 && fard.maternal && matSib >= 2;

  if (cmp(sum, ONE) > 0) {
    aul = { from: ashl, to: (sum.n * ashl) / sum.d };
    for (const g of groups) splitEqual(g.ids, div(g.f, sum));
    remainder = ZERO;
    notes.push(`Jumlah bagian melebihi harta, jadi terjadi 'aul: asal masalah ${aul.from} naik menjadi ${aul.to}, dan bagian semua ashabul furudh berkurang sebanding.`);
  } else {
    for (const g of groups) splitEqual(g.ids, g.f);
  }

  if (musytarakah) {
    specialCase = 'musytarakah';
    const sharers = [...fard.maternal.ids, 'fullBrother', ...(live('fullSister') ? ['fullSister'] : [])];
    splitEqual(sharers, fard.maternal.f);
    notes.push('Mas\'alah Musytarakah (Himariyyah): sisa habis, maka menurut mazhab Syafi\'i saudara kandung ikut berbagi sepertiga bersama saudara seibu, dibagi rata.');
  } else if (asabah && cmp(remainder, ZERO) > 0) {
    const m = asabah.males ? c[asabah.males] : 0, f = asabah.females ? c[asabah.females] : 0;
    const unit = div(remainder, frac(asabah.males ? m * 2 + f : f));
    const put = (id, portion) => { each[id] = add(each[id] && asabahNote[id] ? each[id] : ZERO, portion); total[id] = mul(each[id], frac(c[id])); };
    if (asabah.males) put(asabah.males, mul(unit, frac(2)));
    if (asabah.females) put(asabah.females, asabah.males ? unit : unit);
    remainder = ZERO;
  }

  if (cmp(remainder, ZERO) > 0 && !asabah) {
    // Radd: sisa dikembalikan kepada ashabul furudh selain suami/istri, sebanding dengan bagiannya.
    const back = groups.filter(g => g.ids[0] !== 'husband' && g.ids[0] !== 'wife');
    sisaApplies = back.length > 0;
    if (back.length && sisaRule === 'radd') {
      const backSum = back.reduce((s, g) => add(s, g.f), ZERO);
      for (const g of back) splitEqual(g.ids, add(g.f, mul(remainder, div(g.f, backSum))));
      radd = true;
      notes.push('Tidak ada \'ashabah, jadi sisa harta dikembalikan (radd) kepada ashabul furudh selain suami/istri sebanding dengan bagiannya. Ini fatwa muta\'akhkhirin Syafi\'iyyah ketika baitul mal tidak tertata; pendapat asal mazhab menyerahkan sisa ke baitul mal.');
    } else {
      baitulMal = remainder;
      notes.push(back.length
        ? 'Tidak ada \'ashabah. Menurut pendapat asal mazhab Syafi\'i, sisa harta diserahkan ke baitul mal yang tertata, tidak dikembalikan kepada ashabul furudh.'
        : 'Tidak ada \'ashabah dan tidak ada ashabul furudh selain suami/istri. Suami/istri tidak menerima radd, jadi sisa harta untuk dzawil arham atau baitul mal.');
    }
  }

  /* ── 5. Susun baris hasil ── */
  const fardOf = (id) => groups.find(g => g.ids.includes(id));
  const rows = present.map(id => {
    const g = fardOf(id);
    const row = { id, count: c[id], blockedBy: null, total: total[id] || ZERO, each: each[id] || ZERO, dalil: g?.dalil || DALIL_OF[id] || DALIL.asabah, nuqshan: g?.nuqshan || null };
    // Penghalang yang dirinya sendiri terhalang tidak disebut (mis. kakek yang terhalang ayah), supaya tidak membingungkan.
    const by = blocked[id] ? (blockers[id].filter(b => !blocked[b]).length ? blockers[id].filter(b => !blocked[b]) : blockers[id]) : [];
    if (blocked[id]) return { ...row, status: 'mahjub', blockedBy: by[0], blockedByAll: by, shareLabel: 'Mahjub', reason: `Terhalang oleh ${daftar(by.map(name))}, kerabat yang lebih dekat kepada mayit (hajb hirman).`, dalil: DALIL.hajb, nuqshan: null };
    const isAsabah = asabah && (asabah.males === id || asabah.females === id);
    if (musytarakah && isAsabah) return { ...row, status: 'fard', shareLabel: 'Berbagi 1/3', reason: 'Musytarakah: ikut berbagi sepertiga bersama saudara seibu.', dalil: DALIL.umar };
    if (g && isAsabah) return { ...row, status: 'fard+asabah', shareLabel: g.label, reason: g.reason };
    if (g) return { ...row, status: 'fard', shareLabel: g.label, reason: g.reason };
    if (isAsabah) {
      const label = asabah.kind === 'binafsih' ? '\'Ashabah' : `'Ashabah ${asabah.kind}`;
      const extra = asabah.kind === 'bil ghair' ? ' Laki-laki mendapat dua kali bagian perempuan.' : '';
      const none = cmp(row.total, ZERO) === 0 ? ' Namun harta sudah habis oleh ashabul furudh.' : '';
      const dalil = asabah.kind === 'ma\'al ghair' ? DALIL.ibnMasud : asabah.kind === 'bil ghair' ? (DALIL_OF[id] || DALIL.asabah) : DALIL.asabah;
      return { ...row, status: none ? 'habis' : 'asabah', shareLabel: label, reason: asabah.reason + extra + none, dalil };
    }
    return { ...row, status: 'habis', shareLabel: '-', reason: 'Tidak mendapat bagian.' };
  });

  let base = rows.reduce((l, r) => (r.each.n ? lcm(l, r.each.d) : l), baitulMal.n ? baitulMal.d : 1);
  // Saham akhir selalu kelipatan asal masalah (mis. ayah + anak perempuan tetap dari 6: 3 dan 3, tidak disederhanakan jadi 2).
  // Radd punya asal masalahnya sendiri, jadi tidak dipaksa.
  if (!radd) base = lcm(base, aul ? aul.to : (ashl || 1));
  for (const r of rows) r.siham = (r.each.n * base) / r.each.d;

  /* ── 6. Langkah hitungan (jejak audit): dari furudh sampai saham akhir ── */
  const steps = [];
  const groupName = (g) => g.ids.map(name).join(' dan ');
  if (groups.length) {
    steps.push(`Bagian pasti: ${groups.map(g => `${groupName(g)} ${g.label}`).join(', ')}.`);
    const dens = [...new Set(groups.map(g => g.f.d))];
    steps.push(`Asal masalah ${ashl}${dens.length > 1 ? `, yaitu KPK dari penyebut ${dens.join(', ')}` : ''}. Sahamnya: ${groups.map(g => `${groupName(g)} ${(g.f.n * ashl) / g.f.d}`).join(', ')}; jumlahnya ${(sum.n * ashl) / sum.d}.`);
  }
  const sihamFard = groups.length ? (sum.n * ashl) / sum.d : 0;
  if (specialCase === 'umariyyatain') steps.push('Umariyyatain: sepertiga untuk ibu dihitung dari sisa setelah bagian suami/istri, bukan dari seluruh harta.');
  if (aul) steps.push(`Jumlah saham ${aul.to} melebihi asal masalah ${aul.from}, maka terjadi 'aul: asal masalah dinaikkan menjadi ${aul.to} dan tiap saham dihitung dari ${aul.to}.`);
  else if (musytarakah) steps.push('Saham habis oleh bagian pasti. Menurut mazhab Syafi\'i, saudara kandung ikut berbagi sepertiga bersama saudara seibu, dibagi rata per orang.');
  else if (asabah && groups.length && sihamFard < ashl) steps.push(`Sisa ${ashl - sihamFard} saham untuk penerima sisa ('ashabah): ${[asabah.males, asabah.females].filter(Boolean).map(name).join(' dan ')}${asabah.kind === 'bil ghair' ? ', laki-laki dua bagian dan perempuan satu bagian' : ''}.`);
  else if (asabah && !groups.length) steps.push(`Tidak ada bagian pasti. Seluruh harta untuk penerima sisa ('ashabah): ${[asabah.males, asabah.females].filter(Boolean).map(name).join(' dan ')}${asabah.kind === 'bil ghair' ? ', laki-laki dua bagian dan perempuan satu bagian' : ''}.`);
  else if (asabah && sihamFard >= ashl) steps.push('Saham habis oleh bagian pasti, jadi tidak ada sisa untuk penerima sisa (\'ashabah).');
  else if (radd) steps.push(`Sisa ${ashl - sihamFard} saham tidak punya penerima sisa, jadi dikembalikan (radd) kepada penerima bagian pasti selain suami/istri.`);
  else if (baitulMal.n) steps.push(`Sisa ${fracText(baitulMal)} harta tidak terbagi kepada ahli waris yang ada.`);
  const before = aul ? aul.to : (ashl || 1);
  if (!radd && !musytarakah && groups.length && base !== before && base % before === 0) steps.push(`Saham belum bisa dibagi bulat per orang, maka ditashih: ${before} × ${base / before} = ${base}.`);
  else if (base !== before) steps.push(`Supaya tiap orang mendapat saham bulat, pembagian dihitung dari ${base} saham.`);
  steps.push(`Hasil: ${rows.filter(r => r.total.n).map(r => `${name(r.id)}${r.count > 1 ? ` (${r.count} orang)` : ''} ${r.siham * r.count}/${base}`).join(', ')}.`);

  /* ── 7. Tahap keping saham untuk animasi: harta dibayangkan sebagai keping-keping yang sama besar ──
     Tiap tahap: { key, title, caption, slots (jumlah keping yang tersedia), coins: [{ ids, n, per?, count?, asabah?, sisa? }] }.
     Jumlah n boleh melebihi slots: itulah 'aul (keping yang diminta lebih banyak daripada yang ada). */
  const stages = [];
  const asabahIds = asabah ? [asabah.males, asabah.females].filter(Boolean) : [];
  const listNames = (ids) => ids.map(name).join(' dan ');
  if (groups.length) {
    const coins = groups.map(g => ({ ids: g.ids, n: (g.f.n * ashl) / g.f.d }));
    const left = ashl - sihamFard;
    if (left > 0) coins.push(asabah && !musytarakah ? { ids: asabahIds, n: left, asabah: true } : { ids: [], n: left, sisa: true });
    stages.push({
      key: 'ashl', slots: ashl, coins, title: `Asal masalah ${ashl}`,
      caption: `Harta dibayangkan sebagai ${ashl} keping yang sama besar. Penerima bagian pasti mengambil kepingnya lebih dulu`
        + (aul ? `. Tetapi keping yang diminta ${aul.to} buah, padahal yang ada hanya ${ashl}: kurang ${aul.to - ashl}.`
          : left > 0 && asabah && !musytarakah ? `, lalu ${left} keping sisanya untuk ${listNames(asabahIds)} sebagai penerima sisa.`
          : left > 0 ? `. Masih tersisa ${left} keping yang belum punya pemilik.` : ', dan kepingnya pas habis.'),
    });
    if (aul) stages.push({
      key: 'aul', slots: aul.to, coins, title: `'Aul: ${aul.from} menjadi ${aul.to}`,
      caption: `Jalan keluarnya, harta dibagi menjadi ${aul.to} keping, bukan ${aul.from}. Jumlah keping tiap orang tetap, tetapi tiap keping jadi lebih kecil, sehingga bagian semua orang berkurang sebanding.`,
    });
  }
  const finalCoins = rows.filter(r => r.total.n).map(r => ({ ids: [r.id], n: r.siham * r.count, per: r.siham, count: r.count }));
  if (baitulMal.n) finalCoins.push({ ids: [], n: (baitulMal.n * base) / baitulMal.d, sisa: true });
  const last = stages[stages.length - 1];
  const alreadyFinal = last && last.slots === base && !radd && !musytarakah && last.coins.every(k => !k.sisa && k.ids.length === 1 && c[k.ids[0]] === 1);
  if (!alreadyFinal) {
    const factor = last && base % last.slots === 0 ? base / last.slots : 0;
    stages.push({
      key: radd ? 'radd' : musytarakah ? 'musytarakah' : factor > 1 ? 'tashih' : 'final', slots: base, coins: finalCoins,
      title: radd ? `Radd: dibagi dari ${base} keping` : musytarakah ? 'Musytarakah: berbagi sepertiga' : factor > 1 ? `Tashih: ${last.slots} × ${factor} = ${base}` : `Pembagian akhir: ${base} keping`,
      caption: radd ? 'Tidak ada penerima sisa, jadi keping yang tersisa dikembalikan kepada penerima bagian pasti selain suami/istri, sebanding dengan bagiannya.'
        : musytarakah ? 'Keping sudah habis oleh bagian pasti. Dalam mazhab Syafi\'i, saudara kandung ikut berbagi keping sepertiga milik saudara seibu, dibagi rata per orang.'
        : factor > 1 ? `Keping belum bisa dibagi rata per orang, jadi tiap keping dipecah menjadi ${factor}. Nilai harta tidak berubah, hanya kepingnya yang lebih kecil.`
        : 'Keping dibagikan kepada tiap orang.',
    });
  }

  return {
    supported: true, mazhab: 'syafii', rows, aul, radd, sisaApplies, baitulMal, base, specialCase, notes, steps, stages,
    ashl: ashl || (asabah ? (asabah.males ? c[asabah.males] * 2 : 0) + (asabah.females ? c[asabah.females] : 0) : 1),
  };
}

/* ── Katalog aturan ── tiap aturan punya ID, kondisi pemicu, pengecualian, dasar, mazhab, dan versi, supaya hasil bisa
   diaudit: aturan mana yang dipakai pada satu kasus, dan kasus mana yang terdampak bila satu aturan dikoreksi.
   `telaah` diisi nama penelaah setelah aturan diperiksa pengajar faraidh; null = belum ditelaah. */
const R = (id, nama, pemicu, pengecualian, dasar) => ({ id, nama, pemicu, pengecualian, dasar, mazhab: 'syafii', versi: 1, telaah: null });
export const RULES = Object.fromEntries([
  R('FRD-ZAWJ', 'Bagian suami', '1/2 bila istri yang wafat tidak punya keturunan; 1/4 bila punya.', 'Tidak menerima radd.', DALIL.spouse),
  R('FRD-ZAWJAH', 'Bagian istri', '1/4 bila suami yang wafat tidak punya keturunan; 1/8 bila punya. Dibagi rata antar istri.', 'Tidak menerima radd.', DALIL.spouse),
  R('FRD-BINT', 'Bagian anak perempuan', 'Satu orang 1/2, dua atau lebih 2/3, tanpa anak laki-laki.', 'Bersama anak laki-laki menjadi \'ashabah bil ghair.', DALIL.child),
  R('FRD-BINT-IBN', 'Bagian cucu perempuan dari anak laki-laki', 'Menempati kedudukan anak perempuan bila anak tidak ada; 1/6 bersama satu anak perempuan.', 'Terhalang anak laki-laki, dan dua anak perempuan kecuali ada cucu laki-laki.', DALIL.ibnMasud),
  R('FRD-AB', 'Bagian ayah', '1/6 bila ada keturunan laki-laki; 1/6 lalu sisa bila hanya ada keturunan perempuan.', 'Tanpa keturunan menjadi \'ashabah.', DALIL.parent),
  R('FRD-JADD', 'Bagian kakek', 'Seperti ayah bila ayah tidak ada.', 'Bersama saudara kandung/seayah berlaku JADD-IKHWAH.', DALIL.grandfather),
  R('FRD-UMM', 'Bagian ibu', '1/6 bila ada keturunan atau dua saudara atau lebih; selain itu 1/3.', 'Umariyyatain: 1/3 dari sisa.', DALIL.parent),
  R('FRD-JADDAH', 'Bagian nenek', '1/6, dibagi rata bila lebih dari satu.', 'Terhalang ibu; nenek dari ayah juga terhalang ayah.', DALIL.grandmother),
  R('FRD-AKH-LIUMM', 'Bagian saudara seibu', 'Satu orang 1/6, dua atau lebih 1/3 dibagi rata tanpa beda laki-laki dan perempuan.', 'Terhalang keturunan, ayah, dan kakek.', DALIL.maternal),
  R('FRD-UKHT', 'Bagian saudari kandung', 'Satu orang 1/2, dua atau lebih 2/3, tanpa saudara kandung laki-laki.', 'Menjadi \'ashabah bersama saudaranya atau bersama anak/cucu perempuan.', DALIL.sibling),
  R('FRD-UKHT-LIAB', 'Bagian saudari seayah', 'Seperti saudari kandung bila ia tidak ada; 1/6 bersama satu saudari kandung.', 'Terhalang dua saudari kandung kecuali ada saudara seayah.', DALIL.sibling),
  R('ASB-NAFS', '\'Ashabah binafsih', 'Laki-laki terdekat mengambil sisa setelah bagian pasti.', 'Tidak mendapat apa-apa bila sisa habis.', DALIL.asabah),
  R('ASB-GHAIR', '\'Ashabah bil ghair', 'Perempuan bersama laki-laki sederajat: laki-laki dua bagian, perempuan satu.', 'Tidak berlaku untuk saudara seibu.', DALIL.child),
  R('ASB-MAAGHAIR', '\'Ashabah ma\'al ghair', 'Saudari kandung/seayah bersama anak atau cucu perempuan mengambil sisa.', 'Tidak berlaku bila ada saudaranya yang laki-laki.', DALIL.ibnMasud),
  R('HJB-HIRMAN', 'Hajb hirman', 'Kerabat yang lebih dekat menghalangi yang lebih jauh secara total.', 'Suami, istri, ayah, ibu, dan anak tidak pernah terhalang total.', DALIL.hajb),
  R('HJB-NUQSHAN', 'Hajb nuqshan', 'Bagian turun karena hadirnya ahli waris lain.', '', DALIL.hajb),
  R('AWL', '\'Aul', 'Jumlah bagian pasti melebihi harta: asal masalah dinaikkan, semua berkurang sebanding.', '', 'Ijma\' sahabat pada masa Umar bin al-Khaththab; dipegang empat mazhab'),
  R('RADD', 'Radd', 'Ada sisa tanpa \'ashabah: dikembalikan kepada penerima bagian pasti selain suami/istri.', 'Pendapat asal mazhab: sisa ke baitul mal yang tertata.', 'Fatwa muta\'akhkhirin Syafi\'iyyah (Minhaj ath-Thalibin)'),
  R('TASHIH', 'Tashih', 'Saham kelompok tidak habis dibagi jumlah orangnya: asal masalah dikalikan.', '', 'Kaidah hisab faraidh'),
  R('KH-UMARIYYATAIN', 'Umariyyatain (Gharrawain)', 'Suami atau istri, ayah, dan ibu, tanpa keturunan dan tanpa dua saudara.', 'Bila kakek menggantikan ayah, ibu tetap 1/3 penuh.', DALIL.umar),
  R('KH-MUSYTARAKAH', 'Musytarakah', 'Suami, ibu atau nenek, dua saudara seibu atau lebih, dan saudara kandung yang mencakup laki-laki, sehingga sisa habis.', 'Saudara seayah tidak ikut berbagi.', DALIL.umar),
  R('KH-AKDARIYYAH', 'Akdariyyah', 'Suami, ibu, kakek, dan satu saudari kandung atau seayah, tanpa ahli waris lain.', 'Bila saudarinya dua, atau ada saudara laki-laki, berlaku JADD-IKHWAH biasa.', 'Mazhab Zaid bin Tsabit, dipegang mazhab Syafi\'i'),
  R('JADD-IKHWAH', 'Kakek bersama saudara', 'Kakek mengambil yang terbesar dari muqasamah, 1/3 sisa (atau 1/3 harta), atau 1/6 harta.', 'Tidak kurang dari 1/6; bila sisa tidak cukup, saudara gugur.', 'Mazhab Zaid bin Tsabit, dipegang mazhab Syafi\'i'),
  R('JADD-MUADDAH', 'Mu\'addah', 'Saudara kandung menghitung saudara seayah di hadapan kakek, lalu mengambil bagian mereka.', 'Saudari kandung hanya mengambil sampai 1/2 (satu) atau 2/3 (dua atau lebih).', 'Mazhab Zaid bin Tsabit, dipegang mazhab Syafi\'i'),
].map(r => [r.id, r]));

const FARD_RULE = { husband: 'FRD-ZAWJ', wife: 'FRD-ZAWJAH', daughter: 'FRD-BINT', sonDaughter: 'FRD-BINT-IBN', father: 'FRD-AB', grandfather: 'FRD-JADD', mother: 'FRD-UMM',
  grandmotherM: 'FRD-JADDAH', grandmotherP: 'FRD-JADDAH', matBrother: 'FRD-AKH-LIUMM', matSister: 'FRD-AKH-LIUMM', fullSister: 'FRD-UKHT', patSister: 'FRD-UKHT-LIAB' };
// Tautan untuk dasar yang punya halaman rujukan tetap.
const dalilUrl = (d) => (/An-Nisa: 176/.test(d) ? 'https://quran.com/4/176' : /An-Nisa: 12/.test(d) ? 'https://quran.com/4/12' : /An-Nisa: 11/.test(d) ? 'https://quran.com/4/11'
  : /no\. 6732/.test(d) ? 'https://sunnah.com/bukhari:6732' : /no\. 6736/.test(d) ? 'https://sunnah.com/bukhari:6736' : null);


/* ── Ta'lil berbahasa Arab ── tiap bagian dijelaskan dengan ungkapan yang lazim di kitab faraidh, supaya mahasiswa
   yang belajar dari muqarrar berbahasa Arab mengenalinya. Kalimat disusun dengan «لِـ» dan mashdar supaya tidak
   bergantung pada tashrif mudzakkar/muannats/jamak. Bentuk: [mufrad, jamak, mutsanna majrur]. */
const AR_NAME = {
  husband: ['الزوج'], wife: ['الزوجة', 'الزوجات', 'الزوجتين'], son: ['الابن', 'الأبناء', 'الابنين'], daughter: ['البنت', 'البنات', 'البنتين'],
  sonSon: ['ابن الابن', 'أبناء الابن', 'ابني الابن'], sonDaughter: ['بنت الابن', 'بنات الابن', 'بنتي الابن'],
  father: ['الأب'], mother: ['الأم'], grandfather: ['الجد'], grandmotherM: ['الجدة أم الأم'], grandmotherP: ['الجدة أم الأب'],
  fullBrother: ['الأخ الشقيق', 'الإخوة الأشقاء', 'الأخوين الشقيقين'], fullSister: ['الأخت الشقيقة', 'الأخوات الشقيقات', 'الأختين الشقيقتين'],
  patBrother: ['الأخ لأب', 'الإخوة لأب', 'الأخوين لأب'], patSister: ['الأخت لأب', 'الأخوات لأب', 'الأختين لأب'],
  matBrother: ['الأخ لأم', 'الإخوة لأم', 'الأخوين لأم'], matSister: ['الأخت لأم', 'الأخوات لأم', 'الأختين لأم'],
  fullNephew: ['ابن الأخ الشقيق', 'أبناء الأخ الشقيق', 'ابني الأخ الشقيق'], patNephew: ['ابن الأخ لأب', 'أبناء الأخ لأب', 'ابني الأخ لأب'],
  fullUncle: ['العم الشقيق', 'الأعمام الأشقاء', 'العمين الشقيقين'], patUncle: ['العم لأب', 'الأعمام لأب', 'العمين لأب'],
  fullCousin: ['ابن العم الشقيق', 'أبناء العم الشقيق', 'ابني العم الشقيق'], patCousin: ['ابن العم لأب', 'أبناء العم لأب', 'ابني العم لأب'],
};
export const AR_FRAC = { '1/2': 'النصف', '1/4': 'الربع', '1/8': 'الثمن', '2/3': 'الثلثان', '1/3': 'الثلث', '1/6': 'السدس' };
export const arName = (id, n = 1) => { const a = AR_NAME[id]; return n === 1 ? a[0] : n === 2 && a[2] ? a[2] : a[1] || a[0]; };
// «لِـ» + اسم: "ال…" menjadi "لل…".
const li = (name) => (name.startsWith('ال') ? 'لل' + name.slice(2) : 'ل' + name);
const PAIR = { daughter: 'son', sonDaughter: 'sonSon', fullSister: 'fullBrother', patSister: 'patBrother' };

const taklil = (x, r, cnt) => {
  const N = arName(x.id, x.count), L = li(N);
  const anyDesc = ['son', 'daughter', 'sonSon', 'sonDaughter'].some(k => cnt[k]);
  const maleDesc = cnt.son || cnt.sonSon;
  const sibs = ['fullBrother', 'fullSister', 'patBrother', 'patSister', 'matBrother', 'matSister'].reduce((t, k) => t + (cnt[k] || 0), 0);
  const rule = x.rules[0], F = AR_FRAC[x.shareLabel];
  if (x.status === 'mahjub') return `لا شيء ${L} لوجود ${(x.blockedByAll || [x.blockedBy]).map(b => arName(b, cnt[b])).join(' و')} (حجب حرمان)`;
  if (rule === 'KH-AKDARIYYAH') return 'الأكدرية: يُفرض للجد السدس وللأخت النصف، ثم يُجمع نصيباهما ويُقسم بينهما للذكر مثل حظ الأنثيين';
  if (rule === 'KH-MUSYTARAKAH') return x.id.startsWith('mat') ? 'للإخوة لأم الثلث فرضًا، ويشاركهم فيه الأشقاء (المسألة المشتركة)' : 'المسألة المشتركة: يشارك الأشقاءُ الإخوةَ لأم في الثلث بالسوية';
  if (rule === 'KH-UMARIYYATAIN') return 'للأم ثلث الباقي بعد فرض أحد الزوجين (إحدى الغرّاوين)';
  if (rule === 'JADD-IKHWAH' || rule === 'JADD-MUADDAH') {
    if (x.id === 'grandfather') return x.shareLabel === 'Muqasamah' ? 'للجد المقاسمة مع الإخوة لأنها الأحظ له' : x.shareLabel === '1/3 sisa' ? 'للجد ثلث الباقي لأنه الأحظ له'
      : x.shareLabel === '1/3' ? 'للجد ثلث المال لأنه الأحظ له' : 'للجد السدس، ولا ينقص عنه';
    if (rule === 'JADD-MUADDAH') return x.id.startsWith('full') ? 'المعادّة: يَعُدّ الأشقاءُ الإخوةَ لأب على الجد ثم يأخذون نصيبهم'
      : x.total.n ? 'المعادّة: للإخوة لأب ما فضل بعد نصيب الشقيقة' : 'المعادّة: يُعَدّ الإخوة لأب على الجد ولا شيء لهم';
    return x.total.n ? `${L} الباقي بعد نصيب الجد، للذكر مثل حظ الأنثيين` : `لا شيء ${L} لاستغراق الفروض ونصيب الجد التركة`;
  }
  if (rule === 'ASB-GHAIR') { const m = PAIR[x.id] || x.id, f = Object.keys(PAIR).find(k => PAIR[k] === m); return `الباقي ${li(arName(m, cnt[m]))} و${arName(f, cnt[f])} تعصيبًا، للذكر مثل حظ الأنثيين (عصبة بالغير)`; }
  if (rule === 'ASB-MAAGHAIR') return `${L} الباقي تعصيبًا مع الغير لوجود الفرع الوارث المؤنث`;
  if (x.status === 'habis') return `لا شيء ${L} لاستغراق الفروض التركة`;
  if (x.status === 'fard+asabah') return `${L} السدس فرضًا والباقي تعصيبًا لوجود الفرع الوارث المؤنث`;
  if (rule === 'ASB-NAFS') {
    // Laki-laki dalam pasangan bil ghair (anak lk bersama anak pr, dst.)
    const f = Object.keys(PAIR).find(k => PAIR[k] === x.id);
    if (f && r.rows.some(y => y.id === f && /bil ghair/.test(y.shareLabel))) return `الباقي ${L} و${arName(f, cnt[f])} تعصيبًا، للذكر مثل حظ الأنثيين`;
    return `${L} الباقي تعصيبًا (عصبة بالنفس)${x.id === 'father' || x.id === 'grandfather' ? ' لعدم الفرع الوارث' : ''}`;
  }
  // Bagian pasti
  const why = {
    husband: anyDesc ? 'لوجود الفرع الوارث' : 'لعدم الفرع الوارث', wife: anyDesc ? 'لوجود الفرع الوارث' : 'لعدم الفرع الوارث',
    mother: anyDesc ? 'لوجود الفرع الوارث' : sibs >= 2 ? 'لوجود جمع من الإخوة' : 'لعدم الفرع الوارث وعدم الجمع من الإخوة',
    father: 'لوجود الفرع الوارث المذكر', grandfather: 'لوجود الفرع الوارث المذكر',
    daughter: x.count === 1 ? 'لانفرادها وعدم المعصِّب' : 'لعدم المعصِّب',
    sonDaughter: x.shareLabel === '1/6' ? 'تكملةً للثلثين مع البنت الواحدة' : 'لعدم الولد وعدم المعصِّب',
    fullSister: x.count === 1 ? 'لانفرادها وعدم المعصِّب' : 'لعدم المعصِّب',
    patSister: x.shareLabel === '1/6' ? 'تكملةً للثلثين مع الأخت الشقيقة' : 'لعدم الشقيقة وعدم المعصِّب',
  }[x.id];
  if (x.id.startsWith('grandmother')) return cnt.grandmotherM && cnt.grandmotherP && r.rows.filter(y => y.id.startsWith('grandmother') && y.status !== 'mahjub').length === 2 ? 'للجدتين السدس فرضًا يُقسم بينهما بالسوية' : 'للجدة السدس فرضًا لعدم الأم';
  if (x.id.startsWith('mat')) return (cnt.matBrother || 0) + (cnt.matSister || 0) >= 2 ? 'للإخوة لأم الثلث فرضًا يُقسم بينهم بالسوية، ذكرهم وأنثاهم سواء' : `${L} السدس فرضًا لعدم الفرع الوارث والأصل الوارث المذكر`;
  return F ? `${L} ${F} فرضًا ${why || ''}`.trim() : null;
};

// Tempelkan ID aturan dan tautan dasar ke tiap baris, lalu daftar aturan yang dipakai pada kasus ini.
const annotate = (r) => {
  if (!r.supported || !r.rows) return r;
  const jaddMode = r.rows.some(x => /Zaid bin Tsabit/.test(x.dalil || ''));
  for (const x of r.rows) {
    const main = x.status === 'mahjub' ? 'HJB-HIRMAN'
      : jaddMode && /Zaid bin Tsabit/.test(x.dalil) ? (r.specialCase === 'akdariyyah' ? 'KH-AKDARIYYAH' : /Mu'addah/.test(x.reason) ? 'JADD-MUADDAH' : 'JADD-IKHWAH')
      : x.shareLabel === 'Berbagi 1/3' ? 'KH-MUSYTARAKAH'
      : x.shareLabel === '1/3 sisa' && x.id === 'mother' ? 'KH-UMARIYYATAIN'
      : /bil ghair/.test(x.shareLabel) ? 'ASB-GHAIR' : /ma'al ghair/.test(x.shareLabel) ? 'ASB-MAAGHAIR' : /^'Ashabah/.test(x.shareLabel) ? 'ASB-NAFS'
      : FARD_RULE[x.id] || 'ASB-NAFS';
    x.rules = [main, ...(x.status === 'fard+asabah' ? ['ASB-NAFS'] : []), ...(x.nuqshan ? ['HJB-NUQSHAN'] : [])];
    x.dalilUrl = dalilUrl(x.dalil || '');
  }
  const cnt = Object.fromEntries(r.rows.map(x => [x.id, x.count]));
  for (const x of r.rows) x.arab = taklil(x, r, cnt);
  const before = r.aul ? r.aul.to : r.ashl;
  // Ringkasan hisab dengan ungkapan kitab.
  r.arab = r.radd ? `أصل المسألة من ${r.ashl}، وبالردّ تصير من ${r.base}`
    : !r.aul && (r.ashl <= 1 || r.base % r.ashl !== 0) ? `المسألة من ${r.base}`
    : [`أصل المسألة من ${r.aul ? r.aul.from : r.ashl}`, ...(r.aul ? [`وعالت إلى ${r.aul.to}`] : []), ...(r.base !== before ? [`وتصحّ من ${r.base}`] : [])].join('، ');
  r.rules = [...new Set([...r.rows.flatMap(x => x.rules), ...(r.aul ? ['AWL'] : []), ...(r.radd ? ['RADD'] : []), ...(r.base !== before ? ['TASHIH'] : []),
    ...(r.specialCase === 'musytarakah' ? ['KH-MUSYTARAKAH'] : [])])];
  return r;
};

export function hitungWaris(input) { return annotate(hitungInti(input)); }

/* Laporan terstruktur satu kasus (untuk audit dan tes regresi). estate = harta bersih (angka) atau 0.
   Nominal dihitung dari pecahan eksak, baru diubah ke angka di sini. */
export function laporanKasus(input, { caseId = null, estate = 0 } = {}) {
  const r = hitungWaris(input);
  const val = (f) => f.n / f.d;
  const rows = r.rows || [];
  const amounts = rows.map(x => ({ id: x.id, jumlah_orang: x.count, per_orang: (estate * x.each.n) / x.each.d, bersama: (estate * x.total.n) / x.total.d }));
  const totalShare = rows.reduce((t, x) => t + val(x.total), 0) + (r.baitulMal ? val(r.baitulMal) : 0);
  const totalAmount = amounts.reduce((t, a) => t + a.bersama, 0) + (r.baitulMal ? estate * val(r.baitulMal) : 0);
  const checks = {
    saham_penuh: Math.abs(totalShare - 1) < 1e-9,
    nominal_sama_dengan_harta: Math.abs(totalAmount - estate) < 0.005,
    mahjub_tanpa_saham: rows.every(x => x.status !== 'mahjub' || x.total.n === 0),
    semua_aturan_berdasar: rows.every(x => (x.rules || []).length > 0 && x.rules.every(id => RULES[id]?.dasar)),
  };
  return {
    case_id: caseId, madhhab: r.mazhab || 'syafii', estate_net: estate,
    heirs: rows.map(x => ({ id: x.id, nama: HEIR_BY_ID[x.id].label, jumlah: x.count })),
    relationships: rows.map(x => ({ id: x.id, arab: HEIR_BY_ID[x.id].ar, kelompok: HEIR_BY_ID[x.id].group })),
    inheritance_impediments: 'Diandaikan tidak ada (pembunuhan, beda agama); tidak disimpulkan dari hubungan keluarga.',
    hijab_status: Object.fromEntries(rows.map(x => [x.id, x.status === 'mahjub' ? 'mahjub' : x.nuqshan ? 'nuqshan' : 'tidak'])),
    hijab_reason: Object.fromEntries(rows.filter(x => x.status === 'mahjub' || x.nuqshan).map(x => [x.id, x.status === 'mahjub' ? x.reason : x.nuqshan])),
    fixed_shares: Object.fromEntries(rows.filter(x => x.status === 'fard' || x.status === 'fard+asabah').map(x => [x.id, x.shareLabel])),
    residuary_classification: Object.fromEntries(rows.filter(x => /Ashabah|Muqasamah/.test(x.shareLabel) || x.status === 'fard+asabah').map(x => [x.id, x.shareLabel])),
    special_case_detected: r.specialCase || null,
    rule_ids_applied: r.rules || [],
    original_asl_al_masalah: r.aul ? r.aul.from : r.ashl,
    awl_denominator: r.aul ? r.aul.to : null,
    tashih_denominator: r.base,
    final_shares: Object.fromEntries(rows.map(x => [x.id, { bersama: fracText(x.total), per_orang: fracText(x.each), saham_per_orang: x.siham }])),
    individual_amounts: amounts,
    calculation_steps: r.steps || [],
    fiqh_explanations: Object.fromEntries(rows.map(x => [x.id, x.reason])),
    references: [...new Set(rows.map(x => x.dalil))],
    validation_status: !r.supported ? 'memerlukan verifikasi' : Object.values(checks).every(Boolean) ? 'valid' : 'tidak valid',
    validation_checks: checks,
  };
}

/* Munasakhat: seorang ahli waris wafat sebelum harta pewaris pertama dibagi. Tiap kematian dihitung sebagai peristiwa
   tersendiri; bagian orang yang wafat dari kasus pertama menjadi (bagian dari) peninggalannya di kasus kedua.
   input: { pertama: { deceased, heirs }, harta, wafat: id ahli waris yang wafat (satu orang dari jenis itu),
            kedua: { deceased, heirs }, hartaLain = 0,
            sama: { [id di kasus kedua]: id di kasus pertama } untuk orang yang sama di dua kasus (mis. saudara yang juga anak) }
   Kembalian: { ok, pertama, kedua, bagianWafat, penerima: [{ kunci, dariPertama, dariKedua, total, jumlahOrang }], total }. */
export function hitungMunasakhat({ pertama, harta, wafat, kedua, hartaLain = 0, sama = {} }) {
  const r1 = hitungWaris(pertama), r2 = hitungWaris(kedua);
  const val = (f) => f.n / f.d;
  const mati = (r1.rows || []).find(x => x.id === wafat);
  if (!r1.supported || !r2.supported || !mati || mati.each.n === 0) return { ok: false, status: 'invalid', pertama: r1, kedua: r2 };
  const kali = (uang, f) => (uang * f.n) / f.d; // kalikan dulu baru bagi, supaya nominal bulat tidak meleset
  const bagianWafat = kali(harta, mati.each);
  const harta2 = bagianWafat + hartaLain;
  const penerima = [];
  for (const x of r1.rows) {
    const orang = x.id === wafat ? x.count - 1 : x.count; // yang wafat tidak lagi menerima langsung
    if (orang > 0 && x.total.n) penerima.push({ kunci: `1:${x.id}`, id: x.id, jumlahOrang: orang, dariPertama: kali(harta, x.each), dariKedua: 0 });
  }
  for (const x of r2.rows) {
    if (!x.total.n) continue;
    const share = kali(harta2, x.each);
    const same = sama[x.id] && penerima.find(p => p.id === sama[x.id] && p.kunci.startsWith('1:'));
    // Orang yang sama hanya digabung bila jumlah orangnya satu di kedua sisi; selain itu dicatat terpisah supaya tidak salah hitung.
    if (same && same.jumlahOrang === 1 && x.count === 1) same.dariKedua += share;
    else penerima.push({ kunci: `2:${x.id}`, id: x.id, jumlahOrang: x.count, dariPertama: 0, dariKedua: share });
  }
  for (const p of penerima) p.total = p.dariPertama + p.dariKedua;
  const sisa = harta * val(r1.baitulMal) + harta2 * val(r2.baitulMal);
  const total = penerima.reduce((t, p) => t + p.total * p.jumlahOrang, 0) + sisa;
  return { ok: Math.abs(total - (harta + hartaLain)) < 0.005, pertama: r1, kedua: r2, bagianWafat, hartaKedua: harta2, penerima, total };
}

/* Munasakhat bertingkat: beberapa orang wafat berurutan sebelum harta pewaris pertama dibagi.
   input: { harta, pertama: { deceased, heirs }, lanjutan: [{ wafat: kunci pemegang hak, kasus: { deceased, heirs },
            sama: { [id ahli waris di kasus ini]: kunci pemegang hak yang sudah ada }, hartaLain }] }
   Kunci pemegang hak: "<nomor kasus>:<id ahli waris>", mis. "1:fullSister".
   Yang wafat membawa SELURUH haknya sampai saat itu (dari semua kasus sebelumnya) sebagai peninggalannya.
   Kembalian: { ok, kasus: [hasil tiap kematian], harta: [harta tiap kematian], pemegang: [{ kunci, id, jumlahOrang, perOrang }], total }. */
export function hitungMunasakhatBertingkat({ harta, pertama, lanjutan = [] }) {
  const kali = (uang, f) => (uang * f.n) / f.d;
  const kasus = [hitungWaris(pertama)], hartaKasus = [harta];
  if (!kasus[0].supported) return { ok: false, status: 'invalid', kasus };
  let pemegang = kasus[0].rows.filter(x => x.total.n).map(x => ({ kunci: `1:${x.id}`, id: x.id, jumlahOrang: x.count, perOrang: kali(harta, x.each) }));
  let masuk = harta, sisa = kali(harta, kasus[0].baitulMal);
  lanjutan.forEach((step, i) => {
    const n = i + 2;
    const mati = pemegang.find(p => p.kunci === step.wafat);
    if (!mati) throw new Error(`Pemegang hak ${step.wafat} tidak ada pada kematian ke-${n}`);
    const peninggalan = mati.perOrang + (step.hartaLain || 0);
    masuk += step.hartaLain || 0;
    pemegang = pemegang.map(p => (p === mati ? { ...p, jumlahOrang: p.jumlahOrang - 1 } : p)).filter(p => p.jumlahOrang > 0);
    const r = hitungWaris(step.kasus);
    kasus.push(r); hartaKasus.push(peninggalan);
    sisa += kali(peninggalan, r.baitulMal);
    for (const x of r.rows) {
      if (!x.total.n) continue;
      const bagian = kali(peninggalan, x.each);
      const lama = step.sama?.[x.id] && x.count === 1 ? pemegang.find(p => p.kunci === step.sama[x.id] && p.jumlahOrang === 1) : null;
      if (lama) lama.perOrang += bagian;
      else pemegang.push({ kunci: `${n}:${x.id}`, id: x.id, jumlahOrang: x.count, perOrang: bagian });
    }
  });
  const total = pemegang.reduce((t, p) => t + p.perOrang * p.jumlahOrang, 0) + sisa;
  return { ok: Math.abs(total - masuk) < 0.005, kasus, harta: hartaKasus, pemegang, total };
}
