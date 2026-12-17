import test from 'node:test';
import assert from 'node:assert/strict';
import { periksa, DHARB, CONTOH_QIYAS } from '../src/mantiq-engine.js';

const pasangan = (k) => DHARB[k].map(d => `${d.sughra}${d.kubra}>${d.natijah}`).sort();

test('dharb muntij tiap syakl sama dengan kitab mantiq', () => {
  assert.deepEqual(pasangan(1), ['AA>A', 'AE>E', 'IA>I', 'IE>O'].sort());
  assert.deepEqual(pasangan(2), ['AE>E', 'EA>E', 'IE>O', 'OA>O'].sort());
  assert.deepEqual(pasangan(3), ['AA>I', 'AE>O', 'AI>I', 'AO>O', 'IA>I', 'IE>O'].sort());
  assert.equal(DHARB[4].length, 5);
});

test('syarat syakl 1–3 cocok persis dengan hasil semantik untuk 16 pasangan', () => {
  const POS = { 1: [['a', 'm'], ['m', 'b']], 2: [['a', 'm'], ['b', 'm']], 3: [['m', 'a'], ['m', 'b']], 4: [['m', 'a'], ['b', 'm']] };
  for (const k of [1, 2, 3, 4]) for (const x of 'AEIO') for (const y of 'AEIO') {
    const [[s1, p1], [s2, p2]] = POS[k];
    const r = periksa({ q: x, s: s1, p: p1 }, { q: y, s: s2, p: p2 });
    assert.equal(r.syakl, k);
    assert.equal(r.syarat.every(s => s.ok), r.muntij, `syakl ${k} ${x}${y}`);
  }
});

test('contoh-contoh di halaman', () => {
  const hasil = CONTOH_QIYAS.map(c => periksa(c.m1, c.m2));
  assert.equal(hasil[0].natijah.teks, 'كلُّ إنسان جسم');
  assert.equal(hasil[1].syakl, 2); assert.equal(hasil[1].natijah.q, 'E');
  assert.equal(hasil[2].syakl, 3); assert.equal(hasil[2].natijah.q, 'I');
  assert.equal(hasil[3].syakl, 4); assert.equal(hasil[3].natijah.q, 'I');
  assert.equal(hasil[4].muntij, false);
  assert.equal(hasil[5].natijah.teks, 'كلُّ عالم حادث');
  assert.equal(hasil[0].had.awsath, 'حيوان');
});

test('bukan qiyas: tanpa had awsath, atau had yang sama dalam satu qadhiyyah', () => {
  assert.equal(periksa({ q: 'A', s: 'أ', p: 'ب' }, { q: 'A', s: 'ج', p: 'د' }).error, 'tanpa');
  assert.equal(periksa({ q: 'A', s: 'أ', p: 'ب' }, { q: 'A', s: 'ب', p: 'أ' }).error, 'dua');
  assert.equal(periksa({ q: 'A', s: 'أ', p: 'أ' }, { q: 'A', s: 'أ', p: 'ب' }).error, 'sama');
  // "الإنسان" dan "إنسان" dianggap had yang sama.
  assert.equal(periksa({ q: 'A', s: 'الإنسان', p: 'حيوان' }, { q: 'A', s: 'حيوان', p: 'جسم' }).syakl, 1);
});

test('nisab arba: tiap pasangan punya contoh yang sesuai nisbahnya', async () => {
  const { PASANGAN, NISBAH, qadhayaNisbah } = await import('../src/nisab-data.js');
  for (const p of PASANGAN) {
    assert.ok(NISBAH[p.nisbah], p.a);
    const perlu = { tasawi: ['ijtima'], tabayun: ['hanyaA', 'hanyaB'], muthlaq: ['ijtima', 'hanyaA'], minwajh: ['ijtima', 'hanyaA', 'hanyaB'] }[p.nisbah];
    for (const k of perlu) assert.ok(p[k], `${p.a}-${p.b} ${k}`);
    if (p.nisbah === 'tabayun') assert.ok(!p.ijtima);
    if (p.nisbah === 'tasawi' || p.nisbah === 'muthlaq') assert.ok(!p.hanyaB);
    assert.ok(qadhayaNisbah(p).length >= 2);
  }
  for (const n of Object.keys(NISBAH)) assert.ok(PASANGAN.filter(p => p.nisbah === n).length >= 2, n);
});

