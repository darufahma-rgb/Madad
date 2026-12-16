/* Talqeeh — Mesin Taqthi' Arudh (tanpa AI, semua aturan di kode).
   Alur: bait berharakat → kitabah 'arudhiyyah (huruf yang diucapkan) → rumus harakat/sukun (1 = mutaharrik "/", 0 = sakin "0")
   → dicocokkan dengan 16 bahr beserta zihaf dan 'illah yang lazim (aturan Khalil + Akhfasy untuk mutadarik).
   Syarat input: harakat lengkap dan hamzah qath' ditulis (أ/إ). Huruf tanpa tanda di tengah kata dibaca sakin. */

const FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', SUKUN = 'ْ', SHADDA = 'ّ';
const TAN_F = 'ً', TAN_D = 'ٌ', TAN_K = 'ٍ', DAGGER = 'ٰ', MADDA = 'ٓ', HAMZA_UP = 'ٔ', HAMZA_DOWN = 'ٕ';
const TANWIN = { [TAN_F]: FATHA, [TAN_D]: DAMMA, [TAN_K]: KASRA };
const MARKS = new Set([FATHA, DAMMA, KASRA, SUKUN, SHADDA, TAN_F, TAN_D, TAN_K, DAGGER, MADDA, HAMZA_UP, HAMZA_DOWN]);
const isLetter = (c) => /[ء-غف-يٱ]/.test(c);
const SUN = new Set('تثدذرزسشصضطظلن');
const PREFIX = new Set('وفبكل');
const MADD_OF = { [FATHA]: 'ا', [DAMMA]: 'و', [KASRA]: 'ي' };

// ---------- 1. Memecah teks jadi kata → huruf + tanda ----------
const parseWord = (w) => {
  const out = [];
  for (const c of w) {
    if (isLetter(c)) {
      if (c === 'آ') { out.push({ ch: 'أ', marks: new Set([FATHA]) }); out.push({ ch: 'ا', marks: new Set() }); continue; }
      out.push({ ch: c === 'ٱ' ? 'ا' : c, marks: new Set(), wasl: c === 'ٱ' });
    } else if (MARKS.has(c) && out.length) {
      const L = out[out.length - 1];
      if (c === MADDA && L.ch === 'ا') { L.ch = 'أ'; L.marks.add(FATHA); out.push({ ch: 'ا', marks: new Set() }); continue; }
      if (c === HAMZA_UP && L.ch === 'ا') { L.ch = 'أ'; continue; }
      if (c === HAMZA_DOWN && L.ch === 'ا') { L.ch = 'إ'; continue; }
      L.marks.add(c);
    }
  }
  return out;
};

// Kata yang tulisannya berbeda dengan bacaannya (alif yang tidak ditulis, huruf yang tidak dibaca).
const skel = (letters) => letters.map(l => l.ch).join('');
const daggerAt = (letters, i) => { if (letters[i]) { letters[i].marks.add(DAGGER); if (![FATHA, DAMMA, KASRA].some(h => letters[i].marks.has(h))) letters[i].marks.add(FATHA); } };
const applyLexicon = (letters) => {
  let s = skel(letters);
  let off = 0;
  // Buang huruf sambung (و/ف) di depan untuk mencocokkan kamus.
  if (s.length > 3 && (s[0] === 'و' || s[0] === 'ف') && /^(و|ف)(هذ|ذل|لكن|أول|الله|لله|بالله|إله|الرحمن)/.test(s)) { off = 1; s = s.slice(1); }
  if (/^(هذا|هذه|هذي|هذان|هذين|هؤلاء)$/.test(s)) daggerAt(letters, off);
  else if (/^(ذلك|ذلكم|ذلكما)$/.test(s)) daggerAt(letters, off);
  else if (/^(لكن|لكنما|لكنه|لكنها|لكنني|لكني)$/.test(s)) daggerAt(letters, off);
  else if (/^(أولئك|أولاء|أولو|أولي|أولات)$/.test(s)) letters[off + 1].silent = true;
  else if (/^(إله|إلهي|إلها|إلهنا|إلهك)$/.test(s)) daggerAt(letters, off + 1);
  else if (/^(الإله)$/.test(s)) daggerAt(letters, off + 3);
  else if (/^(الرحمن|رحمن)$/.test(s)) daggerAt(letters, off + s.indexOf('من'));
  else if (/^(عمرو)$/.test(s)) letters[off + 3].silent = true;
  else if (/^(مائة|مائتا|مائتان|مائتين)$/.test(s)) letters[off + 1].silent = true;
  else if (/^(ب|ت)?(ال|ل)له(م)?$/.test(s)) {
    // Lafzhul jalalah: lam terakhir sebelum ه bersyaddah, berfathah, dan dibaca panjang (al-lāh).
    const i = off + s.lastIndexOf('له');
    letters[i].marks.add(SHADDA); daggerAt(letters, i);
  } else if (s === 'أنا') letters[off + 2].optDrop = true;
  return letters;
};

