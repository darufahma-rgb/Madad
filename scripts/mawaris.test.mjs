import test from 'node:test';
import assert from 'node:assert/strict';
import { hitungWaris, fracText } from '../src/mawaris-engine.js';

// Ringkas hasil jadi { id: 'pecahan per kelompok' } supaya mudah dibandingkan dengan jawaban kitab.
const bagi = (deceased, heirs) => {
  const r = hitungWaris({ deceased, heirs });
  assert.equal(r.supported, true);
  const out = Object.fromEntries(r.rows.map(x => [x.id, x.status === 'mahjub' ? 'mahjub' : fracText(x.total)]));
  // Seluruh harta harus habis terbagi (ditambah baitul mal bila ada).
  const sum = r.rows.reduce((s, x) => s + x.total.n / x.total.d, 0) + r.baitulMal.n / r.baitulMal.d;
  assert.ok(Math.abs(sum - 1) < 1e-9, `jumlah bagian ${sum}`);
  return { out, r };
};
const cek = (nama, deceased, heirs, harap, extra) => test(nama, () => {
  const { out, r } = bagi(deceased, heirs);
  assert.deepEqual(out, harap);
  extra?.(r);
});

cek('suami + anak laki-laki', 'f', { husband: 1, son: 1 }, { husband: '1/4', son: '3/4' });
cek('istri + anak lk + anak pr (2:1)', 'm', { wife: 1, son: 1, daughter: 1 }, { wife: '1/8', son: '7/12', daughter: '7/24' });
cek('Umariyyatain: suami, ibu, ayah', 'f', { husband: 1, mother: 1, father: 1 }, { husband: '1/2', mother: '1/6', father: '1/3' }, r => assert.equal(r.specialCase, 'umariyyatain'));
cek('Umariyyatain: istri, ibu, ayah', 'm', { wife: 1, mother: 1, father: 1 }, { wife: '1/4', mother: '1/4', father: '1/2' }, r => assert.equal(r.ashl, 4));
cek('suami, ibu, kakek: ibu tetap 1/3', 'f', { husband: 1, mother: 1, grandfather: 1 }, { husband: '1/2', mother: '1/3', grandfather: '1/6' });
cek("'aul 6 ke 7: suami + 2 saudari kandung", 'f', { husband: 1, fullSister: 2 }, { husband: '3/7', fullSister: '4/7' }, r => assert.deepEqual(r.aul, { from: 6, to: 7 }));
cek("Mubahalah ('aul 6 ke 8): suami, ibu, saudari kandung", 'f', { husband: 1, mother: 1, fullSister: 1 }, { husband: '3/8', mother: '1/4', fullSister: '3/8' }, r => assert.deepEqual(r.aul, { from: 6, to: 8 }));
cek("'aul 6 ke 9", 'f', { husband: 1, mother: 1, fullSister: 1, patSister: 1, matSister: 1 }, { husband: '1/3', mother: '1/9', fullSister: '1/3', patSister: '1/9', matSister: '1/9' }, r => assert.deepEqual(r.aul, { from: 6, to: 9 }));
cek("Minbariyyah ('aul 24 ke 27)", 'm', { wife: 1, daughter: 2, father: 1, mother: 1 }, { wife: '1/9', daughter: '16/27', father: '4/27', mother: '4/27' }, r => assert.deepEqual(r.aul, { from: 24, to: 27 }));
cek('Musytarakah', 'f', { husband: 1, mother: 1, matBrother: 2, fullBrother: 2 }, { husband: '1/2', mother: '1/6', matBrother: '1/6', fullBrother: '1/6' }, r => assert.equal(r.specialCase, 'musytarakah'));
cek('bukan Musytarakah kalau saudaranya seayah: gugur', 'f', { husband: 1, mother: 1, matBrother: 2, patBrother: 1 }, { husband: '1/2', mother: '1/6', matBrother: '1/3', patBrother: '0' });
cek("anak pr, cucu pr, saudari kandung ('ashabah ma'al ghair)", 'm', { daughter: 1, sonDaughter: 1, fullSister: 1 }, { daughter: '1/2', sonDaughter: '1/6', fullSister: '1/3' });
cek('2 anak pr menghalangi cucu pr; sisa di-radd', 'm', { daughter: 2, sonDaughter: 1 }, { daughter: '1', sonDaughter: 'mahjub' }, r => assert.equal(r.radd, true));
cek("cucu lk menyelamatkan cucu pr ('ashabah bil ghair)", 'm', { daughter: 2, sonDaughter: 1, sonSon: 1 }, { daughter: '2/3', sonSon: '2/9', sonDaughter: '1/9' });
cek('ayah + anak pr: 1/6 + sisa', 'm', { father: 1, daughter: 1 }, { daughter: '1/2', father: '1/2' });
cek('ayah, ibu, anak lk', 'm', { father: 1, mother: 1, son: 1 }, { son: '2/3', father: '1/6', mother: '1/6' });
cek('ibu 1/6 karena 2 saudara walau terhalang ayah', 'm', { father: 1, mother: 1, fullBrother: 2 }, { father: '5/6', mother: '1/6', fullBrother: 'mahjub' });
cek('radd: saudari kandung, seayah, seibu', 'm', { fullSister: 1, patSister: 1, matBrother: 1 }, { fullSister: '3/5', patSister: '1/5', matBrother: '1/5' }, r => assert.equal(r.radd, true));
cek('saudari kandung 1/2, seayah 1/6, paman sisa', 'm', { fullSister: 1, patSister: 1, fullUncle: 1 }, { fullSister: '1/2', patSister: '1/6', fullUncle: '1/3' });
cek('2 saudari kandung menghalangi saudari seayah', 'm', { fullSister: 2, patSister: 1, fullUncle: 1 }, { fullSister: '2/3', patSister: 'mahjub', fullUncle: '1/3' });
cek('saudara seayah menyelamatkan saudari seayah', 'm', { fullSister: 2, patSister: 1, patBrother: 1 }, { fullSister: '2/3', patBrother: '2/9', patSister: '1/9' });
cek('dua nenek berbagi 1/6', 'm', { grandmotherM: 1, grandmotherP: 1, son: 1 }, { son: '5/6', grandmotherM: '1/12', grandmotherP: '1/12' });
cek('ayah menghalangi nenek dari ayah saja', 'm', { father: 1, grandmotherM: 1, grandmotherP: 1 }, { father: '5/6', grandmotherM: '1/6', grandmotherP: 'mahjub' });
cek('anak lk menghalangi saudara dan paman', 'm', { son: 1, fullBrother: 1, matSister: 1, fullUncle: 1 }, { son: '1', fullBrother: 'mahjub', matSister: 'mahjub', fullUncle: 'mahjub' });
cek('anak pr menghalangi saudara seibu, bukan saudara kandung', 'm', { daughter: 1, matBrother: 1, fullBrother: 1 }, { daughter: '1/2', fullBrother: '1/2', matBrother: 'mahjub' });
cek('saudara seayah menghalangi anak saudara kandung', 'm', { patBrother: 1, fullNephew: 1 }, { patBrother: '1', fullNephew: 'mahjub' });
cek("saudari kandung 'ashabah ma'al ghair menghalangi saudara seayah", 'm', { daughter: 1, fullSister: 1, patBrother: 1 }, { daughter: '1/2', fullSister: '1/2', patBrother: 'mahjub' });
cek('urutan rantai: anak paman kandung terhalang paman seayah', 'm', { patUncle: 1, fullCousin: 1, patCousin: 1 }, { patUncle: '1', fullCousin: 'mahjub', patCousin: 'mahjub' });
cek('4 istri berbagi 1/4', 'm', { wife: 4, fullBrother: 1 }, { wife: '1/4', fullBrother: '3/4' }, r => assert.equal(fracText(r.rows.find(x => x.id === 'wife').each), '1/16'));
cek('istri saja: sisa ke baitul mal', 'm', { wife: 1 }, { wife: '1/4' }, r => assert.equal(fracText(r.baitulMal), '3/4'));
cek('anak pr saja: radd jadi seluruh harta', 'm', { daughter: 1 }, { daughter: '1' });
cek('radd tidak untuk suami', 'f', { husband: 1, daughter: 1 }, { husband: '1/4', daughter: '3/4' });
cek('suami tidak ikut kalau mayit laki-laki', 'm', { husband: 1, son: 1 }, { son: '1' });
cek('cucu pr 2/3 tanpa anak', 'm', { sonDaughter: 2, fullBrother: 1 }, { sonDaughter: '2/3', fullBrother: '1/3' });
cek('kakek seperti ayah', 'm', { grandfather: 1, daughter: 1, mother: 1 }, { daughter: '1/2', mother: '1/6', grandfather: '1/3' });
cek('saham bulat per orang', 'm', { wife: 2, daughter: 3, fullBrother: 2 }, { wife: '1/8', daughter: '2/3', fullBrother: '5/24' }, r => {
  for (const x of r.rows) assert.ok(Number.isInteger(x.siham), 'saham bulat');
  assert.equal(r.rows.reduce((s, x) => s + x.siham * x.count, 0), r.base);
});

