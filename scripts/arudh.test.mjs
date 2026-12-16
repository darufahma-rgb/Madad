import test from 'node:test';
import assert from 'node:assert/strict';
import { taqthi, scanShatr, BUHUR } from '../src/arudh-engine.js';
import { BAIT_BANK, CIRI, PILIHAN } from '../src/arudh-bank.js';

const rumus = (s) => scanShatr(s).units.map(u => (u.mut ? '1' : '0')).join('');
const bahrOf = (bait) => { const r = taqthi(bait); assert.ok(r.ok, `tidak cocok: ${r.patterns}`); return r; };

// Bait syahid yang sudah dikenal bahrnya.
const BAIT = [
  ['thawil', 'قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ\nبِسِقْطِ اللِّوَى بَيْنَ الدَّخُولِ فَحَوْمَلِ'],
  ['kamil', 'هَلْ غَادَرَ الشُّعَرَاءُ مِنْ مُتَرَدَّمِ\nأَمْ هَلْ عَرَفْتَ الدَّارَ بَعْدَ تَوَهُّمِ'],
  ['basith', 'لِكُلِّ شَيْءٍ إِذَا مَا تَمَّ نُقْصَانُ\nفَلَا يُغَرَّ بِطِيبِ الْعَيْشِ إِنْسَانُ'],
  ['wafir', 'أَنَا ابْنُ جَلَا وَطَلَّاعُ الثَّنَايَا\nمَتَى أَضَعِ الْعِمَامَةَ تَعْرِفُونِي'],
  ['rajaz', 'قَالَ مُحَمَّدٌ هُوَ ابْنُ مَالِكِ\nأَحْمَدُ رَبِّي اللَّهَ خَيْرَ مَالِكِ'],
  ['khafif', 'وَإِذَا كَانَتِ النُّفُوسُ كِبَاراً\nتَعِبَتْ فِي مُرَادِهَا الْأَجْسَامُ'],
  ['mutaqarib', 'إِذَا الشَّعْبُ يَوْماً أَرَادَ الْحَيَاةَ\nفَلَا بُدَّ أَنْ يَسْتَجِيبَ الْقَدَرْ'],
  ['ramal', 'قُلْ لِمَنْ يَبْكِي عَلَى رَسْمٍ دَرَسْ\nوَاقِفًا مَا ضَرَّ لَوْ كَانَ جَلَسْ'],
  ['mutadarik', 'يَا لَيْلُ الصَّبُّ مَتَى غَدُهُ\nأَقِيَامُ السَّاعَةِ مَوْعِدُهُ'],
];
for (const [id, bait] of BAIT) test(`bahr ${id}`, () => assert.equal(bahrOf(bait).best.bahr.id, id));

test('semua bait di bank Tebak Bahr terbaca sebagai bahr yang tertulis', () => {
  for (const b of BAIT_BANK) assert.equal(bahrOf(b.bait).best.bahr.id, b.bahr, b.bait);
  for (const id of new Set(BAIT_BANK.map(b => b.bahr))) {
    assert.ok(CIRI[id], `ciri ${id}`);
    assert.ok(PILIHAN.includes(id), `pilihan ${id}`);
  }
  for (const id of PILIHAN) assert.ok(BUHUR.some(b => b.id === id), id);
});

test('kitabah: tanwin jadi nun, syaddah jadi dua huruf, isyba di akhir', () => {
  assert.equal(rumus('قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ'), '11010110101011010110110');
  const r = bahrOf(BAIT[0][1]);
  const segs = r.best.shatr[0].segments;
  assert.deepEqual(segs.map(s => s.p), ['11010', '1101010', '11010', '110110']);
  assert.equal(segs[3].role, 'arudh');
  assert.equal(r.best.shatr[1].segments.at(-1).role, 'dharb');
});

test('hamzah washal: madd sebelumnya gugur, lafzhul jalalah dibaca panjang', () => {
  // رَبِّي اللَّهَ → rabbil-lāha
  assert.equal(rumus('رَبِّي اللَّهَ'), '10101010');
  // فِي الدَّارِ → fid-dārī
  assert.equal(rumus('فِي الدَّارِ'), '101010');
  // tanpa syaddah tertulis pun lam syamsiyyah tetap melebur
  assert.equal(rumus('فِي الدارِ'), '101010');
});

test('setiap bentuk dasar bahr dikenali dari rumusnya sendiri', () => {
  for (const b of BUHUR) {
    const f = b.forms[0];
    const pick = (set) => set.reduce((a, v) => (v.cost < a.cost ? v : a));
    const shatr1 = [...f.hasyw.map(pick), pick(f.arudh)].map(v => v.p).join('');
    const shatr2 = [...f.hasyw.map(pick), pick(f.dharb)].map(v => v.p).join('');
    // Ubah rumus jadi teks berharakat buatan: ت مُتَحرك = تَ, sakin = تْ.
    const toText = (p) => p.split('').map(c => (c === '1' ? 'تَ' : 'تْ')).join('');
    const r = taqthi(`${toText(shatr1)}\n${toText(shatr2)}`);
    assert.ok(r.ok, `${b.id} tidak dikenali`);
    assert.ok([r.best, ...r.alternatives].some(c => c.bahr.id === b.id), `${b.id} → ${r.best.bahr.id}`);
  }
});

test('bait yang rusak menunjuk kata tempat wazan menyimpang', () => {
  const r = taqthi('قِفا نَبكِ مِن ذِكرى حَبيبٍ حَبيبٍ وَمَنزِلِ\nبِسِقْطِ اللِّوَى بَيْنَ الدَّخُولِ فَحَوْمَلِ');
  assert.equal(r.ok, false);
  assert.ok(r.miss && r.miss.word);
});

test('satu shatr saja tetap bisa dikenali', () => {
  const r = taqthi('قَالَ مُحَمَّدٌ هُوَ ابْنُ مَالِكِ');
  assert.ok(r.ok);
  assert.equal(r.best.bahr.id, 'rajaz');
});

test('setiap bahr dari 16 bahr punya minimal satu bait di bank', async () => {
  const { BAIT_BANK } = await import('../src/arudh-bank.js');
  const { BUHUR } = await import('../src/arudh-engine.js');
  for (const b of BUHUR) assert.ok(BAIT_BANK.some(x => x.bahr === b.id), `bait ${b.id}`);
});