// ---------- 2. Kitabah 'arudhiyyah ----------
// unit = satu huruf yang diucapkan: { ch, mut (mutaharrik?), hk (harakat), madd, word, kind }
const hasHk = (m) => m.has(FATHA) || m.has(DAMMA) || m.has(KASRA);
const hkOf = (m) => (m.has(FATHA) ? FATHA : m.has(DAMMA) ? DAMMA : m.has(KASRA) ? KASRA : '');
const tanwinOf = (m) => (m.has(TAN_F) ? TAN_F : m.has(TAN_D) ? TAN_D : m.has(TAN_K) ? TAN_K : '');

export const scanShatr = (text) => {
  const words = String(text || '').normalize('NFKC')
    .replace(/[ـ]/g, '')
    .replace(/[^ء-ٰٕٱ\s]/g, ' ')
    .split(/\s+/).filter(Boolean);
  const units = [];
  const opts = [];
  let marked = 0, countable = 0;
  const lastUnit = () => units[units.length - 1];
  const wordsOut = [];
  words.forEach((raw, w) => {
    const letters = applyLexicon(parseWord(raw));
    if (!letters.length) return;
    wordsOut.push(raw);
    const wi = wordsOut.length - 1;
    const startLen = units.length;
    for (let i = 0; i < letters.length; i++) {
      const L = letters[i], m = L.marks, ch = L.ch;
      const prevL = letters[i - 1], nextL = letters[i + 1];
      if (!'اىوي'.includes(ch)) { countable++; if (hasHk(m) || m.has(SUKUN) || m.has(SHADDA) || tanwinOf(m)) marked++; }
      if (L.silent) continue;
      const hk = hkOf(m) || TANWIN[tanwinOf(m)] || '';
      // Alif di awal kata tanpa hamzah = hamzah washal.
      if (ch === 'ا' && i === 0) {
        if (!units.length) { units.push({ ch: 'ا', mut: true, hk: hk || (nextL && nextL.ch === 'ل' ? FATHA : KASRA), word: wi, kind: 'washal' }); continue; }
        const p = lastUnit();
        if (p.madd) { units.pop(); const oi = opts.indexOf(units.length); if (oi >= 0) opts.splice(oi, 1); }
        else if (!p.mut) { p.mut = true; p.hk = p.hk || KASRA; }
        continue;
      }
      if (ch === 'ا') {
        // Alif setelah tanwin fathah, dan alif fariqah (قالوا) tidak dibaca.
        if (prevL && prevL.marks.has(TAN_F)) continue;
        if (i === letters.length - 1 && prevL && prevL.ch === 'و') continue;
        // Hamzah washal setelah huruf awalan (وَالقمر، فَانطلق، بِالذي).
        const n2 = letters[i + 2];
        const nextSakin = nextL && !hasHk(nextL.marks) && !tanwinOf(nextL.marks) && !(n2 && 'اى'.includes(n2.ch));
        const afterPrefix = (i === 1 && PREFIX.has(letters[0].ch) && hasHk(letters[0].marks)) ||
          (i === 2 && 'وف'.includes(letters[0].ch) && 'بكل'.includes(letters[1].ch) && hasHk(letters[1].marks));
        if (afterPrefix && nextL && (nextSakin || (nextL.ch === 'ل' && nextL.marks.has(SHADDA)))) continue;
        if (tanwinOf(m)) { const p = lastUnit(); if (p) { p.mut = true; p.hk = p.hk || FATHA; } units.push({ ch: 'ن', mut: false, word: wi, kind: 'tanwin' }); continue; }
        if (hasHk(m)) { units.push({ ch: 'ا', mut: true, hk, word: wi }); continue; }
        units.push({ ch: 'ا', mut: false, madd: true, word: wi, opt: L.optDrop ? 'drop' : undefined });
        if (L.optDrop) opts.push(units.length - 1);
        continue;
      }
      if (ch === 'ى') {
        if (prevL && prevL.marks.has(TAN_F)) continue;
        if (tanwinOf(m)) { const p = lastUnit(); if (p) { p.mut = true; p.hk = p.hk || FATHA; } units.push({ ch: 'ن', mut: false, word: wi, kind: 'tanwin' }); continue; }
        if (hasHk(m)) { units.push({ ch: 'ي', mut: true, hk, word: wi }); continue; }
        units.push({ ch: 'ا', mut: false, madd: true, word: wi });
        continue;
      }
      // Lam ta'rif yang melebur ke huruf syamsiyyah.
      if (ch === 'ل' && !hasHk(m) && !m.has(SHADDA) && nextL) {
        if (nextL.marks.has(SHADDA)) continue;
        const article = (prevL && prevL.ch === 'ا' && (i === 1 || PREFIX.has(letters[0].ch))) || (i === 1 && letters[0].ch === 'ل');
        if (article && SUN.has(nextL.ch) && nextL.ch !== 'ل') { nextL.marks.add(SHADDA); continue; }
      }
      const disp = ch === 'ة' ? 'ت' : ch;
      if (m.has(SHADDA)) {
        units.push({ ch: disp, mut: false, word: wi, kind: 'syaddah' });
        units.push({ ch: disp, mut: true, hk, word: wi });
      } else if (hk) {
        units.push({ ch: disp, mut: true, hk, word: wi });
      } else if (i === 0) {
        units.push({ ch: disp, mut: true, hk: '', word: wi });
      } else if (!m.has(SUKUN) && nextL && !hasHk(nextL.marks) && !tanwinOf(nextL.marks) && (nextL.ch === 'ى' || (nextL.ch === 'ا' && !(ch === 'و' && i + 1 === letters.length - 1)))) {
        // Huruf sebelum alif madd pasti berfathah walau tidak ditulis (قِفا، ذِكرى).
        units.push({ ch: disp, mut: true, hk: FATHA, word: wi });
      } else if (!m.has(SUKUN) && nextL && (nextL.ch === 'ي' || nextL.ch === 'و') && !hasHk(nextL.marks) && !nextL.marks.has(SHADDA) && !nextL.marks.has(SUKUN) && !tanwinOf(nextL.marks) && i + 1 < letters.length - 1) {
        // Huruf sebelum ya'/wawu madd di tengah kata: kasrah/dhammah tersirat (حَبيب، يَقول).
        units.push({ ch: disp, mut: true, hk: nextL.ch === 'ي' ? KASRA : DAMMA, word: wi });
      } else {
        const ph = lastUnit() && lastUnit().word === wi ? lastUnit().hk : '';
        const madd = (ch === 'و' && ph === DAMMA) || (ch === 'ي' && ph === KASRA);
        units.push({ ch: ch === 'ة' ? 'ه' : disp, mut: false, madd, word: wi });
      }
      if (tanwinOf(m)) units.push({ ch: 'ن', mut: false, word: wi, kind: 'tanwin' });
      if (m.has(DAGGER)) units.push({ ch: 'ا', mut: false, madd: true, word: wi });
    }
    // Ha' kinayah (لَهُ، بِهِ) dan mim jamak (هُمُ، كُمُ) boleh dibaca panjang bila wazan memerlukannya.
    const last = lastUnit();
    if (last && units.length - startLen >= 2 && last.mut && (last.hk === DAMMA || last.hk === KASRA)) {
      const before = units[units.length - 2];
      const ha = last.ch === 'ه' && before.mut && before.word === wi;
      const mim = last.ch === 'م' && last.hk === DAMMA && before.mut && 'هكت'.includes(before.ch) && before.hk === DAMMA;
      if (ha || mim) { units.push({ ch: MADD_OF[last.hk], mut: false, madd: true, word: wi, opt: 'add' }); opts.push(units.length - 1); }
    }
  });
  // Isyba' di akhir shatr: harakat terakhir dibaca panjang.
  let end = lastUnit();
  if (end && end.opt === 'add') { delete end.opt; opts.splice(opts.indexOf(units.length - 1), 1); end = null; }
  if (end && end.mut) units.push({ ch: MADD_OF[end.hk] || 'ا', mut: false, madd: true, word: end.word, kind: 'isyba' });
  return { words: wordsOut, units, opts, coverage: countable ? marked / countable : 1 };
};