cek('tashih: istri + 3 anak laki-laki jadi 24 (3, 7, 7, 7)', 'm', { wife: 1, son: 3 }, { wife: '1/8', son: '7/8' }, r => {
  assert.equal(r.ashl, 8); assert.equal(r.base, 24);
  assert.deepEqual(r.rows.map(x => x.siham), [3, 7]);
});

test('sisa tanpa \'ashabah mengikuti pendekatan yang dipilih', () => {
  const heirs = { mother: 1, daughter: 1 };
  const radd = hitungWaris({ deceased: 'm', heirs });
  assert.equal(radd.radd, true); assert.equal(radd.sisaApplies, true);
  assert.deepEqual(radd.rows.map(x => fracText(x.total)), ['3/4', '1/4']);
  const bm = hitungWaris({ deceased: 'm', heirs, sisa: 'baitulmal' });
  assert.equal(bm.radd, false);
  assert.deepEqual(bm.rows.map(x => fracText(x.total)), ['1/2', '1/6']);
  assert.equal(fracText(bm.baitulMal), '1/3');
});

test('hajb nuqshan dan dalil ikut dilaporkan', () => {
  const r = hitungWaris({ deceased: 'm', heirs: { wife: 1, daughter: 1, sonDaughter: 1, mother: 1, fullBrother: 1 } });
  const row = (id) => r.rows.find(x => x.id === id);
  assert.match(row('wife').nuqshan, /dari 1\/4/);
  assert.match(row('mother').nuqshan, /dari 1\/3/);
  assert.match(row('sonDaughter').nuqshan, /dari 1\/2/);
  assert.equal(row('daughter').nuqshan, null);
  for (const x of r.rows) assert.ok(x.dalil, `dalil ${x.id}`);
  assert.match(row('fullBrother').dalil, /6732/);
});