test('naqidh dan aks mustawi', async () => {
  const { naqidh, aksMustawi } = await import('../src/mantiq-engine.js');
  assert.deepEqual(['A', 'E', 'I', 'O'].map(naqidh), ['O', 'I', 'E', 'A']);
  assert.deepEqual(['A', 'E', 'I', 'O'].map(aksMustawi), ['I', 'E', 'I', null]);
});

test("qiyas istitsna'i sama dengan tabel kitab", async () => {
  const { natijahIstitsnai: n } = await import('../src/mantiq-engine.js');
  const t = (j) => ['a+', 'a-', 'b+', 'b-'].map(k => { const r = n(j, k[0], k[1] === '+'); return r ? r.sisi + (r.wadh ? '+' : '-') : '0'; }).join(' ');
  // urutan: wadh muqaddam, raf' muqaddam, wadh tali, raf' tali
  assert.equal(t('muttashilah'), 'b+ 0 0 a-');
  assert.equal(t('haqiqiyyah'), 'b- b+ a- a+');
  assert.equal(t('jam'), 'b- 0 a- 0');
  assert.equal(t('khulw'), '0 b+ 0 a+');
});

test("hukum murabba' at-taqabul sama dengan tabel kitab", async () => {
  const { hukumTaqabul: h } = await import('../src/mantiq-engine.js');
  const t = (q, v) => ['A', 'E', 'I', 'O'].filter(x => x !== q).map(x => x + ':' + h(q, v, x)[0]).join(' ');
  assert.equal(t('A', true), 'E:s I:b O:s');
  assert.equal(t('A', false), 'E:m I:m O:b');
  assert.equal(t('E', true), 'A:s I:s O:b');
  assert.equal(t('E', false), 'A:m I:b O:m');
  assert.equal(t('I', true), 'A:m E:s O:m');
  assert.equal(t('I', false), 'A:s E:b O:b');
  assert.equal(t('O', true), 'A:s E:m I:m');
  assert.equal(t('O', false), 'A:b E:s I:b');
});

test('terjemah: empat jenis qadhiyyah ke bahasa Indonesia', async () => {
  const { terjemah, artiHad } = await import('../src/mantiq-terjemah.js');
  assert.equal(terjemah('A', 'إنسان', 'حيوان'), 'Setiap manusia adalah hewan.');
  assert.equal(terjemah('E', 'إنسان', 'حجر'), 'Tidak ada satu pun manusia yang merupakan batu.');
  assert.equal(terjemah('I', 'حيوان', 'أبيض'), 'Sebagian hewan putih.');
  assert.equal(terjemah('O', 'طالب', 'مجتهد'), 'Sebagian pelajar tidak rajin.');
  assert.equal(artiHad('الإنسان'), 'manusia');
  assert.match(terjemah('A', 'زيد', 'كريم'), /«زيد»/);
});

test('mantiq-case: hasil AI dibersihkan, had tanpa harakat dan ال', async () => {
  const { cleanMantiqCase } = await import('../api/_lib/ai-partner/mantiq-case.js');
  const d = cleanMantiqCase({ tipe: 'iqtirani', premis: [{ ar: 'x', id: 'y', q: 'A', s: 'النَّبِيذ', p: 'مُسْكِر' }, { q: 'A', s: 'مسكر', p: 'الحرام' }], penjelasan: 'ok' });
  assert.equal(d.tipe, 'iqtirani');
  assert.deepEqual(d.premis.map(p => [p.s, p.p]), [['نبيذ', 'مسكر'], ['مسكر', 'حرام']]);
  const { periksa } = await import('../src/mantiq-engine.js');
  const r = periksa(d.premis[0], d.premis[1]);
  assert.ok(r.ok && r.muntij && r.syakl === 1);
  assert.equal(cleanMantiqCase({ tipe: 'iqtirani', premis: [{ q: 'A', s: 'a', p: 'b' }] }).tipe, 'bukan');
  assert.equal(cleanMantiqCase({ tipe: 'istitsnai', premis: [], istitsnai: { jenis: 'x', sisi: 'a', wadh: true } }).tipe, 'bukan');
  assert.equal(cleanMantiqCase({ tipe: 'istitsnai', istitsnai: { jenis: 'jam', sisi: 'b', wadh: false, kubra_ar: 'k' } }).istitsnai.jenis, 'jam');
  assert.equal(cleanMantiqCase(null), null);
});