// Semua variasi bacaan (huruf opsional dipakai/tidak), dibatasi supaya tetap ringan.
const variants = (scan) => {
  const list = scan.opts.slice(0, 6);
  const out = [];
  for (let mask = 0; mask < (1 << list.length); mask++) {
    const keep = scan.units.filter((u, idx) => {
      const k = list.indexOf(idx);
      if (k < 0) return u.opt !== 'add' || false;
      const on = !!(mask & (1 << k));
      return u.opt === 'add' ? on : !on;
    });
    const flips = list.reduce((n, idx, k) => n + ((mask >> k) & 1), 0);
    out.push({ units: keep, pattern: keep.map(u => (u.mut ? '1' : '0')).join(''), cost: flips * 0.3 });
  }
  return out;
};

// ---------- 3. Tafa'il, zihaf, dan 16 bahr ----------
const V = (p, wazn, sifat, cost = 0) => ({ p, wazn, sifat, cost });
const FAULUN = [V('11010', 'فَعُولُنْ', 'سالمة'), V('1101', 'فَعُولُ', 'مقبوضة', 1)];
const MAFAILUN = [V('1101010', 'مَفَاعِيلُنْ', 'سالمة'), V('110110', 'مَفَاعِلُنْ', 'مقبوضة', 1), V('110101', 'مَفَاعِيلُ', 'مكفوفة', 1.5)];
const MUSTAF = [V('1010110', 'مُسْتَفْعِلُنْ', 'سالمة'), V('110110', 'مُتَفْعِلُنْ', 'مخبونة', 1), V('101110', 'مُسْتَعِلُنْ', 'مطوية', 1), V('11110', 'مُتَعِلُنْ', 'مخبولة', 2)];
const FAILUN = [V('10110', 'فَاعِلُنْ', 'سالمة'), V('1110', 'فَعِلُنْ', 'مخبونة', 1)];
const FAILATUN = [V('1011010', 'فَاعِلَاتُنْ', 'سالمة'), V('111010', 'فَعِلَاتُنْ', 'مخبونة', 1), V('101101', 'فَاعِلَاتُ', 'مكفوفة', 1.5), V('11101', 'فَعِلَاتُ', 'مشكولة', 2)];
const MUFAALATUN = [V('1101110', 'مُفَاعَلَتُنْ', 'سالمة'), V('1101010', 'مُفَاعَلْتُنْ', 'معصوبة', 1), V('110110', 'مُفَاعَتُنْ', 'معقولة', 2), V('110101', 'مُفَاعَلْتُ', 'منقوصة', 2)];
const MUTAFA = [V('1110110', 'مُتَفَاعِلُنْ', 'سالمة'), V('1010110', 'مُتْفَاعِلُنْ', 'مضمرة', 1), V('110110', 'مُفَاعِلُنْ', 'موقوصة', 2), V('101110', 'مُتْفَعِلُنْ', 'مخزولة', 2)];
const MAFULATU = [V('1010101', 'مَفْعُولَاتُ', 'سالمة'), V('101101', 'مَفْعُلَاتُ', 'مطوية', 1), V('110101', 'مَعُولَاتُ', 'مخبونة', 1)];
const MUSTAF_M = [V('1010110', 'مُسْتَفْعِ لُنْ', 'سالمة'), V('110110', 'مُتَفْعِ لُنْ', 'مخبونة', 1), V('101011', 'مُسْتَفْعِ لُ', 'مكفوفة', 2)];
const FADARAK = [V('10110', 'فَاعِلُنْ', 'سالمة'), V('1110', 'فَعِلُنْ', 'مخبونة', 0.5), V('1010', 'فَعْلُنْ', 'مقطوعة', 0.5)];
const as = (list, sifat, extra = 0) => list.map(v => ({ ...v, sifat: sifat ? `${sifat}${v.sifat === 'سالمة' ? '' : ' ' + v.sifat}` : v.sifat, cost: v.cost + extra }));
const sahih = (list, d) => list.map(v => ({ ...v, sifat: v.sifat === 'سالمة' ? (d ? 'صحيح' : 'صحيحة') : v.sifat }));