cek("'aul 12 ke 13: istri, ibu, 2 saudari kandung", 'm', { wife: 1, mother: 1, fullSister: 2 }, { wife: '3/13', mother: '2/13', fullSister: '8/13' }, r => assert.deepEqual(r.aul, { from: 12, to: 13 }));
cek("'aul 12 ke 15: suami, 2 anak pr, ayah, ibu", 'f', { husband: 1, daughter: 2, father: 1, mother: 1 }, { husband: '1/5', daughter: '8/15', father: '2/15', mother: '2/15' }, r => assert.deepEqual(r.aul, { from: 12, to: 15 }));
cek("Ummul Aramil ('aul 12 ke 17): tiap perempuan satu saham", 'm', { wife: 3, grandmotherM: 1, grandmotherP: 1, matSister: 4, fullSister: 8 },
  { wife: '3/17', grandmotherM: '1/17', grandmotherP: '1/17', matSister: '4/17', fullSister: '8/17' }, r => {
    assert.deepEqual(r.aul, { from: 12, to: 17 });
    for (const x of r.rows) assert.equal(fracText(x.each), '1/17');
  });
cek("saudari kandung tanpa saudara: bukan Musytarakah, jadi 'aul 6 ke 9", 'f', { husband: 1, mother: 1, matBrother: 2, fullSister: 1 }, { husband: '1/3', mother: '1/9', matBrother: '2/9', fullSister: '1/3' });
cek('Musytarakah bersama nenek dan saudari kandung', 'f', { husband: 1, grandmotherM: 1, matSister: 2, fullBrother: 1, fullSister: 1 }, { husband: '1/2', grandmotherM: '1/6', matSister: '1/6', fullBrother: '1/12', fullSister: '1/12' });
cek('cucu pr bersama satu anak pr dan cucu lk: ikut cucu lk, bukan 1/6', 'm', { daughter: 1, sonDaughter: 1, sonSon: 1 }, { daughter: '1/2', sonSon: '1/3', sonDaughter: '1/6' }, r => assert.match(r.rows.find(x => x.id === 'sonDaughter').shareLabel, /bil ghair/));
cek('ibu, ayah, satu saudara, istri: tetap Umariyyatain', 'm', { wife: 1, mother: 1, father: 1, fullBrother: 1 }, { wife: '1/4', mother: '1/4', father: '1/2', fullBrother: 'mahjub' });
cek('ibu, ayah, dua saudara, suami: ibu 1/6 biasa', 'f', { husband: 1, mother: 1, father: 1, matBrother: 2 }, { husband: '1/2', mother: '1/6', father: '1/3', matBrother: 'mahjub' });
cek('kakek tidak menghalangi nenek dari ayah', 'm', { grandfather: 1, grandmotherP: 1 }, { grandfather: '5/6', grandmotherP: '1/6' });
cek('anak saudara seayah tidak menyelamatkan saudari seayah', 'm', { fullSister: 2, patSister: 1, patNephew: 1 }, { fullSister: '2/3', patSister: 'mahjub', patNephew: '1/3' });

// Audit menyeluruh: susunan acak tidak boleh menghasilkan pembagian yang janggal.
test('audit 30.000 susunan acak: harta habis terbagi, saham bulat, yang mahjub tidak dapat', () => {
  let seed = 2026; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const ids = ['husband', 'wife', 'son', 'daughter', 'sonSon', 'sonDaughter', 'father', 'mother', 'grandfather', 'grandmotherM', 'grandmotherP', 'fullBrother', 'fullSister',
    'patBrother', 'patSister', 'matBrother', 'matSister', 'fullNephew', 'patNephew', 'fullUncle', 'patUncle', 'fullCousin', 'patCousin'];
  for (let i = 0; i < 30000; i++) {
    const heirs = {}; for (const id of ids) if (rnd() < 0.22) heirs[id] = 1 + Math.floor(rnd() * 3);
    const input = { deceased: rnd() < 0.5 ? 'm' : 'f', heirs, sisa: rnd() < 0.5 ? 'radd' : 'baitulmal' };
    const r = hitungWaris(input);
    assert.equal(r.supported, true, JSON.stringify(input));
    const tag = JSON.stringify(input);
    let sum = r.baitulMal.n / r.baitulMal.d;
    for (const x of r.rows) {
      const v = x.total.n / x.total.d; sum += v;
      assert.ok(v >= 0, tag);
      assert.ok(Number.isInteger(x.siham), tag);
      if (x.status === 'mahjub') assert.equal(v, 0, tag);
      if (x.status === 'fard' || x.status === 'fard+asabah' || x.status === 'asabah') assert.ok(v > 0, tag);
      assert.ok(x.dalil && x.reason, tag);
    }
    assert.ok(Math.abs(sum - 1) < 1e-9, tag);
    assert.ok(!(r.aul && r.radd), tag);
  }
});

