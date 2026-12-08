/* Talkhisan faraidh gaya Al-Azhar dari hasil Majelis Waris (tanpa AI; semua dari hasil hitungan pasti mawaris-engine).
   Bentuknya mengikuti jawaban soal faraidh di muqarrar Azhar: daftar ahli waris, tabel (الورثة | الفروض | أصل المسألة |
   تصح), lalu ta'lil tiap bagian dengan ungkapan kitab, lalu ringkasan hisab. */
import { AR_FRAC, arName, HEIR_BY_ID } from './mawaris-engine.js';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arNum = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[d]);

// Kolom الفرض: pecahan dengan nama Arabnya; sisa = ع (عصبة); terhalang = م (محجوب).
export const fardLabel = (r) => {
  if (r.status === 'mahjub') return 'محجوب';
  const l = String(r.shareLabel || '');
  if (AR_FRAC[l]) return AR_FRAC[l];
  if (l === '1/6 + sisa') return 'السدس + ع';
  if (l === '1/3 sisa') return 'ثلث الباقي';
  if (l === 'Berbagi 1/3') return 'الثلث (مشاركة)';
  if (l === 'Muqasamah') return 'المقاسمة';
  if (/^'Ashabah/.test(l)) return 'ع';
  return l;
};

const heirName = (r) => `${arName(r.id, r.count)}${r.count > 2 ? ` (${arNum(r.count)})` : ''}`;

/* Hasil: { title, columns, rows: [{ waris, fard, cells: [...] }], taklil: [...], hisab, mahjub: [...] } atau null. */
export const mawarisTalkhis = (result, { deceased = 'm' } = {}) => {
  if (!result?.supported || !Array.isArray(result.rows) || !result.rows.length) return null;
  const rows = result.rows;
  const before = result.aul ? result.aul.to : result.ashl;
  const tashih = !result.radd && result.base !== before;
  const intOk = (v) => Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9;
  // Saham tiap kelompok di asal masalah (sesudah 'aul, sebelum tashih). Radd: cukup satu kolom (masalah radd).
  const atAshl = (r) => (r.total.n * before) / r.total.d;
  const showAshl = !result.radd && rows.every(r => intOk(atAshl(r)));
  const columns = ['الورثة', 'الفروض'];
  if (result.radd) columns.push(`المسألة من ${arNum(result.base)}`);
  else {
    if (showAshl) columns.push(result.aul ? `أصل المسألة ${arNum(result.aul.from)} وعالت إلى ${arNum(result.aul.to)}` : `أصل المسألة ${arNum(result.ashl)}`);
    if (tashih || !showAshl) columns.push(`تصح من ${arNum(result.base)}`);
  }
  const out = rows.map(r => {
    const cells = [];
    const dash = r.status === 'mahjub' ? '×' : '٠';
    if (result.radd) cells.push(r.total.n ? arNum(r.siham * r.count) : dash);
    else {
      if (showAshl) cells.push(r.total.n ? arNum(Math.round(atAshl(r))) : dash);
      if (tashih || !showAshl) cells.push(r.total.n ? arNum(r.siham * r.count) : dash);
    }
    return { id: r.id, waris: heirName(r), fard: fardLabel(r), cells, mahjub: r.status === 'mahjub' };
  });
  const names = rows.map(heirName);
  const title = `مسألة: ${deceased === 'f' ? 'تُوُفِّيَتْ' : 'تُوُفِّيَ'} عن ${names.length > 1 ? `${names.slice(0, -1).join('، و')}، و${names[names.length - 1]}` : names[0]}`;
  const taklil = rows.map(r => r.arab).filter(Boolean);
  // Tamyiz bilangan: ١ سهم، ٢ سهمان، ٣–١٠ أسهم، ١١ ke atas سهمًا.
  const sahm = (n) => (n === 1 ? 'سهم واحد' : n === 2 ? 'سهمان' : n <= 10 ? `${arNum(n)} أسهم` : `${arNum(n)} سهمًا`);
  const perHead = rows.filter(r => r.total.n && r.count > 1)
    .map(r => `${HEIR_BY_ID[r.id]?.gender === 'f' ? 'لكل واحدة' : 'لكل واحد'} من ${arName(r.id, r.count)} ${sahm(r.siham)}`);
  return { title, columns, rows: out, taklil, hisab: arNum(result.arab || ''), perHead };
};

// Teks polos (untuk disalin ke catatan/Word): baris tabel dipisah " | ".
export const mawarisTalkhisText = (t) => !t ? '' : [
  t.title, '',
  t.columns.join(' | '),
  ...t.rows.map(r => [r.waris, r.fard, ...r.cells].join(' | ')),
  '', 'التعليل:',
  ...t.taklil.map(x => `- ${x}`),
  ...(t.perHead.length ? ['', ...t.perHead.map(x => `- ${x}`)] : []),
  '', t.hisab,
].join('\n').trim();