export const BUHUR = [
  { id: 'thawil', name: 'الطويل', latin: 'Thawil', miftah: 'طويلٌ له دون البحور فضائلُ', miftahWazn: 'فعولن مفاعيلن فعولن مفاعلُ', forms: [
    { label: 'تامّ', hasyw: [FAULUN, MAFAILUN, FAULUN], arudh: [V('110110', 'مَفَاعِلُنْ', 'مقبوضة')],
      dharb: [V('1101010', 'مَفَاعِيلُنْ', 'صحيح'), V('110110', 'مَفَاعِلُنْ', 'مقبوض'), V('11010', 'فَعُولُنْ', 'محذوف')] } ] },
  { id: 'madid', name: 'المديد', latin: 'Madid', miftah: 'لمديد الشعر عندي صفاتُ', miftahWazn: 'فاعلاتن فاعلن فاعلاتُ', forms: [
    { label: 'مجزوء وجوبًا', hasyw: [FAILATUN, FAILUN], arudh: sahih(FAILATUN.slice(0, 2)), dharb: sahih(FAILATUN.slice(0, 2), true) },
    { label: 'مجزوء وجوبًا', hasyw: [FAILATUN, FAILUN], arudh: [V('10110', 'فَاعِلُنْ', 'محذوفة'), V('1110', 'فَعِلُنْ', 'محذوفة مخبونة', 1)],
      dharb: [V('101100', 'فَاعِلَانْ', 'مقصور'), V('10110', 'فَاعِلُنْ', 'محذوف'), V('1110', 'فَعِلُنْ', 'محذوف مخبون', 1), V('1010', 'فَعْلُنْ', 'أبتر')] } ] },
  { id: 'basith', name: 'البسيط', latin: 'Basith', miftah: 'إنّ البسيط لديه يُبسط الأملُ', miftahWazn: 'مستفعلن فعِلن مستفعلن فعِلُ', forms: [
    { label: 'تامّ', hasyw: [MUSTAF, FAILUN, MUSTAF], arudh: [V('1110', 'فَعِلُنْ', 'مخبونة'), V('10110', 'فَاعِلُنْ', 'سالمة', 1)],
      dharb: [V('1110', 'فَعِلُنْ', 'مخبون'), V('1010', 'فَعْلُنْ', 'مقطوع')] },
    { label: 'مجزوء', hasyw: [MUSTAF, FAILUN], arudh: sahih(MUSTAF),
      dharb: [V('10101100', 'مُسْتَفْعِلَانْ', 'مذيّل'), ...sahih(MUSTAF, true), V('101010', 'مُسْتَفْعِلْ', 'مقطوع')] },
    { label: 'مجزوء', hasyw: [MUSTAF, FAILUN], arudh: [V('101010', 'مَفْعُولُنْ', 'مقطوعة')], dharb: [V('101010', 'مَفْعُولُنْ', 'مقطوع')] },
    { label: 'مخلّع البسيط', hasyw: [MUSTAF, FAILUN], arudh: [V('11010', 'فَعُولُنْ', 'مخلّعة (مخبونة مقطوعة)')], dharb: [V('11010', 'فَعُولُنْ', 'مخلّع (مخبون مقطوع)')] } ] },
  { id: 'wafir', name: 'الوافر', latin: 'Wafir', miftah: 'بحورُ الشعر وافرُها جميلُ', miftahWazn: 'مفاعلتن مفاعلتن فعولُ', forms: [
    { label: 'تامّ', hasyw: [MUFAALATUN, MUFAALATUN], arudh: [V('11010', 'فَعُولُنْ', 'مقطوفة')], dharb: [V('11010', 'فَعُولُنْ', 'مقطوف')] },
    { label: 'مجزوء', hasyw: [MUFAALATUN], arudh: sahih(MUFAALATUN.slice(0, 2)), dharb: sahih(MUFAALATUN.slice(0, 2), true) } ] },
  { id: 'kamil', name: 'الكامل', latin: 'Kamil', miftah: 'كمُل الجمالُ من البحور الكاملُ', miftahWazn: 'متفاعلن متفاعلن متفاعلُ', forms: [
    { label: 'تامّ', hasyw: [MUTAFA, MUTAFA], arudh: sahih(MUTAFA.slice(0, 2)),
      dharb: [...sahih(MUTAFA.slice(0, 2), true), V('111010', 'مُتَفَاعِلْ', 'مقطوع'), V('101010', 'مُتْفَاعِلْ', 'مقطوع مضمر', 1), V('1010', 'مُتْفَا', 'أحذّ مضمر')] },
    { label: 'تامّ', hasyw: [MUTAFA, MUTAFA], arudh: [V('1110', 'مُتَفَا', 'حذّاء'), V('1010', 'مُتْفَا', 'حذّاء مضمرة', 1)], dharb: [V('1110', 'مُتَفَا', 'أحذّ'), V('1010', 'مُتْفَا', 'أحذّ مضمر')] },
    { label: 'مجزوء', hasyw: [MUTAFA], arudh: sahih(MUTAFA.slice(0, 2)),
      dharb: [V('111011010', 'مُتَفَاعِلَاتُنْ', 'مرفّل'), V('101011010', 'مُتْفَاعِلَاتُنْ', 'مرفّل مضمر', 1), V('11101100', 'مُتَفَاعِلَانْ', 'مذيّل'), V('10101100', 'مُتْفَاعِلَانْ', 'مذيّل مضمر', 1),
        ...sahih(MUTAFA.slice(0, 2), true), V('111010', 'مُتَفَاعِلْ', 'مقطوع'), V('101010', 'مُتْفَاعِلْ', 'مقطوع مضمر', 1)] } ] },
  { id: 'hazaj', name: 'الهزج', latin: 'Hazaj', miftah: 'على الأهزاج تسهيلُ', miftahWazn: 'مفاعيلن مفاعيلُ', forms: [
    { label: 'مجزوء وجوبًا', hasyw: [[MAFAILUN[0], MAFAILUN[2], { ...MAFAILUN[1], cost: 2 }]],
      arudh: [V('1101010', 'مَفَاعِيلُنْ', 'صحيحة'), V('110101', 'مَفَاعِيلُ', 'مكفوفة', 1), V('110110', 'مَفَاعِلُنْ', 'مقبوضة', 1)],
      dharb: [V('1101010', 'مَفَاعِيلُنْ', 'صحيح'), V('11010', 'فَعُولُنْ', 'محذوف')] } ] },
  { id: 'rajaz', name: 'الرجز', latin: 'Rajaz', miftah: 'في أبحر الأرجاز بحرٌ يسهلُ', miftahWazn: 'مستفعلن مستفعلن مستفعلُ', forms: [
    { label: 'تامّ', hasyw: [MUSTAF, MUSTAF], arudh: sahih(MUSTAF), dharb: [...sahih(MUSTAF, true), V('101010', 'مُسْتَفْعِلْ', 'مقطوع'), V('11010', 'مُتَفْعِلْ', 'مقطوع مخبون', 1)] },
    { label: 'مجزوء', hasyw: [MUSTAF], arudh: sahih(MUSTAF), dharb: sahih(MUSTAF, true) } ] },
  { id: 'ramal', name: 'الرمل', latin: 'Ramal', miftah: 'رمَلُ الأبحر ترويه الثقاتُ', miftahWazn: 'فاعلاتن فاعلاتن فاعلاتُ', forms: [
    { label: 'تامّ', hasyw: [FAILATUN, FAILATUN], arudh: [V('10110', 'فَاعِلُنْ', 'محذوفة'), V('1110', 'فَعِلُنْ', 'محذوفة مخبونة', 1)],
      dharb: [...sahih(FAILATUN.slice(0, 2), true), V('101100', 'فَاعِلَانْ', 'مقصور'), V('11100', 'فَعِلَانْ', 'مقصور مخبون', 1), V('10110', 'فَاعِلُنْ', 'محذوف'), V('1110', 'فَعِلُنْ', 'محذوف مخبون', 1)] },
    { label: 'مجزوء', hasyw: [FAILATUN], arudh: sahih(FAILATUN.slice(0, 2)),
      dharb: [V('10110100', 'فَاعِلَاتَانْ', 'مسبّغ'), ...sahih(FAILATUN.slice(0, 2), true), V('10110', 'فَاعِلُنْ', 'محذوف'), V('1110', 'فَعِلُنْ', 'محذوف مخبون', 1)] } ] },
  { id: 'sari', name: 'السريع', latin: "Sari'", miftah: 'بحرٌ سريعٌ ما له ساحلُ', miftahWazn: 'مستفعلن مستفعلن فاعلُ', forms: [
    { label: 'تامّ', hasyw: [MUSTAF, MUSTAF], arudh: [V('10110', 'فَاعِلُنْ', 'مطوية مكشوفة'), V('1110', 'فَعِلُنْ', 'مخبولة مكشوفة', 1)],
      dharb: [V('101100', 'فَاعِلَانْ', 'مطوي موقوف'), V('10110', 'فَاعِلُنْ', 'مطوي مكشوف'), V('1010', 'فَعْلُنْ', 'أصلم'), V('1110', 'فَعِلُنْ', 'مخبول مكشوف', 1)] } ] },
  { id: 'munsarih', name: 'المنسرح', latin: 'Munsarih', miftah: 'منسرحٌ فيه يُضرب المثلُ', miftahWazn: 'مستفعلن مفعولات مفتعلُ', forms: [
    { label: 'تامّ', hasyw: [MUSTAF, MAFULATU], arudh: [V('101110', 'مُسْتَعِلُنْ', 'مطوية'), V('1010110', 'مُسْتَفْعِلُنْ', 'صحيحة', 1), V('110110', 'مُتَفْعِلُنْ', 'مخبونة', 1)],
      dharb: [V('101110', 'مُسْتَعِلُنْ', 'مطوي'), V('1010110', 'مُسْتَفْعِلُنْ', 'صحيح', 1), V('110110', 'مُتَفْعِلُنْ', 'مخبون', 1), V('101010', 'مُسْتَفْعِلْ', 'مقطوع')] } ] },
  { id: 'khafif', name: 'الخفيف', latin: 'Khafif', miftah: 'يا خفيفًا خفّت به الحركاتُ', miftahWazn: 'فاعلاتن مستفع لن فاعلاتُ', forms: [
    { label: 'تامّ', hasyw: [FAILATUN, MUSTAF_M], arudh: [...sahih(FAILATUN.slice(0, 2)), V('101010', 'فَالَاتُنْ', 'مشعّثة', 1)],
      dharb: [...sahih(FAILATUN.slice(0, 2), true), V('101010', 'فَالَاتُنْ', 'مشعّث'), V('10110', 'فَاعِلُنْ', 'محذوف'), V('1110', 'فَعِلُنْ', 'محذوف مخبون')] },
    { label: 'تامّ', hasyw: [FAILATUN, MUSTAF_M], arudh: [V('10110', 'فَاعِلُنْ', 'محذوفة'), V('1110', 'فَعِلُنْ', 'محذوفة مخبونة')], dharb: [V('10110', 'فَاعِلُنْ', 'محذوف'), V('1110', 'فَعِلُنْ', 'محذوف مخبون')] },
    { label: 'مجزوء', hasyw: [FAILATUN], arudh: sahih(MUSTAF_M.slice(0, 2)), dharb: [...sahih(MUSTAF_M.slice(0, 2), true), V('11010', 'مُتَفْعِلْ', 'مخبون مقصور', 1)] } ] },
  { id: 'mudhari', name: 'المضارع', latin: "Mudhari'", miftah: 'تُعدّ المضارعاتُ', miftahWazn: 'مفاعيلُ فاعلاتُ', forms: [
    { label: 'مجزوء وجوبًا', hasyw: [[V('110110', 'مَفَاعِلُنْ', 'مقبوضة'), V('110101', 'مَفَاعِيلُ', 'مكفوفة')]], arudh: [V('1011010', 'فَاعِ لَاتُنْ', 'صحيحة')], dharb: [V('1011010', 'فَاعِ لَاتُنْ', 'صحيح')] } ] },
  { id: 'muqtadhab', name: 'المقتضب', latin: 'Muqtadhab', miftah: 'اقتضب كما سألوا', miftahWazn: 'مفعلاتُ مفتعلُ', forms: [
    { label: 'مجزوء وجوبًا', hasyw: [[V('101101', 'مَفْعُلَاتُ', 'مطوية'), V('110101', 'مَعُولَاتُ', 'مخبونة')]], arudh: [V('101110', 'مُسْتَعِلُنْ', 'مطوية')], dharb: [V('101110', 'مُسْتَعِلُنْ', 'مطوي')] } ] },
  { id: 'mujtats', name: 'المجتث', latin: 'Mujtats', miftah: 'إن جُثّت الحركاتُ', miftahWazn: 'مستفع لن فاعلاتُ', forms: [
    { label: 'مجزوء وجوبًا', hasyw: [MUSTAF_M], arudh: [...sahih(FAILATUN.slice(0, 2)), V('101010', 'فَالَاتُنْ', 'مشعّثة', 1)], dharb: [...sahih(FAILATUN.slice(0, 2), true), V('101010', 'فَالَاتُنْ', 'مشعّث', 1)] } ] },
  { id: 'mutaqarib', name: 'المتقارب', latin: 'Mutaqarib', miftah: 'عن المتقارب قال الخليلُ', miftahWazn: 'فعولن فعولن فعولن فعولُ', forms: [
    { label: 'تامّ', hasyw: [FAULUN, FAULUN, FAULUN], arudh: [V('11010', 'فَعُولُنْ', 'صحيحة'), V('1101', 'فَعُولُ', 'مقبوضة', 1), V('110', 'فَعُو', 'محذوفة')],
      dharb: [V('11010', 'فَعُولُنْ', 'صحيح'), V('1100', 'فَعُولْ', 'مقصور'), V('110', 'فَعُو', 'محذوف'), V('10', 'فَعْ', 'أبتر')] },
    { label: 'مجزوء', hasyw: [FAULUN, FAULUN], arudh: [V('110', 'فَعُو', 'محذوفة'), V('11010', 'فَعُولُنْ', 'صحيحة', 1)], dharb: [V('110', 'فَعُو', 'محذوف'), V('10', 'فَعْ', 'أبتر')] } ] },
  { id: 'mutadarik', name: 'المتدارك', latin: 'Mutadarik', miftah: 'حركاتُ المحدَث تنتقلُ', miftahWazn: 'فعِلن فعِلن فعِلن فعِلُ', forms: [
    { label: 'تامّ', hasyw: [FADARAK, FADARAK, FADARAK], arudh: FADARAK, dharb: [...FADARAK, V('101100', 'فَاعِلَانْ', 'مذيّل')] },
    { label: 'مجزوء', hasyw: [FADARAK, FADARAK], arudh: FADARAK, dharb: [...FADARAK, V('101100', 'فَاعِلَانْ', 'مذيّل')] } ] },
];