/* ── Kakek bersama saudara (al-jadd wal ikhwah), mazhab Zaid ── */
const saham = (deceased, heirs) => { const r = hitungWaris({ deceased, heirs }); assert.equal(r.supported, true); return { r, s: Object.fromEntries(r.rows.map(x => [x.id, x.siham * x.count])), base: r.base }; };
test('Akdariyyah: suami, ibu, kakek, saudari → 9, 6, 8, 4 dari 27', () => {
  const { r, s, base } = saham('f', { husband: 1, mother: 1, grandfather: 1, fullSister: 1 });
  assert.equal(base, 27); assert.deepEqual(s, { husband: 9, mother: 6, grandfather: 8, fullSister: 4 });
  assert.deepEqual(r.aul, { from: 6, to: 9 }); assert.equal(r.specialCase, 'akdariyyah');
  assert.deepEqual(r.stages.map(x => [x.key, x.slots]), [['ashl', 6], ['aul', 9], ['tashih', 27]]);
  // Saudari seayah menggantikan saudari kandung: tetap Akdariyyah.
  assert.equal(hitungWaris({ deceased: 'f', heirs: { husband: 1, mother: 1, grandfather: 1, patSister: 1 } }).specialCase, 'akdariyyah');
});
test('bukan Akdariyyah: saudara laki-laki gugur, dua saudari berbagi sisa', () => {
  assert.deepEqual(saham('f', { husband: 1, mother: 1, grandfather: 1, fullBrother: 1 }).s, { husband: 3, mother: 2, grandfather: 1, fullBrother: 0 });
  const dua = saham('f', { husband: 1, mother: 1, grandfather: 1, fullSister: 2 });
  assert.equal(dua.base, 12); assert.deepEqual(dua.s, { husband: 6, mother: 2, grandfather: 2, fullSister: 2 });
});
test("Kharqa': ibu, kakek, saudari → 3, 4, 2 dari 9", () => {
  const { s, base } = saham('m', { mother: 1, grandfather: 1, fullSister: 1 });
  assert.equal(base, 9); assert.deepEqual(s, { mother: 3, grandfather: 4, fullSister: 2 });
});
test('kakek dan saudara: muqasamah selama menguntungkan, lalu sepertiga', () => {
  assert.deepEqual(saham('m', { grandfather: 1, fullBrother: 1 }).s, { grandfather: 1, fullBrother: 1 });
  const tiga = saham('m', { grandfather: 1, fullBrother: 3 });
  assert.equal(tiga.base, 9); assert.deepEqual(tiga.s, { grandfather: 3, fullBrother: 6 });
  assert.equal(tiga.r.rows.find(x => x.id === 'grandfather').shareLabel, '1/3');
  assert.deepEqual(saham('m', { grandfather: 1, fullSister: 5 }).s, { grandfather: 5, fullSister: 10 });
  assert.deepEqual(saham('m', { wife: 1, grandfather: 1, fullSister: 1 }).s, { wife: 1, grandfather: 2, fullSister: 1 });
  assert.deepEqual(saham('m', { daughter: 1, grandfather: 1, fullSister: 1 }).s, { daughter: 3, grandfather: 2, fullSister: 1 });
});
test("mu'addah: 'Asyriyyah, 'Isyriniyyah, Mukhtasarah Zaid, Tis'iniyyah", () => {
  const a = saham('m', { grandfather: 1, fullSister: 1, patBrother: 1 });
  assert.equal(a.base, 10); assert.deepEqual(a.s, { grandfather: 4, fullSister: 5, patBrother: 1 });
  const b = saham('m', { grandfather: 1, fullSister: 1, patSister: 2 });
  assert.equal(b.base, 20); assert.deepEqual(b.s, { grandfather: 8, fullSister: 10, patSister: 2 });
  const m = saham('m', { mother: 1, grandfather: 1, fullSister: 1, patBrother: 1, patSister: 1 });
  assert.equal(m.base, 54); assert.deepEqual(m.s, { mother: 9, grandfather: 15, fullSister: 27, patBrother: 2, patSister: 1 });
  const n = saham('m', { mother: 1, grandfather: 1, fullSister: 1, patBrother: 2, patSister: 1 });
  assert.equal(n.base, 90); assert.deepEqual(n.s, { mother: 15, grandfather: 25, fullSister: 45, patBrother: 4, patSister: 1 });
  // Ada saudara kandung laki-laki: saudara seayah dihitung, lalu tidak mendapat apa-apa.
  assert.deepEqual(saham('m', { grandfather: 1, fullBrother: 1, patBrother: 1 }).s, { grandfather: 1, fullBrother: 2, patBrother: 0 });
  assert.deepEqual(saham('m', { grandfather: 1, fullSister: 2, patBrother: 1 }).s, { grandfather: 1, fullSister: 2, patBrother: 0 });
});
test("kakek tidak kurang dari seperenam: 'aul 12 ke 15 dan saudara gugur", () => {
  const { r, s } = saham('f', { husband: 1, daughter: 2, mother: 1, grandfather: 1, fullBrother: 1 });
  assert.deepEqual(r.aul, { from: 12, to: 15 });
  assert.deepEqual(s, { husband: 3, daughter: 8, mother: 2, grandfather: 2, fullBrother: 0 });
});
test('kakek menghalangi saudara seibu, tanpa aturan khusus', () => {
  assert.equal(hitungWaris({ deceased: 'm', heirs: { grandfather: 1, matBrother: 1 } }).supported, true);
});

/* ── Hitungan berbayar token (api/_lib/mawaris.js) ── */
import { hitungBerbayar, MAWARIS_TOKENS } from '../api/_lib/mawaris.js';
const fakeTokens = (balance, { on = true, chargeFails = false, paid = true, used = 0, historyFails = false } = {}) => {
  const log = [];
  return {
    history: async () => (historyFails ? null : { paid, used: used + log.length }),
    log, get balance() { return balance; },
    tokensOn: async () => on, ensureGrants: async () => {},
    tokenState: async () => ({ balance, granted: balance }),
    chargeTokens: async (code, amount, reason) => { if (chargeFails) return null; balance -= amount; log.push([code, amount, reason]); return { balance, granted: 0 }; },
  };
};
const anggota = { code: 'TQ1', status: 'active', tier: 'free' };

test('mawaris berbayar: memotong token dan mengembalikan hasil', async () => {
  const t = fakeTokens(MAWARIS_TOKENS + 150);
  const r = await hitungBerbayar(anggota, { deceased: 'f', heirs: { husband: 1, son: 1 } }, t);
  assert.equal(r.ok, true); assert.equal(r.cost, MAWARIS_TOKENS); assert.equal(r.balance, 150);
  assert.deepEqual(t.log, [['TQ1', MAWARIS_TOKENS, 'spend:mawaris']]);
  assert.equal(fracText(r.result.rows[0].total), '1/4');
});
test('mawaris berbayar: saldo kurang → ditolak tanpa hasil dan tanpa potongan', async () => {
  const t = fakeTokens(MAWARIS_TOKENS - 1);
  const r = await hitungBerbayar(anggota, { deceased: 'm', heirs: { son: 1 } }, t);
  assert.equal(r.ok, false); assert.equal(r.status, 'no_tokens'); assert.equal(r.result, undefined); assert.equal(t.log.length, 0);
});
test('mawaris berbayar: tanpa akun aktif ditolak', async () => {
  assert.equal((await hitungBerbayar(null, { heirs: { son: 1 } }, fakeTokens(999))).status, 'no_member');
  assert.equal((await hitungBerbayar({ code: 'X', status: 'inactive' }, { heirs: { son: 1 } }, fakeTokens(999))).status, 'no_member');
});
test('mawaris berbayar: susunan kosong tidak dipotong', async () => {
  const t = fakeTokens(500);
  assert.equal((await hitungBerbayar(anggota, { heirs: {} }, t)).cost, 0);
  assert.equal(t.log.length, 0);
});
test('mawaris berbayar: potongan gagal → hasil tidak diberikan', async () => {
  const r = await hitungBerbayar(anggota, { heirs: { son: 1 } }, fakeTokens(500, { chargeFails: true }));
  assert.equal(r.ok, false); assert.equal(r.status, 'unavailable'); assert.equal(r.result, undefined);
});
test('mawaris berbayar: aturan sisa yang satunya ikut dikirim, sekali potong', async () => {
  const t = fakeTokens(500);
  const r = await hitungBerbayar(anggota, { deceased: 'm', heirs: { mother: 1, daughter: 1 } }, t);
  assert.equal(r.result.radd, true); assert.equal(r.alt.radd, false); assert.equal(fracText(r.alt.baitulMal), '1/3');
  assert.equal(t.log.length, 1);
});
test('mawaris berbayar: sistem token belum aktif → tidak tersedia', async () => {
  assert.equal((await hitungBerbayar(anggota, { heirs: { son: 1 } }, fakeTokens(500, { on: false }))).status, 'unavailable');
});

test('contoh di landing page sama dengan hasil mesin', async () => {
  const { MAWARIS_DEMO, MAWARIS_DEMO_INPUT } = await import('../src/mawaris-demo.js');
  const r = hitungWaris(MAWARIS_DEMO_INPUT);
  assert.equal(MAWARIS_DEMO.ashl, r.ashl);
  assert.deepEqual(MAWARIS_DEMO.rows, r.rows.map(x => ({ id: x.id, status: x.status, shareLabel: x.shareLabel, blockedBy: x.blockedBy })));
});

test('mawaris: token gratis hanya untuk satu hitungan coba', async () => {
  const t = fakeTokens(1000, { paid: false });
  const first = await hitungBerbayar(anggota, { deceased: 'f', heirs: { husband: 1, son: 1 } }, t);
  assert.equal(first.ok, true); assert.equal(first.trial, true); assert.equal(first.balance, 1000 - MAWARIS_TOKENS);
  const second = await hitungBerbayar(anggota, { deceased: 'm', heirs: { son: 2 } }, t);
  assert.equal(second.ok, false); assert.equal(second.status, 'trial_used'); assert.equal(second.result, undefined);
  assert.equal(t.log.length, 1); assert.equal(t.balance, 1000 - MAWARIS_TOKENS);
});
test('mawaris: kasus yang tidak dipotong tidak menghabiskan coba gratis', async () => {
  const t = fakeTokens(1000, { paid: false });
  assert.equal((await hitungBerbayar(anggota, { heirs: {} }, t)).cost, 0);
  assert.equal((await hitungBerbayar(anggota, { heirs: { son: 1 } }, t)).trial, true);
});
test('mawaris: akun yang pernah membeli token tidak dibatasi coba gratis', async () => {
  const t = fakeTokens(1000, { paid: true, used: 7 });
  const r = await hitungBerbayar(anggota, { heirs: { son: 1 } }, t);
  assert.equal(r.ok, true); assert.equal(r.trial, undefined);
});
test('mawaris: riwayat token tidak terbaca → ditolak tanpa potongan', async () => {
  const t = fakeTokens(1000, { historyFails: true });
  const r = await hitungBerbayar(anggota, { heirs: { son: 1 } }, t);
  assert.equal(r.status, 'unavailable'); assert.equal(t.log.length, 0);
});