// ---------- 4. Pencocokan ----------
const bestMatch = (P, sets) => {
  const memo = new Map();
  const go = (pos, k) => {
    if (k === sets.length) return pos === P.length ? { cost: 0, path: [] } : null;
    const key = `${pos}:${k}`;
    if (memo.has(key)) return memo.get(key);
    let best = null;
    for (const v of sets[k]) {
      if (!P.startsWith(v.p, pos)) continue;
      const r = go(pos + v.p.length, k + 1);
      if (r && (!best || r.cost + v.cost < best.cost)) best = { cost: r.cost + v.cost, path: [{ ...v, start: pos }, ...r.path] };
    }
    memo.set(key, best);
    return best;
  };
  return go(0, 0);
};
// Seberapa jauh rumus bisa dibaca dengan wazan ini (untuk menunjuk letak kesalahan).
const reach = (P, sets) => {
  let max = 0;
  const seen = new Set();
  const go = (pos, k) => {
    const key = `${pos}:${k}`;
    if (seen.has(key)) return; seen.add(key);
    max = Math.max(max, pos);
    if (k === sets.length) return;
    for (const v of sets[k]) {
      let l = 0;
      while (l < v.p.length && pos + l < P.length && P[pos + l] === v.p[l]) l++;
      max = Math.max(max, pos + l);
      if (l === v.p.length) go(pos + l, k + 1);
    }
  };
  go(0, 0);
  return max;
};