/* ── Delapan kasus acuan (dokumen logika hukum Talqeeh), lengkap dengan nominalnya ── */
const nominal = (deceased, heirs, estate) => {
  const r = hitungWaris({ deceased, heirs });
  return { r, uang: Object.fromEntries(r.rows.map(x => [x.id, (estate * x.each.n) / x.each.d])), saham: Object.fromEntries(r.rows.map(x => [x.id, x.siham])) };
};
test('kasus acuan 1: istri, anak lk, anak pr (120 juta, tashih 8 ke 24)', () => {
  const { r, uang, saham } = nominal('m', { wife: 1, son: 1, daughter: 1 }, 120e6);
  assert.equal(r.ashl, 8); assert.equal(r.base, 24);
  assert.deepEqual(saham, { wife: 3, son: 14, daughter: 7 });
  assert.deepEqual(uang, { wife: 15e6, son: 70e6, daughter: 35e6 });
});
test('kasus acuan 2: istri, ayah, ibu, anak lk, anak pr (144 juta, tashih 24 ke 72)', () => {
  const { r, uang, saham } = nominal('m', { wife: 1, father: 1, mother: 1, son: 1, daughter: 1 }, 144e6);
  assert.equal(r.ashl, 24); assert.equal(r.base, 72);
  assert.deepEqual(saham, { wife: 9, son: 26, daughter: 13, father: 12, mother: 12 });
  assert.deepEqual(uang, { wife: 18e6, son: 52e6, daughter: 26e6, father: 24e6, mother: 24e6 });
});
test('kasus acuan 3: saudara terhalang ayah dan anak laki-laki (120 juta)', () => {
  const { r, uang } = nominal('m', { father: 1, son: 1, fullBrother: 1 }, 120e6);
  assert.deepEqual(uang, { son: 100e6, father: 20e6, fullBrother: 0 });
  const saudara = r.rows.find(x => x.id === 'fullBrother');
  assert.deepEqual(saudara.blockedByAll, ['son', 'father']);
  assert.match(saudara.reason, /anak laki-laki dan ayah/);
});
test('kasus acuan 4: anak pr, cucu pr, saudari kandung (120 juta)', () => {
  const { r, uang } = nominal('m', { daughter: 1, sonDaughter: 1, fullSister: 1 }, 120e6);
  assert.deepEqual(uang, { daughter: 60e6, sonDaughter: 20e6, fullSister: 40e6 });
  assert.match(r.rows.find(x => x.id === 'sonDaughter').dalil, /6736/);
});
test('kasus acuan 5: istri dan tiga anak lk (240 juta)', () => {
  const { uang } = nominal('m', { wife: 1, son: 3 }, 240e6);
  assert.deepEqual(uang, { wife: 30e6, son: 70e6 });
});
test("kasus acuan 6: 'aul 6 ke 7, suami dan dua saudari kandung (70 juta)", () => {
  const { r, uang } = nominal('f', { husband: 1, fullSister: 2 }, 70e6);
  assert.deepEqual(r.aul, { from: 6, to: 7 });
  assert.deepEqual(uang, { husband: 30e6, fullSister: 20e6 });
});
test('kasus acuan 7: Umariyyatain istri, ayah, ibu (120 juta)', () => {
  const { uang } = nominal('m', { wife: 1, father: 1, mother: 1 }, 120e6);
  assert.deepEqual(uang, { wife: 30e6, father: 60e6, mother: 30e6 });
});
test("kasus acuan 8: 'aul 12 ke 15, suami, ayah, ibu, dua anak pr (150 juta)", () => {
  const { r, uang } = nominal('f', { husband: 1, father: 1, mother: 1, daughter: 2 }, 150e6);
  assert.deepEqual(r.aul, { from: 12, to: 15 });
  assert.deepEqual(uang, { husband: 30e6, daughter: 40e6, father: 20e6, mother: 20e6 });
});
test('langkah hitungan menjelaskan asal masalah, sisa, dan tashih', () => {
  const langkah = hitungWaris({ deceased: 'm', heirs: { wife: 1, father: 1, mother: 1, son: 1, daughter: 1 } }).steps.join(' ');
  assert.match(langkah, /Asal masalah 24, yaitu KPK dari penyebut 8, 6/);
  assert.match(langkah, /jumlahnya 11/);
  assert.match(langkah, /Sisa 13 saham untuk penerima sisa \('ashabah\)/);
  assert.match(langkah, /24 × 3 = 72/);
  const aul = hitungWaris({ deceased: 'f', heirs: { husband: 1, fullSister: 2 } }).steps.join(' ');
  assert.match(aul, /'aul: asal masalah dinaikkan menjadi 7/);
});

test('tahap keping saham: tashih, \'aul, dan jumlah keping selalu pas di tahap akhir', () => {
  const tahap = (deceased, heirs) => hitungWaris({ deceased, heirs }).stages;
  const tashih = tahap('m', { wife: 1, son: 3 });
  assert.deepEqual(tashih.map(x => [x.key, x.slots]), [['ashl', 8], ['tashih', 24]]);
  assert.deepEqual(tashih[1].coins.map(k => [k.ids[0], k.n, k.per]), [['wife', 3, 3], ['son', 21, 7]]);
  const aul = tahap('f', { husband: 1, fullSister: 2 });
  assert.deepEqual(aul.map(x => [x.key, x.slots]), [['ashl', 6], ['aul', 7], ['final', 7]]);
  assert.equal(aul[0].coins.reduce((n, k) => n + k.n, 0), 7); // diminta 7 dari 6 yang ada
  assert.deepEqual(tahap('f', { husband: 1, son: 1 }).map(x => x.key), ['ashl']);
  assert.deepEqual(tahap('m', { mother: 1, daughter: 1 }).map(x => x.key), ['ashl', 'radd']);
  // Tahap akhir selalu membagi habis seluruh keping, untuk susunan apa pun.
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const ids = ['husband', 'wife', 'son', 'daughter', 'sonSon', 'sonDaughter', 'father', 'mother', 'grandmotherM', 'fullBrother', 'fullSister', 'patSister', 'matBrother', 'fullUncle'];
  for (let i = 0; i < 5000; i++) {
    const heirs = {}; for (const id of ids) if (rnd() < 0.3) heirs[id] = 1 + Math.floor(rnd() * 3);
    const r = hitungWaris({ deceased: rnd() < 0.5 ? 'm' : 'f', heirs });
    if (!r.rows.length) continue;
    const akhir = r.stages[r.stages.length - 1];
    assert.equal(akhir.coins.reduce((n, k) => n + k.n, 0), akhir.slots, JSON.stringify(heirs));
    for (const st of r.stages) for (const k of st.coins) assert.ok(Number.isInteger(k.n) && k.n > 0, JSON.stringify(heirs));
  }
});

/* ── Tes regresi MW-001 sampai MW-007 (dokumen implementasi kasus khusus, mazhab Syafi'i) ──
   Tiap tes memeriksa nominal, asal masalah, alasan hijab, klasifikasi, aturan yang dipakai, dan status validasi. */
import { laporanKasus, hitungMunasakhat, RULES } from '../src/mawaris-engine.js';
const mw = (id, deceased, heirs, estate) => {
  const L = laporanKasus({ deceased, heirs }, { caseId: id, estate });
  assert.equal(L.validation_status, 'valid', id); assert.equal(L.madhhab, 'syafii', id);
  return { L, uang: Object.fromEntries(L.individual_amounts.map(a => [a.id, a.per_orang])) };
};
test('MW-001 Musytarakah: tasyrik, asal 6 → 18', () => {
  const { L, uang } = mw('MW-001', 'f', { husband: 1, mother: 1, matBrother: 2, fullBrother: 1 }, 180e6);
  assert.deepEqual(uang, { husband: 90e6, mother: 30e6, fullBrother: 20e6, matBrother: 20e6 });
  assert.equal(L.original_asl_al_masalah, 6); assert.equal(L.tashih_denominator, 18); assert.equal(L.awl_denominator, null);
  assert.equal(L.special_case_detected, 'musytarakah'); assert.ok(L.rule_ids_applied.includes('KH-MUSYTARAKAH'));
  // Saudara seayah tidak ikut tasyrik.
  const seayah = mw('MW-001b', 'f', { husband: 1, mother: 1, matBrother: 2, patBrother: 1 }, 180e6);
  assert.equal(seayah.uang.patBrother, 0); assert.equal(seayah.L.special_case_detected, null);
});
test("MW-002 Akdariyyah: 'aul 6 → 9, tashih 27", () => {
  const { L, uang } = mw('MW-002', 'f', { husband: 1, mother: 1, grandfather: 1, fullSister: 1 }, 270e6);
  assert.deepEqual(uang, { husband: 90e6, mother: 60e6, grandfather: 80e6, fullSister: 40e6 });
  assert.equal(L.original_asl_al_masalah, 6); assert.equal(L.awl_denominator, 9); assert.equal(L.tashih_denominator, 27);
  assert.ok(L.rule_ids_applied.includes('KH-AKDARIYYAH')); assert.equal(L.hijab_status.fullSister, 'tidak');
});
test("MW-003 Minbariyyah: 'aul 24 → 27, ayah tanpa sisa", () => {
  const { L, uang } = mw('MW-003', 'm', { wife: 1, father: 1, mother: 1, daughter: 2 }, 270e6);
  assert.deepEqual(uang, { wife: 30e6, daughter: 80e6, father: 40e6, mother: 40e6 });
  assert.equal(L.original_asl_al_masalah, 24); assert.equal(L.awl_denominator, 27); assert.ok(L.rule_ids_applied.includes('AWL'));
});
test('MW-004 Dinariyyah Kubra: tashih 24 → 600, sisa 1/24 tidak dibulatkan jadi nol', () => {
  const { L, uang } = mw('MW-004', 'm', { wife: 1, mother: 1, daughter: 2, fullBrother: 12, fullSister: 1 }, 600e6);
  assert.deepEqual(uang, { wife: 75e6, daughter: 200e6, mother: 100e6, fullBrother: 2e6, fullSister: 1e6 });
  assert.equal(L.original_asl_al_masalah, 24); assert.equal(L.tashih_denominator, 600);
  assert.equal(L.residuary_classification.fullSister, "'Ashabah bil ghair"); assert.ok(L.rule_ids_applied.includes('TASHIH'));
});
test("MW-005 Kharqa': asal 3 → tashih 9, ibu tetap 1/3", () => {
  const { L, uang } = mw('MW-005', 'm', { mother: 1, grandfather: 1, fullSister: 1 }, 90e6);
  assert.deepEqual(uang, { mother: 30e6, grandfather: 40e6, fullSister: 20e6 });
  assert.equal(L.original_asl_al_masalah, 3); assert.equal(L.tashih_denominator, 9); assert.equal(L.fixed_shares.mother, '1/3');
});
test('MW-006 Malikiyyah (konfigurasi Syafi\'i): kakek 1/6, saudara seayah 1/6, saudara seibu mahjub', () => {
  const { L, uang } = mw('MW-006', 'f', { husband: 1, mother: 1, grandfather: 1, matBrother: 2, patBrother: 1 }, 120e6);
  assert.deepEqual(uang, { husband: 60e6, mother: 20e6, grandfather: 20e6, patBrother: 20e6, matBrother: 0 });
  assert.equal(L.hijab_status.matBrother, 'mahjub'); assert.match(L.hijab_reason.matBrother, /kakek/);
  assert.match(L.hijab_reason.mother, /dua saudara/); // saudara seibu yang mahjub tetap menurunkan bagian ibu
  assert.equal(L.tashih_denominator, 6); assert.ok(L.rule_ids_applied.includes('JADD-IKHWAH'));
});
test('MW-007 Munasakhat: dua kematian, total tetap sama', () => {
  const m = hitungMunasakhat({
    pertama: { deceased: 'm', heirs: { wife: 1, son: 2 } }, harta: 240e6, wafat: 'son',
    kedua: { deceased: 'm', heirs: { wife: 1, daughter: 1, mother: 1, fullBrother: 1 } },
    // Ibu Bilal adalah istri Ahmad; saudara kandung Bilal adalah Khalid, anak Ahmad yang masih hidup.
    sama: { mother: 'wife', fullBrother: 'son' },
  });
  assert.equal(m.ok, true); assert.equal(m.bagianWafat, 105e6); assert.equal(m.total, 240e6);
  const dapat = Object.fromEntries(m.penerima.map(p => [p.kunci, p.total]));
  assert.deepEqual(dapat, { '1:wife': 47.5e6, '1:son': 126.875e6, '2:wife': 13.125e6, '2:daughter': 52.5e6 });
  // Rincian kasus kedua
  const k = Object.fromEntries(m.kedua.rows.map(x => [x.id, (105e6 * x.each.n) / x.each.d]));
  assert.deepEqual(k, { wife: 13.125e6, daughter: 52.5e6, mother: 17.5e6, fullBrother: 21.875e6 });
});
test('katalog aturan: tiap aturan punya pemicu, dasar, mazhab, dan versi', () => {
  for (const r of Object.values(RULES)) { assert.ok(r.pemicu && r.dasar && r.mazhab === 'syafii' && r.versi >= 1, r.id); }
  const r = hitungWaris({ deceased: 'm', heirs: { wife: 1, son: 1, fullBrother: 1 } });
  assert.deepEqual(r.rows.map(x => x.rules[0]), ['FRD-ZAWJAH', 'ASB-NAFS', 'HJB-HIRMAN']);
  assert.equal(r.rows[0].dalilUrl, 'https://quran.com/4/12');
});

/* ── Munasakhat bertingkat ── */
import { hitungMunasakhatBertingkat } from '../src/mawaris-engine.js';
test('munasakhat tiga kematian yang berawal dari Akdariyyah: total tetap 405 juta', () => {
  const m = hitungMunasakhatBertingkat({
    harta: 405e6,
    // Maryam: suami, ibu, kakek, saudari kandung; nenek dari ayah (istri kakek) mahjub oleh ibu.
    pertama: { deceased: 'f', heirs: { husband: 1, mother: 1, grandfather: 1, fullSister: 1, grandmotherP: 1 } },
    lanjutan: [
      // Fatimah (saudari): suami, ibu yang sama, kakek yang sama, dua anak perempuan.
      { wafat: '1:fullSister', kasus: { deceased: 'f', heirs: { husband: 1, mother: 1, grandfather: 1, daughter: 2, grandmotherP: 1 } }, sama: { mother: '1:mother', grandfather: '1:grandfather' } },
      // Abdullah (kakek): istri dan anak laki-laki. Haknya dari dua kasus dijumlahkan dulu.
      { wafat: '1:grandfather', kasus: { deceased: 'm', heirs: { wife: 1, son: 1 } } },
    ],
  });
  assert.equal(m.ok, true); assert.equal(m.total, 405e6);
  assert.deepEqual(m.harta, [405e6, 60e6, 128e6]);
  assert.equal(m.kasus[0].specialCase, 'akdariyyah'); assert.deepEqual(m.kasus[1].aul, { from: 12, to: 15 });
  assert.deepEqual(Object.fromEntries(m.pemegang.map(p => [p.kunci, p.perOrang])),
    { '1:husband': 135e6, '1:mother': 98e6, '2:husband': 12e6, '2:daughter': 16e6, '3:wife': 16e6, '3:son': 112e6 });
  assert.equal(m.pemegang.find(p => p.kunci === '2:daughter').jumlahOrang, 2);
});
test('munasakhat bertingkat cocok dengan versi dua kematian (MW-007) dan menolak kunci yang tidak ada', () => {
  const m = hitungMunasakhatBertingkat({ harta: 240e6, pertama: { deceased: 'm', heirs: { wife: 1, son: 2 } },
    lanjutan: [{ wafat: '1:son', kasus: { deceased: 'm', heirs: { wife: 1, daughter: 1, mother: 1, fullBrother: 1 } }, sama: { mother: '1:wife', fullBrother: '1:son' } }] });
  assert.deepEqual(Object.fromEntries(m.pemegang.map(p => [p.kunci, p.perOrang])), { '1:wife': 47.5e6, '1:son': 126.875e6, '2:wife': 13.125e6, '2:daughter': 52.5e6 });
  assert.throws(() => hitungMunasakhatBertingkat({ harta: 1, pertama: { deceased: 'm', heirs: { son: 1 } }, lanjutan: [{ wafat: '1:wife', kasus: { deceased: 'f', heirs: {} } }] }));
});

test('talkhisan gaya Azhar: tabel, ta\'lil, dan hisab dari hasil hitungan', async () => {
  const { mawarisTalkhis, mawarisTalkhisText } = await import('../src/mawaris-talkhis.js');
  // 'Aul: suami, ibu, dua saudari kandung → 6 menjadi 8
  const aul = mawarisTalkhis(hitungWaris({ deceased: 'f', heirs: { husband: 1, mother: 1, fullSister: 2 } }), { deceased: 'f' });
  assert.match(aul.title, /^مسألة: تُوُفِّيَتْ عن الزوج/);
  assert.deepEqual(aul.columns, ['الورثة', 'الفروض', 'أصل المسألة ٦ وعالت إلى ٨']);
  assert.deepEqual(aul.rows.map(r => [r.fard, r.cells[0]]), [['النصف', '٣'], ['السدس', '١'], ['الثلثان', '٤']]);
  assert.ok(aul.perHead.some(x => /لكل واحدة من الأختين الشقيقتين سهمان/.test(x)));
  // Tashih + mahjub
  const t = mawarisTalkhis(hitungWaris({ deceased: 'm', heirs: { wife: 1, daughter: 3, father: 1, fullBrother: 2 } }));
  assert.deepEqual(t.columns.slice(2), ['أصل المسألة ٢٤', 'تصح من ٧٢']);
  const br = t.rows.find(r => r.id === 'fullBrother');
  assert.equal(br.fard, 'محجوب'); assert.ok(br.mahjub);
  assert.equal(t.rows.find(r => r.id === 'father').fard, 'السدس + ع');
  assert.match(t.hisab, /٢٤.*٧٢/);
  assert.match(mawarisTalkhisText(t), /التعليل:/);
});