const tasri = (form) => [...form.arudh, ...form.dharb.map(v => ({ ...v, cost: v.cost + 0.5, tasri: true }))];

const segmentize = (variant, match, roles) => match.path.map((seg, k) => {
  const units = variant.units.slice(seg.start, seg.start + seg.p.length);
  return { ...seg, role: roles[k], units, kitabah: units.map(unitText).join(''), rumus: seg.p };
});
export const unitText = (u) => u.ch + (u.mut ? (u.hk || '') : (u.madd ? '' : SUKUN));

const matchShatr = (scan, sets) => {
  let best = null;
  for (const v of variants(scan)) {
    const m = bestMatch(v.pattern, sets);
    if (m && (!best || m.cost + v.cost < best.cost)) best = { cost: m.cost + v.cost, match: m, variant: v };
  }
  return best;
};

export const splitBait = (text) => {
  const s = String(text || '').trim();
  let parts = s.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if (parts.length < 2) parts = s.split(/\s*(?:\*{1,3}|…|\.{3}|\||\/|\t|\s{3,})\s*/).map(x => x.trim()).filter(Boolean);
  return parts.slice(0, 2);
};

export const taqthi = (text) => {
  const shatrText = splitBait(text);
  const scans = shatrText.map(scanShatr);
  const warnings = [];
  if (!scans.length || !scans[0].units.length) return { ok: false, error: 'empty', scans: [], shatrText };
  if (scans.some(s => s.coverage < 0.6)) warnings.push('harakat');
  const roles = (n, last) => [...Array(n - 1).fill('hasyw'), last];
  const cands = [];
  for (const b of BUHUR) for (const f of b.forms) {
    const n = f.hasyw.length + 1;
    if (scans.length === 2) {
      const a = matchShatr(scans[0], [...f.hasyw, tasri(f)]);
      if (!a) continue;
      const d = matchShatr(scans[1], [...f.hasyw, f.dharb]);
      if (!d) continue;
      cands.push({ bahr: b, form: f, cost: a.cost + d.cost, shatr: [
        { segments: segmentize(a.variant, a.match, roles(n, 'arudh')), pattern: a.variant.pattern },
        { segments: segmentize(d.variant, d.match, roles(n, 'dharb')), pattern: d.variant.pattern } ] });
    } else {
      const a = matchShatr(scans[0], [...f.hasyw, [...f.arudh, ...f.dharb]]);
      if (!a) continue;
      cands.push({ bahr: b, form: f, cost: a.cost, single: true, shatr: [{ segments: segmentize(a.variant, a.match, roles(n, 'akhir')), pattern: a.variant.pattern }] });
    }
  }
  cands.sort((x, y) => x.cost - y.cost);
  const seen = new Set();
  const uniq = cands.filter(c => (seen.has(c.bahr.id) ? false : (seen.add(c.bahr.id), true)));
  const patterns = scans.map(s => s.units.map(u => (u.mut ? '1' : '0')).join(''));
  if (uniq.length) return { ok: true, shatrText, scans, patterns, warnings, best: uniq[0], alternatives: uniq.slice(1, 4) };
  // Tidak cocok: cari wazan yang paling jauh terbaca, lalu tunjuk kata tempat rumus mulai menyimpang.
  let miss = null;
  scans.forEach((s, si) => {
    const P = patterns[si];
    for (const b of BUHUR) for (const f of b.forms) {
      const sets = [...f.hasyw, si === 0 ? tasri(f) : f.dharb];
      const r = reach(P, sets);
      const score = r / Math.max(1, P.length);
      if (r < P.length && (!miss || score > miss.score)) {
        const u = s.units[Math.min(r, s.units.length - 1)];
        miss = { score, bahr: b, shatr: si, at: r, word: u ? s.words[u.word] : '' };
      }
    }
  });
  return { ok: false, error: 'nomatch', shatrText, scans, patterns, warnings, miss };
};

export const rumusText = (p) => p.replace(/1/g, '/').replace(/0/g, '0');
